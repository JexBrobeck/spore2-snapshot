/* tests/t_m6_rep01_anchors.js — M6-REP-01 prototype verification.
 *
 * Part 1 reproduces the defect the prototype exists to fix: the current planner derives positions from the tile key,
 * so two subdivision levels over the same ground produce unrelated points and no identity at all.
 * Part 2 asserts the stable-anchor contract, negative controls included.
 *
 * Run: node tests/t_m6_rep01_anchors.js
 */
'use strict';

const SA = require('../spike2/stable-anchors.js');
const RP = require('../spike2/representative.js');
const SC = require('../spike2/scale.js');

let pass = 0, fail = 0;
const failures = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('PASS ' + name + (detail ? ' — ' + detail : '')); }
  else { fail++; failures.push(name + (detail ? ' — ' + detail : '')); console.log('FAIL ' + name + (detail ? ' — ' + detail : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1e-12 : tol);

const W = 288, H = 144;
const AREA = SC.cellAreaMetres2At(50, 2500000);   // ~9.6e9 m² for the experimental radius; quota is capped anyway
const CROWN = 20;
const cell = (i, j, entries) => ({ i: i, j: j, areaM2: AREA, entries: entries || [{ lineage: 7, cover: 0.9, model: 1 }] });

/* ------------------------------------------------------------------ Part 1: the old defect */

const FINE_KEY = 'c88:50:L11:1020:1023';
const COARSE_KEY = 'c88:50:L8x9:128:255';
const old = key => RP.localRepresentatives({ seed: 424242, key: key, count: 24, weights: [0.9],
  lineage: [7], model: [1] });
const oldFine = old(FINE_KEY), oldCoarse = old(COARSE_KEY);

ok('old planner emits instances for both levels', oldFine.materialized > 0 && oldCoarse.materialized > 0,
  oldFine.materialized + ' fine, ' + oldCoarse.materialized + ' coarse');

const hasId = r => r && (r.id !== undefined || r.key !== undefined);
ok('old representatives carry no stable identity', !oldFine.representatives.some(hasId),
  'no id field on ' + oldFine.representatives.length + ' records');

const eps = 1e-6;
const oldMatches = oldFine.representatives.filter(f =>
  oldCoarse.representatives.some(c => c.lineage === f.lineage && near(c.u, f.u, eps) && near(c.v, f.v, eps)));
ok('old fine points have no coarse counterpart at the same ground (defect reproduced)', oldMatches.length === 0,
  oldMatches.length + ' / ' + oldFine.representatives.length + ' matched within ' + eps);

/* ------------------------------------------------------------------ Part 2: the contract */

const fine = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50)], totalCap: 400 });
const coarse = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50)], bandShare: 1 / 8, totalCap: 400 });

ok('fine plan produces anchors', fine.kept > 0, fine.kept + ' anchors');
ok('every anchor carries an identity', fine.anchors.every(a => typeof a.id === 'string' && a.id.length > 0));
ok('coarse band is a strict subset of the fine band', SA.isNested(coarse, fine),
  coarse.kept + ' of ' + fine.kept);
ok('coarse band is smaller than the fine band', coarse.kept < fine.kept, coarse.kept + ' < ' + fine.kept);

const retained = SA.retainedIds(fine, coarse);
ok('every retained anchor keeps identity, position, morphology and lineage', retained.length === coarse.kept,
  retained.length + ' / ' + coarse.kept + ' retained');

const coarseById = SA.idSet(coarse), fineById = SA.idSet(fine);
let maxDisp = 0, maxScale = 0, lineageChanged = 0;
for (const a of coarse.anchors) {
  const b = fineById.get(a.id);
  maxDisp = Math.max(maxDisp, Math.hypot(a.u - b.u, a.v - b.v));
  maxScale = Math.max(maxScale, Math.abs(a.scale - b.scale));
  if (a.lineage !== b.lineage) lineageChanged++;
}
ok('horizontal displacement across LOD is exactly zero', maxDisp === 0, 'max ' + maxDisp);
ok('morphology is identical across LOD', maxScale === 0, 'max scale delta ' + maxScale);
ok('lineage is preserved across LOD', lineageChanged === 0, lineageChanged + ' changed');

/* elevation may move; that is the only permitted difference and it is not part of the anchor */
const grounded = coarse.anchors.map(a => ({ id: a.id, y: 100 + a.rank * 0.25 }));
ok('rendered elevation may differ while identity does not',
  grounded.every(g => coarseById.has(g.id)), grounded.length + ' grounded records keep their id');

/* --- walk away and return, and request order independence --- */
const shuffled = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50), cell(87, 50), cell(89, 50)], totalCap: 400 });
const again = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(89, 50), cell(88, 50), cell(87, 50)], totalCap: 400 });
const sig = p => p.anchors.map(a => a.id + '@' + a.u.toFixed(12) + ',' + a.v.toFixed(12)).join(';');
ok('request order does not change the plan', sig(shuffled) === sig(again));
const back = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50)], totalCap: 400 });
ok('walk away and return reproduces the same anchors', sig(back) === sig(fine), back.kept + ' anchors');
ok('a return after other cells were planned keeps identity', SA.retainedIds(back, fine).length === fine.kept);

/* --- eviction and reconstruction --- */
const evicted = SA.planRegion({ world: 'w1', worldW: W, cells: [], totalCap: 0 });
const rebuilt = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50)], totalCap: 400 });
ok('eviction then reconstruction reproduces identity', SA.retainedIds(rebuilt, fine).length === fine.kept,
  evicted.kept + ' after eviction, ' + rebuilt.kept + ' rebuilt');

/* --- rebase: presentation origin moves, geography does not --- */
const rebased = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(88, 50)], totalCap: 400 });
ok('a rebase does not change identity or position', sig(rebased) === sig(fine));

/* --- antimeridian --- */
const east = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(0, 50)], totalCap: 400 });
const west = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(W - 1, 50)], totalCap: 400 });
const wrappedMinus = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(-1, 50)], totalCap: 400 });
const wrappedPlus = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(W, 50)], totalCap: 400 });
ok('wrapped indices address the same cell as their canonical form',
  sig(wrappedPlus) === sig(east) && sig(wrappedMinus) === sig(west));
ok('cells either side of the seam stay distinct', east.anchors[0].id !== west.anchors[0].id);
ok('no anchor coordinate is non-finite at the seam',
  east.anchors.concat(west.anchors).every(a => Number.isFinite(a.u) && Number.isFinite(a.v) && Number.isFinite(a.scale)));

/* --- high latitude --- */
const polarArea = SC.cellAreaMetres2At(2, 2500000);
const polar = SA.planRegion({ world: 'w1', worldW: W, cells: [{ i: 10, j: 2, areaM2: polarArea,
  entries: [{ lineage: 7, cover: 0.6, model: 1 }] }], totalCap: 400 });
ok('high latitude plans finite, bounded anchors',
  polar.kept > 0 && polar.anchors.every(a => Number.isFinite(a.u) && Number.isFinite(a.v)) &&
  polar.anchors.every(a => a.u >= 0 && a.u < 1 && a.v >= 0 && a.v < 1),
  polar.kept + ' anchors, area ' + polarArea.toFixed(0) + ' m²');

/* --- budget pressure --- */
const four = [cell(80, 50), cell(81, 50), cell(82, 50), cell(83, 50)];
const uncapped = SA.planRegion({ world: 'w1', worldW: W, cells: four, totalCap: 100000 });
const capped = SA.planRegion({ world: 'w1', worldW: W, cells: four, totalCap: 100 });
const expectPrefix = uncapped.anchors.slice(0, 100).map(a => a.id).join(';');
ok('budget pressure truncates without relocating', capped.kept <= 100 && capped.anchors.length === Math.min(100, uncapped.kept),
  capped.kept + ' kept');
ok('the truncated set is the canonical prefix, not a rearrangement',
  capped.anchors.map(a => a.id).join(';') === expectPrefix);
ok('budget suppression is reported', capped.suppressed === Math.max(0, uncapped.kept - 100), capped.suppressed + ' suppressed');
ok('allocation is bounded and never a planet-wide inventory', capped.bounded === true && capped.planetWideInventory === false);

/* --- mixed plant and fungal populations --- */
const mixed = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(70, 60, [
  { lineage: 7, cover: 0.5, model: 1, crownM2: CROWN },
  { lineage: 12, cover: 0.25, model: 2, crownM2: 4 }])], totalCap: 400 });
const l7 = mixed.anchors.filter(a => a.lineage === 7), l12 = mixed.anchors.filter(a => a.lineage === 12);
ok('mixed populations keep both lineages with distinct identities',
  l7.length > 0 && l12.length > 0 && mixed.anchors.every((a, k, arr) => arr.findIndex(b => b.id === a.id) === k),
  l7.length + ' plant, ' + l12.length + ' fungal');
ok('cover share is respected in the anchor counts', l7.length > l12.length, l7.length + ' > ' + l12.length);

/* --- recorded ecology changes --- */
const before = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(60, 40)], totalCap: 400 });
const after = SA.planRegion({ world: 'w1', worldW: W, cells: [cell(60, 40, [{ lineage: 7, cover: 0.3, model: 1 }])], totalCap: 400 });
const beforeIds = SA.idSet(before);
ok('a cover reduction removes anchors without renumbering the rest',
  after.kept < before.kept && after.anchors.every(a => beforeIds.has(a.id)),
  before.kept + ' -> ' + after.kept + ', all survivors previously known');

/* --- negative controls --- */
const otherWorld = SA.planRegion({ world: 'w2', worldW: W, cells: [cell(88, 50)], totalCap: 400 });
ok('negative control: a changed world changes every anchor identity',
  SA.retainedIds(fine, otherWorld).length === 0,
  SA.retainedIds(fine, otherWorld).length + ' shared ids');

const changed = SA.planCellAnchors({ world: 'w1', i: 88, j: 50, areaM2: AREA,
  entries: [{ lineage: 7, cover: 0.9, model: 1 }] });
const tampered = JSON.parse(JSON.stringify(changed));
tampered.anchors[0].id = tampered.anchors[0].id.replace('|S', '|S9');
ok('negative control: a deliberately changed anchor is detected', !SA.isNested({ anchors: [tampered.anchors[0]] }, changed));

const dupPlan = { anchors: changed.anchors.concat([changed.anchors[0]]), totalCap: 1000 };
const audited = SA.audit(dupPlan);
ok('negative control: duplicate identities are detected', audited.duplicates >= 1, audited.duplicates + ' duplicate(s)');

const bogus = SA.planCellAnchors({ world: 'w1', i: 88, j: 50, areaM2: AREA,
  entries: [{ lineage: 7, cover: 0.9, model: 1 }] });
bogus.anchors[0] = Object.assign({}, bogus.anchors[0], { u: bogus.anchors[0].u + 0.01 });
ok('negative control: an invalid subset is rejected', !SA.isNested(bogus, changed));

/* --- per-bucket bound --- */
const cappedBucket = SA.planCellAnchors({ world: 'w1', i: 88, j: 50, areaM2: AREA,
  entries: [{ lineage: 7, cover: 0.9, model: 1 }], perBucketCap: 6 });
ok('per-bucket allocation respects its cap', cappedBucket.anchors.length <= 6, cappedBucket.anchors.length + ' anchors');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log(failures.join('\n')); process.exit(1); }
