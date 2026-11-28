// Build 75b: every plant, animal and fungus gets a name of its own and a Latin one (names.js).
const T = require('./lib.js'), { check, done, S, Saves, GAME } = T;
const N = require(GAME + '/names.js');
const OLD = ['Woolback', 'Gripper', 'Rotcap', 'Rootweb', 'Blight'];
const world = seed => { S.Planet.OFF_SUCCESSION = true; try { return new S.Planet(Object.assign({}, S.DEFAULTS, { seed })); } finally { S.Planet.OFF_SUCCESSION = false; } };
const all = p => [...p.species, ...p.animals, ...p.fungi];
{ const a = world(3), b = world(4), a2 = world(3), na = all(a).map(x => x.name), nb = all(b).map(x => x.name);
  check('Each world names its life afresh', na.join() !== nb.join() && !na.some(n => OLD.includes(n)), 'different names, none of the old fixed ones', `${na.slice(0, 4).join(', ')} / ${nb.slice(0, 4).join(', ')}`);
  check('The same world gives the same names', all(a2).map(x => x.latin).join() === all(a).map(x => x.latin).join(), 'identical', all(a).slice(0, 3).map(x => x.latin).join(', '));
  check('Every one has a Latin name of two words, the genus capitalized', all(a).every(x => /^[A-Z][a-z]+ [a-z]+$/.test(x.latin || '')), 'Genus species', all(a).map(x => x.latin).slice(0, 5).join('; ')); }
{ const strip = p => { const s = structuredClone(p.snapshot()); for (const k of ['species', 'animals', 'fungi']) for (const x of s[k] || []) { delete x.name; delete x.latin; delete x.genus; delete x.gender; delete x.parentName; for (const l of x.log || []) l.text = ''; } delete s.stageMs; delete s.ledger; delete s.histNames; return Saves.hash({ x: s }); };
  const a = world(7); S.Planet.OFF_NAMES = true; let b; try { b = world(7); } finally { S.Planet.OFF_NAMES = false; }
  a.sliced = b.sliced = false; a.runYears(3); S.Planet.OFF_NAMES = true; try { b.runYears(3); } finally { S.Planet.OFF_NAMES = false; }
  check("Naming changes nothing else in the world (it never draws from the planet's stream)", strip(a) === strip(b), 'equal once names are set aside', strip(a) === strip(b) ? 'equal' : 'differs'); }
{ const par = Object.assign({ id: 1, land: true, diet: 'herb', L: { size: 1 }, g: { tOpt: 12 } }); Object.assign(par, N.name('animal', 9, par, null));
  let same = 0, clash = 0, moved = 0;
  for (let i = 2; i < 60; i++) { const kid = { id: i, land: true, diet: i % 5 ? 'herb' : 'carn', L: { size: 1 }, g: { tOpt: 12 } }, n = N.name('animal', 9, kid, par);
    if (kid.diet === 'herb' && n.genus === par.genus) same++; if (kid.diet === 'carn' && n.genus !== par.genus) moved++; if (n.latin === par.latin) clash++; }
  check('A daughter of the same kind keeps its parent\'s genus; one that changes its diet gets a new genus', same === 47 && moved === 11, '47 kept, 11 new', `${same} kept, ${moved} new`);
  check('No daughter takes its parent\'s whole name', clash === 0, '0', clash); }
{ let bad = 0, n = 0;
  for (let i = 1; i < 400; i++) { const sp = { id: i, land: i % 2 === 0, diet: 'herb', L: { size: 2 }, g: { tOpt: 12 }, wits: 0.2 }, r = N.name('animal', 11, sp, null), ep = r.latin.split(' ')[1];
    for (const forms of Object.values(N.ADJ)) { const at = forms.indexOf(ep); if (at < 0 || forms[0] === forms[1]) continue; n++; if (forms[{ m: 0, f: 1, n: 2 }[r.gender]] !== ep) bad++; } }
  check('Latin adjectives agree with their genus (magnus, magna, magnum)', bad === 0, '0 disagreements', `${bad} of ${n} checked`); }
done();
