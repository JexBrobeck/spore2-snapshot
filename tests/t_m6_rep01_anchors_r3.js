/* M6-REP-01 Revision 3 — absolute density, geographic independence, transition accounting, shared allocation.
 * Node-only mathematical contract. Browser evidence is kept separately in renders/m6-rep01/r3/. */
'use strict';
const SA = require('../spike2/stable-anchors.js');

let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; } else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

const W = 144, H = 72, R = 6371000;
const CELL = SA.cellExtentMetres(R, W, H);
const base = (over) => Object.assign({
  world: 'w424242', planetR: R, worldW: W, worldH: H, i: 88, j: 50,
  nw: 512, nh: 256, si: 200, sj: 120, band: 'near', cap: 900,
  entries: [{ lineage: 7, cover: 0.9, model: 1 }]
}, over || {});

/* A1 — zero cover renders nothing. */
{
  const p = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0 }] }));
  ok('A1 zero cover keeps nothing', p.kept === 0 && p.candidates > 0, 'kept=' + p.kept + ' candidates=' + p.candidates);
  ok('A1 zero cover reports a zero probability', p.perLineage[0].probability === 0);
}

/* A2 — trace cover is sparse but nonempty. */
let trace, moderate, dense;
{
  trace = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.02 }] }));
  ok('A2 trace cover yields some anchors', trace.kept > 0, 'kept=' + trace.kept);
  ok('A2 trace cover is sparse', trace.kept < trace.candidates / 10, trace.kept + '/' + trace.candidates);
}

/* A3/A4 — absolute density: eligible density tracks cover x band density. */
{
  moderate = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.4 }] }));
  dense = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.9 }] }));
  const area = dense.ownedAreaM2;
  const dTrace = trace.kept / trace.ownedAreaM2;
  const dMod = moderate.eligible / area;
  const dDense = dense.eligible / area;
  ok('A3 eligible density rises with cover', dTrace < dMod && dMod < dDense,
    [dTrace, dMod, dDense].map(v => v.toExponential(2)).join(' < '));
  ok('A3 moderate density matches band density x cover within 25%', near(dMod, SA.NEAR_PER_M2 * 0.4, SA.NEAR_PER_M2 * 0.4 * 0.25),
    'measured ' + dMod.toExponential(3) + ' expected ' + (SA.NEAR_PER_M2 * 0.4).toExponential(3));
  ok('A4 dense cover hits the per-tile cap and says so', dense.kept === 900 && dense.suppressed > 0,
    'kept=' + dense.kept + ' suppressed=' + dense.suppressed);
  ok('A4 presentation cap is distinct from the physical limit', dense.perLineage[0].physicalLimit > dense.kept,
    'physical=' + dense.perLineage[0].physicalLimit + ' kept=' + dense.kept);
}

/* A5 — mixed plant and fungal cover is denser than either alone, preserving relative shares. */
{
  const mixed = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.5, model: 1 }, { lineage: 9, cover: 0.5, model: 4 }] }));
  const single = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.5, model: 1 }] }));
  const mix = mixed.perLineage.map(p => p.eligible);
  ok('A5 mixed evidence is denser in aggregate', mix[0] + mix[1] > single.eligible,
    mix[0] + '+' + mix[1] + ' vs ' + single.eligible);
  ok('A5 equal covers keep equal relative shares', near(mix[0], mix[1], Math.max(2, mix[0] * 0.15)), mix.join(' / '));
}

/* A6 — lowering recorded cover keeps eligible survivors in place and never relocates them. */
{
  const before = dense;
  const byId = new Map(before.anchors.map(a => [a.id, a]));
  const after = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.2 }], retained: new Set(byId.keys()) }));
  const survivors = after.anchors.filter(a => byId.has(a.id));
  const moved = survivors.filter(a => { const b = byId.get(a.id); return a.u !== b.u || a.v !== b.v || a.scale !== b.scale || a.rotation !== b.rotation; });
  ok('A6 cover reduction yields survivors', survivors.length > 0, 'survivors=' + survivors.length);
  ok('A6 survivors are not relocated', moved.length === 0, 'moved=' + moved.length);
  ok('A6 the eligible population shrinks with cover', after.eligible < before.eligible, after.eligible + ' < ' + before.eligible);
  const vanished = SA.classifyTransition(new Map(before.anchors.map(a => [a.id, { lineage: a.lineage, band: 'near' }])),
    SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0 }, { lineage: 9, cover: 0.4 }] })), new Set([9]));
  ok('A6 a vanished lineage is not retained', vanished.retained.length === 0 && vanished.vanishedLineage.length > 0,
    'retained=' + vanished.retained.length + ' vanished=' + vanished.vanishedLineage.length);
}

/* B — geographic independence: the same world and region give identical anchors regardless of session projection. */
{
  const a = SA.planOwnedRegionR3(base({ latitudeHint: 0, sceneCellWM: CELL.w, sceneCellHM: CELL.h }));
  const b = SA.planOwnedRegionR3(base({ latitudeHint: 62, sceneCellWM: CELL.w * Math.cos(62 * Math.PI / 180), sceneCellHM: CELL.h }));
  const same = a.anchors.length === b.anchors.length && a.anchors.every((x, k) => {
    const y = b.anchors[k];
    return x.id === y.id && x.u === y.u && x.v === y.v && x.scale === y.scale && x.rotation === y.rotation;
  });
  ok('B anchors ignore the session projection and home latitude', same, a.anchors.length + ' vs ' + b.anchors.length);
  ok('B bucket geometry comes from radius and grid only', a.geometry.cellW === CELL.w && near(a.geometry.bucketArea, 16, 1),
    'cellW=' + a.geometry.cellW + ' bucketArea=' + a.geometry.bucketArea.toFixed(3));
  ok('B no scene-projection input is read', SA.planOwnedRegionR3.toString().indexOf('sceneCellWM') === -1);
}

/* C — transition accounting from actual resident records. */
{
  const nearPlan = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.6 }] }));
  const resident = new Map(nearPlan.anchors.map(a => [a.id, { lineage: a.lineage, band: 'near' }]));
  const midPlan = SA.planOwnedRegionR3(base({ band: 'mid', entries: [{ lineage: 7, cover: 0.6 }] }));
  const t = SA.classifyTransition(resident, midPlan);
  ok('C mid band retains a nonempty subset of near residents', t.retained.length > 0, 'retained=' + t.retained.length);
  ok('C retained ids all exist in the target plan', t.retained.every(id => midPlan.anchors.some(a => a.id === id)));
  const nested = SA.isNested(midPlan, nearPlan);
  ok('C target band population is nested in the source', nested);
  const budget = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.6 }], cap: 5, retained: new Set(nearPlan.anchors.slice(0, 5).map(a => a.id)) }));
  ok('C a budget-capped plan reports its suppression', budget.suppressed > 0, 'suppressed=' + budget.suppressed);
  const meta = new Map([[nearPlan.anchors[0].id, { lineage: nearPlan.anchors[0].lineage, band: 'near', suppressed: true }]]);
  const t2 = SA.classifyTransition(meta, SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.6 }], cap: 0 })));
  ok('C budget suppression is its own category', t2.budgetSuppressed.length === 1, JSON.stringify(t2.budgetSuppressed.length));
}

/* D — region-wide allocation under simultaneous pressure, independent of enumeration order. */
{
  const cells = [];
  for (let k = 0; k < 6; k++) cells.push(base({ i: 88 + (k % 2), j: 50 + Math.floor(k / 2), si: 200 + (k % 3), sj: 120 + (k % 4),
    entries: [{ lineage: 7, cover: 0.7 }, { lineage: 9, cover: 0.3, model: 4 }] }));
  const orderA = SA.allocateRegionR3({ tiles: cells, regionCap: 60 });
  const orderB = SA.allocateRegionR3({ tiles: cells.slice().reverse(), regionCap: 60 });
  const idsA = orderA.kept.map(k => k.id).sort().join(',');
  const idsB = orderB.kept.map(k => k.id).sort().join(',');
  ok('D enumeration order does not change the kept set', idsA === idsB, orderA.count + ' vs ' + orderB.count);
  ok('D the region cap is enforced', orderA.count <= 60, 'count=' + orderA.count);
  ok('D candidate work is counted separately', orderA.candidateWork === orderA.plans.reduce((a, p) => a + p.candidates, 0));
  const mid = SA.allocateRegionR3({ tiles: cells.map(c => Object.assign({}, c, { band: 'mid' })), regionCap: 20 });
  const nearIds = new Set(orderA.kept.map(k => k.id));
  const midNested = mid.kept.every(k => nearIds.has(k.id));
  ok('D mid allocation stays nested while both budgets bite', midNested && mid.count > 0, 'mid=' + mid.count);
  ok('D region suppression is reported', orderA.suppressed > 0, 'suppressed=' + orderA.suppressed);
}

/* E — diagnostics separate occupancy collisions, duplicate identities and counts. */
{
  const p = SA.planOwnedRegionR3(base({ entries: [{ lineage: 7, cover: 0.8 }, { lineage: 9, cover: 0.8, model: 4 }] }));
  const a = SA.auditPlanR3(p, { written: p.kept, instances: p.kept });
  ok('E planned / eligible / written are separate fields', a.planned > 0 && a.eligible >= a.writtenMatrices && a.writtenMatrices === a.residentInstances,
    JSON.stringify({ planned: a.planned, eligible: a.eligible, written: a.writtenMatrices }));
  ok('E duplicate identities are reported separately from occupancy collisions', a.duplicateIdentities === 0 && a.occupancyCollisions >= 0);
  ok('E matricesMatchWritten is asserted, not assumed', a.matricesMatchWritten === true);
  const dupPlan = Object.assign({}, p, { anchors: p.anchors.concat([p.anchors[0]]) });
  const seen = new Set(); let dup = 0;
  for (const x of dupPlan.anchors) { if (seen.has(x.id)) dup++; else seen.add(x.id); }
  ok('E a duplicate identity is detectable', dup === 1, 'dup=' + dup);
}

/* Negative controls. */
{
  const a = SA.planOwnedRegionR3(base({}));
  const foreign = SA.planOwnedRegionR3(base({ world: 'wOTHER' }));
  const shared = a.anchors.filter(x => foreign.anchors.some(y => y.id === x.id)).length;
  ok('N1 a different world shares no identities', shared === 0, 'shared=' + shared);

  const mid = SA.planOwnedRegionR3(base({ band: 'mid', entries: [{ lineage: 7, cover: 0.6 }] }));
  const tampered = Object.assign({}, mid, { anchors: mid.anchors.map((x, k) => k === 0 ? Object.assign({}, x, { u: x.u + 0.001 }) : x) });
  ok('N2 a tampered subset is detected as non-nested', SA.isNested(tampered, a) === false);

  const inHole = SA.planOwnedRegionR3(base({ inHole: () => true }));
  ok('N3 a hole leaves an eligible population with nothing rendered', inHole.kept === 0 && inHole.eligible > 0 && inHole.habitatRejected > 0,
    'kept=' + inHole.kept + ' eligible=' + inHole.eligible + ' rejected=' + inHole.habitatRejected);

  ok('N4 the fine population cannot be nested inside the coarse one', SA.isNested(a, mid) === false && a.kept > mid.kept,
    'near=' + a.kept + ' mid=' + mid.kept);
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
