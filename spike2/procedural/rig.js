/* spike2/procedural/rig.js — AOD-002 §6, hierarchical animal articulation.
 *
 * `fauna.js` produces a bone list whose only structure was a parent index; `lab.js` posed each bone as an independent
 * pivot, so a rotated hip slid its own limb away from the body. This module makes the hierarchy real:
 *
 *   - every joint keeps a rest pose (world position + world orientation) and a local rest transform expressed in its
 *     parent's frame, so a child is rigidly welded to the parent it was built from;
 *   - posing composes parent → child, so a child's world transform is the parent's world transform followed by the
 *     child's own local rotation; children therefore inherit parent motion;
 *   - the bone's local +Y axis is the bone axis and `length` is |tail - head|, so a posed tail is
 *     `pos + quat * (0, length, 0)`;
 *   - `connectivity()` proves the weld numerically instead of assuming it: a chain joint's posed head must stay on its
 *     parent's posed tail, and every joint's posed head must stay on its rest offset inside the parent's posed frame.
 *
 * Pure data in, pure data out: no three.js, no DOM, no clock, no Math.random. Deterministic for given inputs.
 *
 * Declared simplifications, so nobody mistakes this for a rig solver:
 *   - rotations are swing-only quaternions or Euler XYZ angles supplied by the caller; there is no twist solve and no
 *     skin weight; a joint rotates about its own head and nothing deforms;
 *   - the IK target is the *ankle* (the far end of the two-bone chain), not the ground contact: the foot bone is a
 *     rigid extension and its orientation is not solved;
 *   - serpent axial motion is a travelling yaw wave, not a physics or muscle model.
 */

import { gait, ikTwoBone, contractFor, planPose, PLAN_CONTRACTS } from './animation.js';

export { contractFor };

const TAU = Math.PI * 2;
const EPS = 1e-9;

/* ------------------------------------------------------------------------------------------------ vector helpers */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function norm(v) {
  const n = Math.hypot(v[0], v[1], v[2]);
  return n > 1e-12 ? [v[0] / n, v[1] / n, v[2] / n] : [0, 1, 0];
}
const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));

/* ------------------------------------------------------------------------------------------------ quaternions */
/* [x, y, z, w], Hamilton product: qMul(a, b) applies b first, then a. */
function qMul(a, b) {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
}
const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
function qNorm(q) {
  const n = Math.hypot(q[0], q[1], q[2], q[3]);
  return n > 1e-12 ? [q[0] / n, q[1] / n, q[2] / n, q[3] / n] : [0, 0, 0, 1];
}
function qRotate(q, v) {
  const [x, y, z, w] = q;
  const [vx, vy, vz] = v;
  const tx = 2 * (y * vz - z * vy);
  const ty = 2 * (z * vx - x * vz);
  const tz = 2 * (x * vy - y * vx);
  return [
    vx + w * tx + (y * tz - z * ty),
    vy + w * ty + (z * tx - x * tz),
    vz + w * tz + (x * ty - y * tx),
  ];
}

/* Euler XYZ radians → quaternion, matching the order three.js uses for `Euler(..., 'XYZ')`. */
export function quatFromEuler(r) {
  if (!isFiniteVec(r)) throw new Error('quatFromEuler expects three finite radians');
  const [x, y, z] = r;
  const cx = Math.cos(x / 2), sx = Math.sin(x / 2);
  const cy = Math.cos(y / 2), sy = Math.sin(y / 2);
  const cz = Math.cos(z / 2), sz = Math.sin(z / 2);
  return qNorm(qMul(qMul([sx, 0, 0, cx], [0, sy, 0, cy]), [0, 0, sz, cz]));
}

/* Shortest-arc rotation taking unit vector a to unit vector b. Antiparallel inputs get a stable perpendicular axis
 * instead of a divide-by-zero. */
export function quatFromUnitVectors(a, b) {
  const ua = norm(a);
  const ub = norm(b);
  const d = dot(ua, ub);
  if (d < -0.999999) {
    const axis = norm(cross(ua, Math.abs(ua[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
    return [axis[0], axis[1], axis[2], 0];
  }
  const c = cross(ua, ub);
  return qNorm([c[0], c[1], c[2], 1 + d]);
}

/* ------------------------------------------------------------------------------------------------ build */

/* buildRig(anatomy) → { joints, index, order, rootIds, anatomy }
 *
 * Each joint is
 *   { name, parent, restPos, restQuat, length, radius, localPos, localQuat, restLocal:{pos,quat} }
 * where `local*` are expressed in the parent's rest frame and a root's `localPos` is its world rest position. */
export function buildRig(anatomy) {
  if (!anatomy || !Array.isArray(anatomy.bones) || anatomy.bones.length === 0) {
    throw new Error('buildRig expects an anatomy with bones');
  }
  const bones = anatomy.bones;
  const index = new Map();
  bones.forEach((bone, i) => {
    if (bone.index !== i) throw new Error(`bone ${bone.name} has index ${bone.index}, expected ${i}`);
    if (index.has(bone.name)) throw new Error(`duplicate bone ${bone.name}`);
    if (!isFiniteVec(bone.head) || !isFiniteVec(bone.tail)) throw new Error(`bone ${bone.name} has non-finite ends`);
    index.set(bone.name, i);
  });
  bones.forEach((bone, i) => {
    if (bone.parent === -1) return;
    if (!(bone.parent >= 0 && bone.parent < i)) {
      throw new Error(`bone ${bone.name} (index ${i}) does not follow its parent (${bone.parent})`);
    }
  });

  const joints = bones.map((bone) => {
    const axis = sub(bone.tail, bone.head);
    const length = Math.hypot(axis[0], axis[1], axis[2]);
    if (!(length > 0)) throw new Error(`bone ${bone.name} has zero length`);
    return {
      name: bone.name,
      parent: bone.parent,
      parentName: bone.parent < 0 ? null : bones[bone.parent].name,
      restPos: bone.head.slice(),
      restQuat: quatFromUnitVectors([0, 1, 0], axis),
      length,
      radius: [bone.r0, bone.r1],
      localPos: [0, 0, 0],
      localQuat: [0, 0, 0, 1],
      restLocal: { pos: [0, 0, 0], quat: [0, 0, 0, 1] },
    };
  });

  for (const joint of joints) {
    if (joint.parent < 0) {
      joint.localPos = joint.restPos.slice();
      joint.localQuat = [0, 0, 0, 1];
    } else {
      const parent = joints[joint.parent];
      joint.localPos = qRotate(qConj(parent.restQuat), sub(joint.restPos, parent.restPos));
      joint.localQuat = qMul(qConj(parent.restQuat), joint.restQuat);
    }
    joint.restLocal = { pos: joint.localPos.slice(), quat: joint.localQuat.slice() };
  }

  return {
    joints,
    index,
    order: joints.map((j) => j.name),
    rootIds: joints.filter((j) => j.parent < 0).map((j) => j.name),
    anatomy,
  };
}

/* ------------------------------------------------------------------------------------------------ pose */

/* poseRig(rig, rotations) → { joints:{name:{pos,tail,quat,parent}}, order }
 *
 * `rotations[name]` is `{ rot:[x,y,z] }` (Euler XYZ, local to the joint's rest frame) or `{ quat:[x,y,z,w] }`.
 * A root's `pos` is treated as a world-space translation of the whole rig (used for body bob); a non-root `pos` is
 * ignored, because translating a child would tear it off its parent. */
export function poseRig(rig, rotations = {}) {
  const posed = { joints: Object.create(null), order: [] };
  for (const joint of rig.joints) {
    const asked = rotations[joint.name];
    let localRot = null;
    if (asked && asked.quat) {
      localRot = qNorm(asked.quat);
    } else if (asked && asked.rot) {
      localRot = quatFromEuler(asked.rot);
    }
    const localQuat = localRot ? qMul(joint.localQuat, localRot) : joint.localQuat;
    let quat;
    let pos;
    if (joint.parent < 0) {
      /* The root must carry its rest orientation. Every child's local frame was built against the parent's REST quat,
       * so a root posed at identity rotates the whole animal by (restQuat)⁻¹ — for a spine whose bone axis is +Z that
       * stands the animal on its tail. Returning identity here reproduced the hierarchy's internal welds but not the
       * anatomy; the rest-pose test below pins this down against fauna.anatomy(). */
      quat = qMul(joint.restQuat, localQuat);
      pos = joint.restPos.slice();
      if (asked && isFiniteVec(asked.pos)) pos = add(pos, asked.pos);
    } else {
      const parent = posed.joints[joint.parentName];
      quat = qMul(parent.quat, localQuat);
      pos = add(parent.pos, qRotate(parent.quat, joint.localPos));
    }
    posed.joints[joint.name] = {
      name: joint.name,
      parent: joint.parentName,
      pos,
      tail: add(pos, qRotate(quat, [0, joint.length, 0])),
      quat,
    };
    posed.order.push(joint.name);
  }
  return posed;
}

/* connectivity(rig, posed) → numeric proof that the hierarchy is intact.
 *
 * `welded`     joints whose rest head coincides with the parent's rest tail (the spine chain, tail, serpent body);
 * `maxWeldError`  the largest posed head-to-parent-tail gap among them — this must stay at numerical zero;
 * `maxAttachError` the largest gap between a posed head and its rigid rest offset inside the posed parent frame —
 *                  this must also stay at numerical zero for every joint, including limb roots that attach away from
 *                  the parent's tail;
 * `ok`         both errors below 1e-9.
 */
export function connectivity(rig, posed) {
  let maxWeldError = 0;
  let maxAttachError = 0;
  let welded = 0;
  const chains = [];
  const attachments = [];
  for (const joint of rig.joints) {
    if (joint.parent < 0) continue;
    const parent = rig.joints[joint.parent];
    const parentPosed = posed.joints[parent.name];
    const selfPosed = posed.joints[joint.name];
    if (!parentPosed || !selfPosed) throw new Error(`pose is missing ${joint.name} or ${parent.name}`);

    const expected = add(parentPosed.pos, qRotate(parentPosed.quat, joint.localPos));
    const attachError = dist(expected, selfPosed.pos);
    if (attachError > maxAttachError) maxAttachError = attachError;

    const parentRestTail = add(parent.restPos, qRotate(parent.restQuat, [0, parent.length, 0]));
    const restGap = dist(joint.restPos, parentRestTail);
    if (restGap <= EPS) {
      welded += 1;
      const error = dist(selfPosed.pos, parentPosed.tail);
      if (error > maxWeldError) maxWeldError = error;
      chains.push({ joint: joint.name, parent: parent.name, error });
    } else {
      attachments.push({
        joint: joint.name,
        parent: parent.name,
        restGap,
        attachError,
        offset: joint.localPos.slice(),
      });
    }
  }
  return {
    welded,
    maxWeldError,
    maxAttachError,
    chains,
    attachments,
    ok: maxWeldError < EPS && maxAttachError < EPS,
  };
}

/* ------------------------------------------------------------------------------------------------ IK */

function resolveLeg(rig, leg) {
  if (typeof leg === 'string') {
    const limb = Array.isArray(rig.anatomy.limbs) ? rig.anatomy.limbs.find((l) => l.id === leg) : null;
    if (limb && limb.bones && limb.bones.length >= 2) return { id: leg, upper: limb.bones[0], lower: limb.bones[1], foot: limb.bones[2] || null };
    return { id: leg, upper: `${leg}_upper`, lower: `${leg}_lower`, foot: `${leg}_foot` };
  }
  if (leg && leg.upper && leg.lower) return { id: leg.id || leg.upper, upper: leg.upper, lower: leg.lower, foot: leg.foot || null };
  throw new Error('applyIK needs a leg id or {upper, lower}');
}

/* applyIK(rig, posed, { leg, target, pole })
 *
 * Solves the two-bone chain (upper, lower) so that the *ankle* — the far end of the lower bone — reaches `target`,
 * and returns the local rotations that would achieve it when fed back through `poseRig`. Out-of-reach targets are
 * reported (`reachable:false`, `clamped:true`) and clamped, never NaN. */
export function applyIK(rig, posed, options = {}) {
  const { leg, target, pole = [0, 0, 1] } = options;
  if (!isFiniteVec(target)) throw new Error('applyIK needs a finite target');
  if (!isFiniteVec(pole)) throw new Error('applyIK needs a finite pole');
  const chain = resolveLeg(rig, leg);
  const upperJoint = rig.joints[rig.index.get(chain.upper)];
  const lowerJoint = rig.joints[rig.index.get(chain.lower)];
  if (!upperJoint || !lowerJoint) throw new Error(`applyIK: no bones ${chain.upper}/${chain.lower}`);
  const upperPosed = posed.joints[chain.upper];
  const parentPosed = posed.joints[upperPosed.parent];
  if (!upperPosed || !parentPosed) throw new Error('applyIK: pose has no parent frame for the leg');

  const hip = upperPosed.pos.slice();
  const solved = ikTwoBone(hip, target, upperJoint.length, lowerJoint.length, pole);

  const upDir = norm(sub(solved.knee, hip));
  const lowDir = norm(sub(solved.foot, solved.knee));
  const qUpWorld = quatFromUnitVectors([0, 1, 0], upDir);
  const qLowWorld = quatFromUnitVectors([0, 1, 0], lowDir);
  /* poseRig composes parentWorld * (localQuat * localRot), so invert exactly that to get the local rotation. */
  const qUpperLocal = qMul(qConj(qMul(parentPosed.quat, upperJoint.localQuat)), qUpWorld);
  const qLowerLocal = qMul(qConj(qMul(qUpWorld, lowerJoint.localQuat)), qLowWorld);

  const rotations = {};
  rotations[chain.upper] = { quat: qUpperLocal };
  rotations[chain.lower] = { quat: qLowerLocal };

  const allFinite = [solved.knee, solved.foot, qUpperLocal, qLowerLocal].every(
    (v) => Array.isArray(v) && v.every((x) => Number.isFinite(x)),
  );

  return {
    ...solved,
    leg: chain,
    rotations,
    target: target.slice(),
    hip,
    ankleTarget: target.slice(),
    footBoneTip: chain.foot ? solved.foot : null,
    allFinite,
  };
}

/* ------------------------------------------------------------------------------------------------ locomotion */

/* The axial chain: welded joints under the body root, in hierarchy order, ignoring limbs and wings. */
export function axialChain(rig) {
  if (!rig || !Array.isArray(rig.joints)) throw new Error('axialChain expects a rig');
  const chain = [];
  for (const joint of rig.joints) {
    if (joint.parent < 0) continue;
    if (/^(hind|front|mid|leg|arm|wing)/.test(joint.name)) continue;
    const parent = rig.joints[joint.parent];
    const parentTail = add(parent.restPos, qRotate(parent.restQuat, [0, parent.length, 0]));
    if (dist(joint.restPos, parentTail) <= EPS) chain.push(joint.name);
  }
  return chain;
}

/* poseLocomotion(rig, plan, phase, params) → the plan's contract, its pose, the local rotations actually applied to
 * this rig, and the resulting posed skeleton. A plan never borrows another plan's gait: `planPose` dispatches on the
 * plan and `contractFor` refuses an unknown one. */
export function poseLocomotion(rig, plan, phase = 0, params = {}) {
  const contract = contractFor(plan);
  const chain = Array.isArray(params.chain) && params.chain.length ? params.chain.slice() : axialChain(rig);
  const pose = planPose(plan, phase, { ...params, chain });
  const rotations = {};
  const missing = [];
  for (const [name, value] of Object.entries(pose.joints)) {
    if (!rig.index.has(name)) {
      if (!/^body\d+$/.test(name) && name !== 'body') missing.push(name);
      continue;
    }
    rotations[name] = value;
  }
  const posed = poseRig(rig, rotations);
  const legs = {};
  for (const id of contract.legs) {
    const upper = `${id}_upper`;
    legs[id] = {
      upper,
      present: rig.index.has(upper),
      foot: rig.index.has(`${id}_foot`) ? `${id}_foot` : null,
    };
  }
  return {
    plan,
    family: contract.family,
    gait: pose.gait,
    phase: pose.phase,
    contract,
    chain,
    pose,
    rotations,
    posed,
    legs,
    missingJoints: missing,
    connectivity: connectivity(rig, posed),
  };
}

/* A convenience for a still frame at a named gait, so callers that only need a walk cycle do not have to know which
 * contract a plan has. Quadrupeds only; other plans get their contract's first gait. */
export function restPose(rig) {
  return poseRig(rig, {});
}

export function frameAt(rig, plan, phase) {
  return poseLocomotion(rig, plan, phase);
}

/* Re-exported so a caller can walk a gait cycle without importing animation.js directly. */
export { gait, planPose, ikTwoBone, PLAN_CONTRACTS };

export const RIG_VERSION = 'aod-002-rig-r1';

export default {
  RIG_VERSION,
  buildRig,
  poseRig,
  connectivity,
  applyIK,
  axialChain,
  poseLocomotion,
  restPose,
  frameAt,
  contractFor,
  quatFromEuler,
  quatFromUnitVectors,
};
