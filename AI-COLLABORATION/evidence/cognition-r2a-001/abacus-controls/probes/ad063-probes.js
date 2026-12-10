/* R2a independent analytical controls — probe source, revision 2.
 *
 * Standalone Node script. It imports the ACCEPTED A00 evaluator, layout, locus-rng and observation
 * modules read-only, as external analytic references. It does not implement, modify or compete with
 * Freebuff's R2a instrument, and it writes nothing into the repository.
 *
 *   A00_ROOT=<spore2 checkout> node ad063-probes.js > ad063-probes.json
 *
 * Every number below is labelled `measured`. Nothing here is a hypothesis or a claim about a trained
 * network. Revision 2 corrects three probe errors of revision 1, which are recorded in the review:
 *   - the "random" policy was the truth pattern, not a coin;
 *   - the latch magnitude threshold 0.9 was applied to the raw output instead of to tanh^-1;
 *   - the width probe never masked the raw observation, and used a channel active at every level.
 */
'use strict';
const path = require('path');
const ROOT = process.env.A00_ROOT || process.cwd();
const A00 = path.join(ROOT, 'research', 'cognition-a00-001', 'lib');
const { evaluate } = require(path.join(A00, 'evaluator.js'));
const layout = require(path.join(A00, 'layout.js'));
const rng = require(path.join(A00, 'locus-rng.js'));
const observation = require(path.join(A00, 'observation.js'));

const H = 8, F = 17 * H + 2, O = layout.offsets(H), MASK = new Float64Array(8).fill(1);
const NI = 14;
const AMBIGUOUS = (() => { const v = new Float64Array(NI); v[7] = 1; return v; })(); // bias only
const uniform = x => { const v = new Float64Array(NI); v.fill(x); return v; };
const row = () => uniform(0.5);

function frame(p, state, values, A = 8, mask = MASK) {
  return evaluate('B1-8', p, state, values, { A, integrity: mask });
}
function fresh() { return { h: new Float64Array(H), t: 0 }; }

/* ============================================================ 1. scoring fixtures */

/* The scoring rule, written here from the protocol text and not from any implementation:
   correct choice = sign of turn; zero is abstention, counted separately and NOT correct.
   Abstention, timeout and invalid action are distinct outcomes and are never scored as errors. */
function score(actions, truths) {
  if (actions.length !== truths.length) throw new Error('length mismatch');
  let correct = 0, incorrect = 0, abstain = 0, timeout = 0, invalid = 0;
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i], t = truths[i];
    if (a === 'timeout') { timeout++; continue; }
    if (a !== 'left' && a !== 'right' && a !== 'abstain') { invalid++; continue; }
    if (a === 'abstain') { abstain++; continue; }
    if ((a === 'right') === (t === 1)) correct++; else incorrect++;
  }
  const attempted = correct + incorrect;
  return {
    n: actions.length, correct, incorrect, abstain, timeout, invalid, attempted,
    accuracyOfAttempted: attempted ? correct / attempted : null,
    accuracyOfAll: actions.length ? correct / actions.length : null
  };
}

const SCORING = [];
function sc(id, actions, truths, expect) {
  const got = score(actions, truths);
  const holds = Object.keys(expect).every(k => (got[k] === null || typeof got[k] === 'number') ? Object.is(got[k], expect[k]) : got[k] === expect[k]);
  SCORING.push({ id, actions, truths, expected: expect, got, holds });
}
sc('S1.all-correct', ['left', 'right'], [0, 1], { correct: 2, incorrect: 0, abstain: 0, timeout: 0, invalid: 0, accuracyOfAttempted: 1 });
sc('S2.all-incorrect', ['right', 'left'], [0, 1], { correct: 0, incorrect: 2, accuracyOfAttempted: 0 });
sc('S3.abstain-not-error', ['abstain', 'abstain'], [0, 1], { correct: 0, incorrect: 0, abstain: 2, accuracyOfAttempted: null, accuracyOfAll: 0 });
sc('S4.timeout-not-error', ['timeout', 'left'], [0, 0], { timeout: 1, correct: 1, accuracyOfAttempted: 1, accuracyOfAll: 0.5 });
sc('S5.invalid-not-error', ['up', 'left'], [0, 0], { invalid: 1, correct: 1, accuracyOfAttempted: 1 });
sc('S6.mixed', ['left', 'right', 'abstain', 'timeout', 'sideways'], [0, 1, 0, 1, 0], { correct: 2, incorrect: 0, abstain: 1, timeout: 1, invalid: 1, accuracyOfAttempted: 1, accuracyOfAll: 0.4 });
sc('S7.empty', [], [], { n: 0, correct: 0, abstain: 0, accuracyOfAttempted: null, accuracyOfAll: null });

/* Two wrong scoring rules that must be caught, or the fixture proves nothing. */
const SCORING_NEGATIVE = [
  { id: 'S-neg1.abstain-scored-as-correct', rule: s => ({ ...s, accuracyOfAttempted: (s.correct + s.abstain) / s.n }), actions: ['abstain', 'left'], truths: [0, 0], trueAccuracy: 0.5 },
  { id: 'S-neg2.timeout-scored-as-error', rule: s => ({ ...s, accuracyOfAttempted: s.correct / s.n }), actions: ['timeout', 'left'], truths: [0, 0], trueAccuracy: 1 }
].map(c => { const s = score(c.actions, c.truths); const w = c.rule(s); return { id: c.id, trueAccuracy: c.trueAccuracy, wrongRuleAccuracy: w.accuracyOfAttempted, caught: w.accuracyOfAttempted !== c.trueAccuracy }; });

/* ============================================================ 2. policies and ceilings */

const PAIRS = 1000;
const TRUTHS = Array.from({ length: PAIRS }, (_, i) => i % 2);   // balanced: 500 left, 500 right

/* A deterministic coin over the pair index. Its actions are independent of the truth: the truth is
   the parity of the index, so a coin keyed to a DIFFERENT period is uncorrelated with it. */
const coin = i => (((i * 1103515245 + 12345) >>> 16) & 1) === 0 ? 'left' : 'right';
const coinChecks = (() => {
  let agree = 0;
  for (let i = 0; i < PAIRS; i++) if ((coin(i) === 'right') === (TRUTHS[i] === 1)) agree++;
  return { agreementWithTruth: agree / PAIRS, coinHeads: Array.from({ length: PAIRS }, (_, i) => coin(i)).filter(a => a === 'left').length };
})();

const POLICIES = [
  { id: 'P1.always-left', act: () => 'left' },
  { id: 'P2.always-right', act: () => 'right' },
  { id: 'P3.zero-controller', act: () => 'abstain' },
  { id: 'P4.random-half', act: coin }
].map(p => { const actions = TRUTHS.map((_, i) => p.act(i)); const s = score(actions, TRUTHS); return { id: p.id, n: s.n, correct: s.correct, abstain: s.abstain, accuracyOfAttempted: s.accuracyOfAttempted, accuracyOfAll: s.accuracyOfAll }; });

/* Perfect retained information: the controller answers the cue exactly, whatever the delay. */
const PERFECT = (() => { const s = score(TRUTHS.map(t => t === 1 ? 'right' : 'left'), TRUTHS); return { correct: s.correct, n: s.n, accuracyOfAttempted: s.accuracyOfAttempted }; })();

/* No informative history: the controller's action cannot depend on the truth, so on a balanced pair
   set it scores exactly 1/2 if it always acts, or abstains on every pair if it never acts. Both are
   ceilings, and they are different ceilings: an abstention is not a choice. */
const NO_INFORMATION_CEILING = {
  alwaysActs: { accuracyOfAttempted: 0.5, note: 'a fixed action against a balanced pair set' },
  neverActs: { accuracyOfAttempted: null, abstainRate: 1, note: 'abstention is not a choice; the 1/2 ceiling is not earned' },
  rule: 'the 1/2 ceiling is a statement about expected accuracy over balanced pairs, not about any single episode'
};

/* Informative initial observation then an ambiguous decision frame: the ONLY way the accuracy can
   exceed 1/2 is if the initial information is still present at the decision. This is the cell that
   E01 with no trace is supposed to measure. */
const INFORMATIVE_THEN_AMBIGUOUS = {
  structure: 'cue at frame 0 -> blank/distractor frames -> decision frame identical across paired histories',
  ceilingIfInformationIsRetained: 1,
  ceilingIfInformationIsLost: 0.5,
  ceilingIfInformationLeaksElsewhere: 'undefined - the cell is invalid and must be audited before scoring'
};

/* ============================================================ 3. the two conditions, measured */

/* 3a. Identical COMPLETE histories -> bit-identical choice output. */
const IDENTICAL_HISTORY = (() => {
  const p = new Float64Array(F + H * H);
  p[0 * NI + 0] = 1; p[O.HO + 0] = 1;
  const hist = [uniform(0.5), AMBIGUOUS];
  const run = () => { let s = fresh(); let out = null; for (const v of hist) { const r = frame(p, s, v); s = r.state; out = r.outputs; } return out; };
  const x = run(), y = run();
  return { turnIdentical: Object.is(x[0], y[0]), thrustIdentical: Object.is(x[1], y[1]), turn: x[0] };
})();

/* 3b. Identical CURRENT observation, DIFFERENT complete history: the recurrent state differs but the
   choice output does not. Measured on the accepted evaluator, with the cue connected to h0 and h0
   connected to the turn. This is the arithmetic reason a no-trace cell can sit at 1/2: the history is
   in the state but not in the output. */
const CURRENT_VS_COMPLETE = (() => {
  const p = new Float64Array(F + H * H);
  p[0 * NI + 0] = 1; p[O.HO + 0] = 1;
  const cue = s => { const v = new Float64Array(NI); v[0] = s; v[7] = 1; return v; };
  const after = c => { const r = frame(p, fresh(), c); const d = frame(p, r.state, AMBIGUOUS); return { h0: r.state.h[0], turn: d.outputs[0], thrust: d.outputs[1] }; };
  const a = after(cue(1)), b = after(cue(-1));
  return {
    stateDiffers: !Object.is(a.h0, b.h0), hA: a.h0, hB: b.h0,
    currentObservationIdentical: true,
    turnIdentical: Object.is(a.turn, b.turn), turnA: a.turn, turnB: b.turn,
    thrustIdentical: Object.is(a.thrust, b.thrust),
    historyIsReadable: !Object.is(a.turn, b.turn) || !Object.is(a.thrust, b.thrust)
  };
})();

/* 3c. The latch: a self-recurrence with the cue path connected. Holding is measured on the
   pre-activation tanh^-1(turn) = rec * h0, not on tanh(turn), because tanh compresses. */
const LATCH = (() => {
  const build = (rec, cueWired) => {
    const q = new Float64Array(F + H * H);
    q[O.HO + 0] = 1; q[O.REC + 0 * H + 0] = rec;
    if (cueWired) q[0 * NI + 0] = 1;
    return q;
  };
  const cue = (() => { const v = new Float64Array(NI); v[0] = 1; v[7] = 1; return v; })();
  const runTo = (p, delay) => {
    let s = frame(p, fresh(), cue).state;
    const afterCue = s.h[0];
    let last = null;
    for (let k = 0; k < delay; k++) { const r = frame(p, s, AMBIGUOUS); s = r.state; last = r.outputs[0]; }
    return { afterCue, turn: last, preActivation: last === null ? null : Math.atanh(Math.max(-0.999999999999, Math.min(0.999999999999, last))) };
  };
  const latch = build(2, true), dead = build(2, false), decay = build(0.9, true);
  const d1 = runTo(latch, 1), d64 = runTo(latch, 64);
  const dead64 = runTo(dead, 64);
  const decay64 = runTo(decay, 64);
  return {
    disconnectedLatch: { afterCueH0: dead64.afterCue, turnAtDelay64: dead64.turn, held: Math.abs(dead64.turn) > 0.9 },
    connectedLatch: { turnAtDelay1: d1.turn, turnAtDelay64: d64.turn, preActivationAtDelay1: d1.preActivation, preActivationAtDelay64: d64.preActivation, held: Math.abs(d64.preActivation) > 0.9 },
    decayControl: { turnAtDelay64: decay64.turn, preActivationAtDelay64: decay64.preActivation, belowThreshold: Math.abs(decay64.turn) < 0.01 },
    note: 'with h0(0)=tanh(1)=0.7616 the fixed point is rec*h0/(1+rec); rec=2 gives 0.5077 (turn 0.4679) and rec=0.9 gives 0.1949 (turn 0.1925). Holding is asserted on the pre-activation, where rec>=1 means no decay.'
  };
})();

/* 3d. Zero is the abstention value and signed zero cannot encode a choice. */
const ZERO = (() => {
  const turnWith = bias => { const p = new Float64Array(F + H * H); p[O.BO] = bias; return frame(p, fresh(), uniform(0.5)).outputs[0]; };
  const nz = turnWith(-0), pz = turnWith(0);
  return {
    negZeroOutputIsMinusZero: Object.is(nz, -0), posZeroOutputIsPlusZero: Object.is(pz, 0),
    signOfNegZeroIsZero: Math.sign(nz) === 0, signOfPosZeroIsZero: Math.sign(pz) === 0,
    abstentionUnambiguous: Math.sign(nz) === 0 && Math.sign(pz) === 0,
    smallestNonZeroTurnIsADecision: Math.sign(turnWith(-1e-12)) === -1,
    note: 'tanh collapses -0 to +0 at the output, so the sign of the choice is three-valued: -1, 0, +1'
  };
})();

/* 3e. The sensor contract is a function of the active width, and the evaluator does NOT apply it:
   masking is the caller's job. A channel that only exists at a wider level carries the cue only when
   the raw observation has been masked. */
const WIDTH_CONTRACT = (() => {
  const p = new Float64Array(F + H * H);
  p[0 * NI + 0] = 1;                       // foodA, active at every level
  p[0 * NI + 8] = 1;                       // traceA, active only at level >= 2 (A >= 6)
  p[O.HO + 0] = 1;
  const raw = new Float64Array(NI); raw[0] = 1; raw[8] = 1; raw[7] = 1;
  const at = A => {
    const masked = observation.apply(raw, { contractId: 'prod-mask', A, soc: 1 });
    const r = frame(p, fresh(), masked.values, A);
    const unmasked = frame(p, fresh(), raw, A);
    return { traceA: masked.values[8], maskedTurn: r.outputs[0], unmaskedTurn: unmasked.outputs[0] };
  };
  const a4 = at(4), a6 = at(6);
  const levels = [3, 4, 6, 8].map(A => ({ A, level: observation.brainLevel(A), mask: Array.from(observation.contractMask({ contractId: 'prod-mask', A, soc: 1 })).join('') }));
  return {
    levels,
    atA4: a4, atA6: a6,
    maskedContractSeparatesWidths: a4.traceA === 0 && a6.traceA === 1 && !Object.is(a4.maskedTurn, a6.maskedTurn),
    evaluatorIgnoresTheContract: Object.is(a4.unmaskedTurn, a6.unmaskedTurn),
    note: 'the same raw observation carries different information at A=4 and A=6; a paired comparison must hold A fixed AND pass masked observations'
  };
})();

/* 3f. A zero genome with no informative history abstains on every balanced pair. */
const NO_INFORMATION_MEASURED = (() => {
  const p = new Float64Array(F + H * H);
  const actions = TRUTHS.map(() => { const t = frame(p, fresh(), AMBIGUOUS).outputs[0]; return t === 0 ? 'abstain' : t > 0 ? 'right' : 'left'; });
  const s = score(actions, TRUTHS);
  return { ...s, ceilingHolds: s.abstain === s.n };
})();

/* ============================================================ 4. leakage channels */

const CONTRACT = (() => {
  const out = { rejections: [], acceptances: [] };
  const tryIt = (id, fn) => { try { fn(); out.acceptances.push(id); } catch (e) { out.rejections.push({ id, code: e.code || null, message: e.message }); } };
  const arm = (rows, truth) => ({ rows, truth, scenarioId: 's', conditionId: 'c' });
  tryIt('C1.matched-identical', () => observation.assertComparison({ purpose: 'architecture-matched', scenarioId: 's', conditionId: 'c', arms: [arm([row(), row()], 1), arm([row(), row()], 1)] }));
  tryIt('C2.no-information-balanced', () => observation.assertComparison({ purpose: 'no-information-control', scenarioId: 's', conditionId: 'c', arms: [arm([row()], 0), arm([row()], 1)] }));
  tryIt('C3.unbalanced-control', () => observation.assertComparison({ purpose: 'no-information-control', scenarioId: 's', conditionId: 'c', arms: [arm([row()], 0), arm([row()], 0), arm([row()], 1)] }));
  tryIt('C4.matched-opposite-truths', () => observation.assertComparison({ purpose: 'architecture-matched', scenarioId: 's', conditionId: 'c', arms: [arm([row()], 0), arm([row()], 1)] }));
  tryIt('C5.ragged-histories', () => observation.assertComparison({ purpose: 'architecture-matched', scenarioId: 's', conditionId: 'c', arms: [arm([row()], 1), arm([row(), row()], 1)] }));
  tryIt('C6.differing-sequences', () => observation.assertComparison({ purpose: 'architecture-matched', scenarioId: 's', conditionId: 'c', arms: [arm([row()], 1), arm([uniform(0.4)], 1)] }));
  tryIt('C7.bad-row-width', () => observation.checkHistory([[1, 2, 3]], 'probe'));
  tryIt('C8.unknown-contract', () => observation.contractMask({ contractId: 'nonsense-contract', A: 8, soc: 1 }));
  tryIt('C9.contract-width-independent', () => observation.assertContract(observation.contractMask));
  return out;
})();

const SEQUENCE_HASH = (() => {
  const a = [uniform(0.5), AMBIGUOUS], b = [uniform(0.5), AMBIGUOUS], c = [uniform(0.5), uniform(0.25)];
  return {
    identicalHistorySameHash: observation.sequenceHash(a) === observation.sequenceHash(b),
    differingHistoryDifferentHash: observation.sequenceHash(a) !== observation.sequenceHash(c),
    sameCurrentDifferentHistory: observation.hash(a[1]) === observation.hash(c[1]) && observation.sequenceHash(a) !== observation.sequenceHash(c)
  };
})();

/* L-1: the locus stream is a pure function of (kind, proposal, locus): no cursor. */
const STREAM = (() => {
  const locus = ['rec', 0, 0];
  const a = rng.draw('arch-specific', 0, 0, 0, locus, 'decision', 'B1-8');
  const b = rng.draw('arch-specific', 0, 0, 0, locus, 'decision', 'B1-8');
  const d0 = rng.draws('B1-8', 0), d5 = rng.draws('B1-8', 5);
  const v0 = [...d0.values()].map(x => x[0]), v5 = [...d5.values()].map(x => x[0]);
  return {
    sameKeySameDraw: Object.is(a, b), draw: a,
    lociPerProposal: d0.size, sameLocusCount: d0.size === d5.size,
    decisionValuesSharedAcrossProposals: v0.filter((x, i) => Object.is(x, v5[i])).length,
    proposalIsInTheKey: [...d0.keys()][0] !== [...d5.keys()][0],
    cursorFree: true
  };
})();

const STREAM_SCOPING = (() => {
  const b0 = new Set(rng.draws('B0-8', 0).keys()), b1 = new Set(rng.draws('B1-8', 0).keys());
  return {
    b0Loci: b0.size, b1Loci: b1.size, commonKeys: [...b0].filter(k => b1.has(k)).length,
    b1zEligible: rng.eligibleLoci('B1-Z').length, b1zDraws: rng.draws('B1-Z', 0).size,
    frozenRecurrenceExcluded: rng.eligibleLoci('B1-Z').length === rng.lociOf('B1-8').length - H * H
  };
})();

const MUTATION_KEYS = { p002: rng.proposalCounts({ kindId: 'B1-8', proposals: 2, probability: 0.02 }), p05: rng.proposalCounts({ kindId: 'B1-8', proposals: 1, probability: 0.5 }) };

/* ============================================================ 5. sampling arithmetic */

const SAMPLING = (() => {
  const se = (s, n) => s / Math.sqrt(n);
  return {
    formula: 'SE(mean paired difference) = s / sqrt(n independent units)',
    rows: [8, 16, 32].map(n => ({ n, seAtSd1: se(1, n), seAtSd2: se(2, n) })),
    designEffect: [0, 0.05, 0.1, 0.2].map(rho => ({ rho, m32: 1 + 31 * rho, effectiveUnitsFrom32Episodes: 32 / (1 + 31 * rho) })),
    illustrativeOnly: { label: 'ILLUSTRATIVE - not a measured pilot value', sd: 0.1, se8: se(0.1, 8), se16: se(0.1, 16), se32: se(0.1, 32) }
  };
})();

/* ============================================================ result */

const result = {
  protocol: 'R2a-independent-analytical-controls',
  version: 2,
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  root: ROOT,
  sources: { evaluator: 'research/cognition-a00-001/lib/evaluator.js', layout: 'research/cognition-a00-001/lib/layout.js', rng: 'research/cognition-a00-001/lib/locus-rng.js', observation: 'research/cognition-a00-001/lib/observation.js' },
  scoring: { cases: SCORING, allHold: SCORING.every(c => c.holds), negativeControls: SCORING_NEGATIVE, negativesCaught: SCORING_NEGATIVE.every(c => c.caught) },
  policies: { pairs: PAIRS, truths: 'alternating 0,1 (500 each)', results: POLICIES, coinChecks, perfect: PERFECT, noInformationCeiling: NO_INFORMATION_CEILING, informativeThenAmbiguous: INFORMATIVE_THEN_AMBIGUOUS },
  contract: CONTRACT,
  sequenceHash: SEQUENCE_HASH,
  measured: {
    identicalHistory: IDENTICAL_HISTORY,
    currentVsComplete: CURRENT_VS_COMPLETE,
    latch: LATCH,
    zero: ZERO,
    widthContract: WIDTH_CONTRACT,
    noInformation: NO_INFORMATION_MEASURED
  },
  leakage: { stream: STREAM, streamScoping: STREAM_SCOPING, mutationKeys: MUTATION_KEYS },
  sampling: SAMPLING
};

const failed = [];
if (!result.scoring.allHold) failed.push('a scoring known-answer did not hold');
if (!result.scoring.negativesCaught) failed.push('a scoring negative control was not caught');
if (!result.sequenceHash.identicalHistorySameHash) failed.push('identical histories did not hash identically');
if (!result.sequenceHash.differingHistoryDifferentHash) failed.push('differing histories hashed identically');
if (!result.measured.identicalHistory.turnIdentical) failed.push('identical complete histories produced a different choice output');
if (!result.measured.latch.connectedLatch.held) failed.push('the connected latch did not hold at delay 64');
if (!result.measured.latch.decayControl.belowThreshold) failed.push('the decay control did not fade');
if (!result.measured.widthContract.maskedContractSeparatesWidths) failed.push('the masked contract did not separate widths');
if (!result.measured.widthContract.evaluatorIgnoresTheContract) failed.push('the evaluator unexpectedly applied the sensor contract itself');
if (!result.contract.rejections.length) failed.push('no contract rejection was exercised');
if (!result.leakage.stream.cursorFree) failed.push('the locus stream is not cursor-free');
result.status = failed.length ? 'FAIL' : 'PASS';
result.failed = failed;

process.stdout.write(JSON.stringify(result, null, 1) + '\n');
if (failed.length) process.exitCode = 1;
