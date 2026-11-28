// Build 67: towns grow their own shape.
//  1. A wall no one needs (no raiders in living memory, no war) is not paid for, and after 80 years falls into ruin, with the reason in the ledger.
//  2. A wall raiders still come to is kept up from the treasury, and grows a tower each year they come.
//  3. A ruined part no longer counts: the town's works are not raised back from it.
//  4. Peoples lean their own way: the same troubles, different works (taste spread across peoples).
//  5. Over a long run on the realms world, peoples end with different mixes of works.
//  6. Great works are composed of parts: two peoples raising the same form raise different things, named and costed by their parts.
const T = require('./lib.js'), { check, num, done, openFixture, GAME } = T;
const Wk = require(GAME + '/works.js'), Wn = require(GAME + '/wonders.js'), Lg = require(GAME + '/ledger.js');
const why = e => e.c.map(Lg.causeText).join('; ');
const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return x && y ? d / Math.sqrt(x * y) : 1; };

/* a lone walled town, for the upkeep cases */
const town = over => Object.assign({ id: 9001, name: 'Testford', sp: 1, size: 800, realm: 77, parts: [{ kind: 'wall', mat: 'stone', towers: 6, label: 'a stone wall with 6 towers', year: 0 }], hh: [{ id: 1, w: 0, k: 1 }], works: { walls: 3, stores: 0, worship: 0, roads: 0, health: 0, court: 0 } }, over || {});
const world = (st, purse, war) => ({ year: 1000, realms: [{ id: 77, name: 'Test Realm', purse, spent: {} }], settlements: [st], ledger: { n: 0, e: [] } });
const H = war => ({ atWar: () => !!war, byId: new Map([[1, { id: 1, name: 'Testers' }]]), ev: () => {} });

{ // 1 + 3: no raiders for 500 years
  const st = town({ lastRaid: 500 }), P = world(st, 1e6, false);
  for (let i = 0; i < 9; i++) { Wk.upkeep(P, [st], 10, H(false)); P.year += 10; }
  const e = Lg.all(P).filter(x => x.k === 'decayed');
  check('An unneeded wall falls into ruin after 80 unpaid years', st.works.walls === 2 && !!st.parts[0].ruin, 'walls 3 → 2, wall part a ruin', `walls ${st.works.walls}, ruin ${st.parts[0].ruin || 'no'}`);
  check('The ruin is in the ledger with its reason (years since raiders came)', e.length === 1 && e[0].c.some(c => c.f === 'quiet'), '1 entry, cause "quiet"', `${e.length} entries${e[0] ? ': ' + why(e[0]) : ''}`);
  Wk.fromParts(st);
  check('A ruined wall does not raise the works back', st.works.walls === 2, 'still 2', st.works.walls);
  check('The treasury kept its money', P.realms[0].purse === 1e6, 'unspent', P.realms[0].purse);
}
{ // 2: raiders still come
  const st = town({ lastRaid: 1000 }), P = world(st, 1e6, false);
  for (let i = 0; i < 10; i++) { st.lastRaid = P.year; Wk.upkeep(P, [st], 10, H(false)); P.year += 10; }
  check('A wall raiders still come to is kept up', st.works.walls === 3 && !st.parts[0].ruin && P.realms[0].purse < 1e6, 'walls 3, paid', `walls ${st.works.walls}, spent ${Math.round(1e6 - P.realms[0].purse)}`);
  check('It grows a tower in each raided span', st.parts[0].towers === 16, '6 → 16 towers', st.parts[0].towers);
}
{ // the same, but the treasury is empty: a needed wall still decays, for want of money
  const st = town({ lastRaid: 1000 }), P = world(st, 0, true);
  for (let i = 0; i < 9; i++) { st.lastRaid = P.year; Wk.upkeep(P, [st], 10, H(true)); P.year += 10; }
  const e = Lg.all(P).filter(x => x.k === 'decayed');
  check('An empty treasury lets even a needed wall fall, and says so', st.works.walls === 2 && e.length === 1 && /treasury/.test(why(e[0])), 'ruin, cause the treasury', e[0] ? why(e[0]) : 'no entry');
}
{ // 4: taste
  const L = []; for (let id = 1; id <= 20; id++) L.push(Wk.lean({ id, name: 'p' + id }, 'walls'));
  const lo = Math.min(...L), hi = Math.max(...L);
  check('Peoples lean their own way about walls', hi - lo > 0.4 && lo >= 0.7 && hi <= 1.3, 'spread > 0.4 within 0.7–1.3', `${lo.toFixed(2)}–${hi.toFixed(2)}`);
}
{ // 5: a long run
  const f = openFixture('realms.s2w.txt'), p = f.cur; p.sliced = false;
  const n0 = p.ledger ? p.ledger.n : 0;
  p.runYears(150);
  const by = new Map();
  for (const s of p.settlements) { const w = s.works || {}; const v = by.get(s.sp) || [0, 0, 0, 0, 0, 0]; Wk.ORDER.forEach((l, i) => (v[i] += w[l] || 0)); by.set(s.sp, v); }
  const vs = [...by.values()].filter(v => v.reduce((a, b) => a + b, 0) >= 3);
  let minCos = 1; for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) minCos = Math.min(minCos, cosine(vs[i], vs[j]));
  const built = Lg.all(p).filter(e => e.k === 'built' && e.id > n0).length, ruins = Lg.all(p).filter(e => e.k === 'decayed' && e.id > n0).length;
  num('shape.peoples', vs.length); num('shape.minCos', +minCos.toFixed(3)); num('shape.built', built); num('shape.ruins', ruins);
  check('Peoples end with different mixes of works (150 years, realms world)', vs.length < 2 || minCos < 0.97, 'least-alike pair cosine < 0.97', `${vs.length} peoples with works, least alike ${minCos.toFixed(3)}; ${built} built, ${ruins} fell to ruin`);
  check('What is built is recorded', built > 0, '> 0 built entries', built);
}
{ // 6: great works from parts
  const F = Wn.byId('pyramid'), combos = new Set(); let named = 0, dearer = 0;
  for (let id = 1; id <= 20; id++) {
    const sp = { id, name: 'p' + id, skills: { tools: 1, metal: 1, farming: 1, wheel: 1 }, lore: 1 }, parts = Wn.compose(sp, F, 'rise', 0.5, { stone: true, state: true });
    combos.add(parts.base + '/' + parts.crown + '/' + parts.face);
    const w = { form: 'pyramid', scale: 1, parts, town: 'X' }; if (Wn.title(w).length > Wn.title({ form: 'pyramid', scale: 1, town: 'X' }).length) named++;
    if (parts.extra > 0) dearer++;
  }
  check('The same form, raised by 20 peoples, comes out as different works', combos.size >= 4, '≥ 4 different compositions', combos.size);
  check('Each is named by its parts', named === dearer && named > 0, 'every composed work has its parts in its name', `${named} of ${dearer}`);
  const wall = Wn.compose({ id: 3, name: 'x', skills: { tools: 1 } }, Wn.byId('wall'), 'secure', 0.1, { stone: true });
  check('A great wall stands on nothing and wears no crown', wall.base === 'ground' && wall.crown === 'none', 'ground, none', wall.base + ', ' + wall.crown);
}
done();
