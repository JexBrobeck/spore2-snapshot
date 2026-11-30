// Diagnostic (build 108, not part of the suite): what the 300-year settled world does to its peoples, realms and wars,
// run identically against two copies of the game (GAME=<dir>). Written to explain why the split-clock fix moves
// t_wars, t_victory, t_diplomacy2 and t_beliefs2, which all play this exact world.
const T = require('../lib.js'), { openFixture, S } = T;
const Lg = require(T.GAME + '/ledger.js');
const p = openFixture('settled.s2w.txt').cur;
p.sliced = false;
{ const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: +(process.env.SEED || 4) })); p.rs = q.rs.slice(); }
const n0 = p.ledger ? p.ledger.n : 0, y0 = p.year;
p.runYears(300);
const L = Lg.entries(p).filter(e => e.id > n0), c = k => L.filter(e => e.k === k).length;
const towns = p.settlements || [], realms = p.realms || [];
const per = realms.map(R => towns.filter(s => s.realm === R.id).length).sort((a, b) => b - a);
console.log(JSON.stringify({
  game: process.env.GAME || 'current',
  years: p.year - y0,
  splitYears: L.filter(e => e.k === 'split').map(e => e.year), warYears: L.filter(e => e.k === 'war' && e.d && e.d.aim).map(e => e.year), raidYears: L.filter(e => e.k === 'raid').map(e => e.year).slice(0, 6),
  splits: c('split'), wars: L.filter(e => e.k === 'war' && e.d && e.d.aim).length, raids: c('raid'),
  conquests: c('conquest'), sacks: c('sack'), famines: c('famine'),
  peoples: (p.peoples || []).length, towns: towns.length, realms: realms.length,
  townsPerRealm: per.slice(0, 8), largestPeoples: (p.peoples || []).map(x => x.n).sort((a, b) => b - a).slice(0, 5)
}, null, 1));
