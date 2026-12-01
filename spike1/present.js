/* spike1/present.js — VISUAL-008 M6 Spike 1: three levels of biological presentation, and a guard against popping.
 *
 * Spike 0 drew every plant of every resident chunk as an individual instance, which is honest for a prototype and
 * hopeless for a forest: the budget work shows thousands of candidates in a ring. Spike 1 experiments with three levels:
 *
 *   near          an individual instance per plant/fungus: the species' own geometry in production, its descriptor and
 *                 placement here (species id, position, rotation, scale, height);
 *   intermediate  one entry per (cell, kind, species): a stand with a count and a deterministic centre — simplified but
 *                 still recognisably *that species in that place*;
 *   distant       one impostor per (cell, kind): the cell's dominant species and its population, so a distant forest
 *                 keeps the character of the ecosystem it is without drawing every stem.
 *
 * Two properties matter more than the counts:
 *
 *   - **identity and placement do not depend on the level, or on the budget.** A stand's centre is the mean of the
 *     *authoritative* placements for that cell and species, computed from the cell's candidates, not from whichever
 *     subset the resident cap retained. Raising the cap adds instances inside an unchanged stand; walking closer splits
 *     a stand into its individuals in the same place; and no level moves anything.
 *   - **a cap must not make the distance disappear.** Levels are decided over *generated* content, not over retained
 *     instances: a cell beyond the individual budget is drawn as a stand or an impostor with its true population, so a
 *     small cap thins the near ground instead of deleting the forest on the horizon. `droppedByBudget` counts the
 *     candidates that had no individual geometry because of the cap — the cost is reported, not hidden.
 *   - **level changes do not pop.** A stand that leaves a near threshold keeps its level until it is `POP_MARGIN`
 *     beyond it, so a camera hovering on a boundary cannot flicker between representations.
 */
(function (root) {
  'use strict';

  /** Distances are in scene units (one cell = one unit in this prototype, as in Spike 0). */
  const NEAR_MAX = 6;
  const MID_MAX = 18;
  const POP_MARGIN = 0.25;

  function naturalLevel(dist) {
    return dist <= NEAR_MAX ? 0 : dist <= MID_MAX ? 1 : 2;
  }
  /** Sticky level: refine immediately, coarsen only beyond the margin. */
  function levelFor(dist, previous) {
    const nat = naturalLevel(dist);
    if (previous === undefined || previous === null) return nat;
    if (nat < previous) return nat;
    const keepUntil = previous === 0 ? NEAR_MAX * (1 + POP_MARGIN) : previous === 1 ? MID_MAX * (1 + POP_MARGIN) : Infinity;
    return dist > keepUntil ? nat : previous;
  }

  function mean2(list) {
    let x = 0, z = 0;
    for (const e of list) { x += e.item.x; z += e.item.z; }
    return list.length ? { x: x / list.length, z: z / list.length } : { x: 0, z: 0 };
  }
  function speciesId(sp) {
    if (!sp) return 'unknown';
    return sp.id === undefined ? String(sp.name || 'unknown') : sp.id;
  }

  /**
   * Build the presentation for the generated cells the caller has.
   *   cells      [{ k, plants, fungi, dist }] — every generated cell and the distance it is seen from
   *   retained   [{ kind, k, index, dist, item }] from budget.applyCap: which instances may be drawn individually
   *   previous   optional Map standId -> level, for the pop guard
   */
  function build(opts) {
    const o = opts || {};
    const cells = o.cells || [], retained = o.retained || [], previous = o.previous || null;
    const nextLevels = new Map();
    const near = [], intermediate = [], distant = [];

    /* Every stand that exists in the generated content, with its population. */
    const stands = new Map();
    const cellDist = new Map();
    for (const c of cells) {
      cellDist.set(c.k, c.dist === undefined ? 0 : c.dist);
      const groups = [['plant', c.plants], ['fungi', c.fungi]];
      for (const [kind, list] of groups) {
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          const sid = speciesId(item.sp);
          const id = c.k + '|' + kind + '|' + sid;
          let s = stands.get(id);
          if (!s) stands.set(id, s = { id: id, k: c.k, kind: kind, speciesId: sid, sp: item.sp, items: [], kept: 0, seenFrom: 0 });
          s.items.push({ item: item, kind: kind, k: c.k, index: i });
          s.seenFrom = cellDist.get(c.k);
        }
      }
    }
    /* Mark which stands the resident cap allows to be drawn individually. */
    for (const e of retained) {
      const sid = speciesId(e.item.sp);
      const s = stands.get(e.k + '|' + e.kind + '|' + sid);
      if (s) s.kept++;
    }

    for (const stand of stands.values()) {
      const prev = previous ? previous.get(stand.id) : undefined;
      const level = levelFor(stand.seenFrom, prev);
      nextLevels.set(stand.id, level);
      const centre = mean2(stand.items);
      if (level === 0) {
        for (const e of stand.items) {
          if (!retained.some(r => r.k === e.k && r.kind === e.kind && r.index === e.index)) continue;
          near.push({
            standId: stand.id, k: stand.k, kind: stand.kind, speciesId: stand.speciesId, species: stand.sp,
            x: e.item.x, z: e.item.z, rot: e.item.rot, scale: e.item.scale, phase: e.item.phase, h: e.item.h, level: 0
          });
        }
      } else if (level === 1) {
        intermediate.push({
          standId: stand.id, k: stand.k, kind: stand.kind, speciesId: stand.speciesId, species: stand.sp,
          x: centre.x, z: centre.z, count: stand.items.length, kept: stand.kept, distance: stand.seenFrom, level: 1
        });
      }
    }
    /* Distant cells: one impostor per (cell, kind), the dominant species by population, so the apparent character of the
     * ecosystem survives at any resolution. */
    const farCells = new Map();
    for (const stand of stands.values()) {
      if (nextLevels.get(stand.id) !== 2) continue;
      const key = stand.k + '|' + stand.kind;
      let f = farCells.get(key);
      if (!f) farCells.set(key, f = { id: key, k: stand.k, kind: stand.kind, count: 0, bySpecies: new Map(), items: [], sp: null, kept: 0 });
      f.count += stand.items.length;
      f.kept += stand.kept;
      f.bySpecies.set(stand.speciesId, (f.bySpecies.get(stand.speciesId) || 0) + stand.items.length);
      f.items.push(...stand.items);
      if (!f.sp) f.sp = stand.sp;
    }
    for (const f of farCells.values()) {
      let top = null, topN = -1;
      for (const [sid, n] of f.bySpecies) if (n > topN) { topN = n; top = sid; }
      const centre = mean2(f.items);
      const stand = [...stands.values()].find(s => s.k === f.k && s.kind === f.kind && s.speciesId === top);
      nextLevels.set(f.id, 2);
      distant.push({
        standId: f.id, cellStandIds: [...f.bySpecies.keys()].map(sid => f.k + '|' + f.kind + '|' + sid),
        k: f.k, kind: f.kind, speciesId: top, species: stand ? stand.sp : f.sp,
        x: centre.x, z: centre.z, count: f.count, kept: f.kept, impostor: true, level: 2
      });
    }

    let candidates = 0;
    for (const c of cells) candidates += c.plants.length + c.fungi.length;
    const nearStands = new Set(near.map(e => e.standId));
    let droppedByBudget = 0;
    for (const stand of stands.values()) {
      if (nextLevels.get(stand.id) === 0 && nearStands.has(stand.id)) droppedByBudget += stand.items.length - stand.kept;
    }
    return {
      near: near, intermediate: intermediate, distant: distant, levels: nextLevels,
      counters: {
        individuals: near.length,
        stands: intermediate.length,
        impostors: distant.length,
        submitted: near.length + intermediate.length + distant.length,
        retained: retained.length,
        candidates: candidates,
        droppedByBudget: droppedByBudget,
        distinctSpecies: new Set([...stands.values()].map(s => s.speciesId)).size
      }
    };
  }

  const api = { NEAR_MAX, MID_MAX, POP_MARGIN, naturalLevel, levelFor, build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePresent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
