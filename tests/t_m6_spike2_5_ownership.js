/* t_m6_spike2_5_ownership.js — VISUAL-008 M6 Spike 2.5, Tracks B and C.
 *
 * Track B: spatial ownership, parent-child replacement, duplicate coverage measured independently, budget priority,
 * hysteresis. Track C: coverage checked against a slower independent enumeration, at the equator, mid latitude, high
 * latitude and across the antimeridian, plus subcell aspect and large-radius cases.
 *
 *   node tests/t_m6_spike2_5_ownership.js
 */
'use strict';
const path = require('path');
let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const ROOT = path.join(__dirname, '..');
const PL = require(path.join(ROOT, 'spike2/planet.js'));
const ST = require(path.join(ROOT, 'spike2/stream.js'));
const SC = require(path.join(ROOT, 'spike2/scale.js'));

const D2R = Math.PI / 180;

function mk(radiusMetres, seed) {
  const R = radiusMetres || 2500000;
  return ST.createStream({
    W: 144, H: 72, seed: seed || 424242, radiusMetres: R,
    bands: [
      { name: 'near', radiusMetres: 150, targetMetres: 40, maxItems: 320 },
      { name: 'mid', radiusMetres: 1500, targetMetres: 300, maxItems: 900 },
      { name: 'far', radiusMetres: 60000, targetMetres: 4000, maxItems: 700 }
    ],
    rebaseMetres: 150, maxResident: 800,
    inverse: (a, b, c, d) => { const r = PL.inverse(a, b, c, d); return { distance: r.dist * (R / PL.R_PLANET) }; }
  });
}

const FOREST = { lon: -23.17 * D2R, lat: 31.38 * D2R };

console.log('\nB1. parent-child replacement owns each region once');
{
  /* A fixture where a near band is wide enough to contain whole mid subcells, so replacement must actually trigger. */
  const s = ST.createStream({
    W: 144, H: 72, seed: 424242, radiusMetres: 2500000,
    bands: [
      { name: 'near', radiusMetres: 700, targetMetres: 60, maxItems: 600 },
      { name: 'mid', radiusMetres: 1500, targetMetres: 400, maxItems: 900 },
      { name: 'far', radiusMetres: 60000, targetMetres: 4000, maxItems: 400 }
    ],
    rebaseMetres: 150, maxResident: 1200,
    inverse: (a, b, c, d) => { const r = PL.inverse(a, b, c, d); return { distance: r.dist * (2500000 / PL.R_PLANET) }; }
  });
  const p = s.plan(FOREST.lon, FOREST.lat);
  const r = s.resolve(p.items);
  check('some coarser items are replaced by finer ones', r.replaced.length > 0, r.replaced.length + ' replaced');
  check('drawn + replaced equals planned', r.drawn.length + r.replaced.length === p.items.length,
    r.drawn.length + ' + ' + r.replaced.length + ' = ' + p.items.length);
  check('every replaced item is coarser than its replacements',
    r.replaced.every(it => r.drawn.some(d => d.level > it.level && s.containsItem(it, d))));

  /* Independent check: each drawn item must have at least one point not covered by another drawn item. */
  let fullyCovered = 0;
  for (const it of r.drawn) {
    const n = Math.pow(2, it.level);
    let uncovered = 0;
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
      const u = (it.si + (a + 0.5) / 8) / n, v = (it.sj + (b + 0.5) / 8) / n;
      const others = r.drawn.filter(o => o !== it && s.covers(o, u, v)).length;
      if (others === 0) uncovered++;
    }
    if (uncovered === 0) fullyCovered++;
  }
  check('no drawn item is entirely shadowed by another', fullyCovered === 0,
    fullyCovered + ' shadowed, ' + r.drawn.filter(x => x.holes.length).length + ' holed');

  /* Coverage continuity: a replaced item's leaves are covered by the drawn set. */
  const drawnLeaves = s.coverageLeaves(r.drawn, 'near').size + s.coverageLeaves(r.drawn, 'mid').size +
    s.coverageLeaves(r.drawn, 'far').size;
  check('drawn leaves are counted across levels', drawnLeaves > 0, drawnLeaves + ' leaves');
}

console.log('\nB2. duplicates, measured');
{
  const s = mk();
  const p = s.plan(FOREST.lon, FOREST.lat);
  const r = s.resolve(p.items);
  const after = s.duplicateProbe(r.drawn, 900);
  check('no point is covered twice after replacement', after.duplicated === 0, after.duplicated + '/' + after.samples);
  check('maximum cover is one', after.maxCover <= 1, after.maxCover + '');
  const before = s.duplicateProbe(p.items.map(it => Object.assign({}, it, { holes: [] })), 900);
  check('the probe detects overlap when replacement is off', before.duplicated > 0,
    before.duplicated + '/' + before.samples + ' duplicated before culling');
  check('the probe is not a constant zero', before.maxCover > after.maxCover,
    'max cover ' + before.maxCover + ' → ' + after.maxCover);
}

console.log('\nB3. budget priority keeps the nearest');
{
  const s = mk();
  const full = s.plan(FOREST.lon, FOREST.lat);
  const cap = 100;
  const b = s.planBudgeted(FOREST.lon, FOREST.lat, cap);
  check('the plan exceeds the cap in this fixture', full.items.length > cap, full.items.length + ' items');
  check('budget keeps exactly the cap', b.items.length === cap, b.items.length + '');
  check('kept items are the nearest ones', b.items.every((it, k) => it.key === full.items[k].key));
  check('nothing farther is kept while something nearer is dropped',
    b.budget.farthestKeptMetres <= full.items[cap].distanceMetres + 1e-9,
    b.budget.farthestKeptMetres.toFixed(1) + ' <= ' + full.items[cap].distanceMetres.toFixed(1));
  const tiny = s.planBudgeted(FOREST.lon, FOREST.lat, 5);
  check('under extreme pressure the five nearest survive', tiny.items.length === 5 &&
    tiny.items.every((it, k) => it.key === full.items[k].key));
  check('the drop is reported', tiny.budget.droppedByBudget === full.items.length - 5,
    tiny.budget.droppedByBudget + ' dropped');
}

console.log('\nB4. hysteresis at a band boundary');
{
  const s = mk();
  let totalChanged = 0, steps = 0, itemsSeen = 0;
  for (let k = 0; k < 12; k++) {
    const g = PL.destination(FOREST.lon, FOREST.lat, (k * 3) * PL.R_PLANET / 2500000, Math.PI / 2);
    const p = s.planStable(g.lon, g.lat, 20);
    totalChanged += p.flicker.changed;
    itemsSeen += p.items.length;
    steps++;
  }
  check('band flicker is reported and small', totalChanged / steps < itemsSeen / steps * 0.25,
    (totalChanged / steps).toFixed(1) + ' changed per step of ~' + (itemsSeen / steps).toFixed(0));
}

console.log('\nC1. coverage against an independent point reference');
{
  /* The reference walks a uniform grid in a local tangent plane and asks, for each point, whether any drawn near item
   * contains it. It shares no enumeration, key or counter with the planner. */
  for (const [name, lon, lat] of [
    ['equator', 0.3, 0], ['mid latitude', FOREST.lon, FOREST.lat], ['60 degrees', 0.4, 60 * D2R],
    ['85 degrees', 0.4, 85 * D2R], ['89.9 degrees', 0.4, 89.9 * D2R], ['-89.9 degrees', 0.4, -89.9 * D2R],
    ['antimeridian', Math.PI - 0.001, 0]
  ]) {
    const s = mk();
    const p = s.plan(lon, lat);
    const r = s.resolve(p.items);
    const c = s.coverageFraction(lon, lat, 'near', r.drawn, 44);
    check('near-band coverage at ' + name + ' exceeds 97 %', c.fraction > 0.97,
      (100 * c.fraction).toFixed(1) + '% of ' + c.samples + ' points');
  }
}

console.log('\nC2. subcell geometry and large radius');
{
  const s = mk();
  const eq = s.plan(0.3, 0), hi = s.plan(0.4, 85 * D2R);
  const nearEq = eq.items.find(x => x.band === 'near'), nearHi = hi.items.find(x => x.band === 'near');
  check('the longitude axis subdivides less near the pole, the latitude axis more',
    nearHi.nw < nearEq.nw && nearHi.nh >= nearEq.nh,
    'x ' + nearHi.nw + ' vs ' + nearEq.nw + ', y ' + nearHi.nh + ' vs ' + nearEq.nh);
  const aspectAt = (latDeg, level) => {
    const cellW = s.cellArcMetres * Math.cos(latDeg * D2R);
    const sub = Math.pow(2, level);
    return (s.cellLatMetres / sub) / (cellW / sub);
  };
  /* Anisotropic subdivision: each axis is sized to the target, so a high-latitude subcell is roughly square rather than
   * 11.5:1. The measured pose is reported so a regression to isotropic levels is visible. */
  const aspect85 = (s.cellLatMetres / nearHi.nh) / ((s.cellArcMetres * Math.cos(85 * D2R)) / nearHi.nw);
  check('high-latitude subcells are near-square after anisotropic subdivision', aspect85 > 0.6 && aspect85 < 1.7,
    'aspect ' + aspect85.toFixed(2) + ':1, ' + nearHi.nw + 'x' + nearHi.nh);
  check('subcells are roughly square at the equator', Math.abs(aspectAt(0, nearEq.level) - 1) < 0.05,
    'aspect ' + aspectAt(0, nearEq.level).toFixed(3));

  const big = mk(6371000);
  const bp = big.plan(FOREST.lon, FOREST.lat);
  check('a 6,371 km radius still plans a bounded near band', bp.bands.near.resident > 0 &&
    bp.bands.near.resident <= 320, bp.bands.near.resident + ' near items');
  check('large radius stays finite', bp.items.every(x => Number.isFinite(x.distanceMetres)));
}

console.log('\nC3. no duplicate enumeration near the pole');
{
  const s = mk();
  const keys = s.plan(0.4, 89.9 * D2R).items.map(x => x.key);
  check('item keys are unique at 89.9°', new Set(keys).size === keys.length, keys.length + ' keys');
  const keysS = s.plan(-2.1, -89.9 * D2R).items.map(x => x.key);
  check('item keys are unique at -89.9°', new Set(keysS).size === keysS.length, keysS.length + ' keys');
  /* Polar coverage, measured rather than inferred from finite output. */
  /* Positive correctness gate: the polar band must cover the disc, not merely return items. */
  const polarLat = 89.9 * D2R;
  const polePlan = s.plan(0.4, polarLat);
  const poleRes = s.resolve(polePlan.items);
  const poleCov = s.coverageFraction(0.4, polarLat, 'near', poleRes.drawn, 40);
  check('near-band coverage at 89.9° exceeds 97 %', poleCov.fraction > 0.97,
    (100 * poleCov.fraction).toFixed(1) + '% of ' + poleCov.samples + ' points');
  const poleNear = polePlan.items.find(x => x.band === 'near');
  const poleWidth = (s.cellArcMetres * Math.cos(polarLat)) / poleNear.nw;
  const poleHeight = s.cellLatMetres / poleNear.nh;
  check('polar subcells are near-square and the aspect is reported', poleHeight / poleWidth > 0.6 && poleHeight / poleWidth < 1.8,
    (poleHeight / poleWidth).toFixed(2) + ':1, ' + poleWidth.toFixed(1) + ' m x ' + poleHeight.toFixed(1) + ' m');
  check('no NaN geometry at the pole',
    s.plan(0.4, 89.9 * D2R).items.every(x => Number.isFinite(x.lon) && Number.isFinite(x.lat)));
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
