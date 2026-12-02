/* spike2/fixtures.js — two-pass ecological fixture selection.
 *
 * Production candidate contract (identical in the browser and in the tests):
 *   { cell: number,                       // geographic cell identity
 *     land: boolean,                      // explicit land eligibility
 *     eco: { total, woody, low, fungal }, // recorded ecological composition
 *     scores: { forest, grass, fungus, mixed, zero } } // selection scores, -1 = ineligible
 *
 * Pass 1 finalises wooded, open, fungal and zero-cover candidates from the scores.
 * Pass 2 selects a mixed habitat from cells that are eligible land, whose recorded ecology meets the mixed
 * criteria, and that are not already reserved by a pass-1 fixture. If none qualifies the result is `null` with a
 * reason, never a silent fallback.
 */
(function (root) {
  'use strict';
  const CRITERIA = Object.freeze({ mixedFungalMin: 0.2, mixedWoodyMin: 0.2 });

  const num = v => typeof v === 'number' && isFinite(v);

  function best(candidates, key, exclude) {
    let win = null;
    for (const c of candidates) {
      if (exclude !== undefined && exclude.indexOf(c.cell) > -1) continue;
      const v = c.scores && c.scores[key];
      if (!num(v) || !(v > -1)) continue;                       // -1 means ineligible
      if (!win || v > win.scores[key]) win = c;
    }
    return win;
  }

  function selectFixtures(candidates, opts) {
    const criteria = Object.assign({}, CRITERIA, (opts && opts.criteria) || {});
    const forest = best(candidates, 'forest');
    const grass = best(candidates, 'grass');
    const fungus = best(candidates, 'fungus');
    const zero = best(candidates, 'zero');
    /* Pass 2 runs after pass 1 is final, so neither the exclusion nor the winner depends on enumeration order. */
    const reserved = [forest, grass, fungus, zero].filter(Boolean).map(c => c.cell);
    const considered = candidates.filter(c => c.cell !== undefined && reserved.indexOf(c.cell) === -1);
    const landCells = considered.filter(c => c.land === true);
    const hasEco = c => !!(c.eco && num(c.eco.fungal) && num(c.eco.woody));
    const withEco = landCells.filter(hasEco);
    const missingEco = landCells.length - withEco.length;
    const qualifying = withEco.filter(c => c.eco.fungal >= criteria.mixedFungalMin && c.eco.woody >= criteria.mixedWoodyMin);
    let mixed = null;
    for (const c of qualifying) {
      if (!mixed || Math.min(c.eco.fungal, c.eco.woody) > Math.min(mixed.eco.fungal, mixed.eco.woody)) mixed = c;
    }
    let mixedReason = null;
    if (!mixed) {
      if (!considered.length) mixedReason = 'no unreserved candidate cells';
      else if (!landCells.length) mixedReason = 'no eligible land among unreserved candidates';
      else if (!withEco.length) mixedReason = 'no candidate carries recorded ecological composition';
      else if (missingEco) mixedReason = 'a land candidate lacks recorded ecological composition';
      else if (!qualifying.length) mixedReason = 'no eligible land meets the mixed cover criteria';
      else mixedReason = 'none passed scoring';
    }
    const picked = { forest: forest, grass: grass, fungus: fungus, zero: zero, mixed: mixed };
    const unavailable = Object.keys(picked).filter(k => !picked[k]);
    return { forest: forest, grass: grass, fungus: fungus, zero: zero, mixed: mixed,
      mixedReason: mixedReason, unavailable: unavailable, criteria: criteria };
  }

  const api = { selectFixtures: selectFixtures, CRITERIA: CRITERIA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeFixtures = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
