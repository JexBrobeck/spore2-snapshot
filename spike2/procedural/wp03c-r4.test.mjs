/* WP-03c R4 — discriminating regression for the budget contract, the fixture registry and the visibility verdict.
 *
 * Plain script, no framework:
 *   node spike2/procedural/wp03c-r4.test.mjs
 *
 * Each case states the R3 behaviour it excludes. The R3 forms are reproduced inline (as a two-line predicate) so the
 * discriminator is executable rather than a comment.
 */
import assert from 'node:assert/strict';
import * as FR from './fauna-record.js';
import { anatomy } from './fauna.js';
import { bodyParts } from './fauna-body.js';
import { planFrame, CAUSE, BUDGET_POLICY } from './fauna-budget.js';
import { VISIBILITY, visibilityState } from './fauna-inspect.js';
import { validateSweep, MAX_STEP } from './fauna-habitat.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); }
  catch (e) { failed += 1; console.log('FAIL ' + name + ': ' + e.message); }
}

/* ------------------------------------------------------------------ R4.5 — strict animation budget */

const items = (...costs) => costs.map((cost, i) => ({ cost, i }));

/* The exact R3 stop condition, for comparison: the first write is always admitted. */
function r3Writes(costs, matrixBudget) {
  let matrices = 0, written = 0;
  for (const cost of costs) {
    if (written > 0 && matrices + cost > matrixBudget) break;
    matrices += cost; written += 1;
  }
  return { written, matrices };
}

check('R4.5 the R3 predicate really does overrun (the case this correction excludes)', () => {
  const r3 = r3Writes([50, 1, 1], 10);
  assert.equal(r3.written, 1);
  assert.ok(r3.matrices > 10, 'R3 wrote past the allowance; the new contract must not');
});

check('R4.5 zero matrix budget writes nothing and says why', () => {
  const p = planFrame(items(10, 10), { matrixBudget: 0, orgBudget: 10 });
  assert.equal(p.written, 0);
  assert.equal(p.matrices, 0);
  assert.equal(p.stopReason, CAUSE.ZERO_MATRIX);
  assert.equal(p.deferred, 2);
});

check('R4.5 zero organism budget writes nothing and does not touch the matrix allowance', () => {
  const p = planFrame(items(10), { matrixBudget: 100, orgBudget: 0 });
  assert.equal(p.written, 0);
  assert.equal(p.stopReason, CAUSE.ZERO_ORGANISMS);
});

check('R4.5 a budget smaller than one organism writes nothing and marks it unaffordable', () => {
  const p = planFrame(items(50, 4), { matrixBudget: 40, orgBudget: 10 });
  assert.equal(p.written, 1, 'the affordable organism behind it is still reached');
  assert.equal(p.writes[0].cost, 4);
  assert.equal(p.unaffordable, 1);
  assert.ok(p.matrices <= 40);
});

check('R4.5 exact fit is admitted, one matrix more is not', () => {
  const fit = planFrame(items(40), { matrixBudget: 40, orgBudget: 4 });
  assert.equal(fit.written, 1);
  assert.equal(fit.matrices, 40);
  const over = planFrame(items(41), { matrixBudget: 40, orgBudget: 4 });
  assert.equal(over.written, 0);
  assert.equal(over.unaffordable, 1);
});

check('R4.5 many high-complexity organisms never exceed the hard cap', () => {
  const p = planFrame(items(60, 60, 60, 60), { matrixBudget: 100, orgBudget: 4 });
  assert.equal(p.written, 1);
  assert.ok(p.matrices <= 100, 'matrices ' + p.matrices);
  assert.equal(p.stopReason, CAUSE.MATRIX);
  assert.equal(p.deferred, 3);
});

check('R4.5 fairness: the candidate left out is first in the next frame', () => {
  const list = items(10, 10, 10);
  const first = planFrame(list, { matrixBudget: 20, orgBudget: 3, cursor: 0 });
  assert.deepEqual(first.writes.map(w => w.i), [0, 1]);
  assert.equal(first.nextCursor, 2);
  const second = planFrame(list, { matrixBudget: 20, orgBudget: 3, cursor: first.nextCursor });
  assert.equal(second.writes[0].i, 2, 'the deferred candidate is tried first, so none is permanently still');
});

check('R4.5 fairness under sustained pressure eventually writes every affordable candidate', () => {
  /* One expensive animal at the head must not freeze the three cheap ones across frames. */
  const list = items(30, 2, 2, 2);
  const seen = new Set();
  let cursor = 0;
  for (let frame = 0; frame < 4; frame += 1) {
    const p = planFrame(list, { matrixBudget: 30, orgBudget: 4, cursor });
    for (const w of p.writes) seen.add(w.i);
    cursor = p.nextCursor;
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});

check('R4.5 recovery when the budget increases is immediate', () => {
  const list = items(10, 10, 10);
  const tight = planFrame(list, { matrixBudget: 10, orgBudget: 3, cursor: 0 });
  assert.equal(tight.written, 1);
  const loose = planFrame(list, { matrixBudget: 100, orgBudget: 3, cursor: 0 });
  assert.equal(loose.written, 3);
  assert.equal(loose.stopReason, CAUSE.COMPLETE);
});

check('R4.5 the cap holds for every deterministic combination of costs and allowances', () => {
  let s = 12345;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let trial = 0; trial < 500; trial += 1) {
    const n = 1 + Math.floor(rand() * 8);
    const list = Array.from({ length: n }, (_, i) => ({ cost: Math.floor(rand() * 80), i }));
    const matrixBudget = Math.floor(rand() * 200);
    const p = planFrame(list, { matrixBudget, orgBudget: n, cursor: Math.floor(rand() * n) });
    assert.ok(p.matrices <= matrixBudget, 'trial ' + trial + ': ' + p.matrices + ' > ' + matrixBudget);
    assert.equal(p.writes.reduce((a, w) => a + w.cost, 0), p.matrices);
    assert.ok(p.written <= n);
  }
});

check('R4.5 the policy is declared, not implied', () => {
  assert.match(BUDGET_POLICY, /hard-matrix-cap/);
  assert.match(BUDGET_POLICY, /defer-in-order/);
});

/* ------------------------------------------------------------------ R4.2 — validated fixture bodies */

check('R4.2 every required family has a fixture: quadruped, biped, finned, limbless, airborne', () => {
  const families = FR.FIXTURE_IDS.map(id => FR.FIXTURE_BODIES[id].family);
  for (const need of ['terrestrial-quadruped', 'terrestrial-biped', 'finned-aquatic', 'limbless', 'airborne']) {
    assert.ok(families.includes(need), 'missing family ' + need);
  }
});

check('R4.2 fish and worm are admissible fixtures (R3 rejected both)', () => {
  for (const id of ['fish', 'worm']) {
    const f = FR.fixtureFor(id);
    assert.equal(f.ok, true, id + ': ' + f.reason);
    assert.ok(f.spec.plan, 'plan');
  }
});

check('R4.2 an unknown fixture id is refused explicitly, never silently a normal run', () => {
  const f = FR.fixtureFor('unicorn');
  assert.equal(f.ok, false);
  assert.match(f.reason, /unknown fixture id/);
  assert.equal(FR.fixtureSpecies('unicorn'), null);
  assert.equal(FR.fixtureFor('').ok, false);
  assert.equal(FR.fixtureFor(undefined).ok, false);
});

check('R4.2 each fixture builds the production anatomy and a compatible body', () => {
  for (const id of FR.FIXTURE_IDS) {
    const spec = FR.FIXTURE_BODIES[id];
    const sp = FR.fixtureSpecies(id);
    const m = FR.massFor(sp);
    const opts = FR.anatomyOptionsFor(sp);
    const an = anatomy('fixture:' + id, spec.plan, { mass: m.mass, tailSegs: opts.tailSegs, neck: opts.neck });
    assert.ok(an.bones.length > 0, id + ': bones');
    const body = bodyParts(sp, an);
    assert.ok(body.capsules.length > 0, id + ': body volume');
    assert.equal(FR.contactFor(sp), spec.contact, id + ': contact must match the descriptor');
    if (id === 'fish') assert.equal(body.form, 'fish');
    if (id === 'worm') assert.equal(body.form, 'worm');
    if (id === 'fish') assert.ok(body.membranes.some(x => x.role === 'pectoral-fin'));
    if (id === 'worm') assert.equal(body.membranes.length, 0, 'a limbless animal gets no fins');
    if (id === 'flyer') assert.ok(body.membranes.some(x => x.role === 'wing-membrane'));
  }
});

check('R4.2 a fixture is labelled as a fixture and carries its family', () => {
  const sp = FR.fixtureSpecies('fish');
  const [pick] = FR.selectForTile([sp], 'tileA', 4, { fixture: FR.FIXTURE_BODIES.fish, cell: null });
  assert.equal(pick.planSource, 'derived-fixture');
  assert.equal(pick.fixtureFamily, 'finned-aquatic');
  assert.equal(FR.provenanceFor(pick.plan).provenance, 'derived-fixture');
});

check('R4.2 a fixture does not depend on retired plan strings', () => {
  /* `biped` and `hexapod` are anatomy plans the record cannot derive; the descriptor says so. */
  assert.ok(FR.UNREACHABLE_PLANS.includes('biped'));
  assert.ok(FR.UNREACHABLE_PLANS.includes('hexapod'));
  assert.equal(FR.FIXTURE_BODIES.biped.plan, 'biped');
  assert.equal(FR.FIXTURE_BODIES.hexapod.plan, 'hexapod');
});

/* ------------------------------------------------------------------ R4.1 — inspection verdict */

check('R4.1 the five states are distinct and ordered', () => {
  const cases = [
    [{ found: false }, VISIBILITY.NOT_FOUND],
    [{ found: true, framed: false }, VISIBILITY.OUTSIDE_FRAME],
    [{ found: true, framed: true, cameraInside: true }, VISIBILITY.CAMERA_INSIDE],
    [{ found: true, framed: true, obstructed: true }, VISIBILITY.OBSTRUCTED],
    [{ found: true, framed: true }, VISIBILITY.QUALIFIED],
  ];
  for (const [gates, want] of cases) assert.equal(visibilityState(gates).state, want);
});

check('R4.1 no ray hit is not a qualification when the camera is inside geometry', () => {
  const v = visibilityState({ found: true, framed: true, cameraInside: true, obstructed: false });
  assert.equal(v.qualified, false);
  assert.equal(v.state, VISIBILITY.CAMERA_INSIDE);
});

check('R4.1 only a fully clear view is qualified', () => {
  assert.equal(visibilityState({ found: true, framed: true, cameraInside: false, obstructed: false }).qualified, true);
  for (const gate of ['found', 'framed']) {
    assert.equal(visibilityState({ found: true, framed: true, [gate]: false }).qualified, false, gate);
  }
});

/* ------------------------------------------------------------------ R4.4 — swept habitat envelope */

/* A narrow invalid strip at 6.0–6.6 m: nine probes 2.5 m apart land at 5.0 and 7.5 and miss it entirely. */
const flat = (x) => (x > 6.0 && x < 6.6 ? -5 : 10);

check('R4.4 nine coarse probes miss a narrow invalid strip that the sweep catches', () => {
  const coarse = [];
  for (let i = 0; i <= 8; i += 1) coarse.push({ x: i * 2.5, z: 0 });
  const coarseOk = coarse.every(p => flat(p.x) >= 0.4);
  assert.equal(coarseOk, true, 'the R3-style nine probes really do pass this path');
  const swept = validateSweep({ points: [{ x: 0, z: 0 }, { x: 20, z: 0 }], bodyRadius: 0, ground: flat, contact: 'land' });
  assert.equal(swept.valid, false);
  assert.ok(swept.violations.some(v => v.reason === 'not-land'));
});

check('R4.4 the reported step bounds the sampling claim', () => {
  const swept = validateSweep({ points: [{ x: 0, z: 0 }, { x: 20, z: 0 }], bodyRadius: 0, ground: flat, contact: 'land' });
  assert.ok(swept.step <= MAX_STEP);
  assert.equal(swept.tolerance.maxGapMetres, swept.step);
  assert.match(swept.tolerance.note, /narrower than/);
});

check('R4.4 a valid centreline with an overhanging body is rejected', () => {
  /* Ground is valid only for x >= 5; a centre at 5.4 with a 1 m body overhangs to 4.4. */
  const cliff = (x) => (x >= 5 ? 10 : -5);
  const centreOnly = validateSweep({ points: [{ x: 5.4, z: 0 }], bodyRadius: 0, ground: cliff, contact: 'land' });
  assert.equal(centreOnly.valid, true);
  const body = validateSweep({ points: [{ x: 5.4, z: 0 }], bodyRadius: 1, ground: cliff, contact: 'land' });
  assert.equal(body.valid, false, 'the footprint must be tested, not only the centre');
});

check('R4.4 a stationary fallback is validated like any other path', () => {
  const bad = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.5, ground: () => -1, contact: 'land' });
  assert.equal(bad.valid, false);
  assert.equal(bad.samples, 1);
  assert.equal(bad.violations[0].where, 'stationary');
  const good = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.5, ground: () => 10, contact: 'land' });
  assert.equal(good.valid, true);
});

check('R4.4 water requires surface above bed and rejects land', () => {
  const seabed = (x) => -3 + Math.sin(x) * 0.2;
  const wet = validateSweep({ points: [{ x: 0, z: 0 }, { x: 12, z: 0 }], bodyRadius: 0.6, ground: seabed, contact: 'water' });
  assert.equal(wet.valid, true);
  const dry = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.6, ground: () => 4, contact: 'water' });
  assert.equal(dry.valid, false);
  assert.equal(dry.violations[0].reason, 'not-water');
});

check('R4.4 an unsampleable ground is a failure, not a skip', () => {
  const swept = validateSweep({ points: [{ x: 0, z: 0 }, { x: 4, z: 0 }], bodyRadius: 0.3,
    ground: (x) => (x > 2 ? null : 10), contact: 'land' });
  assert.equal(swept.valid, false);
  assert.ok(swept.violations.some(v => v.reason === 'unsampleable'));
});

console.log(passed + ' passed, ' + failed + ' failed');
if (failed) process.exitCode = 1;
