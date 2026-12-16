/* view.js — build 60: part of the game page, moved out of index.html.
   Moving through the world: switching views, the breadcrumbs and Find.
   Contract — Owns: setView, the scale names, crumbsBar, the finder.
   Reads and writes: view, cam. Runs: when the view changes.
   The parts share one scope: they are classic scripts loaded in order by the page (see index.html, BOOT), so a name declared here is visible to the parts after it.
   The order is load-bearing: game, render, closeview, places, ui, input, powers, view, loop. */
'use strict';
  /* ---- moving through the world ---- */
  function snapTown(ev, k) { const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * cv.width, py = (ev.clientY - r.top) / r.height * cv.height; let best = null, bd = 48; /* a finger is wide: the nearest town within about a thumb's width is the one meant */
    for (const st of planet.settlements) { const q = pos(st.k % planet.W, (st.k / planet.W) | 0); if (!q.vis) continue; const d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = st; } } return best ? best.k : k; }
  const cellAtPx = (px, py) => { const r = cv.getBoundingClientRect(); return cellAt({ clientX: r.left + px / cv.width * r.width, clientY: r.top + py / cv.height * r.height }); };
  function drawScale() { const el = $('scalebar'); if (!el) return; const t = scaleName() + (view === 'surface' && cam.tz > 1.05 ? ' \u00d7' + cam.tz.toFixed(1) : ''); if (el.textContent !== t) el.textContent = t; }
  function toGlobe() { const W = planet.W, H = planet.H; startDive(-1); glon = (cam.cx / W * 2 - 1) * Math.PI; glat = clampv((90 - cam.cy / H * 180) * Math.PI / 180, -1.4, 1.4); cam.gz = 1.7; cam.tgz = 1; gdirty = true; setView('globe'); camGo(); }
  function toSurface() { const W = planet.W, H = planet.H; startDive(1); cam.z = cam.tz = 1; cam.cx = cam.tcx = (glon / Math.PI + 1) / 2 * W; cam.cy = cam.tcy = H / 2; cam.gz = cam.tgz = 1; setView('surface'); camGo(); }
  function toSystem() { startDive(-1); cam.gz = cam.tgz = 1; setView('system'); camGo(); }
  /* F03 (DIR-D204): the CELL the player pointed at is the target, and the pixel is only where the animation starts.
     The legacy path re-derived the cell from the pixel inside the dive, so a camera that had moved between the two taps
     could dive to a different cell than the one the first tap named. Town snapping is kept, measured from that cell. */
  function diveTo(cell, px, py) {
    if (!cell) return 'none';
    const W = planet.W, k = cell.j * W + cell.i;
    if (!(k >= 0 && k < planet.N)) return 'none';
    probeAt = { i: cell.i, j: cell.j };
    let town = null, bd = 2.6;
    for (const st of planet.settlements) { let dx = (st.k % W) - cell.i; dx -= W * Math.round(dx / W); const d = Math.hypot(dx, ((st.k / W) | 0) - cell.j); if (d < bd) { bd = d; town = st; } }
    startDive(1, px, py); diveExact = true;
    try { if (town) { townId = town.id; townSel = null; setView('town'); } else if (planet.elev[k] > 0) setView('close'); else setView('cells'); } finally { diveExact = false; }
    camGo(); return 'dive';
  }
  function diveIn(px, py) { return diveTo(cellFromPx(px, py), px, py); }
  function climbOut() { const W = planet.W; let k = probeAt ? probeAt.j * W + probeAt.i : -1; if (view === 'town') { const st = townSettlement(); if (st) k = st.k; } if (k < 0) k = ((planet.H / 2) | 0) * W + (W / 2 | 0);
    startDive(-1); cam.z = cam.tz = ZMAX * 0.85; cam.cx = cam.tcx = (k % W) + 0.5; cam.cy = cam.tcy = ((k / W) | 0) + 0.5; camFit(); setView('surface'); camGo(); }
  /* F02 (DIR-D204): a request is answered with WHAT HAPPENED — 'dive' (a deeper scale was entered), 'view' (another
     scale, sideways or up), 'zoom' (the camera only), or 'none' (refused: the camera is locked, or the end of the
     scale is not a dive). A caller that wants to count a descent must ask this, or look at the view itself. opt.cell
     is the cell the gesture named, which F03 makes authoritative over the pixel. */
  function zoomStep(f, px, py, opt) {
    px = px === undefined ? cv.width / 2 : px; py = py === undefined ? cv.height / 2 : py; if (performance.now() < camLock) return 'none';
    const named = opt && opt.cell;
    if (view === 'surface') { if (f > 1 && cam.tz >= ZMAX * 0.98) return diveTo(named || cellFromPx(px, py), px, py); if (f < 1 && cam.tz <= 1.005) { toGlobe(); return 'view'; } camZoomAt(px, py, f); return 'zoom'; }
    else if (view === 'globe') { if (f > 1 && cam.tgz >= GZMAX * 0.98) { toSurface(); return 'view'; } if (f < 1 && cam.tgz <= GZMIN * 1.03) { toSystem(); return 'view'; } cam.tgz = clampv(cam.tgz * f, GZMIN, GZMAX); camGo(); return 'zoom'; }
    else if (view === 'system') { if (f > 1) { /* M1L02-DIVE-F2: an unclaimed body has no surface to open, so a dive stays on the system card */ if (sel !== cur && switchTo(sel) === false) return 'none'; startDive(1, px, py); setView('globe'); cam.gz = 0.7; cam.tgz = 1; camGo(); return 'view'; } return 'none'; }
    else if (f > 1 && view === 'close' && patch) { startDive(1, px, py); groundK = patch.k; setView('ground'); camGo(); return 'view'; } /* past the close-up: stand on the ground and look across (build 49) */
    else if (f < 1 && view === 'ground') { startDive(-1, px, py); if (groundK >= 0) { probeAt = { i: groundK % planet.W, j: (groundK / planet.W) | 0 }; diveExact = true; setView('close'); diveExact = false; } else setView('surface'); camGo(); return 'view'; }
    else if (f < 1 && (view === 'close' || view === 'town' || view === 'cells')) { climbOut(); return 'view'; }
    return 'none';
  }
  cv.addEventListener('wheel', ev => { ev.preventDefault(); let dy = clampv(ev.deltaY * (ev.deltaMode === 1 ? 16 : 1), -240, 240); /* one flick of a trackpad is one step, not a dive through every scale */ const r = cv.getBoundingClientRect(); zoomStep(Math.exp(-dy * (ev.ctrlKey ? 0.006 : 0.0018)), (ev.clientX - r.left) / r.width * cv.width, (ev.clientY - r.top) / r.height * cv.height); }, { passive: false });
  $('zin').addEventListener('click', () => zoomStep(1.7)); $('zout').addEventListener('click', () => zoomStep(1 / 1.7));
  document.addEventListener('keydown', ev => { if (ev.target && /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return; if (ev.key === '+' || ev.key === '=') zoomStep(1.5); else if (ev.key === '-' || ev.key === '_') zoomStep(1 / 1.5); });
  // ---- breadcrumbs and Find: where you are, and a way to go straight to a place ----
  /* VISUAL-005 r2: every travel crumb is a real button, so Tab reaches it and Enter or Space activates it with no
     extra key handling. There is no form, so type="button" can never submit anything. */
  const crumbBtn = (cr, label, text, id) => `<button type="button" class="cr-btn" data-cr="${cr}"${id ? ` data-id="${id}"` : ''} aria-label="Travel to ${Saves.esc(label)}">${Saves.esc(text)}</button>`;
  function crumbsBar() { const el = $('crumbs'); if (!el) return;
    /* VISUAL-005 r3: the trail is a named navigation landmark in every mode, including ?frame=0 where the frame chrome
       never loads. This is presentation of where you are, never a second way to change the world. */
    if (el.getAttribute('role') !== 'navigation') el.setAttribute('role', 'navigation');
    if (el.getAttribute('aria-label') !== 'Location trail') el.setAttribute('aria-label', 'Location trail');
    const pn = Saves.esc(system.bodies[cur].name);
    let t = crumbBtn('system', 'the solar system', 'Solar system') + ' › ' + crumbBtn('planet', pn, pn);
    if (view === 'surface' || view === 'town' || view === 'close' || view === 'cells') { let k = -1; if (view === 'surface') k = Math.min(planet.H - 1, Math.floor(cam.cy)) * planet.W + (Math.floor(cam.cx) % planet.W); else if (view === 'town') { const st = townSettlement(); k = st ? st.k : -1; } else if (probeAt) k = probeAt.j * planet.W + probeAt.i;
      const o = k >= 0 ? planet.owner[k] : 0, st = o ? planet.settlements[o - 1] : null, R = st && st.realm ? (planet.realms || []).find(r => r.id === st.realm) : null;
      if (R && view === 'surface' && cam.tz >= 1.5) t += ' › ' + crumbBtn('realm', R.name, R.name, R.id); if (st && (view === 'town' || (view === 'surface' && cam.tz >= 4))) t += ` › ${view === 'town' ? '<b>' + Saves.esc(st.name) + '</b>' : crumbBtn('town', st.name, st.name, st.id)}`; }
    /* VISUAL-005: selecting a tile is not travelling to it. The crumb names the had scale, and a chip appears only when
       the selected tile is somewhere the camera is not, so the two actions stay distinguishable. */
    let selChip = '';
    if (view === 'surface' && probeAt) {
      const ck = Math.min(planet.H - 1, Math.floor(cam.cy)) * planet.W + (Math.floor(cam.cx) % planet.W);
      const sk = probeAt.j * planet.W + probeAt.i;
      if (sk !== ck) selChip = `<span class="cr-sel" title="Selected on the map. The camera has not travelled there.">selected</span>`;
    }
    t += selChip + ` › <b aria-current="page">${scaleName()}</b>`;
    /* Traveling re-renders the trail, which would drop keyboard focus on the floor. Remember which crumb was focused
       and put focus back on the same stop (or on the trail itself) so a keyboard reader is not thrown to the body. */
    if (el._t !== t) { el._t = t; const had = el.contains(document.activeElement) ? document.activeElement.getAttribute('data-cr') : null;
      el.innerHTML = t; if (had) { const again = el.querySelector(`[data-cr="${had}"]`) || el; try { again.focus({ preventScroll: true }); } catch (e) {} } } }
  $('crumbs').addEventListener('click', ev => { const a = ev.target.closest('[data-cr]'); if (!a) return; const c = a.dataset.cr; if (c === 'system') setView('system'); else if (c === 'planet') setView('globe'); else if (c === 'realm') { const R = (planet.realms || []).find(r => r.id === +a.dataset.id), st = R && planet.settlements.find(q => q.id === R.seat); if (st) flyToTile(st.k, 3); } else if (c === 'town') { const st = planet.settlements.find(q => q.id === +a.dataset.id); if (st) flyToTile(st.k, 8); }
    /* A keyboard activation (detail 0) keeps focus on the trail after the re-render; a pointer click does not move it. */
    if (ev.detail === 0) requestAnimationFrame(() => { const bar = $('crumbs'); const again = bar.querySelector(`[data-cr="${c}"]`) || bar; try { again.focus({ preventScroll: true }); } catch (e) {} }); });
  function flyToTile(k, z) { if (!Number.isFinite(k)) return; if (view !== 'surface') { cam.z = cam.tz = 1; cam.cx = cam.tcx = planet.W / 2; cam.cy = cam.tcy = planet.H / 2; setView('surface'); } probeAt = { i: k % planet.W, j: (k / planet.W) | 0 }; camFly(k, z); showProbe(); }
  window.__flyTo = flyToTile; window.__toolsHtml = st => toolsHtml(st); window.__wonderHtml = st => wonderHtml(st); window.__openTown = id => { townId = id; townSel = null; setView("town"); };
  function findPlaces(q) { q = q.trim().toLowerCase(); if (q.length < 2) return []; const out = [], W = planet.W;
    for (const st of planet.settlements) if (st.name && st.name.toLowerCase().includes(q)) out.push({ label: st.name, sub: 'town' + (st.realm ? ' of the ' + ((planet.realms || []).find(r => r.id === st.realm) || {}).name : ''), k: st.k, z: 8, r: st.name.toLowerCase().startsWith(q) ? 0 : 1 });
    for (const R of planet.realms || []) if (R.name && R.name.toLowerCase().includes(q)) { const st = planet.settlements.find(x => x.id === R.seat); if (st) out.push({ label: R.name, sub: 'realm, seat ' + st.name, k: st.k, z: 3, r: R.name.toLowerCase().startsWith(q) ? 0 : 1 }); }
    for (const a of planet.animals) if (a.name && a.name.toLowerCase().includes(q) && isPeople(a)) { const t = planet.settlements.filter(x => x.sp === a.id).sort((x, y) => y.size - x.size)[0]; let k = t ? t.k : -1; if (k < 0) { let bv = 0; for (let i = 0; i < planet.N; i += 1) if (a.cover[i] > bv) { bv = a.cover[i]; k = i; } } if (k >= 0) out.push({ label: a.name, sub: 'a people' + (t ? ', biggest town ' + t.name : ''), k, z: 4, r: a.name.toLowerCase().startsWith(q) ? 0 : 1 }); }
    return out.sort((a, b) => a.r - b.r).slice(0, 8); }
  let findHits = [];
  $('find').addEventListener('input', () => { findHits = findPlaces($('find').value); $('findres').innerHTML = findHits.map((h, i) => `<button data-hit="${i}">${Saves.esc(h.label)} <small>${Saves.esc(h.sub)}</small></button>`).join(''); });
  $('findres').addEventListener('click', ev => { const b = ev.target.closest('[data-hit]'); if (!b) return; const h = findHits[+b.dataset.hit]; $('find').value = ''; $('findres').innerHTML = ''; flyToTile(h.k, h.z); $('map').scrollIntoView({ block: 'center' }); });
  const ptrs = new Map(); let pd = 0, pinchAcc = 1;
  /* LS-R4-04: how many pointers the canvas itself is holding. Recovery after a cancellation is only observable as this
     number going back to zero; a stuck entry makes the next tap look like the second finger of a pinch. Read-only. */
  window.__canvasPointers = () => ptrs.size;
  /* A-2/A-3: the double tap's own record — EVENT time, the cell the FIRST tap landed on, and that tap's map point (the
     legacy record kept handler time and the second tap's coordinates, so a late or shifted second tap decided the descent). */
  /* F01/F06 (DIR-D204): one gesture, two taps. TAP_PAIR_PX is the distance inside which a second tap repeats the
     first instead of selecting again, and TAP_PAIR_MS is the window, measured on event time. These two constants are
     the only place either number is written; vis3d-loader.js reads the same pair, so the 3D canvas cannot drift. */
  const TAP_PAIR_MS = 400, TAP_PAIR_PX = 30;
  const blankTap = () => ({ ts: -1e9, cell: null, x: 0, y: 0, px: 0, py: 0 });
  /* F06: a pair lives inside one gesture stream. A drag, a pinch, a cancelled or lost touch, a new gesture, or a change
     of scale all end it, so a tap after any of those can never be answered for by the tap before it. */
  function invalidateTapPair(why) { if (lastTap.cell) tapLog({ where: 'invalidate', why: why || null, dropped: lastTap }); lastTap = blankTap(); }
  function pairsWith(now, x, y) {
    if (!lastTap.cell) return false;
    const dt = now - lastTap.ts;
    return dt >= 0 && dt < TAP_PAIR_MS && Math.hypot(x - lastTap.x, y - lastTap.y) <= TAP_PAIR_PX;
  }
  /* the ladder a dive walks: a descent is a move DOWN it, which is what tells a dive from a zoom */
  const SCALE = { system: 0, globe: 1, surface: 2, town: 3, close: 3, cells: 3, ground: 4 };
  const isDeeper = (from, to) => (SCALE[to] || 0) > (SCALE[from] || 0);
  const cellFromPx = (px, py) => { const k = cellAtPx(px, py); return k >= 0 ? { i: k % planet.W, j: (k / planet.W) | 0 } : null; };
  /* DIR-D250 §2: every write to lastTap, gated on window.__lsTapLog (off by default), so a pairing that answers to an
     earlier tap can be read back instead of guessed at. The product does not read this anywhere. */
  const tapLog = e => { if (!window.__lsTapLog) return; const r = cv.getBoundingClientRect();
    (window.__lsTapLogData || (window.__lsTapLogData = [])).push(Object.assign({ view, tool, z: cam.tz, cx: cam.cx, cy: cam.cy,
      cv: [cv.width, cv.height], rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }, e)); };
  let lastTap = blankTap();
  const gestureView = () => (view === 'surface' && tool === 'inspect') || view === 'globe';
  const pdist = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  const pmid = () => { const a = [...ptrs.values()], r = cv.getBoundingClientRect(); return { x: ((a[0].x + a[1].x) / 2 - r.left) / r.width * cv.width, y: ((a[0].y + a[1].y) / 2 - r.top) / r.height * cv.height }; };
  function pinch(f, c) { /* two fingers: scale the view as they spread; past the end of a scale, keep spreading to dive */
    if (view === 'surface') { const limit = f > 1 ? cam.tz >= ZMAX * 0.98 : cam.tz <= 1.005; if (limit) { pinchAcc *= f; if (pinchAcc > 1.3 || pinchAcc < 0.77) { const a = pinchAcc; pinchAcc = 1; zoomStep(a > 1 ? 2 : 0.5, c.x, c.y); ptrs.clear(); g1 = null; } } else { pinchAcc = 1; camZoomAt(c.x, c.y, f, true); } }
    else if (view === 'globe') { cam.tgz = clampv(cam.tgz * f, GZMIN, GZMAX); cam.gz = cam.tgz; gdirty = true; draw(); if (cam.tgz >= GZMAX * 0.98 && f > 1) { pinchAcc *= f; if (pinchAcc > 1.2) { pinchAcc = 1; zoomStep(2); ptrs.clear(); g1 = null; } } else if (cam.tgz <= GZMIN * 1.03 && f < 1) { pinchAcc *= f; if (pinchAcc < 0.85) { pinchAcc = 1; zoomStep(0.5); ptrs.clear(); g1 = null; } } else pinchAcc = 1; }
    else { pinchAcc *= f; if (pinchAcc > 1.35 || pinchAcc < 0.74) { const a = pinchAcc; pinchAcc = 1; zoomStep(a > 1 ? 2 : 0.5, c.x, c.y); ptrs.clear(); } } }
  let g1 = null;
  cv.addEventListener('pointerdown', ev => {
    if (sPinch.on) return; /* T41-W2: a pinch already in progress on the stage owns this pointer */
    if (view === 'surface' && tool !== 'inspect') return pick(ev); /* the brush and the other tools act on the touch itself */
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    if (ptrs.size === 2) { pd = pdist(); pinchAcc = 1; g1 = null; invalidateTapPair('second-finger'); return; } if (ptrs.size > 2) return;
    if (!gestureView()) return pick(ev);
    g1 = { x: ev.clientX, y: ev.clientY, cx: cam.tcx, cy: cam.tcy, lon: glon, lat: glat, moved: false }; });
  cv.addEventListener('pointermove', ev => {
    if (sPinch.on) return; /* T41-W2: a pinch on the stage owns this pointer; the map must not pan or pick under it */
    if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ptrs.size === 2) { const d = pdist(); pinch(d / pd, pmid()); pd = d; return; }
    if (!gestureView()) { if (ev.buttons && ptrs.size <= 1) pick(ev); return; }
    if (!g1) return; const dx = ev.clientX - g1.x, dy = ev.clientY - g1.y; if (!g1.moved && Math.hypot(dx, dy) < 7) return; if (!g1.moved) invalidateTapPair('drag'); /* F06: a drag is not a tap */ g1.moved = true; const r = cv.getBoundingClientRect(), kx = cv.width / r.width;
    if (view === 'globe') { const R = gR() * r.width / cv.width; glon = g1.lon - dx / R; glat = Math.max(-1.4, Math.min(1.4, g1.lat + dy / R)); gdirty = true; draw(); return; }
    const sx = MS(), sy = sx; cam.tcx = g1.cx - dx * kx / (sx * cam.tz); cam.tcy = g1.cy - dy * kx / (sy * cam.tz); cam.cx = cam.tcx; cam.cy = cam.tcy; camFit(); cam.tcx = cam.cx; cam.tcy = cam.cy; draw(); });
  const endDrag = ev => { if (sPinch.on) { ptrs.delete(ev.pointerId); if (!ptrs.size) g1 = null; return; } /* T41-W2: no tap under a pinch on the stage */ const had = ptrs.delete(ev.pointerId); const g = g1; if (ptrs.size === 0) g1 = null;
    if (ev.type !== 'pointerup') invalidateTapPair('cancel'); /* F06: a cancelled touch is not a tap */
    if (!had || !gestureView() || !g || ptrs.size) return; if (g.moved || ev.type !== 'pointerup') return;
    const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * cv.width, py = (ev.clientY - r.top) / r.height * cv.height;
    const cell = cellFromPx(px, py), now = ev.timeStamp;
    /* A-2/A-3 (DIR-D168), F02/F03/F06 (DIR-D204): the second tap must be the first one repeated — inside the pair
       radius, inside the pair window on EVENT time, and inside the same gesture. The dive is then asked for with the
       FIRST tap's cell, and the descent is only recorded if the view really went deeper: recognition, request and
       commit are three separate things, so a refused or zoom-only request never shows up as a descent. */
    tapLog({ where: 'end', client: [Math.round(ev.clientX), Math.round(ev.clientY)], px: Math.round(px), py: Math.round(py), cell, now,
      pairs: pairsWith(now, ev.clientX, ev.clientY), age: now - lastTap.ts, held: lastTap.cell || null });
    if (pairsWith(now, ev.clientX, ev.clientY)) {
      const first = lastTap; lastTap = blankTap();
      const from = view;
      const asked = zoomStep(2.2, first.px, first.py, { cell: first.cell });
      if (isDeeper(from, view)) { noteDescent({ cell: first.cell, second: cell, view, px: first.px, py: first.py }); activated('descend'); }
      else if (asked !== 'none') activated('zoom');
      return;
    }
    lastTap = { ts: now, cell, x: ev.clientX, y: ev.clientY, px, py };
    activated('tap'); pick({ type: 'pointerdown', clientX: ev.clientX, clientY: ev.clientY }); };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  /* F04 (DIR-D204): a lost capture leaves no entry behind. A stuck pointer would make the next tap look like the second
     finger of a pinch, so the canvas releases exactly what a cancel releases. */
  cv.addEventListener('lostpointercapture', ev => { const had = ptrs.delete(ev.pointerId); if (!had) return; /* an ordinary release already removed it: this is the implicit event that follows every up */ if (!ptrs.size) { g1 = null; pinchAcc = 1; } invalidateTapPair('lostcapture'); });

  /* T41-W2 (owner walkthrough W2): a two-finger pinch anywhere on the stage zooms the world, not the page. A panel, tray,
     card or box covers the map, so a pinch that lands on one (or with one finger on the map and one on the panel) never
     reached the map's pinch above: the pointers went to the panel and the browser pinch-zoomed the page instead. The stage
     pinch below feeds all pointers that start inside the stage to the same pinch() the map uses; the browser's own pinch
     zoom is switched off on the framed stage. A pinch with both fingers on the map is left to the map handlers above.
     No pointer event is stopped here: input.js counts every finger and clears a button's pending tap on a second pointer. */
  const sPinch = { pts: new Map(), d: 0, on: false };
  const sStage = () => document.getElementById('stage');
  const sMapTarget = t => t === cv || !!(t && t.closest && t.closest('#map3d'));
  const sField = t => !!(t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]'));
  const sPair = () => [...sPinch.pts.values()].slice(0, 2);
  const sDist = () => { const a = sPair(); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  const sCentre = () => { const a = sPair(), r = cv.getBoundingClientRect(); return { x: ((a[0].x + a[1].x) / 2 - r.left) / r.width * cv.width, y: ((a[0].y + a[1].y) / 2 - r.top) / r.height * cv.height }; };
  function sDown(ev) {
    const st = sStage(); if (!st || !st.contains(ev.target) || sField(ev.target)) return;
    sPinch.pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, map: sMapTarget(ev.target) });
    if (sPinch.pts.size !== 2) return;
    const a = sPair();
    if (a[0].map && a[1].map) { sPinch.on = false; return; } /* both fingers on the map: the map pinches for itself */
    if (view === 'surface' && tool !== 'inspect') { sPinch.on = false; return; } /* a brush or other armed tool acts on the touch itself, as it does on the map */
    sPinch.on = true; sPinch.d = sDist(); pinchAcc = 1;
    if (ptrs.size) { ptrs.clear(); g1 = null; } /* the first finger may sit in the map's own gesture: take it out so it cannot pan or tap */
    invalidateTapPair('second-finger');
  }
  function sMove(ev) {
    const p = sPinch.pts.get(ev.pointerId); if (!p) return;
    p.x = ev.clientX; p.y = ev.clientY;
    if (!sPinch.on) return;
    const d = sDist(), f = d / sPinch.d; sPinch.d = d;
    if (Number.isFinite(f) && f > 0) pinch(f, sCentre());
  }
  function sUp(ev) {
    const p = sPinch.pts.get(ev.pointerId); if (!p) return;
    sPinch.pts.delete(ev.pointerId);
    if (sPinch.pts.size < 2) { sPinch.on = false; if (!sPinch.pts.size) pinchAcc = 1; }
    else if (sPinch.on) sPinch.d = sDist();
  }
  window.addEventListener('pointerdown', sDown, true);
  window.addEventListener('pointermove', sMove, true);
  window.addEventListener('pointerup', sUp, true);
  window.addEventListener('pointercancel', sUp, true);
  /* no page pinch zoom on the framed stage: two fingers always belong to the world */
  const sNoZoom = ev => { const st = sStage(); if (st && ev.touches && ev.touches.length > 1 && (!ev.target || st.contains(ev.target))) ev.preventDefault(); };
  document.addEventListener('touchstart', sNoZoom, { passive: false });
  document.addEventListener('touchmove', sNoZoom, { passive: false });
  ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, ev => { const st = sStage(); if (st && (!ev.target || st.contains(ev.target))) ev.preventDefault(); }, { passive: false }));

  /* first run: a short welcome, shown once */
  try { if (!localStorage.getItem('pl-welcomed')) $('welcome').hidden = false; } catch (e) { $('welcome').hidden = false; }
  $('welcomeok').addEventListener('click', () => { $('welcome').remove(); try { localStorage.setItem('pl-welcomed', '1'); } catch (e) {} });
