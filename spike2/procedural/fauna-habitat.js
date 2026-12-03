/* spike2/procedural/fauna-habitat.js — AOD-002 WP-03c R4 (LIVE-04d): swept habitat-envelope validation.
 *
 * R3 proved a path with nine point probes: the centre, eight rim points and a slope cross. Nine points do not establish
 * containment. A 0.6 m strip of invalid ground between two valid probes was invisible to them, and the body was never
 * tested at all — only the centreline.
 *
 * What is guaranteed here:
 *  - The whole centreline is sampled at a bounded step, so an invalid region narrower than the probe spacing cannot pass
 *    between samples.
 *  - At every sample the body footprint is tested conservatively: the centre plus four points at the body radius. A
 *    centre that is valid while the body overhangs an edge is a violation.
 *  - Habitat and vertical clearance are separate questions. `land` requires ground above the water line; `water`
 *    requires the surface above the bed; `air` requires clearance above both.
 *  - A stationary fallback is the same validator applied to a zero-length path. A fallback that is not habitat-valid is
 *    refused, not used.
 *
 * The tolerance is declared and reported. It is a sampling bound, not a claim of exact containment: a violation
 * narrower than `step` can still be missed, and the returned `step` is what that claim rests on.
 */

export const HABITAT_METHOD = 'adaptive-centreline-plus-footprint';
export const MAX_STEP = 0.5;      // metres; a hard ceiling on sample spacing
export const MIN_STEP = 0.15;
export const DEFAULT_LAND_MARGIN = 0.4;
/* R5: water contact may declare a minimum depth. Zero keeps R4's surface test; callers that show an aquatic body pass a
 * real depth so a body is not accepted while lying on a damp pixel. */
export const DEFAULT_MIN_DEPTH = 0;

function finite(v) { return typeof v === 'number' && Number.isFinite(v); }

/**
 * @param {object} spec
 * @param {Array<{x:number,z:number}>} spec.points  polyline to sweep (one point = stationary)
 * @param {number} spec.bodyRadius                  horizontal footprint radius in metres
 * @param {(x:number,z:number)=>number|null} spec.ground  ground height, or null when unsampleable
 * @param {'land'|'water'|'air'} spec.contact
 * @param {number} [spec.step]                      requested spacing; clamped to [MIN_STEP, MAX_STEP]
 * @param {number} [spec.waterLevel]                surface height, default 0
 * @param {number} [spec.minAirClearance]           default 0.5 m
 * @param {number} [spec.minDepth]                  water contact: minimum surface-to-bed depth, default 0
 * @param {number} [spec.landMargin]                land contact: minimum height above the water line, default 0.4
 * @returns {{valid:boolean, step:number, samples:number, checked:number, violations:Array, method:string}}
 */
export function validateSweep(spec) {
  const pts = Array.isArray(spec.points) && spec.points.length ? spec.points : [];
  const radius = Math.max(0, Number(spec.bodyRadius) || 0);
  const contact = spec.contact === 'water' || spec.contact === 'air' ? spec.contact : 'land';
  const waterLevel = finite(spec.waterLevel) ? spec.waterLevel : 0;
  const airClearance = finite(spec.minAirClearance) ? spec.minAirClearance : 0.5;
  const flightY = finite(spec.flightY) ? spec.flightY : null;
  const minDepth = finite(spec.minDepth) ? Math.max(0, spec.minDepth) : DEFAULT_MIN_DEPTH;
  const landMargin = finite(spec.landMargin) ? Math.max(0, spec.landMargin) : DEFAULT_LAND_MARGIN;
  const out = { valid: true, step: 0, samples: 0, checked: 0, violations: [], method: HABITAT_METHOD, contact: contact };
  if (!pts.length) {
    out.valid = false;
    out.violations.push({ reason: 'no-path', at: 0 });
    return out;
  }
  /* R5: a non-finite point used to become a NaN leg length, which produced zero samples and returned `valid: true`.
   * Refuse the input before any geometry is derived from it. */
  for (const p of pts) {
    if (!p || !finite(p.x) || !finite(p.z)) {
      out.valid = false;
      out.samples = 0;
      out.violations.push({ reason: 'non-finite-point', at: 0, point: p ? [p.x, p.z] : null });
      return out;
    }
  }
  /* R5: an airborne contact without a flight level cannot establish clearance, and the previous code silently skipped
   * the clearance test. That is not a pass; it is an unevaluated question. */
  if (contact === 'air' && flightY === null) {
    out.valid = false;
    out.violations.push({ reason: 'no-flight-level', at: 0 });
    return out;
  }

  /* Legs: consecutive points, plus the degenerate stationary case which still gets its footprint tested. */
  const legs = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1];
    legs.push({ a: a, b: b, length: Math.hypot(b.x - a.x, b.z - a.z) });
  }
  if (!legs.length) legs.push({ a: pts[0], b: pts[0], length: 0 });

  const total = legs.reduce((s, l) => s + l.length, 0);
  let step = finite(spec.step) ? spec.step : MAX_STEP;
  step = Math.max(MIN_STEP, Math.min(MAX_STEP, step));
  /* Narrower than the footprint: sample finely enough that a gap in the body's own width is seen. */
  if (radius > 0) step = Math.max(MIN_STEP, Math.min(step, Math.max(MIN_STEP, radius * 0.5)));

  /* R5: four axis probes leave the diagonal quadrants untested. A strip or corner can sit entirely between them. */
  const diag = radius * Math.SQRT1_2;
  const probes = [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius],
    [diag, diag], [diag, -diag], [-diag, diag], [-diag, -diag]];
  let travelled = 0;
  let checked = 0;

  const test = (x, z, at, where) => {
    for (const [dx, dz] of probes) {
      const px = x + dx, pz = z + dz;
      const g = spec.ground(px, pz);
      checked += 1;
      if (!finite(g)) {
        out.valid = false;
        out.violations.push({ reason: 'unsampleable', at: +at.toFixed(3), where: where, x: +px.toFixed(3), z: +pz.toFixed(3) });
        return false;
      }
      if (contact === 'land' && g < landMargin) {
        out.valid = false;
        out.violations.push({ reason: 'not-land', at: +at.toFixed(3), where: where, ground: +g.toFixed(3), margin: landMargin });
        return false;
      }
      if (contact === 'water' && g > waterLevel - minDepth) {
        out.valid = false;
        out.violations.push({ reason: 'not-water', at: +at.toFixed(3), where: where, ground: +g.toFixed(3),
          depth: +(waterLevel - g).toFixed(3), minDepth: minDepth });
        return false;
      }
      /* Air: the terrain under the whole footprint must stay below the flight level by the declared clearance. When no
       * flight level is supplied the sweep only establishes that the ground is sampleable; the measured clearance comes
       * from the emitted geometry in the renderer's contact report. */
      if (contact === 'air' && flightY !== null && g > flightY - airClearance) {
        out.valid = false;
        out.violations.push({ reason: 'terrain-clearance', at: +at.toFixed(3), where: where, ground: +g.toFixed(3),
          requiredClearance: airClearance });
        return false;
      }
    }
    return true;
  };

  for (const leg of legs) {
    const n = leg.length === 0 ? 0 : Math.max(1, Math.ceil(leg.length / step));
    for (let k = 0; k <= n; k += 1) {
      if (leg.length === 0 && k > 0) break;
      const t = n === 0 ? 0 : k / n;
      const x = leg.a.x + (leg.b.x - leg.a.x) * t;
      const z = leg.a.z + (leg.b.z - leg.a.z) * t;
      const at = travelled + leg.length * t;
      out.samples += 1;
      if (!test(x, z, at, n === 0 ? 'stationary' : 'sweep')) break;
    }
    if (!out.valid) break;
    travelled += leg.length;
  }

  /* R5: zero samples is not a vacuous pass. A NaN footprint radius or a degenerate leg could reach here without ever
   * calling `test`, and the R4 code then reported `valid: true` with `samples: 0`. */
  if (out.samples === 0) {
    out.valid = false;
    out.violations.push({ reason: 'no-samples', at: 0 });
  }
  out.step = +step.toFixed(3);
  out.length = +total.toFixed(3);
  out.checked = checked;
  /* The sampling bound is part of the result: containment is claimed at this spacing, not exactly. */
  out.tolerance = { maxGapMetres: out.step, footprintProbes: probes.length, note: 'a violation narrower than maxGapMetres can be missed' };
  return out;
}

export default { HABITAT_METHOD, MAX_STEP, MIN_STEP, DEFAULT_LAND_MARGIN, DEFAULT_MIN_DEPTH, validateSweep };
