/* tests/t_aod_fauna.js — AOD-002 WP-03 checks for the procedural fauna and animation modules.
 *
 * Plain Node, no framework: `node tests/t_aod_fauna.js`. Prints "N passed, M failed" and exits 1 on failure.
 * Everything here is source-level: no browser, no renderer. Browser integration is queued separately and is
 * unverified.
 */

import assert from 'node:assert/strict';
import { PLANS, anatomy, skeletonGeometry, budget, boneOf } from '../spike2/procedural/fauna.js';
import { GAIT_NAMES, gait, footfall, blend, ikTwoBone } from '../spike2/procedural/animation.js';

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

const finite = (value, path = 'value') => {
  if (typeof value === 'number') {
    assert.ok(Number.isFinite(value), `${path} is not finite (${value})`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => finite(v, `${path}[${i}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) finite(v, `${path}.${k}`);
  }
};

const boneLen = (bone) => Math.hypot(
  bone.tail[0] - bone.head[0],
  bone.tail[1] - bone.head[1],
  bone.tail[2] - bone.head[2],
);

/* ---------------------------------------------------------------- fauna: structure */

check('anatomy is deterministic for seed, plan and mass', () => {
  const a = anatomy('aurora', 'quadruped', { mass: 45 });
  const b = anatomy('aurora', 'quadruped', { mass: 45 });
  assert.deepEqual(a, b);
});

check('an unknown body plan is rejected', () => {
  assert.throws(() => anatomy('x', 'wyvern'), /unknown plan/);
});

check('every plan builds bones with valid, earlier parents', () => {
  for (const plan of PLANS) {
    const an = anatomy(`struct-${plan}`, plan);
    const names = new Set();
    an.bones.forEach((bone, i) => {
      assert.equal(bone.index, i);
      assert.ok(bone.parent < i, `${plan}:${bone.name} parent ${bone.parent} not earlier than ${i}`);
      if (bone.parent >= 0) assert.ok(an.bones[bone.parent], `${plan}: missing parent bone`);
      assert.ok(!names.has(bone.name), `duplicate bone ${bone.name}`);
      names.add(bone.name);
    });
  }
});

check('bone radii and lengths are finite and positive', () => {
  for (const plan of PLANS) {
    const an = anatomy(`finite-${plan}`, plan);
    for (const bone of an.bones) {
      assert.ok(bone.r0 > 0 && bone.r1 > 0, `${plan}:${bone.name} radius`);
      assert.ok(boneLen(bone) > 0, `${plan}:${bone.name} length`);
    }
    finite(an.bones, `${plan}.bones`);
  }
});

check('bilateral limbs are mirrored with identical lengths and radii', () => {
  const an = anatomy('mirror', 'quadruped');
  const pairs = an.limbs.filter((l) => l.pair !== 'arm');
  assert.equal(pairs.length, 4);
  for (const left of pairs.filter((l) => l.side < 0)) {
    const right = pairs.find((l) => l.pair === left.pair && l.side > 0);
    assert.ok(right, `no right partner for ${left.id}`);
    left.bones.forEach((name, i) => {
      const lb = boneOf(an, name);
      const rb = boneOf(an, right.bones[i]);
      assert.equal(lb.r0, rb.r0, `${name} r0`);
      assert.equal(lb.r1, rb.r1, `${name} r1`);
      assert.ok(Math.abs(lb.head[0] + rb.head[0]) < 1e-6, `${name} head x not mirrored`);
      assert.equal(lb.head[1], rb.head[1]);
      assert.equal(lb.head[2], rb.head[2]);
      assert.ok(Math.abs(lb.tail[0] + rb.tail[0]) < 1e-6, `${name} tail x not mirrored`);
    });
    assert.deepEqual(left.lengths.map((v) => Number(v.toFixed(6))), right.lengths.map((v) => Number(v.toFixed(6))));
  }
});

check('quadruped, biped, hexapod, serpent and flyer have the expected limb counts', () => {
  assert.equal(anatomy('c', 'quadruped').limbs.length, 4);
  assert.equal(anatomy('c', 'biped').limbs.length, 4); // two legs, two arms
  assert.equal(anatomy('c', 'hexapod').limbs.length, 6);
  assert.equal(anatomy('c', 'serpent').limbs.length, 0);
  assert.equal(anatomy('c', 'flyer').limbs.length, 2); // legs; wings are a separate chain
});

check('serpent spine is a chain of at least 12 segments', () => {
  const an = anatomy('serpent', 'serpent');
  assert.ok(an.spineSegments.length >= 12);
  const tail = boneOf(an, an.spineSegments[an.spineSegments.length - 1]);
  assert.ok(boneLen(tail) > 0.05, 'tail segment should have real length');
});

check('flyer has a mirrored wing chain and a reported span', () => {
  const an = anatomy('flyer', 'flyer');
  assert.ok(an.wing, 'wing missing');
  assert.equal(an.wing.bones.L.length, 3);
  assert.equal(an.wing.bones.R.length, 3);
  assert.ok(an.wing.span > 0.3, `span ${an.wing.span}`);
  const humerus = boneOf(an, 'wingL_humerus');
  assert.ok(humerus.head[0] < 0 && humerus.tail[0] < 0, 'left wing should sit on -x');
});

/* ---------------------------------------------------------------- fauna: allometry */

check('limb radius grows monotonically with mass, and as mass^0.37', () => {
  const masses = [1, 10, 100, 1000];
  const radii = masses.map((mass) => boneOf(anatomy('allo', 'quadruped', { mass }), 'hindL_upper').r0);
  for (let i = 1; i < radii.length; i++) {
    assert.ok(radii[i] > radii[i - 1], `radius not increasing at mass ${masses[i]}`);
  }
  const normalised = masses.map((mass, i) => radii[i] / Math.pow(mass, 0.37));
  const mean = normalised.reduce((s, v) => s + v, 0) / normalised.length;
  normalised.forEach((v, i) => {
    const rel = Math.abs(v - mean) / mean;
    assert.ok(rel < 0.06, `mass^0.37 ratio drifts ${(rel * 100).toFixed(1)}% at ${masses[i]} kg`);
  });
});

check('body length follows mass^(1/3)', () => {
  const small = anatomy('len', 'quadruped', { mass: 8 });
  const large = anatomy('len', 'quadruped', { mass: 64 }); // 8x -> 2x length
  assert.ok(Math.abs(large.bodyLength / small.bodyLength - 2) < 0.02,
    `ratio ${(large.bodyLength / small.bodyLength).toFixed(4)}`);
});

check('larger animals have proportionally thicker limbs than legs are long', () => {
  const mouse = anatomy('shape', 'quadruped', { mass: 1 });
  const ox = anatomy('shape', 'quadruped', { mass: 1000 });
  const r = (an) => boneOf(an, 'hindL_upper').r0 / an.legLength;
  assert.ok(r(ox) > r(mouse), 'relative limb thickness should rise with mass');
});

check('budget and skeleton geometry agree on bone and capsule counts', () => {
  const an = anatomy('budget', 'quadruped');
  const geo = skeletonGeometry(an);
  const bud = budget(an);
  assert.equal(geo.capsules.length, an.bones.length);
  assert.equal(bud.bones, an.bones.length);
  assert.equal(bud.capsules, an.bones.length);
  assert.equal(geo.points.length, an.bones.length * 6);
  assert.ok(bud.triangleEstimate > 0 && bud.vertexEstimate > 0);
});

check('inertia estimates are finite and ordered by axis', () => {
  const an = anatomy('inertia', 'quadruped', { mass: 80 });
  for (const key of ['ixx', 'iyy', 'izz']) assert.ok(an.inertia[key] > 0, key);
  assert.ok(an.inertia.izz > an.inertia.ixx, 'yaw inertia should exceed roll inertia');
  assert.equal(an.inertia.model, 'uniform ellipsoid, coarse');
});

/* ---------------------------------------------------------------- animation */

check('gait poses are deterministic', () => {
  assert.deepEqual(gait('trot', 0.31), gait('trot', 0.31));
});

check('poses close exactly at the loop seam (phase 0 == phase 1)', () => {
  for (const name of GAIT_NAMES) {
    const a = gait(name, 0);
    const b = gait(name, 1);
    assert.equal(b.phase, 0, `${name} phase did not wrap`);
    assert.deepEqual(b.joints, a.joints, `${name} seam mismatch`);
  }
});

check('poses are continuous approaching the seam', () => {
  for (const name of GAIT_NAMES) {
    const before = gait(name, 0.9995);
    const after = gait(name, 0.0005);
    for (const [joint, value] of Object.entries(after.joints)) {
      const other = before.joints[joint];
      if (!value.rot || !other.rot) continue;
      value.rot.forEach((v, i) => {
        assert.ok(Math.abs(v - other.rot[i]) < 0.06,
          `${name}:${joint} jumps ${(v - other.rot[i]).toFixed(4)} at the seam`);
      });
    }
  }
});

check('every gait pose is finite', () => {
  for (const name of GAIT_NAMES) {
    for (const phase of [0, 0.17, 0.5, 0.83, 0.999]) finite(gait(name, phase), `${name}@${phase}`);
  }
});

check('footfall duty matches the gait table and stance + swing is 1', () => {
  for (const name of GAIT_NAMES) {
    const ff = footfall(name, 0.4);
    for (const leg of ff.legs) {
      assert.ok(Math.abs(leg.duty + leg.swing - 1) < 1e-9, `${name}:${leg.id} duty + swing does not sum to 1`);
      assert.equal(leg.stance, leg.phase < ff.duty, `${name}:${leg.id} stance flag disagrees with phase`);
    }
    assert.equal(ff.dutyTotal, Number((ff.legs.length * ff.duty).toFixed(6)));
  }
});

check('trot moves diagonal legs together', () => {
  const ff = footfall('trot', 0.23);
  const byId = Object.fromEntries(ff.legs.map((l) => [l.id, l]));
  assert.equal(byId.hindL.phase, byId.frontR.phase);
  assert.equal(byId.hindR.phase, byId.frontL.phase);
});

check('walk footfall has at least two feet down and never all four swinging', () => {
  for (const phase of [0, 0.12, 0.3, 0.62, 0.9]) {
    const ff = footfall('walk', phase);
    assert.ok(ff.stanceCount >= 2, `only ${ff.stanceCount} feet down at ${phase}`);
  }
});

check('blend endpoints are exact copies of their inputs', () => {
  const a = gait('walk', 0.2);
  const b = gait('flee', 0.7);
  assert.deepEqual(blend(a, b, 0), a);
  assert.deepEqual(blend(a, b, 1), b);
});

check('a stationary blend does not drift', () => {
  const a = gait('canter', 0.44);
  const held = blend(a, a, 0.37);
  assert.deepEqual(held.joints, a.joints);
  /* and repeated blending stays put rather than accumulating rounding */
  let pose = a;
  for (let i = 0; i < 25; i++) pose = blend(pose, a, 0.5);
  assert.deepEqual(pose.joints, a.joints);
});

check('blend interpolates between two poses', () => {
  const a = gait('walk', 0.1);
  const b = gait('walk', 0.1, { amp: 2 });
  const mid = blend(a, b, 0.5);
  for (const [joint, value] of Object.entries(mid.joints)) {
    if (!value.rot) continue;
    value.rot.forEach((v, i) => {
      const lo = Math.min(a.joints[joint].rot[i], b.joints[joint].rot[i]);
      const hi = Math.max(a.joints[joint].rot[i], b.joints[joint].rot[i]);
      assert.ok(v >= lo - 1e-6 && v <= hi + 1e-6, `${joint}[${i}] outside its endpoints`);
    });
  }
});

check('blend rejects poses with different joint sets', () => {
  assert.throws(() => blend(gait('walk', 0), gait('flee', 0, { legs: ['hindL'] }), 0.5), /same joints/);
});

/* ---------------------------------------------------------------- IK */

check('IK reaches a target it can reach, with both bones at their lengths', () => {
  const hip = [0, 1, 0];
  const target = [0.4, 0.2, 0.3];
  const solved = ikTwoBone(hip, target, 0.5, 0.5, [0, 0, 1]);
  assert.equal(solved.reachable, true);
  assert.ok(solved.error < 1e-9, `residual ${solved.error}`);
  assert.ok(Math.abs(Math.hypot(...solved.knee.map((v, i) => v - hip[i])) - 0.5) < 1e-9, 'upper bone length');
  assert.ok(Math.abs(Math.hypot(...solved.knee.map((v, i) => v - target[i])) - 0.5) < 1e-9, 'lower bone length');
  finite(solved, 'ik');
});

check('IK keeps the knee on the pole side', () => {
  const solved = ikTwoBone([0, 1, 0], [0.3, 0.2, 0], 0.5, 0.5, [0, 0, 1]);
  assert.ok(solved.knee[2] > 0, 'knee should bend toward +z for a +z pole');
  const flipped = ikTwoBone([0, 1, 0], [0.3, 0.2, 0], 0.5, 0.5, [0, 0, -1]);
  assert.ok(flipped.knee[2] < 0, 'knee should bend toward -z for a -z pole');
});

check('IK flags an out-of-reach target instead of producing NaN', () => {
  const solved = ikTwoBone([0, 1, 0], [2, 1, 0], 0.4, 0.4, [0, 0, 1]);
  assert.equal(solved.reachable, false);
  assert.equal(solved.clamped, true);
  assert.ok(solved.error > 0.5, `residual should be visible, got ${solved.error}`);
  finite(solved, 'unreachable');
});

check('IK flags a target closer than the bones allow', () => {
  const solved = ikTwoBone([0, 1, 0], [0.05, 1, 0], 0.5, 0.3, [0, 0, 1]);
  assert.equal(solved.reachable, false);
  finite(solved, 'too close');
});

check('IK rejects non-positive bone lengths', () => {
  assert.throws(() => ikTwoBone([0, 0, 0], [1, 0, 0], 0, 1), /positive/);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('failures:', failures.map((f) => f.name).join('; '));
  process.exit(1);
}
