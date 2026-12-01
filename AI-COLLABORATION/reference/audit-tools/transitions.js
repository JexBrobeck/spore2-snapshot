/* audit-tools/transitions.js — PERF-002 tool 3: the descent and the climb-out, measured honestly.
 *
 *   W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/transitions.js
 *
 * Corrections applied (audit of 7d8a426 / 89619e2):
 *   TOOL-05  `view` becoming 'close' is not the camera arriving — setView() assigns `view` synchronously
 *            (input.js:81) while the camera eases afterwards. So the frames are timestamped, the trigger is
 *            recorded twice (rAF-relative and performance.now-relative, with the initial rAF offset between
 *            them), and three periods are reported separately: pre-trigger, transition, standing.
 *   TOOL-01  The requirement applied is M1's "no frame over 100 ms during the descent", not the reporting gate.
 *   TOOL-05  No climb-out threshold is invented: the climb is measured and reported, and no criterion is
 *            evaluated for it.
 *
 * Completion, and what can honestly be known:
 *   • The flat-map camera exposes its own completion signal: `camMoving()` and the dive overlay `trans`
 *     (render.js:78-101). Those transitions are measured over an OBSERVED window.
 *   • The 3D surface's descent is a 1.15 s ease inside vis3d-surface.js (`updateCamera`: entering += dt / 1.15)
 *     with no read-only handle at all. Its completion cannot be observed, so the tool measures over a
 *     CONSERVATIVE window derived from that source constant (1.15 s × 1.5) and says exactly that in the result.
 *     A pass on that window is a pass over the whole ease as the source defines it — it is not a verified
 *     camera arrival, and it is never described as one.
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 a valid verdict · 1 no verdict · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'transitions';
const WINDOW_MS = Math.max(800, Number(process.env.AUDIT_WINDOW_MS) || 4000);
const DELAY_MS = Math.max(0, Number(process.env.AUDIT_DELAY_MS) || 400);
const SETTLE_MS = process.env.AUDIT_SETTLE_MS === undefined ? 900 : Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 0);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';
const MEASURE_2D_DESCENT = process.env.AUDIT_2D_DESCENT !== '0';

/**
 * The 3D descent's own ease, read from the frozen source: vis3d-surface.js updateCamera advances `entering`
 * by dt / 1.15 and drives the camera from that. The window used here is that constant with a 50 % margin for
 * the first frame and for dt capping, and it is labelled source-derived everywhere it appears.
 */
const DESCENT_SOURCE_MS = 1150;
const DESCENT_MARGIN = 1.5;
const DESCENT_WINDOW_MS = Math.round(DESCENT_SOURCE_MS * DESCENT_MARGIN);

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Windows around a trigger, cut by frame timestamp (each frame's `t` is its end time). */
function windows(out, endMs) {
  const trigger = out.trigger && out.trigger.rafMs !== null ? out.trigger.rafMs : null;
  if (trigger === null) return null;
  const end = endMs;
  const split = A.splitFrames(out.frames, trigger, end);
  return {
    triggerRafMs: trigger,
    triggerNowMs: out.trigger.nowMs,
    transitionEndMs: A.round(end),
    transitionMs: A.round(end - trigger),
    pre: A.summarize(split.pre),
    transition: A.summarize(split.during),
    standing: A.summarize(split.post),
    counts: { pre: split.pre.length, transition: split.during.length, standing: split.post.length },
    lastFrameMs: out.frames.length ? out.frames[out.frames.length - 1].t : null,
  };
}

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = {
    fixture: FIXTURE, windowMs: WINDOW_MS, delayMs: DELAY_MS,
    descentWindow: {
      sourceMs: DESCENT_SOURCE_MS, margin: DESCENT_MARGIN, usedMs: DESCENT_WINDOW_MS,
      basis: 'source-derived: vis3d-surface.js updateCamera eases `entering` by dt / 1.15 and exposes no handle',
      observed: false,
    },
    transitions: {},
  };
  const limits = [
    'The 3D surface\'s descent camera cannot be observed through any read-only handle; its transition window is derived from the 1.15 s ease in vis3d-surface.js and labelled conservative.',
    'A pass over that window covers the ease as the source defines it. It is not a verified camera arrival.',
    'The flat-map transitions (2D descent, climb-out) are measured over an observed window from camMoving() and the dive overlay.',
    'The climb-out has no M1 threshold. It is measured and reported; no criterion is evaluated for it.',
  ];
  let env = null;

  const runOne = async (mode, tile, opts) => {
    const o = opts || {};
    const out = await page.evaluate(P.transitionSampler, {
      mode, i: tile.i, j: tile.j, ms: WINDOW_MS, delay: DELAY_MS,
      observeCompletion: o.observe !== false,
    });
    if (!out || out.ok === false) {
      rec.harness('E_TRANSITION', mode + ' trigger threw: ' + String((out && out.error) || 'no result'));
      return null;
    }
    return out;
  };

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.profile = A.profileOf(env, st);
    measurements.gpu = await page.evaluate(P.gpuInfo);
    measurements.page = {
      view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr, ua: st.ua,
      hasCam: st.hasCam, hasCamMoving: st.hasCamMoving,
    };

    const ready =
      rec.precondition('page-ready', st.hasVis3d && st.hasPlanet,
        'window.__vis3d and window.__planet must both be present') &&
      rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement') &&
      rec.precondition('shared-scope', st.hasSetView && st.hasClimbOut,
        'setView and climbOut must be reachable: the page\'s classic scripts share one scope');
    if (!ready) throw new Error('preconditions not met');

    const repo = A.repoState();
    rec.guard('production-matches-frozen', repo.productionMatchesFrozen === true,
      'the shipped files must equal the frozen M1 implementation (' + A.FROZEN_M1.slice(0, 8) + ') for a result to be M1 evidence');

    const text = fs.readFileSync(path.join(A.REPO, 'tests', 'fixtures', FIXTURE), 'utf8');
    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 transitions' });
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

    /* The globe first, with 3D on, so the measured descent is the shipped one. */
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

    /* 1. The 3D descent: completion not observable, so a source-derived conservative window. */
    const d3 = await runOne('descent', tile, { observe: false });
    if (d3) {
      const w = windows(d3, d3.trigger ? d3.trigger.rafMs + DESCENT_WINDOW_MS : null);
      measurements.transitions.descent3d = {
        mode: '3d',
        completion: Object.assign({}, d3.completion, {
          observed: false,
          windowBasis: 'source-derived conservative window',
          windowMs: DESCENT_WINDOW_MS,
          reason: 'the 3D surface eases its camera inside vis3d-surface.js with no exposed state',
        }),
        initialRafOffsetMs: d3.initialRafOffsetMs,
        trigger: d3.trigger,
        viewAtTrigger: d3.viewAtTrigger,
        viewSettledAt: d3.viewSettledAt,
        endView: d3.endView,
        windows: w,
        reporting: w ? A.reporting(w.transition) : null,
        frames: d3.frames,
        frameCount: d3.frameCount,
      };
      rec.guard('descent-opened', d3.viewSettledAt !== null && d3.endView === 'close',
        'the descent must end in the close-up; ended in view ' + d3.endView);
      const complete = w && w.lastFrameMs !== null && w.lastFrameMs >= w.transitionEndMs;
      rec.guard('descent-window-complete', !!complete,
        'the sampling window ended at ' + (w && w.lastFrameMs) + ' ms, before the conservative descent window closed at ' +
        (w && w.transitionEndMs) + ' ms');
    }

    /* 2. The climb-out: observable completion, no threshold. */
    const mounted = await A.waitFor(async () => {
      const s = await page.evaluate(P.surfaceNow);
      return s.ok && s.triangles > 0 ? s : null;
    }, 15000, 250);
    rec.guard('surface-up', !!(mounted && mounted.triangles > 0),
      mounted ? 'triangles ' + mounted.triangles : 'the surface never mounted after the descent');
    measurements.surfaceAfterDescent = mounted;
    if (!rec.errors.length) {
      await sleep(SETTLE_MS);
      const c3 = await runOne('climb', tile, { observe: true });
      if (c3) {
        const settled = c3.cameraSettledAt !== null ? c3.cameraSettledAt : c3.viewSettledAt;
        const w = windows(c3, settled);
        measurements.transitions.climb3d = {
          mode: '3d',
          completion: c3.completion,
          initialRafOffsetMs: c3.initialRafOffsetMs,
          trigger: c3.trigger,
          viewAtTrigger: c3.viewAtTrigger,
          viewSettledAt: c3.viewSettledAt,
          cameraSettledAt: c3.cameraSettledAt,
          endView: c3.endView,
          windows: w,
          reporting: w ? A.reporting(w.transition) : null,
          criterion: null,
          frames: c3.frames,
          frameCount: c3.frameCount,
          note: 'no M1 threshold exists for the climb-out; these frames are reported, not judged',
        };
        rec.guard('climb-returned', c3.endView === 'surface', 'the climb-out must end in the flat map; ended in ' + c3.endView);
      }
    }

    /* 3. The 2D descent, as a control: this is where completion IS observable, so the difference is on record. */
    if (MEASURE_2D_DESCENT && !rec.errors.length) {
      await page.evaluate(P.set3d, { on: false });
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.goView, { view: 'surface' });
      await sleep(SETTLE_MS);
      const d2 = await runOne('descent', tile, { observe: true });
      if (d2) {
        const settled = d2.cameraSettledAt !== null ? d2.cameraSettledAt : d2.viewSettledAt;
        const w = windows(d2, settled);
        measurements.transitions.descent2d = {
          mode: '2d',
          control: true,
          completion: d2.completion,
          initialRafOffsetMs: d2.initialRafOffsetMs,
          trigger: d2.trigger,
          viewAtTrigger: d2.viewAtTrigger,
          viewSettledAt: d2.viewSettledAt,
          cameraSettledAt: d2.cameraSettledAt,
          endView: d2.endView,
          windows: w,
          reporting: w ? A.reporting(w.transition) : null,
          criterion: null,
          frames: d2.frames,
          frameCount: d2.frameCount,
          note: 'control condition: the flat-map camera exposes its arrival, so this window is observed rather than derived',
        };
      }
    }

    const d3w = measurements.transitions.descent3d && measurements.transitions.descent3d.windows;
    const crit = A.criterion(
      'M1-DESCENT-MAX',
      'no frame over 100 ms during the descent',
      'lte',
      A.M1.descentMaxFrameMs,
      d3w && d3w.transition.frames ? d3w.transition.max : null,
      'ms',
      {
        basis: 'maximum frame interval inside the source-derived conservative descent window (' + DESCENT_WINDOW_MS + ' ms)',
        windowMs: DESCENT_WINDOW_MS,
        completionObserved: false,
        note: 'measured over a conservative window derived from the 1.15 s ease in vis3d-surface.js; camera arrival itself is not observable',
      }
    );
    measurements.criteria = [crit];
    const acc = A.acceptance([crit], {
      scope: 'M1-DESCENT-MAX',
      reason: crit.status === 'not-evaluated' ? 'the descent window could not be measured' : null,
    });

    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: acc,
      reporting: {
        descent3d: measurements.transitions.descent3d ? measurements.transitions.descent3d.reporting : null,
        climb3d: measurements.transitions.climb3d ? measurements.transitions.climb3d.reporting : null,
        descent2d: measurements.transitions.descent2d ? measurements.transitions.descent2d.reporting : null,
        note: 'v_bench\'s 50 ms gate is descriptive; the descent criterion is M1\'s 100 ms and the climb has none',
      },
    });
    return { passed: done.passed, failed: done.failed };
  } catch (e) {
    if (!rec.errors.length) rec.harness('E_TOOL', e);
    const done = A.finish({
      tool: TOOL, log, rec, measurements, env, limits, startedAt,
      acceptance: A.acceptance([], { reason: 'the run stopped before the descent criterion could be evaluated' }),
    });
    return { passed: done.passed, failed: done.failed };
  } finally {
    watch.detach();
    try {
      await page.evaluate(P.leaveClose);
      await page.evaluate(P.set3d, { on: false });
    } catch (e) { /* best effort */ }
  }
};

module.exports.TOOL = TOOL;
module.exports.windows = windows;
module.exports.DESCENT_SOURCE_MS = DESCENT_SOURCE_MS;
module.exports.DESCENT_WINDOW_MS = DESCENT_WINDOW_MS;
