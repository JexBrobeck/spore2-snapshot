/* audit-tools/descent-attribution.js — PERF-003: where does the descent's long interval actually go?
 *
 *   CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/descent-attribution.js
 *
 * PERF-002 recorded one 550.6 ms interval during the 3D descent and could not say which work occupied it: the
 * sampler records rAF *timestamps*, and a start-to-start interval cannot separate "a callback ran for 550 ms" from
 * "the browser delivered no frame for 550 ms". This tool answers that question and nothing else.
 *
 * What it does
 *   • wraps requestAnimationFrame and records each callback's own entry and exit time, separately from its stamp;
 *   • groups callbacks by shared rAF timestamp and cuts intervals between distinct stamps, so a browser that runs
 *     several callbacks against one stamp cannot have a whole gap credited to whichever of them ran last;
 *   • installs the production identity guard and refuses to measure unless the shipped files are the frozen successor;
 *   • classifies every callback by what it actually called — Patch.step / the game loop, the 3D loader's snapshot
 *     (Vis3DMath.orbitPoint) / presentation, the run's own sampler, or neither;
 *   • times the reachable structural and patch entry points (CloseUp.Patch, Patch.prototype.step, openPatch,
 *     setView, and on Vis3DSurface: terrainWindow, surfaceStructureKey, surfaceEcologyKey, reliefKey,
 *     placeVegetation, placeFungi, modelSpec, tierProfile);
 *   • records playback state and the actual number of Patch.step calls inside the window;
 *   • records deferred interface work through the page's own __onView path (input.js:81 schedules it with setTimeout),
 *     with its latency relative to the trigger;
 *   • counts and times WebGL program creation, program-status queries, uploads and submission, per callback;
 *   • takes a CPU profile and a trace spanning the descent, and reduces the trace to a small named summary plus the
 *     longest main-thread task with its heaviest children;
 *   • descends three times in one session and once on a fresh page, re-applying the same fixture and tile before each
 *     descent, and pausing, un-instrumenting and taking the session page out of 3D before the fresh page is measured.
 *
 * What it deliberately does not do
 *   • no gl.finish(), no readPixels of its own, no forced compilation, no inserted synchronization of any kind: the
 *     wrappers only observe calls the renderer already makes. A cost paid inside the driver after a call this tool
 *     cannot see will show up as a gap with no JS inside it — which is itself a finding, not a failure;
 *   • no stack capture per callback or per GL call (bounded instrumentation; classification is by observed calls);
 *   • it sets no acceptance threshold and evaluates no M1 criterion. It attributes work. The 550.6 ms interval stays
 *     the property of the PERF-002 evidence; this tool produces new evidence beside it.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 every guard passed · 1 a guard failed · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const A = require('./lib/audit');
const P = require('./lib/page');
const Prof = require('./lib/profile');

const TOOL = 'descent-attribution';
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';
const WINDOW_MS = Math.max(600, Number(process.env.AUDIT_DESCENT_MS) || 2600);
const DELAY_MS = Math.max(0, Number(process.env.AUDIT_DESCENT_DELAY_MS) || 300);
const SETTLE_MS = process.env.AUDIT_SETTLE_MS === undefined ? 900 : Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 0);
const DESCENTS = Math.max(1, Math.min(5, Number(process.env.AUDIT_DESCENTS) || 3));
const FRESH_PAGE = process.env.AUDIT_DESCENT_FRESH !== '0';
const WANT_PROFILE = process.env.AUDIT_PROFILE !== '0';
const WANT_TRACE = process.env.AUDIT_TRACE !== '0';
const MIN_FRAMES = 40;

/* Trace categories. `gpu` is included because the question is partly "did the GPU process, not the page, hold the
 * main thread". `devtools.timeline` carries RunTask/FunctionCall/Program/GPUTask; `v8.execute` carries script time. */
const TRACE_CATEGORIES = [
  'devtools.timeline', 'v8.execute', 'blink.user_timing', 'toplevel', 'gpu',
  'disabled-by-default-devtools.timeline.frame',
];

/** Trace events worth summing: the ones that can own a 550 ms gap. */
const TRACE_OF_INTEREST = [
  'RunTask', 'FunctionCall', 'EvaluateScript', 'TimerFire', 'EventDispatch',
  'GPUTask', 'RasterTask', 'Commit', 'CompositeLayers', 'DrawFrame', 'BeginFrame', 'BeginMainFrame',
  'UpdateLayer', 'UpdateLayoutTree', 'Layout', 'Paint', 'PrePaint', 'ParseHTML',
  'Program', 'ShaderModule', 'LinkProgram', 'CompileShader', 'CreateProgram',
  'GarbageCollection', 'MajorGC', 'MinorGC', 'V8.GC',
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------------------------------------------------------------------------------------------------------
 * In-page probes. Each is a self-contained named declaration: Playwright serializes its source into the page, so it
 * may not close over this module. They share nothing except `window.__descentAudit`, which probeInstall creates.
 * ------------------------------------------------------------------------------------------------------------- */

/** Is the page up? Self-contained so a fresh page can be waited on with page.waitForFunction. */
function descentPageReady() {
  try {
    const sys = typeof window.__sys === 'function' ? window.__sys() : null;
    const splash = document.getElementById('splash');
    return !!(
      window.Saves && typeof window.Saves.esc === 'function' &&
      sys && Number.isFinite(sys.frame) &&
      window.__planet && window.__vis3d &&
      typeof setView === 'function' && typeof climbOut === 'function' &&
      (!splash || splash.hidden)
    );
  } catch (e) {
    return false;
  }
}

/**
 * Inventory (apply:false) or install (apply:true) the instrumentation.
 *
 * Pass 1 resolves every declared target and records whether it is present, writable and of the expected type. With
 * apply:false nothing is installed, so a missing target is diagnosed before any measurement. With apply:true the
 * installation is refused — nothing wrapped at all — when a required target is missing, and each wrapper's effect is
 * verified by identity after assignment. A wrapper that did not take effect is reported, never counted as zero cost.
 *
 * A target that cannot be reached at all is listed in `unreachable` with what is measured in its place: the surface
 * factory's internals (setStructural, makeTerrain, makeInstances, surface.frame, surface.render) and the loader's
 * surfaceExit are not on any public handle, so they are measured through the core functions they call and through GL
 * submission, and the document says so.
 */
function probeInstall(payload) {
  const p = payload || {};
  const apply = p.apply !== false;
  const now = () => performance.now();
  const r3 = v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) / 1000 : v);

  if (!apply) {
    /* Inventory only: resolve every target, install nothing. */
    const inv = { ok: true, apply: false, at: new Date().toISOString(), present: [], missing: [], optionalMissing: [], unreachable: [], knownAbsent: [] };
    const need = (label, get) => {
      let t = null;
      try { t = get(); } catch (e) { t = undefined; }
      const ok = typeof t === 'function';
      (ok ? inv.present : inv.missing).push({ label, type: typeof t });
      return ok;
    };
    const v3 = window.__vis3d;
    const C = window.CloseUp;
    const M = window.Vis3DMath;
    const S = window.Vis3DSurface;
    inv.present.push({ label: 'window.__vis3d (object)', type: typeof v3 });
    need('window.setView', () => typeof setView === 'function' ? setView : undefined);
    need('window.openPatch', () => typeof openPatch === 'function' ? openPatch : undefined);
    need('window.climbOut', () => typeof climbOut === 'function' ? climbOut : undefined);
    need('window.draw', () => typeof draw === 'function' ? draw : undefined);
    need('window.legendCard', () => typeof legendCard === 'function' ? legendCard : undefined);
    need('window.patchCard', () => typeof patchCard === 'function' ? patchCard : undefined);
    need('window.readouts', () => typeof readouts === 'function' ? readouts : undefined);
    need('window.__vis3d.sync', () => (v3 && typeof v3.sync === 'function' ? v3.sync : undefined));
    need('window.__vis3d.apply', () => (v3 && typeof v3.apply === 'function' ? v3.apply : undefined));
    need('CloseUp.Patch', () => (C && typeof C.Patch === 'function' ? C.Patch : undefined));
    need('CloseUp.Patch.prototype.step', () => (C && C.Patch && typeof C.Patch.prototype.step === 'function' ? C.Patch.prototype.step : undefined));
    need('Vis3DMath.orbitPoint', () => (M && typeof M.orbitPoint === 'function' ? M.orbitPoint : undefined));
    need('Vis3DMath.orbitLayout', () => (M && typeof M.orbitLayout === 'function' ? M.orbitLayout : undefined));
    need('Vis3DMath.sunDirection', () => (M && typeof M.sunDirection === 'function' ? M.sunDirection : undefined));
    for (const n of ['terrainWindow', 'surfaceStructureKey', 'surfaceEcologyKey', 'reliefKey', 'placeVegetation', 'placeFungi', 'modelSpec', 'tierProfile']) {
      need('Vis3DSurface.' + n, () => (S && typeof S[n] === 'function' ? S[n] : undefined));
    }
    const g2 = typeof WebGL2RenderingContext === 'function' ? WebGL2RenderingContext : null;
    const g1 = typeof WebGLRenderingContext === 'function' ? WebGLRenderingContext : null;
    inv.present.push({ label: 'WebGL2RenderingContext', type: typeof g2 });
    inv.present.push({ label: 'WebGLRenderingContext', type: typeof g1 });
    if (!g2 && !g1) inv.missing.push({ label: 'a WebGL context prototype', type: 'undefined' });
    if (typeof window.__onView === 'function') inv.present.push({ label: 'window.__onView (optional)', type: 'function' });
    else inv.optionalMissing.push({ label: 'window.__onView', type: typeof window.__onView });

    /* Verified absent: the loader exposes no surfaceExit. Wrapping it would be an inert wrapper reporting zero. */
    const se = v3 ? typeof v3.surfaceExit : 'undefined';
    inv.knownAbsent.push({ path: 'window.__vis3d.surfaceExit', type: se, wrapped: false, note: 'the loader does not expose it; nothing is wrapped' });
    for (const label of ['surface.frame', 'surface.render', 'setStructural', 'makeTerrain', 'makeInstances', 'makeAnimals']) {
      inv.unreachable.push({ target: label, note: label.indexOf('surface.') === 0 ? 'inside the surface closure; measured through the loader frame (Vis3DMath.orbitPoint) and GL submission' : 'inside the surface closure; measured through the core functions it calls (terrainWindow, placeVegetation, modelSpec, reliefKey)' });
    }
    inv.ok = inv.missing.length === 0;
    return inv;
  }

  if (window.__descentAudit && window.__descentAudit.installed) {
    return { ok: false, apply: true, error: 'the probe is already installed on this page' };
  }

  const maxFrames = Math.min(20000, Math.max(1, Number(p.maxFrames) || 8000));
  const state = {
    installed: false, at: new Date().toISOString(), caps: { frames: maxFrames, events: 400 },
    frames: [], cur: null, overflow: 0,
    counts: {}, callsMs: {}, outsideMs: {}, gl: {},
    declared: [], absent: [], optionalAbsent: [], knownAbsent: [], unreachable: [], originals: [],
    glOriginals: [], glMarkers: [], glDeclared: [],
    onView: [], trigger: null, run: null,
  };

  /* --- counters. No allocation per callback beyond a small fixed-shape record; no stacks. --- */
  function note(kind, name, dt) {
    const f = state.cur;
    state.counts[kind] = (state.counts[kind] || 0) + 1;
    const key = kind + ':' + name;
    state.callsMs[key] = (state.callsMs[key] || 0) + dt;
    if (!f) { state.outsideMs[key] = (state.outsideMs[key] || 0) + dt; return; }
    if (kind === 'game') { f.cls.game = 1; f.patchSteps = (f.patchSteps || 0) + 1; }
    else if (kind === 'patch') f.cls.game = 1;
    else if (kind === 'vis3d') f.cls.vis3d = 1;
    else if (kind === 'structure') f.structural = (f.structural || 0) + 1;
    else if (kind === 'key') f.keys = (f.keys || 0) + 1;
    else if (kind === 'veg') f.veg = (f.veg || 0) + 1;
    if (!f.ms) f.ms = {};
    f.ms[name] = (f.ms[name] || 0) + dt;
  }

  function bumpGL(method, dt) {
    const g = state.gl[method] || (state.gl[method] = { n: 0, ms: 0, maxMs: 0 });
    g.n += 1; g.ms += dt; if (dt > g.maxMs) g.maxMs = dt;
    const f = state.cur;
    if (f) {
      if (!f.gl) f.gl = {};
      const e = f.gl[method] || (f.gl[method] = [0, 0]);
      e[0] += 1; e[1] += dt;
      f.glc = (f.glc || 0) + 1; f.glt = (f.glt || 0) + dt;
    } else {
      state.outsideMs['gl:' + method] = (state.outsideMs['gl:' + method] || 0) + dt;
    }
  }

  /**
   * Wrap one function in place. Preserves arguments, return value, `this` and exception behaviour (the try/finally
   * re-raises the original error). Returns false — and records why — when the property is absent or the assignment
   * does not take, so no wrapper is ever installed without proof it is the one being called.
   */
  function wrap(owner, name, label, kind, opts) {
    const o = opts || {};
    const miss = why => {
      if (o.silent) return false;
      (o.optional ? state.optionalAbsent : state.absent).push(label + ' (' + why + ')');
      return false;
    };
    let orig = null;
    try { orig = owner ? owner[name] : null; } catch (e) { orig = null; }
    if (typeof orig !== 'function') return miss('absent');
    const w = function () {
      const t0 = now();
      try { return orig.apply(this, arguments); }
      finally { const dt = now() - t0; if (!o.silent) note(kind, name, dt); }
    };
    try { Object.defineProperty(w, 'name', { value: (orig && orig.name) || name, configurable: true }); } catch (e) { /* cosmetic */ }
    try { owner[name] = w; } catch (e) { return miss('not writable'); }
    if (owner[name] !== w) return miss('assignment did not take');
    if (!o.silent) { state.originals.push({ owner, name, orig, label }); state.declared.push(label); }
    return true;
  }

  /* --- Preconditions before anything is installed: a half-installed probe is worse than none. --- */
  const raf = window.requestAnimationFrame;
  if (typeof raf !== 'function') {
    return { ok: false, apply: true, error: 'window.requestAnimationFrame is absent, so no callback can be timed' };
  }
  let glProtos = 0;
  for (const proto of [typeof WebGL2RenderingContext === 'function' ? WebGL2RenderingContext.prototype : null,
    typeof WebGLRenderingContext === 'function' ? WebGLRenderingContext.prototype : null]) {
    if (proto && !proto.__descentAuditWrapped) glProtos += 1;
  }
  if (!glProtos) return { ok: false, apply: true, error: 'no unchecked WebGL context prototype is available to observe' };

  /* --- rAF: the only place a callback's own entry and exit time is knowable. --- */
  window.requestAnimationFrame = function (cb) {
    if (typeof cb !== 'function') return raf.call(window, cb);
    return raf.call(window, function (ts) {
      if (state.frames.length >= maxFrames) { state.overflow += 1; return cb(ts); }
      const rec = { i: state.frames.length, t: ts, entry: now(), exit: null, dur: null, cls: {}, patchSteps: 0, structural: 0, keys: 0, veg: 0, glc: 0, glt: 0 };
      state.frames.push(rec);
      const prev = state.cur;
      state.cur = rec;
      try { return cb(ts); } finally { rec.exit = now(); rec.dur = rec.exit - rec.entry; state.cur = prev; }
    });
  };

  /* --- GL: observe program creation, status queries, uploads and submission. Nothing is added or forced. --- */
  const GL_METHODS = [
    ['compileShader', 'compile'], ['linkProgram', 'link'], ['createProgram', 'create'],
    ['getProgramParameter', 'status'], ['getShaderParameter', 'status'], ['getProgramInfoLog', 'status'], ['getShaderInfoLog', 'status'],
    ['bufferData', 'upload'], ['bufferSubData', 'upload'], ['texImage2D', 'upload'], ['texSubImage2D', 'upload'],
    ['useProgram', 'submit'], ['drawElements', 'submit'], ['drawArrays', 'submit'],
    ['drawElementsInstanced', 'submit'], ['drawArraysInstanced', 'submit'], ['readPixels', 'read'],
  ];
  /* A method may be inherited: the object that owns it is the object to wrap, so the restore puts the original back on
   * exactly that object. Wrapping the receiving prototype instead would leave an inherited method wrapped forever, and a
   * wrapper installed twice on one chain would count every call twice. */
  function ownerOf(obj, name) {
    let o = obj;
    while (o) { if (Object.prototype.hasOwnProperty.call(o, name)) return o; o = Object.getPrototypeOf(o); }
    return null;
  }
  let wrappedProtos = 0, wrappedMethods = 0;
  const glProtoList = [typeof WebGL2RenderingContext === 'function' ? WebGL2RenderingContext.prototype : null,
    typeof WebGLRenderingContext === 'function' ? WebGLRenderingContext.prototype : null].filter(Boolean);
  for (const proto of glProtoList) {
    if (proto.__descentAuditWrapped) continue;
    let here = 0;
    for (const [m] of GL_METHODS) {
      const owner = ownerOf(proto, m);
      if (!owner || typeof owner[m] !== 'function') continue;
      if (owner.__descentAuditGl && owner.__descentAuditGl[m]) continue; // already wrapped further up this chain
      const orig = owner[m];
      const w = function () { const t0 = now(); try { return orig.apply(this, arguments); } finally { bumpGL(m, now() - t0); } };
      try { owner[m] = w; } catch (e) { state.absent.push('GL.' + m + ' (not writable)'); continue; }
      if (owner[m] !== w) { state.absent.push('GL.' + m + ' (assignment did not take)'); continue; }
      try { Object.defineProperty(owner, '__descentAuditGl', { value: Object.assign(owner.__descentAuditGl || {}, { [m]: true }), configurable: true }); } catch (e) { /* cosmetic */ }
      state.glOriginals.push({ owner, name: m, orig, via: proto === glProtoList[0] ? 'webgl2' : 'webgl1' });
      state.glDeclared.push('GL.' + m);
      state.declared.push('GL.' + m);
      here += 1; wrappedMethods += 1;
    }
    try { Object.defineProperty(proto, '__descentAuditWrapped', { value: true, configurable: true }); } catch (e) { /* cosmetic */ }
    if (proto.__descentAuditWrapped) state.glMarkers.push(proto);
    if (here) wrappedProtos += 1;
  }
  if (!wrappedProtos) return { ok: false, apply: true, error: 'no WebGL context prototype could be wrapped' };
  if (!wrappedMethods) return { ok: false, apply: true, error: 'no WebGL method on any prototype could be wrapped' };

  /* --- CloseUp.Patch: the constructor and its step. The constructor is wrapped with Reflect.construct so `new` and
   * instanceof keep working and the instance is a real Patch. --- */
  const C = window.CloseUp;
  if (C && typeof C.Patch === 'function') {
    const Orig = C.Patch;
    const W = function () {
      const t0 = now();
      try { return Reflect.construct(Orig, arguments, new.target || Orig); } finally { note('patch', 'CloseUp.Patch', now() - t0); }
    };
    W.prototype = Orig.prototype;
    try { Object.setPrototypeOf(W, Orig); } catch (e) { /* cosmetic */ }
    try { C.Patch = W; } catch (e) { /* recorded below */ }
    if (C.Patch === W) { state.originals.push({ owner: C, name: 'Patch', orig: Orig, label: 'CloseUp.Patch' }); state.declared.push('CloseUp.Patch'); }
    else state.absent.push('CloseUp.Patch (assignment did not take)');
    if (C.Patch && C.Patch.prototype && typeof C.Patch.prototype.step === 'function') {
      wrap(C.Patch.prototype, 'step', 'CloseUp.Patch.prototype.step', 'game');
    } else state.absent.push('CloseUp.Patch.prototype.step (absent)');
  } else state.absent.push('CloseUp.Patch (absent)');

  /* --- page-scope entry points. Assigning the global property replaces the binding the other classic scripts read. --- */
  /* Only a global property can be replaced: a lexical script binding cannot be reached from here, and pretending
     otherwise would install an inert wrapper. `required` is about the measurement; an interface function that is
     absent is reported in optionalAbsent and never counted as zero cost. */
  const pageFns = [
    ['setView', 'setView', 'ui', true], ['openPatch', 'openPatch', 'ui', true],
    ['draw', 'draw', 'ui', false], ['climbOut', 'climbOut', 'ui', false],
    ['legendCard', 'legendCard', 'ui', false], ['patchCard', 'patchCard', 'ui', false],
    ['readouts', 'readouts', 'ui', false],
  ];
  for (const [name, label, kind, required] of pageFns) {
    wrap(window, name, label, kind, { optional: !required });
  }

  /* --- the 3D seam. --- */
  const v3 = window.__vis3d;
  if (v3) {
    wrap(v3, 'sync', 'window.__vis3d.sync', 'ui');
    wrap(v3, 'apply', 'window.__vis3d.apply', 'ui');
    state.knownAbsent.push({
      path: 'window.__vis3d.surfaceExit', type: typeof v3.surfaceExit, wrapped: false,
      note: 'the loader does not expose it; nothing is wrapped and no cost is claimed for it',
    });
  } else state.absent.push('window.__vis3d (absent)');

  const M = window.Vis3DMath;
  if (M) {
    wrap(M, 'orbitPoint', 'Vis3DMath.orbitPoint', 'vis3d');
    wrap(M, 'orbitLayout', 'Vis3DMath.orbitLayout', 'vis3d');
    wrap(M, 'sunDirection', 'Vis3DMath.sunDirection', 'vis3d');
  } else state.absent.push('window.Vis3DMath (absent)');

  const S = window.Vis3DSurface;
  if (S) {
    wrap(S, 'terrainWindow', 'Vis3DSurface.terrainWindow', 'structure');
    wrap(S, 'surfaceStructureKey', 'Vis3DSurface.surfaceStructureKey', 'structure');
    wrap(S, 'surfaceEcologyKey', 'Vis3DSurface.surfaceEcologyKey', 'structure');
    wrap(S, 'reliefKey', 'Vis3DSurface.reliefKey', 'key');
    wrap(S, 'placeVegetation', 'Vis3DSurface.placeVegetation', 'veg');
    wrap(S, 'placeFungi', 'Vis3DSurface.placeFungi', 'veg');
    wrap(S, 'modelSpec', 'Vis3DSurface.modelSpec', 'veg');
    wrap(S, 'tierProfile', 'Vis3DSurface.tierProfile', 'veg');
  } else state.absent.push('window.Vis3DSurface (absent)');

  for (const label of ['surface.frame', 'surface.render', 'setStructural', 'makeTerrain', 'makeInstances', 'makeAnimals']) {
    state.unreachable.push({
      target: label,
      note: label.indexOf('surface.') === 0
        ? 'inside the surface closure; observed through the loader frame (Vis3DMath.orbitPoint), the core calls it makes, and GL submission'
        : 'inside the surface closure; observed through terrainWindow / placeVegetation / modelSpec / reliefKey and GL upload counts',
    });
  }

  /* --- deferred interface work: the page's own __onView path, scheduled with setTimeout by setView. --- */
  if (typeof window.__onView === 'function') {
    const origOnView = window.__onView;
    window.__onView = function (v) {
      const at = now();
      if (state.onView.length < 40) state.onView.push({ at: r3(at), sinceTriggerMs: state.trigger ? r3(at - state.trigger.at) : null, view: v === undefined ? null : String(v) });
      return origOnView.apply(this, arguments);
    };
    state.originals.push({ owner: window, name: '__onView', orig: origOnView, label: 'window.__onView' });
    state.declared.push('window.__onView');
  } else state.absent.push('window.__onView (absent — deferred interface work cannot be observed)');

  function snapshotState() {
    const out = {
      ok: true, at: r3(now()), view: null, playing: null, speed: null,
      patchTime: null, population: null, alive: null, food: null, foodMax: null, lineages: null,
      triangles: null, geometries: null, textures: null, error: null,
    };
    try { out.view = typeof view !== 'undefined' ? String(view) : null; } catch (e) { }
    try { out.playing = typeof playing !== 'undefined' ? !!playing : null; } catch (e) { }
    try { out.speed = (typeof speed !== 'undefined' && isFinite(speed)) ? speed : null; } catch (e) { }
    try {
      const pt = window.__patch;
      if (pt) {
        out.patchTime = r3(pt.t);
        out.population = (pt.agents || []).length;
        out.alive = (pt.agents || []).filter(a => a.alive).length;
        out.food = (pt.food || []).length;
        out.foodMax = pt.foodMax === undefined ? null : pt.foodMax;
        out.lineages = (pt.lineages || []).length;
      }
    } catch (e) { out.error = String((e && e.message) || e); }
    try {
      const i = window.__vis3d && window.__vis3d.info ? window.__vis3d.info() : null;
      if (i) { out.triangles = i.triangles; out.geometries = i.geometries; out.textures = i.textures; }
    } catch (e) { }
    return out;
  }

  const api = {
    version: 1, state, installed: true,
    note, wrap, bumpGL, snapshotState,
    tag(kind) { const f = state.cur; if (!f) return; f.cls[kind] = 1; },
    restoreRaf() {
      try {
        if (window.requestAnimationFrame !== raf) { window.requestAnimationFrame = raf; }
        return window.requestAnimationFrame === raf;
      } catch (e) { return false; }
    },
    /** Put every wrapped WebGL method back on the object that owned it, and remove the markers. */
    restoreGl() {
      let restored = 0; const mismatched = [];
      for (const g of state.glOriginals) {
        try {
          if (g.owner[g.name] === g.orig) { restored += 1; continue; }
          g.owner[g.name] = g.orig;
          if (g.owner[g.name] === g.orig) restored += 1; else mismatched.push('GL.' + g.name);
        } catch (e) { mismatched.push('GL.' + g.name); }
      }
      let markersRemoved = 0;
      for (const p of state.glMarkers) {
        try { delete p.__descentAuditWrapped; } catch (e) { /* report below */ }
        if (!p.__descentAuditWrapped) markersRemoved += 1; else mismatched.push('GL marker still present');
      }
      const owners = [];
      for (const g of state.glOriginals) if (owners.indexOf(g.owner) < 0) owners.push(g.owner);
      for (const o of owners) { try { delete o.__descentAuditGl; } catch (e) { /* cosmetic */ } }
      state.glOriginals = []; state.glMarkers = [];
      return { ok: mismatched.length === 0, restored, markersRemoved, mismatched };
    },
    restore() {
      let restored = 0; const mismatched = [];
      if (!api.restoreRaf()) mismatched.push('window.requestAnimationFrame');
      for (const o of state.originals) {
        try {
          if (o.owner[o.name] === o.orig) { restored += 1; continue; }
          o.owner[o.name] = o.orig;
          if (o.owner[o.name] === o.orig) restored += 1; else mismatched.push(o.label);
        } catch (e) { mismatched.push(o.label); }
      }
      state.originals = [];
      const gl = api.restoreGl();
      if (!gl.ok) mismatched.push.apply(mismatched, gl.mismatched);
      state.installed = false;
      api.installed = false;
      return { ok: mismatched.length === 0, restored: restored + gl.restored, glRestored: gl.restored, glMarkersRemoved: gl.markersRemoved, mismatched };
    },
  };
  window.__descentAudit = api;
  state.installed = true;
  return {
    ok: state.absent.length === 0, apply: true, at: state.at,
    declared: state.declared.slice(), absent: state.absent.slice(),
    optionalAbsent: state.optionalAbsent.slice(),
    knownAbsent: state.knownAbsent.slice(), unreachable: state.unreachable.slice(),
    caps: state.caps, glProtos: wrappedProtos, glMethods: wrappedMethods,
    glDeclared: state.glDeclared.slice(), glDenied: state.glOriginals.map(g => g.via + ':' + g.name),
  };
}

/**
 * One descent, measured with the probe already installed. Sets the tile exactly as tests/serve.js's
 * transition sampler does (probeAt, diveExact, setView('close')) from inside a rAF callback, then samples for `ms`.
 * Returns the trigger and window bookkeeping; the records themselves are read with probeReport.
 */
function probeRunDescent(payload) {
  const p = payload || {};
  const A = window.__descentAudit;
  if (!A || !A.installed) return Promise.resolve({ ok: false, error: 'the probe is not installed (window.__descentAudit is absent)' });
  const now = () => performance.now();
  const r3 = v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) / 1000 : v);
  const ms = Math.max(400, Math.min(20000, Number(p.ms) || 2600));
  const delay = Math.max(0, Math.min(5000, p.delay === undefined ? 300 : Number(p.delay)));
  const s = A.state;
  if (s.run && s.run.endedAt === null) return Promise.resolve({ ok: false, error: 'another sample is active on this page' });
  const id = globalThis.crypto.randomUUID();
  const kind = p.kind === 'post-descent' ? 'post-descent' : 'descent';
  if (!s.samples) s.samples = new Map();
  return new Promise(resolve => {
    const startedAt = now();
    s.trigger = null;
    const startIndex = s.frames.length, overflowAtStart = s.overflow;
    s.run = { id, kind, startedAt: r3(startedAt), fromIndex: startIndex, startedAtRaf: null, triggerRafTs: null, endedAt: null, viewAtTrigger: null, viewSettledAt: null, endView: null };
    let first = null, completed = false;
    const watchdog = setTimeout(() => finish('animation-frame sampler did not stop before the watchdog'), ms + 1500);
    function step(t) {
      if (completed) return;
      if (first === null) { first = t; s.run.startedAtRaf = t; }
      A.tag('sampler');
      if (kind === 'descent' && s.trigger === null && now() - startedAt >= delay) {
        s.trigger = { rafTs: t, at: now() };
        s.run.triggerRafTs = t;
        try {
          s.run.viewAtTrigger = (typeof view !== 'undefined') ? String(view) : null;
          eval('probeAt = { i: ' + (p.i | 0) + ', j: ' + (p.j | 0) + ' }');
          eval('diveExact = true');
          eval("setView('close')");
        } catch (e) { s.trigger.error = String((e && e.message) || e); }
      }
      let v = null;
      try { v = typeof view !== 'undefined' ? String(view) : null; } catch (e) { }
      if (s.trigger && s.run.viewSettledAt === null && v === 'close') s.run.viewSettledAt = r3(now());
      s.run.endView = v;
      if (now() - startedAt < ms) { window.requestAnimationFrame(step); return; }
      finish(null);
    }
    function finish(interrupted) {
      if (completed) return;
      completed = true;
      clearTimeout(watchdog);
      s.run.endedAt = r3(now());
      s.run.stopReason = interrupted ? 'watchdog' : 'duration';
      const endIndexExclusive = s.frames.length;
      const boundary = Object.freeze({
        id, kind, startedAt: s.run.startedAt, stoppedAt: s.run.endedAt, startIndex, endIndexExclusive,
        triggerAt: s.trigger ? r3(s.trigger.at) : null, viewSettledAt: s.run.viewSettledAt,
        callbacksAtStop: endIndexExclusive - startIndex,
        distinctStampsAtStop: new Set(s.frames.slice(startIndex, endIndexExclusive).map(f => f.t)).size,
        overflow: s.overflow - overflowAtStart
      });
      s.samples.set(id, { boundary, run: Object.freeze({ ...s.run }), trigger: s.trigger ? Object.freeze({ ...s.trigger }) : null });
      resolve({
        ok: !interrupted && !(s.trigger && s.trigger.error),
        error: interrupted || (s.trigger && s.trigger.error) || null,
        trigger: { rafTs: r3(s.trigger ? s.trigger.rafTs : null), at: r3(s.trigger ? s.trigger.at : null) },
        run: s.run, boundary, fromIndex: startIndex, framesSoFar: endIndexExclusive,
        viewAtTrigger: s.run.viewAtTrigger, viewSettledAt: s.run.viewSettledAt, endView: s.run.endView,
        elapsedMs: r3(now() - startedAt),
      });
    }
    window.requestAnimationFrame(step);
  });
}

/**
 * The measured records, reduced. `fromIndex` cuts the window (the descent's first frame). Frames carry their own
 * entry/exit and a class derived from what they called; intervals carry the owning callback and the part of the gap
 * that no JS occupied. Nothing here is applied to a criterion.
 */
function probeReport(payload) {
  const p = payload || {};
  const A = window.__descentAudit;
  if (!A) return { ok: false, error: 'no probe is installed, so there is nothing to report' };
  const s = A.state;
  const r3 = v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) / 1000 : v);
  const sample = s.samples?.get(p.sampleId);
  if (!sample && !p.diagnosticSnapshot) {
    return { ok: false, error: 'no completed sample with that ID on this page', frames: [], intervals: [], window: { count: 0 }, stamps: 0 };
  }
  const boundary = sample?.boundary;
  const from = boundary ? boundary.startIndex : Math.max(0, p.fromIndex | 0);
  const until = boundary ? boundary.endIndexExclusive : s.frames.length;
  const frames = [];
  const rawStamps = [];
  for (let i = from; i < until; i++) {
    const f = s.frames[i] || {};
    rawStamps.push(f.t);
    const cl = f.cls || {};
    frames.push({
      i: f.i, t: r3(f.t), entry: r3(f.entry), exit: r3(f.exit), dur: r3(f.dur),
      kind: cl.game && cl.vis3d ? 'game+vis3d' : cl.game ? 'game' : cl.vis3d ? 'vis3d' : cl.sampler ? 'sampler' : 'other',
      patchSteps: f.patchSteps || 0, structural: f.structural || 0, keys: f.keys || 0, veg: f.veg || 0,
      glCalls: f.glc || 0, glMs: r3(f.glt || 0), gl: f.gl || {}, ms: f.ms || {},
    });
  }
  /*
   * Intervals are cut between DISTINCT animation-frame timestamps, never between consecutive callback records. A browser
   * may run several callbacks against one stamp: measured record-by-record, every one of those pairs is a 0 ms interval
   * and the next real gap is credited to whichever callback happened to run last, as if it alone had owned the time. So
   * the callbacks are grouped by stamp first; the interval between two stamps is described by the whole group that ran at
   * its start, each callback keeps its own measured work, and the rest of the interval is work outside callbacks
   * (timer work, layout, paint, the driver, the GPU process) — reported as such rather than assigned.
   */
  const byStamp = new Map();
  for (let i = 0; i < frames.length; i++) {
    const k = rawStamps[i];
    if (!Number.isFinite(k)) continue;
    let g = byStamp.get(k);
    if (!g) byStamp.set(k, g = []);
    g.push(frames[i]);
  }
  const stamps = [...byStamp.keys()].sort((a, b) => a - b);
  const intervals = [];
  for (let n = 1; n < stamps.length; n++) {
    const fromT = stamps[n - 1], toT = stamps[n];
    const group = byStamp.get(fromT);
    let work = 0; for (const f of group) work += (f.dur || 0);
    const d = toT - fromT;
    intervals.push({
      i: byStamp.get(toT)[0].i, t: toT, fromT,
      d: r3(d), ownerCount: group.length,
      owners: group.map(f => f.i),                       // every callback that ran at the interval's start
      owner: group[group.length - 1].i,                  // the last of them, kept for cross-tool compatibility only
      ownerDurs: group.map(f => f.dur),                  // each callback's own measured work
      callbacksAtStamp: group.map(f => ({ i: f.i, dur: f.dur, kind: f.kind, patchSteps: f.patchSteps, glCalls: f.glCalls, glMs: f.glMs })),
      callbackWork: r3(work),                            // what the instrumented callbacks actually occupied
      outsideMs: r3(d - work),                           // the rest: not attributable to any one callback
    });
  }
  let maxInterval = null, longestCallback = null, jsTotal = 0;
  for (const x of intervals) if (!maxInterval || x.d > maxInterval.d) maxInterval = x;
  for (const f of frames) {
    if (f.dur === null || f.dur === undefined) continue;
    jsTotal += f.dur;
    if (!longestCallback || f.dur > longestCallback.dur) longestCallback = f;
  }
  /* GL totals for this window, from the per-frame counters, so one descent's program/upload counts are its own. */
  const gl = {};
  for (const f of frames) {
    for (const m of Object.keys(f.gl || {})) {
      const e = f.gl[m];
      const t = gl[m] || (gl[m] = { n: 0, ms: 0, maxMs: 0 });
      t.n += e[0]; t.ms += e[1]; if (e[1] > t.maxMs) t.maxMs = e[1];
    }
  }
  for (const m of Object.keys(gl)) { gl[m].ms = r3(gl[m].ms); gl[m].maxMs = r3(gl[m].maxMs); }
  const glSession = {};
  for (const k of Object.keys(s.gl || {})) glSession[k] = { n: s.gl[k].n, ms: r3(s.gl[k].ms), maxMs: r3(s.gl[k].maxMs) };
  const span = stamps.length > 1 ? stamps[stamps.length - 1] - stamps[0] : 0;
  /* This window's own call costs, summed from its frame records; `s.calls` / `s.callsMs` / `s.gl` are session totals
   * accumulated since install and are reported beside them, never in their place. */
  const windowCallsMs = {};
  for (const f of frames) for (const k of Object.keys(f.ms || {})) windowCallsMs[k] = (windowCallsMs[k] || 0) + f.ms[k];
  for (const k of Object.keys(windowCallsMs)) windowCallsMs[k] = r3(windowCallsMs[k]);
  return {
    ok: !boundary || (rawStamps.every(Number.isFinite) && frames.length === boundary.callbacksAtStop && stamps.length === boundary.distinctStampsAtStop),
    boundary, caps: s.caps, overflow: boundary?.overflow ?? s.overflow,
    window: { from: frames.length ? frames[0].i : null, to: frames.length ? frames[frames.length - 1].i : null, count: frames.length },
    frames, intervals, maxInterval, longestCallback,
    stamps: stamps.length, callbacksPerStamp: frames.length / Math.max(1, stamps.length),
    jsTotal: r3(jsTotal), spanMs: r3(span), unaccountedMs: r3(span - jsTotal),
    windowCallsMs,
    structuralFrames: frames.filter(f => f.structural > 0).map(f => f.i),
    keyFrames: frames.filter(f => f.keys > 0).map(f => f.i),
    vegFrames: frames.filter(f => f.veg > 0).map(f => f.i),
    patchStepCalls: frames.reduce((a, f) => a + f.patchSteps, 0),
    classes: {
      game: frames.filter(f => f.kind === 'game' || f.kind === 'game+vis3d').length,
      vis3d: frames.filter(f => f.kind === 'vis3d' || f.kind === 'game+vis3d').length,
      sampler: frames.filter(f => f.kind === 'sampler').length,
      other: frames.filter(f => f.kind === 'other').length,
    },
    calls: s.counts, callsMs: s.callsMs, outsideMs: s.outsideMs, gl, glSession,
    onView: (s.onView || []).filter(e => !boundary || (e.at >= boundary.startedAt && e.at <= boundary.stoppedAt)),
    trigger: sample ? sample.trigger : s.trigger, run: sample ? sample.run : s.run,
    declared: (s.declared || []).slice(), absent: (s.absent || []).slice(),
    optionalAbsent: (s.optionalAbsent || []).slice(),
    knownAbsent: (s.knownAbsent || []).slice(), unreachable: (s.unreachable || []).slice(),
    state: A.snapshotState(),
  };
}

/**
 * Wrapper overhead, measured in this page with this engine: a wrapped trivial function called `n` times against the
 * bare one. It is an estimate of the instrument's own cost, reported so no reader has to assume it is zero.
 */
function probeCalibrate(payload) {
  const p = payload || {};
  const A = window.__descentAudit;
  if (!A) return { ok: false, error: 'the probe is not installed' };
  const now = () => performance.now();
  const n = Math.max(2000, Math.min(200000, Number(p.n) || 40000));
  const scratch = { f: function () { return 1; } };
  if (!A.wrap(scratch, 'f', 'calibration', 'calibration', { silent: true })) {
    return { ok: false, error: 'the wrapper could not be installed on the calibration target' };
  }
  for (let i = 0; i < 3000; i++) scratch.f();
  const bare = function () { return 1; };
  for (let i = 0; i < 3000; i++) bare();
  let t0 = now(); for (let i = 0; i < n; i++) bare(); const bareMs = now() - t0;
  t0 = now(); for (let i = 0; i < n; i++) scratch.f(); const wrappedMs = now() - t0;
  const perCallMicros = +(((wrappedMs - bareMs) / n) * 1000).toFixed(3);
  return {
    ok: true, n, bareMs: Math.round(bareMs * 1000) / 1000, wrappedMs: Math.round(wrappedMs * 1000) / 1000,
    perCallMicros,
    note: 'cost of one wrapped call including the counter update; a lower bound on the instrument\'s distortion',
  };
}

/** Remove every wrapper, proving the original was restored. */
function probeUninstall() {
  const A = window.__descentAudit;
  if (!A) return { ok: false, error: 'no probe is installed' };
  if (typeof A.restore !== 'function') return { ok: false, error: 'the probe carries no restore function' };
  const out = A.restore();
  return {
    ok: out.ok, mismatched: out.mismatched, restored: out.restored,
    glRestored: out.glRestored || 0, glMarkersRemoved: out.glMarkersRemoved || 0,
    rafRestored: typeof A.restoreRaf === 'function' ? A.restoreRaf() : false,
  };
}

/* ---------------------------------------------------------------------------------------------------------------
 * Node side.
 * ------------------------------------------------------------------------------------------------------------- */

/** Sum the trace events that can own a long gap, and describe the longest main-thread task and its children. */
function traceSummary(events) {
  const list = Array.isArray(events) ? events : [];
  const totals = {};
  for (const e of list) {
    if (!e || !e.name) continue;
    if (TRACE_OF_INTEREST.indexOf(e.name) < 0) continue;
    const t = totals[e.name] || (totals[e.name] = { name: e.name, n: 0, ms: 0, maxMs: 0 });
    const dur = Number(e.dur) || 0;
    t.n += 1; t.ms += dur / 1000; if (dur / 1000 > t.maxMs) t.maxMs = dur / 1000;
  }
  for (const k of Object.keys(totals)) { totals[k].ms = A.round(totals[k].ms); totals[k].maxMs = A.round(totals[k].maxMs); }
  /* Longest main-thread task, and the heaviest events inside its own time range. */
  let longest = null;
  for (const e of list) {
    if (!e || (e.name !== 'RunTask' && e.name !== 'FunctionCall' && e.name !== 'EvaluateScript')) continue;
    if (!(Number(e.dur) > 0)) continue;
    if (!longest || Number(e.dur) > Number(longest.dur)) longest = e;
  }
  let detail = null;
  if (longest) {
    const from = Number(longest.ts), to = from + Number(longest.dur);
    const inside = [];
    for (const e of list) {
      if (!e || e === longest || !(Number(e.dur) > 0)) continue;
      const ts = Number(e.ts);
      if (!(ts >= from && ts < to)) continue;
      inside.push({ name: e.name, ms: A.round(Number(e.dur) / 1000) });
    }
    inside.sort((a, b) => b.ms - a.ms);
    detail = {
      name: longest.name, ms: A.round(Number(longest.dur) / 1000), startMs: A.round(from / 1000),
      heaviestInside: inside.slice(0, 12),
      note: 'a task this long whose heaviest children are not script names is consistent with driver or GPU-process work; it is a candidate, not an attribution',
    };
  }
  return { events: list.length, totals: Object.keys(totals).map(k => totals[k]).sort((a, b) => b.ms - a.ms), longestTask: detail };
}

/** Trace one bounded window with the categories above. Same CDP shape as perf-closeup's helper. */
async function traceAround(page, tag, work) {
  let cdp = null;
  try {
    cdp = await page.context().newCDPSession(page);
    const events = [];
    const onData = e => { const v = e && e.value; if (Array.isArray(v)) for (const x of v) events.push(x); };
    cdp.on('Tracing.dataCollected', onData);
    const complete = new Promise(res => { cdp.once('Tracing.tracingComplete', res); setTimeout(res, 60000); });
    await cdp.send('Tracing.start', { traceConfig: { includedCategories: TRACE_CATEGORIES }, transferMode: 'ReportEvents' });
    let out = null, error = null;
    try { out = await work(); } catch (e) { error = String((e && e.message) || e); }
    await cdp.send('Tracing.end', {});
    await complete;
    cdp.off('Tracing.dataCollected', onData);
    const file = A.uniquePath(TOOL, '.trace.json', 'trace-' + tag);
    const written = A.writeJson(file, { tool: TOOL, tag, categories: TRACE_CATEGORIES, traceEvents: events });
    return {
      ok: !error, error, sample: out, events: events.length, file: written.ok ? file : null,
      writeError: written.ok ? null : written.error, summary: traceSummary(events),
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), sample: null, events: 0, file: null, summary: null };
  } finally {
    if (cdp) await cdp.detach().catch(() => { });
  }
}

/** A descent's equivalence record: what must be comparable, and what actually differed. */
function equivalence(before, after) {
  const diff = [];
  for (const k of ['population', 'alive', 'food', 'playing', 'speed', 'triangles', 'patchTime']) {
    if (!before || !after) continue;
    if (before[k] !== after[k]) diff.push({ field: k, before: before[k], after: after[k] });
  }
  return {
    before, after, differences: diff,
    note: diff.length
      ? 'the window changed ' + diff.map(d => d.field).join(', ') + '; a descent compared with another must account for it'
      : 'no recorded difference across the window',
  };
}

function captureQuality(run, report, { profiled = false, traced = false, profile, trace } = {}) {
  const boundary = report?.boundary;
  const captureIntegrity = !!(run?.ok && report?.ok && boundary && run.boundary?.id === boundary.id &&
    boundary.kind === 'descent' && Number.isFinite(boundary.startedAt) &&
    Number.isFinite(boundary.triggerAt) && boundary.startedAt <= boundary.triggerAt &&
    Number.isFinite(boundary.viewSettledAt) && boundary.triggerAt <= boundary.viewSettledAt &&
    Number.isFinite(boundary.stoppedAt) && boundary.viewSettledAt <= boundary.stoppedAt &&
    run.endView === 'close' && boundary.overflow === 0);
  const sampleSufficiency = !!report?.ok && boundary?.kind === 'descent' && report.stamps >= MIN_FRAMES;
  return {
    captureIntegrity: captureIntegrity ? 'intact' : 'invalid',
    sampleSufficiency: sampleSufficiency ? 'sufficient' : 'insufficient',
    minimumDistinctStamps: MIN_FRAMES,
    distinctStamps: report?.stamps ?? 0,
    attributionConfidence: !captureIntegrity || !sampleSufficiency ? 'exploratory-only' :
      profiled && traced && profile?.ok && trace?.ok ? 'bounded-multi-source' : 'bounded-callback-only',
    acceptanceEvaluation: 'not-evaluated'
  };
}

module.exports = async (page, log) => {
  const { applyCpuThrottle, cpuThrottleStatus, requestedRate } = require('./lib/cpu-throttle');
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = {
    fixture: FIXTURE,
    cpu: { session: cpuThrottleStatus(page), fresh: null },
    plan: {
      windowMs: WINDOW_MS, delayMs: DELAY_MS, settleMs: SETTLE_MS, minimumDistinctStamps: MIN_FRAMES,
      descents: DESCENTS, freshPage: FRESH_PAGE,
      profile: WANT_PROFILE, trace: WANT_TRACE, traceCategories: TRACE_CATEGORIES,
      instrumentation: 'rAF entry/exit, call classification by observed calls, reachable core and page entry points, GL program/status/upload/submit counters, __onView latency, playback and patch-step records',
      forbidden: 'no gl.finish(), no readPixels of our own, no forced compilation, no inserted synchronization, no per-call stack capture',
    },
    targets: null, install: null, calibration: null, descents: [], fresh: null, artifacts: {},
  };
  const limits = [
    'This tool attributes work; it sets no threshold and evaluates no M1 criterion. Its verdict is not an acceptance verdict.',
    'An interval belongs to a frame stamp, not to one callback: several callbacks can run against one timestamp, so the interval is reported with the whole group that opened it, each callback\'s own work, and the part no callback occupied.',
    'Per-descent figures come from that descent\'s own frames; the session figures (sessionCalls, sessionCallsMs, sessionGl) accumulate from install and are reported beside them, never in their place.',
    'The session page is paused, out of 3D and uninstrumented before the fresh page is measured, but it is still open: that, and the fresh page\'s cold caches, are recorded as residual differences.',
    'A cost paid inside the driver after a call returns, or in the GPU process, is not observable as JS here: it appears as a gap with no JS inside it, which is a finding about where to look next, not an attribution.',
    'Instrumentation is active during the measured window; the calibration in `calibration` estimates its per-call cost and is reported rather than assumed negligible.',
    'The three in-session descents share one page and one advancing world; the recorded state before and after each window is the evidence of equivalence, and any difference is listed.',
    'Nothing here replaces the preserved 550.6 ms interval of the PERF-002 evidence; this is new evidence taken beside it.',
  ];
  let env = null;
  let installed = false;

  const asDescent = (run, report, opts) => {
    const o = opts || {};
    const frames = report && report.frames ? report.frames : [];
    const maxI = report ? report.maxInterval : null;
    /* Every callback that ran at the interval's opening stamp, not just the last one: with several callbacks sharing
     * a stamp, naming one of them the owner of the whole gap is what this correction exists to stop. */
    const owners = maxI && maxI.owners ? frames.filter(f => maxI.owners.indexOf(f.i) >= 0) : [];
    const owner = owners.length ? owners[owners.length - 1] : null;
    const nextGroup = maxI ? frames.filter(f => f.t === maxI.t) : [];
    const after = nextGroup.length ? nextGroup[0] : null;
    const pick = f => f ? ({ i: f.i, t: f.t, entry: f.entry, exit: f.exit, dur: f.dur, kind: f.kind, patchSteps: f.patchSteps, structural: f.structural, keys: f.keys, veg: f.veg, glCalls: f.glCalls, glMs: f.glMs, ms: f.ms }) : null;
    return {
      tag: o.tag || 'descent',
      profiled: !!o.profiled, traced: !!o.traced,
      trigger: run ? run.trigger : null, window: run ? run.run : null,
      endView: run ? run.endView : null, viewAtTrigger: run ? run.viewAtTrigger : null,
      elapsedMs: run ? run.elapsedMs : null,
      frameCount: report?.stamps ?? 0, callbackCount: frames.length,
      boundary: report?.boundary ?? null, quality: captureQuality(run, report, o),
      summary: report ? { intervals: report.intervals.map(x => x.d), span: report.spanMs, jsTotal: report.jsTotal, unaccountedMs: report.unaccountedMs } : null,
      maxInterval: maxI,
      ownerFrame: pick(owner),                 // the last callback at the opening stamp (compatibility)
      ownerFrames: owners.map(pick),           // all of them, each with its own work
      ownerCount: maxI ? maxI.ownerCount : null,
      callbackWork: maxI ? maxI.callbackWork : null,
      outsideMs: maxI ? maxI.outsideMs : null,  // the part of the gap no instrumented callback occupied
      nextFrame: pick(after),
      nextFrames: nextGroup.map(f => f.i),
      stamps: report ? report.stamps : null,
      callbacksPerStamp: report ? report.callbacksPerStamp : null,
      longestCallback: report ? report.longestCallback : null,
      classes: report ? report.classes : null,
      patchStepCalls: report ? report.patchStepCalls : null,
      structuralFrames: report ? report.structuralFrames : null,
      keyFrames: report ? report.keyFrames : null,
      vegFrames: report ? report.vegFrames : null,
      gl: report ? report.gl : null,                 // this descent's own GL counts
      calls: report ? report.windowCallsMs : null,   // this descent's own call costs
      sessionCalls: report ? report.calls : null,    // cumulative since install: a different quantity, kept apart
      sessionCallsMs: report ? report.callsMs : null,
      sessionOutsideMs: report ? report.outsideMs : null,
      sessionGl: report ? report.glSession : null,
      onView: report ? report.onView : null,
      optionalAbsent: report ? report.optionalAbsent : null,
      state: report ? report.state : null,
      stateBefore: o.before || null, stateAfter: o.after || null,
      equivalence: equivalence(o.before, o.after),
      profile: o.profile || null, trace: o.trace || null,
      rawFramesFile: o.rawFramesFile || null,
      absent: report ? report.absent : null,
      overflow: report ? report.overflow : null,
    };
  };

  const guard = (id, ok, detail) => { rec.guard(id, !!ok, detail); return !!ok; };

  try {
    const expectedCpu = requestedRate(process.env.AUDIT_CPU ?? process.env.CPU);
    if (expectedCpu !== null && !guard('session-cpu-applied', measurements.cpu.session.applied === expectedCpu,
      'session target must acknowledge requested CPU rate ' + expectedCpu)) throw Error('Session CPU rate not applied');
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.page = { view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr, cores: st.cores, deviceMemory: st.mem, ua: st.ua, hasVis3d: st.hasVis3d, vis3dActive: st.vis3dActive };
    /* Production identity, before anything is measured: a run on unrelated production is not evidence about this build. */
    const repo = A.repoState();
    A.productionGuard(rec, repo);
    const differing = repo.productionMatchesFrozen === false
      ? A.gitText(['diff', '--name-only', A.FROZEN_M1, '--', '.', ':(exclude)AI-COLLABORATION'])
      : null;
    const differingFiles = differing && differing.ok ? differing.stdout.trim().split('\n').filter(Boolean) : [];
    measurements.identity = {
      head: repo.head, frozen: A.FROZEN_M1, frozenAncestor: repo.frozenAncestor,
      productionMatchesFrozen: repo.productionMatchesFrozen, differingProductionFiles: differingFiles,
      implementationHead: repo.implementationHead, toolingHead: repo.toolingHead,
    };
    rec.precondition('frozen-successor', repo.productionMatchesFrozen === true,
      'the shipped files must equal the frozen implementation ' + String(A.FROZEN_M1).slice(0, 8) +
      '; an attribution run on other production is not evidence' +
      (differingFiles.length ? ' — differing production files: ' + differingFiles.join(', ') : ''));
    rec.precondition('frozen-successor-ancestor', repo.frozenAncestor === true,
      'the frozen implementation ' + String(A.FROZEN_M1).slice(0, 8) + ' must be an ancestor of HEAD, so the successor is the one named');
    rec.precondition('page-ready', st.hasVis3d && st.hasSys && st.hasPlanet, 'window.__vis3d, window.__sys and window.__planet must all be present');
    rec.precondition('webgl', st.webgl, 'a WebGL context is required: the descent renders through it');
    if (rec.errors.length) throw new Error('the page contract is not what the harness assumes');

    /* Fixture and tile: identical to the PERF-002 tools, so the world is the recorded one. */
    const fixturePath = path.join(A.REPO, 'tests', 'fixtures', FIXTURE);
    let text = null;
    try { text = fs.readFileSync(fixturePath, 'utf8'); } catch (e) {
      rec.precondition('fixture-present', false, 'the fixture ' + FIXTURE + ' is missing: ' + String((e && e.message) || e));
      throw new Error('fixture missing');
    }
    rec.precondition('fixture-present', true, fixturePath);
    const fixtureSha1 = crypto.createHash('sha1').update(text).digest('hex');
    measurements.fixtureIdentity = { file: FIXTURE, path: fixturePath, bytes: Buffer.byteLength(text), sha1: fixtureSha1 };

    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-003 attribution' });
    rec.precondition('fixture-loads', !!(loaded && loaded.ok), 'the committed world must load through Saves.open/Saves.apply');
    measurements.fixtureState = loaded;
    const tile = await page.evaluate(P.findTile);
    rec.precondition('living-tile', !!(tile && tile.ok && tile.lineages >= 2), 'a land tile with at least two measured animal lineages is required');
    measurements.tile = tile;
    if (rec.errors.length) throw new Error('no usable fixture or tile');

    /* The globe, with 3D on, so the measured descent is the shipped one. */
    await page.evaluate(P.goView, { view: 'globe' });
    const on = await page.evaluate(P.set3d, { on: true });
    rec.precondition('globe-3d', !!(on && on.ok && on.active), 'the 3D layer must be active before the descent is measured');
    const globeGeom = await A.waitFor(async () => {
      const g = await page.evaluate(P.globeNow);
      return g && g.ok && g.triangles > 0 ? g : null;
    }, 15000, 250);
    rec.precondition('globe-draws', !!globeGeom, 'the globe must report triangles before the descent is measured');
    measurements.globe = globeGeom;

    /* Inventory first: a missing target is reported before anything is wrapped. */
    const inv = await page.evaluate(probeInstall, { apply: false });
    measurements.targets = inv;
    guard('targets-verified', inv && inv.ok,
      !inv ? 'the inventory returned nothing' :
        (inv.ok ? inv.present.length + ' targets present; ' + inv.unreachable.length + ' unreachable targets documented; ' + inv.knownAbsent.length + ' verified absent and not wrapped'
          : 'missing required targets: ' + (inv.missing || []).map(m => m.label).join(', ')));

    const inst = await page.evaluate(probeInstall, { apply: true, maxFrames: 8000 });
    measurements.install = inst;
    installed = !!(inst && inst.ok);
    guard('probe-installed', installed && inst.absent && inst.absent.length === 0,
      !inst ? 'the install returned nothing' : (inst.ok && inst.absent.length === 0 ? inst.declared.length + ' wrappers installed and verified by identity' : 'not installed: ' + (inst.error || (inst.absent || []).join(', '))));
    if (!installed) throw new Error('the instrumentation could not be installed, so nothing was measured');

    measurements.calibration = await page.evaluate(probeCalibrate, { n: 40000 });
    guard('calibration-recorded', !!(measurements.calibration && measurements.calibration.ok), 'the wrapper overhead must be measured, not assumed');

    const sleepSettle = async () => { if (SETTLE_MS) await sleep(SETTLE_MS); };

    /* --- the in-session descents --- */
    const inSession = [];
    for (let n = 1; n <= DESCENTS; n++) {
      const tag = 'session-' + n;
      /* Same world for every descent: the fixture is re-applied first, so each window starts from the recorded initial
       * state rather than from wherever the previous window left the world. What the reload could not restore is listed
       * in the descent's own equivalence record. */
      const reload = await page.evaluate(P.loadFixture, { text, label: 'PERF-003 attribution (' + tag + ')' });
      guard('fixture-reloaded-' + tag, !!(reload && reload.ok), tag + ': the fixture could not be re-applied before the descent — ' + String((reload && reload.error) || 'no result'));
      /* Return to the globe with the surface gone, so every descent starts from the same view. */
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.goView, { view: 'globe' });
      const back = await A.waitFor(async () => {
        const g = await page.evaluate(P.globeNow);
        return g && g.ok && g.triangles > 0 ? g : null;
      }, 15000, 250);
      if (!back) { guard('globe-ready-' + tag, false, 'the globe never reported triangles again before ' + tag); break; }
      await sleepSettle();

      const before = await page.evaluate(P.stateNow);
      const profiled = WANT_PROFILE && (n === DESCENTS || n === 1);
      const traced = WANT_TRACE && (n === DESCENTS || n === 1);
      let cdp = null, profile = null;
      if (profiled) {
        try {
          cdp = await page.context().newCDPSession(page);
          const h = await Prof.start(cdp, { interval: 100 });
          profile = { started: true, intervalMicros: h.interval };
        } catch (e) {
          cdp = null;
          profile = { started: false, error: String((e && e.message) || e) };
          rec.guard('profile-start-' + tag, false, tag + ': CPU profiling could not start — ' + String((e && e.message) || e));
        }
      }

      const job = async () => page.evaluate(probeRunDescent, { i: tile.i, j: tile.j, ms: WINDOW_MS, delay: DELAY_MS });
      let run = null, trace = null;
      if (traced) {
        const t = await traceAround(page, tag, job);
        trace = { ok: t.ok, error: t.error, events: t.events, file: t.file, writeError: t.writeError, summary: t.summary };
        run = t.sample;
      } else {
        run = await job();
      }
      if (cdp) {
        const stop = await Prof.stop(cdp, { tool: TOOL, mode: tag, implementationHead: (A.repoState() || {}).implementationHead, interval: (profile && profile.intervalMicros) || 100 });
        profile = Object.assign(profile || {}, {
          ok: stop.ok, file: stop.file, bytes: stop.bytes || null, samples: stop.samples || null,
          nodes: stop.nodes || null, durationMs: stop.durationMs || null,
          attribution: stop.attribution || null, error: stop.error || null,
        });
        await cdp.detach().catch(() => { });
      }
      const after = await page.evaluate(P.stateNow);
      const report = await page.evaluate(probeReport, { sampleId: run?.boundary?.id });
      const rawFile = A.uniquePath(TOOL, '.frames.json', tag);
      const rawWrite = A.writeJson(rawFile, {
        tool: TOOL, tag, fixture: FIXTURE, tile,
        run, boundary: report.boundary, declared: report.declared, absent: report.absent,
        knownAbsent: report.knownAbsent, unreachable: report.unreachable,
        frames: report.frames, intervals: report.intervals, gl: report.gl,
        calls: report.calls, callsMs: report.callsMs, outsideMs: report.outsideMs,
        onView: report.onView, calibration: measurements.calibration,
      });
      measurements.artifacts[tag + '-frames'] = rawWrite.ok ? rawFile : null;

      const d = asDescent(run, report, { tag, profiled, traced, before, after, profile, trace, rawFramesFile: rawWrite.ok ? rawFile : null });
      inSession.push(d);
      measurements.descents.push(d);

      guard('trigger-' + tag, !!(run && run.ok), tag + ': the descent trigger threw — ' + String((run && run.error) || 'no result'));
      guard('descent-opened-' + tag, !!(run && run.endView === 'close'), tag + ': the descent must end in the close-up; ended in ' + String(run && run.endView));
      guard('capture-integrity-' + tag, d.quality.captureIntegrity === 'intact', tag + ': capture must have a completed, lossless descent boundary');
      guard('frames-' + tag, d.quality.sampleSufficiency === 'sufficient', tag + ': at least ' + MIN_FRAMES + ' distinct timestamps are required, recorded ' + d.quality.distinctStamps);
      guard('patch-state-' + tag, !!(after && after.population !== null), tag + ': __patch reported no population, so the simulation state of the window is unknown');
      guard('playback-preserved-' + tag, !!(before && after && before.playing === after.playing && before.speed === after.speed),
        tag + ': playback changed across the window (' + JSON.stringify({ before: { playing: before && before.playing, speed: before && before.speed }, after: { playing: after && after.playing, speed: after && after.speed } }) + ')');
      guard('artifact-' + tag, !!rawWrite.ok, tag + ': the descent record could not be written — ' + String(rawWrite.error || 'unknown'));
      guard('no-instrumentation-loss-' + tag, !!(report && report.absent && report.absent.length === 0), tag + ': a declared wrapper was not installed: ' + String(report && (report.absent || []).join(', ')));
      if (profiled) guard('profile-captured-' + tag, !!(profile && profile.ok && profile.attribution && profile.attribution.ok),
        tag + ': the CPU profile could not be attributed — ' + String((profile && (profile.error || (profile.attribution && profile.attribution.reason))) || 'no profile'));
      if (traced) guard('trace-captured-' + tag, !!(trace && trace.ok && trace.events > 0), tag + ': the trace recorded ' + String(trace && trace.events) + ' events');
    }

    /* --- one descent on a fresh page, so a session effect can be told from a per-descent cost --- */
    if (FRESH_PAGE) {
      let p2 = null, releaseFreshCpu;
      const pageErrors = [];
      /* A second page that is still rendering and simulating competes with the one being measured, so the fresh-page
       * descent must not be taken while the session page is alive and busy: its instrumentation is removed, its 3D layer
       * is switched off and its simulation is paused first, and that state is recorded rather than assumed. */
      const stoppedFirst = await page.evaluate(function () {
        try { if (window.__descentAudit && window.__descentAudit.installed) window.__descentAudit.restore(); } catch (e) { /* reported below */ }
        try { if (window.__vis3d && window.__vis3d.disable) window.__vis3d.disable(); } catch (e) { /* reported below */ }
        try { eval('playing = false'); } catch (e) { /* reported below */ }
        let play = null;
        try { play = typeof playing !== 'undefined' ? !!playing : null; } catch (e) { play = null; }
        const s = (typeof window.__sys === 'function') ? window.__sys() : null;
        return {
          probeInstalled: !!(window.__descentAudit && window.__descentAudit.installed),
          playing: play, view: s ? s.view : null,
          vis3dActive: !!(window.__vis3d && window.__vis3d.active && window.__vis3d.active()),
        };
      });
      measurements.freshPageFirstPage = stoppedFirst;
      installed = false; // the session page is no longer instrumented; there is nothing to uninstall there
      measurements.uninstall = { ok: stoppedFirst && stoppedFirst.probeInstalled === false, via: 'fresh-page preparation', detail: stoppedFirst };
      guard('fresh-first-page-stopped', !!(stoppedFirst && stoppedFirst.playing === false && stoppedFirst.vis3dActive === false && stoppedFirst.probeInstalled === false),
        'the session page must be paused, out of 3D and uninstalled before the fresh page is measured — ' + JSON.stringify(stoppedFirst));
      try {
        p2 = await page.context().newPage();
        releaseFreshCpu = await applyCpuThrottle(p2, process.env.AUDIT_CPU ?? process.env.CPU);
        measurements.cpu.fresh = cpuThrottleStatus(p2);
        p2.on('pageerror', e => pageErrors.push(String(e)));
        p2.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load/.test(m.text())) pageErrors.push('console: ' + m.text()); });
        await p2.goto(page.url(), { waitUntil: 'domcontentloaded' });
        await p2.waitForFunction(descentPageReady, null, { timeout: 30000 });
        const ready2 = await p2.evaluate(descentPageReady);
        guard('fresh-page-ready', !!ready2, 'the fresh page must finish booting before anything is measured on it');
        const loaded2 = await p2.evaluate(P.loadFixture, { text, label: 'PERF-003 attribution (fresh page)' });
        guard('fresh-fixture', !!(loaded2 && loaded2.ok), 'the fresh page must load the committed fixture — ' + String((loaded2 && loaded2.error) || 'no result'));
        const t2 = await p2.evaluate(P.findTile);
        guard('fresh-tile', !!(t2 && t2.ok && t2.lineages >= 2), 'the fresh page must reach a land tile with at least two measured lineages — ' + JSON.stringify(t2));
        guard('fresh-tile-identical', !!(t2 && tile && t2.k === tile.k), 'the fresh page must measure the same tile as the session descents — session ' + String(tile && tile.k) + ', fresh ' + String(t2 && t2.k));
        await p2.evaluate(P.goView, { view: 'globe' });
        const on2 = await p2.evaluate(P.set3d, { on: true });
        guard('fresh-globe-3d', !!(on2 && on2.ok && on2.active), 'the 3D layer must be active on the fresh page before the descent — ' + JSON.stringify(on2));
        const g2 = await A.waitFor(async () => {
          const g = await p2.evaluate(P.globeNow);
          return g && g.ok && g.triangles > 0 ? g : null;
        }, 15000, 250);
        guard('fresh-globe', !!g2, 'the fresh page\'s globe must report triangles before the descent is measured');
        const i2 = await p2.evaluate(probeInstall, { apply: true, maxFrames: 8000 });
        guard('fresh-install', !!(i2 && i2.ok && i2.absent && i2.absent.length === 0), 'the fresh page\'s instrumentation must install completely — ' + String((i2 && (i2.error || (i2.absent || []).join(', '))) || 'no result'));
        const cal2 = await p2.evaluate(probeCalibrate, { n: 40000 });
        guard('fresh-calibration', !!(cal2 && cal2.ok), 'the fresh page\'s wrapper overhead must be measured');
        const before2 = await p2.evaluate(P.stateNow);
        let cdp2 = null, profile2 = null;
        if (WANT_PROFILE) {
          try {
            cdp2 = await p2.context().newCDPSession(p2);
            const h = await Prof.start(cdp2, { interval: 100 });
            profile2 = { started: true, intervalMicros: h.interval };
          } catch (e) { cdp2 = null; profile2 = { started: false, error: String((e && e.message) || e) }; }
        }
        const job2 = async () => p2.evaluate(probeRunDescent, { i: t2.i, j: t2.j, ms: WINDOW_MS, delay: DELAY_MS });
        let run2 = null, trace2 = null;
        if (WANT_TRACE) {
          const t = await traceAround(p2, 'fresh', job2);
          trace2 = { ok: t.ok, error: t.error, events: t.events, file: t.file, writeError: t.writeError, summary: t.summary };
          run2 = t.sample;
        } else run2 = await job2();
        if (cdp2) {
          const stop = await Prof.stop(cdp2, { tool: TOOL, mode: 'fresh', implementationHead: (A.repoState() || {}).implementationHead, interval: (profile2 && profile2.intervalMicros) || 100 });
          profile2 = Object.assign(profile2 || {}, { ok: stop.ok, file: stop.file, samples: stop.samples || null, durationMs: stop.durationMs || null, attribution: stop.attribution || null, error: stop.error || null });
          await cdp2.detach().catch(() => { });
        }
        const after2 = await p2.evaluate(P.stateNow);
        const report2 = await p2.evaluate(probeReport, { sampleId: run2?.boundary?.id });
        guard('fresh-profile', !WANT_PROFILE || !!(profile2 && profile2.ok && profile2.attribution && profile2.attribution.ok), 'the fresh page\'s CPU profile must be attributable — ' + String((profile2 && (profile2.error || (profile2.attribution && profile2.attribution.reason))) || 'no profile'));
        guard('fresh-trace', !WANT_TRACE || !!(trace2 && trace2.ok && trace2.events > 0), 'the fresh page\'s trace must record events — ' + String(trace2 && trace2.events));
        const un2 = await p2.evaluate(probeUninstall);
        const rawFile2 = A.uniquePath(TOOL, '.frames.json', 'fresh');
        const rawWrite2 = A.writeJson(rawFile2, {
          tool: TOOL, tag: 'fresh', fixture: FIXTURE, tile: t2,
          run: run2, boundary: report2.boundary, frames: report2.frames, intervals: report2.intervals, gl: report2.gl,
          calls: report2.calls, callsMs: report2.callsMs, outsideMs: report2.outsideMs,
          onView: report2.onView, calibration: cal2, uninstall: un2,
        });
        measurements.artifacts['fresh-frames'] = rawWrite2.ok ? rawFile2 : null;
        guard('fresh-artifact', !!rawWrite2.ok, 'the fresh page\'s descent record must be written — ' + String(rawWrite2.error || 'unknown'));
        measurements.fresh = asDescent(run2, report2, {
          tag: 'fresh', profiled: WANT_PROFILE, traced: WANT_TRACE, before: before2, after: after2,
          profile: profile2, trace: trace2, rawFramesFile: rawWrite2.ok ? rawFile2 : null,
        });
        measurements.fresh.page = {
          sameTile: !!(t2 && tile && t2.k === tile.k), tile: t2, ready: !!g2, layer: on2, install: i2, calibration: cal2,
          fixture: { file: FIXTURE, sha1: fixtureSha1, bytes: measurements.fixtureIdentity.bytes },
          errors: pageErrors, uninstall: un2,
          firstPageStopped: stoppedFirst,
          residualDifferences: [
            'the session page is still open but paused, out of 3D and uninstrumented; its paused loop can still wake',
            'the fresh page has never rendered the surface, so any once-per-page cache is cold here and warm later',
            'the fixture is re-applied on the fresh page, so its patch time and culture state start from the file, not from wherever the session had reached',
          ],
        };
        guard('fresh-trigger', !!(run2 && run2.ok), 'the fresh-page descent trigger threw — ' + String((run2 && run2.error) || 'no result'));
        guard('fresh-descent-opened', !!(run2 && run2.endView === 'close'), 'the fresh-page descent must end in the close-up; ended in ' + String(run2 && run2.endView));
        guard('fresh-capture-integrity', measurements.fresh.quality.captureIntegrity === 'intact', 'fresh capture must have a completed, lossless descent boundary');
        guard('fresh-frames', measurements.fresh.quality.sampleSufficiency === 'sufficient', 'the fresh page recorded ' + measurements.fresh.quality.distinctStamps + ' distinct timestamps; minimum ' + MIN_FRAMES);
        guard('fresh-page-errors', pageErrors.length === 0, 'the fresh page reported ' + pageErrors.length + ' error(s): ' + pageErrors.slice(0, 3).join(' | '));
        guard('fresh-page-uninstalled', !!(un2 && un2.ok), 'the fresh page\'s wrappers were not all restored: ' + String(un2 && (un2.mismatched || []).join(', ')));
        guard('fresh-gl-restored', !!(un2 && Number.isFinite(un2.glRestored) && un2.glRestored > 0), 'the fresh page\'s WebGL wrappers must be restored by count — ' + String(un2 && un2.glRestored) + ' restored');
      } catch (e) {
        measurements.fresh = { ok: false, error: String((e && e.message) || e) };
        rec.guard('fresh-page', false, 'the fresh-page descent could not be measured — ' + String((e && e.message) || e));
      } finally {
        if (releaseFreshCpu) {
          try { await releaseFreshCpu(); }
          catch (e) { rec.guard('fresh-cpu-reset', false, 'fresh CPU configuration did not reset: ' + e.message); }
        }
        if (p2) await p2.close().catch(() => { });
      }
    }

    /* The in-session comparison: is the stall once-per-session, per-descent, or absent? */
    if (inSession.length >= 2) {
      const maxima = inSession.map(d => (d.maxInterval ? d.maxInterval.d : null));
      measurements.comparison = {
        maxIntervals: maxima,
        firstOnly: maxima[0] !== null && maxima.slice(1).every(v => v === null || v * 2 < maxima[0]),
        note: 'a maximum present only in the first descent of a session is the shape of one-time resource preparation; a maximum in every descent is per-mount work',
      };
    }
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
  } finally {
    watch.detach();
    if (installed) {
      try {
        const un = await page.evaluate(probeUninstall);
        measurements.uninstall = un;
        rec.guard('uninstalled', !!(un && un.ok), 'the page\'s wrappers were not all restored: ' + String(un && (un.mismatched || []).join(', ')));
        rec.guard('gl-restored', !!(un && Number.isFinite(un.glRestored) && un.glRestored > 0), 'the WebGL wrappers were not restored by count: ' + String(un && un.glRestored) + ' restored, ' + String(un && un.glMarkersRemoved) + ' markers removed');
      } catch (e) { measurements.uninstall = { ok: false, error: String((e && e.message) || e) }; }
    }
    try { await page.evaluate(P.leaveClose); await page.evaluate(P.set3d, { on: false }); } catch (e) { /* best effort */ }

    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: A.acceptance([], { reason: 'this tool attributes work during the descent; it evaluates no M1 criterion' }),
      reporting: {
        descents: measurements.descents.map(d => ({
          tag: d.tag, maxInterval: d.maxInterval, ownerCount: d.ownerCount, callbackWork: d.callbackWork, outsideMs: d.outsideMs,
          longestCallback: d.longestCallback && d.longestCallback.dur, kind: d.longestCallback && d.longestCallback.kind,
          stamps: d.stamps, callbacksPerStamp: d.callbacksPerStamp,
        })),
        note: 'attribution evidence only: the M1 descent criterion belongs to transitions.js and its preserved 550.6 ms interval',
        identity: measurements.identity,
      },
    });
    return { passed: done.passed, failed: done.failed };
  }
};

module.exports.TOOL = TOOL;
module.exports.probes = { descentPageReady, probeInstall, probeRunDescent, probeReport, probeCalibrate, probeUninstall };
module.exports.captureQuality = captureQuality;
module.exports.traceSummary = traceSummary;
module.exports.traceCategories = TRACE_CATEGORIES;
