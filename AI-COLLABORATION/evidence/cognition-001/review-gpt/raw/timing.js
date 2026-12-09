/* AD-D010 — bounded timing investigation. Scratch, outside the repository.
 *
 * Protocol as directed:
 *   - same host, runtime, genomes, input sequences, evaluation counts for both architectures
 *   - explicit warm-up for each architecture
 *   - multiple independent process executions (this file is one execution; the driver runs it N times)
 *   - balanced / interleaved B0/B1 order, decided by a parity flag, not by the previous result
 *   - every timing recorded, not selected
 *   - outputs consumed (a checksum is accumulated and returned) so the work is performed
 *   - validation/allocation cost separated from a bare kernel measurement
 *
 * Usage: node timing.js <order:01|10> <evalCount>
 */
'use strict';
const R = 'C:/Users/Brendan/AppData/Local/Temp/cog-r1b/research/cognition-001/lib/';
const B0 = require(R + 'brain-b0');
const B1 = require(R + 'brain-b1');
const G = require(R + 'genome');

const ORDER = process.argv[2] || '01';
const N = +(process.argv[3] || 50000);
const WARM = 20000;

/* One fixed genome per architecture and one fixed input sequence, identical in every process. */
const genomes = { B0: G.initB0(1000, {}), B1: G.initB1(1000, {}) };
const EV = { B0, B1 };
const SEQ_LEN = 64;
const seq = [];
{
  let a = 12345 >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < SEQ_LEN; k++) { const v = new Float64Array(14); for (let i = 0; i < 14; i++) v[i] = r() * 2 - 1; v[7] = 1; seq.push(v); }
}

/* A: the evaluator as shipped — validation, allocation of a fresh hidden buffer and state object per call. */
function runValidated(name, n) {
  const ev = EV[name], g = genomes[name];
  let s = ev.freshState(), acc = 0;
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) {
    const o = ev.evaluate(g, s, seq[i % SEQ_LEN], { nh: 8 });
    s = o.state;
    acc += o.outputs[0] + o.outputs[1];
  }
  return { ns: Number(process.hrtime.bigint() - t0), acc };
}

/* B: bare kernel — the same arithmetic, no validation, no allocation, scratch buffers reused. Diagnostic only. */
const K = (() => {
  const NI = 14, NH = 8, NW = 138;
  const h = new Float64Array(NH), out = new Float64Array(2);
  return function kernel(w, inp, nh) {
    for (let i = 0; i < NH; i++) h[i] = 0;
    for (let i = 0; i < nh; i++) {
      let x = w[NI * NH + i];
      for (let j = 0; j < NI; j++) x += w[i * NI + j] * inp[j];
      h[i] = Math.tanh(x);
    }
    const o0 = NI * NH + NH;
    let a = w[NW - 2], b = w[NW - 1];
    for (let i = 0; i < NH; i++) { a += w[o0 + i] * h[i]; b += w[o0 + NH + i] * h[i]; }
    out[0] = Math.tanh(a); out[1] = 1 / (1 + Math.exp(-b));
    return out;
  };
})();
function runKernel(name, n) {
  const g = genomes[name];
  let acc = 0;
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) { const o = K(g, seq[i % SEQ_LEN], 8); acc += o[0] + o[1]; }
  return { ns: Number(process.hrtime.bigint() - t0), acc };
}

function timed(fn, name) {
  fn(name, WARM);                       /* explicit warm-up, per architecture, same work */
  const r = fn(name, N);
  return { name, nsPerCall: r.ns / N, acc: r.acc };
}

const results = {};
for (const name of ORDER === '01' ? ['B0', 'B1'] : ['B1', 'B0']) {
  results[name + '.validated'] = timed(runValidated, name);
  results[name + '.kernel'] = timed(runKernel, name);
}
console.log(JSON.stringify({
  pid: process.pid, order: ORDER, n: N, warm: WARM, seqLen: SEQ_LEN,
  node: process.version, platform: process.platform, arch: process.arch,
  results,
  ratio_validated: results['B1.validated'].nsPerCall / results['B0.validated'].nsPerCall,
  ratio_kernel: results['B1.kernel'].nsPerCall / results['B0.kernel'].nsPerCall
}));
