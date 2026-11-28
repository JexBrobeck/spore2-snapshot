/* Spore 2 — tellings (build 70): what a people says happened, against what did; beliefs that grow from it; and the places of its rites.
 *
 * A people remembers (memory.js). A speaking people also tells: its strongest memories become tellings, and tellings change as they are
 * retold. Oral tradition is known to change in a few regular ways (Vansina, Oral Tradition as History, 1985): time telescopes, so that the
 * remembered past runs straight from the founding to the recent; a defeat is put down to treachery or angry gods; victories grow; enemies become
 * monstrous; one leader becomes the hero of every deed; the place is forgotten and becomes "the old home". Each generation (25 years) of telling
 * may change a telling once; writing slows that fivefold, since the words are fixed. A people with kept stories (lore) keeps a telling after the
 * memory behind it has faded: it becomes a myth.
 *
 * From tellings come beliefs: angry gods (losses blamed on the gods, or famines and sicknesses told again and again), a chosen people
 * (victories grown great), strangers bring ruin (defeats told as the work of monstrous strangers or of traitors), and the land remembers (the
 * founding told as a hero's deed). A belief does something small: angry gods and the land remembers raise a rite place in the people's
 * greatest town (a shrine, a circle of stones, a holy spring), which calms it a little; a chosen people is bolder; a people that fears strangers
 * learns from them more slowly. Every belief is in the ledger with the tellings that made it.
 *
 * The world never reads the ledger to decide anything here: tellings come from memories (part of the world); the ledger entry a telling is
 * about is kept only so the Story can set "what they say" beside "what happened". Changes draw from a stream of their own (seeded by year,
 * people and telling), so tellings do not shift the planet's other draws. Tellings.OFF.all gives back build 69.
 */
(function (root) {
  'use strict';
  const OFF = { all: false, wide: false, voice: false }; /* voice: build 83 (the player remembered, believed in, prayed to) */ /* wide: build 76 (beliefs from the land, rites that cost, priests, beliefs that spread) */
  const wide = () => !OFF.all && !OFF.wide;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js'));
  const Memory_ = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const GEN = 25, MAXT = 8;
  /* which ledger kinds a memory of each kind may be about (to find "what happened") */
  const ABOUT = { famine: ['famine'], raided: ['raid'], lost: ['conquest', 'sack'], defeat: ['peace', 'war'], victory: ['raid', 'conquest', 'sack', 'peace'], plague: ['plague'], turning: ['turning'], sea: ['founded'], landing: ['founded'], crushed: ['turning'], revolt: ['turning'], flood: ['flood', 'migrated'], calamity: ['eruption', 'deluge', 'drought', 'answered'] };
  /* the changes retelling makes, each with the memory kinds it can touch */
  const CHANGES = {
    old: { kinds: null, word: 'time telescoped: the year is forgotten, it was "long ago"' },
    gods: { kinds: ['famine', 'plague', 'lost', 'defeat', 'sea', 'hardship', 'flood', 'calamity'], word: 'put down to angry gods' },
    traitor: { kinds: ['lost', 'defeat', 'crushed'], word: 'put down to a traitor within' },
    monsters: { kinds: ['raided', 'lost', 'defeat'], word: 'the enemy grew monstrous' },
    great: { kinds: ['victory', 'landing', 'revolt'], word: 'the victory grew great' },
    hero: { kinds: ['victory', 'landing', 'revolt', 'turning'], word: 'one hero did it all' },
    skyfather: { kinds: ['voice'], word: 'the voice became a god of the sky' },
    home: { kinds: ['famine', 'plague', 'hardship', 'lost', 'raided', 'sea', 'landing', 'revolt', 'crushed'], word: 'the place forgotten: it became "the old home"' } /* only a place of their own */
  };
  /** A private stream for one telling's change: the same world tells the same tales, and nothing else is shifted. */
  const rnd = (a, b, c) => { let h = (Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677) ^ Math.imul(c | 0, 3812015801)) >>> 0; return () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };
  const say = (sp, t) => {
    let s = t.base;
    const has = c => t.ch.includes(c), place = t.place;
    if (has('home') && place) s = s.split(place).join('the old home');
    if (has('monsters') && t.foe) s = s.split('the ' + t.foe).join(`the ${t.foe}, who were giants and devils`);
    if (has('great')) s = /^the raids on /.test(s) ? s.replace(/^the raids on /, 'the great war against ') : s.replace(/^the /, 'the great ');
    if (has('hero')) s += `, led by ${t.hero || 'the first of the ' + sp.name}`;
    if (has('gods')) s += ', because the gods were angry with us';
    if (has('traitor')) s += ', because one of our own betrayed us';
    if (has('skyfather')) s = s.replace('the voice from the sky', 'the sky-father');
    s = (has('old') ? 'Long ago, ' : `In the year ${t.year}, `) + s;
    return s[0].toUpperCase() + s.slice(1);
  };
  const foeOf = text => { const m = text.match(/ by the ([A-Z][\w'-]+)|of the ([A-Z][\w'-]+) on /); return m ? m[1] || m[2] : ''; };
  const placeOf = text => { const m = text.match(/(?:at|of|on) ([A-Z][\w'-]+(?: [A-Z][\w'-]+)?)/); return m ? m[1] : ''; };
  /** The ledger entry a memory is about (kept only for the Story). */
  function aboutEntry(P, sp, m) {
    const ks = ABOUT[m.kind]; if (!ks || !P.ledger) return 0;
    const Lg = Ledger_(), place = placeOf(m.text);
    const e = Lg.last(P, x => ks.includes(x.k) && Math.abs(x.y - m.year) <= 5 && (x.p === sp.id || x.q === sp.id) && (!place || [x.tn, x.xn].includes(place) || x.text.includes(place)));
    return e ? e.id : 0;
  }
  /** One year (or a long span) of telling, for every speaking people with memories. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    const M = Memory_(), Lg = Ledger_();
    for (const sp of P.animals) {
      if (!sp.skills || !sp.skills.language || !S.some(s => s.sp === sp.id)) continue;
      const T = sp.tellings || (sp.tellings = []);
      /* the strongest memories are told */
      for (const m of M.strongest(P, sp, 4)) {
        if (m.w < 0.3 || T.some(t => t.base === m.text)) continue;
        /* the same memory, renewed (memory.js folds a like event within 20 years into one): the telling follows it */
        const same = T.find(t => !t.myth && t.kind === m.kind && Math.abs(t.year - m.year) <= 20 && !t.ch.length);
        if (same) { same.base = m.text; same.year = m.year; same.place = placeOf(m.text); same.foe = foeOf(m.text); same.e = aboutEntry(P, sp, m); continue; }
        const ruler = (sp.persons || []).find(p => p.alive !== false && (p.role === 'ruler' || p.role === 'war'));
        T.push({ id: (sp.tellN = (sp.tellN || 0) + 1), kind: m.kind, base: m.text, year: m.year, since: P.year, ch: [], foe: foeOf(m.text), place: placeOf(m.text), hero: ruler ? ruler.nm : '', e: aboutEntry(P, sp, m), at: P.year });
      }
      /* retold: each generation may change a telling; writing fixes the words */
      const pace = sp.skills.writing ? 0.07 : 0.35;
      for (const t of T) {
        const gens = Math.floor((P.year - t.at) / GEN); if (gens < 1) continue;
        t.at += gens * GEN;
        const R = rnd(P.year, sp.id, t.id);
        for (let g = 0; g < Math.min(gens, 6); g++) {
          if (R() >= pace) continue;
          const can = Object.keys(CHANGES).filter(c => !t.ch.includes(c) && (!CHANGES[c].kinds || CHANGES[c].kinds.includes(t.kind)) && !(c === 'gods' && t.ch.includes('traitor')) && !(c === 'traitor' && t.ch.includes('gods')));
          if (!can.length) break;
          t.ch.push(can[Math.floor(R() * can.length)]);
        }
      }
      /* a telling whose memory has faded is forgotten, unless the people keeps stories: then it is a myth */
      const live = new Set(M.strongest(P, sp, 16).map(m => m.text));
      for (const t of T) if (!live.has(t.base) && !t.myth) { if (sp.lore && P.year - t.since >= 2 * GEN) t.myth = P.year; else t.gone = true; } /* a myth is a tale told for two generations at least */
      sp.tellings = T.filter(t => !t.gone).sort((a, b) => (b.myth ? 0 : 1) - (a.myth ? 0 : 1) || b.since - a.since).slice(0, MAXT);
      beliefs(P, S, sp, Lg, H);
    }
    if (wide()) { offerings(P, S, yrs); spread(P, S, yrs, Lg, H); }
    if (!OFF.voice) voices(P, S, Lg);
  }
  const BELIEFS = {
    gods: { name: 'the gods are angry and must be fed', rite: 'a shrine for offerings', calm: 0.05 },
    chosen: { name: 'we are a chosen people', bold: 0.1 },
    strangers: { name: 'strangers bring ruin', learn: 0.5 },
    land: { name: 'the land remembers its founders', rite: 'a circle of standing stones for the founders', calm: 0.03 },
    /* build 76: beliefs from the land itself, held by a people whose towns stand by it and who tell of their past */
    river: { name: 'the river gives life', rite: 'a shrine at the river', calm: 0.04, where: 'river', geo: true },
    mountain: { name: 'the mountain is holy', rite: 'a sanctuary below the mountain', calm: 0.04, where: 'mountain', geo: true },
    sea: { name: 'the sea gives and takes', rite: 'an altar by the shore', calm: 0.03, where: 'coast', geo: true },
    sky: { name: 'the sky speaks to us', rite: 'a ring of stones to watch the sky', calm: 0.03 },
    /* build 83: the player, as the people come to know it */
    voice: { name: 'a voice from the sky watches over us', rite: 'a high place where the voice is heard', calm: 0.03 }
  };
  /* build 76: what a people's towns stand by */
  const near4 = (P, k) => { const W = P.W, i = k % W, j = (k / W) | 0; return [j * W + ((i + 1) % W), j * W + ((i + W - 1) % W), j > 0 ? k - W : k, j < P.H - 1 ? k + W : k]; };
  const onRiver = (P, st) => !!(P.flow && P.flow[st.k] > 1000);
  const onCoast = (P, st) => near4(P, st.k).some(q => P.elev[q] <= 0) && P.elev[st.k] > 0;
  function byMountain(P, st) { const W = P.W, i0 = st.k % W, j0 = (st.k / W) | 0; let hi = 0; for (let dj = -3; dj <= 3; dj++) { const j = j0 + dj; if (j < 0 || j >= P.H) continue; for (let di = -3; di <= 3; di++) { const e = P.elev[j * W + ((i0 + di + W) % W)]; if (e > hi) hi = e; } } return hi > 2500 ? hi : 0; }
  function landOf(P, mine, sp) {
    const n = mine.length || 1;
    return { river: mine.filter(st => onRiver(P, st)).length / n, coast: sp.land === false ? 1 : mine.filter(st => onCoast(P, st)).length / n, mountain: Math.max(0, ...mine.map(st => byMountain(P, st))) };
  }
  /** The priest of a town's rite place: one keeper a generation (30 years), named in the people's tongue. Drawn when looked at; never saved. */
  function priestOf(P, st) {
    if (!st.rite) return '';
    const sp = (P.animals || []).find(a => a.id === st.sp), L = sp && sp.lang && sp.lang.lex ? Object.values(sp.lang.lex) : ['ka', 'lo', 'mi'], g = Math.floor(P.year / 30);
    let h = (Math.imul(st.id | 0, 2654435761) ^ Math.imul(g, 40503) ^ 0x9e37) >>> 0; const r = () => { h = (Math.imul(h ^ (h >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; h = (h ^ (h >>> 13)) >>> 0; return h / 4294967296; };
    const a = L[Math.floor(r() * L.length)], b = L[Math.floor(r() * L.length)];
    const w = (a.slice(0, 3) + b.slice(-2)).replace(/(.)\1+/g, '$1');
    return w[0].toUpperCase() + w.slice(1);
  }
  /** Beliefs from the tellings: once held, a belief stays while two tellings (or one myth) still carry it. */
  function beliefs(P, S, sp, Lg, H) {
    const T = sp.tellings || [], B = sp.beliefs || (sp.beliefs = []);
    const carry = {
      gods: T.filter(t => t.ch.includes('gods') || ((t.kind === 'famine' || t.kind === 'plague') && T.filter(u => u.kind === t.kind).length >= 2)),
      chosen: T.filter(t => t.ch.includes('great') || (t.kind === 'victory' && t.ch.includes('hero'))),
      strangers: T.filter(t => (t.ch.includes('monsters') || t.ch.includes('traitor')) && t.foe),
      land: T.filter(t => t.ch.includes('hero') && (t.kind === 'landing' || t.myth))
    };
    /* build 83: a people that was answered, and found the answers true, comes to believe in the voice; a voice long silent is doubted */
    if (!OFF.voice) carry.voice = sp.voice && sp.voice.helped > 0 ? T.filter(t => t.kind === 'voice').concat(T.filter(t => t.kind === 'voice').length && sp.voice.helped >= 2 ? T.filter(t => t.kind === 'voice') : []).slice(0, 2) : [];
    const mine = S.filter(s => s.sp === sp.id), geo = wide() && P.elev && P.W ? landOf(P, mine, sp) : null; /* a world without a map (a test's stub) has no land to hold holy */
    if (geo) { /* a people that tells of its past, by a river, the sea or a high mountain, comes to hold it holy */
      const told = T.length >= 2 ? T.slice(0, 2) : [];
      /* one spirit of the land for a people: what most of its towns stand by (a great mountain counts as much as every town by the water) */
      const score = { river: geo.river >= 0.5 ? geo.river : 0, sea: geo.coast >= 0.6 ? geo.coast : 0, mountain: geo.mountain ? 0.8 : 0 };
      const top = Object.keys(score).sort((a, b) => score[b] - score[a])[0], held = ['river', 'sea', 'mountain'].find(x => B.some(b => b.id === x && !b.fading));
      for (const x of ['river', 'sea', 'mountain']) carry[x] = (held ? x === held && score[x] > 0 : x === top && score[x] > 0) ? told : [];
      carry.sky = T.filter(t => t.kind === 'blessing' || t.kind === 'warning').concat(T.filter(t => t.kind === 'blessing' || t.kind === 'warning').length ? told : []).slice(0, 2);
    }
    for (const id of Object.keys(BELIEFS)) {
      if (!carry[id]) continue;
      const has = B.find(b => b.id === id), c = carry[id], strong = c.length >= 2 || c.some(t => t.myth);
      if (has && has.convert && P.year - has.since < 200) continue; /* a belief taken from neighbours is kept two centuries without tellings of its own */
      if (!has && strong) {
        const K = BELIEFS[id], b = { id, name: K.name, since: P.year, from: c.slice(0, 3).map(t => t.id) };
        B.push(b);
        const home = riteTown(P, S, sp, K);
        if (K.rite && home && !home.rite) home.rite = { kind: id, name: K.rite, year: P.year, sp: sp.id };
        Lg.add(P, 'belief', { text: `The ${sp.name} came to believe that ${K.name}`, p: sp.id, pn: sp.name, t: home ? home.id : undefined, tn: home ? home.name : undefined,
          c: (K.geo && geo ? [id === 'river' ? Lg.F('river', geo.river, 'share of their towns on a great river') : id === 'sea' ? Lg.F('coast', geo.coast, 'share of their towns on the shore') : Lg.F('peak', geo.mountain, 'the height of the mountain above their towns', ' m')] : [])
            .concat(c.slice(0, 3).map(t => (t.e ? Lg.E(t.e, `they tell: "${say(sp, t)}"`) : Lg.W(`they tell: "${say(sp, t)}"`)))).concat(K.rite && home ? [Lg.W(`${K.rite} was raised at ${home.name}`)] : []), d: { belief: id } });
        if (P.log_) P.log_(sp, `came to believe that ${K.name}`);
        if (H && H.ev && home && K.rite) H.ev(home, `Raised ${K.rite}: the ${sp.name} believe ${K.name}`);
      } else if (has && !c.length && !has.fading) has.fading = P.year;
      else if (has && c.length) delete has.fading;
    }
    /* a belief no telling carries for a century is let go */
    sp.beliefs = B.filter(b => !(b.fading && P.year - b.fading >= 100));
  }
  /** Where a rite place goes: the greatest town of the people that has none yet, and for a belief of the land, a town by that river, shore or mountain. */
  function riteTown(P, S, sp, K) {
    const mine = S.filter(s => s.sp === sp.id && !s.rite).sort((x, y) => (y.size || 0) - (x.size || 0));
    const fit = K.where === 'river' ? mine.filter(st => onRiver(P, st)) : K.where === 'coast' ? mine.filter(st => onCoast(P, st)) : K.where === 'mountain' ? mine.filter(st => byMountain(P, st)) : mine;
    return fit[0] || mine[0] || S.filter(s => s.sp === sp.id).sort((x, y) => (y.size || 0) - (x.size || 0))[0];
  }
  /** Build 76: rites cost. Each year a rite place takes offerings from its town's stores, twice as much where the gods are thought angry. */
  function offerings(P, S, yrs) {
    for (const st of S) {
      if (!st.rite || !(st.food > 0)) continue;
      const sp = (P.animals || []).find(a => a.id === st.sp), f = Math.min(0.3, 0.01 * Math.min(yrs, 30) * (holds(sp, 'gods') ? 2 : 1)), give = st.food * f;
      st.food -= give; st.rite.offered = (st.rite.offered || 0) + give;
    }
  }
  /** Build 76: beliefs travel. Along trade routes between peoples who understand each other, a belief one holds may be taken up by the other
   *  (converts), unless they fear strangers; a people's own pride (chosen) and fears (strangers) do not travel. */
  function spread(P, S, yrs, Lg, H) {
    const stAt = new Map(S.map(s => [s.k, s])), spOf = new Map((P.animals || []).map(a => [a.id, a])), n = new Map();
    for (const r of P.routes || []) if (r.cross) { const A = stAt.get(r.a), B = stAt.get(r.b); if (!A || !B || A.sp === B.sp) continue; const k = Math.min(A.sp, B.sp) + ':' + Math.max(A.sp, B.sp); n.set(k, (n.get(k) || 0) + 1); }
    for (const [k, routes] of [...n.entries()].sort()) {
      const [ia, ib] = k.split(':').map(Number), A = spOf.get(ia), B = spOf.get(ib); if (!A || !B) continue;
      for (const [x, y] of [[A, B], [B, A]]) {
        const und = (y.under && y.under[x.id]) || 0; if (und < 0.25 || holds(y, 'strangers')) continue;
        for (const b of x.beliefs || []) {
          if (b.fading || b.id === 'chosen' || b.id === 'strangers' || (y.beliefs || []).some(c => c.id === b.id)) continue;
          const R = rnd(P.year, x.id * 31 + y.id, b.id.length * 97 + b.id.charCodeAt(0));
          if (R() >= 1 - Math.exp(-0.004 * routes * und * Math.min(yrs, 30))) continue;
          const K = BELIEFS[b.id], home = riteTown(P, S, y, K);
          (y.beliefs || (y.beliefs = [])).push({ id: b.id, name: K.name, since: P.year, from: [], convert: x.name });
          if (K.rite && home && !home.rite) home.rite = { kind: b.id, name: K.rite, year: P.year, sp: y.id, from: x.name };
          Lg.add(P, 'belief', { text: `The ${y.name} took up the belief of the ${x.name} that ${K.name}`, p: y.id, pn: y.name, q: x.id, qn: x.name, t: home ? home.id : undefined, tn: home ? home.name : undefined,
            c: [Lg.W(`carried along the trade routes from the ${x.name}`), Lg.F('routes', routes, 'routes between them'), Lg.F('under', und, 'how well they understand each other')], d: { belief: b.id, convert: 1 } });
          if (H && H.ev && home && K.rite) H.ev(home, `Raised ${K.rite}, a rite taken from the ${x.name}`);
        }
      }
    }
  }
  /** Build 83: a people that believes in the voice prays to it in hard times (famine, a town lost, a sickness), and doubts it when it stays silent
   *  a long time (80 years without an answer): the belief begins to fade. */
  function voices(P, S, Lg) {
    for (const sp of P.animals || []) {
      const b = (sp.beliefs || []).find(x => x.id === 'voice'); if (!b) continue;
      const V = sp.voice || {}, silent = P.year - (V.last || 0);
      if (silent > 80 && !b.fading && !b.doubted) { b.doubted = P.year; b.fading = P.year; Lg.add(P, 'belief', { text: `The ${sp.name} began to doubt the voice from the sky, silent for ${silent} years`, p: sp.id, pn: sp.name, c: [Lg.F('silent', silent, 'years since the voice last spoke')], d: { belief: 'voice', doubt: 1 } }); }
      if (V.last && P.year - V.last <= 80 && b.doubted) { delete b.doubted; delete b.fading; }
      if (b.fading || (sp.prayer && P.year - sp.prayer.year < 15)) continue;
      const Mm = Memory_(), m = Mm.strongest(P, sp, 4).find(x => (x.kind === 'famine' || x.kind === 'lost' || x.kind === 'plague' || x.kind === 'defeat') && P.year - x.year <= 2);
      if (!m) continue;
      const what = { famine: 'hunger', lost: 'a town lost', plague: 'sickness', defeat: 'a war lost', flood: 'the rising sea', calamity: 'the calamity' }[m.kind];
      sp.prayer = { year: P.year, what, text: `The ${sp.name} pray to the voice from the sky: ${m.text}. What should we do?` };
      Lg.add(P, 'prayer', { text: sp.prayer.text, p: sp.id, pn: sp.name, c: [Lg.W(`they believe ${BELIEFS.voice.name}`), Lg.W(`${what} came upon them`)], d: { what } });
    }
  }
  const holds = (sp, id) => !OFF.all && !!(sp && sp.beliefs && sp.beliefs.some(b => b.id === id && !b.fading));
  /** Effects, for the other systems. */
  const boldBonus = sp => (holds(sp, 'chosen') ? BELIEFS.chosen.bold : 0);
  const learnMult = sp => (holds(sp, 'strangers') ? BELIEFS.strangers.learn : 1);
  const riteCalm = st => (!OFF.all && st.rite ? (BELIEFS[st.rite.kind] || {}).calm || 0 : 0);
  /** What a people tells, in words: the telling now, what it was, and how it changed. */
  function told(P, sp) {
    return (sp.tellings || []).map(t => ({ id: t.id, now: say(sp, t), was: `In the year ${t.year}, ${t.base}`, changes: t.ch.map(c => CHANGES[c].word), myth: !!t.myth, e: t.e, kind: t.kind }));
  }
  /** The tellings, among every people, that are about one ledger entry (for the Story's "what they say"). */
  function about(P, id) {
    const out = [];
    for (const sp of P.animals || []) for (const t of sp.tellings || []) if (t.e === id) out.push({ people: sp.name, now: say(sp, t), changes: t.ch.map(c => CHANGES[c].word) });
    return out;
  }
  const api = { OFF, wide, priestOf, landOf, CHANGES, BELIEFS, year, told, about, holds, boldBonus, learnMult, riteCalm, say };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tellings = api;
})(typeof window !== 'undefined' ? window : globalThis);
