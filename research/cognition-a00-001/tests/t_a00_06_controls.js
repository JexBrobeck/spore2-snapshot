/* A00-06 — numerical controls.
 * Each plant is an actually altered implementation, run against the production oracle on the same
 * battery. A plant must produce at least one detectable mismatch; the unaltered evaluator must
 * produce none, or the harness itself is broken.
 */
'use strict';
const { makeRun, finish, outPath, need, fail } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind } = require('../lib/registry');
const { offsets } = require('../lib/layout');
const { makeOracles } = require('../lib/oracle');
const battery = require('../lib/battery');

const { state, group, plant } = makeRun('A00-06');
const oracles = makeOracles();
const kind = getKind('B0-8');
const o = offsets(kind.H);

function cases(n) {
  const list = [];
  for (let k = 0; k < n; k++) {
    const c = battery.makeCase(6, 'f64', k, kind.parameterCount);
    list.push({ w: Float64Array.from(c.w), values: Float64Array.from(c.values) });
  }
  return list;
}

/** Count exact-pair mismatches between an altered implementation and the production oracle. */
function mismatches(fn, list) {
  let n = 0;
  for (const c of list) {
    const prod = oracles.run(c.w, c.values, 6).brainRun;
    const got = fn(c.w, c.values);
    if (!Object.is(got[0], prod[0]) || !Object.is(got[1], prod[1])) n++;
  }
  return n;
}

const list = cases(50);
const integrity = new Float64Array(kind.H).fill(1);

group('A00-06 unaltered implementation', sub => {
  sub('the real evaluator matches the oracle on all 50 cases', () => {
    const n = mismatches((w, v) => evaluate('B0-8', w, null, v, { A: 6, integrity }).outputs, list);
    need(n === 0, 'COG-A00-PLANT', 'the unaltered evaluator reported ' + n + ' mismatches');
  });
});

group('A00-06 altered implementations', sub => {
  sub('opposite-sign inputs are present in the sample', () => {
    let found = false;
    for (const c of list) if (c.values[0] > 0 && c.values[1] < 0) found = true;
    need(found, 'COG-A00-PLANT', 'no opposite-sign case in the sample');
  });
});

function altered(kindOf) {
  return (w, values) => {
    /* a small separate implementation, altered on purpose */
    const p = Float64Array.from(w);
    if (kindOf === 'scale') for (let h = 0; h < 8; h++) p[o.BH + h] *= 1 + 2 ** -52;
    if (kindOf === 'bias') p[o.BO] += 2 ** -52;
    const hidden = new Float64Array(8);
    for (let h = 0; h < 6; h++) {
      let x = p[o.BH + h];
      if (kindOf === 'order') {
        for (let i = 13; i >= 0; i--) x += p[h * 14 + i] * values[i];
      } else {
        for (let i = 0; i < 14; i++) x += p[h * 14 + i] * values[i];
      }
      hidden[h] = Math.tanh(x);
    }
    let turn = p[o.BO], thrust = p[o.BO2];
    for (let h = 0; h < 8; h++) {
      turn += p[o.HO + h] * hidden[h];
      thrust += p[o.HO + 8 + h] * hidden[h];
    }
    return [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];
  };
}

for (const [label, code, kindOf] of [['scale', 'COG-A00-NUM', 'scale'], ['bias', 'COG-A00-NUM', 'bias'], ['sum order', 'COG-A00-NUM', 'order']]) {
  plant('A00-06 plants', label, code, () => {
    const n = mismatches(altered(kindOf), list);
    if (n > 0) throw Object.assign(new Error(code + ': ' + label + ' plant detected in ' + n + ' of 50 cases'), { code });
  });
}

plant('A00-06 plants', 'a plant that changes nothing', 'COG-A00-PLANT', () => {
  const n = mismatches(altered('none'), list);
  if (n === 0) throw Object.assign(new Error('COG-A00-PLANT: an unaltered plant passed its test'), { code: 'COG-A00-PLANT' });
});

finish(state, outPath('a00-06.json'));
