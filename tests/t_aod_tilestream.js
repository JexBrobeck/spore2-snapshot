'use strict';
/* tests/t_aod_tilestream.js — AOD-002, WP-08: tile streaming planner and contextual HUD model.
 *
 *   node tests/t_aod_tilestream.js
 *
 * Everything here is Node-only: the planner and the HUD are DOM-free modules, so these checks are the first line of
 * verification and no browser is involved. Browser verification of the same code in the live page is queued separately.
 */
const assert = require('node:assert');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');

const stream = require(path.join(ROOT, 'spike2/procedural/tilestream.js'));
const hud = require(path.join(ROOT, 'spike2/procedural/hud.js'));

const { tileKey, tileBounds, planFrame, distanceM, gridShape } = stream;
const TILE = 2000;
const SIZE = gridShape(TILE);

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${err.message}`);
  }
}

function planAt(lat, lon, resident, opts = {}) {
  return planFrame({
    camera: { lat, lon },
    heading: opts.heading == null ? 0 : opts.heading,
    viewDistance: opts.view == null ? 3000 : opts.view,
    tileSize: TILE,
    resident,
    budgets: opts.budgets || { maxBuild: 40, maxEvict: 40, maxResident: 4000 },
  });
}

/* --- identity ----------------------------------------------------------------------------------------------- */

test('A. tile identity is stable across equivalent longitudes and clamped latitudes', () => {
  const a = tileKey(0, Math.PI, TILE);
  const b = tileKey(0, -Math.PI, TILE);
  assert.strictEqual(a.key, b.key, '+180 and -180 are the same meridian');
  const pole1 = tileKey(Math.PI / 2, 0.3, TILE);
  const pole2 = tileKey(Math.PI / 2, -2.9, TILE);
  assert.strictEqual(pole1.row, pole2.row);
  assert.ok(pole1.row === 0 || pole1.row === SIZE.rows - 1);
  assert.notStrictEqual(tileKey(0, 0, TILE).key, tileKey(0, 0.01, TILE).key);
});

test('B. bounds wrap at the antimeridian and report latitude-dependent width', () => {
  const edge = tileBounds(tileKey(0, Math.PI - 1e-7, TILE).key, TILE);
  assert.ok(edge.wraps, 'last column must flag the wrap');
  assert.ok(Math.abs(edge.lon1 - Math.PI) < 1e-12, 'last column ends exactly at +180');
  const first = tileBounds(tileKey(0, -Math.PI + 1e-7, TILE).key, TILE);
  assert.strictEqual(first.col, 0);
  assert.ok(Math.abs(first.lon0 + Math.PI) < 1e-12);
  const equator = tileBounds(tileKey(0, 0, TILE).key, TILE);
  const high = tileBounds(tileKey((75 * Math.PI) / 180, 0, TILE).key, TILE);
  assert.ok(Math.abs(equator.widthMAtCentre / equator.widthMAtEquator - 1) < 0.01);
  assert.ok(high.widthMAtCentre < high.widthMAtEquator * 0.5, 'zonal width must shrink with latitude');
  assert.ok(Math.abs(high.heightM - equator.heightM) < 1e-6);
});

/* --- determinism -------------------------------------------------------------------------------------------- */

test('C. reversed resident ordering produces a byte-identical plan', () => {
  const resident = planAt(0.01, 0.01, []).residentAfter;
  const forward = planAt(0.012, 0.014, resident);
  const reversed = planAt(0.012, 0.014, resident.slice().reverse());
  const shuffled = planAt(0.012, 0.014, resident.slice().sort(() => 0)); // keep order but distinct array
  assert.deepStrictEqual(reversed.tilesToBuild, forward.tilesToBuild);
  assert.deepStrictEqual(reversed.tilesToEvict, forward.tilesToEvict);
  assert.deepStrictEqual(reversed.deferred, forward.deferred);
  assert.deepStrictEqual(shuffled.residentAfter, forward.residentAfter);
  assert.deepStrictEqual(planAt(0.012, 0.014, resident), forward, 'same inputs, same plan object');
});

test('D. no plan ever builds a tile that is already resident, or builds the same tile twice', () => {
  let resident = [];
  let lat = 0, lon = 0;
  for (let i = 0; i < 40; i += 1) {
    const plan = planAt(lat, lon, resident, { budgets: { maxBuild: 7, maxEvict: 9, maxResident: 300 } });
    const built = new Set(plan.tilesToBuild);
    assert.strictEqual(built.size, plan.tilesToBuild.length, 'duplicate build in one plan');
    for (const k of plan.tilesToBuild) assert.ok(!resident.includes(k), `rebuilt resident tile ${k}`);
    resident = plan.residentAfter;
    lat += 0.0004; lon += 0.0006;
  }
});

/* --- camera residency, budgets ------------------------------------------------------------------------------ */

test('E. the camera tile is resident from the first frame and is never evicted', () => {
  let resident = [];
  let lat = 0.2, lon = 0.4;
  for (let i = 0; i < 60; i += 1) {
    const plan = planAt(lat, lon, resident, { view: 900, budgets: { maxBuild: 3, maxEvict: 100, maxResident: 60 } });
    assert.ok(plan.residentAfter.includes(plan.cameraTile), 'camera tile missing after plan');
    assert.ok(!plan.tilesToEvict.includes(plan.cameraTile), 'camera tile evicted');
    resident = plan.residentAfter;
    lat += 0.0009; lon -= 0.0007;
  }
});

test('F. per-frame budgets are respected on every frame of a walk', () => {
  let resident = [];
  let lat = -0.3, lon = 1.1;
  for (let i = 0; i < 60; i += 1) {
    const plan = planAt(lat, lon, resident, { budgets: { maxBuild: 4, maxEvict: 2, maxResident: 50 } });
    assert.ok(plan.tilesToBuild.length <= 4, `built ${plan.tilesToBuild.length} > 4`);
    assert.ok(plan.tilesToEvict.length <= 2, `evicted ${plan.tilesToEvict.length} > 2`);
    assert.ok(plan.residentAfter.length <= 50, `resident ${plan.residentAfter.length} > 50`);
    resident = plan.residentAfter;
    lat += 0.0011; lon += 0.0008;
  }
});

/* --- hysteresis --------------------------------------------------------------------------------------------- */

test('G. a 200-frame shuttle across a tile boundary builds each tile once and evicts nothing', () => {
  const view = 2500;
  const budgets = { maxBuild: 400, maxEvict: 50, maxResident: 4000 };
  let resident = planAt(0, 0, [], { view, budgets }).residentAfter;
  for (let i = 0; i < 6; i += 1) resident = planAt(0, 0, resident, { view, budgets }).residentAfter;

  const camA = { lat: 0, lon: 0 };
  const camB = { lat: 0, lon: 800 / stream.R_EARTH };
  /* Tiles built while the camera stood at A are now slightly beyond the view radius from B: that is exactly the
   * population the hysteresis band exists for. */
  const band = resident
    .map((k) => ({ k, d: distanceM(camB, tileBounds(k, TILE).centre) }))
    .filter((t) => t.d > view && t.d < view * 1.2);
  assert.ok(band.length > 0, 'fixture must leave at least one tile inside the hysteresis band');

  const builds = new Map();
  let evictions = 0;
  for (let i = 0; i < 200; i += 1) {
    const cam = i % 2 === 0 ? camB : camA;
    const plan = planFrame({ camera: cam, heading: 0, viewDistance: view, tileSize: TILE, resident, budgets });
    for (const k of plan.tilesToBuild) builds.set(k, (builds.get(k) || 0) + 1);
    evictions += plan.tilesToEvict.length;
    resident = plan.residentAfter;
  }
  assert.strictEqual(evictions, 0, `hysteresis failed: ${evictions} evictions across an 800 m shuttle`);
  for (const [k, n] of builds) assert.strictEqual(n, 1, `tile ${k} oscillated: built ${n} times`);
  assert.ok(builds.size < 20, `fixture should converge quickly; built ${builds.size} distinct tiles`);
});

/* --- coverage and deferral ---------------------------------------------------------------------------------- */

test('H. deferred work drains and every wanted tile is built within the frame bound', () => {
  const view = 3000;
  const budgets = { maxBuild: 5, maxEvict: 5, maxResident: 5000 };
  let resident = [];
  const seen = new Set();
  let frames = 0;
  let firstDeferred = 0;
  for (; frames < 400; frames += 1) {
    const plan = planFrame({ camera: { lat: 0, lon: 0 }, heading: 0, viewDistance: view, tileSize: TILE, resident, budgets });
    if (frames === 0) firstDeferred = plan.deferred.length + plan.tilesToBuild.length;
    for (const k of plan.tilesToBuild) seen.add(k);
    resident = plan.residentAfter;
    if (plan.deferred.length === 0 && frames > 0) break;
  }
  const bound = Math.ceil(firstDeferred / 5) + 2;
  assert.ok(firstDeferred > 5, 'fixture must start deferred');
  assert.ok(frames <= bound, `took ${frames} frames, bound ${bound}`);
  assert.strictEqual(new Set(resident).size, resident.length);
  for (const k of seen) {
    assert.ok(tileBounds(k, TILE).centre, 'built key must resolve to bounds');
  }
});

test('I. raising the budget admits the deferred tiles in the same order they were deferred', () => {
  const view = 3000;
  const base = planFrame({ camera: { lat: 0.4, lon: 0.4 }, heading: 0, viewDistance: view, tileSize: TILE, resident: [], budgets: { maxBuild: 3, maxEvict: 3, maxResident: 5000 } });
  assert.ok(base.deferred.length > 0);
  const rich = planFrame({ camera: { lat: 0.4, lon: 0.4 }, heading: 0, viewDistance: view, tileSize: TILE, resident: [], budgets: { maxBuild: 4000, maxEvict: 3, maxResident: 9000 } });
  assert.strictEqual(rich.deferred.length, 0);
  assert.deepStrictEqual(rich.tilesToBuild.slice(0, 3), base.tilesToBuild);
  assert.deepStrictEqual(rich.tilesToBuild.slice(3, 3 + base.deferred.length), base.deferred);
});

/* --- pole and antimeridian traversal ------------------------------------------------------------------------ */

test('J. a near-polar camera plans without duplicates and keeps the pole row', () => {
  const lat = Math.PI / 2 - 1e-7;
  const plan = planAt(lat, 0, [], { view: 4000, budgets: { maxBuild: 400, maxEvict: 40, maxResident: 4000 } });
  assert.strictEqual(new Set(plan.tilesToBuild).size, plan.tilesToBuild.length);
  assert.strictEqual(new Set(plan.residentAfter).size, plan.residentAfter.length);
  const b = tileBounds(plan.cameraTile, TILE);
  assert.ok(b.touchesPole);
  assert.ok(plan.residentAfter.includes(plan.cameraTile));
});

test('K. crossing the antimeridian keeps one identity per tile and no duplicate plans', () => {
  let resident = [];
  let lon = Math.PI - 0.004;
  const seenKeys = new Set();
  for (let i = 0; i < 12; i += 1) {
    const plan = planAt(0, lon, resident, { view: 4000, budgets: { maxBuild: 200, maxEvict: 40, maxResident: 4000 } });
    for (const k of plan.tilesToBuild) {
      assert.ok(!seenKeys.has(k), `rebuilt ${k} after crossing`);
      seenKeys.add(k);
    }
    assert.strictEqual(new Set(plan.tilesToBuild).size, plan.tilesToBuild.length);
    resident = plan.residentAfter;
    lon += 0.004 / 6;
    if (lon > Math.PI) lon -= Math.PI * 2;
  }
  assert.ok(seenKeys.size > 0);
});

/* --- HUD model ---------------------------------------------------------------------------------------------- */

test('L. notices expire on ticks, not wall-clock, and can be dismissed early', () => {
  let model = hud.createHud({ tick: 10 });
  model = hud.update(model, { type: 'notice', notice: { id: 'n1', text: 'Wind rising', ttlTicks: 30 } });
  assert.strictEqual(model.notices[0].expiresAtTick, 40);
  model = hud.update(model, { type: 'tick', tick: 39 });
  assert.strictEqual(model.notices.length, 1, 'notice expired one tick early');
  model = hud.update(model, { type: 'tick', tick: 40 });
  assert.strictEqual(model.notices.length, 0, 'notice outlived its expiry tick');
  model = hud.update(model, { type: 'notice', notice: { id: 'n2', text: 'Rain', ttlTicks: 500 } });
  model = hud.update(model, { type: 'dismissNotice', id: 'n2' });
  assert.strictEqual(model.notices.length, 0);
  assert.throws(() => hud.update(model, { type: 'tick', tick: 1 }), /backwards/);
});

test('M. the prompt bar keeps at most three actions, highest priority first', () => {
  const many = [
    { id: 'inspect', label: 'Inspect', priority: 1 },
    { id: 'eat', label: 'Eat', priority: 5 },
    { id: 'sleep', label: 'Sleep', priority: 3 },
    { id: 'run', label: 'Run', priority: 4 },
    { id: 'wait', label: 'Wait', priority: 0 },
  ];
  const model = hud.update(hud.createHud(), { type: 'prompts', actions: many });
  assert.deepStrictEqual(model.prompts.map((p) => p.id), ['eat', 'run', 'sleep']);
  assert.strictEqual(hud.MAX_PROMPTS, 3);
});

test('N. formatters round-trip and switch units without changing the model', () => {
  assert.strictEqual(hud.formatDistance(1240, 'metric'), '1.24 km');
  assert.strictEqual(hud.formatDistance(1240, 'imperial'), '0.77 mi');
  assert.strictEqual(hud.formatDistance(12.34, 'metric'), '12.3 m');
  assert.strictEqual(hud.formatElevation(-12.4, 'metric'), '−12 m');
  assert.strictEqual(hud.formatTemperature(18.4, 'fahrenheit'), '65.1 °F');
  assert.strictEqual(hud.formatTemperature(-40, 'fahrenheit'), '-40.0 °F');
  assert.strictEqual(hud.formatPopulation(12480, 'exact'), '12,480');
  assert.strictEqual(hud.formatPopulation(12480, 'compact'), '12.5k');
  let model = hud.createHud();
  model = hud.update(model, { type: 'units', units: { distance: 'imperial' } });
  assert.strictEqual(model.units.distance, 'imperial');
  assert.strictEqual(hud.formatDistance(1609.344, model.units.distance), '1.00 mi');
  assert.throws(() => hud.update(model, { type: 'units', units: { distance: 'furlongs' } }), /distance units/);
});

test('O. an unchanged focus keeps its object identity and fields across ticks', () => {
  const target = {
    kind: 'plant', id: 'plant:7:3', name: 'Bramble',
    fields: [{ label: 'Height', value: '1.4 m', confidence: 'observed' }, { label: 'Health', value: 'good' }],
  };
  let model = hud.update(hud.createHud(), { type: 'focus', target });
  const held = model.focus;
  model = hud.update(model, { type: 'tick', tick: 5 });
  assert.strictEqual(model.focus, held, 'tick must not rebuild an unchanged focus');
  model = hud.update(model, { type: 'focus', target: { ...target, fields: target.fields.map((f) => ({ ...f })) } });
  assert.strictEqual(model.focus, held, 'equal focus data must not rebuild the focus');
  model = hud.update(model, { type: 'focus', target: { ...target, name: 'Bramble (mature)' } });
  assert.notStrictEqual(model.focus, held);
  assert.strictEqual(model.focus.name, 'Bramble (mature)');
  assert.throws(() => hud.update(model, { type: 'focus', target: { kind: 'spaceship', id: 'x' } }), /unknown focus/);
  assert.ok(model.focus.fields.length > 0);
});

test('P. the snapshot is JSON-safe and independent of the live model', () => {
  let model = hud.update(hud.createHud({ heading: Math.PI / 2 }), { type: 'focus', target: { kind: 'terrain', id: 't1', name: 'Ridge', fields: [{ label: 'Slope', value: '18°' }] } });
  model = hud.update(model, { type: 'notice', notice: { id: 'n', text: 'Cold front', ttlTicks: 10 } });
  const snap = hud.snapshot(model);
  assert.strictEqual(snap.cardinal, 'E');
  const round = JSON.parse(JSON.stringify(snap));
  assert.deepStrictEqual(round, snap);
  snap.focus.fields[0].value = 'mutated';
  assert.strictEqual(model.focus.fields[0].value, '18°');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
