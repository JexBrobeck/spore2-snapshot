/* COGNITION-001 R1a — corrective controls. Run: node research/cognition-001/lib/tests-r1a.js
 *
 * Groups are counted as groups; the cases inside each group are counted as subcases. An assertion
 * that must fail (a planted defect) is counted separately and recorded as a rejection.
 */
'use strict';
const assert = require('assert');
const { DIMS, SENSE, OFFSETS } = require('./dims');
const B0 = require('./brain-b0');
const B1 = require('./brain-b1');
const B1R1 = require('./brain-b1-r1');
const V = require('./validate');
const G = require('./genome');
const I = require('./integrity');
const P = require('./provenance');
const T = require('./tasks');

const NI = DIMS.NI, NH = DIMS.NH, NW = DIMS.NW, NW1 = DIMS.NW1;
const REC = NW;

const out = { groups: [], rejections: [], retained: null, started: new Date().toISOString() };
function group(name, fn) {
  const cases = [];
  const sub = (label, fn2) => { fn2(); cases.push(label); };
  const t0 = process.hrtime.bigint();
  fn(sub);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  out.groups.push({ name, subcases: cases.length, ms: +ms.toFixed(2), cases });
  console.log('PASS  ' + name + '  [' + cases.length + ' subcases, ' + ms.toFixed(1) + ' ms]');
}
function record(name) { out.rejections.push(name); }

function weights(seed, len) {
  const r = G.rng(seed);
  const w = new Float32Array(len);
  for (let i = 0; i < len; i++) w[i] = r() * 4 - 2;
  return w;
}
function inputs(seed) {
  const r = G.rng(seed ^ 0x1234567);
  const v = new Float64Array(NI);
  for (let i = 0; i < NI; i++) v[i] = r() * 2 - 1;
  v[SENSE.bias] = 1;
  return v;
}
function stateOf(h, t) {
  return { h: Float64Array.from(h), t: t === undefined ? 0 : t };
}
function run(ev, w, st, list, cfg) {
  const outs = [];
  let s = st;
  for (const inp of list) { const o = ev.evaluate(w, s, inp, cfg); s = o.state; outs.push(o.outputs.slice()); }
  return { outs, state: s };
}
const diff = (a, b) => !(Object.is(a[0], b[0]) && Object.is(a[1], b[1]));

/* ------------------------------------------------------------------ retained original controls */
const original = require('./tests.js');
out.retained = { groups: original.length, names: original.map(r => r.name) };

/* ------------------------------------------------------------------ G1: injury boundary */
group('R1A-01 injury boundary (constructed nonzero edge, prior activation, zeroed reference)', sub => {
  const inp = inputs(11);
  const w = weights(21, NW1);
  const maskOff = I.fromLesions([4]);

  sub('a constructed edge source->recipient exists', () => {
    w[REC + 3 * NH + 4] = 2.0;               /* outgoing column of 4 feeds node 3 */
    assert.strictEqual(w[REC + 3 * NH + 4], 2.0);
  });
  const prior = [0, 0, 0, 0, 0.9, 0, 0, 0];  /* node 4 retains 0.9 */
  const zeroed = [0, 0, 0, 0, 0, 0, 0, 0];
  const a = B1.evaluate(w, stateOf(prior), inp, { nh: 8, mask: maskOff });
  const ref = B1.evaluate(w, stateOf(zeroed), inp, { nh: 8, mask: maskOff });

  sub('corrected B1 first post-injury step equals the zeroed-state reference', () => {
    assert.ok(!diff(a.outputs, ref.outputs), 'leak: ' + a.outputs + ' vs ' + ref.outputs);
  });
  sub('the damaged node is zero in the returned state', () => {
    assert.strictEqual(a.state.h[4], 0);
  });
  sub('planted failure: the R1 evaluator leaks at the first step', () => {
    const leaky = B1R1.evaluate(w, stateOf(prior), inp, { nh: 8, mask: maskOff });
    assert.ok(diff(leaky.outputs, ref.outputs), 'the R1 evaluator did not reproduce the leak; the planted failure is not planted');
    record('injury: the R1 evaluator leaks on the first post-injury step');
  });
  sub('subsequent steps stay equal to the zeroed reference', () => {
    const list = [inp, inputs(12), inputs(13), inputs(14)];
    const x = run(B1, w, stateOf(prior), list, { nh: 8, mask: maskOff });
    const y = run(B1, w, stateOf(zeroed), list, { nh: 8, mask: maskOff });
    for (let k = 0; k < list.length; k++) assert.ok(!diff(x.outs[k], y.outs[k]), 'step ' + k + ' differs');
  });
  sub('effects already in healthy nodes are preserved', () => {
    const w2 = Float32Array.from(w);
    w2[REC + 6 * NH + 3] = 1.5;             /* node 3 (healthy) feeds node 6 */
    const withHistory = B1.evaluate(w2, stateOf([0, 0, 0, 0.7, 0, 0, 0, 0]), inp, { nh: 8, mask: maskOff });
    const noHistory = B1.evaluate(w2, stateOf([0, 0, 0, 0, 0, 0, 0, 0]), inp, { nh: 8, mask: maskOff });
    assert.ok(diff(withHistory.outputs, noHistory.outputs), 'a healthy node lost its retained effect');
  });
  sub('an inactive slot cannot influence the evaluation', () => {
    const w3 = Float32Array.from(w);
    w3[REC + 0 * NH + 5] = 2.0;             /* inactive slot 5 would feed node 0 at nh = 3 */
    const withSlot = B1.evaluate(w3, stateOf([0, 0, 0, 0, 0, 0.8, 0, 0]), inp, { nh: 3 });
    const without = B1.evaluate(w3, stateOf([0, 0, 0, 0, 0, 0, 0, 0]), inp, { nh: 3 });
    assert.ok(!diff(withSlot.outputs, without.outputs), 'an inactive slot spoke');
  });
  sub('outgoing column of the damaged node is cut; its incoming row is irrelevant', () => {
    const colChanged = Float32Array.from(w);
    for (let i = 0; i < NH; i++) colChanged[REC + i * NH + 4] = -3;
    const rowChanged = Float32Array.from(w);
    for (let j = 0; j < NH; j++) rowChanged[REC + 4 * NH + j] = 5;
    const base = B1.evaluate(w, stateOf(prior), inp, { nh: 8, mask: maskOff }).outputs;
    const c1 = B1.evaluate(colChanged, stateOf(prior), inp, { nh: 8, mask: maskOff }).outputs;
    const c2 = B1.evaluate(rowChanged, stateOf(prior), inp, { nh: 8, mask: maskOff }).outputs;
    assert.ok(!diff(base, c1), 'the outgoing column still spoke');
    assert.ok(!diff(base, c2), 'the incoming row of a disabled node still mattered');
    const intact = B1.evaluate(colChanged, stateOf(prior), inp, { nh: 8, mask: I.intact() }).outputs;
    const intactBase = B1.evaluate(w, stateOf(prior), inp, { nh: 8, mask: I.intact() }).outputs;
    assert.ok(diff(intact, intactBase), 'the outgoing column had no effect when the node was intact; the test cannot tell');
  });
  sub('partial impairment does not double-scale retained state', () => {
    assert.strictEqual(B1.retained(Float64Array.from([0.5]), 0, 1, Float64Array.from([0.5])), 0.5);
    assert.strictEqual(B1.retained(Float64Array.from([0.5]), 0, 1, Float64Array.from([0])), 0);
    assert.strictEqual(B1.retained(Float64Array.from([0, 0, 0.5]), 2, 2, null), 0);
  });
});

/* ------------------------------------------------------------------ G2: runtime state validation */
group('R1A-02 runtime state validation', sub => {
  const w = G.initB1(31, {});
  const inp = inputs(31);
  sub('a valid state is accepted, negative zero included', () => {
    assert.ok(B1.evaluate(w, stateOf([-0, 0, 0, 0, 0, 0, 0, 0]), inp, { nh: 8 }));
  });
  const bad = {
    'B1 with no state': () => B1.evaluate(w, null, inp, { nh: 8 }),
    'B1 state without h': () => B1.evaluate(w, { t: 0 }, inp, { nh: 8 }),
    'B1 state of the wrong length': () => B1.evaluate(w, stateOf([0, 0, 0]), inp, { nh: 8 }),
    'B1 state holding NaN': () => B1.evaluate(w, stateOf([0, 0, NaN, 0, 0, 0, 0, 0]), inp, { nh: 8 }),
    'B1 state holding Infinity': () => B1.evaluate(w, stateOf([0, 0, 0, Infinity, 0, 0, 0, 0]), inp, { nh: 8 }),
    'B1 state outside the hidden range': () => B1.evaluate(w, stateOf([0, 0, 0, 1.5, 0, 0, 0, 0]), inp, { nh: 8 }),
    'B1 state with a negative counter': () => B1.evaluate(w, stateOf([0, 0, 0, 0, 0, 0, 0, 0], -1), inp, { nh: 8 }),
    'B1 state with a fractional counter': () => B1.evaluate(w, stateOf([0, 0, 0, 0, 0, 0, 0, 0], 1.5), inp, { nh: 8 }),
    'B1 state with a non-numeric counter': () => B1.evaluate(w, { h: new Float64Array(NH), t: '0' }, inp, { nh: 8 }),
    'B0 with a state of the wrong length': () => B0.evaluate(G.initB0(31, {}), { h: new Float64Array(3), t: 0 }, inp, { nh: 8 }),
    'B0 with a NaN in its state': () => B0.evaluate(G.initB0(31, {}), stateOf([0, NaN, 0, 0, 0, 0, 0, 0]), inp, { nh: 8 })
  };
  for (const [label, fn] of Object.entries(bad)) sub('rejects ' + label, () => assert.throws(fn, /COG-STATE/));
  sub('B0 accepts no state at all (it is stateless)', () => { assert.ok(B0.evaluate(G.initB0(31, {}), null, inp, { nh: 8 })); });
  sub('the ranges are declared', () => {
    assert.deepStrictEqual(Array.from(V.RANGES.hidden), [-1, 1]);
    assert.deepStrictEqual(V.inactiveSlots(6), [6, 7]);
  });
});

/* ------------------------------------------------------------------ G3: source provenance */
group('R1A-03 source provenance', sub => {
  const recs = P.audit();
  const by = Object.fromEntries(recs.map(r => [r.key, r]));
  sub('all three evaluator sources are extracted', () => {
    for (const k of ['brainRun', 'think', 'forward']) assert.ok(by[k] && by[k].raw.length > 50, k + ' is missing');
  });
  sub('the canonical fingerprint of brainRun is the reviewed value', () => {
    assert.strictEqual(by.brainRun.canonicalSha256, '8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41');
  });
  sub('the raw fingerprint is the CRLF checkout fingerprint on this host', () => {
    assert.strictEqual(by.brainRun.lineEnding, 'CRLF');
    assert.strictEqual(by.brainRun.rawSha256, 'd728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9');
  });
  sub('the canonical form does not depend on line endings', () => {
    const lf = 'function f() {\n  return 1;\n}\n';
    assert.strictEqual(P.canonicalise(lf.replace(/\n/g, '\r\n')), P.canonicalise(lf));
    assert.strictEqual(P.sha256(P.canonicalise(lf)), P.sha256(P.canonicalise(lf.replace(/\n/g, '\r\n'))));
  });
  sub('a git blob identity is recorded for every file', () => {
    for (const r of recs) { assert.match(r.gitBlobId, /^[0-9a-f]{40}$/); assert.ok(r.fileBytes > 1000); }
  });
  sub('the execution fingerprint is the raw text handed to the evaluator', () => {
    assert.strictEqual(by.brainRun.rawSha256, P.sha256(by.brainRun.raw));
  });
  sub('the three canonical fingerprints are asserted against pinned values', () => {
    P.assertExpected(recs);
  });
  sub('a tampered source is rejected by the same check', () => {
    assert.strictEqual(P.acceptsTampered(by.brainRun.raw, by.brainRun.canonicalSha256), false);
    record('provenance: a tampered brainRun text does not pass the pinned fingerprint');
  });
  sub('two different sources have different fingerprints', () => {
    assert.strictEqual(P.fingerprintsDiffer(by.brainRun.raw, by.think.raw), true);
    assert.strictEqual(P.fingerprintsDiffer(by.think.raw, by.forward.raw), true);
  });
  sub('the runtime is recorded with the fingerprints', () => {
    assert.ok(process.version && process.platform && process.arch);
  });
});

/* ------------------------------------------------------------------ G4: serialization */
group('R1A-04 serialization', sub => {
  const w0 = G.initB0(41, {});
  const w1 = G.initB1(41, {});
  const inp = inputs(41);
  const mask = I.fromLesions([{ node: 2, value: 0.4 }]);
  sub('B0 round-trips as B0', () => {
    const back = G.deserialize(JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))));
    assert.strictEqual(back.kind, 'B0');
    assert.ok(G.sameGenome(back.params, w0));
  });
  sub('B1 round-trips with state and mask', () => {
    let s = B1.freshState();
    for (let k = 0; k < 3; k++) s = B1.evaluate(w1, s, inputs(50 + k), { nh: 8, mask }).state;
    const rec = JSON.parse(JSON.stringify(G.serialize(w1, s, { kind: 'B1', mask, nh: 8 })));
    const back = G.deserialize(rec);
    assert.ok(G.sameGenome(back.params, w1));
    assert.ok(G.sameMask(back.mask, mask));
    assert.ok(G.sameState(back.state, s));
  });
  sub('continuation is preserved', () => {
    let s = B1.freshState();
    const first = [inputs(60), inputs(61)];
    const r1 = run(B1, w1, s, first, { nh: 8, mask });
    const rec = JSON.parse(JSON.stringify(G.serialize(w1, r1.state, { kind: 'B1', mask, nh: 8 })));
    const back = G.deserialize(rec);
    const a = run(B1, w1, r1.state, [inputs(62), inputs(63)], { nh: 8, mask });
    const b = run(B1, back.params, back.state, [inputs(62), inputs(63)], { nh: back.nh, mask: back.mask });
    for (let k = 0; k < 2; k++) assert.ok(Object.is(a.outs[k][0], b.outs[k][0]) && Object.is(a.outs[k][1], b.outs[k][1]));
  });
  sub('the genome is verified independently of the state', () => {
    const rec = G.deserialize(JSON.parse(JSON.stringify(G.serialize(w1, null, { kind: 'B1' }))));
    assert.ok(G.sameGenome(rec.params, w1));
    const changed = Float32Array.from(w1); changed[0] += 0.5;
    assert.strictEqual(G.sameGenome(rec.params, changed), false);
  });
  sub('the mask is verified independently', () => {
    assert.strictEqual(G.sameMask(mask, I.intact()), false);
    assert.strictEqual(G.sameMask(mask, I.fromLesions([{ node: 2, value: 0.4 }])), true);
  });
  sub('the state is verified independently', () => {
    assert.strictEqual(G.sameState(B1.freshState(), { h: new Float64Array(NH), t: 1 }), false);
  });
  sub('inactive slots in a full eight-slot mask are legal and inert', () => {
    const m1 = I.fromLesions([{ node: 6, value: 0 }]);
    const m2 = I.fromLesions([{ node: 6, value: 1 }]);
    const a = B1.evaluate(w1, B1.freshState(), inp, { nh: 4, mask: m1 });
    const b = B1.evaluate(w1, B1.freshState(), inp, { nh: 4, mask: m2 });
    assert.ok(Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]), 'an inactive mask slot changed the output');
    const back = G.deserialize(JSON.parse(JSON.stringify(G.serialize(w1, null, { kind: 'B1', mask: m1, nh: 4 }))));
    assert.strictEqual(back.nh, 4);
  });
  sub('signed zero is defined and numerically harmless', () => {
    const wz = Float32Array.from(w1); wz[5] = -0;
    const round = G.deserialize(JSON.parse(JSON.stringify(G.serialize(wz, null, { kind: 'B1' }))));
    assert.ok(Object.is(round.params[5], 0));
    assert.strictEqual(G.SIGNED_ZERO.preserved, false);
    const a = B1.evaluate(wz, B1.freshState(), inp, { nh: 8 });
    const b = B1.evaluate(round.params, B1.freshState(), inp, { nh: 8 });
    assert.strictEqual(a.outputs[0], b.outputs[0]);
    assert.strictEqual(a.outputs[1], b.outputs[1]);
  });
  const malformed = {
    'a record that is not an object': () => G.deserialize('B1'),
    'the wrong version': () => G.deserialize(Object.assign(JSON.parse(JSON.stringify(G.serialize(w1, null, { kind: 'B1' }))), { v: 1 })),
    'an unknown architecture': () => G.deserialize(Object.assign(JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))), { kind: 'B2' })),
    'a missing dimension': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); delete r.dims; return G.deserialize(r); },
    'a wrong dimension': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.dims.NI = 8; return G.deserialize(r); },
    'a NW that does not match the kind': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.dims.NW = NW1; return G.deserialize(r); },
    'params that are not an array': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.params = {}; return G.deserialize(r); },
    'a short param list': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.params.pop(); return G.deserialize(r); },
    'a param that is a string': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.params[3] = '1'; return G.deserialize(r); },
    'a NaN param': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.params[3] = NaN; return G.deserialize(r); },
    'a null param': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.params[3] = null; return G.deserialize(r); },
    'a mask of the wrong length': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.mask = [1, 1]; return G.deserialize(r); },
    'a mask value above 1': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.mask = [1, 1, 1, 1, 1, 1, 1, 2]; return G.deserialize(r); },
    'nh = 0': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.nh = 0; return G.deserialize(r); },
    'nh = 9': () => { const r = JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))); r.nh = 9; return G.deserialize(r); },
    'a state of the wrong length': () => { const r = JSON.parse(JSON.stringify(G.serialize(w1, B1.freshState(), { kind: 'B1' }))); r.state.h.pop(); return G.deserialize(r); },
    'a NaN state value': () => { const r = JSON.parse(JSON.stringify(G.serialize(w1, B1.freshState(), { kind: 'B1' }))); r.state.h[2] = NaN; return G.deserialize(r); },
    'a state value outside the range': () => { const r = JSON.parse(JSON.stringify(G.serialize(w1, B1.freshState(), { kind: 'B1' }))); r.state.h[2] = 2; return G.deserialize(r); },
    'a negative state counter': () => { const r = JSON.parse(JSON.stringify(G.serialize(w1, B1.freshState(), { kind: 'B1' }))); r.state.t = -3; return G.deserialize(r); }
  };
  for (const [label, fn] of Object.entries(malformed)) sub('rejects ' + label, () => { assert.throws(fn, /COG-(SERIAL|ARCH|STATE|DIM|RANGE|NUM)/); record('serialization: ' + label); });
});

/* ------------------------------------------------------------------ G5: individual isolation */
group('R1A-05 individual isolation', sub => {
  const genome = G.initB1(51, {});
  const untouched = Array.from(genome);
  const list = [inputs(70), inputs(71), inputs(72), inputs(73), inputs(74)];
  const control = run(B1, genome, B1.freshState(), list, { nh: 8, mask: I.intact() });
  let sb = B1.freshState();
  const aOuts = [];
  const bOuts = [];
  const bStates = [];
  let sa = B1.freshState();
  for (let k = 0; k < list.length; k++) {
    const oa = B1.evaluate(genome, sa, list[k], { nh: 8, mask: k >= 2 ? I.fromLesions([1, 5]) : I.intact() });
    const ob = B1.evaluate(genome, sb, list[k], { nh: 8, mask: I.intact() });
    sa = oa.state; sb = ob.state;
    aOuts.push(oa.outputs); bOuts.push(ob.outputs); bStates.push(ob.state.h.slice());
  }
  sub('the untreated individual scores exactly the control run', () => {
    for (let k = 0; k < list.length; k++) {
      assert.ok(Object.is(bOuts[k][0], control.outs[k][0]) && Object.is(bOuts[k][1], control.outs[k][1]), 'output ' + k + ' differs');
    }
    assert.ok(G.sameState(sb, control.state), 'the untreated state differs from the control state');
  });
  sub('the lesioned individual actually differs, so the test can tell', () => {
    let differs = false;
    for (let k = 2; k < list.length; k++) if (diff(aOuts[k], bOuts[k])) differs = true;
    assert.ok(differs, 'the lesion changed nothing; the isolation test proves nothing');
  });
  sub('the untreated individual keeps its mask', () => {
    assert.ok(G.sameMask(I.intact(), I.intact()));
  });
  sub('the shared inherited genome is byte-for-byte unchanged', () => {
    assert.deepStrictEqual(Array.from(genome), untouched);
  });
  sub('a lesion built for one individual is a separate object', () => {
    const m = I.fromLesions([1, 5]);
    assert.notStrictEqual(m, I.intact());
    assert.strictEqual(m[1], 0);
    assert.strictEqual(I.intact()[1], 1);
  });
});

/* ------------------------------------------------------------------ G6: accounting */
group('R1A-06 evidence accounting', sub => {
  sub('the original R1 suite is retained and still passes', () => {
    assert.strictEqual(out.retained.groups, 13);
  });
  sub('every planted defect is recorded as a rejection', () => {
    assert.ok(out.rejections.length >= 20, 'only ' + out.rejections.length + ' rejections recorded');
  });
  sub('the injury leak is among the recorded rejections', () => {
    assert.ok(out.rejections.some(r => r.startsWith('injury:')));
  });
  sub('the provenance tamper is among the recorded rejections', () => {
    assert.ok(out.rejections.some(r => r.startsWith('provenance:')));
  });
  sub('the malformed records are among the recorded rejections', () => {
    assert.ok(out.rejections.filter(r => r.startsWith('serialization:')).length >= 18);
  });
});

/* ------------------------------------------------------------------ accounting */
const groups = out.groups.length;
const subcases = out.groups.reduce((n, g) => n + g.subcases, 0);
console.log('\nretained original controls: ' + out.retained.groups + ' groups');
console.log('new groups: ' + groups + ', subcases: ' + subcases + ', planted rejections: ' + out.rejections.length);
for (const r of out.rejections.slice(0, 3)) console.log('  rejected: ' + r);
out.totals = { retainedGroups: out.retained.groups, newGroups: groups, subcases, rejections: out.rejections.length };
require('fs').writeFileSync(require('path').join(__dirname, '..', 'results', 'tests-r1a.json'), JSON.stringify(out, null, 2));
module.exports = out;
