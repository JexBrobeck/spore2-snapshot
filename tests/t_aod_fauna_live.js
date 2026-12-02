/* tests/t_aod_fauna_live.js — AOD-002 WP-03c checks for the recorded-animal adapter.
 *
 * Plain Node, no framework: `node tests/t_aod_fauna_live.js`. Prints "N passed, M failed" and exits 1 on failure.
 * Everything here is source-level and renderer-free: the browser integration is exercised separately, because a passing
 * adapter does not prove that anything is drawn, grounded or animated.
 */

import assert from 'node:assert/strict';
import * as FR from '../spike2/procedural/fauna-record.js';
import { PLAN_CONTRACTS } from '../spike2/procedural/animation.js';
import { anatomy, budget } from '../spike2/procedural/fauna.js';
import { bodyParts } from '../spike2/procedural/fauna-body.js';

let passed = 0;
let failed = 0;
const failures = [];

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (err) {
    failed++;
    failures.push({ name, message: err.message });
    console.log(`FAIL ${name}: ${err.message}`);
  }
}

const L0 = () => ({ digest: 1, limbs: 2, ends: 1, tail: 1, reach: 0, breath: 1, eyes: 1, skin: 0, size: 1, brain: 1, social: 1 });
const animal = (id, over, extra) => {
  const L = Object.assign(L0(), over || {});
  return Object.assign({ id: id, animal: true, name: 'a' + id, L: L, diet: 'herb', pop: 12,
    land: L.breath >= 1 && L.limbs >= 2, viable: true }, extra || {});
};

/* ---------------------------------------------------------------- plan and contact */

check('recorded limb level maps to the four reachable plans and no other', () => {
  assert.equal(FR.planFor({ limbs: 0 }).plan, 'serpent');
  assert.equal(FR.planFor({ limbs: 1 }).plan, 'serpent');
  assert.equal(FR.planFor({ limbs: 2 }).plan, 'quadruped');
  assert.equal(FR.planFor({ limbs: 3 }).plan, 'flyer');
  assert.equal(FR.planFor({ limbs: 4 }), null);
  assert.equal(FR.planFor({ limbs: -1 }), null);
  assert.equal(FR.planFor({}), null);
  assert.equal(FR.planFor(null), null);
  assert.deepEqual(FR.UNREACHABLE_PLANS.slice().sort(), ['biped', 'hexapod']);
});

check('the plan is the record, not the diet or the name', () => {
  for (const diet of ['herb', 'omni', 'carn']) {
    assert.equal(FR.planFor({ limbs: 2, diet: diet }).plan, 'quadruped');
  }
});

check('contact follows the recorded land test, with wings airborne', () => {
  assert.equal(FR.contactFor(animal(1, { limbs: 2, breath: 1 })), 'land');
  assert.equal(FR.contactFor(animal(2, { limbs: 1, breath: 1 })), 'water');   // fins: the record says not land
  assert.equal(FR.contactFor(animal(3, { limbs: 0, breath: 0 })), 'water');
  assert.equal(FR.contactFor(animal(4, { limbs: 3, breath: 1 })), 'air');
});

check('mass comes from the recorded size level and a flyer is clamped with a reason', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(s => FR.massFor(animal(1, { size: s })).base),
    [4, 90, 900, 900, 900]);
  const big = FR.massFor(animal(1, { limbs: 3, size: 2 }));
  assert.equal(big.mass, FR.FLYER_MASS_LIMIT);
  assert.equal(big.clamped, true);
  assert.equal(big.base, 900);
  const small = FR.massFor(animal(1, { limbs: 3, size: 0 }));
  assert.equal(small.clamped, false);
  assert.equal(small.mass, 4);
  assert.equal(small.source, 'derived-class');
});

check('tail level becomes segment count and reach lengthens the neck, both declared', () => {
  assert.equal(FR.anatomyOptionsFor(animal(1, { tail: 0 })).tailSegs, 0);
  assert.equal(FR.anatomyOptionsFor(animal(1, { tail: 1 })).tailSegs, 2);
  assert.equal(FR.anatomyOptionsFor(animal(1, { tail: 2 })).tailSegs, 3);
  const shortNeck = FR.anatomyOptionsFor(animal(1, { reach: 0 })).neck;
  const longNeck = FR.anatomyOptionsFor(animal(1, { reach: 2 })).neck;
  assert.ok(longNeck > shortNeck);
});

check('fauna.anatomy honours the tail and neck options without changing the defaults', () => {
  const base = anatomy('opt', 'quadruped');
  const noTail = anatomy('opt', 'quadruped', { tailSegs: 0 });
  const longNeck = anatomy('opt', 'quadruped', { neck: 1.18 });
  assert.equal(base.bones.filter(b => /^tail/.test(b.name)).length, 3);
  assert.equal(noTail.bones.filter(b => /^tail/.test(b.name)).length, 0);
  assert.equal(base.bones.length, anatomy('opt', 'quadruped').bones.length);
  const headBase = base.bones.find(b => b.name === 'head');
  const headLong = longNeck.bones.find(b => b.name === 'head');
  assert.ok(headLong.tail[2] > headBase.tail[2], 'the longer neck should put the head further forward');
  assert.equal(base.tailSegs, 3);
  assert.equal(noTail.tailSegs, 0);
  assert.equal(budget(noTail).bones, noTail.bones.length);
});

/* ---------------------------------------------------------------- selection and identity */

check('selection is independent of the order the records arrive in', () => {
  const list = [animal(11, { limbs: 2 }), animal(12, { limbs: 2, size: 2 }), animal(13, { limbs: 3 }),
    animal(14, { limbs: 0, land: false }), animal(15, { limbs: 2, tail: 0 })];
  const a = FR.selectForTile(list, 'tile:1:2', 3).map(p => p.species.id);
  for (let k = 0; k < 12; k++) {
    const shuffled = list.slice().sort(() => Math.random() - 0.5);
    assert.deepEqual(FR.selectForTile(shuffled, 'tile:1:2', 3).map(p => p.species.id), a);
  }
});

check('selection respects the cap, skips absent and non-viable lineages, and stays stable per tile', () => {
  const list = [animal(1), animal(2), animal(3), animal(4)];
  list.push(animal(5, {}, { pop: 0 }));
  list.push(animal(6, {}, { viable: false }));
  assert.equal(FR.selectForTile(list, 'k', 10).length, 4);
  assert.equal(FR.selectForTile(list, 'k', 2).length, 2);
  const once = FR.selectForTile(list, 'k', 4).map(p => p.species.id);
  const twice = FR.selectForTile(list, 'k', 4).map(p => p.species.id);
  assert.deepEqual(once, twice);
  assert.ok(FR.selectForTile(list, 'other', 4).length === 4);
});

check('a representative id is stable and is never an authoritative individual id', () => {
  const sp = animal(41);
  const id = FR.representativeId(sp, 'tile:a:b');
  assert.equal(id, 'fauna:41@tile:a:b:0');
  assert.equal(FR.representativeId(sp, 'tile:a:b'), id);
  /* WP-03c R3 (LIVE-02a): a slot argument no longer takes part in identity. R2 asserted
   * `representativeId(sp, 'tile:a:b', 2) === 'fauna:41@tile:a:b:2'`, which is the defect this revision corrects: the
   * slot was the admission index, so a suppressed neighbour renamed a survivor. The old expectation is recorded here
   * rather than deleted, so the change of contract is auditable. */
  assert.equal(FR.representativeId(sp, 'tile:a:b', 2), id);
  assert.notEqual(id, String(sp.id));
  const pick = FR.selectForTile([sp], 'tile:a:b', 1)[0];
  assert.equal(pick.id, FR.representativeId(sp, 'tile:a:b'));
  assert.notEqual(pick.id, 'fauna:' + sp.id);
});

check('fixture provenance is labelled as a fixture, and records as records', () => {
  assert.deepEqual(FR.provenanceFor(null), { provenance: 'derived-record', morphologySource: 'record' });
  assert.deepEqual(FR.provenanceFor('serpent'), { provenance: 'derived-fixture', morphologySource: 'fixture' });
  const sp = animal(7, { limbs: 1, breath: 0, land: false });
  assert.equal(FR.selectForTile([sp], 'k', 1)[0].planSource, 'derived-record');
  assert.equal(FR.selectForTile([sp], 'k', 1, 'serpent')[0].planSource, 'derived-fixture');
  /* A forced plan is applied to every admitted lineage, and it is labelled as a fixture rather than as the record. */
  const forced = FR.selectForTile([animal(8)], 'k', 1, 'serpent')[0];
  assert.equal(forced.plan, 'serpent');
  assert.equal(forced.planSource, 'derived-fixture');
});

/* ---------------------------------------------------------------- gait, colour, cost */

check('the chosen gait belongs to the plan contract, and plans without a diet gait say so', () => {
  const quad = animal(1, { limbs: 2 });
  for (const diet of ['herb', 'omni', 'carn']) {
    quad.diet = diet;
    const name = FR.gaitFor(quad, 'quadruped');
    assert.ok(PLAN_CONTRACTS.quadruped.gaits.includes(name), `${diet} gait ${name}`);
  }
  assert.equal(FR.gaitFor(animal(2, { limbs: 3 }), 'flyer'), null);
  assert.equal(FR.gaitFor(animal(3, { limbs: 0 }), 'serpent'), null);
});

check('colour is finite, and skin changes it without leaving range', () => {
  for (const skin of [0, 1, 2]) {
    for (const diet of ['herb', 'omni', 'carn']) {
      const c = FR.colourFor(animal(1, { skin: skin }, { diet: diet }));
      assert.equal(c.rgb.length, 3);
      for (const v of c.rgb) assert.ok(Number.isFinite(v) && v > 0 && v < 1, `${diet}/${skin}: ${v}`);
      assert.equal(c.source, 'derived-class');
    }
  }
  const thin = FR.colourFor(animal(1, { skin: 0 })).rgb;
  const fur = FR.colourFor(animal(1, { skin: 2 })).rgb;
  assert.notDeepEqual(thin, fur);
});

check('cost charges real part counts near and two proxy capsules far, and never goes negative', () => {
  assert.equal(FR.CAPSULE_TRIANGLES, 48);
  assert.equal(FR.PROXY_CAPSULES, 2);
  assert.equal(FR.PROXY_TRIANGLES, 96);
  assert.equal(FR.costPerOrganism(1200, true), 1200);
  assert.equal(FR.costPerOrganism(1200, false), 96);
  assert.equal(FR.costPerOrganism(-5, true), 0);
  assert.equal(FR.costPerOrganism(0, false), 96);
});

check('selection never invents a plan the records cannot support', () => {
  const pick = FR.selectForTile([animal(1, { limbs: 2 })], 'k', 1)[0];
  assert.equal(pick.plan, 'quadruped');
  assert.ok(!FR.UNREACHABLE_PLANS.includes(pick.plan));
  const every = FR.selectForTile([animal(1, { limbs: 0 }), animal(2, { limbs: 1 }), animal(3, { limbs: 3 })], 'k', 9);
  for (const p of every) assert.ok(['serpent', 'quadruped', 'flyer'].includes(p.plan), p.plan);
});


/* ---------------------------------------------------------------- R2: local ecology, identity, body */

const covered = (sp, cells) => {
  sp.cover = new Float32Array(64);
  for (const k of Object.keys(cells || {})) sp.cover[Number(k)] = cells[k];
  return sp;
};

check('a lineage is admitted only where it has recorded local coverage', () => {
  const a = covered(animal(101), { 5: 0.20 });
  const b = covered(animal(102), { 5: 0.05 });
  const none = covered(animal(103), { 5: 0 });
  const picks = FR.selectForTile([a, b, none], 'tile:ec', 10, { cell: 5 });
  assert.deepEqual(picks.map(p => p.lineage), [101, 102]);
  /* WP-03c R3 (LIVE-01a): the pick carries the record's own float32 value. R2 asserted `=== 0.20` here because it
   * rounded on the way out — the same rounding that turned a real sub-5e-7 cover into zero and suppressed the lineage.
   * The tolerance is float32 width, not a loosened threshold; `coverageDisplay` is the rounded form. */
  assert.ok(Math.abs(picks[0].coverage - 0.20) < 1e-7, 'raw coverage ' + picks[0].coverage);
  assert.ok(Math.abs(picks[1].coverage - 0.05) < 1e-7, 'raw coverage ' + picks[1].coverage);
  assert.equal(picks[0].coverageDisplay, 0.2, 'the displayed value is rounded separately');
  assert.equal(picks[0].localPresence, 'recorded');
  /* Coverage is a record; density is derived presentation weight and never exceeds 1. */
  assert.equal(picks[0].density, FR.densityFromCoverage(0.20));
  for (const p of picks) assert.ok(p.density > 0 && p.density <= 1);
});

check('zero coverage means absent, even for a large global population', () => {
  const absent = covered(animal(111, {}, { pop: 5000 }), { 5: 0 });
  assert.deepEqual(FR.selectForTile([absent], 'tile:ec', 10, { cell: 5 }), []);
  const unrecorded = animal(112, {}, { pop: 5000 });
  assert.deepEqual(FR.selectForTile([unrecorded], 'tile:ec', 10, { cell: 5 }), []);
  /* The fixture control is the only path that admits an absent lineage, and it says so. */
  const forced = FR.selectForTile([absent], 'tile:ec', 10, { cell: 5, fixturePlan: 'quadruped' });
  assert.equal(forced.length, 1);
  assert.equal(forced[0].planSource, 'derived-fixture');
});

check('geographically separated lineages do not appear on each other cells', () => {
  const west = covered(animal(121), { 5: 0.4 });
  const east = covered(animal(122), { 9: 0.3 });
  const list = [west, east];
  assert.deepEqual(FR.selectForTile(list, 'tile:w', 10, { cell: 5 }).map(p => p.lineage), [121]);
  assert.deepEqual(FR.selectForTile(list, 'tile:e', 10, { cell: 9 }).map(p => p.lineage), [122]);
});

check('an empty local animal ecology yields no representatives', () => {
  const list = [covered(animal(131), { 1: 0.1 }), covered(animal(132), { 2: 0.1 })];
  assert.deepEqual(FR.selectForTile(list, 'tile:none', 10, { cell: 7 }), []);
  assert.deepEqual(FR.selectForTile([], 'tile:none', 10, { cell: 7 }), []);
});

check('a representative slot is independent of suppression, budget and arrival order', () => {
  const list = [covered(animal(141), { 5: 0.4 }), covered(animal(142), { 5: 0.3 }),
    covered(animal(143), { 5: 0.2 }), covered(animal(144), { 5: 0.1 })];
  const all = FR.selectForTile(list, 'tile:s', 4, { cell: 5 });
  const two = FR.selectForTile(list, 'tile:s', 2, { cell: 5 });
  for (let k = 0; k < two.length; k++) {
    const survivor = all.find(p => p.lineage === two[k].lineage);
    assert.ok(survivor, 'survivor must be in the unrestricted set');
    assert.equal(two[k].id, survivor.id, 'suppression must not rename a survivor');
    assert.equal(two[k].slot, survivor.slot);
  }
  for (let k = 0; k < 20; k++) {
    const shuffled = list.slice().sort(() => Math.random() - 0.5);
    assert.deepEqual(FR.selectForTile(shuffled, 'tile:s', 4, { cell: 5 }).map(p => p.id), all.map(p => p.id));
  }
});

check('finned and limbless animals are different forms with different parts', () => {
  assert.equal(FR.formFor({ limbs: 0 }), 'worm');
  assert.equal(FR.formFor({ limbs: 1 }), 'fish');
  assert.equal(FR.formFor({ limbs: 2 }), 'quadruped');
  assert.equal(FR.formFor({ limbs: 3 }), 'flyer');
  const wormShape = FR.shapeFor(animal(1, { limbs: 0 }));
  const fishShape = FR.shapeFor(animal(2, { limbs: 1 }));
  assert.equal(wormShape.finned, false);
  assert.equal(fishShape.finned, true);

  const wormAnatomy = anatomy('form-w', 'serpent', { tailSegs: 2 });
  const fishAnatomy = anatomy('form-f', 'serpent', { tailSegs: 2 });
  const worm = bodyParts(animal(151, { limbs: 0 }), wormAnatomy);
  const fish = bodyParts(animal(152, { limbs: 1 }), fishAnatomy);
  assert.equal(worm.form, 'worm');
  assert.equal(fish.form, 'fish');
  assert.equal(worm.membranes.length, 0, 'a limbless animal gets no fins');
  assert.ok(fish.membranes.length >= 3, 'paired pectoral fins plus a tail fin');
  assert.ok(fish.membranes.some(m => m.role === 'tail-fin'));
});

check('a body has volume, a head and the extremities the record supports', () => {
  const quadAnatomy = anatomy('form-q', 'quadruped');
  const quad = bodyParts(animal(161, { limbs: 2, eyes: 2, ends: 2, reach: 2 }), quadAnatomy);
  assert.equal(quad.form, 'quadruped');
  assert.ok(quad.capsules.some(c => c.role === 'body'));
  assert.ok(quad.capsules.some(c => c.role === 'head'));
  assert.equal(quad.capsules.filter(c => c.role === 'eye').length, 2);
  assert.equal(quad.capsules.filter(c => c.role === 'foot').length, 4);
  assert.ok(quad.capsules.some(c => c.role === 'muzzle'), 'reach 2 is a mouth that can hold something');

  const blind = bodyParts(animal(162, { limbs: 2, eyes: 0, reach: 0 }), quadAnatomy);
  assert.equal(blind.capsules.filter(c => c.role === 'eye').length, 0);
  assert.ok(!blind.capsules.some(c => c.role === 'muzzle'));

  const flyer = bodyParts(animal(163, { limbs: 3, size: 0 }), anatomy('form-y', 'flyer', { mass: 4 }));
  assert.equal(flyer.form, 'flyer');
  assert.equal(flyer.membranes.filter(m => m.role === 'wing-membrane').length, 4);
  assert.equal(flyer.capsules.filter(c => c.role === 'foot').length, 2);
});

check('body part cost is counted from emitted parts, not from a per-bone guess', () => {
  const quad = bodyParts(animal(171, { limbs: 2 }), anatomy('cost-q', 'quadruped'));
  const fish = bodyParts(animal(172, { limbs: 1 }), anatomy('cost-f', 'serpent', { tailSegs: 2 }));
  assert.equal(quad.cost, quad.capsules.length * FR.CAPSULE_TRIANGLES + quad.membranes.length * FR.MEMBRANE_TRIANGLES);
  assert.equal(fish.cost, fish.capsules.length * FR.CAPSULE_TRIANGLES + fish.membranes.length * FR.MEMBRANE_TRIANGLES);
  for (const c of quad.capsules.concat(fish.capsules)) assert.ok(c.radius > 0 && c.length >= 0);
  assert.ok(quad.capsules.length >= 6, 'axial volume, head, eyes and feet are all emitted');
  assert.equal(quad.triangles.capsules, quad.capsules.length * FR.CAPSULE_TRIANGLES);
  assert.equal(quad.triangles.membranes, quad.membranes.length * FR.MEMBRANE_TRIANGLES);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('failures:', failures.map(f => f.name).join('; '));
  process.exit(1);
}
