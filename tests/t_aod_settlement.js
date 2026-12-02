/* tests/t_aod_settlement.js — AOD-002 WP-06: persistent settlement geometry and the shared budget contract.
 *
 * Everything here is source-level: no browser, no canvas. The site is synthetic but real enough to refuse placements —
 * it has a lake, rolling ground and one steep hill — so the invariants are exercised rather than asserted on a flat plane.
 *
 *   node tests/t_aod_settlement.js
 */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SET = require(path.join(ROOT, 'spike2/procedural/settlement.js'));
const BUD = require(path.join(ROOT, 'spike2/procedural/budget.js'));

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}

const R = 2500000;
const LAKE = { x: 260, z: 160, r: 85 };
function heightAt(x, z) {
  return 26 * Math.sin(x / 380) * Math.cos(z / 420)
    + 7 * Math.sin(x / 150 + z / 170)
    + 55 * Math.exp(-((x - 520) * (x - 520) + (z + 380) * (z + 380)) / 40000);
}
function makeSite(population, extra) {
  const site = Object.assign({
    lon: -0.4043, lat: 0.5477, radius: R, population: population
  }, extra || {});
  site.sample = function (lon, lat) {
    const p = SET.toLocal(site, lon, lat);
    const water = Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < LAKE.r;
    return { height: heightAt(p.x, p.z), water: water };
  };
  return site;
}
function slopeOf(site, x, z) {
  const a = SET.toGeo(site, x, z);
  const dx = SET.toGeo(site, x + 2, z), dz = SET.toGeo(site, x, z + 2);
  const h0 = site.sample(a.lon, a.lat).height;
  return Math.max(
    Math.abs(site.sample(dx.lon, dx.lat).height - h0),
    Math.abs(site.sample(dz.lon, dz.lat).height - h0)
  ) / 2;
}

/* A. canonical identity ------------------------------------------------------------------------- */
const geoA = makeSite(500), geoB = makeSite(9000, { seedNote: 'different session', camera: { x: 1, y: 2 } });
const idA = SET.settlementId(geoA), idB = SET.settlementId(geoB);
check('settlement id ignores population and session', idA === idB, idA);
check('settlement id responds to geography',
  idA !== SET.settlementId(Object.assign({}, geoA, { lon: geoA.lon + 0.01 })));

/* B. determinism --------------------------------------------------------------------------------- */
const L1 = SET.layout(424242, makeSite(1200));
const L2 = SET.layout(424242, makeSite(1200));
check('layout is deterministic', JSON.stringify(L1.buildings) === JSON.stringify(L2.buildings),
  L1.buildings.length + ' buildings');
check('street and field sets are deterministic',
  JSON.stringify(L1.streets) === JSON.stringify(L2.streets) && JSON.stringify(L1.fields) === JSON.stringify(L2.fields));
const G1 = SET.geometry(L1), G2 = SET.geometry(L2);
check('geometry is byte-identical', G1.positions.length === G2.positions.length &&
  G1.positions.every((v, i) => v === G2.positions[i]), G1.triangles + ' triangles');
check('geometry part counts match the layout',
  G1.parts.buildings === L1.buildings.length && G1.parts.streets === L1.streets.length &&
  G1.parts.fields === L1.fields.length);

/* C. placement rules ----------------------------------------------------------------------------- */
let onWater = 0, tooSteep = 0;
for (const b of L1.buildings) {
  const g = SET.toGeo(L1.site, b.x, b.z);
  if (L1.site.sample(g.lon, g.lat).water) onWater++;
  if (slopeOf(L1.site, b.x, b.z) > SET.SLOPE_LIMIT + 1e-9) tooSteep++;
}
check('no building stands on water', onWater === 0, onWater + ' violations');
check('no building exceeds the slope limit', tooSteep === 0, tooSteep + ' violations');
check('streets stay within the graded slope limit',
  L1.streets.every(s => s.grade <= SET.STREET_SLOPE_LIMIT + 1e-9),
  L1.streets.length + ' segments, ' + L1.streetRejected + ' refused');

/* D. growth appends, never moves ------------------------------------------------------------------ */
const Hamlet = SET.layout(99, makeSite(120));
const before = Hamlet.buildings.map(b => ({ id: b.id, x: b.x, z: b.z, w: b.w, d: b.d }));
const grew = SET.growth(Hamlet, 1400);
const kept = grew.buildings.slice(0, before.length);
check('growth changes the stage', grew.stage === 'town', grew.stage);
check('growth preserves every existing building',
  kept.length === before.length && kept.every((b, i) => b.id === before[i].id && b.x === before[i].x &&
    b.z === before[i].z && b.w === before[i].w && b.d === before[i].d),
  before.length + ' -> ' + grew.buildings.length);
check('growth only appends', grew.buildings.length > before.length);
check('building ids are unique', new Set(grew.buildings.map(b => b.id)).size === grew.buildings.length);

/* E. a 2,000-building town ---------------------------------------------------------------------- */
const t0 = process.hrtime.bigint();
const Town = SET.layout(7, makeSite(12000));
const t1 = process.hrtime.bigint();
const TG = SET.geometry(Town);
const t2 = process.hrtime.bigint();
const layoutMs = Number(t1 - t0) / 1e6, geometryMs = Number(t2 - t1) / 1e6;
check('2,000-building town is produced', Town.buildings.length === 2000, Town.buildings.length + ' buildings');
check('town geometry is finite and sized', TG.positions.length === TG.triangles * 9 &&
  TG.positions.every(Number.isFinite), TG.triangles + ' triangles');
check('town layout within 4 s', layoutMs < 4000, layoutMs.toFixed(0) + ' ms');
check('town geometry within 4 s', geometryMs < 4000, geometryMs.toFixed(0) + ' ms');
console.log('     town: layout ' + layoutMs.toFixed(0) + ' ms, geometry ' + geometryMs.toFixed(0) + ' ms, ' +
  TG.triangles + ' triangles, ' + (TG.positions.byteLength + TG.colors.byteLength) + ' bytes');

/* F. budget caps -------------------------------------------------------------------------------- */
const b = BUD.createBudget({ categoryCaps: { flora: 100, fauna: 80 }, totalCap: 150, policy: 'evict' });
for (let i = 0; i < 300; i++) {
  b.request({ category: i % 2 ? 'flora' : 'fauna', id: 'i' + i, cost: 1 + (i % 5), tick: i });
}
const rep = b.report();
check('category caps are never exceeded',
  rep.categories.flora.used <= 100 && rep.categories.fauna.used <= 80,
  'flora ' + rep.categories.flora.used + '/100, fauna ' + rep.categories.fauna.used + '/80');
check('total cap is never exceeded', rep.totalUsed <= 150, rep.totalUsed + '/150');
check('every request is accounted for', rep.counts.requested === 300,
  'admitted ' + rep.counts.admitted + ', deferred ' + rep.counts.deferred + ', rejected ' + rep.counts.rejected);

/* G. deterministic eviction, independent of request order ---------------------------------------- */
function run(order) {
  const q = BUD.createBudget({ categoryCaps: { t: 5 }, policy: 'evict' });
  for (const id of order) q.request({ category: 't', id: id, cost: 1, tick: 10 });
  return q.report().admitted.map(e => e.id).sort();
}
const fwd = [], rev = [];
for (let i = 0; i < 40; i++) { fwd.push('x' + String(i).padStart(3, '0')); rev.unshift('x' + String(i).padStart(3, '0')); }
const setF = run(fwd), setR = run(rev);
check('eviction is order-independent', JSON.stringify(setF) === JSON.stringify(setR), setF.join(','));
check('eviction keeps exactly the cap', setF.length === 5);
check('eviction removes the oldest ids first', setF[0] === 'x035', setF.join(','));

/* H. deferral is not rejection ------------------------------------------------------------------- */
const d = BUD.createBudget({ categoryCaps: { t: 2 }, policy: 'defer' });
d.request({ category: 't', id: 'a', cost: 1, tick: 1 });
d.request({ category: 't', id: 'b', cost: 1, tick: 2 });
const third = d.request({ category: 't', id: 'c', cost: 1, tick: 3 });
check('a full budget defers rather than rejects', third.status === 'deferred', third.status);
check('oversize is rejected outright',
  d.request({ category: 't', id: 'huge', cost: 50, tick: 4 }).reason === 'oversize');
check('duplicate ids are rejected',
  d.request({ category: 't', id: 'a', cost: 1, tick: 5 }).reason === 'duplicate');
d.release('a');
const after = d.report();
check('releasing admits the deferred item', after.deferredCount === 0 &&
  after.admitted.some(e => e.id === 'c'), after.counts.replayed + ' replayed');
check('deferred and rejected are reported separately',
  after.counts.deferred === 1 && after.counts.rejected === 2,
  'deferred ' + after.counts.deferred + ', rejected ' + after.counts.rejected);

/* I. settled determinism under a changed camera/session ------------------------------------------ */
const A = SET.layout(1, makeSite(600));
const B = SET.layout(1, makeSite(600, { camera: { lat: 9, lon: 9 }, session: 'other' }));
check('unknown session fields cannot move a settlement',
  JSON.stringify(A.buildings) === JSON.stringify(B.buildings));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
