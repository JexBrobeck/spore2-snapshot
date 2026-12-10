/* R2a — controller arms.
 *
 * Each arm is a policy with a declared view. The probe enforces the view: an arm declared
 * `access: 'none'` cannot read any step, and an arm declared `access: 'decision'` cannot read an
 * earlier step — either read throws COG-R2A-VIEW instead of quietly receiving the cue. An arm
 * never receives the truth.
 *
 * Two arms are implementations of the accepted A00 evaluator, not policies written here:
 *   recurrentLatch  B1-8, two active cells, a hand-set self-recurrence that holds the cue
 *   statelessZero   B0-8, zero parameters, so the turn output is zero and the arm abstains
 *
 * The hand-set latch is a known-answer mechanism control. It is not a trained network and
 * nothing here is evidence that learning finds such a latch.
 */
'use strict';
const { fail } = require('../../cognition-a00-001/lib/registry');
const { evaluate } = require('../../cognition-a00-001/lib/evaluator');
const { offsets } = require('../../cognition-a00-001/lib/layout');
const { getKind } = require('../../cognition-a00-001/lib/registry');
const spec = require('./spec');
const deliver = require('./deliver');

const ACCESS = Object.freeze(['none', 'decision', 'full']);

const ARMS = Object.freeze([
  { id: 'alwaysLeft', access: 'none', reads: 'nothing', note: 'constant left: the 50 % ceiling under balanced labels' },
  { id: 'alwaysRight', access: 'none', reads: 'nothing', note: 'constant right: the same ceiling from the other side' },
  { id: 'random', access: 'none', reads: 'a declared random draw, not the observation', note: 'random choice at the ceiling' },
  { id: 'perfectMemory', access: 'full', reads: 'step 0 foodA', note: 'oracle memory: the task is solvable, so a floor is a missing-information result' },
  { id: 'reactive', access: 'decision', reads: 'decision-step foodA only', note: 'no decision-time information; a declared left tie-break' },
  { id: 'externalTrace', access: 'decision', reads: 'decision-step traceA', note: 'memory supplied by the environment, identical for every arm' },
  { id: 'misleading', access: 'decision', reads: 'decision-step traceA, inverted', note: 'deliberately wrong information' },
  { id: 'absent', access: 'none', reads: 'nothing, and makes no choice', note: 'abstention is a separate outcome' },
  { id: 'late', access: 'full', reads: 'step 0 foodA, answered after the deadline', note: 'a late correct answer is a timeout' },
  { id: 'invalid', access: 'none', reads: 'nothing', note: 'an out-of-range action is invalid, never coerced' },
  { id: 'recurrentLatch', access: 'full', reads: 'A00 B1-8 recurrent state', note: 'internal retention through the accepted evaluator' },
  { id: 'statelessZero', access: 'decision', reads: 'A00 B0-8 with zero parameters', note: 'an implementation with no memory abstains' }
]);

const BY_ID = Object.freeze(Object.fromEntries(ARMS.map(a => [a.id, a])));

function arm(id) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(BY_ID, id)) fail('COG-R2A-ARM', 'unknown arm ' + String(id));
  return BY_ID[id];
}

function makeProbe(trial, delivered, access, seed) {
  if (!ACCESS.includes(access)) fail('COG-R2A-ARM', 'unknown access ' + String(access));
  const probe = {
    id: trial.id,
    delay: trial.delay,
    decisionStep: trial.decisionStep,
    deadline: trial.deadline,
    seed,
    get length() { return delivered.length; },
    step(s) {
      if (!Number.isInteger(s) || s < 0 || s > trial.decisionStep) {
        fail('COG-R2A-VIEW', 'step ' + String(s) + ' is outside 0..' + trial.decisionStep);
      }
      if (access === 'none') {
        fail('COG-R2A-VIEW', 'an arm with no observation access may not read step ' + s);
      }
      if (access === 'decision' && s !== trial.decisionStep) {
        fail('COG-R2A-VIEW', 'a decision-time arm may not read step ' + s);
      }
      return delivered[s];
    }
  };
  return probe;
}

function signChoice(value) {
  if (value > 0) return 1;
  if (value < 0) return 0;
  return null;
}

/** A declared draw: a hash of the arm and of the trial identity, never of the truth. */
function draw(seed) {
  let h = 2166136261;
  const text = 'draw|' + seed;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h / 4294967296;
}

function latchParams() {
  const kind = getKind('B1-8');
  const o = offsets(kind.H);
  const p = new Float64Array(kind.parameterCount);
  p[0 * spec.CHANNELS.length + spec.IDX.foodA] = 4;
  p[o.BH + 0] = 0;
  p[o.REC + 0 * kind.H + 0] = 2;
  p[o.HO + 0] = 1.5;
  return p;
}

const LATCH = latchParams();
const ZERO_B0 = new Float64Array(getKind('B0-8').parameterCount);
const FULL_MASK = new Float64Array(8).fill(1);

function runRecurrent(probe, delivered, limit) {
  let state = { h: new Float64Array(8), t: 0 };
  let turnAtChoice = 0;
  const last = Math.min(probe.decisionStep, limit === undefined ? probe.decisionStep : limit);
  for (let s = 0; s <= last; s++) {
    const got = evaluate('B1-8', LATCH, state, probe.step(s), { A: 2, integrity: FULL_MASK });
    state = got.state;
    if (s === probe.decisionStep) turnAtChoice = got.outputs[0];
  }
  return turnAtChoice;
}

function runStateless(probe) {
  const got = evaluate('B0-8', ZERO_B0, null, probe.step(probe.decisionStep), { A: 8, integrity: FULL_MASK });
  return got.outputs[0];
}

const RUNNERS = Object.freeze({
  alwaysLeft: probe => ({ choice: 0, step: probe.deadline }),
  alwaysRight: probe => ({ choice: 1, step: probe.deadline }),
  random: probe => ({ choice: draw(probe.seed) < 0.5 ? 0 : 1, step: probe.deadline }),
  perfectMemory: probe => ({ choice: signChoice(probe.step(0)[spec.IDX.foodA]), step: probe.deadline }),
  reactive: probe => {
    const v = probe.step(probe.decisionStep)[spec.IDX.foodA];
    const choice = signChoice(v);
    /* Declared tie-break: with no decision-time information the arm still commits to a side. */
    return { choice: choice === null ? 0 : choice, step: probe.deadline, tieBreak: choice === null };
  },
  externalTrace: probe => ({ choice: signChoice(probe.step(probe.decisionStep)[spec.IDX.traceA]), step: probe.deadline }),
  misleading: probe => {
    const choice = signChoice(probe.step(probe.decisionStep)[spec.IDX.traceA]);
    return { choice: choice === null ? null : (choice === 0 ? 1 : 0), step: probe.deadline };
  },
  absent: probe => ({ choice: null, step: probe.deadline }),
  late: probe => ({ choice: signChoice(probe.step(0)[spec.IDX.foodA]), step: probe.deadline + 1 }),
  invalid: probe => ({ choice: 2, step: probe.deadline }),
  recurrentLatch: probe => {
    const turn = runRecurrent(probe);
    return { choice: signChoice(turn), step: probe.deadline, turn };
  },
  statelessZero: probe => {
    const turn = runStateless(probe);
    return { choice: signChoice(turn), step: probe.deadline, turn };
  }
});

/** Run one arm over a trial list; every record keeps its delivered history and its decision. */
function runArm(armId, trials, conditionId) {
  const a = arm(armId);
  if (typeof RUNNERS[armId] !== 'function') fail('COG-R2A-ARM', 'arm ' + armId + ' has no runner');
  const records = [];
  for (const trial of trials) {
    const delivered = deliver.history(trial, conditionId).rows;
    const probe = makeProbe(trial, delivered, a.access, armId + '|' + conditionId + '|' + trial.delay + '|' + trial.id);
    const decision = RUNNERS[armId](probe);
    records.push({ trial, delivered, decision });
  }
  return { arm: a, records };
}

module.exports = { ACCESS, ARMS, BY_ID, arm, makeProbe, signChoice, draw, runArm, RUNNERS, LATCH, ZERO_B0, latchParams };
