/* audit-tools/memory-cycles.js — PERF-002 tool 2: the twenty-cycle memory lifecycle.
 *
 *   node tests/serve.js AI-COLLABORATION/reference/audit-tools/memory-cycles.js
 *
 * Corrections applied (audit of 7d8a426 / 89619e2):
 *   TOOL-01  Acceptance is M1's own: heap growth under 10 MB, geometry return to baseline ±5, no monotonic
 *            accumulation (VISUAL-002-M1-EVIDENCE.md §5). The 2 MiB band is kept only as a reporting note.
 *   TOOL-04  A post-warm-up EXITED-STATE baseline is collected before any recorded cycle. Natural heap (read
 *            before collection) and post-GC retained heap are recorded separately. Renderer geometries and
 *            textures are recorded at every entry and every exit. The final exit is compared to the baseline
 *            and every intermediate measurement is preserved.
 *   TOOL-06  A missing or invalid required metric prevents a qualifying verdict: fewer retained samples than
 *            cycles, an unreadable renderer counter or a missing baseline is `invalid`, never `pass`.
 *
 * Method: warm up (discarded), then the surface's own entry/exit lifecycle is run CYCLES times. Each cycle
 * enters the close-up (the surface builds), settles, samples, leaves for the flat map (the surface is
 * disposed), settles, samples. Forced GC is requested before every retained reading.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 a valid verdict · 1 no verdict · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'memory-cycles';
const CYCLES = Math.max(1, Number(process.env.AUDIT_CYCLES) || 20);
const WARMUP = Math.max(0, Number(process.env.AUDIT_WARMUP) || 2);
const SETTLE_MS = process.env.AUDIT_SETTLE_MS === undefined ? 900 : Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 0);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';

const sleep = ms => new Promise(r => setTimeout(r, ms));

function metricsOf(reply) {
  const map = {};
  for (const x of (reply && reply.metrics) || []) map[x.name] = x.value;
  return {
    ok: true,
    jsHeapUsed: map.JSHeapUsedSize,
    jsHeapTotal: map.JSHeapTotalSize,
    nodes: map.Nodes,
    documents: map.Documents,
    listeners: map.JSEventListeners,
    frames: map.Frames,
    heapMiB: A.MiB(map.JSHeapUsedSize || 0),
    at: new Date().toISOString(),
  };
}

/**
 * One measurement: natural heap first (nothing collected), then forced collection and the retained reading,
 * then the renderer counters. A failure in any required part is recorded as such, never smoothed over.
 */
async function sample(page, cdp, label) {
  const out = { label, at: new Date().toISOString(), natural: null, retained: null, renderer: null, page: null };
  try {
    out.natural = metricsOf(await cdp.send('Performance.getMetrics'));
  } catch (e) {
    out.natural = { ok: false, error: String((e && e.message) || e) };
  }
  try {
    await cdp.send('HeapProfiler.collectGarbage');
    out.retained = metricsOf(await cdp.send('Performance.getMetrics'));
  } catch (e) {
    out.retained = { ok: false, error: String((e && e.message) || e) };
  }
  try {
    out.renderer = await page.evaluate(P.rendererNow);
  } catch (e) {
    out.renderer = { ok: false, error: String((e && e.message) || e) };
  }
  try {
    out.page = await page.evaluate(P.heapNow);
  } catch (e) {
    out.page = { ok: false, unavailable: String((e && e.message) || e) };
  }
  return out;
}

/** Strictly non-decreasing across the series and higher at the end than the start. */
function monotonicIncrease(xs) {
  const v = (xs || []).filter(x => Number.isFinite(x));
  if (v.length < 2) return false;
  for (let i = 1; i < v.length; i++) if (v[i] < v[i - 1]) return false;
  return v[v.length - 1] > v[0];
}

/** Retained growth against the post-warm-up baseline, plus the geometry return and the monotonic checks. */
function analyse(rows, baseline) {
  const base = baseline && baseline.retained && baseline.retained.ok ? baseline.retained : null;
  if (!base) return { ok: false, note: 'no valid post-warm-up baseline was collected' };
  const exits = rows.map(r => r.exit && r.exit.retained).filter(h => h && h.ok);
  const entries = rows.map(r => r.enter && r.entry !== undefined ? r.enter.retained : r.enter && r.enter.retained).filter(h => h && h.ok);
  if (exits.length !== rows.length) {
    return { ok: false, note: 'only ' + exits.length + ' of ' + rows.length + ' exits produced a retained heap reading' };
  }
  if (exits.length < 2) return { ok: false, note: 'fewer than two retained exit samples; no trend can be read' };

  const first = exits[0];
  const last = exits[exits.length - 1];
  const growth = last.jsHeapUsed - base.jsHeapUsed;

  const geoBase = baseline.renderer && baseline.renderer.ok ? baseline.renderer.geometries : null;
  const texBase = baseline.renderer && baseline.renderer.ok ? baseline.renderer.textures : null;
  const lastRow = rows[rows.length - 1];
  const geoLast = lastRow.exit.renderer && lastRow.exit.renderer.ok ? lastRow.exit.renderer.geometries : null;
  const texLast = lastRow.exit.renderer && lastRow.exit.renderer.ok ? lastRow.exit.renderer.textures : null;
  const geoSeries = rows.map(r => (r.exit.renderer && r.exit.renderer.ok ? r.exit.renderer.geometries : null));
  const texSeries = rows.map(r => (r.exit.renderer && r.exit.renderer.ok ? r.exit.renderer.textures : null));

  const heapSeries = exits.map(e => e.jsHeapUsed);
  const heapMonotonic = monotonicIncrease(heapSeries);
  const geoMonotonic = monotonicIncrease(geoSeries);
  const texMonotonic = monotonicIncrease(texSeries);

  return {
    ok: true,
    samples: exits.length,
    baseline: {
      retainedBytes: base.jsHeapUsed,
      retainedMiB: base.heapMiB,
      naturalBytes: baseline.natural && baseline.natural.ok ? baseline.natural.jsHeapUsed : null,
      naturalMiB: baseline.natural && baseline.natural.ok ? baseline.natural.heapMiB : null,
      geometries: geoBase,
      textures: texBase,
    },
    exitHeap: {
      firstBytes: first.jsHeapUsed,
      lastBytes: last.jsHeapUsed,
      growthBytes: growth,
      growthMiB: A.MiB(growth),
      perCycleMiB: A.MiB(growth / (exits.length - 1)),
    },
    entryHeap: entries.length
      ? { firstMiB: entries[0].heapMiB, lastMiB: entries[entries.length - 1].heapMiB, growthMiB: A.MiB(entries[entries.length - 1].jsHeapUsed - entries[0].jsHeapUsed) }
      : null,
    geometry: {
      baseline: geoBase,
      last: geoLast,
      delta: geoBase !== null && geoLast !== null ? geoLast - geoBase : null,
      series: geoSeries,
    },
    textures: {
      baseline: texBase,
      last: texLast,
      delta: texBase !== null && texLast !== null ? texLast - texBase : null,
      series: texSeries,
    },
    nodes: { first: first.nodes, last: last.nodes, delta: last.nodes - first.nodes },
    listeners: { first: first.listeners, last: last.listeners, delta: last.listeners - first.listeners },
    documents: { first: first.documents, last: last.documents, delta: last.documents - first.documents },
    monotonic: {
      heap: heapMonotonic,
      geometries: geoMonotonic,
      textures: texMonotonic,
      any: heapMonotonic || geoMonotonic || texMonotonic,
    },
    reportingBandMiB: A.REPORT_BAND_MIB,
    note: 'the reporting band is descriptive; acceptance uses the frozen M1 criteria, not this band',
  };
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = { fixture: FIXTURE, cycles: CYCLES, warmupCycles: WARMUP, rows: [], warmup: [], baseline: null };
  const limits = [
    'Forced collection is requested, not guaranteed: the trend and the node/listener/document deltas are reported beside the bytes for that reason.',
    'Geometry counts come from renderer.info.memory.geometries through __vis3d.info(); they count live GPU resources, not retained JS objects.',
    'A flat retained heap across these cycles is evidence about these cycles at this SHA, not proof of a leak-free build.',
    'The 2 MiB figure in the result is a reporting band. M1 acceptance uses heap under 10 MB and geometry ±5.',
  ];
  let env = null;
  let cdp = null;

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.profile = A.profileOf(env, st);
    measurements.page = { view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr, ua: st.ua };
    measurements.gpu = await page.evaluate(P.gpuInfo);

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasPlanet && st.hasSetView,
        'window.__vis3d, window.__planet and setView must all be present') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement');
    if (!ready) throw new Error('preconditions not met');

    const repo = A.repoState();
    rec.guard('production-matches-frozen', repo.productionMatchesFrozen === true,
      'the shipped files must equal the frozen M1 implementation (' + A.FROZEN_M1.slice(0, 8) + ') for a result to be M1 evidence');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 memory audit' });
    if (!rec.guard('fixture-loads', loaded.ok && loaded.animals > 0,
      loaded.ok ? FIXTURE + ': ' + loaded.animals + ' animal lineages' : String(loaded.error))) {
      throw new Error('no fixture');
    }
    measurements.fixtureState = loaded;

    const tile = await page.evaluate(P.findTile);
    if (!rec.guard('living-tile', tile.ok && tile.lineages >= 2,
      tile.ok ? 'tile ' + tile.k + ' carries ' + tile.lineages + ' land lineages' : String(tile.error))) {
      throw new Error('no tile');
    }
    measurements.tile = tile;

    cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send('HeapProfiler.enable', {});
      await cdp.send('Performance.enable', {});
      measurements.cdp = { ok: true };
    } catch (e) {
      measurements.cdp = { ok: false, error: String((e && e.message) || e) };
      rec.guard('cdp-metrics', false, 'HeapProfiler/Performance metrics are required to read the retained heap');
      throw new Error('no CDP metrics');
    }

    /* One 3D switch for the whole run; each cycle is the surface's own entry and exit. */
    const globe = await page.evaluate(P.goView, { view: 'globe' });
    rec.precondition('globe-view', globe.ok && globe.view === 'globe', globe.ok ? 'view is ' + globe.view : String(globe.error));
    const on = await page.evaluate(P.set3d, { on: true });
    rec.precondition('globe-3d', on.ok && on.active === true, on.ok ? 'active' : String(on.error));
    if (rec.errors.length) throw new Error('preconditions not met');

    await page.evaluate(P.pause);
    await page.evaluate(P.leaveClose);
    await sleep(SETTLE_MS);

    const oneCycle = async i => {
      const entered = await page.evaluate(P.enterClose, { i: tile.i, j: tile.j });
      if (!entered || !entered.ok) throw new Error('close-up did not open on cycle ' + i + ': ' + (entered && entered.error));
      const mounted = await A.waitFor(async () => {
        const s = await page.evaluate(P.surfaceNow);
        return s.ok && s.triangles > 0 ? s : null;
      }, 15000, 250);
      if (!mounted) throw new Error('the 3D surface never reported triangles on cycle ' + i);
      await sleep(SETTLE_MS);
      const enter = await sample(page, cdp, 'enter ' + i);

      await page.evaluate(P.leaveClose);
      await sleep(SETTLE_MS);
      const exited = await page.evaluate(P.surfaceNow);
      if (exited && exited.ok && exited.triangles > 0) {
        throw new Error('the surface was still drawing after leaving the close-up on cycle ' + i);
      }
      const exit = await sample(page, cdp, 'exit ' + i);
      return { cycle: i, enter, exit, triangles: mounted.triangles, exited };
    };

    for (let i = 0; i < WARMUP; i++) {
      const warm = await oneCycle(-1 - i);
      measurements.warmup.push({
        cycle: warm.cycle,
        retainedMiB: warm.exit.retained && warm.exit.retained.ok ? warm.exit.retained.heapMiB : null,
        geometries: warm.exit.renderer && warm.exit.renderer.ok ? warm.exit.renderer.geometries : null,
        triangles: warm.triangles,
      });
    }

    /* TOOL-04: the baseline is taken AFTER the warm-up, in the exited state, before any recorded cycle. */
    await page.evaluate(P.pause);
    await page.evaluate(P.leaveClose);
    await sleep(SETTLE_MS);
    measurements.baseline = await sample(page, cdp, 'baseline (post-warm-up, exited)');
    rec.guard('baseline-collected', !!(measurements.baseline.retained && measurements.baseline.retained.ok),
      'a post-warm-up exited-state retained-heap baseline is required');
    rec.guard('baseline-renderer', !!(measurements.baseline.renderer && measurements.baseline.renderer.ok),
      'renderer geometry/texture counts are required for the ±5 return criterion');

    for (let i = 1; i <= CYCLES; i++) {
      const row = await oneCycle(i);
      measurements.rows.push({
        cycle: row.cycle,
        triangles: row.triangles,
        enter: row.enter,
        exit: row.exit,
        enterMiB: row.enter.retained && row.enter.retained.ok ? row.enter.retained.heapMiB : null,
        exitMiB: row.exit.retained && row.exit.retained.ok ? row.exit.retained.heapMiB : null,
        naturalExitMiB: row.exit.natural && row.exit.natural.ok ? row.exit.natural.heapMiB : null,
        geometries: row.exit.renderer && row.exit.renderer.ok ? row.exit.renderer.geometries : null,
        textures: row.exit.renderer && row.exit.renderer.ok ? row.exit.renderer.textures : null,
      });
      if (typeof log === 'function') {
        log('cycle ' + i + '/' + CYCLES + ': exit ' + (row.exit.retained ? row.exit.retained.heapMiB : '?') +
          ' MiB retained, ' + (row.exit.renderer && row.exit.renderer.ok ? row.exit.renderer.geometries : '?') +
          ' geometries, triangles ' + row.triangles);
      }
    }

    measurements.analysis = analyse(measurements.rows, measurements.baseline);
    const an = measurements.analysis;

    if (!an.ok) {
      rec.guard('analysis', false, an.note);
    } else {
      const growthMiB = an.exitHeap.growthMiB;
      const geoDelta = an.geometry.delta;
      rec.guard('retained-samples', an.samples === CYCLES, an.samples + ' retained exit samples for ' + CYCLES + ' cycles');
      rec.guard('geometry-readings', Number.isFinite(geoDelta), 'geometry counts must be readable at baseline and final exit');

      const heapCrit = A.criterion('M1-HEAP-GROWTH', 'heap growth under 10 MB', 'lt',
        A.M1.heapGrowthMiB, growthMiB, 'MiB',
        { basis: 'final exit retained heap minus the post-warm-up exited baseline', note: 'a negative growth is a decrease and passes' });
      const geoCrit = A.criterion('M1-GEOMETRY-RETURN', 'geometry returns to baseline ±5', 'abs-delta-lte',
        A.M1.geometryReturnTolerance, Number.isFinite(geoDelta) ? geoDelta : null, 'geometries',
        { basis: 'renderer.info.memory.geometries at final exit minus baseline' });
      const monoCrit = A.criterion('M1-NO-MONOTONIC', 'no monotonic resource accumulation', 'eq', 0,
        an.monotonic.any ? 1 : 0, 'boolean',
        { basis: 'strictly non-decreasing heap or geometry series across the recorded exits', note: an.monotonic.any ? null : 'no series rose monotonically' });

      measurements.criteria = [heapCrit, geoCrit, monoCrit];
      const acc = A.acceptance([heapCrit, geoCrit, monoCrit], { scope: 'memory lifecycle' });
      const done = A.finish({
        tool: TOOL, log, rec, measurements, env, limits, startedAt,
        acceptance: acc,
        reporting: {
          growthMiB: growthMiB,
          reportingBandMiB: A.REPORT_BAND_MIB,
          overBand: growthMiB >= A.REPORT_BAND_MIB,
          note: 'the band is descriptive only; acceptance is the M1 criteria above',
        },
      });
      return { passed: done.passed, failed: done.failed };
    }

    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: A.acceptance([], { reason: 'the analysis could not be completed: ' + (an.note || 'unknown') }),
    });
    return { passed: done.passed, failed: done.failed };
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: A.acceptance([], { reason: 'the run stopped before a criterion could be evaluated' }),
    });
    return { passed: done.passed, failed: done.failed };
  } finally {
    if (cdp) await cdp.detach().catch(() => { });
    watch.detach();
    try {
      await page.evaluate(P.pause);
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* best effort */ }
  }
};

module.exports.TOOL = TOOL;
module.exports.analyse = analyse;
module.exports.monotonicIncrease = monotonicIncrease;
