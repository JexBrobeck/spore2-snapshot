/* WP-03c R5 discriminating tests: each case fails on the R4 behaviour it corrects. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSweep, DEFAULT_MIN_DEPTH } from './fauna-habitat.js';
import { VISIBILITY, MIN_COVERAGE, coverageGate, visibilityState } from './fauna-inspect.js';
import { anatomy } from './fauna.js';
import { FIXTURE_IDS, FIXTURE_BODIES, fixtureFor, fixtureSpecies, anatomyOptionsFor } from './fauna-record.js';

const flat = () => 1;

test('R5 habitat: a non-finite point is invalid and samples nothing', () => {
  const out = validateSweep({ points: [{ x: NaN, z: 0 }], bodyRadius: 0.5, ground: flat, contact: 'land' });
  assert.equal(out.valid, false);
  assert.equal(out.samples, 0);
  assert.equal(out.violations[0].reason, 'non-finite-point');
});

test('R5 habitat: diagonal footprint probes catch a corner the axis probes miss', () => {
  /* Valid on both axes, invalid only in the first diagonal quadrant. The R4 five-probe cross accepts this. */
  const ground = (x, z) => (x > 0.6 && x < 1.4 && z > 0.6 && z < 1.4 ? -5 : 1);
  const out = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 1, ground, contact: 'land' });
  assert.equal(out.valid, false);
  assert.equal(out.violations[0].reason, 'not-land');
});

test('R5 habitat: water contact can require a real depth, not just a wet pixel', () => {
  const shallow = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.3, ground: () => -0.1,
    contact: 'water', minDepth: 0.35 });
  assert.equal(shallow.valid, false);
  assert.equal(shallow.violations[0].reason, 'not-water');
  assert.equal(shallow.violations[0].minDepth, 0.35);
  const surfaceOnly = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.3, ground: () => -0.1,
    contact: 'water', minDepth: DEFAULT_MIN_DEPTH });
  assert.equal(surfaceOnly.valid, true);
});

test('R5 habitat: airborne contact without a flight level is unevaluated, not valid', () => {
  const out = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.3, ground: flat, contact: 'air' });
  assert.equal(out.valid, false);
  assert.equal(out.violations[0].reason, 'no-flight-level');
  const withLevel = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.3, ground: flat, contact: 'air', flightY: 5 });
  assert.equal(withLevel.valid, true);
});

test('R5 habitat: land margin is a parameter, not a buried constant', () => {
  const low = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.2, ground: () => 0.5, contact: 'land', landMargin: 0.6 });
  assert.equal(low.valid, false);
  const ok = validateSweep({ points: [{ x: 0, z: 0 }], bodyRadius: 0.2, ground: () => 0.5, contact: 'land', landMargin: 0.4 });
  assert.equal(ok.valid, true);
});

test('R5 inspection: area coverage is a gate, and a clear centre does not imply a clear subject', () => {
  assert.equal(coverageGate(0.40).covered, false);
  assert.equal(coverageGate(0.80).covered, true);
  const partial = visibilityState({ found: true, framed: true, cameraInside: false, obstructed: false, covered: false });
  assert.equal(partial.state, VISIBILITY.PARTIAL);
  assert.equal(partial.qualified, false);
  const clear = visibilityState({ found: true, framed: true, cameraInside: false, obstructed: false, covered: true });
  assert.equal(clear.qualified, true);
  /* Callers that predate area coverage keep their meaning. */
  assert.equal(visibilityState({ found: true, framed: true, cameraInside: false, obstructed: false }).qualified, true);
  assert.equal(MIN_COVERAGE, 0.55);
});

test('R5 anatomy: the biped fixture is a long slim torso on legs with a declared neck', () => {
  const sp = fixtureSpecies('biped');
  const opts = anatomyOptionsFor(sp);
  const an = anatomy('t', 'biped', Object.assign({}, opts, sp.fixture.anatomy));
  assert.ok(an.neck > 0.15, 'neck ' + an.neck);
  assert.ok(an.bodyLength / an.legLength < 0.95, 'torso/legs ' + (an.bodyLength / an.legLength));
  assert.ok(an.bodyLength > 0.7);
});

test('R5 anatomy: the hexapod fixture holds its body clear of the ground', () => {
  const sp = fixtureSpecies('hexapod');
  const opts = anatomyOptionsFor(sp);
  const an = anatomy('t', 'hexapod', Object.assign({}, opts, sp.fixture.anatomy));
  assert.ok(an.hipHeight > 0.25, 'hip ' + an.hipHeight);
  assert.ok(an.hipHeight / an.legLength > 0.8);
});

test('R5 anatomy: every fixture declares a shape and the override is reported', () => {
  for (const id of FIXTURE_IDS) {
    const f = fixtureFor(id);
    assert.equal(f.ok, true);
    assert.ok(FIXTURE_BODIES[id].anatomy, id);
    const sp = fixtureSpecies(id);
    const opts = anatomyOptionsFor(sp);
    const an = anatomy('t', sp.fixture.plan, Object.assign({}, opts, sp.fixture.anatomy));
    assert.equal(an.shape.girthMul, sp.fixture.anatomy.girthMul, id);
    assert.ok(an.bodyLength > 0 && an.legLength >= 0, id);
  }
});
