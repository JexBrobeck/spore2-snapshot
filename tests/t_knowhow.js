const T_GAME = require('./lib.js').GAME;
// Build 64: know-how found by need. Checks:
//  1. With every leap switch off (herds, hunting, need, splitting) the world is exactly build 60's (stored numbers: mature fixture, 10 years).
//  2. Orders differ: from the settled fixture at 100 years a step, three seeds learn their new skills in different orders.
//  3. Nothing fills up: after 3,000 years some skill within reach is still unlearned.
//  4. Cumulative: a craft learned crude improves with use, faster with teaching than for a people working it out alone (OFF_TEACH).
const T = require('./lib.js'), { check, num, done, exactWorld, openFixture, Saves, GAME, S } = T;
const So = require(GAME + '/society.js'), Lg = require(GAME + '/ledger.js'), C = require(GAME + '/culture.js');
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
exactWorld('Every leap switch off: exactly the reference world', () => {
  const p = openFixture('mature.s2w.txt').cur; p.sliced = false;
  S.OFF.herds = true; So.OFF.hunt = true; S.Planet.OFF_NEED = true; S.Planet.OFF_SPLIT = true; S.Planet.OFF_TOWNS = true; S.Planet.OFF_SPREAD = true; require(T_GAME + '/diplomacy.js').OFF.all = true; require(T_GAME + '/tellings.js').OFF.all = true; S.Planet.OFF_TONGUE = true; S.Planet.OFF_NAMES = true; require(T_GAME + '/works.js').OFF.shape = true;
  try { p.runYears(10); } finally { S.OFF.herds = false; So.OFF.hunt = false; S.Planet.OFF_NEED = false; S.Planet.OFF_SPLIT = false; S.Planet.OFF_TOWNS = false; S.Planet.OFF_SPREAD = false; require(T_GAME + '/diplomacy.js').OFF.all = false; require(T_GAME + '/tellings.js').OFF.all = false; S.Planet.OFF_TONGUE = false; S.Planet.OFF_NAMES = false; require(T_GAME + '/works.js').OFF.shape = false; }
  /* build 108: this reference has been re-cut several times since build 60; every earlier value and its reason is in the comment below. The build 60 value, kept on record, was 79b388166c103d91. */
  const expected = '1738def7c7ddf5d5', measured = strip(p);
  check('Every leap switch off: exactly the reference world', measured === expected, expected, measured) /* build 108, fourth re-cut (2026-11-30): the death archive (cc8d275) is a persistent world property and snapshot() copies every non-function own property, so a world where anything has died now hashes differently. This is the world's identity, not a change in what the simulation does: hashing this same world with planet.deadLines deleted reproduces ecec09ef88056d09 bit for bit (tests/cal/fate_hash_cause.js). Kept on record: build 60 79b388166c103d91, first re-cut 1fec1fef0e926567 (Build 102 random-stream fix), second re-cut a29061680e772764 (names-off RNG fix), 14ed1ff2ae9673fc (after the deadband came out; left unrecorded then), third re-cut ecec09ef88056d09 (the sea's level now follows the ice every year, and the world carries the panel's sea reading), now 1738def7c7ddf5d5 */;
});
const orders = [], left = [];
for (const seed of [1, 2, 3]) {
  const p = openFixture('settled.s2w.txt').cur; p.rs = S.seedState((seed * 7919 + 5 * 104729) | 0); p.sliced = false; p.p.geo = 100;
  const n0 = p.ledger ? p.ledger.n : 0; p.runYears(30);
  orders.push(Lg.entries(p).filter(e => e.id > n0 && e.k === 'learned').map(e => e.d.skill).join(' '));
  const sp = p.animals.filter(a => a.skills && a.skills.language).sort((a, b) => Object.keys(b.skills).length - Object.keys(a.skills).length)[0];
  if (sp) { const known = new Set(Object.keys(sp.skills)); left.push(C.SKILLS.filter(sk => !sp.skills[sk.id] && C.check(sp, sk.id, known).ok).length); }
}
check('Different seeds learn in different orders (3,000 years at 100 a step)', new Set(orders).size >= 2 && orders.some(o => o.length), '≥ 2 different orders', orders.map(o => `[${o || 'none'}]`).join(' '));
check('Nothing fills up: skills within reach are still unlearned', left.length && left.every(n => n > 0), 'some left in every seed', left.join(', '));
{
  const q = off => { const p = openFixture('settled.s2w.txt').cur; p.sliced = false; const sp = p.animals.find(a => a.skills && a.skills.pottery);
    sp.skills.pottery = Object.assign({}, sp.skills.pottery, { q: 0.3, cap: 0.8 }); S.Planet.OFF_TEACH = off; try { p.runYears(25); } finally { S.Planet.OFF_TEACH = false; } return sp.skills.pottery.q; };
  const a = q(false), b = q(true);
  check('A crude craft improves with use, faster with teaching than alone', a > b && b > 0.3, 'taught > alone > 0.3', `taught ${a.toFixed(2)}, alone ${b.toFixed(2)} (from 0.30, cap 0.80, 25 years)`);
  num('knowhow.quality', [a, b]);
}
num('knowhow.orders', orders);
done();
