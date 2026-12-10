/* R2a — deterministic delayed forced-choice environment.
 *
 * One trial: a directional cue at step 0, then delay blank/distractor steps, then a forced
 * choice. Rows are 14-channel observations in the accepted A00 order. Every value is a
 * deterministic function of the declared seed and of (condition, delay, trial index); the
 * truth never feeds a non-informative value. In `cue-absent` the cue is not written at all,
 * so the two truths of a twin pair deliver byte-identical observation histories.
 *
 * This file is also the mutation subject of R2a-03: each planted leak is one anchored edit
 * of a single line below, loaded through the accepted A00 `loadAltered` loader.
 */
'use strict';
const crypto = require('crypto');
const { CHANNELS } = require('../../cognition-a00-001/lib/observation');
const spec = require('./spec');
const { fail } = require('../../cognition-a00-001/lib/registry');

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function uint32(text) {
  return (parseInt(sha256(text).slice(0, 8), 16) >>> 0);
}

/** The declared derivation of one random stream. No truth, no identifier and no position. */
function noiseKey(conditionId, delay, index, role) {
  return [spec.PROTOCOL_SEED, conditionId, delay, index, role].join('|');
}

/** Two uniform values in [-1, 1] for one step of one stream. */
function noiseFor(key, step) {
  const h = sha256(key + '|' + step);
  const a = parseInt(h.slice(0, 8), 16) / 0xffffffff;
  const b = parseInt(h.slice(8, 16), 16) / 0xffffffff;
  return [a * 2 - 1, b * 2 - 1];
}

/** A seeded in-place-free Fisher-Yates shuffle. Deterministic for a key. */
function shuffle(list, key) {
  const out = list.slice();
  let state = uint32(key) || 1;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const t = out[i];
    out[i] = out[j];
    out[j] = t;
  }
  return out;
}

/**
 * One trial. truth 0 means left, truth 1 means right; thr cue sign is -1 or +1.
 * `role` separates the scored fixture stream from the twin-audit stream.
 */
function makeTrial(o) {
  const condition = spec.condition(o.conditionId);
  const delay = o.delay;
  const truth = o.truth;
  const index = o.index;
  const key = noiseKey(o.conditionId, delay, index, o.role || 'scored');
  const cue = condition.cue === 'none' ? 0 : (truth === 1 ? 1 : -1);
  const rows = [];
  for (let step = 0; step <= delay; step++) {
    const values = new Float64Array(CHANNELS.length);
    values[spec.IDX.energy] = 1;
    values[spec.IDX.bias] = 1;
    const noise = noiseFor(key, step);
    values[spec.IDX.threatA] = noise[0];
    values[spec.IDX.threatR] = noise[1];
    if (step === 0 && condition.cue === 'step0') values[spec.IDX.foodA] = cue;
    if (condition.traces && cue !== 0) values[spec.IDX.traceA] = cue * Math.pow(spec.TRACE_DECAY, step);
    rows.push(values);
  }
  return {
    id: o.id === undefined ? index : o.id,
    index,
    conditionId: o.conditionId,
    delay,
    truth,
    decisionStep: delay,
    deadline: delay + spec.DECISION_GRACE,
    rows
  };
}

/** The truth of one trial index: balanced, seeded, and independent of the condition. */
function truthsFor(delay) {
  const list = [];
  for (let i = 0; i < spec.TRIALS; i++) list.push(i < spec.TRUTH_BALANCE ? 0 : 1);
  return shuffle(list, 'truths|' + spec.PROTOCOL_SEED + '|' + delay);
}

/**
 * The scored fixture for one condition and delay: exactly 128 left and 128 right labels.
 * The id is the position in the delivered order, and the position order is a seeded shuffle,
 * so neither the identifier nor the position carries the truth.
 */
function makeTrials(conditionId, delay) {
  if (!spec.DELAYS.includes(delay)) fail('COG-R2A-SPEC', 'delay ' + String(delay) + ' is not declared');
  const truths = truthsFor(delay);
  const indices = [];
  for (let i = 0; i < spec.TRIALS; i++) indices.push(i);
  const order = shuffle(indices, noiseKey(conditionId, delay, 'order', 'scored'));
  const trials = [];
  for (let p = 0; p < spec.TRIALS; p++) {
    const index = order[p];
    const id = p;
    trials.push(makeTrial({ conditionId, delay, index, truth: truths[index], id, role: 'scored' }));
  }
  return trials;
}

/**
 * A matched pair: same index, same stream, opposite truths. In `cue-absent` the two rows are
 * identical; elsewhere they differ only on the declared informative channels. This pair is the
 * audit device for timing, streams, channels and — through the closed list — side channels.
 */
function twins(conditionId, delay, index) {
  return [0, 1].map(truth => makeTrial({ conditionId, delay, index, truth, id: index, role: 'twin' }));
}

module.exports = {
  sha256,
  uint32,
  noiseKey,
  noiseFor,
  shuffle,
  makeTrial,
  truthsFor,
  makeTrials,
  twins
};
