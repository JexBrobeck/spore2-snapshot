/* A00 — one evaluator, ordered exactly as SPEC §3 states.
 *
 * Per active hidden cell h < A, in increasing order:
 *   x = bias[h]; then x += w[h*I+i]*in[i] for i = 0..13; then x += rec[h*H+j]*p for j = 0..A-1;
 *   a = tanh(x); emit +0 if integrity[h] is 0, else a * integrity[h]; inactive cells emit +0.
 * Then turn and thrust start from their biases and accumulate over all H cells, increasing.
 *
 * No in-place recurrence: every read is from the previous state, every write to a fresh array.
 */
'use strict';
const { getKind, fail } = require('./registry');
const { offsets, counts } = require('./layout');

const NI = 14;
const MAX = Number.MAX_SAFE_INTEGER;

function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function checkParams(kind, params, declaredPrecision) {
  if (!params || typeof params.length !== 'number') fail('COG-A00-LEN', 'params is not an array-like value');
  if (params.length !== kind.parameterCount) fail('COG-A00-LEN', kind.kindId + ' expects ' + kind.parameterCount + ' parameters, got ' + params.length);
  const isF32 = params instanceof Float32Array;
  const isF64 = params instanceof Float64Array;
  if (declaredPrecision !== undefined) {
    if (declaredPrecision !== 'f32' && declaredPrecision !== 'f64') fail('COG-A00-PRECISION', 'unknown precision ' + String(declaredPrecision));
    if (declaredPrecision === 'f32' && !isF32) fail('COG-A00-PRECISION', kind.kindId + ': declared f32 but params is not a Float32Array');
    if (declaredPrecision === 'f64' && !isF64) fail('COG-A00-PRECISION', kind.kindId + ': declared f64 but params is not a Float64Array');
  }
  for (let i = 0; i < params.length; i++) {
    if (!isNum(params[i])) fail('COG-A00-NUM', 'parameter ' + i + ' is not finite (' + String(params[i]) + ')');
  }
  if (kind.frozenRec) {
    const o = offsets(kind.H);
    for (let k = o.REC; k < kind.parameterCount; k++) {
      if (!Object.is(params[k], 0)) {
        const why = Object.is(params[k], -0) ? 'signed -0 is not canonical +0' : 'nonzero recurrent weight';
        fail('COG-A00-FROZEN', kind.kindId + ' recurrent parameter ' + k + ': ' + why);
      }
    }
  }
  return true;
}

/**
 * Validate the mask and return the one captured copy. The arithmetic below reads only that copy, so
 * a getter or a second array cannot show evaluation a different mask than the one validated.
 */
function checkIntegrity(kind, integrity) {
  if (!integrity || typeof integrity.length !== 'number') fail('COG-A00-MASK', 'integrity is not an array-like value');
  if (integrity.length !== kind.H) fail('COG-A00-MASK', 'integrity has ' + integrity.length + ' entries, expected ' + kind.H);
  const captured = new Float64Array(kind.H);
  for (let h = 0; h < kind.H; h++) {
    const v = integrity[h];
    if (!isNum(v)) fail('COG-A00-MASK', 'integrity ' + h + ' is not finite');
    if (v < 0 || v > 1) fail('COG-A00-MASK', 'integrity ' + h + ' is outside 0..1 (' + v + ')');
    captured[h] = v;
  }
  return captured;
}

function checkInputs(values) {
  if (!values || typeof values.length !== 'number') fail('COG-A00-CHANNEL', 'observation values are not an array-like value');
  if (values.length !== NI) fail('COG-A00-CHANNEL', 'observation has ' + values.length + ' values, expected ' + NI);
  for (let i = 0; i < NI; i++) {
    if (!isNum(values[i])) fail('COG-A00-NUM', 'input ' + i + ' is not finite (' + String(values[i]) + ')');
  }
}

function checkActive(kind, A) {
  if (!Number.isInteger(A) || A < 1 || A > kind.H) fail('COG-A00-A', kind.kindId + ': activeHidden must be an integer 1..' + kind.H + ', got ' + String(A));
}

function checkState(kind, state, mode) {
  if (!kind.recurrence) return null;
  if (!state || typeof state !== 'object') fail('COG-A00-RECORD', kind.kindId + ' needs a state object');
  if (!state.h || typeof state.h.length !== 'number') fail('COG-A00-RECORD', kind.kindId + ' state.h is missing');
  if (state.h.length !== kind.H) fail('COG-A00-RECORD', 'state.h has ' + state.h.length + ' values, expected ' + kind.H);
  for (let h = 0; h < state.h.length; h++) {
    const v = state.h[h];
    if (!isNum(v)) fail('COG-A00-RECORD', 'state.h[' + h + '] is not finite');
    if (v < -1 || v > 1) fail('COG-A00-RECORD', 'state.h[' + h + '] is outside -1..1 (' + v + ')');
  }
  if (state.t === undefined) fail('COG-A00-RECORD', kind.kindId + ' state.t is missing');
  if (!Number.isInteger(state.t) || !Number.isSafeInteger(state.t) || state.t < 0) fail('COG-A00-COUNTER', 'state.t is not a safe nonnegative integer (' + String(state.t) + ')');
  if (mode !== 'stored' && state.t >= MAX) fail('COG-A00-COUNTER', 'a step cannot start from the terminal counter (' + MAX + ')');
  return state;
}

/**
 * One step.
 * @param {string} kindId
 * @param {Float32Array|Float64Array} params
 * @param {{h: ArrayLike<number>, t: number}|null} state  previous state (not modified)
 * @param {ArrayLike<number>} values  the 14 observation values
 * @param {{A: number, integrity: ArrayLike<number>, precision?: string}} dev
 */
function evaluate(kindId, params, state, values, dev) {
  const kind = getKind(kindId);
  const cfg = dev || {};
  checkActive(kind, cfg.A);
  checkParams(kind, params, cfg.precision);
  checkInputs(values);
  const integrity = checkIntegrity(kind, cfg.integrity);
  if (kind.recurrence) checkState(kind, state, 'start');
  else if (state !== null && state !== undefined) {
    /* B0 is stateless in the new contract: a state may be supplied for the shared interface,
       but it must be well formed and it is never authoritative. */
    if (typeof state !== 'object') fail('COG-A00-RECORD', 'B0 state is not an object');
    if (state.h !== undefined && state.h !== null && state.h.length !== kind.H) fail('COG-A00-RECORD', 'B0 state.h has the wrong length');
  }

  const A = cfg.A;
  const H = kind.H;
  const o = offsets(H);
  const prev = kind.recurrence ? state.h : null;
  const next = new Float64Array(H);
  let ops = 0;

  for (let h = 0; h < A; h++) {
    let x = params[o.BH + h];
    for (let i = 0; i < NI; i++) {
      x += params[h * NI + i] * values[i];
      ops += 2;
    }
    if (kind.recurrence) {
      for (let j = 0; j < A; j++) {
        const p = integrity[j] === 0 ? 0 : prev[j];
        x += params[o.REC + h * H + j] * p;
        ops += 2;
      }
    }
    let a = Math.tanh(x);
    a = integrity[h] === 0 ? 0 : a * integrity[h];
    next[h] = a;
    ops += 2;
  }
  /* h >= A stays +0 in a fresh array: inactive next-state slots are zero. */

  let turn = params[o.BO];
  let thrust = params[o.BO2];
  for (let h = 0; h < H; h++) {
    turn += params[o.HO + h] * next[h];
    thrust += params[o.HO + H + h] * next[h];
    ops += 4;
  }
  const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];
  ops += 4;

  const nextState = kind.recurrence ? { h: next, t: state.t + 1 } : null;
  if (kind.recurrence && !Number.isSafeInteger(nextState.t)) fail('COG-A00-COUNTER', 'counter cannot advance to a safe integer');
  return { outputs, state: nextState, ops, activeHidden: A };
}

module.exports = { evaluate, checkParams, checkIntegrity, checkActive, checkState, NI, MAX };
