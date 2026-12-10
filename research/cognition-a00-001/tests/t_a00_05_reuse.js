/* A00-05 — reused instance.
 * A = 8 -> 3 -> 6 -> 4 -> 8 with an actual evaluation at every transition, compared with an
 * independent expected-state reference. After a shrink, the inactive slots of the next state are
 * zero, so a later growth begins with no retained history for those nodes (ruling G1).
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./lib');
const { evaluate } = require('../lib/evaluator');
const { getKind } = require('../lib/registry');
const { offsets } = require('../lib/layout');
const plants = require('../lib/plants');

const { state, group, plant } = makeRun('A00-05');
const kind = getKind('B1-8');
const o = offsets(kind.H);
const H = kind.H;

/** Independent reference: written from SPEC §3 as plain loops over arrays, no shared helpers. */
function refStep(p, prev, vals, A, integ) {
  const next = [];
  for (let h = 0; h < H; h++) next.push(0);
  for (let h = 0; h < A; h++) {
    let acc = p[o.BH + h];
    for (let i = 0; i < 14; i++) acc += p[h * 14 + i] * vals[i];
    for (let j = 0; j < A; j++) {
      const allowed = j < A && integ[j] !== 0;
      const pv = allowed ? prev[j] : 0;
      acc += p[o.REC + h * H + j] * pv;
    }
    const a = Math.tanh(acc);
    next[h] = integ[h] === 0 ? 0 : a * integ[h];
  }
  let turn = p[o.BO];
  let thrust = p[o.BO2];
  for (let h = 0; h < H; h++) {
    turn += p[o.HO + h] * next[h];
    thrust += p[o.HO + H + h] * next[h];
  }
  return { h: next, outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))] };
}

function params(seed) {
  let s = (seed * 2654435761) >>> 0;
  const p = new Float64Array(kind.parameterCount);
  for (let i = 0; i < p.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    p[i] = (s / 4294967296) * 2 - 1;
  }
  return p;
}

function values(seed) {
  let s = (seed * 40503 + 7) >>> 0;
  const v = new Float64Array(14);
  for (let i = 0; i < 14; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    v[i] = (s / 4294967296) * 2 - 1;
  }
  return v;
}

function assertOwnership(a, b) {
  if (a.state.h === b.state.h) fail('COG-A00-ALIAS', 'two results share one state array');
  for (let h = 0; h < a.state.h.length; h++) {
    if (Object.is(a.state.h, b.state.h)) fail('COG-A00-ALIAS', 'row aliased');
  }
  return true;
}

group('A00-05 width transitions', sub => {
  sub('8 to 3 to 6 to 4 to 8 with an evaluation at each transition', () => {
    const p = params(3);
    const integ = new Float64Array(H).fill(1);
    let st = { h: new Float64Array(H), t: 0 };
    for (const A of [8, 3, 6, 4, 8]) {
      const vals = values(A);
      const ref = refStep(p, st.h, vals, A, integ);
      const got = evaluate('B1-8', p, st, vals, { A, integrity: integ });
      for (let h = 0; h < H; h++) need(Object.is(ref.h[h], got.state.h[h]), 'COG-A00-INACTIVE', 'A=' + A + ' slot ' + h + ': ' + got.state.h[h] + ' vs ' + ref.h[h]);
      need(Object.is(ref.outputs[0], got.outputs[0]) && Object.is(ref.outputs[1], got.outputs[1]), 'COG-A00-NUM', 'A=' + A + ' outputs');
      st = got.state;
    }
  });
  sub('after a shrink, later growth reads zero history for the previously inactive nodes', () => {
    const p = params(4);
    const integ = new Float64Array(H).fill(1);
    let st = { h: Float64Array.from([0.9, -0.8, 0.7, 0.6, -0.5, 0.4, -0.3, 0.2]), t: 0 };
    st = evaluate('B1-8', p, st, values(1), { A: 3, integrity: integ }).state;
    const shrunk = Array.from(st.h);
    for (let h = 3; h < H; h++) need(Object.is(shrunk[h], 0), 'COG-A00-INACTIVE', 'slot ' + h + ' survived the shrink as ' + shrunk[h]);
    const grown = evaluate('B1-8', p, st, values(2), { A: 6, integrity: integ }).state;
    for (let h = 3; h < 6; h++) {
      need(Object.is(st.h[h], 0), 'COG-A00-INACTIVE', 'precondition slot ' + h);
      need(Number.isFinite(grown.h[h]), 'COG-A00-NUM', 'grown slot ' + h);
    }
  });
  sub('scrambled inactive state has no effect on the active nodes', () => {
    const p = params(5);
    const integ = new Float64Array(H).fill(1);
    const clean = evaluate('B1-8', p, { h: new Float64Array(H), t: 0 }, values(3), { A: 3, integrity: integ });
    const dirty = evaluate('B1-8', p, { h: Float64Array.from([0, 0, 0, 0.9, -0.9, 0.5, 0.5, 0.5]), t: 0 }, values(3), { A: 3, integrity: integ });
    for (let h = 0; h < 3; h++) need(Object.is(clean.state.h[h], dirty.state.h[h]), 'COG-A00-INACTIVE', 'slot ' + h + ' depends on inactive state');
    for (let h = 3; h < H; h++) need(Object.is(dirty.state.h[h], 0), 'COG-A00-INACTIVE', 'inactive slot ' + h + ' not zeroed');
  });
  sub('a fresh and a reused instance with the same prescribed state agree exactly', () => {
    const p = params(6);
    const integ = new Float64Array(H).fill(1);
    const prescribed = { h: Float64Array.from([0.1, -0.2, 0.3, -0.4, 0.5, -0.6, 0.7, -0.8]), t: 12 };
    const vals = values(4);
    const first = evaluate('B1-8', p, prescribed, vals, { A: 8, integrity: integ });
    /* the reused instance is exercised at other widths first, then given the same prescribed state */
    evaluate('B1-8', p, prescribed, vals, { A: 3, integrity: integ });
    evaluate('B1-8', p, prescribed, vals, { A: 6, integrity: integ });
    const again = evaluate('B1-8', p, prescribed, vals, { A: 8, integrity: integ });
    for (let h = 0; h < H; h++) need(Object.is(first.state.h[h], again.state.h[h]), 'COG-A00-ALIAS', 'slot ' + h);
    need(Object.is(first.outputs[0], again.outputs[0]), 'COG-A00-ALIAS', 'output');
    need(first.state.t === again.state.t, 'COG-A00-COUNTER', 'counter');
  });
  sub('two results own independent state arrays', () => {
    const p = params(11);
    const integ = new Float64Array(H).fill(1);
    const a = evaluate('B1-8', p, { h: new Float64Array(H), t: 0 }, values(10), { A: 8, integrity: integ });
    const b = evaluate('B1-8', p, { h: new Float64Array(H), t: 0 }, values(11), { A: 8, integrity: integ });
    assertOwnership(a, b);
  });
  sub('the prescribed state is not modified by a step', () => {
    const p = params(7);
    const integ = new Float64Array(H).fill(1);
    const st = { h: Float64Array.from([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]), t: 0 };
    const before = Array.from(st.h);
    evaluate('B1-8', p, st, values(5), { A: 8, integrity: integ });
    for (let h = 0; h < H; h++) need(Object.is(before[h], st.h[h]), 'COG-A00-ALIAS', 'state ' + h + ' was modified');
  });
});

group('A00-05 plant detection', sub => {
  const cases = [
    ['stale inactive influence', 'inactiveLeak', [{ seed: 8, A: 3, h: [0, 0, 0, 0.9, -0.9, 0.5, 0.5, 0.5], t: 0 }], 'COG-A00-INACTIVE'],
    ['shrink/grow resurrection', 'retainInactive', [{ seed: 46, A: 3, h: [0.75, 0.5, -0.25, 0.125, -0.5, 0.25, 0, 0], t: 0 }], 'COG-A00-INACTIVE'],
    ['shared state alias', 'alias', [{ seed: 9, A: 8, h: new Array(H).fill(0), t: 0 }], 'COG-A00-ALIAS']
  ];
  for (const [label, name, specs, code] of cases) {
    sub(label + ' is detected by the shared predicate', () => {
      const frames = specs.map(f => plants.frame({ seed: f.seed, A: f.A, state: { h: f.h, t: f.t }, integrity: f.integrity || new Array(H).fill(1) }));
      const v = plants.compareRun(name, frames);
      need(v.mismatches > 0, code, 'the predicate did not detect ' + label);
      metric(state, 'implementationPlants');
    });
  }
  sub('an unchanged variant passes the predicate, so plant credit needs a real defect', () => {
    const v = plants.compareRun('noop', plants.frames());
    need(v.mismatches === 0, 'COG-A00-NUM', 'the no-op variant differed on ' + v.mismatches + ' frames');
    need(v.firstMismatch === null, 'COG-A00-PLANT', 'the no-op variant produced a mismatch record');
  });
});

finish(state, outPath('a00-05.json'));
