'use strict';
/* A00-F04 — plant substitution.
 * For each candidate plant, supply a genuinely defective implementation and report whether the
 * plant's own acceptance predicate can fail. A plant that passes with a defective implementation is
 * not a discrimination test.
 *
 * Run from a scratch copy of the pinned tree:  node a00-plant-substitution.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.env.A00_ROOT || process.cwd();
const R = p => require(path.join(ROOT, 'research', 'cognition-a00-001', p));
const T = R('tests/lib.js');
const { getKind } = R('lib/registry.js');
const { offsets } = R('lib/layout.js');
const { evaluate } = R('lib/evaluator.js');
const obs = R('lib/observation.js');
const rng = R('lib/locus-rng.js');

const H = 8, o = offsets(H);
const INTACT = new Float64Array(H).fill(1);
const NONE = new Float64Array(14);
const INITIAL = Float64Array.from([0.75, 0.35, -0.6, 0, 0, 0, 0, 0]);
const MASKED = Float64Array.from([0, 1, 1, 1, 1, 1, 1, 1]);
const genome = () => {
  const p = new Float64Array(getKind('B1-8').parameterCount);
  p[0] = 1; p[o.REC + 0 * H + 0] = 0.9; p[o.REC + 1 * H + 0] = 0.7; p[o.REC + 1 * H + 1] = 0.5;
  p[o.REC + 2 * H + 2] = 0.8; p[o.HO] = 1.3; p[o.HO + 1] = 0.8; p[o.HO + 2] = -0.4;
  return p;
};

/* defective implementations, each a real evaluator variant */
function leaky(p, st, v, dev) {                       /* source-side integrity gate removed */
  const prev = st.h, next = new Float64Array(H);
  for (let h = 0; h < dev.A; h++) {
    let x = p[o.BH + h];
    for (let i = 0; i < 14; i++) x += p[h * 14 + i] * v[i];
    for (let j = 0; j < dev.A; j++) x += p[o.REC + h * H + j] * prev[j];
    next[h] = dev.integrity[h] === 0 ? 0 : Math.tanh(x) * dev.integrity[h];
  }
  return { outputs: [0, 0], state: { h: next, t: st.t + 1 } };
}
function globalClear(p, st, v, dev) {                 /* excessive clear */
  const r = evaluate('B1-8', p, st, v, dev);
  if (dev.integrity.some(x => x === 0)) return { outputs: r.outputs, state: { h: new Float64Array(H), t: st.t + 1 } };
  return r;
}
function restoreSnapshot(p, st, v, dev, snapshot) {   /* snapshot restored at release */
  const r = evaluate('B1-8', p, st, v, dev);
  const h = Float64Array.from(r.state.h);
  if (dev.integrity.every(x => x === 1) && Math.abs(st.h[0]) < 1e-9 && Math.abs(snapshot) > 1e-9) h[0] = snapshot;
  return { outputs: r.outputs, state: { h, t: st.t + 1 } };
}
function doubleScale(p, st, v, dev) {                 /* partial mask applied on read as well */
  const prev = Float64Array.from(st.h);
  for (let j = 0; j < H; j++) prev[j] = dev.integrity[j] === 0 ? 0 : prev[j] * dev.integrity[j];
  return evaluate('B1-8', p, { h: prev, t: st.t }, v, dev);
}

/* run a candidate-shaped plant body against a supplied evaluator */
function trial(label, code, body) {
  const { state, plant } = T.makeRun('X');
  plant('g', label, code, body);
  const f = state.failures[0];
  return { label, status: state.status, threw: f ? f.code : null, message: f ? f.message.slice(0, 120) : '' };
}

const rows = [];
/* the candidate's own bodies, reproduced, with the correct evaluator and with a defective one */
rows.push(trial('A00-09 source-only leak / CORRECT evaluator', 'COG-A00-INJURY', () => {
  const p = genome();
  const got = evaluate('B1-8', p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
  const leaked = Math.tanh(0.7 * INITIAL[0] + 0.5 * INITIAL[1]);
  if (!Object.is(got.state.h[1], leaked)) throw Object.assign(new Error('leak'), { code: 'COG-A00-INJURY' });
}));
rows.push(trial('A00-09 source-only leak / DEFECTIVE evaluator', 'COG-A00-INJURY', () => {
  const p = genome();
  const got = leaky(p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
  const leaked = Math.tanh(0.7 * INITIAL[0] + 0.5 * INITIAL[1]);
  if (!Object.is(got.state.h[1], leaked)) throw Object.assign(new Error('leak'), { code: 'COG-A00-INJURY' });
}));
rows.push(trial('A00-09 excessive clear / CORRECT evaluator', 'COG-A00-INJURY', () => {
  const p = genome();
  const got = evaluate('B1-8', p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
  const cleared = { state: { h: new Float64Array(H) } };
  if (Object.is(cleared.state.h[2], 0) && Math.abs(got.state.h[2]) > 0.05) throw Object.assign(new Error('clear'), { code: 'COG-A00-INJURY' });
}));
rows.push(trial('A00-09 excessive clear / DEFECTIVE evaluator', 'COG-A00-INJURY', () => {
  const p = genome();
  const got = globalClear(p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
  const cleared = { state: { h: new Float64Array(H) } };
  if (Object.is(cleared.state.h[2], 0) && Math.abs(got.state.h[2]) > 0.05) throw Object.assign(new Error('clear'), { code: 'COG-A00-INJURY' });
}));
rows.push(trial('A00-09 restore snapshot / DEFECTIVE evaluator', 'COG-A00-INJURY', () => {
  const p = genome();
  let st = { h: INITIAL.slice(), t: 0 };
  for (let i = 0; i < 4; i++) st = restoreSnapshot(p, st, NONE, { A: 8, integrity: MASKED }, 0.75).state;
  st = restoreSnapshot(p, st, NONE, { A: 8, integrity: INTACT }, 0.75).state;
  const healthy = st.h[0], restored = 0.75;
  if (!Object.is(healthy, restored) && Object.is(restored, 0.75)) throw Object.assign(new Error('snapshot'), { code: 'COG-A00-INJURY' });
}));
rows.push(trial('A00-09 double scaling / CORRECT evaluator', 'COG-A00-NUM', () => {
  const want1 = 0.5 * Math.tanh(0.9 * INITIAL[0]);
  const correct = 0.5 * Math.tanh(0.9 * want1);
  const planted = 0.5 * Math.tanh(0.9 * (0.5 * want1));
  if (!Object.is(planted, correct)) throw Object.assign(new Error('double'), { code: 'COG-A00-NUM' });
}));
rows.push(trial('A00-09 double scaling / DEFECTIVE evaluator', 'COG-A00-NUM', () => {
  const p = genome();
  const partial = Float64Array.from([0.5, 1, 1, 1, 1, 1, 1, 1]);
  const s1 = doubleScale(p, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: partial });
  const s2 = doubleScale(p, s1.state, NONE, { A: 8, integrity: partial });
  const correct = 0.5 * Math.tanh(0.9 * (0.5 * Math.tanh(0.9 * INITIAL[0])));
  if (!Object.is(s2.state.h[0], correct)) throw Object.assign(new Error('double'), { code: 'COG-A00-NUM' });
}));
rows.push(trial('A00-03 wrong stride (candidate body verbatim)', 'COG-A00-STRIDE', () => {
  const k = { stride: 15 };
  if (k.stride !== 14) throw Object.assign(new Error('stride 15'), { code: 'COG-A00-STRIDE' });
}));
rows.push(trial('A00-02 width-dependent mask (candidate body)', 'COG-A00-CONTRACT', () => {
  obs.assertContract(c => {
    const A = c.allocatedHidden || c.A || 8;
    const m = new Float64Array(14).fill(1);
    for (const i of obs.CALL) m[i] = 0;
    if (A < 8) m[8] = m[9] = 0;
    return m;
  });
}));
rows.push(trial('A00-07 sequential cursor (private LCG)', 'COG-A00-ORDER', () => {
  const order = rng.lociOf('B1-8');
  const seq = list => {
    let s = 31; const outM = new Map();
    for (const locus of list) { s = (s * 1664525 + 1013904223) >>> 0; outM.set(JSON.stringify(locus), s / 4294967296); }
    return outM;
  };
  const forward = seq(order), reversed = seq(order.slice().reverse());
  for (const [k, v] of forward) if (!Object.is(v, reversed.get(k))) throw Object.assign(new Error('cursor'), { code: 'COG-A00-ORDER' });
}));

/* what the defective implementations actually produce, for the record */
const pG = genome();
const defective = leaky(pG, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
const correct = evaluate('B1-8', pG, { h: INITIAL.slice(), t: 0 }, NONE, { A: 8, integrity: MASKED });
const leakedValue = Math.tanh(0.7 * INITIAL[0] + 0.5 * INITIAL[1]);
console.log(JSON.stringify({
  plants: rows,
  sourceLeakNumbers: {
    defectiveRecipient: defective.state.h[1],
    leakedValue,
    correctRecipient: correct.state.h[1],
    defectiveMatchesLeaked: Object.is(defective.state.h[1], leakedValue),
    correctMatchesLeaked: Object.is(correct.state.h[1], leakedValue),
    separation: Math.abs(defective.state.h[1] - correct.state.h[1])
  }
}, null, 2));
