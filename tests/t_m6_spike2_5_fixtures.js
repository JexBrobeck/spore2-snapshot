/* Revision 7 Task 1 — fixture selection, including a winner that changes during enumeration. */
'use strict';
const F = require('../spike2/fixtures.js');
let passed = 0, failed = 0;
const check = (n, ok, d) => { console.log((ok ? 'ok   ' : 'FAIL ') + n + (d ? '  [' + d + ']' : '')); ok ? passed++ : failed++; };

const cells = [
  { cell: 1, scores: { forest: 0.2, grass: 0.1, fungus: -1, mixed: -1, zero: -1 } },
  { cell: 2, scores: { forest: 0.9, grass: -1, fungus: -1, mixed: -1, zero: -1 } },
  { cell: 3, scores: { forest: 0.1, grass: 0.8, fungus: -1, mixed: -1, zero: -1 } },
  { cell: 4, scores: { forest: -1, grass: -1, fungus: 0.7, mixed: -1, zero: -1 } },
  { cell: 5, scores: { forest: -1, grass: -1, fungus: -1, mixed: -1, zero: 1 } },
  { cell: 6, scores: { forest: -1, grass: -1, fungus: -1, mixed: -1, zero: -1 }, eco: { woody: 0.5, fungal: 0.4 } }
];
const r = F.selectFixtures(cells);
check('wooded winner is the best score, not the first seen', r.forest.cell === 2, 'cell=' + r.forest.cell);
check('open winner is distinct', r.grass.cell === 3);
check('fungal winner is distinct', r.fungus.cell === 4);
check('zero-cover winner is distinct', r.zero.cell === 5);
check('mixed is unavailable when no cell passes the criteria', r.mixed === null && r.unavailable.indexOf('mixed') > -1, r.mixedReason);

const withMixed = cells.map(c => c.cell === 7
  ? { cell: 7, scores: { forest: -1, grass: -1, fungus: -1, mixed: -1, zero: -1 }, scores2: {} }
  : c);
withMixed.push({ cell: 8, scores: { forest: 0.3, grass: -1, fungus: -1, mixed: -1, zero: -1, woody: 0.6, fungal: 0.5 } });
const sel = F.selectFixtures(withMixed.map(c => c.cell === 8
  ? { cell: 8, scores: { forest: 0.3, grass: -1, fungus: -1, mixed: 0.5, zero: -1, woody: 0.6, fungal: 0.5 } }
  : c));
check('mixed candidate is chosen when criteria are met on another cell', sel.mixed && sel.mixed.cell === 8, 'mixed=' + (sel.mixed && sel.mixed.cell));
const dup = F.selectFixtures([
  { cell: 9, scores: { forest: 0.9, grass: -1, fungus: -1, mixed: 0.9, zero: -1, woody: 0.8, fungal: 0.8 } },
  { cell: 10, scores: { forest: 0.5, grass: -1, fungus: -1, mixed: 0.6, zero: -1, woody: 0.5, fungal: 0.4 } }
]);
check('mixed never reuses the finalised wooded cell', dup.forest.cell === 9 && dup.mixed.cell === 10);

/* winner changes during enumeration: a late candidate overtakes an earlier leader */
const order = [
  { cell: 11, scores: { forest: 0.95, grass: -1, fungus: -1, mixed: -1, zero: -1 } },
  { cell: 12, scores: { forest: 0.1, grass: 0.9, fungus: -1, mixed: -1, zero: -1 } },
  { cell: 13, scores: { forest: 0.99, grass: -1, fungus: -1, mixed: -1, zero: -1, woody: 0.9, fungal: 0.9 } }
];
const late = F.selectFixtures(order);
check('a winner that changes during enumeration is finalised correctly', late.forest.cell === 13, 'cell=' + late.forest.cell);
const excl = F.selectFixtures(order.concat([
  { cell: 11, scores: { forest: 0.95, grass: -1, fungus: -1, mixed: 0.8, zero: -1, woody: 0.7, fungal: 0.7 } }
]));
check('mixed exclusion uses the finalised wooded winner, not the earlier leader',
  excl.forest.cell === 13 && excl.mixed && excl.mixed.cell === 11, 'mixed=' + (excl.mixed && excl.mixed.cell));
console.log('\ndone: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
