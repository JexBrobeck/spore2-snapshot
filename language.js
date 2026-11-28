/* Spore 2 — language: every speaking people has a tongue of its own, and tongues change.
 * Engine-agnostic, no DOM. A language is plain data (sounds, a word for each of about sixty ideas), so it saves with the game.
 * Change follows what is known of real languages in outline: words of the core vocabulary are replaced at about 14% a thousand years
 * (Swadesh's figure; real languages vary from about 4% to 20%), and sounds shift regularly, the same shift in every word that has the sound.
 * Daughter peoples inherit their parent's language and drift apart, so related tongues stay alike for a few thousand years and then do not.
 */
(function (root) {
  'use strict';
  const CONS = ['p', 't', 'k', 'm', 'n', 's', 'l', 'r', 'h', 'w', 'y', 'b', 'd', 'g', 'f', 'v', 'z', 'sh', 'ch', 'th', 'kw', 'ng'];
  const VOWS = ['a', 'e', 'i', 'o', 'u', 'ai', 'au', 'ei', 'oa'];
  // which sound a sound tends to turn into (lenition, voicing, and the like)
  const SHIFT = {
    p: ['b', 'f', 'h'],
    t: ['d', 'th', 's', 'ch'],
    k: ['g', 'h', 'ch', 'kw'],
    b: ['v', 'p', 'w'],
    d: ['z', 't', 'r'],
    g: ['k', 'h', 'y'],
    s: ['sh', 'h', 'z'],
    f: ['h', 'v'],
    m: ['n', 'w'],
    n: ['ng', 'l', 'm'],
    l: ['r', 'y', 'w'],
    r: ['l', 'h'],
    h: ['', 'k'],
    w: ['v', 'u'],
    y: ['i', 'ch'],
    v: ['b', 'w'],
    z: ['s', 'r'],
    sh: ['s', 'ch'],
    ch: ['sh', 't'],
    th: ['t', 's', 'f'],
    kw: ['k', 'p'],
    ng: ['n', 'g'],
    a: ['e', 'o', 'ai'],
    e: ['i', 'a', 'ei'],
    i: ['e', 'ai', 'ei'],
    o: ['u', 'a', 'oa'],
    u: ['o', 'au', 'oa'],
    ai: ['e', 'a'],
    au: ['o', 'a'],
    ei: ['i', 'e'],
    oa: ['o', 'a']
  };
  const CONCEPTS = [
    'i',
    'you',
    'we',
    'who',
    'what',
    'how',
    'where',
    'why',
    'not',
    'that',
    'food',
    'eat',
    'water',
    'fire',
    'stone',
    'tree',
    'grass',
    'ground',
    'sun',
    'moon',
    'night',
    'hunter',
    'danger',
    'young',
    'mother',
    'old',
    'home',
    'people',
    'stranger',
    'good',
    'big',
    'many',
    'wet',
    'hard',
    'see',
    'know',
    'catch',
    'run',
    'dig',
    'watch',
    'feed',
    'find',
    'come',
    'give',
    'do',
    'keep',
    'sing',
    'two',
    'side',
    'first',
    'then',
    'always',
    'from',
    'clay',
    'seed',
    'hand',
    'word',
    'dead',
    'skin',
    'round'
  ];
  let R = Math.random; /* the calling planet's seeded stream, set by create, fork and evolve */
  const pick = a => a[(R() * a.length) | 0];
  const tidy = w =>
    w
      .replace(/(.)\1+/g, '$1')
      .replace(/([aeiou]{2})[aeiou]+/g, '$1')
      .replace(/([^aeiou]{2})[^aeiou]+/g, '$1'); /* no doubled letters, no long runs of vowels or consonants */
  function syll(L, final) {
    const c = R() < 0.85 ? pick(L.cons) : '',
      v = pick(L.vows),
      e = final && R() < L.coda ? pick(L.codas) : '';
    return c + v + e;
  }
  function makeWord(L, short) {
    const n = short ? 1 : R() < L.long ? 2 : R() < 0.25 ? 3 : 1 + (R() < 0.6 ? 1 : 0);
    let w = '';
    for (let t = 0; t < 8; t++) {
      w = '';
      for (let i = 0; i < n; i++) w += syll(L, i === n - 1);
      w = tidy(w);
      if (w.length <= 9 && /[aeiou]/.test(w)) break;
    }
    return /[aeiou]/.test(w) ? w.slice(0, 10) : 'a';
  }
  const cap = w => (w ? w[0].toUpperCase() + w.slice(1) : w);
  function nameOf(L) {
    return cap(L.lex.word.length > 2 ? L.lex.word : L.lex.people) + pick(['an', 'ic', 'i', 'ish', 'a', 'en']);
  }
  /** A new language with no relatives. */
  function create(year, rnd) {
    R = rnd || PRIV;
    const cons = CONS.slice()
        .sort(() => R() - 0.5)
        .slice(0, 8 + ((R() * 5) | 0)),
      vows = VOWS.slice()
        .sort(() => R() - 0.5)
        .slice(0, 3 + ((R() * 3) | 0));
    const L = {
      cons,
      vows,
      codas: cons.filter(c => c.length === 1).slice(0, 4),
      coda: 0.15 + 0.4 * R(),
      long: 0.3 + 0.5 * R(),
      lex: {},
      born: year || 0,
      age: 0,
      shifts: 0,
      replaced: 0
    };
    const used = new Set();
    for (const c of CONCEPTS) {
      let w,
        n = 0;
      do w = makeWord(L, ['i', 'you', 'we', 'not', 'that'].includes(c));
      while (used.has(w) && n++ < 20);
      used.add(w);
      L.lex[c] = w;
    }
    L.name = nameOf(L);
    L.family = L.name;
    return L;
  }
  /** A daughter people's language: the same words to begin with, its own name, the same family. */
  function fork(L, year, rnd) {
    R = rnd || PRIV;
    const D = JSON.parse(JSON.stringify(L));
    D.born = year || 0;
    D.age = 0;
    shift(D);
    const nm = nameOf(D);
    D.name = nm === L.name ? nm + 'a' : nm;
    return D;
  }
  /** One regular sound change: every word that has the sound changes the same way. */
  function shift(L) {
    const all = L.cons.concat(L.vows),
      from = pick(all),
      to = pick(SHIFT[from] || ['']);
    if (from === to) return;
    const re = new RegExp(from, 'g');
    for (const c in L.lex) {
      const w = tidy(L.lex[c].replace(re, to));
      if (w.length >= 1 && w.length <= 10 && /[aeiou]/.test(w)) L.lex[c] = w;
    }
    const fix = (arr, pool) => {
      const i = arr.indexOf(from);
      if (i >= 0 && pool.includes(to)) arr[i] = to;
    };
    fix(L.cons, CONS);
    fix(L.vows, VOWS);
    L.cons = [...new Set(L.cons)];
    L.vows = [...new Set(L.vows)];
    if (!L.vows.length) L.vows = ['a'];
    L.codas = L.codas.filter(c => L.cons.includes(c));
    L.shifts++;
    /* sounds merge over the ages; new ones arise too, or every tongue would wear down to a handful of noises */
    while (L.cons.length < 7) {
      const c = pick(CONS.filter(x => !L.cons.includes(x)));
      if (!c) break;
      L.cons.push(c);
    }
    while (L.vows.length < 3) {
      const v = pick(VOWS.filter(x => !L.vows.includes(x)));
      if (!v) break;
      L.vows.push(v);
    }
    if (L.codas.length < 2) L.codas = L.cons.filter(c => c.length === 1).slice(0, 3);
  }
  /** Let `years` pass: words are replaced by new ones, and sounds shift. */
  function evolve(L, years, rnd) {
    R = rnd || PRIV;
    const pRep = 1 - Math.pow(0.86, years / 1000);
    for (const c of CONCEPTS) /* the core list only (build 71: number and direction words change by sound shifts alone) */
      if (L.lex[c] !== undefined && R() < pRep) {
        L.lex[c] = makeWord(L, L.lex[c].length <= 2);
        L.replaced++;
        if (L.loans && L.loans[c]) delete L.loans[c]; /* a loanword replaced in turn is no longer a loan */
      }
    let n = years / 1500;
    n = Math.min(12, Math.floor(n) + (R() < n % 1 ? 1 : 0));
    for (let i = 0; i < n; i++) shift(L);
    L.age += years;
    /* two meanings that have worn down to the same sound, or a word worn to almost nothing, get a fresh word */
    const seen = new Set();
    for (const c of CONCEPTS) {
      let w = L.lex[c],
        k = 0;
      while ((seen.has(w) || w.length < 2) && k++ < 12) {
        w = makeWord(L, false);
        L.replaced++;
      }
      L.lex[c] = w;
      seen.add(w);
    }
  }
  function dist(a, b) {
    const m = a.length,
      n = b.length,
      d = [];
    for (let i = 0; i <= m; i++) d[i] = [i];
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  /** How alike two languages are, 0 to 1: the share of ideas whose words are still recognisably the same word. */
  function similarity(A, B) {
    if (!A || !B) return 0;
    let s = 0;
    for (const c of CONCEPTS) {
      const a = A.lex[c],
        b = B.lex[c];
      if (dist(a, b) / Math.max(a.length, b.length) <= 0.34) s++;
    }
    return s / CONCEPTS.length;
  }
  /** Say a list of ideas in a language. Unknown ideas are left out. */
  function say(L, gloss, end) {
    if (!L) return '';
    const w = gloss
      .map(c => L.lex[c])
      .filter(Boolean)
      .join(' ');
    return w ? cap(w) + (end || '.') : '';
  }
  /** Build 68: fit a foreign word to a tongue's sounds. A sound the tongue lacks becomes one it shifts to, or its first sound of the kind. No draws. */
  const UNITS = CONS.concat(VOWS).sort((a, b) => b.length - a.length);
  function adapt(L, w) {
    let out = '', i = 0;
    while (i < w.length) {
      const u = UNITS.find(x => w.startsWith(x, i)) || w[i]; i += u.length;
      const vow = VOWS.includes(u), have = vow ? L.vows : L.cons;
      if (have.includes(u)) { out += u; continue; }
      const alt = (SHIFT[u] || []).find(x => have.includes(x));
      out += alt !== undefined ? alt : have[0] || u;
    }
    return out;
  }
  /** Take the word for `c` from tongue D into tongue L (a loanword), fitted to L's sounds. Skipped when it would sound like another of L's words. */
  function borrow(L, D, c) {
    if (!L || !D || !D.lex[c] || ['i', 'you', 'we', 'not', 'that'].includes(c)) return '';
    const w = adapt(L, D.lex[c]);
    if (!w || w === L.lex[c] || Object.keys(L.lex).some(k => k !== c && L.lex[k] === w)) return '';
    L.lex[c] = w; (L.loans || (L.loans = {}))[c] = D.name; L.borrowed = (L.borrowed || 0) + 1;
    return w;
  }
  /* Build 71: words a tongue gains as its people needs them. Numbers past two come with herding, farming and trade, and big ones with writing
     (counting is cultural: some living languages have words only for one, two and many). Directions by the sun come with farming's calendar;
     the cold and warm sides with boats and roads. A word a neighbour already has is often borrowed (numbers and directions travel with trade). */
  const EXTRA = ['one', 'three', 'four', 'five', 'ten', 'hundred', 'sunrise', 'sunset', 'north', 'south'];
  /** Give tongue L the words in `want` it lacks: borrowed from a donor tongue that has the word (with chance `lend`), else coined. Returns what was added. */
  function gain(L, want, rnd, donors, lend) {
    R = rnd || PRIV;
    const added = [];
    for (const c of want) {
      if (L.lex[c]) continue;
      const D = (donors || []).find(x => x && x.lex && x.lex[c]);
      let w = D && R() < (lend === undefined ? 0.6 : lend) ? adapt(L, D.lex[c]) : '';
      if (w && Object.values(L.lex).includes(w)) w = '';
      if (w) (L.loans || (L.loans = {}))[c] = D.name;
      else { let n = 0; do w = makeWord(L, c === 'one'); while (Object.values(L.lex).includes(w) && n++ < 20); }
      L.lex[c] = w; added.push({ c, w, from: L.loans && L.loans[c] && w === L.lex[c] && D ? D.name : '' });
    }
    return added;
  }
  /** Build 71: scripts. Each script draws a seeded set of signs: pictures (one sign a word), syllables (a sign a syllable), letters (a sign a sound). */
  const SIGNS = { pictures: '◇△○□⊕✕⌒☉☽⋈⊗⧖◬⬠⬡⊿∴≋⌂⚲'.split(''), syllables: 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'.split(''), letters: 'бгджзийлпфцчшщъыьэюяѣ'.split('') };
  /** Write words in a script: pictures give each word one sign; syllables a sign for each vowel-ended piece; letters a sign for each sound. */
  function write(S, text) {
    if (!S || !SIGNS[S.kind] || !text) return '';
    const set = SIGNS[S.kind], h = (str) => { let x = S.seed >>> 0; for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995) >>> 0; x = (x ^ (x >>> 15)) >>> 0; return set[x % set.length]; };
    return text.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter(Boolean).map(w =>
      S.kind === 'pictures' ? h(w) : S.kind === 'syllables' ? (w.match(/[^aeiou]*[aeiou]+|[^aeiou]+$/g) || [w]).map(h).join('') : (w.match(new RegExp(UNITS.join('|') + '|.', 'g')) || []).map(h).join('')
    ).join(' ');
  }
  /* Each public call borrows the caller's stream only for its own length, then hands back a private one (build 52): before, the planet's
     stream stayed lent out, so any later call (a card naming a people, a shift) drew from it and merely looking changed the planet's future. */
  let own = 0x2545f491; const PRIV = () => ((own = (Math.imul(own, 1664525) + 1013904223) >>> 0) / 4294967296);
  const lend = f => function () { const keep = R; try { return f.apply(this, arguments); } finally { R = keep === Math.random ? PRIV : keep === R ? PRIV : PRIV; } };
  R = PRIV;
  const api = { create: lend(create), fork: lend(fork), evolve: lend(evolve), similarity, say, shift: (L, rnd) => { const keep = R; R = rnd || PRIV; try { return shift(L); } finally { R = keep; } }, CONCEPTS, adapt, borrow, EXTRA, gain: lend(gain), write, SIGNS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Language = api;
})(typeof window !== 'undefined' ? window : globalThis);
