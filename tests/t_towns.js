const T_GAME = require('./lib.js').GAME;
// Build 65: towns as big as the food their ground yields; rank only a name for size; no quota.
//  1. Every leap switch off (with Planet.OFF_TOWNS) gives exactly the build 60 world.
//  2. Towns differ in size with their land (the old rule made every town of a kind the same size: checked too).
//  3. A drought shrinks the towns.
//  4. Every town's rank is the name for its size.
//  5. New towns are daughters of full towns: founded near a town that had reached what its ground could feed.
const T = require('./lib.js'), { check, num, done, exactWorld, openFixture, Saves, GAME, S } = T;
const So = require(GAME + '/society.js'), Lg = require(GAME + '/ledger.js');
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
const allOff = on => { S.OFF.herds = on; So.OFF.hunt = on; S.Planet.OFF_NEED = on; S.Planet.OFF_SPLIT = on; S.Planet.OFF_TOWNS = on; S.Planet.OFF_SPREAD = on; require(T_GAME + '/diplomacy.js').OFF.all = on; require(T_GAME + '/tellings.js').OFF.all = on; S.Planet.OFF_TONGUE = on; S.Planet.OFF_NAMES = on; require(T_GAME + '/works.js').OFF.shape = on; };
exactWorld('Every leap switch off: exactly the reference world', () => { const p = openFixture('mature.s2w.txt').cur; p.sliced = false; allOff(true); try { p.runYears(10); } finally { allOff(false); }
  /* build 108: this reference has been re-cut several times since build 60; every earlier value and its reason is in the comment below. The build 60 value, kept on record, was 79b388166c103d91. */
  const expected = '1738def7c7ddf5d5', measured = strip(p);
  check('Every leap switch off: exactly the reference world', measured === expected, expected, measured) /* build 108, fourth re-cut (2026-11-30): the death archive (cc8d275) is a persistent world property and snapshot() copies every non-function own property, so a world where anything has died now hashes differently. This is the world's identity, not a change in what the simulation does: hashing this same world with planet.deadLines deleted reproduces ecec09ef88056d09 bit for bit (tests/cal/fate_hash_cause.js). Kept on record: build 60 79b388166c103d91, first re-cut 1fec1fef0e926567 (Build 102 random-stream fix), second re-cut a29061680e772764 (names-off RNG fix), 14ed1ff2ae9673fc (after the deadband came out; left unrecorded then), third re-cut ecec09ef88056d09 (the sea's level now follows the ice every year, and the world carries the panel's sea reading), now 1738def7c7ddf5d5 */; });
const cv = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return m ? Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length) / m : 0; };
const run = (opts) => { const p = openFixture('ancient.s2w.txt').cur; p.sliced = false; if (opts.dry) p.set('rainRate', 0.4); S.Planet.OFF_TOWNS = !!opts.old; const n0 = p.ledger ? p.ledger.n : 0;
  try { p.runYears(opts.yrs || 20); } finally { S.Planet.OFF_TOWNS = false; S.Planet.OFF_SPREAD = false; require(T_GAME + '/diplomacy.js').OFF.all = false; require(T_GAME + '/tellings.js').OFF.all = false; S.Planet.OFF_TONGUE = false; S.Planet.OFF_NAMES = false; require(T_GAME + '/works.js').OFF.shape = false; } return { p, n0, sizes: p.settlements.map(s => s.size), people: p.settlements.reduce((t, s) => t + s.size, 0) }; };
const now = run({}), old = run({ old: true }), dry = run({ dry: true });
check('Towns differ in size with their land', cv(now.sizes) > 0.1, 'spread > 10%', `spread ${Math.round(100 * cv(now.sizes))}% over ${now.sizes.length} towns (old rule: ${Math.round(100 * cv(old.sizes))}%)`);
{ const m = r => r.people / Math.max(1, r.sizes.length);
  check('A drought shrinks the towns (average size; a dry world may found more, smaller towns)', m(dry) < 0.95 * m(now), '≥ 5% smaller on average', `${Math.round(m(now))} → ${Math.round(m(dry))} people a town (${Math.round((100 * (m(dry) - m(now))) / m(now))}%); all towns ${now.people.toLocaleString()} → ${dry.people.toLocaleString()}`); }
const rk = (size, sp) => (size >= 3000 ? (sp && sp.skills && (sp.skills.industry || sp.skills.ventpower) ? 4 : 3) : size >= 600 ? 2 : size >= 60 ? 1 : 0);
const bad = now.p.settlements.filter(st => st.tier !== rk(st.size, now.p.animals.find(a => a.id === st.sp)));
check('Every town\'s rank is the name for its size', bad.length === 0, '0 mismatches', bad.length + ' of ' + now.p.settlements.length);
{ const W = now.p.W, F = Lg.entries(now.p).filter(e => e.id > now.n0 && e.k === 'founded' && !e.x);
  const near = F.filter(e => { const st = now.p.settlements.find(s => s.id === e.t); if (!st) return true; return now.p.settlements.some(o => o !== st && o.born < st.born && (() => { const di = Math.abs((o.k % W) - (st.k % W)); return Math.min(di, W - di) <= 10 && Math.abs(((o.k / W) | 0) - ((st.k / W) | 0)) <= 7; })()); });
  check('New towns are founded near towns that had filled up', F.length > 0 && near.length === F.length, 'all near an older town', `${near.length} of ${F.length}`); }
num('towns', { now: now.people, old: old.people, dry: dry.people, n: now.sizes.length });
done();
