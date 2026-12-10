'use strict';
/* A00-F01, F02, F03, F05 — direct probes against the candidate at bfbb650.
 * Every result here is a direct subprocess measurement; nothing is inferred from the candidate's
 * own suite. Run from a scratch copy of the pinned tree:
 *   node a00-probes.js > probe-results.json
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.env.A00_ROOT || process.cwd();
const R = p => require(path.join(ROOT, 'research', 'cognition-a00-001', p));
const { getKind } = R('lib/registry.js');
const { offsets } = R('lib/layout.js');
const { evaluate } = R('lib/evaluator.js');
const persist = R('lib/persistence.js');
const obs = R('lib/observation.js');
const rng = R('lib/locus-rng.js');
const { makeOracles } = R('lib/oracle.js');

const out = { root: ROOT, probes: {} };
const rec = (id, f) => {
  try { out.probes[id] = { status: 'ACCEPT', value: f() }; }
  catch (e) { out.probes[id] = { status: 'REJECT', code: e.code || 'UNCAUGHT', message: String(e.message).slice(0, 160) }; }
};

/* ---------- F01: B1-Z frozen block on the evaluation path ---------- */
const kz = getKind('B1-Z'), H = kz.H, o = offsets(H);
const integ = new Float64Array(H).fill(1);
const z = new Float64Array(14);
const base = new Float32Array(kz.parameterCount);
for (let i = 0; i < base.length; i++) base[i] = Math.sin(i * 0.37) * 0.2;
for (let i = o.REC; i < base.length; i++) base[i] = 0;
const retained = { h: Float64Array.from([0.5, -0.4, 0.3, 0.2, 0.1, -0.1, 0.05, -0.05]), t: 3 };
const dev = { contractId: 'matched-solitary', contractVersion: 1,
  allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: H };

const zeroed = evaluate('B1-Z', base, retained, z, { A: H, integrity: integ }).outputs;
const f01 = { zeroed, cases: {} };
for (const [label, apply] of [
  ['rec[0][1]=0.25', p => { p[o.REC + 0 * H + 1] = 0.25; }],
  ['rec[0][1]=1e-45', p => { p[o.REC + 0 * H + 1] = 1e-45; }],
  ['rec[0][1]=-0', p => { p[o.REC + 0 * H + 1] = -0; }],
  ['rec[7][7]=0.5', p => { p[o.REC + 7 * H + 7] = 0.5; }],
  ['rec[3][3]=-1e-12', p => { p[o.REC + 3 * H + 3] = -1e-12; }]
]) {
  const p = Float32Array.from(base); apply(p);
  const ev = evaluate('B1-Z', p, retained, z, { A: H, integrity: integ }).outputs;
  let pb;
  try { persist.build({ kindId: 'B1-Z', params: p, state: retained, development: dev }); pb = 'ACCEPT'; }
  catch (e) { pb = e.code; }
  f01.cases[label] = { evaluate: ev, separation: [Math.abs(ev[0] - zeroed[0]), Math.abs(ev[1] - zeroed[1])], persistBuild: pb };
}
/* bit-identity with B1-8 on the same bytes */
const pz = Float32Array.from(base); pz[o.REC + 0 * H + 1] = 0.25;
const b1 = evaluate('B1-8', pz, retained, z, { A: H, integrity: integ }).outputs;
const bz = evaluate('B1-Z', pz, retained, z, { A: H, integrity: integ }).outputs;
f01.b1zEqualsB18OnSameBytes = Object.is(bz[0], b1[0]) && Object.is(bz[1], b1[1]);
/* partial-mask frozen read */
f01.partialPrefix = {};
for (const [d, s] of [[0, 1], [7, 1], [5, 2], [2, 1]]) {
  const p = Float32Array.from(base); p[o.REC + d * H + s] = 0.25;
  const a = evaluate('B1-Z', p, retained, z, { A: 3, integrity: integ }).outputs;
  const b = evaluate('B1-Z', base, retained, z, { A: 3, integrity: integ }).outputs;
  f01.partialPrefix['rec[' + d + '][' + s + ']@A=3'] = a[0] - b[0];
}
out.probes['A00-F01'] = f01;

/* ---------- F02: paired-arm semantics and full-sequence validation ---------- */
const raw = Array.from({ length: 14 }, (_, i) => 0.1 * (i + 1));
const row = () => Array.from(obs.apply(raw, { contractId: 'no-trace', A: 8, traceSpanSeconds: 0 }).values);
rec('F02.matchedArmsOppositeTruth', () => obs.assertPaired([{ values: row(), truth: 1 }, { values: row(), truth: 0 }]));
const seqA = [row(), row(), row()];
const seqB = [row(), row(), (() => { const v = row(); v[3] += 1e-9; return v; })()];
rec('F02.sequenceDiffersAtRow2_row0Only', () => obs.assertPaired([{ values: seqA[0], truth: 1 }, { values: seqB[0], truth: 1 }]));
rec('F02.sequenceDiffersAtRow2_wholeSequence', () => obs.assertPaired([{ values: seqA, truth: 1 }, { values: seqB, truth: 1 }]));
out.probes['F02.sequenceHashesDiffer'] = obs.sequenceHash(seqA) !== obs.sequenceHash(seqB);

/* ---------- F03: developmental contract, sensors, span, social, integrity ---------- */
const kb = getKind('B0-8');
const dev0 = o2 => Object.assign({ contractId: 'matched-solitary', contractVersion: 1,
  allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: 8 }, o2);
const buildB0 = (d, params) => persist.build({ kindId: 'B0-8', params: params || new Float32Array(kb.parameterCount), state: null, development: d });
rec('F03.contractIdUnregistered', () => buildB0(dev0({ contractId: 'nonsense-contract' })).development.contractId);
rec('F03.contractIdUndefined', () => buildB0(dev0({ contractId: undefined })));
rec('F03.contractIdNumber', () => buildB0(dev0({ contractId: 12345 })));
rec('F03.allowedSensorsEntry2', () => buildB0(dev0({ allowedSensors: [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] })));
rec('F03.allowedSensorsEntryHalf', () => buildB0(dev0({ allowedSensors: [0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] })).development.allowedSensors[0]);
rec('F03.allowedSensorsEntryNaN', () => buildB0(dev0({ allowedSensors: [NaN, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] })));
rec('F03.traceSpanNegative', () => buildB0(dev0({ traceSpanSeconds: -5 })));
rec('F03.traceSpanInfinity', () => buildB0(dev0({ traceSpanSeconds: Infinity })));
for (const s of [2, -1, 'yes', 'no']) rec('F03.social=' + JSON.stringify(s), () => buildB0(dev0({ social: s })).development.social);
rec('F03.contractVersion2', () => buildB0(dev0({ contractVersion: 2 })));
rec('F03.activeHiddenPlacement', () => { const r = buildB0(dev0({ activeHidden: 3 })); return { root: r.activeHidden, insideDevelopment: r.development.activeHidden }; });
/* integrity coercion */
const p0 = new Float64Array(kb.parameterCount);
for (let i = 0; i < p0.length; i++) p0[i] = Math.sin(i * 0.37) * 0.2;
rec('F03.integrityPlainArray', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: [1, 1, 1, 1, 1, 1, 1, 1] }).outputs[0]);
rec('F03.integrityInt8Array', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: Int8Array.from([1, 1, 1, 1, 1, 1, 1, 1]) }).outputs[0]);
rec('F03.integrityBooleanArray', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: [true, true, true, true, true, true, true, true] }).outputs[0]);
rec('F03.integrityGetterTofu', () => {
  let n = 0; const arr = { length: 8, get 0() { return n++ ? 2 : 1; } };
  for (let i = 1; i < 8; i++) arr[i] = 1;
  const r = evaluate('B0-8', p0, null, z, { A: 8, integrity: arr });
  return { output: r.outputs[0], outsideUnitRange: Math.abs(r.outputs[0]) > 1 };
});
/* continuation */
const pB1 = new Float64Array(202);
for (let i = 0; i < pB1.length; i++) pB1[i] = Math.sin(i * 0.37) * 0.2;
const devB1 = dev0({ activeHidden: 8 });
const st0 = { h: Float64Array.from([0.5, -0.4, 0.3, 0.2, 0.1, -0.1, 0.05, -0.05]), t: 3 };
const rc = persist.build({ kindId: 'B1-8', params: pB1, state: st0, development: devB1 });
const bk = persist.fromJSON(persist.toJSON(rc));
let a = { h: Float64Array.from(st0.h), t: st0.t }, b = bk.state, same = true, firstDiff = null;
for (let s = 0; s < 64; s++) {
  const v = new Float64Array(14);
  for (let i = 0; i < 14; i++) v[i] = Math.sin((s + 1) * (i + 3) * 0.11) * 0.8;
  const ra = evaluate('B1-8', pB1, a, v, { A: 8, integrity: bk.integrity });
  const rb = evaluate('B1-8', bk.params, b, v, { A: 8, integrity: bk.integrity });
  for (let h = 0; h < 8; h++) if (!Object.is(ra.state.h[h], rb.state.h[h]) && same) { same = false; firstDiff = ['h' + h, s]; }
  if ((!Object.is(ra.outputs[0], rb.outputs[0]) || !Object.is(ra.outputs[1], rb.outputs[1])) && same) { same = false; firstDiff = ['output', s]; }
  a = ra.state; b = rb.state;
}
out.probes['F03.continuation64Steps'] = { exact: same, firstDiff };
let ok = true; a = { h: Float64Array.from(st0.h), t: st0.t }; b = bk.state;
for (const A of [3, 6, 4, 8]) {
  const v = new Float64Array(14).fill(0.3);
  const ra = evaluate('B1-8', pB1, a, v, { A, integrity: bk.integrity });
  const rb = evaluate('B1-8', bk.params, b, v, { A, integrity: bk.integrity });
  for (let h = 0; h < 8; h++) if (!Object.is(ra.state.h[h], rb.state.h[h])) ok = false;
  a = ra.state; b = rb.state;
}
out.probes['F03.continuationAcrossWidths'] = { sequence: [3, 6, 4, 8], exact: ok };

/* ---------- F05: the realized-count loop and distinct-locus enumeration ---------- */
{
  const p = 0.02, n = 138;
  let realized = 0; const keys = new Set();
  for (let i = 0; i < n; i++) {
    const u = rng.draw('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null);
    keys.add('ff-shared|0|0|0|in,0,0|decision|null');
    realized += u < p ? 1 : 0;
  }
  const distinct = rng.draws('B0-8', 0);
  let realizedDistinct = 0;
  for (const [, v] of distinct) realizedDistinct += v[0] < p ? 1 : 0;
  out.probes['A00-F05'] = {
    loopIterations: n, distinctKeysInLoop: keys.size, realizedInLoop: realized,
    lociOfB08: rng.lociOf('B0-8').length,
    drawsB08: distinct.size,
    realizedOverDistinctLoci: realizedDistinct,
    drawsB1Z: rng.draws('B1-Z', 0).size,
    lociOfB1Z: rng.lociOf('B1-Z').length,
    lociR6: rng.lociOf('R6').length, lociF12: rng.lociOf('F12').length,
    expectedR6At002: rng.lociOf('R6').length * 0.02,
    expectedF12At002: rng.lociOf('F12').length * 0.02
  };
}

/* ---------- per-oracle digests, LF and CRLF ---------- */
{
  const orc = makeOracles();
  out.oracleDigests = { worktree: orc.digests, files: orc.files };
  const crypto = require('crypto');
  const crlf = {};
  for (const [fn, file] of Object.entries(orc.files)) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const i = src.indexOf('function ' + fn + '(');
    let j = src.indexOf('{', i), d = 0;
    for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) { j++; break; } } }
    const text = src.slice(i, j);
    crlf[fn] = crypto.createHash('sha256').update(text.replace(/\n/g, '\r\n'), 'utf8').digest('hex');
  }
  out.oracleDigests.crlf = crlf;
}

console.log(JSON.stringify(out, null, 2));
