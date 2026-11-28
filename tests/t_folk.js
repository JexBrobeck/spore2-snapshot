// Build 74: persons from households (folk.js), and what they say.
//  1. The same town in the same year gives the same people; another year, others; the planet's random stream is never touched.
//  2. People come from the town's lines in proportion to the lines' households; a line's rank is its wealth against the others.
//  3. Trades fit what the people knows and the line's wealth: no smith without metal, no scribe without writing or from a poor line.
//  4. A person's life is what the town's ledger recorded since they were born, at the age they were then.
//  5. In the close-up on a town, its ordinary people walk as folk: named, of a line, with a trade.
//  6. Asked, a person tells of their household, of their life, and why what happened at home happened, and what it meant for their line.
const T = require('./lib.js'), { check, num, done, openFixture, GAME } = T;
const Fk = require(GAME + '/folk.js'), Sp = require(GAME + '/speech.js'), Lg = require(GAME + '/ledger.js'), CU = require(GAME + '/closeup.js');
const W = openFixture('realms.s2w.txt').cur, st = W.settlements.slice().sort((a, b) => b.size - a.size)[0];
{ // 1
  const rand0 = W.rand; let used = 0; W.rand = function () { used++; return rand0.call(this); };
  const a = Fk.cast(W, st, 12), b = Fk.cast(W, st, 12); W.year += 1; const c = Fk.cast(W, st, 12); W.year -= 1; W.rand = rand0;
  check('The same town in the same year gives the same people', JSON.stringify(a) === JSON.stringify(b), 'identical', a.slice(0, 3).map(Fk.title).join('; '));
  check('Another year, other people', JSON.stringify(a) !== JSON.stringify(c), 'different', c.slice(0, 2).map(Fk.title).join('; '));
  check("The planet's random stream is never touched", used === 0, '0 draws', used);
}
{ // 2
  const L = Fk.lines(st), n = 3000, got = new Map();
  for (const p of Fk.cast(W, st, n)) got.set(p.lineId, (got.get(p.lineId) || 0) + 1);
  const worst = Math.max(...L.map(l => Math.abs((got.get(l.h.id) || 0) / n - l.share)));
  check('People come from the lines in proportion to their households', worst < 0.03, 'within 3 points', `${L.length} lines, worst ${(100 * worst).toFixed(1)} points off`);
  check('The richest line ranks first', L.length < 2 || (L[0].rank === 0 && L[0].h.w / L[0].h.k >= L[L.length - 1].h.w / L[L.length - 1].h.k), 'rank 0 is richest per household', L.map(l => (l.h.w / l.h.k).toFixed(2)).join(' > '));
}
{ // 3
  const sp = W.animals.find(a => a.id === st.sp), many = Fk.cast(W, st, 800);
  const smith = many.filter(p => p.trade === 'smith'), scribe = many.filter(p => p.trade === 'scribe');
  check('Trades fit what the people knows', (sp.skills.metal || smith.length === 0) && (sp.skills.writing || scribe.length === 0) && many.every(p => p.age >= 12 || p.trade === 'child'), 'no smiths without metal, no scribes without writing', `${[...new Set(many.map(p => p.tradeName))].join(', ')}`);
  const sp2 = Object.assign({}, sp, { skills: Object.assign({}, sp.skills, { writing: { q: 1 }, metal: { q: 1 } }) }), W2 = Object.assign(Object.create(Object.getPrototypeOf(W)), W, { animals: W.animals.map(a => (a.id === sp.id ? sp2 : a)) });
  const m2 = Fk.cast(W2, st, 1500), sc = m2.filter(p => p.trade === 'scribe');
  check('Scribes come from the better-off lines', sc.length > 0 && sc.every(p => p.rank <= 0.3 + 1e-9), 'rank ≤ 0.3', `${sc.length} scribes, worst rank ${sc.length ? Math.max(...sc.map(p => p.rank)).toFixed(2) : '-'}`);
}
{ // 4
  const P = W, f = Fk.person(P, st, 0), e = Lg.add(P, 'famine', { text: `Famine at ${st.name}: about 9% of the people there died`, p: st.sp, t: st.id, tn: st.name, c: [Lg.F('short', 0.3, 'the shortfall')] });
  const L = Fk.life(P, f);
  check('A life is what the town recorded since they were born, at their age then', L.some(x => x.e.id === e && x.age === P.year - f.born), `includes the famine at age ${P.year - f.born}`, L.map(x => `${x.e.k}@${x.age}`).slice(-4).join(', '));
}
{ // 5 + 6
  const patch = new CU.Patch(W, st.k), folk = patch.agents.filter(a => a.folk);
  check('In the close-up on a town, its ordinary people walk as folk', folk.length >= 5 && folk.every(a => a.pname === Fk.title(a.folk)), '≥ 5 named folk', `${folk.length}: ${folk.slice(0, 2).map(a => a.pname).join('; ')}`);
  const a = folk.find(x => x.folk.trade !== 'child') || folk[0], d = patch.describe(a);
  a.folk.rank = 0.9; /* a poor line, to hear what a famine meant */
  const qs = Sp.questions(a, d, W, st.k), has = id => qs.find(q => q.id === id);
  check('A person can be asked of their household and their life', !!has('dyn:home') && !!has('dyn:life'), 'both questions', qs.map(q => q.label).join(' | '));
  const home = Sp.replyDyn(a, d, W, st.k, 'dyn:home'), life = Sp.replyDyn(a, d, W, st.k, 'dyn:life');
  check('…and answers from their line and the town\'s record', home.text.includes(a.folk.line) && /When I was|Before I could walk|quiet/.test(life.text), 'line named; ages given', `${home.text} / ${life.text.slice(0, 120)}`);
  const why = has('dyn:why'), r = Sp.replyDyn(a, d, W, st.k, 'dyn:why');
  check('Asked why, they speak of what happened at home in their own life, and what it meant for their line', !!why && new RegExp(st.name).test(why.label) && /poor|buried kin|lost|stores|fields|spared/.test(r.text), 'their town; their line', `${why ? why.label : 'no why'} → ${r.text.slice(-140)}`);
}
done();
