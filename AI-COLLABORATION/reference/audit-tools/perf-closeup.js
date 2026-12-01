/* audit-tools/perf-closeup.js — PERF-002 tool 1: frame timing in the active close-up, 3D and 2D.
 *
 * Run through the existing page gate, unchanged:
 *   node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js
 *
 * What it measures: requestAnimationFrame intervals in the close-up for 10 s with the 3D surface mounted,
 * then the same window handed back to the flat 2D close-up as the control condition, on a committed world's
 * busiest land tile. Raw intervals travel in the result JSON; a CDP trace can be captured alongside them.
 *
 * The entry order is the one tests/v_3d_surface.js proved: globe view -> 3D on -> open the close-up. The
 * surface only mounts on a view the layer handles, so entering the close-up before 3D is enabled leaves
 * nothing to measure — that is an ordering rule, not a game behaviour.
 *
 * What it does not do: set, relax or reinterpret any acceptance threshold. The only gate used is
 * tests/v_bench.js's existing "no frame over 50 ms in any view", cited in the result file.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 measured · 1 harness/precondition error · 2 no browser.
 * A slow frame is exit 0 with verdict "perf-fail"; a broken harness is exit 1.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'perf-closeup';
const SECONDS = Math.max(1, Number(process.env.AUDIT_SECONDS) || 10);
const SETTLE_MS = Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 900);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';
const WANT_TRACE = process.env.AUDIT_TRACE === '1';

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Trace a bounded window around one sampling job. Optional: a trace failure never fails the measurement. */
async function traceAround(page, name, work) {
  let cdp = null;
  try {
    cdp = await page.context().newCDPSession(page);
    const events = [];
    const onData = e => { const v = e && e.value; if (Array.isArray(v)) for (const x of v) events.push(x); };
    cdp.on('Tracing.dataCollected', onData);
    const complete = new Promise(res => {
      cdp.once('Tracing.tracingComplete', res);
      setTimeout(res, 60000);
    });
    await cdp.send('Tracing.start', {
      categories: ['devtools.timeline', 'v8.execute', 'blink.user_timing'],
      transferMode: 'ReportEvents',
    });
    const out = await work();
    await cdp.send('Tracing.end');
    await complete;
    cdp.off('Tracing.dataCollected', onData);
    fs.mkdirSync(A.RESULTS, { recursive: true });
    const file = path.join(A.RESULTS, TOOL + '-' + name + '.trace.json');
    fs.writeFileSync(file, JSON.stringify({ traceEvents: events }));
    return { sample: out, trace: { ok: true, events: events.length, file } };
  } catch (e) {
    const fallback = await work().catch(err => ({ ok: false, error: String((err && err.message) || err) }));
    return {
      sample: fallback,
      trace: { ok: false, error: String((e && e.message) || e), note: 'optional instrumentation; the frame summary does not depend on it' },
    };
  } finally {
    if (cdp) await cdp.detach().catch(() => {});
  }
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = { fixture: FIXTURE, secondsPerMode: SECONDS, modes: {} };
  const limits = [
    'Frame intervals are rAF deltas, the same quantity the app\'s bench() reports; they include every task in the frame.',
    'The 2D mode is the control condition: a 3D/2D difference is not attributable without a profile (enable AUDIT_TRACE=1).',
  ];
  let env = null;
  let perfFailure = null;

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.page = {
      view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr,
      cores: st.cores, deviceMemory: st.mem, ua: st.ua,
    };

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasSys && st.hasPlanet,
        'window.__vis3d, window.__sys and window.__planet must all be present') &&
      rec.precondition('shared-scope', st.hasSetView, 'setView must be reachable (the page\'s classic scripts share one scope)') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement');
    if (!ready) throw new Error('preconditions not met');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 audit' });
    rec.precondition('fixture-loads', loaded.ok && loaded.animals > 0,
      loaded.ok ? FIXTURE + ': ' + loaded.animals + ' animal lineages' : String(loaded.error));
    measurements.fixtureState = loaded;

    const tile = await page.evaluate(P.findTile);
    rec.precondition('living-tile', tile.ok && tile.lineages >= 2,
      tile.ok ? 'tile ' + tile.k + ' carries ' + tile.lineages + ' land lineages' : String(tile.error));
    measurements.tile = tile;
    if (rec.errors.length) throw new Error('preconditions not met');

    /* 1. globe, then 3D, then the close-up — the entry order tests/v_3d_surface.js proved. */
    const globe = await page.evaluate(P.goView, { view: 'globe' });
    rec.precondition('globe-view', globe.ok && globe.view === 'globe', globe.ok ? 'view is ' + globe.view : String(globe.error));
    const on = await page.evaluate(P.set3d, { on: true });
    rec.precondition('globe-3d', on.ok && on.active === true, on.ok ? 'active' : String(on.error));
    const globeGeom = await A.waitFor(async () => {
      const g = await page.evaluate(P.globeNow);
      return g.ok && g.triangles > 0 ? g : null;
    }, 15000, 250);
    rec.precondition('globe-draws', !!(globeGeom && globeGeom.triangles > 0),
      globeGeom ? 'triangles ' + globeGeom.triangles + ', calls ' + globeGeom.calls : 'the globe never reported triangles');
    measurements.globe = globeGeom;
    if (rec.errors.length) throw new Error('preconditions not met');

    const opened = await page.evaluate(P.enterClose, { i: tile.i, j: tile.j });
    rec.precondition('close-up-opens', opened.ok && opened.view === 'close',
      opened.ok ? 'view is ' + opened.view : String(opened.error));
    const mounted = await A.waitFor(async () => {
      const s = await page.evaluate(P.surfaceNow);
      return s.ok && s.triangles > 0 ? s : null;
    }, 15000, 250);
    rec.precondition('surface-mounts', !!(mounted && mounted.triangles > 0),
      mounted ? 'triangles ' + mounted.triangles + ', calls ' + mounted.calls : 'the 3D surface never reported triangles');
    measurements.surfaceMounted = mounted;
    await sleep(SETTLE_MS);
    if (rec.errors.length) throw new Error('preconditions not met');

    /* 2. the 3D window. */
    const play3d = await page.evaluate(P.startPlaying);
    rec.precondition('playing-3d', play3d.ok && play3d.playing === true,
      play3d.ok ? 'playing, ' + play3d.agents + ' live agents' : String(play3d.error));
    if (rec.errors.length) throw new Error('preconditions not met');
    await sleep(SETTLE_MS);
    const job = async () => page.evaluate(P.sampler, { ms: Math.round(SECONDS * 1000) });
    const run3d = WANT_TRACE ? await traceAround(page, '3d', job) : { sample: await job(), trace: null };
    const before3d = await page.evaluate(P.surfaceNow);
    measurements.modes['3d'] = {
      summary: A.summarize((run3d.sample || {}).intervals || []),
      raw: { frames: (run3d.sample || {}).frames || 0, spanMs: A.round((run3d.sample || {}).spanMs || 0) },
      agents: play3d.agents,
      surface: before3d,
      trace: run3d.trace,
      intervals: (run3d.sample || {}).intervals || [],
    };

    /* 3. the 2D control: the same close-up with the layer handed back to 2D. */
    const off = await page.evaluate(P.set3d, { on: false });
    await sleep(600);
    rec.precondition('2d-fallback', off.ok && off.active === false, 'the 2D close-up is the control condition');
    if (rec.errors.length) throw new Error('preconditions not met');
    const play2d = await page.evaluate(P.startPlaying);
    rec.precondition('playing-2d', play2d.ok && play2d.playing === true,
      play2d.ok ? 'playing, ' + play2d.agents + ' live agents' : String(play2d.error));
    if (rec.errors.length) throw new Error('preconditions not met');
    await sleep(SETTLE_MS);
    const run2d = await job();
    const after2d = await page.evaluate(P.surfaceNow);
    measurements.modes['2d'] = {
      summary: A.summarize((run2d || {}).intervals || []),
      raw: { frames: (run2d || {}).frames || 0, spanMs: A.round((run2d || {}).spanMs || 0) },
      agents: play2d.agents,
      surface: after2d,
      trace: null,
      intervals: (run2d || {}).intervals || [],
    };

    const over = [];
    for (const mode of Object.keys(measurements.modes)) {
      const s = measurements.modes[mode] && measurements.modes[mode].summary;
      if (s && s.frames > 0 && s.overGate > 0) {
        over.push(mode + ': ' + s.overGate + ' frame(s) over ' + s.gateMs + ' ms (max ' + s.max + ' ms)');
      }
    }
    measurements.gate = {
      ms: A.FRAME_GATE_MS,
      source: 'tests/v_bench.js — "no frame over 50 ms in any view" (reused, not set here)',
    };
    if (over.length) perfFailure = over.join('; ');
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
  } finally {
    watch.detach();
    try {
      await page.evaluate(P.pause);
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* cleanup is best effort and never changes the verdict */ }
  }

  const done = A.finish({ tool: TOOL, log, rec, measurements, perfFailure, env, limits, startedAt });
  return { passed: done.passed, failed: done.failed };
};

module.exports.TOOL = TOOL;
