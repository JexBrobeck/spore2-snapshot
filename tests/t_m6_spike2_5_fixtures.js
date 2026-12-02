/* Fixture selection under the production candidate contract { cell, land, eco, scores }. */
'use strict';
const F = require('../spike2/fixtures.js');
let passed = 0, failed = 0;
const check = (n, ok, d) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  [' + d + ']' : '')); ok ? passed++ : failed++; };
const C = (cell, land, eco, scores) => ({ cell, land, eco, scores });
const S = (forest, grass, fungus, zero) => ({ forest, grass, fungus, mixed: -1, zero });

const base = [
  C(1, true, { total: 1.0, woody: 0.2, low: 0.5, fungal: 0.1 }, S(0.2, 0.1, -1, -1)),
  C(2, true, { total: 2.0, woody: 0.9, low: 0.1, fungal: 0.2 }, S(0.9, -1, -1, -1)),
  C(3, true, { total: 1.1, woody: 0.0, low: 0.8, fungal: 0.1 }, S(0.1, 0.8, -1, -1)),
  C(4, true, { total: 1.4, woody: 0.5, low: 0.1, fungal: 0.7 }, S(-1, -1, 0.7, -1)),
  C(5, true, { total: 0, woody: 0, low: 0, fungal: 0 }, S(-1, -1, -1, 1))
];
const plain = F.selectFixtures(base);
check('wooded winner is the best score, not the first seen', plain.forest.cell === 2, 'cell=' + plain.forest.cell);
check('open winner is distinct', plain.grass.cell === 3);
check('fungal winner is distinct', plain.fungus.cell === 4);
check('zero-cover winner is distinct', plain.zero.cell === 5);
check('mixed is unavailable when no unreserved land meets the criteria', plain.mixed === null && plain.unavailable.indexOf('mixed') > -1,
  plain.mixedReason);

/* Regression: valid mixed land habitat, read from recorded ecology. */
const validMixed = base.concat([C(6, true, { total: 2.2, woody: 0.55, low: 0.2, fungal: 0.45 }, S(-1, -1, -1, -1))]);
const vm = F.selectFixtures(validMixed);
check('valid mixed land habitat is selected from eco', vm.mixed && vm.mixed.cell === 6,
  'mixed=' + (vm.mixed && vm.mixed.cell) + ' woody=' + (vm.mixed && vm.mixed.eco.woody) + ' fungal=' + (vm.mixed && vm.mixed.eco.fungal));

/* Regression: ineligible non-land habitat is rejected even with qualifying cover. */
const water = base.concat([C(7, false, { total: 0.9, woody: 0.6, low: 0.2, fungal: 0.6 }, S(-1, -1, -1, -1))]);
const w = F.selectFixtures(water);
check('ineligible non-land habitat is rejected', w.mixed === null && /land/.test(w.mixedReason), w.mixedReason);

/* Regression: missing ecological composition. */
const noEco = base.concat([C(8, true, undefined, S(-1, -1, -1, -1))]);
const ne = F.selectFixtures(noEco);
check('candidate without ecological composition is not selected', ne.mixed === null && /ecological composition/.test(ne.mixedReason), ne.mixedReason);

/* Regression: finalised forest exclusion, including a winner that changes during enumeration. */
const order = [
  C(11, true, { total: 2, woody: 0.95, low: 0.1, fungal: 0.9 }, S(0.95, -1, -1, -1)),
  C(12, true, { total: 1.5, woody: 0.1, low: 0.9, fungal: 0.1 }, S(0.1, 0.9, -1, -1)),
  C(13, true, { total: 2.4, woody: 0.99, low: 0.05, fungal: 0.95 }, S(0.99, -1, -1, -1)),
  C(14, true, { total: 2.1, woody: 0.7, low: 0.2, fungal: 0.6 }, S(-1, -1, -1, -1))
];
const ex = F.selectFixtures(order);
check('mixed exclusion uses the finalised wooded winner, not the earlier leader',
  ex.forest.cell === 13 && ex.mixed && ex.mixed.cell === 11 && ex.mixed.cell !== ex.forest.cell,
  'forest=' + ex.forest.cell + ' mixed=' + (ex.mixed && ex.mixed.cell));

/* Regression: genuine absence of eligible mixed habitats. */
const absent = base.concat([C(15, true, { total: 0.8, woody: 0.15, low: 0.6, fungal: 0.15 }, S(-1, -1, -1, -1))]);
const ab = F.selectFixtures(absent);
check('genuine absence of eligible mixed habitat is reported, never a forest fallback',
  ab.mixed === null && ab.mixedReason === 'no eligible land meets the mixed cover criteria' && ab.forest.cell === 2, ab.mixedReason);

console.log('\ndone: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
