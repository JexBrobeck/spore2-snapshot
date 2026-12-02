/* tests/t_aod_flora_budget.js — AOD-002 FL-03, tree geometry budgets.
 *
 * Node-only, no dependencies. This is the executable form of the 312-case sweep that was reported in the FL-03
 * delivery, plus the exact historical regression fixture from AOD-002-AUDIT-02. What it checks, and why:
 *
 *   A. The historical fixture: budget 64 was 69 triangles at the freeze, 84 at the audited head, and both the reported
 *      56 and the 64-with-custom-trunk-sides case must now sit at or under the requested budget. The exact numbers are
 *      pinned so a silent reconstruction of the overshoot fails here rather than in a delivery.
 *   B. The sweep: every species x LOD x boundary budget emits no more than its effective budget. This is the claim the
 *      delivery made; a claim that only exists in prose cannot regress.
 *   C. The floor: a request below the smallest representable tree is raised to 16 and says so in `stats.budgetFallback`,
 *      so a caller with a strict external limit can see that its request was not honoured as written.
 *
 * Run: node tests/t_aod_flora_budget.js
 */

import assert from 'node:assert/strict';

import { treeSpec, treeGeometry, plantSpec, plantGeometry, SPECIES, SPECIES_NAMES, LOD_BUDGETS } from '../spike2/procedural/flora.js';

/* `treeSpec` serves the woody families only. Ferns, grass and groundcover are `plantSpec`'s job (FL-04), so the sweep is
 * defined over the eight tree/shrub species rather than every name in SPECIES_NAMES — the earlier reported sweep counted
 * only the attempts that succeeded, which happened to be the same 312 and hid the refused herbaceous cases. */
const WOODY = SPECIES_NAMES.filter(name => SPECIES[name].family === 'tree' || SPECIES[name].family === 'shrub');

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); }
  catch (err) { failed += 1; console.log('FAIL ' + name + '\n     ' + (err && err.message)); }
}

/* The exact fixture AOD-002-AUDIT-02 used. No explicit species: the morphology is derived from the habitat, which is why
 * this case emits 56 while an explicit `species: 'broadleaf'` fixture of the same budget emits 44 (different leaf style
 * and quad count). Both are recorded so neither number can be quoted out of context again. */
const FIXTURE = { light: 0.95, moisture: 0.95, wind: 0.2 };

check('historical fixture, budget 64, emits 56 and never more than 64', () => {
  const spec = treeSpec(4211, { ...FIXTURE, budget: 64 });
  const geo = treeGeometry(spec);
  assert.equal(spec.budget, 64);
  assert.ok(geo.triangles <= 64, `emitted ${geo.triangles}`);
  assert.equal(geo.triangles, 56);
  assert.equal(geo.triangles, spec.stats.emittedTriangles);
  assert.equal(spec.stats.budgetMet, true);
});

check('historical fixture, budget 64 with trunkSides 12, emits 64 and never more than 64', () => {
  const spec = treeSpec(4211, { ...FIXTURE, budget: 64, trunkSides: 12 });
  const geo = treeGeometry(spec);
  assert.ok(geo.triangles <= 64, `emitted ${geo.triangles}`);
  assert.equal(geo.triangles, 64);
  assert.ok(spec.stats.prunedGenerations >= 1, 'the skeleton had to be pruned to fit');
});

/* The 44 quoted in the implementation commit came from this fixture: an explicit broadleaf with no habitat props, so it
 * takes the default light/moisture/wind and a different leaf style from the audit fixture above. Same budget, a
 * different organism, both under the cap. */
check('explicit broadleaf with default habitat, budget 64, emits 44 (the commit-message fixture)', () => {
  const spec = treeSpec(4211, { species: 'broadleaf', budget: 64 });
  const geo = treeGeometry(spec);
  assert.ok(geo.triangles <= 64, `emitted ${geo.triangles}`);
  assert.equal(geo.triangles, 44);
});

check('budget below the floor is raised to 16 and reported, not silently honoured', () => {
  const spec = treeSpec(4211, { ...FIXTURE, budget: 8 });
  const geo = treeGeometry(spec);
  assert.equal(spec.budget, 16);
  assert.deepEqual(spec.stats.budgetFallback, { requested: 8, applied: 16 });
  assert.equal(geo.triangles, 16);
});

/* The boundary budgets already include every LOD default (1800, 700, 220), so appending `LOD_BUDGETS[lod]` again would
 * execute 24 configurations twice. The sweep runs the distinct set and states the duplicates it removed. */
const BOUNDARY = [16, 24, 32, 48, 64, 80, 100, 150, 220, 400, 700, 1800];
const BUDGETS = [...new Set([...BOUNDARY, ...Object.values(LOD_BUDGETS)])];
const DUPLICATES = 8 * Object.values(LOD_BUDGETS).length;

check('sweep: 288 unique configurations across every woody species, LOD and boundary budget never exceed their budget', () => {
  let cases = 0, over = [];
  assert.equal(WOODY.length, 8);
  assert.equal(BUDGETS.length, 12);
  assert.equal(DUPLICATES, 24);
  for (const species of WOODY) {
    for (const lod of [0, 1, 2]) {
      for (const budget of BUDGETS) {
        const spec = treeSpec(4211, { species, lod, budget });
        const geo = treeGeometry(spec);
        cases += 1;
        if (geo.triangles > spec.budget) over.push(`${species} lod ${lod} budget ${budget}: ${geo.triangles}`);
        if (geo.triangles !== spec.stats.emittedTriangles) over.push(`${species} lod ${lod}: stats disagree`);
      }
    }
  }
  assert.equal(cases, 288, `attempted ${cases}, refused ${8 * 3 * 12 - cases}`);
  assert.deepEqual(over, []);
});

check('sweep: the detail ladder survives enforcement (lod 0 > lod 1 > lod 2)', () => {
  const tris = [0, 1, 2].map(lod => treeGeometry(treeSpec(4211, { species: 'broadleaf', lod })).triangles);
  assert.ok(tris[0] > tris[1] && tris[1] > tris[2], `ladder collapsed: ${tris.join(' > ')}`);
});

check('foliage is reserved before leaves are chosen, and the reserve is reported', () => {
  for (const budget of [64, 220, 700]) {
    const spec = treeSpec(4211, { ...FIXTURE, budget });
    assert.ok(spec.stats.leafReserve >= 0 && spec.stats.leafReserve <= Math.floor(budget * 0.25),
      `reserve ${spec.stats.leafReserve} outside 0..25% of ${budget}`);
  }
});

/* FL-04: the herbaceous path carried a declared budget and ignored it. These checks are the same shape as the tree
 * sweep, over the three plant kinds, every LOD and budgets from the floor upward. */
const PLANT_KINDS = ['fern', 'grass', 'groundcover'];
const PLANT_BUDGETS = [2, 3, 8, 16, 32, 64, 128, 240, 512, 1200];

check('FL-04 sweep: 90 herbaceous configurations never exceed their budget', () => {
  let cases = 0, over = [];
  for (const kind of PLANT_KINDS) {
    for (const lod of [0, 1, 2]) {
      for (const budget of PLANT_BUDGETS) {
        const spec = plantSpec(4211, { kind, lod, budget });
        const geo = plantGeometry(spec);
        cases += 1;
        if (geo.triangles > spec.budget) over.push(`${kind} lod ${lod} budget ${budget}: ${geo.triangles}`);
        if (geo.triangles !== spec.stats.emitted) over.push(`${kind} lod ${lod}: stats disagree`);
      }
    }
  }
  assert.equal(cases, 90);
  assert.deepEqual(over, []);
});

check('FL-04: declared budgets are now the effective ones, and the default geometry is unchanged', () => {
  const expected = { fern: 256, grass: 112, groundcover: 112 };
  for (const kind of PLANT_KINDS) {
    const spec = plantSpec(4211, { kind, lod: 0 });
    const geo = plantGeometry(spec);
    assert.equal(geo.triangles, expected[kind], `${kind} default changed`);
    assert.ok(geo.triangles <= spec.budget);
    assert.equal(spec.stats.budgetMet, true);
    assert.equal(spec.stats.prunedItems, 0, 'the default path must not be thinned');
  }
});

check('FL-04: a tight budget is met exactly by thinning, not by overrunning', () => {
  for (const kind of PLANT_KINDS) {
    const spec = plantSpec(4211, { kind, lod: 0, budget: 8 });
    const geo = plantGeometry(spec);
    assert.equal(geo.triangles, 8, `${kind} emitted ${geo.triangles}`);
    assert.ok(spec.stats.prunedItems > 0);
  }
});

check('FL-04: a request below the two-triangle floor is raised and recorded', () => {
  for (const kind of PLANT_KINDS) {
    const spec = plantSpec(4211, { kind, lod: 0, budget: 1 });
    assert.deepEqual(spec.stats.budgetFallback, { requested: 1, applied: 2 });
    assert.equal(plantGeometry(spec).triangles, 2);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
