/* t_m6_rep01_anchors_r2.js — M6-REP-01 Revision 2: geographic ownership, vegetation-scale density, morphology,
 * simultaneous budgets and the page integration contract. Node only; no browser rendering is claimed.
 *
 * Fixture: the real canonical grid (W = 144, H = 72), a model cell of 109,000 m × 68,000 m, and dyadic subdivisions as
 * the renderer uses. The mid tile (nw = 128, si = 31, sj = 15) covers the same ground as a 32 × 32 block of near tiles
 * (nw = 4096), which is what makes an equal-geography comparison possible.
 */
'use strict';
const SA = require('../spike2/stable-anchors.js');

let pass = 0, fail = 0;
function ok(cond, name, detail) {
  if (cond) { pass++; console.log('PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-9 : eps);

const WORLD = 'w424242';
const W = 144, H = 72;
const CELL_W = 109000, CELL_H = 68000;
const ENTRIES = [{ lineage: 11, cover: 0.9, model: 0 }, { lineage: 12, cover: 0.3, model: 2 }];
const base = { world: WORLD, worldW: W, i: 40, j: 30, cellWM: CELL_W, cellHM: CELL_H, entries: ENTRIES };
const nearTile = o => SA.planOwnedRegion(Object.assign({ nw: 4096, nh: 4096, si: 1000, sj: 1000, band: 'near', cap: 900 }, base, o));
const midTile = o => SA.planOwnedRegion(Object.assign({ nw: 128, nh: 128, si: 31, sj: 15, band: 'mid', cap: 900 }, base, o));

/* ---------- A. geographic ownership ---------- */
const t1 = nearTile({}), t2 = nearTile({ si: 1001 });
ok(t1.kept > 0 && t2.kept > 0, 'both neighbouring tiles have a population', t1.kept + ' / ' + t2.kept);

const ids1 = new Set(t1.anchors.map(a => a.id)), ids2 = new Set(t2.anchors.map(a => a.id));
const shared = [...ids1].filter(id => ids2.has(id));
ok(shared.length === 0, 'no id is rendered by two resident tiles', 'shared ' + shared.length, );

const own = SA.auditOwnership([{ key: 't1', ids: [...ids1] }, { key: 't2', ids: [...ids2] }]);
ok(own.duplicates === 0, 'ownership audit reports one owner per id', own.ids + ' ids');

const bad = SA.auditOwnership([{ key: 't1', ids: ['x|1', 'x|2'] }, { key: 't2', ids: ['x|2'] }]);
ok(bad.duplicates === 1, 'control: a duplicated id across tiles is detected', JSON.stringify(bad.sample));

ok(t1.anchors.every(a => a.lu >= 0 && a.lu < 1 && a.lv >= 0 && a.lv < 1), 'every anchor lies inside the tile rendering it');

let worstBack = 0;
for (const a of t1.anchors) {
  worstBack = Math.max(worstBack, Math.abs((a.lu + 1000) / 4096 - a.u), Math.abs((a.lv + 1000) / 4096 - a.v));
}
ok(worstBack < 1e-12, 'canonical position reconstructs from tile-local position', 'worst ' + worstBack.toExponential(2));

const a0 = t1.anchors[0];
const wrong = (1001 + a0.u) / 4096;                      // Revision 1's mapping
ok(!near(wrong, a0.u, 1e-6), 'control: the old (si + u)/nw mapping is detectably wrong', wrong.toFixed(4) + ' vs ' + a0.u.toFixed(4));

/* Ownership holes belong to the nested tile. */
const inHoleHalf = (u, v) => u > 0.5;
const outer = nearTile({ inHole: inHoleHalf });
ok(outer.habitatRejected > 0, 'anchors inside an ownership hole are rejected by the outer tile', 'rejected ' + outer.habitatRejected);
ok(outer.anchors.every(a => a.lu <= 0.5), 'no hole anchor is rendered by the outer tile', 'kept ' + outer.kept);

/* ---------- B. density at vegetation scale ---------- */
const area = (CELL_W / 4096) * (CELL_H / 4096);
const target = area * SA.NEAR_PER_M2 * 0.9;
const keptDense = t1.perLineage[0].kept;
ok(SA.SUB_M === 4, 'canonical sub-bucket is 4 m', 'SUB_M ' + SA.SUB_M);
ok(keptDense > 0, 'a dense fixture has a non-empty local population', keptDense + ' anchors');
ok(Math.abs(keptDense - target) <= Math.max(4, target * 0.7), 'density tracks the qualified planner within a factor',
  keptDense + ' vs ~' + target.toFixed(1) + ' in ' + area.toFixed(0) + ' m²');
const buckets = Math.ceil(area / (SA.SUB_M * SA.SUB_M)) + 8;
ok(t1.candidates <= buckets, 'candidate work is bounded by the tile area', t1.candidates + ' candidates for ' + area.toFixed(0) + ' m²');

const emptyPlan = nearTile({ entries: [{ lineage: 13, cover: 0, model: 1 }] });
ok(emptyPlan.kept === 0, 'control: zero cover renders nothing', 'kept ' + emptyPlan.kept);
ok(t1.perLineage[1].kept < t1.perLineage[0].kept, 'less cover yields fewer representatives', t1.perLineage[1].kept + ' < ' + t1.perLineage[0].kept);
ok(t1.candidates === t1.perLineage[0].candidates, 'candidate count is not multiplied per lineage', t1.candidates + ' buckets');

/* ---------- C. morphology belongs to the anchor ---------- */
const M = midTile({});
ok(M.kept > 0, 'mid tile has a population', M.kept + ' anchors');

/* Equal geography: the 32 × 32 near block at si 992..1023, sj 480..511. */
const fineIds = new Set(), fineById = new Map();
let fineKept = 0;
for (let sy = 480; sy <= 511; sy++) for (let sx = 992; sx <= 1023; sx++) {
  const p = nearTile({ si: sx, sj: sy, cap: 900 });
  fineKept += p.kept;
  for (const a of p.anchors) { fineIds.add(a.id); fineById.set(a.id, a); }
}
ok(fineKept === fineIds.size, 'fine tiles never duplicate an id among themselves', fineKept + ' rendered / ' + fineIds.size + ' unique');

let morph = 0, morphChecked = 0, moveMax = 0;
for (const a of M.anchors) {
  const b = fineById.get(a.id);
  if (!b) continue;
  morphChecked++;
  if (b.rotation === a.rotation && b.scale === a.scale && b.model === a.model) morph++;
  moveMax = Math.max(moveMax, Math.abs(b.u - a.u), Math.abs(b.v - a.v));
}
ok(morphChecked > 0, 'mid-band anchors are produced by the near-band tiles too', morphChecked + ' compared');
ok(morph === morphChecked, 'rotation, scale, model and lineage survive the band change', morph + '/' + morphChecked);
ok(moveMax === 0, 'retained representatives do not move horizontally across bands', 'max displacement ' + moveMax);
ok(M.bandShare < 1 && near(M.bandShare, SA.MID_PER_M2 / SA.NEAR_PER_M2), 'presentation share comes from the declared band',
  'share ' + M.bandShare.toFixed(4));

/* ---------- D. nesting under simultaneous budget pressure ---------- */
ok(fineIds.size > M.anchors.length, 'fine population is the larger set', fineIds.size + ' > ' + M.anchors.length);
const notNested = M.anchors.filter(a => !fineIds.has(a.id));
ok(notNested.length === 0, 'mid set is nested in the fine set', 'missing ' + notNested.length + ' of ' + M.anchors.length);

const nearCap = 12, midCap = 6;
const finePressureIds = new Set();
let nearSuppressed = 0, nearKept = 0;
for (let sy = 480; sy <= 511; sy++) for (let sx = 992; sx <= 1023; sx++) {
  const p = nearTile({ si: sx, sj: sy, cap: nearCap });
  nearKept += p.kept; nearSuppressed += p.suppressed;
  for (const a of p.anchors) finePressureIds.add(a.id);
}
const M2 = midTile({ cap: midCap });
ok(M2.kept === midCap && M2.suppressed > 0, 'mid budget is binding and suppression recorded', M2.kept + ' kept, ' + M2.suppressed + ' suppressed');
ok(nearSuppressed > 0, 'near budgets are binding at the same time', 'suppressed ' + nearSuppressed + ' across 1,024 tiles');
const missingUnderPressure = M2.anchors.filter(a => !finePressureIds.has(a.id));
ok(missingUnderPressure.length === 0, 'nested while both budgets actively constrain',
  M2.kept + ' mid anchors checked, missing ' + missingUnderPressure.length);

/* Negative control: a foreign id is detected, so the nesting assertion can fail. */
const foreign = [{ id: 'w424242|40,30|L11|B0.0' }].filter(a => !finePressureIds.has(a.id));
ok(foreign.length === 1, 'control: a non-nested id is detected', foreign[0].id);

/* ---------- E. render contract, world identity, wrap ---------- */
const rendered = SA.renderEntries(M.anchors, () => 1234.5);
ok(rendered.length === M.anchors.length, 'every anchor got a matrix', rendered.length + '/' + M.anchors.length);
ok(rendered.every(r => Number.isFinite(r.position.y) && Number.isFinite(r.rotationY) && Number.isFinite(r.scale)),
  'matrices carry finite position, rotation and scale');
const renderedIds = new Set(rendered.map(r => r.id));
ok(M.anchors.every(a => renderedIds.has(a.id)), 'no anchor is reported rendered without a matrix');

const noGround = SA.renderEntries(M.anchors, () => null);
ok(noGround.length === 0 && rendered.length > 0, 'control: no owned surface means no rendered id', 'rendered ' + noGround.length);

const otherWorld = SA.planOwnedRegion(Object.assign({}, base, { world: 'w999', nw: 128, nh: 128, si: 31, sj: 15, band: 'mid', cap: 900 }));
ok(otherWorld.anchors.filter(a => renderedIds.has(a.id)).length === 0, 'control: anchors from another world share no identity');

const audit = SA.audit(M);
ok(audit.duplicates === 0, 'no duplicate identities inside a plan', audit.unique + ' unique of ' + audit.anchors);

const am = SA.planOwnedRegion(Object.assign({}, base, { nw: 128, nh: 128, si: 31, sj: 15, band: 'mid', cap: 900, i: -1 }));
const wrap143 = SA.planOwnedRegion(Object.assign({}, base, { nw: 128, nh: 128, si: 31, sj: 15, band: 'mid', cap: 900, i: 143 }));
ok(am.cell.i === 143, 'the antimeridian addresses one cell from both sides', 'i ' + am.cell.i);
ok(am.anchors.length === wrap143.anchors.length && am.anchors.every((a, n) => a.id === wrap143.anchors[n].id),
  'wrapped requests mint identical identities', am.anchors.length + ' / ' + wrap143.anchors.length);
ok(am.anchors.every(a => a.id.indexOf('|143,') > 0), 'identity uses the wrapped cell index');
ok(am.anchors.every((a, n) => a.u === wrap143.anchors[n].u && a.v === wrap143.anchors[n].v), 'wrapped requests keep identical positions');

const hi = SA.planOwnedRegion(Object.assign({}, base, { j: 1, nw: 128, nh: 128, si: 31, sj: 0, band: 'mid', cap: 900 }));
ok(hi.kept > 0 && hi.anchors.every(a => Number.isFinite(a.u) && Number.isFinite(a.v)), 'high latitude keeps finite anchors', hi.kept + ' anchors');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
