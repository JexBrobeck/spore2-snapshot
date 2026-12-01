/* spike1/budget.js — VISUAL-008 M6 Spike 1: experimental resident content budgets.
 *
 * The directive is explicit that these are test configurations, not production limits: 500, 2,000, 5,000, 10,000 and
 * 20,000 resident biological instances, plants and fungi reported separately and as a combined total. This file applies
 * a cap in a way that is deterministic and explainable:
 *
 *   - ranking is by distance from the focus, then by cell, then by the placement's own index within its cell, so a cap
 *     keeps the nearest content and never reshuffles what it keeps between frames;
 *   - plants and fungi share one combined cap (that is what "resident instances" means), and each kind's share is
 *     reported separately so a cap that starves one kind is visible rather than hidden;
 *   - the counts distinguish candidates (what the authoritative records would place), retained (what fits the cap),
 *     visible (retained and inside the view), and submitted (what the presentation level actually draws);
 *   - bytes are an arithmetic estimate from the retained record layout, not a GPU measurement, and are labelled so.
 */
(function (root) {
  'use strict';

  /** Bytes one retained instance costs in the generator's own record. Arithmetic, not a GPU number. */
  const INSTANCE_BYTES = 48;

  function rankKey(e) {
    /* distance first; then cell; then the index within the cell; then kind, so the order is total and stable. */
    return [e.dist, e.k, e.index, e.kind === 'plant' ? 0 : 1];
  }
  function compare(a, b) {
    const ka = rankKey(a), kb = rankKey(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  }

  /**
   * Apply a resident cap to a list of candidate instances.
   * Each entry: { kind: 'plant'|'fungi', k, index, dist, item }.
   */
  function applyCap(candidates, cap) {
    const list = candidates.slice().sort(compare);
    const limit = cap === undefined || cap === null || cap < 0 ? list.length : cap | 0;
    const retained = list.slice(0, limit);
    const dropped = list.length - retained.length;
    let plants = 0, fungi = 0;
    for (const e of retained) { if (e.kind === 'plant') plants++; else fungi++; }
    return { retained: retained, dropped: dropped, plants: plants, fungi: fungi, total: retained.length };
  }

  /** A view filter that cannot touch the simulation: it selects from retained entries only. */
  function visibleOf(retained, opts) {
    const o = opts || {};
    const maxDist = o.maxDist === undefined ? Infinity : o.maxDist;
    const out = [];
    for (const e of retained) if (e.dist <= maxDist) out.push(e);
    return out;
  }

  /** The standard counter block the bench and the HUD both print, so their numbers mean the same thing. */
  function counters(o) {
    const s = o || {};
    const retained = s.retained || 0, visible = s.visible === undefined ? retained : s.visible, submitted = s.submitted || 0;
    return {
      candidates: s.candidates || 0,
      retained: retained,
      visible: visible,
      submitted: submitted,
      dropped: Math.max(0, (s.candidates || 0) - retained),
      retainedBytes: retained * INSTANCE_BYTES,
      retainedMB: Math.round((retained * INSTANCE_BYTES) / 1048576 * 1000) / 1000,
      plants: s.plants || 0, fungi: s.fungi || 0,
      generationMs: s.generationMs || 0,
      cellsBuilt: s.cellsBuilt || 0
    };
  }

  const api = { INSTANCE_BYTES, applyCap, visibleOf, counters, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeBudget = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
