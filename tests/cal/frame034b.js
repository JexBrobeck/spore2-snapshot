/* deaths per simulation step and per year, from the game's own extinction counters.
 *   NODE_PATH=... node tests/cal/frame034b.js frozen.s2w.txt 200 */
const T = require('../lib.js');
const fx = process.argv[2] || 'frozen.s2w.txt';
const YEARS = +(process.argv[3] || 200);
const P = T.openFixture(fx).cur;
const D = () => (P.extinct || 0) + (P.fExtinct || 0) + (P.aExtinct || 0);
let prev = D(), steps = 0, stepMax = 0, yearMax = 0, yAcc = 0, ySteps = 0, perYear = [], stepHist = {}, years = 0;
const t0 = Date.now();
while (years < YEARS) {
  const y0 = P.year;
  const r = P.step();
  steps++;
  const now = D();
  const d = now - prev; prev = now;
  yAcc += d; ySteps++;
  stepHist[d] = (stepHist[d] || 0) + 1;
  if (d > stepMax) stepMax = d;
  if (r !== false && P.year !== y0) { years++; perYear.push(yAcc); if (yAcc > yearMax) yearMax = yAcc; yAcc = 0; ySteps = 0; }
  if (steps > 5e6) break;
}
const yearHist = {}; for (const v of perYear) yearHist[v] = (yearHist[v] || 0) + 1;
console.log(JSON.stringify({ fixture: fx, years, steps, deaths: perYear.reduce((a, b) => a + b, 0), ms: Date.now() - t0,
  maxDeathsPerStep: stepMax, maxDeathsPerYear: yearMax, yearHist, stepHist }, null, 1));
