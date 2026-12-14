/* Spore 2 — ledger.js (build 61): the cause ledger.
 *
 * When something that matters happens (a famine, a raid, a town taken or sacked, a war begun or ended, a town founded or abandoned, a skill learned
 * or forgotten, a people turning back under a strongman, a lineage dying out, a great work begun or finished or left to ruin, a new sickness), the
 * code that makes it happen writes one entry here, at that moment, with its causes. A cause is either another entry ("the raids of the Gripper on
 * Velmar", entry 812) or a measured factor with the value it had then ("stores before the harvest: 0.08 years of food"). Nothing is worked out
 * afterwards. The Why? sheet reads this first, and says plainly when it has to fall back on the yearly record instead (story.js).
 *
 * Contract — Owns: P.ledger { n: last id, e: entries }. Read by: story.js (Why?, Story), lab.js, tests. Written by: sim.js, society.js, memory.js,
 * wonders.js, disease.js, through add(). It never draws random numbers and nothing in the simulation reads it, so switching it off (OFF.all)
 * changes no world (tested by t_ledger). Engine-agnostic, no DOM.
 *
 * Retention: every entry from the last 200 years; older entries only of the major kinds; at most 3,000 entries in all (about 1 MB in a save).
 */
(function (root) {
  'use strict';
  const OFF = { all: false };
  const KEEP_YEARS = 200, CAP = 3000;
  /* kinds kept past the 200-year window */
  const MAJOR = new Set(['war', 'peace', 'conquest', 'sack', 'founded', 'abandoned', 'learned', 'forgot', 'turning', 'restored', 'extinct', 'wonder', 'plague', 'split', 'absorbed', 'alliance', 'belief', 'marriage', 'flood', 'eruption', 'deluge', 'thought']);
  const KINDS = {
    famine: 'Famine', raid: 'Raid', conquest: 'Town taken', sack: 'Town sacked', war: 'War began', peace: 'War ended', founded: 'Town founded',
    population: 'Population estimate', abandoned: 'Town abandoned', learned: 'Skill learned', forgot: 'Skill forgotten', turning: 'A strongman took power', restored: 'Councils restored',
    extinct: 'Lineage died out', wonder: 'Great work', plague: 'New sickness', split: 'A new people', overhunt: 'Game hunted out', told: 'Your answer', built: 'Built', decayed: 'Fell into ruin', spread: 'Craft passed on', absorbed: 'Town absorbed', migrated: 'People fled', alliance: 'Alliance', belief: 'A belief', envoy: 'Envoys', marriage: 'A marriage', prayer: 'A prayer to you', flood: 'The sea rose', eruption: 'A fire mountain woke', deluge: 'A river flood', drought: 'A drought', answered: 'How they answered', thought: 'A school of thought', intervene: 'You stepped in'
  };
  const r3 = v => (typeof v === 'number' && isFinite(v) ? Math.round(v * 1000) / 1000 : v);
  function book(P) {
    if (!P.ledger || !Array.isArray(P.ledger.e)) P.ledger = { n: 0, e: [] };
    return P.ledger;
  }
  /** A cause that is another entry. */
  const E = (id, w) => (id ? { e: id, w: w || '' } : null);
  /** A cause that is a measured factor: its name, its value then, words for it, and a unit. */
  const F = (f, v, w, u) => ({ f, v: r3(v), w: w || f, u: u || '' });
  /** A cause known only in words (a reason the code itself gave). */
  const W = w => ({ w });
  /**
   * Write one entry. o: { text, p (people/lineage id), pn (its name), t (town id), tn, x (other town id), xn, q (other people id), qn,
   * c: [causes], d: { numbers } }. Returns the entry's id (0 when the ledger is off).
   */
  function add(P, k, o) {
    if (OFF.all || !P) return 0;
    const L = book(P), id = ++L.n;
    const e = { id, k, y: P.year, text: String(o.text || KINDS[k] || k) };
    if (P.geoYears) e.g = P.geoYears;
    for (const f of ['p', 'pn', 't', 'tn', 'x', 'xn', 'q', 'qn']) if (o[f] !== undefined && o[f] !== null && o[f] !== '') e[f] = o[f];
    const c = (o.c || []).filter(Boolean);
    if (c.length) e.c = c;
    if (o.d) { e.d = {}; for (const key of Object.keys(o.d)) if (o.d[key] !== undefined) e.d[key] = r3(o.d[key]); }
    L.e.push(e);
    if (L.e.length > CAP || L.n % 64 === 0) trim(P, L);
    return id;
  }
  function trim(P, L) {
    const y0 = P.year - KEEP_YEARS;
    L.e = L.e.filter(e => e.y >= y0 || MAJOR.has(e.k));
    // Routine annual census rows must not crowd out event history. Under
    // pressure retain this year and the previous one for a sliced continuation.
    if (L.e.length > CAP) L.e = L.e.filter(e => e.k !== 'population' || e.y >= P.year - 1);
    if (L.e.length > CAP) L.e.splice(0, L.e.length - CAP);
  }
  const entries = P => (P && P.ledger && P.ledger.e) || [];
  const get = (P, id) => { const L = entries(P); for (let i = L.length - 1; i >= 0; i--) if (L[i].id === id) return L[i]; return null; };
  /** The latest entry that passes the test (newest first), optionally only from the last `years` years. */
  function last(P, test, years) {
    const L = entries(P), y0 = years ? P.year - years : -Infinity;
    for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.y < y0) break; if (test(e)) return e; }
    return null;
  }
  function all(P, test, years) {
    const L = entries(P), y0 = years ? P.year - years : -Infinity, out = [];
    for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.y < y0) break; if (!test || test(e)) out.push(e); }
    return out;
  }
  /** Words for a factor cause, with its value. */
  function causeText(c) {
    if (c.e) return c.w || 'an earlier event';
    if (c.v === undefined) return c.w;
    const v = c.v, s = typeof v === 'number' ? (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 100) / 100)) : String(v);
    return `${c.w}: ${s}${c.u || ''}`;
  }
  /**
   * The recorded chain behind an entry: the entry, then its causes, following links to earlier entries up to `depth` levels.
   * Returns [{ entry, causes: [{ text, factor, value, unit, link }] , level }]. Links to entries no longer kept are reported as such.
   */
  function chain(P, id, depth) {
    depth = depth === undefined ? 3 : depth;
    const out = [], seen = new Set();
    (function walk(eid, level) {
      if (seen.has(eid) || level > depth) return;
      seen.add(eid);
      const e = get(P, eid);
      if (!e) { out.push({ missing: eid, level }); return; }
      const causes = (e.c || []).map(c => ({ text: causeText(c), factor: c.f, value: c.v, unit: c.u, link: c.e || 0, words: c.w }));
      out.push({ entry: e, causes, level });
      for (const c of e.c || []) if (c.e) walk(c.e, level + 1);
    })(id, 0);
    return out;
  }
  const api = { OFF, KINDS, MAJOR, KEEP_YEARS, CAP, add, E, F, W, last, all, get, chain, causeText, entries, trim: P => trim(P, book(P)) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Ledger = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
