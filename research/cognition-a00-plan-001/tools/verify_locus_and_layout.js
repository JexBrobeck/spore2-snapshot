/* Independent check of the received locus-RNG and layout claims, in Node, from source.
 * Not an A00 evaluator: it recomputes the canonical key, the 52-bit map, the layout counts and
 * the production prefix behaviour. Run: node verify_locus_and_layout.js <repo root>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = process.argv[2] || '.';
const simPath = path.join(root, 'sim.js');
const src = fs.readFileSync(simPath, 'utf8');
const out = { runtime: process.version, platform: process.platform, sim: 'sim.js @ e6979ab', checks: [] };

/* ---- 1. canonical key and 52-bit map, exactly as LOCUS-RNG-DESIGN states ---- */
function keyBytes(role, rep, gen, proposal, locus, lane, arch) {
  const parts = ['spore2-locus-rng-v1', 'constructed-control-v2', role, rep, gen, proposal, locus, lane, arch];
  return Buffer.from(JSON.stringify(parts), 'ascii');
}
function uniform(role, rep, gen, proposal, locus, lane, arch) {
  const d = crypto.createHash('sha256').update(keyBytes(role, rep, gen, proposal, locus, lane, arch)).digest();
  const first7 = d.readBigUInt64BE(0) >> 12n; // top 52 bits of the first 56
  return (Number(first7) + 0.5) / Math.pow(2, 52);
}
const exampleKey = keyBytes('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null).toString('latin1');
const exampleHash = crypto.createHash('sha256').update(exampleKey, 'latin1').digest('hex');
out.checks.push({
  id: 'K-example',
  key: exampleKey,
  sha256: exampleHash,
  variate: uniform('ff-shared', 0, 0, 0, ['in', 0, 0], 'decision', null)
});

const b1 = uniform('arch-specific', 0, 0, 0, ['rec', 0, 0], 'decision', 'B1');
const r6 = uniform('arch-specific', 0, 0, 0, ['rec', 0, 0], 'decision', 'R6');
out.checks.push({
  id: 'K-c08-domain-separation',
  b1, r6,
  packageValues: [0.4939034123419014, 0.2264143939972071],
  exactMatch: b1 === 0.4939034123419014 && r6 === 0.2264143939972071
});

/* ---- 2. layout counts from the declared locus registry ---- */
function ff(h) {
  const a = [];
  for (let i = 0; i < h; i++) for (let j = 0; j < 14; j++) a.push(['in', i, j]);
  for (let i = 0; i < h; i++) a.push(['hb', i]);
  for (let o = 0; o < 2; o++) for (let i = 0; i < h; i++) a.push(['out', o, i]);
  for (let o = 0; o < 2; o++) a.push(['ob', o]);
  return a;
}
const rec = h => { const a = []; for (let i = 0; i < h; i++) for (let j = 0; j < h; j++) a.push(['rec', i, j]); return a; };
const count = (h, r) => ff(h).length + (r ? h * h : 0);
out.checks.push({
  id: 'K-layout-counts',
  measured: { 'B0-8': count(8, false), 'B1-8': count(8, true), 'R6-6': count(6, true), 'F12-12': count(12, false), 'B1-Z-8': count(8, true) },
  packageValues: { B0: 138, B1: 202, R6: 140, F12: 206, 'B1-Z': 202 },
  formula: '17H+2 feed-forward, +H*H recurrent',
  formulaHolds: [3, 4, 6, 8, 12].every(h => count(h, false) === 17 * h + 2 && count(h, true) === 17 * h + 2 + h * h),
  sharedFF: { 'B0/B1': ff(8).length, 'B0/R6': ff(6).length, 'B0/F12': ff(8).length }
});

/* ---- 3. production behaviour at the four production prefixes ---- */
const BRAIN_M = /const BRAIN = \{ NI: SENSES\.length, NH: 8, NO: 2 \};/.exec(src);
const start = src.indexOf('function brainRun(');
let i = src.indexOf('{', start), depth = 0;
for (; i < src.length; i++) { if (src[i] === '{') depth++; else if (src[i] === '}') { depth--; if (!depth) { i++; break; } } }
const brainRunText = src.slice(start, i);
const BRAIN = { NI: 14, NH: 8, NO: 2, NW: 138 };
const _bh = new Float64Array(8), _bo = [0, 0];
const brainRun = new Function('BRAIN', '_bh', '_bo', brainRunText + '\nreturn brainRun;')(BRAIN, _bh, _bo);

const level = nh => (nh >= 8 ? 3 : nh >= 6 ? 2 : nh >= 4 ? 1 : 0);
const LVL = [0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 1, 3, 3];
const SENS = ['foodA', 'foodR', 'threatA', 'threatR', 'energy', 'kinA', 'kinR', 'bias', 'traceA', 'traceR', 'callA', 'callR', 'groundA', 'groundR'];
const SOC = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0];
const mask = (nh, soc) => LVL.map((l, k) => (l <= level(nh) && (!SOC[k] || soc > 0) ? 1 : 0));
const traceSpan = nh => (nh >= 8 ? 5 : 2);

/* deterministic weights, plus one bit of variation so hidden sums are not trivial */
const w = new Float64Array(138);
for (let k = 0; k < w.length; k++) w[k] = Math.sin(k * 1.7) * 0.4;
const raw = SENS.map((_, k) => Math.cos(k * 0.9) * 0.8);

const prefixes = [3, 4, 6, 8].map(nh => {
  const m = mask(nh, 1);
  const inp = raw.map((v, k) => v * m[k]);
  brainRun(w, inp, nh);
  const outMain = [Number(_bo[0].toFixed(12)), Number(_bo[1].toFixed(12))];
  const withSoc = raw.map((v, k) => v * mask(nh, 0)[k]);
  brainRun(w, withSoc, nh);
  const outSoc = [Number(_bo[0].toFixed(12)), Number(_bo[1].toFixed(12))];
  return {
    nh, brainLevel: level(nh), traceSpan: traceSpan(nh), sensesOn: m.reduce((a, b) => a + b, 0),
    sensesOnSoc0: mask(nh, 0).reduce((a, b) => a + b, 0),
    out: outMain,
    outSoc0: outSoc,
    finite: Number.isFinite(_bo[0]) && Number.isFinite(_bo[1])
  };
});
out.checks.push({ id: 'K-production-prefixes', prefixes, traceSpanValues: { 3: traceSpan(3), 4: traceSpan(4), 6: traceSpan(6), 8: traceSpan(8), 12: traceSpan(12) } });

/* ---- 4. what production brainRun does when asked for H=12 ---- */
let h12;
try {
  brainRun(new Float64Array(206), new Float64Array(14).fill(0.5), 12);
  h12 = { call: 'completed', out: [_bo[0], _bo[1]], finite: Number.isFinite(_bo[0]) && Number.isFinite(_bo[1]) };
} catch (e) {
  h12 = { call: 'threw', error: String(e && e.message) };
}
out.checks.push({
  id: 'K-h12-production',
  result: h12,
  note: 'brainRun has NH=8 fixed; nh=12 reads past the 138-length layout',
  sensesAtH12ByFormula: mask(12, 1).reduce((a, b) => a + b, 0),
  traceSpanAtH12: traceSpan(12)
});

out.checks.push({ id: 'K-senses', total: SENS.length, lvl: LVL, senseMaskSourceFound: /function senseMask\(nh, soc\)/.test(src), brainRunSha256: crypto.createHash('sha256').update(brainRunText).digest('hex') });

console.log(JSON.stringify(out, null, 2));
