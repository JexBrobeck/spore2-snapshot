/* R2a-02 — controls, the no-information ceiling, and the scoring rules.
 *
 * The ceiling is a bound under declared assumptions, and it is checked only where those
 * assumptions hold. An arm that received an informative earlier observation is never held to it;
 * asking for the ceiling there is refused with a named code, and that refusal is itself tested.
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
  sub('the same arm twice gives the same tally', () => {
    for (const [armId, conditionId, delay] of [['random', 'cue-absent', 4], ['recurrentLatch', 'cue-internal', 16]]) {
      const a = run(armId, conditionId, delay).summary;
      const b = run(armId, conditionId, delay).summary;
      need(JSON.stringify(a) === JSON.stringify(b), 'COG-R2A-DET', armId + ' is not repeatable');
    }
  });
});

finish(state, outPath('r2a-02.json'));
