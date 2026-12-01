/* audit-tools/transitions.js — PERF-002 tool 3: descent and climb-out frame timing.
 *
 * Run through the existing page gate, unchanged:
 *   node tests/serve.js AI-COLLABORATION/reference/audit-tools/transitions.js
 *
 * The frame gate in tests/v_bench.js measures views at rest. This tool measures the frames that carry the
 * camera between them: the close-up descent (the surface's own ease, 60 units to standing) and the
 * climb-out back to the flat map. Both are driven through the game's own path — setView('close') with a
 * probe, and climbOut() — so the measurement is of the shipped transition, not of a synthetic animation.
 *
 * Each run samples rAF intervals across a 4 s window and fires the trigger at a recorded time; the samples
 * are split at that trigger, so the costs before and during the transition are reported separately. A
 * transition is only "measured" if the view actually changed.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 measured · 1 harness/precondition error · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'transitions';
const WINDOW_MS = Math.max(500, Number(process.env.AUDIT_WINDOW_MS) || 4000);
const DELAY_MS = Math.max(0, Number(process.env.AUDIT_DELAY_MS) || 400);
const SETTLE_MS = Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 900);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Split rAF deltas at a wall-clock mark (cumulative sum), because each delta is a duration, not a stamp. */
function splitAt(intervals, triggerMs) {
  const pre = [];
  const post = [];
  let acc = 0;
  for (const d of intervals || []) {
    acc += d;
    (acc <= triggerMs ? pre : post).push(d);
  }
  return { pre, post };
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = { fixture: FIXTURE, windowMs: WINDOW_MS, transitions: {} };
  const limits = [
    'The descent is the surface\'s own ease; its duration is a source constant, not set here. The tool times the frames, not the easing curve.',
    'Transition frames are reported separately from resting frames; no resting-frame gate is applied to them and no transition allowance is invented.',
  ];
  let env = null;
  let perfFailure = null;

  const runOne = async (mode, tile) => {
    const out = await page.evaluate(P.transitionSampler, {
      mode, i: tile.i, j: tile.j, ms: WINDOW_MS, delay: DELAY_MS,
    });
    if (!out || out.ok === false) {
      rec.harness('E_TRANSITION', mode + ' trigger threw: ' + String((out && out.error) || 'no result'));
      return null;
    }
    const split = splitAt(out.intervals, out.triggerMs === null ? 0 : out.triggerMs);
    const settle = out.settleMs === null ? null : A.round(out.settleMs - out.triggerMs);
    return {
      mode,
      triggerMs: A.round(out.triggerMs === null ? -1 : out.triggerMs),
      viewAtTrigger: out.viewAtTrigger,
      endView: out.endView,
      transitionMs: settle,
      frames: out.frames,
      window: A.summarize(out.intervals),
      beforeTrigger: A.summarize(split.pre),
      afterTrigger: A.summarize(split.post),
      intervals: out.intervals,
    };
  };

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.page = { view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr, ua: st.ua };

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasPlanet,
        'window.__vis3d and window.__planet must both be present') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement') &&
      rec.precondition('shared-scope', st.hasSetView && st.hasClimbOut,
        'setView and climbOut must be reachable: the page\'s classic scripts share one scope (tests/v_3d_surface.js relies on this)');
    if (!ready) throw new Error('preconditions not met');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 transitions' });
    rec.precondition('fixture-loads', loaded.ok && loaded.animals > 0,
      loaded.ok ? FIXTURE + ': ' + loaded.animals + ' animal lineages' : String(loaded.error));
    measurements.fixtureState = loaded;

    const tile = await page.evaluate(P.findTile);
    rec.precondition('living-tile', tile.ok && tile.lineages >= 2,
      tile.ok ? 'tile ' + tile.k + ' carries ' + tile.lineages + ' land lineages' : String(tile.error));
    measurements.tile = tile;
    if (rec.errors.length) throw new Error('preconditions not met');

    /* The globe first, with 3D on, so the descent is a real one from orbit to standing. */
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
    await sleep(SETTLE_MS);

    const descent = await runOne('descent', tile);
    if (descent) {
      measurements.transitions.descent = descent;
      rec.precondition('descent-arrived', descent.endView === 'close', 'ended in view ' + descent.endView);
    }

    /* The close-up must be up before a climb-out can be measured. */
    const mounted = await A.waitFor(async () => {
      const s = await page.evaluate(P.surfaceNow);
      return s.ok && s.triangles > 0 ? s : null;
    }, 15000, 250);
    rec.precondition('surface-up', !!(mounted && mounted.triangles > 0),
      mounted ? 'triangles ' + mounted.triangles : 'the surface never mounted after the descent');
    measurements.surfaceAfterDescent = mounted;
    if (rec.errors.length) throw new Error('preconditions not met');
    await sleep(SETTLE_MS);

    const climb = await runOne('climb', tile);
    if (climb) {
      measurements.transitions.climb = climb;
      rec.precondition('climb-returned', climb.endView === 'surface', 'ended in view ' + climb.endView);
    }

    const over = [];
    for (const k of Object.keys(measurements.transitions)) {
      const t = measurements.transitions[k];
      if (!t) continue;
      if (t.afterTrigger && t.afterTrigger.frames > 0 && t.afterTrigger.overGate > 0) {
        over.push(k + ': ' + t.afterTrigger.overGate + ' transition frame(s) over ' + t.afterTrigger.gateMs +
          ' ms (max ' + t.afterTrigger.max + ' ms)');
      }
    }
    measurements.gate = {
      ms: A.FRAME_GATE_MS,
      source: 'tests/v_bench.js — "no frame over 50 ms in any view" (reused, not set here)',
      appliedTo: 'frames after the trigger only, reported separately from resting frames',
    };
    if (over.length) perfFailure = over.join('; ');
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
  } finally {
    watch.detach();
    try {
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* best effort */ }
  }

  const done = A.finish({ tool: TOOL, log, rec, measurements, perfFailure, env, limits, startedAt });
  return { passed: done.passed, failed: done.failed };
};

module.exports.TOOL = TOOL;
module.exports.splitAt = splitAt;
