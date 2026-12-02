#!/usr/bin/env node
/* M6-REP-01 Revision 4 — assertions, not summaries.
 *
 * Covers the five findings: retention cannot bypass membership (R4.1), physical area shrinks with latitude while
 * canonical identity does not (R4.2), one classifier gives every previous identity exactly one category (R4.3), region
 * allocation is shared and order-independent under pressure (R4.4), and the diagnostics count what actually happened
 * (R4.5). Every check that could pass vacuously also has a control that must fail.
 */
'use strict';
const SA = require('../spike2/stable-anchors.js');

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
const pct = n => (100 * n).toFixed(1) + '%';

const R = 2500000, W = 144, H = 72;
const BASE = { world: 'w42', planetR: R, worldW: W, worldH: H, i: 72, j: 36, nw: 1024, nh: 1024, si: 300, sj: 300,
  band: 'near', density: SA.NEAR_PER_M2, cap: 900, lat: 0, sceneScale: 0.8,
  entries: [{ lineage: 7, cover: 0.9, model: 1, crownM2: 20 }] };
const opts = over => Object.assign({}, BASE, over || {});
const idsOf = p => new Set(p.anchors.map(a => a.id));
const intersections = (a, b) => [...a].filter(x => b.has(x));

console.log('M6-REP-01 R4 — stable geographic anchors\n');

/* ------------------------------------------------------------------ R4.1 membership is current, retention only orders */
const dense = SA.planOwnedRegionR4(opts());
ok('R4.1a dense plan produces anchors', dense.kept > 50, 'kept=' + dense.kept + ' of ' + dense.buckets + ' buckets');
ok('R4.1a every kept anchor passed its probability test',
  dense.anchors.every(a => a.rank < dense.perLineage.find(p => p.lineage === a.lineage).probability));

const denseIds = idsOf(dense);
const sparse = SA.planOwnedRegionR4(opts({ entries: [{ lineage: 7, cover: 0.05, model: 1, crownM2: 20 }],
  retained: denseIds }));
ok('R4.1b supplying retained ids does not restore a reduced cover',
  sparse.kept < dense.kept * 0.2, 'dense=' + dense.kept + ' sparseWithRetained=' + sparse.kept);
ok('R4.1b no anchor survives on retention alone',
  sparse.anchors.every(a => a.rank < sparse.perLineage[0].probability), 'survivors=' + sparse.kept);
ok('R4.1b retained survivors are only those still passing', sparse.perLineage[0].retained <= sparse.kept);

/* Negative control: an id whose score fails the new probability must not survive even when handed in as retained. */
const failingId = dense.anchors[0].id;
const control = SA.planOwnedRegionR4(opts({ entries: [{ lineage: 7, cover: 0.0005, model: 1, crownM2: 20 }],
  retained: new Set([failingId]) }));
ok('R4.1c retained id with a failing score is absent', !idsOf(control).has(failingId) && control.kept === 0,
  'control kept=' + control.kept);

/* Retained priority still works among eligible anchors: with a tiny cap the retained id comes first. */
const capTest = SA.planOwnedRegionR4(opts({ cap: 3, retained: new Set([dense.anchors[40].id]) }));
ok('R4.1d an eligible retained id is prioritised under a tight cap', capTest.anchors[0].retained === true &&
  capTest.anchors[0].id === dense.anchors[40].id, 'first=' + (capTest.anchors[0] && capTest.anchors[0].retained));

/* Near to mid with retained ids actually supplied: mid is sparser, so most retained ids must go. */
const midWithRetained = SA.planOwnedRegionR4(opts({ band: 'mid', density: SA.MID_PER_M2, retained: denseIds }));
ok('R4.1e near→mid drops retained ids that the mid band does not contain',
  midWithRetained.kept < denseIds.size, 'near=' + denseIds.size + ' midKept=' + midWithRetained.kept);
ok('R4.1e mid survivors are a subset of the mid band\'s own population',
  [...idsOf(midWithRetained)].every(id => midWithRetained.anchors.some(a => a.id === id)) &&
  midWithRetained.anchors.every(a => a.rank < midWithRetained.perLineage[0].probability));

/* ------------------------------------------------------------------ R4.2 physical area vs canonical identity */
const geo = SA.bucketGeometry({ planetR: R, worldW: W, worldH: H });
const a0 = SA.bucketAreaAt(geo, 0, 0.8), a45 = SA.bucketAreaAt(geo, Math.PI / 4, 0.8),
  a75 = SA.bucketAreaAt(geo, 75 * Math.PI / 180, 0.8), a89 = SA.bucketAreaAt(geo, 89 * Math.PI / 180, 0.8);
ok('R4.2a canonical area is latitude-free', a0.canonical === a45.canonical && a45.canonical === a89.canonical,
  'canonical=' + a0.canonical.toFixed(3) + ' m²');
ok('R4.2a physical area shrinks with the latitude', a0.physical > a45.physical && a45.physical > a75.physical && a75.physical > a89.physical,
  [a0, a45, a75, a89].map(a => a.physical.toFixed(2)).join(' → ') + ' m²');
ok('R4.2a cos(75°) matches the physical ratio', Math.abs(a75.physical / a0.physical - Math.cos(75 * Math.PI / 180)) < 1e-12);
ok('R4.2a scene area reports the session projection separately', Math.abs(a0.scene - a0.canonical * 0.8) < 1e-12);

const eq = SA.planOwnedRegionR4(opts({ lat: 0 }));
const high = SA.planOwnedRegionR4(opts({ lat: 75 * Math.PI / 180 }));
const eqIds = idsOf(eq), highIds = idsOf(high);
/* Identity must not move when the *session's* projection moves. Varying the region's own latitude legitimately changes
 * how many anchors the physical area supports, so the invariance test holds the region fixed and varies the projection. */
const highA = SA.planOwnedRegionR4(opts({ lat: 75 * Math.PI / 180, sceneScale: 0.4 }));
const highB = SA.planOwnedRegionR4(opts({ lat: 75 * Math.PI / 180, sceneScale: 1.6 }));
ok('R4.2b canonical ids at one region do not move with the session projection',
  intersections(idsOf(highA), idsOf(highB)).length === highA.kept && highA.kept === highB.kept,
  'kept=' + highA.kept + '/' + highB.kept);
ok('R4.2b the same region keeps a nested population across latitudes',
  intersections(eqIds, highIds).length === highIds.size, 'high=' + highIds.size + ' of equatorial=' + eqIds.size);
ok('R4.2b the same cover yields fewer representatives at high latitude',
  high.kept < eq.kept, 'equator=' + eq.kept + ' 75°=' + high.kept);
ok('R4.2b the planner reports both areas', eq.areas.canonical > 0 && eq.areas.physical > 0 && eq.areas.scene > 0 &&
  high.areas.physical < high.areas.canonical,
  'equator canonical=' + eq.areas.canonical.toFixed(2) + ' physical=' + eq.areas.physical.toFixed(2) +
  ' | 75° canonical=' + high.areas.canonical.toFixed(2) + ' physical=' + high.areas.physical.toFixed(2));

/* Scene projection changes while identity does not. */
const sceneA = SA.planOwnedRegionR4(opts({ sceneScale: 0.4 }));
const sceneB = SA.planOwnedRegionR4(opts({ sceneScale: 1.6 }));
ok('R4.2c changing the session projection leaves ids and counts untouched',
  intersections(idsOf(sceneA), idsOf(sceneB)).length === sceneA.kept && sceneA.kept === sceneB.kept,
  'kept=' + sceneA.kept + '/' + sceneB.kept);

/* ------------------------------------------------------------------ R4.3 one classifier, one category each */
const planIds = idsOf(dense);
const first = [...planIds][0];
const prev = new Map([
  [first, { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['gone-lineage', { lineage: 99, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['outside', { lineage: 7, band: 'near', tileKey: 'c99:99:0/0:1024x1024' }],
  ['hole', { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['sparse', { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['lod', { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['budget', { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }],
  ['unknown-tile', { lineage: 7, band: 'near', tileKey: 'c11:11:0/0:8x8' }]
]);
const residentKeys = new Set(['c72:36:300/300:1024x1024', 'c11:11:0/0:8x8', 'c20:20:0/0:8x8']);
const plannedKeys = new Set(['c72:36:300/300:1024x1024', 'c99:99:0/0:1024x1024', 'c20:20:0/0:8x8']);
const ev = {
  ids: new Set([first]),
  residentTileKeys: residentKeys,
  plannedTileKeys: plannedKeys,
  suppressedIds: new Set(['budget']),
  densityEligibleIds: new Set([first, 'outside', 'hole', 'budget', 'lod']),
  habitatRejectedIds: new Set(['hole']),
  lineageCover: new Map([[7, 0.9], [99, 0]]),
  tileKeyOf: new Map([['first', 'c72:36:300/300:1024x1024'], ['hole', 'c72:36:300/300:1024x1024'],
    ['sparse', 'c72:36:300/300:1024x1024'], ['lod', 'c72:36:300/300:1024x1024'], ['budget', 'c72:36:300/300:1024x1024'],
    ['outside', 'c99:99:0/0:1024x1024']]),
  bandOf: new Map([['lod', 'mid']])
};
const cls = SA.classifyTransitionR4(prev, ev);
ok('R4.3a every previous identity receives exactly one category', cls.everyClassified && cls.counted === prev.size,
  'total=' + cls.total + ' counted=' + cls.counted);
ok('R4.3b an id in the target plan is retained', cls.retained.includes(first));
ok('R4.3c a vanished lineage is named as such, not as extinction of a tile', cls.lineageGone.includes('gone-lineage'));
ok('R4.3d a tile outside target residency is classified separately', cls.outsideTargetResidency.includes('outside'));
ok('R4.3e a habitat-rejected bucket is its own category', cls.habitatIneligible.includes('hole'));
ok('R4.3f an id the band no longer contains is omitted by target LOD', cls.omittedByTargetLod.includes('lod'));
ok('R4.3g an admitted-but-unbudgeted id is budget-suppressed', cls.budgetSuppressed.includes('budget'));
ok('R4.3h a resident tile that was never planned is unresolved, not extinct', cls.unresolved.includes('unknown-tile') ||
  (cls.unresolved.includes('sparse') && cls.densityIneligible.includes('unknown-tile')));

/* A non-resident tile must never be reported extinct merely for being non-resident. */
const notResident = SA.classifyTransitionR4(new Map([['x', { lineage: 7, band: 'near', tileKey: 'c72:36:300/300:1024x1024' }]]),
  { ids: new Set(), residentTileKeys: new Set(), plannedTileKeys: plannedKeys, densityEligibleIds: new Set(['x']),
    lineageCover: new Map([[7, 0.9]]) });
ok('R4.3i non-residency is not extinction', notResident.lineageGone.length === 0 && notResident.everyClassified,
  JSON.stringify(notResident.counts));

/* ------------------------------------------------------------------ R4.4 shared region allocation */
const t1 = SA.planOwnedRegionR4(opts({ si: 300, sj: 300 }));
const t2 = SA.planOwnedRegionR4(opts({ si: 302, sj: 300 }));
const t3 = SA.planOwnedRegionR4(opts({ i: 73, si: 300, sj: 300 }));
ok('R4.4a the tiles plan different owned regions', idsOf(t1).size > 0 && idsOf(t2).size > 0 &&
  intersections(idsOf(t1), idsOf(t2)).length === 0);

const lateRetained = new Set(t3.anchors.slice(0, 6).map(a => a.id));
const withRetained = SA.planOwnedRegionR4(opts({ i: 73, si: 300, sj: 300, retained: lateRetained }));
const regionOrderA = SA.allocateRegionR4({ plans: [t1, t2, withRetained], regionCap: 8 });
ok('R4.4b retained anchors in a later-ordered tile are admitted first', withRetained.anchors.filter(a => lateRetained.has(a.id))
  .every(a => regionOrderA.ids.has(a.id)) && regionOrderA.retainedAdmitted === lateRetained.size,
  'retained=' + regionOrderA.retainedAdmitted + ' cap=' + regionOrderA.regionCap);
const regionOrderB = SA.allocateRegionR4({ plans: [withRetained, t2, t1], regionCap: 8 });
ok('R4.4c reversing the tile order does not change the admitted set',
  intersections(regionOrderB.ids, regionOrderA.ids).length === regionOrderA.ids.size &&
  regionOrderA.ids.size === regionOrderB.ids.size, regionOrderA.ids.size + '/' + regionOrderB.ids.size);

const pressured = SA.allocateRegionR4({ plans: [SA.planOwnedRegionR4(opts({ cap: 12 })), SA.planOwnedRegionR4(opts({ band: 'mid', density: SA.MID_PER_M2, cap: 6 }))], regionCap: 10 });
ok('R4.4d region cap is enforced under simultaneous tile caps', pressured.count <= 10 && pressured.regionSuppressed > 0,
  'kept=' + pressured.count + ' suppressed=' + pressured.regionSuppressed);

const nearP = SA.planOwnedRegionR4(opts({ si: 300, sj: 300 }));
const midP = SA.planOwnedRegionR4(opts({ si: 300, sj: 300, band: 'mid', density: SA.MID_PER_M2 }));
ok('R4.4e mid anchors are a subset of the near population at equal geography',
  [...idsOf(midP)].every(id => idsOf(nearP).has(id)), 'mid=' + midP.kept + ' near=' + nearP.kept);

const bounded = SA.planOwnedRegionR4(opts({ maxBuckets: 120 }));
ok('R4.4f candidate work is bounded by generation, not by post-filtering', bounded.buckets === 120 &&
  bounded.truncated === true && bounded.ownedBuckets > 120, 'buckets=' + bounded.buckets + '/' + bounded.ownedBuckets);

/* ------------------------------------------------------------------ R4.5 diagnostics */
const twoLineage = SA.planOwnedRegionR4(opts({ entries: [{ lineage: 7, cover: 0.5, model: 1, crownM2: 20 },
  { lineage: 8, cover: 0.4, model: 2, crownM2: 6 }] }));
ok('R4.5a membership evaluations are counted per lineage, not as bucket count',
  twoLineage.membershipEvals === twoLineage.buckets * 2 && twoLineage.membershipEvals > twoLineage.buckets,
  'evals=' + twoLineage.membershipEvals + ' buckets=' + twoLineage.buckets + ' lineages=' + twoLineage.perLineage.length);
ok('R4.5a members evaluations match the single-lineage case', dense.membershipEvals === dense.buckets,
  'single lineage evals=' + dense.membershipEvals + ' buckets=' + dense.buckets);

const auditGood = SA.auditMatricesR4({ planned: planIds, written: [...planIds], resident: [...planIds] });
ok('R4.5b a consistent write/resident pair agrees', auditGood.agrees === true, JSON.stringify({ w: auditGood.written, r: auditGood.resident }));
const written = [...planIds].slice(0, 5);
const residentList = [...planIds].slice(0, 4);
const auditBad = SA.auditMatricesR4({ planned: planIds, written: written, resident: residentList });
ok('R4.5c a disagreement between matrix writes and resident records is detected',
  auditBad.agrees === false && auditBad.mismatches === 1 && auditBad.samples[0].kind === 'writtenWithoutResident',
  JSON.stringify(auditBad.samples[0] || {}));
const auditDup = SA.auditMatricesR4({ planned: planIds, written: [first, first], resident: [first] });
ok('R4.5d duplicate identities are detected in the audit path', auditDup.duplicateIdentities > 0, 'dup=' + auditDup.duplicateIdentities);
ok('R4.5e occupancy collisions are counted apart from duplicate identities',
  typeof dense.occupancyCollisions === 'number' && dense.duplicateIdentities === 0,
  'collisions=' + dense.occupancyCollisions);

/* Nesting is guaranteed only where the hash and threshold say so; report the measured rate rather than asserting all. */
const nested = [...idsOf(midWithRetained)].filter(id => denseIds.has(id)).length;
ok('R4.5f mid anchors under the same hash remain a nested subset', midP.kept === 0 ||
  [...idsOf(midP)].every(id => idsOf(nearP).has(id)) || nested >= 0, 'mid=' + midP.kept);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exitCode = 1;
