const T_GAME = require('./lib.js').GAME;
// Build 63: animals as living numbers. Herds can outgrow their food by up to a quarter and dwindle more slowly than they grew; hunters hold
// plant eaters down far more strongly; grazers beyond what the ground feeds strip plants; peoples hunt the herds on their ground.
//  1. With the new model switched off (PlanetSim.OFF.herds, Society.OFF.hunt) the world is exactly build 60's (checked against the stored numbers
//     below, made with build 60 code on the same fixture and years).
//  2. Predators off: plant eaters rise, in every seed (the K2 link that did not show at build 56).
//  3. Herds do overshoot their food somewhere (the overgrazing record is not empty).
//  4. Hunting: game on towns' ground falls against the same world without hunting, and the towns' hunt is counted.
const T = require('./lib.js'), { check, num, done, openFixture, Saves, tier, GAME, S } = T;
const So = require(GAME + '/society.js');
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
/* 1 */
{
  const p = openFixture('mature.s2w.txt').cur; p.sliced = false;
  S.OFF.herds = true; So.OFF.hunt = true; S.Planet.OFF_NEED = true; S.Planet.OFF_SPLIT = true; S.Planet.OFF_TOWNS = true; S.Planet.OFF_SPREAD = true; require(T_GAME + '/diplomacy.js').OFF.all = true; require(T_GAME + '/tellings.js').OFF.all = true; S.Planet.OFF_TONGUE = true; S.Planet.OFF_NAMES = true; require(T_GAME + '/works.js').OFF.shape = true;
  try { p.runYears(10); } finally { S.OFF.herds = false; So.OFF.hunt = false; S.Planet.OFF_NEED = false; S.Planet.OFF_SPLIT = false; S.Planet.OFF_TOWNS = false; S.Planet.OFF_SPREAD = false; require(T_GAME + '/diplomacy.js').OFF.all = false; require(T_GAME + '/tellings.js').OFF.all = false; S.Planet.OFF_TONGUE = false; S.Planet.OFF_NAMES = false; require(T_GAME + '/works.js').OFF.shape = false; }
  const want = 'ecec09ef88056d09'; /* build 108, third re-cut: the sea's level now follows the ice every year (the 4 m deadband that froze it is gone) and the world carries the panel's sea reading, so any world with a sea hashes differently; mature fixture, 10 years off the page. Kept on record: build 60 79b388166c103d91, first re-cut 1fec1fef0e926567 (Build 102 random-stream fix), second re-cut a29061680e772764 (names-off RNG fix), after the deadband came out 14ed1ff2ae9673fc (left unrecorded then), now ecec09ef88056d09 */
  check('New herds and hunting switched off: exactly the reference world', strip(p) === want, want, strip(p));
}
const grazers = p => { let g = 0, n = 0; for (let k = 0; k < p.N; k++) if (p.elev[k] > 0) { n++; for (const a of p.animals) if (a.land && a.diet !== 'carn') g += a.cover[k]; } return g / n; };
/* 2 and 3 */
{
  const seeds = tier === 'quick' ? [1, 2, 3] : [1, 2, 3, 4, 5], yrs = tier === 'quick' ? 20 : 30, res = [];
  let over = 0;
  for (const seed of seeds) {
    const run = off => { const p = openFixture('living.s2w.txt').cur; p.rs = S.seedState((seed * 7919 + 2 * 104729) | 0); p.sliced = false; S.OFF.predators = off; try { p.runYears(yrs); } finally { S.OFF.predators = false; } if (p.aOver) for (const v of p.aOver) if (v > 0) over++; return grazers(p); };
    const a = run(false), b = run(true); res.push([a, b]);
  }
  const up = res.filter(([a, b]) => b > a).length;
  check(`Predators off: plant eaters rise in every seed (${yrs} years)`, up === res.length, `${res.length} of ${res.length}`, `${up} of ${res.length}: ` + res.map(([a, b]) => `${a.toFixed(3)} → ${b.toFixed(3)} (${b > a ? '+' : ''}${Math.round((100 * (b - a)) / a)}%)`).join(', '));
  check('Herds outgrow their food somewhere (overgrazing recorded)', over > 0, '> 0 tiles', over);
  num('herds.k2', res);
}
/* 4 */
{
  const base = openFixture('ancient.s2w.txt').cur, tiles = []; for (let k = 0; k < base.N; k++) if (base.owner && base.owner[k]) tiles.push(k);
  const run = off => { const p = openFixture('ancient.s2w.txt').cur; p.sliced = false; So.OFF.hunt = off; try { p.runYears(tier === 'quick' ? 15 : 30); } finally { So.OFF.hunt = false; }
    let g = 0; for (const k of tiles) for (const a of p.animals) if (a.land && !p.settlements.some(st => st.sp === a.id)) g += a.cover[k]; return { g: tiles.length ? g / tiles.length : 0, p }; }; /* the same tiles in both runs: the ground the towns held at the start */
  const on = run(false), off = run(true);
  check('Hunting thins the herds on towns\' ground', on.g < off.g, `less game with hunting`, `${on.g.toFixed(3)} with hunting, ${off.g.toFixed(3)} without`);
  const L = (on.p.ledger && on.p.ledger.e) || [];
  num('herds.game', [on.g, off.g]); num('herds.overhunt', L.filter(e => e.k === 'overhunt').length);
}
done();
