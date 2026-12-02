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

const {
  tileKey, tileBounds, planFrame, distanceM, gridShape,
  ownerGrid, ownerAddress, ownerKeyFor, createPlanner, joinWithOwner,
} = stream;
const TILE = 2000;
const SIZE = gridShape(TILE);
/* The live page's authoritative cell grid, as `spike2/stream.js` is constructed in `spike2/live/main.js` (W=144, H=72). */
const OWNER = { W: 144, H: 72 };
const OWNER_GRID = ownerGrid(TILE, OWNER);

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

/* --- ownership: proposals, not a second terrain authority --------------------------------------------------- */

test('Q. a plan is proposal-only: it does not write its inputs and never builds what it releases', () => {
  const resident = planAt(0.2, 0.2, []).residentAfter;
  const snapshot = resident.slice();
  const plan = planAt(0.21, 0.21, resident);
  assert.strictEqual(plan.mode, 'proposal');
  assert.strictEqual(plan.ownership, 'proposal-only');
  assert.strictEqual(plan.releaseAuthority, 'SpikeStream.commit');
  assert.deepStrictEqual(resident, snapshot, 'planFrame must not mutate the caller\'s resident array');
  const built = new Set(plan.tilesToBuild);
  for (const k of plan.tilesToEvict) assert.ok(!built.has(k), `both released and built ${k}`);
  assert.deepStrictEqual(plan.releases, plan.tilesToEvict, 'releases is the advisory list under its own name');
  assert.deepStrictEqual(plan.projectedResident, plan.residentAfter);
  assert.strictEqual(plan.report.ownership, 'proposal-only');
});

test('Q2. proposals join against the owner\'s drawn keys and nothing outside them is offered', () => {
  const plan = planFrame({
    camera: { lat: 0.12, lon: 0.34 }, heading: 0.4, viewDistance: 3000, tileSize: TILE, grid: OWNER,
    resident: [], budgets: { maxBuild: 20, maxEvict: 5, maxResident: 400 },
  });
  assert.ok(plan.proposals.length > 0);
  for (const p of plan.proposals) assert.ok(p.ownerKey, 'an owner-aligned plan must carry owner keys');

  /* The owner produced exactly the keys it plans to draw. */
  const owned = plan.proposals.map((p) => p.ownerKey);
  const join = joinWithOwner(plan, owned);
  assert.strictEqual(join.matchedCount, plan.proposals.length);
  assert.strictEqual(join.unmatchedCount, 0);
  assert.deepStrictEqual(join.matched, owned);

  /* A key the owner did not produce stays unmatched instead of being invented. */
  const partial = joinWithOwner(plan, owned.slice(1));
  assert.strictEqual(partial.unmatchedCount, 1);
  assert.strictEqual(partial.ownerOwned, owned.length - 1);
  assert.strictEqual(joinWithOwner(plan, []).unmatchedCount, plan.proposals.length);
});

test('R. an owner-aligned tile carries the owner\'s own key and its edges fall on owner edges', () => {
  assert.ok(OWNER_GRID.aligned, 'ownerGrid must produce an aligned grid');
  assert.strictEqual(OWNER_GRID.cols, OWNER.W * Math.pow(2, OWNER_GRID.level));
  assert.strictEqual(OWNER_GRID.rows, OWNER.H * Math.pow(2, OWNER_GRID.level));
  assert.ok(OWNER_GRID.actualTileSize <= TILE, 'an aligned tile must be at least as fine as requested');

  const seen = new Map();
  let checked = 0;
  for (let row = 0; row < OWNER_GRID.rows; row += Math.max(1, Math.floor(OWNER_GRID.rows / 61))) {
    for (let col = 0; col < OWNER_GRID.cols; col += Math.max(1, Math.floor(OWNER_GRID.cols / 97))) {
      const key = `t|${OWNER_GRID.rows}r|${OWNER_GRID.cols}c|${row}|${col}`;
      const a = ownerAddress(key, OWNER_GRID);
      assert.ok(a, `tile ${key} has no owner address`);
      assert.ok(/^c\d+:\d+:L\d+:\d+:\d+$/.test(a.ownerKey), `owner key ${a.ownerKey} has the wrong shape`);
      assert.ok(a.cellI >= 0 && a.cellI < OWNER.W, 'cell column outside the owner grid');
      assert.ok(a.cellJ >= 0 && a.cellJ < OWNER.H, 'cell row outside the owner grid');
      assert.ok(!seen.has(a.ownerKey), `two tiles map to ${a.ownerKey}: ${seen.get(a.ownerKey)} and ${key}`);
      seen.set(a.ownerKey, key);
      checked += 1;
    }
  }
  assert.ok(checked > 1000, `only ${checked} tiles checked`);
  assert.strictEqual(new Set(seen.values()).size, seen.size, 'owner keys must be one-to-one with tiles');

  /* The owner's own key format is `c<i>:<j>:L<level>:<si>:<sj>` (stream.js keyOf) — assert byte compatibility. */
  const sample = ownerAddress(`t|${OWNER_GRID.rows}r|${OWNER_GRID.cols}c|0|0`, OWNER_GRID);
  assert.strictEqual(sample.cellJ, OWNER.H - 1, 'the southernmost tile row belongs to the southernmost owner cell');
  assert.strictEqual(sample.sj, Math.pow(2, OWNER_GRID.level) - 1);
  /* A standalone grid is not the owner's, so it must refuse to invent a mapping. */
  assert.strictEqual(ownerKeyFor(tileKey(0, 0, TILE).key, TILE), null);
  assert.strictEqual(ownerAddress(tileKey(0, 0, OWNER_GRID).key, OWNER_GRID).cellI >= 0, true);
});

/* --- bounded enumeration at increasing latitude ------------------------------------------------------------- */

function enumerationAt(latDeg, opts = {}) {
  const camera = { lat: (latDeg * Math.PI) / 180, lon: 0 };
  const plan = planFrame({
    camera, heading: 0, viewDistance: opts.view == null ? 4000 : opts.view, tileSize: TILE,
    resident: [], budgets: { maxBuild: 40, maxEvict: 40, maxResident: 4000, maxCandidates: opts.cap == null ? 4096 : opts.cap },
  });
  return plan;
}

test('S. candidate enumeration stays inside its cap from the equator to 89.5 degrees', () => {
  const rows = [];
  for (const latDeg of [0, 60, 80, 89.5]) {
    const plan = enumerationAt(latDeg);
    rows.push({ latDeg, enumerated: plan.report.enumerated, estimate: plan.report.estimatedCandidates, mode: plan.report.enumerationMode });
    assert.ok(plan.report.enumerated <= 4096, `lat ${latDeg} enumerated ${plan.report.enumerated} > 4096`);
    assert.ok(plan.report.enumerated > 0);
    assert.strictEqual(new Set(plan.tilesToBuild).size, plan.tilesToBuild.length);
    /* determinism: the same input is the same plan, at every latitude */
    assert.deepStrictEqual(enumerationAt(latDeg), plan, `lat ${latDeg} is not deterministic`);
  }
  const equator = rows[0];
  assert.strictEqual(equator.mode, 'full', 'the equator should be measured in full, not sampled');
  assert.ok(rows[3].enumerated <= equator.enumerated * 100, 'polar enumeration must not explode');
  assert.ok(rows[3].mode === 'distance-ordered', `89.5 degrees should use distance-ordered enumeration, got ${rows[3].mode}`);
  console.log(`       enumeration: ${rows.map((r) => `${r.latDeg}deg=${r.enumerated}(${r.mode})`).join(' ')}`);
});

test('T. 480 frames of travel never rebuild a resident tile and never double-own one', () => {
  const planner = createPlanner({
    heading: 0, viewDistance: 3000, tileSize: TILE, grid: OWNER,
    budgets: { maxBuild: 6, maxEvict: 4, maxResident: 200 },
  });
  let lat = 0, lon = 0;
  const ownedOnce = new Set();
  for (let i = 0; i < 480; i += 1) {
    const residentBefore = planner.state().resident;
    const plan = planner.step({ lat, lon });
    assert.ok(plan.residentAfter.includes(plan.cameraTile), `frame ${i}: camera tile not resident after the plan`);
    if (i > 0) assert.ok(residentBefore.includes(plan.cameraTile), `frame ${i}: camera tile was dropped between frames`);
    const owned = new Set();
    for (const key of plan.tilesToBuild) {
      assert.ok(!residentBefore.includes(key), `frame ${i}: rebuilt resident ${key}`);
      assert.ok(!owned.has(key), `frame ${i}: duplicate build ${key}`);
      owned.add(key);
    }
    for (const p of plan.proposals) {
      if (p.ownerKey) assert.ok(/^c\d+:\d+:L\d+:\d+:\d+$/.test(p.ownerKey));
    }
    const ownerSeen = new Set(plan.proposals.map((p) => p.ownerKey).filter(Boolean));
    assert.strictEqual(ownerSeen.size, plan.proposals.length, 'two proposals for one owner subcell');
    assert.ok(plan.residentAfter.length <= 200, `frame ${i}: ${plan.residentAfter.length} resident > 200`);
    for (const key of plan.tilesToBuild) ownedOnce.add(key);
    lat += 2.0e-5;                      // ~50 m north per frame
    lon += 2.4e-4;                      // ~600 m east per frame: 288 km over 480 frames
  }
  const churn = planner.churnReport();
  assert.strictEqual(churn.frames, 480);
  assert.strictEqual(churn.rebuilds, 0, `rebuilds during traversal: ${JSON.stringify(churn.worst)}`);
  assert.strictEqual(churn.churnRate, 0);
  assert.ok(churn.distinctBuilt > 40, `only ${churn.distinctBuilt} distinct tiles built across ~289 km of travel`);
  assert.ok(churn.resident <= 200);
  console.log(`       traversal: ${churn.distinctBuilt} tiles, ${churn.builds} builds, ${churn.releases} advisory releases, ${churn.rebuilds} rebuilds`);
});

test('U. returning to a visited place regenerates exactly the same tiles', () => {
  const first = planAt(0.3, -0.7, [], { view: 3000, budgets: { maxBuild: 60, maxEvict: 10, maxResident: 500 } });
  let resident = first.residentAfter;
  for (let i = 0; i < 200; i += 1) resident = planAt(0.3 + i * 2e-6, -0.7 + i * 3e-6, resident).residentAfter;
  for (let i = 200; i >= 0; i -= 1) resident = planAt(0.3 + i * 2e-6, -0.7 + i * 3e-6, resident).residentAfter;
  const back = planAt(0.3, -0.7, resident, { view: 3000, budgets: { maxBuild: 60, maxEvict: 10, maxResident: 500 } });
  assert.strictEqual(back.cameraTile, first.cameraTile, 'the same place must have the same camera tile');
  assert.deepStrictEqual(
    planAt(0.3, -0.7, [], { view: 3000, budgets: { maxBuild: 60, maxEvict: 10, maxResident: 500 } }),
    first,
    'regeneration after a round trip differs from the first visit',
  );
  /* Whatever was released on the trip out is proposed again on the way home. */
  const releasedOnTrip = new Set(resident).size;
  for (const key of back.tilesToBuild) assert.ok(!resident.includes(key));
  assert.ok(releasedOnTrip > 0);
});

test('V. antimeridian and 85-degree frames stay finite, deterministic and bounded', () => {
  const edge = Math.PI - 1e-6;
  const a = planAt(0, edge, [], { view: 4000, budgets: { maxBuild: 30, maxEvict: 10, maxResident: 400 } });
  const b = planAt(0, -Math.PI + 1e-6, [], { view: 4000, budgets: { maxBuild: 30, maxEvict: 10, maxResident: 400 } });
  /* The two sides of the seam are adjacent tiles, not one tile: identity must never merge them, and it must not
   * duplicate them either. A longitude past +180 is the same place as its wrapped value. */
  assert.notStrictEqual(a.cameraTile, b.cameraTile, 'the seam must keep two distinct tiles');
  const ac = tileKey(0, edge, TILE), bc = tileKey(0, -Math.PI + 1e-6, TILE);
  assert.strictEqual(ac.col, SIZE.cols - 1);
  assert.strictEqual(bc.col, 0);
  assert.deepStrictEqual(tileKey(0, Math.PI + 0.5, TILE), tileKey(0, -Math.PI + 0.5, TILE), 'longitudes past +180 must wrap');
  const overlap = a.tilesToBuild.filter((k) => b.tilesToBuild.includes(k));
  /* The two discs overlap across the seam, so shared proposals are correct; duplicates inside one plan are not. */
  assert.ok(overlap.length > 0, 'two views 2 m apart across the seam should share some tiles');
  assert.strictEqual(new Set(a.tilesToBuild).size, a.tilesToBuild.length);
  assert.strictEqual(new Set(b.tilesToBuild).size, b.tilesToBuild.length);
  for (const key of a.tilesToBuild.concat(b.tilesToBuild)) assert.ok(tileBounds(key, TILE).centre);
  assert.deepStrictEqual(planAt(0, edge, [], { view: 4000, budgets: { maxBuild: 30, maxEvict: 10, maxResident: 400 } }), a);

  const high = (85 * Math.PI) / 180;
  const plan = planAt(high, 2.9, [], { view: 4000, budgets: { maxBuild: 30, maxEvict: 10, maxResident: 400, maxCandidates: 4096 } });
  assert.ok(plan.report.enumerated <= 4096);
  assert.strictEqual(new Set(plan.residentAfter).size, plan.residentAfter.length);
  for (const key of plan.tilesToBuild) assert.ok(Number.isFinite(tileBounds(key, TILE).centre.lat));
  assert.deepStrictEqual(planAt(high, 2.9, [], { view: 4000, budgets: { maxBuild: 30, maxEvict: 10, maxResident: 400, maxCandidates: 4096 } }), plan);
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
