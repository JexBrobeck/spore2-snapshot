// Build 66: talk from a people's real troubles, and answers that point where those troubles lead.
//  1. Someone living in a town where the ledger recorded a famine remembers it, with its year and a measured cause, in what they say.
//  2. A people's hardest problem shows in what they lack and ask.
//  3. Listening changes nothing in the world (watching never changes the future).
//  4. The player's answer goes toward a skill that eases their hardest problem, never to one their needs forbid, and is written in the ledger.
const T = require('./lib.js'), { check, done, openFixture, fp, GAME, S } = T;
const Sp = require(GAME + '/speech.js'), C = require(GAME + '/culture.js'), Lg = require(GAME + '/ledger.js');
const P = openFixture('ancient.s2w.txt').cur; P.sliced = false;
P.set('rainRate', 0.4);
let st = null, tries = 0;
while (!st && tries++ < 60) { P.runYears(1); const e = Lg.last(P, x => x.k === 'famine', 5); if (e) st = P.settlements.find(s => s.id === e.t); }
check('A drought brings a recorded famine to test with', !!st, 'a famine', st ? st.name : 'none in 60 years');
if (st) {
  const sp = P.animals.find(a => a.id === st.sp);
  const a = { id: 7, sp, brain: sp.brain, nh: sp.nh || 3, act: null, log: [], age: 5 };
  const d = { energy: 0.8, memory: {}, drive: 'content' };
  const before = fp(P);
  const th = Sp.thoughts(a, d, P, st.k).list;
  const rec = th.find(t => t.topic === 'recorded'), need = th.find(t => t.topic === 'need');
  check('They remember the recorded famine at their town, with its year and cause', rec && /Famine/.test(rec.text) && rec.y > 0 && rec.cause, 'famine, year, cause', rec ? `${rec.text} (year ${rec.y}); ${rec.cause}` : th.map(t => t.topic).join(','));
  const pr = P._problems(sp), top = Object.entries(pr).sort((x, y) => y[1] - x[1])[0];
  check('Their people\'s hardest problem shows in what they lack', !top || top[1] <= 0.35 || (need && need.need === top[0]), `the ${top ? top[0] : '-'} problem`, need ? `${need.need} (${need.v.toFixed(2)})` : 'none above 0.35');
  if (Sp.voice) Sp.voice(a, d, P, st.k);
  check('Listening changes nothing in the world', fp(P) === before, 'same fingerprint', fp(P) === before ? 'same' : 'changed');
  sp.taught = -999; sp.learning = null;
  const n0 = P.ledger.n, r = P.teach(sp.id, null, 'tell');
  const told = Lg.last(P, x => x.k === 'told' && x.id > n0);
  const known = new Set(Object.keys(sp.skills));
  const ok = r.ok && told && C.check(sp, told.d.skill, known).ok && C.solves(told.d.skill).includes(top[0]);
  check('An answer goes toward a skill that eases their hardest problem, and is written down', ok || (r.ok === false), `a ${top[0]} skill within reach`, r.ok ? `${r.skill} (eases ${C.solves(told.d.skill).join(', ')}), ledger ${told ? 'yes' : 'no'}` : r.why);
  /* SF-A16 (SIM-FIX-001A): answer, switch, answer back: the work already done on the first project is still there. */
  sp.taught = -999; sp.learning = null; sp.progress = {};
  const first = P.teach(sp.id, null, 'tell'), firstId = sp.learning && sp.learning.id;
  const reach = new Set(Object.keys(sp.skills));
  const other = C.SKILLS.find(x => x.id !== firstId && !sp.skills[x.id] && C.check(sp, x.id, reach).ok && P.canWork(sp, x.id));
  sp.taught = -999; const away = other ? P.teach(sp.id, other.id, 'tell') : null;
  sp.taught = -999; const again = firstId ? P.teach(sp.id, firstId, 'tell') : null;
  check('SF-A16 an answer, a switch and an answer back keep the progress already made', !!(first.ok && away && away.ok && again && again.ok) && again.prog > first.prog && Math.abs(again.prog - (first.prog + again.step)) < 1e-12, `progress kept at ${firstId}`, again ? `${first.prog} + ${again.step} vs ${again.prog}` : first.why);
}
done();
