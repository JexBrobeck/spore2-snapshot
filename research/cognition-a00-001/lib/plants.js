/* A00 — executable altered implementations.
 *
 * A plant is a real evaluator variant, driven through the same acceptance predicate as the
 * positive case, not a constructed value. `compareRun` returns the exact mismatches between a
 * variant and the reference evaluator; a plant is detected when that count is above zero.
 * An unchanged variant must match everywhere, so it cannot earn plant credit.
 */
'use strict';
const { evaluate } = require('./evaluator');
const { getKind, fail } = require('./registry');
const { offsets } = require('./layout');

/** Deterministic parameter set, seeded. */
function params(seed, kindId) {
  const k = getKind(kindId);
  const p = new Float64Array(k.parameterCount);
  let s = (seed * 2654435761) >>> 0;
  for (let i = 0; i < p.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    p[i] = (s / 4294967296) * 2 - 1;
  }
  return p;
}

function values(seed) {
  let s = (seed * 40503 + 17) >>> 0;
  const v = new Float64Array(14);
  for (let i = 0; i < 14; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    v[i] = (s / 4294967296) * 2 - 1;
  }
  return v;
}

/** One frame: a kind, parameters, previous state, observation, active width and integrity. */
function frame({ kindId, seed, A, state, integrity, input }) {
  const k = getKind(kindId || 'B1-8');
  const vals = values(seed);
  if (input !== undefined) vals[0] = input;
  const integ = integrity || new Array(k.H).fill(1);
  const st = state || { h: new Array(k.H).fill(0), t: 0 };
  return { kindId: kindId || 'B1-8', params: params(seed, kindId || 'B1-8'), state: { h: Float64Array.from(st.h), t: st.t }, values: vals, dev: { A: A || k.H, integrity: Float64Array.from(integ) } };
}

/** Arithmetic identical to the reference: the no-op must pass the predicate. */
function noop(kindId, p, state, vals, dev) {
  return evaluate(kindId, p, state, vals, dev);
}

function step(kindId, p, state, vals, dev) {
  const k = getKind(kindId);
  const o = offsets(k.H);
  const H = k.H;
  const A = dev.A;
  const integ = dev.integrity;
  const recurrent = k.recurrence === true;
  const prev = recurrent ? state.h : null;
  const next = new Float64Array(H);
  for (let h = 0; h < A; h++) {
    let x = p[o.BH + h];
    for (let i = 0; i < 14; i++) x += p[h * 14 + i] * vals[i];
    if (recurrent) {
      for (let j = 0; j < A; j++) {
        const gate = integ[j] === 0 ? 0 : prev[j];
        x += p[o.REC + h * H + j] * gate;
      }
    }
    let a = Math.tanh(x);
    a = integ[h] === 0 ? 0 : a * integ[h];
    next[h] = a;
  }
  let turn = p[o.BO];
  let thrust = p[o.BO2];
  for (let h = 0; h < H; h++) {
    turn += p[o.HO + h] * next[h];
    thrust += p[o.HO + H + h] * next[h];
  }
  return {
    outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))],
    state: recurrent ? { h: next, t: state.t + 1 } : null
  };
}

const RESURRECT_MEMORY = new Map();

const VARIANTS = {

  /* Arithmetic scale: outputs multiplied by a factor. */
  scale(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    return { outputs: [r.outputs[0] * (1 + Number.EPSILON), r.outputs[1]], state: r.state };
  },

  /* Arithmetic bias: one ulp added to the turn output. */
  bias(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    let turn = r.outputs[0];
    if (Math.abs(turn) < 1) turn += Number.EPSILON;
    return { outputs: [turn, r.outputs[1]], state: r.state };
  },

  /* Accumulation order: inputs summed in reverse. */
  order(kindId, p, state, vals, dev) {
    const k = getKind(kindId);
    const o = offsets(k.H);
    const recurrent = k.recurrence === true;
    const H = k.H, A = dev.A, integ = dev.integrity, prev = recurrent ? state.h : null;
    const next = new Float64Array(H);
    for (let h = 0; h < A; h++) {
      let x = p[o.BH + h];
      for (let i = 13; i >= 0; i--) x += p[h * 14 + i] * vals[i];
      if (recurrent) {
        for (let j = 0; j < A; j++) {
          const gate = integ[j] === 0 ? 0 : prev[j];
          x += p[o.REC + h * H + j] * gate;
        }
      }
      let a = Math.tanh(x);
      a = integ[h] === 0 ? 0 : a * integ[h];
      next[h] = a;
    }
    let turn = p[o.BO], thrust = p[o.BO2];
    for (let h = 0; h < H; h++) {
      turn += p[o.HO + h] * next[h];
      thrust += p[o.HO + H + h] * next[h];
    }
    return { outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))], state: recurrent ? { h: next, t: state.t + 1 } : null };
  },

  /* Disabled-source leakage: a fully disabled source still contributes its stored value. */
  disabledLeak(kindId, p, state, vals, dev) {
    const k = getKind(kindId);
    const o = offsets(k.H);
    const H = k.H, A = dev.A, integ = dev.integrity, prev = state.h;
    const next = new Float64Array(H);
    for (let h = 0; h < A; h++) {
      let x = p[o.BH + h];
      for (let i = 0; i < 14; i++) x += p[h * 14 + i] * vals[i];
      for (let j = 0; j < A; j++) x += p[o.REC + h * H + j] * prev[j];
      let a = Math.tanh(x);
      a = integ[h] === 0 ? 0 : a * integ[h];
      next[h] = a;
    }
    let turn = p[o.BO], thrust = p[o.BO2];
    for (let h = 0; h < H; h++) {
      turn += p[o.HO + h] * next[h];
      thrust += p[o.HO + H + h] * next[h];
    }
    return { outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))], state: { h: next, t: state.t + 1 } };
  },

  /* Inactive-source leakage: reads the whole stored width, not the active prefix. */
  inactiveLeak(kindId, p, state, vals, dev) {
    const k = getKind(kindId);
    const o = offsets(k.H);
    const H = k.H, A = dev.A, integ = dev.integrity, prev = state.h;
    const next = new Float64Array(H);
    for (let h = 0; h < A; h++) {
      let x = p[o.BH + h];
      for (let i = 0; i < 14; i++) x += p[h * 14 + i] * vals[i];
      for (let j = 0; j < H; j++) {
        const gate = integ[j] === 0 ? 0 : prev[j];
        x += p[o.REC + h * H + j] * gate;
      }
      let a = Math.tanh(x);
      a = integ[h] === 0 ? 0 : a * integ[h];
      next[h] = a;
    }
    let turn = p[o.BO], thrust = p[o.BO2];
    for (let h = 0; h < H; h++) {
      turn += p[o.HO + h] * next[h];
      thrust += p[o.HO + H + h] * next[h];
    }
    return { outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))], state: { h: next, t: state.t + 1 } };
  },

  /* Excessive clearing: a global clear destroys healthy history. */
  clearAll(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    return { outputs: r.outputs, state: r.state ? { h: new Float64Array(kindOf(kindId).H), t: r.state.t } : null };
  },

  /* Shrink/grow resurrection: inactive slots carry their previous values forward. */
  retainInactive(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    const H = kindOf(kindId).H;
    for (let h = dev.A; h < H; h++) r.state.h[h] = state.h[h];
    return r;
  },

  /* Quiet-release resurrection: the pre-injury activation returns on release. */
  resurrect(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    const key = kindId + ':' + state.t;
    const wasDisabled = dev.integrity[0] === 0;
    if (wasDisabled) RESURRECT_MEMORY.set(key, state.h[0]);
    else if (RESURRECT_MEMORY.has(kindId + ':' + (state.t - 1))) {
      r.state.h[0] = RESURRECT_MEMORY.get(kindId + ':' + (state.t - 1));
    }
    return r;
  },

  /* Double integrity scaling: the stored value is scaled again on the next read. */
  doubleScale(kindId, p, state, vals, dev) {
    const k = getKind(kindId);
    const o = offsets(k.H);
    const H = k.H, A = dev.A, integ = dev.integrity, prev = state.h;
    const next = new Float64Array(H);
    for (let h = 0; h < A; h++) {
      let x = p[o.BH + h];
      for (let i = 0; i < 14; i++) x += p[h * 14 + i] * vals[i];
      for (let j = 0; j < A; j++) {
        const gate = integ[j] === 0 ? 0 : prev[j] * integ[j];
        x += p[o.REC + h * H + j] * gate;
      }
      let a = Math.tanh(x);
      a = integ[h] === 0 ? 0 : a * integ[h];
      next[h] = a;
    }
    let turn = p[o.BO], thrust = p[o.BO2];
    for (let h = 0; h < H; h++) {
      turn += p[o.HO + h] * next[h];
      thrust += p[o.HO + H + h] * next[h];
    }
    return { outputs: [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))], state: { h: next, t: state.t + 1 } };
  },

  /* State aliasing: the next state is the caller's array, mutated in place. */
  alias(kindId, p, state, vals, dev) {
    const r = step(kindId, p, state, vals, dev);
    for (let h = 0; h < r.state.h.length; h++) state.h[h] = r.state.h[h];
    return { outputs: r.outputs, state: { h: state.h, t: r.state.t } };
  }
};

function kindOf(kindId) {
  return getKind(kindId);
}

/**
 * The acceptance predicate: exact agreement of outputs and state, through actual execution. A
 * stateless kind carries no state on either side, so a null state is compared with a null state.
 */
function compareRun(variant, frames) {
  let mismatches = 0;
  let firstMismatch = null;
  for (const f of frames) {
    const want = evaluate(f.kindId, f.params, f.state, f.values, f.dev);
    if (variant !== 'noop' && typeof VARIANTS[variant] !== 'function') fail('COG-A00-PLANT', 'unknown variant ' + variant);
    const impl = variant === 'noop' ? noop : VARIANTS[variant];
    const got = impl(f.kindId, f.params, f.state, f.values, f.dev);
    if (!got || typeof got !== 'object' || !Array.isArray(got.outputs)) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: f.kindId + '/A' + f.dev.A, reason: 'no result' };
      continue;
    }
    if (want.state !== null && got.state === undefined) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: f.kindId + '/A' + f.dev.A, reason: 'no state' };
      continue;
    }
    const sameOutputs = Object.is(want.outputs[0], got.outputs[0]) && Object.is(want.outputs[1], got.outputs[1]);
    let sameState = true;
    if (want.state === null) sameState = got.state === null;
    else if (!got.state) sameState = false;
    else {
      sameState = want.state.h.length === got.state.h.length && want.state.t === got.state.t;
      if (sameState) {
        for (let h = 0; h < want.state.h.length; h++) if (!Object.is(want.state.h[h], got.state.h[h])) { sameState = false; break; }
      }
    }
    if (got.state && f.state && got.state.h === f.state.h) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: f.kindId + '/A' + f.dev.A, reason: 'the result aliases the caller state' };
      continue;
    }
    if (!sameOutputs || !sameState) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: f.kindId + '/A' + f.dev.A, outputs: [want.outputs[0], got.outputs[0]], row0: want.state ? [want.state.h[0], got.state && got.state.h[0]] : null };
    }
  }
  return { mismatches, firstMismatch, frames: frames.length };
}

/** Frames that make every variant differ, each aimed at the defect it carries. */
function frames() {
  const initial = [0.75, 0.5, -0.25, 0.125, -0.5, 0.25, 0, 0];
  const full = new Array(8).fill(1);
  return [
    frame({ seed: 31, A: 8, state: { h: initial, t: 0 }, integrity: full }),
    frame({ seed: 32, A: 8, state: { h: initial, t: 1 }, integrity: [0, 1, 1, 1, 1, 1, 1, 1] }),
    frame({ seed: 33, A: 8, state: { h: initial, t: 2 }, integrity: [1, 1, 0, 1, 1, 1, 1, 1] }),
    frame({ seed: 34, A: 3, state: { h: initial, t: 3 }, integrity: full }),
    frame({ seed: 35, A: 8, state: { h: initial, t: 4 }, integrity: [0, 1, 1, 1, 1, 1, 1, 1] }),
    frame({ seed: 36, A: 8, state: { h: initial, t: 5 }, integrity: [0, 1, 1, 1, 1, 1, 1, 1] }),
    frame({ seed: 37, A: 8, state: { h: initial, t: 6 }, integrity: full }),
    frame({ seed: 38, A: 8, state: { h: initial, t: 7 }, integrity: [0.5, 1, 1, 1, 1, 1, 1, 1] }),
    frame({ seed: 39, A: 8, state: { h: initial, t: 8 }, integrity: [0.5, 1, 1, 1, 1, 1, 1, 1] })
  ];
}

module.exports = { VARIANTS, noop, compareRun, frames, frame, step, params, values };
