const T_GAME = require('./lib.js').GAME;
// Build 63: animals as living numbers. Herds can outgrow their food by up to a quarter and dwindle more slowly than they grew; plant eaters
// are held down by hunters; grazers beyond what the ground feeds strip plants; peoples hunt the herds on their ground.
//  1. With the new model switched off (PlanetSim.OFF.herds, Society.OFF.hunt) the world is exactly build 60's (checked against the stored numbers
//     below, made with build 60 code on the same fixture and years).
//  2. Predators off: in the same world at the same moment, plant eaters rise (the K2 link that did not show at build 56).
//  3. Herds do overshoot their food somewhere (the overgrazing record is not empty).
//  4. Hunting: in the same world at the same moment, the towns' hunt leaves less game on their ground, and the take is counted.
// Checks 2 and 4 are judged as controlled pairs (build 108): one world is grown, then grown one more step twice from the same state, once with
// the effect and once without. Two worlds run side by side for 30 years drift apart in the herds' own boom-and-crash cycle, so an end-state
// difference no longer measures the cause: with predators gone the plant eaters overshoot and crash, and hunting keeps the ground's plants
// greener, which can leave more game standing at the end than on ground nobody hunts. The end-state numbers are still printed beside each pair.
const T = require('./lib.js'), { check, num, done, exactWorld, openFixture, Saves, tier, GAME, S } = T;
const So = require(GAME + '/society.js');
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
/* 1 — exact-world assertion: gated on the qualified runtime (GATE-RUNTIME-001), behavioural checks below are not */
exactWorld('New herds and hunting switched off: exactly the reference world', () => {
  const p = openFixture('mature.s2w.txt').cur; p.sliced = false;
  S.OFF.herds = true; So.OFF.hunt = true; S.Planet.OFF_NEED = true; S.Planet.OFF_SPLIT = true; S.Planet.OFF_TOWNS = true; S.Planet.OFF_SPREAD = true; require(T_GAME + '/diplomacy.js').OFF.all = true; require(T_GAME + '/tellings.js').OFF.all = true; S.Planet.OFF_TONGUE = true; S.Planet.OFF_NAMES = true; require(T_GAME + '/works.js').OFF.shape = true;
  try { p.runYears(10); } finally { S.OFF.herds = false; So.OFF.hunt = false; S.Planet.OFF_NEED = false; S.Planet.OFF_SPLIT = false; S.Planet.OFF_TOWNS = false; S.Planet.OFF_SPREAD = false; require(T_GAME + '/diplomacy.js').OFF.all = false; require(T_GAME + '/tellings.js').OFF.all = false; S.Planet.OFF_TONGUE = false; S.Planet.OFF_NAMES = false; require(T_GAME + '/works.js').OFF.shape = false; }
  const want = '1738def7c7ddf5d5'; /* build 108, fourth re-cut (2026-11-30): the death archive (cc8d275) is a persistent world property and snapshot() copies every non-function own property, so a world where anything has died now hashes differently. This is the world's identity, not a change in what the simulation does: hashing this same world with planet.deadLines deleted reproduces ecec09ef88056d09 bit for bit (tests/cal/fate_hash_cause.js). mature fixture, 10 years off the page. Kept on record: build 60 79b388166c103d91, first re-cut 1fec1fef0e926567 (Build 102 random-stream fix), second re-cut a29061680e772764 (names-off RNG fix), 14ed1ff2ae9673fc (after the deadband came out; left unrecorded then), third re-cut ecec09ef88056d09 (the sea's level now follows the ice every year, and the world carries the panel's sea reading), now 1738def7c7ddf5d5 */
  check('New herds and hunting switched off: exactly the reference world', strip(p) === want, want, strip(p));
});
const grazers = p => { let g = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { n++; for (const a of p.animals) if (a.land && a.diet !== 'carn') g += a.cover[k]; } return g / n; };
const twinned = (p, play) => { const snap = structuredClone(p.snapshot()); return [play(false, S.Planet.restore(structuredClone(snap))), play(true, S.Planet.restore(structuredClone(snap)))]; };
/* 2 and 3 */
{
  const seeds = tier === 'quick' ? [1, 2, 3] : [1, 2, 3, 4, 5], yrs = tier === 'quick' ? 20 : 30, res = [], pair = [];
  let over = 0;
  for (const seed of seeds) {
    const run = off => { const p = openFixture('living.s2w.txt').cur; p.rs = S.seedState((seed * 7919 + 2 * 104729) | 0); p.sliced = false; S.OFF.predators = off; try { p.runYears(yrs); } finally { S.OFF.predators = false; } if (p.aOver) for (const v of p.aOver) if (v > 0) over++; return p; };
    const a = run(false), b = run(true); res.push([grazers(a), grazers(b)]);
    /* the same world at the same moment, one animal step with hunters and one without them */
    const q = openFixture('living.s2w.txt').cur; q.rs = S.seedState((seed * 7919 + 2 * 104729) | 0); q.sliced = false; q.runYears(Math.min(yrs, 20));
    pair.push(twinned(q, (off, w) => { w.sliced = false; S.OFF.predators = off; try { w.growAnimals(false); } finally { S.OFF.predators = false; } return grazers(w); }));
  }
  const up = pair.filter(([a, b]) => b > a).length;
  check(`Predators off: the next year's plant eaters rise in every seed (one step from the same world)`, up === pair.length, `${pair.length} of ${pair.length}`, `${up} of ${pair.length}: ` + pair.map(([a, b]) => `${a.toFixed(3)} → ${b.toFixed(3)} (${b > a ? '+' : ''}${Math.round((100 * (b - a)) / a)}%)`).join(', ') + `; over ${yrs} years side by side: ` + res.map(([a, b]) => `${a.toFixed(3)} → ${b.toFixed(3)}`).join(', '));
  check('Herds outgrow their food somewhere (overgrazing recorded)', over > 0, '> 0 tiles', over);
  num('herds.k2', res);
  num('herds.k2pair', pair);
}
/* 4 */
{
  const p = openFixture('ancient.s2w.txt').cur; p.sliced = false; p.runYears(tier === 'quick' ? 15 : 29);
  const tiles = []; for (let k = 0; k < p.N; k++) if (p.owner && p.owner[k]) tiles.push(k); /* the ground the towns hold now: the same tiles in both twins */
  const game = q => { let g = 0; for (const k of tiles) for (const a of q.animals) if (a.land && !q.settlements.some(st => st.sp === a.id)) g += a.cover[k]; return tiles.length ? g / tiles.length : 0; };
  const run = off => { const q = S.Planet.restore(structuredClone(p.snapshot())); q.sliced = false; So.OFF.hunt = off; try { q.runYears(1); } finally { So.OFF.hunt = false; } return { g: game(q), p: q }; };
  const on = run(false), off = run(true); /* one year, from the same world: hunting on, hunting off */
  check('Hunting thins the herds on towns\' ground', on.g < off.g, `less game with hunting`, `${on.g.toFixed(3)} with hunting, ${off.g.toFixed(3)} without, the same year from the same world (${(off.g - on.g).toFixed(3)} cover per tile taken)`);
  const L = (on.p.ledger && on.p.ledger.e) || [];
  num('herds.game', [on.g, off.g]); num('herds.overhunt', L.filter(e => e.k === 'overhunt').length);
}
done();
