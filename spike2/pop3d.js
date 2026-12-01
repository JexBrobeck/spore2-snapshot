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
    return { i: i + 0.5 + localX / size, j: j + 0.5 + localZ / size };
  }

  /** World position of a placement, on the recorded ground. */
  function placementPos(PL, S, P, cellK, localX, localZ, radius) {
    const c = cellLocal(S, cellK, localX, localZ, P.W);
    return PL.pointAtCell(S, P, c.i, c.j, 0);
  }

  /** One InstancedMesh group: all individuals of one species, across every cell that draws it individually. */
  function nearGroups(o) {
    const by = new Map();
    for (const p of o.near || []) {
      const sid = p.speciesId, gk = p.kind + '|' + sid;
      let g = by.get(gk);
      if (!g) by.set(gk, g = { kind: p.kind, sid: sid, sp: p.species, items: [] });
      const pos = placementPos(o.PL, o.S, o.P, p.k, p.x, p.z, o.radius);
      g.items.push({ k: p.k, x: pos.x, y: pos.y, z: pos.z, yaw: p.rot || 0, scale: p.scale || 1, phase: p.phase || 0 });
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
        const pos = placementPos(o.PL, o.S, o.P, s.k, s.x + Math.cos(a) * rr * ((o.S && o.S.SIZE) || SIZE),
          s.z + Math.sin(a) * rr * ((o.S && o.S.SIZE) || SIZE), o.radius);
        const scale = (residual ? 0.8 : 1) * (0.8 + 0.16 * reps) * (0.9 + 0.2 * (o.S.hash ? o.S.hash(seed, s.k * 13 + r) : 0.5));
        g.items.push({ k: s.k, x: pos.x, y: pos.y, z: pos.z, yaw: a * 1.7, scale: scale, phase: a });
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
      const pos = placementPos(o.PL, o.S, o.P, d.k, d.x, d.z, o.radius);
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
  function build(o) {
    const near = nearGroups(o), stands = standGroups(o), distant = distantGroups(o);
    const items = near.reduce((a, g) => a + g.items.length, 0);
    const standItems = stands.reduce((a, g) => a + g.items.length, 0);
    let plant = 0, fungi = 0, residualPopulation = 0;
    for (const g of stands) { if (g.kind === 'plant') plant += g.represented; else fungi += g.represented; residualPopulation += g.residual; }
    for (const g of near) { if (g.kind === 'plant') plant += g.items.length; else fungi += g.items.length; }
    for (const d of distant) { if (d.kind === 'plant') plant += d.count; else fungi += d.count; }
    const representedPositive = plant + fungi;
    const counters = o.counters || {};
    const authoritative = counters.authoritative || { plant: 0, fungi: 0 };
    const authoritativeTotal = (authoritative.plant || 0) + (authoritative.fungi || 0);
    return {
      near: near, stands: stands, distant: distant,
      counts: {
        nearItems: items, standItems: standItems, distantCards: distant.length,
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
      const pos = PL.pointAtCell(o.S, o.P, c.i, c.j, 0);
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
        pos: [p.x, p.y, p.z], yaw: a.th || 0, wet: wet, thrust: thrust, turn: turn,
        gait: gait, behaviour: wet && swimmer ? 'Swimming' : thrust > 0.55 ? 'Moving' : 'Standing'
      });
      out.drawn++;
    }
    return out;
  }

  const api = {
    SIZE, WINDOW_CELLS, CROP, speciesId, cellLocal, placementPos, build,
    specFor, clearSpecs, patchToCell, animalInstances
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePop3D = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
