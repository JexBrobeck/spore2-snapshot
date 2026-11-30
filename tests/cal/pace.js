// Diagnostic (untracked): which path declared the wars in t_pace_wars, and what the ledger recorded for each.
const T = require('../lib.js'), { openFixture, S } = T;
const Lg = require(T.GAME + '/ledger.js');
const YEARS = 100, FIX = 'realms.s2w.txt', SEED = 4;
for (const pace of [1, 10]) {
  const p = openFixture(FIX).cur;
  p.sliced = false;
  p.p.geo = pace;
  const r = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: SEED }));
  p.rs = r.rs.slice();
  const y0 = p.year, n0 = p.ledger ? p.ledger.n : 0;
  while (p.year < y0 + YEARS) p.step();
  p.flushYear();
  const L = Lg.entries(p).filter(e => e.id > n0);
  const wars = L.filter(e => e.k === 'war');
  const taken = [...L.filter(e => e.k === 'conquest'), ...L.filter(e => e.k === 'sack')];
  console.log(`\n=== pace ${pace}: ${wars.length} war entries, ${taken.length} taken ===`);
  for (const e of wars) console.log('WAR', JSON.stringify({ id: e.id, text: e.text, d: e.d, c: (e.c || []).map(x => x.e || x.w || x.v) }));
  for (const e of taken) console.log('TAKEN', JSON.stringify({ id: e.id, text: e.text, d: e.d, x: e.x, t: e.t, c: (e.c || []).length }));
  console.log('P.wars:', (p.wars || []).map(w => ({ id: w.id, a: w.a, b: w.b, aim: w.aim, declared: w.declared, takenA: w.takenA, takenB: w.takenB, ended: w.ended })));
}
