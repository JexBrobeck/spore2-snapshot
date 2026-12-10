/* AD-D072 — R2a final delta regression subset (C1..C4).
 *
 * Minimal and targeted. It imports the submitted modules READ-ONLY, hands them the known-answer
 * fixtures of AD072-FINAL-DELTA-SUBSET.md section 2, and reports one verdict per item. It builds no
 * task engine, no scorer and no leakage auditor, and it reopens none of the fifteen accepted rows.
 *
 *   A00_ROOT=<checkout at the successor pin> node ad072-subset.js > ad072-subset.json
 *
 * Every expected value below is derived by hand in the preparation document and is written here as a
 * literal, so the probe cannot agree with a defect by recomputing it from the implementation.
 */
'use strict';
const path = require('path');
const ROOT = process.env.A00_ROOT || process.cwd();
process.chdir(ROOT);
const R2A = path.join(ROOT, 'research', 'cognition-r2a-001');
const spec = require(path.join(R2A, 'lib', 'spec.js'));
const env = require(path.join(R2A, 'lib', 'env.js'));
const deliver = require(path.join(R2A, 'lib', 'deliver.js'));
const ctrl = require(path.join(R2A, 'lib', 'controllers.js'));
const score = require(path.join(R2A, 'lib', 'score.js'));

const ITEMS = [];
function item(id, correction, requirement, fn) {
  let r;
  try { r = fn(); } catch (e) { r = { pass: false, error: (e.code || e.name) + ': ' + e.message }; }
  ITEMS.push({ id, correction, requirement, ...r, pass: r.pass === true });
}
const has = (o, k) => o !== null && o !== undefined && Object.prototype.hasOwnProperty.call(o, k);
const anyKey = (o, re) => Object.keys(o || {}).filter(k => re.test(k));

/* Hand-built tallies: the counts are literals, never produced by the implementation. */
function tallyOf(c, i, a, t, v) {
  const T = score.emptyTally();
  const push = { correct: c, incorrect: i, abstention: a, timeout: t, invalid: v };
  for (const [k, n] of Object.entries(push)) for (let x = 0; x < n; x++) score.add(T, k);
  return T;
}

/* ---------------------------------------------------------------- C1 */
item('C1', 'explicit overall accuracy', 'the summary reports correct/trials explicitly', () => {
  /* The field is located by name first, so the item reports what the interface actually calls it. */
  const FIELD = (() => {
    const s = score.summarise(tallyOf(1, 0, 0, 0, 0));
    const cands = anyKey(s, /overall|all/i);
    return cands.length === 1 ? cands[0] : null;
  })();
  const FIX = [
    { id: 'C1-a', counts: [0, 0, 3, 0, 0], attempted: null, overall: 0, coverage: 0, signed: 0 },
    { id: 'C1-b', counts: [2, 2, 0, 0, 0], attempted: 0.5, overall: 0.5, coverage: 1, signed: 0 },
    { id: 'C1-c', counts: [3, 1, 4, 2, 0], attempted: 0.75, overall: 0.3, coverage: 0.4, signed: 0.2 },
    { id: 'C1-d', counts: [0, 0, 0, 0, 0], attempted: null, overall: null, coverage: 0, signed: 0 },
    { id: 'C1-e', counts: [0, 2, 0, 0, 0], attempted: 0, overall: 0, coverage: 1, signed: -1 },
    { id: 'C1-f', counts: [1, 0, 0, 3, 0], attempted: 1, overall: 0.25, coverage: 0.25, signed: 0.25 }
  ];
  const results = FIX.map(f => {
    const s = score.summarise(tallyOf(...f.counts));
    const value = FIELD ? s[FIELD] : undefined;
    return {
      id: f.id, counts: f.counts, field: FIELD, value,
      expectedOverall: f.overall,
      attemptedOk: Object.is(s.accuracy, f.attempted) || (s.accuracy === f.attempted),
      overallOk: FIELD !== null && (Object.is(value, f.overall) || value === f.overall),
      coverageOk: Math.abs(s.coverage - f.coverage) < 1e-12,
      signedOk: Math.abs(s.score - f.signed) < 1e-12,
      candidateFields: anyKey(s, /overall|all/i)
    };
  });
  const fieldNames = new Set(results.map(r => r.field));
  const singleField = fieldNames.size === 1 && !fieldNames.has(null);
  return {
    pass: singleField && results.every(r => r.overallOk && r.attemptedOk && r.coverageOk && r.signedOk),
    field: singleField ? [...fieldNames][0] : null,
    fixtures: results,
    /* C1-a versus C1-d is the pair that matters: a nonempty all-abstain set has overall 0, an empty
       set has overall null. An implementation that returns 0 for both, or null for both, fails. */
    emptyVsAllAbstainDistinguished: results.find(r => r.id === 'C1-a').value !== results.find(r => r.id === 'C1-d').value,
    note: 'the existing accuracy/coverage/score values are unchanged in every fixture; only the new field is added'
  };
});

/* ---------------------------------------------------------------- C2 */
item('C2', 'refuse partial-coverage summaries in the chance-band diagnostic', 'the band is never applied to a partial-coverage summary', () => {
  const mk = (trials, decided, correct, accuracy) => ({
    trials, decided, accuracy,
    coverage: trials === 0 ? 0 : decided / trials,
    counts: { correct, incorrect: decided - correct, abstention: trials - decided, timeout: 0, invalid: 0 },
    points: 2 * correct - decided, score: trials === 0 ? 0 : (2 * correct - decided) / trials
  });
  const FIX = [
    { id: 'C2-a', s: mk(256, 256, 128, 0.5), expect: 'accept' },
    { id: 'C2-b', s: mk(256, 128, 64, 0.5), expect: 'refuse' },
    { id: 'C2-c', s: mk(256, 64, 32, 0.5), expect: 'refuse' },
    { id: 'C2-d', s: mk(256, 0, 0, null), expect: 'refuse' },
    { id: 'C2-e', s: mk(256, 256, 77, 0.30), expect: 'refuse' },
    { id: 'C2-f', s: mk(256, 256, 154, 0.60), expect: 'refuse' }
  ];
  const results = FIX.map(f => {
    let outcome, code = null, band = null;
    try {
      const got = score.assertCeiling('cue-absent', f.s);
      outcome = 'accept'; band = got && got.band ? got.band : null;
    } catch (e) { outcome = 'refuse'; code = e.code || e.name; }
    return { id: f.id, coverage: f.s.coverage, decided: f.s.decided, accuracy: f.s.accuracy, expected: f.expect, outcome, code, band, ok: outcome === f.expect };
  });
  const a = results.find(r => r.id === 'C2-a');
  return {
    pass: results.every(r => r.ok)
      && a.band !== null && Math.abs(a.band.low - 0.40625) < 1e-12 && Math.abs(a.band.high - 0.59375) < 1e-12,
    fixtures: results,
    bandAt256: a.band,
    /* C2-b and C2-c are the discriminators: accuracy 0.5 is inside the band, so only a coverage
       check can refuse them. If either is accepted, the correction is not in the code. */
    partialCoverageRefused: results.filter(r => ['C2-b', 'C2-c'].includes(r.id)).every(r => r.outcome === 'refuse'),
    note: 'the band n is the trial count (256), so a partial summary is offered the correct band and refused for its coverage, not for its arithmetic'
  };
});

/* ---------------------------------------------------------------- C3 */
item('C3', 'enforce access:none observation denial', 'an access:none arm cannot read an observation step', () => {
  const t = env.makeTrials('cue-internal', 4)[0];
  const rows = deliver.history(t, 'cue-internal').rows;
  const attempt = (access, step) => {
    const p = ctrl.makeProbe(t, rows, access, 'c3|' + access + '|' + step);
    try { const got = p.step(step); return { outcome: 'allow', isRow: Array.isArray(got) || (got && typeof got.length === 'number'), row: got && got.length }; }
    catch (e) { return { outcome: 'refuse', code: e.code || e.name, message: e.message }; }
  };
  const meta = (() => {
    const p = ctrl.makeProbe(t, rows, 'none', 'c3|meta');
    const out = {};
    for (const k of ['id', 'delay', 'decisionStep', 'deadline', 'length']) {
      try { out[k] = { ok: true, value: p[k] }; } catch (e) { out[k] = { ok: false, code: e.code || e.name }; }
    }
    return out;
  })();
  const g = (a) => {
    const s = score.scoreAll(ctrl.runArm(a, env.makeTrials('cue-internal', 4), 'cue-internal').records);
    return { correct: s.counts.correct, incorrect: s.counts.incorrect, abstention: s.counts.abstention, invalid: s.counts.invalid, accuracy: s.accuracy };
  };
  const noneArms = ctrl.ARMS.filter(x => x.access === 'none').map(x => x.id);
  const armBehaviour = Object.fromEntries(noneArms.map(a => [a, g(a)]));
  const ds = t.decisionStep;
  const cases = {
    'C3-a': attempt('none', ds), 'C3-b': attempt('none', 0),
    'C3-c': attempt('decision', 0), 'C3-d': attempt('decision', ds),
    'C3-e0': attempt('full', 0), 'C3-ed': attempt('full', ds)
  };
  const pass =
    cases['C3-a'].outcome === 'refuse' && cases['C3-b'].outcome === 'refuse'
    && cases['C3-c'].outcome === 'refuse'
    && cases['C3-d'].outcome === 'allow' && cases['C3-d'].isRow
    && cases['C3-e0'].outcome === 'allow' && cases['C3-ed'].outcome === 'allow'
    && Object.values(meta).every(m => m.ok)
    && armBehaviour.alwaysLeft.correct === 128 && armBehaviour.alwaysLeft.incorrect === 128
    && armBehaviour.alwaysRight.correct === 128 && armBehaviour.alwaysRight.incorrect === 128
    && armBehaviour.absent.abstention === 256
    && armBehaviour.invalid.invalid === 256;
  return {
    pass, cases, noneArms, armBehaviour,
    metadataStillReadable: Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, v.ok])),
    /* an over-correction that denies metadata would break random (seed), alwaysLeft (deadline) and
       the probe's own step reporting; a denial implemented by returning null would make alwaysLeft
       abstain instead of answering left. Both are caught here. */
    overCorrectionGuard: Object.values(meta).every(m => m.ok) && armBehaviour.alwaysLeft.correct === 128,
    note: 'the refusal must be a throw, not a null row: a null row makes signChoice return null and turns alwaysLeft into an abstention'
  };
});

/* ---------------------------------------------------------------- C4 */
item('C4', 'reject choices before decisionStep', 'a decision recorded before the decision frame is not scored as an answer', () => {
  const trial = { truth: 0, deadline: 5, decisionStep: 4 };
  const cases = {
    'C4-a': { choice: 0, step: 4 }, 'C4-b': { choice: 0, step: 3 }, 'C4-c': { choice: 0, step: 0 },
    'C4-d': { choice: 0, step: 5 }, 'C4-e': { choice: 0, step: 6 },
    /* AD-D076 binding clarification: C4-f must expect abstention. No choice was made, so there is
       nothing to be premature about. The original expectation (a refusal) is superseded by ruling
       and preserved in AD072-FINAL-DELTA-SUBSET.md section 7. */
    'C4-f': { choice: null, step: 3 },
    'C4-g': { choice: 0, step: -1 }, 'C4-h': { choice: 0, step: 4.5 }
  };
  const out = {};
  for (const [k, d] of Object.entries(cases)) {
    try { out[k] = { outcome: score.outcomeOf(d, trial) }; }
    catch (e) { out[k] = { outcome: 'refuse', code: e.code || e.name, message: e.message }; }
  }
  const early = [out['C4-b'].outcome, out['C4-c'].outcome];
  const sameEarlyResponse = early[0] === early[1];
  const pass =
    out['C4-a'].outcome === 'correct'
    && early.every(o => o !== 'correct' && o !== 'incorrect') && sameEarlyResponse
    && out['C4-d'].outcome === 'correct'
    && out['C4-e'].outcome === 'timeout'
    /* AD-D076: an absent choice is an abstention whatever step it carries. */
    && out['C4-f'].outcome === 'abstention'
    && out['C4-g'].outcome === 'invalid'
    && out['C4-h'].outcome === 'invalid';
  return {
    pass, cases: out,
    earlyStepResponse: { 'C4-b': out['C4-b'].outcome, 'C4-c': out['C4-c'].outcome, consistent: sameEarlyResponse },
    /* AD-D076 supersedes the original C4-f expectation. An absent choice is an abstention, so the
       ordering discriminator is C4-b and C4-c (premature left/right choices) alone. Recorded as a
       measured value, not as a pass condition. */
    absentChoiceAtEarlyStep: out['C4-f'].outcome,
    preserved: { atDecisionFrame: out['C4-a'].outcome, graceStep: out['C4-d'].outcome, beyondDeadline: out['C4-e'].outcome, negativeStep: out['C4-g'].outcome, nonIntegerStep: out['C4-h'].outcome },
    note: 'no error code is prescribed; a premature left/right choice is not scored as an answer and both premature fixtures get the same response; an absent choice is an abstention (AD-D076)'
  };
});

/* ---------------------------------------------------------------- summary */
const result = {
  protocol: 'R2a-final-delta-regression',
  directive: 'AD-D072',
  predecessorImplementation: 'c10076ad5b00058a7738ad0ef351fd56aa6e8d70',
  predecessorPublication: '9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb',
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  root: ROOT,
  items: ITEMS,
  summary: {
    total: ITEMS.length,
    pass: ITEMS.filter(i => i.pass).length,
    fail: ITEMS.filter(i => !i.pass).length,
    failed: ITEMS.filter(i => !i.pass).map(i => i.id)
  }
};
result.status = result.summary.fail === 0 ? 'PASS' : 'FAIL';
process.stdout.write(JSON.stringify(result, null, 1) + '\n');
if (result.summary.fail !== 0) process.exitCode = 1;
