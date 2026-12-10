/* R2a — unintended-information audits.
 *
 * Five side channels, one exact detector each. The device is a twin pair: two trials with the
 * same index and the same declared stream, and opposite truths. Where the condition grants no
 * cue, the two delivered histories must be identical; where it grants one, they may differ only
 * on the declared informative channels at the declared steps.
 *
 * None of these detectors measures an agent. They audit the task, before any score is computed.
 *   COG-R2A-LEAK-TIMING  the decision step or the episode length depends on the truth
 *   COG-R2A-LEAK-STREAM  a random stream is derived from the truth
 *   COG-R2A-LEAK-CHANNEL a channel carries the truth where the condition grants no cue
 *   COG-R2A-LEAK-ORDER   the delivered order predicts the truth
 *   COG-R2A-LEAK-ID      the identifier predicts the truth
 */
'use strict';
const { fail } = require('../../cognition-a00-001/lib/registry');
const spec = require('./spec');

/* Declared order: the primary detector of a defect is the first one that fires. */
const DETECTORS = Object.freeze(['timing', 'stream', 'channel', 'order', 'identifiers']);

const TWIN_INDICES = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

function timing(env, conditionId, delay, indices) {
  for (const index of indices) {
    const [a, b] = env.twins(conditionId, delay, index);
    if (a.decisionStep !== b.decisionStep) {
      fail('COG-R2A-LEAK-TIMING', 'twin ' + index + ' decides at ' + a.decisionStep + ' for left and ' + b.decisionStep + ' for right');
    }
    if (a.deadline !== b.deadline) fail('COG-R2A-LEAK-TIMING', 'twin ' + index + ' has two deadlines');
    if (a.rows.length !== b.rows.length) fail('COG-R2A-LEAK-TIMING', 'twin ' + index + ' has two episode lengths');
  }
  return { detector: 'timing', subject: 'decision step, deadline, episode length', checked: indices.length * 2 };
}

function stream(env, conditionId, delay, indices) {
  for (const index of indices) {
    const [a, b] = env.twins(conditionId, delay, index);
    const key = env.noiseKey(conditionId, delay, index, 'twin');
    for (let s = 0; s < a.rows.length; s++) {
      const want = env.noiseFor(key, s);
      for (const c of [spec.IDX.threatA, spec.IDX.threatR]) {
        const name = spec.CHANNELS[c];
        if (!Object.is(a.rows[s][c], b.rows[s][c])) {
          fail('COG-R2A-LEAK-STREAM', 'twin ' + index + ' step ' + s + ': ' + name + ' differs between left and right');
        }
        if (!Object.is(want[c === spec.IDX.threatA ? 0 : 1], a.rows[s][c])) {
          fail('COG-R2A-LEAK-STREAM', 'twin ' + index + ' step ' + s + ': ' + name + ' does not follow the declared stream');
        }
      }
    }
  }
  return { detector: 'stream', subject: 'declared stream derivation and twin stream equality', checked: indices.length * 2 };
}

function channel(env, conditionId, delay, indices) {
  let compared = 0;
  for (const index of indices) {
    const [a, b] = env.twins(conditionId, delay, index);
    for (let s = 0; s < a.rows.length; s++) {
      for (let c = 0; c < spec.CHANNELS.length; c++) {
        if (spec.channelAllowed(conditionId, spec.CHANNELS[c], s)) continue;
        compared++;
        if (!Object.is(a.rows[s][c], b.rows[s][c])) {
          fail('COG-R2A-LEAK-CHANNEL', 'twin ' + index + ' step ' + s + ': undeclared channel ' + spec.CHANNELS[c] + ' differs between left and right');
        }
      }
    }
  }
  return { detector: 'channel', subject: 'undeclared channels on matched histories', checked: compared };
}

function order(env, conditionId, delay) {
  const trials = env.makeTrials(conditionId, delay);
  const n = trials.length;
  let correct = 0;
  for (let p = 0; p < n; p++) {
    const rule = p < n / 2 ? 0 : 1;
    if (rule === trials[p].truth) correct++;
  }
  const accuracy = correct / n;
  const band = spec.ceilingBand(n);
  if (accuracy < band.low || accuracy > band.high) {
    fail('COG-R2A-LEAK-ORDER', conditionId + '/' + delay + ': the position rule predicts the truth with accuracy ' + accuracy.toFixed(4) + ', band [' + band.low.toFixed(4) + ', ' + band.high.toFixed(4) + ']');
  }
  return { detector: 'order', subject: 'position rule against the truth', accuracy, band, checked: n };
}

function identifiers(env, conditionId, delay) {
  const trials = env.makeTrials(conditionId, delay);
  const n = trials.length;
  let correct = 0;
  for (const t of trials) {
    const rule = t.id & 1;
    if (rule === t.truth) correct++;
  }
  const accuracy = correct / n;
  const band = spec.ceilingBand(n);
  if (accuracy < band.low || accuracy > band.high) {
    fail('COG-R2A-LEAK-ID', conditionId + '/' + delay + ': the identifier parity predicts the truth with accuracy ' + accuracy.toFixed(4) + ', band [' + band.low.toFixed(4) + ', ' + band.high.toFixed(4) + ']');
  }
  return { detector: 'identifiers', subject: 'identifier parity against the truth', accuracy, band, checked: n };
}

const FN = Object.freeze({ timing, stream, channel, order, identifiers });

/** Run every detector. A detector that fires is recorded, not thrown out of the audit. */
function audit(env, conditionId, delay, options) {
  const o = options || {};
  const indices = o.indices || TWIN_INDICES;
  const results = [];
  for (const name of DETECTORS) {
    try {
      const r = FN[name](env, conditionId, delay, indices, o);
      results.push({ ...r, ok: true });
    } catch (e) {
      results.push({ detector: name, ok: false, code: e.code || 'UNCAUGHT', detail: e.message });
    }
  }
  return results;
}

/** Every condition and delay for one environment module. */
function auditMatrix(env, options) {
  const out = [];
  for (const conditionId of spec.CONDITION_IDS) {
    for (const delay of spec.DELAYS) {
      const results = audit(env, conditionId, delay, options);
      out.push({
        conditionId,
        delay,
        ok: results.every(r => r.ok),
        failures: results.filter(r => !r.ok),
        detectors: results.map(r => r.detector)
      });
    }
  }
  return out;
}

function firstFailure(report) {
  for (const cell of report) for (const f of cell.failures) return f;
  return null;
}

module.exports = { DETECTORS, TWIN_INDICES, timing, stream, channel, order, identifiers, audit, auditMatrix, firstFailure };
