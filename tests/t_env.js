// Build 108 (audit AUD-009, Experiment B): does the environment shape a lineage's brain?
//
// The model's only selection on a brain is in sim.js growMinds: about once in twenty years a lineage's brain is tried against
// brainTrial(..., homeEnv(sp)), with variants from the lineage's own stream, and replaced only by a better-scoring one. This test
// asks whether that produces environmental adaptation, by the reciprocal cross-environment design:
//
//   one snapshot, two matched worlds per seed — the same planet, with hunters left in (A) and hunters removed (B), the model's own
//   switch; the only difference between the pair is that environment. Each world runs ROUNDS rounds of growMinds at geo 20, so every
//   round is a trial and the rest of the world is held still (a fixed environment, as a selection experiment should be).
//   Brains evolved in A and brains evolved in B are then scored on BOTH environments, on days neither selection ever saw.
//   Home advantage = ((A on A's days - A on B's days) + (B on B's days - B on A's days)) / 2 — a difference of differences, so the
//   overall scale of the two environments cancels. Predicted sign, stated before the run: positive if environment shapes brains.
//
// Controls. (1) Matched starts: every species' brain is identical in the two worlds before selection, so any later difference is not
// an accident of the fixture. (2) A sham pair: the same world on both sides, with the same environment. The measure then has to be
// exactly zero — it can only be nonzero when the environments really differ, so it cannot manufacture a result from the arithmetic.
// A no-selection control (growMinds not called) is the same thing with ROUNDS 0 and is not run separately.
//
// Each seed is one independent replicate; the A and B worlds within a seed are a matched comparison, not replicates. The result over
// all seeds is one number, and this file reports it as a number: at 120 rounds the advantage is positive but small next to the spread
// between individual evolved brains (DEV-004 gives the full picture, including a 300-round run where it does not grow).
const T = require('./lib.js'), { check, num, done, openFixture, S, Saves } = T;
const brainTrial = S.brainTrial, DAYS = Array.from({ length: 20 }, (_, i) => 101 + i * 97), ROUNDS = 120;
const SEEDS = [11, 22, 33, 44, 55, 66, 77, 88, 99, 111];
const score = (brain, sp, env) => DAYS.reduce((s, d) => s + brainTrial(brain, sp.nh || 3, sp.diet === 'carn', d, sp.social || 0, env), 0) / DAYS.length;

const make = (snap, offPred) => { /* the hunters removed from the animal list, nothing else touched: no step, no random draw, no brain changes */
  const p = S.Planet.restore(structuredClone(snap));
  p.sliced = false; p.p.geo = 20;
  if (offPred) p.animals = p.animals.filter(a => a.diet !== 'carn');
  return p;
};
const evolve = (p, rounds) => {
  const env = new Map(), start = new Map();
  for (const sp of p.animals) if (sp.brain && sp.land) {
    env.set(sp.id, p.homeEnv(sp));
    start.set(sp.id, Saves.hash({ x: Array.from(sp.brain) }));
  }
  for (let i = 0; i < rounds; i++) { p.year++; p.growMinds(); }
  const brains = new Map([...env.keys()].map(id => [id, Float32Array.from(p.animals.find(a => a.id === id).brain)]));
  return { env, start, brains };
};

const one = (seed, offB, rounds = ROUNDS) => {
  const o = openFixture('mature.s2w.txt'), p0 = o.cur;
  p0.p.seed = seed; p0.rs = S.seedState((seed * 7919) | 0); p0.sliced = false;
  const snap = structuredClone(p0.snapshot()), PA = make(snap, false), PB = make(snap, offB);
  PA.year = PB.year = p0.year;
  const ea = evolve(PA, rounds), eb = evolve(PB, rounds), rows = [];
  for (const id of ea.env.keys()) {
    if (!eb.env.has(id)) continue; /* hunters are gone on B, so a hunter species has no counterpart */
    const sp = PA.animals.find(a => a.id === id), envA = ea.env.get(id), envB = eb.env.get(id);
    if (!envA || !envB) continue;
    const ba = ea.brains.get(id), bb = eb.brains.get(id);
    const aA = score(ba, sp, envA), aB = score(ba, sp, envB), bB = score(bb, sp, envB), bA = score(bb, sp, envA);
    rows.push({ id, name: sp.name, home: ((aA - aB) + (bB - bA)) / 2, sameStart: ea.start.get(id) === eb.start.get(id), envDiffers: envA.key !== envB.key });
  }
  return { rows, snapHash: Saves.hash(snap), envA: [...ea.env.values()][0], envB: [...eb.env.values()][0] };
};

const treat = [], sham = [];
for (const seed of SEEDS) treat.push(one(seed, true));
for (const seed of [11, 22]) sham.push(one(seed, false));

const rows = treat.flatMap(r => r.rows), pos = rows.filter(r => r.home > 0).length;
const mean = rows.reduce((s, r) => s + r.home, 0) / rows.length;
const seedsPos = treat.filter(r => r.rows.reduce((s, x) => s + x.home, 0) / r.rows.length > 0).length;

check('Both worlds begin with the same brains, so the pair is matched', rows.length > 0 && rows.every(r => r.sameStart), 'every matched species starts identical', `${rows.length} species over ${SEEDS.length} seeds`);
check('The two sides really are different environments', rows.every(r => r.envDiffers), "days differ in kind and in the hunters' speed", `${new Set(rows.map(r => r.envDiffers)).size === 1 ? 'all differ' : 'some differ'}`);
check('With one environment on both sides the measure is exactly zero', sham.flatMap(r => r.rows).every(r => Math.abs(r.home) < 1e-12), 'no advantage can be manufactured without a difference', `${sham.flatMap(r => r.rows).length} sham species, largest ${Math.max(...sham.flatMap(r => r.rows).map(r => Math.abs(r.home)))}`);
check('Brains selected in a place do a little better on that place\'s unseen days', mean > 0, 'mean home advantage above zero', `${mean.toFixed(3)} over ${rows.length} species-seeds, ${pos} positive, ${seedsPos}/${SEEDS.length} seeds positive`);
num('mean home advantage', +mean.toFixed(3)); num('species positive', pos); num('species-seeds', rows.length); num('seeds positive', seedsPos);
console.log(`snapshot ${treat[0].snapHash.slice(0, 16)}, ${ROUNDS} rounds at geo 20, seeds ${SEEDS.join(',')}`);
console.log(`treatment env A ${treat[0].envA && treat[0].envA.key} | env B ${treat[0].envB && treat[0].envB.key}`);
for (const [i, r] of treat.entries()) console.log(`  seed ${SEEDS[i]}: ${r.rows.map(x => x.name + ' ' + x.home.toFixed(2)).join('  ')}`);
done();
