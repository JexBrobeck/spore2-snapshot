/* COGNITION-001 — the oracle: the product's own evaluator, taken from sim.js at run time.
 *
 * The product does not export brainRun, so the test extracts the function text from sim.js and
 * evaluates it in a small sandbox with the product's own scratch buffers and BRAIN object. A guard
 * compares a hash of the extracted text with a recorded value: if sim.js changes, the test fails
 * loudly instead of comparing against a stale copy.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DIMS, SIM_PATH } = require('./dims');

const SOURCE = fs.readFileSync(SIM_PATH, 'utf8');

function sliceFunction(name) {
  const start = SOURCE.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('COG-ORACLE: function ' + name + ' is not in sim.js');
  let i = SOURCE.indexOf('{', start), depth = 0;
  for (; i < SOURCE.length; i++) {
    const ch = SOURCE[i];
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  return SOURCE.slice(start, i);
}

const BRAINRUN_TEXT = sliceFunction('brainRun');
const BRAINRUN_SHA256 = crypto.createHash('sha256').update(BRAINRUN_TEXT).digest('hex');

/** The scratch buffers the product's brainRun writes; a fresh pair per oracle for isolation. */
function makeOracle() {
  const _bh = new Float64Array(DIMS.NH);
  const _bo = [0, 0];
  const BRAIN = { NI: DIMS.NI, NH: DIMS.NH, NO: DIMS.NO, NW: DIMS.NW };
  /* eslint-disable no-new-func */
  const fn = new Function('BRAIN', '_bh', '_bo', BRAINRUN_TEXT + '\nreturn brainRun;')(BRAIN, _bh, _bo);
  return function oracle(params, inputs, nh) {
    const r = fn(params, inputs, nh);
    void r;
    return [_bo[0], _bo[1]];
  };
}

module.exports = { makeOracle, BRAINRUN_TEXT, BRAINRUN_SHA256, sliceFunction };
