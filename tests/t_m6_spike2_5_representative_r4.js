/* Revision 4 — representative allocation contract (LIVE-R3-01, LIVE-R3-02). Independent arithmetic, no renderer. */
'use strict';
const R = require('../spike2/representative.js');
let failed = 0, passed = 0;
const check = (name, ok, detail) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail ? '  [' + detail + ']' : '')); if (ok) passed++; else failed++; };
const rep = (count, weights, key, extra) => R.localRepresentatives(Object.assign({ seed: 7, key: key || 'c1:2:L8:3:4', count: count, weights: weights }, extra || {}));

for (const pair of [['below one', [0.2, 0.3]], ['equal to one', [0.5, 0.5]], ['above one', [1.1, 0.9]]]) {
  const label = pair[0], w = pair[1], out = rep(100, w);
  check('allocation exactly fills and never exceeds the budget with cover ' + label, out.allocated === 100 && out.counts.reduce((a, b) => a + b, 0) === 100, 'allocated=' + out.allocated);
  check('relative shares preserved with cover ' + label, Math.abs(out.counts[1] - 100 * (w[1] / (w[0] + w[1]))) <= 1);
}
check('zero weights yield no representatives (never an even split)', rep(50, [0, 0]).representatives.length === 0);
check('empty weights yield no representatives', rep(50, []).representatives.length === 0);
const bad = rep(40, [NaN, -3, Infinity, 0.5]);
check('invalid weights are dropped and the valid one takes the budget', bad.allocated === 40 && bad.counts[3] === 40);
const a = rep(120, [0.4, 0.6], 'c5:6:L9:1:2');
check('same key reproduces identical positions', JSON.stringify(a.representatives) === JSON.stringify(rep(120, [0.4, 0.6], 'c5:6:L9:1:2').representatives));
const c = rep(120, [0.4, 0.6], 'c5:6:L9:1:3');
const sameU = a.representatives.filter((r, i) => c.representatives[i] && r.u === c.representatives[i].u).length;
check('different keys of equal length and first character differ', sameU < a.representatives.length * 0.1, sameU + ' shared u');
const lin = R.localRepresentatives({ seed: 7, key: 'c5:6:L9:1:2', count: 10, weights: [0.5, 0.5], lineage: [11, 12], model: [0, 0] });
check('lineage survives separately from render model', lin.representatives.every(r => (r.lineage === 11 || r.lineage === 12) && r.model === 0));
check('representatives are labelled presentation, not individuals', lin.representatives.every(r => r.presentation === true && r.representativeOnly === true));
const wet = R.localRepresentatives({ seed: 7, key: 'c5:6:L9:1:2', count: 30, weights: [1], wet: u => u < 0.5 });
check('habitat rejection is counted, not silently dropped', wet.habitatRejected > 0 && wet.materialized + wet.habitatRejected === wet.allocated);
check('total cover is reported separately from normalised composition', Math.abs(rep(10, [1.1, 0.9]).totalWeight - 2) < 1e-12);
console.log('\ndone: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
