// Build 70: tellings (what a people says happened), beliefs, rite places (tellings.js).
//  1. A speaking people's strong memory becomes a telling, linked to the ledger entry it is about.
//  2. Retold over generations, tellings change in the known ways; writing slows the change; the planet's own draws are never touched.
//  3. With kept stories a telling outlives its memory as a myth; without, it is forgotten.
//  4. Tellings make beliefs: two famines told make "the gods are angry", a rite place in the greatest town, and a ledger entry quoting the tellings.
//  5. Beliefs do something small: a chosen people is bolder, a people that fears strangers learns from them slowly, a rite place calms its town.
//  6. The Story can set what a people says beside what the ledger recorded.
//  7. Over 300 years on the settled world, peoples tell, retell and come to believe.
const T = require('./lib.js'), { check, num, done, openFixture, S, GAME } = T;
const Te = require(GAME + '/tellings.js'), Me = require(GAME + '/memory.js'), Lg = require(GAME + '/ledger.js'), Wk = require(GAME + '/works.js');
const world = (o = {}) => {
  const sp = Object.assign({ id: 7, name: 'Tellers', skills: { language: { q: 1 } }, persons: [] }, o.sp || {});
  const P = { year: 1000, clock: 1000, animals: [sp], settlements: [{ id: 70, name: 'Testford', sp: 7, size: 500, k: 0 }, { id: 71, name: 'Littleby', sp: 7, size: 80, k: 5 }], ledger: { n: 0, e: [] }, rand() { throw new Error('the planet stream was used'); } };
  return { P, sp };
};
const years = (P, n, step) => { for (let y = 0; y < n; y += step) { P.year += step; P.clock += step; Te.year(P, P.settlements, step, false, null); } };
{ // 1
  const { P, sp } = world(), e = Lg.add(P, 'famine', { text: 'Famine at Testford', p: 7, pn: 'Tellers', t: 70, tn: 'Testford', c: [Lg.W('test')] });
  Me.remember(P, sp, 'famine', 'the famine at Testford', 2);
  Te.year(P, P.settlements, 1, false, null);
  const t = (sp.tellings || [])[0];
  check('A strong memory becomes a telling, linked to what the ledger recorded', t && t.base === 'the famine at Testford' && t.e === e, 'telling, linked', t ? `“${Te.say(sp, t)}” → entry ${t.e}` : 'none');
}
{ // 2
  let spoken = 0, written = 0, n = 0, threw = false;
  for (let k = 0; k < 40; k++) {
    for (const wr of [false, true]) {
      const { P, sp } = world({ sp: { id: 100 + k, skills: wr ? { language: { q: 1 }, writing: { q: 1 } } : { language: { q: 1 } } } });
      P.settlements.forEach(s => (s.sp = sp.id));
      Me.remember(P, sp, 'defeat', 'the war lost to the Raiders', 3);
      try { years(P, 100, 25); } catch (e) { threw = true; }
      const c = (sp.tellings || [])[0] ? sp.tellings[0].ch.length : 0; if (wr) written += c; else spoken += c;
    }
    n++;
  }
  num('tellings.changesSpoken', spoken / n); num('tellings.changesWritten', written / n);
  check('Retold for four generations, a spoken telling changes', spoken / n > 0.8, '> 0.8 changes a telling on average', (spoken / n).toFixed(2));
  check('Writing slows the change', written < spoken / 2, 'less than half', `${(written / n).toFixed(2)} written vs ${(spoken / n).toFixed(2)} spoken`);
  check("Retelling never draws from the planet's own stream", !threw, 'untouched', threw ? 'used' : 'untouched');
  const a = world(), b = world();
  for (const w of [a, b]) { Me.remember(w.P, w.sp, 'defeat', 'the war lost to the Raiders', 3); years(w.P, 150, 25); }
  check('The same world tells the same tale', JSON.stringify(a.sp.tellings) === JSON.stringify(b.sp.tellings), 'identical', Te.say(a.sp, a.sp.tellings[0]));
}
{ // 3
  for (const lore of [true, false]) {
    const { P, sp } = world({ sp: { lore } });
    Me.remember(P, sp, 'victory', 'the raids on Farholm', 1);
    years(P, 500, 25);
    const t = (sp.tellings || []).find(x => x.base === 'the raids on Farholm');
    check(lore ? 'With kept stories, a telling outlives its memory as a myth' : 'Without kept stories, a faded memory\'s telling is forgotten', lore ? !!(t && t.myth) : !t, lore ? 'a myth' : 'gone', t ? (t.myth ? 'myth: ' + Te.say(sp, t) : 'still told') : 'gone');
  }
}
{ // 4 + 5
  const { P, sp } = world();
  Me.remember(P, sp, 'famine', 'the famine at Testford', 2); P.year += 30; P.clock += 30;
  Me.remember(P, sp, 'famine', 'the famine at Littleby', 2);
  Te.year(P, P.settlements, 1, false, null);
  const b = (sp.beliefs || []).find(x => x.id === 'gods'), e = Lg.last(P, x => x.k === 'belief');
  check('Two famines told make a belief in angry gods', !!b, 'the gods are angry and must be fed', (sp.beliefs || []).map(x => x.name).join('; ') || 'none');
  check('…with a rite place in the greatest town', P.settlements[0].rite && P.settlements[0].rite.kind === 'gods' && !P.settlements[1].rite, 'a shrine at Testford', P.settlements[0].rite ? P.settlements[0].rite.name : 'none');
  check('…and a ledger entry quoting the tellings', e && e.c.filter(c => /they tell/.test(c.w)).length >= 2, '2 quoted tellings', e ? e.c.map(c => c.w).join(' | ') : 'none');
  check('A rite place calms its town', Wk.calm(P.settlements[0]) > 0 && Wk.calm(P.settlements[1]) === 0, 'calm > 0 there only', `${Wk.calm(P.settlements[0])} vs ${Wk.calm(P.settlements[1])}`);
  const ch = { id: 9, beliefs: [{ id: 'chosen' }] }, fr = { id: 10, beliefs: [{ id: 'strangers' }] };
  check('A chosen people is bolder; one that fears strangers learns from them slowly', Te.boldBonus(ch) === 0.1 && Te.learnMult(fr) === 0.5 && Te.boldBonus(fr) === 0, '+0.1 boldness; half the learning', `${Te.boldBonus(ch)}, ${Te.learnMult(fr)}`);
}
{ // 6
  const { P, sp } = world(), e = Lg.add(P, 'conquest', { text: 'Testford was taken by the Raiders', p: 7, t: 70, tn: 'Testford', c: [Lg.W('test')] });
  Me.remember(P, sp, 'lost', 'the taking of Testford by the Raiders', 3);
  years(P, 200, 25);
  const ab = Te.about(P, e);
  check('The Story can set what they say beside what was recorded', ab.length === 1 && ab[0].people === 'Tellers', 'one telling about the entry', ab[0] ? `recorded: "${Lg.get(P, e).text}"; they say: "${ab[0].now}"` : 'none');
}
{ // 7
  const p = openFixture('settled.s2w.txt').cur; p.sliced = false; { const q = new S.Planet(Object.assign({}, S.DEFAULTS, { seed: 4 })); p.rs = q.rs.slice(); }
  p.runYears(300);
  const tellers = p.animals.filter(a => (a.tellings || []).length), all = tellers.flatMap(a => a.tellings), changed = all.filter(t => t.ch.length), bel = tellers.filter(a => (a.beliefs || []).length);
  num('tellings.peoples', tellers.length); num('tellings.total', all.length); num('tellings.changed', changed.length); num('tellings.believers', bel.length);
  check('Over 300 years peoples tell, retell and believe', tellers.length > 0 && changed.length > 0 && bel.length > 0, 'tellings, changed ones, a belief', `${tellers.length} peoples, ${all.length} tellings (${changed.length} changed), ${bel.length} with beliefs: ${bel.map(a => a.name + ': ' + a.beliefs.map(b => b.name).join(', ')).join('; ')}`);
}
done();
