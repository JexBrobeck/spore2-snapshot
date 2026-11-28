// Build 82: victory that counts. Battles won and sieges held (or hosts thrown back or melted away) count for more than raids when a war is
// weighed; peace terms follow what the war was for: a town fought over that the attackers hold passes to them; attackers who fail pay.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const D = require(GAME + '/diplomacy.js'), Lg = require(GAME + '/ledger.js');
const P = { year: 1000, ledger: { n: 0, e: [] }, settlements: [{ id: 5, name: 'Prize', realm: 1 }], realms: [] };
{ const w = { id: 1, a: 'r1', b: 'r2', an: 'Ash', bn: 'Birch', declared: 'r1', target: 5, aim: 'to take Prize and its fields' };
  const t = D.peace(P, w, 1, 1); check('A town the attackers took is theirs by the peace', /Prize passed to the Ash/.test(t), 'Prize passed to the Ash', t); }
{ const Q = Object.assign({}, P, { settlements: [{ id: 5, name: 'Prize', realm: 2 }], dip: undefined, ledger: { n: 0, e: [] } });
  const w = { id: 2, a: 'r1', b: 'r2', an: 'Ash', bn: 'Birch', declared: 'r1', target: 5, aim: 'to take Prize and its fields' };
  const t = D.peace(Q, w, 0, 4); check('Attackers who failed in their aim pay', /failed to take Prize/.test(t) && D.book(Q).tribute.some(x => x.from === 'r1' && x.to === 'r2'), 'the Ash pay the Birch', t); }
{ const p = openFixture('settled.s2w.txt').cur; p.sliced = false; { const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 4 })); p.rs = q.rs.slice(); }
  const n0 = p.ledger ? p.ledger.n : 0; p.runYears(300);
  const L = Lg.all(p, e => e.k === 'peace' && e.id > n0), decisive = L.filter(e => /tenth of their income|passed to|failed/.test(e.text)), held = (p.wars || []).reduce((t, w) => t + (w.heldA || 0) + (w.heldB || 0) + (w.fieldA || 0) + (w.fieldB || 0), 0);
  num('victory.decisive', decisive.length); num('victory.held', held);
  check('Over 300 years (settled, seed 4), hosts beaten off are counted and some wars end decisively', held > 0 && decisive.length > 0, 'both', `${held} battles won or sieges held; ${decisive.length} of ${L.length} peaces decisive: ${decisive.map(e => e.text.slice(0, 90)).join(' | ')}`); }
done();
