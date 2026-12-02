/* spike2/stable-anchors.js — M6-REP-01 prototype: geographically stable presentation identity.
 *
 * This is an isolated experiment, not the landscape qualification target, and it changes no simulation.
 *
 * The problem it answers: `representative.js` derives each instance's position from the *tile key* it was planned for.
 * Two subdivision levels covering the same ground therefore produce different points, and there is no identifier at
 * all, so nothing can be retained across LOD, a rebuild, a walk-away or a return.
 *
 * The contract here:
 *
 *   1. An anchor bucket is canonical geography: (world, model cell i, j). Not a tile, not a level, not a latitude band.
 *   2. An anchor's identity is (world, cell, lineage id, canonical slot). The slot is a fixed dyadic position inside the
 *      cell (LATTICE × LATTICE), so it is expressible at both bands without rounding.
 *   3. The anchor population of a bucket is the first `n` entries of a hash-ranked slot list, where `n` comes from the
 *      recorded cover. A coarser band takes the first `ceil(n / share)` of the *same* list, so its set is a strict
 *      subset of the finer band's. Nothing is ever redrawn for a band.
 *   4. The horizontal position, morphology and lineage of a retained anchor do not change across LOD. Only its rendered
 *      elevation may change, to stay on the current rendered surface — that is a presentation adjustment, not identity.
 *   5. Allocation is lazy and bounded: only requested cells are planned, per-cell and total counts are capped, and
 *      anything dropped for budget is reported, never moved.
 *
 * These are presentation representatives. They are not authoritative individuals, not population, and not consumption.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  /* Canonical intra-cell lattice. Dyadic so both bands can address a slot exactly; fixed by cell extent, never by tile. */
  const LATTICE = 16;
  const SLOTS = LATTICE * LATTICE;
  const WORLD_DEFAULT = 'm6-spike2';

  /** Deterministic 32-bit hash folded to [0,1). Same construction as the renderer's keyHash, no Math.random. */
  function hash01() {
    let h = 2166136261 >>> 0;
    for (let a = 0; a < arguments.length; a++) {
      const s = String(arguments[a]);
      for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
      h = Math.imul(h ^ 0x9e3779b9, 2246822519) >>> 0;
      h ^= h >>> 13; h = Math.imul(h, 3266489917) >>> 0; h ^= h >>> 16;
    }
    return (h >>> 0) / 4294967296;
  }

  /** Canonical slot geometry: slot index -> exact centre offset in the cell, independent of any tile. */
  function slotUV(slot) {
    const sx = slot % LATTICE, sy = Math.floor(slot / LATTICE);
    return { u: (sx + 0.5) / LATTICE, v: (sy + 0.5) / LATTICE };
  }

  /** The stable identity string. Ordinal is the canonical slot, not a rank and not an array position. */
  function identity(world, i, j, lineage, slot) {
    return world + '|' + i + ',' + j + '|L' + lineage + '|S' + slot;
  }

  /**
   * Ranked slot order for one bucket. Rank is a hash of world, cell, lineage and slot, so it depends on geography and
   * lineage only — never on request order, tile order or level.
   */
  function rankedSlots(world, i, j, lineage) {
    const out = new Array(SLOTS);
    for (let s = 0; s < SLOTS; s++) out[s] = { slot: s, rank: hash01(world, i, j, lineage, s, 'anchor') };
    out.sort((a, b) => a.rank - b.rank || a.slot - b.slot);
    return out;
  }

  /**
   * How many anchors a lineage's recorded cover supports in one cell. Presentation only: cover is authoritative and is
   * never modified.
   *
   * Two ceilings apply and the smaller wins: the physical stem estimate `cover × area / crownM2`, and a share of the
   * per-bucket presentation budget `cover × cap`. The second exists because the experimental cell is ~9.6e9 m², where
   * the physical estimate exceeds any sane bucket budget for every non-trivial cover — without it, a cell of 0.9 cover
   * and one of 0.3 cover would both fill the cap and the recorded ecology would have no visible effect at all.
   */
  function anchorQuota(cover, areaM2, crownM2, perBucketCap) {
    if (!(cover > 0) || !(areaM2 > 0) || !(crownM2 > 0)) return 0;
    const cap = perBucketCap === undefined ? 48 : perBucketCap;
    const physical = Math.round((cover * areaM2) / crownM2);
    const budgeted = Math.round(cap * Math.min(1, cover));
    const raw = Math.min(physical, budgeted);
    return Math.max(0, Math.min(raw | 0, cap));
  }

  /**
   * Plan the anchor population for one canonical cell.
   *
   * @param {object} o { world, i, j, areaM2, entries:[{lineage, cover, model, crownM2}], bandShare, perBucketCap,
   *                     band }
   * `bandShare` is the fraction of the fine population a coarser band keeps (1 = fine). Coarse sets are prefixes of the
   * fine ranked list, which is what makes them nested.
   */
  function planCellAnchors(o) {
    const world = o.world || WORLD_DEFAULT;
    /* Longitude is canonical: a cell addressed as -1 or W is the same cell as W-1 or 0. Identity uses the wrapped index,
     * so a request from either side of the antimeridian cannot mint a second identity for the same ground. */
    const iRaw = o.i | 0;
    const W = o.worldW === undefined ? 0 : o.worldW | 0;
    const i = W > 0 ? ((iRaw % W) + W) % W : iRaw;
    const j = o.j | 0;
    const share = Number.isFinite(o.bandShare) ? Math.max(0, Math.min(1, o.bandShare)) : 1;
    const cap = o.perBucketCap === undefined ? 48 : o.perBucketCap;
    const entries = Array.isArray(o.entries) ? o.entries : [];
    const anchors = [];
    const buckets = [];
    for (const e of entries) {
      const lineage = e.lineage;
      const quota = anchorQuota(e.cover, o.areaM2, e.crownM2 === undefined ? 20 : e.crownM2, cap);
      if (!quota) { buckets.push({ lineage: lineage, quota: 0, kept: 0 }); continue; }
      const keep = share >= 1 ? quota : Math.ceil(quota * share);
      const ranked = rankedSlots(world, i, j, lineage);
      let kept = 0;
      for (let r = 0; r < keep && r < ranked.length; r++) {
        const slot = ranked[r].slot, uv = slotUV(slot);
        anchors.push({
          id: identity(world, i, j, lineage, slot),
          world: world, i: i, j: j, lineage: lineage, slot: slot, rank: r,
          u: uv.u, v: uv.v,
          model: e.model === undefined ? 0 : e.model,
          /* morphology is a function of the anchor, so it survives LOD unchanged */
          scale: 0.75 + 0.5 * hash01(world, i, j, lineage, slot, 'scale'),
          rotation: hash01(world, i, j, lineage, slot, 'turn') * Math.PI * 2,
          presentation: true, representativeOnly: true, individual: false
        });
        kept++;
      }
      buckets.push({ lineage: lineage, quota: quota, kept: kept });
    }
    anchors.sort((a, b) => (a.lineage - b.lineage) || (a.rank - b.rank) || (a.slot - b.slot));
    return { cell: { i: i, j: j }, bandShare: share, anchors: anchors, buckets: buckets,
      quotaTotal: buckets.reduce((a, b) => a + b.quota, 0), keptTotal: anchors.length };
  }

  /**
   * Plan a bounded region. Cells are processed in canonical (j, i) order so the request order cannot change which cells
   * are truncated by the total budget. Dropped anchors are reported per cell; none is relocated.
   *
   * @param {object} o { world, cells:[{i,j,entries,areaM2}], bandShare, perBucketCap, totalCap }
   */
  function planRegion(o) {
    const world = o.world || WORLD_DEFAULT;
    const W = o.worldW === undefined ? 0 : o.worldW | 0;
    const canon = c => (W > 0 ? { i: ((c.i % W) + W) % W, j: c.j, areaM2: c.areaM2, entries: c.entries } : c);
    const cells = (Array.isArray(o.cells) ? o.cells.map(canon) : [])
      .sort((a, b) => (a.j - b.j) || (a.i - b.i));
    const totalCap = o.totalCap === undefined ? 6000 : Math.max(0, o.totalCap | 0);
    const perBucketCap = o.perBucketCap === undefined ? 48 : o.perBucketCap;
    const bandShare = Number.isFinite(o.bandShare) ? Math.max(0, Math.min(1, o.bandShare)) : 1;
    const anchors = [];
    const cellsOut = [];
    let suppressed = 0;
    for (const c of cells) {
      const planned = planCellAnchors({ world: world, i: c.i, j: c.j, worldW: o.worldW,
        areaM2: c.areaM2 === undefined ? 1 : c.areaM2,
        entries: c.entries || [], bandShare: bandShare, perBucketCap: perBucketCap });
      const room = Math.max(0, totalCap - anchors.length);
      const take = planned.anchors.slice(0, room);
      suppressed += planned.anchors.length - take.length;
      for (const a of take) anchors.push(a);
      cellsOut.push({ cell: planned.cell, quotaTotal: planned.quotaTotal, kept: take.length,
        suppressed: planned.anchors.length - take.length, buckets: planned.buckets });
    }
    return { world: world, bandShare: bandShare, perBucketCap: perBucketCap, totalCap: totalCap,
      cells: cellsOut, anchors: anchors, kept: anchors.length, suppressed: suppressed,
      bounded: true, planetWideInventory: false };
  }

  /** Index anchors by id; used by callers that must retain identity across rebuilds. */
  function idSet(plan) {
    const m = new Map();
    for (const a of plan.anchors) m.set(a.id, a);
    return m;
  }

  /** Anchors present in both plans with identical horizontal position, lineage and morphology. */
  function retainedIds(fine, coarse) {
    const byId = idSet(fine);
    const same = [];
    for (const a of coarse.anchors) {
      const b = byId.get(a.id);
      if (!b) continue;
      if (b.u === a.u && b.v === a.v && b.lineage === a.lineage && b.scale === a.scale &&
          b.model === a.model && b.rotation === a.rotation) same.push(a.id);
    }
    return same;
  }

  /** True when every coarse anchor exists in the fine plan with the same canonical position. */
  function isNested(coarse, fine) {
    const byId = idSet(fine);
    for (const a of coarse.anchors) {
      const b = byId.get(a.id);
      if (!b) return false;
      if (b.u !== a.u || b.v !== a.v) return false;
    }
    return true;
  }

  /** Diagnostic: duplicate identities, as a count and a sample. A duplicate identity is always a defect. */
  function audit(plan) {
    const seen = new Set(), dup = [];
    for (const a of plan.anchors) { if (seen.has(a.id)) dup.push(a.id); else seen.add(a.id); }
    return { anchors: plan.anchors.length, unique: seen.size, duplicates: dup.length, sample: dup.slice(0, 4),
      bounded: plan.anchors.length <= plan.totalCap };
  }

  const api = { LATTICE, SLOTS, WORLD_DEFAULT, hash01, slotUV, identity, rankedSlots, anchorQuota,
    planCellAnchors, planRegion, idSet, retainedIds, isNested, audit };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStableAnchors = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
