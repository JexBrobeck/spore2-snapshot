/* COGNITION-001 — the three production evaluators, compared side by side.
 *
 * sim.js   brainRun(w, inp, nh)              writes module scratch _bh and _bo
 * closeup.js think(w, inp, out, nh)          writes jscratch _h and a caller buffer, returns _h
 * persons.js forward(w, inp, nh)             writes its own scratch _h, returns a fresh array
 *
 * Each function is taken from its own source file at run time and given that file's own buffers, so
 * nothing is rewritten to make the three agree. Differences are recorded, not reconciled.
 *
 * Run: node research/cognition-001/lib/compare.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DIMS } = require('./dims');

const ROOT = path.join(__dirname, '..', '..', '..');
const NI = DIMS.NI, NH = DIMS.NH, NW = DIMS.NW;

function slice(file, name) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('COG-SLICE: ' + file + ' has no function ' + name);
  let i = src.indexOf('{', start), depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') { depth--; if (depth === 0) { i++; break; } }
  }
  const text = src.slice(start, i);
  return { text, sha: crypto.createHash('sha256').update(text).digest('hex') };
}

const SIM = slice('sim.js', 'brainRun');
const CLOSEUP = slice('closeup.js', 'think');
const PERSONS = slice('persons.js', 'forward');

function makeSim() {
  const _bh = new Float64Array(NH), _bo = [0, 0];
  const BRAIN = { NI, NH, NO: DIMS.NO, NW };
  /* eslint-disable no-new-func */
  const fn = new Function('BRAIN', '_bh', '_bo', SIM.text + '\nreturn brainRun;')(BRAIN, _bh, _bo);
  return (w, inp, nh) => { fn(w, inp, nh); return [_bo[0], _bo[1]]; };
}
function makeCloseup() {
  const _h = new Float64Array(NH), out = [0, 0];
  const fn = new Function('NI', 'NH', 'NW', '_h', CLOSEUP.text + '\nreturn think;')(NI, NH, NW, _h);
  return (w, inp, nh) => { fn(w, inp, out, nh); return [out[0], out[1]]; };
}
function makePersons() {
  const _h = new Float64Array(NH), Sim = () => ({ BRAIN: { NI, NH, NO: DIMS.NO, NW } });
  const fn = new Function('Sim', '_h', PERSONS.text + '\nreturn forward;')(Sim, _h);
  return (w, inp, nh) => fn(w, inp, nh);
}

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const sim = makeSim(), closeup = makeCloseup(), persons = makePersons();
console.log('COGNITION-001 evaluator comparison — ' + new Date().toISOString());
console.log('node ' + process.version + ' ' + process.platform + ' ' + process.arch);
console.log('sim.js   brainRun ' + SIM.sha.slice(0, 16) + '…');
console.log('closeup  think    ' + CLOSEUP.sha.slice(0, 16) + '…');
console.log('persons  forward  ' + PERSONS.sha.slice(0, 16) + '…');

function run(ArrayType, cases, label) {
  const r = rng(90210);
  let exactCloseup = 0, exactPersons = 0, worst = 0, firstDiff = null;
  for (let k = 0; k < cases; k++) {
    const nh = [3, 4, 6, 8][k % 4];
    const w = new ArrayType(NW);
    for (let i = 0; i < NW; i++) w[i] = (r() * 6 - 3);
    const inp = new Float64Array(NI);
    for (let i = 0; i < NI; i++) inp[i] = r() * 2 - 1;
    inp[7] = 1;
    const a = sim(w, inp, nh), b = closeup(w, inp, nh), c = persons(w, inp, nh);
    const same = (x, y) => Object.is(x, y);
    if (same(a[0], b[0]) && same(a[1], b[1])) exactCloseup++;
    if (same(a[0], c[0]) && same(a[1], c[1])) exactPersons++;
    for (const [x, y, who] of [[a[0], b[0], 'closeup.turn'], [a[1], b[1], 'closeup.thrust'], [a[0], c[0], 'persons.turn'], [a[1], c[1], 'persons.thrust']]) {
      const d = Math.abs(x - y);
      if (!(d === 0) && d > worst) worst = d;
      if (!firstDiff && !Object.is(x, y)) firstDiff = { case: k, nh, field: who, sim: x, other: y, weights: ArrayType.name, inputs: Array.from(inp).map(v => +v.toFixed(6)) };
    }
  }
  console.log(label + ': ' + cases + ' cases at nh 3/4/6/8 — closeup exact ' + exactCloseup + '/' + cases + ', persons exact ' + exactPersons + '/' + cases + ', largest difference ' + worst);
  return { label, cases, exactCloseup, exactPersons, worst, firstDiff };
}

const f32 = run(Float32Array, 1000, 'Float32 weights (the inherited kind)');
const f64 = run(Float64Array, 1000, 'Float64 weights');
if (f32.firstDiff) console.log('first difference: ' + JSON.stringify(f32.firstDiff));
if (f64.firstDiff) console.log('first difference: ' + JSON.stringify(f64.firstDiff));
console.log('\nweights in the product are Float32Array (sim.js brainTemplate); hidden sums accumulate in double and Math.tanh is double, exactly as B0 does.');
