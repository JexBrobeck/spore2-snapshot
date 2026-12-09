/* COGNITION-001 R1a — the R1 B1 evaluator, frozen exactly as delivered at e3e3c0e.
 *
 * Kept for one reason: the strengthened injury control must be shown to fail against it, so the
 * leakage is demonstrated rather than described. Never used for any experiment. The live B1 is
 * brain-b1.js; this file is a specimen.
 *
 * The defect: the recurrence reads prev[j] for every j, so a node that was disabled this step
 * still hands its retained activation to healthy nodes on the first post-injury evaluation.
 */

'use strict';
const { DIMS, OFFSETS, checkGenome, checkInputs, checkMask, checkNh } = require('./dims');

const NI = DIMS.NI, NH = DIMS.NH, NO = DIMS.NO, NW = DIMS.NW, NW1 = DIMS.NW1;
const REC = DIMS.NW; /* the recurrent block starts after the inherited block */
const RECSTRIDE = NH;

function freshState() {
  return { h: new Float64Array(NH), t: 0 };
}

/**
 * One step. The recurrence reads state.h from the previous step.
 * @param {Float32Array|Float64Array|number[]} params  NW1 weights (inherited NW + NH*NH recurrent)
 * @param {{h: Float64Array, t: number}} state          runtime state, not modified
 * @param {ArrayLike<number>} inputs                    NI senses
 * @param {{nh?: number, mask?: ArrayLike<number>}} cfg
 */
function evaluate(params, state, inputs, cfg) {
  checkGenome(params, NW1, 'B1 genome');
  checkInputs(inputs);
  const c = cfg || {};
  const nh = c.nh === undefined ? NH : checkNh(c.nh);
  const mask = checkMask(c.mask);

  const prev = state && state.h ? state.h : new Float64Array(NH);
  if (prev.length !== NH) throw new Error('COG-DIM: B1 state has ' + prev.length + ' hidden values, expected ' + NH);
  const hidden = new Float64Array(NH);
  let ops = 0;
  for (let h = 0; h < nh; h++) {
    let x = params[OFFSETS.BH + h];
    for (let i = 0; i < NI; i++) { x += params[h * NI + i] * inputs[i]; ops += 2; }
    for (let j = 0; j < NH; j++) { x += params[REC + h * RECSTRIDE + j] * prev[j]; ops += 2; }
    let a = Math.tanh(x);
    if (mask) a = mask[h] === 0 ? 0 : a * mask[h];
    hidden[h] = a;
    ops += 4;
  }
  /* a disabled or inactive node holds no state: the slot is zero, so it cannot speak again next step */
  const o0 = OFFSETS.HO;
  let t = params[OFFSETS.BO], s = params[OFFSETS.BO2];
  for (let h = 0; h < NH; h++) {
    t += params[o0 + h] * hidden[h];
    s += params[o0 + NH + h] * hidden[h];
    ops += 4;
  }
  const outputs = [Math.tanh(t), 1 / (1 + Math.exp(-s))];
  ops += 4 + NH;
  return { outputs, state: { h: hidden, t: (state && state.t ? state.t : 0) + 1 }, hidden, ops };
}

module.exports = { name: 'B1', layout: 'recurrent 14-8-2 (inherited block + 8x8 recurrence)', evaluate, freshState, initState: freshState, PARAM_COUNT: NW1, STATE_SIZE: NH, NI, NH, NO, NW, NW1, NWF: NW };
