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
  const id = FR.representativeId(sp, 'tile:a:b', 2);
  assert.equal(id, 'fauna:41@tile:a:b:2');
  assert.equal(FR.representativeId(sp, 'tile:a:b', 2), id);
  assert.notEqual(id, String(sp.id));
  const pick = FR.selectForTile([sp], 'tile:a:b', 1)[0];
  assert.equal(pick.id, FR.representativeId(sp, 'tile:a:b', 0));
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

check('cost is 24 triangles per bone near and 20 per proxy far, and never negative', () => {
  assert.equal(FR.BONE_TRIANGLES, 24);
  assert.equal(FR.PROXY_TRIANGLES, 20);
  assert.equal(FR.costPerOrganism(16, true), 384);
  assert.equal(FR.costPerOrganism(16, false), 20);
  assert.equal(FR.costPerOrganism(-5, true), 0);
  assert.equal(FR.costPerOrganism(0, false), 20);
});

check('selection never invents a plan the records cannot support', () => {
  const pick = FR.selectForTile([animal(1, { limbs: 2 })], 'k', 1)[0];
  assert.equal(pick.plan, 'quadruped');
  assert.ok(!FR.UNREACHABLE_PLANS.includes(pick.plan));
  const every = FR.selectForTile([animal(1, { limbs: 0 }), animal(2, { limbs: 1 }), animal(3, { limbs: 3 })], 'k', 9);
  for (const p of every) assert.ok(['serpent', 'quadruped', 'flyer'].includes(p.plan), p.plan);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('failures:', failures.map(f => f.name).join('; '));
  process.exit(1);
}
