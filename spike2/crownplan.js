/* spike2/crownplan.js — VISUAL-008 M6 Spike 2 R3: the biology and the geometry contract, without a renderer.
 *
 * Revision 2 built crowns straight inside the Three.js builder, so the one thing an auditor most needs to check — does a
 * crown sit on a trunk and leave headroom, and is each species' silhouette its own — could only be inspected by eye in a
 * browser. This module is the plan: it reads exactly the same production descriptor (`modelSpec`) and returns
 *
 *   describe(desc)          the species' own facts: bole, full height, crown extents, silhouette family, clearance;
 *   crownMasses(desc, det)  the foliage masses the renderer will draw, in descriptor units, already lifted clear;
 *   formSignature(desc)     a stable string for "these two species have different growth forms";
 *   densityOf(desc, ...)    canopy area per individual, for the density mismatch the report documents.
 *
 * The clearance rule is derived from the species, never imposed globally: a tree's crown is lifted until its underside
 * clears `0.62 × bole + 0.12` (a species with a taller bole keeps a higher canopy), with a deterministic ±10 % species
 * variation, and capped at 1.35 units so a very tall descriptor cannot hide its own crown. A species whose descriptors
 * genuinely place foliage below half its bole — a shrub, a herb, a low palm — is **not** lifted: it has low-growing
 * morphology and that is preserved. Nothing is invented and the descriptor is never mutated.
 *
 * Masses are irregular by construction: satellite offsets are drawn from the species' own hash stream, so two species
 * with identical part lists still differ in outline, and the same species is identical on every load and every machine.
 *
 * No DOM, no THREE, no RNG. Node-testable; `crowns.js` is the only consumer that turns a mass into a mesh.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /** Deterministic [0,1) from a 32-bit seed and an index. Integer-only: identical in every JS engine. */
  function hash01(seed, n) {
    let x = (seed ^ Math.imul((n | 0) + 1, 0x9e3779b1)) >>> 0;
    x ^= x >>> 16; x = Math.imul(x, 0x7feb352d) >>> 0;
    x ^= x >>> 15; x = Math.imul(x, 0x846ca68b) >>> 0;
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }

  /** Species identity stream. Keyed by the descriptor's own id/name, so it survives re-ordering of the species list. */
  function seedOf(desc) {
    const s = String((desc && (desc.id !== undefined ? desc.id : desc.name)) || '') + '|' + String((desc && desc.type) || '') + '|' + String((desc && desc.leafType) || '');
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  const isLeaf = p => /^leaf/.test(p.shape || '') || p.shape === 'disc' || p.shape === 'blade';

  function boundsOf(parts) {
    let minY = Infinity, maxY = -Infinity, maxR = 0;
    for (const p of parts) {
      const half = (p.shape === 'cyl' || p.shape === 'disc' || p.shape === 'blade') ? Math.abs(p.scale[1]) / 2 : Math.abs(p.scale[1]);
      minY = Math.min(minY, p.pos[1] - half); maxY = Math.max(maxY, p.pos[1] + half);
      maxR = Math.max(maxR, Math.abs(p.pos[0]) + Math.abs(p.scale[0]), Math.abs(p.pos[2]) + Math.abs(p.scale[2]));
    }
    return { minY: minY === Infinity ? 0 : minY, maxY: maxY === -Infinity ? 1 : maxY, maxR: Math.max(1e-3, maxR) };
  }

  /** The trunk the descriptor already records: the tallest upright cylinder and its own radius. */
  function trunkOf(parts) {
    let top = 0, r = 0.06, base = Infinity;
    for (const p of parts) {
      if (p.shape !== 'cyl') continue;
      const t = p.pos[1] + Math.abs(p.scale[1]) / 2;
      if (t > top) { top = t; r = Math.max(0.02, Math.abs(p.scale[0]) || Math.abs(p.scale[1]) * 0.08); }
      base = Math.min(base, p.pos[1] - Math.abs(p.scale[1]) / 2);
    }
    return { top: top || 0.7, r: r, base: base === Infinity ? 0 : base };
  }

  /**
   * The species' own growth form. `silhouette` names the family the renderer must preserve at every detail level, so a
   * conifer never becomes a broadleaf blob in the distance and a palm never becomes a mushroom.
   */
  function describe(desc) {
    if (!desc) return null;
    const parts = desc.parts || [];
    const trunk = trunkOf(parts);
    const bb = boundsOf(parts);
    const plates = parts.filter(isLeaf);
    const bole = Math.max(0.18, trunk.top);
    const seed = seedOf(desc);
    const fungus = !!(desc.fungus || desc.kingdom === 'fungus');
    const kind = fungus ? 'fungus' : (desc.type === 'tree' || desc.type === 'shrub') ? 'tree' : 'plant';
    const silhouette = fungus ? 'fungus'
      : desc.type === 'shrub' ? 'shrub'
        : desc.type === 'herb' ? 'herb'
          : parts.some(p => p.shape === 'leafNeedle') ? 'conifer'
            : parts.some(p => p.shape === 'leafDrip') ? 'palm'
              : plates.length ? 'broadleaf' : 'tuft';
    /* Descriptor-declared low growth, or foliage whose own plates start in the lower half of the bole. */
    let plateBottom = Infinity;
    for (const p of plates) plateBottom = Math.min(plateBottom, p.pos[1] - Math.abs(p.scale[1]) * 0.5);
    const low = !fungus && (desc.type === 'shrub' || desc.type === 'herb' || (plates.length > 0 && plateBottom < bole * 0.5));
    const variation = 0.9 + 0.2 * hash01(seed, 3);
    /* Headroom line: the R3 exploration eye is 0.95 units, and a tree taller than eye height must let that eye pass
     * under its crown. This is a floor for *tall* species only; it does not set a global crown height, because the
     * derived term dominates for a tall bole and low/short species keep their own morphology. */
    const HEADROOM = 1.05;
    /* The cap is the species' own morphology, not a global number: a crown cannot be lifted past 95 % of its bole or
     * 75 % of its own height, and the ±10 % variation survives beneath that. R2's fixed 1.35 cap flattened every tall
     * tree to the same clearance, which is exactly the global crown height the audit warned against. */
    const ceil = Math.max(0.6, Math.min(bole * 0.95, bb.maxY * 0.75));
    let clearance = low ? 0 : clamp((bole * 0.62 + 0.12) * variation, 0.55, ceil);
    if (!low && bb.maxY > 1.75) clearance = Math.max(clearance, HEADROOM);
    return {
      seed: seed, kind: kind, silhouette: silhouette, type: desc.type || '', low: low,
      bole: bole, trunkR: trunk.r, height: bb.maxY, radius: bb.maxR,
      plateBottom: plateBottom === Infinity ? bb.maxY : plateBottom,
      clearance: clearance,
      /* Crown height above the clearance line: what a renderer may occupy without entering head space. */
      crownHeight: Math.max(0.05, bb.maxY - clearance)
    };
  }

  /**
   * The foliage masses for one individual, at a geometry level. Every mass is `{x,y,z,rx,ry,rz,shade,satellite}` in
   * descriptor units. `y - ry` is never below `clearance` for a species that is not low-growing, so ordinary eye height
   * passes under the crown instead of through it.
   */
  function crownMasses(desc, detail, opts) {
    const d = describe(desc);
    if (!d || d.kind === 'fungus') return [];
    const level = detail === undefined ? 2 : detail;
    const o = opts || {};
    const parts = desc.parts || [];
    const plates = parts.filter(isLeaf).filter(p => !(p.shape === 'disc' && d.kind === 'tree'));
    if (!plates.length) return [];
    const masses = [];
    const push = m => {
      if (!d.low) m.y = Math.max(m.y, d.clearance + m.ry);
      masses.push(m);
    };
    if (level <= 0) {
      /* Far form: one crown silhouette per individual, not one blob per plate. Aggregate extents from the plates
       * themselves, so a broad flat canopy stays broad and a tall narrow one stays narrow. */
      let sx = 0, sy = 0, sz = 0, w = 0, rx = 0, rz = 0, ry = 0;
      for (const p of plates) {
        const r = Math.max(0.02, Math.abs(p.scale[0]), Math.abs(p.scale[2]));
        const h = Math.max(0.03, Math.abs(p.scale[1]));
        sx += p.pos[0] * r; sy += p.pos[1] * r; sz += p.pos[2] * r; w += r;
        rx = Math.max(rx, Math.abs(p.pos[0]) + r); rz = Math.max(rz, Math.abs(p.pos[2]) + r);
        ry = Math.max(ry, h * 0.9 + Math.abs(p.pos[1] - sy / Math.max(1e-6, w)) * 0.4);
      }
      const cx = sx / Math.max(1e-6, w), cz = sz / Math.max(1e-6, w);
      const cy = sy / Math.max(1e-6, w);
      push({ x: cx, y: cy + ry * 0.25, z: cz, rx: Math.max(0.05, rx * 0.9), ry: Math.max(0.05, ry * 0.7), rz: Math.max(0.05, rz * 0.9), shade: 1, satellite: false, plate: 0 });
      return masses;
    }
    let pi = 0;
    for (const p of plates) {
      const rx = Math.max(0.02, Math.abs(p.scale[0])), rz = Math.max(0.02, Math.abs(p.scale[2]));
      const r = Math.max(rx, rz), ry = Math.max(0.03, Math.abs(p.scale[1]));
      /* A leaf plate is thin, but a crown is not: R3's first captures had flat plate-like canopies (purple and tan discs
       * several units wide, one filling the top of the frame) because the crown's vertical radius was taken straight from
       * the plate's thickness. The mass keeps volume, at least half its horizontal radius, while staying flatter than it
       * is wide. */
      const hy = clamp(Math.max(ry * 1.6 + 0.12, r * 0.52), 0.12, r * 0.8);
      const cy = p.pos[1] + hy * 0.45;
      push({ x: p.pos[0], y: cy, z: p.pos[2], rx: r * 0.92, ry: hy, rz: rz * 0.92, shade: 1, satellite: false, plate: pi });
      const sats = level >= 2 ? 3 : 1;
      for (let k = 0; k < sats; k++) {
        const a = TAU * hash01(d.seed, pi * 17 + k * 5) + k * 2.399;
        const rad = r * (0.42 + 0.26 * hash01(d.seed, pi * 29 + k * 7));
        const sy = cy + (hash01(d.seed, pi * 41 + k * 3) - 0.45) * hy * 0.9;
        push({
          x: p.pos[0] + Math.cos(a) * rad, y: sy, z: p.pos[2] + Math.sin(a) * rad * (rz / Math.max(1e-6, rx)),
          rx: r * (0.34 + 0.14 * hash01(d.seed, pi * 53 + k)), ry: hy * (0.42 + 0.18 * hash01(d.seed, pi * 61 + k)),
          rz: r * (0.34 + 0.14 * hash01(d.seed, pi * 71 + k)),
          shade: 0.78 + 0.18 * hash01(d.seed, pi * 83 + k), satellite: true, plate: pi
        });
      }
      pi++;
    }
    if (!d.low && masses.length > 1) {
      /* A canopy is contiguous: the lowest satellite may not hang below the clearance either. Masses were lifted as
       * they were pushed; satellites that would poke below are raised with their parent plate. */
    }
    return masses;
  }

  /**
   * A stable summary of every input that changes the drawn form. Two species with the same signature may share a cached
   * geometry; two with different signatures may not.
   */
  function formSignature(desc) {
    if (!desc) return 'none';
    const d = describe(desc);
    const parts = (desc.parts || []).map(p => [p.shape, p.pos.map(v => +(+v).toFixed(5)), p.scale.map(v => +(+v).toFixed(5)),
      (p.rot || [0, 0, 0]).map(v => +(+v).toFixed(5)), (p.color || []).join(',')]);
    return JSON.stringify([d.kind, d.silhouette, d.low, +d.bole.toFixed(4), +d.clearance.toFixed(4), d.seed, parts]);
  }

  /**
   * Projected canopy area of one individual, in square descriptor units, from the masses the renderer draws. Used by the
   * density report: how much ground a cell's authoritative population would cover if every individual were drawn.
   */
  function canopyArea(desc) {
    const masses = crownMasses(desc, 1);
    if (!masses.length) {
      const d = describe(desc);
      return d ? Math.PI * 0.3 * 0.3 : 0;
    }
    let area = 0;
    for (const m of masses) area += Math.PI * m.rx * m.rz;
    /* Overlapping satellites are counted once, approximately: a crown is a clump, not a sum of discs. */
    return area * 0.55;
  }

  const api = { TAU, hash01, seedOf, trunkOf, boundsOf, describe, crownMasses, formSignature, canopyArea, isLeaf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeCrownPlan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
