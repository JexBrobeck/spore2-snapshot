// Build 108: a war must be fought and won at a history pace, not only at one year a step.
// campaign.js used to treat every step longer than a year as deep time ("no campaigns to watch": every host went home),
// while diplomacy.js kept declaring wars at the history paces. So at 10 years a step wars began and nothing was ever
// taken. Now a town must change hands at both paces, taken by a host, under a war whose beginning the record names:
//   1. at 1 year a step, a town changes hands under a war the ledger records;
//   2. at 10 years a step, the same (a regression guard for the campaign and the army that musters for it);
//   3. every town taken at the long pace names the war it was taken in, and the realm that took it;
//   4. every town taken carries its recorded causes.
// The wars a window begins with are printed as numbers. They are not asserted, because the world starts with a war already under way:
// the Fourth War of Belbel and Juntorford began in 1541, the year before this window opens, and its towns are the ones taken here. Counting
// declarations since the window opened measured where the fixture happened to stand, not whether the campaign can fight a war at this pace.
const T = require('./lib.js'), { check, num, done, openFixture, S } = T;
const Lg = require(T.GAME + '/ledger.js');
const YEARS = 100, FIX = 'realms.s2w.txt', SEED = 4;

const play = pace => {
  const p = openFixture(FIX).cur;
  p.sliced = false;
  p.p.geo = pace;
  const r = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: SEED }));
  p.rs = r.rs.slice();                       /* the same world and the same random stream at both paces */
  const y0 = p.year, n0 = p.ledger ? p.ledger.n : 0;
  while (p.year < y0 + YEARS) p.step();
  p.flushYear();
  const all = Lg.entries(p), byId = new Map(all.map(e => [e.id, e])), L = all.filter(e => e.id > n0);
  const c = k => L.filter(e => e.k === k);
  const taken = [...c('conquest'), ...c('sack')];
  const warOf = e => (e.c || []).map(x => x.e && byId.get(x.e)).find(w => w && w.k === 'war');
  return {
    pace, years: p.year - y0,
    wars: L.filter(e => e.k === 'war' && e.d && e.d.aim).length,
    inWar: taken.filter(e => { const w = warOf(e); return w && (w.c || []).length > 0; }).length,
    peace: c('peace').length,
    peaceTaken: c('peace').filter(e => e.d && (e.d.takenA || e.d.takenB)).length,
    taken: taken.length,
    ringed: taken.filter(e => e.c && e.c.length).length,
    byHost: taken.filter(e => /was taken by|was sacked by/.test(e.text || '')).length,
    raids: c('raid').length,
    towns: (p.settlements || []).length,
    e: taken[0] ? taken[0].text : '',
    t: taken[0] ? (warOf(taken[0]) || {}).text : ''
  };
};

const one = play(1), ten = play(10);
num('pace.wars1', one.wars); num('pace.wars10', ten.wars);
num('pace.taken1', one.taken); num('pace.taken10', ten.taken);
num('pace.inWar1', one.inWar); num('pace.inWar10', ten.inWar);

check('A year a step: towns change hands under a war the record names', one.taken > 0 && one.inWar === one.taken, 'every town taken under a recorded war', `${one.inWar} of ${one.taken} taken in a war${one.t ? ` ("${one.t}")` : ''}; ${one.wars} wars with an aim began in the ${YEARS} years`);
check('Ten years a step: the same, under a war the record names', ten.taken > 0 && ten.inWar === ten.taken, 'every town taken under a recorded war', `${ten.inWar} of ${ten.taken} taken in a war${ten.t ? ` ("${ten.t}")` : ''}; ${ten.wars} wars with an aim began in the ${YEARS} years`);
check('The long pace takes its towns by a host, not by bookkeeping', ten.byHost === ten.taken && ten.taken > 0, 'every town taken by a host', `${ten.byHost} of ${ten.taken}: ${ten.e}`);
check('Every town taken at the long pace carries its recorded causes', ten.taken > 0 && ten.ringed === ten.taken, 'all with causes', `${ten.ringed} of ${ten.taken}`);
done();
