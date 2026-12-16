// DIR-D204 S1-01 … S1-16 — the double-tap seam, measured on the live page at whatever size the runner gives.
//   W=430  H=932  "$FREEBUFF_BUN" tests/serve.js tests/s1_seam.js
//   W=1400 H=850  "$FREEBUFF_BUN" tests/serve.js tests/s1_seam.js
//
// Rules this file is written to keep:
//   * touches are real: Chromium Input.dispatchTouchEvent with explicit event timestamps, never page-level PointerEvent
//     synthesis dressed up as transport. The one exception is S1-15, which injects the lostpointercapture the browser
//     would send — a recovery path has no CDP equivalent — and says so in its own name.
//   * the radius is never read out of the source. S1-05 measures the live cutoff by bisection and S1-06 decides which
//     candidate the measured bands allow; if the page's constant drifts from that, these fail.
//   * a descent is judged by the view the page really shows (surface -> close/cells/town), not by the seam. The seam is
//     compared afterwards, as corroboration.
module.exports = async (page, log) => {
  const s = ms => new Promise(r => setTimeout(r, ms));
  let pass = 0, fail = 0;
  const check = (n, ok, x) => { ok ? pass++ : fail++; log((ok ? 'PASS ' : 'FAIL ') + n + (x !== undefined ? ' — ' + x : '')); };

  await s(5600);
  await page.evaluate(() => { const w = document.getElementById('welcomeok'); if (w && !document.getElementById('welcome').hidden) w.click(); });
  await s(500);

  const vp = await page.evaluate(() => [innerWidth, innerHeight]);
  log('S1 seam at ' + vp.join('x'));

  const cdp = await page.context().newCDPSession(page);
  const touch = async (type, pts, ts) => { await cdp.send('Input.dispatchTouchEvent', Object.assign({ type, touchPoints: pts }, ts == null ? {} : { timestamp: ts })); };
  const tap = async (x, y, ts) => { await touch('touchStart', [{ x, y, id: 1 }], ts); await s(26); await touch('touchEnd', [], ts == null ? null : ts + 0.03); await s(90); };

  const sys = () => page.evaluate(() => ({ view: __sys().view, tz: +(+__cam.tz).toFixed(2), gz: +(+__cam.gz).toFixed(2), acts: __activations.count, last: __activations.last, desc: __descentCount, d: __lastDescent || null, probe: __sys().probe || null, tool: __sys().tool }));
  /* A tap point the canvas really owns, with room around it. On a small screen the wide chrome covers the middle of the
     map: a single tap there is not a map tap at all, and a pair spanning 60 px needs 30 px of clear ground each way. The
     point chosen is the centre of the largest free disc on that canvas, so what the suite measures is the seam and not
     which panel happens to be in the way. */
  const centreCache = new Map();
  const centre = (sel, useCache) => {
    const key = sel || 'map';
    if (useCache !== false && centreCache.has(key)) return Promise.resolve(centreCache.get(key));
    return page.evaluate(id => {
      const el = document.getElementById(id), r = el.getBoundingClientRect();
      const free = (x, y) => { const t = document.elementFromPoint(x, y); return t === el || (!!t && el.contains(t)); };
      const disc = (x, y) => { let rad = 0; for (let d = 24; d <= 96; d += 24) { let ok = true; for (let a = 0; a < 360; a += 30) { if (!free(x + Math.cos(a * Math.PI / 180) * d, y + Math.sin(a * Math.PI / 180) * d)) { ok = false; break; } } if (!ok) break; rad = d; } return rad; };
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let best = { x: Math.round(cx), y: Math.round(cy), rad: -1 };
      for (let y = r.top + 12; y < r.bottom - 12; y += 24) for (let x = r.left + 12; x < r.right - 12; x += 24) {
        const rad = disc(x, y);
        if (rad > best.rad || (rad === best.rad && Math.hypot(x - cx, y - cy) < Math.hypot(best.x - cx, best.y - cy))) best = { x: Math.round(x), y: Math.round(y), rad };
      }
      return { x: best.x, y: best.y };
    }, key);
  };
  const centreOf = async (sel) => { const c = await centre(sel, false); centreCache.set(sel || 'map', c); return c; };
  const wheel = async (dy, wait) => { const c = await centre(); await page.mouse.move(c.x, c.y); await page.mouse.wheel(0, dy); await s(wait == null ? 240 : wait); };
  const DEEPER = ['close', 'cells', 'town', 'ground'];

  /* Put the page on the surface at the top of the zoom range, where a double tap is supposed to dive. */
  const arm = async () => {
    for (let i = 0; i < 26; i++) {
      const a = await sys();
      if (a.view === 'surface' && a.tz >= 11.6) return a;
      /* off the surface: wheel in, which walks globe -> surface; deeper scales climb out on a wheel out */
      const out = a.view === 'globe' || a.view === 'system';
      await wheel(a.view === 'surface' ? (a.tz < 11.6 ? -240 : 240) : (out ? -240 : 240));
      /* a scale change starting a dive locks the camera for 650 ms, and a locked wheel does nothing: wait it out rather
         than spending the loop's budget on refused requests */
      const now = await sys();
      if (now.view === a.view && now.tz === a.tz) await s(180);
    }
    return sys();
  };
  /* Event time is stamped, never slept — and it only ever moves forward: Chrome ignores an event timestamp that goes
     backwards, which would silently turn an event-time probe into a wall-time one. */
  let CLK = Math.round(Date.now() / 1000) + 60;
  const nextStamp = () => CLK;
  const pairPts = async (A, B, gapMs, wait) => {
    const t0 = nextStamp();
    CLK = t0 + Math.max(gapMs, 60) / 1000 + 0.6;
    await tap(A.x, A.y, t0);
    await s(Math.min(gapMs, 90));
    await tap(B.x, B.y, t0 + gapMs / 1000);
    await s(wait == null ? 320 : wait);
  };
  const pairAt = async (dx, gapMs, o) => { const c = (o && o.at) || await centre(); return pairPts({ x: Math.round(c.x - dx / 2), y: c.y }, { x: Math.round(c.x + dx / 2), y: c.y }, gapMs, o && o.wait); };

  /* Only the pointer that starts a gesture owns a tap, and a second pointer takes it away. */
  const tapStartProbe = () => page.evaluate(() => {
    const shown = b => { if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 20 && r.height > 20 && !b.hidden && getComputedStyle(b).visibility !== 'hidden'; };
    const cand = [document.querySelector('.ls-dockbtn[data-dock="time"]'), document.getElementById('play'), document.getElementById('hud')];
    const b = cand.find(shown);
    if (!b) return null;
    const r = b.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), id: b.id || b.dataset.dock, pressed: b.getAttribute('aria-pressed'), tray: window.__lsTray || null };
  });

  /* Enter the globe with the 3D layer running and wait until its canvas is really on screen. S1-13 and S1-17..S1-19
     all need the same start, and polling is the only honest wait: the layer is imported on demand. */
  const enter3d = async () => {
    await page.evaluate(() => { const b = document.querySelector('#views [data-v="globe"]'); if (b) b.click(); });
    await s(500);
    /* a tray left open by an earlier case covers the stage, and the 3D layer will not start on a zero-sized canvas:
       close what is open first, then ask through the real button */
    await page.evaluate(() => { try { if (window.__lsShell && window.__lsShell.setTray) window.__lsShell.setTray(null); } catch (e) {}
      try { if (typeof window.__sheet === 'function') window.__sheet(null); } catch (e) {} });
    await s(240);
    await page.evaluate(() => { const b = document.getElementById('btn3d'); if (b && !(window.__vis3d && window.__vis3d.active())) b.click(); });
    for (let i = 0; i < 40; i++) {
      const st = await page.evaluate(() => ({ a: !!(window.__vis3d && window.__vis3d.active()), v: __sys().view,
        shown: !!document.getElementById('map3d') && !document.getElementById('map3d').hidden && getComputedStyle(document.getElementById('map3d')).display !== 'none' }));
      if (st.a && st.v === 'globe' && st.shown) return st;
      await s(250);
    }
    return null;
  };
  const leave3d = async () => { await page.evaluate(() => { const b = document.getElementById('btn3d'); if (b && window.__vis3d && window.__vis3d.active()) b.click(); }); await s(400); };
  /* A cheap free point on the map. The corner scan above is thorough but far too slow to fit inside the 650 ms camera lock. */
  const freePoint = () => page.evaluate(() => {
    const hit = (x, y) => { const t = document.elementFromPoint(x, y); return t === map || (!!t && map.contains(t)); };
    const W = innerWidth, H = innerHeight;
    let best = null, bd = Infinity;
    for (let y = 60; y < H - 60; y += 32) for (let x = 40; x < W - 40; x += 32) {
      if (!hit(x, y) || !hit(x - 8, y) || !hit(x + 8, y)) continue;
      const d = Math.hypot(x - W / 2, y - H / 2);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  });
  const pick3 = c3 => page.evaluate(p => { const h = window.__vis3d.pick(p.x, p.y); return h ? { cell: h.cell, body: h.body } : null; }, c3);

  /* ---------------- S1-01 ---------------- */
  let base = await arm();
  let c = await centre();
  await tap(c.x, c.y, nextStamp()); CLK += 0.6;
  await s(240);
  let a1 = await sys();
  check('S1-01 a tap is one activation, one selection, and no descent', a1.acts === base.acts + 1 && a1.desc === base.desc && a1.view === base.view && a1.last === 'tap' && !!a1.probe,
    JSON.stringify({ acts: a1.acts - base.acts, desc: a1.desc - base.desc, view: base.view + '->' + a1.view, last: a1.last, probe: !!a1.probe }));

  /* ---------------- S1-02 ---------------- */
  await arm();
  let b2 = await sys();
  await pairAt(8, 200);
  let a2 = await sys();
  /* two taps are two activations (the first one selected); the descent is the one thing added on top */
  check('S1-02 a deliberate double tap is one committed descent — the live view went deeper', DEEPER.includes(a2.view) && a2.desc === b2.desc + 1 && a2.acts === b2.acts + 2 && a2.last === 'descend',
    JSON.stringify({ from: b2.view, to: a2.view, desc: a2.desc - b2.desc, acts: a2.acts - b2.acts }));

  /* S1-03/S1-04 read the OPENED PATCH, so the dive has to land on land (water opens the cells view, which deliberately
     snaps to a nearby ocean tile). Put the camera on a high, unsettled land tile first, then look for a pair of points at
     the exact distance whose cells are both land, both different, and both free of chrome. */
  /* Test-only: wait until the map camera has really arrived. flyToLand() asks for a flight and the renderer eases towards
     the target over many frames, so a fixed sleep is a guess about frame pacing: at 1400 the glide outlasted the 900 ms
     sleep and the cell probes were read from a camera still in flight. This only waits — no assertion depends on it. */
  const SETTLE_MS = 4000;
  const settleCam = async (maxMs) => {
    const t0 = Date.now();
    let calm = 0;
    while (Date.now() - t0 < (maxMs || SETTLE_MS)) {
      const moving = await page.evaluate(() => {
        try { if (typeof camMoving === 'function') return !!camMoving(); } catch (e) {}
        try { if (typeof trans !== 'undefined' && trans) return true; } catch (e) {}
        const c = window.__cam, W = typeof __planet !== 'undefined' ? __planet.W : NaN;
        if (!c) return true;
        /* A camera whose numbers are not finite has not been shown to have arrived: NaN makes every "close enough"
           comparison below false, so without this the wait reads a broken camera as calm. Refuse it — the wait then runs
           out, and its caller fails the case's setup instead of probing cells from an unknown camera. */
        const finite = v => typeof v === 'number' && Number.isFinite(v);
        if (!finite(W) || W <= 0 || !finite(c.cx) || !finite(c.cy) || !finite(c.z) || !finite(c.tcx) || !finite(c.tcy) || !finite(c.tz)) return true;
        const dx = (((c.tcx - c.cx) % W) + W * 1.5) % W - W / 2;
        return Math.abs(c.tz - c.z) > 0.002 || Math.abs(c.tcy - c.cy) > 0.01 || Math.abs(dx) > 0.01;
      });
      calm = moving ? 0 : calm + 1;
      if (calm >= 2) return true;              /* still on two consecutive reads, not merely between two frames */
      await s(60);
    }
    log('S1 note: the camera was still moving after ' + (maxMs || SETTLE_MS) + ' ms; the case that waits on it fails its setup instead of reading cells from a camera in flight');
    return false;
  };
  const flyToLand = async () => {
    const k = await page.evaluate(() => {
      const P = __planet, W = P.W;
      const settled = q => (P.settlements || []).some(st => { let dx = (st.k % W) - (q % W); dx -= W * Math.round(dx / W); return Math.hypot(dx, ((st.k / W) | 0) - ((q / W) | 0)) < 6; });
      let best = -1, bv = 0;
      for (let q = 0; q < P.N; q += 5) { if (P.elev[q] <= 30 || settled(q)) continue; if (P.elev[q] > bv) { bv = P.elev[q]; best = q; } }
      return best;
    });
    if (k < 0) return false;
    await page.evaluate(k => __flyTo(k, Math.max(__cam.tz, 6)), k);
    await s(900);
    return true;
  };
  const landPair = (p, dist) => page.evaluate(([p, dist]) => {
    const P = __planet, W = P.W, cell = (x, y) => __cellAt({ clientX: x, clientY: y });
    const free = (x, y) => { const t = document.elementFromPoint(x, y); return t === map || (!!t && map.contains(t)); };
    const land = k => k >= 0 && P.elev[k] > 0;
    const settled = k => (P.settlements || []).some(st => { let dx = (st.k % W) - (k % W); dx -= W * Math.round(dx / W); return Math.hypot(dx, ((st.k / W) | 0) - ((k / W) | 0)) < 5; });
    const half = Math.floor(dist / 2);
    for (let r = 0; r <= 240; r += 8) for (let a = 0; a < 360; a += 15) {
      const x = Math.round(p.x + Math.cos(a * Math.PI / 180) * r), y = Math.round(p.y + Math.sin(a * Math.PI / 180) * r);
      const A = { x: x - half, y }, B = { x: A.x + dist, y };
      if (!free(A.x, A.y) || !free(B.x, B.y)) continue;
      const ka = cell(A.x, A.y), kb = cell(B.x, B.y);
      if (ka !== kb && land(ka) && land(kb) && !settled(ka) && !settled(kb)) return { A, B, ka, kb, W };
    }
    return null;
  }, [p, dist]);
  /* What the page actually opened, read from the Patch itself rather than from the descent record. */
  const openedPatch = () => page.evaluate(() => { const p = window.__patch, W = __planet.W;
    return p ? { i: p.k % W, j: (p.k / W) | 0, k: p.k, land: p.land, elev: p.P.elev[p.k] > 0 } : null; });

  /* ---------------- S1-03 the FIRST tap's cell is the target ---------------- */
  /* Setup is a verdict, not a footnote. A flight that never started, or a camera that never arrived, means the cells that
     follow would be read from nowhere — so each fails this case explicitly and the case body is not run at all. */
  const name03 = 'S1-03 the descent opens the FIRST tap\'s cell, across a cell boundary';
  await arm();
  const flew3 = await flyToLand();
  const calm3 = flew3 ? await settleCam() : false;
  const freeP = await centreOf('map');
  const pr3 = flew3 && calm3 ? await landPair(freeP, 10) : null;
  if (!flew3) { check(name03, false, 'setup: flyToLand() found no unsettled land tile to dive at'); }
  else if (!calm3) { check(name03, false, 'setup: the camera had still not settled after ' + SETTLE_MS + ' ms, so no cell was read from an arrived camera'); }
  else if (!pr3) { check(name03, false, 'no free pair of land cells was found near the centre'); }
  else {
    /* the cells the two points really name, read at the same integers that are about to be sent */
    const sent3 = await page.evaluate(q => ({ a: __cellAt({ clientX: q.ax, clientY: q.ay }), b: __cellAt({ clientX: q.bx, clientY: q.by }) }), { ax: pr3.A.x, ay: pr3.A.y, bx: pr3.B.x, by: pr3.B.y });
    const b3 = await sys();
    await pairPts(pr3.A, pr3.B, 180);
    const a3 = await sys();
    const dest3 = await openedPatch();
    const W3 = pr3.W, want3 = { i: sent3.a % W3, j: (sent3.a / W3) | 0 }, other3 = { i: sent3.b % W3, j: (sent3.b / W3) | 0 };
    check(name03,
      sent3.a !== sent3.b && DEEPER.includes(a3.view) && a3.desc === b3.desc + 1 && a3.view === 'close' &&
      !!dest3 && dest3.k === sent3.a && dest3.land,
      JSON.stringify({ dispatched: [want3, other3], opened: dest3 ? { i: dest3.i, j: dest3.j } : null, view: a3.view, desc: a3.desc - b3.desc }));
  }

  /* ---------------- S1-04 a pair 24 px apart still crosses a boundary and opens the first cell ---------------- */
  const name04 = 'S1-04 a 24 px repeat that crosses a cell boundary still opens the first cell';
  await arm();
  const flew4 = await flyToLand();
  const calm4 = flew4 ? await settleCam() : false;
  const freeP4 = await centreOf('map');
  const pr4 = flew4 && calm4 ? await landPair(freeP4, 24) : null;
  if (!flew4) { check(name04, false, 'setup: flyToLand() found no unsettled land tile to dive at'); }
  else if (!calm4) { check(name04, false, 'setup: the camera had still not settled after ' + SETTLE_MS + ' ms, so no cell was read from an arrived camera'); }
  else if (!pr4) { check(name04, false, 'no free pair of land cells was found near the centre'); }
  else {
    const sent4 = await page.evaluate(q => ({ a: __cellAt({ clientX: q.ax, clientY: q.ay }), b: __cellAt({ clientX: q.bx, clientY: q.by }) }), { ax: pr4.A.x, ay: pr4.A.y, bx: pr4.B.x, by: pr4.B.y });
    const b4 = await sys();
    await pairPts(pr4.A, pr4.B, 180);
    const a4 = await sys();
    const dest4 = await openedPatch();
    const W4 = pr4.W, want4 = { i: sent4.a % W4, j: (sent4.a / W4) | 0 }, other4 = { i: sent4.b % W4, j: (sent4.b / W4) | 0 };
    check(name04,
      sent4.a !== sent4.b && DEEPER.includes(a4.view) && a4.desc === b4.desc + 1 && a4.view === 'close' && !!dest4 && dest4.k === sent4.a,
      JSON.stringify({ dispatched: [want4, other4], opened: dest4 ? { i: dest4.i, j: dest4.j } : null, view: a4.view, desc: a4.desc - b4.desc }));
  }

  /* ---------------- S1-05 the live cutoff, measured ---------------- */
  const pairsAt = async d => { await arm(); const b = await sys(); await pairAt(d, 200); const a = await sys(); return DEEPER.includes(a.view) && a.desc === b.desc + 1; };
  let lo = 2, hi = 60;
  for (let i = 0; i < 6; i++) { const mid = Math.round((lo + hi) / 2); if (await pairsAt(mid)) lo = mid; else hi = mid; }
  check('S1-05 the live pair cutoff, measured by bisection, is the radius the page ships', lo >= 26 && lo <= 34, JSON.stringify({ pairs_up_to: lo, refuses_at: hi }));

  /* ---------------- S1-06 every listed distance is really delivered, then the candidates are fitted to what happened ---------------- */
  const POS = [4, 8, 12, 16, 20, 24], NEG = [56, 72, 96, 128], CANDS = [30, 40, 48, 60, 80];
  const obs = {};
  for (const d of POS.concat(NEG)) {
    await arm();
    const b = await sys();
    await pairAt(d, 200);
    const a = await sys();
    obs[d] = DEEPER.includes(a.view) && a.desc === b.desc + 1;   /* measured, not assumed from the number */
  }
  /* A candidate radius R is allowed only if the page paired every delivered distance <= R and refused every one > R. */
  const tbl = CANDS.map(R => ({ R, matches: POS.concat(NEG).every(d => obs[d] === (d <= R)) }));
  const okCands = tbl.filter(t => t.matches).map(t => t.R);
  const smallest = okCands.length ? okCands[0] : null;
  check('S1-06 of 30/40/48/60/80 the smallest that pairs every repeat and refuses every second selection is the live one',
    Object.keys(obs).length === POS.length + NEG.length && smallest != null && smallest === 30 && lo === smallest,
    JSON.stringify({ delivered: obs, table: tbl, smallest, measured: lo }));

  /* ---------------- S1-07 two intentional selections ---------------- */
  const negs = [];
  for (const D of [60, 96]) {
    await arm();
    const b = await sys();
    await pairAt(D, 200);
    const a = await sys();
    negs.push({ d: D, pairs: a.desc !== b.desc || DEEPER.includes(a.view), acts: a.acts - b.acts, view: a.view });
  }
  check('S1-07 two intentional selections 60 and 96 px apart are two taps, never a descent',
    negs.every(n => !n.pairs && n.view === 'surface' && n.acts >= 2), JSON.stringify(negs));

  /* ---------------- S1-08 event time, not handler time ---------------- */
  await arm();
  let b8 = await sys();
  c = await centre();
  {
    const t0 = nextStamp(); CLK = t0 + 2.1;
    await tap(c.x - 4, c.y, t0);
    await s(60);
    await tap(c.x + 4, c.y, t0 + 1.5);                               /* 1500 ms of EVENT time, 60 ms of wall time */
    await s(260);
  }
  let a8a = await sys();
  await arm();
  let b8b = await sys();
  {
    const t0 = nextStamp(); CLK = t0 + 0.8;
    await tap(c.x - 4, c.y, t0);
    await s(700);                                                    /* 700 ms of wall time … */
    await tap(c.x + 4, c.y, t0 + 0.15);                              /* … and 150 ms of event time */
    await s(260);
  }
  let a8b = await sys();
  check('S1-08 the pair window is event time in both directions',
    a8a.desc === b8.desc && !DEEPER.includes(a8a.view) && a8b.desc === b8b.desc + 1 && DEEPER.includes(a8b.view),
    JSON.stringify({ farApartInEventTime: { desc: a8a.desc - b8.desc, view: a8a.view }, closeInEventTime: { desc: a8b.desc - b8b.desc, view: a8b.view } }));

  /* ---------------- S1-09 a refused request is neither a descent nor an activation, and the lock is proved ----------------
     The old test ended up in the cells view, where the map is not in gesture mode at all, so its silence proved nothing.
     Here the lock is produced the way a player produces it: a real descent, then a wheel out of it (both start the 650 ms
     camera lock). Inside the window the first tap of the pair must still be honoured (+1 activation, a tap, not a
     selection), the paired second tap must add nothing, and the same pair after the window must zoom — so the refusal
     is the lock and not a lost or unhandled gesture. */
  {
    /* The window is 650 ms and the pair itself costs ~300 ms, so on a loaded machine the pair can arrive late through no
       fault of the page. Each attempt is only accepted if it landed inside the window; a late one is retried, never
       counted as a refusal. If no attempt lands, the check says so rather than pretending the product refused. */
    await arm();
    let c9 = await freePoint();
    let at = null;
    const dts = [];
    for (let attempt = 0; attempt < 3 && !at; attempt++) {
      await arm();
      const b9a = await sys();
      await pairAt(8, 200);                                           /* a real descent */
      const d9 = await sys();
      await s(400);                                                   /* let the descent's own lock expire */
      await wheel(240, 0);                                            /* out of the close-up: back to the surface */
      const stillFree = await page.evaluate(p => { const t = document.elementFromPoint(p.x, p.y); return !!t && (t === map || map.contains(t)); }, c9);
      if (!stillFree) c9 = await freePoint();
      /* DIR-D252: the lock is started and proved in ONE page call, because every round trip between the wheel and the
         pair eats the 650 ms the case is about. The first #zin click is a real zoom request (honoured, and it starts the
         lock); the second lands inside the lock and must be refused (tz1 === tz0). The state captured between the two is
         the state the pair will see. */
      const lock = await page.evaluate(() => {
        const snap = () => ({ view: __sys().view, tz: +(+__cam.tz).toFixed(2), acts: __activations.count, last: __activations.last, desc: __descentCount });
        const b = document.getElementById('zin');
        b.click();                                        /* a zoom request: honoured, and the 650 ms lock starts here */
        const mid = snap();
        b.click();                                        /* inside the lock: refused */
        const tz1 = +(+__cam.tz).toFixed(2);
        return { mid, tz1, at: performance.now() };
      });
      const tz0 = lock.mid.tz, tz1 = lock.tz1;
      const b9 = Object.assign(await sys(), { tz: lock.mid.tz, acts: lock.mid.acts, last: lock.mid.last, desc: lock.mid.desc, view: lock.mid.view });
      const lockedAt = Date.now();                                    /* the pair's own dispatch time; the lock started at the click above */
      await pairAt(6, 20, { at: c9, wait: 20 });                      /* inside the same window */
      const a9 = await sys();
      const dt = Date.now() - lockedAt;
      dts.push(dt);
      /* An attempt counts when the pair was refused: one activation (the first, honoured tap), no zoom, no descent. At
         tz 10.2 the end of the scale is not in reach, so the lock is the only thing that can refuse it — and that the
         lock was on is measured independently by the refused #zin above (tz0 === tz1). A late attempt zooms; it is the
         harness that missed the window, so it is retried rather than read as a refusal. */
      if (a9.view === 'surface' && a9.tz === b9.tz && a9.desc === b9.desc && a9.acts === b9.acts + 1 && a9.last === 'tap') at = { b9a, d9, tz0, tz1, b9, a9, dt };
      else await s(700);                                              /* it arrived late: let the lock end before the retry */
    }
    if (!at) check('S1-09 a refused request (camera locked) is neither a descent nor an activation', false, 'no attempt produced the refusal pattern; the pair zoomed every time (dts ' + JSON.stringify(dts) + ')');
    else {
      const { b9a, d9, tz0, tz1, b9, a9, dt } = at;
      await s(720);                                                   /* past the window */
      const b9b = await sys();
      await pairAt(6, 60, { at: c9, wait: 240 });
      const a9b = await sys();
      check('S1-09 a refused request (camera locked) is neither a descent nor an activation, and the same pair zooms once the lock is over',
        d9.desc === b9a.desc + 1 && b9.view === 'surface' && b9b.view === 'surface' && tz1 === tz0 &&
        a9.view === 'surface' && a9.desc === b9.desc && a9.acts === b9.acts + 1 && a9.last === 'tap' &&
        a9b.desc === b9b.desc && a9b.acts === b9b.acts + 2 && a9b.last === 'zoom' && a9b.tz > b9b.tz + 0.05,
        JSON.stringify({ lockedForMs: dt, attempts: dts, zoomWhileLocked: [tz0, tz1], atLock: { view: a9.view, desc: a9.desc - b9.desc, acts: a9.acts - b9.acts, last: a9.last },
          afterLock: { view: a9b.view, desc: a9b.desc - b9b.desc, acts: a9b.acts - b9b.acts, last: a9b.last, tz: [b9b.tz, a9b.tz] } }));
    }
  }

  /* ---------------- S1-10 a zoom-only double tap ---------------- */
  await arm();
  await wheel(240); await wheel(240);                                /* down from the top of the range, still on the surface */
  const b10 = await sys();
  await pairAt(8, 200);
  const a10 = await sys();
  check('S1-10 a double tap that only zooms is not a descent',
    b10.view === 'surface' && a10.view === 'surface' && a10.desc === b10.desc && a10.tz > b10.tz + 0.5 && a10.acts === b10.acts + 2 && a10.last === 'zoom',
    JSON.stringify({ view: a10.view, tz: [b10.tz, a10.tz], desc: a10.desc - b10.desc, acts: a10.acts - b10.acts, last: a10.last }));

  /* ---------------- S1-11 tap → drag → tap (and a view change) ---------------- */
  await arm();
  const b11 = await sys();
  c = await centre();
  {
    const t0 = nextStamp(); CLK = t0 + 1;
    await tap(c.x - 4, c.y, t0);
    await touch('touchStart', [{ x: c.x, y: c.y, id: 1 }], t0 + 0.05);
    for (let i = 1; i <= 4; i++) { await touch('touchMove', [{ x: c.x + i * 14, y: c.y, id: 1 }], t0 + 0.05 + i * 0.02); await s(16); }
    await touch('touchEnd', [], t0 + 0.17);
    await s(70);
    await tap(c.x + 4, c.y, t0 + 0.22);
    await s(300);
  }
  const a11 = await sys();
  check('S1-11 a drag between two taps ends the pair, so the second tap is a new one',
    a11.view === 'surface' && a11.desc === b11.desc && a11.acts === b11.acts + 2, JSON.stringify({ view: a11.view, desc: a11.desc - b11.desc, acts: a11.acts - b11.acts }));

  /* ---------------- S1-12 tap → pinch → tap (mid zoom, so the pinch itself has no end-of-scale to dive through) ---------------- */
  await arm();
  await wheel(240); await wheel(240);
  const b12 = await sys();
  c = await centre();
  {
    const t0 = nextStamp(); CLK = t0 + 1;
    await tap(c.x - 4, c.y, t0);
    await touch('touchStart', [{ x: c.x - 60, y: c.y, id: 1 }, { x: c.x + 60, y: c.y, id: 2 }], t0 + 0.06);
    for (let i = 1; i <= 4; i++) { const g = Math.max(8, 60 - i * 13); await touch('touchMove', [{ x: c.x - g, y: c.y, id: 1 }, { x: c.x + g, y: c.y, id: 2 }], t0 + 0.06 + i * 0.02); await s(16); }
    await touch('touchEnd', [], t0 + 0.18);
    await s(70);
    await tap(c.x + 4, c.y, t0 + 0.24);
    await s(320);
  }
  const a12 = await sys();
  check('S1-12 a pinch between two taps ends the pair, so the second tap is a new one',
    a12.desc === b12.desc && a12.acts === b12.acts + 2 && !DEEPER.includes(a12.view), JSON.stringify({ view: a12.view, desc: a12.desc - b12.desc, acts: a12.acts - b12.acts, tz: a12.tz }));

  /* ---------------- S1-13 the 3D canvas keeps the same contract ---------------- */
  {
    await page.evaluate(() => { const b = document.querySelector('#views [data-v="globe"]'); if (b) b.click(); });
    await s(600);
    const tray = await page.evaluate(() => { const b = document.querySelector('.ls-dockbtn[data-dock="atlas"]'); if (b && !window.__lsTray) b.click(); return window.__lsTray || null; });
    await s(300);
    const on = await page.evaluate(() => { const b = document.getElementById('btn3d'); if (b) b.click(); return !!b; });
    await s(4200);
    const st13 = await page.evaluate(() => ({ active: window.__vis3d && window.__vis3d.active(), view: __sys().view, desc: __descentCount, acts: __activations.count }));
    const rc3 = await centreOf('map3d');
    /* two taps 28 px apart, so the two cells they name are several cells apart and drift cannot be mistaken for a win */
    const picks = await page.evaluate(p => ({ a: window.__vis3d.pick(p.x - 14, p.y), b: window.__vis3d.pick(p.x + 14, p.y), W: __planet.W }), rc3);
    if (!on || !st13.active) { check('S1-13 the 3D canvas keeps the map\'s contract (first cell, committed descent)', false, 'the 3D layer did not start: ' + JSON.stringify({ on, st13, tray })); }
    else {
      /* The cell the FIRST tap really picked, read by the page's own pick at the moment of that release — the two taps are
         only 28 px apart and on the globe that can be one cell, so a tolerance cannot tell them apart. */
      await page.evaluate(() => { window.__firstPick = null; const el = document.getElementById('map3d');
        const h = ev => { if (window.__firstPick == null) { const p = window.__vis3d.pick(ev.clientX, ev.clientY); if (p && p.cell >= 0) window.__firstPick = p.cell; } };
        el.addEventListener('pointerup', h, true); window.__firstPickOff = () => el.removeEventListener('pointerup', h, true); });
      await pairPts({ x: rc3.x - 14, y: rc3.y }, { x: rc3.x + 14, y: rc3.y }, 180, 500);
      const firstPick = await page.evaluate(() => { const v = window.__firstPick; if (window.__firstPickOff) try { window.__firstPickOff(); } catch (e) {} return v; });
      const a13 = await page.evaluate(() => ({ view: __sys().view, desc: __descentCount, acts: __activations.count, d: __lastDescent || null }));
      const cellOf = k => (k != null && k >= 0 ? { i: k % picks.W, j: (k / picks.W) | 0 } : null);
      const want = cellOf(picks.a && picks.a.cell), other = cellOf(picks.b && picks.b.cell), got = a13.d ? a13.d.cell : null;
      /* The globe turns under the reading, so a cell can be off by one; the SCREEN POINT the record names cannot. The
         record's `from` is where the first tap was, so if the second tap had driven the descent it would be 28 px away. */
      const geo = await page.evaluate(() => { const el = document.getElementById('map3d'), r = el.getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width, h: r.height, cw: el.width, ch: el.height }; });
      const cx0 = (rc3.x - 14 - geo.left) / geo.w * geo.cw, cy0 = (rc3.y - geo.top) / geo.h * geo.ch;
      const fx = a13.d && a13.d.from ? a13.d.from.x : null, fy = a13.d && a13.d.from ? a13.d.from.y : null;
      const cx1 = (rc3.x + 14 - geo.left) / geo.w * geo.cw;
      const fromFirst = fx != null && Math.abs(fx - cx0) <= 4 && Math.abs(fy - cy0) <= 4;
      const notSecond = fx != null && Math.abs(fx - cx1) > 12;   /* the second tap is 28 px away: if it had decided, this would be false */
      const nearFirst = !!want && !!got && Math.abs(got.i - want.i) <= 2 && got.j === want.j;
      /* The DESTINATION is the opened Patch, not the descent record: its cell must be the first tap's, and its subjects
         must be the lineages the world really has on that cell. */
      const p13 = await page.evaluate(() => { const p = window.__patch; if (!p) return null; const W = __planet.W;
        const sub = (p.lineages || []).map(l => l.id).sort();
        const ids = __planet.animals.filter(a => a.land === (p.P.elev[p.k] > 0) && a.cover[p.k] > 0.01).map(a => a.id).sort();
        return { k: p.k, i: p.k % W, j: (p.k / W) | 0, land: p.land, elev: p.P.elev[p.k] > 0, sub, ids }; });
      const patchFirst = !!p13 && firstPick != null && p13.k === firstPick;
      const patchSubject = !!p13 && p13.land === p13.elev && JSON.stringify(p13.sub) === JSON.stringify(p13.ids);
      check('S1-13 the 3D canvas keeps the map\'s contract (first cell, committed descent, and the opened Patch)',
        a13.desc === st13.desc + 1 && a13.view === 'close' && fromFirst && notSecond && nearFirst && patchFirst && patchSubject,
        JSON.stringify({ view: st13.view + '->' + a13.view, desc: a13.desc - st13.desc, picks: [picks.a && picks.a.cell, picks.b && picks.b.cell], first: want, second: other, recorded: got,
          patch: p13 ? { i: p13.i, j: p13.j, subjects: p13.sub, world: p13.ids } : null, firstPick, from: [fx, fy], firstTapAt: [Math.round(cx0), Math.round(cy0)] }));
      await page.evaluate(() => { const b = document.getElementById('btn3d'); if (b) b.click(); });
      await s(600);
    }
  }

  /* ---------------- S1-17 (A01; S1-11 on the 3D canvas) a drag ends the pending pair ---------------- */
  {
    const st = await enter3d();
    const c3 = st ? await centreOf('map3d') : null;
    const hit = c3 ? await pick3(c3) : null;
    if (!st || !hit || !(hit.cell >= 0)) { check('S1-17 a drag between two taps on the 3D canvas ends the pair', false, 'the 3D layer or a picked cell was not available: ' + JSON.stringify({ st, hit })); }
    else {
      const b17 = await sys();
      const t17 = nextStamp(); CLK = t17 + 1;
      await tap(c3.x - 4, c3.y, t17);
      await s(30);
      await touch('touchStart', [{ x: c3.x, y: c3.y, id: 1 }], t17 + 0.05);
      for (let i = 1; i <= 4; i++) { await touch('touchMove', [{ x: c3.x + i * 15, y: c3.y, id: 1 }], t17 + 0.05 + i * 0.02); await s(16); }
      await touch('touchEnd', [], t17 + 0.15);
      await s(50);
      await tap(c3.x + 4, c3.y, t17 + 0.2);
      await s(340);
      const a17 = await sys();
      check('S1-17 (A01) a drag between two taps on the 3D canvas ends the pair, so the second tap is a new one',
        a17.view === 'globe' && a17.desc === b17.desc && a17.acts === b17.acts + 2,
        JSON.stringify({ view: b17.view + '->' + a17.view, desc: a17.desc - b17.desc, acts: a17.acts - b17.acts }));
    }
    await leave3d();
  }

  /* ---------------- S1-18 (A02; S1-12 on the 3D canvas) a two-finger gesture is never a tap ---------------- */
  {
    const st = await enter3d();
    const c3 = st ? await centreOf('map3d') : null;
    const hit = c3 ? await pick3(c3) : null;
    if (!st || !hit || !(hit.cell >= 0)) { check('S1-18 two fingers are not a tap on the 3D canvas', false, 'the 3D layer or a picked cell was not available: ' + JSON.stringify({ st, hit })); }
    else {
      const b18 = await sys();
      const t18 = nextStamp(); CLK = t18 + 1;
      await touch('touchStart', [{ x: c3.x - 40, y: c3.y, id: 1 }, { x: c3.x + 40, y: c3.y, id: 2 }], t18);
      await s(50);
      await touch('touchEnd', [], t18 + 0.1);
      await s(220);
      const a18 = await sys();
      check('S1-18 (A02) two fingers lifted without moving are not a tap on the 3D canvas',
        a18.view === 'globe' && a18.desc === b18.desc && a18.acts === b18.acts,
        JSON.stringify({ view: a18.view, desc: a18.desc - b18.desc, acts: a18.acts - b18.acts }));
      const b18b = await sys();
      const t18b = nextStamp(); CLK = t18b + 1;
      await touch('touchStart', [{ x: c3.x - 40, y: c3.y, id: 1 }, { x: c3.x + 40, y: c3.y, id: 2 }], t18b);
      await s(40);
      /* one finger moves, so the loader sees ONE two-pointer move and adds exactly 8 — the number the old > 8 guard let through */
      await touch('touchMove', [{ x: c3.x - 32, y: c3.y, id: 1 }, { x: c3.x + 40, y: c3.y, id: 2 }], t18b + 0.05);
      await s(40);
      await touch('touchEnd', [], t18b + 0.12);
      await s(220);
      const a18b = await sys();
      check('S1-18 (A02) one pinch move of exactly the 8 px the old guard waved through is not a tap either',
        a18b.view === 'globe' && a18b.desc === b18b.desc && a18b.acts === b18b.acts,
        JSON.stringify({ view: a18b.view, desc: a18b.desc - b18b.desc, acts: a18b.acts - b18b.acts }));
    }
    await leave3d();
  }

  /* ---------------- S1-19 (A03) every other action ends the pending 3D pair ---------------- */
  {
    const st = await enter3d();
    const c3 = st ? await centreOf('map3d') : null;
    const hit = c3 ? await pick3(c3) : null;
    if (!st || !hit || !(hit.cell >= 0)) { check('S1-19 another action ends the pending 3D pair', false, 'the 3D layer or a picked cell was not available: ' + JSON.stringify({ st, hit })); }
    else {
      const cases = [
        ['a zoom button', () => page.evaluate(() => { const b = document.getElementById('zin'); if (!b) throw new Error('no #zin'); b.click(); return 'zin'; })],
        ['a view change', () => page.evaluate(() => { setView('surface'); setView('globe'); return 'view'; })],
        ['a world replacement', () => page.evaluate(() => { const i = (cur + 1) % system.bodies.length; /* duet-R76 (CLAUDE-R485): since M1-L02 (10378bff) switchTo on an unclaimed body only opens its preview card, so the probe claims the next body first (as the claim does: claimed, then its world built) and the replacement is a real one */ if (!system.bodies[i].claimed) { system.bodies[i].claimed = true; ensurePlanet(system.bodies[i]); } if (switchTo(i) === false) throw new Error('switchTo refused body ' + i); return i; })],
        ['a disable and re-enable', () => page.evaluate(async () => { window.__vis3d.disable(); await new Promise(r => setTimeout(r, 120)); await window.__vis3d.enable(); return 'toggled'; })]
      ];
      for (const [what, act] of cases) {
        await enter3d();
        const c = await centreOf('map3d');
        const on = await page.evaluate(() => ({ a: !!(window.__vis3d && window.__vis3d.active()), v: __sys().view }));
        const b = await sys();
        const t = nextStamp(); CLK = t + 1;
        await tap(c.x - 4, c.y, t);
        await s(40);
        let err = null; try { await act(); } catch (e) { err = String(e && e.message || e); }
        await s(200);
        await tap(c.x + 4, c.y, t + 0.3);
        await s(320);
        const a = await sys();
        check('S1-19 (A03) ' + what + ' ends the pending 3D pair', !err && on.a && a.view === 'globe' && a.desc === b.desc,
          JSON.stringify({ err, view: a.view, on3d: on.a, desc: a.desc - b.desc, acts: a.acts - b.acts }));
      }

      /* A03b (DIR-D216): an action that leaves the view alone still has to end the pair. "No descent" is not the proof:
         a stale pair can also go unnoticed when the next tap lands beyond the radius. The proof is that the tap after the
         action is recorded as a NEW first tap — it counts as a tap, and a second tap on the same cell then pairs with it
         and goes deeper. That can only happen if the first one was stored after the action cleared the old pair. */
      /* DIR-D227: the control also proves the action itself happened. A button that opens nothing and a wheel that moves
         no zoom are not evidence that an action ended the pair, so each case returns what it observed (`acted`) and the
         assertion requires it. `S1_A03B_PLANT=noop|nowheel` runs the same control against a deliberate no-op — the suite
         must go red for exactly the case the plant removes, which is how these clauses are shown to bite. */
      const PLANT3 = process.env.S1_A03B_PLANT || '';
      const pairCases = [
        ['an ordinary non-navigation button', async () => {
          const b = await page.evaluate(() => {
            /* the shell's dock is the visible button on a phone; the panel strip is the wide-screen opener */
            const dockB = document.querySelector('.ls-dockbtn[data-dock="atlas"]');
            const phone = !!(dockB && dockB.getClientRects().length);
            const e = phone ? dockB : document.querySelector('.fr-icon[data-tab="tools"]');
            if (!e) throw new Error('no panel opener'); const r = e.getBoundingClientRect();
            return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), sel: phone ? '.ls-dockbtn[data-dock="atlas"]' : '.fr-icon[data-tab="tools"]' };
          });
          /* the plant is a genuine no-op: the opener exists and is pressed, and it opens nothing */
          if (PLANT3 === 'noop') await page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.disabled = true; }, b.sel);
          await page.mouse.click(b.x, b.y);
          await s(240);
          if (PLANT3 === 'noop') await page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.disabled = false; }, b.sel);
          const open = await page.evaluate(() => { const sh = document.getElementById('sheet');
            return !!(document.querySelector('.ls-tray:not([hidden])') || (sh && !sh.hidden && sh.dataset.tab)); });
          await page.evaluate(() => { if (window.__lsShell) window.__lsShell.setTray(null); if (window.__sheet) window.__sheet(null); });   /* the panel itself is not the action under test */
          await s(220);
          return { acted: open, note: open ? 'a panel opened, then closed' : 'the opener did nothing' };
        }],
        ['a wheel zoom that keeps the view', async c3 => {
          /* a scale change starts a 650 ms camera lock, and the lock swallows wheels: wait it out, or the case would
             "pass" on a wheel the product never acted on (the old control did, because it never required a zoom) */
          await s(820);
          /* in globe view the wheel moves the globe's own target zoom (tgz), not the surface camera's z/tz: a control
             that only read z/tz could not see a globe wheel at all */
          /* the globe's wheel zoom lives in the WebGL layer, so the layer reports it: dist is the camera's
             distance to the globe; the app's own camera fields are read beside it for the 2D path */
          const read = () => page.evaluate(() => ({ view: __sys().view, z: +(+__cam.z).toFixed(3), tz: +(+__cam.tz).toFixed(3), tgz: +(+__cam.tgz).toFixed(3),
            dist: (() => { const s = window.__vis3d && window.__vis3d.zoomState ? window.__vis3d.zoomState() : null; return s && s.dist != null ? s.dist : null; })() }));
          const before = await read();
          await page.mouse.move(c3.x, c3.y);
          await page.mouse.wheel(0, PLANT3 === 'nowheel' ? 0 : -120);
          await s(280);
          const after = await read();
          return { acted: (after.z !== before.z || after.tz !== before.tz || after.tgz !== before.tgz || after.dist !== before.dist) && after.view === before.view,
            note: before.z + '->' + after.z + ' tz ' + before.tz + '->' + after.tz + ' tgz ' + before.tgz + '->' + after.tgz + ' dist ' + before.dist + '->' + after.dist + ' ' + before.view + '->' + after.view };
        }]
      ];
      for (const [what, act] of pairCases) {
        await enter3d();
        const c3 = await centreOf('map3d');
        const on = await page.evaluate(() => ({ a: !!(window.__vis3d && window.__vis3d.active()), v: __sys().view }));
        const t1 = nextStamp(); CLK = t1 + 4;
        await tap(c3.x, c3.y, t1);
        await s(80);
        const mid = await sys();
        let err = null, got = { acted: false, note: '' };
        try { got = await act(c3); } catch (e) { err = String(e && e.message || e); }
        await s(140);
        await tap(c3.x, c3.y, t1 + 0.32);            /* inside the pair window: a stale pair would complete here */
        await s(320);
        const fresh = await sys();
        const under = await pick3(c3);
        await tap(c3.x, c3.y, t1 + 0.44);            /* pairs only if the tap above was stored as a new first tap */
        await s(380);
        const proof = await sys();
        check('S1-19 (A03b) ' + what + ' ends the pair, so the next tap makes a new selection',
          !err && on.a && got.acted === true && fresh.acts === mid.acts + 1 && fresh.last === 'tap' && fresh.desc === mid.desc && fresh.view === 'globe' &&
            proof.desc === mid.desc + 1 && DEEPER.includes(proof.view),
          JSON.stringify({ err, acted: got.acted, note: got.note, view: fresh.view, acts: fresh.acts - mid.acts, last: fresh.last, desc: fresh.desc - mid.desc,
            then: { view: proof.view, desc: proof.desc - mid.desc }, cell: under && under.cell }));
        if (!DEEPER.includes(proof.view)) await page.evaluate(() => { const b = document.getElementById('btn3d'); if (b && window.__vis3d && window.__vis3d.active() && !window.__vis3d.handles(curView())) b.click(); });
        await leave3d();
      }
    }
    await leave3d();
  }

  /* ---------------- S1-14 a second pointer neither overwrites the tap nor presses the button ---------------- */
  {
    const btn = await tapStartProbe();
    if (!btn) { check('S1-14 a second pointer neither overwrites the tap nor presses the button', false, 'no hittable button found'); }
    else {
      await touch('touchStart', [{ x: btn.x, y: btn.y, id: 1 }], Date.now() / 1000);
      await s(60);
      const one = await page.evaluate(() => window.__fingerCount());
      await touch('touchStart', [{ x: btn.x, y: btn.y, id: 1 }, { x: btn.x, y: btn.y - 120, id: 2 }], Date.now() / 1000 + 0.06);
      await s(60);
      const two = await page.evaluate(() => window.__fingerCount());
      await touch('touchEnd', [{ x: btn.x, y: btn.y, id: 1 }], Date.now() / 1000 + 0.12);   /* finger 2 stays, finger 1 lifts */
      await s(60);
      await touch('touchEnd', [], Date.now() / 1000 + 0.18);
      await s(420);
      const after = await tapStartProbe();
      check('S1-14 a second pointer neither overwrites the tap nor presses the button',
        one === 1 && two === 2 && after && after.pressed === btn.pressed && after.tray === btn.tray && (await page.evaluate(() => window.__fingerCount())) === 0,
        JSON.stringify({ fingers: [one, two], button: btn.id, pressed: [btn.pressed, after && after.pressed], tray: [btn.tray, after && after.tray] }));
    }
  }

  /* ---------------- S1-15 a lost capture releases the finger (injected: there is no CDP event for it) ---------------- */
  {
    c = await centre();
    await page.evaluate(() => { window.__ids = []; if (!window.__idsHooked) { window.__idsHooked = 1; document.addEventListener('pointerdown', e => window.__ids.push(e.pointerId), true); } });
    await touch('touchStart', [{ x: c.x, y: c.y, id: 1 }], Date.now() / 1000);
    await s(80);
    const down = await page.evaluate(() => ({ f: window.__fingerCount(), p: window.__canvasPointers(), ids: window.__ids.slice() }));
    /* the browser sends this event with the id it gave the pointer; the test uses that same id */
    await page.evaluate(ids => { const list = ids.length ? ids : [1, 2, 3, 4, 5, 6, 7, 8]; for (const id of list) map.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: id, bubbles: true })); }, down.ids);
    await s(80);
    const after = await page.evaluate(() => ({ f: window.__fingerCount(), p: window.__canvasPointers() }));
    await touch('touchEnd', [], Date.now() / 1000 + 0.1);
    await s(420);
    const busy = await page.evaluate(() => window.__fingerBusy());
    check('S1-15 a lost pointer capture releases the finger and the canvas pointer (event injected, no CDP equivalent)',
      down.f === 1 && down.p === 1 && after.f === 0 && after.p === 0 && busy === false,
      JSON.stringify({ down, after, busy }));
  }

  /* ---------------- S1-16 the seam is a reading, populated and nested ---------------- */
  {
    await arm();
    const before16 = await sys();
    await pairAt(8, 200);                                  /* a real descent, so both records are populated */
    const live = await page.evaluate(() => {
      const a = __activations, d = __lastDescent;
      window.__old = { a, d };
      return { acts: a.count, last: a.last, atLen: a.at.length, d: d ? { n: d.n, i: d.cell ? d.cell.i : null, j: d.cell ? d.cell.j : null } : null,
        frozen: Object.isFrozen(a) && Object.isFrozen(a.at) && !!d && Object.isFrozen(d) && !!d.cell && Object.isFrozen(d.cell) && !!d.from && Object.isFrozen(d.from) };
    });
    const ro = await page.evaluate(() => {
      const before = { acts: __activations.count, atLen: __activations.at.length, at: __activations.at.slice(), d: __lastDescent ? __lastDescent.n : null };
      try { window.__activations = { count: 999, last: 'forged', at: [] }; } catch (e) {}
      try { window.__lastDescent = { n: 999, cell: { i: 0, j: 0 } }; } catch (e) {}
      try { window.__descentCount = 999; } catch (e) {}
      let pushed = 0; try { __activations.at.push(1); pushed = 1; } catch (e) {}
      return { acts: __activations.count, atLen: __activations.at.length, sameAt: JSON.stringify(__activations.at.slice()) === JSON.stringify(before.at),
        d: __lastDescent ? __lastDescent.n : null, forged: __activations.last === 'forged', pushed, before };
    });
    await arm();
    await pairAt(8, 200);                                  /* a second descent: the older snapshot must not move */
    const after = await page.evaluate(() => {
      const old = window.__old;
      return { sameObjectA: old.a === __activations, sameObjectD: old.d === __lastDescent,
        oldActs: old.a.count, nowActs: __activations.count, oldAtLen: old.a.at.length, nowAtLen: __activations.at.length,
        oldDn: old.d ? old.d.n : null, nowDn: __lastDescent ? __lastDescent.n : null,
        oldFrozen: Object.isFrozen(old.a) && Object.isFrozen(old.a.at) && Object.isFrozen(old.d) && Object.isFrozen(old.d.cell) };
    });
    check('S1-16 the seam is a read-only reading: populated and nested snapshots are frozen, and an older one does not move',
      !!live.d && live.d.n === before16.desc + 1 && live.atLen > 0 && live.frozen &&
      ro.acts === live.acts && ro.atLen === live.atLen && ro.d === live.d.n && ro.sameAt && !ro.forged && ro.pushed === 0 &&
      after.oldActs === live.acts && after.oldAtLen === live.atLen && after.nowActs > after.oldActs && after.nowDn > after.oldDn &&
      after.oldFrozen && !after.sameObjectA && !after.sameObjectD,
      JSON.stringify({ live, ro, after }));
  }

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
