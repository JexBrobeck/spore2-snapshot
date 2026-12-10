'use strict';
/* AD-D048 — final A00 independent regression. R1-R5 and P1-P5, P7.
 * cwd = the implementation pin worktree. Every measurement is a direct call on the source as it stands.
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const R = p => require(path.join(ROOT, 'research', 'cognition-a00-001', p));
const { getKind } = R('lib/registry.js');
const { offsets, counts } = R('lib/layout.js');
const { evaluate } = R('lib/evaluator.js');
const persist = R('lib/persistence.js');
const obs = R('lib/observation.js');
const rng = R('lib/locus-rng.js');
const plants = R('lib/plants.js');
const layout = R('lib/layout.js');
const { loadAltered } = R('tests/plant-source.js');

const out = { tree: ROOT, checks: {} };
const rec = (id, f) => {
  try { out.checks[id] = { verdict: 'PASS', value: f() }; }
  catch (e) { out.checks[id] = { verdict: 'REFUSED', code: e.code || 'UNCAUGHT', message: String(e.message).slice(0, 200) }; }
};

/* ---------- shared fixtures ---------- */
const DEV = o => Object.assign({ contractId: 'matched-solitary', contractVersion: 1,
  allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: 8 }, o);
const kb = getKind('B0-8');
const p0 = () => { const p = new Float64Array(kb.parameterCount); for (let i = 0; i < p.length; i++) p[i] = Math.sin(i * 0.37) * 0.2; return p; };
const z14 = () => new Float64Array(14);
const buildB = (integ, dev) => persist.build({ kindId: 'B0-8', params: new Float32Array(kb.parameterCount), state: null, development: dev || DEV({}), integrity: integ });

/* ================= R1 — strict integrity entry validation ================= */
{
  const rows = {
    'nulls': [null, null, null, null, null, null, null, null],
    'numeric-strings': ['1', '1', '1', '1', '1', '1', '1', '1'],
    'booleans': [true, true, true, true, true, true, true, true],
    'mixed': [1, '1', true, 1, null, 1, 1, 1],
    'out-of-range': [2, 1, 1, 1, 1, 1, 1, 1],
    'nan': [NaN, 1, 1, 1, 1, 1, 1, 1],
    'infinity': [Infinity, 1, 1, 1, 1, 1, 1, 1],
    'short': [1, 1, 1]
  };
  for (const [name, v] of Object.entries(rows)) rec('R1a.build ' + name, () => buildB(v).integrity);
  rec('R1a.build number 8', () => buildB(8).integrity);
  rec('R1a.build valid Float64Array', () => Array.from(buildB(new Float64Array(8).fill(0.5)).integrity));
  rec('R1a.build valid plain array', () => Array.from(buildB([0, 1, 0.5, 1, 1, 1, 1, 1]).integrity));
  rec('R1b.roundtrip valid mask', () => {
    const r = buildB(new Float64Array(8).fill(0.25));
    const back = persist.fromJSON(persist.toJSON(r));
    return { built: Array.from(r.integrity), restored: Array.from(back.integrity), equal: Array.from(r.integrity).every((v, i) => Object.is(v, back.integrity[i])) };
  });
  rec('R1b.roundtrip minus-zero entry', () => {
    const m = new Float64Array(8).fill(1); m[3] = -0;
    const r = buildB(m);
    const back = persist.fromJSON(persist.toJSON(r));
    return { built: Array.from(r.integrity).map(String), restored: Array.from(back.integrity).map(String), minusZeroInText: persist.toJSON(r).includes('-0') };
  });
  /* a hand-written record that carries malformed entries must be refused on load, not coerced */
  rec('R1b.load malformed record (nulls)', () => {
    const r = buildB(new Float64Array(8).fill(1));
    const j = JSON.parse(persist.toJSON(r)); j.integrity = [null, null, null, null, null, null, null, null];
    return Array.from(persist.fromJSON(JSON.stringify(j)).integrity);
  });
  rec('R1b.load malformed record (strings)', () => {
    const r = buildB(new Float64Array(8).fill(1));
    const j = JSON.parse(persist.toJSON(r)); j.integrity = ['1', '1', '1', '1', '1', '1', '1', '1'];
    return Array.from(persist.fromJSON(JSON.stringify(j)).integrity);
  });
  rec('R1c.evaluate strings', () => evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: ['1', '1', '1', '1', '1', '1', '1', '1'] }).outputs[0]);
  rec('R1c.evaluate booleans', () => evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: [true, true, true, true, true, true, true, true] }).outputs[0]);
  rec('R1c.evaluate nulls', () => evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: [null, null, null, null, null, null, null, null] }).outputs[0]);
  rec('R1c.evaluate valid', () => evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: new Float64Array(8).fill(1) }).outputs[0]);
}

/* ================= R2 — evaluator single-capture ================= */
{
  const makeGetter = log => { let n = 0; const a = { length: 8 }; for (let i = 0; i < 8; i++) {
    Object.defineProperty(a, i, { enumerable: true, get() { log.push(i); if (i === 0) return n++ === 0 ? 1 : 2; return 1; } }); } return a; };
  rec('R2a.getter read count', () => {
    const log = [];
    try { evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: makeGetter(log) }); }
    catch (e) { return { refused: e.code, reads: log.length, perEntry: log.slice(0, 20) }; }
    return { refused: null, reads: log.length, perEntry: log.slice(0, 20) };
  });
  rec('R2b.getter output equals captured-mask output', () => {
    const log = [];
    let got = null, code = null;
    try { got = evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: makeGetter(log) }).outputs[0]; } catch (e) { code = e.code; }
    const captured = evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: new Float64Array(8).fill(1) }).outputs[0];
    const second = evaluate('B0-8', p0(), null, z14(), { A: 8, integrity: Float64Array.from([2, 1, 1, 1, 1, 1, 1, 1]) });
    return { got, code, capturedMaskOutput: captured, getterReads: log.length, secondReadReachable: got !== null && got !== captured };
  });
  /* persistence must also read once */
  rec('R2a.persist getter read count', () => {
    const log = [];
    try { buildB(makeGetter(log)); } catch (e) { return { refused: e.code, reads: log.length }; }
    return { refused: null, reads: log.length };
  });
}

/* ================= R3 — descriptor reconstruction + continuation ================= */
{
  rec('R3a.roundtrip every descriptor field', () => {
    const dev = DEV({ activeHidden: 3, traceSpanSeconds: 2, social: 1, contractVersion: 1 });
    const r = buildB(new Float64Array(8).fill(1), dev);
    const back = persist.fromJSON(persist.toJSON(r));
    const fields = ['contractId', 'contractVersion', 'allowedSensors', 'traceSpanSeconds', 'social'];
    const cmp = {};
    for (const f of fields) cmp[f] = { built: r.development[f], restored: back.record.development[f], equal: JSON.stringify(r.development[f]) === JSON.stringify(back.record.development[f]) };
    return { fields: cmp, activeHiddenRoot: { built: r.activeHidden, restored: back.record.activeHidden, equal: Object.is(r.activeHidden, back.record.activeHidden) }, developmentHasActiveHidden: Object.prototype.hasOwnProperty.call(back.record.development, 'activeHidden') };
  });
  rec('R3b.continuation 64 steps, widths 3->6->4->8', () => {
    const kz = getKind('B1-8');
    const p = new Float64Array(kz.parameterCount);
    for (let i = 0; i < p.length; i++) p[i] = Math.sin(i * 0.61) * 0.3;
    const integ = new Float64Array(kz.H).fill(1);
    const vals = i => { const v = new Float64Array(14); for (let j = 0; j < 14; j++) v[j] = Math.sin(i * 0.7 + j) * 0.4; return v; };
    let h = new Float64Array(8); for (let j = 0; j < 8; j++) h[j] = 0.1 * (j + 1);
    const start = { h: Float64Array.from(h), t: 0 };
    const rec0 = persist.build({ kindId: 'B1-8', params: Float32Array.from(p), state: start, development: DEV({ activeHidden: 8 }), integrity: integ });
    const restored = persist.fromJSON(persist.toJSON(rec0));
    const widths = [3, 6, 4, 8];
    let a = { h: Float64Array.from(h), t: 0 }, b = { h: Float64Array.from(restored.state.h), t: restored.state.t };
    let firstDiff = null;
    for (let s = 0; s < 64; s++) {
      const A = widths[Math.floor(s / 16)];
      const va = evaluate('B1-8', p, a, vals(s), { A, integrity: integ });
      const vb = evaluate('B1-8', Float64Array.from(restored.params), b, vals(s), { A, integrity: integ });
      if (!Object.is(va.outputs[0], vb.outputs[0]) || !Object.is(va.outputs[1], vb.outputs[1])) { firstDiff = { step: s, outputs: [va.outputs[0], vb.outputs[0]] }; break; }
      for (let j = 0; j < 8; j++) if (!Object.is(va.state.h[j], vb.state.h[j])) { firstDiff = { step: s, slot: j }; break; }
      if (firstDiff) break;
      a = va.state; b = vb.state;
    }
    return { steps: 64, widths, firstDiff, exact: firstDiff === null };
  });
}

/* ================= R4 — actual defective layout / arithmetic / randomness ================= */
{
  const expectCounts = { 'B0-8': 138, 'B1-8': 202, 'R6': 140, 'F12': 206, 'B1-Z': 202 };
  const kinds = ['B0-8', 'B1-8', 'R6', 'F12', 'B1-Z'];
  const layoutPredicate = (impl, id) => {
    const k = getKind(id); const c = impl.counts(k.H, k.recurrence); const o = impl.offsets(k.H);
    const bad = [];
    if (c.ff !== 17 * k.H + 2) bad.push('ff');
    if (c.total !== expectCounts[id]) bad.push('total');
    if (k.parameterCount !== c.total) bad.push('registry');
    if (o.BH !== 14 * k.H) bad.push('BH');
    if (o.HO !== 15 * k.H) bad.push('HO');
    if (o.BO !== 17 * k.H) bad.push('BO');
    if (o.REC !== 17 * k.H + 2) bad.push('REC');
    if (impl.locusIndex(id, ['in', k.H - 1, 13]) !== (k.H - 1) * 14 + 13) bad.push('lastLocus');
    return bad;
  };
  rec('R4a.control unaltered layout', () => { const bad = {}; for (const id of kinds) { const b = layoutPredicate(layout, id); if (b.length) bad[id] = b; } return { kinds: kinds.length, failures: bad }; });
  rec('R4a.noop layout earns no credit', () => { const n = loadAltered(require.resolve(path.join(ROOT, 'research/cognition-a00-001/lib/layout.js')), []); const bad = {}; for (const id of kinds) { const b = layoutPredicate(n.exports, id); if (b.length) bad[id] = b; } return { edits: n.edits, sameSource: n.sourceSha256 === n.originalSha256, failures: bad }; });
  for (const [name, edits] of [
    ['ff 17H+1', [{ before: 'const ff = 17 * H + 2;', after: 'const ff = 17 * H + 1;' }]],
    ['BO +1', [{ before: 'BO: (NI + 3) * H,', after: 'BO: (NI + 3) * H + 1,' }]],
    ['IH stride NI+1', [{ before: 'return o.IH + h * NI + i;', after: 'return o.IH + h * (NI + 1) + i;' }]]
  ]) rec('R4a.mutation ' + name, () => { const m = loadAltered(require.resolve(path.join(ROOT, 'research/cognition-a00-001/lib/layout.js')), edits); const bad = {}; for (const id of kinds) { const b = layoutPredicate(m.exports, id); if (b.length) bad[id] = b; } return { edits: m.edits, detectedFor: Object.keys(bad), sourceChanged: m.sourceSha256 !== m.originalSha256 }; });

  const frames = plants.frames();
  rec('R4b.variants', () => {
    const r = { frames: frames.length, noop: plants.compareRun('noop', frames).mismatches, variants: {} };
    for (const name of Object.keys(plants.VARIANTS)) r.variants[name] = plants.compareRun(name, frames).mismatches;
    r.detected = Object.values(r.variants).filter(v => v > 0).length;
    return r;
  });

  rec('R4c.control real rng', () => {
    const a = rng.draws('B0-8', 0), b = rng.draws('B0-8', 1);
    const order = rng.lociOf('B0-8');
    const fwd = rng.draws('B0-8', 0, order), rev = rng.draws('B0-8', 0, order.slice().reverse());
    let orderStable = fwd.size === rev.size;
    for (const [k, v] of fwd) { const w = rev.get(k); if (!w || !Object.is(v[0], w[0]) || !Object.is(v[1], w[1])) orderStable = false; }
    let shared = 0; for (const k of a.keys()) if (b.has(k)) shared++;
    return { proposal0Keys: a.size, proposal1Keys: b.size, shared, orderStable };
  });
  const RNG = require.resolve(path.join(ROOT, 'research/cognition-a00-001/lib/locus-rng.js'));
  const orderIndependence = (impl, id) => { const order = impl.lociOf(id); const f = impl.draws(id, 0, order), r = impl.draws(id, 0, order.slice().reverse()); let ok = f.size === r.size; for (const [k, v] of f) { const w = r.get(k); if (!w || !Object.is(v[0], w[0]) || !Object.is(v[1], w[1])) ok = false; } return ok; };
  const distinctProposalKeys = (impl, id) => { const a = impl.draws(id, 0), b = impl.draws(id, 1); let s = 0; for (const k of a.keys()) if (b.has(k)) s++; return s; };
  rec('R4c.mutation sequential cursor', () => {
    const m = loadAltered(RNG, [
      { before: 'function draw(role, rep, gen, proposal, locus, lane, arch) {', after: 'let CURSOR = 0;\nfunction draw(role, rep, gen, proposal, locus, lane, arch) {' },
      { before: '  return variate(sha256(keyBytes(role, rep, gen, proposal, locus, lane, arch)));', after: '  return variate(sha256(keyBytes(role, rep, gen, proposal, locus, lane, arch + ":cursor" + (++CURSOR))));' }
    ]);
    return { edits: m.edits, orderStableB08: orderIndependence(m.exports, 'B0-8'), orderStableB18: orderIndependence(m.exports, 'B1-8') };
  });
  rec('R4c.mutation proposal key reuse', () => {
    const m = loadAltered(RNG, [{ before: '  const parts = [DOMAIN, PROTOCOL, role, rep, gen, proposal, locus, lane, arch];', after: '  const parts = [DOMAIN, PROTOCOL, role, rep, gen, 0, locus, lane, arch];' }]);
    return { edits: m.edits, sharedKeysB08: distinctProposalKeys(m.exports, 'B0-8'), sharedKeysB18: distinctProposalKeys(m.exports, 'B1-8') };
  });
  rec('R4c.noop rng earns no credit', () => { const n = loadAltered(RNG, []); return { edits: n.edits, sameSource: n.sourceSha256 === n.originalSha256, orderStable: orderIndependence(n.exports, 'B0-8'), shared: distinctProposalKeys(n.exports, 'B0-8') }; });
}

/* ================= R5 — signed-zero output discrimination, candidate vs production ================= */
{
  const k = getKind('B0-8'), o = offsets(k.H);
  const mk = () => { const p = new Float64Array(k.parameterCount); p[o.BO] = -0; for (let h = 0; h < k.H; h++) p[o.HO + h] = -0; return p; };
  const { makeOracles } = R('lib/oracle.js');
  const oracles = makeOracles();
  rec('R5a.candidate and all three production paths return -0', () => {
    const p = mk(), v = z14();
    const ours = evaluate('B0-8', p, null, v, { A: 8, integrity: new Float64Array(8).fill(1) }).outputs;
    const prod = oracles.run(p, v, 8);
    const paths = {};
    for (const fn of Object.keys(prod)) paths[fn] = { turn: String(prod[fn][0]), isMinusZero: Object.is(prod[fn][0], -0), thrust: prod[fn][1] };
    return { candidateTurn: String(ours[0]), candidateIsMinusZero: Object.is(ours[0], -0), paths, absDiffCandidateVsProd: Math.abs(ours[0] - prod[Object.keys(prod)[0]][0]), toleranceBlind: Math.abs(0 - (-0)) === 0 };
  });
  rec('R5b.zero-sign collapse is distinguished', () => {
    const EVAL = require.resolve(path.join(ROOT, 'research/cognition-a00-001/lib/evaluator.js'));
    const c = loadAltered(EVAL, [{ before: 'const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];', after: 'const outputs = [Math.tanh(turn) || 0, 1 / (1 + Math.exp(-thrust))];' }]);
    const p = mk(), v = z14();
    const exact = evaluate('B0-8', p, null, v, { A: 8, integrity: new Float64Array(8).fill(1) }).outputs;
    const got = c.exports.evaluate('B0-8', p, null, v, { A: 8, integrity: new Float64Array(8).fill(1) }).outputs;
    return { edits: c.edits, absDiff: Math.abs(got[0] - exact[0]), objectIsDistinguishes: !Object.is(got[0], exact[0]), toleranceDistinguishes: !(Math.abs(got[0] - exact[0]) === 0) };
  });
  rec('R5c.persistence canonicalises -0 without changing any other field', () => {
    const r = persist.build({ kindId: 'B0-8', params: new Float32Array(k.parameterCount), state: null, development: DEV({}), integrity: new Float64Array(8).fill(1) });
    const text = persist.toJSON(r);
    const back = persist.fromJSON(text);
    return { textHasMinusZero: text.includes('-0'), paramsEqual: Array.from(back.params).every((v, i) => Object.is(v, r.params[i])) };
  });
}

/* ================= P1 — B1-Z frozen block ================= */
{
  const kz = getKind('B1-Z'), H = kz.H, o = offsets(H);
  const integ = new Float64Array(H).fill(1);
  const base = new Float32Array(kz.parameterCount);
  for (let i = 0; i < base.length; i++) base[i] = Math.sin(i * 0.37) * 0.2;
  for (let i = o.REC; i < base.length; i++) base[i] = 0;
  const retained = { h: Float64Array.from([0.5, -0.4, 0.3, 0.2, 0.1, -0.1, 0.05, -0.05]), t: 3 };
  const dev = DEV({ activeHidden: H, traceSpanSeconds: 5 });
  rec('P1.zeroed control', () => evaluate('B1-Z', base, retained, z14(), { A: H, integrity: integ }).outputs);
  for (const [label, set] of [['rec[0][1]=0.25', p => { p[o.REC + 1] = 0.25; }], ['rec[7][7]=0.5', p => { p[o.REC + 7 * H + 7] = 0.5; }], ['rec[3][3]=-1e-12', p => { p[o.REC + 3 * H + 3] = -1e-12; }], ['rec[0][1]=-0', p => { p[o.REC + 1] = -0; }], ['rec[0][1]=1e-30', p => { p[o.REC + 1] = 1e-30; }]]) {
    const p = Float32Array.from(base); set(p);
    rec('P1.evaluate ' + label, () => evaluate('B1-Z', p, retained, z14(), { A: H, integrity: integ }).outputs);
    rec('P1.persist ' + label, () => persist.build({ kindId: 'B1-Z', params: p, state: retained, development: dev }).kind);
  }
  rec('P1.partial prefix A=3', () => { const r = {}; for (const [d, s] of [[0, 1], [2, 1], [7, 1], [5, 2]]) { const p = Float32Array.from(base); p[o.REC + d * H + s] = 0.25; try { evaluate('B1-Z', p, retained, z14(), { A: 3, integrity: integ }); r['rec[' + d + '][' + s + ']'] = 'ACCEPT'; } catch (e) { r['rec[' + d + '][' + s + ']'] = e.code; } } return r; });
  rec('P1.zeroed B1-Z equals B1-8', () => { const a = evaluate('B1-Z', base, retained, z14(), { A: H, integrity: integ }).outputs; const b = evaluate('B1-8', base, retained, z14(), { A: H, integrity: integ }).outputs; return { identical: Object.is(a[0], b[0]) && Object.is(a[1], b[1]) }; });
}

/* ================= P2 — comparison semantics ================= */
{
  const raw = Array.from({ length: 14 }, (_, i) => 0.1 * (i + 1));
  const row = () => Array.from(obs.apply(raw, { contractId: 'no-trace', A: 8, traceSpanSeconds: 0 }).values);
  const seqA = [row(), row(), row()];
  const seqB = [row(), row(), (() => { const v = row(); v[3] += 1e-9; return v; })()];
  const cmp = (purpose, a, b, truths) => ({ purpose, scenarioId: 's1', conditionId: 'c1', arms: truths.map((t, i) => ({ rows: i === 0 ? a : b, truth: t, scenarioId: 's1', conditionId: 'c1' })) });
  rec('P2.archMatched opposite truths', () => obs.assertComparison(cmp('architecture-matched', seqA, seqA, [1, 0])));
  rec('P2.archMatched differ at row 2', () => obs.assertComparison(cmp('architecture-matched', seqA, seqB, [1, 1])));
  rec('P2.noInformation opposite truths balanced', () => obs.assertComparison(cmp('no-information-control', seqA, seqA, [1, 0])).control);
  rec('P2.noInformation unbalanced', () => obs.assertComparison(cmp('no-information-control', seqA, seqA, [1, 1, 0])));
  rec('P2.sequenceHash distinguishes', () => ({ differs: obs.sequenceHash(seqA) !== obs.sequenceHash(seqB) }));
}

/* ================= P3 — development validation ================= */
{
  const b = d => buildB(new Float64Array(8).fill(1), d).development.contractId;
  rec('P3.unregistered contractId', () => b(DEV({ contractId: 'nonsense-contract' })));
  rec('P3.valid contractId', () => b(DEV({})));
  rec('P3.allowedSensors 0.5', () => buildB(new Float64Array(8).fill(1), DEV({ allowedSensors: [0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] })));
  for (const s of [2, -1, 'yes', 'no']) rec('P3.social=' + JSON.stringify(s), () => buildB(new Float64Array(8).fill(1), DEV({ social: s })).development.social);
  rec('P3.social=1', () => buildB(new Float64Array(8).fill(1), DEV({ social: 1 })).development.social);
  rec('P3.traceSpan -5', () => buildB(new Float64Array(8).fill(1), DEV({ traceSpanSeconds: -5 })));
  rec('P3.traceSpan 3601', () => buildB(new Float64Array(8).fill(1), DEV({ traceSpanSeconds: 3601 })));
}

/* ================= P4 — plant variants ================= */
{
  const frames = plants.frames();
  rec('P4.noop earns no credit', () => plants.compareRun('noop', frames).mismatches);
  rec('P4.every variant detected', () => { const r = {}; for (const n of Object.keys(plants.VARIANTS)) r[n] = plants.compareRun(n, frames).mismatches; return { counts: r, detected: Object.values(r).filter(v => v > 0).length, total: Object.keys(r).length }; });
}

/* ================= P5 — locus accounting ================= */
{
  rec('P5.proposalCounts B0-8', () => { const c = rng.proposalCounts({ kindId: 'B0-8', proposals: 16, probability: 0.02 }); return { decisions: c.decisions, uniqueKeys: c.uniqueKeys, expected: c.expected, realized: c.realized, distinct: c.decisions === c.uniqueKeys }; });
  rec('P5.proposalCounts B1-Z', () => { const c = rng.proposalCounts({ kindId: 'B1-Z', proposals: 16, probability: 0.02 }); return { decisions: c.decisions, uniqueKeys: c.uniqueKeys, realized: c.realized, distinct: c.decisions === c.uniqueKeys }; });
  rec('P5.locus counts', () => ({ B08: rng.lociOf('B0-8').length, B1Z: rng.lociOf('B1-Z').length, B1Zeligible: rng.eligibleLoci('B1-Z').length, R6: rng.lociOf('R6').length, F12: rng.lociOf('F12').length }));
}

/* ================= P7 — no in-tree results ================= */
{
  const dir = path.join(ROOT, 'research/cognition-a00-001/results');
  rec('P7.in-tree results', () => ({ exists: fs.existsSync(dir), files: fs.existsSync(dir) ? fs.readdirSync(dir).length : 0 }));
}

console.log(JSON.stringify(out, null, 2));
