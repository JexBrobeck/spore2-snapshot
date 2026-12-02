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


  /* ----------------------------------------------------------------------------------------------------------------
   * Revision 3: canonical geometry, absolute density, shared region allocation, explicit transition accounting.
   *
   * Revision 2 derived its 4 m sub-buckets from the tile's own metre size, which carries the session's home-latitude
   * projection scale: the same world seen from a different home latitude produced different buckets. It also normalised
   * cover across lineages, so a cell's total cover stopped mattering. Both are corrected below. Revision 2's entry points
   * are left intact so their evidence stays reproducible; the page selects this path with ?anchors=2.
   * ---------------------------------------------------------------------------------------------------------------- */
  const R_EARTH = 6371000;

  /** Canonical model-cell extent in metres, from the planet radius and grid size only. No projection, no latitude. */
  function cellExtentMetres(planetR, W, H) {
    const R = planetR > 0 ? planetR : R_EARTH;
    return { w: (2 * Math.PI * R) / Math.max(1, W | 0), h: (Math.PI * R) / Math.max(1, H | 0) };
  }

  /**
   * Revision-3 bucket geometry for one cell. Bucket centres are pure cell fractions, so identity and horizontal
   * position cannot depend on the session projection, on a tile or on camera latitude.
   */
  function bucketGeometry(o) {
    const ext = cellExtentMetres(o.planetR, o.worldW, o.worldH);
    const nbx = Math.max(1, Math.round(ext.w / SUB_M));
    const nby = Math.max(1, Math.round(ext.h / SUB_M));
    return { cellW: ext.w, cellH: ext.h, nbx: nbx, nby: nby, bucketArea: (ext.w / nbx) * (ext.h / nby),
      uOf: sx => (sx + 0.5) / nbx, vOf: sy => (sy + 0.5) / nby };
  }

  /** Revision-3 identity: canonical cell and canonical bucket index. Indices are cell fractions, so latitude-free. */
  function bucketIdentity(world, i, j, lineage, sx, sy) {
    return world + '|' + i + ',' + j + '|L' + lineage + '|G' + sx + '.' + sy;
  }

  /**
   * Absolute presentation density: the probability that a canonical bucket carries one representative of a lineage is
   * `band density (per m²) x canonical bucket area x that lineage's recorded cover`. Cover therefore acts absolutely —
   * a cell of 0.05 cover is visibly sparser than one of 0.9 — while relative lineage shares fall out of the same product
   * rather than being imposed by a normalisation. Nothing here writes to ecology.
   */
  function bucketProbability(cover, bucketArea, densityPerM2) {
    const c = Number.isFinite(cover) ? Math.max(0, Math.min(1, cover)) : 0;
    if (!(c > 0) || !(bucketArea > 0) || !(densityPerM2 > 0)) return 0;
    return Math.max(0, Math.min(1, densityPerM2 * bucketArea * c));
  }

  /**
   * Plan the anchors one tile owns, Revision 3.
   *
   * Differences from Revision 2, all deliberate:
   *  - bucket geometry comes from `cellExtentMetres(planetR, W, H)`, so changing the session's home latitude or local
   *    origin cannot move an anchor;
   *  - membership uses absolute cover (see bucketProbability), not cover normalised across lineages;
   *  - candidates, eligible anchors, retained anchors and rendered anchors are counted separately;
   *  - a bucket two lineages both claim is reported as an occupancy collision (legal: two individuals can share ground)
   *    while a repeated identity is reported separately as a defect;
   *  - retained anchors sort first but never bypass habitat eligibility, cover, or a vanished lineage.
   *
   * @param object o { world, planetR, worldW, worldH, i, j, nw, nh, si, sj, band, entries, cap, retained, inHole,
   *                    region }
   */
  function planOwnedRegionR3(o) {
    const world = o.world || WORLD_DEFAULT;
    const W = o.worldW === undefined ? 144 : o.worldW | 0;
    const H = o.worldH === undefined ? 72 : o.worldH | 0;
    const iRaw = o.i | 0;
    const i = W > 0 ? ((iRaw % W) + W) % W : iRaw;
    const j = o.j | 0;
    const nw = Math.max(1, o.nw | 0), nh = Math.max(1, o.nh | 0);
    const si = o.si | 0, sj = o.sj | 0;
    const band = o.band === 'mid' ? 'mid' : 'near';
    const density = Number.isFinite(o.density) ? o.density : densityOf(band);
    const cap = o.cap === undefined ? 900 : Math.max(0, o.cap | 0);
    const retained = o.retained instanceof Set ? o.retained : new Set();
    const inHole = typeof o.inHole === 'function' ? o.inHole : () => false;
    const entries = Array.isArray(o.entries) ? o.entries : [];
    const geo = bucketGeometry({ planetR: o.planetR, worldW: W, worldH: H });

    const x0 = si / nw, x1 = (si + 1) / nw, y0 = sj / nh, y1 = (sj + 1) / nh;
    const sx0 = Math.ceil(x0 * geo.nbx - 0.5), sx1 = Math.floor(x1 * geo.nbx - 0.5);
    const sy0 = Math.ceil(y0 * geo.nby - 0.5), sy1 = Math.floor(y1 * geo.nby - 0.5);
    const nx = Math.max(0, sx1 - sx0 + 1), ny = Math.max(0, sy1 - sy0 + 1);
    const bucketCount = nx * ny;
    const ownedArea = (x1 - x0) * geo.cellW * (y1 - y0) * geo.cellH;

    const anchors = [];
    let habitatRejected = 0, occupancyCollisions = 0;
    const perLineage = [];
    const seenCell = new Map();               /* bucket key -> lineages claiming it, for occupancy collisions */

    for (const e of entries) {
      const lineage = e.lineage;
      const cover = Number.isFinite(e.cover) ? Math.max(0, Math.min(1, e.cover)) : 0;
      const p = bucketProbability(cover, geo.bucketArea, density);
      const crownM2 = e.crownM2 === undefined ? 20 : e.crownM2;
      const physicalLimit = Math.floor((cover * ownedArea) / Math.max(1, crownM2));
      const kept = { lineage: lineage, cover: cover, probability: p, candidates: bucketCount,
        physicalLimit: physicalLimit, eligible: 0, kept: 0, retained: 0, rejected: 0, suppressed: 0 };
      if (p > 0) {
        for (let sy = sy0; sy <= sy1; sy++) {
          for (let sx = sx0; sx <= sx1; sx++) {
            const id = bucketIdentity(world, i, j, lineage, sx, sy);
            const score = hash01(world, 'g3', i, j, lineage, sx, sy, 'keep');
            const wasRetained = retained.has(id);
            if (!(score < p) && !wasRetained) continue;
            kept.eligible++;
            const u = geo.uOf(sx), v = geo.vOf(sy);
            const lu = u * nw - si, lv = v * nh - sj;
            if (!(lu >= 0 && lu < 1 && lv >= 0 && lv < 1)) continue;
            if (inHole(lu, lv)) { habitatRejected++; kept.rejected++; continue; }
            const key = sx + '.' + sy;
            const claim = seenCell.get(key);
            if (claim === undefined) seenCell.set(key, lineage);
            else if (claim !== lineage) occupancyCollisions++;
            anchors.push({ id: id, world: world, i: i, j: j, lineage: lineage, slot: { sx: sx, sy: sy },
              u: u, v: v, lu: lu, lv: lv, rank: score, retained: wasRetained,
              model: e.model === undefined ? 0 : e.model,
              scale: 0.75 + 0.5 * hash01(world, i, j, lineage, sx, sy, 'scale'),
              rotation: hash01(world, i, j, lineage, sx, sy, 'turn') * Math.PI * 2,
              presentation: true, representativeOnly: true, individual: false });
            kept.kept++;
            if (wasRetained) kept.retained++;
          }
        }
      }
      perLineage.push(kept);
    }

    /* Retained first, then hash rank, then id: deterministic and independent of the order buckets were visited. */
    anchors.sort((a, b) => (b.retained - a.retained) || (a.rank - b.rank) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    /* Two distinct counts: what the density and habitat rules admit (sum of per-lineage eligible), and what survives
     * habitat rejection plus the tile cap. Mixing them hid a hole that rejected everything behind a zero. */
    const eligibleCount = perLineage.reduce((a, e) => a + e.eligible, 0);
    const admitted = anchors.length;
    const written = anchors.slice(0, cap);
    const suppressed = admitted - written.length;
    const ids = new Set(), duplicates = [];
    for (const a of written) { if (ids.has(a.id)) duplicates.push(a.id); else ids.add(a.id); }
    return { world: world, cell: { i: i, j: j }, tile: { si: si, sj: sj, nw: nw, nh: nh }, band: band,
      density: density, geometry: { cellW: geo.cellW, cellH: geo.cellH, nbx: geo.nbx, nby: geo.nby, bucketArea: geo.bucketArea },
      anchors: written, kept: written.length, candidates: bucketCount, eligible: eligibleCount, admitted: admitted,
      suppressed: suppressed, habitatRejected: habitatRejected, occupancyCollisions: occupancyCollisions,
      duplicateIdentities: duplicates.length, duplicateSample: duplicates.slice(0, 4), perLineage: perLineage,
      ownedAreaM2: ownedArea, bounded: true, planetWideInventory: false };
  }

  /**
   * Region-wide allocation. Per-tile caps stay as a secondary safeguard; this is the shared contract. Tiles are
   * ordered canonically (cell, then subdivision), retained anchors sort first inside each tile, and the region caps are
   * applied to candidates, residents and rendered presentation separately. Two different enumeration orders produce the
   * same kept set.
   *
   * @param object o { tiles:[planOwnedRegionR3 inputs], regionCap, candidateCap }
   */
  function allocateRegionR3(o) {
    const tiles = Array.isArray(o.tiles) ? o.tiles.slice() : [];
    tiles.sort((a, b) => (a.j - b.j) || (a.i - b.i) || (a.si - b.si) || (a.sj - b.sj) || (a.band < b.band ? -1 : 1));
    const regionCap = o.regionCap === undefined ? 4000 : Math.max(0, o.regionCap | 0);
    const candidateCap = o.candidateCap === undefined ? Infinity : o.candidateCap;
    const plans = [], kept = [];
    let candidateWork = 0, suppressedRegion = 0;
    for (const t of tiles) {
      const p = planOwnedRegionR3(t);
      candidateWork += p.candidates;
      plans.push(p);
      const room = Math.max(0, regionCap - kept.length);
      const take = p.anchors.slice(0, room);
      suppressedRegion += p.anchors.length - take.length;
      for (const a of take) kept.push({ id: a.id, tile: p.tile, cell: p.cell, band: p.band, lineage: a.lineage });
    }
    return { plans: plans, kept: kept, count: kept.length, regionCap: regionCap, candidateWork: candidateWork,
      candidateCapRespected: candidateWork <= candidateCap, suppressed: suppressedRegion,
      order: tiles.map(t => t.i + ',' + t.j + ':' + t.si + '/' + t.sj), bounded: true };
  }

  /**
   * Classify what happened to previously rendered ids across a rebuild. Categories are deliberately disjoint and are
   * measured against the *new* plan, never against a streaming-plan item.
   *
   * No hysteresis: an anchor that the target band's population does not contain expires immediately, and retention can
   * never keep a lineage that recorded cover has removed.
   */
  function classifyTransition(previous, plan, presentLineages) {
    const byId = new Map();
    for (const a of plan.anchors) byId.set(a.id, a);
    const lineages = presentLineages instanceof Set ? presentLineages
      : new Set((plan.perLineage || []).filter(p => p.cover > 0).map(p => p.lineage));
    const out = { retained: [], omittedByTargetLod: [], budgetSuppressed: [], noLongerEligible: [], vanishedLineage: [] };
    const before = previous instanceof Map ? previous : new Map(Object.entries(previous || {}));
    for (const [id, meta] of before) {
      const now = byId.get(id);
      if (now) { out.retained.push(id); continue; }
      const lineage = meta && meta.lineage !== undefined ? meta.lineage : null;
      if (lineage !== null && !lineages.has(lineage)) { out.vanishedLineage.push(id); continue; }
      if (meta && meta.suppressed) { out.budgetSuppressed.push(id); continue; }
      if (meta && meta.band !== plan.band) { out.omittedByTargetLod.push(id); continue; }
      out.noLongerEligible.push(id);
    }
    return out;
  }

  /** Independent count audit: planned, eligible, written matrices, resident instances, and the two collision kinds. */
  function auditPlanR3(plan, rendered) {
    const r = rendered || {};
    return {
      planned: plan.candidates, eligible: plan.eligible, writtenMatrices: r.written === undefined ? plan.kept : r.written,
      residentInstances: r.instances === undefined ? null : r.instances,
      occupancyCollisions: plan.occupancyCollisions, duplicateIdentities: plan.duplicateIdentities,
      suppressed: plan.suppressed, habitatRejected: plan.habitatRejected, band: plan.band,
      matricesMatchWritten: r.written === undefined ? null : r.written === plan.kept,
      emptyPopulation: plan.kept === 0
    };
  }

  /* ----------------------------------------------------------------------------------------------------------------
   * Revision 4 (M6-REP-01 R4). Revision 3's planner let a previously rendered id pass the membership test whatever its
   * current score, so retention could outlive a cover drop. This revision removes that exception: membership is the
   * probability test alone, and retention only orders allocation among anchors that are already eligible. It also
   * measures physical bucket area per latitude, integrates one region-wide allocation and one classifier, and counts
   * actual membership evaluations rather than using bucket count as a proxy.
   * -------------------------------------------------------------------------------------------------------------- */

  /**
   * Bucket areas, kept distinct. `canonical` is the equatorial figure that identity and bucket indices are built from;
   * `physical` shrinks with cos(latitude) because a degree of longitude is shorter away from the equator; `scene`
   * carries the session's own projection scale, which is reported for comparison and never used for identity.
   */
  function bucketAreaAt(geo, lat, sceneScale) {
    const c = Math.max(0, Math.cos(Number.isFinite(lat) ? lat : 0));
    const s = Number.isFinite(sceneScale) ? Math.max(0, sceneScale) : 1;
    return { canonical: geo.bucketArea, physical: geo.bucketArea * c, scene: geo.bucketArea * s, cosLat: c };
  }

  /** Stable id for a tile in the experimental renderer, used as the classification key. */
  function tileKeyOf(t) {
    return 'c' + (t.i | 0) + ':' + (t.j | 0) + ':' + (t.si | 0) + '/' + (t.sj | 0) + ':' + (t.nw | 0) + 'x' + (t.nh | 0);
  }

  /**
   * Plan the anchors one tile owns, Revision 4.
   *
   * Membership is `bucketProbability(cover, physicalBucketArea(lat), density)` and nothing else — a retained id whose
   * score no longer passes is dropped exactly like a fresh one. The owned rectangle is decided first and every bucket
   * is converted from canonical cell fractions into this tile's local frame before it can be admitted.
   *
   * `maxBuckets` bounds actual generation work for this tile: only that many canonical buckets are enumerated, so a
   * region budget can stop work rather than discard results afterwards. Truncation is reported.
   */
  function planOwnedRegionR4(o) {
    const world = o.world || WORLD_DEFAULT;
    const W = o.worldW === undefined ? 144 : o.worldW | 0, H = o.worldH === undefined ? 72 : o.worldH | 0;
    const iRaw = o.i | 0, i = W > 0 ? ((iRaw % W) + W) % W : iRaw, j = o.j | 0;
    const nw = Math.max(1, o.nw | 0), nh = Math.max(1, o.nh | 0), si = o.si | 0, sj = o.sj | 0;
    const band = o.band === 'mid' ? 'mid' : 'near';
    const density = Number.isFinite(o.density) ? o.density : densityOf(band);
    const cap = o.cap === undefined ? 900 : Math.max(0, o.cap | 0);
    const retained = o.retained instanceof Set ? o.retained : new Set();
    const inHole = typeof o.inHole === 'function' ? o.inHole : () => false;
    const entries = Array.isArray(o.entries) ? o.entries : [];
    const geo = bucketGeometry({ planetR: o.planetR, worldW: W, worldH: H });
    const lat = Number.isFinite(o.lat) ? o.lat : 0;
    const areas = bucketAreaAt(geo, lat, o.sceneScale);
    const maxBuckets = o.maxBuckets === undefined ? Infinity : Math.max(0, o.maxBuckets | 0);

    const x0 = si / nw, x1 = (si + 1) / nw, y0 = sj / nh, y1 = (sj + 1) / nh;
    const sx0 = Math.ceil(x0 * geo.nbx - 0.5), sx1 = Math.floor(x1 * geo.nbx - 0.5);
    const sy0 = Math.ceil(y0 * geo.nby - 0.5), sy1 = Math.floor(y1 * geo.nby - 0.5);
    const ownedBuckets = Math.max(0, sx1 - sx0 + 1) * Math.max(0, sy1 - sy0 + 1);

    /* Enumerate the owned buckets once, in canonical (sy, sx) order, and stop at the work budget. */
    const buckets = [];
    let truncated = false;
    for (let sy = sy0; sy <= sy1 && !truncated; sy++) {
      for (let sx = sx0; sx <= sx1; sx++) {
        if (buckets.length >= maxBuckets) { truncated = true; break; }
        const u = geo.uOf(sx), v = geo.vOf(sy);
        const lu = u * nw - si, lv = v * nh - sj;
        buckets.push({ sx: sx, sy: sy, u: u, v: v, lu: lu, lv: lv });
      }
    }

    const anchors = [], perLineage = [], densityEligibleIds = new Set(), habitatRejectedIds = new Set(),
      ownershipRejectedIds = new Set(), lineageCover = new Map(), seenBucket = new Map();
    let membershipEvals = 0, densityEligible = 0, ownershipRejected = 0, habitatRejected = 0, occupancyCollisions = 0;
    const ownedPhysical = (x1 - x0) * geo.cellW * (y1 - y0) * geo.cellH * areas.cosLat;

    for (const e of entries) {
      const lineage = e.lineage;
      const cover = Number.isFinite(e.cover) ? Math.max(0, Math.min(1, e.cover)) : 0;
      lineageCover.set(lineage, Math.max(lineageCover.get(lineage) || 0, cover));
      const p = bucketProbability(cover, areas.physical, density);
      const crownM2 = e.crownM2 === undefined ? 20 : e.crownM2;
      const physicalLimit = Math.floor((cover * ownedPhysical) / Math.max(1, crownM2));
      const kept = { lineage: lineage, cover: cover, probability: p, buckets: buckets.length, usesPhysicalArea: areas.physical,
        physicalLimit: physicalLimit, eligible: 0, kept: 0, retained: 0, habitatRejected: 0, ownershipRejected: 0, suppressed: 0 };
      if (p > 0) {
        for (const b of buckets) {
          membershipEvals++;
          const id = bucketIdentity(world, i, j, lineage, b.sx, b.sy);
          const score = hash01(world, 'g4', i, j, lineage, b.sx, b.sy, 'keep');
          if (!(score < p)) continue;                       /* no retained-id exception: eligibility is current */
          densityEligible++; densityEligibleIds.add(id); kept.eligible++;
          if (!(b.lu >= 0 && b.lu < 1 && b.lv >= 0 && b.lv < 1)) { ownershipRejected++; kept.ownershipRejected++; ownershipRejectedIds.add(id); continue; }
          if (inHole(b.lu, b.lv)) { habitatRejected++; kept.habitatRejected++; habitatRejectedIds.add(id); continue; }
          const key = b.sx + '.' + b.sy;
          const claim = seenBucket.get(key);
          if (claim === undefined) seenBucket.set(key, lineage);
          else if (claim !== lineage) occupancyCollisions++;
          anchors.push({ id: id, world: world, i: i, j: j, lineage: lineage, slot: { sx: b.sx, sy: b.sy },
            u: b.u, v: b.v, lu: b.lu, lv: b.lv, rank: score, retained: retained.has(id),
            model: e.model === undefined ? 0 : e.model,
            scale: 0.75 + 0.5 * hash01(world, i, j, lineage, b.sx, b.sy, 'scale'),
            rotation: hash01(world, i, j, lineage, b.sx, b.sy, 'turn') * Math.PI * 2,
            presentation: true, representativeOnly: true, individual: false });
          kept.kept++;
          if (retained.has(id)) kept.retained++;
        }
      }
      perLineage.push(kept);
    }

    anchors.sort((a, b) => (b.retained - a.retained) || (a.rank - b.rank) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const written = anchors.slice(0, cap);
    const tileSuppressed = anchors.length - written.length;
    const ids = new Set();
    let duplicates = 0;
    for (const a of written) { if (ids.has(a.id)) duplicates++; else ids.add(a.id); }
    const tile = { i: i, j: j, si: si, sj: sj, nw: nw, nh: nh };
    return { world: world, cell: { i: i, j: j }, tile: tile, tileKey: tileKeyOf(tile), band: band, lat: lat,
      density: density, areas: areas, geometry: { cellW: geo.cellW, cellH: geo.cellH, nbx: geo.nbx, nby: geo.nby, bucketArea: geo.bucketArea },
      anchors: written, kept: written.length, admitted: anchors.length, buckets: buckets.length, ownedBuckets: ownedBuckets,
      truncated: truncated, membershipEvals: membershipEvals, densityEligible: densityEligible, ownershipRejected: ownershipRejected,
      habitatRejected: habitatRejected, tileSuppressed: tileSuppressed, occupancyCollisions: occupancyCollisions,
      duplicateIdentities: duplicates, densityEligibleIds: densityEligibleIds, habitatRejectedIds: habitatRejectedIds,
      ownershipRejectedIds: ownershipRejectedIds, lineageCover: lineageCover, perLineage: perLineage,
      ownedAreaM2: (x1 - x0) * geo.cellW * (y1 - y0) * geo.cellH, ownedPhysicalM2: ownedPhysical, bounded: true,
      planetWideInventory: false };
  }

  /**
   * Region-wide allocation over already-planned tiles. Retention gives priority across the whole region — every retained
   * and still-eligible anchor is admitted before any fresh anchor takes a slot — but it cannot admit an anchor the
   * planner dropped, because dropped anchors never reach this function. Ordering is canonical and complete (cell,
   * subdivision, band, id), so reversing tile enumeration cannot change the admitted set.
   */
  function allocateRegionR4(o) {
    const plans = Array.isArray(o.plans) ? o.plans.slice() : [];
    const regionCap = o.regionCap === undefined ? 4000 : Math.max(0, o.regionCap | 0);
    plans.sort((a, b) => (a.cell.j - b.cell.j) || (a.cell.i - b.cell.i) || (a.tile.si - b.tile.si) ||
      (a.tile.sj - b.tile.sj) || (a.tile.nw - b.tile.nw) || (a.tile.nh - b.tile.nh) ||
      (a.band < b.band ? -1 : a.band > b.band ? 1 : 0));
    const byTile = new Map(), ids = new Set(), suppressedIds = new Set();
    let retainedAdmitted = 0, freshAdmitted = 0, regionSuppressed = 0;
    const take = (a, p) => {
      ids.add(a.id);
      const list = byTile.get(p.tileKey) || []; list.push(a); byTile.set(p.tileKey, list);
      if (a.retained) retainedAdmitted++; else freshAdmitted++;
    };
    for (const p of plans) for (const a of p.anchors) {
      if (!a.retained) continue;
      if (ids.has(a.id) || ids.size >= regionCap) { if (ids.size >= regionCap) { regionSuppressed++; suppressedIds.add(a.id); } continue; }
      take(a, p);
    }
    for (const p of plans) for (const a of p.anchors) {
      if (a.retained) continue;
      if (ids.has(a.id)) continue;
      if (ids.size >= regionCap) { regionSuppressed++; suppressedIds.add(a.id); continue; }
      take(a, p);
    }
    const candidateWork = plans.reduce((a, p) => a + p.buckets, 0);
    return { plans: plans, byTile: byTile, ids: ids, suppressedIds: suppressedIds, count: ids.size,
      retainedAdmitted: retainedAdmitted, freshAdmitted: freshAdmitted, regionCap: regionCap,
      regionSuppressed: regionSuppressed, candidateWork: candidateWork,
      order: plans.map(p => p.tileKey), tilesPlanned: plans.length,
      tileSuppressed: plans.reduce((a, p) => a + p.tileSuppressed, 0), bounded: true };
  }

  /**
   * One authoritative transition classifier, used by the renderer as well as the tests. Each previous identity receives
   * exactly one category, decided from evidence about the destination state — never from the fact that a tile is no
   * longer resident alone.
   */
  function classifyTransitionR4(previous, evidence) {
    const e = evidence || {};
    const set = v => v instanceof Set ? v : new Set(v || []);
    const ids = set(e.ids), resident = set(e.residentTileKeys), planned = set(e.plannedTileKeys),
      suppressed = set(e.suppressedIds), densityIds = set(e.densityEligibleIds), habitatIds = set(e.habitatRejectedIds);
    const cover = e.lineageCover instanceof Map ? e.lineageCover : new Map(Object.entries(e.lineageCover || {}));
    const tileOf = e.tileKeyOf instanceof Map ? e.tileKeyOf : new Map(Object.entries(e.tileKeyOf || {}));
    const bandOf = e.bandOf instanceof Map ? e.bandOf : new Map(Object.entries(e.bandOf || {}));
    const out = { retained: [], outsideTargetResidency: [], omittedByTargetLod: [], budgetSuppressed: [],
      densityIneligible: [], habitatIneligible: [], lineageGone: [], unresolved: [] };
    const before = previous instanceof Map ? previous : new Map(Object.entries(previous || {}));
    for (const [id, meta] of before) {
      if (ids.has(id)) { out.retained.push(id); continue; }
      const lineage = meta && meta.lineage !== undefined ? meta.lineage : null;
      if (lineage !== null && cover.has(lineage) && !(cover.get(lineage) > 0)) { out.lineageGone.push(id); continue; }
      const key = (meta && meta.tileKey) || tileOf.get(id) || null;
      if (!key || !planned.has(key)) { out.unresolved.push(id); continue; }
      if (!resident.has(key)) { out.outsideTargetResidency.push(id); continue; }
      if (habitatIds.has(id)) { out.habitatIneligible.push(id); continue; }
      const targetBand = bandOf.get(id) || e.band || null;
      const bandChanged = !!(meta && meta.band && targetBand && meta.band !== targetBand);
      if (!densityIds.has(id)) {
        /* A coarser target band simply does not contain this anchor; that is an LOD omission, not a change in the
         * place's ecology. Without a band change the same evidence means the place no longer supports it. */
        if (bandChanged) out.omittedByTargetLod.push(id); else out.densityIneligible.push(id);
        continue;
      }
      if (bandChanged) { out.omittedByTargetLod.push(id); continue; }
      if (suppressed.has(id)) { out.budgetSuppressed.push(id); continue; }
      out.unresolved.push(id);
    }
    const counted = Object.keys(out).reduce((a, k) => a + out[k].length, 0);
    const counts = {}; for (const k of Object.keys(out)) counts[k] = out[k].length;
    return Object.assign(out, { total: before.size, counted: counted, everyClassified: counted === before.size, counts: counts });
  }

  /**
   * Independent matrix/resident audit. Matrix writes and resident records are supplied separately by the caller, so a
   * disagreement cannot be hidden by reading one counter twice.
   */
  function auditMatricesR4(o) {
    const written = Array.isArray(o.written) ? o.written : [], resident = Array.isArray(o.resident) ? o.resident : [];
    const planned = o.planned instanceof Set ? o.planned : new Set(o.planned || []);
    const count = a => { const m = new Map(); for (const id of a) m.set(id, (m.get(id) || 0) + 1); return m; };
    const w = count(written), r = count(resident);
    const disagreements = [];
    for (const id of new Set([...w.keys(), ...r.keys()])) {
      const a = w.get(id) || 0, b = r.get(id) || 0;
      if (a !== b) disagreements.push({ id: id, written: a, resident: b, kind: a > b ? 'writtenWithoutResident' : 'residentWithoutWrite' });
    }
    const duplicateIdentities = [...w.values()].filter(n => n > 1).length + [...r.values()].filter(n => n > 1).length;
    return { planned: planned.size, written: written.length, resident: resident.length,
      writtenUnique: w.size, residentUnique: r.size, mismatches: disagreements.length,
      samples: disagreements.slice(0, 4), duplicateIdentities: duplicateIdentities,
      agrees: disagreements.length === 0 && duplicateIdentities === 0 };
  }

  const api = { LATTICE, SLOTS, WORLD_DEFAULT, hash01, slotUV, identity, rankedSlots, anchorQuota,
    planCellAnchors, planRegion, idSet, retainedIds, isNested, audit,
    SUB_M, NEAR_PER_M2, MID_PER_M2, bandShareOf, densityOf, subOf, subIdentity, planOwnedRegion, renderEntries, auditOwnership,
    R_EARTH, cellExtentMetres, bucketGeometry, bucketIdentity, bucketProbability, planOwnedRegionR3, allocateRegionR3,
    classifyTransition, auditPlanR3,
    bucketAreaAt, tileKeyOf, planOwnedRegionR4, allocateRegionR4, classifyTransitionR4, auditMatricesR4 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStableAnchors = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
