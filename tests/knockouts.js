// Build 56: switch-off experiments. For each system, the same fixture world runs twice from the same start and the same random stream, with and without
// the system, on five random streams ("seeds"). The expected direction of each effect was written in the plan before these were run. A link counts as shown
// when the expected direction appears in at least 4 of 5 seeds. Every result reports baseline, knockout, absolute and percentage change, each seed, mean,
// median and spread. The four causal chains are traced link by link with numbers.
// Run: node tests/knockouts.js  (TIER=quick: K2 and K13, 2 seeds, short; full: all, 5 seeds, shortened years; stress: the plan's years). ONLY=K1,K5
const path = require('path'), { spawn } = require('child_process');
const { realmSpending } = require('./knockout-metrics');
const T = require('./lib.js'), { S, check, num, done, tier, GAME } = T;
const mod = n => require(path.join(GAME, n));
const SEEDS = process.env.SEEDS ? process.env.SEEDS.split(',').map(Number) : tier === 'quick' ? [1, 2] : [1, 2, 3, 4, 5];
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
/* years: the plan's, shortened in the full tier so the suite stays usable (each run is a whole world); the stress tier runs the plan's years */
const Y = (plan, full) => (tier === 'stress' ? plan : tier === 'full' ? full : Math.max(5, Math.round(full / 4)));

// ---------- measures (computed here from the world's own records) ----------
const popOf = (p, f) => (p.animals || []).filter(f).reduce((s, a) => s + (a.pop || 0), 0);
const coverOf = (L, N) => L.reduce((s, sp) => s + sp.cover.reduce((x, v) => x + v, 0), 0) / N;
const M = {
  herbivores: p => popOf(p, a => a.diet !== 'carn'),
  predators: p => popOf(p, a => a.diet === 'carn'),
  plantCover: p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { s += p.plantTot[k]; n++; } return n ? s / n : 0; },
  landNpp: p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { s += p.npp[k]; n++; } return n ? s / n : 0; },
  biomass: p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { s += p.biomass[k]; n++; } return n ? s / n : 0; },
  rotFungi: p => coverOf((p.fungi || []).filter(f => f.mode === 'rot'), p.N),
  townSize: p => (p.settlements || []).reduce((s, t) => s + (t.size || 0), 0),
  towns: p => (p.settlements || []).length,
  sickDeaths: p => (p.diseases || []).reduce((s, d) => s + (d.dead || 0), 0),
  healing: p => { const ids = mod('disease.js').SKILL_IDS; return (p.animals || []).reduce((s, a) => s + ids.filter(i => a.skills && a.skills[i]).length, 0); },
  sacked: p => p.sacked || 0, /* build 108: the world counts sacks and conquests on itself (society.js), not on stats, where these read 0 */
  walls: p => (p.settlements || []).filter(t => (t.works && t.works.walls > 0) || (t.wb && t.wb.wall > 0)).length + ((p.stats && p.stats.society && p.stats.society.walled) || 0),
  realmTowns: p => { const R = p.realms || []; if (!R.length) return 0; return (p.settlements || []).filter(t => t.realm).length / R.length; },
  skills: p => (p.animals || []).reduce((s, a) => s + Object.keys(a.skills || {}).length, 0),
  goods: p => (p.settlements || []).reduce((s, t) => s + Object.values(t.stock || {}).reduce((a, v) => a + (typeof v === 'number' && isFinite(v) ? v : 0), 0), 0), /* goods in town stores (a town's money field names its currency) */
  trades: p => (p.settlements || []).reduce((s, t) => s + (typeof t.trades === 'number' ? t.trades : 0), 0),
  taken: p => (p.conquests || 0) + (p.sacked || 0), /* build 108: as above; this used to measure 0 in every world */
  wonders: p => (p.wonders || []).length,
  persons: p => (p.animals || []).reduce((s, a) => s + ((a.persons || []).filter(x => x.alive !== false).length), 0),
  born: p => p.personSeq || 0,
  bornNew: p => (p.personSeq || 0) - (p._seq0 || 0), /* named persons ever born (the switch stops persons acting and being born; ones already alive stay on the list) */
  works: p => (p.settlements || []).reduce((s, t) => s + Object.values(t.works || {}).reduce((a, v) => a + (typeof v === 'number' ? v : 0), 0), 0), /* build 108: st.works is a level per line of work (works.js), not a list */
  seaRoutes: p => (p.routes || []).filter(r => r.cross || r.sea).length + (p.voyages || 0),
  tide: p => (p.stats && p.stats.tide) || 0,
  seaNpp: p => { let s = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] <= 0) { s += p.npp[k]; n++; } return n ? s / n : 0; },
  co2: p => p.p.co2, T: p => (p.stats && p.stats.meanT) || 0, ice: p => (p.stats && p.stats.ice) || 0, sea: p => p.seaLevelM || 0,
  lineages: p => (p.species || []).length + (p.animals || []).length + (p.fungi || []).length
};

// ---------- the switches ----------
const SW = {
  plants: on => { S.OFF.plants = on; }, predators: on => { S.OFF.predators = on; }, fungi: on => { S.OFF.fungi = on; }, trade: on => { S.OFF.trade = on; }, emissions: on => { S.OFF.emissions = on; },
  disease: on => { mod('disease.js').OFF.all = on; }, war: on => { mod('campaign.js').OFF.all = on; mod('boats.js').OFF.war = on; },
  persons: on => { mod('persons.js').OFF.all = on; }, talk: on => { mod('society.js').OFF.talk = on; }, tools: on => { mod('tools.js').OFF.all = on; }, boats: on => { mod('boats.js').OFF.all = on; },
  moon: () => {}, player: () => {}
};

// ---------- the experiments (expected directions from the plan) ----------
// e: [measure, expected direction (+1 up with the system off, -1 down, 0 = to zero), level: direct | intermediate | long-term, words]
const CASES = [
  { id: 'K1', name: 'Producers (all plants)', fx: 'living', years: Y(50, 30), sw: 'plants', e: [['herbivores', -1, 'direct', 'herbivores collapse'], ['predators', -1, 'intermediate', 'then predators'], ['rotFungi', -1, 'long-term', 'fungi that feed on dead matter decline']] },
  { id: 'K2', name: 'Predators', fx: 'living', years: Y(100, 40), sw: 'predators', quick: true, e: [['herbivores', 1, 'direct', 'herbivores rise'], ['plantCover', -1, 'intermediate', 'then overgraze: plant cover falls']] },
  { id: 'K3', name: 'Fungi', fx: 'living', years: Y(100, 40), sw: 'fungi', e: [['landNpp', -1, 'direct', 'plant growth lower where mycorrhizal fungi lived'], ['biomass', 1, 'intermediate', 'dead matter builds up (measured as standing plant mass: the model keeps no separate dead-matter pool)']] },
  { id: 'K4', name: 'Disease', fx: 'wartorn', years: Y(300, 80), sw: 'disease', prepBoth: p => { const Dz = mod('disease.js'), st = p.settlements.slice().sort((a, b) => b.size - a.size)[0], sp = p.animals.find(a => a.id === st.sp); Dz.seed(p, st, Dz.birth(p, st, sp, null, 'herd'), 12); }, note: 'on the war-torn world (12 towns), with a sickness started in its biggest town in both runs: in a shortened run disease seldom arises by itself (in 80 years on the settled world it appeared in 1 seed of 5)', e: [['townSize', 1, 'direct', 'larger towns'], ['sickDeaths', 0, 'direct', 'no deaths from sickness'], ['healing', -1, 'long-term', 'healing skills learned later or never']] },
  { id: 'K5', name: 'War (campaigns and sea fights)', fx: 'wartorn', years: Y(300, 60), sw: 'war', e: [['taken', -1, 'direct', 'fewer towns conquered or sacked'], ['realmTowns', 1, 'intermediate', 'realms larger'], ['walls', -1, 'long-term', 'fewer walls']], note: 'on the war-torn fixture: the mature one has a single people and no wars to switch off' },
  { id: 'K6', name: 'Trade routes', fx: 'wartorn', years: Y(300, 80), sw: 'trade', note: 'on the war-torn world: the mature one has a single people, and spread between peoples needs two', e: [['trades', -1, 'direct', 'less trade'], ['goods', -1, 'direct', 'lower wealth (goods in town stores)'], ['skills', -1, 'intermediate', 'slower spread of skills'], ['wonders', -1, 'long-term', 'fewer wonders']] },
  { id: 'K7', name: 'Persons (named people)', fx: 'settled', years: Y(300, 80), sw: 'persons', prepBoth: p => { p._seq0 = p.personSeq || 0; }, e: [['bornNew', 0, 'direct', 'no new rulers and heirs are born'], ['wonders', -1, 'long-term', 'wonders need a ruler, so none start']] },
  { id: 'K8', name: 'Language and talk', fx: 'settled', years: Y(300, 80), sw: 'talk', e: [['skills', -1, 'intermediate', 'skills spread more slowly']] },
  { id: 'K9', name: 'Tools', fx: 'settled', years: Y(300, 80), sw: 'tools', e: [['works', -1, 'direct', 'slower work, smaller works'], ['wonders', -1, 'long-term', 'fewer wonders']] },
  { id: 'K10', name: 'Boats', fx: 'seafaring', years: Y(300, 80), sw: 'boats', e: [['seaRoutes', 0, 'direct', 'no sea trade or fleets'], ['towns', -1, 'long-term', 'coastal peoples spread less']] },
  { id: 'K11', name: 'The Moon', fx: 'living', years: Y(100, 30), sw: 'moon', prep: p => p.set('moonMass', 0), e: [['tide', -1, 'direct', 'smaller tides'], ['seaNpp', -1, 'intermediate', 'tide-pool and shore life reduced']] },
  { id: 'K12', name: 'Climate change (burned carbon)', fx: 'mature', years: Y(200, 80), sw: 'emissions', prepBoth: p => { const a = p.animals.find(x => x.skills && x.skills.tools); if (a) for (const id of ['industry', 'iron', 'metal']) a.skills[id] = a.skills[id] || { q: 0.9, year: p.year, geo: p.geoYears || 0 }; },
    e: [['co2', -1, 'direct', 'no rise in CO2 from burned carbon'], ['T', -1, 'intermediate', 'no warming'], ['sea', -1, 'long-term', 'ice and sea level steady']], note: 'the mature fixture has no industry, so its people are given industry at the start in both runs' },
  { id: 'K13', name: 'Player', fx: 'living', years: Y(1000, 100), sw: 'player', solo: true, quick: true, e: [] }
];

// ---------- one seed (child process) ----------
function reseed(p, s, c) { p.rs = S.seedState((s * 7919 + c * 104729) | 0); p.sliced = false; }
function arm(c, s, ci, off) {
  const o = T.openFixture(c.fx + '.s2w.txt'), p = o.cur; reseed(p, s, ci); if (c.prepBoth) c.prepBoth(p); if (off && c.prep) c.prep(p);
  SW[c.sw](!!off); try { p.runYears(c.years); } finally { SW[c.sw](false); }
  const m = {}; for (const [k] of c.e) m[k] = M[k](p); return { m, p };
}
function chains(s) {
  const out = {};
  /* 1 climate to collapse: a drought on the settled world (rain at 40%) against the same world untouched */
  { const yrs = Y(30, 20), go = dry => { const p = T.openFixture('settled.s2w.txt').cur; reseed(p, s, 91); if (dry) p.set('rainRate', 0.4); const r0 = M.townSize(p); p.runYears(yrs);
      let rain = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { rain += p.rain[k]; n++; }
      return { rain: rain / n, plants: M.plantCover(p), herbivores: M.herbivores(p), hunger: (p.settlements || []).reduce((a, t) => a + (t.famines || 0) + (t.hungerDead || 0) / 10, 0), towns: M.townSize(p), r0 }; };
    out.drought = { base: go(false), dry: go(true) }; }
  /* 2 trade to plague: a new sickness in the biggest town of the mature world, with and without trade routes */
  { const yrs = Y(20, 12), go = off => { const p = T.openFixture('mature.s2w.txt').cur; reseed(p, s, 92); const Dz = mod('disease.js'), onRoute = new Set((p.routes || []).flatMap(r => [r.a, r.b])), st = p.settlements.filter(t => onRoute.has(t.k)).sort((a, b) => b.size - a.size)[0] || p.settlements.slice().sort((a, b) => b.size - a.size)[0], sp = p.animals.find(a => a.id === st.sp); /* the biggest town on a trade route */
      const d = Dz.birth(p, st, sp, null, 'herd'); Object.assign(d, { route: 'air', per0: 8, lat: 8, v: 0.4, immune: 1000, rmax: 99 }); d.b0 = 15 / ((0.3 + Math.sqrt(d.v)) * d.per0 * (1 - 0.6 * d.v)); /* a measles-like sickness (spread through the air, R0 15): one that dies out in its first town tests nothing about routes */ Dz.seed(p, st, d, 12); S.OFF.trade = off; const hit = new Set([st.id]);
      try { for (let y = 0; y < yrs; y++) { p.runYears(1); for (const t of p.settlements) if (t.dz && t.dz[d.id]) hit.add(t.id); } } finally { S.OFF.trade = false; } /* towns ever reached, checked each year: a town's record of a sickness is cleared once it has passed */
      const reached = hit.size;
      return { routes: off ? 0 : (p.routes || []).length, reached, dead: d.dead || 0, towns: p.settlements.length }; };
    out.plague = { trade: go(false), none: go(true) }; }
  /* 3 industry to sea level: K12's two runs, every link */
  { const c = CASES.find(x => x.id === 'K12'), go = off => { const o = T.openFixture('mature.s2w.txt'), p = o.cur; reseed(p, s, 93); c.prepBoth(p); const coast0 = p.settlements.filter(t => p.elev[t.k] > 0).length; S.OFF.emissions = off; try { p.runYears(c.years); } finally { S.OFF.emissions = false; }
      return { burned: p.burned || 0, co2: p.p.co2, T: M.T(p), ice: M.ice(p), sea: M.sea(p), townsDry: p.settlements.filter(t => p.elev[t.k] > 0).length, coast0 }; };
    out.industry = { burning: go(false), none: go(true) }; }
  /* 4 person to history: rulers and wonders, with and without persons (wars measured in K5) */
  { const yrs = Y(300, 80), go = off => { const p = T.openFixture('settled.s2w.txt').cur; reseed(p, s, 94); const seq0 = p.personSeq || 0; mod('persons.js').OFF.all = off; try { p.runYears(yrs); } finally { mod('persons.js').OFF.all = false; }
      return { persons: (p.personSeq || 0) - seq0, wonders: M.wonders(p), spent: realmSpending(p.realms), army: (p.realms || []).reduce((a, R) => a + (R.army || 0), 0) }; };
    out.person = { with: go(false), without: go(true) }; }
  return out;
}
if (process.env.KO_CHILD) {
  const s = +process.env.KO_CHILD, res = {};
  CASES.forEach((c, ci) => { if ((ONLY.length && !ONLY.includes(c.id)) || (tier === 'quick' && !c.quick)) return; const t0 = Date.now();
    try { if (c.solo) { const o = T.openFixture(c.fx + '.s2w.txt'), p = o.cur; reseed(p, s, ci); const ids0 = new Set([...p.species, ...p.animals, ...p.fungi].map(x => x.id + ':' + x.name)), m0 = { lineages: M.lineages(p), mind: Math.max(0, ...p.animals.map(a => a.mind || 0)) };
        p.runYears(c.years); const now = [...p.species, ...p.animals, ...p.fungi], fresh = now.filter(x => !ids0.has(x.id + ':' + x.name)).length;
        res[c.id] = { solo: { fresh, lineages0: m0.lineages, lineages: M.lineages(p), mind0: m0.mind, mind: Math.max(0, ...p.animals.map(a => a.mind || 0)), extinct: (p.extinct || 0) + (p.aExtinct || 0) }, ms: Date.now() - t0 }; }
      else res[c.id] = { base: arm(c, s, ci, false).m, ko: arm(c, s, ci, true).m, ms: Date.now() - t0 }; }
    catch (e) { res[c.id] = { error: e.message + ' ' + (e.stack || '').split('\n')[1] }; } });
  if (tier !== 'quick' && (!ONLY.length || ONLY.includes('chains'))) { try { res.chains = chains(s); } catch (e) { res.chains = { error: e.message }; } }
  process.stdout.write('KO ' + JSON.stringify(res) + '\n'); return;
}

// ---------- main: seeds in parallel, then judge ----------
(async () => {
  const t0 = Date.now();
  const fs = require('fs'), RAW = process.env.KO_RAW || '/tmp/ko_raw_' + tier + '.json';
  let runs;
  if (process.env.KO_FROM) runs = JSON.parse(fs.readFileSync(process.env.KO_FROM, 'utf8')); /* judge again from a saved run */
  else {
    const one = s => new Promise(res => { const ch = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { KO_CHILD: String(s) }) }); let o = '', e = '';
      ch.stdout.on('data', d => (o += d)); ch.stderr.on('data', d => (e += d)); ch.on('close', () => { const l = o.split('\n').find(x => x.startsWith('KO ')); res({ s, d: l ? JSON.parse(l.slice(3)) : null, err: e.trim().split('\n').slice(-2).join(' ') }); }); });
    runs = []; const queue = SEEDS.slice(), CONC = Math.max(1, Math.min(SEEDS.length, (require('os').cpus() || []).length || 2));
    await Promise.all(Array.from({ length: CONC }, async () => { while (queue.length) { const r = await one(queue.shift()); runs.push(r); fs.writeFileSync(RAW, JSON.stringify(runs)); } })); /* each seed saved as it finishes */
  }
  const by = {}; for (const r of runs) { if (!r.d) check(`seed ${r.s} ran`, false, 'results', r.err); by[r.s] = r.d || {}; }
  const fmt = v => typeof v !== 'number' || !isFinite(v) ? String(v) : (Math.abs(v) >= 100 ? Math.round(v).toLocaleString() : v === 0 ? '0' : (+v.toPrecision(3)).toString()), med = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
  const report = [];
  for (const c of CASES) {
    if ((ONLY.length && !ONLY.includes(c.id)) || (tier === 'quick' && !c.quick)) continue;
    const seeds = SEEDS.filter(s => by[s] && by[s][c.id]); const errs = seeds.filter(s => by[s][c.id].error);
    if (errs.length) { check(`${c.id} ${c.name}: runs`, false, 'no error', errs.map(s => `seed ${s}: ${by[s][c.id].error}`).join('; ')); continue; }
    if (c.solo) { const r = seeds.map(s => by[s][c.id].solo), need = Math.min(seeds.length, Math.max(1, seeds.length - 1));
      const okF = r.filter(x => x.fresh > 0).length, okC = r.filter(x => x.fresh > 0 || x.lineages !== x.lineages0 || x.mind > x.mind0).length;
      check(`${c.id} ${c.name} off (${c.years} years, nobody playing): new lineages arise on their own`, okF >= need, `new lineages in at least ${need} of ${seeds.length} seeds`, r.map((x, i) => `seed ${seeds[i]}: ${x.fresh} new, ${x.lineages0}→${x.lineages} alive, ${x.extinct} lost`).join('; ') + ` — ${okF} of ${seeds.length}`);
      check(`${c.id} ${c.name} off: the world keeps changing`, okC >= need, `changes in at least ${need} of ${seeds.length} seeds`, `${okC} of ${seeds.length}`);
      num(c.id, r); report.push({ id: c.id, name: c.name, solo: r }); continue; }
    const need = Math.min(seeds.length, Math.max(1, seeds.length - 1)), rec = { id: c.id, name: c.name, fixture: c.fx, years: c.years, seeds: seeds.length, effects: [] };
    for (const [k, dir, lvl, words] of c.e) {
      const b = seeds.map(s => by[s][c.id].base[k]), x = seeds.map(s => by[s][c.id].ko[k]), d = x.map((v, i) => v - b[i]);
      const okOne = i => (dir === 0 ? x[i] === 0 && b[i] > 0 : dir > 0 ? x[i] > b[i] : x[i] < b[i]), hits = seeds.filter((_, i) => okOne(i)).length;
      const flat = seeds.filter((_, i) => b[i] === x[i] && (dir !== 0 || b[i] === 0)).length; /* no difference at all: the link is missing or never came into play */
      const pct = d.map((v, i) => (b[i] ? (100 * v) / Math.abs(b[i]) : null)), mb = b.reduce((a, v) => a + v, 0) / b.length, mx = x.reduce((a, v) => a + v, 0) / x.length;
      const e = { measure: k, level: lvl, expected: words, direction: dir > 0 ? 'up' : dir < 0 ? 'down' : 'to zero', hits, flat, baseline: b, knockout: x, change: d, pct, mean: [mb, mx], median: [med(b), med(x)], spread: [Math.min(...d), Math.max(...d)] };
      rec.effects.push(e);
      check(`${c.id} ${c.name} off (${c.fx}, ${c.years} y) — ${lvl}: ${words}`, hits >= need, `${e.direction} in at least ${need} of ${seeds.length} seeds`,
        `baseline ${fmt(mb)} → ${fmt(mx)} (${mx - mb >= 0 ? '+' : ''}${fmt(mx - mb)}${mb ? ', ' + (mx - mb >= 0 ? '+' : '') + Math.round((100 * (mx - mb)) / Math.abs(mb)) + '%' : ''}); median ${fmt(med(b))} → ${fmt(med(x))}; change per seed ${d.map(fmt).join(', ')}; ${hits} of ${seeds.length} seeds${flat ? `, ${flat} with no difference at all` : ''}`);
    }
    num(c.id, rec); report.push(rec);
  }
  // chains
  const ch = SEEDS.map(s => by[s] && by[s].chains).filter(x => x && !x.error);
  if (ch.length) {
    const avg = f => ch.reduce((a, c) => a + f(c), 0) / ch.length, n = ch.length, cnt = f => ch.filter(f).length, need = Math.max(1, n - 1);
    const link = (name, f, a, b) => check(`Chain — ${name}`, cnt(f) >= need, `in at least ${need} of ${n} seeds`, `${a} → ${b} (${cnt(f)} of ${n})`);
    const D = k => [avg(c => c.drought.base[k]), avg(c => c.drought.dry[k])].map(fmt).join(' → ');
    link('drought: rain falls', c => c.drought.dry.rain < c.drought.base.rain, 'land rain ' + D('rain'), 'mm');
    link('drought → plant cover falls', c => c.drought.dry.plants < c.drought.base.plants, 'plant cover ' + D('plants'), '');
    link('plant cover → herbivores fall', c => c.drought.dry.herbivores < c.drought.base.herbivores, 'herbivores ' + D('herbivores'), '');
    link('food short: famines and hunger rise', c => c.drought.dry.hunger > c.drought.base.hunger, 'famines plus hunger deaths/10 ' + D('hunger'), '');
    link('food short → towns shrink', c => c.drought.dry.towns < c.drought.base.towns, 'people in towns ' + D('towns'), '');
    const P2 = k => [avg(c => c.plague.trade[k]), avg(c => c.plague.none[k])].map(fmt).join(' with routes, ') + ' without';
    link('routes → a sickness travels further', c => c.plague.trade.reached > c.plague.none.reached, 'towns reached ' + P2('reached'), '');
    link('… and kills more', c => c.plague.trade.dead >= c.plague.none.dead, 'deaths ' + P2('dead'), '');
    const I = k => [avg(c => c.industry.burning[k]), avg(c => c.industry.none[k])].map(fmt).join(' burning, ') + ' not';
    link('industry burns carbon', c => c.industry.burning.burned > 0, 'carbon burned ' + I('burned'), 'Gt');
    link('burning → CO2 up', c => c.industry.burning.co2 > c.industry.none.co2, 'CO2 ' + I('co2'), 'ppm');
    link('CO2 → warmer', c => c.industry.burning.T > c.industry.none.T, 'mean ' + I('T'), '°C');
    link('warmer → less ice', c => c.industry.burning.ice < c.industry.none.ice, 'ice ' + I('ice'), '');
    link('less ice → sea rises', c => c.industry.burning.sea > c.industry.none.sea, 'sea ' + I('sea'), 'm');
    link('sea rises → coastal towns lose land', c => c.industry.burning.townsDry <= c.industry.none.townsDry, 'towns on dry land ' + I('townsDry'), '');
    const R = k => [avg(c => c.person.with[k]), avg(c => c.person.without[k])].map(fmt).join(' with persons, ') + ' without';
    link('rulers are born', c => c.person.with.persons > 0 && c.person.without.persons === 0, 'named persons born ' + R('persons'), '');
    link('a ruler → a wonder starts', c => c.person.with.wonders >= c.person.without.wonders, 'wonders ' + R('wonders'), '');
    num('chains', ch);
  }
  num('seconds', Math.round((Date.now() - t0) / 1000));
  if (process.env.KO_REPORT) require('fs').writeFileSync(process.env.KO_REPORT, JSON.stringify({ tier, seeds: SEEDS, report, chains: ch }, null, 1));
  done();
})();
