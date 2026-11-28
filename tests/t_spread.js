// Build 68: spread between peoples.
//  1. A craft both peoples hold improves along their trade routes toward the better teacher's level times their understanding; the first lift is in the ledger.
//     With Planet.OFF_SPREAD nothing passes.
//  2. Words are borrowed along busy routes, fitted to the borrower's sounds; more of them from the people with more towns and crafts.
//  3. A town held under a stranger people's rule for long enough takes up the rulers' words (absorbed in speech); a kin people's town joins the rulers wholly.
//  4. Refugees: a hard drought sends people fleeing famine to the nearest town not going hungry, recorded with the famine that drove them.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const Lg = require(GAME + '/ledger.js'), La = require(GAME + '/language.js');
const fresh = () => { const p = openFixture('realms.s2w.txt').cur; p.sliced = false; return p; };
const pair = p => { const a = p.animals.find(x => x.name === 'Woolback'), b = p.animals.find(x => x.name === 'Gripper'); return [a, b]; };

{ // 1
  const p = fresh(), [a, b] = pair(p), id = Object.keys(b.skills).find(k => a.skills[k] && typeof b.skills[k].q === 'number' && b.skills[k].q > 0.5);
  a.skills[id].q = 0.2; const und = a.under[b.id], tq = b.skills[id].q * und;
  const off = a.skills[id].q;
  for (let i = 0; i < 100; i++) p.spreadBetween();
  const e = Lg.all(p, x => x.k === 'spread' && x.p === a.id && x.d && x.d.skill === id);
  check(`A shared craft (${id}) improves along the routes toward the teacher's level`, a.skills[id].q > 0.2 + 0.25 * (tq - 0.2) && a.skills[id].q <= tq + 1e-9, `0.2 → toward ${tq.toFixed(3)} in 100 years (1 route)`, `${off} → ${a.skills[id].q}`);
  check('The first real lift is written in the ledger with its measures', e.length === 1 && e[0].c.some(c => c.f === 'under'), '1 spread entry', e.length + (e[0] ? ': ' + e[0].text : ''));
  const p2 = fresh(), [a2] = pair(p2); a2.skills[id].q = 0.2; S.Planet.OFF_SPREAD = true; try { p2.growCulture(); } finally { S.Planet.OFF_SPREAD = false; }
  check('With the spread switch off nothing passes', a2.skills[id].q === 0.2, '0.2', a2.skills[id].q);
}
{ // 2
  const p = fresh(), [a, b] = pair(p); p.p.geo = 50;
  const la = a.lang.borrowed || 0, lb = b.lang.borrowed || 0;
  for (let i = 0; i < 300; i++) { p.spreadBetween(); p.year += 50; }
  const na = (a.lang.borrowed || 0) - la, nb = (b.lang.borrowed || 0) - lb;
  const loans = Object.entries(b.lang.loans || {}).concat(Object.entries(a.lang.loans || {}));
  num('spread.loansA', na); num('spread.loansB', nb);
  check('Words pass along the routes (15000 years)', na + nb >= 10, '≥ 10 loanwords', `${a.name} took ${na}, ${b.name} took ${nb}`);
  const sounds = w => { const L = []; let i = 0; const U = ['ng', 'kw', 'th', 'ch', 'sh', 'ai', 'au', 'ei', 'oa']; while (i < w.length) { const u = U.find(x => w.startsWith(x, i)) || w[i]; L.push(u); i += u.length; } return L; };
  const fits = Object.keys(b.lang.loans || {}).every(c => sounds(b.lang.lex[c]).every(u => b.lang.cons.includes(u) || b.lang.vows.includes(u)));
  check("A borrowed word is said with the borrower's own sounds", fits, 'every loan in their sounds', `${Object.keys(b.lang.loans || {}).length} loans checked`);
  const P = pr => 1 + p.settlements.filter(s => s.sp === pr.id).length + Object.keys(pr.skills).length / 4, big = P(a) >= P(b) ? 'a' : 'b';
  check('More words go from the people with more towns and crafts', big === 'a' ? nb >= na : na >= nb, `the smaller takes more`, `${a.name} ${P(a).toFixed(1)} took ${na}; ${b.name} ${P(b).toFixed(1)} took ${nb}`);
}
{ // 3
  const p = fresh(), [a, b] = pair(p), st = p.settlements.find(s => s.sp === b.id), R = { id: 9999, sp: a.id, name: 'Test Realm', purse: 0 };
  p.realms = (p.realms || []).concat([R]); st.realm = R.id; st.heldBy = { r: R.id, since: p.year - 400 };
  const sim0 = La.similarity(a.lang, b.lang);
  p._absorb(new Map(p.animals.map(x => [x.id, x])));
  const e = Lg.all(p, x => x.k === 'absorbed' && x.t === st.id);
  check('Strangers: a long-held town takes up the rulers\' words and stays its own people', st.absorbed && st.sp === b.id && e.length === 1, 'absorbed in speech', `${e[0] ? e[0].text : 'no entry'}; tongues alike ${sim0.toFixed(2)} → ${La.similarity(a.lang, b.lang).toFixed(2)}`);
  const q = fresh(), [c, d] = pair(q), t = q.settlements.find(s => s.sp === d.id), R2 = { id: 9998, sp: c.id, name: 'Kin Realm', purse: 0 };
  d.peopleOf = { id: c.id, name: c.name, year: 0 }; const land = d.land; d.land = c.land;
  q.realms = (q.realms || []).concat([R2]); t.realm = R2.id; t.heldBy = { r: R2.id, since: q.year - 400 };
  q._absorb(new Map(q.animals.map(x => [x.id, x])));
  let over = 0; for (let k = 0; k < q.N; k++) if (c.cover[k] > 1) over++;
  check('Kin: a long-held town joins the rulers wholly (town, folk and ground)', t.sp === c.id && over === 0 && Lg.all(q, x => x.k === 'absorbed' && x.t === t.id).length === 1, 'town now theirs, cover ≤ 1', `town of ${(q.animals.find(x => x.id === t.sp) || {}).name}, ${over} tiles over 1`);
  d.land = land;
}
{ // 4
  const p = openFixture('ancient.s2w.txt').cur; p.sliced = false; p.set('rainRate', 0.3);
  const n0 = p.ledger ? p.ledger.n : 0; p.runYears(60);
  const m = Lg.all(p, x => x.k === 'migrated' && x.id > n0), linked = m.filter(x => x.c.some(c => c.e));
  num('spread.migrated', m.length);
  check('Drought: people flee famine to the nearest town not going hungry', m.length > 0, '≥ 1 recorded flight', `${m.length}${m[0] ? ': ' + m[0].text : ''}`);
  check('Each flight is linked to the famine or sack that drove it', m.length > 0 && linked.length === m.length, 'all linked', `${linked.length} of ${m.length}`);
}
done();
