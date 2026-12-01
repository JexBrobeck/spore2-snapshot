/* audit-tools/self-test.js — proves the audit tools load, run and emit the schema, without a browser.
 *
 *   node AI-COLLABORATION/reference/audit-tools/self-test.js
 *
 * This is NOT a browser test and must never be reported as one. It replaces `page` with a mock that answers
 * each evaluate() call by function name, so the whole control flow of every tool executes in Node: the
 * preconditions, the measurement loop, the analysis and the result file. What it catches is exactly the class
 * of failure that made external harnesses unreproducible — a module that will not load, a handler that is
 * never defined, a result that does not match the schema, a verdict that cannot be produced.
 *
 * It also exercises the verdict rules directly, because those are the contract that separates a browser
 * failure from a performance failure, and a tool whose classifier is untested is the one that reports the
 * wrong kind of bad news.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

let pass = 0;
let fail = 0;
const check = (name, ok, detail) => {
  ok ? pass++ : fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail === undefined ? '' : ' — ' + detail));
};

/** A fake Chrome DevTools session: records calls and returns plausible heap metrics. */
function makeCdp(cfg) {
  const c = cfg || {};
  let heap = c.heapStart || 40 * 1048576;
  const calls = [];
  return {
    calls,
    async send(method) {
      calls.push(method);
      if (method === 'Performance.getMetrics') {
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
      }
      if (method === 'HeapProfiler.collectGarbage') heap += c.heapStep || 0;
      return {};
    },
    on() {},
    once() {},
    off() {},
    async detach() {},
  };
}

/** A fake page: evaluate() dispatches on the evaluated function's name and never runs its body. */
function makePage(handlers) {
  const listeners = {};
  return {
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    off(ev, fn) { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
    emit(ev, arg) { for (const f of listeners[ev] || []) f(arg); },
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
}

const resultsBefore = () => {
  try { return new Set(fs.readdirSync(A.RESULTS)); } catch (e) { return new Set(); }
};

async function runTool(mod, handlers) {
  const page = makePage(handlers);
  const lines = [];
  const before = resultsBefore();
  const out = await mod(page, l => lines.push(String(l)));
  const after = resultsBefore();
  const created = [...after].filter(f => !before.has(f));
  return { out, lines, page, created };
}

function readResult(file) {
  return JSON.parse(fs.readFileSync(path.join(A.RESULTS, file), 'utf8'));
}

function cleanup(created) {
  for (const f of created) {
    try { fs.unlinkSync(path.join(A.RESULTS, f)); } catch (e) { }
  }
}

const baseState = {
  hasVis3d: true, hasSys: true, hasPlanet: true, hasSetView: true, hasClimbOut: true,
  hasProbeAt: true, webgl: true, view: 'surface', playing: false, vis3dActive: false,
  using3d: false, viewport: [400, 850], dpr: 2, ua: 'self-test', cores: 8, mem: 8,
  surfaceInfo: null, surfaceDebug: null,
};
const loadedFixture = { ok: true, animals: 6, plants: 4, fungi: 2, land: 6, year: 12, W: 128, H: 64, N: 8192, settlements: 2 };
const tile = { ok: true, k: 4021, i: 53, j: 31, lineages: 6 };
const frames = n => { const a = []; for (let i = 0; i < n; i++) a.push(16.7 + (i % 3) * 0.4); return a; };

/* ---------------------------------------------------------------- pure rules */

check('classify: nothing wrong is ok', A.classify([], null).verdict === 'ok');
check('classify: a slow frame is a performance verdict', A.classify([], 'p99 61 ms').verdict === 'perf-fail');
check('classify: a failed precondition is a harness error', A.classify([{ phase: 'precondition', code: 'E_PRECONDITION', message: 'x' }], null).verdict === 'harness-error');
check('classify: a page error outranks performance', A.classify([{ phase: 'browser', code: 'E_PAGE_ERROR', message: 'y' }], 'slow').verdict === 'browser-error');

const s1 = A.summarize([10, 20, 30, 40, 100]);
check('summarize: percentiles use the app bench definition', s1.median === 30 && s1.max === 100, JSON.stringify(s1));
check('summarize: overGate counts frames over 50 ms', s1.overGate === 1, 'overGate=' + s1.overGate);
check('summarize: empty input is frames 0', A.summarize([]).frames === 0);

const T = require('./transitions');
const split = T.splitAt([10, 10, 10, 10], 25);
check('splitAt: splits by cumulative time, not by index', split.pre.length === 2 && split.post.length === 2, JSON.stringify(split));

/* ---------------------------------------------------------------- tool 1: perf-closeup */

const perfHandlers = slow => ({
  probeState: baseState,
  loadFixture: loadedFixture,
  findTile: tile,
  goView: { ok: true, view: 'globe' },
  set3d: arg => ({ ok: true, active: !!(arg && arg.on), using3d: !!(arg && arg.on), surfaceInfo: { triangles: arg && arg.on ? 54000 : 0 } }),
  globeNow: { ok: true, triangles: 12048, calls: 5, active: true },
  enterClose: { ok: true, view: 'close', hasPatch: true },
  surfaceNow: { ok: true, active: true, triangles: 54000, calls: 20 },
  startPlaying: { ok: true, playing: true, agents: 14 },
  sampler: { ok: true, intervals: frames(600).map(x => (slow ? x + 40 : x)), frames: 601, spanMs: 10000 },
  leaveClose: { ok: true, view: 'surface' },
  pause: { ok: true, playing: false },
  heapNow: { ok: false, unavailable: 'not exposed' },
});

const PERF = require('./perf-closeup');

(async () => {
  check('perf-closeup: the module exports a page-test function', typeof PERF === 'function' && PERF.length === 2);

  const happy = await runTool(PERF, perfHandlers(false));
  check('perf-closeup: a clean run is a pass', happy.out.passed === 1 && happy.out.failed === 0, JSON.stringify(happy.out));
  check('perf-closeup: it wrote exactly one result file', happy.created.length === 1, happy.created.join(','));
  const r1 = readResult(happy.created[0] || 'missing');
  check('perf-closeup: schema and tool identity', r1.schema === A.SCHEMA && r1.tool === 'perf-closeup');
  check('perf-closeup: verdict is ok on fast frames', r1.verdict === 'ok', r1.verdict + ' / ' + r1.classification.reason);
  check('perf-closeup: both modes measured with raw intervals', !!(r1.measurements.modes['3d'] && r1.measurements.modes['2d']) &&
    r1.measurements.modes['3d'].intervals.length > 0 && r1.measurements.modes['2d'].intervals.length > 0);
  check('perf-closeup: the gate is cited, not invented', r1.measurements.gate && r1.measurements.gate.ms === 50 &&
    /v_bench/.test(r1.measurements.gate.source));
  check('perf-closeup: the result names its SHA', typeof r1.repo.sha === 'string' && r1.repo.sha.length >= 7, r1.repo.sha);
  cleanup(happy.created);

  const slowRun = await runTool(PERF, perfHandlers(true));
  check('perf-closeup: slow frames still exit 0 (a result, not a tool failure)', slowRun.out.passed === 1 && slowRun.out.failed === 0);
  const r2 = readResult(slowRun.created[0] || 'missing');
  check('perf-closeup: slow frames are a perf-fail verdict', r2.verdict === 'perf-fail', r2.classification.reason);
  cleanup(slowRun.created);

  const noGl = await runTool(PERF, Object.assign(perfHandlers(false), { probeState: Object.assign({}, baseState, { webgl: false }) }));
  check('perf-closeup: no WebGL is a harness error, not a slow frame', noGl.out.failed === 1);
  const r3 = readResult(noGl.created[0] || 'missing');
  check('perf-closeup: the harness verdict says so', r3.verdict === 'harness-error' && r3.classification.kind === 'precondition', r3.classification.reason);
  cleanup(noGl.created);

  const no3d = await runTool(PERF, Object.assign(perfHandlers(false), { probeState: Object.assign({}, baseState, { hasVis3d: false }) }));
  const r4 = readResult(no3d.created[0] || 'missing');
  check('perf-closeup: a missing __vis3d is a harness error', r4.verdict === 'harness-error', r4.classification.reason);
  cleanup(no3d.created);

  /* ------------------------------------------------------------- tool 2: memory-cycles */

  const MEM = require('./memory-cycles');
  check('memory-cycles: the module exports a page-test function', typeof MEM === 'function' && MEM.length === 2);

  const memHandlers = heapStep => {
    let inClose = false;
    return {
      __cdp: { heapStep, heapStart: 40 * 1048576 },
      probeState: baseState,
      loadFixture: loadedFixture,
      findTile: tile,
      goView: { ok: true, view: 'globe' },
      set3d: { ok: true, active: true, using3d: true },
      enterClose: () => { inClose = true; return { ok: true, view: 'close' }; },
      leaveClose: () => { inClose = false; return { ok: true, view: 'surface' }; },
      surfaceNow: () => ({ ok: true, active: true, triangles: inClose ? 54000 : 0, calls: inClose ? 20 : 0 }),
      pause: { ok: true, playing: false },
      heapNow: { ok: false, unavailable: 'not exposed' },
    };
  };

  const flat = await runTool(MEM, memHandlers(0));
  check('memory-cycles: a flat heap is a pass', flat.out.passed === 1 && flat.out.failed === 0, JSON.stringify(flat.out));
  const m1 = readResult(flat.created[0] || 'missing');
  check('memory-cycles: it records the configured cycle count', m1.measurements.rows.length === 20, 'rows=' + m1.measurements.rows.length);
  check('memory-cycles: it separates warm-up from recorded cycles', Array.isArray(m1.measurements.warmup) && m1.measurements.warmup.length === 2);
  check('memory-cycles: verdict is ok with no retained growth', m1.verdict === 'ok', m1.classification.reason);
  check('memory-cycles: the analysis reports the band it did not exceed', m1.measurements.analysis && m1.measurements.analysis.reportingBandMiB === 2);
  cleanup(flat.created);

  const leaky = await runTool(MEM, memHandlers(400000));
  const m2 = readResult(leaky.created[0] || 'missing');
  check('memory-cycles: growth above the band is a perf-fail', m2.verdict === 'perf-fail', m2.classification.reason);
  check('memory-cycles: growth is reported in MiB', m2.measurements.analysis.exitHeap.growthMiB >= 2, 'growth=' + m2.measurements.analysis.exitHeap.growthMiB + ' MiB');
  check('memory-cycles: a perf-fail still exits 0', leaky.out.passed === 1 && leaky.out.failed === 0);
  cleanup(leaky.created);

  /* -------------------------------------------------------------- tool 3: transitions */

  const TR = require('./transitions');
  check('transitions: the module exports a page-test function', typeof TR === 'function' && TR.length === 2);

  const trHandlers = extra => Object.assign({
    probeState: baseState,
    loadFixture: loadedFixture,
    findTile: tile,
    goView: { ok: true, view: 'globe' },
    set3d: { ok: true, active: true, using3d: true },
    globeNow: { ok: true, triangles: 12048, calls: 5, active: true },
    surfaceNow: { ok: true, active: true, triangles: 54000, calls: 20 },
    transitionSampler: arg => ({
      ok: true,
      intervals: Array.from({ length: 60 }, (_, i) => (i === 30 && arg.mode === 'descent' ? 22.5 : 16.7)),
      spanMs: 4000,
      triggerMs: 400,
      settleMs: 1560,
      viewAtTrigger: arg.mode === 'climb' ? 'close' : 'globe',
      endView: arg.mode === 'climb' ? 'surface' : 'close',
      frames: 61,
    }),
    leaveClose: { ok: true, view: 'surface' },
  }, extra || {});

  const trans = await runTool(TR, trHandlers());
  check('transitions: a clean run is a pass', trans.out.passed === 1 && trans.out.failed === 0, JSON.stringify(trans.out));
  const t1 = readResult(trans.created[0] || 'missing');
  check('transitions: both transitions were measured', !!(t1.measurements.transitions.descent && t1.measurements.transitions.climb));
  check('transitions: the trigger split is recorded', t1.measurements.transitions.descent.beforeTrigger.frames > 0 &&
    t1.measurements.transitions.descent.afterTrigger.frames > 0, JSON.stringify({
      pre: t1.measurements.transitions.descent.beforeTrigger.frames,
      post: t1.measurements.transitions.descent.afterTrigger.frames,
    }));
  check('transitions: the transition duration is derived from arrival', t1.measurements.transitions.descent.transitionMs === 1160,
    'transitionMs=' + t1.measurements.transitions.descent.transitionMs);
  check('transitions: verdict is ok under the gate', t1.verdict === 'ok', t1.classification.reason);
  cleanup(trans.created);

  const transHarness = await runTool(TR, trHandlers({ probeState: Object.assign({}, baseState, { hasClimbOut: false }) }));
  const t2 = readResult(transHarness.created[0] || 'missing');
  check('transitions: a missing climbOut is a harness error', t2.verdict === 'harness-error' && transHarness.out.failed === 1, t2.classification.reason);
  cleanup(transHarness.created);

  /* A page error raised during the run must outrank everything else and fail the run. */
  let livePage = null;
  const browserHandlers = trHandlers({
    set3d: () => {
      if (livePage) livePage.emit('pageerror', new Error('WebGL context lost'));
      return { ok: true, active: true, using3d: true };
    },
  });
  livePage = makePage(browserHandlers);
  const beforeBrowser = resultsBefore();
  const browserOut = await TR(livePage, () => { });
  const browserCreated = [...resultsBefore()].filter(f => !beforeBrowser.has(f));
  check('transitions: a page error during the run fails the run', browserOut.failed === 1, JSON.stringify(browserOut));
  const t3 = readResult(browserCreated[0] || 'missing');
  check('transitions: the browser verdict is distinguishable from a slow frame', t3.verdict === 'browser-error', t3.classification.reason);
  cleanup(browserCreated);

  /* -------------------------------------------------------------- tool 4: preflight */

  const PF = require('./preflight');
  check('preflight: the module exports a page-test function', typeof PF === 'function' && PF.length === 2);

  const pfHandlers = extra => Object.assign({
    probeState: baseState,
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
  check('preflight: a healthy page passes every precondition', pf.out.passed === 1 && pf.out.failed === 0, JSON.stringify(pf.out));
  const p1 = readResult(pf.created[0] || 'missing');
  check('preflight: it reports the population PERF-001 needs', p1.measurements.population &&
    p1.measurements.population.agents === 14 && p1.measurements.population.rendered === 10 && p1.measurements.population.hidden === 38,
    JSON.stringify(p1.measurements.population));
  check('preflight: it measures no frame time', !p1.measurements.modes && !p1.measurements.transitions);
  cleanup(pf.created);

  const pfBad = await runTool(PF, pfHandlers({ probeState: Object.assign({}, baseState, { webgl: false }) }));
  const p2 = readResult(pfBad.created[0] || 'missing');
  check('preflight: a missing WebGL names the failing step', p2.verdict === 'harness-error' &&
    p2.measurements.steps.some(s => s.step === 'webgl' && !s.ok), p2.classification.reason);
  cleanup(pfBad.created);

  /* ---------------------------------------------------------------- summary */

  console.log('');
  console.log(pass + ' passed, ' + fail + ' failed');
  console.log('NOTE: this is a mock-page self-test. It proves the tools load, run and emit the schema.');
  console.log('It is not a browser measurement and no frame time in it is real.');
  process.exit(fail ? 1 : 0);
})();
