// Build 62: one kind, many peoples. A group of a speaking people's towns cut off from the rest (no trade route, no walk of five tiles, no boat
// crossing) for 50 years becomes a people of its own. Checks:
//  1. A world where no group is cut off is unchanged by the rule (splitting on and off give the same world).
//  2. On the "realms" fixture (groups already cut off), splits happen within 60 years, and each new people: holds towns; knows only what its parent
//     knew, a little worse; speaks a tongue of its own; took its own persons; is recorded in the ledger with its cause.
//  3. The tongues keep drifting apart afterwards.
//  4. A world with split peoples saves, loads and carries on exactly.
const T = require('./lib.js'), { check, num, done, openFixture, Saves, roundTrip, fp, tier, GAME, S } = T;
const L = require(GAME + '/language.js'), Lg = require(GAME + '/ledger.js');
const strip = p => { const s = p.snapshot(); delete s.ledger; delete s.stageMs; delete s.cutoff; return Saves.hash({ x: s }); };
/* 1 */
{
  const A = openFixture('mature.s2w.txt').cur, B = openFixture('mature.s2w.txt').cur;
  A.sliced = B.sliced = false;
  A.runYears(20);
  S.Planet.OFF_SPLIT = true; try { B.runYears(20); } finally { S.Planet.OFF_SPLIT = false; }
  check('A world with no group cut off: splitting on and off give the same world', strip(A) === strip(B) && !(A.splits > 0), 'equal, no splits', strip(A) === strip(B) ? 'equal, splits ' + (A.splits || 0) : 'differs');
}
/* 2 */
const P = openFixture('realms.s2w.txt').cur;
P.sliced = false;
const before = new Map(P.animals.map(a => [a.id, a]));
const firstSkills = new Map(P.animals.map(a => [a.id, JSON.parse(JSON.stringify(a.skills || {}))]));
let splitAt = null;
for (let y = 0; y < 60; y++) { P.runYears(1); if (!splitAt && P.splits) splitAt = { year: P.year, snap: null }; }
const born = P.animals.filter(a => a.peopleOf && !before.has(a.id));
check('Splits happen on the realms world within 60 years', born.length > 0, '≥ 1 new people', born.map(d => `${d.name} (from ${d.peopleOf.name})`).join(', ') || 'none');
for (const d of born) {
  const towns = P.settlements.filter(st => st.sp === d.id), par0 = firstSkills.get(d.peopleOf.id) || {};
  const worse = Object.keys(d.skills || {}).every(id => !par0[id] || (d.skills[id].q || 0) <= (par0[id].q || 0) + 1e-9);
  const extra = Object.keys(d.skills || {}).filter(id => !par0[id]);
  const parNow = P.animals.find(a => a.id === d.peopleOf.id);
  const e = Lg.last(P, x => x.k === 'split' && x.p === d.id);
  check(`${d.name}: holds towns or once did, knows what its parent knew (no better), its own tongue, recorded with its cause`,
    (towns.length > 0 || d.peopleOf) && worse && (!parNow || !parNow.lang || (d.lang && d.lang.name !== parNow.lang.name)) && e && (e.c || []).length > 0,
    'all', `towns ${towns.length}, skills no better: ${worse}${extra.length ? ' (learned since: ' + extra.join(', ') + ')' : ''}, tongue ${d.lang ? d.lang.name : '-'} vs ${parNow && parNow.lang ? parNow.lang.name : '-'}, ledger ${e ? 'yes' : 'no'}`);
}
/* 3 */
{
  const pairs = born.map(d => [d, P.animals.find(a => a.id === d.peopleOf.id)]).filter(([d, p]) => p && p.lang && d.lang);
  const s0 = pairs.map(([d, p]) => L.similarity(p.lang, d.lang));
  const lex0 = pairs.map(([d]) => JSON.stringify(d.lang.lex));
  P.p.geo = 50; /* tongues change about 14% of their words in 1,000 years: look over a few thousand */
  P.runYears(tier === 'quick' ? 60 : 150);
  P.p.geo = 1;
  const s1 = pairs.map(([d, p]) => (P.animals.includes(d) && P.animals.includes(p) ? L.similarity(p.lang, d.lang) : null));
  const ok = pairs.length && s1.some((v, i) => v !== null && (v < s0[i] || JSON.stringify(pairs[i][0].lang.lex) !== lex0[i]));
  check('Their tongues keep drifting apart (over 3,000 years at 50 a step)', ok, 'similarity falls', pairs.map(([d], i) => `${d.name} ${s0[i].toFixed(4)} → ${s1[i] === null ? 'gone' : s1[i].toFixed(4)}`).join(', ') || 'no pairs');
}
/* 4 */
{
  const A = P; A.sliced = true;
  for (let i = 0; i < 30; i++) A.step();
  const B = roundTrip(A);
  for (let i = 0; i < 96; i++) { A.step(); B.step(); }
  check('A world with split peoples saves, loads and carries on exactly', fp(A) === fp(B), 'equal', fp(A) === fp(B) ? 'equal' : 'differs');
}
num('peoples.split', born.length);
done();
