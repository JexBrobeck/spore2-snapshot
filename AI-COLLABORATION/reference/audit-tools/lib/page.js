/* audit-tools/lib/page.js — every in-page function the audit tools evaluate.
 *
 * Each function is a named declaration and is self-contained: Playwright serialises the source and runs it in
 * the page, so it may not close over this module. Named declarations also let self-test.js dispatch on
 * fn.name without a browser.
 *
 * Only the game's own public handles are used: window.__vis3d (enable, disable, active, info, surfaceInfo,
 * surfaceDebug), window.__sys(), window.__planet, window.__patch, and the names the page's classic scripts
 * share — setView / climbOut / probeAt / diveExact / playing / view / __setSpeed, plus the camera state the
 * renderer owns: `cam`, `camMoving()` and the dive overlay `trans` (render.js:78-101).
 *
 * That last group matters for TOOL-05: setView('close') changes `view` synchronously (input.js:81), so "the
 * view became close" is NOT "the descent camera arrived". `camMoving()` and `trans` are the app's own
 * read-only completion signal for the flat-map camera, and they are used as such. The 3D surface's descent is
 * a separate 1.15 s ease inside vis3d-surface.js (`updateCamera`: `entering += dt / 1.15`) with no exposed
 * handle at all — so for that one no completion can be observed, and the tool says so instead of guessing.
 */
'use strict';

/** Is the page up, is 3D there, which view, and what does the surface report. */
function probeState() {
  const out = {
    hasVis3d: !!window.__vis3d,
    hasSys: typeof window.__sys === 'function',
    hasSetView: false,
    hasClimbOut: false,
    hasProbeAt: false,
    hasPlanet: !!window.__planet,
    hasPatch: !!window.__patch,
    hasCam: false,
    hasCamMoving: false,
    hasTrans: false,
    view: null,
    playing: null,
    speed: null,
    vis3dActive: null,
    using3d: false,
    webgl: false,
    surfaceInfo: null,
    surfaceDebug: null,
    viewport: [0, 0],
    dpr: 1,
    ua: '',
    cores: null,
    mem: null,
  };
  try { out.hasSetView = typeof setView === 'function'; } catch (e) { }
  try { out.hasClimbOut = typeof climbOut === 'function'; } catch (e) { }
  try { out.hasProbeAt = typeof probeAt !== 'undefined'; } catch (e) { }
  try { out.hasCam = typeof cam !== 'undefined' && !!cam; } catch (e) { }
  try { out.hasCamMoving = typeof camMoving === 'function'; } catch (e) { }
  try { out.hasTrans = typeof trans !== 'undefined'; } catch (e) { }
  try { out.view = typeof view !== 'undefined' ? String(view) : null; } catch (e) { }
  try { out.playing = typeof playing !== 'undefined' ? !!playing : null; } catch (e) { }
  try { out.speed = typeof speed !== 'undefined' && Number.isFinite(speed) ? speed : null; } catch (e) { }
  try {
    const s = window.__sys ? window.__sys() : null;
    if (s && s.view) out.view = s.view;
  } catch (e) { }
  try {
    const v = window.__vis3d;
    out.vis3dActive = v ? !!v.active() : null;
    out.surfaceInfo = v && v.surfaceInfo ? v.surfaceInfo() : null;
    out.surfaceDebug = v && v.surfaceDebug ? v.surfaceDebug() : null;
  } catch (e) { }
  try { out.using3d = document.body.classList.contains('using3d'); } catch (e) { }
  try {
    const c = document.createElement('canvas');
    out.webgl = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { out.webgl = false; }
  try { out.viewport = [window.innerWidth, window.innerHeight]; } catch (e) { }
  try { out.dpr = window.devicePixelRatio || 1; } catch (e) { }
  try { out.ua = navigator.userAgent; } catch (e) { }
  try { out.cores = navigator.hardwareConcurrency || null; } catch (e) { }
  try { out.mem = navigator.deviceMemory || null; } catch (e) { }
  return out;
}

/** Load a committed world through the page's own import path (Saves.open → Saves.apply), as tests do. */
async function loadFixture(payload) {
  const p = payload || {};
  try {
    const w = document.getElementById('welcomeok');
    const welcome = document.getElementById('welcome');
    if (w && welcome && !welcome.hidden) w.click();
    const o = await Saves.open(p.text);
    Saves.apply(o, p.label || 'audit');
    const P = window.__planet;
    return {
      ok: true,
      year: P ? P.year : null,
      W: P ? P.W : null,
      H: P ? P.H : null,
      N: P ? P.N : null,
      animals: P ? P.animals.length : null,
      plants: P ? P.species.length : null,
      fungi: P ? P.fungi.length : null,
      land: P ? P.animals.filter(a => a.land).length : null,
      settlements: P && P.settlements ? P.settlements.length : 0,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** The land tile carrying the most measured animal lineages — chosen by measurement, not assumption. */
function findTile() {
  try {
    const P = window.__planet;
    if (!P) return { ok: false, error: 'window.__planet is not set' };
    let best = -1, bestK = -1;
    for (let k = 0; k < P.N; k++) {
      if (!(P.elev[k] > 0)) continue;
      let n = 0;
      for (let i = 0; i < P.animals.length; i++) {
        const a = P.animals[i];
        if (a.land && a.cover && a.cover[k] > 0.01) n++;
      }
      if (n > best) { best = n; bestK = k; }
    }
    if (bestK < 0) return { ok: false, error: 'no land tile carries animal coverage' };
    return { ok: true, k: bestK, lineages: best, i: bestK % P.W, j: Math.floor(bestK / P.W) };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Turn the 3D layer on or off through its own API, and report the resulting state. */
async function set3d(payload) {
  const on = !!(payload && payload.on);
  try {
    const v = window.__vis3d;
    if (!v) return { ok: false, error: 'window.__vis3d is absent (the 3D layer did not load)' };
    if (on) {
      if (!v.active()) v.enable();
    } else if (v.active()) {
      v.disable();
    }
    return {
      ok: true,
      active: !!v.active(),
      handoff: v.handles ? !!v.handles(String(view)) : null,
      using3d: document.body.classList.contains('using3d'),
      surfaceInfo: v.surfaceInfo ? v.surfaceInfo() : null,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Open the close-up on a tile, through the same seam tests/v_3d_surface.js uses. */
function enterClose(payload) {
  const p = payload || {};
  try {
    eval('probeAt = { i: ' + (p.i | 0) + ', j: ' + (p.j | 0) + ' }');
    eval('diveExact = true');
    eval("setView('close')");
    return { ok: true, view: eval('view'), hasPatch: !!window.__patch };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Leave the close-up for the flat surface map. */
function leaveClose() {
  try {
    eval("setView('surface')");
    return { ok: true, view: eval('view') };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Set the clock speed through the game's own control. */
function setSpeed(payload) {
  const p = payload || {};
  try {
    if (typeof __setSpeed !== 'function') return { ok: false, error: '__setSpeed is not a function' };
    __setSpeed(p.speed === undefined ? 1 : Number(p.speed));
    return { ok: true, speed: typeof speed !== 'undefined' ? speed : null, playing: typeof playing !== 'undefined' ? !!playing : null };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Make sure the world is running at the requested speed and the patch is live. */
function startPlaying(payload) {
  const p = payload || {};
  try {
    const pl = document.getElementById('play');
    if (pl && pl.getAttribute('aria-pressed') !== 'true') pl.click();
    if (typeof __setSpeed === 'function') __setSpeed(p.speed === undefined ? 1 : Number(p.speed));
    let agents = 0;
    let alive = 0;
    try {
      agents = window.__patch ? window.__patch.agents.length : 0;
      alive = window.__patch ? window.__patch.agents.filter(a => a.alive).length : 0;
    } catch (e) { }
    return {
      ok: true,
      playing: !!eval('playing'),
      speed: typeof speed !== 'undefined' ? speed : null,
      agents, alive,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

function pause() {
  try {
    const pl = document.getElementById('play');
    if (pl && pl.getAttribute('aria-pressed') === 'true') pl.click();
    return { ok: true, playing: !!eval('playing') };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/**
 * The patch and playback conditions a measurement must be equivalent in (TOOL-03).
 * Read-only: nothing here mutates the simulation.
 */
function stateNow() {
  const out = {
    ok: true,
    view: null, playing: null, speed: null,
    hasPatch: false, patchTime: null,
    population: null, alive: null, food: null, foodMax: null, lineages: null, selected: null,
    triangles: null, geometries: null, textures: null,
    at: null, error: null,
  };
  try { out.at = Math.round(performance.now() * 1000) / 1000; } catch (e) { }
  try { out.view = typeof view !== 'undefined' ? String(view) : null; } catch (e) { }
  try { out.playing = typeof playing !== 'undefined' ? !!playing : null; } catch (e) { }
  try { out.speed = typeof speed !== 'undefined' && Number.isFinite(speed) ? speed : null; } catch (e) { }
  try {
    const p = window.__patch;
    out.hasPatch = !!p;
    if (p) {
      out.patchTime = Number.isFinite(p.t) ? Math.round(p.t * 1000) / 1000 : null;
      out.population = (p.agents || []).length;
      out.alive = (p.agents || []).filter(a => a.alive).length;
      out.food = (p.food || []).length;
      out.foodMax = Number.isFinite(p.foodMax) ? p.foodMax : null;
      out.lineages = (p.lineages || []).length;
      const s = p.selected;
      out.selected = s ? { id: s.id === undefined ? null : s.id, sp: s.sp && s.sp.id !== undefined ? s.sp.id : null } : null;
    }
  } catch (e) {
    out.error = String((e && e.message) || e);
  }
  try {
    const i = window.__vis3d && window.__vis3d.info ? window.__vis3d.info() : null;
    if (i) { out.triangles = i.triangles; out.geometries = i.geometries; out.textures = i.textures; }
  } catch (e) { }
  return out;
}

/** The GPU actually rendering, and the tier the surface chose. Recorded with every measurement. */
function gpuInfo() {
  const out = { ok: false, renderer: null, vendor: null, webglVersion: null, maxTexture: null, tier: null, bodyClass: null, error: null };
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) { out.error = 'no WebGL context'; return out; }
    out.ok = true;
    out.webglVersion = gl.getParameter(gl.VERSION) || null;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    out.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : (gl.getParameter(gl.RENDERER) || null);
    out.vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : (gl.getParameter(gl.VENDOR) || null);
    out.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE) || null;
  } catch (e) {
    out.error = String((e && e.message) || e);
  }
  try { out.bodyClass = document.body.className; } catch (e) { }
  try {
    const d = window.__vis3d && window.__vis3d.surfaceDebug ? window.__vis3d.surfaceDebug() : null;
    out.tier = d && d.tier !== undefined ? d.tier : null;
  } catch (e) { }
  return out;
}

/** Renderer memory counters — the geometry/texture counts the M1 ±5 criterion is about. */
function rendererNow() {
  try {
    const v = window.__vis3d;
    if (!v || !v.info) return { ok: false, error: 'window.__vis3d.info is absent' };
    const i = v.info();
    const s = i.surface || null;
    return {
      ok: true,
      calls: i.calls, triangles: i.triangles, geometries: i.geometries, textures: i.textures,
      surface: s ? {
        calls: s.calls, triangles: s.triangles, geometries: s.geometries,
        plants: s.plants, fungi: s.fungi, animals: s.animals,
      } : null,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/**
 * Timestamped frame sampler. Intervals are consecutive rAF stamps, exactly the quantity the app's own
 * bench() reports, but each frame carries its own timestamp so windows can be cut by time rather than by
 * counting backwards from the end.
 */
function sampler(payload) {
  const p = payload || {};
  const ms = p.ms || 10000;
  return new Promise(resolve => {
    const frames = [];
    let firstStamp = null;
    let last = 0;
    const startedAt = performance.now();
    function step(t) {
      if (firstStamp === null) firstStamp = t;
      if (last) frames.push({ t: Math.round((t - firstStamp) * 1000) / 1000, d: Math.round((t - last) * 1000) / 1000 });
      last = t;
      if (t - startedAt < ms) {
        requestAnimationFrame(step);
        return;
      }
      resolve({
        ok: true,
        frames,
        intervals: frames.map(f => f.d),
        spanMs: Math.round((performance.now() - startedAt) * 1000) / 1000,
        firstAt: firstStamp,
        lastAt: t,
        frameCount: frames.length + 1,
        initialRafOffsetMs: Math.round((firstStamp - startedAt) * 1000) / 1000,
      });
    }
    requestAnimationFrame(step);
  });
}

/**
 * Sampler across a transition, with timestamps and an explicit completion record.
 *   { mode: 'descent'|'climb', i, j, ms, delay, observeCompletion }
 *
 * Both trigger times are recorded: `rafMs` (relative to the first frame) and `nowMs` (performance.now relative
 * to the sampler's start). They differ by the initial rAF offset, which is reported so the alignment is
 * auditable rather than assumed.
 *
 * Completion:
 *   observed — first frame after the trigger where the app's own `camMoving()` is false and the dive overlay
 *              `trans` has cleared (render.js:86-101). Only meaningful for the flat-map camera: the 2D
 *              descent and the climb-out.
 *   unavailable — when `cam` / `camMoving` are not reachable. The caller must then use a conservative window
 *              and report it as such. The 3D surface's own descent case is never "observed" by this sampler,
 *              because its ease lives inside vis3d-surface.js where nothing is exposed.
 */
function transitionSampler(payload) {
  const p = payload || {};
  const ms = p.ms || 4000;
  const delay = p.delay === undefined ? 400 : p.delay;
  const climb = p.mode === 'climb';
  const observe = p.observeCompletion !== false;
  return new Promise(resolve => {
    const frames = [];
    let firstStamp = null;
    let last = 0;
    let trigger = null;
    let viewAtTrigger = null;
    let viewSettledAt = null;
    let cameraSettledAt = null;
    let overlaySeen = false;
    let postFrames = 0;
    let triggerError = null;
    let camAtTrigger = null;
    let camAtEnd = null;
    const startedAt = performance.now();

    const hasCam = (() => { try { return typeof cam !== 'undefined' && !!cam; } catch (e) { return false; } })();
    const hasCamMoving = (() => { try { return typeof camMoving === 'function'; } catch (e) { return false; } })();

    function readCam() {
      try {
        const c = cam;
        return {
          z: c.z, tz: c.tz, cx: c.cx, tcx: c.tcx, cy: c.cy, tcy: c.tcy,
          dz: Math.abs(c.tz - c.z), dx: Math.abs(c.tcx - c.cx), dy: Math.abs(c.tcy - c.cy),
        };
      } catch (e) { return null; }
    }
    function isMoving() {
      try { if (hasCamMoving) return !!camMoving(); } catch (e) { }
      const c = readCam();
      if (!c) return null;
      return c.dz > 0.002 || c.dx > 0.01 || c.dy > 0.01;
    }
    function overlay() {
      try { return typeof trans !== 'undefined' && trans ? { ms: trans.ms, dir: trans.dir } : null; } catch (e) { return null; }
    }
    function currentView() {
      try { return typeof view !== 'undefined' ? String(view) : null; } catch (e) { return null; }
    }

    function step(t) {
      if (firstStamp === null) firstStamp = t;
      const rel = Math.round((t - firstStamp) * 1000) / 1000;
      if (last) frames.push({ t: rel, d: Math.round((t - last) * 1000) / 1000 });
      last = t;
      const now = performance.now() - startedAt;

      if (trigger === null && now >= delay) {
        trigger = { rafMs: rel, nowMs: Math.round(now * 1000) / 1000 };
        camAtTrigger = readCam();
        viewAtTrigger = currentView();
        try {
          if (climb) {
            eval('climbOut()');
          } else {
            eval('probeAt = { i: ' + (p.i | 0) + ', j: ' + (p.j | 0) + ' }');
            eval('diveExact = true');
            eval("setView('close')");
          }
        } catch (e) {
          triggerError = String((e && e.message) || e);
        }
      }

      if (trigger !== null) {
        postFrames += 1;
        const v = currentView();
        if (viewSettledAt === null && (climb ? v === 'surface' : v === 'close')) viewSettledAt = rel;
        if (observe && cameraSettledAt === null) {
          const ov = overlay();
          if (ov) overlaySeen = true;
          const mv = isMoving();
          /* Two frames of grace: the trigger frame itself has not been eased yet. */
          if (mv === false && ov === null && postFrames >= 2 && viewSettledAt !== null) cameraSettledAt = rel;
        }
      }

      if (now < ms) {
        requestAnimationFrame(step);
        return;
      }
      camAtEnd = readCam();
      const observed = cameraSettledAt !== null;
      let method = 'unavailable';
      if (!observe) method = 'not requested (completion is not observable for this transition)';
      else if (hasCam) method = hasCamMoving ? 'camMoving() + trans overlay' : 'cam deltas + trans overlay';
      resolve({
        ok: !triggerError,
        error: triggerError,
        mode: climb ? 'climb' : 'descent',
        frames,
        intervals: frames.map(f => f.d),
        spanMs: Math.round((performance.now() - startedAt) * 1000) / 1000,
        trigger,
        initialRafOffsetMs: Math.round((firstStamp - startedAt) * 1000) / 1000,
        viewAtTrigger, viewSettledAt, cameraSettledAt,
        overlaySeen,
        completion: {
          requested: observe,
          observed,
          available: observe && hasCam,
          method,
          note: observed
            ? 'camera arrival observed through the app\'s own read-only state'
            : (observe
              ? 'camera arrival could not be observed through available read-only handles'
              : 'completion was not requested for this transition'),
        },
        camAtTrigger, camAtEnd,
        endView: currentView(),
        frameCount: frames.length + 1,
      });
    }
    requestAnimationFrame(step);
  });
}

/** What the surface reports right now: counts, and the debug record's capacity when present. */
function surfaceNow() {
  try {
    const v = window.__vis3d;
    if (!v) return { ok: false, error: 'window.__vis3d is absent' };
    const info = v.surfaceInfo ? v.surfaceInfo() : null;
    const debug = v.surfaceDebug ? v.surfaceDebug() : null;
    return {
      ok: true,
      active: !!v.active(),
      info: info,
      triangles: info ? info.triangles : null,
      calls: info ? info.calls : null,
      agents: debug ? debug.agents : null,
      animals: debug ? debug.animals : null,
      hidden: debug ? debug.hidden : null,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** Press one of the game's own view buttons, so the view changes by its own path. */
function goView(payload) {
  const p = payload || {};
  try {
    const b = document.querySelector('#views [data-v="' + p.view + '"]');
    if (!b) return { ok: false, error: 'no view button for ' + p.view };
    b.click();
    return { ok: true, view: window.__sys ? window.__sys().view : null };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** What the globe layer reports: draw calls and triangles for the planet view. */
function globeNow() {
  try {
    const v = window.__vis3d;
    if (!v) return { ok: false, error: 'window.__vis3d is absent' };
    const i = v.info ? v.info() : null;
    return { ok: true, active: !!v.active(), info: i, triangles: i ? i.triangles : null, calls: i ? i.calls : null };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
}

/** The page's own memory reading, where the browser exposes it (needs crossOriginIsolated). */
async function heapNow() {
  try {
    if (typeof performance.measureUserAgentSpecificMemory !== 'function') {
      return { ok: false, unavailable: 'performance.measureUserAgentSpecificMemory is not exposed' };
    }
    const m = await performance.measureUserAgentSpecificMemory();
    return { ok: true, bytes: m.bytes, breakdown: (m.breakdown || []).length };
  } catch (e) {
    return { ok: false, unavailable: String((e && e.message) || e) };
  }
}

module.exports = {
  probeState, loadFixture, findTile, set3d, enterClose, leaveClose, setSpeed,
  startPlaying, pause, stateNow, gpuInfo, rendererNow, sampler, transitionSampler,
  surfaceNow, heapNow, goView, globeNow,
};
