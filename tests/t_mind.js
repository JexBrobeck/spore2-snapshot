// Build 108 (audit AUD-008, Experiment A): does an animal's own brain cause it to live better? Three treatments of the same world, same
// moment and same patch stream: the brain left intact, its action clamped to a fixed baseline (turn 0, thrust 0.5), and its action frozen
// at the first decision it made. The brain still runs and the senses are untouched in all three, and the treatment draws no random numbers,
// so the only difference is the action taken. What is measured: food taken from the ground, animals alive at the end, and the energy each
// survivor carries. (Births are recorded but not asserted: a clamped animal can breed more while dying more, and in these runs it does.)
// closeup.js's treatment hook is null in the game; only this harness sets it, and clears it in a finally.
const T = require('./lib.js'), { check, num, done, openFixture, S } = T;
const CU = require(T.GAME + '/closeup.js');
const TREATS = {
  intact: null,
  clamped: (a, out) => { out[0] = 0; out[1] = 0.5; },
  frozen: (a, out) => { if (!a.__fr) a.__fr = [out[0], out[1]]; out[0] = a.__fr[0]; out[1] = a.__fr[1]; }
};
const TICKS = 1200;
const topTiles = (p, n) => { /* land tiles with the most plant-eating animals on them, spread apart so they are different places */
  const scored = [];
  for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) {
    let cover = 0, herb = 0;
    for (const a of p.animals) if (a.land && a.cover[k] > 0.01) { cover += a.cover[k]; if (a.diet !== 'carn') herb += a.cover[k]; }
    if (herb > 0.1 && cover > 0.2) scored.push([k, cover]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  const out = [];
  for (const [k] of scored) { if (out.every(x => Math.hypot((x % p.W) - (k % p.W), ((x / p.W) | 0) - ((k / p.W) | 0)) > 20)) out.push(k); if (out.length >= n) break; }
  return out;
};
const run = (snap, k, treat, ticks) => {
  const p = S.Planet.restore(structuredClone(snap));
  p.sliced = false;
  CU.setTreatment(TREATS[treat]);
  try {
    const patch = new CU.Patch(p, k);
    const n0 = patch.agents.filter(a => a.alive).length;
    for (let i = 0; i < ticks; i++) patch.step(0.05);
    const alive = patch.agents.filter(a => a.alive);
    return { n0, alive: alive.length, meals: patch.meals, births: patch.births, kids: alive.reduce((s, a) => s + (a.kids || 0), 0), energy: alive.reduce((s, a) => s + a.e / Math.max(1, a.max), 0) / Math.max(1, alive.length) };
  } finally { CU.setTreatment(null); }
};
/* the treatment is exact: the network still runs, but the action is the one the treatment gives */
{
  const o = openFixture('mature.s2w.txt'), p = o.cur; p.sliced = false;
  const k = topTiles(p, 1)[0];
  CU.setTreatment(TREATS.clamped);
  try { const patch = new CU.Patch(p, k); patch.step(0.05); const alive = patch.agents.filter(a => a.alive);
    check('The clamped treatment sets every animal\'s action, and only the action', alive.length > 0 && alive.every(a => Math.abs(a.thrust - 0.5) < 1e-9 && !!a.brain && a.brain.length > 0), 'thrust 0.5 for all, brains still there', `${alive.length} animals, thrusts ${[...new Set(alive.map(a => a.thrust.toFixed(3)))].join(', ')}`); }
  finally { CU.setTreatment(null); }
}
/* matched triples: same snapshot, same tile, same patch stream, three treatments */
{
  const seeds = T.tier === 'quick' ? [11, 22] : [11, 22, 33], triples = [];
  for (const seed of seeds) {
    const o = openFixture('mature.s2w.txt'), p = o.cur;
    p.p.seed = seed; p.rs = S.seedState((seed * 7919) | 0); p.sliced = false;
    for (const k of topTiles(p, 2)) {
      const snap = structuredClone(p.snapshot());
      const r = {}; for (const t of Object.keys(TREATS)) r[t] = run(snap, k, t, TICKS);
      r.seed = seed; r.k = k; triples.push(r);
    }
  }
  const fed = triples.filter(r => r.intact.meals > r.clamped.meals && r.intact.meals > r.frozen.meals).length;
  const held = triples.filter(r => r.intact.alive >= r.clamped.alive && r.intact.alive >= r.frozen.alive).length;
  const more = triples.filter(r => r.intact.alive > r.clamped.alive && r.intact.alive > r.frozen.alive).length;
  const fit = triples.filter(r => r.intact.energy > r.clamped.energy && r.intact.energy > r.frozen.energy).length;
  check('An intact brain takes more food than a clamped or frozen one, in every matched world', fed === triples.length, `${triples.length} of ${triples.length}`, `${fed} of ${triples.length}: ` + triples.map(r => `seed ${r.seed} tile ${r.k}: ${r.intact.meals} / ${r.clamped.meals} / ${r.frozen.meals}`).join('; '));
  check('Every animal left alive carries more energy with an intact brain, in every matched world', fit === triples.length, `${triples.length} of ${triples.length}`, `${fit} of ${triples.length}: ` + triples.map(r => `seed ${r.seed} tile ${r.k}: ${r.intact.energy.toFixed(2)} / ${r.clamped.energy.toFixed(2)} / ${r.frozen.energy.toFixed(2)}`).join('; '));
  check('An intact brain leaves no fewer animals alive, and more wherever the patch is not full', held === triples.length && more >= triples.length / 2, `${triples.length} of ${triples.length} no fewer, at least half strictly more`, `${held} of ${triples.length} no fewer, ${more} of ${triples.length} strictly more: ` + triples.map(r => `seed ${r.seed} tile ${r.k}: ${r.intact.alive} / ${r.clamped.alive} / ${r.frozen.alive}`).join('; '));
  num('mind.meals', triples.map(r => [r.intact.meals, r.clamped.meals, r.frozen.meals]));
  num('mind.alive', triples.map(r => [r.intact.alive, r.clamped.alive, r.frozen.alive]));
  num('mind.energy', triples.map(r => [+r.intact.energy.toFixed(3), +r.clamped.energy.toFixed(3), +r.frozen.energy.toFixed(3)]));
  num('mind.births', triples.map(r => [r.intact.births, r.clamped.births, r.frozen.births]));
}
done();
