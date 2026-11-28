/* Spore 2 — folk (build 74): the ordinary people of a town, drawn from its households when you look at them.
 *
 * A town keeps its family lines (wealth.js: st.hh, each a line with its wealth and how many households it has). Persons of note (persons.js)
 * are the few the world itself tracks. Everyone else is drawn here, on demand, when the close-up opens on a town: a line chosen by its share of
 * the town's households, a name in the people's own tongue, an age, a trade that fits the line's wealth and the people's crafts, and a life: the
 * things the ledger recorded at that town since they were born, at the age they were when it happened.
 *
 * Nothing here changes the world. The same town, looked at in the same year, gives the same people (a hash of the town, the year and the place
 * in the crowd, never the planet's random stream), and nothing is saved: folk are a way of looking, like the close-up itself.
 */
(function (root) {
  'use strict';
  const LedgerF = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : typeof require !== 'undefined' ? require('./ledger.js') : null);
  const hash = (...xs) => { let h = 2166136261 >>> 0; for (const x of xs) { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; h ^= h >>> 13; } h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
  const rnd = seed => { let h = seed >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; }; };
  const cap = w => (w ? w[0].toUpperCase() + w.slice(1) : w);
  /* trades, each with what the people must know and whether it suits a rich line, a poor one, or any */
  const TRADES = [
    { id: 'forager', name: 'gatherer', need: [] },
    { id: 'hunter', name: 'hunter', need: ['spear'] },
    { id: 'farmer', name: 'farmer', need: ['farming'] },
    { id: 'herder', name: 'herder', need: ['herding'] },
    { id: 'fisher', name: 'fisher', need: ['boats'], coast: true },
    { id: 'potter', name: 'potter', need: ['pottery'] },
    { id: 'smith', name: 'smith', need: ['metal'], rich: 0.4 },
    { id: 'weaver', name: 'weaver', need: ['clothing'] },
    { id: 'trader', name: 'trader', need: [], money: true, rich: 0.5 },
    { id: 'scribe', name: 'scribe', need: ['writing'], rich: 0.7 },
    { id: 'healer', name: 'healer', need: ['healers'] },
    { id: 'builder', name: 'builder', need: ['shelter'] }
  ];
  /** A given name in the people's tongue: two pieces of its words, worn smooth. */
  function given(sp, r) {
    const L = sp && sp.lang && sp.lang.lex ? Object.values(sp.lang.lex) : null;
    if (!L || !L.length) return ['Ka', 'Lo', 'Mi', 'Ren', 'Tha', 'Vel'][Math.floor(r() * 6)] + ['ra', 'n', 'sa', 'el', 'o'][Math.floor(r() * 5)];
    const a = L[Math.floor(r() * L.length)], b = L[Math.floor(r() * L.length)];
    let w = (a.slice(0, Math.max(2, Math.ceil(a.length / 2))) + b.slice(Math.floor(b.length / 2))).replace(/(.)\1+/g, '$1');
    if (w.length > 8) w = w.slice(0, 8);
    if (w.length < 3) w += 'a';
    return cap(w);
  }
  /** The town's lines, richest first, with each one's share of the town's households and its rank (0 the richest, 1 the poorest). */
  function lines(st) {
    const H = (st.hh || []).filter(h => h && h.k > 0);
    const tot = H.reduce((t, h) => t + h.k, 0) || 1, by = H.slice().sort((a, b) => b.w / b.k - a.w / a.k);
    return by.map((h, i) => ({ h, share: h.k / tot, rank: by.length > 1 ? i / (by.length - 1) : 0.5 }));
  }
  /** The trades open to someone of a line of this rank in this town (build 84: shared with lives.js). */
  function trades(sp, st, rank) {
    const sk = (sp && sp.skills) || {};
    return TRADES.filter(t => t.need.every(s => sk[s]) && (!t.money || st.money) && (!t.rich || 1 - rank >= t.rich) && (!t.coast || (st.parts || []).some(p => p.kind === 'harbour') || sk.boats));
  }
  /** One of the town's people: the n-th person met there this year. */
  function person(P, st, n) {
    const sp = (P.animals || []).find(a => a.id === st.sp), r = rnd(hash(st.id, P.year, n, 7919)), Ls = lines(st);
    let pick = Ls[0] || null, x = r();
    for (const l of Ls) { if (x < l.share) { pick = l; break; } x -= l.share; }
    const age = 4 + Math.floor(r() * 60), rank = pick ? pick.rank : 0.5;
    const can = trades(sp, st, rank);
    const trade = age < 12 ? { id: 'child', name: 'child' } : can.length ? can[Math.floor(r() * can.length)] : TRADES[0];
    return {
      key: `${st.id}:${P.year}:${n}`, home: st.id, town: st.name, sp: sp ? sp.id : 0, people: sp ? sp.name : '',
      nm: given(sp, r), line: pick ? pick.h.nm || 'Line' : 'Line', lineId: pick ? pick.h.id : 0, households: pick ? Math.max(1, Math.round(pick.h.k)) : 1,
      rank, wealth: rank < 0.25 ? 'one of the richest lines' : rank > 0.75 ? 'one of the poorest lines' : 'a middling line',
      age, born: P.year - age, trade: trade.id, tradeName: trade.name
    };
  }
  /** The first n of a town's people met this year. */
  const cast = (P, st, n) => Array.from({ length: n }, (_, i) => person(P, st, i));
  /** What one person has lived through at home: the ledger's entries for their town since they were born, oldest first, with their age then. */
  function life(P, f, kinds) {
    const Lg = LedgerF(); if (!Lg || !P.ledger) return [];
    const ks = kinds || ['famine', 'raid', 'sack', 'conquest', 'plague', 'founded', 'built', 'decayed', 'migrated', 'belief', 'absorbed', 'war', 'peace'];
    return Lg.all(P, e => ks.includes(e.k) && (e.t === f.home || e.x === f.home) && e.y >= f.born).reverse().map(e => ({ e, age: e.y - f.born }));
  }
  const title = f => `${f.nm} of the ${f.line} line, ${f.trade === 'child' ? 'a child' : 'a ' + f.tradeName} of ${f.town}`;
  const api = { cast, person, lines, life, title, trades, given, hash, rnd, TRADES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Folk = api;
})(typeof window !== 'undefined' ? window : globalThis);
