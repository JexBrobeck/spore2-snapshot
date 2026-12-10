/* A00-01 — legacy numerical oracle.
 * 4 prefixes x 2 precisions x 250 cases, compared with Object.is against each extracted production
 * function; plus 48-step H=8 B1 state and output sequences against frozen R1c.
 */
'use strict';
const crypto = require('crypto');
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind } = require('../lib/registry');
const { counts, offsets } = require('../lib/layout');
const { makeOracles } = require('../lib/oracle');
const battery = require('../lib/battery');
const { loadAltered } = require('./plant-source');
const EVALUATOR = require.resolve('../lib/evaluator');
const fs = require('fs');
const path = require('path');

const { state, group } = makeRun('A00-01');
const oracles = makeOracles();
const kindsRun = ['brainRun', 'think', 'forward'];
let comparisons = 0;
const cells = [];

function pushHash(h, values) {
  const b = Buffer.alloc(values.length * 8);
  values.forEach((v, i) => b.writeDoubleBE(v, i * 8));
  h.update(b);
}

group('A00-01 three-path equivalence', sub => {
  for (const nh of [3, 4, 6, 8]) {
    for (const precision of ['f32', 'f64']) {
      const kind = getKind('B0-8');
      const integrity = new Float64Array(kind.H).fill(1);
      const cell = {
        nh, precision, cases: 0,
        exact: { brainRun: 0, think: 0, forward: 0 },
        mismatches: 0, firstDiff: null,
        maxDiff: { brainRun: 0, think: 0, forward: 0 },
        hash: crypto.createHash('sha256')
      };
      sub('cell ' + nh + '/' + precision + ': 250 cases', () => {
        for (let k = 0; k < battery.CASES; k++) {
          const c = battery.makeCase(nh, precision, k, kind.parameterCount);
          const w = battery.typed(c.w, precision);
          const values = Float64Array.from(c.values);
          const ours = evaluate('B0-8', w, null, values, { A: nh, integrity, precision }).outputs;
          const prod = oracles.run(w, values, nh);
          cell.cases++;
          for (const fn of kindsRun) {
            comparisons++;
            const p = prod[fn];
            const same = Object.is(ours[0], p[0]) && Object.is(ours[1], p[1]);
            if (same) cell.exact[fn]++;
            else {
              cell.mismatches++;
              if (!cell.firstDiff) {
                cell.firstDiff = { case: k, category: c.category, fn, ours: ours.slice(), prod: p.slice() };
              }
            }
            const d = Math.max(Math.abs(ours[0] - p[0]), Math.abs(ours[1] - p[1]));
            if (d > cell.maxDiff[fn]) cell.maxDiff[fn] = d;
          }
          pushHash(cell.hash, ours);
        }
        need(cell.cases === 250, 'COG-A00-LEN', 'case count ' + cell.cases);
        for (const fn of kindsRun) {
          need(cell.exact[fn] === 250, 'COG-A00-NUM', nh + '/' + precision + ' ' + fn + ' exact ' + cell.exact[fn] + '/250');
        }
        cell.hash = cell.hash.digest('hex');
      });
      cells.push(cell);
    }
  }
  sub('every cell matches the frozen battery hash', () => {
    const frozen = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'battery-hashes.json'), 'utf8'));
    for (const nh of [3, 4, 6, 8]) for (const precision of ['f32', 'f64']) {
      need(frozen.cells[nh + '/' + precision] === battery.cellHash(nh, precision, 138), 'COG-A00-LEN', 'battery ' + nh + '/' + precision + ' changed');
    }
  });
  sub('6,000 output-pair comparisons recorded; scalar comparisons are reported separately', () => {
    need(comparisons === 6000, 'COG-A00-LEN', 'output-pair comparisons ' + comparisons);
    metric(state, 'outputPairComparisons', comparisons);
    metric(state, 'scalarComparisons', comparisons * 2);
  });
});

group('A00-01 signed-zero discrimination', sub => {
  const kind = getKind('B0-8');
  const o = offsets(kind.H);
  const fullMask = () => new Float64Array(kind.H).fill(1);
  /** One constructed case: the turn is exactly -0 in the candidate and in all three paths. */
  const negativeZeroCase = () => {
    const p = new Float64Array(kind.parameterCount);
    p[o.BO] = -0;
    for (let h = 0; h < kind.H; h++) p[o.HO + h] = -0;
    return { params: p, values: new Float64Array(14) };
  };
  sub('the constructed case yields -0 in the candidate and in all three production paths', () => {
    const c = negativeZeroCase();
    const ours = evaluate('B0-8', c.params, null, c.values, { A: 8, integrity: fullMask() }).outputs;
    const prod = oracles.run(c.params, c.values, 8);
    need(Object.is(ours[0], -0), 'COG-A00-NUM', 'candidate turn is ' + String(ours[0]));
    need(!Object.is(ours[0], 0), 'COG-A00-NUM', 'precondition: Object.is cannot separate the zeros');
    for (const fn of kindsRun) {
      need(Object.is(prod[fn][0], -0), 'COG-A00-NUM', fn + ' turn is ' + String(prod[fn][0]));
      need(Object.is(prod[fn][0], ours[0]), 'COG-A00-NUM', fn + ' turn differs from the candidate');
      need(Object.is(prod[fn][1], 0.5), 'COG-A00-NUM', fn + ' thrust is ' + String(prod[fn][1]));
    }
    metric(state, 'signedZeroCases', 1);
    metric(state, 'signedZeroPaths', kindsRun.length);
  });
  sub('a zero-sign collapse is rejected under Object.is with zero absolute difference', () => {
    const c = negativeZeroCase();
    const exact = evaluate('B0-8', c.params, null, c.values, { A: 8, integrity: fullMask() }).outputs;
    const collapsed = loadAltered(EVALUATOR, [
      { before: 'const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];', after: 'const outputs = [Math.tanh(turn) || 0, 1 / (1 + Math.exp(-thrust))];' }
    ]);
    const got = collapsed.exports.evaluate('B0-8', c.params, null, c.values, { A: 8, integrity: fullMask() }).outputs;
    need(Math.abs(got[0] - exact[0]) === 0, 'COG-A00-NUM', 'the collapse changed the absolute difference');
    need(!Object.is(got[0], exact[0]), 'COG-A00-NUM', 'the collapse was not distinguished by Object.is');
    const prod = oracles.run(c.params, c.values, 8);
    for (const fn of kindsRun) {
      need(Object.is(prod[fn][0], -0), 'COG-A00-NUM', fn + ' precondition');
      need(!Object.is(got[0], prod[fn][0]), 'COG-A00-NUM', fn + ' accepted the collapsed zero');
    }
    state.defects = state.defects || [];
    state.defects.push({ label: 'zero-sign collapse', edits: collapsed.edits, sourceSha256: collapsed.sourceSha256, absoluteDifference: Math.abs(got[0] - exact[0]) });
    metric(state, 'signedZeroMutations', 1);
  });
});

group('A00-01 reused buffers and constructed zero', sub => {
  const kind = getKind('B0-8');
  const integrity = new Float64Array(kind.H).fill(1);
  const w = battery.typed(battery.makeCase(3, 'f32', 0, kind.parameterCount).w, 'f32');
  const v1 = Float64Array.from(battery.makeCase(3, 'f32', 1, kind.parameterCount).values);
  const v2 = Float64Array.from(battery.makeCase(8, 'f32', 2, kind.parameterCount).values);
  sub('an interleaved call at another width disturbs none of the three production paths', () => {
    const first = oracles.run(w, v1, 3);
    oracles.run(w, v2, 8);
    const again = oracles.run(w, v1, 3);
    for (const fn of kindsRun) {
      need(Object.is(first[fn][0], again[fn][0]) && Object.is(first[fn][1], again[fn][1]), 'COG-A00-NUM', fn + ' changed after an interleaved call');
    }
  });
  sub('the evaluator still agrees with all three paths after the interleave', () => {
    const ours = evaluate('B0-8', w, null, v1, { A: 3, integrity, precision: 'f32' }).outputs;
    const again = oracles.run(w, v1, 3);
    for (const fn of kindsRun) need(Object.is(ours[0], again[fn][0]) && Object.is(ours[1], again[fn][1]), 'COG-A00-NUM', fn + ' differs after an interleaved call');
  });
  sub('a constructed -0 output is discriminated from +0 by Object.is', () => {
    const p = new Float64Array(kind.parameterCount);
    const o = offsets(kind.H);
    p[o.BO] = -0;
    p[o.BO2] = 0.1;
    for (let h = 0; h < kind.H; h++) { p[o.HO + h] = -0; p[o.HO + kind.H + h] = 0; }
    const r = evaluate('B0-8', p, null, new Float64Array(14), { A: 3, integrity });
    need(Object.is(r.outputs[0], -0), 'COG-A00-NUM', 'turn is not -0: ' + String(r.outputs[0]));
    need(!Object.is(r.outputs[0], 0), 'COG-A00-NUM', 'Object.is treats -0 and +0 as equal');
    need(Math.abs(r.outputs[0] - 0) === 0, 'COG-A00-NUM', 'the absolute difference is not zero');
  });
});

group('A00-01 frozen R1c B1 sequences', sub => {
  const b1 = require('../../cognition-001/lib/brain-b1');
  const kind = getKind('B1-8');
  for (let seed = 1; seed <= 3; seed++) {
    sub('48 steps, seed ' + seed, () => {
      let s = (seed * 2654435761) >>> 0;
      const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
      const p = new Float64Array(kind.parameterCount);
      for (let i = 0; i < p.length; i++) p[i] = rnd() * 2 - 1;
      const mask = Float64Array.from([1, 1, 0.5, 1, 0, 1, 1, 1]);
      let r1 = b1.freshState();
      let ours = { h: new Float64Array(kind.H), t: 0 };
      for (let step = 0; step < 48; step++) {
        const values = new Float64Array(14);
        for (let i = 0; i < 14; i++) values[i] = rnd() * 2 - 1;
        const a = b1.evaluate(p, r1, values, { nh: 8, mask });
        const b = evaluate('B1-8', p, ours, values, { A: 8, integrity: mask });
        need(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]), 'COG-A00-NUM', 'seed ' + seed + ' step ' + step + ' output');
        for (let h = 0; h < kind.H; h++) {
          need(Object.is(a.state.h[h], b.state.h[h]), 'COG-A00-NUM', 'seed ' + seed + ' step ' + step + ' h' + h);
        }
        need(a.state.t === b.state.t, 'COG-A00-COUNTER', 'seed ' + seed + ' step ' + step + ' t');
        r1 = a.state;
        ours = b.state;
      }
    });
  }
});

group('A00-01 comparator sensitivity', sub => {
  sub('a one-ulp bias change is detected, so a green run means something', () => {
    const kind = getKind('B0-8');
    const p = new Float64Array(kind.parameterCount);
    const o = offsets(kind.H);
    p[o.BH] = 0.5;
    p[o.HO] = 1;
    const integrity = new Float64Array(kind.H).fill(1);
    const values = new Float64Array(14);
    const base = evaluate('B0-8', p, null, values, { A: 8, integrity }).outputs;
    const altered = Float64Array.from(p);
    altered[o.BH] = 0.5 + 2 ** -52;
    const after = evaluate('B0-8', altered, null, values, { A: 8, integrity }).outputs;
    need(!Object.is(base[0], after[0]), 'COG-A00-NUM', 'one-ulp change was not detected');
  });
});

const out = finish(state, outPath('a00-01.json'));
require('fs').writeFileSync(outPath('a00-01-cells.json'), JSON.stringify({ digests: oracles.digests, files: oracles.files, comparisons, cells }, null, 2) + '\n');
