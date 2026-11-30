// EXTINCT-001: why a plant, fungus or animal left the world, recorded when it happened.
//   node tests/t_extinct_cause.js
// The record is bookkeeping only: with the ledger off the world is unchanged. A group wipe writes one entry and every
// descendant finds it through the group the death archive already stores; past the 256-record window the link is gone
// and Why? falls back to the yearly record. The Chronicle counts the lineages lost, not the entries written.
const path = require('path'), fs = require('fs');
const T = require('./lib.js');
const { check, num, done, S, Saves, GAME } = T;
const Lg = require(GAME + '/ledger.js'), Ch = require(GAME + '/chronicle.js');
globalThis.Ledger = Lg; // sim.js and story.js both read the ledger through this global in a page
const OFF = S.Planet.OFF_SUCCESSION;
S.Planet.OFF_SUCCESSION = true; // the tests need lineages at year 0, not the succession wait

/* a small world with its founders, one year in so the climate, shares and suitability are computed */
const small = seed => { const p = new S.Planet(Object.assign({}, S.DEFAULTS, { seed }), 48, 24); p.runYears(1); p.sliced = true; return p; };
const entries = P => Lg.entries(P);
const of = (P, id) => Lg.last(P, e => e.k === 'extinct' && e.p === id);
const says = (e, f) => (e.c || []).find(c => c.f === f);
const strip = q => { const s = structuredClone(q.snapshot()); delete s.ledger; delete s.stageMs; return Saves.hash({ x: s }); };
const landCell = P => { for (let i = 0; i < P.N; i++) if (P.elev[i] > 0) return i; return -1; };
const waterCell = P => { for (let i = 0; i < P.N; i++) if (P.elev[i] <= 0) return i; return -1; };
/* fill a kingdom to its cap with real lineages made by the model, all old enough to be displaced and all at 0.2 % */
const fillTo = (P, key, want, make, proto) => {
  while (P[key].length < want) { const c = make(proto); c.born = P.year - 20; c.share = 0.002; P[key].push(c); }
  for (const s of P[key]) if (s.share > 0.002) s.share = 0.002;
};
const displaced = e => e && e.k === 'extinct' && e.d && e.d.by;
/* call the real evolutionary pathway until it displaces something; report the entry and the state just before the call */
const driveEvo = (P, list, call, tries) => {
  for (let n = 0; n < tries; n++) {
    const before = list().map(s => ({ id: s.id, share: s.share, born: s.born, peopleOf: !!s.peopleOf }));
    const n0 = Lg.all(P, displaced).length;
    call();
    const now = Lg.all(P, displaced);
    if (now.length > n0) return { e: now[0], calls: n + 1, added: now.length - n0, before };
  }
  return { e: null, calls: tries, added: 0, before: [] };
};
/* the lineage the pathway removed must have been in the rarest class (every constructed lineage sits at 0.2 %),
 * old enough to be displaced, and not a people */
const rarestClass = (before, id, year) => {
  const rec = before.find(x => x.id === id);
  return !!rec && rec.share <= 0.0021 && year - rec.born >= 10 && !rec.peopleOf;
};

/* 1 + 2. a lineage that withers writes exactly one entry, with the trigger, its end share and a suitability share */
{
  const P = small(11), sp = P.species[0], n0 = entries(P).length;
  sp.share = 0; sp.low = 3; // the rule: four years under 1 in 10,000
  P.evolvePlants();
  const e = of(P, sp.id);
  check('a withering plant writes one extinction entry', !!e && entries(P).length === n0 + 1, `1 entry, p = ${sp.id}`, `${entries(P).length - n0} entries${e ? ', p = ' + e.p : ''}`);
  check('the entry names the lineage and keeps its id', !!e && e.pn === sp.name && e.text === `${sp.name} died out`, `${sp.name} died out`, e ? e.text : 'none');
  check('the four-year trigger is recorded', !!e && (e.c || []).some(c => c.w && /four years running/.test(c.w)), 'a four-year cause', e ? JSON.stringify(e.c) : 'none');
  check('the end share is recorded', !!e && !!says(e, 'share') && says(e, 'share').v === 0, 'share 0', e ? JSON.stringify(says(e, 'share')) : 'none');
  const fit = e && says(e, 'suitability');
  check('suitability is recorded as a share of land, in per cent', !!fit && fit.v > 0 && fit.v <= 100 && fit.u === '%', 'a percentage in 0…100', fit ? `${fit.v}${fit.u}` : 'none');
  check('and it is described as suitable conditions, never as the climate', !!fit && /suitable conditions/.test(fit.w) && /at least 0\.15/.test(fit.w) && !/climate/i.test(fit.w), 'suitable conditions at 0.15, no climate', fit ? fit.w : 'none');
  check('no cause in the entry claims a climate verdict', !!e && (e.c || []).every(c => !/climate/i.test(c.w || '')), 'no "climate"', e ? JSON.stringify(e.c.map(c => c.w)) : 'none');

  const F = small(12), fu = F.fungi[0], f0 = entries(F).length;
  fu.share = 0; fu.low = 3;
  F.evolveFungi();
  const fe = of(F, fu.id);
  check('a withering fungus writes its own entry', !!fe && fe.pn === fu.name && entries(F).length === f0 + 1, `1 entry for ${fu.name}`, `${entries(F).length - f0} entries${fe ? ', ' + fe.text : ''}`);
  check('and its suitability factor is present too', !!fe && !!says(fe, 'suitability'), 'a suitability cause', fe ? JSON.stringify(says(fe, 'suitability')) : 'none');
}

/* 3. no fabrication: when no land is suitable the factor is left out, and nothing is invented in its place */
{
  const P = small(17), sp = P.species[1];
  sp.suit.fill(0);
  check('no suitable land measures as 0%', P.suitableShare(sp) === 0, '0', P.suitableShare(sp));
  sp.share = 0; sp.low = 3;
  P.evolvePlants();
  const e = of(P, sp.id);
  check('a wither with no suitable land records no suitability factor', !!e && !says(e, 'suitability'), 'omitted', e ? JSON.stringify((e.c || []).map(c => c.f || c.w)) : 'none');
  check('and still says nothing about a cause it cannot show', !!e && (e.c || []).every(c => !/climate|killed|because/i.test(c.w || '')), 'no claim', e ? JSON.stringify(e.c) : 'none');
}

/* 4. displacement at the cap, and by a lineage the player set down: both lineages are named */
{
  const P = small(19), victim = P.species[0], by = P.species[1];
  victim.share = 0.004;
  P.noteExtinction(victim, 'plant', 'cap', { by, cap: 14, why: 'and a newcomer with a new part took the rarest place' });
  const e = of(P, victim.id);
  check('a cap displacement names both lineages', !!e && e.text === `${victim.name} was crowded out by ${by.name}`, `${victim.name} was crowded out by ${by.name}`, e ? e.text : 'none');
  check('the displacing lineage is kept as a number on the entry', !!e && e.d && e.d.by === by.id, by.id, e && e.d ? e.d.by : 'none');
  check('the cause states the full world and the live cap', !!e && (e.c || []).some(c => c.w === 'the world was full: 14 plant lineages, and a newcomer with a new part took the rarest place'), 'cap 14', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
  check('the victim’s share at the end is recorded', !!e && !!says(e, 'share') && says(e, 'share').v === 0.004, '0.004', e ? JSON.stringify(says(e, 'share')) : 'none');

  P.noteExtinction(victim, 'plant', 'design', { by, cap: 14 });
  const d = of(P, victim.id);
  check('a lineage the player set down says so', !!d && d.text === `${victim.name} was displaced by ${by.name}, a lineage you set down`, 'says "you set down"', d ? d.text : 'none');
  check('its cause states the cap without claiming an innovation', !!d && (d.c || []).some(c => c.w === 'the world was full: 14 plant lineages'), 'cap 14, no why', d ? JSON.stringify((d.c || []).map(c => c.w)) : 'none');
}

/* 5. the animal paths record the same way: displacement at 12, withering unchanged */
{
  const P = small(23), victim = P.animals[0], by = P.animals[1] || { id: 999, name: 'Newcomer' };
  victim.share = 0.01;
  P.noteExtinction(victim, 'animal', 'cap', { by, cap: 12 });
  const e = of(P, victim.id);
  check('an animal crowded out at the cap is recorded', !!e && e.text === `${victim.name} was crowded out by ${by.name}`, 'names both', e ? e.text : 'none');
  check('and the cause states the animal cap', !!e && (e.c || []).some(c => c.w === 'the world was full: 12 animal lineages'), 'cap 12', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
  P.noteExtinction(victim, 'animal', 'design', { by, cap: 12 });
  check('an animal displaced by a design says "you set down"', (of(P, victim.id) || {}).text === `${victim.name} was displaced by ${by.name}, a lineage you set down`, 'says "you set down"', (of(P, victim.id) || {}).text);
  /* A1 itself, run: the existing animal-wither entry must be exactly what it was before this change */
  const A = small(41), a = A.animals[0];
  a.share = 0; a.low = 3;
  A.evolveAnimals();
  const ae = of(A, a.id);
  check('A1 still writes exactly its existing entry', !!ae && ae.text === `${a.name} died out` && !ae.d && (ae.c || []).length === 2, 'the old wording, two causes, no numbers', JSON.stringify(ae));
  check('A1 still measures the planet, not the land', !!ae && (ae.c || []).some(c => c.w === 'fewer than 1 in 10,000 of the planet for four years running') && (ae.c || []).some(c => c.w === 'its share of the planet at the end'), 'planet wording', JSON.stringify((ae.c || []).map(c => c.w)));
  /* and its block is not routed through the helper */
  const src = fs.readFileSync(path.join(GAME, 'sim.js'), 'utf8');
  const a1 = "Lg.F('share', sp.share, 'its share of the planet at the end')";
  const i = src.indexOf(a1);
  check('A1 still writes its own entry, unchanged', i > 0 && src.indexOf('fewer than 1 in 10,000 of the planet for four years running') > 0 && src.slice(Math.max(0, i - 700), i).indexOf('noteExtinction') < 0, 'the A1 block as it was', i > 0 ? 'present, no helper call' : 'missing');
}

/* 5b. the six displacement pathways themselves, not the helper: each must name the lineage the code actually removed,
 * the newcomer it actually added, and the live cap. Constructed worlds are filled with real lineages at the cap. */
{
  const P = small(52), par = P.species[0];
  fillTo(P, 'species', 14, p => P.makeSpecies(p.g, Object.assign({}, p.L), p.type, null), par);
  const { e, calls, added, before } = driveEvo(P, () => P.species, () => P.evolvePlants(), 80);
  const by = e && P.species.find(s => s.id === e.d.by);
  check('plant evolution displacement is written by the real pathway', !!e, 'one entry', e ? `after ${calls} calls` : 'none after 80 calls');
  check('plant evo: exactly one entry for that displacement', added === 1, '1', added);
  check('plant evo: the lineage removed is the one the entry names', !!e && !P.species.some(s => s.id === e.p) && P.deadLines.chain.some(c => c.id === e.p && c.died === P.year), 'gone, archived this year', e ? e.p : 'none');
  check('plant evo: the victim was in the rarest class and old enough to be displaced', !!e && rarestClass(before, e.p, P.year), 'share ≤ 0.2 %, born ≥ 10 years back', e ? e.p : 'none');
  check('plant evo: the entry names the newcomer the pathway added', !!e && !!by && e.text === `${e.pn} was crowded out by ${by.name}`, 'victim crowded out by newcomer', e ? e.text : 'none');
  check('plant evo: the cap in the entry is the live cap of 14', !!e && P.species.length === 14 && (e.c || []).some(c => c.w && c.w.indexOf('the world was full: 14 plant lineages') === 0), '14 plant lineages', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}
{
  const P = small(51), par = P.species[0];
  fillTo(P, 'species', 14, p => P.makeSpecies(p.g, Object.assign({}, p.L), p.type, null), par);
  P.species[1].share = 0.0005;
  const victim = P.species.filter(s => s !== par).slice().sort((a, b) => a.share - b.share)[0];
  const n0 = entries(P).length, r = P.designAt(landCell(P), par.id, Object.assign({}, par.L), par.type);
  const e = Lg.last(P, x => x.k === 'extinct'), made = P.species[P.species.length - 1];
  check('plant design displacement is written by the real pathway', r.ok === true && entries(P).length === n0 + 1 && !!e, 'ok + one entry', JSON.stringify(r));
  check('plant design: the entry names the lineage the pathway removed', !!e && !!victim && e.p === victim.id, victim && victim.id, e ? e.p : 'none');
  check('plant design: the entry names the lineage that was set down', !!e && e.text === `${e.pn} was displaced by ${made.name}, a lineage you set down` && e.d.by === made.id, made.name, e ? e.text : 'none');
  check('plant design: the cause states the live cap of 14', !!e && (e.c || []).some(c => c.w === 'the world was full: 14 plant lineages'), 'cap 14', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}
{
  const P = small(54), par = P.fungi[0];
  fillTo(P, 'fungi', 10, p => P.makeFungus(p.g, Object.assign({}, p.L), p.mode, null), par);
  const { e, calls, added, before } = driveEvo(P, () => P.fungi, () => P.evolveFungi(), 300);
  const by = e && P.fungi.find(f => f.id === e.d.by);
  check('fungus evolution displacement is written by the real pathway', !!e, 'one entry', e ? `after ${calls} calls` : 'none after 300 calls');
  check('fungus evo: exactly one entry for that displacement', added === 1, '1', added);
  check('fungus evo: the lineage removed is the one the entry names', !!e && !P.fungi.some(f => f.id === e.p) && P.deadLines.chain.some(c => c.id === e.p && c.died === P.year), 'gone, archived this year', e ? e.p : 'none');
  check('fungus evo: the victim was in the rarest class and old enough to be displaced', !!e && rarestClass(before, e.p, P.year), 'share ≤ 0.2 %, born ≥ 10 years back', e ? e.p : 'none');
  check('fungus evo: the entry names the newcomer the pathway added', !!e && !!by && e.text === `${e.pn} was crowded out by ${by.name}`, 'victim crowded out by newcomer', e ? e.text : 'none');
  check('fungus evo: the cap in the entry is the live cap of 10', !!e && P.fungi.length === 10 && (e.c || []).some(c => c.w && c.w.indexOf('the world was full: 10 fungus lineages') === 0), '10 fungus lineages', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}
{
  const P = small(53), par = P.fungi[0];
  fillTo(P, 'fungi', 10, p => P.makeFungus(p.g, Object.assign({}, p.L), p.mode, null), par);
  P.fungi[1].share = 0.0005;
  const victim = P.fungi.filter(s => s !== par).slice().sort((a, b) => a.share - b.share)[0];
  const n0 = entries(P).length, r = P.designFungusAt(landCell(P), par.id, Object.assign({}, par.L), par.mode);
  const e = Lg.last(P, x => x.k === 'extinct'), made = P.fungi[P.fungi.length - 1];
  check('fungus design displacement is written by the real pathway', r.ok === true && entries(P).length === n0 + 1 && !!e, 'ok + one entry', JSON.stringify(r));
  check('fungus design: the entry names the lineage the pathway removed', !!e && !!victim && e.p === victim.id, victim && victim.id, e ? e.p : 'none');
  check('fungus design: the entry names the lineage that was set down', !!e && e.text === `${e.pn} was displaced by ${made.name}, a lineage you set down` && e.d.by === made.id, made.name, e ? e.text : 'none');
  check('fungus design: the cause states the live cap of 10', !!e && (e.c || []).some(c => c.w === 'the world was full: 10 fungus lineages'), 'cap 10', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}
{
  const P = small(56), par = P.animals[0];
  fillTo(P, 'animals', 12, p => P.makeAnimal(p.g, Object.assign({}, p.L), p.diet, null), par);
  const { e, calls, added, before } = driveEvo(P, () => P.animals, () => P.evolveAnimals(), 400);
  const by = e && P.animals.find(a => a.id === e.d.by);
  check('animal evolution displacement (A2) is written by the real pathway', !!e, 'one entry', e ? `after ${calls} calls` : 'none after 400 calls');
  check('animal evo: exactly one entry for that displacement', added === 1, '1', added);
  check('animal evo: the lineage removed is the one the entry names', !!e && !P.animals.some(a => a.id === e.p) && P.deadLines.chain.some(c => c.id === e.p && c.died === P.year), 'gone, archived this year', e ? e.p : 'none');
  check('animal evo: the victim was in the rarest class and old enough to be displaced', !!e && rarestClass(before, e.p, P.year), 'share ≤ 0.2 %, born ≥ 10 years back', e ? e.p : 'none');
  check('animal evo: the entry names the newcomer the pathway added', !!e && !!by && e.text === `${e.pn} was crowded out by ${by.name}`, 'victim crowded out by newcomer', e ? e.text : 'none');
  check('animal evo: the cap in the entry is the live cap of 12', !!e && P.animals.length === 12 && (e.c || []).some(c => c.w === 'the world was full: 12 animal lineages'), '12 animal lineages', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}
{
  const P = small(55), par = P.animals[0];
  fillTo(P, 'animals', 12, p => P.makeAnimal(p.g, Object.assign({}, p.L), p.diet, null), par);
  P.animals[1].share = 0.0005;
  const victim = P.animals.filter(s => s !== par).slice().sort((a, b) => a.share - b.share)[0];
  const n0 = entries(P).length, r = P.designAnimalAt(par.land ? landCell(P) : waterCell(P), par.id, Object.assign({}, par.L), par.diet);
  const e = Lg.last(P, x => x.k === 'extinct'), made = P.animals[P.animals.length - 1];
  check('animal design displacement (A3) is written by the real pathway', r.ok === true && entries(P).length === n0 + 1 && !!e, 'ok + one entry', JSON.stringify(r));
  check('animal design: the entry names the lineage the pathway removed', !!e && !!victim && e.p === victim.id, victim && victim.id, e ? e.p : 'none');
  check('animal design: the entry names the lineage that was set down', !!e && e.text === `${e.pn} was displaced by ${made.name}, a lineage you set down` && e.d.by === made.id, made.name, e ? e.text : 'none');
  check('animal design: the cause states the live cap of 12', !!e && (e.c || []).some(c => c.w === 'the world was full: 12 animal lineages'), 'cap 12', e ? JSON.stringify((e.c || []).map(c => c.w)) : 'none');
}

/* 6 + 7. a player wipe: one entry for the group, and the archive keeps the group on every descendant */
{
  const P = small(13);
  let k = -1; for (let i = 0; i < P.N; i++) if (P.elev[i] > 0) { k = i; break; }
  const top = P.species[0], kids = P.species.slice(1, 3);
  top.cover[k] = 0.5;
  for (const kid of kids) { kid.parent = top.id; kid.cover[k] = 0.1; }
  const n0 = entries(P).length, gone = P.killLineageAt(k);
  const ex = entries(P).filter(e => e.k === 'extinct' && gone.includes(e.pn));
  const e = Lg.last(P, x => x.k === 'extinct' && x.d && x.d.group === top.id);
  check('a group wipe writes one entry, not one per lineage', gone.length >= 3 && ex.length === 1 && entries(P).length === n0 + 1, '1 entry', `${ex.length} entries for ${gone.length} lineages`);
  check('the entry is the top lineage’s and names the group', !!e && e.p === top.id && e.d.group === top.id, `p = group = ${top.id}`, e ? `p ${e.p}, group ${e.d.group}` : 'none');
  check('and records how many lineages were lost', !!e && e.d.lineages === gone.length, gone.length, e && e.d ? e.d.lineages : 'none');
  check('the text states that descendants went with it', !!e && e.text === `${top.name} and its descendants were wiped out`, 'says descendants', e ? e.text : 'none');
  const groupCause = e && says(e, 'lineages');
  check('the toll is a recorded cause, with its unit and meaning', !!groupCause && groupCause.v === gone.length && /lineages lost/.test(groupCause.w), 'lineages lost', groupCause ? `${groupCause.v} ${groupCause.w}` : 'none');
  const recs = P.deadLines.chain.filter(c => gone.includes(c.name));
  check('every removed descendant is in the death archive', recs.length === gone.length, gone.length, recs.length);
  check('and each archive record carries the group the wipe used', recs.every(c => c.group === top.id), `all group ${top.id}`, JSON.stringify(recs.map(c => [c.name, c.group])));
}

/* 8 + 9. Why? resolves a descendant to the group entry, and falls back honestly once the record is evicted */
{
  global.window = global; // story.js is a page file: it reads window.Ledger and window.Story
  global.document = { getElementById: () => null, addEventListener: () => {}, body: {}, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {}, appendChild() {} }) };
  global.MutationObserver = class { observe() {} disconnect() {} };
  const st = global.setTimeout, si = global.setInterval;
  global.setTimeout = () => 0; global.setInterval = () => 0;
  require(path.join(GAME, 'story.js'));
  global.setTimeout = st; global.setInterval = si;
  const Story = global.Story;

  const P = small(29);
  let k = -1; for (let i = 0; i < P.N; i++) if (P.elev[i] > 0) { k = i; break; }
  const top = P.species[0];
  top.cover[k] = 0.5;
  for (const kid of P.species.slice(1, 4)) { kid.parent = top.id; kid.cover[k] = 0.1; }
  P.killLineageAt(k);
  const e = Lg.last(P, x => x.k === 'extinct' && x.d && x.d.group === top.id);
  const kid = P.deadLines.chain.find(c => c.id !== top.id && c.group === top.id);
  check('the wipe left a descendant to ask about', !!kid && !!e, 'a descendant with a group', kid ? kid.name : 'none');
  const r = Story.explain(P, { type: 'plant', id: kid.id });
  check('a descendant’s Why? returns the group’s recorded entry', !!r && r.recorded === true && r.title === e.text, 'recorded group entry', r ? `${r.recorded ? 'recorded' : 'inferred'}: ${r.title}` : 'none');
  check('the entry’s causes come through as evidence', !!r && (r.steps || []).some(s => String(s.text || '').indexOf(e.text) === 0) && (r.steps || []).some(s => /you wiped them out/.test(s.text || '')), 'the entry and its cause as steps', r ? JSON.stringify((r.steps || []).map(s => s.text)) : 'none');
  check('no per-descendant entry was written for it', entries(P).filter(x => x.k === 'extinct' && x.p === kid.id).length === 0, 'none', entries(P).filter(x => x.k === 'extinct' && x.p === kid.id).length);

  P.deadLines.chain = P.deadLines.chain.filter(c => c.id !== kid.id); // as the 256-record ring does to old deaths
  let fell = null, threw = null;
  try { fell = Story.explain(P, { type: 'plant', id: kid.id }); } catch (err) { threw = String(err && err.message); }
  check('with the archive record gone, Why? falls back without throwing', !threw && !!fell && fell.recorded !== true, 'an inferred answer', threw ? 'threw: ' + threw : fell ? `inferred${fell.none ? ' (no clear cause)' : ''}` : 'nothing');
  check('and the fallback does not invent a wipe', !threw && !!fell && !/wiped out/i.test(fell.title || ''), 'no wipe claim', threw ? threw : fell ? fell.title : 'none');
}

/* 10. the Chronicle counts the lineages lost, not the entries written */
{
  const one = [{ k: 'extinct', text: 'A died out', y: 10 }];
  const wipe = [{ k: 'extinct', text: 'B and its descendants were wiped out', y: 11, d: { group: 2, lineages: 5 } }];
  const both = one.concat(wipe);
  const say = es => Ch.chapter(es).join(' ');
  check('one ordinary extinction keeps its own sentence', say(one) === 'A died out.', 'A died out.', say(one));
  check('a wipe of five counts as five lineages', /\(5 lineages\)/.test(say(wipe)) && !/1 lineage/.test(say(wipe)), '(5 lineages)', say(wipe));
  check('and keeps the top lineage’s sentence', say(wipe) === 'B and its descendants were wiped out (5 lineages).', 'the named sentence + toll', say(wipe));
  check('one death plus a wipe of five is six, not seven', /6 lineages died out/.test(say(both)), '6 lineages died out.', say(both));
  check('the group entry is not also counted as one lineage', !/7 lineages/.test(say(both)) && !/6 lineages/.test(say(one)), 'no double count', say(both));
  check('no extinction entries produce no extinction sentence', !/died out|lineages/.test(say([])), 'no sentence', JSON.stringify(say([])));
  const three = both.concat([{ k: 'extinct', text: 'C died out', y: 12 }]);
  check('three entries, one of them a wipe of five, total seven', /7 lineages died out/.test(say(three)), '7', say(three));
}

/* 11. the ledger off writes nothing, and the world is identical either way */
{
  const P = small(31);
  P.sliced = false;
  P.species[0].share = 0; P.species[0].low = 3; // so the first year of the comparison withers a lineage, on both worlds
  const snap = JSON.stringify(Saves.toTree(P.snapshot()));
  const fromSnap = () => { const q = S.Planet.restore(Saves.fromTree(JSON.parse(snap), [])); q.sliced = false; return q; };
  const A = fromSnap(), B = fromSnap();
  A.evolvePlants(); // the forced wither: one entry here, none on the ledger-off copy, and the same draws either way
  Lg.OFF.all = true;
  const before = entries(B).length, threw = (() => { try { B.noteExtinction(B.species[0], 'plant', 'wither'); return null; } catch (e) { return String(e && e.message); } })();
  const after = entries(B).length;
  B.evolvePlants();
  B.runYears(12);
  Lg.OFF.all = false;
  A.runYears(12);
  check('with the ledger off the helper writes nothing', !threw && after === before, 'no new entries', threw || `${after - before} entries`);
  check('the comparison world really did record an extinction with the ledger on', entries(A).some(e => e.k === 'extinct'), '≥ 1 extinction entry', entries(A).filter(e => e.k === 'extinct').length);
  check('a world run 12 years with the ledger on and off is identical', strip(A) === strip(B), 'equal world hashes', strip(A) === strip(B) ? 'equal' : `${strip(A)} vs ${strip(B)}`);
  num('extinct.entriesOn', entries(A).length);
  num('extinct.entriesOff', entries(B).length);

  /* 12. a save round trip keeps the group and the toll */
  const P2 = small(37);
  let k = -1; for (let i = 0; i < P2.N; i++) if (P2.elev[i] > 0) { k = i; break; }
  const top = P2.species[0];
  top.cover[k] = 0.5;
  P2.species[1].parent = top.id; P2.species[1].cover[k] = 0.1;
  P2.killLineageAt(k);
  const before2 = Lg.last(P2, x => x.k === 'extinct' && x.d && x.d.group === top.id);
  const q = S.Planet.restore(Saves.fromTree(JSON.parse(JSON.stringify(Saves.toTree(P2.snapshot()))), []));
  const back = Lg.last(q, x => x.k === 'extinct' && x.d && x.d.group === top.id);
  check('the group entry survives a save round trip with its toll', !!before2 && !!back && back.d.lineages === before2.d.lineages && back.id === before2.id, `${before2 ? before2.d.lineages : '?'} lineages, same id`, back ? `${back.d.lineages} lineages, id ${back.id}` : 'none');
  check('and its causes survive too', !!back && (back.c || []).length === (before2.c || []).length, 'the same causes', back ? JSON.stringify(back.c.map(c => c.f || c.w)) : 'none');
}

S.Planet.OFF_SUCCESSION = OFF;
done();
