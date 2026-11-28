// Build 108: a war must be fought and won at a history pace, not only at one year a step.
// campaign.js used to treat every step longer than a year as deep time ("no campaigns to watch": every host went home),
// while diplomacy.js kept declaring wars at the history paces. So at 10 years a step wars began and nothing was ever
// taken. The same start must now end in a conquest at both paces:
//   1. at 1 year a step, a war is fought and towns change hands;
//   2. at 10 years a step, the same (a regression guard for the campaign and the army that musters for it);
//   3. every town taken at the long pace names the war it was taken in, and the realm that took it.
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
  const L = Lg.entries(p).filter(e => e.id > n0);
  const c = k => L.filter(e => e.k === k);
  const taken = [...c('conquest'), ...c('sack')];
  return {
    pace, years: p.year - y0,
    wars: L.filter(e => e.k === 'war' && e.d && e.d.aim).length,
    peace: c('peace').length,
    peaceTaken: c('peace').filter(e => e.d && (e.d.takenA || e.d.takenB)).length,
    taken: taken.length,
    ringed: taken.filter(e => e.c && e.c.length).length,
    byHost: taken.filter(e => /was taken by|was sacked by/.test(e.text || '')).length,
    raids: c('raid').length,
    towns: (p.settlements || []).length,
    e: taken[0] ? taken[0].text : ''
  };
};

const one = play(1), ten = play(10);
num('pace.wars1', one.wars); num('pace.wars10', ten.wars);
num('pace.taken1', one.taken); num('pace.taken10', ten.taken);

check('A year a step: wars are declared and towns change hands', one.wars > 0 && one.taken > 0, 'a war and at least one town taken', `${one.wars} wars declared, ${one.taken} towns taken`);
check('Ten years a step: wars are declared and towns change hands too', ten.wars > 0 && ten.taken > 0, 'a war and at least one town taken', `${ten.wars} wars declared, ${ten.taken} towns taken${ten.e ? ': ' + ten.e : ''}`);
check('The long pace takes its towns by a host, not by bookkeeping', ten.byHost === ten.taken && ten.taken > 0, 'every town taken by a host', `${ten.byHost} of ${ten.taken}: ${ten.e}`);
check('Every town taken at the long pace carries its recorded causes', ten.taken > 0 && ten.ringed === ten.taken, 'all with causes', `${ten.ringed} of ${ten.taken}`);
done();
