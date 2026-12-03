/* spike2/procedural/fauna-body.js — AOD-002 WP-03c: body volume from a recorded animal anatomy.
 *
 * Pure data: given a canonical animal record and a `fauna.anatomy()` result, this lists the extra parts that turn a
 * jointed skeleton into a body — axial volume, a head, eyes when the record has them, feet shaped by what the limbs end
 * in, a muzzle when the record's mouth can hold something, a tail tip, paired fins and a tail fin for a finned animal,
 * and wing membranes for a flyer. A limbless animal gets none of the fins: the record says it has no limbs, and drawing
 * it as a fish would be inventing one.
 *
 * Every part names a bone, a local offset in metres inside that bone's frame (y along the bone), a radius and a length.
 * The renderer places them from the posed skeleton; no simulation value is read or written. Sizes are derived classes,
 * labelled as such by `fauna-record.js`.
 */

import { formFor, shapeFor } from './fauna-record.js';

export const CAPSULE_TRIANGLES = 48;   // one low-poly sphere proxy per part
export const MEMBRANE_TRIANGLES = 2;   // one double-sided quad per fin

const len = (b) => Math.hypot(b.tail[0] - b.head[0], b.tail[1] - b.head[1], b.tail[2] - b.head[2]);
const rad = (b) => (b.r0 + b.r1) * 0.5;

export function bodyParts(sp, anatomy) {
  if (!anatomy || !Array.isArray(anatomy.bones)) throw new Error('bodyParts expects an anatomy');
  const shape = shapeFor(sp);
  const form = shape.form || formFor((sp && sp.L) || {}) || 'quadruped';
  const byName = new Map(anatomy.bones.map((b) => [b.name, b]));
  const capsules = [];
  const membranes = [];
  const push = (role, bone, radius, length, offset) => capsules.push({ role, bone, radius, length,
    offset: offset || [0, 0, 0] });

  /* Axial volume: a capsule per trunk bone, slightly fatter than the bone, so the animal has a body rather than a wire. */
  for (const name of ['pelvis', 'spine', 'chest']) {
    const b = byName.get(name);
    if (!b) continue;
    push('body', name, rad(b) * shape.bodyBulge, len(b) * 1.25);
  }

  /* A neck trunk joins the head to the chest; without it a big head reads as detached. */
  const neck = byName.get('neck');
  if (neck) push('neck', 'neck', rad(neck) * 1.45, len(neck) * 1.15);

  const head = byName.get('head');
  const headR = head ? rad(head) * shape.headScale : 0;
  if (head) {
    push('head', 'head', headR, len(head) * 1.10);
    if (shape.muzzle > 0) {
      push('muzzle', 'head', headR * 0.42, headR * 1.5 * shape.muzzle,
        [0, len(head) * 0.30 + headR * 0.55, 0]);
    }
    /* A finned head needs a snout in front of the skull; the head bone runs tailward, so forward is -y. */
    if (shape.finned) {
      push('muzzle', 'head', headR * 0.55, headR * 1.15, [0, -(len(head) * 0.5 + headR * 0.25), 0]);
    }
    if (shape.eyeScale > 0) {
      for (const side of [-1, 1]) {
        push('eye', 'head', headR * shape.eyeScale, 0, [side * headR * 0.72, len(head) * 0.18, 0]);
      }
    }
  }

  /* Extremities: the record says what the limbs end in (plain tips, feet, hooves, hands), so the foot part follows it. */
  for (const limb of anatomy.limbs || []) {
    const foot = limb.bones[2] ? byName.get(limb.bones[2]) : null;
    if (!foot) continue;
    push('foot', foot.name, rad(foot) * 1.25 * shape.footScale, len(foot) * 0.95, [0, len(foot) * 0.05, 0]);
  }

  const tails = anatomy.bones.filter((b) => /^tail\d+$/.test(b.name));
  if (tails.length && shape.tailLevel > 0) {
    const t = tails[tails.length - 1];
    push('tail-tip', t.name, rad(t) * 1.55, len(t) * 0.65, [0, len(t) * 0.35, 0]);
  }

  /* Finned animals: paired pectoral fins, a dorsal fin and a tail fin. A limbless animal has none of them. */
  if (shape.finned) {
    /* A serpent has no chest bone; the fins attach to the axial chain instead. */
    const chain = anatomy.spineSegments || [];
    const finBone = byName.get('chest') ? 'chest' : (chain[2] || chain[0] || 'head');
    const finBase = byName.get(finBone);
    if (finBase) {
      for (const side of [-1, 1]) {
        /* WP-03c R3 (LIVE-03a): `side` is part of the record, not decoration. The renderer consumes it to mirror the
         * pair; without it both pectoral fins were written with the same side vector and overlapped. */
        membranes.push({ role: 'pectoral-fin', bone: finBone, orient: 'flat', side: side,
          offset: [side * rad(finBase) * 1.5, 0, 0],
          span: anatomy.bodyLength * 0.20, chord: anatomy.bodyLength * 0.10 });
      }
    }
    const mid = chain[Math.min(chain.length - 1, Math.max(0, Math.floor(chain.length * 0.35)))];
    const midBone = mid && byName.get(mid);
    if (midBone) {
      membranes.push({ role: 'dorsal-fin', bone: mid, orient: 'vertical', offset: [0, len(midBone) * 0.25, 0],
        span: anatomy.bodyLength * 0.16, chord: anatomy.bodyLength * 0.07 });
    }
    const last = chain.length ? chain[chain.length - 1] : 'head';
    const lastBone = byName.get(last);
    membranes.push({ role: 'tail-fin', bone: last, orient: 'vertical',
      offset: [0, lastBone ? len(lastBone) * 0.45 : 0, 0],
      span: anatomy.bodyLength * 0.22, chord: anatomy.bodyLength * 0.10 });
  }

  /* Wings: a membrane per wing segment the rig already has. */
  if (shape.wings) {
    for (const side of ['L', 'R']) {
      for (const part of ['humerus', 'forearm']) {
        const name = 'wing' + side + '_' + part;
        const b = byName.get(name);
        if (!b) continue;
        membranes.push({ role: 'wing-membrane', bone: name, orient: 'along', offset: [0, 0, 0],
          span: len(b) * 1.02, chord: anatomy.wing ? anatomy.wing.chord : 0.2 });
      }
    }
  }

  const cost = capsules.length * CAPSULE_TRIANGLES + membranes.length * MEMBRANE_TRIANGLES;
  return { form, shape, capsules, membranes, cost,
    triangles: { capsules: capsules.length * CAPSULE_TRIANGLES, membranes: membranes.length * MEMBRANE_TRIANGLES } };
}

/* The renderer's per-bone ellipsoid is the same geometry as a body capsule, so the two costs are comparable. */
export function skeletonTriangles(anatomy) {
  return anatomy.bones.length * CAPSULE_TRIANGLES;
}

export default { CAPSULE_TRIANGLES, MEMBRANE_TRIANGLES, bodyParts, skeletonTriangles };
