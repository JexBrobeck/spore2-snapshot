/* spike2/fixtures.js — Revision 7, Task 1: two-pass ecological fixture selection.
 *
 * Pass 1 finalises wooded, open, fungal and zero-cover candidates from the recorded scores.
 * Pass 2 selects a mixed habitat only from cells that remain eligible, excluding the finalised wooded cell.
 * If no cell satisfies the mixed criteria the result is `null` with a reason, never a silent fallback.
 */
(function (root) {
  'use strict';
  const CRITERIA = Object.freeze({ mixedFungalMin: 0.2, mixedWoodyMin: 0.2 });

  function best(candidates, key, exclude) {
    let win = null;
    for (const c of candidates) {
      if (exclude !== undefined && c.cell === exclude) continue;
      const v = c.scores && c.scores[key];
      if (!(typeof v === 'number') || !(v > -1)) continue;      // -1 means ineligible
      if (!win || v > win.scores[key]) win = c;
    }
    return win;
  }

  /**
   * @param {Array<{cell:number, scores:object}>} candidates
   * @param {{criteria?:object}} opts
   */
  function selectFixtures(candidates, opts) {
    const criteria = Object.assign({}, CRITERIA, (opts && opts.criteria) || {});
    const forest = best(candidates, 'forest');
    const grass = best(candidates, 'grass');
    const fungus = best(candidates, 'fungus');
    const zero = best(candidates, 'zero');
    /* Pass 2 runs after the wooded cell is final, so the exclusion cannot depend on enumeration order. */
    const mixedScored = candidates.filter(c => {
      if (forest && c.cell === forest.cell) return false;
      const s = c.scores || {};
      return typeof s.fungal === 'number' && typeof s.woody === 'number' &&
        s.fungal >= criteria.mixedFungalMin && s.woody >= criteria.mixedWoodyMin;
    });
    let mixed = null, mixedReason = null;
    for (const c of mixedScored) {
      const v = Math.min(c.scores.fungal, c.scores.woody);
      if (!mixed || v > Math.min(mixed.scores.fungal, mixed.scores.woody)) mixed = c;
    }
    if (!mixed) mixedReason = mixedScored.length ? 'none passed scoring' : 'no eligible cell after excluding the wooded cell';
    const picked = { forest: forest, grass: grass, fungus: fungus, zero: zero, mixed: mixed };
    const unavailable = Object.keys(picked).filter(k => !picked[k]);
    return { forest: forest, grass: grass, fungus: fungus, zero: zero, mixed: mixed,
      mixedReason: mixedReason, unavailable: unavailable, criteria: criteria };
  }

  const api = { selectFixtures: selectFixtures, CRITERIA: CRITERIA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeFixtures = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
