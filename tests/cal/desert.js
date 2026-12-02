// untracked diagnostic (build 108): does widening the rain area really leave more desert?
// The check in t_icesea measures desert at year 3, then widens and measures again at year 7, so the world's own
// drift is in the answer. This runs two worlds from the same snapshot: one left alone, one widened.
const LIB = require('../lib.js'), { Planet } = LIB.S;
const desert = p => { let n = 0, t = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { t++; if (p.rain[k] < 250) n++; } return n / t; };
const rainDry = p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0 && p.rain[k] < 400) { s += p.rain[k]; n++; } return n ? s / n : 0; };
const base = new Planet({ seed: 7 });
base.runYears(3);
const snap = structuredClone(base.snapshot());
const d0 = desert(base), r0 = rainDry(base), T0 = base.stats.meanT;
console.log(`year 3: desert ${(d0 * 100).toFixed(1)}% of land, mean rain on dry land ${r0.toFixed(0)} mm, T ${T0.toFixed(2)} °C`);
const RAIN = Object.keys(base.stats).find(k => /rain/i.test(k));
const show = (tag, p) => console.log(`  ${tag.padEnd(22)} desert ${(desert(p) * 100).toFixed(1)}%  dry-land rain ${rainDry(p).toFixed(0)} mm  T ${p.stats.meanT.toFixed(2)}  ${RAIN} ${p.stats[RAIN].toFixed ? p.stats[RAIN].toFixed(0) : p.stats[RAIN]}`);
for (const area of [1, 2.5, 0.4]) {
  const p = Planet.restore(structuredClone(snap));
  p.set('rainArea', area);
  p.runYears(4);
  show('area ' + area, p);
}
// and the same again for longer, in case four years is the problem
for (const area of [1, 2.5]) {
  const p = Planet.restore(structuredClone(snap));
  p.set('rainArea', area);
  p.runYears(12);
  show('12 y, area ' + area, p);
}
