/* measures how many lineages can be lost or gained in a single simulation step,
 * and how many in one 30-step window (the fastest history pace, 30 years a step).
 *   NODE_PATH=... node tests/cal/frame034.js realms.s2w.txt 1200
 * read-only: runs the fixture's planet forward in memory */
const T = require('../lib.js');
const fx = process.argv[2] || 'realms.s2w.txt';
const STEPS = +(process.argv[3] || 1200);
const P = T.openFixture(fx).cur;
const ids = () => ({ a: new Set(P.animals.map(s => s.id)), p: new Set(P.species.map(s => s.id)), f: new Set(P.fungi.map(s => s.id)) });
const all = s => new Set([...s.a, ...s.p, ...s.f].map(k => (typeof k)));
let prev = ids(), steps = 0, done = 0, maxLoss = 0, maxGain = 0, lossHist = {}, gainsHist = {}, per = [], totalLoss = 0, totalGain = 0, years = 0;
const t0 = Date.now();
while (done < STEPS) {
  const y0 = P.year;
  const r = P.step();
  steps++;
  if (r === false) { if (steps > STEPS * 20) break; continue; }
  done++;
  const now = ids();
  let loss = 0, gain = 0;
  for (const k of ['a', 'p', 'f']) {
    for (const id of prev[k]) if (!now[k].has(id)) loss++;
    for (const id of now[k]) if (!prev[k].has(id)) gain++;
  }
  years += P.year - y0;
  per.push({ loss, gain, yrs: P.year - y0 });
  lossHist[loss] = (lossHist[loss] || 0) + 1;
  gainsHist[gain] = (gainsHist[gain] || 0) + 1;
  totalLoss += loss; totalGain += gain;
  if (loss > maxLoss) maxLoss = loss;
  if (gain > maxGain) maxGain = gain;
  prev = now;
}
/* a frame at the fastest pace: up to 30 steps */
let maxLoss30 = 0, maxGain30 = 0;
for (let i = 0; i + 30 <= per.length; i++) {
  let l = 0, g = 0; for (let j = i; j < i + 30; j++) { l += per[i + j - i].loss; g += per[j].gain; }
  if (l > maxLoss30) maxLoss30 = l;
  if (g > maxGain30) maxGain30 = g;
}
let maxLossStepCum = 0, run = 0; // longest consecutive run of steps with any loss
for (const p of per) { run = p.loss ? run + 1 : 0; if (run > maxLossStepCum) maxLossStepCum = run; }
console.log(JSON.stringify({ fixture: fx, steps: done, years, pace: +(years / done).toFixed(3), ms: Date.now() - t0,
  losses: totalLoss, gains: totalGain, maxLossPerStep: maxLoss, maxGainPerStep: maxGain,
  maxLossPer30Steps: maxLoss30, maxGainPer30Steps: maxGain30, longestRunWithLoss: maxLossStepCum,
  lossHist, gainsHist }, null, 1));
