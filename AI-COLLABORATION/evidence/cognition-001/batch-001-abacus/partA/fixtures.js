/* BATCH-001-ABACUS / PART A — independent discriminating fixtures for the R1a defects.
 *
 * Frozen pin: 38e1ac2c78b87981cbcb6fb03f99d1d87c00781e. Scratch copy, outside the repository.
 * Independently authored: none of these fixtures is copied from tests-r1a.js.
 *
 * Each fixture records: expected, actual, the exact rejection reason (or its absence), and whether
 * it detects the defect it was written for. "DETECTS" means the fixture's assertion fails on the
 * current implementation, i.e. the defect is reproduced. Nothing is repaired.
 *
 * Run: node fixtures.js
 */
'use strict';
const R = 'C:/Users/Brendan/AppData/Local/Temp/batch-a/research/cognition-001/lib/';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');
const G = require(R + 'genome');
const B0 = require(R + 'brain-b0');
const B1 = require(R + 'brain-b1');
const I = require(R + 'integrity');
const V = require(R + 'validate');
const P = require(R + 'provenance');

const NH = 8, NW = 138, NW1 = 202;
const rows = [];
function rec(id, title, defect, expected, fn) {
  let actual, reason = null, ok;
  try { actual = fn(); ok = actual === expected; }
  catch (e) { actual = 'THREW'; reason = e.message; ok = expected === 'THREW'; }
  rows.push({ id, title, defect, expected, actual, reason, detects: !ok });
  console.log((ok ? 'as-expected ' : 'DETECTS     ') + id + '  ' + title);
  if (reason) console.log('             reason: ' + reason.slice(0, 120));
  else if (typeof actual === 'object') console.log('             actual: ' + JSON.stringify(actual).slice(0, 140));
  else console.log('             actual: ' + String(actual).slice(0, 140));
}
const inp = new Float64Array(14); inp[7] = 1; inp[0] = 0.4;
const st = (h, t) => ({ h: Float64Array.from(h), t: t === undefined ? 0 : t });
const zeros = [0, 0, 0, 0, 0, 0, 0, 0];
const w1 = G.initB1(31, {});
const w0 = G.initB0(31, {});
const recOf = (g, kind, state) => JSON.parse(JSON.stringify(G.serialize(g, state, { kind })));

/* ================================================================ D-1: counter range */
console.log('\n--- D-1 counter upper bound (RANGES.counter declares [0, MAX_SAFE_INTEGER]) ---');
const MSI = Number.MAX_SAFE_INTEGER;
rec('D1-a', 'MAX_SAFE_INTEGER-1 is accepted', 'D-1', 'accept', () => {
  B1.evaluate(w1, st(zeros, MSI - 1), inp, { nh: 8 }); return 'accept';
});
rec('D1-b', 'MAX_SAFE_INTEGER itself is accepted (the declared ceiling)', 'D-1', 'accept', () => {
  B1.evaluate(w1, st(zeros, MSI), inp, { nh: 8 }); return 'accept';
});
rec('D1-c', 'MAX_SAFE_INTEGER+1 (unsafe) must be REJECTED by the declared range', 'D-1', 'THREW', () => {
  B1.evaluate(w1, st(zeros, MSI + 1), inp, { nh: 8 }); return 'accept';
});
rec('D1-d', '2**53 (unsafe) must be REJECTED', 'D-1', 'THREW', () => {
  B1.evaluate(w1, st(zeros, 2 ** 53), inp, { nh: 8 }); return 'accept';
});
rec('D1-e', '1e21 (unsafe, integer-valued) must be REJECTED', 'D-1', 'THREW', () => {
  B1.evaluate(w1, st(zeros, 1e21), inp, { nh: 8 }); return 'accept';
});
rec('D1-f', 'checkCounter enforces its own declared upper bound', 'D-1', 'THREW', () => {
  V.checkCounter(MSI + 1, 't'); return 'accept';
});
rec('D1-g', 'increment from MAX_SAFE_INTEGER leaves the safe-integer range', 'D-1', 'reject-or-safe', () => {
  const o = B1.evaluate(w1, st(zeros, MSI), inp, { nh: 8 });
  return Number.isSafeInteger(o.state.t) ? 'safe' : 'UNSAFE t=' + o.state.t;
});
rec('D1-h', 'declared range matches enforced range', 'D-1', 'match', () => {
  let enforcedMax = null;
  for (const t of [MSI, MSI + 1, MSI + 2, 2 ** 60]) {
    try { V.checkCounter(t, 't'); enforcedMax = t; } catch (e) { break; }
  }
  return enforcedMax === V.RANGES.counter[1] ? 'match' : 'declared ' + V.RANGES.counter[1] + ', enforced max >= ' + enforcedMax;
});

/* ================================================================ D-2: missing / null counter */
console.log('\n--- D-2 missing and null B1 counters ---');
rec('D2-a', 'missing t must be REJECTED (module says nothing is coerced)', 'D-2', 'THREW', () => {
  B1.evaluate(w1, { h: new Float64Array(NH) }, inp, { nh: 8 }); return 'accept';
});
rec('D2-b', 't undefined must be REJECTED', 'D-2', 'THREW', () => {
  B1.evaluate(w1, { h: new Float64Array(NH), t: undefined }, inp, { nh: 8 }); return 'accept';
});
rec('D2-c', 't null is rejected (control: proves the two absences are treated differently)', 'D-2', 'THREW', () => {
  B1.evaluate(w1, { h: new Float64Array(NH), t: null }, inp, { nh: 8 }); return 'accept';
});
rec('D2-d', 'a missing counter is not silently defaulted to 0', 'D-2', 'no-default', () => {
  const o = B1.evaluate(w1, { h: new Float64Array(NH) }, inp, { nh: 8 });
  return o.state.t === 0 ? 'defaulted-to-0-then-1:' + o.state.t : 'other:' + o.state.t;
});
rec('D2-e', 'deserialize of a B1 record with no counter keeps it absent or rejects it', 'D-2', 'reject-or-absent', () => {
  const r = recOf(w1, 'B1', B1.freshState());
  delete r.state.t;
  const b = G.deserialize(r);
  return b.state && b.state.t === 0 ? 'coerced-to-0' : 'ok';
});

/* ================================================================ D-3: recurrent state on load */
console.log('\n--- D-3 missing / null / truncated recurrent state in deserialization ---');
rec('D3-a', 'a B1 record with state deleted must be REJECTED at load', 'D-3', 'THREW', () => {
  const r = recOf(w1, 'B1', B1.freshState()); delete r.state;
  G.deserialize(r); return 'accept';
});
rec('D3-b', 'a B1 record with state null must be REJECTED at load', 'D-3', 'THREW', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.state = null;
  G.deserialize(r); return 'accept';
});
rec('D3-c', 'a B1 record with state.h truncated must be REJECTED at load', 'D-3', 'THREW', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.state.h.pop();
  G.deserialize(r); return 'accept';
});
rec('D3-d', 'a loaded B1 record without state is usable by the evaluator', 'D-3', 'usable', () => {
  const r = recOf(w1, 'B1', B1.freshState()); delete r.state;
  const b = G.deserialize(r);
  B1.evaluate(b.params, b.state, inp, { nh: 8 }); return 'usable';
});
rec('D3-e', 'a state carrying NaN is rejected as a SERIALIZATION error, not deferred to evaluation', 'D-3', 'COG-SERIAL', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.state.h[2] = NaN;
  try { G.deserialize(r); } catch (e) { return e.message.startsWith('COG-SERIAL') ? 'COG-SERIAL' : 'deferred:' + e.message.slice(0, 40); }
  return 'accept';
});

/* ================================================================ D-4: declarations */
console.log('\n--- D-4 contradictory precision and signed-zero declarations ---');
rec('D4-a', 'a record declaring signedZero=true is REJECTED (code cannot preserve it)', 'D-4', 'THREW', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.signedZero = true;
  G.deserialize(r); return 'accept';
});
rec('D4-b', 'a record declaring signedZero=false is accepted (control)', 'D-4', 'accept', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.signedZero = false;
  G.deserialize(r); return 'accept';
});
rec('D4-c', 'a record declaring a precision other than float32 is REJECTED', 'D-4', 'THREW', () => {
  const r = recOf(w1, 'B1', B1.freshState()); r.precision = 'float64';
  G.deserialize(r); return 'accept';
});
rec('D4-d', 'the declared signed-zero policy is enforced rather than recorded', 'D-4', 'enforced', () => {
  return G.SIGNED_ZERO.preserved === false ? 'declared-false-unenforced' : 'other';
});
rec('D4-e', '-0 in params round-trips to +0 (numerically harmless, declared)', 'D-4', 'accept', () => {
  const wz = Float32Array.from(w1); wz[5] = -0;
  const rt = G.deserialize(recOf(wz, 'B1', null));
  return Object.is(rt.params[5], -0) ? 'preserved' : 'canonicalised';
});

/* ================================================================ architecture identifiers */
console.log('\n--- unsupported architecture identifiers, including inherited property names ---');
const ownOnly = ['B0', 'B1'];
for (const kind of ['toString', 'constructor', '__proto__', 'valueOf', 'hasOwnProperty']) {
  rec('ARCH-' + kind, 'kind "' + kind + '" must be REJECTED as an unsupported identifier', 'D-8', 'COG-ARCH', () => {
    const r = recOf(w0, 'B0');
    r.kind = kind;
    const want = G.KINDS[kind];       /* an inherited name resolves to a non-number through the prototype */
    r.dims.NW = want;
    r.params = new Array(NW).fill(0.1);
    r.mask = null; r.state = null;
    try { G.deserialize(r); return 'accept'; }
    catch (e) { return e.message.startsWith('COG-ARCH') ? 'COG-ARCH' : 'other:' + e.message.slice(0, 40); }
  });
}
rec('ARCH-serialize-toString', 'serialize with kind "toString" must be REJECTED', 'D-8', 'THREW', () => {
  G.serialize(w0, null, { kind: 'toString' }); return 'accept';
});
rec('ARCH-proto-of-KINDS', 'KINDS has only its own two keys', 'D-8', 'own-only', () => {
  const keys = Object.keys(G.KINDS).sort().join(',');
  return keys === 'B0,B1' ? 'own-only' : 'own keys=' + keys;
});
rec('ARCH-inherited-resolves', 'an inherited name resolves through KINDS (the root cause)', 'D-8', 'no-resolve', () => {
  const v = G.KINDS['toString'];
  return typeof v === 'function' ? 'resolves-to-function' : 'no-resolve';
});

/* ================================================================ provenance: LF vs CRLF, blob identity */
console.log('\n--- identical pinned source under LF and CRLF; Git object vs working-tree blob ---');
const PIN = '38e1ac2c78b87981cbcb6fb03f99d1d87c00781e';
const WT = 'C:/Users/Brendan/AppData/Local/Temp/batch-a';
function sliceOf(text, name) {
  const s = text.indexOf('function ' + name + '(');
  let i = text.indexOf('{', s), d = 0;
  for (; i < text.length; i++) { const c = text[i]; if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { i++; break; } } }
  return text.slice(s, i);
}
const lfSim = cp.execSync('git cat-file blob ' + PIN + ':sim.js', { cwd: WT, encoding: 'utf8', maxBuffer: 1 << 26 });
const crlfSim = lfSim.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
const lfFn = sliceOf(lfSim, 'brainRun'), crlfFn = sliceOf(crlfSim, 'brainRun');
rec('PROV-a', 'LF and CRLF forms of the pinned brainRun are identical after canonicalisation', 'none', 'identical', () => {
  return P.canonicalise(lfFn) === P.canonicalise(crlfFn) ? 'identical' : 'DIFFER';
});
rec('PROV-b', 'the raw fingerprints of the two forms DIFFER (they are checkout-dependent)', 'none', 'differ', () => {
  return P.sha256(lfFn) !== P.sha256(crlfFn) ? 'differ' : 'same';
});
rec('PROV-c', 'the canonical fingerprint is the value the tests pin', 'none', 'pinned', () => {
  return P.sha256(P.canonicalise(lfFn)) === P.EXPECTED.brainRun ? 'pinned' : 'MISMATCH';
});
rec('PROV-d', 'the CRLF raw fingerprint is the value R1 recorded', 'none', 'recorded', () => {
  return P.sha256(crlfFn) === P.EXPECTED.brainRunRawCRLF ? 'recorded' : 'MISMATCH';
});
rec('PROV-e', 'Git object identity of sim.js equals the pinned blob', 'D-6', 'match', () => {
  const pinned = cp.execSync('git rev-parse ' + PIN + ':sim.js', { cwd: WT, encoding: 'utf8' }).trim();
  const blob = P.gitBlobId(fs.readFileSync(path.join(WT, 'sim.js')));
  return pinned === blob ? 'match' : 'pinned ' + pinned + ' vs working-tree ' + blob;
});
rec('PROV-f', 'the blob id recorded by provenance.audit() is a Git object identity', 'D-6', 'match', () => {
  const r = P.audit().find(x => x.key === 'brainRun');
  const pinned = cp.execSync('git rev-parse ' + PIN + ':sim.js', { cwd: WT, encoding: 'utf8' }).trim();
  return r.gitBlobId === pinned ? 'match' : 'audit ' + r.gitBlobId.slice(0, 12) + ' vs pinned ' + pinned.slice(0, 12);
});
rec('PROV-g', 'a CRLF working tree produces a different blob id from the pinned object', 'D-6', 'differ', () => {
  const pinned = cp.execSync('git rev-parse ' + PIN + ':sim.js', { cwd: WT, encoding: 'utf8' }).trim();
  const crlfBlob = P.gitBlobId(Buffer.from(crlfSim, 'utf8'));
  return crlfBlob !== pinned ? 'differ' : 'same';
});

/* ================================================================ numerical discrimination by output */
console.log('\n--- an independently altered evaluator must be caught by output equivalence ---');
const BRAIN = { NI: 14, NH: 8, NO: 2, NW };
function mk(text) {
  const _bh = new Float64Array(8), _bo = [0, 0];
  const fn = new Function('BRAIN', '_bh', '_bo', text + '\nreturn brainRun;')(BRAIN, _bh, _bo);
  return (p, i, n) => { fn(p, i, n); return [_bo[0], _bo[1]]; };
}
const pinEval = mk(lfFn);
const alterations = {
  'output-1 scaled by 0.999999': t => t.replace('_bo[1] = 1 / (1 + Math.exp(-b));', '_bo[1] = 1 / (1 + Math.exp(-b)) * 0.999999;'),
  'tanh replaced by a sign-preserving approximation': t => t.replace('_bh[h] = Math.tanh(x);', '_bh[h] = Math.tanh(x + 1e-12);'),
  'accumulation order reversed': t => t.replace('for (let i = 0; i < NI; i++) x += w[h * NI + i] * inp[i];', 'for (let i = NI - 1; i >= 0; i--) x += w[h * NI + i] * inp[i];'),
  'output bias dropped': t => t.replace('let a = w[NW - 2],', 'let a = 0,'),
  'inactive slots not cleared': t => t.replace('for (let h = 0; h < NH; h++) _bh[h] = 0;', 'for (let h = 0; h < nh; h++) _bh[h] = 0;')
};
for (const [label, fn2] of Object.entries(alterations)) {
  const altered = fn2(lfFn);
  rec('DISC-' + label.split(' ')[0], 'alteration "' + label + '" is detected by output equivalence', 'none', 'detected', () => {
    if (altered === lfFn) return 'ALTERATION-DID-NOT-APPLY';
    const alt = mk(altered);
    let differs = 0;
    for (let k = 0; k < 200; k++) {
      const r = G.rng(k + 1);
      const p = new Float32Array(NW); for (let i = 0; i < NW; i++) p[i] = r() * 6 - 3;
      const v = new Float64Array(14); for (let i = 0; i < 14; i++) v[i] = r() * 2 - 1; v[7] = 1;
      const a = pinEval(p, v, 8), b = alt(p, v, 8);
      if (!(Object.is(a[0], b[0]) && Object.is(a[1], b[1]))) differs++;
    }
    return differs > 0 ? 'detected in ' + differs + '/200' : 'UNDETECTED';
  });
}
rec('DISC-identical', 'an unaltered copy is NOT flagged (control against false positives)', 'none', 'not-detected', () => {
  const same = mk(lfFn);
  let differs = 0;
  for (let k = 0; k < 200; k++) {
    const r = G.rng(k + 1);
    const p = new Float32Array(NW); for (let i = 0; i < NW; i++) p[i] = r() * 6 - 3;
    const v = new Float64Array(14); for (let i = 0; i < 14; i++) v[i] = r() * 2 - 1; v[7] = 1;
    const a = pinEval(p, v, 8), b = same(p, v, 8);
    if (!(Object.is(a[0], b[0]) && Object.is(a[1], b[1]))) differs++;
  }
  return differs === 0 ? 'not-detected' : 'FALSE-POSITIVE ' + differs;
});

/* ================================================================ F-5 contract: inert inactive masks */
console.log('\n--- accepted contract: an eight-slot mask with valid inactive entries is inert (not rejected) ---');
rec('F5-a', 'an inactive mask entry of 0 and of 1 give identical output at nh=4', 'none', 'identical', () => {
  const a = B1.evaluate(w1, B1.freshState(), inp, { nh: 4, mask: I.fromLesions([{ node: 6, value: 0 }]) });
  const b = B1.evaluate(w1, B1.freshState(), inp, { nh: 4, mask: I.fromLesions([{ node: 6, value: 1 }]) });
  return Object.is(a.outputs[0], b.outputs[0]) && Object.is(a.outputs[1], b.outputs[1]) ? 'identical' : 'DIFFER';
});
rec('F5-b', 'an inactive mask entry is accepted (not rejected) at load', 'none', 'accept', () => {
  G.deserialize(recOf(w1, 'B1', B1.freshState()).constructor === Object
    ? JSON.parse(JSON.stringify(G.serialize(w1, B1.freshState(), { kind: 'B1', mask: I.fromLesions([{ node: 6, value: 0 }]), nh: 4 })))
    : null);
  return 'accept';
});
rec('F5-c', 'an out-of-range mask value is rejected even when inactive', 'none', 'THREW', () => {
  I.fromLesions([{ node: 6, value: 2 }]); return 'accept';
});

/* ================================================================ summary */
const detects = rows.filter(r => r.detects);
console.log('\n' + rows.length + ' fixtures; ' + detects.length + ' detect a defect:');
for (const r of detects) console.log('  ' + r.id + ' (' + r.defect + ')  expected ' + r.expected + ', actual ' + (r.reason ? 'THREW: ' + r.reason.slice(0, 70) : String(r.actual).slice(0, 70)));
fs.writeFileSync(path.join(__dirname, 'fixtures-results.json'), JSON.stringify({ pin: PIN, node: process.version, platform: process.platform, rows }, null, 2));
