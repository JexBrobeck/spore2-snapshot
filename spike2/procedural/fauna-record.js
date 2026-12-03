/* spike2/procedural/fauna-record.js — AOD-002 WP-03c: canonical animal record → fauna body plan.
 *
 * Pure data. No three.js, no DOM, no renderer: this module maps a recorded animal lineage (`P.animals`, written by
 * sim.js) to the experimental anatomy module's declared body plans, and nothing else. Keeping the mapping here rather
 * than in the renderer is what makes it testable and keeps the renderer from becoming a second authority on what an
 * animal is.
 *
 * Provenance: `L` (digest, limbs, ends, tail, reach, breath, eyes, skin, size, brain, social) and the per-cell `cover`
 * array are records. The plan mapping, mass table, gait, shape factors and palette are derived from those records and
 * labelled as derived. No simulation value is written here.
 *
 * Local presence: a lineage is *present* in a cell only when its recorded fractional coverage there is above zero.
 * Coverage is a record; the density number reported beside it is a derived presentation weight, never a population.
 *
 * Not reachable from these records: `biped` and `hexapod`. The simulation records limb count and what the limb ends
 * in, not a stance or a six-legged body; inventing either would be a competing anatomy authority.
 */

export const SIZE_MASS = Object.freeze([4, 90, 900]);   // kg by recorded size level: Small, Medium, Large
export const FLYER_MASS_LIMIT = 20;                     // kg; a declared wing-loading cap, not a record
export const REACH_NECK = Object.freeze([1, 1.08, 1.18, 1.05]);  // plain mouth, beak, trunk, grasping arms
export const UNREACHABLE_PLANS = Object.freeze(['biped', 'hexapod']);

/* WP-03c R4 (LIVE-06b): validated isolated-fixture bodies.
 *
 * R3's fixture control was `?faunaPlan=<name>`, and it had two defects. First, its allow-list omitted `fish` and `worm`,
 * so the two aquatic families were never admitted at all and the absence was read as "the landscape had no such
 * animal". Second, a value outside the list parsed to `null`, which is the same value as "no fixture requested": an
 * invalid identifier silently became an ordinary landscape run.
 *
 * A fixture is now an explicit descriptor, not a plan string. It carries the body plan, the recorded-shape inputs that
 * decide which body parts are built, and the contact the fixture stands in, because the record cannot express all of
 * these (a two-legged stance and a six-legged body are not derivable from limb count; `UNREACHABLE_PLANS` says so). The
 * descriptor is labelled `derived-fixture` everywhere it is reported and never replaces the record-driven path.
 *
 * `fixtureFor` is total: it returns either a validated descriptor or an explicit refusal. It never falls back.
 */
export const FIXTURE_IDS = Object.freeze(['quadruped', 'biped', 'hexapod', 'fish', 'worm', 'flyer']);

const FIXTURE_SPECS = {
  quadruped: { plan: 'quadruped', family: 'terrestrial-quadruped', contact: 'land',
    L: { limbs: 2, size: 1, eyes: 1, ends: 1, reach: 0, tail: 1, skin: 0 },
    anatomy: { bodyMul: 1.05, girthMul: 0.9, stanceMul: 1.0, headMul: 1.05 },
    note: 'record-derivable: two legs, feet, a tail' },
  biped: { plan: 'biped', family: 'terrestrial-biped', contact: 'land',
    L: { limbs: 2, size: 2, eyes: 1, ends: 3, reach: 0, tail: 0, skin: 0 },
    anatomy: { bodyMul: 1.2, girthMul: 0.66, stanceMul: 1.0, headMul: 1.3, legRadiusMul: 0.8, neck: 1.8 },
    note: 'fixture-only plan: a long, slim torso on legs, with a declared neck; limb count cannot express a stance' },
  hexapod: { plan: 'hexapod', family: 'terrestrial-hexapod', contact: 'land',
    L: { limbs: 2, size: 0, eyes: 1, ends: 1, reach: 0, tail: 1, skin: 1 },
    anatomy: { bodyMul: 1.0, girthMul: 0.85, stanceMul: 1.45, headMul: 1.0, legRadiusMul: 0.95 },
    note: 'fixture-only plan: six legs held clear of the ground, so the body is not a flat shell' },
  fish: { plan: 'serpent', family: 'finned-aquatic', contact: 'water',
    L: { limbs: 1, size: 1, eyes: 1, ends: 0, reach: 0, tail: 2, skin: 2 },
    anatomy: { bodyMul: 1.0, girthMul: 0.9, headMul: 1.2 },
    note: 'axial plan with paired fins and a tail fin; contact is water, not land' },
  worm: { plan: 'serpent', family: 'limbless', contact: 'water',
    L: { limbs: 0, size: 0, eyes: 0, ends: 0, reach: 0, tail: 0, skin: 1 },
    anatomy: { bodyMul: 1.0, girthMul: 0.9, headMul: 1.0 },
    note: 'axial plan with no limbs and no fins; contact is water, not land' },
  flyer: { plan: 'flyer', family: 'airborne', contact: 'air',
    L: { limbs: 3, size: 0, eyes: 1, ends: 0, reach: 1, tail: 1, skin: 0 },
    anatomy: { bodyMul: 1.1, girthMul: 0.9, stanceMul: 1.0, headMul: 1.0 },
    note: 'wings and a light body; compatible with an airborne contact' },
};

export const FIXTURE_BODIES = Object.freeze(Object.fromEntries(FIXTURE_IDS.map((id) => {
  const s = FIXTURE_SPECS[id];
  return [id, Object.freeze({ id, plan: s.plan, family: s.family, contact: s.contact,
    L: Object.freeze(Object.assign({}, s.L)), anatomy: Object.freeze(Object.assign({}, s.anatomy)), note: s.note })];
})));

/** Validated fixture descriptor, or `{ ok: false, reason }`. Never a silent default. */
export function fixtureFor(id) {
  const key = typeof id === 'string' ? id.trim() : '';
  if (!key) return { ok: false, requested: String(id), reason: 'no fixture id supplied' };
  const spec = FIXTURE_BODIES[key];
  if (!spec) {
    return { ok: false, requested: key,
      reason: 'unknown fixture id ' + JSON.stringify(key) + '; expected one of ' + FIXTURE_IDS.join(', ') };
  }
  return { ok: true, spec };
}

/* A synthetic species record for a fixture. It exists so an isolated view never depends on the chance admission of a
 * compatible lineage in the landscape. Its id is namespaced and its provenance is the fixture, not a save. */
export function fixtureSpecies(id) {
  const f = fixtureFor(id);
  if (!f.ok) return null;
  const spec = f.spec;
  return { id: 'fixture:' + spec.id, kind: 'fauna-fixture', pop: 1, land: spec.contact === 'land', diet: 'herb',
    L: Object.assign({}, spec.L), cover: [1], fixture: spec };
}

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

/* The morphology a record actually describes. A finned animal and a limbless animal share the axial plan but are not
 * the same animal: one has paired fins and a tail fin, the other has neither. */
export function formFor(L) {
  if (!L || typeof L !== 'object') return null;
  if (L.limbs === 0) return 'worm';
  if (L.limbs === 1) return 'fish';
  if (L.limbs === 2) return 'quadruped';
  if (L.limbs === 3) return 'flyer';
  return null;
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

/* Shape factors driven by recorded traits. Everything here is a declared presentation choice, not a record. */
export function shapeFor(sp) {
  const L = (sp && sp.L) || {};
  /* A fixture declares a stance the record cannot express (see UNREACHABLE_PLANS). Reading only limb count gave a biped
   * and a hexapod the quadruped's heavy torso and oversized head, which is why both read as the same carapace. */
  const declared = sp && sp.fixture && sp.fixture.plan;
  const form = declared === 'biped' || declared === 'hexapod' ? declared : (formFor(L) || 'quadruped');
  const eyes = Number.isInteger(L.eyes) ? Math.max(0, Math.min(2, L.eyes)) : 0;
  const ends = Number.isInteger(L.ends) ? Math.max(0, Math.min(3, L.ends)) : 0;
  const reach = Number.isInteger(L.reach) ? Math.max(0, Math.min(3, L.reach)) : 0;
  const tail = Number.isInteger(L.tail) ? Math.max(0, Math.min(2, L.tail)) : 0;
  const worm = form === 'worm';
  const fish = form === 'fish';
  const biped = form === 'biped';
  const hexapod = form === 'hexapod';
  return {
    form, finned: fish, wings: form === 'flyer', limbless: worm,
    eyes, ends, reach, tailLevel: tail,
    headScale: worm ? 1.25 : fish ? 1.45 : biped ? 1.55 : hexapod ? 1.4 : 1.9,
    bodyBulge: worm ? 1.0 : fish ? 1.1 : biped ? 1.0 : hexapod ? 0.95 : 1.4,
    eyeScale: [0, 0.20, 0.30][eyes] * (worm ? 0.7 : 1),
    footScale: [0.85, 1.0, 0.72, 1.25][ends],           // plain tips, feet, hooves, hands
    /* A mouth that can hold something reads as a muzzle; only on a legged body, and only when the record supports it. */
    muzzle: (reach > 0 && form === 'quadruped') ? [0, 0.5, 0.9, 0.6][reach] : 0,
    source: 'derived-class',
  };
}

export function shapeKey(sp) {
  const s = shapeFor(sp);
  return [s.form, 'e' + s.eyes, 'd' + s.ends, 'r' + s.reach, 't' + s.tailLevel].join('|');
}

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
  /* Fixture colour is presentation, not a record: an aquatic body in the terrestrial herbivore green reads as a bog
   * log, so the diagnostic fixture carries a countershaded blue-grey. No simulation value is read or written. */
  if (sp && sp.kind === 'fauna-fixture') {
    const form = formFor(L);
    const rgb = form === 'fish' ? [0.58, 0.74, 0.84] : form === 'worm' ? [0.60, 0.46, 0.42]
      : form === 'flyer' ? [0.38, 0.34, 0.30] : [0.44, 0.40, 0.33];
    return { rgb: rgb, diet, skin: L.skin, source: 'derived-fixture-presentation' };
  }
  const base = diet === 'carn' ? [0.56, 0.30, 0.26] : diet === 'omni' ? [0.50, 0.42, 0.27] : [0.40, 0.52, 0.31];
  const skin = L.skin === 1 ? 0.82 : L.skin === 2 ? 1.14 : 1.0;
  return { rgb: base.map((v) => Math.max(0.02, Math.min(0.98, v * skin))), diet, skin: L.skin,
    source: 'derived-class' };
}

/* Recorded fractional coverage in the tile's own cell, 0 when absent or unrecorded. This is the authoritative local
 * presence test; it is a coverage fraction, not an organism count.
 *
 * WP-03c R3 (LIVE-01a): presence is decided by the record, not by a rounded copy of it. The previous form returned
 * `Number(v.toFixed(6))`, so a real Float32 cover below 5e-7 rounded to zero and its lineage was suppressed even
 * though the simulation recorded it as present. The value is now returned unchanged; rounding belongs to display only
 * (`coverageDisplay`). */
export function coverageAt(sp, cell) {
  if (!sp || !sp.cover || !Number.isInteger(cell) || cell < 0) return 0;
  const v = sp.cover[cell];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

/* The rounded form, for records and evidence. Never use it to decide eligibility: that is LIVE-01a. */
export function coverageDisplay(coverage, places = 6) {
  return coverage > 0 && Number.isFinite(coverage) ? Number(coverage.toFixed(places)) : 0;
}

/* Derived presentation weight from recorded coverage. Reported beside coverage so the two are never conflated; it does
 * not decide how many animals exist and it is not a population. */
export function densityFromCoverage(coverage) {
  if (!(coverage > 0)) return 0;
  return Math.min(1, Number((coverage * 8).toFixed(4)));
}

/* Stable identity of a *presentation representative*, never of an authoritative individual.
 *
 * WP-03c R3 (LIVE-02a): the slot is fixed, not the admission index. There is one representative per lineage per tile,
 * so an index carries no information and moves whenever a neighbour is admitted, suppressed, changes coverage or is
 * hidden by the cap — which renamed survivors. Identity is now `lineage@tile:0`, assigned before ordering and slicing
 * and therefore independent of both. Cross-LOD stability is deliberately NOT claimed: the tile key remains
 * provisional until the corrected M6-REP-01 contract exists.
 *
 * WP-03c R4 (LIVE-02b): the scope of this identity is stated once, here.
 *  - It names a *presentation representative* of a lineage inside one tile. It is not an authoritative individual and
 *    must never be stored as one.
 *  - It is compatible with M6-REP-01, which separates authoritative geographic structures from their presentation
 *    representatives. This module does not introduce a second permanent population identity: `lineage` remains the
 *    record's own handle, and `individualId` stays null everywhere it is reported.
 *  - A renderer eviction, a tile rebuild or a cache miss is NOT a death, a birth or a move. Nothing here is written back
 *    to the simulation, and an id disappearing from the resident set says only that its tile is no longer resident.
 *  - The tile-scoped form is a declared temporary limitation, not a contract to build on. */
export const REPRESENTATIVE_SLOT = 0;
export function representativeId(sp, tileKey) {
  const lineage = sp && sp.id !== undefined ? String(sp.id) : 'unrecorded';
  return 'fauna:' + lineage + '@' + tileKey + ':' + REPRESENTATIVE_SLOT;
}

export function provenanceFor(fixturePlan) {
  return fixturePlan
    ? { provenance: 'derived-fixture', morphologySource: 'fixture' }
    : { provenance: 'derived-record', morphologySource: 'record' };
}

/* Deterministic per-tile selection.
 *
 * With `cell` supplied (the product path), a lineage must have recorded coverage in that cell; a lineage with none is
 * not admitted, however large its global population. Ordering is by recorded coverage then by a hash of tile and record
 * identity, so a species' slot never depends on arrival order, budget or which neighbours were suppressed.
 *
 * `fixturePlan` is a test control: it forces the plan for every admitted lineage and labels it as a fixture.
 */
export function selectForTile(animals, tileKey, cap, opts = {}) {
  /* A bare plan string is the older call shape; accept it as the fixture control. */
  if (typeof opts === 'string') opts = { fixturePlan: opts };
  const fixture = opts.fixture && typeof opts.fixture === 'object' ? opts.fixture : null;
  const { fixturePlan = fixture ? fixture.plan : null, cell = null, requireCoverage = cell !== null } = opts;
  const out = [];
  if (!Array.isArray(animals) || !(cap > 0)) return out;
  for (const sp of animals) {
    if (!sp || !(sp.pop > 0) || sp.viable === false) continue;
    const mapped = planFor(sp.L);
    if (!mapped) continue;
    const coverage = cell === null ? null : coverageAt(sp, cell);
    if (requireCoverage && !fixturePlan && !(coverage > 0)) continue;
    const plan = fixturePlan || mapped.plan;
    const key = String(tileKey) + '|' + String(sp.id);
    /* Identity is assigned here, before any ordering or admission, so it cannot depend on either (LIVE-02a). */
    out.push({ species: sp, lineage: sp.id, plan, planSource: fixturePlan ? 'derived-fixture' : mapped.source,
      fixtureFamily: fixture ? fixture.family : null,
      form: formFor(sp.L), key, slot: REPRESENTATIVE_SLOT, id: representativeId(sp, tileKey),
      identityBasis: 'lineage-tile-fixed-slot', order: hash32(key),
      coverage: coverage === null ? null : coverage,
      coverageDisplay: coverage === null ? null : coverageDisplay(coverage),
      density: coverage === null ? null : densityFromCoverage(coverage),
      localPresence: cell === null ? 'unavailable' : coverage > 0 ? 'recorded' : 'absent' });
  }
  /* Ordering decides *which* lineages are admitted under the cap. It must never decide *what* an admitted lineage is
   * called, so the ids and slots above are already final before this sort runs. */
  out.sort((a, b) => {
    const ca = a.coverage === null ? 0 : a.coverage;
    const cb = b.coverage === null ? 0 : b.coverage;
    if (cb !== ca) return cb - ca;
    return (a.order - b.order) || (a.species.id - b.species.id);
  });
  return out.slice(0, Math.max(0, cap));
}

/* Per-organism cost, in the units the tile budget is enforced in. Skeletal (near) animals pay for every capsule and
 * membrane they emit; distant animals pay for two proxy capsules.
 *
 * WP-03c R3: the charge and the emitted count are two different numbers and must not be conflated. The renderer's
 * shared part geometry is `THREE.SphereGeometry(1, 6, 4)`, which emits 36 triangles, while the budget deliberately
 * charges 48 so a budget decision is never optimistic. Both are exported and reported separately. */
export const CAPSULE_TRIANGLES = 48;
export const CAPSULE_TRIANGLES_ACTUAL = 36;
export const MEMBRANE_TRIANGLES = 2;
export const PROXY_CAPSULES = 2;
export const PROXY_TRIANGLES = PROXY_CAPSULES * CAPSULE_TRIANGLES;

export function costPerOrganism(partCost, near) {
  return near ? Math.max(0, partCost | 0) : PROXY_TRIANGLES;
}

export default {
  SIZE_MASS, FLYER_MASS_LIMIT, REACH_NECK, UNREACHABLE_PLANS, CAPSULE_TRIANGLES, CAPSULE_TRIANGLES_ACTUAL,
  FIXTURE_IDS, FIXTURE_BODIES, fixtureFor, fixtureSpecies,
  MEMBRANE_TRIANGLES, REPRESENTATIVE_SLOT, PROXY_CAPSULES, PROXY_TRIANGLES,
  hash32, hash01, planFor, formFor, contactFor, massFor, shapeFor, shapeKey, anatomyOptionsFor, gaitFor, colourFor,
  coverageAt, coverageDisplay, densityFromCoverage, representativeId, provenanceFor, selectForTile, costPerOrganism,
};
