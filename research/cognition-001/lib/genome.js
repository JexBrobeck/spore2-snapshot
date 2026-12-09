/* COGNITION-001 — inherited parameters, seeded creation, mutation, copy and serialization.
 *
 * The genome is the inherited weight vector only. Nothing in an individual's runtime lives here:
 * the hidden state is passed to the evaluator and returned by it.
 */
'use strict';
const { DIMS, OFFSETS, checkGenome, checkMask } = require('./dims');

const NI = DIMS.NI, NH = DIMS.NH, NW = DIMS.NW, NW1 = DIMS.NW1;

/** mulberry32: small, fast, and the same sequence on every run of the same seed. */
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

/** Gaussian by the four-uniform sum the product uses (closeup.js gauss). */
function gauss(r) {
  return (r() + r() + r() + r() - 2) * 0.87;
}

/**
 * The product's starting brain (sim.js brainTemplate, cells = 1), read from the product itself so
 * the numbers cannot drift from this copy.
 */
function template(carn) {
  const S = require('./dims').SIM_PATH ? require(require('path').join(__dirname, '..', '..', '..', 'sim.js')) : null;
  return Float32Array.from(S.brainTemplate(0, null, !!carn));
}

/** B0 genome: product template plus seeded noise, in the style of brainTemplate(0.2, ...). */
function initB0(seed, opts) {
  const o = opts || {};
  const carn = !!o.carn;
  const r = rng(seed);
  const w = Float32Array.from(template(carn));
  const noise = o.noise === undefined ? 0.2 : o.noise;
  for (let i = 0; i < NW; i++) w[i] += gauss(r) * noise;
  return checkGenome(w, NW, 'initB0') && w;
}

/** B1 genome: the same inherited block, plus a seeded recurrent block. */
function initB1(seed, opts) {
  const o = opts || {};
  const base = initB0(seed, o);
  const r = rng((seed ^ 0x9e3779b9) >>> 0);
  const w = new Float32Array(NW1);
  w.set(base, 0);
  const spread = o.recSpread === undefined ? 0.3 : o.recSpread;
  for (let i = NW; i < NW1; i++) w[i] = gauss(r) * spread;
  return checkGenome(w, NW1, 'initB1') && w;
}

/** Copy a genome. The copy shares no memory with the original. */
function clone(params) {
  return Float32Array.from(params);
}

/** Same mutation schedule as the product's evolve step (sim.js 3630-3658), on the active prefix. */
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
 * Serialization: the genome and the runtime state travel as plain JSON, with an explicit version,
 * layout name and dimensions. Loading checks every field, so a wrong or damaged record fails loudly.
 */
const SERIAL_VERSION = 1;

function serialize(genome, state, opts) {
  const o = opts || {};
  return {
    v: SERIAL_VERSION,
    kind: o.kind || (genome.length === NW1 ? 'B1' : 'B0'),
    dims: { NI, NH, NO: DIMS.NO, NW: genome.length },
    params: Array.from(genome),
    mask: o.mask ? Array.from(o.mask) : null,
    nh: o.nh === undefined ? NH : o.nh,
    state: state ? { h: Array.from(state.h || []), t: state.t || 0 } : null
  };
}

function deserialize(rec) {
  if (!rec || typeof rec !== 'object') throw new Error('COG-SERIAL: record is not an object');
  if (rec.v !== SERIAL_VERSION) throw new Error('COG-SERIAL: version ' + rec.v + ' is not ' + SERIAL_VERSION);
  if (!rec.dims || rec.dims.NI !== NI || rec.dims.NH !== NH || rec.dims.NO !== DIMS.NO) throw new Error('COG-SERIAL: dimensions do not match the current brain');
  const expected = rec.kind === 'B1' ? NW1 : NW;
  if (rec.dims.NW !== expected) throw new Error('COG-SERIAL: kind ' + rec.kind + ' wants NW ' + expected + ', record says ' + rec.dims.NW);
  if (!Array.isArray(rec.params) || rec.params.length !== expected) throw new Error('COG-SERIAL: params length is not ' + expected);
  const params = Float32Array.from(rec.params);
  checkGenome(params, expected, 'deserialized genome');
  const mask = rec.mask ? checkMask(Float64Array.from(rec.mask)) : null;
  const state = rec.state ? { h: Float64Array.from(rec.state.h), t: rec.state.t | 0 } : null;
  if (state && state.h.length !== NH) throw new Error('COG-SERIAL: state holds ' + state.h.length + ' hidden values, expected ' + NH);
  return { kind: rec.kind, params, mask, nh: rec.nh === undefined ? NH : rec.nh, state };
}

module.exports = { rng, gauss, template, initB0, initB1, clone, mutate, serialize, deserialize, SERIAL_VERSION };
