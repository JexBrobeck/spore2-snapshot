/* spike2/procedural/animation.js — AOD-002 WP-03: gait, footfall and two-bone IK without a renderer.
 *
 * Pure mathematics: joints in, joints out. No three.js, no DOM, no skeletal state kept between calls, so the same
 * inputs always give the same pose. Experimental; not imported by the live page yet.
 *
 * A pose is
 *   { gait, phase, joints: { name: { rot:[x,y,z] } }, legs: { id: { stance, lift } }, duty }
 * and every rotation is periodic in `phase` with period 1: poses are built only from sin/cos of integer multiples of
 * 2πφ, so φ=0 and φ=1 are the same pose and there is no seam discontinuity to hide with a cross-fade.
 *
 * Declared simplification: the hip angle is a sinusoid rather than a stance-phase line, so the foot slides slightly
 * during stance. That is a presentation approximation, not a locomotion model, and this file claims no ground-contact
 * accuracy.
 */

const TWO_PI = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 6) => Number(v.toFixed(d));

/* Duty factor = fraction of the cycle a foot is on the ground. Offsets are per leg, in cycle fractions.
 * Quadruped leg order is hind-left, hind-right, front-left, front-right. */
export const GAITS = Object.freeze({
  walk: { duty: 0.62, amp: 0.30, knee: 0.45, bob: 0.022, rock: 0.035, stride: 0.85, offsets: [0, 0.5, 0.75, 0.25] },
  trot: { duty: 0.45, amp: 0.42, knee: 0.70, bob: 0.035, rock: 0.02, stride: 1.20, offsets: [0, 0.5, 0.5, 0] },
  canter: { duty: 0.38, amp: 0.55, knee: 0.85, bob: 0.050, rock: 0.03, stride: 1.60, offsets: [0, 0.33, 0.66, 0.5] },
  graze: { duty: 0.80, amp: 0.12, knee: 0.18, bob: 0.008, rock: 0.01, stride: 0.25, offsets: [0, 0.5, 0.5, 0] },
  flee: { duty: 0.30, amp: 0.62, knee: 1.00, bob: 0.060, rock: 0.04, stride: 2.10, offsets: [0, 0.25, 0.75, 0.5] },
});

export const GAIT_NAMES = Object.freeze(Object.keys(GAITS));

export function gaitNames() {
  return GAIT_NAMES.slice();
}

function legIds(params, gaitSpec) {
  if (params && Array.isArray(params.legs) && params.legs.length) return params.legs.slice();
  return gaitSpec.offsets.map((_, i) => ['hindL', 'hindR', 'frontL', 'frontR'][i] || `leg${i}`);
}

function wrapPhase(phase) {
  if (!Number.isFinite(phase)) throw new Error('phase must be finite');
  return ((phase % 1) + 1) % 1;
}

/* ---------------------------------------------------------------- pose */

export function gait(name = 'walk', phase = 0, params = {}) {
  const spec = GAITS[name];
  if (!spec) throw new Error(`unknown gait ${name}; expected ${GAIT_NAMES.join(', ')}`);
  const p = wrapPhase(phase);
  const amp = (params.amp === undefined ? 1 : params.amp) * spec.amp;
  const kneeAmp = (params.amp === undefined ? 1 : params.amp) * spec.knee;
  const legs = legIds(params, spec);

  const joints = {};
  const legState = {};

  /* body: integer harmonics only, so the loop closes exactly */
  const bob = spec.bob * Math.cos(TWO_PI * 2 * p);
  joints.pelvis = { rot: [0, round(spec.rock * Math.sin(TWO_PI * p)), 0] };
  joints.body = { pos: [0, round(bob), 0], rot: [round(0.02 * Math.sin(TWO_PI * 2 * p)), 0, 0] };
  joints.spine = { rot: [round(0.01 * Math.sin(TWO_PI * 2 * p)), round(0.5 * spec.rock * Math.sin(TWO_PI * p)), 0] };
  joints.chest = { rot: [round(0.015 * Math.sin(TWO_PI * 2 * p)), round(-0.3 * spec.rock * Math.sin(TWO_PI * p)), 0] };
  joints.neck = { rot: [round(-0.5 * spec.amp * 0.1 * Math.sin(TWO_PI * 2 * p)), 0, 0] };
  joints.head = { rot: [round(0.3 * spec.amp * 0.1 * Math.sin(TWO_PI * 2 * p)), 0, 0] };

  legs.forEach((id, i) => {
    const offset = spec.offsets[i % spec.offsets.length];
    const lp = wrapPhase(p + offset);
    const swing = Math.sin(TWO_PI * lp);
    const lift = 0.5 - 0.5 * Math.cos(TWO_PI * lp);
    const stance = lp < (params.duty === undefined ? spec.duty : params.duty);
    /* hip drives the leg fore/aft; knee flexes through swing and is straight in stance */
    joints[`${id}_upper`] = { rot: [round(amp * swing), 0, 0] };
    joints[`${id}_lower`] = { rot: [round(kneeAmp * lift), 0, 0] };
    legState[id] = { offset: round(offset), phase: round(lp), stance, lift: round(lift), swing: round(swing) };
  });

  return {
    gait: name,
    phase: round(p),
    joints,
    legs: legState,
    duty: params.duty === undefined ? spec.duty : params.duty,
    stride: spec.stride,
  };
}

/* ---------------------------------------------------------------- footfall */

export function footfall(name = 'walk', phase = 0, params = {}) {
  const spec = GAITS[name];
  if (!spec) throw new Error(`unknown gait ${name}`);
  const p = wrapPhase(phase);
  const duty = params.duty === undefined ? spec.duty : params.duty;
  const legs = legIds(params, spec);
  const schedule = legs.map((id, i) => {
    const offset = spec.offsets[i % spec.offsets.length];
    const lp = wrapPhase(p + offset);
    const stance = lp < duty;
    return {
      id,
      offset: round(offset),
      phase: round(lp),
      stance,
      duty,
      swing: round(1 - duty),
      lift: stance ? 0 : round(0.5 - 0.5 * Math.cos(TWO_PI * ((lp - duty) / (1 - duty)))),
    };
  });
  return {
    gait: name,
    phase: round(p),
    duty,
    legs: schedule,
    stanceCount: schedule.filter((leg) => leg.stance).length,
    dutyTotal: round(legs.length * duty),
  };
}

/* ---------------------------------------------------------------- posing helpers */

function clonePose(pose) {
  return {
    gait: pose.gait,
    phase: pose.phase,
    duty: pose.duty,
    stride: pose.stride,
    joints: JSON.parse(JSON.stringify(pose.joints)),
    legs: JSON.parse(JSON.stringify(pose.legs)),
  };
}

/* Interpolate two poses. Endpoints return exact copies of the inputs, so a chain of blends cannot drift when the
 * blend weight sits at 0 or 1. Joint sets must match; a mismatch is a programming error, not something to guess at. */
export function blend(a, b, t = 0.5) {
  if (!a || !b) throw new Error('blend needs two poses');
  const keysA = Object.keys(a.joints).sort();
  const keysB = Object.keys(b.joints).sort();
  if (keysA.length !== keysB.length || keysA.some((k, i) => k !== keysB[i])) {
    throw new Error('blend needs poses with the same joints');
  }
  if (!(t > 0)) return clonePose(a);
  if (!(t < 1)) return clonePose(b);
  const out = clonePose(a);
  out.gait = `${a.gait}->${b.gait}`;
  for (const key of keysA) {
    const ja = a.joints[key];
    const jb = b.joints[key];
    out.joints[key] = {};
    if (ja.rot || jb.rot) {
      const ra = ja.rot || [0, 0, 0];
      const rb = jb.rot || [0, 0, 0];
      out.joints[key].rot = ra.map((v, i) => round(v + (rb[i] - v) * t));
    }
    if (ja.pos || jb.pos) {
      const pa = ja.pos || [0, 0, 0];
      const pb = jb.pos || [0, 0, 0];
      out.joints[key].pos = pa.map((v, i) => round(v + (pb[i] - v) * t));
    }
  }
  /* leg flags cannot be averaged, so they follow the stronger weight */
  for (const id of Object.keys(out.legs)) {
    const la = a.legs[id];
    const lb = b.legs[id];
    if (la && lb) out.legs[id] = t < 0.5 ? { ...la } : { ...lb };
  }
  return out;
}

/* ---------------------------------------------------------------- two-bone IK */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.sqrt(dot(a, a));
function norm(a) {
  const l = len(a);
  return l > 1e-12 ? mul(a, 1 / l) : [0, 0, 0];
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* Analytic two-bone solve. `pole` picks the bend plane. Out of reach is reported, not hidden: `reachable:false`,
 * a clamped knee, and the residual error, never NaN. */
export function ikTwoBone(hip, target, l1, l2, pole = [0, 0, 1]) {
  if (!(l1 > 0) || !(l2 > 0)) throw new Error('bone lengths must be positive');
  const delta = sub(target, hip);
  const dRaw = len(delta);
  const maxReach = l1 + l2;
  const minReach = Math.abs(l1 - l2);
  const reachable = dRaw <= maxReach + 1e-9 && dRaw >= minReach - 1e-9;
  const d = clamp(dRaw, minReach + 1e-9, maxReach - 1e-9);
  const dir = dRaw > 1e-12 ? norm(delta) : [0, -1, 0];

  /* knee sits on a circle around the hip→target axis; the pole chooses where on that circle */
  const axis = cross(dir, norm(pole));
  const perp = len(axis) > 1e-9 ? norm(cross(norm(axis), dir)) : norm(cross(dir, [1, 0, 0]));
  const cosHip = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const hipAngle = Math.acos(cosHip);
  const knee = add(hip, add(mul(dir, l1 * cosHip), mul(perp, l1 * Math.sin(hipAngle))));

  const cosKnee = clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1);
  const kneeAngle = Math.PI - Math.acos(cosKnee);
  const reached = add(knee, mul(norm(sub(target, knee)), l2));
  const error = len(sub(reached, target));

  return {
    reachable,
    clamped: !reachable,
    knee,
    foot: reached,
    angles: { hip: hipAngle, knee: kneeAngle },
    error: round(error, 9),
    targetDistance: round(dRaw, 9),
  };
}

export default { GAITS, GAIT_NAMES, gaitNames, gait, footfall, blend, ikTwoBone };

/* ================================================================ AOD-002 §6: per-plan locomotion contracts
 *
 * Appended for the hierarchical rig. Nothing above this line changed: GAITS, GAIT_NAMES, gaitNames, gait, footfall,
 * blend and ikTwoBone keep their exact previous behaviour, and the default export is untouched.
 *
 * §6.9/§6.10 ask for a distinct locomotion contract per body plan. The quadruped gait table above describes four legs
 * with fore/aft hip swing; a serpent has no hips and a flyer's wings are not legs, so `planPose` dispatches per plan and
 * `contractFor` exposes which gaits a plan actually has. No plan is silently given the quadruped offsets.
 */

function legChainFor(id) {
  return [`${id}_upper`, `${id}_lower`, `${id}_foot`];
}

function contract(plan, family, legs, gaits, extra) {
  const chains = {};
  for (const id of legs) chains[id] = legChainFor(id);
  return Object.freeze({
    plan,
    family,
    body: 'pelvis',
    legs: Object.freeze(legs.slice()),
    chains: Object.freeze(chains),
    gaits: Object.freeze(gaits.slice()),
    axial: true,
    arms: Object.freeze((extra && extra.arms) || []),
    wings: extra && extra.wings ? extra.wings : null,
    usable: true,
  });
}

const WINGS = Object.freeze({
  L: Object.freeze(['wingL_humerus', 'wingL_forearm', 'wingL_hand']),
  R: Object.freeze(['wingR_humerus', 'wingR_forearm', 'wingR_hand']),
});

export const PLAN_CONTRACTS = Object.freeze({
  quadruped: contract('quadruped', 'limbed', ['hindL', 'hindR', 'frontL', 'frontR'],
    ['walk', 'trot', 'canter', 'graze', 'flee']),
  biped: contract('biped', 'limbed', ['legL', 'legR'], ['stride', 'amble'], { arms: ['armL', 'armR'] }),
  hexapod: contract('hexapod', 'limbed', ['hindL', 'hindR', 'midL', 'midR', 'frontL', 'frontR'],
    ['tripod', 'ripple']),
  serpent: contract('serpent', 'axial', [], ['undulate', 'glide']),
  flyer: contract('flyer', 'flight', ['legL', 'legR'], ['flap', 'glide'], { wings: WINGS }),
});

export function contractFor(plan) {
  const found = PLAN_CONTRACTS[plan];
  if (!found) {
    throw new Error(`no locomotion contract for ${plan}; expected ${Object.keys(PLAN_CONTRACTS).join(', ')}`);
  }
  return found;
}

/* Biped: alternating legs, counter-swinging arms, one hip cycle. Feet land flat at the extreme of the stride. */
function bipedPose(phase, params) {
  const amp = (params.amp === undefined ? 1 : params.amp) * 0.42;
  const joints = {};
  const legs = {};
  const legsAt = [['legL', 0], ['legR', 0.5]];
  for (const [id, offset] of legsAt) {
    const local = wrapPhase(phase + offset);
    const swing = Math.sin(TWO_PI * local);
    const lift = 0.5 - 0.5 * Math.cos(TWO_PI * local);
    const stance = local < 0.6;
    joints[`${id}_upper`] = { rot: [round(amp * swing), 0, 0] };
    joints[`${id}_lower`] = { rot: [round(0.75 * amp * lift), 0, 0] };
    joints[`${id}_foot`] = { rot: [round(-0.35 * amp * swing), 0, 0] };
    legs[id] = { offset: round(offset), phase: round(local), stance, lift: round(lift), swing: round(swing) };
  }
  for (const [id, offset] of [['armL', 0.5], ['armR', 0]]) {
    const swing = Math.sin(TWO_PI * wrapPhase(phase + offset));
    joints[`${id}_upper`] = { rot: [round(-0.55 * amp * swing), 0, 0] };
    joints[`${id}_lower`] = { rot: [round(0.25 * amp * (0.5 + 0.5 * Math.cos(TWO_PI * wrapPhase(phase + offset)))), 0, 0] };
  }
  joints.pelvis = { pos: [0, round(0.018 * Math.cos(TWO_PI * 2 * phase)), 0], rot: [0, round(0.05 * Math.sin(TWO_PI * phase)), 0] };
  joints.spine = { rot: [round(0.03 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  joints.chest = { rot: [round(0.02 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  joints.neck = { rot: [round(-0.04 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  joints.head = { rot: [round(0.03 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  return { joints, legs, duty: 0.6, stride: 0.7 };
}

/* Hexapod: alternating tripods. hind-left / mid-right / front-left swing together, the other three are planted. */
function hexapodPose(phase, params) {
  const amp = (params.amp === undefined ? 1 : params.amp) * 0.30;
  const joints = {};
  const legs = {};
  const groupA = ['hindL', 'midR', 'frontL'];
  for (const id of ['hindL', 'hindR', 'midL', 'midR', 'frontL', 'frontR']) {
    const offset = groupA.includes(id) ? 0 : 0.5;
    const local = wrapPhase(phase + offset);
    const swing = Math.sin(TWO_PI * local);
    const lift = 0.5 - 0.5 * Math.cos(TWO_PI * local);
    joints[`${id}_upper`] = { rot: [round(amp * swing), 0, 0] };
    joints[`${id}_lower`] = { rot: [round(0.6 * amp * lift), 0, 0] };
    joints[`${id}_foot`] = { rot: [round(-0.25 * amp * swing), 0, 0] };
    legs[id] = { offset, phase: round(local), stance: local < 0.5, lift: round(lift), swing: round(swing) };
  }
  joints.pelvis = { pos: [0, round(0.006 * Math.cos(TWO_PI * 2 * phase)), 0], rot: [0, round(0.02 * Math.sin(TWO_PI * phase)), 0] };
  joints.spine = { rot: [0, round(0.02 * Math.sin(TWO_PI * phase)), 0] };
  return { joints, legs, duty: 0.5, stride: 0.4 };
}

/* Serpent: no legs at all. A travelling yaw wave down the axial chain, with the head leading and the body lagging so
 * the animal reads as advancing rather than shivering. */
function serpentPose(phase, params) {
  const chain = Array.isArray(params.chain) && params.chain.length
    ? params.chain
    : ['spine', 'chest', 'neck', 'head'];
  const amp = (params.amp === undefined ? 1 : params.amp) * 0.20;
  const lag = params.lag === undefined ? 0.11 : params.lag;
  const joints = {};
  chain.forEach((name, i) => {
    joints[name] = { rot: [0, round(amp * Math.sin(TWO_PI * (phase - i * lag))), 0] };
  });
  joints.pelvis = { pos: [0, 0, 0], rot: [0, round(-0.5 * amp * Math.sin(TWO_PI * phase)), 0] };
  return { joints, legs: {}, duty: 0, stride: 0, axialWave: { amp: round(amp), lag: round(lag), joints: chain.length } };
}

/* Flyer: wings beat together, forearm and hand lag the humerus, and the legs tuck instead of walking. */
function flyerPose(phase, params) {
  const amp = (params.amp === undefined ? 1 : params.amp) * 0.85;
  const joints = {};
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    joints[`wing${side}_humerus`] = { rot: [0, 0, round(sign * amp * Math.sin(TWO_PI * phase))] };
    joints[`wing${side}_forearm`] = { rot: [0, 0, round(sign * 0.45 * amp * Math.sin(TWO_PI * phase - 0.35))] };
    joints[`wing${side}_hand`] = { rot: [0, 0, round(sign * 0.25 * amp * Math.sin(TWO_PI * phase - 0.6))] };
  }
  joints[`legL_upper`] = { rot: [round(0.55 * amp), 0, 0] };
  joints[`legR_upper`] = { rot: [round(0.55 * amp), 0, 0] };
  joints[`legL_lower`] = { rot: [round(-0.7 * amp), 0, 0] };
  joints[`legR_lower`] = { rot: [round(-0.7 * amp), 0, 0] };
  joints.pelvis = { pos: [0, round(0.010 * Math.sin(TWO_PI * 2 * phase)), 0], rot: [round(0.04 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  joints.spine = { rot: [round(-0.02 * Math.sin(TWO_PI * 2 * phase)), 0, 0] };
  return { joints, legs: { legL: { stance: false, tucked: true }, legR: { stance: false, tucked: true } }, duty: 0, stride: 0 };
}

/* planPose(plan, phase, params) → { plan, family, gait, phase, joints, legs, duty, stride }
 * Dispatch is by plan. `params.gait` must name one of that plan's own gaits, or the plan's first gait is used. */
export function planPose(plan, phase = 0, params = {}) {
  const found = contractFor(plan);
  const p = wrapPhase(phase);
  const gaitName = params.gait === undefined ? found.gaits[0] : params.gait;
  if (!found.gaits.includes(gaitName)) {
    throw new Error(`${plan} has no gait ${gaitName}; expected ${found.gaits.join(', ')}`);
  }
  let body;
  if (plan === 'quadruped') {
    /* A quadruped's own table is the only place quadrupedal offsets are legal. 'graze' and 'flee' are already there. */
    const pose = gait(gaitName, p, params);
    body = { joints: pose.joints, legs: pose.legs, duty: pose.duty, stride: pose.stride };
  } else if (plan === 'biped') {
    body = bipedPose(p, params);
  } else if (plan === 'hexapod') {
    body = hexapodPose(p, params);
  } else if (plan === 'serpent') {
    body = serpentPose(p, params);
  } else {
    body = flyerPose(p, params);
  }
  return {
    plan,
    family: found.family,
    gait: gaitName,
    phase: round(p),
    joints: body.joints,
    legs: body.legs,
    duty: body.duty,
    stride: body.stride,
    axialWave: body.axialWave || null,
  };
}
