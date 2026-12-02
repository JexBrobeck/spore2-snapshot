// Bounded mock verification for descent-attribution.js. No browser, no GPU, no real rAF: the probes are ordinary
// functions, so this file builds the page contract they expect on globalThis and drives the callbacks by hand.
//
//   node AI-COLLABORATION/reference/audit-tools/descent-attribution-selftest.js
//
// What it verifies, and what it does not:
//   • every declared target is resolved before anything is installed, and a missing required target refuses the
//     install instead of leaving an inert wrapper (the specific failure the directive names);
//   • wrappers preserve arguments, return value, `this` and the original exception, and are restored on uninstall;
//   • callbacks are classified by what they actually called: Patch.step (game loop), Vis3DMath.orbitPoint (3D
//     presentation), the run's own sampler, and neither;
//   • entry/exit times are recorded separately from the rAF stamp, and intervals are cut from the stamps;
//   • patch-step counts, structural entry points, GL program/upload counters and __onView latency are recorded;
//   • the frame cap is honoured and overflow is reported rather than swallowed;
//   • the descent trigger path (probeAt, diveExact, setView('close')) runs end to end against the mock;
//   • the trace reducer names the longest task and its heaviest children.
// It says nothing about real frame times, GL behaviour, or the actual descent stall.
'use strict';

const path = require('path');
const Tool = require(path.join(__dirname, 'descent-attribution.js'));
const { probeInstall, probeRunDescent, probeReport, probeCalibrate, probeUninstall } = Tool.probes;

let pass = 0, failed = 0;
function check(name, ok, expected, measured) {
  ok ? pass++ : failed++;
  const line = `${ok ? 'PASS' : 'FAIL'} ${name}${expected === undefined ? '' : ` — expected ${expected}, measured ${measured}`}`;
  console.log(line);
  return ok;
}
function done() {
  console.log(`${pass} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

/* ---------------- the mock page ---------------- */

let clock = 1000;
let queue = [];
let originals = {};

function reset() {
  clock = 1000;
  queue = [];
  delete globalThis.__descentAudit;
  for (const k of Object.keys(globalThis)) {
    if (k.indexOf('__mock') === 0) delete globalThis[k];
  }
  try { Object.defineProperty(globalThis, 'performance', { value: { now: () => clock }, configurable: true, writable: true }); }
  catch (e) { globalThis.performance = { now: () => clock }; }
  globalThis.window = globalThis; /* as in a browser: window IS the global object, so wrapping a property is wrapping the binding */
  globalThis.requestAnimationFrame = function (cb) { queue.push(cb); return queue.length; };

  globalThis.view = 'globe';
  globalThis.playing = false;
  globalThis.speed = 1;
  globalThis.probeAt = { i: 0, j: 0 };
  globalThis.diveExact = false;
  globalThis.patch = null;
  globalThis.__patch = null;
  globalThis.planet = { W: 144, H: 72, N: 144 * 72 };

  globalThis.draw = function draw() { return 'drawn'; };
  globalThis.legendCard = function legendCard() { };
  globalThis.patchCard = function patchCard() { };
  globalThis.readouts = function readouts() { };
  globalThis.climbOut = function climbOut() { globalThis.view = 'surface'; };

  globalThis.openPatch = function openPatch() {
    globalThis.patch = new globalThis.CloseUp.Patch(globalThis.planet, 42);
    globalThis.__patch = globalThis.patch;
    return globalThis.patch;
  };
  globalThis.setView = function setView(v) {
    if (globalThis.__mockOnView !== false && typeof window.__onView === 'function') window.__onView(v); /* input.js:81 defers it; the wrapper only needs to see it run */
    globalThis.view = v;
    if (v === 'close') globalThis.openPatch();
    return v;
  };

  globalThis.CloseUp = {
    Patch: class Patch {
      constructor(planet, k) { this.k = k; this.t = 0; this.agents = []; this.food = []; this.foodMax = 30; this.lineages = []; }
      step(dt) { this.t += dt; return true; }
    },
  };
  globalThis.Vis3DMath = {
    orbitPoint: function () { return { x: 1, z: 0 }; },
    orbitLayout: function () { return [{ f: 0.5 }]; },
    sunDirection: function () { return { x: 0, y: 1, z: 0 }; },
  };
  globalThis.Vis3DSurface = {
    terrainWindow: function () { return { n: 65, centre: 0, min: 0, max: 1 }; },
    surfaceStructureKey: function () { return 'structure'; },
    surfaceEcologyKey: function () { return 'ecology'; },
    reliefKey: function (w) { return 'key:' + (w && w.n); },
    placeVegetation: function () { return []; },
    placeFungi: function () { return []; },
    modelSpec: function () { return null; },
    tierProfile: function () { return { grid: 64, animals: 160 }; },
  };
  globalThis.__vis3d = {
    sync: function () { return true; },
    apply: function () { return true; },
    active: function () { return true; },
    handles: function () { return true; },
    enable: function () { },
    disable: function () { },
    bench: function () { return Promise.resolve({}); },
    pick: function () { return null; },
    info: function () { return { calls: 22, triangles: 56000, geometries: 13, textures: 0 }; },
    surfaceInfo: function () { return { calls: 22, triangles: 56000, plants: 0, fungi: 0, animals: 1 }; },
    surfaceDebug: function () { return { agents: 1, animals: 1, hidden: 0, tier: 'high' }; },
    /* deliberately no surfaceExit: the loader does not expose one */
  };
  globalThis.__onView = function (v) { globalThis.__mockOnViewCalls = (globalThis.__mockOnViewCalls || 0) + 1; };

  /* Two of the observed methods live on a parent of the context prototype, as a real browser's inherited methods do:
   * the wrapper must go on the owner, and the restore must put the original back there. */
  const GLBase = {
    bufferData() { }, texImage2D() { },
  };
  globalThis.__mockGLBase = GLBase;
  globalThis.WebGL2RenderingContext = class WebGL2RenderingContext {
    compileShader() { } linkProgram() { } createProgram() { return {}; }
    getProgramParameter() { return true; } getShaderParameter() { return true; }
    getProgramInfoLog() { return ''; } getShaderInfoLog() { return ''; }
    bufferSubData() { } texSubImage2D() { }
    useProgram() { } drawElements() { } drawArrays() { }
    drawElementsInstanced() { } drawArraysInstanced() { } readPixels() { }
  };
  Object.setPrototypeOf(globalThis.WebGL2RenderingContext.prototype, GLBase);
  globalThis.WebGLRenderingContext = undefined;

  originals = {
    setView: globalThis.setView, openPatch: globalThis.openPatch, orbitPoint: globalThis.Vis3DMath.orbitPoint,
    glDrawArrays: globalThis.WebGL2RenderingContext.prototype.drawArrays,
    glInherited: GLBase.texImage2D, glBase: GLBase,
  };
}

/** Run one queued animation-frame callback, advancing the clock. */
function tick(stepMs) {
  clock += stepMs === undefined ? 16.7 : stepMs;
  const cb = queue.shift();
  if (!cb) return false;
  cb(clock);
  return true;
}

/** Run `n` queued callbacks against ONE timestamp, the way a browser may run several callbacks in a single frame. */
function tickShared(stepMs, n) {
  clock += stepMs === undefined ? 16.7 : stepMs;
  const cbs = [];
  for (let i = 0; i < (n || 2); i++) { const cb = queue.shift(); if (cb) cbs.push(cb); }
  if (!cbs.length) return 0;
  const stamp = clock; // one timestamp for every callback in this frame, as a browser delivers it
  for (const cb of cbs) cb(stamp);
  return cbs.length;
}

function drive(n, stepMs) {
  for (let i = 0; i < n; i++) if (!tick(stepMs)) return i;
  return n;
}

(async () => {
  try {
    /* ---------- 1. inventory resolves every target, installs nothing ---------- */
    reset();
    const inv = probeInstall({ apply: false });
    check('Inventory succeeds when every declared target is present', inv.ok === true, 'ok', JSON.stringify({ missing: inv.missing, present: inv.present.length }));
    check('Inventory lists the core functions it will wrap',
      inv.present.some(x => x.label === 'Vis3DSurface.reliefKey') && inv.present.some(x => x.label === 'CloseUp.Patch.prototype.step') &&
      inv.present.some(x => x.label === 'Vis3DMath.orbitPoint') && inv.present.some(x => x.label === 'window.setView'),
      'reliefKey, Patch.step, orbitPoint, setView', inv.present.map(x => x.label).join(', '));
    check('Inventory verifies window.__vis3d.surfaceExit is absent rather than wrapping it',
      inv.knownAbsent.some(x => x.path === 'window.__vis3d.surfaceExit' && x.wrapped === false && x.type === 'undefined'),
      'absent and unwrapped', JSON.stringify(inv.knownAbsent));
    check('Inventory documents the surface internals it cannot reach',
      ['surface.frame', 'surface.render', 'setStructural', 'makeTerrain', 'makeInstances', 'makeAnimals'].every(t => inv.unreachable.some(u => u.target === t)),
      '6 unreachable targets named', inv.unreachable.length);
    check('Inventory installs nothing', typeof globalThis.__descentAudit === 'undefined', 'no probe object', typeof globalThis.__descentAudit);

    delete globalThis.Vis3DSurface.reliefKey;
    const invMissing = probeInstall({ apply: false });
    check('Inventory names a missing required target and fails', invMissing.ok === false && invMissing.missing.some(m => m.label === 'Vis3DSurface.reliefKey'),
      'Vis3DSurface.reliefKey reported missing', (invMissing.missing || []).map(m => m.label).join(', '));

    /* ---------- 2. install, fidelity of the wrappers, classification, uninstall ---------- */
    reset();
    const inst = probeInstall({ apply: true, maxFrames: 50 });
    check('Install succeeds and reports nothing absent', inst.ok === true && inst.absent.length === 0, 'ok with no absent target', JSON.stringify({ ok: inst.ok, absent: inst.absent }));
    check('Install proves the wrapper took effect by identity', globalThis.setView !== originals.setView, 'a different function', globalThis.setView === originals.setView ? 'unchanged' : 'replaced');
    check('Install reports the optional interfaces it could not wrap separately',
      Array.isArray(inst.optionalAbsent), 'an optionalAbsent list', JSON.stringify(inst.optionalAbsent));

    /* wrapper fidelity: this, arguments, return value, exception */
    const obj = { v: 7, m(a, b) { this.v += a; return a + b; } };
    const wrapped = globalThis.__descentAudit.wrap(obj, 'm', 'scratch.m', 'ui');
    const ret = obj.m(2, 3);
    check('A wrapper preserves the receiver and the return value', wrapped === true && ret === 5 && obj.v === 9, '5 and this.v = 9', ret + ' and ' + obj.v);
    let threw = null;
    obj.boom = function () { throw new Error('boom'); };
    globalThis.__descentAudit.wrap(obj, 'boom', 'scratch.boom', 'ui');
    try { obj.boom(); } catch (e) { threw = e && e.message; }
    check('A wrapper re-raises the original exception', threw === 'boom', 'boom', String(threw));

    /* three callbacks, each doing different work */
    globalThis.requestAnimationFrame(function (t) {
      const p = new globalThis.CloseUp.Patch(globalThis.planet, 42);
      p.step(0.1); p.step(0.1);
      globalThis.Vis3DSurface.terrainWindow();
      globalThis.Vis3DMath.orbitPoint();
      new globalThis.WebGL2RenderingContext().linkProgram();
      globalThis.setView('close');
    });
    globalThis.requestAnimationFrame(function () { globalThis.draw(); });
    globalThis.requestAnimationFrame(function () { });
    drive(3);

    const report = probeReport({ diagnosticSnapshot: true, fromIndex: 0 });
    check('Every callback gets its own record', report.window.count === 3, '3 frames', report.window.count);
    const f0 = report.frames[0], f1 = report.frames[1];
    check('A callback that stepped the patch and ran the 3D path is classified as both',
      f0 && f0.kind === 'game+vis3d', 'game+vis3d', f0 && f0.kind);
    check('Patch steps are counted, not inferred', f0 && f0.patchSteps === 2, '2 steps', f0 && f0.patchSteps);
    check('Structural construction is counted through terrainWindow', f0 && f0.structural >= 1, '>= 1', f0 && f0.structural);
    check('A GL program link is counted on the callback that made it', report.gl.linkProgram && report.gl.linkProgram.n === 1, '1 link', JSON.stringify(report.gl.linkProgram));
    check('A callback that only repainted is not classified as game or 3D', f1 && f1.kind === 'other' && f1.ms && f1.ms.draw >= 0, 'other with draw timed', f1 && JSON.stringify({ kind: f1.kind, ms: f1.ms }));
    check('Entry and exit are recorded separately from the rAF stamp',
      !!f0 && Number.isFinite(f0.entry) && Number.isFinite(f0.exit) && f0.exit >= f0.entry && f0.dur === f0.exit - f0.entry && f0.entry !== undefined && f0.t !== undefined,
      'entry, exit and duration recorded as their own fields', f0 && JSON.stringify({ t: f0.t, entry: f0.entry, exit: f0.exit, dur: f0.dur }));
    check('The interval and its owning callback are both reported',
      !!report.maxInterval && report.maxInterval.owner !== undefined && Number.isFinite(report.maxInterval.outsideMs),
      'an interval with an owner and an outside part', JSON.stringify(report.maxInterval));
    check('Deferred interface work is recorded through __onView with its latency',
      report.onView.length >= 1 && (report.onView[0].sinceTriggerMs === null || Number.isFinite(report.onView[0].sinceTriggerMs)) && report.onView[0].view === 'close',
      'an __onView record naming the view', JSON.stringify(report.onView));

    const cal = probeCalibrate({ n: 3000 });
    check('Wrapper overhead is measured, not assumed', cal.ok === true && Number.isFinite(cal.perCallMicros), 'a per-call figure', JSON.stringify(cal));

    const un = probeUninstall();
    check('Uninstall restores every wrapper, including the frame clock',
      un.ok === true && un.rafRestored === true && globalThis.setView === originals.setView && globalThis.Vis3DMath.orbitPoint === originals.orbitPoint,
      'originals restored', JSON.stringify(un));
    check('Install wrapped the inherited WebGL methods on the object that owns them',
      inst.glDeclared.indexOf('GL.texImage2D') >= 0 && inst.glDeclared.indexOf('GL.bufferData') >= 0,
      'GL.texImage2D and GL.bufferData declared', (inst.glDeclared || []).join(', '));
    check('Uninstall restores every WebGL wrapper and removes the markers',
      un.ok === true && un.glRestored > 0 && un.glMarkersRemoved > 0 && originals.glBase.texImage2D === originals.glInherited &&
      globalThis.WebGL2RenderingContext.prototype.drawArrays === originals.glDrawArrays && !globalThis.WebGL2RenderingContext.prototype.__descentAuditWrapped,
      'originals back on the owning objects, marker gone', JSON.stringify({ glRestored: un.glRestored, markers: un.glMarkersRemoved, inherited: originals.glBase.texImage2D === originals.glInherited, own: globalThis.WebGL2RenderingContext.prototype.drawArrays === originals.glDrawArrays }));
    check('After uninstall the probe is marked not installed', globalThis.__descentAudit.installed === false, 'installed false', String(globalThis.__descentAudit.installed));

    /* ---------- 3. the frame cap is honoured ---------- */
    reset();
    probeInstall({ apply: true, maxFrames: 2 });
    for (let i = 0; i < 4; i++) globalThis.requestAnimationFrame(function () { });
    drive(4);
    const capped = probeReport({ diagnosticSnapshot: true, fromIndex: 0 });
    check('The frame cap is honoured and overflow is reported', capped.window.count === 2 && capped.overflow === 2, '2 frames, 2 overflow', capped.window.count + ' frames, ' + capped.overflow + ' overflow');
    probeUninstall();

    /* ---------- 3b. several callbacks against one frame timestamp ---------- */
    reset();
    probeInstall({ apply: true, maxFrames: 100 });
    /* Two callbacks run at one stamp: the first does 25 ms of work, the second 5 ms. A third runs at a later stamp. */
    globalThis.requestAnimationFrame(function () { clock += 25; const p = new globalThis.CloseUp.Patch(globalThis.planet, 7); p.step(0.1); });
    globalThis.requestAnimationFrame(function () { clock += 5; });
    tickShared(60, 2);
    globalThis.requestAnimationFrame(function () { clock += 2; globalThis.draw(); });
    tick(300);
    const shared = probeReport({ diagnosticSnapshot: true, fromIndex: 0 });
    const si = shared.intervals[0] || null;
    check('Callbacks sharing a frame timestamp are grouped instead of counted as frames',
      shared.frames.length === 3 && shared.stamps === 2 && shared.callbacksPerStamp === 1.5,
      '3 callbacks, 2 stamps', JSON.stringify({ callbacks: shared.frames.length, stamps: shared.stamps }));
    check('The interval between two stamps is described by the whole group that opened it',
      !!si && si.ownerCount === 2 && si.owners.length === 2 && si.callbacksAtStamp.length === 2,
      'two owners on the interval', JSON.stringify(si && { ownerCount: si.ownerCount, owners: si.owners }));
    check('No single callback is credited with the whole interval',
      !!si && si.ownerDurs.length === 2 && Math.max.apply(null, si.ownerDurs) < si.d && si.callbackWork === 30 && si.outsideMs === 300,
      '30 ms of measured work in a 330 ms interval, 300 ms outside', JSON.stringify(si && { d: si.d, ownerDurs: si.ownerDurs, callbackWork: si.callbackWork, outsideMs: si.outsideMs }));
    check('The longest interval names the group, not one callback, at the top level',
      !!shared.maxInterval && shared.maxInterval.ownerCount === 2 && shared.maxInterval.owners.length === 2 && shared.maxInterval.outsideMs === 300,
      'a group of two with 300 ms outside', JSON.stringify(shared.maxInterval && { owners: shared.maxInterval.owners, outsideMs: shared.maxInterval.outsideMs }));
    check('The window\'s own call costs are reported separately from the session totals',
      !!shared.windowCallsMs && Number.isFinite(shared.windowCallsMs.draw) && !!shared.callsMs && shared.callsMs !== shared.windowCallsMs,
      'windowCallsMs beside callsMs', JSON.stringify({ windowCallsMs: shared.windowCallsMs, sessionCallsMs: shared.callsMs }));
    probeUninstall();

    /* ---------- 4. the descent trigger path, end to end against the mock ---------- */
    reset();
    const inst2 = probeInstall({ apply: true, maxFrames: 200 });
    const runPromise = probeRunDescent({ i: 3, j: 4, ms: 200, delay: 50 });
    drive(400);
    const run = await runPromise;
    // Model callbacks delivered while the trace and CPU profile finish.
    requestAnimationFrame(() => {});
    requestAnimationFrame(() => {});
    tickShared(200, 2);
    requestAnimationFrame(() => {});
    tickShared(300, 1);
    check('The descent trigger fires without throwing', run.ok === true, 'ok', JSON.stringify({ error: run.error }));
    check('The trigger records its rAF stamp and its own time',
      run.trigger && Number.isFinite(run.trigger.rafTs) && Number.isFinite(run.trigger.at), 'both times', JSON.stringify(run.trigger));
    check('The view settles in the close-up and the patch is built', run.endView === 'close' && !!globalThis.__patch, 'close with a patch', run.endView);
    check('The trigger happened after the requested delay', run.trigger.at - run.run.startedAt >= 50, '>= 50 ms', (run.trigger.at - run.run.startedAt).toFixed(1));

    const report2 = probeReport({ sampleId: run.boundary.id });
    check('The descent window is cut from its own first frame', report2.window.count > 3 && report2.window.from === run.fromIndex, 'a window from fromIndex', report2.window.from + '..' + report2.window.to);
    check('The sampler callback is classified and the trigger frame carries the patch construction',
      report2.classes.sampler >= 1 && report2.frames.some(f => f.kind === 'game'),
      'a sampler frame and a game frame', JSON.stringify(report2.classes));
    const timed = f => !!f.ms && (Object.prototype.hasOwnProperty.call(f.ms, 'setView') || Object.prototype.hasOwnProperty.call(f.ms, 'openPatch') || Object.prototype.hasOwnProperty.call(f.ms, 'CloseUp.Patch'));
    check('The trigger frame is timed as its own work', report2.frames.some(timed),
      'setView / openPatch / Patch timed', report2.frames.filter(f => f.ms && Object.keys(f.ms).length).length + ' frames with timings');
    check('The window records the playback state it ran in', !!report2.state && report2.state.playing === false && report2.state.view === 'close', 'playing false, close', JSON.stringify({ playing: report2.state.playing, view: report2.state.view }));
    check('The probe reports no absent target after a full run', report2.absent.length === 0, 'none absent', JSON.stringify(report2.absent));
    check('Late callbacks from trace and profile shutdown are excluded',
      run.boundary.endIndexExclusive < window.__descentAudit.state.frames.length &&
      report2.frames.length === run.boundary.callbacksAtStop && report2.stamps === run.boundary.distinctStampsAtStop,
      'frozen count despite live tail growth', JSON.stringify(run.boundary));
    await Promise.resolve(); // the snapshot is fetched after asynchronous teardown in the real harness
    const oldFrames = JSON.stringify(report2.frames);
    const laterPromise = probeRunDescent({ i: 4, j: 5, ms: 400, delay: 50 });
    drive(45);
    const later = await laterPromise;
    const laterReport = probeReport({ sampleId: later.boundary.id });
    check('Repeated descents cannot contaminate earlier bounds',
      later.boundary.startIndex >= run.boundary.endIndexExclusive && laterReport.frames.length > 0 &&
      JSON.stringify(probeReport({ sampleId: run.boundary.id }).frames) === oldFrames,
      'nonoverlap and immutable earlier rows', later.boundary.startIndex);
    const postPromise = probeRunDescent({ kind: 'post-descent', ms: 400 });
    drive(45);
    const post = await postPromise;
    check('Post-descent diagnostics are bounded separately and never qualify a descent',
      post.boundary.startIndex >= later.boundary.endIndexExclusive && post.boundary.triggerAt === null &&
      Tool.captureQuality(post, probeReport({ sampleId: post.boundary.id })).sampleSufficiency === 'insufficient',
      'disjoint and diagnostic only', JSON.stringify(post.boundary));
    probeUninstall();

    reset();
    probeInstall({ apply: true });
    check('Previous page IDs cannot be used against fresh instrumentation',
      !probeReport({ sampleId: run.boundary.id }).ok, 'missing completed ID', run.boundary.id);
    const stateForFixtures = window.__descentAudit.state;
    stateForFixtures.samples = new Map();
    function replay(id, callbacks, stamps, appended, interrupted = false) {
      stateForFixtures.frames = Array.from({ length: callbacks + appended }, (_, i) => ({
        i, t: i < callbacks ? Math.floor(i * stamps / callbacks) * 100 : 4000 + i, dur: 1
      }));
      const boundary = Object.freeze({
        id, kind: 'descent', startIndex: 0, endIndexExclusive: callbacks, callbacksAtStop: callbacks,
        distinctStampsAtStop: stamps, startedAt: 0, stoppedAt: 4000, triggerAt: interrupted ? null : 100,
        viewSettledAt: interrupted ? null : 110, overflow: 0
      });
      stateForFixtures.samples.set(id, { boundary, trigger: null, run: null });
      const report = probeReport({ sampleId: id });
      return { report, quality: Tool.captureQuality({ ok: !interrupted, boundary, endView: interrupted ? 'globe' : 'close' }, report) };
    }
    for (const [id, callbacks, stamps, appended] of [
      ['original-session-2', 37, 12, 2], ['original-fresh', 25, 8, 10],
      ['exactly-39', 39, 39, 0], ['callbacks-are-not-frames', 60, 20, 0]
    ]) {
      const { report, quality } = replay(id, callbacks, stamps, appended);
      check(id + ' stays insufficient with intact capture',
        report.frames.length === callbacks && report.stamps === stamps && report.intervals.length === stamps - 1 &&
        quality.captureIntegrity === 'intact' && quality.sampleSufficiency === 'insufficient' &&
        quality.attributionConfidence === 'exploratory-only',
        'immutable counts and no sufficiency pass', JSON.stringify(quality));
    }
    const exact = replay('exactly-40', 40, 40, 0);
    check('Exactly forty distinct stamps clear the floor',
      exact.quality.sampleSufficiency === 'sufficient' && exact.quality.acceptanceEvaluation === 'not-evaluated',
      'sufficient, no acceptance', JSON.stringify(exact.quality));
    const empty = replay('empty', 0, 0, 0, true);
    check('Empty interrupted samples are invalid with no fabricated intervals',
      empty.quality.captureIntegrity === 'invalid' && empty.report.intervals.length === 0,
      'invalid empty', JSON.stringify(empty.quality));
    const interrupted = replay('interrupted', 45, 45, 0, true);
    check('A missing trigger or incomplete transition cannot pass even with many records',
      interrupted.quality.captureIntegrity === 'invalid' && interrupted.quality.sampleSufficiency === 'sufficient' &&
      interrupted.quality.attributionConfidence === 'exploratory-only',
      'capture invalid despite adequate numeric sample size', JSON.stringify(interrupted.quality));
    probeUninstall();

    /* ---------- 5. a missing required target refuses the install ---------- */
    reset();
    delete globalThis.Vis3DSurface.placeVegetation;
    const refused = probeInstall({ apply: true });
    check('A missing required target refuses the install instead of wrapping nothing',
      refused.ok === false && refused.absent.some(a => a.indexOf('placeVegetation') >= 0), 'refused, target named', JSON.stringify(refused.absent));

    /* ---------- 6. the trace reducer ---------- */
    const ev = [
      { name: 'RunTask', ts: 1000000, dur: 550000 },
      { name: 'FunctionCall', ts: 1000100, dur: 12000 },
      { name: 'GPUTask', ts: 1010000, dur: 400000 },
      { name: 'Paint', ts: 1015000, dur: 3000 },
      { name: 'RunTask', ts: 2000000, dur: 20000 },
    ];
    const trace = Tool.traceSummary(ev);
    check('The trace reducer sums the events that can own a long gap',
      trace.totals.some(t => t.name === 'GPUTask' && t.ms === 400) && trace.totals.some(t => t.name === 'RunTask' && t.n === 2),
      'GPUTask 400 ms, two RunTasks', JSON.stringify(trace.totals));
    check('The trace reducer names the longest task and its heaviest children',
      trace.longestTask && trace.longestTask.ms === 550 && trace.longestTask.heaviestInside[0].name === 'GPUTask',
      '550 ms with GPUTask first', JSON.stringify(trace.longestTask && trace.longestTask.heaviestInside[0]));
  } catch (err) {
    check('The mock verification runs without throwing', false, 'no exception', (err && err.stack || err).toString().split('\n').slice(0, 3).join(' | '));
  } finally {
    done();
  }
})();
