/* R2a — scoring rules.
 *
 * Five outcomes, counted apart and never merged:
 *   correct    choice equals truth            +1 point
 *   incorrect  choice is the other side       -1 point
 *   abstention no choice was made              0 points
 *   timeout    the answer came after the deadline, even if the side was right   0 points
 *   invalid    the choice is not 0 or 1, or the record is malformed           0 points
 *
 * accuracy is correct / (correct + incorrect) and is null when nothing was decided.
 * coverage is (correct + incorrect) / trials. A policy is reported as a pair, never as
 * accuracy alone. score is (correct - incorrect) / trials.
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
  if (!Number.isInteger(trial.deadline)) fail('COG-R2A-SCORE', 'trial deadline is not an integer');
  if (step > trial.deadline) return 'timeout';
  return choice === truth ? 'correct' : 'incorrect';
}

function emptyTally() {
  const counts = {};
  for (const o of OUTCOMES) counts[o] = 0;
  return { trials: 0, counts, points: 0, accuracy: null, coverage: 0, score: 0 };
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
    accuracy: decided === 0 ? null : tally.counts.correct / decided,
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

/** Check an accuracy against the ceiling band, and refuse to apply the ceiling to an informed arm. */
function assertCeiling(conditionId, summary) {
  if (!ceilingApplies(conditionId)) {
    fail('COG-R2A-CEILING', 'the no-information ceiling does not apply to ' + conditionId + ': its prefix carries the cue');
  }
  if (summary.decided === 0) fail('COG-R2A-CEILING', 'the ceiling is a statement about decided answers, and nothing was decided');
  const band = spec.ceilingBand(summary.trials);
  if (summary.accuracy < band.low || summary.accuracy > band.high) {
    fail('COG-R2A-CEILING', conditionId + ' accuracy ' + summary.accuracy.toFixed(4) + ' is outside [' + band.low.toFixed(4) + ', ' + band.high.toFixed(4) + ']');
  }
  return { conditionId, accuracy: summary.accuracy, band, decided: summary.decided };
}

module.exports = { OUTCOMES, POINTS, outcomeOf, emptyTally, add, summarise, scoreAll, ceilingApplies, assertCeiling };
