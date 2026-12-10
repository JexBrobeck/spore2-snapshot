/* R2a — scoring rules.
 *
 * Five outcomes, counted apart and never merged:
 *   correct    choice equals truth            +1 point
 *   incorrect  choice is the other side       -1 point
 *   abstention no choice was made              0 points
 *   timeout    the answer came after the deadline, even if the side was right   0 points
 *   invalid    the choice is not 0 or 1, the record is malformed, or the answer came
 *              before the declared choice window                    0 points
 *
 * Two accuracies are declared, each with its own denominator, and neither is reported as the other:
 *   accuracy      correct / (correct + incorrect), null when nothing was decided
 *   accuracyOfAll correct / trials, and 0 when the set is nonempty and nothing was right
 * Both are null for an empty set. coverage is (correct + incorrect) / trials.
 * score is (correct - incorrect) / trials. A policy is reported as a triple: accuracy, coverage
 * and score, never as accuracy alone.
 */
'use strict';
const { fail } = require('../../cognition-a00-001/lib/registry');
const spec = require('./spec');

const OUTCOMES = Object.freeze(['correct', 'incorrect', 'abstention', 'timeout', 'invalid']);
const POINTS = Object.freeze({ correct: 1, incorrect: -1, abstention: 0, timeout: 0, invalid: 0 });

/** Classify one decision. The timeout and invalid checks come before any correctness check. */
function outcomeOf(decision, trial) {
  if (!trial || typeof trial !== 'object') fail('COG-R2A-SCORE', 'a trial record is required');
  const truth = trial.truth;
  if (truth !== 0 && truth !== 1) fail('COG-R2A-SCORE', 'truth must be 0 or 1, got ' + String(truth));
  if (decision === null || decision === undefined) return 'abstention';
  if (typeof decision !== 'object') fail('COG-R2A-SCORE', 'a decision must be an object or null');
  const choice = decision.choice;
  if (choice === null || choice === undefined) return 'abstention';
  if (typeof choice !== 'number' || !Number.isFinite(choice) || !Number.isInteger(choice) || (choice !== 0 && choice !== 1)) return 'invalid';
  const step = decision.step;
  if (!Number.isInteger(step) || step < 0) return 'invalid';
  if (!Number.isInteger(trial.decisionStep)) fail('COG-R2A-SCORE', 'trial decision step is not an integer');
  if (!Number.isInteger(trial.deadline)) fail('COG-R2A-SCORE', 'trial deadline is not an integer');
  /* The declared choice window is decisionStep..deadline. An answer before it is not a choice. */
  if (step < trial.decisionStep) return 'invalid';
  if (step > trial.deadline) return 'timeout';
  return choice === truth ? 'correct' : 'incorrect';
}

function emptyTally() {
  const counts = {};
  for (const o of OUTCOMES) counts[o] = 0;
  return { trials: 0, counts, points: 0, accuracy: null, accuracyOfAll: null, coverage: 0, score: 0 };
}

function add(tally, outcome) {
  if (!OUTCOMES.includes(outcome)) fail('COG-R2A-SCORE', 'unknown outcome ' + String(outcome));
  tally.trials += 1;
  tally.counts[outcome] += 1;
  tally.points += POINTS[outcome];
  return tally;
}

function summarise(tally) {
  const decided = tally.counts.correct + tally.counts.incorrect;
  return {
    trials: tally.trials,
    counts: { ...tally.counts },
    points: tally.points,
    decided,
    /* Attempted accuracy: the denominator is the trials that were decided. */
    accuracy: decided === 0 ? null : tally.counts.correct / decided,
    /* The second declared denominator: every trial, decided or not. 0 when none was right. */
    accuracyOfAll: tally.trials === 0 ? null : tally.counts.correct / tally.trials,
    coverage: tally.trials === 0 ? 0 : decided / tally.trials,
    score: tally.trials === 0 ? 0 : tally.points / tally.trials
  };
}

/** Score a list of {decision, trial} records and return the declared summary. */
function scoreAll(records) {
  const tally = emptyTally();
  for (const r of records) add(tally, outcomeOf(r.decision, r.trial));
  return summarise(tally);
}

/**
 * The no-information ceiling is a bound under declared assumptions only. It applies when the
 * delivered observation prefix is uninformative and the truth labels are balanced. Asking for
 * it on an informative condition is refused: that is the mistake the R2 design names.
 */
function ceilingApplies(conditionId) {
  const c = spec.condition(conditionId);
  return c.prefixInformation === 'absent';
}

/**
 * Check an accuracy against the chance band.
 *
 * The band is a diagnostic for one kind of summary: an uninformed guessing control that answered
 * every trial. It is not a universal statistical acceptance interval, so the guard refuses three
 * summaries, each for its own named reason:
 *   1. an informed arm — the band does not apply to it;
 *   2. an arm that decided nothing — the band is a statement about decided answers;
 *   3. a partial-coverage summary — the band is declared for full coverage only.
 */
function assertCeiling(conditionId, summary) {
  if (!ceilingApplies(conditionId)) {
    fail('COG-R2A-CEILING', 'the no-information ceiling does not apply to ' + conditionId + ': its prefix carries the cue');
  }
  if (summary.decided === 0) fail('COG-R2A-CEILING', 'the ceiling is a statement about decided answers, and nothing was decided');
  if (summary.coverage < 1) {
    fail('COG-R2A-CEILING', 'the chance band is a declared full-coverage diagnostic, and this summary is a partial-coverage summary ('
      + summary.decided + ' of ' + summary.trials + ' trials decided): it is refused');
  }
  const band = spec.ceilingBand(summary.trials);
  if (summary.accuracy < band.low || summary.accuracy > band.high) {
    fail('COG-R2A-CEILING', conditionId + ' accuracy ' + summary.accuracy.toFixed(4) + ' is outside [' + band.low.toFixed(4) + ', ' + band.high.toFixed(4) + ']');
  }
  return { conditionId, accuracy: summary.accuracy, band, decided: summary.decided };
}

module.exports = { OUTCOMES, POINTS, outcomeOf, emptyTally, add, summarise, scoreAll, ceilingApplies, assertCeiling };
