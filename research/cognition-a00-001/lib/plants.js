/* A00 — executable altered implementations, compiled from the real evaluator.
 *
 * Every variant is lib/evaluator.js itself, compiled by tests/plant-source.js with a small number
 * of anchored, exactly-once source edits. The compiled module is the one the unchanged acceptance
 * predicate runs against, so a private arithmetic copy cannot earn plant credit. `compareRun`
 * returns the exact mismatches between a variant and the unaltered evaluator; a plant is detected
 * when that count is above zero for its intended reason. The no-op loads the same file through the
 * same loader with no edits, so it must match everywhere. Only trusted local source is loaded.
 */
'use strict';
const path = require('path');
const { evaluate } = require('./evaluator');
const { getKind, fail } = require('./registry');
const { loadAltered } = require('../tests/plant-source');

const EVALUATOR = path.join(__dirname, 'evaluator.js');
const ROOT = path.join(__dirname, '..', '..', '..');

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

/**
 * The ten variants, each an anchored edit set on lib/evaluator.js. Every anchor must occur exactly
 * once; the loader refuses a zero or double match, so anchor drift is a named failure and not a
 * silently different program.
 */
const PLANT_EDITS = {

  /* Output arithmetic scale: one multiplicative step on the turn output. */
  scale: [
    { before: '  const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];',
      after: '  const outputs = [Math.tanh(turn) * (1 + Number.EPSILON), 1 / (1 + Math.exp(-thrust))];' }
  ],

  /* Output bias: one ulp added to the turn output while it stays inside the open unit interval. */
  bias: [
    { before: '  const outputs = [Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];',
      after: '  const outputs = [Math.abs(Math.tanh(turn)) < 1 ? Math.tanh(turn) + Number.EPSILON : Math.tanh(turn), 1 / (1 + Math.exp(-thrust))];' }
  ],

  /* Accumulation order: the 14 input terms are summed in reverse. */
  order: [
    { before: '    for (let i = 0; i < NI; i++) {',
      after: '    for (let i = NI - 1; i >= 0; i--) {' }
  ],

  /* Disabled-source leak: a fully disabled source still contributes its stored value. */
  disabledLeak: [
    { before: '        const p = integrity[j] === 0 ? 0 : prev[j];',
      after: '        const p = prev[j];' }
  ],

  /* Inactive-source leak: every stored slot is read, not only the active prefix. */
  inactiveLeak: [
    { before: '      for (let j = 0; j < A; j++) {',
      after: '      for (let j = 0; j < H; j++) {' }
  ],

  /* Excessive clearing: the whole next state is zeroed, so healthy history is destroyed. */
  clearAll: [
    { before: '  let turn = params[o.BO];',
      after: '  next.fill(0);\n  let turn = params[o.BO];' }
  ],

  /* Shrink/grow resurrection: inactive slots carry their previous values forward. */
  retainInactive: [
    { before: '  /* h >= A stays +0 in a fresh array: inactive next-state slots are zero. */',
      after: '  if (prev) for (let h = A; h < H; h++) next[h] = prev[h];' }
  ],

  /* Quiet-release resurrection: a stored pre-injury activation returns on release. */
  resurrect: [
    { before: 'const NI = 14;',
      after: 'const NI = 14;\nconst PLANT_RESURRECT = new Map();' },
    { before: '    let a = Math.tanh(x);',
      after: '    let a = Math.tanh(x);\n' +
        "    const priorVal = prev ? PLANT_RESURRECT.get(kindId + ':' + (state.t - 1) + ':' + h) : undefined;\n" +
        "    if (prev && integrity[h] === 0) PLANT_RESURRECT.set(kindId + ':' + state.t + ':' + h, prev[h]);" },
    { before: '    next[h] = a;',
      after: '    if (prev && integrity[h] !== 0 && priorVal !== undefined) a = priorVal;\n    next[h] = a;' }
  ],

  /* Double integrity scaling: a stored value is scaled again when it is read back. */
  doubleScale: [
    { before: '        const p = integrity[j] === 0 ? 0 : prev[j];',
      after: '        const p = integrity[j] === 0 ? 0 : prev[j] * integrity[j];' }
  ],

  /* State aliasing: a recurrent step writes into the caller's state array. */
  alias: [
    { before: '  const next = new Float64Array(H);',
      after: '  const next = kind.recurrence ? state.h : new Float64Array(H);' }
  ]
};

const LOADED = {};
for (const name of Object.keys(PLANT_EDITS)) LOADED[name] = loadAltered(EVALUATOR, PLANT_EDITS[name]);
/* The no-op control: the same file through the same loader with zero edits. */
LOADED.noop = loadAltered(EVALUATOR, []);

const VARIANTS = {};
for (const name of Object.keys(LOADED)) VARIANTS[name] = LOADED[name].exports.evaluate;

const IDENTITIES = {};
for (const name of Object.keys(LOADED)) {
  const loaded = LOADED[name];
  IDENTITIES[name] = {
    variant: name,
    file: path.relative(ROOT, loaded.file).split(path.sep).join('/'),
    edits: loaded.edits,
    editSha256: loaded.editSha256.slice(),
    originalSha256: loaded.originalSha256,
    sourceSha256: loaded.sourceSha256
  };
}

function identities() {
  return Object.keys(IDENTITIES).map(name => Object.assign({}, IDENTITIES[name]));
}

function variantIdentity(name) {
  return IDENTITIES[name] ? Object.assign({}, IDENTITIES[name]) : null;
}

const noop = VARIANTS.noop;

/**
 * The acceptance predicate: exact agreement of outputs and state, through actual execution. A
 * stateless kind carries no state on either side, so a null state is compared with a null state.
 * The variant receives its own copy of the caller state, so an in-place write cannot disturb the
 * reference; the copy is compared before and after the call, so the write is observable.
 */
function compareRun(variant, frames) {
  const impl = VARIANTS[variant];
  if (typeof impl !== 'function') fail('COG-A00-PLANT', 'unknown variant ' + variant);
  let mismatches = 0;
  let firstMismatch = null;
  for (const f of frames) {
    const tag = f.kindId + '/A' + f.dev.A;
    const want = evaluate(f.kindId, f.params, f.state, f.values, f.dev);
    const given = f.state === null ? null : { h: Float64Array.from(f.state.h), t: f.state.t };
    const before = given ? Float64Array.from(given.h) : null;
    const got = impl(f.kindId, f.params, given, f.values, f.dev);
    if (!got || typeof got !== 'object' || !Array.isArray(got.outputs)) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: tag, reason: 'no result' };
      continue;
    }
    if (want.state !== null && (got.state === undefined || got.state === null)) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: tag, reason: 'no state' };
      continue;
    }
    if (given && got.state && got.state.h === given.h) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: tag, reason: 'the result aliases the caller state', outputsDiffer: true, stateDiffer: true };
      continue;
    }
    let mutated = false;
    if (given) {
      for (let h = 0; h < given.h.length; h++) if (!Object.is(before[h], given.h[h])) { mutated = true; break; }
    }
    if (mutated) {
      mismatches++;
      if (!firstMismatch) firstMismatch = { frame: tag, reason: 'the result modifies the caller state', outputsDiffer: true, stateDiffer: true };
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
    if (!sameOutputs || !sameState) {
      mismatches++;
      if (!firstMismatch) {
        firstMismatch = {
          frame: tag,
          reason: !sameOutputs && !sameState ? 'outputs and state differ' : !sameOutputs ? 'outputs differ' : 'state differs',
          outputsDiffer: !sameOutputs,
          stateDiffer: !sameState,
          outputs: [want.outputs[0], got.outputs[0]],
          row0: want.state ? [want.state.h[0], got.state && got.state.h[0]] : null
        };
      }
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

module.exports = { VARIANTS, noop, compareRun, frames, frame, params, values, identities, variantIdentity, EVALUATOR, PLANT_EDITS };
