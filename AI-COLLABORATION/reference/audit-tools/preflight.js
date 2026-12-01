/* audit-tools/preflight.js — PERF-002: does the harness work here, before anyone spends ten minutes finding out?
 *
 *   CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/preflight.js
 *
 * The other three tools can only fail in one of two ways, and both are expensive to diagnose after a long run: the
 * page contract is not what the harness assumes (no `__vis3d`, no WebGL, no shared scope, a fixture that will not
 * load, a surface that never mounts), or the machine cannot run the harness at all. This tool runs every one of those
 * preconditions in about fifteen seconds and writes the same result schema, so a failure names the step instead of
 * hiding behind a timeout.
 *
 * It also reports the two variables PERF-001 §2 says no measurement can be interpreted without: the live simulated
 * population and the playback state, read from `surfaceDebug()` when the page exposes it.
 *
 * It measures no frame time and sets no threshold. A green preflight means "a measurement is now possible"; it never
 * means "the build is fast".
 *
 * Exit codes (tests/runner-gate.js, unchanged): 0 every precondition passed · 1 one failed · 2 no browser.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const A = require('./lib/audit');
const P = require('./lib/page');

const TOOL = 'preflight';
const SETTLE_MS = process.env.AUDIT_SETTLE_MS === undefined ? 900 : Math.max(0, Number(process.env.AUDIT_SETTLE_MS) || 0);
const FIXTURE = process.env.AUDIT_FIXTURE || 'settled.s2w.txt';

const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (page, log) => {
  const startedAt = new Date().toISOString();
  const rec = A.makeRecorder();
  const watch = A.watchPage(page, rec);
  const measurements = { fixture: FIXTURE, steps: [] };
  const limits = [
    'A green preflight says a measurement is possible, not that the build is fast. It times no frame.',
    'The population and playback reading is the one PERF-001 §2 asks for; it is a point-in-time snapshot, and the snapshot itself allocates.',
  ];
  let env = null;

  const step = (name, detail, ok) => {
    measurements.steps.push({ step: name, ok: !!ok, detail: detail === undefined ? null : detail });
    return ok;
  };

  try {
    const st = await page.evaluate(P.probeState);
    env = A.environment({ page: { viewport: st.viewport, dpr: st.dpr, ua: st.ua, cores: st.cores, deviceMemory: st.mem } });
    measurements.page = {
      view: st.view, webgl: st.webgl, viewport: st.viewport, dpr: st.dpr,
      cores: st.cores, deviceMemory: st.mem, ua: st.ua,
      hasVis3d: st.hasVis3d, hasSys: st.hasSys, hasPlanet: st.hasPlanet,
      hasSetView: st.hasSetView, hasClimbOut: st.hasClimbOut,
    };

    step('page-ready', 'window.__vis3d, window.__sys and window.__planet', st.hasVis3d && st.hasSys && st.hasPlanet);
    rec.precondition('page-ready', st.hasVis3d && st.hasSys && st.hasPlanet, 'window.__vis3d, window.__sys and window.__planet must all be present');
    step('shared-scope', 'setView and climbOut reachable on the page', st.hasSetView && st.hasClimbOut);
    rec.precondition('shared-scope', st.hasSetView && st.hasClimbOut, 'setView and climbOut must be reachable (the classic scripts share one scope)');
    step('webgl', 'a WebGL context can be created', st.webgl);
    rec.precondition('webgl', st.webgl, 'a WebGL context is required for any 3D measurement');
    if (rec.errors.length) throw new Error('the page contract is not what the harness assumes');

    let fixturePath = path.join(A.REPO, 'tests', 'fixtures', FIXTURE);
    let text = null;
    try {
      text = fs.readFileSync(fixturePath, 'utf8');
      step('fixture-present', fixturePath, true);
    } catch (e) {
      step('fixture-present', fixturePath + ' — ' + String((e && e.message) || e), false);
      rec.precondition('fixture-present', false, 'the fixture file is missing from tests/fixtures/');
      throw new Error('fixture missing');
    }

    const loaded = await page.evaluate(P.loadFixture, { text, label: 'PERF-002 preflight' });
    step('fixture-loads', loaded && loaded.ok ? FIXTURE + ': ' + loaded.animals + ' animals, ' + loaded.settlements + ' settlements' : String(loaded && loaded.error), loaded && loaded.ok);
    rec.precondition('fixture-loads', !!(loaded && loaded.ok && loaded.animals > 0), 'the committed world must load through Saves.open/Saves.apply');
    measurements.fixtureState = loaded;

    const tile = await page.evaluate(P.findTile);
    step('living-tile', tile && tile.ok ? 'tile ' + tile.k + ' with ' + tile.lineages + ' land lineages' : String(tile && tile.error), tile && tile.ok && tile.lineages >= 2);
    rec.precondition('living-tile', !!(tile && tile.ok && tile.lineages >= 2), 'a land tile with at least two measured animal lineages is required');
    measurements.tile = tile;
    if (rec.errors.length) throw new Error('no usable tile');

    const globe = await page.evaluate(P.goView, { view: 'globe' });
    step('globe-view', globe && globe.ok ? 'view is ' + globe.view : String(globe && globe.error), globe && globe.ok && globe.view === 'globe');
    const on = await page.evaluate(P.set3d, { on: true });
    step('globe-3d', on && on.ok ? 'active' : String(on && on.error), on && on.ok && on.active === true);
    const globeGeom = await A.waitFor(async () => {
      const g = await page.evaluate(P.globeNow);
      return g.ok && g.triangles > 0 ? g : null;
    }, 15000, 250);
    step('globe-draws', globeGeom ? globeGeom.triangles + ' triangles, ' + globeGeom.calls + ' calls' : 'the globe never reported triangles', !!globeGeom);
    rec.precondition('globe-draws', !!globeGeom, 'the 3D globe must report triangles before the close-up is opened');

    const opened = await page.evaluate(P.enterClose, { i: tile.i, j: tile.j });
    step('close-up-opens', opened && opened.ok ? 'view is ' + opened.view : String(opened && opened.error), opened && opened.ok && opened.view === 'close');
    const mounted = await A.waitFor(async () => {
      const s = await page.evaluate(P.surfaceNow);
      return s.ok && s.triangles > 0 ? s : null;
    }, 15000, 250);
    step('surface-mounts', mounted ? mounted.triangles + ' triangles, ' + mounted.calls + ' calls' : 'the surface never reported triangles', !!mounted);
    rec.precondition('surface-mounts', !!mounted, 'the 3D surface must mount on the close-up before any frame timing can be taken');
    measurements.surface = mounted;

    if (!mounted) {
      /* One diagnostic that saves a round trip: did the layer refuse for a stated reason? */
      try {
        measurements.layerInfo = await page.evaluate(P.globeNow);
      } catch (e) { /* not fatal */ }
      throw new Error('the surface did not mount');
    }

    await sleep(SETTLE_MS);
    const play = await page.evaluate(P.startPlaying);
    step('playing', play && play.ok ? play.agents + ' live agents' : String(play && play.error), play && play.ok && play.playing === true);
    rec.precondition('playing', !!(play && play.ok && play.playing === true), 'the close-up must be able to run');

    /* PERF-001 §2: the population and the playback state, the two variables no measurement can be read without. */
    const now = await page.evaluate(P.surfaceNow);
    measurements.population = {
      agents: now && now.agents !== undefined ? now.agents : null,
      rendered: now && now.animals !== undefined ? now.animals : null,
      hidden: now && now.hidden !== undefined ? now.hidden : null,
      playing: play && play.playing === true,
      view: 'close',
      source: 'window.__vis3d.surfaceDebug() / surfaceNow()',
    };
    step('population-readable', now && now.agents !== undefined
      ? 'agents ' + now.agents + ', rendered ' + now.animals + ', hidden ' + now.hidden
      : 'surfaceDebug() did not report a population', !!(now && now.agents !== undefined));
    if (!(now && now.agents !== undefined)) {
      measurements.population.note = 'PERF-001 §2 needs agents/rendered/hidden; surfaceDebug() did not provide them, so frame timings cannot be interpreted against population';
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
  }

  /* Preflight's validity is the precondition set itself: a green preflight is a valid statement about the harness. */
  rec.guard('preconditions', rec.preconditions.length > 0 && rec.preconditions.every(p => p.ok),
    'every precondition must pass before a preflight can be reported as green');

  const done = A.finish({
    tool: TOOL, log, rec, measurements, perfFailure: null, env, limits, startedAt,
    /* Preflight takes no measurement, so it evaluates no criterion and must not pretend to. It succeeds when every
       precondition passed, which is a statement about the harness, never about the build. */
    acceptance: A.acceptance([], { reason: 'preflight measures nothing, so it evaluates no M1 criterion' }),
    passOnNotEvaluated: true,
  });
  return { passed: done.passed, failed: done.failed };
};

module.exports.TOOL = TOOL;
