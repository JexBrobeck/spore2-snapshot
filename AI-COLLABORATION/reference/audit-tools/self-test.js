/* audit-tools/self-test.js — proves the audit tools load, run, classify and refuse, without a browser.
 *
 *   node AI-COLLABORATION/reference/audit-tools/self-test.js
 *
 * This is NOT a browser test and must never be reported as one. It replaces `page` with a mock that answers
 * each evaluate() call by function name and a mock CDP session that answers the verified protocol methods, so
 * every tool's whole control flow executes in Node: preconditions, equivalence restore, the measurement loop,
 * the profile capture and attribution, the analysis, the acceptance block, the write, and the verdict.
 *
 * The failure paths are the point of this version (TOOL-06): an empty sample, a null population, an
 * unreadable renderer counter, a profile that never arrives, a climb whose completion cannot be observed, a
 * phone profile asked to evaluate a desktop criterion, and a result file that cannot be written must each
 * produce `invalid` or `not-evaluated` — never `pass`.
 */
'use strict';

/* The tools read their settle delay at require time; the mock page changes state instantly, so the delay is pure
   wall time here. Set before any tool is required. */
process.env.AUDIT_SETTLE_MS = '0';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const PR = require('./lib/profile');

let pass = 0;
let fail = 0;
const check = (name, ok, detail) => {
  ok ? pass++ : fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail === undefined ? '' : ' — ' + detail));
};

/** A profile shaped exactly like CDP's: nodes, samples and timeDeltas (microseconds). */
function syntheticProfile() {
  const nodes = [
    { id: 1, callFrame: { functionName: 'step', url: 'http://localhost:8123/closeup.js', lineNumber: 10 } },
    { id: 2, callFrame: { functionName: 'drawPatch', url: 'http://localhost:8123/closeview.js', lineNumber: 20 } },
    { id: 3, callFrame: { functionName: 'patchCard', url: 'http://localhost:8123/closeview.js', lineNumber: 30 } },
    { id: 4, callFrame: { functionName: 'reliefKey', url: 'http://localhost:8123/vis3d-surface-core.js', lineNumber: 40 } },
    { id: 5, callFrame: { functionName: 'render', url: 'http://localhost:8123/vendor/three.module.js', lineNumber: 50 } },
    { id: 6, callFrame: { functionName: '(idle)', url: '', lineNumber: 0 } },
  ];
  return {
    nodes,
    startTime: 0,
    endTime: 44500,
    samples: [1, 2, 3, 4, 5, 6, 1, 6],
    timeDeltas: [1000, 500, 250, 250, 2000, 30000, 500, 10000],
  };
}

/** A fake CDP session answering the methods the tools use, with heap growth injected on collection. */
function makeCdp(cfg) {
  const c = cfg || {};
  let heap = c.heapStart || 40 * 1048576;
  const calls = [];
  const listeners = {};
  const cdp = {
    calls,
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
    once(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    emit(ev, arg) { for (const fn of (listeners[ev] || []).slice()) fn(arg); },
    async send(method) {
      calls.push(method);
      switch (method) {
        case 'Performance.getMetrics':
          return {
            metrics: [
              { name: 'JSHeapUsedSize', value: heap },
              { name: 'JSHeapTotalSize', value: Math.round(heap * 1.2) },
              { name: 'Nodes', value: 1000 },
              { name: 'Documents', value: 2 },
              { name: 'JSEventListeners', value: 100 },
              { name: 'Frames', value: 1 },
            ],
          };
        case 'HeapProfiler.collectGarbage': heap += c.heapStep || 0; return {};
        case 'Profiler.enable':
        case 'Profiler.setSamplingInterval':
        case 'Profiler.start':
          return {};
        case 'Profiler.stop':
          /* `undefined` means "give me a valid profile"; anything else (including null) is returned as injected. */
          return { profile: c.profile === undefined ? syntheticProfile() : c.profile };
        case 'Tracing.start':
          setTimeout(() => {
            cdp.emit('Tracing.dataCollected', { value: [{ name: 'RunTask' }] });
            cdp.emit('Tracing.tracingComplete', {});
          }, 0);
          return {};
        case 'Tracing.end':
          return {};
        default:
          return {};
      }
    },
    async detach() { },
  };
  return cdp;
}

/** A fake page: evaluate() dispatches on the evaluated function's name and never runs its body. */
function makePage(handlers) {
  const listeners = {};
  const page = {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
    emit(ev, arg) { for (const fn of (listeners[ev] || []).slice()) fn(arg); },
    async evaluate(fn, arg) {
      const key = typeof fn === 'string' ? 'STRING' : (fn.name || 'anonymous');
      const h = handlers[key];
      if (h === undefined) throw new Error('mock: no handler for evaluate(' + key + ')');
      return typeof h === 'function' ? await h(arg) : h;
    },
    context() {
      return { newCDPSession: async () => makeCdp(handlers.__cdp || {}) };
    },
  };
  return page;
}

const resultsBefore = () => {
  try { return new Set(fs.readdirSync(A.RESULTS)); } catch (e) { return new Set(); }
};

async function runTool(mod, handlers) {
  const page = makePage(handlers);
  const lines = [];
  const before = resultsBefore();
  const out = await mod(page, l => lines.push(String(l)));
  const created = [...resultsBefore()].filter(f => !before.has(f));
  return {
    out, lines, page, created,
    results: created.filter(f => !/\.cpuprofile\.json$|\.trace\.json$/.test(f)),
    artifacts: created.filter(f => /\.cpuprofile\.json$|\.trace\.json$/.test(f)),
  };
}

/**
 * Read a result file, or report its absence as a failed assertion.
 *
 * This used to be a bare JSON.parse(readFileSync(...)): one tool that failed to write took the whole suite down
 * with ENOENT instead of naming the tool that failed. Every section that reads a result is now guarded, so a
 * missing file produces explicit FAIL lines and the remaining tools still run.
 */
function readResult(f) {
  if (!f || f === 'missing') {
    fail++;
    console.log('FAIL result file — the tool wrote no result file at all');
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(path.join(A.RESULTS, f), 'utf8'));
  } catch (e) {
    fail++;
    console.log('FAIL result file ' + f + ' — ' + String((e && e.message) || e));
    return null;
  }
}
const cleanup = files => { for (const f of files) { try { fs.unlinkSync(path.join(A.RESULTS, f)); } catch (e) { } } };

const desktopState = {
  hasVis3d: true, hasSys: true, hasPlanet: true, hasPatch: true,
  hasSetView: true, hasClimbOut: true, hasProbeAt: true,
  hasCam: true, hasCamMoving: true, hasTrans: false,
  webgl: true, view: 'surface', playing: false, speed: 1,
  vis3dActive: false, using3d: false, viewport: [1400, 850], dpr: 1,
  ua: 'self-test', cores: 8, mem: 8, surfaceInfo: null, surfaceDebug: null,
};
const phoneState = Object.assign({}, desktopState, { viewport: [400, 850], dpr: 2 });
const loadedFixture = { ok: true, animals: 6, plants: 4, fungi: 2, land: 6, year: 12, W: 128, H: 64, N: 8192, settlements: 2 };
const tile = { ok: true, k: 4021, i: 53, j: 31, lineages: 6 };
const gpu = { ok: true, renderer: 'Mock GPU (self-test)', vendor: 'Mock', webglVersion: 'WebGL 2.0', maxTexture: 8192, tier: 'high' };
const frames = n => { const a = []; for (let i = 0; i < n; i++) a.push(16.7 + (i % 3) * 0.4); return a; };

/* ---------------------------------------------------------------- pure rules: the three layers */

check('classify: a valid run inside its criterion passes', A.classify([], { status: 'valid' }, { status: 'pass', criteria: [] }).verdict === 'pass');
check('classify: a valid run outside it fails', A.classify([], { status: 'valid' }, { status: 'fail', criteria: [{ id: 'X', status: 'fail', measured: 61, unit: 'ms', comparator: 'lte', threshold: 33 }] }).verdict === 'fail');
check('classify: no verdict without validity', A.classify([], { status: 'invalid', reasons: ['no frames'] }, { status: 'pass', criteria: [] }).verdict === 'invalid');
check('classify: a failed precondition outranks everything', A.classify([{ phase: 'precondition', code: 'E_PRECONDITION', message: 'x' }], { status: 'valid' }, { status: 'pass' }).verdict === 'harness-error');
check('classify: a page error outranks acceptance', A.classify([{ phase: 'browser', code: 'E_PAGE_ERROR', message: 'y' }], { status: 'valid' }, { status: 'fail' }).verdict === 'browser-error');

check('M1: the criteria are the frozen ones, not v_bench', A.M1.desktopStandingP99Ms === 33 && A.M1.descentMaxFrameMs === 100 &&
  A.M1.geometryReturnTolerance === 5 && A.M1.heapGrowthMiB === 10, JSON.stringify(A.M1.criteria.map(c => c.id)));
check('reporting: the 50 ms gate is labelled as reporting', A.V_BENCH.ms === 50 && /not.*acceptance|reporting/i.test(A.V_BENCH.role));

check('criterion: null measured is not-evaluated', A.criterion('X', 'r', 'lte', 33, null, 'ms').status === 'not-evaluated');
check('criterion: 33 ms is inside p99 ≤ 33', A.criterion('X', 'r', 'lte', 33, 33, 'ms').status === 'pass');
check('criterion: 10 MiB is outside "under 10 MB"', A.criterion('X', 'r', 'lt', 10, 10, 'MiB').status === 'fail');
check('criterion: geometry −5 is inside ±5', A.criterion('X', 'r', 'abs-delta-lte', 5, -5, 'g').status === 'pass');
check('acceptance: one unevaluated criterion withholds the verdict', A.acceptance([A.criterion('X', 'r', 'lte', 33, null, 'ms')]).status === 'not-evaluated');
check('acceptance: any failure dominates', A.acceptance([A.criterion('X', 'r', 'lte', 33, 50, 'ms'), A.criterion('Y', 'r', 'lte', 33, null, 'ms')]).status === 'fail');
check('acceptance: the milestone is always withheld', /withheld/.test(A.acceptance([]).milestone));

const s1 = A.summarize([10, 20, 30, 40, 100]);
check('summarize: percentiles use the app bench definition', s1.median === 30 && s1.max === 100, JSON.stringify(s1));
check('summarize: empty input is frames 0', A.summarize([]).frames === 0);

/* Each frame's `t` is its END time: t=16 ends inside pre, t=36 inside (16,40], t=76 after 40. */
const split = A.splitFrames([{ t: 0, d: 16 }, { t: 16, d: 20 }, { t: 36, d: 40 }, { t: 76, d: 16 }], 16, 40);
check('splitFrames: cuts by timestamp, not by index', split.pre.length === 2 && split.during.length === 1 && split.post.length === 1, JSON.stringify(split));

/* ---------------------------------------------------------------- profile attribution */

const attribution = PR.attribute(syntheticProfile());
check('profile: attribution succeeds on a real profile shape', attribution.ok === true, attribution.reason);
check('profile: Patch.step is attributed by url and name',
  attribution.buckets.some(b => b.id === 'patch.step' && b.ms > 0), JSON.stringify(attribution.buckets.map(b => b.id + ':' + b.ms)));
check('profile: drawPatch, patchCard, reliefKey and render submission are attributed',
  ['drawPatch', 'patchCard', 'reliefKey', 'render.submit'].every(k => attribution.buckets.some(b => b.id === k && b.ms > 0)),
  JSON.stringify(attribution.buckets.map(b => b.id + ':' + b.ms)));
check('profile: idle is separated from script cost', attribution.buckets.some(b => b.id === 'idle' && b.pct > 50));
check('profile: a profile with no samples is refused, not zeroed',
  PR.attribute({ nodes: [], samples: [], timeDeltas: [] }).ok === false);

/* ---------------------------------------------------------------- tool 1: perf-closeup */

const PERF = require('./perf-closeup');

const perfHandlers = o => {
  const cfg = o || {};
  return {
    __cdp: { profile: cfg.profile === undefined ? syntheticProfile() : cfg.profile },
    probeState: cfg.state || desktopState,
    gpuInfo: gpu,
    loadFixture: cfg.fixture || loadedFixture,
    findTile: tile,
    pause: { ok: true, playing: false },
    leaveClose: { ok: true, view: 'surface' },
    goView: { ok: true, view: 'globe' },
    set3d: arg => ({ ok: true, active: !!(arg && arg.on) }),
    enterClose: { ok: true, view: 'close', hasPatch: true },
    surfaceNow: { ok: true, active: true, triangles: 54000, calls: 20, agents: 14, animals: 10, hidden: 4 },
    setSpeed: arg => ({ ok: true, speed: arg && arg.speed, playing: true }),
    startPlaying: { ok: true, playing: true, speed: 1, agents: 14, alive: 14 },
    stateNow: cfg.stateNow || {
      ok: true, view: 'close', playing: true, speed: 1, hasPatch: true, patchTime: 12.5,
      population: cfg.population === undefined ? 14 : cfg.population, alive: 14,
      food: 30, foodMax: 40, lineages: 6,
      selected: { id: 3, sp: 2 }, triangles: 54000, geometries: 120, textures: 8,
    },
    sampler: cfg.sampler || { ok: true, frames: [], intervals: cfg.slow ? frames(600).map(x => x + 40) : frames(600), frameCount: 601, spanMs: 10000, initialRafOffsetMs: 8.3 },
  };
};

(async () => {
  check('perf-closeup: the module exports a page-test function', typeof PERF === 'function' && PERF.length === 2);

  const happy = await runTool(PERF, perfHandlers({}));
  check('perf-closeup: a clean desktop run is a pass', happy.out.passed === 1 && happy.out.failed === 0, JSON.stringify(happy.out));
  check('perf-closeup: one result file per run', happy.results.length === 1, happy.created.join(','));
  const r1 = readResult(happy.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r1) {
  check('perf-closeup: schema 2 and tool identity', r1.schema === 'audit-tool/2' && r1.tool === 'perf-closeup');
  check('perf-closeup: both modes measured with raw intervals',
    !!(r1.measurements.modes['3d'] && r1.measurements.modes['2d']) &&
    r1.measurements.modes['3d'].intervals.length > 0 && r1.measurements.modes['2d'].intervals.length > 0);
  check('perf-closeup: a separate CPU profile artifact per mode',
    happy.artifacts.filter(f => /profile-3d/.test(f)).length === 1 && happy.artifacts.filter(f => /profile-2d/.test(f)).length === 1,
    happy.artifacts.join(','));
  check('perf-closeup: the profile is attributed to app functions',
    !!(r1.measurements.modes['3d'].profile.attribution && r1.measurements.modes['3d'].profile.attribution.ok));
  check('perf-closeup: the criterion is M1\'s p99 ≤ 33 ms',
    r1.acceptance.criteria.length === 1 && r1.acceptance.criteria[0].id === 'M1-P99-DESKTOP' && r1.acceptance.criteria[0].threshold === 33);
  check('perf-closeup: v_bench 50 ms appears only as reporting',
    r1.reporting && r1.reporting.perMode['3d'].gateMs === 50 && /not.*acceptance/i.test(r1.reporting.note));
  check('perf-closeup: equivalence is recorded before and after each mode',
    !!(r1.measurements.equivalence['3d'] && r1.measurements.equivalence['3d'].before && r1.measurements.equivalence['3d'].after &&
      r1.measurements.equivalence['3d'].deltas.population));
  check('perf-closeup: GPU, tier, viewport and DPR recorded',
    r1.measurements.gpu.renderer === 'Mock GPU (self-test)' && r1.measurements.gpu.tier === 'high' &&
    r1.measurements.profile.viewport[0] === 1400 && r1.measurements.profile.dpr === 1);
  check('perf-closeup: both SHAs recorded, production matching the frozen implementation',
    r1.repo.implementationHead && r1.repo.toolingHead && r1.repo.productionMatchesFrozen === true,
    JSON.stringify({ impl: r1.repo.implementationHead, tool: r1.repo.toolingHead, frozen: r1.repo.productionMatchesFrozen }));
  check('perf-closeup: a passing run is exit 0', happy.out.passed === 1);
  cleanup(happy.created);
  }

  const slow = await runTool(PERF, perfHandlers({ slow: true }));
  const r2 = readResult(slow.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r2) {
  check('perf-closeup: slow frames fail the M1 criterion, not the tool', r2.verdict === 'fail' && slow.out.passed === 1 && slow.out.failed === 0, r2.classification.reason);
  cleanup(slow.created);
  }

  const empty = await runTool(PERF, perfHandlers({ sampler: { ok: true, frames: [], intervals: [], frameCount: 0, spanMs: 0, initialRafOffsetMs: 0 } }));
  const r3 = readResult(empty.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r3) {
  check('perf-closeup: an empty frame sample is invalid, never a pass', r3.verdict === 'invalid' && empty.out.failed === 1, r3.classification.reason);
  check('perf-closeup: a failed sample records the advanced patch and restores the initial state',
    Array.isArray(r3.measurements.recovery) && r3.measurements.recovery.length >= 1 &&
    r3.measurements.recovery[0].patchAtFailure && r3.measurements.recovery[0].restored.ok === true &&
    /no retry/.test(r3.measurements.recovery[0].note),
    JSON.stringify(r3.measurements.recovery && r3.measurements.recovery[0]));
  cleanup(empty.created);
  }

  const noPop = await runTool(PERF, perfHandlers({ stateNow: Object.assign({}, perfHandlers({}).stateNow, { population: null }) }));
  const r4 = readResult(noPop.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r4) {
  check('perf-closeup: a null population is invalid, never a pass', r4.verdict === 'invalid' && noPop.out.failed === 1, r4.classification.reason);
  cleanup(noPop.created);
  }

  const phone = await runTool(PERF, perfHandlers({ state: phoneState }));
  const r5 = readResult(phone.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r5) {
  check('perf-closeup: a phone profile cannot evaluate the desktop criterion',
    r5.acceptance.status === 'not-evaluated' && r5.verdict === 'not-evaluated' && phone.out.failed === 1,
    r5.verdict + ' | ' + r5.acceptance.status + ' | exit failed=' + phone.out.failed + ' | ' + r5.acceptance.reason);
  cleanup(phone.created);
  }

  const noProfile = await runTool(PERF, perfHandlers({ profile: null }));
  const r6 = readResult(noProfile.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (r6) {
  check('perf-closeup: a profile without samples is invalid, not a pass',
    r6.verdict === 'invalid' && noProfile.out.failed === 1, r6.classification.reason);
  cleanup(noProfile.created);
  }

  /* ------------------------------------------------------------- tool 2: memory-cycles */

  const MEM = require('./memory-cycles');
  check('memory-cycles: the module exports a page-test function', typeof MEM === 'function' && MEM.length === 2);

  const memHandlers = cfg => {
    const c = cfg || {};
    let inClose = false;
    let geo = c.geoStart === undefined ? 120 : c.geoStart;
    return {
      __cdp: { heapStep: c.heapStep || 0, heapStart: c.heapStart || 40 * 1048576 },
      probeState: desktopState,
      gpuInfo: gpu,
      loadFixture: loadedFixture,
      findTile: tile,
      goView: { ok: true, view: 'globe' },
      set3d: { ok: true, active: true },
      enterClose: () => { inClose = true; return { ok: true, view: 'close' }; },
      leaveClose: () => { inClose = false; return { ok: true, view: 'surface' }; },
      surfaceNow: () => ({ ok: true, active: true, triangles: inClose ? 54000 : 0, calls: inClose ? 20 : 0 }),
      pause: { ok: true, playing: false },
      rendererNow: () => {
        if (c.rendererFails) return { ok: false, error: 'renderer.info unavailable' };
        geo += c.geoStep || 0;
        return { ok: true, calls: 20, triangles: 54000, geometries: geo, textures: 8, surface: null };
      },
      heapNow: { ok: false, unavailable: 'not exposed' },
    };
  };

  const flat = await runTool(MEM, memHandlers({}));
  check('memory-cycles: a flat heap with stable geometry passes', flat.out.passed === 1 && flat.out.failed === 0, JSON.stringify(flat.out));
  const m1 = readResult(flat.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (m1) {
  check('memory-cycles: twenty recorded cycles plus two warm-ups', m1.measurements.rows.length === 20 && m1.measurements.warmup.length === 2);
  check('memory-cycles: the baseline is post-warm-up and exited',
    !!(m1.measurements.baseline && m1.measurements.baseline.retained.ok) && /exited/.test(m1.measurements.baseline.label));
  check('memory-cycles: natural and retained heap are recorded separately',
    m1.measurements.rows[0].exit.natural && m1.measurements.rows[0].exit.retained &&
    m1.measurements.rows[0].exit.natural.jsHeapUsed !== undefined && m1.measurements.rows[0].exit.retained.jsHeapUsed !== undefined);
  check('memory-cycles: renderer geometry and textures at every entry and exit',
    m1.measurements.rows.every(r => r.enter.renderer.ok && r.exit.renderer.ok && Number.isFinite(r.geometries)));
  check('memory-cycles: the M1 criteria are evaluated', m1.acceptance.criteria.length === 3 &&
    m1.acceptance.criteria.map(c => c.id).join(',') === 'M1-HEAP-GROWTH,M1-GEOMETRY-RETURN,M1-NO-MONOTONIC',
    m1.acceptance.criteria.map(c => c.id + ':' + c.status).join(','));
  check('memory-cycles: a passing run is a verdict, exit 0', m1.verdict === 'pass' && flat.out.passed === 1);
  cleanup(flat.created);
  }

  const leaky = await runTool(MEM, memHandlers({ heapStep: 400000 }));
  const m2 = readResult(leaky.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (m2) {
  check('memory-cycles: growth over 10 MB fails M1', m2.verdict === 'fail' && leaky.out.passed === 1, m2.classification.reason);
  check('memory-cycles: growth is reported against the baseline',
    m2.measurements.analysis.exitHeap.growthMiB > 10, 'growth=' + m2.measurements.analysis.exitHeap.growthMiB + ' MiB');
  cleanup(leaky.created);
  }

  const drift = await runTool(MEM, memHandlers({ geoStep: 2 }));
  const m3 = readResult(drift.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (m3) {
  check('memory-cycles: geometry drift beyond ±5 fails', m3.verdict === 'fail' && /M1-GEOMETRY-RETURN/.test(m3.classification.reason), m3.classification.reason);
  cleanup(drift.created);
  }

  const noRenderer = await runTool(MEM, memHandlers({ rendererFails: true }));
  const m4 = readResult(noRenderer.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (m4) {
  check('memory-cycles: an unreadable renderer counter is invalid, never a pass',
    m4.verdict === 'invalid' && noRenderer.out.failed === 1, m4.classification.reason);
  cleanup(noRenderer.created);
  }

  /* -------------------------------------------------------------- tool 3: transitions */

  const TR = require('./transitions');
  check('transitions: the module exports a page-test function', typeof TR === 'function' && TR.length === 2);
  check('transitions: the 3D descent window is derived from the source constant',
    TR.DESCENT_SOURCE_MS === 1150 && TR.DESCENT_WINDOW_MS === Math.round(1150 * 1.5), String(TR.DESCENT_WINDOW_MS));

  const timedFrames = (n, slowAt) => {
    const out = [];
    for (let i = 1; i < n; i++) out.push({ t: Math.round(i * 16.7 * 1000) / 1000, d: i === slowAt ? 130 : 16.7 });
    return out;
  };

  const trHandlers = cfg => {
    const c = cfg || {};
    const descent3 = {
      ok: true, mode: 'descent', frames: timedFrames(240, c.slowFrameAt || 0), intervals: [],
      spanMs: 4000, trigger: { rafMs: 400, nowMs: 408 }, initialRafOffsetMs: 8,
      viewAtTrigger: 'globe', viewSettledAt: 416.8, cameraSettledAt: null,
      completion: { requested: false, observed: false, available: false, method: 'not requested (completion is not observable for this transition)', note: 'not requested' },
      endView: 'close', frameCount: 240,
    };
    const descent2 = Object.assign({}, descent3, {
      mode: 'descent', cameraSettledAt: 1500, viewAtTrigger: 'surface',
      completion: { requested: true, observed: true, available: true, method: 'camMoving() + trans overlay', note: 'camera arrival observed' },
    });
    const climb = Object.assign({}, descent3, {
      mode: 'climb', cameraSettledAt: c.climbObservable === false ? null : 1200,
      viewAtTrigger: 'close', viewSettledAt: 416.8, endView: 'surface',
      completion: {
        requested: true, observed: c.climbObservable !== false,
        available: c.climbObservable !== false,
        method: 'camMoving() + trans overlay',
        note: c.climbObservable === false ? 'camera arrival could not be observed' : 'camera arrival observed',
      },
    });
    let descents = 0;
    return {
      probeState: c.state || desktopState,
      gpuInfo: gpu,
      loadFixture: loadedFixture,
      findTile: tile,
      goView: { ok: true, view: 'globe' },
      set3d: arg => ({ ok: true, active: !!(arg && arg.on) }),
      globeNow: { ok: true, triangles: 12048, calls: 5, active: true },
      surfaceNow: { ok: true, active: true, triangles: 54000, calls: 20, agents: 14 },
      leaveClose: { ok: true, view: 'surface' },
      transitionSampler: arg => {
        if (arg.mode === 'climb') return climb;
        descents += 1;
        return arg.observeCompletion === false ? descent3 : descent2;
      },
    };
  };

  const clean = await runTool(TR, trHandlers({}));
  check('transitions: a clean run is a pass', clean.out.passed === 1 && clean.out.failed === 0, JSON.stringify(clean.out));
  const t1 = readResult(clean.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (t1) {
  check('transitions: the three periods are separated',
    !!(t1.measurements.transitions.descent3d.windows.pre && t1.measurements.transitions.descent3d.windows.transition &&
      t1.measurements.transitions.descent3d.windows.standing));
  check('transitions: the descent window is source-derived and says so',
    t1.measurements.transitions.descent3d.completion.observed === false &&
    /source-derived/.test(t1.measurements.transitions.descent3d.completion.windowBasis) &&
    t1.measurements.transitions.descent3d.completion.windowMs === TR.DESCENT_WINDOW_MS);
  check('transitions: the trigger is recorded both rAF-relative and now-relative',
    t1.measurements.transitions.descent3d.trigger.rafMs === 400 && t1.measurements.transitions.descent3d.trigger.nowMs === 408 &&
    t1.measurements.transitions.descent3d.initialRafOffsetMs === 8);
  check('transitions: the climb is observed and carries no criterion',
    t1.measurements.transitions.climb3d.completion.observed === true && t1.measurements.transitions.climb3d.criterion === null &&
    /no M1 threshold/.test(t1.measurements.transitions.climb3d.note));
  check('transitions: the 2D descent is a control with observed completion',
    t1.measurements.transitions.descent2d.control === true && t1.measurements.transitions.descent2d.completion.observed === true);
  check('transitions: the only criterion is the descent\'s 100 ms',
    t1.acceptance.criteria.length === 1 && t1.acceptance.criteria[0].id === 'M1-DESCENT-MAX' && t1.acceptance.criteria[0].threshold === 100);
  cleanup(clean.created);
  }

  const slowDesc = await runTool(TR, trHandlers({ slowFrameAt: 30 }));
  const t2 = readResult(slowDesc.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (t2) {
  check('transitions: a 130 ms frame inside the descent fails M1', t2.verdict === 'fail' && slowDesc.out.passed === 1, t2.classification.reason);
  cleanup(slowDesc.created);
  }

  const noClimbView = await runTool(TR, trHandlers({ climbObservable: false }));
  const t3 = readResult(noClimbView.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (t3) {
  check('transitions: an unobservable climb is reported, not invented',
    t3.measurements.transitions.climb3d.completion.observed === false &&
    /could not be observed/.test(t3.measurements.transitions.climb3d.completion.note));
  cleanup(noClimbView.created);
  }

  const trHarness = await runTool(TR, Object.assign(trHandlers({}), { probeState: Object.assign({}, desktopState, { hasClimbOut: false }) }));
  const t4 = readResult(trHarness.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (t4) {
  check('transitions: a missing climbOut is a harness error', t4.verdict === 'harness-error' && trHarness.out.failed === 1, t4.classification.reason);
  cleanup(trHarness.created);
  }

  /* A page error during the run outranks everything and fails the run. */
  let livePage = null;
  const browserHandlers = trHandlers({});
  const inner = browserHandlers.transitionSampler;
  browserHandlers.transitionSampler = arg => {
    if (livePage) livePage.emit('pageerror', new Error('WebGL context lost'));
    return inner(arg);
  };
  livePage = makePage(browserHandlers);
  const beforeBrowser = resultsBefore();
  const browserOut = await TR(livePage, () => { });
  const browserCreated = [...resultsBefore()].filter(f => !beforeBrowser.has(f));
  check('transitions: a page error fails the run', browserOut.failed === 1, JSON.stringify(browserOut));
  const t5 = readResult(browserCreated[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (t5) {
  check('transitions: the browser verdict is distinguishable from a slow frame', t5.verdict === 'browser-error', t5.classification.reason);
  cleanup(browserCreated);
  }

  /* -------------------------------------------------------------- tool 4: preflight */

  const PF = require('./preflight');
  const pfHandlers = extra => Object.assign({
    probeState: desktopState,
    loadFixture: loadedFixture,
    findTile: tile,
    goView: { ok: true, view: 'globe' },
    set3d: arg => ({ ok: true, active: !!(arg && arg.on) }),
    globeNow: { ok: true, triangles: 12048, calls: 5, active: true },
    enterClose: { ok: true, view: 'close' },
    surfaceNow: { ok: true, active: true, triangles: 54000, calls: 20, agents: 14, animals: 10, hidden: 38 },
    startPlaying: { ok: true, playing: true, agents: 14 },
    pause: { ok: true, playing: false },
    leaveClose: { ok: true, view: 'surface' },
  }, extra || {});

  const pf = await runTool(PF, pfHandlers());
  const p1 = readResult(pf.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (p1) {
  check('preflight: a healthy page passes', pf.out.passed === 1 && pf.out.failed === 0, JSON.stringify(pf.out));
  check('preflight: it evaluates no criterion and still succeeds', p1.acceptance.status === 'not-evaluated' && p1.verdict === 'not-evaluated');
  check('preflight: it reports the population PERF-001 needs',
    p1.measurements.population && p1.measurements.population.agents === 14 && p1.measurements.population.hidden === 38,
    JSON.stringify(p1.measurements.population));
  cleanup(pf.created);
  }

  const pfBad = await runTool(PF, pfHandlers({ probeState: Object.assign({}, desktopState, { webgl: false }) }));
  const p2 = readResult(pfBad.results[0] || 'missing');  /* guarded: a missing result is a failed assertion, not a crash */
  if (p2) {
  check('preflight: a missing WebGL names the failing step', p2.verdict === 'harness-error' &&
    p2.measurements.steps.some(s => s.step === 'webgl' && !s.ok), p2.classification.reason);
  cleanup(pfBad.created);
  }

  /* ------------------------------------------------- TOOL-06: a result that cannot be written */

  /* A file where a directory must be: mkdir fails with ENOTDIR immediately, so the failure path is exercised for
     real rather than simulated. (A /proc path blocks in the kernel instead of failing, so it is not used.) */
  const blocker = path.join(A.RESULTS, '.write-blocker');
  A.writeJson(blocker, { blocker: true });
  const rec = A.makeRecorder();
  rec.guard('anything', true, null);
  const unwritable = A.finish({
    tool: 'self-test-write', rec, measurements: {}, startedAt: new Date().toISOString(),
    file: path.join(blocker, 'result.json'),
    acceptance: A.acceptance([A.criterion('X', 'r', 'lte', 33, 10, 'ms')]),
    noWrite: false,
  });
  try { fs.unlinkSync(blocker); } catch (e) { }
  check('finish: an unwritable result file produces no pass', unwritable.passed === 0 && unwritable.failed === 1, JSON.stringify(unwritable.result.write));
  check('finish: the write failure is named in the verdict', unwritable.result.verdict === 'invalid' && /result-file-written/.test(unwritable.result.classification.reason), unwritable.result.classification.reason);

  /* ---------------------------------------- git execution and identity (PERF-002-WIN) */

  check('git: revisions resolve through an argument array', A.gitRun(['rev-parse', '--verify', A.FROZEN_M1]).status === 0);
  const pathspec = A.gitRun(['diff', '--quiet', A.FROZEN_M1, '--', '.', ':(exclude)AI-COLLABORATION']);
  check('git: the pathspec reaches git intact, with no shell quoting', pathspec.status === 0 || pathspec.status === 1,
    'status=' + pathspec.status + ' ' + String(pathspec.stderr || '').slice(0, 240));
  check('git: an intact pathspec produces no usage or pathspec error',
    !/bad pathspec|unknown revision|not a git repository|Usage:/i.test(String(pathspec.stderr || '')));
  check('git: a nonexistent revision fails as an error, not as a difference',
    A.gitRun(['rev-parse', '--verify', 'no-such-revision-0000']).status !== 0);
  check('git: a failed command carries a status and a message for the report',
    (() => { const r = A.gitRun(['rev-parse', '--verify', 'no-such-revision-0000']); return r.ok === false && r.status !== 0 && typeof r.error === 'string'; })());

  check('diff exit: 0 is identical', A.classifyDiffExit(0).state === 'identical' && A.classifyDiffExit(0).matches === true);
  check('diff exit: 1 is a real difference', A.classifyDiffExit(1).state === 'differs' && A.classifyDiffExit(1).matches === false);
  check('diff exit: 128 is unknown, never drift', A.classifyDiffExit(128).state === 'unknown' && A.classifyDiffExit(128).matches === null);
  check('diff exit: a missing status is unknown, never drift',
    A.classifyDiffExit(null).matches === null && A.classifyDiffExit(undefined).matches === null);

  const rIdentical = A.makeRecorder(); A.productionGuard(rIdentical, { productionMatchesFrozen: true });
  check('guard: identical production is recorded as a pass',
    rIdentical.guards.length === 1 && rIdentical.guards[0].id === 'production-matches-frozen' && rIdentical.guards[0].ok === true);
  const rDiffers = A.makeRecorder(); A.productionGuard(rDiffers, { productionMatchesFrozen: false, frozenTarget: A.FROZEN_M1 });
  check('guard: a real difference is recorded as drift',
    rDiffers.guards[0].id === 'production-matches-frozen' && rDiffers.guards[0].ok === false &&
    /real difference/.test(rDiffers.guards[0].detail), rDiffers.guards[0].detail);
  const rUnknown = A.makeRecorder();
  A.productionGuard(rUnknown, { productionMatchesFrozen: null, productionDiff: { state: 'unknown', error: 'fatal: not a git repository' } });
  check('guard: a git failure is its own guard, never mistaken for drift',
    rUnknown.guards[0].id === 'production-identity-check' && rUnknown.guards[0].ok === false &&
    !/real difference/.test(rUnknown.guards[0].detail) && /not a git repository/.test(rUnknown.guards[0].detail),
    rUnknown.guards[0].detail);
  check('repoState: the identity comparison is answered, not left as a bare false',
    ['identical', 'differs'].indexOf(A.repoState().productionDiff.state) >= 0, JSON.stringify(A.repoState().productionDiff));

  /* The identity target moved to the accepted successor (BOOT-001); the acceptance criteria did not move with it. */
  check('identity: the frozen target is the accepted successor, not the original baseline',
    A.FROZEN_M1 === '2b21e91bb0c05656c61cf00b2b518e388a6a0550' &&
    A.M1_BASELINE === '2caed7592d12c417c87a0affb346bd037c8e2f56' && A.FROZEN_M1 !== A.M1_BASELINE);
  check('identity: the acceptance criteria still name the original baseline as their source',
    A.M1.source.indexOf(A.M1_BASELINE.slice(0, 8)) >= 0 && A.M1.source.indexOf(A.FROZEN_M1.slice(0, 8)) < 0, A.M1.source);
  check('identity: no acceptance threshold moved with the successor',
    A.M1.desktopStandingP99Ms === 33 && A.M1.descentMaxFrameMs === 100 && A.M1.geometryReturnTolerance === 5 &&
    A.M1.heapGrowthMiB === 10);

  /* Probe the loud path with the console captured, then restore the counter: the probe is deliberate and must not
     leave a failure behind in an otherwise green run. */
  const realLog = console.log;
  let logged = '';
  console.log = m => { logged = String(m); };
  const failBefore = fail;
  const missingResult = readResult('no-such-result.json');
  console.log = realLog;
  const counted = fail === failBefore + 1 && /FAIL result file/.test(logged);
  fail = failBefore;
  check('readResult: a missing result is an explicit failed assertion, not a crash',
    missingResult === null && counted, 'counted=' + counted + ' logged=' + JSON.stringify(logged).slice(0, 80));

  /* ---------------------------------------------------------------- summary */

  console.log('');
  console.log(pass + ' passed, ' + fail + ' failed');
  console.log('NOTE: this is a mock-page self-test. It proves the tools load, run, classify and refuse.');
  console.log('It is not a browser measurement and no frame time in it is real. CDP shapes were checked against');
  console.log('node_modules/playwright-core/types/protocol.d.ts; they were not exercised on a live browser.');
  process.exit(fail ? 1 : 0);
})();
