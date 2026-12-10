/* COGNITION-001 R1a — runtime state validation.
 *
 * Rules are explicit and architecture-specific. Nothing is clamped and nothing is coerced: a
 * malformed state is rejected with a named error. The one thing accepted is a mask and a state
 * whose entries above the active prefix are non-zero: those slots can never be read (R1A-01 gates
 * the recurrence by the prefix), so they are defined as inert and are left alone rather than
 * scrubbed.
 */
'use strict';
const { DIMS, checkNh, checkMask } = require('./dims');

const NH = DIMS.NH;

const RANGES = Object.freeze({
  hidden: [-1, 1],   /* a tanh output, partly scaled by an integrity mask */
  counter: [0, Number.MAX_SAFE_INTEGER],      /* a stored counter: the terminal value is legal evidence */
  counterStart: [0, Number.MAX_SAFE_INTEGER - 1], /* a counter a step may start from */
  counterCeiling: Number.MAX_SAFE_INTEGER
});

function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

/** A hidden activation: a finite number inside the tanh range. Signed zero is a number. */
function checkHiddenValue(v, where) {
  if (!isNum(v)) throw new Error('COG-STATE: ' + where + ' is not a finite number (' + String(v) + ')');
  if (v < RANGES.hidden[0] || v > RANGES.hidden[1]) throw new Error('COG-STATE: ' + where + ' is outside the hidden range [' + RANGES.hidden[0] + ', ' + RANGES.hidden[1] + '] (' + v + ')');
  return v;
}

/**
 * A stored counter (R1c). A finished life ends at MAX_SAFE_INTEGER, so that terminal value must
 * round trip through a record. Four demands, in order: a number, an integer, a safe integer, and
 * not negative. No step may be computed at the terminal value; that is the start rule below.
 */
function checkStoredCounter(v, where) {
  if (typeof v !== 'number') throw new Error('COG-STATE: ' + where + ' is not a number (' + typeof v + ')');
  if (!Number.isFinite(v)) throw new Error('COG-STATE: ' + where + ' is not finite (' + String(v) + ')');
  if (!Number.isInteger(v)) throw new Error('COG-STATE: ' + where + ' is not an integer (' + v + ')');
  if (!Number.isSafeInteger(v)) throw new Error('COG-STATE: ' + where + ' is not a safe integer (' + v + ')');
  if (v < 0) throw new Error('COG-STATE: ' + where + ' is negative (' + v + ')');
  return v;
}

/**
 * A counter a step may start from. The ceiling is MAX_SAFE_INTEGER - 1, so the successor of an
 * accepted counter is always safe. MAX_SAFE_INTEGER is legal as stored evidence and illegal here,
 * and the refusal happens before any input is read or any output is written.
 */
function checkStartCounter(v, where) {
  checkStoredCounter(v, where);
  if (v > RANGES.counterStart[1]) throw new Error('COG-STATE: ' + where + ' is at the counter ceiling (' + v + '); a step cannot start from it');
  return v;
}

/* R1c: the old name keeps the start rule, so no caller can start from the terminal value by accident. */
function checkCounter(v, where) {
  return checkStartCounter(v, where);
}

/** The successor the step will store. It must be a safe integer, so no unsafe counter leaves a step. */
function nextCounter(t) {
  const n = t + 1;
  if (!Number.isSafeInteger(n)) throw new Error('COG-STATE: counter ' + t + ' cannot advance to a safe integer');
  return n;
}

/**
 * Validate a state for a named architecture.
 * B0: stateless. A state may be given (the shared interface), and if given it must be well formed.
 * B1: stateful. { h: NH hidden values in range, t: integer counter } is required.
 */
function checkState(state, arch, opts) {
  const mode = (opts && opts.mode) || 'start';
  if (mode !== 'stored' && mode !== 'start') throw new Error('COG-STATE: unknown validation mode ' + String(mode));
  const checkT = mode === 'stored' ? checkStoredCounter : checkStartCounter;
  if (arch === 'B0') {
    if (state === null || state === undefined) return null;
    if (typeof state !== 'object') throw new Error('COG-STATE: B0 state is not an object');
    if (state.h !== undefined) {
      if (typeof state.h.length !== 'number') throw new Error('COG-STATE: B0 state.h is not an array-like value');
      if (state.h.length !== NH) throw new Error('COG-STATE: B0 state.h has ' + state.h.length + ' values, expected ' + NH);
      for (let i = 0; i < state.h.length; i++) checkHiddenValue(state.h[i], 'B0 state.h[' + i + ']');
    }
    if (state.t !== undefined) checkT(state.t, 'B0 state.t');
    return state;
  }
  if (arch === 'B1') {
    if (!state || typeof state !== 'object') throw new Error('COG-STATE: B1 needs a state object, got ' + String(state));
    if (!state.h || typeof state.h.length !== 'number') throw new Error('COG-STATE: B1 state.h is missing');
    if (state.h.length !== NH) throw new Error('COG-STATE: B1 state.h has ' + state.h.length + ' values, expected ' + NH);
    for (let i = 0; i < NH; i++) checkHiddenValue(state.h[i], 'B1 state.h[' + i + ']');
    if (state.t === undefined) throw new Error('COG-STATE: B1 state.t is missing; a B1 state must carry its counter');
    checkT(state.t, 'B1 state.t');
    return state;
  }
  throw new Error('COG-ARCH: no state rules for architecture ' + String(arch));
}

/**
 * Stored form (R1c): the terminal counter is legal here. Used by serialization and deserialization,
 * never by an evaluator. Keeping the two entry points apart is the whole point of the split.
 */
function checkStateStored(state, arch) {
  return checkState(state, arch, { mode: 'stored' });
}

/** Configuration check shared by both evaluators: nh and the integrity mask. */
function checkConfig(cfg) {
  const c = cfg || {};
  const nh = c.nh === undefined ? NH : checkNh(c.nh);
  const mask = checkMask(c.mask || null);
  return { nh, mask };
}

/** Inactive slots: h >= nh. Their mask entries are inert. */
function inactiveSlots(nh) {
  const out = [];
  for (let h = nh; h < NH; h++) out.push(h);
  return out;
}

module.exports = { RANGES, checkState, checkStateStored, checkConfig, checkHiddenValue, checkStoredCounter, checkStartCounter, checkCounter, nextCounter, inactiveSlots };
