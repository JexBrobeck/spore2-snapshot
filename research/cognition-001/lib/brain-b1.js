/* COGNITION-001 R1a — B1: a small bounded recurrent alternative, with the injury boundary fixed.
 *
 * Same 14 senses in, same 2 outputs out, same inherited feed-forward block as B0, plus one extra
 * block: an 8 x 8 recurrent matrix, supplied separately from the inherited genome.
 *
 * R1a changes, and only these:
 *   1. the recurrence reads a source node only when that node is inside the active prefix and is
 *      not disabled at this evaluation, so a newly injured node adds no retained activation to a
 *      healthy node at the first post-injury step (R1A-01);
 *   2. the state is validated before use: dimensions, finite values, range and counter (R1A-02).
 *
 * Partial impairment does not double-scale: the stored value was already attenuated when it was
 * computed, so it is read unchanged while the node keeps any permission, and it is cut to zero only
 * when the node is fully disabled.
 */
'use strict';
const { DIMS, OFFSETS, checkGenome, checkInputs } = require('./dims');
const { checkState, checkConfig, inactiveSlots, nextCounter } = require('./validate');

const NI = DIMS.NI, NH = DIMS.NH, NO = DIMS.NO, NW = DIMS.NW, NW1 = DIMS.NW1;
const REC = DIMS.NW; /* the recurrent block starts after the inherited block */
const RECSTRIDE = NH;

function freshState() {
  return { h: new Float64Array(NH), t: 0 };
}

/** The retained activation a source node may give to the next step. */
function retained(prev, j, nh, mask) {
  if (j >= nh) return 0;                    /* developmentally inactive slot: inert */
  if (mask && mask[j] === 0) return 0;      /* newly disabled: no retained activation at all */
  return prev[j];                           /* otherwise as stored, without scaling again */
}

/**
 * One step.
 * @param {Float32Array|Float64Array|number[]} params  NW1 weights (inherited NW + NH*NH recurrent)
 * @param {{h: Float64Array, t: number}} state          runtime state, validated, not modified
 * @param {ArrayLike<number>} inputs                    NI senses
 * @param {{nh?: number, mask?: ArrayLike<number>}} cfg
 */
function evaluate(params, state, inputs, cfg) {
  checkGenome(params, NW1, 'B1 genome');
  checkInputs(inputs);
  const { nh, mask } = checkConfig(cfg);
  checkState(state, 'B1', { mode: 'start' }); /* R1c: a step may not start from the terminal counter */

  const prev = state.h;
  const hidden = new Float64Array(NH);
  let ops = 0;
  let cut = 0;
  for (let h = 0; h < nh; h++) {
    let x = params[OFFSETS.BH + h];
    for (let i = 0; i < NI; i++) { x += params[h * NI + i] * inputs[i]; ops += 2; }
    for (let j = 0; j < nh; j++) {
      const p = retained(prev, j, nh, mask);
      if (p === 0) cut++;
      x += params[REC + h * RECSTRIDE + j] * p;
      ops += 2;
    }
    let a = Math.tanh(x);
    if (mask) a = mask[h] === 0 ? 0 : a * mask[h];
    hidden[h] = a;
    ops += 4;
  }
  const o0 = OFFSETS.HO;
  let t = params[OFFSETS.BO], s = params[OFFSETS.BO2];
  for (let h = 0; h < NH; h++) {
    t += params[o0 + h] * hidden[h];
    s += params[o0 + NH + h] * hidden[h];
    ops += 4;
  }
  const outputs = [Math.tanh(t), 1 / (1 + Math.exp(-s))];
  ops += 4;
  return { outputs, state: { h: hidden, t: nextCounter(state.t) }, hidden, ops, cutInactive: inactiveSlots(nh).length }; /* R1B-01: the stored successor is always a safe integer */
}

module.exports = { name: 'B1', layout: 'recurrent 14-8-2 (inherited block + 8x8 recurrence)', evaluate, freshState, initState: freshState, PARAM_COUNT: NW1, STATE_SIZE: NH, NI, NH, NO, NW, NW1, NWF: NW, retained };
