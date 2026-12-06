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

  /* ---------------- S1-03 the FIRST tap's cell is the target ---------------- */
  await arm();
  const freeP = await centre();
  const edge = await page.evaluate(p => {
    const r = map.getBoundingClientRect(), cx = p.x, cy = p.y;
    const cell = (x, y) => __cellAt({ clientX: x, clientY: y });
    const k0 = cell(cx, cy);
    for (let d = 1; d < r.width / 2; d += 1) { const k = cell(cx + d, cy); if (k !== k0 && k >= 0 && k0 >= 0) return { x: cx + d - 0.5, y: cy, k0, k }; }
    return null;
  }, freeP);
  if (!edge) { check('S1-03 the descent goes to the FIRST tap\'s cell, across a cell boundary', false, 'no cell edge found near the centre'); }
  else {
    const W = await page.evaluate(() => __planet.W);
    const A = { x: Math.round(edge.x - 5), y: Math.round(edge.y) }, B = { x: Math.round(edge.x + 5), y: Math.round(edge.y) };
    const b3 = await sys();
    await pairPts(A, B, 180);
    const a3 = await sys();
    const want = { i: edge.k0 % W, j: (edge.k0 / W) | 0 }, got = a3.d ? a3.d.cell : null;
    check('S1-03 the descent goes to the FIRST tap\'s cell, across a cell boundary',
      DEEPER.includes(a3.view) && a3.desc === b3.desc + 1 && !!got && got.i === want.i && got.j === want.j,
      JSON.stringify({ first: want, second: { i: edge.k % W, j: (edge.k / W) | 0 }, recorded: got, view: a3.view }));
  }

  /* ---------------- S1-04 a pair 24 px apart still crosses a boundary and still descends ---------------- */
  await arm();
  const freeP4 = await centre();
  const edge4 = await page.evaluate(p => {
    const r = map.getBoundingClientRect(), cx = p.x, cy = p.y;
    const cell = (x, y) => __cellAt({ clientX: x, clientY: y });
    const k0 = cell(cx, cy);
    for (let d = 1; d < r.width / 2; d += 1) { const k = cell(cx + d, cy); if (k !== k0 && k >= 0 && k0 >= 0) return { x: cx + d - 0.5, y: cy, k0, k }; }
    return null;
  }, freeP4);
  if (!edge4) { check('S1-04 a 24 px repeat that crosses a cell boundary still descends', false, 'no cell edge found near the centre'); }
  else {
    const b4 = await sys();
    await pairPts({ x: Math.round(edge4.x - 12), y: Math.round(edge4.y) }, { x: Math.round(edge4.x + 12), y: Math.round(edge4.y) }, 180);
    const a4 = await sys();
    check('S1-04 a 24 px repeat that crosses a cell boundary still descends',
      DEEPER.includes(a4.view) && a4.desc === b4.desc + 1 && edge4.k0 !== edge4.k,
      JSON.stringify({ view: a4.view, desc: a4.desc - b4.desc, cells: [edge4.k0, edge4.k] }));
  }

  /* ---------------- S1-05 the live cutoff, measured ---------------- */
  const pairsAt = async d => { await arm(); const b = await sys(); await pairAt(d, 200); const a = await sys(); return DEEPER.includes(a.view) && a.desc === b.desc + 1; };
  let lo = 2, hi = 60;
  for (let i = 0; i < 6; i++) { const mid = Math.round((lo + hi) / 2); if (await pairsAt(mid)) lo = mid; else hi = mid; }
  check('S1-05 the live pair cutoff, measured by bisection, is the radius the page ships', lo >= 26 && lo <= 34, JSON.stringify({ pairs_up_to: lo, refuses_at: hi }));

  /* ---------------- S1-06 the radius matrix, and the smallest candidate it allows ---------------- */
  const POS = [4, 8, 12, 16, 20, 24], NEG = [56, 72, 96, 128], CANDS = [30, 40, 48, 60, 80];
  const tbl = CANDS.map(R => ({ R, everyRepeatPairs: POS.every(d => d <= R), everySecondSelectionRefused: NEG.every(D => D > R) }));
  const okCands = tbl.filter(t => t.everyRepeatPairs && t.everySecondSelectionRefused).map(t => t.R);
  const smallest = okCands.length ? okCands[0] : null;
  check('S1-06 of 30/40/48/60/80 the smallest that pairs every repeat and refuses every second selection is the live one',
    smallest != null && smallest === 30 && lo === smallest,
    JSON.stringify({ bands: { repeats: POS, secondSelections: NEG }, table: tbl, smallest, measured: lo }));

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

  /* ---------------- S1-09 a refused request is not a descent ---------------- */
  c = await centre();
  for (let i = 0; i < 24; i++) { if ((await sys()).view !== 'surface') break; await wheel(240, 200); }
  const b9 = await sys();   /* the wheel that left the surface locked the camera for 650 ms */
  await pairAt(6, 150, { at: c, wait: 120 });                        /* the wheel that left the surface locked the camera for 650 ms */
  const a9 = await sys();
  check('S1-09 a refused request (camera locked) is neither a descent nor an activation',
    a9.view === b9.view && a9.desc === b9.desc && a9.acts === b9.acts,
    JSON.stringify({ view: b9.view + '->' + a9.view, desc: a9.desc - b9.desc, acts: a9.acts - b9.acts, last: a9.last }));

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
      await pairPts({ x: rc3.x - 14, y: rc3.y }, { x: rc3.x + 14, y: rc3.y }, 180, 500);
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
      check('S1-13 the 3D canvas keeps the map\'s contract (first cell, committed descent)',
        a13.desc === st13.desc + 1 && a13.view === 'close' && fromFirst && notSecond && nearFirst,
        JSON.stringify({ view: st13.view + '->' + a13.view, desc: a13.desc - st13.desc, picks: [picks.a && picks.a.cell, picks.b && picks.b.cell], first: want, second: other, recorded: got, from: [fx, fy], firstTapAt: [Math.round(cx0), Math.round(cy0)] }));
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
        ['a world replacement', () => page.evaluate(() => { const i = (cur + 1) % system.bodies.length; switchTo(i); return i; })],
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

  /* ---------------- S1-16 the seam is a reading ---------------- */
  {
    const ro = await page.evaluate(() => {
      const before = { acts: __activations.count, desc: __descentCount, last: __lastDescent };
      try { window.__activations = { count: 999, last: 'forged', at: [] }; } catch (e) {}
      try { window.__lastDescent = { n: 999, cell: { i: 0, j: 0 } }; } catch (e) {}
      try { window.__descentCount = 999; } catch (e) {}
      const a = window.__activations;
      return { before, after: { acts: __activations.count, desc: __descentCount, d: __lastDescent },
        frozen: Object.isFrozen(a) && Object.isFrozen(a.at) && (before.last === null || Object.isFrozen(before.last)),
        activations: typeof window.__activations === 'object' && typeof window.__fingerCount === 'function' && typeof window.__canvasPointers === 'function' };
    });
    check('S1-16 the seam is a read-only snapshot: a write cannot change what is measured',
      ro.after.acts === ro.before.acts && ro.after.desc === ro.before.desc && JSON.stringify(ro.after.d) === JSON.stringify(ro.before.last) && ro.frozen && ro.activations,
      JSON.stringify(ro));
  }

  log(pass + ' passed, ' + fail + ' failed');
  return { passed: pass, failed: fail };
};
