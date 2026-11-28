// Build 75: diplomacy deepened. Raids between realms no longer start wars (wars are declared, or begin with a town taken); envoys soften small
// grievances; ruling houses wed and then fight less; realms allied against one enemy stand as a league; a side that sued for peace pays tribute.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const D = require(GAME + '/diplomacy.js'), Lg = require(GAME + '/ledger.js');
const mk = () => {
  const P = { year: 1000, W: 100, H: 50, ledger: { n: 0, e: [] }, wars: [], seq: 0.5, rand() { return this.seq; } };
  P.realms = [1, 2, 3, 4].map(i => ({ id: i, name: 'R' + i, sp: 11, seat: 100 + i, purse: 50, tribute: 10, conc: 0.5, house: 'H' + i }));
  P.settlements = P.realms.map((r, i) => ({ id: 100 + r.id, name: 'Town' + r.id, sp: 11, realm: r.id, k: 10 * 100 + 10 + 4 * i, size: 400 }));
  return P;
};
const sp = { id: 11, name: 'Folk', skills: { language: 1 }, under: {} };
const H = P => ({ byId: new Map([[11, sp]]), might: st => st.size, wallLevel: () => 0, boldOf: () => 0.5, rev: () => {}, warNote: () => {} });
{ const P = mk(); D.grieve(P, 'r1', 'r2', 'raids', 2, 0, 'raids'); D.grieve(P, 'r1', 'r2', 'land', 2, 0, 'land'); D.book(P).truces.push({ a: 'r1', b: 'r2', until: 9999 });
  P.year += 10; D.year(P, P.settlements, 10, false, H(P));
  const g = D.book(P).g['r1>r2'], raids = g.find(x => x.why === 'raids').w, land = g.find(x => x.why === 'land').w;
  check('Envoys soften small grievances, not land', raids < land && Lg.all(P, e => e.k === 'envoy').length >= 1, 'raids fade faster than land; envoys recorded', `raids ${raids.toFixed(2)}, land ${land.toFixed(2)}`); }
{ const P = mk(); D.book(P).allies.push({ a: 'r1', b: 'r2', since: 995, against: 'r4' }); P.seq = 0; D.year(P, P.settlements, 1, false, H(P));
  const m = Lg.last(P, e => e.k === 'marriage');
  check('Allied ruling houses wed', D.married(P, 'r1', 'r2') && !!m, 'a marriage', m ? m.text : 'none'); }
{ const P = mk(); for (const [a, b] of [['r1', 'r2'], ['r2', 'r3']]) D.book(P).allies.push({ a, b, since: 995, against: 'r4' });
  D.book(P).truces.push({ a: 'r1', b: 'r4', until: 9999 }, { a: 'r2', b: 'r4', until: 9999 }, { a: 'r3', b: 'r4', until: 9999 }); P.seq = 0.99; D.year(P, P.settlements, 1, false, H(P));
  const L = (D.book(P).leagues || [])[0];
  check('Three realms allied against one enemy stand as a league', L && L.members.length === 3 && L.against === 'r4', 'a league of three', L ? L.members.join(',') : 'none'); }
{ const P = mk(), w = { a: 'r1', b: 'r2', an: 'R1', bn: 'R2', sue: 1010 }; const t = D.peace(P, w, 2, 0);
  check('A side that sued for peace pays tribute after a narrow defeat', /tenth of their income/.test(t), 'tribute at a lead of 2', t); }
{ const p = openFixture('settled.s2w.txt').cur; p.sliced = false; { const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 4 })); p.rs = q.rs.slice(); }
  const n0 = p.ledger ? p.ledger.n : 0; p.runYears(300); const L = Lg.all(p, e => e.id > n0), k = x => L.filter(e => e.k === x).length;
  const byRaid = (p.wars || []).filter(w => w.year > p.year - 300 && !w.declared && w.a[0] === 'r' && w.b[0] === 'r' && w.takenA + w.takenB === 0 && !w.ended); /* an undeclared war between realms must have begun with a town taken */
  num('d2.wars', k('war')); num('d2.marriages', k('marriage')); num('d2.envoys', k('envoy'));
  check('Over 300 years: declared wars, envoys, marriages and alliances', L.filter(e => e.k === 'war' && e.d && e.d.aim).length > 0 && k('envoy') > 0 && k('marriage') > 0 && k('alliance') > 0, 'all four', `wars ${k('war')} (${L.filter(e => e.k === 'war' && e.d && e.d.aim).length} declared), envoys ${k('envoy')}, marriages ${k('marriage')}, alliances ${k('alliance')}, conquests ${k('conquest') + k('sack')}`);
  check('No war between realms began from a raid alone', byRaid.length === 0, '0', byRaid.length); }
done();
