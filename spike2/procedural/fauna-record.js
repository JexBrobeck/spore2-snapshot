/* spike2/procedural/fauna-record.js — AOD-002 WP-03c: canonical animal record → fauna body plan.
 *
 * Pure data. No three.js, no DOM, no renderer: this module maps a recorded animal lineage (`P.animals`, written by
 * sim.js) to the experimental anatomy module's declared body plans, and nothing else. Keeping the mapping here rather
 * than in the renderer is what makes it testable and keeps the renderer from becoming a second authority on what an
 * animal is.
 *
 * Provenance, stated once: `L` (digest, limbs, ends, tail, reach, breath, eyes, skin, size, brain, social) is a record.
 * The plan mapping, the mass table, the gait choice, the neck/tail shape factors and the colour palette are derived
 * from that record and are labelled as derived — they are presentation choices, not recorded measurements. No
 * simulation value is written here.
 *
 * Not reachable from these records: `biped` and `hexapod`. The simulation records limb *count* and what the limb ends
 * in, not a stance or a six-legged body; inventing either would be a competing anatomy authority, so the mapping
 * reports them as unreachable instead.
 */

export const SIZE_MASS = Object.freeze([4, 90, 900]);   // kg by recorded size level: Small, Medium, Large
export const FLYER_MASS_LIMIT = 20;                     // kg; a declared wing-loading cap, not a record
export const REACH_NECK = Object.freeze([1, 1.08, 1.18, 1.05]);  // plain mouth, beak, trunk, grasping arms
export const UNREACHABLE_PLANS = Object.freeze(['biped', 'hexapod']);

export function hash32(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function hash01(text) {
  return hash32(text) / 4294967296;
}

/* Recorded limb level → body plan. 0 no limbs and 1 fins are both axial swimmers; 2 legs; 3 wings. */
export function planFor(L) {
  if (!L || typeof L !== 'object') return null;
  const limbs = L.limbs;
  if (!Number.isInteger(limbs) || limbs < 0 || limbs > 3) return null;
  const plan = limbs === 2 ? 'quadruped' : limbs === 3 ? 'flyer' : 'serpent';
  return { plan, source: 'derived-record', limbs };
}

/* Where the animal meets the world. Lungs plus legs/wings is the simulation's own land test; wings are airborne even
 * though they still have legs. */
export function contactFor(sp) {
  const L = (sp && sp.L) || {};
  if (L.limbs === 3) return 'air';
  if (sp && sp.land === true) return 'land';
  return 'water';
}

export function massFor(sp) {
  const L = (sp && sp.L) || {};
  const size = Number.isInteger(L.size) ? Math.max(0, Math.min(SIZE_MASS.length - 1, L.size)) : 0;
  const base = SIZE_MASS[size];
  const clamped = L.limbs === 3 && base > FLYER_MASS_LIMIT;
  return { mass: clamped ? FLYER_MASS_LIMIT : base, base, clamped, size, source: 'derived-class' };
}

/* Shape options passed to `fauna.anatomy`. Tail level 0..2 becomes 0..3 segments; reach lengthens the neck. */
export function anatomyOptionsFor(sp) {
  const L = (sp && sp.L) || {};
  const tail = Number.isInteger(L.tail) ? Math.max(0, Math.min(2, L.tail)) : 0;
  const reach = Number.isInteger(L.reach) ? Math.max(0, Math.min(3, L.reach)) : 0;
  const m = massFor(sp);
  return { mass: m.mass, massBase: m.base, massClamped: m.clamped, tailSegs: [0, 2, 3][tail], tailLevel: tail,
    neck: REACH_NECK[reach], reachLevel: reach };
}

/* A gait the plan itself owns. Quadrupeds are the only plan with several useful terrestrial gaits here, so the diet
 * picks among them; every other plan uses its own default and the returned null says so. */
export function gaitFor(sp, plan) {
  if (plan !== 'quadruped') return null;
  const diet = (sp && sp.diet) || 'herb';
  return diet === 'carn' ? 'canter' : diet === 'omni' ? 'trot' : 'graze';
}

/* Presentation colour: diet sets the hue, skin sets the value. Both are classes derived from the record. */
export function colourFor(sp) {
  const L = (sp && sp.L) || {};
  const diet = (sp && sp.diet) || 'herb';
  const base = diet === 'carn' ? [0.56, 0.30, 0.26] : diet === 'omni' ? [0.50, 0.42, 0.27] : [0.40, 0.52, 0.31];
  const skin = L.skin === 1 ? 0.82 : L.skin === 2 ? 1.14 : 1.0;
  return { rgb: base.map((v) => Math.max(0.02, Math.min(0.98, v * skin))), diet, skin: L.skin,
    source: 'derived-class' };
}

/* Stable identity of a *presentation representative*, never of an authoritative individual. The record id is carried
 * beside it so the two can never be confused. */
export function representativeId(sp, tileKey, slot) {
  const lineage = sp && sp.id !== undefined ? String(sp.id) : 'unrecorded';
  return 'fauna:' + lineage + '@' + tileKey + ':' + slot;
}

export function provenanceFor(fixturePlan) {
  return fixturePlan
    ? { provenance: 'derived-fixture', morphologySource: 'fixture' }
    : { provenance: 'derived-record', morphologySource: 'record' };
}

/* Deterministic per-tile selection. The order is a function of the tile key and the record identity only, so a
 * species' presence never depends on the order `P.animals` happens to arrive in, nor on which tile was built first. */
export function selectForTile(animals, tileKey, cap, fixturePlan) {
  const out = [];
  if (!Array.isArray(animals) || !(cap > 0)) return out;
  for (const sp of animals) {
    if (!sp || !(sp.pop > 0) || sp.viable === false) continue;
    const mapped = planFor(sp.L);
    if (!mapped) continue;
    /* A plan fixture forces the plan for every admitted lineage and says so; it is a way to look at one body plan, not a
     * claim that the record maps to it. It is never set by the product path. */
    const plan = fixturePlan || mapped.plan;
    const key = String(tileKey) + '|' + String(sp.id);
    out.push({ species: sp, lineage: sp.id, plan, planSource: fixturePlan ? 'derived-fixture' : mapped.source,
      key, order: hash32(key), id: representativeId(sp, tileKey, 0) });
  }
  out.sort((a, b) => (a.order - b.order) || (a.species.id - b.species.id));
  return out.slice(0, Math.max(0, cap));
}

/* Per-organism cost, in the units the tile budget is enforced in. Skeletal (near) animals pay 24 triangles per bone;
 * distant animals pay a single 20-triangle proxy. */
export const BONE_TRIANGLES = 24;
export const PROXY_TRIANGLES = 20;

export function costPerOrganism(bones, near) {
  return near ? Math.max(0, bones | 0) * BONE_TRIANGLES : PROXY_TRIANGLES;
}

export default {
  SIZE_MASS, FLYER_MASS_LIMIT, REACH_NECK, UNREACHABLE_PLANS, BONE_TRIANGLES, PROXY_TRIANGLES,
  hash32, hash01, planFor, contactFor, massFor, anatomyOptionsFor, gaitFor, colourFor, representativeId,
  provenanceFor, selectForTile, costPerOrganism,
};
