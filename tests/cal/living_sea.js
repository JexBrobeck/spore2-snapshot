// Untracked diagnostic: what the sea, the ice and the plant cover do on the living fixture, year by year.
//   node tests/cal/living_sea.js [years]
const T = require('../lib.js'), { openFixture } = T;
const YEARS = +(process.argv[2] || 30);
const q = openFixture('living.s2w.txt').cur;
q.sliced = false;
console.log('year   sea  read  ocean%    ice%  ice0%   plant%');
for (let y = 0; y < YEARS; y++) {
  q.runYears(1);
  const s = q.stats || {};
  console.log(`${String(q.year).padStart(5)} ${String(q.seaLevelM || 0).padStart(5)} ${String(q.seaReadM === undefined ? (q.seaLevelM || 0) : q.seaReadM).padStart(5)} ${(100 * (q.p.ocean || 0)).toFixed(4)} ${(100 * (q.iceShare || 0)).toFixed(4)} ${(100 * (q.iceShare0 || 0)).toFixed(4)} ${(100 * (s.plantCover || 0)).toFixed(5)}`);
}
