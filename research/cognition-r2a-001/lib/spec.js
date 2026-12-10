/* R2a — frozen experimental specification (R2 E01 delayed choice).
 *
 * This file is data, not code. It declares the delays, the trial count, the observation
 * contracts and, for each condition, which channels are allowed to carry the cue at which
 * step. A channel not declared here is audited as non-informative (R2a-03).
 *
 * The 14 channels are the accepted A00 channel names, used as data. The task is not the
 * product's sensor suite: `foodA`/`foodR` are the directional input of the accepted
 * evaluator, and `traceA`/`traceR` are the product's external memory senses.
 */
'use strict';
const { CHANNELS, IDX } = require('../../cognition-a00-001/lib/observation');
const { fail } = require('../../cognition-a00-001/lib/registry');

const PROTOCOL_SEED = 20261210;
const DELAYS = Object.freeze([1, 4, 16, 64]);
const TRIALS = 256;
/* A decision is accepted at the choice step or one step after it; a later answer is a timeout. */
const DECISION_GRACE = 1;
/* External trace decay. 0.9^64 is about 1.2e-3, so the sign survives the longest delay. */
const TRACE_DECAY = 0.9;
const TRUTH_BALANCE = TRIALS / 2;

/* The two accepted A00 contracts. The trace span is a declared constant, never derived from width. */
const CONTRACTS = Object.freeze({
  'no-trace': Object.freeze({ contractId: 'no-trace', A: 8, soc: 1, traceSpanSeconds: 0 }),
  'external-trace': Object.freeze({ contractId: 'matched-solitary', A: 8, soc: 1, traceSpanSeconds: 5 })
});

/* informative: channel -> 'all' or a list of steps on which that channel may carry the cue. */
const CONDITIONS = Object.freeze({
  'cue-internal': Object.freeze({
    id: 'cue-internal',
    cue: 'step0',
    traces: false,
    contract: 'no-trace',
    informative: Object.freeze({ foodA: Object.freeze([0]) }),
    prefixInformation: 'informative',
    purpose: 'architecture-matched'
  }),
  'cue-external': Object.freeze({
    id: 'cue-external',
    cue: 'step0',
    traces: true,
    contract: 'external-trace',
    informative: Object.freeze({ foodA: Object.freeze([0]), traceA: 'all' }),
    prefixInformation: 'informative',
    purpose: 'architecture-matched'
  }),
  'cue-absent': Object.freeze({
    id: 'cue-absent',
    cue: 'none',
    traces: false,
    contract: 'no-trace',
    informative: Object.freeze({}),
    prefixInformation: 'absent',
    purpose: 'no-information-control'
  })
});

const CONDITION_IDS = Object.freeze(Object.keys(CONDITIONS));

/* Declared absolute accuracy band around a 50 % ceiling: 0.5 +- 3 binomial standard errors. */
function ceilingBand(n) {
  if (!Number.isInteger(n) || n < 1) fail('COG-R2A-SPEC', 'ceilingBand needs a positive integer');
  const sigma = 0.5 / Math.sqrt(n);
  return Object.freeze({ low: 0.5 - 3 * sigma, high: 0.5 + 3 * sigma, sigma, n });
}

function condition(id) {
  if (typeof id !== 'string' || !Object.prototype.hasOwnProperty.call(CONDITIONS, id)) {
    fail('COG-R2A-SPEC', 'unknown condition ' + String(id));
  }
  return CONDITIONS[id];
}

function contractOf(id) {
  return CONTRACTS[condition(id).contract];
}

/** Declared step mask for one channel: true when the channel may carry the cue at that step. */
function channelAllowed(conditionId, channel, step) {
  const c = condition(conditionId);
  const entry = c.informative[channel];
  if (entry === undefined) return false;
  if (entry === 'all') return true;
  return entry.includes(step);
}

module.exports = {
  CHANNELS,
  IDX,
  PROTOCOL_SEED,
  DELAYS,
  TRIALS,
  DECISION_GRACE,
  TRACE_DECAY,
  TRUTH_BALANCE,
  CONTRACTS,
  CONDITIONS,
  CONDITION_IDS,
  ceilingBand,
  condition,
  contractOf,
  channelAllowed
};
