/* audit-tools/memory-cycles.js — PERF-002 tool 2: controlled twenty-cycle memory lifecycle measurement.
 *
 * Run through the existing page gate, unchanged:
 *   node tests/serve.js AI-COLLABORATION/reference/audit-tools/memory-cycles.js
 *
 * The question PERF-001 F-13 left open: is the heap growth across entry/exit lazy collection or retention?
 * The method is the one that document asked for — equalised start and end states, forced collection before
 * every sample, and a retained reading taken *after* GC rather than an allocation total.
 *
 *   baseline (flat surface, 3D on, paused)
 *   -> [enter the close-up: the surface builds] -> settle -> forced GC -> sample
 *   -> [leave for the flat surface: the surface is disposed] -> settle -> forced GC -> sample
 *   -> repeat.  Two warm-up cycles are discarded; twenty are recorded.
 *
 * Entering and leaving the close-up is the surface's own lifecycle (`setMode` disposes it), so this measures
 * the churn F-13 described rather than a toggle of the 3D switch.
 *
 * Two independent readings: the CDP HeapProfiler/Performance metrics (works everywhere) and
 * performance.measureUserAgentSpecificMemory() where the browser exposes it (usually only when
 * crossOriginIsolated — recorded as unavailable, never estimated).
 *
 * The 2 MiB band is a REPORTING band for this tool's own note, not an acceptance threshold; the JSON says so.
 * Exit codes (tests/runner-gate.js, unchanged): 0 measured · 1 harness/precondition error · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'memory-cycles';
const CYCLES = Math.max(1, Number(process.env.AUDIT_CYCLES) || 20);
const WARMUP = Math.max(0, Number(process.env.AUDIT_WARMUP) || 2);
const SETTLE_MS = Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 900);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';
/** Reporting band, NOT an acceptance threshold. Named so nobody can mistake it for one. */
const REPORT_BAND_MIB = 2;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const MiB = n => A.round(n / 1048576);

/** Forced-GC retained reading from the CDP metrics, plus the page's own reading where exposed. */
async function sample(page, cdp) {
  const out = { heap: null, page: null, at: new Date().toISOString() };
  try {
    await cdp.send('HeapProfiler.collectGarbage');
    const m = await cdp.send('Performance.getMetrics');
    const map = {};
    for (const x of m.metrics || []) map[x.name] = x.value;
    out.heap = {
      ok: true,
      jsHeapUsed: map.JSHeapUsedSize,
      jsHeapTotal: map.JSHeapTotalSize,
      nodes: map.Nodes,
      documents: map.Documents,
      listeners: map.JSEventListeners,
      frames: map.Frames,
      heapMiB: MiB(map.JSHeapUsedSize || 0),
    };
  } catch (e) {
    out.heap = { ok: false, error: String((e && e.message) || e) };
  }
  try {
    out.page = await page.evaluate(P.heapNow);
  } catch (e) {
    out.page = { ok: false, unavailable: String((e && e.message) || e) };
  }
  return out;
}

/** Retained growth across the recorded exits, and the diagnostics that separate a leak from laziness. */
function analyse(rows) {
  const exits = rows.map(r => r.exit && r.exit.heap).filter(h => h && h.ok);
  const entries = rows.map(r => r.enter && r.enter.heap).filter(h => h && h.ok);
  if (exits.length < 2) return { ok: false, note: 'fewer than two retained exit samples; no trend can be read' };
  const first = exits[0];
  const last = exits[exits.length - 1];
  const growth = last.jsHeapUsed - first.jsHeapUsed;
  const jumps = [];
  for (let i = 1; i < exits.length; i++) jumps.push(exits[i].jsHeapUsed - exits[i - 1].jsHeapUsed);
  const entryFirst = entries[0];
  const entryLast = entries[entries.length - 1];
  return {
    ok: true,
    samples: exits.length,
    exitHeap: {
      firstBytes: first.jsHeapUsed,
      lastBytes: last.jsHeapUsed,
      growthBytes: growth,
      growthMiB: MiB(growth),
      perCycleMiB: MiB(growth / (exits.length - 1)),
    },
    entryHeap: entryFirst && entryLast
      ? { firstMiB: MiB(entryFirst.jsHeapUsed), lastMiB: MiB(entryLast.jsHeapUsed), growthMiB: MiB(entryLast.jsHeapUsed - entryFirst.jsHeapUsed) }
      : null,
    maxCycleJumpMiB: jumps.length ? MiB(Math.max.apply(null, jumps.map(j => Math.abs(j)))) : null,
    nodes: { first: first.nodes, last: last.nodes, delta: last.nodes - first.nodes },
    listeners: { first: first.listeners, last: last.listeners, delta: last.listeners - first.listeners },
    documents: { first: first.documents, last: last.documents, delta: last.documents - first.documents },
    reportingBandMiB: REPORT_BAND_MIB,
    reading: growth >= REPORT_BAND_MIB * 1048576
      ? 'retained growth at or above the reporting band across the recorded cycles'
      : 'no retained growth at or above the reporting band across the recorded cycles',
  };
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = { fixture: FIXTURE, cycles: CYCLES, warmupCycles: WARMUP, rows: [], warmup: [] };
  const limits = [
    'The reporting band (' + REPORT_BAND_MIB + ' MiB) is this tool\'s own note; it is not an acceptance threshold and closes no gate.',
    'Forced collection is requested, not guaranteed: the trend and the node/listener/document deltas are reported beside the bytes for that reason.',
    'A flat retained heap across these cycles is evidence about these cycles at this SHA, not proof of a leak-free build.',
  ];
  let env = null;
  let perfFailure = null;
  let cdp = null;

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.page = { view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr, ua: st.ua };

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasPlanet && st.hasSetView,
        'window.__vis3d, window.__planet and setView must all be present') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement');
    if (!ready) throw new Error('preconditions not met');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 memory audit' });
    rec.precondition('fixture-loads', loaded.ok && loaded.animals > 0,
      loaded.ok ? FIXTURE + ': ' + loaded.animals + ' animal lineages' : String(loaded.error));
    measurements.fixtureState = loaded;

    const tile = await page.evaluate(P.findTile);
    rec.precondition('living-tile', tile.ok && tile.lineages >= 2,
      tile.ok ? 'tile ' + tile.k + ' carries ' + tile.lineages + ' land lineages' : String(tile.error));
    measurements.tile = tile;
    if (rec.errors.length) throw new Error('preconditions not met');

    cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send('HeapProfiler.enable');
      await cdp.send('Performance.enable');
      measurements.cdp = { ok: true };
    } catch (e) {
      measurements.cdp = { ok: false, error: String((e && e.message) || e) };
      rec.precondition('cdp-metrics', false, 'HeapProfiler/Performance metrics are required to read the retained heap');
      if (rec.errors.length) throw new Error('preconditions not met');
    }

    /* One 3D switch for the whole run, as in the page tests; each cycle is the surface's own entry and exit. */
    const globe = await page.evaluate(P.goView, { view: 'globe' });
    rec.precondition('globe-view', globe.ok && globe.view === 'globe', globe.ok ? 'view is ' + globe.view : String(globe.error));
    const on = await page.evaluate(P.set3d, { on: true });
    rec.precondition('globe-3d', on.ok && on.active === true, on.ok ? 'active' : String(on.error));
    if (rec.errors.length) throw new Error('preconditions not met');

    /* Equalise: flat surface, clock paused, 3D still on. Every exit returns here. */
    await page.evaluate(P.pause);
    await page.evaluate(P.leaveClose);
    await sleep(SETTLE_MS);
    measurements.baseline = await sample(page, cdp);

    const oneCycle = async i => {
      const entered = await page.evaluate(P.enterClose, { i: tile.i, j: tile.j });
      if (!entered || !entered.ok) throw new Error('close-up did not open on cycle ' + i + ': ' + (entered && entered.error));
      const mounted = await A.waitFor(async () => {
        const s = await page.evaluate(P.surfaceNow);
        return s.ok && s.triangles > 0 ? s : null;
      }, 15000, 250);
      if (!mounted) throw new Error('the 3D surface never reported triangles on cycle ' + i);
      await sleep(SETTLE_MS);
      const enter = await sample(page, cdp);

      await page.evaluate(P.leaveClose);
      await sleep(SETTLE_MS);
      const exited = await page.evaluate(P.surfaceNow);
      if (exited && exited.ok && exited.triangles > 0) {
        throw new Error('the surface was still drawing after leaving the close-up on cycle ' + i);
      }
      const exit = await sample(page, cdp);
      return { cycle: i, enter, exit, triangles: mounted.triangles, exited };
    };

    for (let i = 0; i < WARMUP; i++) {
      const warm = await oneCycle(-1 - i);
      measurements.warmup.push({ exitMiB: warm.exit.heap && warm.exit.heap.ok ? warm.exit.heap.heapMiB : null, triangles: warm.triangles });
    }

    for (let i = 1; i <= CYCLES; i++) {
      const row = await oneCycle(i);
      measurements.rows.push({
        cycle: row.cycle,
        triangles: row.triangles,
        enter: row.enter,
        exit: row.exit,
        enterMiB: row.enter.heap && row.enter.heap.ok ? row.enter.heap.heapMiB : null,
        exitMiB: row.exit.heap && row.exit.heap.ok ? row.exit.heap.heapMiB : null,
      });
      if (typeof log === 'function') {
        log('cycle ' + i + '/' + CYCLES + ': exit ' + (row.exit.heap ? row.exit.heap.heapMiB : '?') +
          ' MiB, enter ' + (row.enter.heap ? row.enter.heap.heapMiB : '?') + ' MiB, triangles ' + row.triangles);
      }
    }

    measurements.analysis = analyse(measurements.rows);
    if (measurements.analysis.ok && measurements.analysis.exitHeap.growthMiB >= REPORT_BAND_MIB) {
      perfFailure = 'retained heap grew ' + measurements.analysis.exitHeap.growthMiB + ' MiB across ' +
        measurements.analysis.samples + ' cycles (reporting band ' + REPORT_BAND_MIB + ' MiB)';
    } else if (measurements.analysis.ok && measurements.analysis.documents.delta > 0) {
      perfFailure = 'document count grew by ' + measurements.analysis.documents.delta + ' across the cycles';
    }
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
  } finally {
    watch.detach();
    try {
      await page.evaluate(P.pause);
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* best effort */ }
    if (cdp) await cdp.detach().catch(() => {});
  }

  const done = A.finish({ tool: TOOL, log, rec, measurements, perfFailure, env, limits, startedAt });
  return { passed: done.passed, failed: done.failed };
};

module.exports.TOOL = TOOL;
module.exports.analyse = analyse;
