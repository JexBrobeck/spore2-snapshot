/* audit-tools/perf-closeup.js — PERF-002 tool 1: standing frame time in the close-up, 3D and 2D.
 *
 *   W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js
 *
 * Corrections applied (audit of 7d8a426 / 89619e2):
 *   TOOL-01  The criterion is M1's desktop standing p99 ≤ 33 ms, quoted from VISUAL-002-M1-EVIDENCE.md §5.
 *            v_bench's 50 ms gate is recorded as a REPORTING classification and never as acceptance.
 *   TOOL-02  Each mode is wrapped in its own CDP CPU profile; the raw .cpuprofile is preserved and the
 *            profile is reduced to function self-times plus named buckets (Patch.step, drawPatch, patchCard,
 *            reliefKey, render submission). Separate 2D and 3D profiles, separate traces.
 *   TOOL-03  Each mode restores the same fixture, tile, view, playback and speed independently, and the patch
 *            population, food, selected agent, playing state, speed and patch time are recorded immediately
 *            before and after every sample, with GPU renderer, tier, viewport and DPR. Desktop means an
 *            unthrottled desktop viewport; a throttled or narrow run is supplementary and cannot evaluate the
 *            desktop criterion.
 *   TOOL-06  No success classification for an empty sample, a null population, a missing profile artifact or
 *            a result file that could not be written and read back. Artifacts carry unique names.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 a valid verdict · 1 no verdict · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');
const Prof = require('./lib/profile');

const TOOL = 'perf-closeup';
const SECONDS = Math.max(1, Number(process.env.AUDIT_SECONDS) || 10);
const SETTLE_MS = process.env.AUDIT_SETTLE_MS === undefined ? 900 : Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 0);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';
const WANT_TRACE = process.env.AUDIT_TRACE === '1';
const WANT_PROFILE = process.env.AUDIT_PROFILE !== '0';
const MIN_FRAMES = Math.max(30, Number(process.env.AUDIT_MIN_FRAMES) || 120);
const MIN_SPAN_RATIO = 0.8;

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Trace one bounded window. CDP schema: Tracing.start{traceConfig{includedCategories}, transferMode}. */
async function traceAround(page, tag, work) {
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
      traceConfig: { includedCategories: ['devtools.timeline', 'v8.execute', 'blink.user_timing'] },
      transferMode: 'ReportEvents',
    });
    const out = await work();
    await cdp.send('Tracing.end', {});
    await complete;
    cdp.off('Tracing.dataCollected', onData);
    const file = A.uniquePath(TOOL, '.trace.json', 'trace-' + tag);
    const written = A.writeJson(file, { tool: TOOL, tag, traceEvents: events });
    return { ok: written.ok, events: events.length, file: written.ok ? file : null, error: written.ok ? null : written.error, sample: out };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), file: null, sample: null };
  } finally {
    if (cdp) await cdp.detach().catch(() => { });
  }
}

/** Put the page back into the same starting conditions for one mode, and say what it actually is. */
async function restoreState(page, opts) {
  const { text, tile, mode, rec } = opts;
  await page.evaluate(P.pause);
  await page.evaluate(P.leaveClose);
  await page.evaluate(P.goView, { view: 'globe' });
  const on = await page.evaluate(P.set3d, { on: mode === '3d' });
  if (!on.ok || on.active !== (mode === '3d')) {
    rec.guard('mode-set', false, mode + ': 3D is ' + JSON.stringify(on.active) + ' — ' + (on.error || ''));
    return { ok: false };
  }
  const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 ' + mode });
  if (!loaded.ok) {
    rec.guard('mode-fixture', false, mode + ': ' + String(loaded.error));
    return { ok: false };
  }
  const opened = await page.evaluate(P.enterClose, { i: tile.i, j: tile.j });
  if (!opened.ok || opened.view !== 'close') {
    rec.guard('mode-close-up', false, mode + ': ' + String(opened.error || opened.view));
    return { ok: false };
  }
  if (mode === '3d') {
    const mounted = await A.waitFor(async () => {
      const s = await page.evaluate(P.surfaceNow);
      return s.ok && s.triangles > 0 ? s : null;
    }, 15000, 250);
    if (!mounted) {
      rec.guard('mode-surface-mounts', false, mode + ': the 3D surface never reported triangles');
      return { ok: false };
    }
  }
  await page.evaluate(P.setSpeed, { speed: 1 });
  const play = await page.evaluate(P.startPlaying, { speed: 1 });
  if (!play.ok || play.playing !== true) {
    rec.guard('mode-playing', false, mode + ': ' + String(play.error || 'not playing'));
    return { ok: false };
  }
  await sleep(SETTLE_MS);
  return { ok: true, begin: await page.evaluate(P.stateNow) };
}

/** Differences that would make a 2D/3D comparison non-equivalent. */
function equivalence(before, after, mode) {
  const keys = ['population', 'alive', 'food', 'lineages', 'playing', 'speed', 'view'];
  const deltas = {};
  for (const k of keys) {
    const b = before ? before[k] : null;
    const a = after ? after[k] : null;
    deltas[k] = { before: b, after: a, changed: b !== a };
  }
  const selectedBefore = before && before.selected ? before.selected.id : null;
  const selectedAfter = after && after.selected ? after.selected.id : null;
  return {
    mode,
    conditions: { fixture: FIXTURE, tile: null },
    before, after, deltas,
    selected: { before: selectedBefore, after: selectedAfter, changed: selectedBefore !== selectedAfter },
    patchTime: { before: before ? before.patchTime : null, after: after ? after.patchTime : null },
    equivalent: !deltas.playing.changed && !deltas.speed.changed && !deltas.view.changed,
  };
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = {
    fixture: FIXTURE, seconds: SECONDS, minFrames: MIN_FRAMES,
    modes: {}, profiles: {}, traces: {}, equivalence: {}, recovery: [], gpu: null, profile: null,
  };
  const limits = [
    'Interval summaries include every task in the frame; only the CPU profile attributes cost to functions.',
    'The 2D close-up is the control condition. M1 sets no 2D frame criterion, so its measurement is reported and not accepted.',
    'A profile that never shows a required bucket means the run cannot attribute it — not that it cost nothing.',
    'Throttled or narrow runs are supplementary: the desktop criterion is only evaluated on an unthrottled desktop viewport.',
  ];
  let env = null;

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.profile = A.profileOf(env, st);
    measurements.page = {
      view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr,
      cores: st.cores, deviceMemory: st.mem, ua: st.ua,
      hasCam: st.hasCam, hasCamMoving: st.hasCamMoving,
    };
    measurements.gpu = await page.evaluate(P.gpuInfo);

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasSys && st.hasPlanet,
        'window.__vis3d, window.__sys and window.__planet must all be present') &&
      rec.precondition('shared-scope', st.hasSetView, 'setView must be reachable (the page\'s classic scripts share one scope)') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement');
    if (!ready) throw new Error('preconditions not met');

    const repo = A.repoState();
    rec.guard('production-matches-frozen', repo.productionMatchesFrozen === true,
      'the shipped files must equal the frozen M1 implementation (' + A.FROZEN_M1.slice(0, 8) + ') for a result to be M1 evidence');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 audit' });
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

    for (const mode of ['3d', '2d']) {
      const guardsBefore = rec.guards.length;
      const restored = await restoreState(page, { text, tile, mode, rec });
      if (!restored.ok) continue;

      const before = restored.begin;
      if (!before || before.population === null) {
        rec.guard('population-' + mode, false, mode + ': __patch reported no population, so the run cannot be attributed');
        continue;
      }

      let prof = null;
      let cdp = null;
      if (WANT_PROFILE) {
        try {
          cdp = await page.context().newCDPSession(page);
          const h = await Prof.start(cdp, { interval: 100 });
          measurements.profiles[mode] = { started: true, intervalMicros: h.interval };
        } catch (e) {
          cdp = null;
          measurements.profiles[mode] = { started: false, error: String((e && e.message) || e) };
          rec.guard('profile-' + mode, false, mode + ': CPU profiling could not start — ' + String((e && e.message) || e));
        }
      }

      const job = async () => page.evaluate(P.sampler, { ms: Math.round(SECONDS * 1000) });
      let run = null;
      if (WANT_TRACE) {
        const traced = await traceAround(page, mode, job);
        measurements.traces[mode] = { ok: traced.ok, events: traced.events, file: traced.file, error: traced.error };
        run = traced.sample;
      } else {
        run = await job();
      }

      if (cdp) {
        prof = await Prof.stop(cdp, { tool: TOOL, mode, implementationHead: repo.implementationHead, interval: measurements.profiles[mode].intervalMicros });
        measurements.profiles[mode] = Object.assign(measurements.profiles[mode] || {}, {
          ok: prof.ok, file: prof.file, bytes: prof.bytes || null, samples: prof.samples || null,
          nodes: prof.nodes || null, durationMs: prof.durationMs || null,
          attribution: prof.attribution || null, error: prof.error || null,
        });
        await cdp.detach().catch(() => { });
      }

      const after = await page.evaluate(P.stateNow);
      measurements.equivalence[mode] = equivalence(before, after, mode);

      const intervals = (run && run.intervals) || [];
      const summary = A.summarize(intervals);
      const frames = (run && run.frameCount) || intervals.length;
      const span = (run && run.spanMs) || 0;

      measurements.modes[mode] = {
        summary,
        reporting: A.reporting(summary),
        frames,
        spanMs: span,
        initialRafOffsetMs: run ? run.initialRafOffsetMs : null,
        agents: before.population,
        alive: before.alive,
        selected: before.selected,
        stateBefore: before,
        stateAfter: after,
        intervals,
        trace: measurements.traces[mode] || null,
        profile: measurements.profiles[mode] || null,
        criterionApplies: mode === '3d' && measurements.profile.criterionApplies,
      };

      rec.guard('frames-' + mode, summary.frames >= MIN_FRAMES,
        mode + ': ' + summary.frames + ' frames, at least ' + MIN_FRAMES + ' are required');
      rec.guard('span-' + mode, span >= SECONDS * 1000 * MIN_SPAN_RATIO,
        mode + ': sampled ' + span + ' ms of a requested ' + SECONDS * 1000 + ' ms');
      rec.guard('population-' + mode, before.population !== null && before.population > 0,
        mode + ': population ' + before.population);
      if (WANT_PROFILE) {
        rec.guard('profile-artifact-' + mode, !!(prof && prof.ok && prof.file),
          mode + ': the CPU profile artifact ' + (prof && prof.file ? prof.file : 'was not written'));
        rec.guard('profile-attribution-' + mode, !!(prof && prof.attribution && prof.attribution.ok),
          mode + ': ' + ((prof && prof.attribution && prof.attribution.reason) || 'the profile could not be attributed'));
      }

      /* TOOL-06: a sample that failed must not be followed by measuring an advanced patch as though it were the same
         one. The patch has run for the whole window, so its state is recorded as it stands, then the fixture and the
         tile are restored from scratch before anything else happens in this mode. No retry is performed; the record
         exists so that a retry could not silently measure a different patch. */
      const failedGuards = rec.guards.slice(guardsBefore).filter(g => !g.ok);
      if (failedGuards.length) {
        const recStub = { guard() { return true; }, precondition() { return true; }, harness() { }, browser() { } };
        const recovery = await restoreState(page, { text, tile, mode, rec: recStub });
        measurements.recovery.push({
          mode,
          reason: failedGuards.map(g => g.id + (g.detail ? ' — ' + g.detail : '')).join('; '),
          patchAtFailure: after ? { patchTime: after.patchTime, population: after.population, food: after.food } : null,
          restored: recovery.ok ? { ok: true, state: recovery.begin } : { ok: false },
          note: 'no retry is performed; the state was recorded and restored so a later run cannot be attributed to this one',
        });
      }
    }

    const s3 = measurements.modes['3d'] && measurements.modes['3d'].summary;
    /* A phone or throttled run still produces a p99 — it just may not be judged against the DESKTOP criterion. */
    const usable = measurements.profile.criterionApplies && s3 && s3.frames;
    const criterion = A.criterion(
      'M1-P99-DESKTOP',
      'desktop standing p99 ≤ 33 ms',
      'lte',
      A.M1.desktopStandingP99Ms,
      usable ? s3.p99 : null,
      'ms',
      {
        basis: 'rAF interval distribution over the 3D close-up at rest',
        note: measurements.profile.criterionApplies
          ? null
          : 'not evaluated: this run is ' + measurements.profile.name + ' (' +
            measurements.profile.viewport.join('×') + ', CPU ×' + measurements.profile.cpuThrottle +
            '); the M1 criterion is a desktop one',
        mode: '3d',
      }
    );
    measurements.acceptanceInputs = { modes: {}, profile: measurements.profile };
    const acc = A.acceptance([criterion], {
      scope: 'M1-P99-DESKTOP',
      reason: measurements.profile.criterionApplies
        ? null
        : 'no desktop criterion was evaluated: the run was ' + measurements.profile.name,
    });

    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: acc,
      reporting: {
        perMode: {
          '3d': measurements.modes['3d'] ? measurements.modes['3d'].reporting : null,
          '2d': measurements.modes['2d'] ? measurements.modes['2d'].reporting : null,
        },
        note: 'v_bench\'s 50 ms gate is descriptive. It is not M1 acceptance and was not used to decide one.',
      },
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
    watch.detach();
    try {
      await page.evaluate(P.pause);
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* cleanup never changes the verdict */ }
  }
};

module.exports.TOOL = TOOL;
