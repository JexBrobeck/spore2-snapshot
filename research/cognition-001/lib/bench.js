/* COGNITION-001 R1a — timing, kept in parts.
 *
 * Arithmetic operation accounting is analytic and separate from wall-clock time. Wall-clock is
 * split into the whole call, the validation and pattern work, and the allocation of the hidden
 * buffer. Evolutionary training cost is measured on its own. The benchmark protocol has NOT been
 * agreed with Abacus; these numbers are recorded, not compared, and no architecture claim is made
 * from them.
 *
 * Run: node research/cognition-001/lib/bench.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const B0 = require('./brain-b0');
const B1 = require('./brain-b1');
const G = require('./genome');
const T = require('./tasks');
const { DIMS, checkGenome, checkInputs } = require('./dims');
const { checkState, checkConfig } = require('./validate');

const NH = DIMS.NH;
const N = 200000;
const inputs = new Float64Array(DIMS.NI); inputs.fill(0.25); inputs[7] = 1;

function time(fn, n) {
  for (let i = 0; i < 5000; i++) fn();          /* warm the engine, then measure */
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) fn();
  const ns = Number(process.hrtime.bigint() - t0);
  return { calls: n, totalMs: +(ns / 1e6).toFixed(1), nsPerCall: +(ns / n).toFixed(1), callsPerSec: Math.round(n / (ns / 1e9)) };
}

const out = { run: new Date().toISOString(), runtime: { node: process.version, platform: process.platform, arch: process.arch }, protocol: 'not agreed with Abacus; recorded, not compared', cells: [] };

for (const [name, ev, genome] of [['B0', B0, G.initB0(1000, {})], ['B1', B1, G.initB1(1000, {})]]) {
  let s = ev.freshState();
  const ops = ev.evaluate(genome, s, inputs, { nh: 8 }).ops;
  const full = time(() => { const o = ev.evaluate(genome, s, inputs, { nh: 8 }); s = o.state; }, N);
  const validation = time(() => {
    checkGenome(genome, genome.length, name);
    checkInputs(inputs);
    checkConfig({ nh: 8 });
    checkState(s, name);
  }, N);
  const allocation = time(() => { const h = new Float64Array(NH); return h.length; }, N);
  out.cells.push({ net: name, opsPerCall: ops, full, validation, allocation, stateFloats: ev.STATE_SIZE, params: ev.PARAM_COUNT });
  console.log(name + ': ' + ops + ' counted ops/call | full ' + full.nsPerCall + ' ns (' + full.callsPerSec.toLocaleString('en-US') + '/s) | validation ' + validation.nsPerCall + ' ns | hidden allocation ' + allocation.nsPerCall + ' ns');
}

/* evolutionary training cost: one generation of the R1 configuration, both nets, on the food task */
function trainCost(ev, genome, seeds, tries, sd) {
  const t0 = process.hrtime.bigint();
  let episodes = 0;
  for (let t = 0; t < tries; t++) {
    const cand = G.mutate(genome, 8, (9001 + t * 31) >>> 0, sd);
    for (const seed of seeds) { T.runEpisode(ev, cand, { nh: 8 }, { kind: 'food', seed }); episodes++; }
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { generations: 1, tries, seeds: seeds.length, episodes, ms: +ms.toFixed(1), msPerEpisode: +(ms / episodes).toFixed(3), stepsPerEpisode: T.STEPS };
}
const train = {
  B0: trainCost(B0, G.initB0(1000, {}), [1, 2, 3, 4, 5, 6, 7, 8], 30, 0.35),
  B1: trainCost(B1, G.initB1(1000, {}), [1, 2, 3, 4, 5, 6, 7, 8], 30, 0.35)
};
out.training = train;
console.log('training: one generation, 30 tries, 8 seeds — B0 ' + train.B0.ms + ' ms (' + train.B0.msPerEpisode + ' ms/episode), B1 ' + train.B1.ms + ' ms (' + train.B1.msPerEpisode + ' ms/episode)');
console.log('note: the benchmark protocol has not been agreed with Abacus; nothing here is a comparison claim.');

fs.writeFileSync(path.join(__dirname, '..', 'results', 'bench-r1a.json'), JSON.stringify(out, null, 2));
console.log('wrote results/bench-r1a.json');
