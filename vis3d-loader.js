/* vis3d-loader.js — VISUAL-001: the seam between the game and the WebGL layer.
 *
 * Contract — Owns: the separate 3D canvas's lifecycle, the capability probe, the 2D fallback switch, the frame loop and
 * pointer gestures. Reads: the game's globals (planet, system, view, sel, cur, probeAt, BIOMES, bodyColor, draw,
 * legendCard, showProbe, __banner). Writes: none of the simulation. The 2D context on #map is never touched: it was
 * acquired in game.js and stays valid for the whole life of the page.
 */
(function () {
  'use strict';
  const cv2 = document.getElementById('map'), cv3 = document.getElementById('map3d'), btn = document.getElementById('btn3d');
  if (!cv2 || !cv3 || !btn) return;

  const M = window.Vis3DMath;
  let mod = null, starting = null, active = false, raf = 0, last = 0, cap = null, lost = false, shown = false;
  const ptr = new Map();
  let pinch = 0, moved = 0, lastTap = 0, lastBody = -1, lastCell = -1;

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
    const sys = typeof system !== 'undefined' ? system : null;
    if (!P || !sys) return null;
    /* VISUAL-003 V-01: the light must come from where the body is *drawn*, not from where the record has it. The bodies
     * move on presentation time, so the star direction does too; authoritative system.t is read and never written. */
    const tDisp = window.Presentation ? window.Presentation.systemDisplayT(sys.t) : sys.t;
    const B = sys.bodies, lay = M.orbitLayout(B), p = M.orbitPoint(B[cur], tDisp, lay[cur]);
    const pt = (typeof patch !== 'undefined' && patch) ? patch : null;
    const k = pt ? pt.k : (typeof probeAt !== 'undefined' && probeAt ? probeAt.j * P.W + probeAt.i : -1);
    return {
      /* VISUAL-003: BIOMES is a top-level binding, not a window property, so `window.BIOMES` was always undefined and
       * every cell of the 3D globe fell back to the grey default. Read the binding itself. */
      planet: P, biomes: window.BIOMES || (typeof BIOMES !== 'undefined' ? BIOMES : null), system: sys, bodies: B,
      sel: (typeof sel === 'number' ? sel : cur), cur: (typeof cur === 'number' ? cur : 0),
      sun: M.sunDirection(p), // points from the planet toward its star, not outward

      bodyColours: B.map(b => (typeof bodyColor === 'function' ? bodyColor(b) : [150, 130, 110])),
      tier: tier(), patch: pt, focus: k, view: curView()
    };
  }

  function size() {
    if (!mod) return;
    const r = cv3.getBoundingClientRect();
    mod.resize(Math.max(200, r.width || cv3.clientWidth), Math.max(150, r.height || cv3.clientHeight), window.devicePixelRatio || 1);
  }

  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  /* VISUAL-004 M3 R2: the observation chip. The surface reports the organism the player picked; the chip follows it
   * by identity (an agent id, not a screen point) and hides when the surface reports nothing. Only a change rewrites
   * the DOM: the panel is checked once per frame, written when the record changes. */
  let obsKey = '';
  function observeSync() {
    if (!mod || !mod.selection) return;
    const sel = mod.selection();
    const key = sel ? [sel.kind, sel.id, sel.name, sel.behaviour, sel.form].join('~') : '';
    if (key === obsKey) return;
    obsKey = key;
    if (typeof window.__observe3d === 'function') window.__observe3d(sel || null);
  }
  function observeClear() {
    obsKey = '';
    if (typeof window.__observe3d === 'function') window.__observe3d(null);
  }

  function tick(ts) {
    if (!active) return;
    raf = requestAnimationFrame(tick);
    if (!handles(curView())) { last = 0; return; }
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    try { mod.frame(snapshot(), dt); } catch (err) { console.warn('3D frame failed:', err); fallback('frame', err); return; }
    observeSync();
  }

  function start() { if (!raf && mod && handles(curView())) { last = 0; raf = requestAnimationFrame(tick); } }

  /* Shows whichever layer the current view needs. Never destroys the 2D canvas. */
  function apply() {
    const v = curView(), on = handles(v);
    document.body.classList.toggle('using3d', on);
    if (window.Presentation) document.body.dataset.activity = window.Presentation.activityFor(v);
    if (on && mod) {
      try { mod.setMode(v === 'system' ? 'system' : v === 'close' ? 'surface' : 'globe'); size(); start(); }
      catch (err) { console.warn('The 3D view could not switch modes; keeping the flat map:', err); fallback('mode', err); return; }
    } else { stop(); observeClear(); if (mod && mod.surfaceExit) mod.surfaceExit(); }
    if (!on && shown && typeof draw === 'function') draw(); // only repaint the flat map if the 3D layer had been covering it
    shown = on;
  }

  /* M5: why the 3D layer last stood down. A silent fallback to the flat map is indistinguishable from "this browser has
   * no WebGL", which is exactly the ambiguity that made a rendering fault look like a capability limit. The reason and
   * the error message are kept for the interface and for the page tests. */
  let lastFallback = null;
  function fallback(reason, err) {
    lastFallback = { reason: reason || 'error', message: (err && (err.message || String(err))) || null, at: Date.now() };
    if (mod && mod.surfaceExit) mod.surfaceExit();
    active = false; stop(); shown = false;
    if (cap) cap.failed = true; // a lost context is not retried this session; the flat map is the reliable path
    if (reason === 'lost') lost = true;
    document.body.classList.remove('using3d');
    btn.setAttribute('aria-pressed', 'false');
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
      starting = null; mod = null; fallback('start', err);
      say('The 3D view could not start here, so the map stays flat.');
      return false;
    });
    return starting;
  }

  function disable() {
    if (mod && mod.surfaceExit) mod.surfaceExit();
    active = false; stop(); shown = false;
    document.body.classList.remove('using3d');
    btn.setAttribute('aria-pressed', 'false');
    if (typeof draw === 'function') draw();
  }

  /* ---------- gestures on the 3D canvas ---------- */
  cv3.addEventListener('pointerdown', e => {
    if (!handles(curView())) return;
    if (mod && mod.cancelTravel) mod.cancelTravel(); // a touch is a decision: it stops any camera move in progress
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv3.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety */ }
    if (ptr.size === 1) moved = 0;
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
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
    mod.orbit(dx, dy);
  });
  /* QA-007: a tap is timed by the event that carried it, never by when its handler finished. The cold double tap
   * failed because the first tap's handler built a planet (about 1,461 ms) and the second tap was then read as a new
   * selection; event timestamps cannot be stretched that way. The gesture window itself is unchanged. */
  const NAV = window.Nav3D || { TAP_MS: 400, isDoubleTap: (p, t, a, b) => p >= 0 && p === t && b - a < 400 };
  function lift(e, tap) {
    const had = ptr.delete(e.pointerId);
    if (ptr.size < 2) pinch = 0;
    if (!had || !tap || !active || !mod || moved > 8) return;
    const at = e && typeof e.timeStamp === 'number' ? e.timeStamp : performance.now();
    const hit = mod.pick(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.organism) { // VISUAL-004 M3 R2: a tap on the ground opens the observation chip for what it found
      observeSync();
      return;
    }
    if (hit.body !== undefined) {
      const twice = NAV.isDoubleTap(lastBody, hit.body, lastTap, at);
      if (typeof sel !== 'undefined') sel = hit.body;
      if (mod.focus) mod.focus(hit.body);
      if (typeof legendCard === 'function') legendCard();
      if (twice) { // a double tap steps to that planet, the way the card's "go" does
        lastTap = 0; lastBody = -1;
        /* one door for entering: it ignores a duplicate press, shows the loading state while a cold world is made, and
         * refuses to land the build if the player has picked another world in the meantime */
        if (typeof enterPlanet === 'function') enterPlanet(hit.body, { view: 'globe' });
        else if (typeof switchTo === 'function') { switchTo(hit.body); if (typeof setView === 'function') setView('globe'); }
      } else { lastTap = at; lastBody = hit.body; }
    } else if (hit.cell >= 0) {
      /* VISUAL-003 rev 4: the second tap of a double tap descends to the cell the *first* tap chose. Requiring both taps
       * to land on the same cell made the gesture unreliable on a turning globe (the world moves between them), which is
       * exactly the phone case it exists for. */
      const twice = lastCell >= 0 && at - lastTap < NAV.TAP_MS;
      if (twice && typeof setView === 'function') {
        if (typeof probeAt !== 'undefined' && planet) probeAt = { i: lastCell % planet.W, j: (lastCell / planet.W) | 0 };
        lastTap = 0; lastCell = -1; setView('close');
      } else {
        if (typeof probeAt !== 'undefined') probeAt = { i: hit.cell % planet.W, j: (hit.cell / planet.W) | 0 };
        if (typeof showProbe === 'function') showProbe();
        lastTap = now; lastCell = hit.cell;
      }
    }
  }
  cv3.addEventListener('pointerup', e => lift(e, true));
  cv3.addEventListener('pointercancel', e => lift(e, false));
  function zoom3(f) {
    const wasGlobe = curView() === 'globe';
    const r = mod.zoom(f);
    if (r === 'out' && typeof climbOut === 'function') climbOut();
    else if (r === 'in' && typeof setView === 'function') {
      /* VISUAL-003 V-05: arrive where the player was looking. Zooming in without having picked a cell lands on the cell
       * under the centre of the view, so the descent is never to a stale or arbitrary location. */
      if (wasGlobe && mod.centerCell) {
        const k = mod.centerCell();
        if (k >= 0 && typeof probeAt !== 'undefined' && typeof planet !== 'undefined' && planet) probeAt = { i: k % planet.W, j: (k / planet.W) | 0 };
      }
      setView('close');
    }
  }
  cv3.addEventListener('wheel', e => {
    if (!handles(curView()) || !mod) return;
    e.preventDefault();
    zoom3(e.deltaY < 0 ? 1.12 : 1 / 1.12);
  }, { passive: false });


  /* The + and − buttons keep working in 3D: their clicks are caught before the 2D camera's handler sees them. */
  document.addEventListener('click', e => {
    if (!handles(curView()) || !mod) return;
    const b = e.target.closest && e.target.closest('#zin,#zout');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    zoom3(b.id === 'zin' ? 1.25 : 1 / 1.25);
  }, true);

  /* CL-004: in World view the 3D button does something explicit. It moves to the globe, where the 3D layer has a
     meaning, and then engages; if the layer cannot start, the existing messages say why instead of a silent no-op. */
  btn.addEventListener('click', () => {
    if (active) { disable(); return; }
    if (curView() === 'surface' && typeof setView === 'function') setView('globe');
    enable();
  });

  if (window.ResizeObserver) new ResizeObserver(() => { if (handles(curView())) size(); }).observe(cv3);
  window.addEventListener('resize', () => { if (handles(curView())) size(); });

  window.__vis3d = {
    handles, enable, disable, apply, lost: () => lost,
    /** M5: the reason the 3D layer last stood down, or null. Evidence, not a status message. */
    fallback: () => lastFallback,
    active: () => active,     info: () => (mod ? mod.info() : null), buffer: () => (mod ? mod.buffer : null),
    /** VISUAL-004 M3 R2: clear the picked organism (the observation chip's close button). */
    clearSelection: () => { if (mod && mod.clearSelection) mod.clearSelection(); observeClear(); },
    selection: () => (mod && mod.selection ? mod.selection() : null),
    surfaceInfo: () => (mod && mod.surfaceInfo ? mod.surfaceInfo() : null),
    surfaceDebug: () => (mod && mod.surfaceDebug ? mod.surfaceDebug() : null),
    /** VISUAL-006 M5.1: the built surface field — drawn resolution, land share, the authoritative grid behind it. */
    geo: () => (mod && mod.geo ? mod.geo() : null),
    /** VISUAL-006 M5.2: the heading a descent will inherit, and whether an arrival is in flight. */
    transition: () => (mod && mod.transition ? mod.transition() : null),
    /** VISUAL-003: presentation time, rotation basis, display clock and the rendering budget as measured. */
    presentation: () => (mod && mod.presentation ? mod.presentation() : null),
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
    /** VISUAL-003 rev 3: is a camera move in progress (so "interruptible" can be checked, not guessed). */
    travelActive: () => !!(mod && mod.travelActive && mod.travelActive()),
    /** VISUAL-003 rev 3: the renderer's own orientation and light for a body, for the acceptance checks. */
    orientation: i => (mod && mod.orientation && handles(curView()) ? mod.orientation(i) : null),
    /** Point the system camera at a body (a tap does this for the player; the walkthrough needs it too). */
    focus: i => { if (mod && mod.focus && handles(curView())) mod.focus(i); },
    /** Called by setView after the view changes. */
    sync: apply
  };
})();
