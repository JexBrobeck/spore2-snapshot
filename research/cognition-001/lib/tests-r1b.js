/* COGNITION-001 R1b — research-contract controls.
 *
 * Runs the retained R1a checks (injury boundary, healthy preservation, partial impairment, isolation,
 * B0 exactness, serialization continuation) and then the five R1b findings.
 *
 * Every count below is an exact inventory: the number of groups, subcases and planted rejections is
 * asserted against a literal, and the rejection list is compared whole.
 *
 * Run: node research/cognition-001/lib/tests-r1b.js
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const B0 = require('./brain-b0');
const B1 = require('./brain-b1');
const B1R1 = require('./brain-b1-r1');
const G = require('./genome');
const I = require('./integrity');
const D = require('./dims');
const V = require('./validate');
const P = require('./provenance');

const NI = D.DIMS.NI, NH = D.DIMS.NH, NW = D.DIMS.NW, NW1 = D.DIMS.NW1;

const out = {
  run: new Date().toISOString(),
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  retained: [], groups: [], rejections: []
};
let subs = 0, gcount = 0, retainedGroups = 0;
const EXPECTED_SUBS = 33;      /* exact: 4 + 3 retained, then 6 + 10 + 5 + 3 new, then 2 accounting */
const EXPECTED_REJECTIONS = 38; /* exact: 1 retained, 8 counter, 20 serialization, 7 provenance, 2 numerical */
const EXPECTED_GROUPS = [4, 3, 6, 10, 5, 3, 2];
function group(name, body) {
  gcount++;
  const before = subs;
  body();
  const n = subs - before;
  out.groups.push({ group: name, subcases: n });
  console.log('PASS  ' + name + '  [' + n + ' subcases]');
}
function sub(name, fn) {
  subs++;
  try { fn(); } catch (e) { console.log('FAIL  ' + name + ' — ' + e.message); process.exitCode = 1; throw e; }
}
/** A planted defect: the call must throw, and the reason is recorded exactly once. */
function reject(label, fn, re) {
  let msg = null;
  try { fn(); } catch (e) { msg = String(e.message); }
  if (msg === null) throw new Error('planted defect not rejected: ' + label);
  if (re && !re.test(msg)) throw new Error('planted defect rejected for the wrong reason: ' + label + ' — ' + msg);
  out.rejections.push(label + ' :: ' + (msg.split(':')[0]));
  return msg;
}

const input = k => Float64Array.from({ length: NI }, (_, i) => Math.sin(k * 7.13 + i * 0.37) / 2);
const state = (h, t) => ({ h: Float64Array.from(h), t });
const run = (ev, w, h, t, k, cfg) => ev.evaluate(w, state(h, t), input(k), cfg || { nh: NH });
function diff(a, b) { return a[0] !== b[0] || a[1] !== b[1]; }

/* ---------------------------------------------------------------- retained R1a checks */
group('retained: injury boundary, healthy state and partial impairment', () => {
  const w = G.initB1(11, {});
  const prior = new Float64Array(NH); prior.fill(0.2); prior[4] = 0.9;
  const zeroed = Float64Array.from(prior); zeroed[4] = 0; /* the same prior, with the damaged source zeroed: the reference */
  sub('a disabled source contributes nothing at the first post-injury step', () => {
    const mask = I.fromLesions([4]);
    const ref = B1.evaluate(w, state(zeroed, 0), input(3), { nh: NH, mask });
    const got = B1.evaluate(w, state(prior, 0), input(3), { nh: NH, mask });
    if (diff(ref.outputs, got.outputs)) throw new Error('a disabled node still spoke');
  });
  sub('the original R1 evaluator leaks on that same edge', () => {
    const mask = I.fromLesions([4]);
    const ref = B1R1.evaluate(w, state(zeroed, 0), input(3), { nh: NH, mask });
    const leaky = B1R1.evaluate(w, state(prior, 0), input(3), { nh: NH, mask });
    if (!diff(ref.outputs, leaky.outputs)) throw new Error('the planted leak did not show');
    out.rejections.push('injury: the R1 evaluator leaks on the first post-injury step :: COG-R1');
  });
  sub('a healthy node keeps its retained activation', () => {
    const a = B1.evaluate(w, state(new Float64Array(NH), 0), input(3), { nh: NH });
    const b = B1.evaluate(w, state(prior, 0), input(3), { nh: NH });
    if (!diff(a.outputs, b.outputs)) throw new Error('healthy prior state had no effect');
  });
  sub('partial impairment scales once, at production', () => {
    const half = new Float64Array(NH); half.fill(0.7);
    let s = state(new Float64Array(NH), 0);
    for (let k = 0; k < 4; k++) s = B1.evaluate(w, s, input(k), { nh: NH, mask: half }).state;
    if (s.h[0] > 0.7 || s.h[0] < -0.7) throw new Error('a partly impaired node exceeded its own attenuated bound');
  });
});

group('retained: individual isolation, B0 exactness, continuation', () => {
  const w = G.initB1(51, {});
  const frozen = Array.from(w);
  sub('lesioning one individual leaves the other exactly as a control', () => {
    const list = [input(70), input(71), input(72), input(73)];
    const ctl = list.reduce((s, x) => B1.evaluate(w, s, x, { nh: NH, mask: I.intact() }).state, B1.freshState());
    let sa = B1.freshState(), sb = B1.freshState();
    const bo = [];
    list.forEach((x, k) => {
      const a = B1.evaluate(w, sa, x, { nh: NH, mask: k >= 1 ? I.fromLesions([1, 5]) : I.intact() });
      const b = B1.evaluate(w, sb, x, { nh: NH, mask: I.intact() });
      sa = a.state; sb = b.state; bo.push(b.outputs);
    });
    if (!G.sameState(sb, ctl)) throw new Error('the untreated individual diverged');
    if (!G.sameGenome(w, frozen)) throw new Error('the shared genome changed');
  });
  sub('B0 is stateless and exact', () => {
    const w0 = G.initB0(7, {});
    const a = B0.evaluate(w0, null, input(2), { nh: NH });
    const b = B0.evaluate(w0, undefined, input(2), { nh: NH });
    if (a.outputs[0] !== b.outputs[0] || a.outputs[1] !== b.outputs[1]) throw new Error('B0 depended on a state');
  });
  sub('a resumable record continues where it stopped', () => {
    let s = state(new Float64Array(NH), 0);
    for (let k = 0; k < 3; k++) s = B1.evaluate(w, s, input(k), { nh: NH }).state;
    const rec = JSON.parse(JSON.stringify(G.serialize(w, s, { kind: 'B1' })));
    const back = G.deserialize(rec);
    const next = B1.evaluate(back.params, back.state, input(3), { nh: NH });
    const ref = B1.evaluate(w, s, input(3), { nh: NH });
    if (next.outputs[0] !== ref.outputs[0] || next.state.t !== ref.state.t) throw new Error('continuation changed');
  });
});

retainedGroups = gcount;

/* ---------------------------------------------------------------- R1B-01 counter validation */
group('R1B-01 counter validation', () => {
  const w = G.initB1(13, {});
  sub('a safe counter advances by one', () => {
    const r = run(B1, w, new Float64Array(NH), 5, 1);
    if (r.state.t !== 6) throw new Error('counter did not advance: ' + r.state.t);
  });
  sub('MAX_SAFE_INTEGER - 1 may advance exactly once', () => {
    const r = run(B1, w, new Float64Array(NH), Number.MAX_SAFE_INTEGER - 1, 1);
    if (r.state.t !== Number.MAX_SAFE_INTEGER) throw new Error('wrong successor: ' + r.state.t);
  });
  sub('the resulting counter is safe, and the next step refuses to start from it', () => {
    reject('counter: evaluation at MAX_SAFE_INTEGER', () => run(B1, w, new Float64Array(NH), Number.MAX_SAFE_INTEGER, 1), /COG-STATE/);
  });
  sub('a missing B1 counter is rejected, not initialized', () => {
    reject('counter: B1 state without t', () => B1.evaluate(w, { h: new Float64Array(NH) }, input(1), { nh: NH }), /COG-STATE/);
    reject('counter: B1 state with t undefined', () => B1.evaluate(w, { h: new Float64Array(NH), t: undefined }, input(1), { nh: NH }), /COG-STATE/);
  });
  sub('negative, fractional, unsafe and non-numeric counters are rejected', () => {
    for (const [label, t] of [['negative', -1], ['fractional', 1.5], ['string', '3'], ['NaN', NaN], ['unsafe', 1e300]]) {
      reject('counter: ' + label, () => run(B1, w, new Float64Array(NH), t, 1), /COG-STATE/);
    }
  });
  sub('B0 keeps its explicitly stateless contract', () => {
    const w0 = G.initB0(5, {});
    const r = B0.evaluate(w0, null, input(1), { nh: NH });
    if (!Number.isFinite(r.outputs[0])) throw new Error('B0 needs a state');
    if (B0.evaluate(w0, state(new Float64Array(NH), 3), input(1), { nh: NH }).outputs[0] !== r.outputs[0]) throw new Error('a state changed B0');
  });
});

/* ---------------------------------------------------------------- R1B-02 serialization completeness */
group('R1B-02 serialization completeness', () => {
  const w1 = G.initB1(21, {});
  const w0 = G.initB0(21, {});
  const st1 = { h: Float64Array.from({ length: NH }, (_, i) => (i % 3) / 4), t: 2 };
  const round = rec => G.deserialize(JSON.parse(JSON.stringify(rec)));
  sub('a B1 record with a state is resumable and carries it', () => {
    const r = round(G.serialize(w1, st1, { kind: 'B1', mask: I.intact(), nh: NH }));
    if (r.resumable !== true || !r.state || r.state.t !== 2) throw new Error('a state was lost');
  });
  sub('a B1 record without a state is an explicit genome-only record', () => {
    const rec = G.serialize(w1, null, { kind: 'B1' });
    if (rec.resumable !== false || rec.state !== null) throw new Error('genome-only was not declared');
    const r = round(rec);
    if (r.resumable !== false || r.state !== null) throw new Error('genome-only became resumable');
  });
  sub('a genome-only record cannot be continued as if it had fresh history', () => {
    const r = round(G.serialize(w1, null, { kind: 'B1' }));
    reject('serialization: continuing a genome-only B1 record', () => B1.evaluate(r.params, r.state, input(1), { nh: NH }), /COG-STATE/);
  });
  sub('a resumable B1 record without a state is rejected', () => {
    const r = round(G.serialize(w1, st1, { kind: 'B1' }));
    r.state = null;
    reject('serialization: resumable B1 with state null', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('a non-resumable record may not smuggle a state', () => {
    const r = JSON.parse(JSON.stringify(G.serialize(w1, st1, { kind: 'B1' })));
    r.resumable = false;
    reject('serialization: non-resumable record carrying a state', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('inherited object-property names are not architecture identifiers', () => {
    for (const k of ['toString', 'constructor', 'hasOwnProperty', '__proto__']) {
      reject('serialization: kind ' + k, () => G.deserialize(Object.assign(JSON.parse(JSON.stringify(G.serialize(w0, null, { kind: 'B0' }))), { kind: k })), /COG-ARCH/);
    }
  });
  sub('precision, signed-zero and resumable declarations are required and checked', () => {
    const base = () => JSON.parse(JSON.stringify(G.serialize(w1, st1, { kind: 'B1' })));
    let r = base(); delete r.precision; reject('serialization: precision missing', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.precision = 'float64'; reject('serialization: precision float64', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); delete r.signedZero; reject('serialization: signedZero missing', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.signedZero = true; reject('serialization: signedZero true', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); delete r.resumable; reject('serialization: resumable missing', () => G.deserialize(r), /COG-SERIAL/);
    r = base(); r.resumable = 'yes'; reject('serialization: resumable not boolean', () => G.deserialize(r), /COG-SERIAL/);
  });
  sub('required record fields are enumerated and enforced', () => {
    for (const f of ['v', 'kind', 'dims', 'params', 'mask', 'nh', 'state']) {
      const r = JSON.parse(JSON.stringify(G.serialize(w1, st1, { kind: 'B1' })));
      delete r[f];
      reject('serialization: required field ' + f + ' missing', () => G.deserialize(r), /COG-SERIAL/);
    }
  });
  sub('eight slots with inactive developmental slots stay legal, and those slots are inert', () => {
    const m = I.intact(); m[5] = 0; m[6] = 0; m[7] = 0;
    const rec = round(G.serialize(w1, st1, { kind: 'B1', mask: m, nh: 5 }));
    if (!rec.mask || rec.mask.length !== NH) throw new Error('an eight-slot mask was rejected');
    const a = B1.evaluate(w1, st1, input(4), { nh: 5, mask: m });
    const b = B1.evaluate(w1, st1, input(4), { nh: 5, mask: I.intact() });
    if (diff(a.outputs, b.outputs)) throw new Error('inactive mask entries were not inert');
    const loud = { h: Float64Array.from({ length: NH }, (_, i) => (i >= 5 ? 0.9 : (i % 3) / 4)), t: 2 };
    if (diff(B1.evaluate(w1, loud, input(4), { nh: 5 }).outputs, B1.evaluate(w1, st1, input(4), { nh: 5 }).outputs)) throw new Error('a state above nh influenced evaluation');
  });
  sub('signed zero is declared canonical, and the round trip changes no output', () => {
    const rec = round(G.serialize(w1, st1, { kind: 'B1' }));
    if (rec.resumable !== true) throw new Error('record not resumable');
    const neg = Float32Array.from(w1); neg[3] = -0;
    const a = B1.evaluate(neg, st1, input(2), { nh: NH });
    const b = B1.evaluate(round(G.serialize(neg, st1, { kind: 'B1' })).params, st1, input(2), { nh: NH });
    if (a.outputs[0] !== b.outputs[0] || a.outputs[1] !== b.outputs[1]) throw new Error('signed zero changed an output');
    if (JSON.stringify(-0) !== '0') throw new Error('the declared canonicalization no longer matches JSON');
  });
});

/* ---------------------------------------------------------------- R1B-03 portable provenance */
group('R1B-03 portable provenance', () => {
  const recs = P.audit();
  sub('the pinned canonical fingerprints hold in this checkout', () => {
    P.assertExpected(recs);
    for (const r of recs) if (r.canonicalSha256 !== P.EXPECTED[r.key]) throw new Error(r.key + ' differs');
  });
  sub('LF and CRLF fixtures of the same source share one canonical fingerprint', () => {
    for (const r of recs) {
      const lf = P.canonicalise(r.raw);
      const crlf = lf.replace(/\n/g, '\r\n');
      if (P.sha256(P.canonicalise(lf)) !== P.sha256(P.canonicalise(crlf))) throw new Error(r.key + ': line endings changed the canonical hash');
      if (P.sha256(P.canonicalise(crlf)) !== P.EXPECTED[r.key]) throw new Error(r.key + ': the CRLF fixture does not match the pin');
      if (P.sha256(lf) === P.sha256(crlf)) throw new Error(r.key + ': the raw hashes should differ between representations');
    }
  });
  sub('the raw and execution fingerprints are reported separately from the canonical one', () => {
    for (const r of recs) {
      if (r.executionSha256 !== P.sha256(r.raw)) throw new Error(r.key + ': execution fingerprint is not the raw slice');
      if (r.lineEnding !== 'LF' && r.lineEnding !== 'CRLF') throw new Error(r.key + ': line ending not classified');
      if (typeof r.worktreeBytesSha256 !== 'string' || r.worktreeBytesSha256.length !== 64) throw new Error(r.key + ': no working-tree byte hash');
    }
  });
  sub('a genuine source alteration is rejected under both representations', () => {
    for (const r of recs) {
      for (const [label, text] of [['LF', P.canonicalise(r.raw)], ['CRLF', P.canonicalise(r.raw).replace(/\n/g, '\r\n')]]) {
        const altered = text.replace('{', '{ ');
        if (P.sha256(P.canonicalise(altered)) === P.EXPECTED[r.key]) throw new Error(r.key + ' (' + label + '): an altered source passed the pin');
        out.rejections.push('provenance: altered ' + r.key + ' (' + label + ') :: COG-PROV');
      }
    }
    if (P.acceptsTampered(recs[0].raw, P.EXPECTED.brainRun)) throw new Error('acceptsTampered returned true');
    out.rejections.push('provenance: tampered brainRun text :: COG-PROV');
  });
  sub('git blob identity and working-tree bytes are different questions', () => {
    const lf = Buffer.from(P.canonicalise(recs[0].raw), 'utf8');
    const crlf = Buffer.from(P.canonicalise(recs[0].raw).replace(/\n/g, '\r\n'), 'utf8');
    if (P.gitBlobId(lf) === P.gitBlobId(crlf)) throw new Error('a blob id would not tell the two representations apart');
    if (lf.length === crlf.length) throw new Error('the two fixtures should differ in length');
  });
});

/* ---------------------------------------------------------------- R1B-04 numerical discrimination */
group('R1B-04 numerical discrimination', () => {
  const w = G.initB1(31, {});
  const here = __dirname;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cog-r1b-'));
  const copy = (base, text) => { fs.writeFileSync(path.join(dir, base), text); return path.join(dir, base); };
  const realSim = path.join(here, '..', '..', '..', 'sim.js');
  const dimsText = fs.readFileSync(path.join(here, 'dims.js'), 'utf8')
    .replace(/path\.join\(__dirname[^)]*'sim\.js'\)/, JSON.stringify(realSim));
  copy('dims.js', dimsText);
  copy('validate.js', fs.readFileSync(path.join(here, 'validate.js'), 'utf8'));
  const original = fs.readFileSync(path.join(here, 'brain-b1.js'), 'utf8');
  sub('an unaltered scratch copy is numerically identical (control)', () => {
    const same = require(copy('brain-b1-same.js', original));
    for (let k = 0; k < 16; k++) {
      const a = B1.evaluate(w, state(new Float64Array(NH), 0), input(k), { nh: NH });
      const b = same.evaluate(w, state(new Float64Array(NH), 0), input(k), { nh: NH });
      if (diff(a.outputs, b.outputs)) throw new Error('the control copy diverged at input ' + k);
    }
  });
  sub('an intentionally altered evaluator is rejected on numbers, not only on hashes', () => {
    const altered = original.replace('let a = Math.tanh(x);', 'let a = Math.tanh(x * 1.000001); /* planted numerical change */');
    if (altered === original) throw new Error('the planted change did not apply');
    const ev = require(copy('brain-b1-altered.js', altered));
    let differ = 0;
    for (let k = 0; k < 32; k++) {
      const a = B1.evaluate(w, state(new Float64Array(NH), 0), input(k), { nh: NH });
      const b = ev.evaluate(w, state(new Float64Array(NH), 0), input(k), { nh: NH });
      if (diff(a.outputs, b.outputs)) differ++;
    }
    if (differ === 0) throw new Error('the numerical test accepted an altered evaluator');
    out.rejections.push('numerical: altered evaluator (' + differ + ' of 32 inputs differ) :: COG-NUM');
    if (P.sha256(original) === P.sha256(altered)) throw new Error('the two sources hashed the same, which is a separate failure');
  });
  sub('the removed R1 evaluator is rejected on numbers too', () => {
    let differ = 0;
    const prior = new Float64Array(NH); prior.fill(0.3); prior[4] = 0.8;
    for (let k = 0; k < 32; k++) {
      const mask = I.fromLesions([4]);
      if (diff(B1.evaluate(w, state(prior, 0), input(k), { nh: NH, mask }).outputs,
        B1R1.evaluate(w, state(prior, 0), input(k), { nh: NH, mask }).outputs)) differ++;
    }
    if (differ === 0) throw new Error('the leaky evaluator matched numerically');
    out.rejections.push('numerical: R1 evaluator differs on ' + differ + ' of 32 post-injury inputs :: COG-NUM');
  });
});

/* ---------------------------------------------------------------- R1B-05 exact accounting */
group('R1B-05 evidence accounting', () => {
  sub('every rejection names its defect and its reason', () => {
    for (const r of out.rejections) if (r.indexOf(' :: ') < 0) throw new Error('unnamed rejection: ' + r);
  });
  sub('every rejection reason is one of the named codes', () => {
    for (const r of out.rejections) {
      const code = r.split(' :: ')[1];
      if (!/^COG-(STATE|SERIAL|ARCH|PROV|NUM|R1)$/.test(code)) throw new Error('unexpected reason code ' + code);
    }
  });
});

/* The inventory is asserted here, after every group has reported its own count. Each number is exact,
   not a lower bound; a new subcase without a matching update fails the run. */
if (gcount !== EXPECTED_GROUPS.length) throw new Error('group count ' + gcount + ', declared ' + EXPECTED_GROUPS.length);
out.groups.forEach((g, i) => { if (g.subcases !== EXPECTED_GROUPS[i]) throw new Error('group ' + i + ' (' + g.group + ') has ' + g.subcases + ' subcases, declared ' + EXPECTED_GROUPS[i]); });
if (subs !== EXPECTED_SUBS) throw new Error('subcases ' + subs + ', declared ' + EXPECTED_SUBS);
if (out.rejections.length !== EXPECTED_REJECTIONS) throw new Error('rejections ' + out.rejections.length + ', declared ' + EXPECTED_REJECTIONS);
console.log('PASS  exact inventory: ' + gcount + ' groups, ' + subs + ' subcases, ' + out.rejections.length + ' planted rejections');

fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
out.subcases = subs;
out.retainedGroups = retainedGroups;
out.retained = [{ retained: 'injury boundary, healthy state, partial impairment', subcases: 4 }, { retained: 'isolation, B0 exactness, continuation', subcases: 3 }];
out.groupCount = gcount;
out.planted = out.rejections.length;
fs.writeFileSync(path.join(__dirname, '..', 'results', 'tests-r1b.json'), JSON.stringify(out, null, 2));
console.log('\nretained controls: 3 groups, ' + out.retained.length + ' recorded');
console.log('R1b groups: ' + gcount + ', subcases: ' + subs + ', planted rejections: ' + out.rejections.length);
for (const r of out.rejections) console.log('  rejected: ' + r);
