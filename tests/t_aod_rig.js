/* tests/t_aod_rig.js — AOD-002 §6 checks for the hierarchical animal rig.
 *
 * Plain Node, no framework: `node tests/t_aod_rig.js`. Prints "N passed, M failed" and exits 1 on failure.
 * Everything here is source-level: no browser, no renderer, no screenshot. Browser integration of the rig is queued
 * separately and is unverified.
 */

import assert from 'node:assert/strict';
import { PLANS, anatomy } from '../spike2/procedural/fauna.js';
import * as ANIM from '../spike2/procedural/animation.js';
import {
  RIG_VERSION, PLAN_CONTRACTS, buildRig, poseRig, connectivity, applyIK, axialChain,
  poseLocomotion, restPose, frameAt, contractFor, quatFromEuler, quatFromUnitVectors,
} from '../spike2/procedural/rig.js';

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

const EPS = 1e-9;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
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

const rigs = new Map();
function rigFor(plan, seed = `rig:${plan}`) {
  const key = `${plan}|${seed}`;
  if (!rigs.has(key)) rigs.set(key, buildRig(anatomy(seed, plan)));
  return rigs.get(key);
}

const PHASES = [0, 1 / 8, 0.25, 3 / 8, 0.5, 5 / 8, 0.75, 7 / 8, 1];

/* ------------------------------------------------------------------------------------------------ construction */

check('a bone that precedes its parent is refused', () => {
  assert.throws(() => buildRig({
    bones: [
      { name: 'child', index: 0, parent: 1, head: [0, 0, 0], tail: [0, 1, 0], r0: 0.1, r1: 0.1 },
      { name: 'root', index: 1, parent: -1, head: [0, 1, 0], tail: [0, 2, 0], r0: 0.1, r1: 0.1 },
    ],
  }), /does not follow its parent/);
});

check('duplicate bone names are refused', () => {
  assert.throws(() => buildRig({
    bones: [
      { name: 'a', index: 0, parent: -1, head: [0, 0, 0], tail: [0, 1, 0], r0: 0.1, r1: 0.1 },
      { name: 'a', index: 1, parent: 0, head: [0, 1, 0], tail: [0, 2, 0], r0: 0.1, r1: 0.1 },
    ],
  }), /duplicate bone/);
});

check('a zero-length bone is refused', () => {
  assert.throws(() => buildRig({
    bones: [{ name: 'a', index: 0, parent: -1, head: [1, 1, 1], tail: [1, 1, 1], r0: 0.1, r1: 0.1 }],
  }), /zero length/);
});

check('every body plan builds with parents before children and a root', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    assert.equal(rig.joints.length, anatomy(`rig:${plan}`, plan).bones.length, `${plan} joint count`);
    rig.joints.forEach((joint, i) => {
      assert.ok(joint.parent < i, `${plan}: ${joint.name} (${i}) has parent ${joint.parent}`);
      assert.equal(joint.parentName, joint.parent < 0 ? null : rig.joints[joint.parent].name);
      assert.equal(rig.index.get(joint.name), i);
    });
    assert.ok(rig.rootIds.length >= 1, `${plan} has no root`);
    assert.ok(rig.rootIds.includes('pelvis'), `${plan} root is not the pelvis`);
    assert.equal(RIG_VERSION, 'aod-002-rig-r1');
  }
});

/* ------------------------------------------------------------------------------------------------ rest pose */

check('the rest pose reproduces the anatomy, not merely a self-consistent hierarchy', () => {
  /* A hierarchy can be perfectly welded while standing at the wrong angle: that is exactly what happened when the root
   * joint ignored its rest orientation. Every joint's posed rest position must equal the bone head fauna.js emitted. */
  for (const plan of PLANS) {
    const an = anatomy(`rest-${plan}`, plan, {});
    const rig = buildRig(an);
    const posed = poseRig(rig, {});
    for (const bone of an.bones) {
      const joint = posed.joints[bone.name];
      const gap = dist(joint.pos, bone.head);
      assert.ok(gap < EPS, `${plan}: ${bone.name} rest head is ${gap} away from the anatomy head`);
      const tailGap = dist(joint.tail, bone.tail);
      assert.ok(tailGap < EPS, `${plan}: ${bone.name} rest tail is ${tailGap} away from the anatomy tail`);
    }
  }
});

check('at rest every welded joint sits exactly on its parent tail, for all five plans', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    const rest = restPose(rig);
    const proof = connectivity(rig, rest);
    assert.ok(proof.welded > 0, `${plan} has no welded joints`);
    for (const entry of proof.chains) {
      assert.ok(entry.error <= EPS, `${plan}: ${entry.joint} is ${entry.error} from ${entry.parent}`);
    }
    assert.ok(proof.maxWeldError <= EPS, `${plan} max weld ${proof.maxWeldError}`);
  }
});

check('at rest every joint keeps its rigid rest offset inside its parent frame', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    const proof = connectivity(rig, restPose(rig));
    assert.ok(proof.ok, `${plan} connectivity not ok`);
    assert.ok(proof.maxAttachError < 1e-12, `${plan} attach error ${proof.maxAttachError}`);
  }
});

check('limb roots attach away from the parent tail and that offset is preserved', () => {
  const rig = rigFor('quadruped');
  const proof = connectivity(rig, restPose(rig));
  const limbRoots = proof.attachments.filter((a) => /_upper$/.test(a.joint) && !/^wing/.test(a.joint));
  assert.ok(limbRoots.length >= 4, `expected 4 limb roots, saw ${limbRoots.length}`);
  for (const entry of limbRoots) {
    assert.ok(entry.restGap > 1e-6, `${entry.joint} supposedly welds to ${entry.parent}`);
    assert.ok(entry.attachError < 1e-12, `${entry.joint} offset drifted by ${entry.attachError}`);
  }
});

/* ------------------------------------------------------------------------------------------------ inheritance */

check('a rotated pelvis moves distal joints, so children inherit parent motion', () => {
  const rig = rigFor('quadruped');
  const rest = restPose(rig);
  const turned = poseRig(rig, { pelvis: { rot: [0, 0.5, 0] } });
  const headMove = dist(rest.joints.head.pos, turned.joints.head.pos);
  const frontMove = dist(rest.joints.frontL_foot.pos, turned.joints.frontL_foot.pos);
  assert.ok(headMove > 0.01, `head barely moved (${headMove})`);
  assert.ok(frontMove > 0.01, `front foot barely moved (${frontMove})`);
});

check('a joint rotates about its own head, so its own position does not change', () => {
  const rig = rigFor('quadruped');
  const rest = restPose(rig);
  const posed = poseRig(rig, { frontL_upper: { rot: [0.6, 0.2, 0.1] } });
  const before = rest.joints.frontL_upper.pos;
  const after = posed.joints.frontL_upper.pos;
  const gap = dist(before, after);
  assert.ok(gap < 1e-12, `upper head moved ${gap}`);
  assert.ok(dist(rest.joints.frontL_lower.pos, posed.joints.frontL_lower.pos) > 0.01, 'the child did not follow');
});

check('connectivity holds through a full quadruped cycle at every sampled phase', () => {
  const rig = rigFor('quadruped');
  for (const phase of PHASES) {
    const frame = poseLocomotion(rig, 'quadruped', phase);
    assert.ok(frame.connectivity.ok, `phase ${phase}: weld ${frame.connectivity.maxWeldError}, attach ${frame.connectivity.maxAttachError}`);
    assert.ok(frame.connectivity.maxWeldError <= EPS);
  }
});

check('connectivity holds through a full cycle of every body plan', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    let worst = 0;
    for (const phase of PHASES) {
      const frame = poseLocomotion(rig, plan, phase);
      worst = Math.max(worst, frame.connectivity.maxWeldError, frame.connectivity.maxAttachError);
    }
    assert.ok(worst <= EPS, `${plan} worst connectivity error ${worst}`);
  }
});

check('no posed joint, tail or quaternion is ever NaN, for any plan or phase', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    for (const phase of PHASES) {
      const frame = poseLocomotion(rig, plan, phase);
      finite(frame.rotations, `${plan}@${phase}.rotations`);
      for (const joint of Object.values(frame.posed.joints)) finite(joint, `${plan}@${phase}.${joint.name}`);
    }
  }
});

check('poseLocomotion only applies joints the rig actually has', () => {
  for (const plan of PLANS) {
    const rig = rigFor(plan);
    const frame = poseLocomotion(rig, plan, 0.3);
    for (const name of Object.keys(frame.rotations)) {
      assert.ok(rig.index.has(name), `${plan} applied a rotation to missing joint ${name}`);
    }
    assert.deepEqual(frame.missingJoints, [], `${plan} expected joints were missing`);
  }
});

/* ------------------------------------------------------------------------------------------------ contracts */

check('the quadruped contract owns four legs and the five quadruped gaits', () => {
  const c = contractFor('quadruped');
  assert.deepEqual(c.legs, ['hindL', 'hindR', 'frontL', 'frontR']);
  assert.equal(c.family, 'limbed');
  assert.deepEqual(c.gaits, ['walk', 'trot', 'canter', 'graze', 'flee']);
  for (const name of c.gaits) assert.ok(ANIM.GAITS[name], `${name} is not in the gait table`);
});

check('the biped contract has two legs and two arms, and no quadruped leg ids', () => {
  const c = contractFor('biped');
  assert.deepEqual(c.legs, ['legL', 'legR']);
  assert.deepEqual(c.arms, ['armL', 'armR']);
  assert.ok(!c.legs.includes('hindL'), 'biped borrowed a quadruped leg');
});

check('the hexapod contract has six legs in antiphase tripods', () => {
  const c = contractFor('hexapod');
  assert.equal(c.legs.length, 6);
  const pose = ANIM.planPose('hexapod', 0);
  assert.equal(pose.legs.hindL.offset, 0);
  assert.equal(pose.legs.hindR.offset, 0.5);
  assert.equal(pose.legs.midL.offset, 0.5);
  assert.equal(pose.legs.frontL.offset, 0);
});

check('the serpent contract has no legs and poses an axial wave instead', () => {
  const c = contractFor('serpent');
  assert.deepEqual(c.legs, []);
  assert.equal(c.family, 'axial');
  const rig = rigFor('serpent');
  const frame = poseLocomotion(rig, 'serpent', 0.2);
  assert.equal(frame.contract.legs.length, 0);
  for (const name of Object.keys(frame.rotations)) {
    assert.ok(!/_upper$|_lower$|_foot$/.test(name), `serpent received a leg joint ${name}`);
  }
  assert.ok(frame.pose.axialWave && frame.pose.axialWave.joints >= 4, 'no axial wave on the serpent');
  const unbent = poseLocomotion(rig, 'serpent', 0.2).posed.joints.head.pos;
  const bent = poseLocomotion(rig, 'serpent', 0.45).posed.joints.head.pos;
  assert.ok(dist(unbent, bent) > 1e-3, 'the serpent head does not move between phases');
});

check('the flyer contract drives wings, not legs, and keeps both legs tucked', () => {
  const c = contractFor('flyer');
  assert.deepEqual(c.legs, ['legL', 'legR']);
  assert.ok(c.wings && c.wings.L.length === 3 && c.wings.R.length === 3);
  const pose = ANIM.planPose('flyer', 0.25);
  assert.ok(pose.joints.wingL_humerus, 'no left wing joint');
  assert.ok(pose.joints.wingL_forearm, 'no left forearm');
  assert.ok(!pose.joints.hindL_upper, 'flyer received a quadruped hip');
  assert.ok(pose.legs.legL.tucked, 'flyer legs are not tucked');
});

check('a plan refuses another plan\'s gait instead of reinterpreting it', () => {
  assert.throws(() => ANIM.planPose('serpent', 0, { gait: 'trot' }), /has no gait trot/);
  assert.throws(() => ANIM.planPose('biped', 0, { gait: 'canter' }), /has no gait canter/);
  assert.throws(() => contractFor('crab'), /no locomotion contract/);
  assert.throws(() => ANIM.planPose('quadruped', 0, { gait: 'undulate' }), /has no gait undulate/);
});

/* ------------------------------------------------------------------------------------------------ IK */

function legChainFor(rig, id) {
  const limb = rig.anatomy.limbs.find((l) => l.id === id);
  const upper = rig.joints[rig.index.get(limb.bones[0])];
  const lower = rig.joints[rig.index.get(limb.bones[1])];
  return { upper, lower };
}

check('IK reaches a reachable ankle target and the recovered pose matches it', () => {
  const rig = rigFor('quadruped');
  const pose = restPose(rig);
  const { upper, lower } = legChainFor(rig, 'frontL');
  const hip = pose.joints.frontL_upper.pos;
  const reach = (upper.length + lower.length) * 0.92;
  const target = [hip[0] + 0.05, hip[1] - reach * 0.98, hip[2] + 0.12];
  const solved = applyIK(rig, pose, { leg: 'frontL', target, pole: [0, 0, 1] });
  assert.equal(solved.reachable, true);
  assert.equal(solved.clamped, false);
  assert.ok(solved.error < 1e-9, `residual ${solved.error}`);
  assert.ok(solved.allFinite);
  finite(solved, 'ik');

  const recovered = poseRig(rig, solved.rotations);
  const ankle = recovered.joints.frontL_lower.tail;
  const knee = recovered.joints.frontL_lower.pos;
  assert.ok(dist(ankle, target) < 1e-6, `ankle ended ${dist(ankle, target)} m from the target`);
  assert.ok(dist(knee, solved.knee) < 1e-6, `knee ended ${dist(knee, solved.knee)} m from the solve`);
  const proof = connectivity(rig, recovered);
  assert.ok(proof.ok, `IK broke the hierarchy: ${proof.maxWeldError}/${proof.maxAttachError}`);
});

check('IK reaches a low target near the ground, not only one above the hip', () => {
  const rig = rigFor('quadruped');
  const pose = restPose(rig);
  const hip = pose.joints.hindL_upper.pos;
  /* The ankle rests about 0.07 m above the ground on this plan; 0.08 m keeps the target reachable and low. */
  const solved = applyIK(rig, pose, { leg: 'hindL', target: [hip[0], 0.08, hip[2] + 0.02] });
  assert.equal(solved.reachable, true);
  assert.ok(solved.error < 1e-9);
});

check('IK reports an unreachable target instead of producing NaN', () => {
  const rig = rigFor('quadruped');
  const pose = restPose(rig);
  const hip = pose.joints.frontR_upper.pos;
  const solved = applyIK(rig, pose, { leg: 'frontR', target: [hip[0] + 12, hip[1] + 8, hip[2] + 9] });
  assert.equal(solved.reachable, false);
  assert.equal(solved.clamped, true);
  assert.ok(solved.error > 0, 'unreachable solve claims zero error');
  assert.ok(solved.allFinite);
  finite(solved, 'unreachable');
  const recovered = poseRig(rig, solved.rotations);
  finite(Object.values(recovered.joints), 'unreachable pose');
});

check('IK reports a target closer than the two bones allow', () => {
  const rig = rigFor('quadruped');
  const pose = restPose(rig);
  const { upper, lower } = legChainFor(rig, 'hindR');
  const minReach = Math.abs(upper.length - lower.length);
  const hip = pose.joints.hindR_upper.pos;
  const solved = applyIK(rig, pose, { leg: 'hindR', target: [hip[0], hip[1] - minReach * 0.2, hip[2]] });
  assert.equal(solved.reachable, false);
  assert.ok(solved.allFinite);
  finite(solved, 'too close');
});

check('IK rejects an unknown leg and a non-finite target', () => {
  const rig = rigFor('quadruped');
  const pose = restPose(rig);
  assert.throws(() => applyIK(rig, pose, { leg: 'tail9', target: [0, 0, 0] }), /no bones/);
  assert.throws(() => applyIK(rig, pose, { leg: 'frontL', target: [0, NaN, 0] }), /finite target/);
  assert.throws(() => applyIK(rig, pose), /finite target/);
});

/* ------------------------------------------------------------------------------------------------ determinism */

check('the axial chain excludes limbs and varies by plan', () => {
  const quadruped = axialChain(rigFor('quadruped'));
  const serpent = axialChain(rigFor('serpent'));
  assert.ok(quadruped.includes('spine') && quadruped.includes('head'));
  assert.ok(!quadruped.some((n) => /_upper$|_lower$|_foot$|^wing/.test(n)), `limb leaked into the axial chain: ${quadruped}`);
  assert.equal(serpent.length, 16);
  assert.ok(serpent.includes('body12'), `serpent body chain is ${serpent}`);
});

check('the same inputs always give the same rig, pose and IK solve', () => {
  const a = buildRig(anatomy('det', 'quadruped'));
  const b = buildRig(anatomy('det', 'quadruped'));
  assert.equal(JSON.stringify(a.joints), JSON.stringify(b.joints));
  const pa = poseLocomotion(a, 'quadruped', 0.37);
  const pb = poseLocomotion(b, 'quadruped', 0.37);
  assert.deepEqual(pa.posed, pb.posed);
  const hip = pa.posed.joints.frontL_upper.pos;
  const ikA = applyIK(a, pa.posed, { leg: 'frontL', target: [hip[0], hip[1] - 0.4, hip[2] + 0.1] });
  const ikB = applyIK(b, pb.posed, { leg: 'frontL', target: [hip[0], hip[1] - 0.4, hip[2] + 0.1] });
  assert.deepEqual(ikA.rotations, ikB.rotations);
});

check('the sphere of animation.js exports is unchanged by the rig additions', () => {
  for (const name of ['GAITS', 'GAIT_NAMES', 'gaitNames', 'gait', 'footfall', 'blend', 'ikTwoBone']) {
    assert.ok(name in ANIM, `${name} disappeared from animation.js`);
  }
  const quarter = ANIM.gait('walk', 0.25);
  assert.ok(quarter.joints.hindL_upper && quarter.joints.frontR_upper);
  assert.equal(ANIM.gaitNames().length, 5);
  assert.equal(ANIM.footfall('trot', 0.1).legs.length, 4);
  /* blend's endpoints are documented as copies; they are JSON clones, so compare against a JSON clone (-0 becomes 0). */
  assert.deepEqual(ANIM.blend(quarter, quarter, 0).joints, JSON.parse(JSON.stringify(quarter.joints)));
  assert.deepEqual(ANIM.blend(quarter, quarter, 1).joints, JSON.parse(JSON.stringify(quarter.joints)));
  const serpent = ANIM.planPose('serpent', 0.1);
  assert.deepEqual(serpent.legs, {});
  assert.equal(ANIM.planPose('quadruped', 0.1).gait, 'walk');
});

check('quaternion helpers invert and stay normalised', () => {
  const q = quatFromEuler([0.3, -0.4, 0.9]);
  const n = Math.hypot(...q);
  assert.ok(Math.abs(n - 1) < 1e-12, `quaternion norm ${n}`);
  const back = quatFromUnitVectors([0, 1, 0], [0, 1, 0]);
  assert.deepEqual(back.map((v) => Math.round(v * 1e12) / 1e12), [0, 0, 0, 1]);
  const flipped = quatFromUnitVectors([0, 1, 0], [0, -1, 0]);
  finite(flipped, 'antiparallel');
});

check('frameAt is a thin alias and PLAN_CONTRACTS covers every fauna plan', () => {
  const rig = rigFor('biped');
  assert.deepEqual(frameAt(rig, 'biped', 0.4).posed.joints.legL_upper.pos, poseLocomotion(rig, 'biped', 0.4).posed.joints.legL_upper.pos);
  assert.deepEqual(Object.keys(PLAN_CONTRACTS).sort(), PLANS.slice().sort());
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('failures:', failures.map((f) => f.name).join('; '));
  process.exit(1);
}
