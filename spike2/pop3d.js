/* spike2/pop3d.js — VISUAL-008 M6 Spike 2: the Spike 1 population rules, placed on the sphere.
 *
 * Spike 1 decided, per cell, whether a species is drawn as individuals, as a stand, or as one distant group, and it
 * guaranteed the population is partitioned exactly once (individuals + residual + stands + impostors = authoritative,
 * doubleCounted 0). Spike 2 does not re-decide any of that: it consumes present.js's output and gives every
 * representation a 3D transform. The accounting is carried through unchanged so the 3D scene can be audited with the
 * same counters as the 2D prototype.
 *
 * Two mappings are new, and both are presentation only:
 *
 *   cell footprint   production scatters one tile's plants across its 9-cell window, because the production surface
 *                    draws one tile at a time. Spike 2 draws many cells at once, so a cell's placements are scaled
 *                    into its own footprint (divide by WINDOW_CELLS). The distribution, the cluster centres, the
 *                    rotations, the species mix and the counts are untouched; only the window-to-cell scale is new.
 *   sphere frame     a placement's (x, z) becomes continuous cell coordinates, then a direction on the planet, with
 *                    the local surface normal as "up". Height comes from the recorded field, never from a cached mesh.
 *
 * Animals are not part of Spike 1's population accounting: the planet has species cover, not individual animal
 * records, and the production surface draws the individual animals of a live CloseUp patch. Spike 2 does the same —
 * one patch, anchored at the ground the observer is standing on — and draws its living agents with the production
 * animal descriptors. Nothing here steps or writes the simulation; the patch owns its own RNG stream.
 *
 * Engine-agnostic: no DOM, no THREE (plain arrays and objects). Node-testable.
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapI = (i, W) => ((i % W) + W) % W;

  /* Fallbacks for the production surface's own constants; t_m6_spike2 checks they agree with Vis3DSurface. */
  const SIZE = 44, WINDOW_CELLS = 9, CROP = 0.8;

  function speciesId(sp) {
    if (!sp) return 'unknown';
    return sp.id === undefined ? String(sp.name || 'unknown') : sp.id;
  }

  /**
   * Continuous cell coordinates of a placement inside its own cell. Production distributes a tile's placements over
   * a WINDOW_CELLS-wide window (x in [-SIZE/2, SIZE/2] scene units); dividing by SIZE maps that whole window into the
   * cell's own width, which is the footprint scale this module documents. The distribution itself is unchanged.
   */
  function cellLocal(S, cellK, localX, localZ, W) {
    const i = wrapI(cellK % W, W), j = Math.floor(cellK / W);
    const size = (S && S.SIZE) || SIZE;
    /* Production's cluster centres (0.42 SIZE) plus its scatter (0.46 SIZE) can place a plant at 0.88 of the window from
     * the tile centre, outside the cell this spike attributes it to. The window-to-cell mapping is already a presentation
     * compression; this clamps its tails so an organism is never drawn in a cell whose recorded population did not
     * produce it. Measured before the fix: 22 of 3,090 instances crossed a cell edge. */
    const lim = size * 0.48;
    const cl = (v) => (v < -lim ? -lim : v > lim ? lim : v);
    return { i: i + 0.5 + cl(localX) / size, j: j + 0.5 + cl(localZ) / size };
  }

  /**
   * Deterministic grove organization (R3, Track B2). A cell's individuals keep their recorded species and their own
   * count; only their presentation offsets are organized. Each cell gets an axis and an openness from its own hash, and
   * the across-axis component is compressed toward that axis, so organisms gather into an elongated grove and the cell's
   * edges — the corridors between groves — stay open. Neighbouring cells draw different axes, which gives the mosaic of
   * woodland patches, edges and gaps an interior needs, without deleting an individual or changing the accounting.
   *
   * Returns local (x, z) in scene units, still inside the cell footprint after `cellLocal`'s clamp.
   */
  function groveWarp(S, seed, cellK, x, z) {
    const rnd = n => (S && S.hash ? S.hash(seed, (cellK * 977 + n * 131) | 0) : 0.5);
    const theta = rnd(3) * Math.PI * 2;
    const openness = 0.35 + 0.4 * rnd(7);           /* how much of the cell the grove spans across its axis */
    const keep = 0.42 + 0.5 * openness;             /* max 0.77 of the across-axis offset survives */
    const c = Math.cos(theta), s = Math.sin(theta);
    const u = x * c + z * s;                        /* along the grove */
    const v = -x * s + z * c;                       /* across it */
    const v2 = v * keep;
    return [u * c - v2 * s, u * s + v2 * c];
  }

  /** Local offsets of one placement, optionally organized into its cell's grove. */
  function localOffset(o, k, x, z) {
    if (o.organize === false) return [x, z];
    const seed = ((o.P && o.P.p && o.P.p.seed) | 0) || 1;
    return groveWarp(o.S, seed, k, x, z);
  }

  /**
   * World position of a placement, on the ground. `ground` optionally returns the **rendered** surface radius at a
   * continuous cell coordinate; without it the analytic recorded field is used. The distinction matters: a terrain
   * triangle is a chord under the bilinear field, so an instance placed on the field floats above the mesh by the
   * interpolation error (3.5 mm on average, 5.5 mm worst on the forest cell) and one placed under a ridge could sink.
   */
  function placementPos(PL, S, P, cellK, localX, localZ, radius, ground) {
    const c = cellLocal(S, cellK, localX, localZ, P.W);
    return PL.pointAtCell(S, P, c.i, c.j, 0, ground);
  }

  /**
   * Distance-dependent geometry level for one individual. 2 is the near crown (twigs and 80-face blobs), 1 the mid
   * crown (20-face blobs, fewer clusters), 0 the far form. The thresholds are fractions of the presentation's own near
   * band, so the level follows the band the caller chose rather than a second configuration; the population is the same
   * at every level and the accounting below proves it.
   */
  function detailFor(dist, nearMax) {
    const n = nearMax === undefined ? 2.5 : nearMax;
    return dist <= n * 0.5 ? 2 : dist <= n ? 1 : 0;
  }

  /** One InstancedMesh group: all individuals of one species at one geometry level, across the cells that draw it. */
  function nearGroups(o) {
    const by = new Map(), focus = o.focus;
    const nearMax = o.nearMax === undefined ? 2.5 : o.nearMax;
    for (const p of o.near || []) {
      const sid = p.speciesId;
      const off = localOffset(o, p.k, p.x, p.z);
      const cell = cellLocal(o.S, p.k, off[0], off[1], o.P.W);
      let dist = o.cellDist ? o.cellDist.get(p.k) : p.dist;
      if (dist === undefined && focus) {
        let dx = Math.abs(cell.i - focus.x); dx = Math.min(dx, o.P.W - dx);
        dist = Math.hypot(dx, cell.j - focus.y);
      }
      const detail = detailFor(dist === undefined ? 0 : dist, nearMax);
      const gk = p.kind + '|' + sid + '|' + detail;
      let g = by.get(gk);
      if (!g) by.set(gk, g = { kind: p.kind, sid: sid, sp: p.species, detail: detail, items: [] });
      const pos = placementPos(o.PL, o.S, o.P, p.k, off[0], off[1], o.radius, o.ground);
      g.items.push({
        k: p.k, x: pos.x, y: pos.y, z: pos.z, yaw: p.rot || 0, scale: p.scale || 1, phase: p.phase || 0,
        fi: cell.i, fj: cell.j, dist: dist, detail: detail, lx: off[0], lz: off[1]
      });
    }
    return [...by.values()];
  }

  /**
   * Stands: intermediate cells, plus the residual stands of near cells that the presentation budget could not fill.
   * A stand is drawn as a handful of the species' own instances inside a small footprint, so it reads as that species
   * at that place and not as a different plant. `represented` is the authoritative count it stands for.
   */
  function standGroups(o) {
    const by = new Map();
    const add = (s, residual) => {
      const sid = s.speciesId, gk = s.kind + '|' + sid;
      let g = by.get(gk);
      if (!g) by.set(gk, g = { kind: s.kind, sid: sid, sp: s.species, items: [], represented: 0, stands: 0, residual: 0 });
      const reps = clamp(Math.round(Math.sqrt(Math.max(1, s.count))) / 2, 1, 4);
      const seed = (o.P.p && o.P.p.seed) | 0;
      for (let r = 0; r < reps; r++) {
        const a = (o.S.hash ? o.S.hash(seed, s.k * 31 + r * 7 + (s.kind === 'plant' ? 0 : 999)) : 0.5) * Math.PI * 2;
        const rr = (0.06 + 0.16 * (o.S.hash ? o.S.hash(seed, s.k * 17 + r * 5 + 3) : 0.5)) * (residual ? 0.7 : 1);
        /* Keep the clump inside the cell it stands for. The aggregate centre can sit near the cell edge, and an
         * unclamped jitter pushed 22 of 3,090 stand instances across a boundary — a stand drawn outside its own cell is
         * a placement error even though the population count is right. */
        const half = 0.45 * ((o.S && o.S.SIZE) || SIZE);
        const rx0 = clamp(s.x + Math.cos(a) * rr * ((o.S && o.S.SIZE) || SIZE), -half, half);
        const rz0 = clamp(s.z + Math.sin(a) * rr * ((o.S && o.S.SIZE) || SIZE), -half, half);
        const off = localOffset(o, s.k, rx0, rz0);
        const lx = clamp(off[0], -half, half), lz = clamp(off[1], -half, half);
        const pos = placementPos(o.PL, o.S, o.P, s.k, lx, lz, o.radius, o.ground);
        const scale = (residual ? 0.8 : 1) * (0.8 + 0.16 * reps) * (0.9 + 0.2 * (o.S.hash ? o.S.hash(seed, s.k * 13 + r) : 0.5));
        const cell = cellLocal(o.S, s.k, lx, lz, o.P.W);
        g.items.push({ k: s.k, x: pos.x, y: pos.y, z: pos.z, yaw: a * 1.7, scale: scale, phase: a, fi: cell.i, fj: cell.j, detail: 0 });
      }
      g.represented += s.count || 0;
      g.stands++;
      if (residual) g.residual += s.count || 0;
    };
    for (const s of o.intermediate || []) add(s, false);
    for (const s of o.residual || []) add(s, true);
    return [...by.values()];
  }

  /** Distant cells: one crossed card per (cell, kind), sized by the population it stands for. */
  function distantGroups(o) {
    const out = [];
    for (const d of o.distant || []) {
      const pos = placementPos(o.PL, o.S, o.P, d.k, d.x, d.z, o.radius, o.ground);
      out.push({
        k: d.k, kind: d.kind, sid: d.speciesId, sp: d.species, count: d.count,
        x: pos.x, y: pos.y, z: pos.z,
        width: 0.9 + Math.pow(Math.max(1, d.count), 0.33) * 0.42,
        height: 1.1 + Math.pow(Math.max(1, d.count), 0.33) * 0.5
      });
    }
    return out;
  }

  /**
   * Build the whole biological layer from present.js's output.
   *   { P, S, PL, radius, near, residual, intermediate, distant, counters }
   * Returns draw groups, the population counters (unchanged, plus a re-check), and the per-kind totals the HUD shows.
   */
  /**
   * Canopy capacity (R3, Track B2). The recorded population of a dense cell cannot physically fit its own footprint at
   * the descriptors' organism scale: the forest cell carries 121 woody individuals whose crowns cover 18.7 times the
   * cell's ground area, so drawing every one of them as a full crown produces a solid green mass, not a forest.
   *
   * The response is a representation strategy, not a deletion. Per cell, woody individuals are kept as individual crowns
   * up to a canopy budget (a fraction of the cell's area); every individual beyond it is moved into that cell's residual
   * stand, which represents its population count in a handful of instances. The population total is unchanged: the
   * stand's `represented` absorbs exactly what the near list gave up, so `represented == authoritative` still holds and
   * `doubleCounted` is still 0. Herbs and grass are not capped (a herb's canopy is a fraction of a square unit).
   */
  function canopyCapacity(o, near) {
    const size = (o.S && o.S.SIZE) || SIZE;
    const cellUnits = (o.PL && o.PL.CELL_UNITS) || size / WINDOW_CELLS;
    const cellArea = cellUnits * cellUnits;
    const budget = (o.canopyCover === undefined ? 0.9 : o.canopyCover) * cellArea;
    const keep = new Set(), movedBy = new Map();
    let keptWoody = 0, movedWoody = 0, affected = 0;
    for (const g of near) {
      const area = crownAreaOf(specFor(o.S, g.sp));
      if (area < 0.4) { for (const it of g.items) keep.add(it); continue; } /* herbs are not capped */
      const byCell = new Map();
      for (const it of g.items) {
        const e = byCell.get(it.k) || [];
        e.push(it); byCell.set(it.k, e);
      }
      for (const [k, list] of byCell) {
        /* Nearest and most detailed first: the individuals a player can actually see stay individuals. */
        list.sort((x, y) => (x.dist - y.dist) || (y.detail - x.detail) || (x.phase - y.phase));
        let used = 0, cut = 0, sx = 0, sz = 0;
        for (const it of list) {
          if (used + area <= budget + 1e-9) { used += area; keep.add(it); }
          else { cut++; sx += it.lx || 0; sz += it.lz || 0; }
        }
        keptWoody += list.length - cut; movedWoody += cut;
        if (cut) {
          affected++;
          const key = k + '|' + g.kind + '|' + g.sid;
          const m = movedBy.get(key);
          if (m) { m.count += cut; m.sx += sx; m.sz += sz; m.n += cut; }
          else movedBy.set(key, { k: k, kind: g.kind, speciesId: g.sid, species: g.sp, count: cut, sx: sx, sz: sz, n: cut });
        }
      }
    }
    const keptGroups = [];
    for (const g of near) {
      const items = g.items.filter(it => keep.has(it));
      if (items.length) keptGroups.push(Object.assign({}, g, { items: items }));
    }
    const residual = [];
    for (const m of movedBy.values()) {
      residual.push({ k: m.k, kind: m.kind, speciesId: m.speciesId, species: m.species, count: m.count, x: m.sx / Math.max(1, m.n), z: m.sz / Math.max(1, m.n) });
    }
    return {
      near: keptGroups, residual: residual,
      report: {
        coverBudget: o.canopyCover === undefined ? 0.9 : o.canopyCover, cellAreaUnits2: +cellArea.toFixed(2), budgetUnits2: +budget.toFixed(1),
        keptWoody: keptWoody, movedWoody: movedWoody, movedPopulation: movedWoody, cellsAffected: affected,
        note: 'individuals beyond the canopy budget are represented by their cell\'s residual stand; the population total is unchanged'
      }
    };
  }

  function build(o) {
    let near = nearGroups(o), capacity = null, capacityResidual = [];
    if (o.canopyCover !== undefined && o.canopyCover !== null) {
      const cap = canopyCapacity(o, near);
      near = cap.near; capacity = cap.report; capacityResidual = cap.residual;
    }
    const stands = standGroups(Object.assign({}, o, { residual: (o.residual || []).concat(capacityResidual) }));
    const distant = distantGroups(o);
    const items = near.reduce((a, g) => a + g.items.length, 0);
    const standItems = stands.reduce((a, g) => a + g.items.length, 0);
    let plant = 0, fungi = 0, residualPopulation = 0;
    const byDetail = { 0: 0, 1: 0, 2: 0 };
    const nearDetail = { 0: 0, 1: 0, 2: 0 };
    const byKindDetail = { plant: { 0: 0, 1: 0, 2: 0 }, fungi: { 0: 0, 1: 0, 2: 0 } };
    for (const g of stands) {
      if (g.kind === 'plant') plant += g.represented; else fungi += g.represented;
      residualPopulation += g.residual; byDetail[0] += g.items.length; byKindDetail[g.kind][0] += g.items.length;
    }
    for (const g of near) {
      if (g.kind === 'plant') plant += g.items.length; else fungi += g.items.length;
      byDetail[g.detail] += g.items.length; nearDetail[g.detail] += g.items.length;
      byKindDetail[g.kind][g.detail] += g.items.length;
    }
    for (const d of distant) {
      if (d.kind === 'plant') plant += d.count; else fungi += d.count;
    }
    const representedPositive = plant + fungi;
    const counters = o.counters || {};
    const authoritative = counters.authoritative || { plant: 0, fungi: 0 };
    const authoritativeTotal = (authoritative.plant || 0) + (authoritative.fungi || 0);
    return {
      near: near, stands: stands, distant: distant, canopy: capacity,
      counts: {
        nearItems: items, standItems: standItems, distantCards: distant.length,
        nearByDetail: nearDetail, detailByLevel: byDetail, nearByKindDetail: byKindDetail,
        nearGroupsByDetail: { 0: near.filter(g => g.detail === 0).length, 1: near.filter(g => g.detail === 1).length, 2: near.filter(g => g.detail === 2).length },
        represented: { plant: plant, fungi: fungi },
        representedTotal: representedPositive,
        authoritativeTotal: authoritativeTotal,
        doubleCounted: representedPositive - authoritativeTotal,
        residualPopulation: residualPopulation,
        speciesGroups: near.length + stands.length
      }
    };
  }

  /* ============================================================================================
   * Animals — the production descriptors over a live patch
   * ========================================================================================== */

  const specCache = new Map();
  function specFor(S, sp) {
    const key = speciesId(sp) + ':' + (sp && sp.id);
    let d = specCache.get(key);
    if (!d) { d = S.modelSpec(sp); specCache.set(key, d); }
    return d;
  }
  function clearSpecs() { specCache.clear(); }

  /** Patch coordinates (0..W, 0..H) to continuous cell coordinates in the window around the anchor cell. */
  function patchToCell(patch, x, y, anchor, windowCells) {
    const u = (x / patch.W - 0.5), v = (y / patch.H - 0.5);
    return {
      i: anchor.i + 0.5 + u * windowCells,
      j: anchor.j + 0.5 + v * windowCells,
      visible: Math.abs(u) <= CROP / 2 && Math.abs(v) <= CROP / 2
    };
  }

  /**
   * Animals from a CloseUp patch, as instance descriptors.
   *   { P, S, PL, radius, patch, anchor, windowCells, time }
   * Each part is a transform in the animal's own frame; the renderer composes animal frame x part. Legs and feet
   * swing together when the animal is thrusting, the body bobs, and nothing is invented beyond that motion.
   */
  function animalInstances(o) {
    const patch = o.patch, anchor = o.anchor, PL = o.PL;
    const windowCells = o.windowCells === undefined ? WINDOW_CELLS : o.windowCells;
    const out = { animals: [], parts: [], byCategory: {}, drawn: 0, cropped: 0, dead: 0 };
    if (!patch || !anchor) return out;
    const t = o.time || 0;
    for (const a of patch.agents || []) {
      if (!a.alive) { out.dead++; continue; }
      const c = patchToCell(patch, a.x, a.y, anchor, windowCells);
      if (!c.visible) { out.cropped++; continue; }
      const pos = PL.pointAtCell(o.S, o.P, c.i, c.j, 0, o.ground);
      const groundH = pos.radius - PL.R_PLANET;
      const swimmer = !!(a.sp && a.sp.land === false);
      const wet = groundH < 0.0;
      /* A finned body sits in the water; a land body that happens to be over water stands at the waterline, exactly
       * as the production surface's bodyY rule does. Nothing claims a land animal is swimming. */
      const r = wet ? PL.R_PLANET + (swimmer ? 0.01 : 0.045) : pos.radius;
      const scale3 = r / (pos.radius || 1);
      const p = { x: pos.x * scale3, y: pos.y * scale3, z: pos.z * scale3 };
      const d = specFor(o.S, a.sp);
      if (!d) continue;
      const list = [];
      const thrust = clamp(a.thrust === undefined ? 0.4 : a.thrust, 0, 1);
      const gait = (a.id || 0) * 1.7 + t * (1.6 + 2.4 * thrust);
      const turn = clamp(a.turn === undefined ? 0 : a.turn, -1, 1);
      const legs = [];
      for (let pi = 0; pi < d.parts.length; pi++) {
        const part = d.parts[pi];
        const cat = part.shape === 'box' ? 'foot' : part.shape;
        const isLeg = cat === 'leg' || cat === 'foot';
        const off = ((part.pos[0] > 0) !== (part.pos[2] > 0)) ? Math.PI : 0;
        const swing = Math.sin(gait + off) * (0.06 + 0.12 * thrust);
        const lift = Math.max(0, Math.cos(gait + off)) * 0.03 * thrust;
        const local = {
          cat: cat, shape: part.shape,
          pos: [part.pos[0] + (isLeg ? swing : 0), part.pos[1] + (isLeg ? lift : 0), part.pos[2]],
          rot: [part.rot[0] || 0, part.rot[1] || 0, (part.rot[2] || 0) + (isLeg ? swing * 0.9 : 0)],
          scale: part.scale,
          color: part.color
        };
        if (isLeg) legs.push(local);
        list.push(local);
        out.parts.push(local);
        out.byCategory[cat] = (out.byCategory[cat] || 0) + 1;
      }
      out.animals.push({
        id: a.id, sp: a.sp, sid: speciesId(a.sp), parts: list.length, partList: list,
        pos: [p.x, p.y, p.z], cell: { i: c.i, j: c.j }, groundH: groundH, wet: wet, thrust: thrust, turn: turn,
        gait: gait, behaviour: wet && swimmer ? 'Swimming' : thrust > 0.55 ? 'Moving' : 'Standing'
      });
      out.drawn++;
    }
    return out;
  }

  /** Projected crown area of one descriptor's foliage plates, in square scene units. Renderer-free: it reads the
   * descriptor, not a mesh, so the density question can be answered in Node. */
  function crownAreaOf(desc) {
    if (!desc || !desc.parts) return 0;
    let a = 0;
    for (const p of desc.parts) {
      if (!(/^leaf/.test(p.shape || '') || p.shape === 'disc')) continue;
      const r = Math.max(Math.abs(p.scale[0]), Math.abs(p.scale[2]));
      a += Math.PI * r * r;
    }
    /* A crown is a clump of overlapping plates, not a sum of independent discs. */
    return a * 0.5;
  }

  /**
   * Canopy-area budget of the drawn woodland, per cell (Track B2's mismatch measurement). For every cell that holds drawn
   * trees or shrubs, sum the projected crown area of each individual and divide by the cell's own ground area. A cover
   * above 1.0 means the drawn crowns would overlap even if every one were perfectly packed, i.e. the population cannot
   * physically fit the footprint at this organism scale. Returned rather than acted on: the report proposes a
   * representation strategy instead of deleting individuals.
   */
  function densityReport(o) {
    const size = (o.S && o.S.SIZE) || SIZE;
    const cellUnits = (o.PL && o.PL.CELL_UNITS) || size / WINDOW_CELLS;
    const cellArea = cellUnits * cellUnits;
    const by = new Map();
    let individuals = 0, trees = 0, canopyTotal = 0;
    const consider = (groups) => {
      for (const g of groups || []) {
        const desc = specFor(o.S, g.sp);
        if (!desc || !(desc.type === 'tree' || desc.type === 'shrub')) continue;
        const area = crownAreaOf(desc);
        for (const it of g.items || []) {
          const e = by.get(it.k) || { k: it.k, trees: 0, canopy: 0 };
          e.trees++; e.canopy += area; by.set(it.k, e);
          individuals++; trees++; canopyTotal += area;
        }
      }
    };
    consider(o.near); consider(o.stands);
    const perCell = [...by.values()].map(e => ({ k: e.k, trees: e.trees, canopyUnits2: +e.canopy.toFixed(1), cover: +(e.canopy / cellArea).toFixed(2) }));
    perCell.sort((a, b) => b.cover - a.cover);
    const coverMean = perCell.length ? perCell.reduce((a, e) => a + e.cover, 0) / perCell.length : 0;
    return {
      cellAreaUnits2: +cellArea.toFixed(2), cells: perCell.length, individuals: individuals, trees: trees,
      canopyUnits2: +canopyTotal.toFixed(1), meanCover: +coverMean.toFixed(2),
      maxCover: perCell.length ? perCell[0].cover : 0, cellsOverOne: perCell.filter(e => e.cover > 1).length,
      worst: perCell.slice(0, 5)
    };
  }

  const api = {
    SIZE, WINDOW_CELLS, CROP, speciesId, cellLocal, groveWarp, localOffset, placementPos, detailFor, build,
    crownAreaOf, densityReport, specFor, clearSpecs, patchToCell, animalInstances
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePop3D = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
