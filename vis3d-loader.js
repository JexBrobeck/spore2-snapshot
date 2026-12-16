/* vis3d-loader.js — VISUAL-001: the seam between the game and the WebGL layer.
 *
 * Contract — Owns: the separate 3D canvas's lifecycle, the capability probe, the 2D fallback switch, the frame loop and
 * pointer gestures. Reads: the game's globals (planet, system, view, sel, cur, probeAt, BIOMES, bodyColor, draw,
 * legendCard, showProbe, __banner). Writes: none of the simulation (a tool tap on the 3D view goes through powers.js's
 * __toolAt, the player's own action, exactly as a tap on the flat map does). Starts the page in 3D unless ?flat (4a).
 * The 2D context on #map is never touched: it was acquired in game.js and stays valid for the whole life of the page.
 */
(function () {
  'use strict';
  const cv2 = document.getElementById('map'), cv3 = document.getElementById('map3d'), btn = document.getElementById('btn3d');
  if (!cv2 || !cv3 || !btn) return;

  const M = window.Vis3DMath;
  let mod = null, starting = null, active = false, raf = 0, last = 0, cap = null, lost = false, shown = false;
  const ptr = new Map();
  let pinch = 0, moved = 0, multi = false, painting = false; /* T43 step 4 (4d): a Raise or Lower land drag on the globe paints */ /* A02 (DIR-D211): this gesture has held two or more pointers */
  /* F05 (DIR-D204): the 3D canvas keeps the map's contract on its own record — the same pair window and radius, the
     FIRST tap's identity as the target, the pair lives inside one gesture, and only a committed change of scale counts.
     It used to borrow the map's double-tap timestamp, which meant a tap on one canvas could answer a tap on the other. */
  let tap3 = { ts: -1e9, kind: '', id: -1, x: 0, y: 0 };
  const endTap3 = () => { tap3 = { ts: -1e9, kind: '', id: -1, x: 0, y: 0 }; };
  /* A03 (DIR-D211): a different world is a different pair. The frame loop sees a replacement long before a human tap
     can follow it, and lift() checks as well so the clearance does not depend on a frame having run in between. */
  let world = null;
  const noteWorld = P => { const w = P || null; if (w !== world) { world = w; endTap3(); } };
  const pairPx3 = () => (typeof TAP_PAIR_PX === 'number' ? TAP_PAIR_PX : 30);
  const pairMs3 = () => (typeof TAP_PAIR_MS === 'number' ? TAP_PAIR_MS : 400);
  const deeper3 = (from, to) => (typeof isDeeper === 'function' ? isDeeper(from, to) : from === 'system' && to === 'globe');
  /* the seam records the gesture's point in the canvas it happened on, exactly as the map's record does */
  const seamPoint = p => { const r = cv3.getBoundingClientRect(); return { px: (p.x - r.left) / r.width * cv3.width, py: (p.y - r.top) / r.height * cv3.height }; };

  const tier = () => (navigator.deviceMemory && navigator.deviceMemory <= 2 ? 'low' : (window.devicePixelRatio || 1) >= 2.5 ? 'mid' : 'high');
  const curView = () => (typeof view === 'string' ? view : 'globe');
  const handles = v => active && (v === 'globe' || v === 'system' || v === 'close');

  function say(msg) {
    if (typeof window.__banner === 'function') { try { window.__banner(msg, 'life'); return; } catch (e) { /* banner not ready */ } }
    console.warn(msg);
  }

  /* A throwaway canvas answers "is WebGL here at all?". The real canvas is left untouched so Three.js can create its
   * one context there — probing #map3d ourselves would repeat the mistake this design exists to avoid. */
  function probe() {
    if (cap) return cap;
    const c = document.createElement('canvas');
    let g2 = null, g1 = null;
    try { g2 = c.getContext('webgl2'); } catch (e) { /* no webgl2 */ }
    if (!g2) { try { g1 = c.getContext('webgl') || c.getContext('experimental-webgl'); } catch (e) { /* no webgl */ } }
    cap = { webgl2: !!g2, webgl: !!g1 };
    return cap;
  }

  function snapshot() {
    const P = window.__planet || (typeof planet !== 'undefined' ? planet : null);
    noteWorld(P);
    const sys = typeof system !== 'undefined' ? system : null;
    if (!P || !sys) return null;
    const B = sys.bodies, lay = M.orbitLayout(B), p = M.orbitPoint(B[cur], sys.t, lay[cur]);
    const shoreCell = window.__shoreCamera?.focus(P, curView()) ?? -1;
    const pt = shoreCell >= 0 ? null : (typeof patch !== 'undefined' && patch) ? patch : null;
    const k = pt ? pt.k : (typeof probeAt !== 'undefined' && probeAt ? probeAt.j * P.W + probeAt.i : -1);
    return {
      planet: P, biomes: window.BIOMES, system: sys, bodies: B,
      sel: (typeof sel === 'number' ? sel : cur), cur: (typeof cur === 'number' ? cur : 0),
      sun: M.sunDirection(p), // points from the planet toward its star, not outward

      bodyColours: B.map(b => (typeof bodyColor === 'function' ? bodyColor(b) : [150, 130, 110])),
      tier: tier(), patch: pt, shore: shoreCell >= 0, focus: shoreCell >= 0 ? shoreCell : k, view: curView()
    };
  }

  function size() {
    if (!mod) return;
    const r = cv3.getBoundingClientRect();
    const w = Math.max(200, r.width || cv3.clientWidth), h = Math.max(150, r.height || cv3.clientHeight);
    const pixels = w < 640 || h > w ? 360000 : 900000;
    const dpr = window.__shoreCamera?.active() ? Math.min(window.devicePixelRatio || 1, Math.sqrt(pixels / (w * h)) * .998) : window.devicePixelRatio || 1;
    mod.resize(w, h, dpr);
    syncZoomPad();
  }

  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  function tick(ts) {
    if (!active) return;
    raf = requestAnimationFrame(tick);
    if (!handles(curView()) || window.__wildlife?.coversMap()) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    try { mod.frame(snapshot(), dt); } catch (err) { console.warn('3D frame failed:', err); fallback(); }
  }

  /* T43 step 4 (4d): tools on the 3D view go through powers.js's own entry (window.__toolAt), never around it */
  const toolName = () => (typeof window.__toolName === 'function' ? window.__toolName() : 'inspect');
  const isBrush = () => { const t = toolName(); return t === 'raise' || t === 'lower'; };
  const toolsHere = () => curView() === 'globe' && typeof window.__toolAt === 'function' && !window.__shoreCamera?.active();
  function paintAt(x, y, phase) {
    const hit = mod && mod.pick(x, y);
    if (!hit || !(hit.cell >= 0)) return null;
    const r = window.__toolAt(hit.cell, phase);
    if (typeof showProbe === 'function') showProbe();
    return r;
  }
  function start() { if (!raf && mod && handles(curView())) { last = 0; raf = requestAnimationFrame(tick); } }

  /* Shows whichever layer the current view needs. Never destroys the 2D canvas. */
  function apply() {
    endTap3(); /* A03: a view change or a renderer switch is not part of any pair */
    const v = curView(), on = handles(v);
    document.body.classList.toggle('using3d', on);
    if (on && mod) {
      const shore = window.__shoreCamera?.focus(window.__planet, v) >= 0;
      try { mod.setMode(v === 'system' ? 'system' : v === 'close' || shore ? 'surface' : 'globe'); size(); start(); }
      catch (err) { console.warn('The 3D view could not switch modes; keeping the flat map:', err); fallback(); return; }
    } else { stop(); if (mod && mod.surfaceExit) mod.surfaceExit(); }
    syncZoomPad();
    if (!on && shown && typeof draw === 'function') draw(); // only repaint the flat map if the 3D layer had been covering it
    shown = on;
  }

  function fallback(reason) {
    endTap3(); /* A03: the 3D layer is going away */
    if (mod && mod.surfaceExit) mod.surfaceExit();
    active = false; stop(); shown = false;
    if (cap) cap.failed = true; // a lost context is not retried this session; the flat map is the reliable path
    if (reason === 'lost') lost = true;
    document.body.classList.remove('using3d', 'world3d'); /* 4b: the flat start's view buttons come back */
    btn.setAttribute('aria-pressed', 'false');
    syncZoomPad();
    if (reason === 'lost') say('The 3D view lost its graphics context. The flat map still works; reload to try 3D again.');
    if (typeof draw === 'function') draw();
  }

  function enable() {
    if (active) { apply(); return Promise.resolve(true); }
    if (cap && cap.failed) { say('The 3D view lost its graphics context. The flat map still works; reload to try 3D again.'); return Promise.resolve(false); }
    if (mod) { active = true; lost = false; btn.setAttribute('aria-pressed', 'true'); apply(); return Promise.resolve(true); }
    if (starting) return starting;
    if (!M) { say('The 3D layer is missing its maths file, so the map stays flat.'); return Promise.resolve(false); }
    if (M.decide3D(probe()) === '2d') { say('This browser has no WebGL, so the map stays flat.'); return Promise.resolve(false); }
    active = true; lost = false;
    starting = import('./vis3d.js').then(m => {
      mod = m.create(cv3, { tier: tier(), dpr: window.devicePixelRatio || 1, onLost: () => fallback('lost') });
      btn.setAttribute('aria-pressed', 'true');
      starting = null;
      apply();
      return true;
    }).catch(err => {
      console.warn('3D layer could not start; keeping the 2D map:', err);
      starting = null; mod = null; fallback();
      say('The 3D view could not start here, so the map stays flat.');
      return false;
    });
    return starting;
  }

  function disable() {
    endTap3(); /* A03: the 3D layer is being switched off */
    if (mod && mod.surfaceExit) mod.surfaceExit();
    active = false; stop(); shown = false;
    document.body.classList.remove('using3d', 'world3d'); /* 4b: switched off by hand, the page is the flat one again */
    btn.setAttribute('aria-pressed', 'false');
    syncZoomPad();
    if (typeof draw === 'function') draw();
  }

  /*
   * T43 step 4 (4b, 4c). In the 3D world (body.world3d) the View row keeps Map, System, Cells and Guide: the Globe and
   * Close-up buttons go, since the one zoom is the way between globe, region and ground. Map shows the flat map over
   * the 3D view; pressing Map again goes back to the 3D globe turned to the cell last looked at on the map.
   */
  const w3style = document.createElement('style');
  w3style.textContent = 'body.world3d #views [data-v="globe"], body.world3d #views [data-v="close"] { display: none; }';
  document.head.appendChild(w3style);
  const views = document.getElementById('views');
  if (views) views.addEventListener('click', ev => {
    const b = ev.target.closest('button[data-v]');
    if (!b || !document.body.classList.contains('world3d') || b.dataset.v !== 'surface' || curView() !== 'surface' || typeof setView !== 'function') return;
    ev.stopPropagation(); ev.preventDefault();
    const P = window.__planet, k = P && typeof probeAt !== 'undefined' && probeAt ? probeAt.j * P.W + probeAt.i : -1;
    setView('globe');
    if (k >= 0 && mod && mod.focusCell && handles(curView())) mod.focusCell(k);
  }, true);

  /* ---------- gestures on the 3D canvas ---------- */
  cv3.addEventListener('pointerdown', e => {
    if (!handles(curView())) return;
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv3.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety */ }
    if (ptr.size === 1) { moved = 0; multi = false; } /* a fresh gesture */
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); endTap3(); multi = true; painting = false; } /* F05: a pinch is not a tap; A02: neither is any release in this gesture */
    if (ptr.size === 1 && active && mod && isBrush() && toolsHere()) { painting = true; endTap3(); paintAt(e.clientX, e.clientY, 'down'); }
  });
  cv3.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId);
    if (!p || !active || !mod) return;
    if (ptr.size >= 2) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && d > 0) zoom3(d / pinch);
      pinch = d; moved += 8;
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (painting) { paintAt(e.clientX, e.clientY, 'paint'); return; } /* the brush paints instead of turning the camera */
    mod.orbit(dx, dy);
  });
  /* F05: the same contract as the map, on this canvas's own record. The pair is decided by the FIRST tap's identity,
     its point and EVENT time; a drag, a pinch or a cancel ends it; and the descent is recorded only after the scale
     really changed — the same three steps (recognise, request, commit) as view.js. */
  function lift(e, tap) {
    if (window.__planet !== undefined) noteWorld(window.__planet);
    const had = ptr.delete(e.pointerId);
    if (ptr.size < 2) pinch = 0;
    if (painting && ptr.size === 0) { painting = false; endTap3(); return; } /* a brush stroke is never a tap or a dive */
    /* A01/A02 (DIR-D211): a release is a tap only when nothing else happened in its gesture. A drag past the slop ends
       the pair (it used to return with the pair still live), and a gesture that has held two pointers never produces a
       tap on any release — one pinch move adds exactly 8 to `moved`, which the old `> 8` test called a tap. */
    const over = ptr.size === 0, isTap = had && tap && active && mod && !multi && moved <= 8;
    if (over) multi = false; /* every pointer has ended: the next gesture may tap again */
    if (!isTap) { endTap3(); return; }
    if (window.__shoreCamera?.active() || (curView() === 'close' && window.__shoreCamera)) {
      endTap3(); window.__shoreCamera.pick(e.clientX, e.clientY); return;
    }
    const hit = mod.pick(e.clientX, e.clientY);
    if (!hit) { endTap3(); return; }
    if (hit.cell >= 0 && toolName() !== 'inspect' && toolsHere()) { endTap3(); window.__toolAt(hit.cell, 'tap'); if (typeof showProbe === 'function') showProbe(); return; } /* 4d: a tool tap uses the tool, as on the map */
    const now = e.timeStamp;
    const twice = now - tap3.ts >= 0 && now - tap3.ts < pairMs3() && Math.hypot(e.clientX - tap3.x, e.clientY - tap3.y) <= pairPx3();
    const one = () => { if (typeof activated === 'function') activated('tap'); };
    if (hit.body !== undefined) {
      const same = twice && tap3.kind === 'body' && tap3.id === hit.body;
      if (typeof sel !== 'undefined' && !same) sel = hit.body;
      if (mod.focus) mod.focus(hit.body);
      if (typeof legendCard === 'function') legendCard();
      if (same) { // a double tap steps to that planet, the way the card's "go" does — the body the FIRST tap named
        const body = tap3.id, fp = { x: tap3.x, y: tap3.y }; endTap3();
        const from = typeof view === 'string' ? view : curView();
        const to = typeof switchTo === 'function' ? switchTo(body) : undefined; /* M1L02-DIVE-F2: an unclaimed body refuses the dive, so stay on the system card */
        if (to !== false && typeof setView === 'function') setView('globe');
        if (typeof noteDescent === 'function' && deeper3(from, typeof view === 'string' ? view : curView())) { const q = seamPoint(fp); noteDescent({ cell: null, second: null, view, px: q.px, py: q.py }); if (typeof activated === 'function') activated('descend'); }
      } else { tap3 = { ts: now, kind: 'body', id: hit.body, x: e.clientX, y: e.clientY }; one(); }
    } else if (hit.cell >= 0) {
      const same = twice && tap3.kind === 'cell'; /* F03: the FIRST tap's cell is the target; the second only has to repeat it */
      const target = same ? tap3.id : hit.cell;
      if (typeof probeAt !== 'undefined') probeAt = { i: target % planet.W, j: (target / planet.W) | 0 };
      if (typeof showProbe === 'function') showProbe();
      if (same && typeof setView === 'function') {
        const k = target, fp = { x: tap3.x, y: tap3.y }; endTap3();
        const from = typeof view === 'string' ? view : curView();
        setView('close');
        if (typeof noteDescent === 'function' && deeper3(from, typeof view === 'string' ? view : curView())) { const q = seamPoint(fp); noteDescent({ cell: { i: k % planet.W, j: (k / planet.W) | 0 }, second: { i: hit.cell % planet.W, j: (hit.cell / planet.W) | 0 }, view, px: q.px, py: q.py }); if (typeof activated === 'function') activated('descend'); }
      } else { tap3 = { ts: now, kind: 'cell', id: hit.cell, x: e.clientX, y: e.clientY }; if (!twice) one(); }
    }
  }
  cv3.addEventListener('pointerup', e => lift(e, true));
  cv3.addEventListener('pointercancel', e => lift(e, false));
  cv3.addEventListener('lostpointercapture', e => { const had = ptr.delete(e.pointerId); if (!had) return; /* the implicit event after every ordinary release is not a loss */ if (!ptr.size) { pinch = 0; painting = false; } endTap3(); });
  function zoom3(f) {
    const zs = mod.zoomState ? mod.zoomState() : null, closeUp3 = !!zs && zs.mode === 'surface' && curView() === 'close';
    const r = mod.zoom(f);
    if (r === 'out' && window.__shoreCamera?.active()) { window.__shoreCamera.leave(); return; }
    /* T43-F7: zooming out of the 3D close-up goes back up the same camera, to the region band over the same cell,
       not to the flat map: the view switch to 'globe' lets the view take back the close-up's pose (setMode). */
    if (r === 'out' && closeUp3 && typeof setView === 'function') setView('globe');
    else if (r === 'out' && typeof climbOut === 'function') climbOut();
    else if (r === 'in' && typeof setView === 'function') {
      /* T43 step 2: the close-up opens on the cell under the screen centre, the region camera's focus */
      const k = mod.focusIndex ? mod.focusIndex() : -1, P = window.__planet || (typeof planet !== 'undefined' ? planet : null);
      if (k >= 0 && P && typeof probeAt !== 'undefined') { probeAt = { i: k % P.W, j: (k / P.W) | 0 }; if (typeof showProbe === 'function') showProbe(); }
      setView('close');
    }
  }
  /*
   * T54-F3: on a narrow screen the page's + and - sit in the folded atlas tray and measure 0 x 0, so a phone had no
   * zoom control over the 3D view but pinch. While that is so, two small buttons of the 3D layer's own stand in for them
   * over the canvas, and go away whenever the page's own buttons can be seen.
   */
  let zoomPad = null;
  function syncZoomPad() {
    const zin = document.getElementById('zin'), r = zin && zin.getBoundingClientRect();
    const hidden = !zin || !r || r.width < 1 || r.height < 1;
    const want = active && !!mod && handles(curView()) && hidden && !window.__shoreCamera?.active();
    if (want && !zoomPad && cv3.parentElement) {
      zoomPad = document.createElement('div');
      zoomPad.id = 'zoom3d';
      zoomPad.setAttribute('role', 'group'); zoomPad.setAttribute('aria-label', '3D zoom');
      zoomPad.style.cssText = 'position:absolute;right:10px;bottom:84px;z-index:3;display:flex;flex-direction:column;gap:8px';
      for (const [id, label, f] of [['zin3d', 'Zoom in', 1.25], ['zout3d', 'Zoom out', 1 / 1.25]]) {
        const b = document.createElement('button');
        b.id = id; b.type = 'button'; b.textContent = f > 1 ? '+' : '\u2212'; b.setAttribute('aria-label', label);
        b.style.cssText = 'width:44px;height:44px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(10,16,28,.72);color:#fff;font:22px/1 system-ui,sans-serif;touch-action:manipulation';
        b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); endTap3(); if (mod && handles(curView())) zoom3(f); });
        zoomPad.appendChild(b);
      }
      cv3.parentElement.appendChild(zoomPad);
    }
    if (zoomPad) zoomPad.style.display = want ? 'flex' : 'none';
  }
  cv3.addEventListener('wheel', e => {
    if (!handles(curView()) || !mod) return;
    if (!e.deltaY) return; /* a wheel that reports no delta is not a zoom, and not an action either */
    e.preventDefault();
    endTap3(); /* A03b (DIR-D216): a wheel zoom ends the pair, including one that changes only the scale and not the view */
    zoom3(e.deltaY < 0 ? 1.12 : 1 / 1.12);
  }, { passive: false });


  /* The + and − buttons keep working in 3D: their clicks are caught before the 2D camera's handler sees them. */
  document.addEventListener('click', e => {
    if (!handles(curView()) || !mod) return;
    const t = e.target, b = t.closest && t.closest('#zin,#zout');
    /* A03 (DIR-D211) cleared the pair for the two zoom buttons; A03b (DIR-D216): every button action ends it, not only
       those two — an ordinary control (a panel opener, a card's action) between two taps must not let the second tap
       pair with the first. The one click that is not an action of its own is the 3D canvas's: it arrives just after the
       release that made the pair, so ending the pair there would break every double tap. */
    if (b || !(t === cv3 || (t.closest && t.closest('#map3d')))) endTap3();
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    zoom3(b.id === 'zin' ? 1.25 : 1 / 1.25);
  }, true);

  /* CL-004: in World view the 3D button does something explicit. It moves to the globe, where the 3D layer has a
     meaning, and then engages; if the layer cannot start, the existing messages say why instead of a silent no-op. */
  btn.addEventListener('click', () => {
    endTap3(); /* A03: the 3D button is a button action like any other */
    if (active) { disable(); return; }
    if (curView() === 'surface' && typeof setView === 'function') setView('globe');
    enable();
  });


  /* T43-F6: the page's own buttons can hide or show without the 3D canvas changing size (the atlas tray closing on a
     phone hides #zin), so the pad also follows #zin itself, and is checked again after every click, one frame later,
     once a tray has opened or closed. */
  let zinWatched = null;
  const zinObserver = window.ResizeObserver ? new ResizeObserver(() => syncZoomPad()) : null;
  function watchZin() {
    const zin = document.getElementById('zin');
    if (!zinObserver || !zin || zin === zinWatched) return;
    if (zinWatched) zinObserver.unobserve(zinWatched);
    zinObserver.observe(zin); zinWatched = zin;
  }
  watchZin();
  document.addEventListener('click', () => {
    const raf = window.requestAnimationFrame || (f => setTimeout(f, 16));
    raf(() => { watchZin(); syncZoomPad(); });
  });
  if (window.ResizeObserver) new ResizeObserver(() => { if (handles(curView())) size(); }).observe(cv3);
  window.addEventListener('resize', () => { if (handles(curView())) size(); });

  window.__vis3d = {
    handles, enable, disable, apply, lost: () => lost,
    active: () => active, info: () => (mod ? mod.info() : null), buffer: () => (mod ? mod.buffer : null),
    zoomState: () => (mod && mod.zoomState ? mod.zoomState() : null),
    /** VIEW-CONTRACT section 4: turn the one camera to cell k from any altitude (globe view only). */
    focusCell: (k, opts) => (mod && mod.focusCell && handles(curView()) ? mod.focusCell(k, opts) : false),
    focusIndex: () => (mod && mod.focusIndex ? mod.focusIndex() : -1),
    surfaceInfo: () => (mod && mod.surfaceInfo ? mod.surfaceInfo() : null),
    surfaceDebug: () => (mod && mod.surfaceDebug ? mod.surfaceDebug() : null),
    /** Sample the running frame interval for the performance evidence (not a simulation clock). */
    bench: seconds => new Promise(resolve => {
      const times = []; let last = 0; const start = performance.now(), span = (seconds || 10) * 1000;
      function step(ts) {
        if (last) times.push(ts - last); last = ts;
        if (performance.now() - start < span) { requestAnimationFrame(step); return; }
        times.sort((a, b) => a - b);
        const q = p => times[Math.min(times.length - 1, Math.max(0, Math.floor(times.length * p)))] || 0;
        const median = q(0.5);
        resolve({ frames: times.length, seconds: span / 1000, median, p95: q(0.95), p99: q(0.99), max: times[times.length - 1] || 0, over2x: times.filter(t => median > 0 && t > median * 2).length });
      }
      requestAnimationFrame(step);
    }),
    pick: (x, y) => (mod && handles(curView()) ? mod.pick(x, y) : null),
    /** Called by setView after the view changes. */
    sync: apply
  };

  /*
   * T43 step 4 (4a), DIR-D413: the 3D world is the page's start. A browser that passes the same probe as the 3D button
   * opens on the 3D globe instead of the flat map; ?flat in the address keeps the old flat start (tests and anyone who
   * wants it), and a browser without WebGL stays flat as before. Only a page still on its first view (the Map) is moved:
   * a page some other script has already sent elsewhere is left alone. This is a view choice only: nothing in the
   * simulation or the save changes.
   */
  if (!/[?&]flat\b/.test(location.search)) {
    let tries = 0;
    const startWorld = () => {
      if (!(typeof setView === 'function' && window.__planet && typeof view === 'string')) { if (++tries < 150) setTimeout(startWorld, 100); return; }
      if (!M || M.decide3D(probe()) === '2d') return;
      if (curView() !== 'surface') return;
      document.body.classList.add('world3d');
      setView('globe');
      enable().then(ok => { if (!ok) document.body.classList.remove('world3d'); });
    };
    startWorld();
  }
})();
