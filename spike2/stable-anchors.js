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

  /* ----------------------------------------------------------------------------------------------------------------
   * Revision 2: sub-bucket anchors at vegetation scale, owned by geography rather than by whoever builds first.
   *
   * The Revision 1 lattice was 16 slots across a whole model cell (~109 km), about 6.8 km apart — a cell-level identity
   * with no vegetation density. These anchors use a canonical SUB_M-metre sub-bucket inside the cell. Membership is a
   * threshold on the hash of the canonical sub-bucket, so a band keeps exactly the buckets whose hash passes its own
   * density threshold: no enumeration of the planet, no list to truncate, identical membership wherever the bucket is
   * asked for. Because the mid threshold is always below the near threshold, mid ⊂ near by construction.
   * ---------------------------------------------------------------------------------------------------------------- */
  const SUB_M = 4;                       // canonical sub-bucket edge, metres — vegetation presentation scale
  const NEAR_PER_M2 = 0.021;              // same presentation ceiling the qualified planner uses (main.js VEG_PER_M2)
  const MID_PER_M2 = 0.0009;              // ditto, mid band (VEG_MID_PER_M2)

  function bandShareOf(band) { return band === 'mid' ? MID_PER_M2 / NEAR_PER_M2 : 1; }
  function densityOf(band) { return band === 'mid' ? MID_PER_M2 : NEAR_PER_M2; }

  /** Sub-bucket index inside a model cell, from metres. Canonical: depends on cell extent and SUB_M only. */
  function subOf(xM, yM) { return { sx: Math.floor(xM / SUB_M), sy: Math.floor(yM / SUB_M) }; }

  /** Revision-2 identity: world | cell | lineage | sub-bucket. No tile, no level, no order. */
  function subIdentity(world, i, j, lineage, sx, sy) {
    return world + '|' + i + ',' + j + '|L' + lineage + '|B' + sx + '.' + sy;
  }

  /**
   * Plan the anchors a tile actually owns.
   *
   * The tile covers the sub-rectangle (si/nw, sj/nh) of model cell (i, j). Ownership is decided by geography first:
   * every canonical sub-bucket whose centre lies inside that rectangle belongs to this tile, and to no other. A bucket
   * that falls inside an ownership hole is *not* owned here — the nested tile whose rectangle the hole is owns it — so
   * no id is ever rendered twice.
   *
   * @param object o { world, i, j, worldW, nw, nh, si, sj, cellWM, cellHM, entries:[{lineage, cover, model}], band,
   *                    cap, retained:Set of ids, inHole(u,v) }
   * @returns { anchors, candidates, keptPerLineage, suppressed, habitatRejected, collisions, bandShare }
   */
  function planOwnedRegion(o) {
    const world = o.world || WORLD_DEFAULT;
    const W = o.worldW === undefined ? 0 : o.worldW | 0;
    const iRaw = o.i | 0;
    const i = W > 0 ? ((iRaw % W) + W) % W : iRaw;
    const j = o.j | 0;
    const nw = Math.max(1, o.nw | 0), nh = Math.max(1, o.nh | 0);
    const si = o.si | 0, sj = o.sj | 0;
    const cellWM = o.cellWM > 0 ? o.cellWM : 1, cellHM = o.cellHM > 0 ? o.cellHM : 1;
    const band = o.band === 'mid' ? 'mid' : 'near';
    const share = Number.isFinite(o.bandShare) ? Math.max(0, Math.min(1, o.bandShare)) : bandShareOf(band);
    const density = Number.isFinite(o.density) ? o.density : densityOf(band);
    const cap = o.cap === undefined ? 900 : Math.max(0, o.cap | 0);
    const retained = o.retained instanceof Set ? o.retained : new Set();
    const inHole = typeof o.inHole === 'function' ? o.inHole : () => false;
    const entries = Array.isArray(o.entries) ? o.entries : [];

    /* The owned rectangle in cell-local metres, and the sub-buckets whose centres fall inside it. */
    const x0 = (si / nw) * cellWM, x1 = ((si + 1) / nw) * cellWM;
    const y0 = (sj / nh) * cellHM, y1 = ((sj + 1) / nh) * cellHM;
    const bx0 = Math.ceil(x0 / SUB_M - 0.5), bx1 = Math.floor(x1 / SUB_M - 0.5);
    const by0 = Math.ceil(y0 / SUB_M - 0.5), by1 = Math.floor(y1 / SUB_M - 0.5);
    const nx = Math.max(0, bx1 - bx0 + 1), ny = Math.max(0, by1 - by0 + 1);

    const anchors = [];
    const bucketCount = nx * ny;                 // distinct sub-buckets the tile owns, counted once
    /* Coverage is normalised across lineages so the tile's total density matches the qualified planner; without this a
     * cell with three lineages rendered three times the intended ceiling. */
    const totalCover = entries.reduce((a, e) => a + Math.max(0, Math.min(1, Number.isFinite(e.cover) ? e.cover : 0)), 0) || 1;
    let habitatRejected = 0, suppressed = 0, collisions = 0;
    const perLineage = [];
    for (const e of entries) {
      const lineage = e.lineage;
      const cover = Number.isFinite(e.cover) ? Math.max(0, Math.min(1, e.cover)) : 0;
      /* Per-sub-bucket keep probability. The band's density already carries the band share, so multiplying by share
       * again would apply it twice and flatten the mid band to a handful of anchors. */
      const p = (cover / totalCover) * density * SUB_M * SUB_M;
      if (!(p > 0)) { perLineage.push({ lineage: lineage, candidates: bucketCount, kept: 0 }); continue; }
      let keptHere = 0;
      for (let sy = by0; sy <= by1; sy++) {
        for (let sx = bx0; sx <= bx1; sx++) {
          const cu = ((sx + 0.5) * SUB_M) / cellWM, cv = ((sy + 0.5) * SUB_M) / cellHM;   // canonical
          const id = subIdentity(world, i, j, lineage, sx, sy);
          const score = hash01(world, 'kai', i, j, lineage, sx, sy, 'keep');
          if (!(score < p) && !retained.has(id)) continue;
          const lu = cu * nw - si, lv = cv * nh - sj;                                    // tile-local (Revision 2 A)
          if (!(lu >= 0 && lu < 1 && lv >= 0 && lv < 1)) continue;                       // outside what we own
          if (inHole(lu, lv)) { habitatRejected++; continue; }                            // the nested tile owns it
          anchors.push({
            id: id, world: world, i: i, j: j, lineage: lineage, slot: { sx: sx, sy: sy },
            u: cu, v: cv, lu: lu, lv: lv, rank: score,
            model: e.model === undefined ? 0 : e.model,
            scale: 0.75 + 0.5 * hash01(world, i, j, lineage, sx, sy, 'scale'),
            rotation: hash01(world, i, j, lineage, sx, sy, 'turn') * Math.PI * 2,
            retained: retained.has(id),
            presentation: true, representativeOnly: true, individual: false
          });
          keptHere++;
        }
      }
      perLineage.push({ lineage: lineage, candidates: bucketCount, kept: keptHere });
    }
    /* Canonical order: retained first (a rebuild must not replace an anchor already on screen), then by hash rank. */
    anchors.sort((a, b) => (b.retained - a.retained) || (a.rank - b.rank) || (a.id < b.id ? -1 : 1));
    const kept = anchors.slice(0, cap);
    suppressed += anchors.length - kept.length;
    /* Same-position, different-lineage pairs are legal and stay; identical ids would be a defect and are counted. */
    const seen = new Set();
    for (const a of kept) { if (seen.has(a.id)) collisions++; else seen.add(a.id); }
    return { world: world, cell: { i: i, j: j }, tile: { si: si, sj: sj, nw: nw, nh: nh }, band: band,
      bandShare: density / NEAR_PER_M2, density: density, subM: SUB_M, candidates: bucketCount,
      anchors: kept, kept: kept.length, suppressed: suppressed,
      habitatRejected: habitatRejected, collisions: collisions, perLineage: perLineage,
      bounds: { x0: x0, x1: x1, y0: y0, y1: y1 }, bounded: true, planetWideInventory: false };
  }

  /**
   * Pure render contract: one matrix per anchor, or none at all. No anchor may be reported as rendered without one, and
   * no matrix may exist without an id. Morphology is the anchor's own; the caller may not substitute a tile rotation or
   * a band scale multiplier for a retained individual.
   */
  function renderEntries(anchors, groundOf) {
    const out = [];
    for (const a of anchors) {
      const y = typeof groundOf === 'function' ? groundOf(a) : null;
      if (!Number.isFinite(y)) continue;                       // no owned surface here: not rendered
      out.push({ id: a.id, lineage: a.lineage, model: a.model,
        position: { u: a.lu, v: a.lv, y: y }, rotationY: a.rotation, scale: a.scale });
    }
    return out;
  }

  /** Ownership audit across resident tiles: each id must appear once. */
  function auditOwnership(tiles) {
    const owners = new Map(), dups = [];
    for (const t of tiles || []) for (const id of t.ids || []) {
      if (owners.has(id)) dups.push({ id: id, a: owners.get(id), b: t.key }); else owners.set(id, t.key);
    }
    return { ids: owners.size, duplicates: dups.length, sample: dups.slice(0, 4) };
  }

  const api = { LATTICE, SLOTS, WORLD_DEFAULT, hash01, slotUV, identity, rankedSlots, anchorQuota,
    planCellAnchors, planRegion, idSet, retainedIds, isNested, audit,
    SUB_M, NEAR_PER_M2, MID_PER_M2, bandShareOf, densityOf, subOf, subIdentity, planOwnedRegion, renderEntries, auditOwnership };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStableAnchors = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
