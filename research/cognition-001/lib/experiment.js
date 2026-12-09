/* COGNITION-001 — B0 against B1, intact and damaged, on three bounded tasks.
 *
 * Training (evolution) uses one seed set. Evaluation uses a different, held-out seed set. Both are
 * recorded. Lesion studies use the trained genome only: no weight is changed to make a lesion.
 *
 * Run: node research/cognition-001/lib/experiment.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const B0 = require('./brain-b0');
const B1 = require('./brain-b1');
const G = require('./genome');
const I = require('./integrity');
const T = require('./tasks');
const { BRAINRUN_SHA256 } = require('./oracle');

const TRAIN_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const HELD_SEEDS = [101, 102, 103, 104, 105, 106, 107, 108];
const GENS = 12, TRIES = 30, SD = 0.35;
const NH = 8;

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) * (v - m)))); };

function evalSeeds(ev, genome, mask, kind, seeds) {
  const scores = seeds.map(seed => T.runEpisode(ev, genome, { nh: NH, mask }, { kind, seed }).score);
  return { mean: mean(scores), sd: sd(scores), scores };
}

/** Hill-climb in the manner of the product's evolve step: mutate, keep a strictly better brain. */
function evolve(ev, kind, seed) {
  const r = G.rng(seed);
  let best = ev === B1 ? G.initB1(seed, {}) : G.initB0(seed, {});
  let bestScore = evalSeeds(ev, best, null, kind, TRAIN_SEEDS).mean;
  const start = bestScore;
  let accepted = 0;
  for (let g = 0; g < GENS; g++) {
    for (let t = 0; t < TRIES; t++) {
      const cand = G.mutate(best, NH, (seed * 7919 + g * 104729 + t * 31) >>> 0, SD);
      const s = evalSeeds(ev, cand, null, kind, TRAIN_SEEDS).mean;
      if (s > bestScore) { best = cand; bestScore = s; accepted++; }
    }
  }
  return { genome: best, start, trainMean: bestScore, accepted, r };
}

function timed(ev, genome, n) {
  const inp = new Float64Array(14); inp.fill(0.3); inp[7] = 1;
  let s = ev.freshState();
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < n; i++) { const o = ev.evaluate(genome, s, inp, { nh: NH }); s = o.state; }
  const ns = Number(process.hrtime.bigint() - t0);
  return { calls: n, nsPerCall: ns / n, callsPerSec: n / (ns / 1e9) };
}

const out = {
  meta: {
    run: new Date().toISOString(),
    parent: '4dc39a828d4179ed114985a6391d5a3d6cd37180',
    brainRunSha256: BRAINRUN_SHA256,
    dims: { NI: 14, NH: 8, NO: 2, NW: 138, NW1: 202 },
    trainSeeds: TRAIN_SEEDS, heldSeeds: HELD_SEEDS, gens: GENS, tries: TRIES, sd: SD,
    tasks: 'food (score = eaten, max 160 steps), danger (score = share of 160 steps survived), memory (food in sight 4 of every 24 steps; score = eaten)'
  },
  cells: [], lesions: [], performance: {}, params: {}, notes: []
};

out.params = {
  B0: { params: B0.PARAM_COUNT, stateFloats: B0.STATE_SIZE, opsPerCall: B0.evaluate(G.initB0(1, {}), B0.freshState(), (() => { const v = new Float64Array(14); v[7] = 1; return v; })(), { nh: NH }).ops },
  B1: { params: B1.PARAM_COUNT, stateFloats: B1.STATE_SIZE, opsPerCall: B1.evaluate(G.initB1(1, {}), B1.freshState(), (() => { const v = new Float64Array(14); v[7] = 1; return v; })(), { nh: NH }).ops }
};

const EVS = { B0, B1 };
for (const [name, ev] of Object.entries(EVS)) {
  for (const kind of ['food', 'danger', 'memory']) {
    const evo = evolve(ev, kind, 1000); /* the same seed for both: B1 starts from B0's inherited block, so only the recurrence differs */
    const train = evalSeeds(ev, evo.genome, null, kind, TRAIN_SEEDS);
    const held = evalSeeds(ev, evo.genome, null, kind, HELD_SEEDS);
    const startGenome = name === 'B1' ? G.initB1(1000, {}) : G.initB0(1000, {});
    const startHeld = evalSeeds(ev, startGenome, null, kind, HELD_SEEDS);
    out.cells.push({ net: name, task: kind, startHeldMean: startHeld.mean, trainMean: train.mean, trainSd: train.sd, heldMean: held.mean, heldSd: held.sd, accepted: evo.accepted, heldScores: held.scores });
    console.log(name + ' ' + kind + ': held-out start ' + startHeld.mean.toFixed(3) + ' -> trained ' + held.mean.toFixed(3) + ' (train ' + train.mean.toFixed(3) + ', accepted ' + evo.accepted + ')');
    /* lesions on the trained genome, held-out seeds, no weight changed */
    for (const [label, lesions] of [['intact', []], ['node0 off', [0]], ['node1 off', [1]], ['node2 off', [2]], ['node3 off', [3]], ['node4 off', [4]], ['node5 off', [5]], ['node6 off', [6]], ['node7 off', [7]], ['node0+5 off', [0, 5]]]) {
      const mask = lesions.length ? I.fromLesions(lesions) : I.intact();
      const r = evalSeeds(ev, evo.genome, mask, kind, HELD_SEEDS);
      out.lesions.push({ net: name, task: kind, lesion: label, mean: r.mean, sd: r.sd, scores: r.scores });
    }
    out.performance[name] = timed(ev, evo.genome, 50000);
  }
}

/* paired comparison on held-out seeds */
out.paired = [];
for (const kind of ['food', 'danger', 'memory']) {
  const a = out.cells.find(c => c.net === 'B0' && c.task === kind);
  const b = out.cells.find(c => c.net === 'B1' && c.task === kind);
  const d = b.heldScores.map((v, i) => v - a.heldScores[i]);
  out.paired.push({ task: kind, b0: a.heldMean, b1: b.heldMean, diffMean: mean(d), diffSd: sd(d), b1Wins: d.filter(x => x > 0).length, tied: d.filter(x => x === 0).length, b0Wins: d.filter(x => x < 0).length, startB0: a.startHeldMean, startB1: b.startHeldMean });
  console.log('paired ' + kind + ': B0 ' + a.heldMean.toFixed(3) + ' vs B1 ' + b.heldMean.toFixed(3) + ', diff ' + mean(d).toFixed(3) + ' ± ' + sd(d).toFixed(3) + ', B1 wins ' + d.filter(x => x > 0).length + '/' + d.length);
}

const perfLine = n => n + ': ' + out.performance[n].nsPerCall.toFixed(1) + ' ns/call, ' + Math.round(out.performance[n].callsPerSec).toLocaleString('en-US') + ' calls/s';
console.log('\nperformance  ' + perfLine('B0') + ' | ' + perfLine('B1'));
console.log('params      B0 ' + out.params.B0.params + ' params, state ' + out.params.B0.stateFloats + ' floats, ' + out.params.B0.opsPerCall + ' ops/call');
console.log('            B1 ' + out.params.B1.params + ' params, state ' + out.params.B1.stateFloats + ' floats, ' + out.params.B1.opsPerCall + ' ops/call');

console.log('\nlesions (held-out means)');
for (const cell of out.cells) {
  const rows = out.lesions.filter(l => l.net === cell.net && l.task === cell.task);
  console.log('  ' + cell.net + ' ' + cell.task + ': ' + rows.map(r => r.lesion + ' ' + r.mean.toFixed(2)).join(' | '));
}

const dir = path.join(__dirname, '..', 'results');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, process.env.COG_OUT || 'experiment-results.json'); /* R1a writes its own file; the R1 file stays untouched */
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log('\nwrote ' + path.relative(process.cwd(), file));
