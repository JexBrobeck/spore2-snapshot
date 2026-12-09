/* COGNITION-001 — the controls the directive asks for, as assertions. Run: node research/cognition-001/lib/tests.js */
'use strict';
const assert = require('assert');
const { DIMS, SENSE, OFFSETS, checkGenome } = require('./dims');
const B0 = require('./brain-b0');
const B1 = require('./brain-b1');
const G = require('./genome');
const I = require('./integrity');
const T = require('./tasks');
const { makeOracle, BRAINRUN_SHA256 } = require('./oracle');

const NI = DIMS.NI, NH = DIMS.NH, NW = DIMS.NW, NW1 = DIMS.NW1;
const results = [];
function ok(name, fn) {
  const t0 = process.hrtime.bigint();
  fn();
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  results.push({ name, ms: +ms.toFixed(3) });
  console.log('PASS  ' + name + '  (' + ms.toFixed(1) + ' ms)');
}
function randGenome(seed, len) {
  const r = G.rng(seed);
  const w = new Float32Array(len);
  for (let i = 0; i < len; i++) w[i] = (r() * 6 - 3);
  return w;
}
function randInputs(seed) {
  const r = G.rng(seed ^ 0x5bd1e995);
  const v = new Float64Array(NI);
  for (let i = 0; i < NI; i++) v[i] = r() * 2 - 1;
  v[SENSE.bias] = 1;
  return v;
}
function stepSeq(ev, genome, state, list, cfg) {
  const outs = [];
  let s = state;
  for (const inp of list) { const o = ev.evaluate(genome, s, inp, cfg); s = o.state; outs.push(o.outputs.slice()); }
  return { outs, state: s };
}

console.log('COGNITION-001 controls — ' + new Date().toISOString());
console.log('oracle: sim.js brainRun sha256 ' + BRAINRUN_SHA256.slice(0, 16) + '…');

/* 1. all-intact integrity reproduces B0 exactly, and B0 reproduces the product evaluator */
ok('C1.1 B0 all-intact equals the product evaluator (500 cases, nh 3/4/6/8)', () => {
  const oracle = makeOracle();
  let cases = 0;
  for (let k = 0; k < 500; k++) {
    const nh = [3, 4, 6, 8][k % 4];
    const w = randGenome(k + 1, NW);
    const inp = randInputs(k + 7);
    const mine = B0.evaluate(w, B0.freshState(), inp, { nh, mask: I.intact() });
    const ref = oracle(w, inp, nh);
    assert.ok(Object.is(mine.outputs[0], ref[0]) && Object.is(mine.outputs[1], ref[1]), 'B0 differs at case ' + k + ': ' + mine.outputs + ' vs ' + ref);
    cases++;
  }
  assert.strictEqual(cases, 500);
});

ok('C1.2 a mask of all ones equals no mask, value for value', () => {
  const w = randGenome(42, NW), inp = randInputs(42);
  const a = B0.evaluate(w, B0.freshState(), inp, { nh: 8 });
  const b = B0.evaluate(w, B0.freshState(), inp, { nh: 8, mask: I.intact() });
  assert.ok(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]));
});

ok('C1.3 B1 with zero recurrence equals B0, value for value', () => {
  for (let k = 0; k < 200; k++) {
    const nh = [3, 4, 6, 8][k % 4];
    const w = new Float32Array(NW1); w.set(randGenome(k + 3, NW), 0);
    const inp = randInputs(k + 5);
    let s = B1.freshState();
    const a = B1.evaluate(w, s, inp, { nh });
    const b = B0.evaluate(w.subarray(0, NW), B0.freshState(), inp, { nh });
    assert.ok(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]), 'B1 no-recurrence differs at ' + k);
  }
});

/* 2. a disabled node contributes zero, bias-driven activation included */
ok('C2.1 a disabled node emits exactly zero and its bias no longer counts', () => {
  const w = randGenome(11, NW);
  const node = 3;
  w[OFFSETS.BH + node] = 50;                    /* a huge bias: it would saturate if it counted */
  for (let i = 0; i < NI; i++) w[node * NI + i] = 4;
  const inp = randInputs(11);
  const intact = B0.evaluate(w, B0.freshState(), inp, { nh: 8 });
  assert.ok(intact.hidden[node] > 0.9, 'the node should fire when intact');
  const out = B0.evaluate(w, B0.freshState(), inp, { nh: 8, mask: I.fromLesions([node]) });
  assert.strictEqual(out.hidden[node], 0, 'disabled node still emits ' + out.hidden[node]);
  /* its weights and bias no longer matter */
  const changed = Float32Array.from(w);
  changed[OFFSETS.BH + node] = -50;
  for (let i = 0; i < NI; i++) changed[node * NI + i] = -9;
  const out2 = B0.evaluate(changed, B0.freshState(), inp, { nh: 8, mask: I.fromLesions([node]) });
  assert.ok(Object.is(out.outputs[0], out2.outputs[0]) && Object.is(out.outputs[1], out2.outputs[1]), 'a disabled node still influenced the outputs');
  /* part impairment: 0.5 halves the emission, and only that */
  const half = B0.evaluate(w, B0.freshState(), inp, { nh: 8, mask: I.fromLesions([{ node, value: 0.5 }]) });
  assert.ok(Math.abs(half.hidden[node] - intact.hidden[node] * 0.5) < 1e-15);
});

/* 3. a recurrent lesion cannot leak through retained state */
ok('C2.2 recurrent lesion: state cleared and no later influence', () => {
  const w = randGenome(21, NW1);
  const node = 4;
  for (let j = 0; j < NH; j++) w[NW + node * NH + j] = 2;   /* strong recurrent feed into node 4 */
  w[OFFSETS.BH + node] = 3;
  const list = Array.from({ length: 24 }, (_, k) => randInputs(100 + k));
  const intactRun = stepSeq(B1, w, B1.freshState(), list.slice(0, 20), { nh: 8 });
  assert.ok(Math.abs(intactRun.state.h[node]) > 0.05, 'the node should hold state before the lesion');
  /* disable at step 20, with the damaged node's own parameters and recurrent column scrambled */
  const w2 = Float32Array.from(w);
  for (let j = 0; j < NH; j++) w2[NW + node * NH + j] = -7;
  w2[OFFSETS.BH + node] = -9;
  for (let i = 0; i < NI; i++) w2[node * NI + i] = 6;
  const after = stepSeq(B1, w, intactRun.state, list.slice(20), { nh: 8, mask: I.fromLesions([node]) });
  assert.strictEqual(after.state.h[node], 0, 'the disabled node still holds state');
  const after2 = stepSeq(B1, w2, intactRun.state, list.slice(20), { nh: 8, mask: I.fromLesions([node]) });
  for (let k = 0; k < after.outs.length; k++) {
    assert.ok(Object.is(after.outs[k][0], after2.outs[k][0]) && Object.is(after.outs[k][1], after2.outs[k][1]), 'the damaged node still spoke at step ' + k);
  }
});

/* 4. different lesion locations can produce different outcomes */
ok('C2.3 different lesion locations give different task outcomes', () => {
  const w = G.initB0(7, { noise: 0.6 });
  const mean = mask => {
    let s = 0;
    for (let e = 0; e < 8; e++) s += T.runEpisode(B0, w, { mask, nh: 8 }, { kind: 'food', seed: 1000 + e }).score;
    return s / 8;
  };
  const all = mean(I.intact()), a = mean(I.fromLesions([0])), b = mean(I.fromLesions([3])), c = mean(I.fromLesions([6]));
  console.log('      intact ' + all.toFixed(3) + ' | node0 off ' + a.toFixed(3) + ' | node3 off ' + b.toFixed(3) + ' | node6 off ' + c.toFixed(3));
  assert.ok(!(a === b && b === c), 'every lesion location gave the same outcome');
});

/* 5. a lesion does not modify the genome or a sibling */
ok('C2.4 lesion leaves the genome and an independent sibling untouched', () => {
  const w = G.initB0(3, { noise: 0.4 });
  const before = Array.from(w);
  const sibling = G.clone(w);
  const sibBefore = T.runEpisode(B0, sibling, { nh: 8 }, { kind: 'food', seed: 77 });
  T.runEpisode(B0, w, { nh: 8, mask: I.fromLesions([1, 5]) }, { kind: 'food', seed: 77 });
  assert.deepStrictEqual(Array.from(w), before, 'the genome changed');
  const sibAfter = T.runEpisode(B0, sibling, { nh: 8 }, { kind: 'food', seed: 77 });
  assert.strictEqual(sibAfter.score, sibBefore.score, 'the sibling changed');
  assert.deepStrictEqual(Array.from(sibling), before, 'the sibling genome changed');
});

/* 6. replay is identical on the same runtime */
ok('C2.5 same seed and state replay identically', () => {
  const w = G.initB1(9, {});
  const a = T.runEpisode(B1, w, { nh: 8 }, { kind: 'memory', seed: 4242 });
  const b = T.runEpisode(B1, w, { nh: 8 }, { kind: 'memory', seed: 4242 });
  assert.strictEqual(a.score, b.score);
  assert.strictEqual(a.steps, b.steps);
  assert.deepStrictEqual(Array.from(a.state.h), Array.from(b.state.h));
  const wa = G.initB0(9, {});
  const c = T.runEpisode(B0, wa, { nh: 8 }, { kind: 'danger', seed: 4242 });
  const d = T.runEpisode(B0, wa, { nh: 8 }, { kind: 'danger', seed: 4242 });
  assert.strictEqual(c.score, d.score);
  assert.strictEqual(c.steps, d.steps);
});

/* 7. invalid dimensions and non-finite values fail loudly */
ok('C2.6 invalid dimensions and non-finite values throw', () => {
  const w = G.initB0(1, {});
  const inp = randInputs(1);
  const bad = [
    () => B0.evaluate(new Float32Array(NW - 1), B0.freshState(), inp, {}),
    () => B0.evaluate(w, B0.freshState(), new Float64Array(NI - 1), {}),
    () => B0.evaluate(w, B0.freshState(), inp, { nh: 9 }),
    () => B0.evaluate(w, B0.freshState(), inp, { nh: 0 }),
    () => B0.evaluate(w, B0.freshState(), inp, { mask: new Float64Array(NH - 1) }),
    () => B0.evaluate(w, B0.freshState(), inp, { mask: Float64Array.from([1, 1, 2, 1, 1, 1, 1, 1]) }),
    () => { const v = Float32Array.from(w); v[5] = NaN; B0.evaluate(v, B0.freshState(), inp, {}); },
    () => { const v = randInputs(2); v[3] = Infinity; B0.evaluate(w, B0.freshState(), v, {}); },
    () => B1.evaluate(new Float32Array(NW), B1.freshState(), inp, {}),
  ];
  for (const fn of bad) assert.throws(fn, /COG-/);
  assert.throws(() => I.fromLesions([8]), /COG-DIM/);
});

/* 8. round-trip serialization preserves continuation */
ok('C2.7 genome and state round-trip preserves continuation', () => {
  const w = G.initB1(13, {});
  const list = Array.from({ length: 12 }, (_, k) => randInputs(500 + k));
  const first = stepSeq(B1, w, B1.freshState(), list.slice(0, 6), { nh: 8, mask: I.fromLesions([{ node: 2, value: 0.4 }]) });
  const rec = G.serialize(w, first.state, { kind: 'B1', mask: I.fromLesions([{ node: 2, value: 0.4 }]), nh: 8 });
  const back = G.deserialize(JSON.parse(JSON.stringify(rec)));
  assert.deepStrictEqual(Array.from(back.params), Array.from(w));
  const cont = stepSeq(B1, back.params, back.state, list.slice(6), { nh: back.nh, mask: back.mask });
  const straight = stepSeq(B1, w, first.state, list.slice(6), { nh: 8, mask: I.fromLesions([{ node: 2, value: 0.4 }]) });
  for (let k = 0; k < cont.outs.length; k++) {
    assert.ok(Object.is(cont.outs[k][0], straight.outs[k][0]) && Object.is(cont.outs[k][1], straight.outs[k][1]), 'continuation differs at ' + k);
  }
  const b0 = G.initB0(14, {});
  const b0rec = G.deserialize(JSON.parse(JSON.stringify(G.serialize(b0, null, { kind: 'B0' }))));
  assert.deepStrictEqual(Array.from(b0rec.params), Array.from(b0));
});

/* 9. the two networks stay independently selectable */
ok('C2.8 B0 and B1 are independently selectable', () => {
  const EV = { B0, B1 };
  const inp = randInputs(3);
  const w0 = G.initB0(5, {}), w1 = G.initB1(5, {});
  /* from a zero state the first step of both is the same (B0 shares its block with B1); the recurrence acts from step 2 */
  const f0 = EV.B0.evaluate(w0, EV.B0.freshState(), inp, { nh: 8 });
  const f1 = EV.B1.evaluate(w1, EV.B1.freshState(), inp, { nh: 8 });
  assert.ok(Object.is(f0.outputs[0], f1.outputs[0]), 'first step should agree when the state is empty');
  const s0 = stepSeq(EV.B0, w0, EV.B0.freshState(), [inp, inp, inp], { nh: 8 });
  const s1 = stepSeq(EV.B1, w1, EV.B1.freshState(), [inp, inp, inp], { nh: 8 });
  assert.ok(s0.outs[2][0] !== s1.outs[2][0] || s0.outs[2][1] !== s1.outs[2][1], 'the two networks returned the same output after three steps; check the selection');
  assert.strictEqual(EV.B0.PARAM_COUNT, 138);
  assert.strictEqual(EV.B1.PARAM_COUNT, 202);
  assert.strictEqual(B0.STATE_SIZE, 8);
  assert.strictEqual(B1.STATE_SIZE, 8);
});

/* 10. inherited parameters and runtime state stay apart */
ok('C1.4 runtime state is returned, never written into the caller', () => {
  const w = G.initB1(17, {});
  const s = B1.freshState();
  const snapshot = Array.from(s.h);
  const inp = randInputs(19);
  const a = B1.evaluate(w, s, inp, { nh: 8 });
  assert.deepStrictEqual(Array.from(s.h), snapshot, 'the caller state was modified');
  assert.notDeepStrictEqual(Array.from(a.state.h), snapshot, 'the returned state did not change');
  const p = Array.from(w);
  B1.evaluate(w, a.state, inp, { nh: 8 });
  assert.deepStrictEqual(Array.from(w), p, 'the genome was modified');
});

/* 11. sensory loss: a lost sense is a zeroed input, and it is the only difference */
ok('C2.9 sensory loss is expressible and separable', () => {
  const w = G.initB0(23, { noise: 0.3 });
  const inp = randInputs(23);
  const lost = Float64Array.from(inp); lost[SENSE.traceR] = 0;
  const a = B0.evaluate(w, B0.freshState(), lost, { nh: 8 });
  const b = B0.evaluate(w, B0.freshState(), inp, { nh: 8 });
  assert.ok(a.outputs[0] !== b.outputs[0] || a.outputs[1] !== b.outputs[1], 'losing a sense changed nothing; the genome does not use it');
  const changed = Float32Array.from(w);
  for (let h = 0; h < NH; h++) changed[h * NI + SENSE.traceR] = 0;
  const c = B0.evaluate(changed, B0.freshState(), inp, { nh: 8 });
  assert.ok(Object.is(a.outputs[0], c.outputs[0]) && Object.is(a.outputs[1], c.outputs[1]), 'a lost sense is not the same as a zeroed column');
});

console.log('\n' + results.length + ' controls passed.');
module.exports = results;
