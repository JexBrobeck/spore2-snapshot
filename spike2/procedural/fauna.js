/* spike2/procedural/fauna.js — AOD-002 WP-03: procedural animal anatomy.
 *
 * Pure data. No three.js, no DOM, no renderer import: this module turns a seed and a body plan into a skeleton that a
 * renderer (or a test) can consume. It is experimental and NOT wired into production; `spike2/live/main.js` does not
 * import it yet, so nothing here changes what the spike page draws.
 *
 * Conventions:
 *   - metres, right-handed, +y up, +z forward (the direction the animal faces).
 *   - every bone is a segment {head, tail, r0, r1}; parents always precede children in `bones`.
 *   - lengths scale as mass^(1/3), girth (limb radius) as mass^0.37, which is the usual allometric range for
 *     terrestrial vertebrates (0.33..0.40). The exponent is a declared modelling choice, not a measurement.
 *   - bilateral limbs are built once per pair and mirrored, so both sides share lengths and radii exactly.
 *
 * What is generated: proportions, girth and bone layout. What is not: authoritative simulation mass, behaviour, or
 * collision. `anatomy()` is deterministic for a given (seed, plan, mass).
 */

const TWO_PI = Math.PI * 2;

export const PLANS = Object.freeze(['quadruped', 'biped', 'hexapod', 'serpent', 'flyer']);

/* Reference-animal proportions per plan, at the plan's reference mass. All lengths are metres at that mass. */
const SPECS = {
  quadruped: {
    refMass: 60, bodyLen: 1.10, hipH: 0.64, legLen: 0.60, neck: 0.24, head: 0.20, tailSegs: 3,
    pairs: [{ name: 'hind', z: -0.20, x: 0.15 }, { name: 'front', z: 0.24, x: 0.14 }],
  },
  biped: {
    refMass: 70, bodyLen: 0.62, hipH: 0.95, legLen: 0.92, neck: 0.10, head: 0.15, tailSegs: 0, arms: true,
    pairs: [{ name: 'leg', z: 0.0, x: 0.10 }],
  },
  hexapod: {
    refMass: 8, bodyLen: 0.55, hipH: 0.24, legLen: 0.26, neck: 0.10, head: 0.13, tailSegs: 1,
    pairs: [{ name: 'hind', z: -0.26, x: 0.11 }, { name: 'mid', z: 0.0, x: 0.13 }, { name: 'front', z: 0.24, x: 0.11 }],
  },
  serpent: {
    refMass: 12, bodyLen: 2.20, hipH: 0.10, legLen: 0, neck: 0.06, head: 0.06, tailSegs: 0, spineSegments: 12,
    pairs: [],
  },
  flyer: {
    refMass: 1.2, bodyLen: 0.34, hipH: 0.17, legLen: 0.15, neck: 0.07, head: 0.10, tailSegs: 1, wings: true,
    pairs: [{ name: 'leg', z: -0.05, x: 0.08 }],
  },
};

/* ---------------------------------------------------------------- deterministic random */

function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- small helpers */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 6) => Number(v.toFixed(d));

function boneBuilder() {
  const bones = [];
  const byName = new Map();
  function add(name, parent, head, tail, r0, r1) {
    if (byName.has(name)) throw new Error(`duplicate bone ${name}`);
    const parentIndex = parent === null ? -1 : byName.get(parent);
    if (parent !== null && parentIndex === undefined) throw new Error(`missing parent ${parent} for ${name}`);
    const bone = {
      name,
      index: bones.length,
      parent: parentIndex,
      head: head.map((v) => round(v)),
      tail: tail.map((v) => round(v)),
      r0: round(r0),
      r1: round(r1),
    };
    bones.push(bone);
    byName.set(name, bone.index);
    return bone;
  }
  return { bones, byName, add };
}

function segmentLength(bone) {
  const dx = bone.tail[0] - bone.head[0];
  const dy = bone.tail[1] - bone.head[1];
  const dz = bone.tail[2] - bone.head[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/* ---------------------------------------------------------------- anatomy */

export function anatomy(seed = 'fauna', plan = 'quadruped', opts = {}) {
  const spec = SPECS[plan];
  if (!spec) throw new Error(`unknown plan ${plan}; expected one of ${PLANS.join(', ')}`);

  const mass = opts.mass === undefined ? spec.refMass : opts.mass;
  if (!(mass > 0)) throw new Error('mass must be positive');
  const jitter = opts.jitter === undefined ? 0.02 : clamp(opts.jitter, 0, 0.15);
  /* Optional plan-shape overrides: the live world carries a recorded tail and reach into the body this way. They default
   * to the plan's own values, so every existing caller and test is unchanged. */
  const tailSegs = opts.tailSegs === undefined ? spec.tailSegs : clamp(Math.round(opts.tailSegs), 0, 3);
  const neckMul = opts.neck === undefined ? 1 : clamp(opts.neck, 0.6, 1.8);

  const rand = mulberry32(hashSeed(`${seed}|${plan}|${mass}`));
  const jit = () => 1 + (rand() * 2 - 1) * jitter;

  const massScale = mass / spec.refMass;
  const scale = Math.cbrt(massScale);     // lengths
  const girth = Math.pow(massScale, 0.37); // radii
  const L = spec.bodyLen * scale;
  const hipH = spec.hipH * scale;
  const legLen = spec.legLen * scale;

  const b = boneBuilder();

  /* pelvis → spine → chest → neck → head, always in that order so parents precede children. */
  const pelvisHead = [0, hipH, -0.14 * L];
  const pelvis = b.add('pelvis', null, pelvisHead, [0, hipH + 0.02 * L, 0.02 * L],
    0.13 * L * girth * jit(), 0.12 * L * girth * jit());
  const spine = b.add('spine', 'pelvis', pelvis.tail, [0, hipH + 0.05 * L, 0.18 * L],
    0.12 * L * girth * jit(), 0.13 * L * girth * jit());
  const chest = b.add('chest', 'spine', spine.tail, [0, hipH + 0.04 * L, 0.30 * L],
    0.13 * L * girth * jit(), 0.10 * L * girth * jit());
  const neckTail = [0, hipH + 0.04 * L + spec.neck * L * 0.9 * neckMul, 0.30 * L + spec.neck * L * neckMul];
  const neck = b.add('neck', 'chest', chest.tail, neckTail, 0.07 * L * girth * jit(), 0.055 * L * girth * jit());
  const headTail = [0, neckTail[1] + 0.04 * L, neckTail[2] + spec.head * L];
  b.add('head', 'neck', neckTail, headTail, 0.06 * L * girth * jit(), 0.035 * L * girth * jit());

  /* tail chain, backwards from the pelvis */
  if (tailSegs > 0) {
    let parent = 'pelvis';
    let from = pelvisHead.slice();
    for (let i = 0; i < tailSegs; i++) {
      const step = (0.10 + 0.02 * i) * L;
      const to = [0, from[1] - 0.02 * L, from[2] - step];
      const name = `tail${i + 1}`;
      b.add(name, parent, from, to, (0.05 - 0.008 * i) * L * girth * jit(), (0.04 - 0.008 * i) * L * girth * jit());
      parent = name;
      from = to;
    }
  }

  /* serpent: one chain, girth tapering toward the tail, no limbs */
  const spineSegments = [];
  if (spec.spineSegments) {
    const seg = (spec.bodyLen * scale) / spec.spineSegments;
    let parent = 'head';
    let from = headTail.slice();
    for (let i = 0; i < spec.spineSegments; i++) {
      const to = [0, from[1] - 0.004 * L, from[2] - seg];
      const taper = 1 - (i / spec.spineSegments) * 0.85;
      const name = `body${i + 1}`;
      b.add(name, parent, from, to, 0.075 * L * girth * taper * jit(), 0.07 * L * girth * taper * jit());
      spineSegments.push(name);
      parent = name;
      from = to;
    }
  }

  /* limbs: built once per pair, then mirrored so both sides share lengths and radii */
  const limbs = [];
  for (const pair of spec.pairs) {
    const upperLen = legLen * 0.50;
    const lowerLen = legLen * 0.45;
    const rUpper = 0.045 * spec.bodyLen * girth * jit();
    const rLower = 0.033 * spec.bodyLen * girth * jit();
    const kneeZ = pair.z * L - 0.02 * L;
    const ankleZ = pair.z * L + 0.02 * L;
    const toeZ = pair.z * L + 0.10 * L;
    for (const side of [-1, 1]) {
      const id = `${pair.name}${side < 0 ? 'L' : 'R'}`;
      const x = side * pair.x * L;
      const hip = [x, hipH, pair.z * L];
      const upper = `${id}_upper`;
      const lower = `${id}_lower`;
      const foot = `${id}_foot`;
      const knee = [x, hipH - upperLen, kneeZ];
      const ankle = [x, hipH - upperLen - lowerLen, ankleZ];
      const toe = [x, 0.012 * L, toeZ];
      const parentBone = pair.z >= 0 ? 'chest' : 'pelvis';
      b.add(upper, parentBone, hip, knee, rUpper, rUpper * 0.86);
      b.add(lower, upper, knee, ankle, rLower, rLower * 0.8);
      b.add(foot, lower, ankle, toe, rLower * 0.7, rLower * 0.45);
      limbs.push({
        id, pair: pair.name, side, bones: [upper, lower, foot],
        proximal: hip, lengths: [upperLen, lowerLen, segmentLength(b.bones[b.byName.get(foot)])],
        distal: toe,
      });
    }
  }

  /* arms: only primates/bipeds; shorter than legs, same mirroring rule */
  if (spec.arms) {
    const armLen = legLen * 0.74;
    for (const side of [-1, 1]) {
      const id = `arm${side < 0 ? 'L' : 'R'}`;
      const shoulder = [side * 0.12 * L, hipH + 0.05 * L, chest.tail[2] - 0.02 * L];
      const elbow = [shoulder[0], shoulder[1] - armLen * 0.52, shoulder[2] - 0.02 * L];
      const wrist = [shoulder[0], shoulder[1] - armLen * 0.96, shoulder[2] + 0.04 * L];
      b.add(`${id}_upper`, 'chest', shoulder, elbow, 0.038 * spec.bodyLen * girth * jit(), 0.032 * spec.bodyLen * girth * jit());
      b.add(`${id}_lower`, `${id}_upper`, elbow, wrist, 0.030 * spec.bodyLen * girth * jit(), 0.024 * spec.bodyLen * girth * jit());
      limbs.push({ id, pair: 'arm', side, bones: [`${id}_upper`, `${id}_lower`], proximal: shoulder, lengths: [armLen * 0.52, armLen * 0.44], distal: wrist });
    }
  }

  /* wings: humerus→forearm→hand, plus the membrane span the renderer would need */
  let wing = null;
  if (spec.wings) {
    const spanEach = 0.9 * L;
    const wingBones = { L: [], R: [] };
    for (const side of [-1, 1]) {
      const tag = side < 0 ? 'L' : 'R';
      const shoulder = [side * 0.07 * L, hipH + 0.06 * L, 0.10 * L];
      const elbow = [side * 0.32 * L, hipH + 0.10 * L, 0.06 * L];
      const wrist = [side * (0.32 * L + 0.28 * L), hipH + 0.08 * L, 0.02 * L];
      const tip = [side * (0.32 * L + 0.60 * L), hipH + 0.04 * L, -0.04 * L];
      b.add(`wing${tag}_humerus`, 'chest', shoulder, elbow, 0.022 * L * girth * jit(), 0.017 * L * girth * jit());
      b.add(`wing${tag}_forearm`, `wing${tag}_humerus`, elbow, wrist, 0.016 * L * girth * jit(), 0.012 * L * girth * jit());
      b.add(`wing${tag}_hand`, `wing${tag}_forearm`, wrist, tip, 0.011 * L * girth * jit(), 0.006 * L * girth * jit());
      wingBones[tag] = [`wing${tag}_humerus`, `wing${tag}_forearm`, `wing${tag}_hand`];
    }
    wing = { span: spanEach * 2, chord: 0.22 * L, bones: wingBones };
  }

  /* Inertia as a uniform ellipsoid with the animal's mass: deliberately coarse, reported as an estimate. */
  const a = 0.5 * L;
  const bb = 0.16 * L;
  const c = 0.18 * L;
  const inertia = {
    ixx: (mass / 5) * (bb * bb + c * c),
    iyy: (mass / 5) * (a * a + c * c),
    izz: (mass / 5) * (a * a + bb * bb),
    model: 'uniform ellipsoid, coarse',
  };

  const result = {
    seed, plan, mass, units: 'm',
    scale, bodyLength: round(L), hipHeight: round(hipH), legLength: round(legLen),
    tailSegs: tailSegs, neck: round(neckMul),
    bones: b.bones, limbs, wing, spineSegments,
    allometry: { lengthExponent: 1 / 3, girthExponent: 0.37 },
    inertia,
  };
  result.budget = budget(result);
  return result;
}

/* ---------------------------------------------------------------- mesh-ready output */

export function skeletonGeometry(an) {
  if (!an || !Array.isArray(an.bones)) throw new Error('skeletonGeometry expects an anatomy');
  const capsules = an.bones.map((bone) => ({
    name: bone.name,
    a: bone.head.slice(),
    b: bone.tail.slice(),
    ra: bone.r0,
    rb: bone.r1,
  }));
  const points = new Float32Array(an.bones.length * 6);
  an.bones.forEach((bone, i) => {
    points.set(bone.head, i * 6);
    points.set(bone.tail, i * 6 + 3);
  });
  /* A capsule drawn as an 8-sided tube with two hemispherical caps: 8 segments * 2 rings, ~32 triangles per bone. */
  const triangles = capsules.length * 32;
  return {
    capsules, points,
    vertexEstimate: capsules.length * 18,
    triangleEstimate: triangles,
    bones: capsules.length,
  };
}

export function budget(an) {
  const geo = skeletonGeometry(an);
  const maxBoneLength = an.bones.reduce((m, bone) => Math.max(m, segmentLength(bone)), 0);
  return {
    bones: an.bones.length,
    limbs: an.limbs.length,
    capsules: geo.capsules.length,
    vertexEstimate: geo.vertexEstimate,
    triangleEstimate: geo.triangleEstimate,
    maxBoneLength: round(maxBoneLength),
    /* Draw calls a naive renderer needs if it emits one mesh per bone. */
    drawCallsIfPerBone: an.bones.length,
  };
}

export function boneOf(an, name) {
  const bone = an.bones.find((x) => x.name === name);
  if (!bone) throw new Error(`no bone ${name}`);
  return bone;
}

export default { PLANS, anatomy, skeletonGeometry, budget, boneOf };
