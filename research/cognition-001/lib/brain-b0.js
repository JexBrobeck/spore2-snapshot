/* COGNITION-001 — B0: a pure, source-equivalent copy of the current evaluator.
 *
 * Source: sim.js `brainRun(w, inp, nh)` (14 senses, 8 hidden slots, 2 outputs, weight layout
 * h*NI+i | NI*NH+h | NI*NH+NH+o*NH+h | NW-2 | NW-1).
 *
 * Differences from the source, and nothing else:
 *   - the hidden buffer and the output buffer are passed in (no module-level scratch);
 *   - an integrity mask scales each hidden node (1 intact, 0 disabled);
 *   - every input is checked and every problem throws.
 * The all-intact path is the source path, value for value (see equiv.js).
 */
'use strict';
const { DIMS, OFFSETS, checkGenome, checkInputs } = require('./dims');
const { checkState, checkConfig } = require('./validate');

const NI = DIMS.NI, NH = DIMS.NH, NO = DIMS.NO, NW = DIMS.NW;

function initState() {
  return { h: new Float64Array(NH), t: 0 };
}

/** Fresh hidden state. B0 keeps none between calls; the field is accepted so both evaluators share one interface. */
function freshState() {
  return { h: new Float64Array(NH), t: 0 };
}

/**
 * One forward pass.
 * @param {Float32Array|Float64Array|number[]} params  NW weights, inherited
 * @param {{h: Float64Array, t: number}} state          runtime state, not modified
 * @param {ArrayLike<number>} inputs                    NI senses
 * @param {{nh?: number, mask?: ArrayLike<number>}} cfg  nh = active prefix (product meaning); mask = integrity
 * @returns {{outputs: [number, number], state: object, hidden: Float64Array, ops: number}}
 */
function evaluate(params, state, inputs, cfg) {
  checkGenome(params, NW, 'B0 genome');
  checkInputs(inputs);
  const { nh, mask } = checkConfig(cfg);
  checkState(state, 'B0', { mode: 'stored' }); /* B0 is stateless and never advances a counter; the stored rule is enough */

  const hidden = new Float64Array(NH);
  let ops = 0;
  for (let h = 0; h < nh; h++) {
    let x = params[OFFSETS.BH + h];
    for (let i = 0; i < NI; i++) { x += params[h * NI + i] * inputs[i]; ops += 2; }
    let a = Math.tanh(x);
    /* a disabled node emits exactly +0, so it cannot speak through the sign of a zero */
    if (mask) a = mask[h] === 0 ? 0 : a * mask[h];
    hidden[h] = a;
    ops += 3;
  }
  /* nodes above nh stay zero, exactly as the source clears them; a disabled node is zero, bias included */
  const o0 = OFFSETS.HO;
  let t = params[OFFSETS.BO], s = params[OFFSETS.BO2];
  for (let h = 0; h < NH; h++) {
    t += params[o0 + h] * hidden[h];
    s += params[o0 + NH + h] * hidden[h];
    ops += 4;
  }
  const outputs = [Math.tanh(t), 1 / (1 + Math.exp(-s))];
  ops += 4;
  return { outputs, state: freshState(), hidden, ops };
}

const PARAM_COUNT = NW;
const STATE_SIZE = NH; /* floats: the hidden buffer the source keeps */

module.exports = { name: 'B0', layout: 'feed-forward 14-8-2 (product layout)', evaluate, initState, freshState, PARAM_COUNT, STATE_SIZE, NI, NH, NO, NW };
