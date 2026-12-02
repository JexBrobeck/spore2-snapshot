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

/* J. world identity (§7.1) ---------------------------------------------------------------------- */
const W1 = SET.layout(1, makeSite(600, { worldId: 'planet-alpha' }));
const W2 = SET.layout(1, makeSite(600, { worldId: 'planet-beta' }));
const W0 = SET.layout(1, makeSite(600));
const idW0 = SET.identity(W0);
check('world identity changes the settlement id', W1.id !== W2.id, W1.id + ' vs ' + W2.id);
check('world identity is recorded on the layout',
  SET.identity(W1).worldId === 'planet-alpha' && SET.identity(W1).worldIdSource === 'site');
check('a missing world identity is labelled, not invented',
  idW0.worldIdSource === 'default' && idW0.worldId === SET.DEFAULT_WORLD_ID, idW0.worldId);
check('the same world and geography give the same id',
  SET.layout(1, makeSite(600, { worldId: 'planet-alpha' })).id === W1.id);
check('the same geography in another world is another settlement',
  SET.identity(W1).derivedId !== SET.identity(W2).derivedId);

/* K. authoritative identity and provenance (§7.2, §7.6) ----------------------------------------- */
const authSite = makeSite(600, {
  worldId: 'planet-alpha', settlementId: 'recorded-harbour-17', synthetic: false,
  records: [
    { id: 'bld-aa', x: 30, z: 20, w: 10, d: 8, storeys: 2, use: 'workshop' },
    { id: 'bld-bb', x: -40, z: 55, w: 12, d: 9, storeys: 1 }
  ]
});
const AL = SET.layout(9, authSite);
const recorded = AL.buildings.filter(b => b.provenance === 'recorded');
const regenerated = AL.buildings.filter(b => b.provenance === 'regenerated');
check('an authoritative settlement id is preserved verbatim',
  AL.id === 'recorded-harbour-17' && AL.authoritativeId === 'recorded-harbour-17', AL.id);
check('layout provenance follows the authoritative id',
  AL.provenance === 'recorded' && SET.identity(AL).idProvenance === 'authoritative');
check('an explicitly non-synthetic site is labelled as such', AL.synthetic === false);
check('a synthetic site is labelled as such', W1.synthetic === true);
check('authoritative building records survive with their ids',
  recorded.length === 2 && recorded.some(b => b.id === 'bld-aa') && recorded.every(b => b.authoritativeId === b.id),
  recorded.map(b => b.id).join(','));
check('regenerated buildings never claim an authoritative id',
  regenerated.length > 0 && regenerated.every(b => b.authoritativeId === null && b.provenance === 'regenerated'),
  regenerated.length + ' regenerated');
check('record ingestion is deterministic',
  JSON.stringify(SET.layout(9, authSite).buildings.map(b => b.id)) ===
  JSON.stringify(SET.layout(9, authSite).buildings.map(b => b.id)));

/* L. identity independent of camera, session and layout seed (§7.3) ------------------------------ */
const K1 = SET.layout(3, makeSite(800, { worldId: 'w-keys' }));
const K2 = SET.layout(3, makeSite(800, { worldId: 'w-keys', camera: { x: 99, y: -4 }, session: 'other' }));
check('building keys ignore the camera and the session',
  K1.buildings.length === K2.buildings.length &&
  K1.buildings.every((b, i) => SET.buildingKey(K1, b) === SET.buildingKey(K2, K2.buildings[i])), K1.buildings.length + ' keys');
const K3 = SET.layout(4, makeSite(800, { worldId: 'w-keys' }));
const candA = SET.candidate(K1, 0), candB = SET.candidate(K3, 0);
check('a slot key depends on geography, not on the layout seed',
  candA && candB && SET.buildingKey(K1, candA) === SET.buildingKey(K3, candB), candA && SET.buildingKey(K1, candA));

/* M. growth audit (§7.4) ------------------------------------------------------------------------ */
const sSmall = SET.layout(11, makeSite(150));
const sBig = SET.layout(11, makeSite(1500));
const audit = SET.growthAudit(sSmall, sBig);
check('growth audit counts what was kept, added and removed',
  audit.keptCount === sSmall.buildings.length &&
  audit.addedCount === sBig.buildings.length - sSmall.buildings.length &&
  audit.removedCount === 0,
  audit.keptCount + ' kept, ' + audit.addedCount + ' added, ' + audit.removedCount + ' removed');
check('a kept building keeps its slot key across growth', audit.collisions.length === 0);

/* N. lifecycle rules (§7.5) --------------------------------------------------------------------- */
const LC = SET.layout(21, makeSite(700));
const doomed = LC.buildings[0];
const dem = SET.retireBuilding(LC, doomed.id, 'demolished', { authorised: true });
check('demolition removes the building and records why',
  dem.ok === true && LC.retired.some(b => b.id === doomed.id) &&
  !LC.buildings.some(b => b.id === doomed.id) && LC.lifecycle[0].code === 'demolished');
check('a lifecycle event states whether it was authorised or simulated',
  dem.event.authorised === true && dem.event.simulated === false);
check('an unknown lifecycle code is refused loudly', (() => {
  try { SET.retireBuilding(LC, LC.buildings[0].id, 'vanished'); return false; }
  catch (e) { return /unknown lifecycle code/.test(e.message); }
})());
const keptId = LC.buildings[0].id;
const ab = SET.retireBuilding(LC, keptId, 'abandoned');
check('abandonment keeps the footprint and records the status',
  ab.ok === true && ab.status === 'abandoned' && LC.buildings.some(b => b.id === keptId));
const repl = LC.buildings[1];
const genBefore = repl.generation;
const reps = SET.retireBuilding(LC, SET.buildingKey(LC, repl), 'replaced');
check('replacement reuses the slot with a new generation counter',
  reps.ok === true && reps.generation === genBefore + 1 && repl.generation === genBefore + 1,
  'generation ' + genBefore + ' -> ' + repl.generation);
const recTarget = recorded[0];
const refused = SET.retireBuilding(AL, recTarget.id, 'demolished');
check('a recorded building cannot be retired without authorisation',
  refused.ok === false && refused.reason === 'recorded-building-requires-authorisation' &&
  AL.buildings.some(b => b.id === recTarget.id));
check('authorised retirement of a recorded building proceeds',
  SET.retireBuilding(AL, recTarget.id, 'demolished', { authorised: true }).ok === true);
check('canDemote refuses a recorded building', SET.canDemote(recTarget).allowed === false);
check('canDemote allows a regenerated building', SET.canDemote(LC.buildings[1]).allowed === true);

/* O. duplicate and boundary audit (§7.10, §7.11) ------------------------------------------------ */
const siteDup = makeSite(900, { worldId: 'w-dup' });
const DX1 = SET.layout(31, siteDup);
const DX2 = SET.layout(31, makeSite(900, { worldId: 'w-dup', camera: { x: 5 } }));
check('one layout claims each slot once', SET.checkDuplicates(DX1, null, { tileSize: 40 }).duplicates.length === 0);
const dup = SET.checkDuplicates(DX1, DX2, { tileSize: 40 });
check('two samplings of one geography collide on every slot',
  dup.duplicates.length === DX1.buildings.length, dup.duplicates.length + ' duplicates over ' + dup.checkedBuildings + ' claims');
check('footprints crossing a tile edge are reported',
  SET.checkDuplicates(DX1, null, { tileSize: 40 }).boundaryWarnings.length > 0,
  SET.checkDuplicates(DX1, null, { tileSize: 40 }).boundaryWarnings.length + ' warnings');
check('settlements with different worlds do not collide',
  SET.checkDuplicates(DX1, SET.layout(31, makeSite(900, { worldId: 'w-other', camera: { x: 5 } })), { tileSize: 40 }).duplicates.length === 0);

/* P. grounding against the sampler (§7.8, §7.9) -------------------------------------------------- */
const GR = SET.layout(41, makeSite(800));
const preGround = SET.foundationReport(GR);
const placementBefore = GR.buildings.map(b => ({ id: b.id, key: SET.buildingKey(GR, b), x: b.x, z: b.z, w: b.w, d: b.d }));
const grounded = SET.groundLayout(GR);
check('foundation report measures before grounding',
  preGround.count === GR.buildings.length && Number.isFinite(preGround.maxPenetration), preGround.count + ' buildings');
check('grounding puts every base at the lowest ground',
  grounded.grounding.buildings.every(e => e.float <= 1e-6),
  'max float ' + Math.max.apply(null, grounded.grounding.buildings.map(e => e.float)).toFixed(3) + ' m');
check('foundation relief is bounded on walkable terrain',
  grounded.grounding.maxRelief <= 6, grounded.grounding.maxRelief.toFixed(2) + ' m');
check('buildings over the tolerance are counted, not hidden',
  grounded.grounding.exceeds === GR.buildings.filter(b => b.foundation.exceeds).length &&
  grounded.grounding.exceeds <= grounded.grounding.count);
check('grounded geometry stays finite and keeps its building count',
  (() => { const g = SET.groundGeometry(SET.layout(41, makeSite(300)));
    return g.positions.every(Number.isFinite) && g.grounding.count === g.parts.buildings; })());
/* Q. a string seed is a seed, not a silent zero (§7.4 determinism) ------------------------------- */
const strA = SET.layout('lab:seed-a', makeSite(400));
const strB = SET.layout('lab:seed-b', makeSite(400));
const strA2 = SET.layout('lab:seed-a', makeSite(400));
check('different string seeds build different towns',
  JSON.stringify(strA.buildings) !== JSON.stringify(strB.buildings));
check('the same string seed reproduces the town',
  JSON.stringify(strA.buildings) === JSON.stringify(strA2.buildings));
check('a string seed still claims the same slots',
  strA.buildings.every(b => typeof b.persistentKey === 'string' && b.persistentKey.indexOf('w:') === 0));

check('grounding does not change identity or placement',
  GR.buildings.length === placementBefore.length &&
  GR.buildings.every((b, i) => b.id === placementBefore[i].id && SET.buildingKey(GR, b) === placementBefore[i].key &&
    b.x === placementBefore[i].x && b.z === placementBefore[i].z && b.w === placementBefore[i].w));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
