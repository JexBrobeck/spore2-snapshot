'use strict';
/* AD-D042 — A00 corrective acceptance review probes.
 * Runs against the corrective tree (cwd = the f7ef9f6 worktree). Every check is a direct
 * subprocess measurement of the source as it stands; nothing is taken from the correction's report.
 */
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const R = p => require(path.join(ROOT, 'research', 'cognition-a00-001', p));
const { getKind } = R('lib/registry.js');
const { offsets } = R('lib/layout.js');
const { evaluate } = R('lib/evaluator.js');
const persist = R('lib/persistence.js');
const obs = R('lib/observation.js');
const rng = R('lib/locus-rng.js');
const plants = R('lib/plants.js');
const manifest = R('lib/manifest.js');

const out = { tree: ROOT, checks: {} };
const rec = (id, f) => {
  try { out.checks[id] = { status: 'ACCEPT', value: f() }; }
  catch (e) { out.checks[id] = { status: 'REJECT', code: e.code || 'UNCAUGHT', message: String(e.message).slice(0, 200) }; }
};

/* ================= A-1: B1-Z frozen block on the evaluation path ================= */
{
  const kz = getKind('B1-Z'), H = kz.H, o = offsets(H);
  const integ = new Float64Array(H).fill(1);
  const z = new Float64Array(14);
  const base = new Float32Array(kz.parameterCount);
  for (let i = 0; i < base.length; i++) base[i] = Math.sin(i * 0.37) * 0.2;
  for (let i = o.REC; i < base.length; i++) base[i] = 0;
  const retained = { h: Float64Array.from([0.5, -0.4, 0.3, 0.2, 0.1, -0.1, 0.05, -0.05]), t: 3 };
  const dev = { contractId: 'matched-solitary', contractVersion: 1,
    allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: H };
  const r = { zeroed: null, cases: {} };
  rec('A-1.zeroed-control', () => { r.zeroed = evaluate('B1-Z', base, retained, z, { A: H, integrity: integ }).outputs; return r.zeroed; });
  for (const [label, apply] of [
    ['rec[0][1]=0.25', p => { p[o.REC + 0 * H + 1] = 0.25; }],
    ['rec[7][7]=0.5', p => { p[o.REC + 7 * H + 7] = 0.5; }],
    ['rec[3][3]=-1e-12', p => { p[o.REC + 3 * H + 3] = -1e-12; }],
    ['rec[0][1]=-0', p => { p[o.REC + 0 * H + 1] = -0; }],
    ['rec[0][1]=1e-30', p => { p[o.REC + 0 * H + 1] = 1e-30; }]
  ]) {
    const p = Float32Array.from(base); apply(p);
    rec('A-1.evaluate ' + label, () => evaluate('B1-Z', p, retained, z, { A: H, integrity: integ }).outputs);
    rec('A-1.persist ' + label, () => persist.build({ kindId: 'B1-Z', params: p, state: retained, development: dev }).kind);
  }
  /* partial prefix: a frozen weight whose destination is active but source is inactive */
  const pr = {};
  for (const [d, s] of [[0, 1], [2, 1], [7, 1], [5, 2]]) {
    const p = Float32Array.from(base); p[o.REC + d * H + s] = 0.25;
    try { evaluate('B1-Z', p, retained, z, { A: 3, integrity: integ }); pr['rec[' + d + '][' + s + ']@A=3'] = 'ACCEPT'; }
    catch (e) { pr['rec[' + d + '][' + s + ']@A=3'] = e.code; }
  }
  out.checks['A-1.partial-prefix'] = pr;
  out.checks['A-1.zeroed-vs-B18'] = (() => {
    const b1 = evaluate('B1-8', base, retained, z, { A: H, integrity: integ }).outputs;
    return { identical: Object.is(b1[0], r.zeroed[0]) && Object.is(b1[1], r.zeroed[1]) };
  })();
  /* the retained-activation precondition the directive names */
  out.checks['A-1.retained-activation-nonzero'] = {
    note: 'all frozen-weight probes above run with retained activation [0.5,-0.4,...] and t=3, not zeros',
    retainedActivation: Array.from(retained.h),
    anyNonzero: retained.h.some(v => v !== 0)
  };
}

/* ================= A-10 / B: paired comparison semantics ================= */
{
  const raw = Array.from({ length: 14 }, (_, i) => 0.1 * (i + 1));
  const row = () => Array.from(obs.apply(raw, { contractId: 'no-trace', A: 8, traceSpanSeconds: 0 }).values);
  const seqA = [row(), row(), row()];
  const seqB = [row(), row(), (() => { const v = row(); v[3] += 1e-9; return v; })()];
  const cmp = (purpose, rowsA, rowsB, truths) => ({
    purpose, scenarioId: 's1', conditionId: 'c1',
    arms: truths.map((t, i) => ({ rows: i === 0 ? rowsA : rowsB, truth: t, scenarioId: 's1', conditionId: 'c1' }))
  });
  rec('A-10.archMatched-sameRows-differsAtRow2', () => obs.assertComparison(cmp('architecture-matched', seqA, seqB, [1, 1])));
  rec('B-1.archMatched-identical-oppositeTruths', () => obs.assertComparison(cmp('architecture-matched', seqA, seqA, [1, 0])));
  rec('B-2.noInformation-identical-oppositeTruths', () => obs.assertComparison(cmp('no-information-control', seqA, seqA, [1, 0])));
  rec('B-3.noInformation-differAtRow2', () => obs.assertComparison(cmp('no-information-control', seqA, seqB, [1, 0])));
  rec('B-4.noInformation-unbalanced', () => obs.assertComparison(cmp('no-information-control', seqA, seqA, [1, 1, 0])));
  rec('B-5.unknown-purpose', () => obs.assertComparison(cmp('whatever', seqA, seqA, [1, 0])));
  out.checks['B-6.legacy-assertPaired-row0-only'] = (() => {
    try { obs.assertPaired([{ values: seqA[0], truth: 1 }, { values: seqB[0], truth: 1 }]); return { accepted: true }; }
    catch (e) { return { accepted: false, code: e.code }; }
  })();
  out.checks['B-7.legacy-assertPaired-differsAtRow2'] = (() => {
    try { obs.assertPaired([{ values: seqA, truth: 1 }, { values: seqB, truth: 1 }]); return { accepted: true }; }
    catch (e) { return { accepted: false, code: e.code }; }
  })();
  out.checks['B-8.sequenceHash-distinguishes'] = { differs: obs.sequenceHash(seqA) !== obs.sequenceHash(seqB) };
}

/* ================= A-? / residual 1: malformed developmental records ================= */
{
  const kb = getKind('B0-8');
  const dev0 = o2 => Object.assign({ contractId: 'matched-solitary', contractVersion: 1,
    allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: 8 }, o2);
  const build = (d, integ) => persist.build({ kindId: 'B0-8', params: new Float32Array(kb.parameterCount), state: null, development: d, integrity: integ });
  rec('F03.contractIdUnregistered', () => build(dev0({ contractId: 'nonsense-contract' })).development.contractId);
  rec('F03.contractIdValid', () => build(dev0({})).development.contractId);
  rec('F03.allowedSensorsHalf', () => build(dev0({ allowedSensors: [0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1] })));
  rec('F03.allowedSensorsValid', () => build(dev0({})).development.allowedSensors.join(''));
  for (const s of [2, -1, 'yes', 'no', 0, 1]) rec('F03.social=' + JSON.stringify(s), () => build(dev0({ social: s })).development.social);
  rec('F03.traceSpanNegative', () => build(dev0({ traceSpanSeconds: -5 })));
  rec('F03.traceSpanInfinity', () => build(dev0({ traceSpanSeconds: Infinity })));
  rec('F03.traceSpanTooLong', () => build(dev0({ traceSpanSeconds: 3601 })));
  rec('F03.activeHiddenPlacement', () => { const r = build(dev0({ activeHidden: 3 })); return { root: r.activeHidden, insideDevelopment: r.development.activeHidden }; });
  /* residual 1: malformed integrity TYPES through build and through a JSON round trip */
  const roundTrip = integ => { const r = build(dev0({}), integ); const j = persist.toJSON(r); return { built: Array.from(r.integrity), json: j.integrity, restored: Array.from(persist.fromJSON(j).integrity) }; };
  rec('F03.integrityStrings', () => roundTrip(['1', '1', '1', '1', '1', '1', '1', '1']));
  rec('F03.integrityNulls', () => roundTrip([null, null, null, null, null, null, null, null]));
  rec('F03.integrityBooleans', () => roundTrip([true, true, true, true, true, true, true, true]));
  rec('F03.integrityMixed', () => roundTrip([1, '1', true, 1, null, 1, 1, 1]));
  rec('F03.integrityNumber', () => roundTrip(8));
  rec('F03.integrityGetter', () => { let n = 0; const a = { length: 8, get 0() { return n++ ? 2 : 1; } }; for (let i = 1; i < 8; i++) a[i] = 1; return roundTrip(a); });
  rec('F03.integrityFloat64', () => roundTrip(Float64Array.from([1, 1, 1, 1, 1, 1, 1, 1])));
  rec('F03.integrityOutOfRange', () => roundTrip([2, 1, 1, 1, 1, 1, 1, 1]));
  /* the evaluator path itself */
  const p0 = new Float64Array(kb.parameterCount);
  for (let i = 0; i < p0.length; i++) p0[i] = Math.sin(i * 0.37) * 0.2;
  const z = new Float64Array(14);
  rec('F03.eval-integrityStrings', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: ['1', '1', '1', '1', '1', '1', '1', '1'] }).outputs[0]);
  rec('F03.eval-integrityBooleans', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: [true, true, true, true, true, true, true, true] }).outputs[0]);
  rec('F03.eval-integrityGetter', () => {
    let n = 0; const a = { length: 8, get 0() { return n++ ? 2 : 1; } }; for (let i = 1; i < 8; i++) a[i] = 1;
    return evaluate('B0-8', p0, null, z, { A: 8, integrity: a }).outputs[0];
  });
  rec('F03.eval-integrityValid', () => evaluate('B0-8', p0, null, z, { A: 8, integrity: new Float64Array(8).fill(1) }).outputs[0]);
}

/* ================= F05: distinct-locus accounting ================= */
{
  const r = {};
  r.proposalCountsB08 = rng.proposalCounts({ kindId: 'B0-8', proposals: 16, probability: 0.02 });
  r.proposalCountsB1Z = rng.proposalCounts({ kindId: 'B1-Z', proposals: 16, probability: 0.02 });
  r.locusCountsB08A8 = rng.locusCounts({ kindId: 'B0-8', A: 8 });
  r.locusCountsB08A3 = rng.locusCounts({ kindId: 'B0-8', A: 3 });
  r.locusCountsR6A6 = rng.locusCounts({ kindId: 'R6', A: 6 });
  r.locusCountsF12A12 = rng.locusCounts({ kindId: 'F12', A: 12 });
  r.eligibleB08 = rng.eligibleLoci('B0-8').length;
  r.eligibleB1Z = rng.eligibleLoci('B1-Z').length;
  r.lociB1Z = rng.lociOf('B1-Z').length;
  out.checks['F05.accounting'] = r;
  /* the old defect: does the candidate still draw one key 138 times anywhere? */
  const oldKeys = new Set();
  for (let i = 0; i < 138; i++) oldKeys.add(JSON.stringify(['ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null]));
  out.checks['F05.old-loop-reproduction'] = { iterations: 138, distinctKeys: oldKeys.size };
}

/* ================= signed-zero discrimination ================= */
{
  const kb = getKind('B0-8'), o = offsets(kb.H);
  const p = new Float64Array(kb.parameterCount);
  p[o.BO] = -0; for (let h = 0; h < kb.H; h++) p[o.HO + h] = -0;
  const integ = new Float64Array(kb.H).fill(1);
  const r = evaluate('B0-8', p, null, new Float64Array(14), { A: 8, integrity: integ });
  const rec1 = persist.build({ kindId: 'B0-8', params: new Float32Array(kb.parameterCount), state: null,
    development: { contractId: 'matched-solitary', contractVersion: 1, allowedSensors: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1], traceSpanSeconds: 5, social: 0, activeHidden: 8 } });
  const j = persist.toJSON(rec1);
  out.checks['SZ.evaluator-preserves-minus-zero'] = { out0: String(r.outputs[0]), isMinusZero: Object.is(r.outputs[0], -0), absDiffFromPlusZero: Math.abs(r.outputs[0] - 0) };
  out.checks['SZ.json-canonicalises'] = { textHasMinusZero: JSON.stringify(j).includes('-0'), restored: String(persist.fromJSON(JSON.parse(JSON.stringify(j))).params[o.BO]) };
  /* is there a candidate-to-oracle -0 OUTPUT comparison anywhere in the suite? */
  out.checks['SZ.suite-produces-minus-zero-output'] = (() => {
    const battery = R('lib/battery.js');
    let paramsMZ = 0, outMZ = 0, n = 0;
    for (const nh of [3, 4, 6, 8]) for (const prec of ['f32', 'f64']) for (let i = 200; i < 225; i++) {
      const c = battery.makeCase(nh, prec, i, kb.parameterCount);
      const w = battery.typed(c.w, prec);
      const got = evaluate('B0-8', w, null, Float64Array.from(c.values), { A: nh, integrity: integ });
      n++;
      if (Array.from(w).some(v => Object.is(v, -0))) paramsMZ++;
      if (Object.is(got.outputs[0], -0) || Object.is(got.outputs[1], -0)) outMZ++;
    }
    return { cases: n, withMinusZeroParam: paramsMZ, withMinusZeroOutput: outMZ };
  })();
}

/* ================= the ten executable evaluator alterations ================= */
{
  const r = { variants: [], frames: plants.frames().length };
  const names = Object.keys(plants.VARIANTS);
  r.variantNames = names;
  r.noop = plants.compareRun('noop', plants.frames());
  for (const name of names) {
    const v = plants.compareRun(name, plants.frames());
    r.variants.push({ name, mismatches: v.mismatches, firstMismatch: v.firstMismatch ? v.firstMismatch.reason || 'value' : null });
  }
  /* does each variant differ from the reference at the frame it is aimed at? */
  out.checks['F04.variants'] = r;
  /* a variant that is byte-identical to the reference must not earn credit */
  out.checks['F04.noop-earns-no-credit'] = { mismatches: r.noop.mismatches };
}

/* ================= F06: the normal runner, not the fault mode ================= */
out.checks['F06.source-read'] = {
  note: 'runner behaviour is probed by subprocess in repro-ad042.sh, not here'
};

console.log(JSON.stringify(out, null, 2));
