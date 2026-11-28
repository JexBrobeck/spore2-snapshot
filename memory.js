/* Spore 2 — memory: what a people remembers, how it weighs on them, and the turning (a people choosing to go backwards).
 *
 * A people's memory is a short list of what happened to it: famines, raids, towns lost, victories, revolts, a turning lived through. Each memory
 * leaves something behind: fear (caution in war, hoarding), grief (grievance, the wish to undo a loss), pride (boldness), or a lesson (a warning
 * against going down a road again). Memories fade: spoken memory lasts about three generations (Jan Assmann's "communicative memory", 80 to 100
 * years); writing keeps it about five times longer, and kept stories (lore) half as long again.
 *
 * The turning. A people with a ruler, carrying grief (towns lost, defeat, famine) and deep inequality, can follow a strongman who promises to undo
 * the loss: power is seized and concentrated, strangers are driven off, trade with outsiders shrinks, those who ask why are silenced and their
 * writings burned, and raiding rises. Germany after 1918 is the pattern: defeat, a punishing peace, hunger and ruin of savings, then a turning
 * taken willingly. Such regimes lasted about 12 to 40 years (Germany 12, Italy 21, Spain 36, Portugal 41). It ends faster after defeat; when it
 * ends, the old rules come back, the silenced ideas return, and the years are remembered as a lesson that makes another turning less likely for as
 * long as the memory lasts (West Germany's reckoning with its past). After it, ideas come faster again for a generation.
 *
 * Engine-agnostic: no DOM. Called once a model year from society.js.
 */
(function (root) {
  'use strict';
  const MOOD = new WeakMap(); /* build 104 */
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); /* build 61: causes written down when things happen */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const KINDS = {
    famine: { fear: 0.7, grief: 0.3, word: 'hunger' },
    raided: { fear: 0.4, grief: 0.4, word: 'raids' },
    lost: { fear: 0.6, grief: 1.2, word: 'a town lost' },
    defeat: { fear: 0.3, grief: 0.9, word: 'a war lost' },
    hardship: { fear: 0.2, grief: 0.5, word: 'hungry years', cap: 2 },
    story: { fear: 0.15, word: 'a tale' },
    victory: { pride: 1, word: 'victory' },
    revolt: { grief: 0.2, pride: 0.3, word: 'a rising' },
    crushed: { grief: 0.6, fear: 0.4, word: 'a rising crushed' },
    turning: { lesson: 1, word: 'the turning' },
    sea: { fear: 0.3, grief: 0.6, word: 'lost at sea' } /* boats.js: settlers or crews who never came back */,
    landing: { pride: 0.7, word: 'a landing' } /* boats.js: a new shore reached */,
    blessing: { pride: 0.5, word: 'a blessing' } /* omens.js: a sign of plenty */,
    warning: { fear: 0.5, lesson: 0.4, word: 'a warning' } /* omens.js: a sign of danger */,
    plague: { fear: 0.6, grief: 0.8, word: 'the sickness' } /* disease.js: a great dying leaves fear of crowds and strangers, and grief */,
    calamity: { fear: 0.6, grief: 0.6, word: 'the calamity' } /* build 86: a fire mountain, a great flood, a drought */,
    flood: { fear: 0.5, grief: 0.7, word: 'the flood' } /* build 85: the sea rose over their shore */,
    voice: { pride: 0.2, lesson: 0.3, word: 'the voice' } /* build 83: the player's answers, remembered as a voice that taught them */
  };
  const TAU = 80;
  const now = P => P.clock || 0;
  /** How long a people keeps a memory: spoken, written, or kept in stories. */
  const span = sp => TAU * (sp.skills && sp.skills.writing ? 5 : 1) * (sp.lore ? 1.5 : 1) * (sp.keeperK || 1); /* a keeper of stories holds them longer (persons.js) */
  const Pers = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const weight = (sp, m, t) => m.w0 * Math.exp(-Math.max(0, t - m.t) / span(sp));
  /** Something happened to a people: remember it. The same kind within a few years strengthens one memory rather than adding another. */
  function remember(P, sp, kind, text, w) {
    if (!sp || !KINDS[kind]) return null;
    const M = sp.memory || (sp.memory = []),
      t = now(P);
    w = w === undefined ? 1 : w;
    if (!(w > 0)) return null;
    MOOD.delete(sp);
    const same = M.find(m => m.kind === kind && (t - m.t < 20 || m.text === text));
    if (same) {
      same.w0 = Math.min(KINDS[kind].cap || 5, weight(sp, same, t) + w);
      same.t = t;
      same.text = text;
      same.year = P.year;
      same.geo = P.geoYears || 0;
      return same;
    }
    const m = { kind, text, w0: Math.min(5, w), t, year: P.year, geo: P.geoYears || 0 };
    M.unshift(m);
    if (M.length > 16) {
      M.sort((a, b) => weight(sp, b, t) - weight(sp, a, t));
      M.length = 16;
      M.sort((a, b) => b.t - a.t);
    }
    return m;
  }
  /** What a people's memories add up to now: fear, grief, pride and lesson. */
  function mood(P, sp) {
    const t = now(P);
    const c = MOOD.get(sp); if (c && c.t === t) return c.o; /* build 104: the cache lives beside the people, not on it (a field on it was saved, so reading a mood changed the save) */
    const o = { fear: 0, grief: 0, pride: 0, lesson: 0 };
    for (const m of sp.memory || []) {
      const K = KINDS[m.kind],
        w = weight(sp, m, t);
      for (const k of ['fear', 'grief', 'pride', 'lesson']) if (K[k]) o[k] += K[k] * w;
    }
    MOOD.set(sp, { t, o });
    return o;
  }
  /** The memories that still weigh, strongest first, in words. */
  function strongest(P, sp, n) {
    const t = now(P);
    return (sp.memory || [])
      .map(m => ({ m, w: weight(sp, m, t) }))
      .filter(x => x.w > 0.08)
      .sort((a, b) => b.w - a.w)
      .slice(0, n || 4)
      .map(x => ({
        kind: x.m.kind,
        text: x.m.text,
        w: x.w,
        year: x.m.year,
        geo: x.m.geo,
        strength: x.w > 1.2 ? 'raw' : x.w > 0.5 ? 'strong' : x.w > 0.2 ? 'fading' : 'faint'
      }));
  }

  /** One year (or a long span): the turning begins, holds or ends. H = helpers from society.js: name(sp), rev(R, text), ev(st, text), boldOf(sp). */
  function year(P, S, yrs, long, H) {
    for (const sp of P.animals) {
      const mine = S.filter(s => s.sp === sp.id);
      if (!mine.length) {
        if (sp.turn) end(P, sp, H, 'scattered');
        continue;
      }
      const md = mood(P, sp),
        gin = mine.reduce((t, s) => t + (s.gini || 0.17), 0) / mine.length,
        Rs = (P.realms || []).filter(R => mine.some(s => s.realm === R.id));
      sp.grievance = md.grief + 2 * Math.max(0, gin - 0.3); /* what a strongman can promise to undo */
      if (!sp.turn) {
        if (!Rs.length || !sp.skills.language || Turning.OFF) continue;
        const conc = Math.max(...Rs.map(R => R.conc)),
          bold = H.boldOf ? H.boldOf(sp) : 0.5;
        const G = sp.grievance - 1.5 * md.lesson + (sp.turnPush || 0),
          k = Pers().strongman(P, sp).k,
          lam = 0.006 * Math.max(0, G - 1) * (0.4 + bold) * (0.5 + conc) * k; /* a turning needs a strongman with standing and a grievance (persons.js) */
        if (lam > 0) {
          const TP = P.turnPersons || (P.turnPersons = [0, 0]);
          TP[0] += lam;
          TP[1] += lam / k;
        } /* the same moment's hazard without the strongman, for tests */
        if (lam > 0 && P.rand() < 1 - Math.exp(-lam * Math.min(yrs, 30))) begin(P, sp, mine, Rs, H);
      } /* at most one generation's chance per step: a long step is not a hundred chances in a row */
      else {
        const T = sp.turn,
          age = now(P) - T.t,
          lost = (sp.lostTowns || 0) - T.lost0,
          haz = (age < 12 ? 0.012 : 0.04) * (lost > 0 ? 3 : 1);
        if (P.rand() < 1 - Math.exp(-haz * Math.min(yrs, 500))) end(P, sp, H, lost > 0 ? 'defeat' : 'time');
      }
    }
  }
  const Turning = { OFF: false };
  function begin(P, sp, mine, Rs, H) {
    const top = strongest(P, sp, 4).find(x => KINDS[x.kind].grief),
      why = top ? top.text : 'the hard years',
      man = Pers().strongman(P, sp).p,
      house = (man && man.house) || (H.pick && Rs.length && H.pick(Rs[0])) || (H.name ? H.name(sp) : 'the strong'); /* the strongman's family, or one from below the old elite */
    const T = {
      t: now(P),
      year: P.year,
      geo: P.geoYears || 0,
      house,
      why,
      lost0: sp.lostTowns || 0,
      old: (sp.norms || []).map(n => ({ ...n })),
      banned: []
    };
    for (const R of Rs) {
      T.realms = (T.realms || []).concat(R.id);
      R.conc = Math.max(R.conc, 0.85);
      R.succ = 'seized';
      R.legit = 'war';
      if (R !== Rs[0] && H.pick) H.pick(R);
      else {
        const seat = (P.settlements || []).find(s => s.id === R.seat),
          atSeat = man && man.line && seat && man.st === seat.id && (seat.hh || []).some(h => h.id === man.line && h.nm === man.house) /* line ids are kept per town: the same id at another town is another family */;
        if (atSeat) R.houseLine = man.line;
        else if (man && H.pick) H.pick(R); /* the strongman's line is not at the seat: a family there rules in his name */
        R.house = atSeat || !man ? house : R.house;
      }
      R.crisis = P.year;
      if (H.rev) H.rev(R, `${man ? man.nm + ', a strongman' : 'A strongman'} of the house of ${R.house || house} took power, promising to undo ${why}`);
    }
    sp.norms = sp.norms || [];
    const set = (topic, id, text) => {
      const n = sp.norms.find(x => x.topic === topic);
      if (n) {
        n.id = id;
        n.text = text;
        n.strength = Math.max(n.strength, 0.9);
      } else sp.norms.push({ topic, id, text, strength: 0.9, born: P.year, geo: P.geoYears || 0, written: !!sp.code });
    };
    set('strangers', 'drive', 'strangers are driven off');
    if (sp.norms.some(n => n.topic === 'feud')) set('feud', 'venge', "a killing is answered by the victim's kin");
    for (const id of ['philosophy', 'science']) if (sp.skills[id]) T.banned.push(id);
    sp.turn = T;
    if (man) T.man = Pers().turned(P, sp, T) ? man.nm : '';
    P.turnings = (P.turnings || 0) + 1;
    {
      const Lg = Ledger_();
      Lg.add(P, 'turning', {
        text: `The ${sp.name} turned back under ${man ? man.nm + ' of ' : ''}the house of ${house}`,
        p: sp.id, pn: sp.name,
        c: [Lg.W(`a strongman promised to undo ${why}`), Lg.F('grievance', sp.grievance, 'their grievance (memories of hunger, loss and defeat)'), T.banned.length ? Lg.W('those who asked why were silenced') : null]
      });
    }
    if (P.log_)
      P.log_(
        sp,
        `turned back under the house of ${house}, who promised to undo ${why}: strangers driven off${T.banned.length ? ', those who asked why silenced and their writings burned' : ''}`
      );
    for (const st of mine)
      if (H.ev) H.ev(st, `The house of ${house} seized power: strangers are to be driven off${T.banned.length ? ' and the askers silenced' : ''}`);
  }
  function end(P, sp, H, how) {
    const T = sp.turn;
    if (!T) return;
    sp.turn = null;
    {
      const Lg = Ledger_(), began = Lg.last(P, e => e.k === 'turning' && e.p === sp.id);
      Lg.add(P, 'restored', {
        text: `The house of ${T.house} lost its hold over the ${sp.name}`,
        p: sp.id, pn: sp.name,
        c: [Lg.W(how === 'defeat' ? 'defeat in war broke it' : how === 'scattered' ? 'its people scattered and its towns were lost' : 'its grip loosened with the years'), began ? Lg.E(began.id, began.text) : null]
      });
    }
    sp.turned = (sp.turned || 0) + 1;
    // the old rules return (those the turning overwrote); rules made since are kept
    for (const o of T.old) {
      const n = (sp.norms || []).find(x => x.topic === o.topic);
      if (n && (o.topic === 'strangers' || o.topic === 'feud')) {
        n.id = o.id;
        n.text = o.text;
      }
    }
    if (!T.old.some(o => o.topic === 'strangers')) sp.norms = (sp.norms || []).filter(n => n.topic !== 'strangers');
    for (const R of (P.realms || []).filter(R => (T.realms || []).includes(R.id))) {
      if (how === 'defeat') {
        R.conc = Math.min(R.conc, 0.35);
        R.succ = 'chosen';
        R.legit = 'elders';
        if (H.rev) H.rev(R, `After defeat the house of ${T.house} fell; councils were set up again and the realm rebuilt`);
      } else {
        R.conc = Math.max(0.3, R.conc - 0.2);
        if (H.rev) H.rev(R, `The house of ${T.house} lost its grip; the old ways returned`);
      }
    }
    remember(
      P,
      sp,
      'turning',
      `the years under the house of ${T.house}`,
      (how === 'defeat' ? 2.5 : 1.5) * (1 + 0.5 * (sp.turned - 1))
    ); /* each turning lived through is a stronger warning */
    sp.curious =
      P.year +
      Math.max(
        1,
        Math.round(30 / Math.max(1, P.p ? P.p.geo || 1 : 1))
      ); /* ideas come faster after it: the silenced return, and many want to build anew */
    (sp.npress || (sp.npress = {})).poverty = ((sp.npress || {}).poverty || 0) + 2;
    sp.lastTurn = { house: T.house, year: T.year, geo: T.geo, endYear: P.year, endGeo: P.geoYears || 0, how, why: T.why, banned: T.banned };
    if (P.log_)
      P.log_(
        sp,
        how === 'defeat'
          ? `came back from the turning after defeat: the house of ${T.house} fell${T.banned.length ? '; the silenced ideas were taught again' : ''}`
          : how === 'scattered'
            ? `scattered, and the house of ${T.house} with them`
            : `came back from the turning: the house of ${T.house} lost its grip${T.banned.length ? ' and the silenced ideas were taught again' : ''}`
      );
  }
  /** In plain words: the turning now, or the last one. */
  function turnText(P, sp) {
    const T = sp.turn;
    if (T)
      return `Turned back under the house of ${T.house}, who promised to undo ${T.why}${T.banned.length ? '; those who ask why are silenced' : ''}`;
    const L = sp.lastTurn;
    if (L)
      return `Once turned back under the house of ${L.house}; ${L.how === 'defeat' ? 'it fell in defeat' : 'it lost its grip'}, and the years are remembered as a warning`;
    return '';
  }

  // ---- one animal's mind in the close-up: memories, fear that lasts, desires and a goal ----
  /** Something happened to one animal. Fear rises toward 1 with each fright and fades slowly (fear learned in a moment is unlearned slowly). */
  function mark(a, t, kind, text, fright) {
    const L = a.marks || (a.marks = []);
    L.push({ t, kind, text });
    if (L.length > 12) L.shift();
    if (fright) a.fear = Math.min(1, (a.fear || 0) + fright * (1 - (a.fear || 0)));
  }
  /** What it wants, from its state: each desire 0 to 1, and the strongest is its goal. */
  function drives(a, near) {
    const sp = a.sp,
      e = a.e / a.max,
      f = a.fear || 0,
      D = {
        food: clamp(1 - e, 0, 1) * 1.1,
        safety: f * (near.threat ? 1 : 0.35),
        company: (sp.social || 0) * (near.kin ? 0.1 : 0.6) * (0.6 + 0.6 * f) /* frightened animals seek the herd */,
        young: e > 0.7 && a.age > 6 ? 0.5 : 0,
        explore: (sp.wits || 0) * 0.45 * e * (1 - f)
      };
    let goal = 'food',
      g = -1;
    for (const k in D)
      if (D[k] > g) {
        g = D[k];
        goal = k;
      }
    return { D, goal };
  }
  const GOAL = { food: 'find food', safety: 'stay safe', company: 'be with its own kind', young: 'raise young', explore: 'see what is out there' };
  const api = { touch: sp => MOOD.delete(sp), KINDS, remember, mood, strongest, year, begin, end, turnText, mark, drives, GOAL, span, Turning, TAU };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Memory = api;
})(typeof window !== 'undefined' ? window : globalThis);
