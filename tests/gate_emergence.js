// The emergence gate (civilization leap, after Build 68): many seeds, 300 years each, from the young and the settled fixtures.
// One run per call:  node tests/gate_emergence.js <fixture> <seed> [years] [--dry] [--replay]
//   Reseeds the planet's random stream (the world's shape stays the fixture's), runs headless, and writes tests/results/gate/<fixture>-<seed>[-dry].json
//   with what happened: towns and peoples through time, ledger counts by kind, culture at start and end, how many entries carry causes,
//   and with --replay whether a save taken halfway carries on to exactly the same world.
// Then:  node tests/gate_emergence.js --report   reads every result and prints the gate's checks.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'results', 'gate');
if (process.argv[2] === '--report') return report();
const T = require('./lib.js'), { openFixture, Saves, S } = T;
const [fx, seedS, yrsS] = process.argv.slice(2).filter((a, i, A) => !a.startsWith('--') && A[i - 1] !== '--geo'), seed = +seedS, YRS = +(yrsS || 300);
const dry = process.argv.includes('--dry'), replay = process.argv.includes('--replay'), gi = process.argv.indexOf('--geo'), GEO = gi > 0 ? +process.argv[gi + 1] : 0;
const p = openFixture(fx + '.s2w.txt').cur; p.sliced = false;
/* a different future from the same world: reseed the random stream the way the planet seeds itself */
{ const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed })); p.rs = q.rs.slice ? q.rs.slice() : JSON.parse(JSON.stringify(q.rs)); }
if (dry) p.set('rainRate', 0.4);
if (GEO) p.set('geo', GEO); /* deep time: each year of the run is GEO years of history */
const culture = () => { const sp = p.animals.filter(a => p.settlements.some(s => s.sp === a.id) || (a.skills && a.skills.language));
  const qs = sp.flatMap(a => Object.values(a.skills || {}).map(v => (typeof v.q === 'number' ? v.q : 0)));
  return { peoples: sp.length, skills: sp.reduce((t, a) => t + Object.keys(a.skills || {}).length, 0), maxSkills: Math.max(0, ...sp.map(a => Object.keys(a.skills || {}).length)), meanQ: qs.length ? +(qs.reduce((a, b) => a + b, 0) / qs.length).toFixed(3) : 0 }; };
const n0 = p.ledger ? p.ledger.n : 0, y0 = p.year, c0 = culture(), t0 = Date.now(), series = [];
const sample = () => series.push({ y: p.year, towns: p.settlements.length, people: Math.round(p.settlements.reduce((t, s) => t + (s.size || 0), 0)), peoples: new Set(p.settlements.map(s => s.sp)).size, realms: (p.realms || []).length, animals: p.animals.length, species: (p.species || []).length });
sample();
let half = null;
for (let y = 0; y < YRS; y += 25) {
  p.runYears(Math.min(25, YRS - y)); sample();
  if (replay && !half && p.year - y0 >= YRS / 2) half = JSON.stringify(Saves.toTree(p.snapshot()));
}
const L = (p.ledger ? p.ledger.e : []).filter(e => e.id > n0), kinds = {};
for (const e of L) kinds[e.k] = (kinds[e.k] || 0) + 1;
const caused = L.filter(e => (e.c || []).filter(Boolean).length > 0).length, uncaused = {};
for (const e of L) if (!(e.c || []).filter(Boolean).length) uncaused[e.k] = (uncaused[e.k] || 0) + 1;
const strip = q => { const s = q.snapshot(); delete s.ledger; delete s.stageMs; return Saves.hash({ x: s }); };
const out = { fx, seed, dry, geo: GEO, geoYears: (p.geoYears || 0), years: p.year - y0, seconds: +((Date.now() - t0) / 1000).toFixed(1), series, kinds, entries: L.length, caused, uncaused, c0, c1: culture(),
  bad: T.invariants ? T.invariants(p).length : null, splits: p.splits || 0, wonders: (p.wonders || []).length, extinct: kinds.extinct || 0, hash: strip(p) };
if (replay && half) {
  const q = S.Planet.restore(Saves.fromTree(JSON.parse(half), [])); q.sliced = false;
  q.runYears(p.year - q.year); out.replay = strip(q) === out.hash;
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, `${fx}-${seed}${dry ? '-dry' : ''}${GEO ? '-geo' + GEO : ''}.json`), JSON.stringify(out, null, 1));
console.log(`${fx} seed ${seed}${dry ? ' dry' : ''}: ${out.years} y in ${out.seconds}s; towns ${series[0].towns}→${series[series.length - 1].towns}, peoples ${series[series.length - 1].peoples}, ${L.length} entries (${caused} with causes)${out.replay !== undefined ? ', replay ' + out.replay : ''}`);

function report() {
  const R = fs.readdirSync(OUT).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(OUT, f))));
  const base = R.filter(r => !r.dry && !r.geo), deep = R.filter(r => r.geo), lines = [];
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const say = (ok, name, detail) => lines.push(`${ok === null ? 'NOTE' : ok ? 'PASS' : 'FAIL'} ${name} — ${detail}`);
  for (const fx of [...new Set(base.map(r => r.fx))]) {
    const G = base.filter(r => r.fx === fx), end = r => r.series[r.series.length - 1];
    lines.push(`\n== ${fx}: ${G.length} seeds × ${G[0].years} years ==`);
    for (const r of G) lines.push(`  seed ${r.seed}: towns ${r.series[0].towns}→${end(r).towns} (peak ${Math.max(...r.series.map(s => s.towns))}), peoples ${end(r).peoples}, realms ${end(r).realms}, splits ${r.splits}, skills ${r.c0.skills}→${r.c1.skills} q ${r.c0.meanQ}→${r.c1.meanQ}; ` + Object.entries(r.kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
    const hashes = new Set(G.map(r => r.hash)), towns = G.map(r => end(r).towns);
    say(hashes.size === G.length, 'Seeds differ', `${hashes.size} different worlds from ${G.length} seeds; final towns ${Math.min(...towns)}–${Math.max(...towns)}`);
    const grew = G.filter(r => end(r).towns > r.series[0].towns).length, shrank = G.filter(r => r.kinds.abandoned > 0 || (r.kinds.extinct || 0) > 0 || end(r).towns < Math.max(...r.series.map(s => s.towns)) * 0.8).length;
    say(fx === 'young' ? null : grew > 0 && shrank > 0, 'Failure and success both happen', `${grew} seeds grew in towns; ${shrank} saw towns abandoned, lineages die out or a fall of 20% from their peak`);
    const cum = G.filter(r => r.c1.maxSkills > r.c0.maxSkills || r.c1.meanQ > r.c0.meanQ + 0.01).length;
    say(null, 'Culture in 300 years at the normal pace', `${cum} of ${G.length} seeds end with a people holding more skills, or better ones (skills take centuries to millennia; see deep time)`);
    const ent = G.reduce((t, r) => t + r.entries, 0), cau = G.reduce((t, r) => t + r.caused, 0);
    say(ent === 0 ? null : pct(cau, ent) >= 95, 'Causes recorded', `${cau} of ${ent} ledger entries carry causes (${pct(cau, ent)}%)`);
    const rp = G.filter(r => r.replay !== undefined);
    if (rp.length) say(rp.every(r => r.replay), 'Replay: a save taken halfway carries on exactly', `${rp.filter(r => r.replay).length} of ${rp.length}`);
    const peop = G.filter(r => r.splits > 0 || end(r).peoples > 1).length;
    say(fx === 'young' ? null : peop > 0, 'Peoples differ (more than one people somewhere)', `${peop} of ${G.length} seeds end with several peoples or a split`);
    const D = R.filter(r => r.dry && r.fx === fx);
    for (const d of D) { const b = G.find(r => r.seed === d.seed); if (!b) continue; const pd = end(d).people, pb = end(b).people;
      say(pd < pb || (d.kinds.famine || 0) > (b.kinds.famine || 0), `Pressure matters (seed ${d.seed}, dry world)`, `people ${pb} → ${pd}, famines ${b.kinds.famine || 0} → ${d.kinds.famine || 0}`); }
  }
  if (deep.length) {
    lines.push(`\n== deep time: ${deep.length} runs (each year of the run is ${deep[0].geo} years of history) ==`);
    for (const r of deep) lines.push(`  ${r.fx} seed ${r.seed}: ${r.geoYears} years of history; most skills a people holds ${r.c0.maxSkills}→${r.c1.maxSkills}, skills in all ${r.c0.skills}→${r.c1.skills}, mean quality ${r.c0.meanQ}→${r.c1.meanQ}; learned ${r.kinds.learned || 0}, forgot ${r.kinds.forgot || 0}, spread ${r.kinds.spread || 0}`);
    const cum = deep.filter(r => r.c1.maxSkills > r.c0.maxSkills).length;
    say(cum >= 0.75 * deep.length, 'Culture accumulates over deep time', `${cum} of ${deep.length} runs end with a people holding more skills than any held at the start`);
  }
  console.log(lines.join('\n'));
  fs.writeFileSync(path.join(OUT, 'REPORT.txt'), lines.join('\n') + '\n');
}
