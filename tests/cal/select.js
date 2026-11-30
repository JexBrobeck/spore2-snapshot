// Diagnostic (untracked, AUD-013): what the selection mechanism actually does.
//
// Nothing here changes the model. The selection loop is observed by wrapping Planet.growMinds, which calls the
// original and then reads state; no random draw is added, no brain is touched.
//
// usage:
//   node tests/cal/select.js treat  [rounds] [seeds]   -> out/treat_<seed>.json   (both worlds, instrumented)
//   node tests/cal/select.js null   [rounds] [seeds]   -> out/null_<seed>.json    (drift-only null distribution)
//   node tests/cal/select.js dose <rounds> <seeds>     -> out/dose<rounds>_<seed>.json
//   node tests/cal/select.js report
//
// The null: two independent selection trajectories in the SAME evolutionary environment (same world, same selection
// days, different variant stream via the planet's own seed field), scored reciprocally against the two real
// environments. Neither population was selected in the environment it is labeled with, so the spread of
// ((A's brain on A - A's brain on B) + (B's brain on B - B's brain on A))/2 across seeds is a drift floor.
const T = require('../lib.js'), { openFixture, S, Saves } = T;
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const DAYS = Array.from({ length: 20 }, (_, i) => 101 + i * 97);          // the unseen evaluation days of t_env
const EVERY = Array.from({ length: 10 }, (_, i) => 101 + i * 193);        // a lighter set, for per-generation checks
const sc = (b, nh, carn, soc, env, days = DAYS) => days.reduce((s, d) => s + S.brainTrial(b, nh, carn, d, soc, env), 0) / days.length;
const selDay = (id, year) => 7919 * (year + 1) + 31 * id;                // sim.js growMinds (build 108): the day a lineage is tried on
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function make(snap, offPred, streamSeed) {
  const p = S.Planet.restore(structuredClone(snap));
  p.sliced = false; p.p.geo = 20;
  if (streamSeed) p.p.seed = streamSeed; /* same world, same days, a different variant stream: the null's second trajectory */
  if (offPred) p.animals = p.animals.filter(a => a.diet !== 'carn'); /* the treatment of t_env: no step, no draw */
  return p;
}

function prep(seed) {
  const o = openFixture('mature.s2w.txt'), p0 = o.cur;
  p0.p.seed = seed; p0.rs = S.seedState((seed * 7919) | 0); p0.sliced = false;
  const snap = structuredClone(p0.snapshot());
  const PA = make(snap, false), PB = make(snap, true), envs = new Map();
  for (const sp of PA.animals) if (sp.brain && sp.land) {
    const eb = PB.animals.find(a => a.id === sp.id); if (!eb) continue;
    const eA = PA.homeEnv(sp), eB = PB.homeEnv(eb); if (!eA || !eB) continue;
    envs.set(sp.id, { id: sp.id, name: sp.name, nh: sp.nh || 3, carn: sp.diet === 'carn', soc: sp.social || 0, eA, eB });
  }
  return { snap, year: p0.year, envs, snapHash: Saves.hash(snap) };
}

/** Run rounds of growMinds. With inst, record every lineage's trial; every 10th round also score the parent and the
 *  candidate on unseen days in its home environment and in the other one. */
function evolve(p, rounds, envs, inst, world) {
  const log = [], orig = p.growMinds.bind(p);
  let r = -1;
  p.growMinds = function (part, parts) {
    r++;
    if (!inst) return orig(part, parts);
    const before = new Map();
    for (const sp of p.animals) if (sp.brain && envs.has(sp.id)) before.set(sp.id, { b: Float32Array.from(sp.brain), e: p.homeEnv(sp) });
    orig(part, parts);
    for (const [id, o] of before) {
      const sp = p.animals.find(a => a.id === id), m = envs.get(id);
      if (!sp || !sp.brain || !m) continue;
      const e = o.e || (world === 'A' ? m.eA : m.eB), d = selDay(id, p.year), acc = !same(o.b, sp.brain);
      const pd = S.brainTrial(o.b, m.nh, m.carn, d, m.soc, e), cd = S.brainTrial(sp.brain, m.nh, m.carn, d, m.soc, e);
      const pf = S.brainTrial(o.b, m.nh, m.carn, 777, m.soc, e), cf = S.brainTrial(sp.brain, m.nh, m.carn, 777, m.soc, e);
      const home = world === 'A' ? m.eA : m.eB, away = world === 'A' ? m.eB : m.eA;
      const rec = { id, name: m.name, w: world, r, acc, d, pd, cd, pf, cf };
      if (r % 10 === 0) rec.gen = { pH: sc(o.b, m.nh, m.carn, m.soc, home, EVERY), cH: sc(sp.brain, m.nh, m.carn, m.soc, home, EVERY),
        pA: sc(o.b, m.nh, m.carn, m.soc, away, EVERY), cA: sc(sp.brain, m.nh, m.carn, m.soc, away, EVERY) };
      log.push(rec);
    }
  };
  for (let i = 0; i < rounds; i++) { p.year++; p.growMinds(); }
  return log;
}

function rowsOf(PA, PB, envs, keyA) {
  const rows = [];
  for (const [id, m] of envs) {
    const a = PA.animals.find(x => x.id === id), b = PB.animals.find(x => x.id === id);
    if (!a || !b || !a.brain || !b.brain) continue;
    rows.push({ id, name: m.name, nh: m.nh, carn: m.carn, soc: m.soc, eA: m.eA, eB: m.eB,
      [keyA]: Array.from(a.brain), [keyA === 'brainA' ? 'brainB' : 'brain2']: Array.from(b.brain) });
  }
  return rows;
}

function homeOf(r) {
  const aA = sc(r.brainA, r.nh, r.carn, r.soc, r.eA), aB = sc(r.brainA, r.nh, r.carn, r.soc, r.eB);
  const bA = sc(r.brainB, r.nh, r.carn, r.soc, r.eA), bB = sc(r.brainB, r.nh, r.carn, r.soc, r.eB);
  return { aA, aB, bA, bB, x: aA - bA, y: bB - aB, home: ((aA - aB) + (bB - bA)) / 2 };
}

function treat(seed, rounds, tag) {
  const { snap, year, envs, snapHash } = prep(seed);
  const PA = make(snap, false), PB = make(snap, true); PA.year = PB.year = year;
  const sel = [...evolve(PA, rounds, envs, true, 'A'), ...evolve(PB, rounds, envs, true, 'B')];
  const rows = rowsOf(PA, PB, envs, 'brainA');
  fs.writeFileSync(path.join(OUT, `${tag}_${seed}.json`), JSON.stringify({ mode: tag, seed, rounds, snapHash, rows, sel }));
  const hs = rows.map(r => homeOf(r).home);
  console.log(`${tag} seed ${seed}: ${rows.length} spp | ` + rows.map((r, i) => `${r.name} ${hs[i].toFixed(2)}`).join('  ') +
    ` | accepted ${(100 * sel.filter(x => x.acc).length / Math.max(1, sel.length)).toFixed(1)}%`);
}
function nul(seed, rounds) {
  const { snap, year, envs, snapHash } = prep(seed);
  const rows = [];
  for (const [E, off] of [['A', false], ['B', true]]) {
    const p1 = make(snap, off, (seed * 131 + 7) | 0), p2 = make(snap, off, (seed * 131 + 11) | 0); p1.year = p2.year = year;
    evolve(p1, rounds, envs, false); evolve(p2, rounds, envs, false);
    for (const [id, m] of envs) {
      const a = p1.animals.find(x => x.id === id), b = p2.animals.find(x => x.id === id);
      if (!a || !b || !a.brain || !b.brain) continue;
      rows.push({ id, name: m.name, nh: m.nh, carn: m.carn, soc: m.soc, eA: m.eA, eB: m.eB, E, brainA: Array.from(a.brain), brainB: Array.from(b.brain) });
    }
  }
  fs.writeFileSync(path.join(OUT, `null_${seed}.json`), JSON.stringify({ mode: 'null', seed, rounds, snapHash, rows }));
  const hs = rows.map(r => homeOf(r).home);
  console.log(`null seed ${seed}: ${rows.length} pairings | mean ${(hs.reduce((s, v) => s + v, 0) / hs.length).toFixed(3)} | sd ${Math.sqrt(hs.reduce((s, v) => s + (v - hs.reduce((x, y) => x + y, 0) / hs.length) ** 2, 0) / Math.max(1, hs.length - 1)).toFixed(3)}`);
}

// ---------------------------------------------------------------- baseline and regression check
// Committed (unlike the rest of tests/cal): the numbers AUD-013 rests on, so a later change to the selection can be
// compared against build 108 without the brains. `check` reruns one seed and compares.
const BASE = path.join(__dirname, 'select-baseline.json');
const pat = (x, y) => x > 0 ? (y > 0 ? 'both home' : 'A better in both') : (y > 0 ? 'B better in both' : 'neither');
function scored(d) {
  return d.rows.map(r => { const h = homeOf(r); const f = v => +v.toFixed(4); return { name: r.name, aA: f(h.aA), aB: f(h.aB), bA: f(h.bA), bB: f(h.bB), home: f(h.home), x: f(h.x), y: f(h.y), pat: pat(h.x, h.y) }; });
}
function selStats(d) {
  const s = d.sel || [], a = s.filter(x => x.acc); if (!s.length) return null;
  const dobj = x => (x.cd + x.cf) - (x.pd + x.pf), g = a.filter(x => x.gen);
  return { trials: s.length, accepted: a.length, acceptedPct: +(100 * a.length / s.length).toFixed(2), accGain: +mean(a.map(dobj)).toFixed(2),
    accDayGain: +mean(a.map(x => x.cd - x.pd)).toFixed(2), accFixedGain: +mean(a.map(x => x.cf - x.pf)).toFixed(2),
    unseenHome: g.length ? +mean(g.map(x => x.gen.cH - x.gen.pH)).toFixed(2) : null,
    unseenAway: g.length ? +mean(g.map(x => x.gen.cA - x.gen.pA)).toFixed(2) : null };
}
const loadTag = pre => fs.readdirSync(OUT).filter(f => f.startsWith(pre + '_') && f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(OUT, f)))).sort((a, b) => a.seed - b.seed);
function baseline() {
  const B = { build: 108, fixture: 'mature.s2w.txt', geo: 20, scale: 'one variant per lineage per round (geo < 100)',
    days: 'unseen evaluation days 101 + 97i, i = 0..19', every: 'unseen sampled days 101 + 193i, i = 0..9',
    treatment: 'hunters removed from p.animals: no step, no draw, no brain change; every matched species starts with the same brain',
    null: 'two independent trajectories in the SAME environment: same world and selection days, different variant stream from the planet seed field; scored reciprocally against the two real environments',
    units: 'brainTrial points per day (one trial is a sum over 21 episodes); home = ((aA-aB)+(bB-bA))/2 = half the genotype x environment interaction',
    tags: {} };
  for (const tag of ['treat', 'null', 'dose120', 'dose300']) {
    const ds = loadTag(tag), t = {};
    for (const d of ds) t[String(d.seed)] = { rounds: d.rounds, snap: d.snapHash.slice(0, 16), rows: scored(d), sel: selStats(d) };
    B.tags[tag] = t;
  }
  const sm = tag => Object.values(B.tags[tag]).map(e => mean(e.rows.map(r => r.home)));
  B.aggregate = { treat: { seeds: sm('treat'), mean: +mean(sm('treat')).toFixed(4), x: +mean(loadTag('treat').flatMap(scored).map(r => r.x)).toFixed(4), y: +mean(loadTag('treat').flatMap(scored).map(r => r.y)).toFixed(4) },
    null: { seedMeans: sm('null'), mean: +mean(sm('null')).toFixed(4), sd: +sd(sm('null')).toFixed(4) },
    dose120: { seeds: sm('dose120'), mean: +mean(sm('dose120')).toFixed(4) }, dose300: { seeds: sm('dose300'), mean: +mean(sm('dose300')).toFixed(4) } };
  fs.writeFileSync(BASE, JSON.stringify(B, null, 1) + '\n');
  console.log(`baseline written: ${BASE} (${Object.keys(B.tags.treat).length} treat, ${Object.keys(B.tags.null).length} null, ${Object.keys(B.tags.dose120).length}+${Object.keys(B.tags.dose300).length} dose seeds)`);
}
function checkSeed(tag, seed, tol = 0.05) {
  const rounds = tag.startsWith('dose') ? +tag.slice(4) : 120;
  tag === 'null' ? nul(seed, rounds) : treat(seed, rounds, tag);
  const base = JSON.parse(fs.readFileSync(BASE, 'utf8')), want = base.tags[tag] && base.tags[tag][String(seed)];
  if (!want) { console.log(`FAIL ${tag} seed ${seed} — no baseline entry`); process.exitCode = 1; return; }
  const got = JSON.parse(fs.readFileSync(path.join(OUT, `${tag}_${seed}.json`), 'utf8')), now = scored(got);
  let p = 0, f = 0; const ck = (name, a, b, t) => { const ok = Math.abs(a - b) <= t; ok ? p++ : f++; console.log(`${ok ? 'PASS' : 'FAIL'} ${tag} seed ${seed} ${name} — expected ${b}, measured ${a}`); };
  for (const w of want.rows) { const g = now.find(x => x.name === w.name); if (!g) { f++; console.log(`FAIL ${tag} seed ${seed} ${w.name} — missing`); continue; } ck(w.name + ' home', g.home, w.home, tol); }
  const s1 = want.sel, s2 = selStats(got);
  if (s1 && s2) { ck('accepted %', s2.acceptedPct, s1.acceptedPct, 1.5); ck('accepted objective gain', s2.accGain, s1.accGain, tol * 4); ck('unseen home gain', s2.unseenHome, s1.unseenHome, tol * 4); ck('unseen away gain', s2.unseenAway, s1.unseenAway, tol * 4); }
  console.log(`${p} passed, ${f} failed`); process.exitCode = f ? 1 : 0;
}

// ---------------------------------------------------------------- report
function binom2(k, n) {
  const C = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; }, pm = i => C(n, i) * Math.pow(0.5, n), obs = pm(k);
  let p = 0; for (let i = 0; i <= n; i++) if (pm(i) <= obs + 1e-12) p += pm(i); return Math.min(1, p);
}
let rs = 12345; const rnd = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296;
function permP(obs, pool, n, N = 20000) { let c = 0; for (let i = 0; i < N; i++) { let s = 0; for (let j = 0; j < n; j++) s += pool[(rnd() * pool.length) | 0]; if (s / n >= obs) c++; } return (c + 1) / (N + 1); }
const mean = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
const sd = a => Math.sqrt(a.reduce((s, v) => s + (v - mean(a)) ** 2, 0) / Math.max(1, a.length - 1));

function report() {
  const files = fs.readdirSync(OUT).filter(f => f.endsWith('.json')), load = pre => files.filter(f => f.startsWith(pre + '_')).map(f => JSON.parse(fs.readFileSync(path.join(OUT, f)))).sort((a, b) => a.seed - b.seed);
  const treat = load('treat'), d120 = load('dose120'), d300 = load('dose300'), nul = load('null');
  const met = ds => { const out = []; for (const s of ds) for (const r of s.rows) { const h = homeOf(r), x = h.x, y = h.y; out.push({ seed: s.seed, id: r.id, name: r.name, ...h, pat: x > 0 ? (y > 0 ? 'both home' : 'A better in both') : (y > 0 ? 'B better in both' : 'neither') }); } return out; };
  const seedMean = (recs, f = 'home') => [...new Set(recs.map(r => r.seed))].map(s => mean(recs.filter(r => r.seed === s).map(r => r[f])));

  if (treat.length) {
    const m = met(treat), sm = seedMean(m), n = m.length;
    const pats = {}; for (const r of m) pats[r.pat] = (pats[r.pat] || 0) + 1;
    console.log('\n== treatment, ' + treat[0].rounds + ' rounds, seeds ' + treat.map(s => s.seed).join(',') + ' ==');
    console.log(`snapshot ${treat[0].snapHash.slice(0, 16)} | species-seeds ${n} | mean home ${mean(m.map(r => r.home)).toFixed(3)} | species positive ${m.filter(r => r.home > 0).length}/${n}`);
    console.log(`seed means ${sm.map(v => v.toFixed(2)).join(' ')} | mean ${mean(sm).toFixed(3)} | sd ${sd(sm).toFixed(3)} | seeds positive ${sm.filter(v => v > 0).length}/${sm.length} (sign p ${binom2(sm.filter(v => v > 0).length, sm.length).toFixed(3)})`);
    console.log(`mean x (A brain - B brain on A days) ${mean(m.map(r => r.x)).toFixed(2)} | mean y (B brain - A brain on B days) ${mean(m.map(r => r.y)).toFixed(2)} | home = (x+y)/2`);
    console.log('patterns: ' + Object.entries(pats).map(([k, v]) => `${k} ${v}`).join(' | '));
    if (nul.length) {
      const nm = met(nul), np = nm.map(r => r.home), nsm = seedMean(nm);
      console.log(`\n== drift-only null (two trajectories, same environment) ==`);
      console.log(`pairings ${np.length} | mean ${mean(np).toFixed(3)} | species sd ${sd(np).toFixed(3)} | seed means ${nsm.map(v => v.toFixed(2)).join(' ')} | seed sd ${sd(nsm).toFixed(3)} | seed range ${Math.min(...nsm).toFixed(2)}..${Math.max(...nsm).toFixed(2)}`);
      console.log(`observed seed mean ${mean(sm).toFixed(3)} vs null seed sd ${sd(nsm).toFixed(3)}: z ${(mean(sm) / (sd(nsm) / Math.sqrt(sm.length))).toFixed(2)}`);
      console.log(`randomisation p (species-level, ${n} draws from drift pool): ${permP(mean(m.map(r => r.home)), np, n).toFixed(4)}`);
      console.log(`null |home| >= observed mean: ${(np.filter(v => Math.abs(v) >= Math.abs(mean(m.map(r => r.home)))).length / np.length * 100).toFixed(1)}% of pairings`);
    }
    const sel = treat.flatMap(s => s.sel.map(x => ({ ...x, seed: s.seed }))), acc = sel.filter(x => x.acc), rej = sel.filter(x => !x.acc);
    const dobj = x => (x.cd + x.cf) - (x.pd + x.pf);
    console.log(`\n== selection mechanism (both worlds) ==`);
    console.log(`trials ${sel.length} (${new Set(sel.map(x => x.id)).size} lineages x ${treat[0].rounds} rounds x 2 worlds) | accepted ${acc.length} (${(100 * acc.length / sel.length).toFixed(2)}%)`);
    console.log(`objective delta: accepted mean +${mean(acc.map(dobj)).toFixed(2)} (all > 0.3: ${acc.every(x => dobj(x) > 0.3)}) | rejected mean ${mean(rej.map(dobj)).toFixed(2)} (all <= 0.3: ${rej.every(x => dobj(x) <= 0.3)})`);
    console.log(`selection-day improvement on accepted: mean ${mean(acc.map(x => x.cd - x.pd)).toFixed(2)} | fixed-day ${mean(acc.map(x => x.cf - x.pf)).toFixed(2)} | parent objective mean ${mean(sel.map(x => x.pd + x.pf)).toFixed(1)}`);
    for (const w of ['A', 'B']) { const ws = sel.filter(x => x.w === w), wa = ws.filter(x => x.acc); console.log(`world ${w}: ${ws.length} trials, accepted ${(100 * wa.length / ws.length).toFixed(1)}%, accepted objective gain ${mean(wa.map(dobj)).toFixed(1)}, parent objective ${mean(ws.map(x => x.pd + x.pf)).toFixed(1)}`); }
    const gA = acc.filter(x => x.gen), gR = rej.filter(x => x.gen);
    if (gA.length) console.log(`unseen days after an accepted step: home ${mean(gA.map(x => x.gen.cH - x.gen.pH)).toFixed(2)} (better in ${gA.filter(x => x.gen.cH > x.gen.pH).length}/${gA.length}) | away ${mean(gA.map(x => x.gen.cA - x.gen.pA)).toFixed(2)} (better in ${gA.filter(x => x.gen.cA > x.gen.pA).length}/${gA.length})`);
    if (gR.length) console.log(`unseen days after a rejected step: home ${mean(gR.map(x => x.gen.cH - x.gen.pH)).toFixed(2)} | away ${mean(gR.map(x => x.gen.cA - x.gen.pA)).toFixed(2)}`);
    const buckets = [0, 29, 59, 89, 119].filter(b => b < treat[0].rounds).concat([treat[0].rounds - 1]);
    console.log('parent objective by round (population mean, both worlds): ' + buckets.map(b => { const w = sel.filter(x => x.r >= b - 15 && x.r <= b); return `${b}:${mean(w.map(x => x.pd + x.pf)).toFixed(1)}`; }).join(' '));
    console.log('parent unseen home-day score by round: ' + [0, 30, 60, 90, 119].filter(b => b < treat[0].rounds).map(b => { const w = sel.filter(x => x.r === b && x.gen); return `${b}:${w.length ? mean(w.map(x => x.gen.pH)).toFixed(2) : '-'}`; }).join(' '));
    const se = sel.filter(x => x.acc && x.gen);
    console.log('environment keys (A | B): ' + [...new Set(treat[0].rows.map(r => r.name))].map(n => { const r = treat[0].rows.find(x => x.name === n); return `${n} ${r.eA.key} | ${r.eB.key}`; }).join('  '));
    const buckets2 = [0, 30, 60, 90];
    for (const w of ['A', 'B']) {
      const ww = sel.filter(x => x.w === w && x.gen);
      console.log(`world ${w}: unseen score of the brain at the start of the round — ` + buckets2.map(b => `${b} home ${mean(ww.filter(x => x.r === b).map(x => x.gen.pH)).toFixed(1)} away ${mean(ww.filter(x => x.r === b).map(x => x.gen.pA)).toFixed(1)}`).join(' | '));
    }
    const bySeed = [...new Set(se.map(x => x.seed))].map(s => mean(se.filter(x => x.seed === s).map(x => x.gen.cH - x.gen.pH)));
    console.log(`per-seed mean unseen home gain after an accepted step: ${bySeed.map(v => v.toFixed(2)).join(' ')} | mean ${mean(bySeed).toFixed(2)} sd ${sd(bySeed).toFixed(2)} t ${(mean(bySeed) / (sd(bySeed) / Math.sqrt(bySeed.length))).toFixed(2)}`);
    const big = se.filter(x => dobj(x) > 10);
    console.log(`accepted steps with an own-objective gain above 10: ${big.length}/${se.length}; their unseen home gain ${mean(big.map(x => x.gen.cH - x.gen.pH)).toFixed(2)}, away ${mean(big.map(x => x.gen.cA - x.gen.pA)).toFixed(2)}`);
    if (se.length > 2) {
      const a = se.map(x => dobj(x)), b = se.map(x => x.gen.cH - x.gen.pH);
      const ma = mean(a), mb = mean(b), cov = mean(a.map((v, i) => (v - ma) * (b[i] - mb)));
      console.log(`correlation of a step's own-objective gain with its unseen home gain: r ${(cov / (sd(a) * sd(b))).toFixed(2)} over ${se.length} steps`);
    }
  }
  for (const [tag, ds] of [['matched 120 rounds', d120], ['matched 300 rounds', d300]]) {
    if (!ds.length) continue;
    const m = met(ds), sm = seedMean(m), both = m.filter(r => r.pat === 'both home').length;
    console.log(`\n== ${tag}, seeds ${ds.map(s => s.seed).join(',')} == mean home ${mean(m.map(r => r.home)).toFixed(3)} | species positive ${m.filter(r => r.home > 0).length}/${m.length} | seeds positive ${sm.filter(v => v > 0).length}/${sm.length} | each wins at home ${both}/${m.length} (chance ${(m.length * 0.25).toFixed(1)}) | mean x ${mean(m.map(r => r.x)).toFixed(2)} mean y ${mean(m.map(r => r.y)).toFixed(2)}`);
  }
  if (d120.length && d300.length && d120[0].seed !== d300[0].seed) console.log('(dose sets differ; compare only matched seeds)');
}
const mode = process.argv[2] || 'report', rounds = +(process.argv[3] || 120), seeds = (process.argv[4] || '11,22,33,44,55,66,77,88,99,111').split(',').map(Number).filter(Number.isFinite);
if (mode === 'report') report();
else if (mode === 'baseline') baseline();
else if (mode === 'check') checkSeed(process.argv[3], +process.argv[4]);
else for (const seed of seeds) mode === 'null' ? nul(seed, rounds) : mode === 'treat' ? treat(seed, rounds, 'treat') : treat(seed, rounds, 'dose' + rounds);
