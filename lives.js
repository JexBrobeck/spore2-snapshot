/* Spore 2 — lives (build 84): follow one ordinary person through their whole life.
 *
 * Folk (folk.js) are drawn fresh each time you look. Pick one in the close-up and follow them, and they become real: a life kept on the planet
 * (P.lives, saved with it), with a brain taken from the one they walked with, that goes on year by year. They take up a trade, marry, have
 * children, go hungry in famines, march to their people's wars, flee a sack, become known for their craft, and die. Each thing is recorded
 * with their age. When the close-up opens on their town again they are there, and they remember being spoken to.
 *
 * A followed life watches the world; it never changes it. Everything it lives through comes from the ledger (what really happened at their
 * town and to their people), and its own chances come from a private stream (a hash of the life and the year), never the planet's random
 * stream. A planet with no one followed is exactly the planet it was.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const FolkF = () => (typeof globalThis.Folk !== 'undefined' ? globalThis.Folk : node ? require('./folk.js') : null);
  const LedgerF = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : node ? require('./ledger.js') : null);
  const OFF = { all: false };
  const MAXLIVE = 4; /* lives followed at once */
  const CRAFT = { potter: 'potter', smith: 'smith', weaver: 'weaver', builder: 'builder', scribe: 'scribe', healer: 'healer', trader: 'trader', hunter: 'hunter', fisher: 'fisher', farmer: 'farmer', herder: 'herder', forager: 'gatherer' };
  const strHash = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h >>> 0; };
  /* each life-year's own stream: a well-mixed seed (splitmix-style) into mulberry32, so one year's chances say nothing of the next's */
  const mix = x => { x = (x ^ (x >>> 16)) >>> 0; x = Math.imul(x, 0x7feb352d) >>> 0; x = (x ^ (x >>> 15)) >>> 0; x = Math.imul(x, 0x846ca68b) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
  const stream = (seed, y) => { let a = mix((seed ^ mix(Math.imul(y | 0, 0x9e3779b9) + 31)) >>> 0); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const book = P => P.lives || (P.lives = []);
  const byId = (P, id) => (P.lives || []).find(L => L.id === id) || null;
  const spOf = (P, id) => (P.animals || []).find(a => a.id === id) || null;
  const town = (P, id) => (P.settlements || []).find(s => s.id === id) || null;
  const ageOf = (P, L, y) => (y === undefined ? P.year : y) - L.born;
  function note(L, y, k, text) {
    L.ev.push({ y, a: y - L.born, k, t: text });
    if (L.ev.length > 60) L.ev.splice(1, L.ev.length - 60); /* the first thing (their birth) is kept */
  }
  function die(L, y, why, text) {
    L.alive = false;
    L.died = { y, a: y - L.born, why };
    note(L, y, 'died', text);
  }
  /** Start following one of a town's folk (folk.js). brain: the one they walked with in the close-up. Returns the life. */
  function follow(P, f, brain) {
    if (OFF.all || !P || !f) return null;
    const B = book(P), had = B.find(L => L.key === f.key && L.alive);
    if (had) return had;
    if (B.filter(L => L.alive).length >= MAXLIVE) return null;
    const L = {
      id: (P.lifeSeq = (P.lifeSeq || 0) + 1), key: f.key, nm: f.nm, line: f.line, lineId: f.lineId, home: f.home, town: f.town, sp: f.sp, people: f.people,
      born: f.born, rank: Math.round(f.rank * 1000) / 1000, trade: f.trade, tradeName: f.tradeName, alive: true, died: null, spouse: null, kids: [], ev: [], talks: [],
      fame: 0, marched: 0, last: P.year, seed: strHash(String(f.key)) ^ 0x9e3779b9, gen: 1, from: 0, since: P.year,
      brain: brain ? Array.from(brain, v => Math.round(v * 10000) / 10000) : null
    };
    note(L, f.born, 'born', `born into the ${f.line} line at ${f.town}`);
    /* the years before you met them: what the ledger recorded at their town, lived as they would have lived it (marriage, children, hard years) */
    const Lg = LedgerF(), E = Lg ? Lg.all(P, e => e.y > f.born && e.y < P.year) : [], seen = {};
    for (let y = Math.max(f.born + 1, P.year - 120); y < P.year; y++) oneYear(P, P.settlements || [], L, y, E, seen, true);
    L.trade = f.trade; L.tradeName = f.tradeName;
    if (f.trade !== 'child') note(L, P.year, 'trade', `working as a ${f.tradeName} when you first met`);
    B.push(L);
    return L;
  }
  /** Follow on with a child of a life (theirs, alive, not too old). */
  function followChild(P, L) {
    if (OFF.all || !L) return null;
    const k = (L.kids || []).filter(c => c.alive && P.year - c.born <= 70).sort((a, b) => a.born - b.born)[0];
    if (!k || (P.lives || []).filter(x => x.alive).length >= MAXLIVE) return null;
    const st = town(P, L.home), sp = spOf(P, L.sp);
    const f = { key: `life:${L.id}:${k.nm}:${k.born}`, nm: k.nm, line: L.line, lineId: L.lineId, home: st ? st.id : L.home, town: st ? st.name : L.town, sp: L.sp, people: L.people, born: k.born, rank: L.rank, trade: 'child', tradeName: 'child' };
    const C = follow(P, f, L.brain);
    if (!C) return null;
    C.gen = (L.gen || 1) + 1; C.from = L.id; k.followed = C.id;
    note(C, k.born, 'parent', `child of ${L.nm}${L.spouse ? ' and ' + L.spouse.nm : ''}`);
    if (P.year - k.born >= 12 && st && sp) { const T = FolkF().trades(sp, st, C.rank), r = stream(C.seed, P.year); const t = T.length ? T[Math.floor(r() * T.length)] : FolkF().TRADES[0]; C.trade = t.id; C.tradeName = t.name; }
    return C;
  }
  /** Someone spoke to them in the close-up: they remember it. */
  function spoken(P, L, q) {
    if (!L || !L.alive) return;
    const first = !L.talks.some(t => t.y === P.year);
    L.talks.push({ y: P.year, a: ageOf(P, L), q: String(q || '').slice(0, 80) });
    if (L.talks.length > 12) L.talks.shift();
    if (first) note(L, P.year, 'voice', L.talks.length === 1 ? 'was spoken to by a voice no one else could hear' : 'heard the voice again');
  }
  const nearestTown = (P, S, L, from) => {
    const W = P.W || 1, k0 = from ? from.k : -1;
    let best = null, bd = 1e9;
    for (const s of S) {
      if (s.sp !== L.sp || s.id === L.home) continue;
      let d = 0;
      if (k0 >= 0) { const di = Math.abs((s.k % W) - (k0 % W)); d = Math.hypot(Math.min(di, W - di), ((s.k / W) | 0) - ((k0 / W) | 0)); }
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  };
  /** The realm a town belongs to now (0 when free). */
  const realmOf = (P, id) => { const s = town(P, id); return s ? s.realm || 0 : 0; };
  function oneYear(P, S, L, y, E, lastSeen, past) {
    const D = (why, text) => { if (!past) die(L, y, why, text); }; /* in the years before you met them, they lived (what happened is told; they did not die of it) */
    const Fk = FolkF(), r = stream(L.seed, y), age = y - L.born, sp = spOf(P, L.sp);
    let st = town(P, L.home);
    if (st) lastSeen.st = st;
    const here = E.filter(e => e.y === y && (e.t === L.home || e.x === L.home)).sort((a, b) => a.id - b.id);
    let famine = false;
    for (const e of here) {
      if (!L.alive) return;
      const mine = e.t === L.home;
      switch (e.k) {
        case 'famine':
          if (!mine) break;
          famine = true;
          if (r() < (0.012 + 0.05 * L.rank) * (age < 5 || age > 60 ? 2.5 : 1)) return D('hunger', `died in the famine at ${L.town}`);
          note(L, y, 'famine', `went hungry in the famine at ${L.town}${L.rank > 0.6 ? '; the poor lines went short first, and theirs was poor' : L.rank < 0.3 ? '; the line had stores and came through' : ''}`);
          for (const c of L.kids) if (c.alive && y - c.born < 5 && r() < 0.03 + 0.08 * L.rank) { c.alive = false; c.died = y; note(L, y, 'grief', `lost their child ${c.nm} in the famine`); }
          break;
        case 'raid':
          if (!mine) break;
          if (age >= 15 && age <= 55 && r() < 0.02) return D('raid', `was killed when the ${e.qn || 'raiders'} raided ${L.town}`);
          note(L, y, 'raid', `${L.town} was raided${e.qn ? ' by the ' + e.qn : ''}`);
          break;
        case 'sack':
          if (!mine) break;
          if (r() < 0.15) return D('sack', `was killed in the sack of ${L.town}`);
          note(L, y, 'sack', `lived through the sack of ${L.town}${e.qn ? ' by the ' + e.qn : ''}`);
          break;
        case 'conquest':
          if (!mine) break;
          note(L, y, 'conquest', `${L.town} was taken${e.qn ? ' by the ' + e.qn : ''}${e.q === L.sp ? ', their own kin' : e.qn ? '; now strangers ruled them' : ''}`);
          break;
        case 'plague':
          if (!mine) break;
          if (r() < 0.04 * (age > 55 || age < 4 ? 3 : 1)) return D('sickness', `died of the sickness at ${L.town}`);
          note(L, y, 'plague', `lived through the sickness at ${L.town}`);
          break;
        case 'built':
          if (!mine) break;
          if (L.trade === 'builder' && age >= 14) { L.fame += 0.15; note(L, y, 'built', `worked on the building: ${e.text.replace(/\.$/, '')}`); }
          else if (r() < 0.3) note(L, y, 'built', `watched it built: ${e.text.replace(/\.$/, '')}`);
          break;
        case 'eruption':
          if (!mine) break;
          if (r() < 0.08 + 0.5 * ((e.d && e.d.hit) || 0)) return D('fire', `died when the fire mountain above ${L.town} woke`);
          note(L, y, 'calamity', `lived through the waking of the fire mountain above ${L.town}`);
          break;
        case 'deluge':
          if (!mine) break;
          if (r() < 0.02 + ((e.d && e.d.hit) || 0)) return D('flood', `was drowned when the river burst its banks at ${L.town}`);
          note(L, y, 'calamity', `lost the fields when the river burst its banks`);
          break;
        case 'drought':
          if (mine) note(L, y, 'calamity', `went short in the drought`);
          break;
        case 'belief':
          if (mine && r() < 0.6) note(L, y, 'belief', `heard the new teaching: ${e.text.replace(/\.$/, '')}`);
          break;
        case 'migrated':
          if (e.x === L.home && r() < 0.3) note(L, y, 'refugees', `saw people come in fleeing ${e.tn || 'trouble'}`);
          else if (!past && mine && e.x && town(P, e.x) && r() < 0.35 + 0.35 * L.rank) {
            const to = town(P, e.x);
            note(L, y, 'fled', `fled ${L.town} for ${to.name}`);
            L.home = to.id; L.town = to.name; st = to;
          }
          break;
      }
    }
    /* their people's wars: a war that touches their town or their realm */
    for (const e of E) {
      if (e.y !== y || !L.alive) continue;
      if (e.k === 'war' && (e.p === L.sp || e.q === L.sp)) {
        const myR = realmOf(P, L.home), touches = e.t === L.home || e.x === L.home || (myR && (realmOf(P, e.t) === myR || realmOf(P, e.x) === myR));
        if (!touches) continue;
        if (!L.marched && age >= 16 && age <= 45 && r() < 0.4) { L.marched = (e.d && e.d.war) || -1; note(L, y, 'war', `marched to war: ${e.text.replace(/\.$/, '')}`); }
        else note(L, y, 'war', `heard the news: ${e.text.replace(/\.$/, '')}`);
      } else if (e.k === 'peace' && L.marched && e.d && e.d.war === L.marched) { L.marched = 0; note(L, y, 'peace', `came home: ${e.text.replace(/\.$/, '')}`); }
    }
    if (L.marched) {
      if (r() < 0.05) return D('war', 'fell in the war, far from home');
      if (y - (L.ev.filter(v => v.k === 'war').slice(-1)[0] || { y }).y > 4) { L.marched = 0; note(L, y, 'peace', 'came home at last, the war over or forgotten'); }
    }
    /* their town gone without word: they go to the nearest town of their people, or out into the wilds */
    if (!st) {
      const to = nearestTown(P, S, L, lastSeen.st);
      if (to) { note(L, y, 'moved', `went to live at ${to.name}, with ${L.town} gone`); L.home = to.id; L.town = to.name; st = to; }
      else return D('lost', `went out into the wilds after ${L.town} was lost, and was not heard of again`);
    }
    /* the turns of an ordinary life */
    if (past) { /* their trade is the one they have now */ }
    else if (L.trade === 'child' && age >= 12) {
      const T = Fk.trades(sp, st, L.rank), t = T.length ? T[Math.floor(r() * T.length)] : Fk.TRADES[0];
      L.trade = t.id; L.tradeName = t.name; note(L, y, 'trade', `began work as a ${t.name}`);
    } else if (L.trade === 'forager' && age >= 14 && r() < 0.08) {
      const T = Fk.trades(sp, st, L.rank).filter(t => t.id === 'farmer' || t.id === 'herder');
      if (T.length) { const t = T[Math.floor(r() * T.length)]; L.trade = t.id; L.tradeName = t.name; note(L, y, 'trade', `took up work as a ${t.name}, as their people had learned to`); }
    }
    if ((!L.spouse ? age >= 16 && age <= 35 : !L.spouse.alive && age <= 50 && r() < 0.4) && r() < 0.14) { /* marry, or (widowed) marry again */
      const again = !!L.spouse;
      let s = Fk.person(P, st, 500 + (Fk.hash(L.seed, y) % 400));
      if (s.lineId === L.lineId) s = Fk.person(P, st, 900 + (Fk.hash(L.seed, y) % 400));
      L.spouse = { nm: s.nm, line: s.line, y, alive: true };
      note(L, y, 'married', `${again ? 'married again: ' : 'married '}${s.nm} of the ${s.line} line${s.lineId === L.lineId ? ', a cousin' : ''}`);
    }
    if (L.spouse && L.spouse.alive && age >= 18 && age <= 44 && L.kids.length < 8 && r() < (famine ? 0.08 : 0.2)) {
      const nm = Fk.given(sp, r);
      L.kids.push({ nm, born: y, alive: true });
      note(L, y, 'child', `had a child, ${nm}`);
    }
    for (const c of L.kids) if (c.alive && y - c.born < 5 && y > c.born && r() < 0.015) { c.alive = false; c.died = y; note(L, y, 'grief', `lost their child ${c.nm}, not yet five`); }
    if (L.spouse && L.spouse.alive && y > L.spouse.y && r() < 0.008 + (age > 55 ? 0.03 : 0)) { L.spouse.alive = false; note(L, y, 'widowed', `lost their spouse, ${L.spouse.nm}`); }
    if (CRAFT[L.trade] && age >= 18 && age <= 70 && r() < 0.04) {
      const was = L.fame;
      L.fame = Math.round((L.fame + 0.2) * 100) / 100;
      if (was < 0.5 && L.fame >= 0.5) note(L, y, 'fame', `became known in ${L.town} as a fine ${CRAFT[L.trade]}`);
      else if (was < 1 && L.fame >= 1) note(L, y, 'fame', `was spoken of beyond ${L.town}: the best ${CRAFT[L.trade]} of the ${L.people}`);
    }
    if (age >= 105 || (age >= 40 && r() < 0.004 * Math.exp((age - 40) / 8))) {
      const n = L.kids.filter(c => c.alive).length;
      return D('old age', `died of old age at ${age}${n ? `, with ${n} ${n === 1 ? 'child' : 'children'} living` : ''}`);
    }
  }
  /** Each year (called from society.js, after the year's history is written): every followed life lives the years since it was last seen. */
  function year(P, S) {
    if (OFF.all || !P.lives || !P.lives.length) return;
    if ((P.p && P.p.geo || 0) > 30) { for (const L of P.lives) if (L.alive) L.last = P.year; return; } /* build 101: in deep time the years pass too fast to follow a life; it waits */
    const Lg = LedgerF(), alive = P.lives.filter(L => L.alive);
    if (!alive.length) return;
    const y0 = Math.min(...alive.map(L => L.last)), E = Lg ? Lg.all(P, e => e.y > y0 && e.y <= P.year) : [];
    for (const L of alive) {
      const from = Math.max(L.last + 1, P.year - 150), seen = {};
      for (let y = from; y <= P.year && L.alive; y++) oneYear(P, S, L, y, E, seen);
      if (L.alive && P.year - L.born > 105) die(L, P.year, 'old age', `died of old age, long ago now`);
      L.last = P.year;
    }
  }
  /** A life as one of a town's folk, for the close-up and its questions. */
  function asFolk(P, L) {
    const st = town(P, L.home), Ls = st && FolkF() ? FolkF().lines(st) : [], mine = Ls.find(x => x.h.id === L.lineId);
    const rank = mine ? mine.rank : L.rank, age = ageOf(P, L);
    return {
      key: L.key, home: L.home, town: L.town, sp: L.sp, people: L.people, nm: L.nm, line: L.line, lineId: L.lineId, households: mine ? Math.max(1, Math.round(mine.h.k)) : 1,
      rank, wealth: rank < 0.25 ? 'one of the richest lines' : rank > 0.75 ? 'one of the poorest lines' : 'a middling line', age, born: L.born,
      trade: age < 12 ? 'child' : L.trade, tradeName: age < 12 ? 'child' : L.tradeName, life: L.id
    };
  }
  /** Followed lives living in this town (for the close-up), and all lives last at this town (for its card). */
  const at = (P, stId) => (P.lives || []).filter(L => L.alive && L.home === stId);
  const of = (P, stId) => (P.lives || []).filter(L => L.home === stId);
  /** One short line about a life, for cards. */
  function line(P, L) {
    const kids = L.kids.filter(c => c.alive).length, work = L.tradeName === 'child' ? 'a child' : 'a ' + L.tradeName;
    const now = L.alive ? `${ageOf(P, L) < 12 ? 'a child' : work} of ${L.town}, ${ageOf(P, L)}` : `${work} of ${L.town}, died at ${L.died.a} (${L.died.why}, year ${L.died.y})`;
    return `${L.nm} of the ${L.line} line, ${now}${L.spouse ? `; married ${L.spouse.nm}${L.spouse.alive ? '' : ' (dead)'}` : ''}${L.kids.length ? `; ${L.kids.length} ${L.kids.length === 1 ? 'child' : 'children'}${kids < L.kids.length ? ` (${kids} living)` : ''}` : ''}${L.fame >= 0.5 ? '; known for their craft' : ''}${L.gen > 1 ? ` (generation ${L.gen})` : ''}`;
  }
  /** What they say when asked whether they remember you. */
  function remembers(P, L) {
    const T = L.talks.filter(t => !/remember/i.test(t.q)); /* the question being asked now is recorded after it is answered */
    if (!T.length) return L.talks.length ? { text: 'You asked me that a moment ago. Before that, no one ever had: no one else can hear you.', t: L.talks[L.talks.length - 1] } : null;
    if (!T.length) return null;
    const t = T.find(x => x.y < P.year) ? T.filter(x => x.y < P.year).slice(-1)[0] : T[T.length - 1], n = T.length;
    return { text: `I remember you. ${t.a <= 12 ? 'I was only a child' : `I was ${t.a}`} when you spoke to me${t.q ? ` and asked, "${t.q}"` : ''}${n > 2 ? `. You have spoken to me ${n} times now; no one else ever hears you` : ''}.`, t };
  }
  /** Their life in their own words: the last few things that happened to them. */
  const VERB = /^(was|went|had|lost|married|began|took|lived|heard|saw|fled|marched|came|worked|watched|became|died|working)\b/;
  function told(P, L, n) {
    return L.ev.filter(v => v.k !== 'born' && v.k !== 'voice').slice(-(n || 3)).map(v => `${v.a <= 1 ? 'Before I could walk' : `When I was ${v.a}`}, ${VERB.test(v.t) ? 'I ' + v.t.replace(/^working/, 'was working') : v.t}`);
  }
  /** Build 98: a family followed down the generations: the first life you followed, then each child you followed on, with when each lived. */
  function family(P, L) {
    let root = L; const seen = new Set();
    while (root && root.from && !seen.has(root.id)) { seen.add(root.id); const up = byId(P, root.from); if (!up) break; root = up; }
    const out = []; let x = root;
    while (x && out.length < 30) { out.push({ id: x.id, nm: x.nm, gen: x.gen || 1, born: x.born, died: x.died ? x.died.y : null, trade: x.tradeName, town: x.town, kids: x.kids.length, fame: x.fame >= 0.5 });
      const k = (x.kids || []).find(c => c.followed); x = k ? byId(P, k.followed) : null; }
    return out;
  }
  const familyLine = (P, L) => { const F = family(P, L); return F.length > 1 ? F.map(f => `${f.nm} (${f.born}–${f.died || 'living'}${f.fame ? ', known for their craft' : ''})`).join(' → ') : ''; };
  const api = { family, familyLine, follow, followChild, spoken, year, asFolk, at, of, line, remembers, told, byId, OFF, MAXLIVE };
  if (node) module.exports = api;
  else root.Lives = api;
})(typeof window !== 'undefined' ? window : globalThis);
