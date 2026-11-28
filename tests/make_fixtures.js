// Build 54: grows the fixture planets headless (Node), from fixed seeds. Step 1 of 2.
//   node tests/make_fixtures.js [name ...]      → /tmp/fxplanets/<name>.json.gz (a planet snapshot in the save tree format)
// Step 2 (tests/wrap_fixtures.js, in the page) puts each planet into a whole game and writes tests/fixtures/<name>.s2w.
// Worlds that need peoples are given one: the most capable land animal gets a large brain and the first skills (tools, shelter, fire, language,
// cooking, clothing, pottery, farming, herding), then the world runs on its own until what the fixture is for has happened. Natural growth to towns
// takes thousands of years (no towns by year 560 on seed 4242), far too slow to remake fixtures; everything after the seeding is the game's own.
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const dir = path.resolve(__dirname, '..');
const S = require(dir + '/sim.js'), Saves = require(dir + '/saves.js');
const P = S.Planet;
P.OFF_SUCCESSION = true; /* build 64b: the recipes were written for worlds that start with all their founders; keep them reproducible */
const OUT = process.env.OUT || '/tmp/fxplanets';
fs.mkdirSync(OUT, { recursive: true });
const FIRST = ['tools', 'shelter', 'fire', 'language', 'cooking', 'clothing', 'pottery', 'farming', 'herding'];
function seedPeople(p, n) {
  const tr = a => S.animalTraits(a.L, a.diet === 'carn' ? 'carn' : a.diet || 'herb');
  const land = p.animals.filter(a => a.land).map(a => ({ a, t: tr(a) })).sort((x, y) => y.t.grasp + y.t.wits - (x.t.grasp + x.t.wits) || x.a.id - y.a.id);
  const got = [];
  for (const { a } of land.slice(0, n)) { a.wits = Math.max(a.wits || 0, 1.3); a.skills = a.skills || {}; for (const id of FIRST) a.skills[id] = { q: 0.8, year: p.year, geo: p.geoYears || 0 }; got.push(a.name); }
  return got;
}
const firstTown = p => { const L = (p.ledger && p.ledger.e) || []; const f = L.find(e => e.k === 'founded'); const b = (p.settlements || []).reduce((m, st) => Math.min(m, st.born), Infinity); return f ? Math.min(f.y, b) : isFinite(b) ? b : null; };
const towns = p => (p.settlements || []).length, realms = p => (p.realms || []).length, wars = p => (p.wars || []).length, boats = p => p.animals.some(a => a.boat); /* a people with boats (on seed 4242 no crossing and no redesign happened within 500 years: designs change only when crossings are wanted) */
const RECIPES = {
  young: { seed: 1101, years: 5 },
  living: { seed: 1102, years: 300 },
  settled: { seed: 4242, years: 40, people: 1, until: p => towns(p) >= 3, max: 80 },
  mature: { seed: 4242, years: 40, people: 1, until: p => realms(p) >= 2 && (p.routes || []).length > 0, max: 300 },
  wartorn: { seed: 5151, years: 40, people: 2, until: p => wars(p) >= 1, max: 500 },
  seafaring: { seed: 5151, years: 40, people: 1, until: p => boats(p) && towns(p) >= 4, max: 400 },
  /* build 61: late history, so the things the earlier fixtures stop short of (towns taken, wonders, long-lived realms) can be tested */
  /* realms: a fixed 1,500 years after two peoples are seeded. Grown at build 61 hoping for towns taken and a wonder too; in 1,500 years neither happened
     (8 realms and 4 wars did): the knockout finding that conquests and wonders are not in play, confirmed over a long span. Builds 65 and 69 aim at it. */
  realms: { seed: 5151, years: 40, people: 2, until: () => false, max: 1500, fixed: true },
  ancient: { seed: 4242, years: 40, people: 1, until: p => towns(p) >= 6 && firstTown(p) !== null && p.year - firstTown(p) >= 400, max: 1500 },
  frozen: { seed: 1107, years: 120, p: { co2: 60, solar: 1290 } },
  hothouse: { seed: 1108, years: 120, p: { co2: 3000, ch4: 3 } }
};
function grow(name) {
  const r = RECIPES[name], t0 = Date.now();
  const p = new P(Object.assign({}, S.DEFAULTS, { seed: r.seed }, r.p || {}));
  p.runYears(1); p.runYears(r.years);
  let note = '', extra = 0;
  if (r.people) { note = 'seeded people: ' + seedPeople(p, r.people).join(', ');
    while (!r.until(p) && extra < r.max) { p.runYears(1); extra++; } }
  /* end on an ordinary mid-year step, so the fixture also carries waiting year work */
  p.sliced = true; for (let i = 0; i < 20; i++) p.step();
  const ok = !r.until || r.fixed || r.until(p);
  const snap = p.snapshot(), text = JSON.stringify(Saves.toTree(snap));
  fs.writeFileSync(path.join(OUT, name + '.json.gz'), zlib.gzipSync(text));
  const info = { name, seed: r.seed, year: p.year, step: p.step_, ok, note, extra, towns: towns(p), realms: realms(p), wars: wars(p), animals: p.animals.length, species: p.species.length, Tmean: +(p.stats && p.stats.T || 0).toFixed(1), ice: +(p.stats && p.stats.ice || 0).toFixed(2), seconds: Math.round((Date.now() - t0) / 1000) };
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(info));
  info.conquests = p.conquests || 0; info.sacked = p.sacked || 0; info.wonders = (p.wonders || []).length; info.ledger = p.ledger ? p.ledger.e.length : 0;
  console.log(JSON.stringify(info));
  return info;
}
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RECIPES);
for (const n of names) grow(n);
