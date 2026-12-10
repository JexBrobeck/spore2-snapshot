/* R2a-02 — controls, the no-information ceiling, and the scoring rules.
 *
 * The ceiling is a bound under declared assumptions, and it is checked only where those
 * assumptions hold. An arm that received an informative earlier observation is never held to it;
 * asking for the ceiling there is refused with a named code, and that refusal is itself tested.
 * The chance band is a full-coverage diagnostic for guessing controls, so a partial-coverage
 * summary is refused as well, for its own named reason.
 *
 * The scoring rules declare two accuracies with two denominators, a five-category outcome and a
 * choice window that starts at the decision step. Each rule has a direct known-answer test, and
 * the two boundary rules carry a targeted negative control: a rule that ignores the correction
 * would accept the record the scorer rejects.
 */
'use strict';
const { makeRun, finish, outPath, need, fail, metric } = require('./harness');
const spec = require('../lib/spec');
const env = require('../lib/env');
const deliver = require('../lib/deliver');
const controllers = require('../lib/controllers');
const score = require('../lib/score');

const { state, group } = makeRun('R2A-02');

function run(armId, conditionId, delay) {
  const trials = env.makeTrials(conditionId, delay);
  const out = controllers.runArm(armId, trials, conditionId);
  return { records: out.records, summary: score.scoreAll(out.records), trials };
}

function expectCode(code, body, what) {
  let threw = null;
  try {
    body();
  } catch (e) {
    threw = e;
  }
  need(threw !== null, 'COG-R2A-ASSERT', what + ': nothing was rejected');
  need(threw.code === code, 'COG-R2A-ASSERT', what + ': rejected as ' + (threw.code || threw.message) + ', expected ' + code);
  return threw;
}

group('R2A-02 guessing controls sit at the declared ceiling', sub => {
  for (const delay of spec.DELAYS) {
    sub('delay ' + delay + ': the four uninformed policies are at the no-information ceiling', () => {
      for (const armId of ['alwaysLeft', 'alwaysRight', 'random', 'reactive']) {
        const r = run(armId, 'cue-absent', delay);
        need(r.summary.decided === spec.TRIALS, 'COG-R2A-CEILING', armId + ' decided ' + r.summary.decided + ' of ' + spec.TRIALS);
        const checked = score.assertCeiling('cue-absent', r.summary);
        need(checked.band.high < 1, 'COG-R2A-CEILING', 'the band is not a band');
        metric(state, 'ceilingChecks', 1);
        metric(state, 'decisionsScored', r.summary.trials);
      }
    });
  }
  sub('a constant policy reaches exactly half of the balanced labels', () => {
    const r = run('alwaysLeft', 'cue-internal', 16);
    need(r.summary.counts.correct === 128 && r.summary.counts.incorrect === 128,
      'COG-R2A-CEILING', 'always-left scored ' + r.summary.counts.correct + ' correct and ' + r.summary.counts.incorrect + ' incorrect');
    need(r.summary.accuracy === 0.5 && r.summary.score === 0, 'COG-R2A-CEILING', 'accuracy ' + r.summary.accuracy + ', score ' + r.summary.score);
    need(r.summary.accuracyOfAll === 0.5, 'COG-R2A-CEILING', 'accuracy over all trials ' + r.summary.accuracyOfAll);
  });
  sub('a partial-coverage summary inside the band is refused as a diagnostic', () => {
    const trials = env.makeTrials('cue-absent', 16).slice(0, 100);
    const records = trials.map((trial, i) => {
      if (i >= 60) return { trial, decision: null };
      const right = i < 31;
      return { trial, decision: { choice: right ? trial.truth : 1 - trial.truth, step: trial.decisionStep } };
    });
    const s = score.scoreAll(records);
    need(s.trials === 100 && s.decided === 60 && s.coverage === 0.6, 'COG-R2A-CEILING', 'the control is not partial-coverage: ' + s.coverage);
    need(s.accuracy === 31 / 60, 'COG-R2A-CEILING', 'attempted accuracy ' + s.accuracy);
    const band = spec.ceilingBand(s.trials);
    need(s.accuracy >= band.low && s.accuracy <= band.high, 'COG-R2A-CEILING', 'the attempted accuracy is outside the band, so coverage is not the reason');
    const e = expectCode('COG-R2A-CEILING', () => score.assertCeiling('cue-absent', s), 'a partial-coverage summary');
    need(/partial-coverage/.test(e.message), 'COG-R2A-CEILING', 'the refusal did not name coverage: ' + e.message);
    metric(state, 'partialCoverageRefusals', 1);
  });
});

group('R2A-02 the ceiling is not imposed on an informed agent', sub => {
  for (const delay of spec.DELAYS) {
    sub('delay ' + delay + ': the recurrent latch keeps the cue and exceeds the ceiling', () => {
      const r = run('recurrentLatch', 'cue-internal', delay);
      need(r.summary.accuracy === 1, 'COG-R2A-CEILING', 'the latch scored ' + r.summary.accuracy + ' at delay ' + delay);
      need(r.summary.coverage === 1, 'COG-R2A-CEILING', 'the latch covered ' + r.summary.coverage);
      const band = spec.ceilingBand(spec.TRIALS);
      need(r.summary.accuracy > band.high, 'COG-R2A-CEILING', 'the latch did not exceed the ceiling band');
      metric(state, 'informedLatchChecks', 1);
    });
  }
  sub('asking for the ceiling on an informed condition is refused, with its own reason', () => {
    const r = run('recurrentLatch', 'cue-internal', 16);
    const e = expectCode('COG-R2A-CEILING', () => score.assertCeiling('cue-internal', r.summary), 'the ceiling on an informed arm');
    need(/does not apply/.test(e.message), 'COG-R2A-CEILING', 'the refusal did not name the reason: ' + e.message);
  });
  sub('an arm that decided nothing is refused, with a different reason', () => {
    const r = run('recurrentLatch', 'cue-absent', 16);
    need(r.summary.counts.abstention === spec.TRIALS, 'COG-R2A-CEILING', 'the latch made ' + r.summary.counts.abstention + ' abstentions');
    const e = expectCode('COG-R2A-CEILING', () => score.assertCeiling('cue-absent', r.summary), 'the ceiling on an undecided arm');
    need(/nothing was decided/.test(e.message), 'COG-R2A-CEILING', 'the refusal did not name the reason: ' + e.message);
  });
});

group('R2A-02 memory controls separate internal from external', sub => {
  sub('perfect memory solves the task, so a floor is a missing-information result', () => {
    const r = run('perfectMemory', 'cue-internal', 64);
    need(r.summary.accuracy === 1 && r.summary.counts.correct === spec.TRIALS, 'COG-R2A-CONTROL', 'perfect memory scored ' + r.summary.accuracy);
    metric(state, 'perfectMemoryChecks', 1);
  });
  sub('perfect memory abstains when no cue was shown', () => {
    const r = run('perfectMemory', 'cue-absent', 16);
    need(r.summary.counts.abstention === spec.TRIALS && r.summary.accuracy === null, 'COG-R2A-CONTROL', 'perfect memory claimed accuracy without a cue');
    need(r.summary.coverage === 0, 'COG-R2A-CONTROL', 'coverage ' + r.summary.coverage);
  });
  sub('the external trace is legitimate memory and is read at decision time', () => {
    const r = run('externalTrace', 'cue-external', 64);
    need(r.summary.counts.correct === spec.TRIALS, 'COG-R2A-CONTROL', 'the trace arm scored ' + r.summary.accuracy + ' at delay 64');
    metric(state, 'externalTraceChecks', 1);
  });
  sub('the trace arm abstains when the contract supplies no trace', () => {
    const r = run('externalTrace', 'cue-internal', 16);
    need(r.summary.counts.abstention === spec.TRIALS, 'COG-R2A-CONTROL', 'the trace arm decided without a trace');
  });
  sub('the reactive arm has no decision-time information and only guesses', () => {
    const r = run('reactive', 'cue-internal', 16);
    const band = spec.ceilingBand(spec.TRIALS);
    need(r.summary.decided === spec.TRIALS, 'COG-R2A-CONTROL', 'the reactive arm decided ' + r.summary.decided + ' of ' + spec.TRIALS);
    need(r.summary.accuracy >= band.low && r.summary.accuracy <= band.high, 'COG-R2A-CONTROL', 'the reactive arm scored ' + r.summary.accuracy);
    need(r.summary.counts.abstention === 0, 'COG-R2A-CONTROL', 'the tie-break did not commit');
    need(r.summary.counts.abstention === 0 && r.summary.accuracy === 0.5, 'COG-R2A-CONTROL', 'the reactive arm is not the declared tie-break');
  });
  sub('a decision-time arm cannot read the earlier cue at all', () => {
    const t = env.makeTrials('cue-internal', 4)[0];
    const delivered = deliver.history(t, 'cue-internal').rows;
    const probe = controllers.makeProbe(t, delivered, 'decision', 'view-test');
    expectCode('COG-R2A-VIEW', () => probe.step(0), 'a decision-time read of step 0');
    need(probe.step(t.decisionStep).length === 14, 'COG-R2A-VIEW', 'the permitted read failed');
  });
  sub('an arm with no observation access cannot read any step', () => {
    const t = env.makeTrials('cue-external', 16)[2];
    const delivered = deliver.history(t, 'cue-external').rows;
    const probe = controllers.makeProbe(t, delivered, 'none', 'view-none');
    expectCode('COG-R2A-VIEW', () => probe.step(0), 'a no-access read of step 0');
    expectCode('COG-R2A-VIEW', () => probe.step(t.decisionStep), 'a no-access read of the decision step');
    need(probe.id === t.id && probe.delay === t.delay && probe.length === delivered.length,
      'COG-R2A-VIEW', 'the no-access probe lost its declared fields');
    metric(state, 'viewRefusals', 2);
  });
  sub('the permitted reads are still permitted for decision and full access', () => {
    const t = env.makeTrials('cue-external', 16)[2];
    const delivered = deliver.history(t, 'cue-external').rows;
    const decision = controllers.makeProbe(t, delivered, 'decision', 'view-decision');
    need(decision.step(t.decisionStep).length === spec.CHANNELS.length, 'COG-R2A-VIEW', 'the decision arm could not read the decision step');
    const full = controllers.makeProbe(t, delivered, 'full', 'view-full');
    need(full.step(0).length === spec.CHANNELS.length, 'COG-R2A-VIEW', 'the full arm could not read step 0');
    need(full.step(t.decisionStep).length === spec.CHANNELS.length, 'COG-R2A-VIEW', 'the full arm could not read the decision step');
    expectCode('COG-R2A-VIEW', () => decision.step(1), 'a decision-time read of step 1');
    expectCode('COG-R2A-VIEW', () => full.step(t.decisionStep + 1), 'a full-access read past the decision step');
    metric(state, 'viewPermittedReads', 3);
  });
  sub('an implementation with no memory abstains, and is not scored as accurate', () => {
    const r = run('statelessZero', 'cue-internal', 16);
    need(r.summary.counts.abstention === spec.TRIALS && r.summary.accuracy === null, 'COG-R2A-CONTROL', 'the zero network claimed a decision');
  });
  sub('the latch also works when the trace is present, because the cue was shown', () => {
    const r = run('recurrentLatch', 'cue-external', 16);
    need(r.summary.counts.correct === spec.TRIALS, 'COG-R2A-CONTROL', 'the latch scored ' + r.summary.accuracy + ' with a trace present');
  });
});

group('R2A-02 deliberately misleading information', sub => {
  sub('an inverted trace is scored below chance, so the labels matter', () => {
    const r = run('misleading', 'cue-external', 16);
    need(r.summary.counts.incorrect === spec.TRIALS, 'COG-R2A-CONTROL', 'the misleading arm scored ' + r.summary.accuracy);
    need(r.summary.accuracy === 0 && r.summary.score === -1, 'COG-R2A-CONTROL', 'accuracy ' + r.summary.accuracy + ', score ' + r.summary.score);
    metric(state, 'misleadingChecks', 1);
  });
  sub('the same inversion without a trace abstains instead of guessing', () => {
    const r = run('misleading', 'cue-internal', 16);
    need(r.summary.counts.abstention === spec.TRIALS, 'COG-R2A-CONTROL', 'the misleading arm invented a trace');
  });
});

group('R2A-02 scoring rules', sub => {
  sub('abstention is a separate outcome with no accuracy credit', () => {
    const r = run('absent', 'cue-internal', 4);
    need(r.summary.counts.abstention === spec.TRIALS, 'COG-R2A-SCORE', 'abstentions ' + r.summary.counts.abstention);
    need(r.summary.accuracy === null && r.summary.coverage === 0 && r.summary.score === 0, 'COG-R2A-SCORE', 'abstention earned credit');
    need(r.summary.points === 0, 'COG-R2A-SCORE', 'abstention points ' + r.summary.points);
  });
  sub('a late correct answer is a timeout, not a correct answer', () => {
    const r = run('late', 'cue-internal', 16);
    need(r.summary.counts.timeout === spec.TRIALS, 'COG-R2A-SCORE', 'timeouts ' + r.summary.counts.timeout);
    need(r.summary.counts.correct === 0, 'COG-R2A-SCORE', 'a late answer was counted correct');
    let right = 0;
    for (const rec of r.records) if (rec.decision.choice === rec.trial.truth) right++;
    need(right === spec.TRIALS, 'COG-R2A-SCORE', 'the late arm was not actually right (' + right + ')');
    metric(state, 'timeoutChecks', 1);
  });
  sub('an out-of-range action is invalid and is never coerced', () => {
    const r = run('invalid', 'cue-internal', 4);
    need(r.summary.counts.invalid === spec.TRIALS, 'COG-R2A-SCORE', 'invalid ' + r.summary.counts.invalid);
    need(r.summary.counts.correct === 0 && r.summary.counts.incorrect === 0, 'COG-R2A-SCORE', 'an invalid action was scored as a choice');
  });
  sub('a non-finite choice and a negative step are invalid', () => {
    const t = env.makeTrials('cue-internal', 4)[0];
    need(score.outcomeOf({ choice: NaN, step: t.deadline }, t) === 'invalid', 'COG-R2A-SCORE', 'NaN was not invalid');
    need(score.outcomeOf({ choice: 1, step: -1 }, t) === 'invalid', 'COG-R2A-SCORE', 'a negative step was not invalid');
    need(score.outcomeOf({ choice: 1.5, step: t.deadline }, t) === 'invalid', 'COG-R2A-SCORE', '1.5 was not invalid');
    need(score.outcomeOf({ choice: 0, step: t.deadline + 1 }, t) === 'timeout', 'COG-R2A-SCORE', 'a late step was not a timeout');
    need(score.outcomeOf(null, t) === 'abstention', 'COG-R2A-SCORE', 'null was not an abstention');
    need(score.outcomeOf({ choice: t.truth, step: t.deadline }, t) === 'correct', 'COG-R2A-SCORE', 'a right answer was not correct');
  });
  sub('the five outcomes are counted apart and their points are declared', () => {
    need(score.OUTCOMES.length === 5, 'COG-R2A-SCORE', 'outcome list');
    need(score.POINTS.correct === 1 && score.POINTS.incorrect === -1 && score.POINTS.abstention === 0 && score.POINTS.timeout === 0 && score.POINTS.invalid === 0,
      'COG-R2A-SCORE', 'points are not the declared ones');
  });
  sub('the two declared accuracies use their own denominators', () => {
    const trials = env.makeTrials('cue-internal', 4).slice(0, 4);
    const records = [
      { trial: trials[0], decision: { choice: trials[0].truth, step: trials[0].decisionStep } },
      { trial: trials[1], decision: { choice: trials[1].truth, step: trials[1].deadline } },
      { trial: trials[2], decision: { choice: 1 - trials[2].truth, step: trials[2].decisionStep } },
      { trial: trials[3], decision: null }
    ];
    const s = score.scoreAll(records);
    need(s.trials === 4 && s.decided === 3, 'COG-R2A-SCORE', 'trials ' + s.trials + ', decided ' + s.decided);
    need(s.counts.correct === 2 && s.counts.incorrect === 1 && s.counts.abstention === 1, 'COG-R2A-SCORE', 'counts ' + JSON.stringify(s.counts));
    need(s.accuracy === 2 / 3, 'COG-R2A-SCORE', 'attempted accuracy ' + s.accuracy);
    need(s.accuracyOfAll === 2 / 4, 'COG-R2A-SCORE', 'accuracy over all trials ' + s.accuracyOfAll);
    need(s.accuracy !== s.accuracyOfAll, 'COG-R2A-SCORE', 'the two denominators gave one number');
    need(s.coverage === 3 / 4 && s.score === 1 / 4 && s.points === 1, 'COG-R2A-SCORE', 'coverage ' + s.coverage + ', score ' + s.score + ', points ' + s.points);
    metric(state, 'accuracyDenominatorChecks', 1);
  });
  sub('an all-abstain, all-timeout or all-invalid set scores zero over all trials', () => {
    for (const [armId, outcome] of [['absent', 'abstention'], ['late', 'timeout'], ['invalid', 'invalid']]) {
      const r = run(armId, 'cue-internal', 16);
      need(r.summary.counts[outcome] === spec.TRIALS, 'COG-R2A-SCORE', armId + ': ' + outcome + ' ' + r.summary.counts[outcome]);
      need(r.summary.accuracy === null, 'COG-R2A-SCORE', armId + ': attempted accuracy ' + r.summary.accuracy);
      need(r.summary.accuracyOfAll === 0, 'COG-R2A-SCORE', armId + ': accuracy over all trials ' + r.summary.accuracyOfAll);
      need(r.summary.coverage === 0, 'COG-R2A-SCORE', armId + ': coverage ' + r.summary.coverage);
    }
    metric(state, 'zeroAccuracyOfAllChecks', 3);
  });
  sub('an empty set has no accuracy at all', () => {
    const s = score.scoreAll([]);
    need(s.trials === 0 && s.decided === 0, 'COG-R2A-SCORE', 'the empty set has trials');
    need(s.accuracy === null && s.accuracyOfAll === null, 'COG-R2A-SCORE', 'the empty set claimed an accuracy');
    need(s.coverage === 0 && s.score === 0 && s.points === 0, 'COG-R2A-SCORE', 'the empty set carries a value');
  });
  sub('the declared choice window starts at the decision step and ends at the deadline', () => {
    const t = env.makeTrials('cue-internal', 4)[0];
    const right = t.truth;
    const other = 1 - t.truth;
    need(t.decisionStep === t.delay && t.deadline === t.delay + spec.DECISION_GRACE, 'COG-R2A-SCORE', 'trial window is not the declared one');
    need(score.outcomeOf({ choice: right, step: t.decisionStep }, t) === 'correct', 'COG-R2A-SCORE', 'a right answer at the decision step was not correct');
    need(score.outcomeOf({ choice: other, step: t.decisionStep }, t) === 'incorrect', 'COG-R2A-SCORE', 'a wrong answer at the decision step was not incorrect');
    need(score.outcomeOf({ choice: right, step: t.deadline }, t) === 'correct', 'COG-R2A-SCORE', 'the grace step lost its credit');
    need(score.outcomeOf({ choice: other, step: t.deadline }, t) === 'incorrect', 'COG-R2A-SCORE', 'the grace step lost its classification');
    need(score.outcomeOf({ choice: right, step: t.deadline + 1 }, t) === 'timeout', 'COG-R2A-SCORE', 'a late answer was not a timeout');
    need(score.outcomeOf({ choice: right, step: t.decisionStep - 1 }, t) === 'invalid', 'COG-R2A-SCORE', 'a premature answer was not invalid');
    need(score.outcomeOf({ choice: right, step: 0 }, t) === 'invalid', 'COG-R2A-SCORE', 'an answer at the cue step was not invalid');
    metric(state, 'windowChecks', 7);
  });
  sub('a premature choice is invalid, and a truth-only rule would wrongly accept it', () => {
    const records = env.makeTrials('cue-internal', 16).map(trial => ({
      trial,
      decision: { choice: trial.truth, step: trial.decisionStep - 1 }
    }));
    const s = score.scoreAll(records);
    need(s.counts.invalid === spec.TRIALS, 'COG-R2A-SCORE', 'invalid ' + s.counts.invalid + ' of ' + spec.TRIALS);
    need(s.counts.correct === 0 && s.counts.incorrect === 0, 'COG-R2A-SCORE', 'a premature answer was counted as a choice');
    need(s.decided === 0 && s.accuracy === null && s.accuracyOfAll === 0, 'COG-R2A-SCORE', 'a premature set claimed an accuracy');
    /* Negative control: the rule this correction replaced compared only the side with the truth. */
    const truthOnly = records.filter(r => r.decision.choice === r.trial.truth).length;
    need(truthOnly === spec.TRIALS, 'COG-R2A-SCORE', 'the negative control did not accept the premature answers (' + truthOnly + ')');
    metric(state, 'prematureInvalidChecks', 1);
  });
  sub('the same arm twice gives the same tally', () => {
    for (const [armId, conditionId, delay] of [['random', 'cue-absent', 4], ['recurrentLatch', 'cue-internal', 16]]) {
      const a = run(armId, conditionId, delay).summary;
      const b = run(armId, conditionId, delay).summary;
      need(JSON.stringify(a) === JSON.stringify(b), 'COG-R2A-DET', armId + ' is not repeatable');
    }
  });
});

finish(state, outPath('r2a-02.json'));
