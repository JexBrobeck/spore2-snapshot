/* COGNITION-001 R1a — inherited parameters, seeded creation, mutation, copy and serialization.
 *
 * The genome is the inherited weight vector only. Nothing in an individual's runtime lives here.
 *
 * R1a changes: the record carries an explicit architecture identifier, an explicit version, exact
 * dimensions, and every field is checked before it is used. A malformed record is rejected, never
 * coerced. Signed zero is defined below.
 */
'use strict';
const { DIMS, OFFSETS, checkGenome, checkMask } = require('./dims');
const { checkStateStored } = require('./validate');

const NI = DIMS.NI, NH = DIMS.NH, NW = DIMS.NW, NW1 = DIMS.NW1;

/** Supported architectures and their parameter counts. Anything else is rejected. */
const KINDS = Object.freeze({ B0: NW, B1: NW1 });
/* R1B-02: the supported identifiers are an explicit set. `in` would accept inherited names such as
   'toString' or '__proto__'; a Set cannot. */
const KIND_KEYS = Object.freeze(['B0', 'B1']);
const KIND_SET = new Set(KIND_KEYS);
function hasKind(k) { return typeof k === 'string' && KIND_SET.has(k); }
const RECORD_FIELDS = Object.freeze(['v', 'kind', 'precision', 'dims', 'params', 'mask', 'nh', 'signedZero', 'resumable', 'state']);
const SERIAL_VERSION = 2;

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r) {
  return (r() + r() + r() + r() - 2) * 0.87;
}

function template(carn) {
  const S = require(require('path').join(__dirname, '..', '..', '..', 'sim.js'));
  return Float32Array.from(S.brainTemplate(0, null, !!carn));
}

function initB0(seed, opts) {
  const o = opts || {};
  const r = rng(seed);
  const w = Float32Array.from(template(!!o.carn));
  const noise = o.noise === undefined ? 0.2 : o.noise;
  for (let i = 0; i < NW; i++) w[i] += gauss(r) * noise;
  checkGenome(w, NW, 'initB0');
  return w;
}

function initB1(seed, opts) {
  const o = opts || {};
  const base = initB0(seed, o);
  const r = rng((seed ^ 0x9e3779b9) >>> 0);
  const w = new Float32Array(NW1);
  w.set(base, 0);
  const spread = o.recSpread === undefined ? 0.3 : o.recSpread;
  for (let i = NW; i < NW1; i++) w[i] = gauss(r) * spread;
  checkGenome(w, NW1, 'initB1');
  return w;
}

function clone(params) {
  return Float32Array.from(params);
}

function mutate(params, nh, seed, sd) {
  const r = rng(seed);
  const g = () => (r() + r() + r() + r() - 2) * 0.87;
  const c = Float32Array.from(params);
  const isB1 = c.length === NW1;
  for (let h = 0; h < nh; h++) {
    for (let i = 0; i < NI; i++) if (r() < 0.3) c[h * NI + i] += g() * sd;
    if (r() < 0.3) c[OFFSETS.BH + h] += g() * sd;
    if (r() < 0.3) c[OFFSETS.HO + h] += g() * sd;
    if (r() < 0.3) c[OFFSETS.HO + NH + h] += g() * sd;
    if (isB1) for (let j = 0; j < NH; j++) if (r() < 0.1) c[NW + h * NH + j] += g() * sd * 0.5;
  }
  if (r() < 0.3) c[OFFSETS.BO] += g() * sd * 0.3;
  if (r() < 0.3) c[OFFSETS.BO2] += g() * sd * 0.3;
  return c;
}

/**
 * Signed zero. JSON writes -0 as `0`, so a round trip turns a negative zero into a positive one in
 * weights and in state. Arithmetic is unaffected: a sum with any non-zero term is identical, and a
 * zero output can only change its sign. The format therefore does not preserve signed zero, and
 * nothing in the evaluator depends on it. Test C2.11a proves evaluation is unchanged by the flip.
 */
const SIGNED_ZERO = Object.freeze({
  preserved: false,
  reason: 'JSON.stringify(-0) === "0"; a round trip may turn -0 into +0 in params and state',
  effect: 'no numeric effect on an output whose magnitude is not exactly zero; only the sign of an exact zero can change'
});

function kindOf(genome) {
  if (!genome || typeof genome.length !== 'number') throw new Error('COG-SERIAL: genome is not an array-like value');
  if (genome.length === NW) return 'B0';
  if (genome.length === NW1) return 'B1';
  throw new Error('COG-SERIAL: a genome of ' + genome.length + ' weights matches no supported architecture (' + NW + ' for B0, ' + NW1 + ' for B1 + recurrence)');
}

function serialize(genome, state, opts) {
  const o = opts || {};
  const kind = o.kind === undefined ? kindOf(genome) : o.kind;
  if (!hasKind(kind)) throw new Error('COG-ARCH: unsupported architecture identifier ' + JSON.stringify(kind) + ' (supported: ' + KIND_KEYS.join(', ') + ')');
  if (genome.length !== KINDS[kind]) throw new Error('COG-DIM: ' + kind + ' needs ' + KINDS[kind] + ' weights, got ' + genome.length);
  checkGenome(genome, KINDS[kind], 'serialize ' + kind);
  const mask = o.mask ? checkMask(o.mask) : null;
  const nh = o.nh === undefined ? NH : o.nh;
  if (!Number.isInteger(nh) || nh < 1 || nh > NH) throw new Error('COG-DIM: nh must be an integer 1..' + NH + ' (got ' + nh + ')');
  const st = state === undefined || state === null ? null : checkStateStored(state, kind); /* R1c: storing the terminal counter is legal */
  /* R1B-02: a B1 record without a state is genome-only and says so. It is never read as a fresh state. */
  const resumable = st ? true : kind === 'B0';
  return {
    v: SERIAL_VERSION,
    kind,
    precision: 'float32',
    dims: { NI, NH, NO: DIMS.NO, NW: KINDS[kind] },
    params: Array.from(genome),
    mask: mask ? Array.from(mask) : null,
    nh,
    signedZero: SIGNED_ZERO.preserved,
    resumable,
    state: st ? { h: Array.from(st.h), t: st.t } : null
  };
}

function reqNumber(v, where) {
  if (typeof v !== 'number') throw new Error('COG-SERIAL: ' + where + ' is not a number (' + typeof v + ')');
  if (!Number.isFinite(v)) throw new Error('COG-SERIAL: ' + where + ' is not finite (' + String(v) + ')');
  return v;
}

function deserialize(rec) {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) throw new Error('COG-SERIAL: record is not an object');
  for (const f of RECORD_FIELDS) if (!Object.prototype.hasOwnProperty.call(rec, f)) throw new Error('COG-SERIAL: required field ' + f + ' is missing');
  if (rec.v !== SERIAL_VERSION) throw new Error('COG-SERIAL: version ' + String(rec.v) + ' is not ' + SERIAL_VERSION);
  if (!hasKind(rec.kind)) throw new Error('COG-ARCH: unsupported architecture identifier ' + JSON.stringify(rec.kind) + ' (supported: ' + KIND_KEYS.join(', ') + ')');
  if (rec.precision !== 'float32') throw new Error('COG-SERIAL: precision must be declared float32 (got ' + JSON.stringify(rec.precision) + ')');
  if (rec.signedZero !== false) throw new Error('COG-SERIAL: signedZero must be declared false; the format is numerically canonical, not bitwise identical');
  if (rec.resumable !== true && rec.resumable !== false) throw new Error('COG-SERIAL: resumable must be a boolean (got ' + JSON.stringify(rec.resumable) + ')');
  const want = KINDS[rec.kind];
  if (!rec.dims || typeof rec.dims !== 'object') throw new Error('COG-SERIAL: dimensions are missing');
  if (rec.dims.NI !== NI || rec.dims.NH !== NH || rec.dims.NO !== DIMS.NO) throw new Error('COG-SERIAL: dimensions do not match the current brain');
  if (rec.dims.NW !== want) throw new Error('COG-SERIAL: ' + rec.kind + ' wants NW ' + want + ', record says ' + String(rec.dims.NW));
  if (!Array.isArray(rec.params)) throw new Error('COG-SERIAL: params is not an array');
  if (rec.params.length !== want) throw new Error('COG-SERIAL: params holds ' + rec.params.length + ' weights, expected ' + want);
  for (let i = 0; i < rec.params.length; i++) reqNumber(rec.params[i], 'params[' + i + ']');
  const params = Float32Array.from(rec.params);
  for (let i = 0; i < params.length; i++) if (!Number.isFinite(params[i])) throw new Error('COG-SERIAL: params[' + i + '] became non-finite as float32');
  let mask = null;
  if (rec.mask !== null && rec.mask !== undefined) {
    if (!Array.isArray(rec.mask)) throw new Error('COG-SERIAL: mask is not an array');
    for (let h = 0; h < rec.mask.length; h++) reqNumber(rec.mask[h], 'mask[' + h + ']');
    mask = checkMask(Float64Array.from(rec.mask));
  }
  if (!Number.isInteger(rec.nh) || rec.nh < 1 || rec.nh > NH) throw new Error('COG-SERIAL: nh must be an integer 1..' + NH + ' (got ' + String(rec.nh) + ')');
  /* R1B-02: only a record that carries a valid recurrent state can be continued. A B1 record without one
     stays genome-only, and the flag says so, so no caller can mistake it for a fresh start. */
  if (rec.resumable && rec.kind === 'B1' && (rec.state === null || rec.state === undefined)) throw new Error('COG-SERIAL: a resumable B1 record needs its runtime state; mark a genome-only record resumable: false');
  if (!rec.resumable && rec.state !== null && rec.state !== undefined) throw new Error('COG-SERIAL: a non-resumable record must not carry a state');
  let state = null;
  if (rec.state !== null && rec.state !== undefined) {
    if (typeof rec.state !== 'object' || Array.isArray(rec.state)) throw new Error('COG-SERIAL: state is not an object');
    if (!Array.isArray(rec.state.h)) throw new Error('COG-SERIAL: state.h is not an array');
    for (let i = 0; i < rec.state.h.length; i++) reqNumber(rec.state.h[i], 'state.h[' + i + ']');
    const s = { h: Float64Array.from(rec.state.h), t: rec.state.t };
    state = checkStateStored(s, rec.kind); /* R1c: dimensions, finite, range, safe stored counter (terminal allowed), missing counter */
  }
  return { kind: rec.kind, params, mask, nh: rec.nh, state, resumable: rec.resumable };
}

/** Independent verification of the three carried parts, for the continuation control. */
function sameGenome(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return true;
}
function sameMask(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function sameState(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (a.t !== b.t) return false;
  if (a.h.length !== b.h.length) return false;
  for (let i = 0; i < a.h.length; i++) if (a.h[i] !== b.h[i]) return false;
  return true;
}

module.exports = { rng, gauss, template, initB0, initB1, clone, mutate, serialize, deserialize, kindOf, sameGenome, sameMask, sameState, hasKind, SERIAL_VERSION, KINDS, KIND_KEYS, RECORD_FIELDS, SIGNED_ZERO };
