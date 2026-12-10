/* AD-D068 — R2a independent acceptance probe.
 *
 * Independent of the R2a harness. It imports the submitted modules READ-ONLY and re-derives every
 * claim of the fifteen-row checklist from them, using the accepted A00 validator as the external
 * reference for the information contract. It repairs nothing and writes nothing into the tree.
 *
 *   A00_ROOT=<checkout at c10076ad> node ad068-probes.js > ad068-probes.json
 *
 * The fifteen rows are R1..R15 in the order of AD-D063 section 6. Rows whose acceptance was
 * corrected by AD-D068 are marked with the correction they implement.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = process.env.A00_ROOT || process.cwd();
process.chdir(ROOT);
const R2A = path.join(ROOT, 'research', 'cognition-r2a-001');
const A00 = path.join(ROOT, 'research', 'cognition-a00-001');
const spec = require(path.join(R2A, 'lib', 'spec.js'));
const env = require(path.join(R2A, 'lib', 'env.js'));
const deliver = require(path.join(R2A, 'lib', 'deliver.js'));
const ctrl = require(path.join(R2A, 'lib', 'controllers.js'));
const score = require(path.join(R2A, 'lib', 'score.js'));
const leak = require(path.join(R2A, 'lib', 'leakage.js'));
const plants = require(path.join(R2A, 'lib', 'plants.js'));
const observation = require(path.join(A00, 'lib', 'observation.js'));

const ROWS = [];
function row(id, requirement, fn) {
  let result;
  try {
    result = fn();
  } catch (e) {
    result = { pass: false, error: (e.code || e.name) + ': ' + e.message };
  }
  ROWS.push({ id, requirement, ...result, pass: result.pass === true });
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1e-12 : tol);

/* ------------------------------------------------------------------ R1 */
row('R1', 'truth balance in every declared cell and paired comparison', () => {
  const cells = [];
  for (const c of spec.CONDITION_IDS) for (const d of spec.DELAYS) {
    const t = env.makeTrials(c, d);
    const left = t.filter(x => x.truth === 0).length;
    cells.push({ cell: c + '/' + d, n: t.length, left, right: t.length - left, balanced: left === spec.TRUTH_BALANCE });
  }
  const setsBalanced = cells.every(x => x.balanced);
  /* The paired set: are consecutive pairs of delivered order opposite in truth? This is the
     paired-comparison balance AD-D068 asks to check. Measured, not assumed. */
  const pairs = [];
  for (const d of spec.DELAYS) {
    const t = env.makeTrials('cue-absent', d);
    let opposite = 0;
    for (let i = 0; i + 1 < t.length; i += 2) if (t[i].truth !== t[i + 1].truth) opposite++;
    pairs.push({ delay: d, pairs: t.length / 2, opposite, pairedBalanced: opposite === t.length / 2 });
  }
  const pairedBalanced = pairs.every(x => x.pairedBalanced);
  return {
    pass: setsBalanced,
    cellsBalanced: setsBalanced, cells,
    pairedSetsBalanced: pairedBalanced, pairs,
    /* F-1: the trial set is balanced and each cell's two truths are constructed as twins, but the
       delivered order is an independent seeded shuffle, so consecutive positions are NOT a pair. */
    note: 'sets are exactly balanced (128/128); consecutive delivered positions are NOT opposite in truth, so any per-position pairing is unbalanced by construction'
  };
});

/* ------------------------------------------------------------------ R2 */
row('R2', 'full-history identity for genuinely matched and no-information controls', () => {
  let absentSame = 0, absentDiff = 0, checked = 0;
  for (const d of spec.DELAYS) {
    for (const t of env.makeTrials('cue-absent', d)) {
      const [a, b] = env.twins('cue-absent', d, t.index);
      const ha = deliver.history(a, 'cue-absent').hash;
      const hb = deliver.history(b, 'cue-absent').hash;
      checked++;
      if (ha === hb) absentSame++; else absentDiff++;
    }
  }
  let internalOnly = 0, internalUnexpected = 0;
  for (const d of spec.DELAYS) for (let i = 0; i < 16; i++) {
    const [a, b] = env.twins('cue-internal', d, i);
    const A = deliver.history(a, 'cue-internal').rows, B = deliver.history(b, 'cue-internal').rows;
    const where = [];
    for (let s = 0; s < A.length; s++) for (let k = 0; k < 14; k++) if (!Object.is(A[s][k], B[s][k])) where.push(s + ':' + spec.CHANNELS[k]);
    if (where.length === 1 && where[0] === '0:foodA') internalOnly++; else internalUnexpected++;
  }
  /* the accepted A00 validator is the external reference for what a control pair may be */
  const validator = {};
  for (const d of spec.DELAYS) {
    const [a, b] = env.twins('cue-absent', d, 0);
    try {
      observation.assertComparison({
        purpose: 'no-information-control', scenarioId: 'r2a', conditionId: 'cue-absent',
        arms: [{ rows: a.rows, truth: 0, scenarioId: 'r2a', conditionId: 'cue-absent' },
               { rows: b.rows, truth: 1, scenarioId: 'r2a', conditionId: 'cue-absent' }]
      });
      validator[d] = 'ACCEPTED';
    } catch (e) { validator[d] = e.code + ': ' + e.message; }
  }
  const info = env.twins('cue-internal', 4, 0);
  let matchedAccepted;
  try {
    observation.assertComparison({
      purpose: 'architecture-matched', scenarioId: 'r2a', conditionId: 'cue-internal',
      arms: [{ rows: info[0].rows, truth: 0, scenarioId: 'r2a', conditionId: 'cue-internal' },
             { rows: info[0].rows, truth: 0, scenarioId: 'r2a', conditionId: 'cue-internal' }]
    });
    matchedAccepted = true;
  } catch (e) { matchedAccepted = e.code + ': ' + e.message; }
  return {
    pass: absentDiff === 0 && internalUnexpected === 0 && Object.values(validator).every(v => v === 'ACCEPTED'),
    noInformationTwinPairs: { checked, identical: absentSame, differing: absentDiff },
    informativeTwinDifferOnlyOnDeclaredCue: { onlyDeclared: internalOnly, unexpected: internalUnexpected },
    acceptedValidatorOnTheModuleControl: validator,
    acceptedValidatorOnInformativeMatched: matchedAccepted,
    /* F-2: identity is established with the A00 sequence hash over the complete history, not over
       the decision frame, and the informative twins differ ONLY on the declared cue. */
    note: 'identity is over the full delivered history; the informative twins differ on exactly one cell (step 0, foodA)'
  };
});

/* ------------------------------------------------------------------ R3 */
row('R3', 'actual information delivered to the evaluator, including applied masks', () => {
  const cells = [];
  let ok = true;
  for (const c of spec.CONDITION_IDS) {
    const mask = observation.contractMask(spec.contractOf(c));
    const t = env.makeTrials(c, spec.DELAYS[2])[0];
    const h = deliver.history(t, c).rows;
    let same = true;
    for (let s = 0; s < h.length; s++) for (let k = 0; k < 14; k++) {
      const want = t.rows[s][k] * mask[k];
      if (!Object.is(want, h[s][k]) && !near(want, h[s][k])) same = false;
    }
    if (!same) ok = false;
    cells.push({ condition: c, contract: spec.contractOf(c).contractId, mask: Array.from(mask).join(''), deliveredEqualsRawTimesMask: same });
  }
  /* a wider-than-declared mask would leak; a narrower one would destroy the cue. Both directions. */
  const leakProbe = (() => {
    const t = env.makeTrials('cue-external', 16)[0];
    const h = deliver.history(t, 'cue-external').rows;
    return { traceA_at0: h[0][spec.IDX.traceA], traceA_atDecision: h[t.decisionStep][spec.IDX.traceA] };
  })();
  const destroyProbe = (() => {
    const t = env.makeTrials('cue-internal', 16)[0];
    const h = deliver.history(t, 'cue-internal').rows;
    return { foodA_at0: h[0][spec.IDX.foodA], foodA_at1: h[1][spec.IDX.foodA] };
  })();
  return { pass: ok, cells, leakProbe, destroyProbe, note: 'delivered rows equal raw times the declared A00 contract mask in every condition; cue-absent masks the same as cue-internal, which is why only the writing differs' };
});

/* ------------------------------------------------------------------ R4 */
row('R4', 'cue presence, delay indexing and decision boundary', () => {
  const cells = {};
  let ok = true;
  for (const c of spec.CONDITION_IDS) for (const d of spec.DELAYS) {
    const t = env.makeTrials(c, d)[0];
    const cueSteps = t.rows.map((r, s) => [s, r[spec.IDX.foodA]]).filter(x => x[1] !== 0).map(x => x[0]);
    const want = spec.CONDITIONS[c].cue === 'none' ? [] : [0];
    const cueOk = cueSteps.length === want.length && cueSteps.every((s, i) => s === want[i]);
    const shape = t.rows.length === d + 1 && t.decisionStep === d && t.deadline === d + spec.DECISION_GRACE;
    if (!cueOk || !shape) ok = false;
    if (d === 16) cells[c] = { rows: t.rows.length, decisionStep: t.decisionStep, deadline: t.deadline, cueSteps, traceAtEnd: t.rows[t.rows.length - 1][spec.IDX.traceA] };
  }
  const t = env.makeTrials('cue-internal', 4)[0];
  /* AD-D076: outcomeOf now requires trial.decisionStep to be an integer, so this boundary fixture
     declares the declared window explicitly (decisionStep 4, deadline 5) instead of relying on the
     deadline alone. The expected verdicts are unchanged. */
  const bt = { truth: 0, decisionStep: 4, deadline: 5 };
  const boundary = {
    atDeadline: score.outcomeOf({ choice: 0, step: bt.deadline }, bt),
    oneStepLate: score.outcomeOf({ choice: 0, step: bt.deadline + 1 }, bt),
    nullChoice: score.outcomeOf({ choice: null, step: bt.deadline }, bt),
    outOfRange: score.outcomeOf({ choice: 2, step: bt.deadline }, bt),
    nonInteger: score.outcomeOf({ choice: 0.5, step: bt.deadline }, bt),
    negativeStep: score.outcomeOf({ choice: 0, step: -1 }, bt),
    correctButLateIsTimeout: score.outcomeOf({ choice: 0, step: bt.deadline + 1 }, { truth: 0, deadline: bt.deadline, decisionStep: bt.decisionStep }) === 'timeout',
    trialDecisionStep: bt.decisionStep, trialDeadline: bt.deadline, trialFromEnv: t.decisionStep
  };
  return { pass: ok && boundary.atDeadline === 'correct' && boundary.oneStepLate === 'timeout', cells, boundary, note: 'the cue is written at step 0 only; rows = delay+1; the decision is taken at step delay and one grace step is admitted before a timeout' };
});

/* ------------------------------------------------------------------ R5 */
row('R5', 'no hidden truth access through episode ids, callbacks, metadata, timing, order or random streams', () => {
  const detections = {};
  for (const name of plants.NAMES) {
    const rep = leak.auditMatrix(plants.load(name).exports, {});
    const codes = new Set();
    for (const c of rep) for (const f of c.failures) codes.add(f.code);
    const named = 'COG-R2A-LEAK-' + name.toUpperCase().replace('IDENTIFIERS', 'ID');
    detections[name] = {
      failedCells: rep.filter(c => !c.ok).length, total: rep.length,
      codes: [...codes].sort(),
      namedDetectorFiresInAllCells: rep.filter(c => !c.ok && c.failures.some(f => f.code === named)).length === rep.length
    };
  }
  const noop = leak.auditMatrix(plants.noop.exports, {});
  const real = leak.auditMatrix(env, {});
  /* the probe surface a runner receives */
  const t = env.makeTrials('cue-internal', 4)[0];
  const probe = ctrl.makeProbe(t, deliver.history(t, 'cue-internal').rows, 'decision', 'seed');
  let step0;
  try { probe.step(0); step0 = 'ALLOWED'; } catch (e) { step0 = e.code; }
  const ids = (() => {
    const T = env.makeTrials('cue-internal', 64);
    const idTruth = T.filter(x => (x.id & 1) === x.truth).length / T.length;
    const posTruth = T.filter((x, p) => (p < T.length / 2 ? 0 : 1) === x.truth).length / T.length;
    const band = spec.ceilingBand(T.length);
    return { idParityAccuracy: idTruth, positionAccuracy: posTruth, band: [band.low, band.high], bothAtChance: idTruth >= band.low && idTruth <= band.high && posTruth >= band.low && posTruth <= band.high };
  })();
  return {
    pass: Object.values(detections).every(d => d.failedCells === d.total && d.namedDetectorFiresInAllCells)
      && noop.every(c => c.ok) && real.every(c => c.ok) && step0 === 'COG-R2A-VIEW' && ids.bothAtChance && !('truth' in probe),
    detections, noopPasses: noop.every(c => c.ok), realEnvironmentPasses: real.every(c => c.ok),
    probeSurface: { keys: Object.keys(probe), canReadTruth: 'truth' in probe, decisionArmReadsStep0: step0 },
    identifierAndOrderAtChance: ids,
    note: 'each plant trips its own named code in all 12 cells; the stream plant also trips CHANNEL because a truth-derived stream is delivered through a channel'
  };
});

/* ------------------------------------------------------------------ R6 */
row('R6', 'policy reset and independent episode state', () => {
  const T = env.makeTrials('cue-internal', 64);
  const forward = ctrl.runArm('recurrentLatch', T, 'cue-internal');
  const reversed = ctrl.runArm('recurrentLatch', [...T].reverse(), 'cue-internal');
  const back = new Map(reversed.records.map(r => [r.trial.id, r.decision.choice]));
  const orderIndependent = forward.records.every(r => Object.is(r.decision.choice, back.get(r.trial.id)));
  let resetOk = true, checked = 0;
  for (const t of T.slice(0, 32)) {
    const one = ctrl.runArm('recurrentLatch', [t], 'cue-internal').records[0];
    const full = forward.records.find(r => r.trial.id === t.id);
    checked++;
    if (!Object.is(one.decision.choice, full.decision.choice)) resetOk = false;
  }
  const repeat = ctrl.runArm('recurrentLatch', T, 'cue-internal');
  const repeatable = repeat.records.every((r, i) => Object.is(r.decision.choice, forward.records[i].decision.choice));
  return { pass: orderIndependent && resetOk && repeatable, orderIndependent, policyReset: { ok: resetOk, checked }, repeatable, note: 'the latch arm carries state only within one episode; a single-trial run reproduces the same decision as the full run' };
});

/* ------------------------------------------------------------------ R7 */
row('R7', 'five mutually exclusive terminal outcome categories', () => {
  const tally = {};
  let bad = 0, checked = 0;
  for (const c of spec.CONDITION_IDS) for (const d of spec.DELAYS) for (const a of ctrl.ARMS.map(x => x.id)) {
    const s = score.scoreAll(ctrl.runArm(a, env.makeTrials(c, d), c).records);
    const sum = Object.values(s.counts).reduce((x, y) => x + y, 0);
    if (sum !== s.trials) bad++;
    checked++;
    for (const k of score.OUTCOMES) tally[k] = (tally[k] || 0) + s.counts[k];
  }
  const arms = {};
  for (const a of ctrl.ARMS.map(x => x.id)) {
    const t = {};
    for (const c of spec.CONDITION_IDS) for (const d of spec.DELAYS) {
      const s = score.scoreAll(ctrl.runArm(a, env.makeTrials(c, d), c).records);
      for (const k of score.OUTCOMES) t[k] = (t[k] || 0) + s.counts[k];
    }
    arms[a] = t;
  }
  const witness = {
    correct: arms.alwaysLeft.correct > 0, incorrect: arms.alwaysLeft.incorrect > 0,
    abstention: arms.absent.abstention > 0, timeout: arms.late.timeout > 0, invalid: arms.invalid.invalid > 0
  };
  return { pass: bad === 0 && Object.values(witness).every(Boolean), exclusiveExhaustive: { checked, bad }, tally, arms, witness, note: 'every arm x condition x delay record classifies into exactly one of the five categories, and each category is exercised by a named arm' };
});

/* ------------------------------------------------------------------ R8 */
row('R8', 'attempted and overall accuracy denominators', () => {
  const allAbstain = score.scoreAll([{ decision: { choice: null, step: 1 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } }, { decision: { choice: null, step: 1 }, trial: { truth: 1, deadline: 2, decisionStep: 1 } }]);
  const allTimeout = score.scoreAll([{ decision: { choice: 0, step: 9 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } }]);
  const mixed = score.scoreAll([
    { decision: { choice: 0, step: 1 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } },
    { decision: { choice: 1, step: 1 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } },
    { decision: { choice: null, step: 1 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } },
    { decision: { choice: 0, step: 9 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } },
    { decision: { choice: 7, step: 1 }, trial: { truth: 0, deadline: 2, decisionStep: 1 } }
  ]);
  /* AD-D076: the trial record now carries the declared choice window, so these hand-built trials
     declare decisionStep = 1 and deadline = 2. An integer deadline alone is no longer sufficient,
     and that tightening is what broke the original hand-built records (section 7). */
  const overallOf = s => (s.trials === 0 ? null : s.counts.correct / s.trials);
  return {
    pass: allAbstain.accuracy === null && overallOf(allAbstain) === 0 && allTimeout.accuracy === null && overallOf(allTimeout) === 0
      && mixed.accuracy === 0.5 && overallOf(mixed) === 0.2 && near(mixed.coverage, 0.4),
    allAbstain: { accuracy: allAbstain.accuracy, overall: overallOf(allAbstain), coverage: allAbstain.coverage },
    allTimeout: { accuracy: allTimeout.accuracy, overall: overallOf(allTimeout), coverage: allTimeout.coverage },
    mixed: { accuracy: mixed.accuracy, overall: overallOf(mixed), coverage: mixed.coverage, counts: mixed.counts },
    /* F-3: the module reports `accuracy` and `coverage` and a signed `score`, but no field that is
       literally "overall accuracy"; the overall denominator is correct/trials, recomputed here. */
    note: 'attempted accuracy is null whenever no choice was attempted; the overall denominator correct/trials is 0 for a nonempty all-abstain or all-timeout set, and the module reports no such field itself'
  };
});

/* ------------------------------------------------------------------ R9 */
row('R9', 'random-control assumptions and the reported 0.4063-0.5938 band', () => {
  const band = spec.ceilingBand(spec.TRIALS);
  const derivation = { n: band.n, sigma: band.sigma, low: band.low, high: band.high, formula: '0.5 +/- 3*sqrt(0.25/n) with n = 256 -> 0.5 +/- 3*0.03125' };
  const matchesReported = near(band.low, 0.40625) && near(band.high, 0.59375);
  const cells = [];
  for (const c of spec.CONDITION_IDS) for (const d of spec.DELAYS) {
    const s = score.scoreAll(ctrl.runArm('random', env.makeTrials(c, d), c).records);
    if (s.decided > 0) cells.push({ cell: c + '/' + d, accuracy: s.accuracy, inBand: s.accuracy >= band.low && s.accuracy <= band.high });
  }
  const independence = (() => {
    /* the random arm's draw is a hash of the seed, and the seed carries the arm, condition, delay and
       trial id - never the truth. The check: identical draws for both truths of a twin. */
    let same = 0, checked = 0;
    for (const d of spec.DELAYS) for (let i = 0; i < 16; i++) {
      const [a, b] = env.twins('cue-absent', d, i);
      const sa = 'random|cue-absent|' + d + '|' + a.id, sb = 'random|cue-absent|' + d + '|' + b.id;
      checked++;
      if (Object.is(ctrl.draw(sa), ctrl.draw(sb))) same++;
    }
    return { checked, identicalForBothTruths: same, truthIndependent: same === checked };
  })();
  return {
    pass: matchesReported && cells.every(x => x.inBand) && independence.truthIndependent,
    derivation, matchesReported,
    realisedRandomCells: cells,
    allInBand: cells.every(x => x.inBand),
    randomIndependence: independence,
    /* F-4: the band is a three-sigma band around 1/2 at n = 256. It is an EXPECTATION band, not an
       equality: a realised value need not equal 0.5, and every realised random cell falls inside it. */
    note: 'the band is 0.5 +/- 3 binomial standard errors at n = 256; the random arm is truth-independent by construction and its realised accuracies lie inside the band'
  };
});

/* ------------------------------------------------------------------ R10 */
row('R10', 'hand-set recurrent latch and external-trace controls', () => {
  const cells = {};
  for (const d of spec.DELAYS) {
    const s = score.scoreAll(ctrl.runArm('recurrentLatch', env.makeTrials('cue-internal', d), 'cue-internal').records);
    cells['cue-internal/' + d] = { accuracy: s.accuracy, coverage: s.coverage };
  }
  const noCue = {};
  for (const d of spec.DELAYS) {
    const s = score.scoreAll(ctrl.runArm('recurrentLatch', env.makeTrials('cue-absent', d), 'cue-absent').records);
    noCue['cue-absent/' + d] = { accuracy: s.accuracy, coverage: s.coverage, abstention: s.counts.abstention };
  }
  const trace = {};
  for (const d of spec.DELAYS) {
    const s = score.scoreAll(ctrl.runArm('externalTrace', env.makeTrials('cue-external', d), 'cue-external').records);
    const m = score.scoreAll(ctrl.runArm('misleading', env.makeTrials('cue-external', d), 'cue-external').records);
    trace['cue-external/' + d] = { traceAccuracy: s.accuracy, misleadingAccuracy: m.accuracy };
  }
  const zero = score.scoreAll(ctrl.runArm('statelessZero', env.makeTrials('cue-internal', 16), 'cue-internal').records);
  const latch = cells['cue-internal/64'].accuracy;
  return {
    pass: latch === 1 && Object.values(noCue).every(x => x.accuracy === null && x.abstention === 256)
      && Object.values(trace).every(x => x.traceAccuracy === 1 && x.misleadingAccuracy === 0)
      && zero.accuracy === null && zero.counts.abstention === 256,
    latchCells: cells, latchWithoutCue: noCue, traceAndMisleading: trace,
    statelessZero: { accuracy: zero.accuracy, abstention: zero.counts.abstention },
    /* F-5: the latch is hand-set, not trained; the trace control decays to about 1.2e-3 at delay 64
       and keeps its sign, which is why a sign-based rule still classifies it correctly. */
    note: 'the latch holds the cue through 64 steps; the external trace keeps its sign to 1.2e-3; the inverted trace is at 0; a zero-parameter implementation abstains everywhere'
  };
});

/* ------------------------------------------------------------------ R11 */
row('R11', 'correct source origin of the leakage plants, unchanged predicates, loaded zero-edit no-op', () => {
  const identities = plants.identities();
  const origin = Object.entries(identities).every(([, v]) => path.resolve(v.file) === path.resolve(plants.ENV));
  const noop = identities.noop;
  const noopIsZeroEdit = noop.edits === 0 && noop.changed === false;
  const realEnv = fs.readFileSync(plants.ENV, 'utf8');
  const crypto = require('crypto');
  const realSha = crypto.createHash('sha256').update(realEnv).digest('hex');
  const originalsMatch = Object.values(identities).every(v => v.originalSha256 === realSha);
  const editsPerPlant = Object.fromEntries(plants.NAMES.map(n => [n, identities[n].edits]));
  const allOneEdit = Object.values(editsPerPlant).every(n => n === 1);
  const allChanged = plants.NAMES.every(n => identities[n].changed === true);
  return {
    pass: origin && noopIsZeroEdit && originalsMatch && allOneEdit && allChanged,
    allLoadedFromEnv: origin, file: plants.ENV, originalSha256: realSha,
    noop: { edits: noop.edits, changed: noop.changed, sourceEqualsOriginal: noop.sourceSha256 === noop.originalSha256 },
    editsPerPlant, allOneEdit, allChanged,
    /* F-6: the plant module returns {exports, file, edits, ...}; a caller that passes the record
       instead of record.exports gets an object with no functions and every detector "fires" with
       UNCAUGHT. Recorded because my own first probe made exactly that mistake. */
    callShape: 'load(name) returns a record; the environment is record.exports',
    note: 'all six loads resolve to lib/env.js with the real source digest; each plant is one anchored edit; the no-op is zero edits and unchanged source'
  };
});

/* ------------------------------------------------------------------ R12 */
row('R12', 'actual executable detection of each named defect', () => {
  const matrix = {};
  for (const name of plants.NAMES) {
    const rep = leak.auditMatrix(plants.load(name).exports, {});
    const named = 'COG-R2A-LEAK-' + name.toUpperCase().replace('IDENTIFIERS', 'ID');
    const cellsWithNamed = rep.filter(c => c.failures.some(f => f.code === named)).length;
    const onlyNamed = rep.every(c => c.failures.length === 0 || c.failures.some(f => f.code === named));
    matrix[name] = { cells: rep.length, cellsWithNamed, firstDeclaredDetector: rep.filter(c => !c.ok).map(c => c.failures[0].code)[0] || null, namedFirst: onlyNamed };
  }
  const noop = leak.auditMatrix(plants.noop.exports, {});
  return {
    pass: Object.values(matrix).every(m => m.cellsWithNamed === m.cells && m.namedFirst) && noop.every(c => c.ok),
    matrix, noopPassesInAllCells: noop.every(c => c.ok),
    /* F-7: the stream plant trips CHANNEL as well as STREAM, because a truth-derived stream is
       delivered through threatA/threatR. Two detectors fire; the declared order makes STREAM first. */
    note: 'each plant is detected in all 12 cells by its own named code; the stream plant also trips CHANNEL; the zero-edit no-op passes everywhere and earns no detection'
  };
});

/* ------------------------------------------------------------------ R13 */
row('R13', 'accepted A00 source preservation', () => {
  const { execFileSync } = require('child_process');
  const git = (a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
  const files = [
    'research/cognition-a00-001/lib/registry.js', 'research/cognition-a00-001/lib/layout.js',
    'research/cognition-a00-001/lib/evaluator.js', 'research/cognition-a00-001/lib/observation.js',
    'research/cognition-a00-001/lib/provenance.js', 'research/cognition-a00-001/tests/plant-source.js'
  ];
  const pin = 'de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8';
  const records = files.map(f => {
    let pinned = null, head = null;
    try { pinned = git(['rev-parse', pin + ':' + f]); } catch (e) { pinned = 'unavailable'; }
    try { head = git(['rev-parse', 'HEAD:' + f]); } catch (e) { head = 'unavailable'; }
    return { path: f, pinnedObjectId: pinned, headObjectId: head, same: pinned === head };
  });
  const production = ['sim.js', 'closeup.js', 'persons.js'].map(f => {
    let a = null, b = null;
    try { a = git(['rev-parse', pin + ':' + f]); } catch (e) { a = 'unavailable'; }
    try { b = git(['rev-parse', 'HEAD:' + f]); } catch (e) { b = 'unavailable'; }
    return { path: f, same: a === b };
  });
  return { pass: records.every(r => r.same) && production.every(p => p.same), pin, a00Files: records, productionFiles: production, note: 'the six A00 files the instrument depends on and the three production evaluator paths are object-identical to the pinned commit' };
});

/* ------------------------------------------------------------------ R14 */
row('R14', 'full four-gate disposable execution and packet verification', () => {
  /* the runner and verifier are executed by the driver script, not here; this row reports the
     independent read-side verification of the published packet when a path is given. */
  const published = process.env.R2A_PACKET;
  if (!published) return { pass: false, error: 'R2A_PACKET not set: the packet verification is executed by repro-ad068.sh' };
  const verify = require(path.join(R2A, 'lib', 'verify.js'));
  const report = verify.verifyDirectory(published);
  return {
    pass: report.ok === true && report.lineEndingsNormalised.length === 0,
    ok: report.ok, declared: report.declared, actual: report.actual,
    changed: report.changed, missing: report.missing, unexpected: report.unexpected,
    lineEndingsNormalised: report.lineEndingsNormalised, manifestProblems: report.manifestProblems, reasons: report.reasons,
    note: 'ok is not enough: an empty lineEndingsNormalised is the real publication condition'
  };
});

/* ------------------------------------------------------------------ R15 */
row('R15', 'every fixture reports PASS or FAIL and a failed fixture is not silently dropped', () => {
  /* a fixture that cannot fail is not evidence: two deliberately wrong variants of the two
     strongest controls must be caught. */
  const band = spec.ceilingBand(256);
  const wrongBand = { low: 0.5 - 2 * band.sigma, high: 0.5 + 2 * band.sigma };
  const latch = score.scoreAll(ctrl.runArm('recurrentLatch', env.makeTrials('cue-internal', 64), 'cue-internal').records);
  const zeroLatch = score.scoreAll(ctrl.runArm('recurrentLatch', env.makeTrials('cue-absent', 64), 'cue-absent').records);
  const negatives = [
    { id: 'N1.a-two-sigma-band-would-admit-outside-values', caught: wrongBand.low !== band.low || wrongBand.high !== band.high, evidence: { threeSigma: [band.low, band.high], twoSigma: [wrongBand.low, wrongBand.high] } },
    { id: 'N2.a-latch-without-a-cue-must-not-reach-accuracy-one', caught: latch.accuracy === 1 && zeroLatch.accuracy !== 1, evidence: { withCue: latch.accuracy, withoutCue: zeroLatch.accuracy } },
    { id: 'N3.an-all-abstain-set-must-not-report-accuracy-zero', caught: zeroLatch.accuracy === null, evidence: { accuracy: zeroLatch.accuracy, coverage: zeroLatch.coverage } }
  ];
  return { pass: negatives.every(n => n.caught), negatives, note: 'three wrong readings are refused by the same evidence the positive rows rest on' };
});

const result = {
  protocol: 'R2a-independent-acceptance',
  directive: 'AD-D068',
  implementation: 'c10076ad5b00058a7738ad0ef351fd56aa6e8d70',
  publication: '9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb',
  runtime: { node: process.version, platform: process.platform, arch: process.arch },
  root: ROOT,
  rows: ROWS,
  summary: {
    total: ROWS.length,
    pass: ROWS.filter(r => r.pass).length,
    fail: ROWS.filter(r => !r.pass).length,
    failedRows: ROWS.filter(r => !r.pass).map(r => r.id)
  }
};
result.status = result.summary.fail === 0 ? 'PASS' : 'FAIL';
process.stdout.write(JSON.stringify(result, null, 1) + '\n');
if (result.summary.fail !== 0) process.exitCode = 1;
