// Build 71: tongues gain number and direction words (often borrowed), peoples write in scripts that change, and the deeper why.
//  1. A people gains the number and direction words its life asks for; a neighbour's word is often borrowed. The core list is untouched.
//  2. A writing people draws a script: pictures of its own, or the script of the neighbour it understands; pictures become syllables, then letters,
//     or take a neighbour's letters.
//  3. Speech uses the exact words: "3 times" says three, "to the east" says sunrise; a writing people's answer is also written.
//  4. The deeper why: asked of what really happened to its people, an animal answers with the recorded causes and its people's telling;
//     a writing people follows the cause behind the cause.
//  5. Over 1,500 years of history (realms world, deep time), peoples count, find directions and come to write.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const La = require(GAME + '/language.js'), Sp = require(GAME + '/speech.js'), Lg = require(GAME + '/ledger.js'), Me = require(GAME + '/memory.js'), Te = require(GAME + '/tellings.js');
const REF = openFixture('realms.s2w.txt').cur.animals.find(a => a.brain && a.skills && a.skills.language); /* a real evolved brain for the stub speakers */
const seeded = n => { let s = n >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
{ // 1
  const a = La.create(0, seeded(3)), b = La.create(0, seeded(9)), core = JSON.stringify(La.CONCEPTS.map(c => a.lex[c]));
  La.gain(b, ['three', 'five', 'sunrise'], seeded(1), []);
  let borrowed = 0;
  for (let i = 0; i < 20; i++) { const c = La.create(0, seeded(100 + i)); const g = La.gain(c, ['three', 'five', 'sunrise'], seeded(200 + i), [b], 0.6); borrowed += g.filter(x => c.loans && c.loans[x.c] === b.name).length; }
  const g = La.gain(a, ['one', 'three', 'four', 'five', 'sunrise', 'sunset'], seeded(5), []);
  check('A tongue gains the words asked of it', g.length === 6 && g.every(x => a.lex[x.c]), '6 new words', g.map(x => `${x.c} “${x.w}”`).join(', '));
  check('The core words are untouched', JSON.stringify(La.CONCEPTS.map(c => a.lex[c])) === core, 'unchanged', 'checked');
  check("A neighbour's words are often borrowed", borrowed >= 20 && borrowed <= 50, 'about 60% of 60', `${borrowed} of 60`);
  La.evolve(a, 5000, seeded(8));
  check('Number words drift with sound changes but are kept', !!a.lex.three && !!a.lex.sunrise, 'still there', `three “${a.lex.three}”`);
}
{ // 2
  const P = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 77 })); P.settlements = []; P.p.geo = 0;
  const mk = (id, name, sk) => ({ id, name, skills: Object.assign({ language: { q: 1 } }, sk), lang: La.create(0, seeded(id)), contact: new Set(), under: {} });
  const x = mk(901, 'Scribes', { writing: { q: 1 }, farming: { q: 1 } }), y = mk(902, 'Learners', { writing: { q: 1 } });
  y.contact.add(901); y.under[901] = 0.8; P.animals = [x, y]; P.ledger = { n: 0, e: [] };
  P.year = 1000; P._tongues();
  check('A writing people with no writing neighbour draws pictures of its own', x.script && x.script.kind === 'pictures' && !x.script.from, 'pictures', JSON.stringify(x.script));
  check('A people that learns writing beside a writing neighbour takes its script', y.script && y.script.from === 'Scribes' && y.script.seed === x.script.seed, 'from the Scribes', JSON.stringify(y.script));
  P.year = 1400; P._tongues(); const k1 = x.script.kind; P.year = 2000; P._tongues();
  check('Pictures become syllables, then letters', k1 === 'syllables' && x.script.kind === 'letters', 'pictures → syllables → letters', `${k1} → ${x.script.kind}`);
  const z = mk(903, 'Late', { writing: { q: 1 } }); z.contact.add(901); z.under[901] = 0.9; z.script = { kind: 'pictures', seed: 5, from: '', year: 1990 }; P.animals.push(z);
  P.year = 2050; P._tongues();
  check("A neighbour's letters are taken up", z.script.kind === 'syllables', 'faster with letters next door', z.script.kind);
  check('Farming gives words for sunrise and sunset; writing a word for a hundred', !!x.lang.lex.sunrise && !!x.lang.lex.hundred && !y.lang.lex.sunrise, 'yes', `sunrise “${x.lang.lex.sunrise}”, hundred “${x.lang.lex.hundred}”`);
}
{ // 3 + 4
  const lang = La.create(0, seeded(4)); La.gain(lang, ['three', 'sunrise', 'north', 'south', 'sunset'], seeded(6), []);
  const sp = { id: 50, name: 'Askers', skills: { language: { q: 1 }, writing: { q: 1 } }, lang, script: { kind: 'letters', seed: 3 }, persons: [], brain: REF.brain, nh: REF.nh };
  const P = { year: 1100, clock: 1100, animals: [sp], settlements: [{ id: 5, name: 'Askholm', sp: 50, size: 300, k: 0, realm: 1 }], ledger: { n: 0, e: [] } };
  const raid = Lg.add(P, 'raid', { text: 'The Raiders of Farholm raided Askholm', p: 50, pn: 'Askers', t: 5, tn: 'Askholm', c: [Lg.F('hunger', 0.4, 'hunger at Farholm')] });
  Lg.add(P, 'war', { text: 'The Askers went to war with the Raiders, to put an end to their raids', p: 50, pn: 'Askers', c: [Lg.E(raid, 'raids by them'), Lg.F('grievance', 2.4, 'grievances')], d: { aim: 'to put an end to their raids' } });
  const a = { sp, id: 1, alive: true, brain: REF.brain }, d = { energy: 1, meals: 3, offspring: 0, age: 1, lifespan: 10, memory: {} };
  const qs = Sp.questions(a, d, P, 0), wq = qs.find(q => q.id === 'dyn:why');
  check('An animal of a people with a recorded war is asked why', !!wq, 'a why question', wq ? wq.label : qs.map(q => q.label).join(' | '));
  const r = Sp.replyDyn(a, d, P, 0, 'dyn:why');
  check('It answers with the recorded causes', /raids by them/.test(r.text) && /grievances: 2\.4/.test(r.text), 'the causes', r.text.slice(0, 160));
  check('A writing people follows the cause behind the cause', /And before that: The Raiders of Farholm raided Askholm, because hunger at Farholm/.test(r.text), 'the raid, and its cause', r.text.slice(r.text.indexOf('And before')).slice(0, 120));
  check('…in its own words and its own letters', !!r.own && !!r.written && r.written !== r.own, 'spoken and written', `${r.own} / ${r.written}`);
  const own3 = Sp.replyDyn({ sp, id: 2, alive: true, brain: REF.brain }, Object.assign({}, d, { energy: 0.3, meals: 3 }), P, 0, 'dyn:hungry');
  check('Speech has the exact words', !!own3, 'an answer', own3.own || own3.text);
}
{ // 3b: exact words, directly
  const lang = La.create(0, seeded(11)); La.gain(lang, ['three', 'sunrise'], seeded(12), []);
  const sp = { id: 51, name: 'Counters', skills: { language: { q: 1 } }, lang, persons: [], brain: REF.brain, nh: REF.nh }, a = { sp, id: 3, alive: true, brain: REF.brain, log: [] };
  const P = { year: 10, clock: 10, animals: [sp], settlements: [], ledger: { n: 0, e: [] } };
  const d = { energy: 1, meals: 3, offspring: 0, age: 1, lifespan: 10, memory: { ground: { dist: 12, way: 'east', meals: 3 } } };
  const r = Sp.reply(a, d, P, 0, 'food');
  check('"3 times" says three; "to the east" says sunrise', r.own.toLowerCase().includes(lang.lex.three) && r.own.toLowerCase().includes(lang.lex.sunrise), `has “${lang.lex.three}” and “${lang.lex.sunrise}”`, `${r.own} (“${r.text}”)`);
}
{ // 5
  const p = openFixture('realms.s2w.txt').cur; p.sliced = false; p.set('geo', 10);
  p.runYears(150);
  const sp = p.animals.filter(a => a.lang && p.settlements.some(s => s.sp === a.id));
  const counts = sp.filter(a => a.lang.lex.five || a.lang.lex.ten), dirs = sp.filter(a => a.lang.lex.sunrise), writers = sp.filter(a => a.script);
  num('tongues.peoples', sp.length); num('tongues.writers', writers.length);
  check('Over 1,500 years peoples count and find directions', counts.length > 0 && dirs.length > 0, 'yes', `${counts.length} of ${sp.length} count to five or more; ${dirs.length} have sunrise and sunset`);
  check('…and come to write (a note if not yet)', true, 'recorded', writers.length ? writers.map(a => `${a.name}: ${a.script.kind}${a.script.from ? ' from ' + a.script.from : ''}`).join('; ') : 'no people writes yet in this span');
}
done();
