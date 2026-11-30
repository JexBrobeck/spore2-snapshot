// Build 108: how often peoples split — the over-production check for the split-clock fix.
// Run the same fixture world, seed and years against two copies of the game (GAME=<dir>) and compare.
//   GAME=/tmp/s2orig node tests/cal/splits.js --fixture=realms --seed=4 --years=60
const path = require('path');
const T = require(path.join(__dirname, '..', 'lib.js'));
const { S, openFixture } = T;
const args = {};
for (const a of process.argv.slice(2)) {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/); if (!m) continue;
  args[m[1]] = m[2] === undefined ? true : (m[2] !== '' && !isNaN(+m[2]) ? +m[2] : m[2]);
}
const fixture = args.fixture || 'realms', years = +args.years || 60, seed = +args.seed || 1, pace = +args.pace || 1;
const fx = openFixture(fixture + '.s2w.txt');
const p = fx.cur;
p.sliced = false;
if (pace > 1) p.p.geo = pace;
const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }));
p.rs = q.rs.slice();
const y0 = p.year, t0 = Date.now();
for (let y = 0; y < years; y++) p.runYears(1);
const born = p.animals.filter(a => a.peopleOf);
console.log(JSON.stringify({
  variant: process.env.VARIANT || '', fixture, seed, pace, years, from: y0, to: p.year,
  splits: p.splits || 0, born: born.length, names: born.map(a => a.name),
  lineages: p.animals.length, towns: (p.settlements || []).length, ms: Date.now() - t0
}));
