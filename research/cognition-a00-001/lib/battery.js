/* A00 — the deterministic battery for A00-01.
 * 250 cases per cell: 100 uniform, 50 extreme, 50 cancellation, 25 signed-zero, 25 reused-buffer.
 * The generator is versioned and its per-cell hash is frozen in fixtures/battery-hashes.json.
 * A test that regenerates the battery with a different generator is not the same test.
 */
'use strict';
const crypto = require('crypto');

const VERSION = 1;
const NI = 14;

function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function category(k) {
  if (k < 100) return 'uniform';
  if (k < 150) return 'extreme';
  if (k < 200) return 'cancellation';
  if (k < 225) return 'signed-zero';
  return 'reuse';
}

function cellSeed(nh, precision) {
  return nh * 100000 + (precision === 'f32' ? 1 : 2);
}

function makeCase(nh, precision, k, paramCount) {
  const r = lcg(cellSeed(nh, precision) + k * 7919);
  const cat = category(k);
  const w = new Array(paramCount);
  const values = new Array(NI);
  const pick = () => {
    const u = r() * 2 - 1;
    if (cat === 'uniform') return u;
    if (cat === 'extreme') return u * 1e3;
    if (cat === 'cancellation') return u; /* sign pattern applied below */
    return u;
  };
  for (let i = 0; i < paramCount; i++) {
    let v = pick();
    if (cat === 'cancellation') v = (i % 2 ? -1 : 1) * (0.5 + Math.abs(v) * 0.5);
    if (cat === 'signed-zero' && i % 3 === 0) v = -0;
    w[i] = v;
  }
  for (let i = 0; i < NI; i++) {
    let v = pick();
    if (cat === 'cancellation') v = (i % 2 ? -1 : 1) * (0.5 + Math.abs(v) * 0.5);
    if (cat === 'signed-zero' && i % 4 === 0) v = -0;
    values[i] = v;
  }
  return { k, category: cat, w, values };
}

function typed(w, precision) {
  return precision === 'f32' ? Float32Array.from(w) : Float64Array.from(w);
}

/** The frozen hash of one cell: the exact rounded parameters and the exact observation values. */
function cellHash(nh, precision, paramCount) {
  const h = crypto.createHash('sha256');
  for (let k = 0; k < 250; k++) {
    const c = makeCase(nh, precision, k, paramCount);
    const w = typed(c.w, precision);
    for (let i = 0; i < w.length; i++) {
      const b = Buffer.alloc(8);
      b.writeDoubleBE(w[i], 0);
      h.update(b);
    }
    for (let i = 0; i < c.values.length; i++) {
      const b = Buffer.alloc(8);
      b.writeDoubleBE(c.values[i], 0);
      h.update(b);
    }
  }
  return h.digest('hex');
}

module.exports = { VERSION, NI, category, cellSeed, makeCase, typed, cellHash, CASES: 250 };
