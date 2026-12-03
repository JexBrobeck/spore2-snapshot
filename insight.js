/* Spore 2 — insight: making what happens in the world readable.
 *
 * This module does no simulating. It reads a planet and says, in plain structures a screen can show, what is going on and why:
 *   tech(P, sp)      the skill tree of one people: what it knows, what it is learning, what is within reach, what blocks the rest and why, and who else has each skill
 *   spread(P, id)    which towns' peoples know one skill (the map ringing them), and which do not
 *   why(P, n)        a feed of what has happened lately and the reason given for it, merged from every town, realm, wonder and war
 *   kin(P, sp)       a people's ancestors and descendants, and its relations (trade, war, shared realm, nearness of speech)
 *   lineage(P, id)   a marked lineage: every living line descended from it, how much of life it is, and its largest members
 *   fate(P, id)      what became of one lineage, from the living lists and the death archive (alive, held, lost, unknown, unrecorded)
 *   lostLines(P, n)  the most recent death records the archive still holds, newest first: the world's losses as a list
 *   badges(P, st)    the troubles a town is in now: hunger, sickness, siege, sack, a wounded wonder
 *   sample(P) / series(P)   a record of the world through time (people, towns, realms, skills, wonders) and the story around any year, for the history scrubber
 * Engine-agnostic, no DOM. `sample` is called once a model year from society.js and keeps one sample in every few years.
 */
(function (root) {
  'use strict';
  const Culture = () => (typeof globalThis.Culture !== 'undefined' ? globalThis.Culture : require('./culture.js'));
  const Language = () => (typeof globalThis.Language !== 'undefined' ? globalThis.Language : require('./language.js'));
  const Disease = () => (typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : require('./disease.js'));
  const OFF = { all: false };
  const TIERS = ['Tribal', 'Early', 'Civil', 'Modern'];
  /** The skill tree of one people, tier by tier, each with its state. */
  function tech(P, sp) {
    const C = Culture(), L = sp.learning, known = sp.skills || {};
    const knownSet = new Set(Object.keys(known)), SN = {}; for (const c of C.SKILLS) SN[c.id] = c.name;
    const chk = id => { try { const r = C.check(sp, id, knownSet); return { ok: !!r.ok, quality: r.quality || 0, why: r.why || [], how: r.how || [] }; } catch (e) { return { ok: false, quality: 0, why: [], how: [] }; } };
    const missing = sk => sk.after.filter(a => !(Array.isArray(a) ? a.some(z => knownSet.has(z)) : knownSet.has(a)))
      .map(a => Array.isArray(a) ? a.map(z => SN[z] || z).join(' or ') : (SN[a] || a));
    /* R5: a skill with unknown prerequisites is not within reach, whatever the body would allow. */
    const rows = C.SKILLS.map(sk => {
      const k = known[sk.id], r = chk(sk.id);
      const miss = missing(sk), state = k ? 'known' : L && L.id === sk.id ? 'learning' : r.ok && !miss.length ? 'reach' : 'blocked';
      const who = P.animals.filter(a => a !== sp && a.skills && a.skills[sk.id] && (a.skills.language || a.skills.tools)).map(a => a.name);
      return { id: sk.id, name: sk.name, tier: sk.tier, idea: sk.idea, gives: sk.gives, after: sk.after.map(a => (Array.isArray(a) ? a.join(' or ') : a)), state, quality: k ? k.q : r.quality, year: k ? k.year : undefined, geo: k ? k.geo : undefined, progress: L && L.id === sk.id ? L.prog : 0, why: state === 'blocked' ? (r.ok && miss.length ? ['learn ' + miss.join(' and ') + ' first'] : r.why.filter(w => !w.startsWith('learn '))) : [], how: r.how, others: who };
    });
    const tiers = [...new Set(rows.map(r => r.tier))].map(t => ({ tier: t, rows: rows.filter(r => r.tier === t) }));
    return { name: sp.name, known: rows.filter(r => r.state === 'known').length, total: rows.length, tiers, next: rows.filter(r => r.state === 'reach' || r.state === 'learning') };
  }
  /** For one skill, every settled people that knows it and every one that does not, by town. */
  function spread(P, id) {
    const out = [];
    for (const st of P.settlements || []) { const sp = P.animals.find(a => a.id === st.sp); if (!sp) continue; out.push({ k: st.k, town: st.name, people: sp.name, knows: !!(sp.skills && sp.skills[id]) }); }
    return out;
  }
  /** A merged feed of what has happened lately, each with its reason as the sim recorded it. Newest first. */
  function why(P, n) {
    const items = [];
    for (const st of P.settlements || []) for (const e of st.events || []) items.push({ year: e.year, geo: e.geo || 0, kind: 'town', text: e.text, k: st.k, town: st.name });
    for (const R of P.realms || []) for (const e of R.events || []) items.push({ year: e.year, geo: e.geo || 0, kind: 'realm', text: e.text, realm: R.id, town: R.name });
    for (const w of P.wonders || []) for (const h of w.history || []) items.push({ year: h.year, geo: 0, kind: 'wonder', text: `${w.town}: ${h.text}`, k: w.k, town: w.town });
    for (const w of P.wars || []) items.push({ year: w.year, geo: w.geo || 0, kind: 'war', text: `${w.name}: ${w.peoples}${w.ended ? ' (ended)' : ''}`, town: w.an });
    for (const e of P.events || []) items.push({ year: e.year, geo: e.geo || 0, kind: 'life', text: e.text });
    const seen = new Set(), res = [];
    items.sort((a, b) => (b.geo - a.geo) || (b.year - a.year));
    for (const i of items) { const key = i.year + '|' + i.text; if (seen.has(key)) continue; seen.add(key); res.push(i); if (res.length >= (n || 40)) break; }
    return res;
  }
  /** Ancestors, descendants and relations of one lineage. */
  function kin(P, sp) {
    const by = id => P.animals.find(a => a.id === id);
    const ancestors = []; for (let a = sp, g = 0; a && a.parent && g < 12; g++) { const p = by(a.parent); if (!p) { ancestors.push({ name: a.parentName || 'unknown', gone: true }); break; } ancestors.push({ id: p.id, name: p.name, extinct: false }); a = p; }
    if (!ancestors.length && sp.parentName) ancestors.push({ name: sp.parentName, gone: true });
    const kids = P.animals.filter(a => a.parent === sp.id).map(a => ({ id: a.id, name: a.name, pop: a.pop }));
    const rel = [], seenR = new Set(), mine = P.settlements.filter(s => s.sp === sp.id), myK = new Set(mine.map(s => s.k)), myR = new Set(mine.map(s => s.realm).filter(Boolean));
    const add = (other, how, tone) => { if (!other || other === sp) return; const key = other.id + how; if (seenR.has(key)) return; seenR.add(key); rel.push({ id: other.id, name: other.name, how, tone }); };
    for (const w of P.wars || []) { if (w.ended) continue; const a = P.settlements.find(s => s.k === w.a), b = P.settlements.find(s => s.k === w.b); if (a && a.sp === sp.id && b) add(by(b.sp), `at war (${w.name})`, 'war'); else if (b && b.sp === sp.id && a) add(by(a.sp), `at war (${w.name})`, 'war'); }
    for (const rt of P.routes || []) { const a = P.settlements.find(s => s.k === rt.a), b = P.settlements.find(s => s.k === rt.b); if (!a || !b) continue; if (a.sp === sp.id && b.sp !== sp.id) add(by(b.sp), `trades with (${b.name})`, 'trade'); else if (b.sp === sp.id && a.sp !== sp.id) add(by(a.sp), `trades with (${a.name})`, 'trade'); }
    for (const s of P.settlements) if (s.sp !== sp.id && s.realm && myR.has(s.realm)) add(by(s.sp), 'in the same realm', 'realm');
    for (const o of P.animals) if (o !== sp && o.lang && sp.lang && o.skills && o.skills.language && sp.skills && sp.skills.language) { const sim = Language().similarity(sp.lang, o.lang); if (sim > 0.45) add(o, `speaks a like tongue (${Math.round(sim * 100)}%)`, 'kin'); }
    void myK;
    return { ancestors, kids, rel };
  }
  /** A marked lineage, and every living line descended from it. Reads the record; simulates nothing, draws nothing.
   *  A line descends from `id` when its parent chain reaches it, however many generations that takes (the Kin card stops
   *  at 12 because it is read by eye; this stops only where the tree does). Extinct lineages are not in these lists —
   *  the sim drops them — so "alive" means the marked line itself is still among the living, not that its stock is. */
  function lineage(P, id) {
    const rows = [];
    for (const x of P.animals || []) rows.push({ x, kind: 'animal' });
    for (const x of P.fungi || []) rows.push({ x, kind: 'fungus' });
    for (const x of P.species || []) rows.push({ x, kind: 'plant' });
    const byId = new Map(rows.map(r => [r.x.id, r])), kids = new Map();
    for (const r of rows) { const p = r.x.parent; if (p === undefined || p === null) continue; if (!kids.has(p)) kids.set(p, []); kids.get(p).push(r); } /* the parent need not be alive: an extinct root's children still descend from it */
    const root = byId.get(id) || null, seen = new Set([id]), stack = [id], below = [];
    while (stack.length) for (const k of kids.get(stack.pop()) || []) if (!seen.has(k.x.id)) { seen.add(k.x.id); below.push(k); stack.push(k.x.id); }
    const living = (root ? [root] : []).concat(below), n = kind => living.filter(r => r.kind === kind).length;
    const pop = living.reduce((t, r) => t + (r.kind === 'animal' ? r.x.pop || 0 : 0), 0);
    const cover = living.reduce((t, r) => t + (r.kind === 'plant' ? r.x.share || 0 : 0), 0);
    const fungusCover = living.reduce((t, r) => t + (r.kind === 'fungus' ? r.x.share || 0 : 0), 0);
    const size = r => (r.kind === 'animal' ? r.x.pop || 0 : r.x.share || 0);
    const top = living.slice().sort((a, b) => size(b) - size(a)).slice(0, 5)
      .map(r => ({ id: r.x.id, name: r.x.name, kind: r.kind, pop: r.kind === 'animal' ? r.x.pop || 0 : 0, share: r.kind === 'animal' ? 0 : r.x.share || 0 }));
    return {
      id, name: (P.markLine && P.markLine.id === id && P.markLine.name) || (root && root.x.name) || 'a line no longer living',
      alive: !!root, n: living.length, animals: n('animal'), fungi: n('fungus'), plants: n('plant'),
      pop, cover, fungusCover, top, gone: !root && !below.length
    };
  }
  /** What became of one lineage, read from the living lists and the death archive. Data only: no DOM, no mutation.
   *  The five states are different statements and are never collapsed:
   *    alive       a living lineage holds this id
   *    held        its death record is in the chain, dates included
   *    lost        its id is in the tombstone ring: the death record was discarded, and the tombstone says so
   *    unknown     nothing names it, and tombstones have themselves been lost, so one of them may have named it
   *    unrecorded  nothing names it, and no tombstone loss is recorded. A missing record is not proof it never existed.
   *  A global loss counter can only say that the set of lost tombstones is not empty; it cannot say whose records they
   *  were, so no sentence built on it claims that this lineage existed or was ever recorded. */
  function fate(P, id) {
    const live = [['animal', P.animals || []], ['fungus', P.fungi || []], ['plant', P.species || []]];
    let here = false, kind = null, name = '';
    for (const pair of live) for (const x of pair[1]) if (x.id === id) { here = true; kind = pair[0]; name = x.name || ''; break; }
    const A = P.deadLines || null;
    const chain = A && A.chain ? A.chain.find(e => e.id === id) || null : null;
    let tomb = false;
    if (A && A.tomb) { const T = A.tomb, n = T.len || 0; for (let i = 0; i < n; i++) if (T.id[i] === id) { tomb = true; break; } }
    if (!name) {
      if (chain && chain.name) name = chain.name;
      else for (const pair of live) { const kid = pair[1].find(x => x.parent === id && x.parentName); if (kid) { name = kid.parentName; break; } }
      if (!name && P.markLine && P.markLine.id === id && P.markLine.name) name = P.markLine.name;
    }
    const label = name || 'a lineage of this world', tombDropped = (A && A.tombDropped) || 0;
    let state, sentence;
    if (here) { state = 'alive'; sentence = label + ' lives now.'; }
    else if (chain) { state = 'held'; sentence = label + ' died in year ' + chain.died + '; its death record is held.'; }
    else if (tomb) { state = 'lost'; sentence = label + ' died, and its death record was discarded when the archive overflowed; what became of it is no longer known.'; }
    else if (tombDropped > 0) { state = 'unknown'; sentence = 'There is no surviving evidence of whether ' + label + ' was ever recorded.'; }
    else { state = 'unrecorded'; sentence = 'No record of ' + label + ' is kept. That is not evidence that it never existed.'; }
    return { id, kind: here ? kind : (chain && chain.kind) || null, name: label, state, alive: here, archive: !!A,
      chain: chain ? Object.assign({}, chain) : null,   // a copy: a caller cannot change the archive through the result
      tomb, dropped: (A && A.dropped) || 0, tombDropped, sentence };
  }
  /** The most recent death records the archive still holds, newest first — the world's losses, not one line's fate.
   *  Retained records only: a discarded record keeps no name anywhere, so it can be counted but never listed. A living
   *  lineage is skipped whatever the archive says, and every row is a copy, so a caller cannot write into the chain. */
  function lostLines(P, n) {
    const A = P.deadLines || null, cap = n === undefined ? 8 : Math.max(0, n | 0);
    const live = new Set();
    for (const key of ['animals', 'fungi', 'species']) for (const x of P[key] || []) live.add(x.id);
    const chain = A && A.chain ? A.chain : [], rows = [];
    for (let i = chain.length - 1; i >= 0 && rows.length < cap; i--) {
      const e = chain[i];
      if (!e || live.has(e.id)) continue;
      const born = e.born || 0, died = e.died;
      rows.push({ id: e.id, kind: e.kind || '', name: e.name || '', born, died, parentName: e.parentName || '',
        years: born > 0 && died >= born ? died - born : null });
    }
    const T = A && A.tomb ? A.tomb : null;
    return { rows, held: chain.length, lost: (T ? (T.len || 0) : 0) + ((A && A.tombDropped) || 0),
      total: (A && A.deathsTotal) || 0 };
  }
  /** The troubles a town is in now. */
  function badges(P, st) {
    const b = [];
    if ((st.hungryHH || 0) > 0 || (st.famine && P.year - st.famine < 3)) b.push({ id: 'famine', text: 'hunger' });
    let sick = 0; try { sick = Disease().load ? Disease().load(st) : 0; } catch (e) { sick = 0; }
    if (sick > 0.02) b.push({ id: 'plague', text: 'sickness raging' });
    if (st.besieged) b.push({ id: 'siege', text: 'besieged' });
    if (st.lastSiege !== undefined && P.year - st.lastSiege < 6 && !st.besieged) b.push({ id: 'siege', text: 'lately besieged' });
    if (st.wounded && P.year - st.wounded < 5) b.push({ id: 'sack', text: 'lately raided' });
    return b;
  }
  /** One sample of the world, kept every few years: for the history scrubber. */
  function sample(P) {
    if (OFF.all) return;
    const H = P.hist || (P.hist = []), step = P.hstep || 10;
    const last = H[H.length - 1];
    if (last && P.year - last.y < step && (P.geoYears || 0) === last.geo) return;
    if (last && last.geo !== (P.geoYears || 0) && (P.geoYears || 0) - last.geo < 1000 && P.year - last.y < step) return;
    const S = P.settlements || [], peoples = P.animals.filter(a => a.skills && (a.skills.language || a.skills.tools) && S.some(s => s.sp === a.id));
    const skills = peoples.length ? Math.round((peoples.reduce((t, a) => t + Object.keys(a.skills).length, 0) / peoples.length) * 10) / 10 : 0;
    H.push({ y: P.year, geo: P.geoYears || 0, pop: S.reduce((t, s) => t + (s.size || 0), 0), towns: S.length, realms: (P.realms || []).length, peoples: peoples.length, skills, wonders: (P.wonders || []).filter(w => w.state === 'standing').length, wars: (P.wars || []).filter(w => !w.ended).length });
    if (H.length > 240) { for (let i = H.length - 2; i >= 1; i -= 2) H.splice(i, 1); P.hstep = step * 2; } /* the record thins, oldest and newest kept, as it grows long */
  }
  const series = P => P.hist || [];
  /** What the sim recorded around one year (the scrubber's caption): events within a few years either side. */
  function around(P, year, geo, span) {
    const sp = span || 15, all = why(P, 400);
    return all.filter(i => (geo ? Math.abs((i.geo || 0) - geo) < 1000 * sp : Math.abs(i.year - year) <= sp && !i.geo)).slice(0, 8);
  }
  const api = { OFF, TIERS, tech, spread, why, kin, lineage, fate, lostLines, badges, sample, series, around };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Insight = api;
})(typeof window !== 'undefined' ? window : globalThis);
