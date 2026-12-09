/* COGNITION-001 — fixed dimensions of the current brain, read from the product at load.
 * No DOM. No planet RNG. The numbers are checked against sim.js when the module loads.
 */
'use strict';
const path = require('path');

const SIM_PATH = path.join(__dirname, '..', '..', '..', 'sim.js');

function productBrain() {
  const S = require(SIM_PATH);
  return S;
}

const S = productBrain();
const B = S.BRAIN;
const DIMS = Object.freeze({
  NI: B.NI,
  NH: B.NH,
  NO: B.NO,
  NW: B.NW,
  NWF: B.NW,                       // B0 weight layout (feed-forward, inherited)
  NREC: B.NH * B.NH,               // B1 extra: recurrent matrix
  NW1: B.NW + B.NH * B.NH,         // B1 genome length
  SENSES: S.SENSES.map(s => s.id),
  NW_EXPECTED: 14 * 8 + 8 + 8 * 2 + 2
});

if (DIMS.NI !== 14 || DIMS.NH !== 8 || DIMS.NO !== 2 || DIMS.NW !== DIMS.NW_EXPECTED) {
  throw new Error('COG-DIMS: the product brain is not 14/8/2/138 any more: ' + JSON.stringify({ NI: DIMS.NI, NH: DIMS.NH, NO: DIMS.NO, NW: DIMS.NW }));
}

const OFFSETS = Object.freeze({
  IH: 0,                     // h * NI + i
  BH: DIMS.NI * DIMS.NH,     // + h
  HO: DIMS.NI * DIMS.NH + DIMS.NH, // o * NH + h
  BO: DIMS.NW - 2,           // turn bias
  BO2: DIMS.NW - 1           // thrust bias
});

const SENSE = Object.fromEntries(DIMS.SENSES.map((id, i) => [id, i]));

/** Fail loudly: a wrong length, a wrong dimension or a non-finite value must never pass silently. */
function checkGenome(params, len, label) {
  if (!params || typeof params.length !== 'number') throw new Error('COG-ARG: ' + label + ' is not an array-like weight vector');
  if (params.length !== len) throw new Error('COG-DIM: ' + label + ' has ' + params.length + ' weights, expected ' + len);
  for (let i = 0; i < params.length; i++) {
    const v = params[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('COG-NUM: ' + label + ' weight ' + i + ' is not finite (' + v + ')');
  }
  return true;
}

function checkInputs(inp) {
  if (!inp || typeof inp.length !== 'number') throw new Error('COG-ARG: inputs are not an array-like vector');
  if (inp.length !== DIMS.NI) throw new Error('COG-DIM: ' + inp.length + ' inputs, expected ' + DIMS.NI);
  for (let i = 0; i < inp.length; i++) {
    const v = inp[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('COG-NUM: input ' + DIMS.SENSES[i] + ' is not finite (' + v + ')');
  }
  return true;
}

function checkMask(mask) {
  if (!mask) return null;
  if (mask.length !== DIMS.NH) throw new Error('COG-DIM: integrity mask has ' + mask.length + ' entries, expected ' + DIMS.NH);
  for (let h = 0; h < mask.length; h++) {
    const v = mask[h];
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('COG-NUM: mask value ' + h + ' is not finite (' + v + ')');
    if (v < 0 || v > 1) throw new Error('COG-RANGE: mask value ' + h + ' is outside 0..1 (' + v + ')');
  }
  return mask;
}

function checkNh(nh) {
  if (!Number.isInteger(nh) || nh < 1 || nh > DIMS.NH) throw new Error('COG-DIM: nh must be an integer 1..' + DIMS.NH + ' (got ' + nh + ')');
  return nh;
}

module.exports = { DIMS, OFFSETS, SENSE, checkGenome, checkInputs, checkMask, checkNh, SIM_PATH };
