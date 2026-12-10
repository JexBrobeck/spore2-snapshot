/* Pre-implementation harness check for A00-01, not the A00 evaluator.
 *
 * Extracts the three production evaluators from their own files at run time, as the R1 comparison
 * harness does, and compares their output pairs with Object.is on a deterministic battery:
 * 4 prefixes x 2 precisions x 250 cases = 2000 cases per function.
 *
 * Usage: node verify_legacy_three_paths.js <repo root>
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = process.argv[2] || '.';
const NI = 14, NH = 8, NW = 138;

function slice(file, name) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('no function ' + name + ' in ' + file);
  let i = src.indexOf('{', start), depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  return { text: src.slice(start, i), sha256: crypto.createHash('sha256').update(src.slice(start, i)).digest('hex') };
}

const BRAIN = { NI, NH, NO: 2, NW };
const srcBrain = slice('sim.js', 'brainRun');
const srcThink = slice('closeup.js', 'think');
const srcForward = slice('persons.js', 'forward');

const _bh = new Float64Array(NH), _bo = [0, 0];
const brainRun = new Function('BRAIN', '_bh', '_bo', srcBrain.text + '\nreturn brainRun;')(BRAIN, _bh, _bo);

const _hThink = new Float64Array(NH), outThink = [0, 0];
const think = new Function('_h', 'NI', 'NH', 'NW', srcThink.text + '\nreturn think;')(_hThink, NI, NH, NW);
const Sim = () => ({ BRAIN });
const forward = new Function('_h', 'Sim', 'NI', 'NH', 'NW', srcForward.text + '\nreturn forward;')(new Float64Array(NH), Sim, NI, NH, NW);

/* deterministic case generator, seeded once per cell */
function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function makeCase(cellSeed, k) {
  const r = lcg(cellSeed + k * 7919);
  const cat = k < 100 ? 0 : k < 150 ? 1 : k < 200 ? 2 : k < 225 ? 3 : 4;
  const w = new Array(NW);
  const inp = new Array(NI);
  for (let i = 0; i < NW; i++) {
    const u = r() * 2 - 1;
    if (cat === 0) w[i] = u;
    else if (cat === 1) w[i] = u * 1e3;
    else if (cat === 2) w[i] = (i % 2 ? -1 : 1) * (0.5 + r() * 0.5);
    else if (cat === 3) w[i] = i % 3 === 0 ? -0 : u;
    else w[i] = u;
  }
  for (let i = 0; i < NI; i++) {
    const u = r() * 2 - 1;
    if (cat === 0) inp[i] = u;
    else if (cat === 1) inp[i] = u * 1e3;
    else if (cat === 2) inp[i] = (i % 2 ? -1 : 1) * (0.5 + r() * 0.5);
    else if (cat === 3) inp[i] = i % 4 === 0 ? -0 : u;
    else inp[i] = u;
  }
  return { cat, w, inp };
}

function prepWeights(w, precision) {
  return precision === 'f32' ? Float32Array.from(w) : Float64Array.from(w);
}

function hashOutputs(values) {
  const buf = Buffer.alloc(values.length * 8);
  values.forEach((v, i) => buf.writeDoubleBE(v, i * 8));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

const cells = [];
for (const nh of [3, 4, 6, 8]) {
  for (const precision of ['f32', 'f64']) {
    const cellSeed = nh * 100000 + (precision === 'f32' ? 1 : 2);
    let cases = 0, exactBrain = 0, exactThink = 0, exactForward = 0;
    let firstDiff = null, maxDiff = 0;
    const hashes = { brainRun: crypto.createHash('sha256'), think: crypto.createHash('sha256'), forward: crypto.createHash('sha256') };
    const collected = [];
    for (let k = 0; k < 250; k++) {
      const c = makeCase(cellSeed, k);
      const w = prepWeights(c.w, precision);
      const inp = Float64Array.from(c.inp);
      brainRun(w, inp, nh);
      const a = [_bo[0], _bo[1]];
      think(w, inp, outThink, nh);
      const b = [outThink[0], outThink[1]];
      const d = forward(w, inp, nh);
      const e = [d[0], d[1]];
      /* reused-buffer stress: a different width between two calls of the same case */
      if (c.cat === 4) {
        brainRun(w, inp, nh === 8 ? 3 : 8);
        brainRun(w, inp, nh);
        think(w, inp, outThink, nh === 8 ? 3 : 8);
        think(w, inp, outThink, nh);
        forward(w, inp, nh === 8 ? 3 : 8);
        const again = forward(w, inp, nh);
        if (!Object.is(again[0], e[0]) || !Object.is(again[1], e[1])) throw new Error('forward not stable under reuse at nh=' + nh);
      }
      cases++;
      const okA = Object.is(a[0], b[0]) && Object.is(a[1], b[1]);
      const okB = Object.is(a[0], e[0]) && Object.is(a[1], e[1]);
      if (okA) exactThink++;
      if (okB) exactForward++;
      exactBrain++;
      const diff = Math.max(Math.abs(a[0] - e[0]), Math.abs(a[1] - e[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
      if (diff > maxDiff) maxDiff = diff;
      if (diff > 0 && !firstDiff) firstDiff = { case: k, cat: c.cat, nh, precision, brainRun: a, think: b, forward: e };
      collected.push(a[0], a[1]);
    }
    const cell = {
      nh, precision, cases,
      exact: { brainRun: exactBrain, think: exactThink, forward: exactForward },
      firstDiff, maxDiff,
      outputsSha256: hashOutputs(collected)
    };
    cells.push(cell);
  }
}

const allExact = cells.every(c => c.exact.brainRun === c.cases && c.exact.think === c.cases && c.exact.forward === c.cases);

console.log(JSON.stringify({
  scope: 'A00-01 harness shape, not the A00 evaluator; production functions extracted at run time',
  runtime: process.version, platform: process.platform,
  cells: cells.length, casesPerCell: 250, comparisons: cells.length * 250 * 3,
  source: { brainRun: srcBrain.sha256, think: srcThink.sha256, forward: srcForward.sha256, files: ['sim.js', 'closeup.js', 'persons.js'] },
  allExact,
  results: cells
}, null, 2));
if (!allExact) process.exitCode = 1;
