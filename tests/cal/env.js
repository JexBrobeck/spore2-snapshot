// Diagnostic (untracked): Experiment B — reciprocal cross-environment scoring.
// usage: node tests/cal/env.js <treat|sham|noselect> [rounds] [seeds]
const T = require('../lib.js'), { openFixture, S, Saves } = T;
const brainTrial = S.brainTrial;
const DAYS = Array.from({ length: 20 }, (_, i) => 101 + i * 97);
const score = (brain, sp, env) => DAYS.reduce((s, d) => s + brainTrial(brain, sp.nh || 3, sp.diet === 'carn', d, sp.social || 0, env), 0) / DAYS.length;

const make = (snap, offPred, mut) => {
  const p = S.Planet.restore(structuredClone(snap));
  p.sliced = false; p.p.geo = 20; p.p.mutRate = mut;
  if (offPred) p.animals = p.animals.filter(a => a.diet !== 'carn');
  return p;
};

const evolve = (p, rounds) => {
  const env = new Map(), start = new Map();
  for (const sp of p.animals) if (sp.brain && sp.land) { env.set(sp.id, p.homeEnv(sp)); start.set(sp.id, Saves.hash({ x: Array.from(sp.brain) })); }
  for (let i = 0; i < rounds; i++) { p.year++; p.growMinds(); }
  const brains = new Map([...env.keys()].map(id => [id, Float32Array.from(p.animals.find(a => a.id === id).brain)]));
  return { env, start, brains };
};

const one = (seed, rounds, mode) => {
  const o = openFixture('mature.s2w.txt'), p0 = o.cur;
  p0.p.seed = seed; p0.rs = S.seedState((seed * 7919) | 0); p0.sliced = false;
  const snap = structuredClone(p0.snapshot()), mut = mode === 'noselect' ? 0 : 1;
  const PA = make(snap, false, mut), PB = make(snap, mode === 'sham' ? false : true, mut);
  PA.year = p0.year; PB.year = mode === 'shamstream' ? p0.year + 1000 : p0.year;
  const ea = evolve(PA, rounds), eb = evolve(PB, rounds), rows = [];
  for (const id of ea.env.keys()) {
    if (!eb.env.has(id)) continue;
    const sp = PA.animals.find(a => a.id === id), envA = ea.env.get(id), envB = eb.env.get(id);
    if (!envA || !envB) continue;
    const ba = ea.brains.get(id), bb = eb.brains.get(id);
    const aA = score(ba, sp, envA), aB = score(ba, sp, envB), bB = score(bb, sp, envB), bA = score(bb, sp, envA);
    rows.push({ id, name: sp.name, diet: sp.diet, home: ((aA - aB) + (bB - bA)) / 2, aA, aB, bB, bA,
      winsA: aA > bA, winsB: bB > aB, sameStart: ea.start.get(id) === eb.start.get(id) });
  }
  return rows;
};

const mode = process.argv[2] || 'treat', rounds = +(process.argv[3] || 120), seeds = (process.argv[4] || '11,22,33,44,55,66').split(',').map(Number);
let n = 0, pos = 0, sum = 0, both = 0, neither = 0; const perSeed = [];
for (const seed of seeds) {
  const t = Date.now(), rows = one(seed, rounds, mode);
  const mean = rows.reduce((s, x) => s + x.home, 0) / Math.max(1, rows.length);
  perSeed.push(mean); sum += rows.reduce((s, x) => s + x.home, 0); n += rows.length; pos += rows.filter(x => x.home > 0).length;
  both += rows.filter(x => x.winsA && x.winsB).length; neither += rows.filter(x => !x.winsA && !x.winsB).length;
  console.log(`${mode} seed ${seed}: ${((Date.now() - t) / 1000).toFixed(1)}s ${rows.length} spp mean ${mean.toFixed(3)} |`,
    rows.map(x => `${x.name} home ${x.home.toFixed(2)} W ${x.winsA ? 'A' : 'b'}${x.winsB ? 'B' : 'a'}`).join('  '));
}
console.log(`SUMMARY ${mode}: ${n} species-seeds, mean ${(sum / n).toFixed(3)}, species positive ${pos}/${n}, seeds positive ${perSeed.filter(v => v > 0).length}/${seeds.length}, each wins at home ${both}/${n}, neither ${neither}/${n}`);
