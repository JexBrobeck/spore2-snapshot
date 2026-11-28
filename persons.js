/* Spore 2 — persons: named individuals who carry their kind's evolved brain into history.
 * Engine-agnostic, no DOM. Each settled, speaking people keeps a small cast (ruler, heir, rival, maker, keeper, war leader, voice of the poor, or an
 * elder where there is no realm). A person's brain is their kind's network (sp.brain) with individual variation; their temperament is read from it
 * (mind.js); their memories, goal, bonds and grudges come from what they live through. A person decides by being shown a situation in the senses the
 * brain evolved with: a raid target as food ahead with danger around it, a famine as hunger with kin close by. The network's answer becomes a lean,
 * and the lean tilts the odds the people-level models already give, by a bounded amount. A person never replaces the people's own rates.
 *
 * Real basis: individual leaders shift national outcomes, most of all where power is concentrated (Jones and Olken 2005, QJE, using leaders who died
 * in office); rivals among the elite and the voice of the immiserated poor drive instability (Turchin's structural-demographic theory); a strongman
 * needs standing and a following (Weber's charismatic authority, 1922); fear learned from experience changes what a brain attends to (LeDoux 1996).
 */
(function (root) {
  'use strict';
  /* build 101: a window of time. Deep time counts it in steps (as before); the normal and history paces count years: at least `years`, or `steps` steps of the pace */
  const win = (P, long, steps, years) => (long && !(P.yearStep && P.yearStep() > 1) ? steps : Math.max(years, long ? steps * P.yearStep() : 0));

  const Sim = () => (typeof globalThis.PlanetSim !== 'undefined' ? globalThis.PlanetSim : require('./sim.js'));
  const MindM = () => (typeof globalThis.Mind !== 'undefined' ? globalThis.Mind : require('./mind.js'));
  const Mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false, decide: false }; /* tests switch persons off to measure what they change */
  const CAP = 0.4; /* the most a person can tilt the people's odds, at full standing and full power */
  const ROLES = {
    ruler: { title: 'ruler', standing: 0.7 },
    elder: { title: 'elder', standing: 0.5 },
    heir: { title: 'heir', standing: 0.4 },
    rival: { title: 'rival', standing: 0.45 },
    maker: { title: 'maker', standing: 0.3 },
    keeper: { title: 'keeper of stories', standing: 0.4 },
    war: { title: 'war leader', standing: 0.5 },
    voice: { title: 'voice of the poor', standing: 0.3 },
    healer: { title: 'healer', standing: 0.35 }
  };
  const GOALS = {
    secure: 'keep the people safe',
    enrich: 'grow rich',
    avenge: 'avenge',
    discover: 'find out how things work',
    keep: 'keep the old ways and stories',
    rise: 'rise above their station',
    share: 'see that no one goes hungry'
  };
  const SYL = ['ka', 'ri', 'mo', 'ta', 'el', 'an', 'si', 'ru', 'ne', 'lo', 've', 'da', 'ish', 'or', 'mi', 'tu', 'sa', 'en'];
  const NAME_CONCEPTS = ['sun', 'moon', 'stone', 'tree', 'water', 'young', 'hand', 'word', 'sing', 'good', 'first', 'round'];
  function givenName(P, sp) {
    const L = sp && sp.lang;
    let w = '';
    if (L && L.lex) w = L.lex[NAME_CONCEPTS[(P.rand() * NAME_CONCEPTS.length) | 0]] || '';
    if (w.length < 2) w = SYL[(P.rand() * SYL.length) | 0];
    w += SYL[(P.rand() * SYL.length) | 0];
    w = w.replace(/(.{2,3})\1+/g, '$1').slice(0, 8);
    return w[0].toUpperCase() + w.slice(1);
  }
  function gauss(P) {
    let u = 0,
      v = 0;
    while (u === 0) u = P.rand();
    while (v === 0) v = P.rand();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v);
  }
  /* ---- the brain ---- */
  const _h = new Float64Array(8);
  /** One pass of a brain: senses in, (turn, thrust) out. Turn > 0 steers toward what is to the side; thrust is how hard it pushes on. */
  function forward(w, inp, nh) {
    const { NI, NH, NW } = Sim().BRAIN;
    for (let h = 0; h < NH; h++) _h[h] = 0;
    for (let h = 0; h < nh; h++) {
      let x = w[NI * NH + h];
      for (let i = 0; i < NI; i++) x += w[h * NI + i] * inp[i];
      _h[h] = Math.tanh(x);
    }
    const o0 = NI * NH + NH;
    let a = w[NW - 2],
      b = w[NW - 1];
    for (let h = 0; h < NH; h++) {
      a += w[o0 + h] * _h[h];
      b += w[o0 + NH + h] * _h[h];
    }
    return [Math.tanh(a), 1 / (1 + Math.exp(-b))];
  }
  const SI = { foodR: 1, threatR: 3, energy: 4, kinR: 6, bias: 7, traceR: 9, callR: 11, groundR: 13 };
  /** How afraid a person is: their own frights and griefs, fading over a lifetime. */
  function fearOf(p) {
    let f = p.fear || 0;
    for (const m of p.mem || []) if (m.kind === 'raided' || m.kind === 'lost' || m.kind === 'defeat' || m.kind === 'famine' || m.kind === 'crushed' || m.kind === 'plague') f += 0.25 * m.w;
    return Math.tanh(f);
  }
  /** A situation shown to a person's brain, in the senses it has. sit: { food, danger, kin, hunger, unseen } each 0..1.
   *  Returns { lean (-1..1: toward or away), push (how hard), raw } against the same brain shown nothing. Fear raises danger and dulls appetite,
   *  as in the close-up (closeup.js). */
  function lean(p, sit) {
    const { NI } = Sim().BRAIN,
      nh = p.nh || 6,
      f = fearOf(p),
      inp = new Float64Array(NI),
      base = new Float64Array(NI);
    base[SI.bias] = inp[SI.bias] = 1;
    base[SI.energy] = inp[SI.energy] = clamp(sit.hunger || 0, 0, 1);
    inp[SI.foodR] = clamp(sit.food || 0, 0, 1) * (1 - 0.4 * f);
    inp[SI.threatR] = clamp(sit.danger || 0, 0, 1) * (1 + f);
    inp[SI.kinR] = clamp(sit.kin || 0, 0, 1);
    if (nh >= 4) inp[SI.callR] = 0.5 * clamp(sit.kin || 0, 0, 1);
    if (nh >= 6) inp[SI.traceR] = clamp(sit.unseen || 0, 0, 1);
    if (nh >= 8) inp[SI.groundR] = 0.5 * clamp(sit.unseen || 0, 0, 1);
    const [t, s] = forward(p.brain, inp, nh),
      [t0, s0] = forward(p.brain, base, nh);
    return { lean: clamp((t - t0) * 1.5, -1, 1), push: clamp((s - s0) * 2, -1, 1), raw: t };
  }
  const _kind = new WeakMap(); /* build 103: keyed by the brain itself, so a brain replaced by a better one is let go (it was a Map with a 64-entry cap) */
  /** A person's lean set against their kind's own brain shown the same thing: what is theirs, not their people's. Tilts average out to nothing
   *  across a people, so the people-level rates (which already read the kind's brain) stay the backbone. Scaled so a typical person is about ±0.5. */
  function rel(p, sp, sit) {
    let k = _kind.get(sp.brain);
    if (!k) {
      k = { brain: sp.brain, nh: sp.nh || p.nh || 6, fear: 0, mem: [] }; /* the kind's own size of brain */
      _kind.set(sp.brain, k);
    }
    return Math.tanh((lean(p, sit).lean - lean(k, sit).lean) / REL);
  }
  const REL = 0.08;
  /* ---- build 107: reading the network ----
   * What a brain sees and where each thing it sees pulls it, read straight from the weights: the brain is shown each thing alone (with its own
   * hunger and the always-on input) and the difference from being shown nothing is that thing's pull. Pull > 0 turns toward the thing, < 0 away;
   * push is how much harder (or softer) it drives on. Two things pulling opposite ways, both strongly, is a brain torn. Pure: no world state is read
   * or written, so a voice can ask as often as it likes. */
  const GROUPS = [['food', 0, 1], ['danger', 2, 3], ['kin', 5, 6], ['trail', 8, 9], ['call', 10, 11], ['ground', 12, 13]];
  const GWORD = { food: 'food', danger: 'danger', kin: 'its own kind', trail: 'food seen a moment ago', call: 'a call from its kin', ground: 'good ground it remembers' };
  const r2 = v => Math.round(v * 100) / 100;
  function readNet(w, inp, nh) {
    if (!w || !inp) return null;
    const { NI } = Sim().BRAIN;
    nh = nh || 6;
    const base = new Float64Array(NI);
    base[4] = inp[4] || 0;
    base[7] = 1;
    const [t0, s0] = forward(w, base, nh),
      [tf, sf] = forward(w, Float64Array.from(inp), nh),
      drives = {};
    for (const [g, i, j] of GROUPS) {
      if (j >= NI) continue;
      const seen = Math.hypot(inp[i] || 0, inp[j] || 0);
      if (seen < 0.02) continue;
      const q = base.slice();
      q[i] = inp[i];
      q[j] = inp[j];
      const [t, s] = forward(w, q, nh),
        side = Math.abs(inp[j]) > 0.01 ? Math.sign(inp[j]) : 0;
      drives[g] = { seen: r2(seen), pull: r2(side * (t - t0)), push: r2(s - s0) };
    }
    const ks = Object.keys(drives).sort((a, b) => Math.abs(drives[b].pull) - Math.abs(drives[a].pull));
    let torn = null;
    const to = ks.find(k => drives[k].pull > 0.08),
      away = ks.find(k => drives[k].pull < -0.08);
    if (to && away) {
      const a = drives[to].pull,
        b = -drives[away].pull;
      torn = { toward: to, away, k: r2((2 * Math.min(a, b)) / (a + b)) };
    }
    const seenTxt = ks.length ? ks.map(k => GWORD[k]).join(', ') : 'nothing that moves it';
    const pulls = ks.filter(k => Math.abs(drives[k].pull) > 0.04).map(k => `${GWORD[k]} ${drives[k].pull > 0 ? 'draws it toward' : 'turns it away'}`);
    const text =
      `Its network sees ${seenTxt}.` +
      (pulls.length ? ' ' + pulls.join('; ').replace(/^./, c => c.toUpperCase()) + '.' : '') +
      ` It drives on ${sf > 0.66 ? 'hard' : sf > 0.33 ? 'steadily' : 'hardly at all'}.` +
      (torn && torn.k > 0.5 ? ` It is torn: ${GWORD[torn.toward]} pulls one way, ${GWORD[torn.away]} the other.` : '');
    return { sees: Object.fromEntries(ks.map(k => [k, drives[k].seen])), drives, overall: { turn: r2(tf), push: r2(sf), pushAtRest: r2(s0) }, torn, text };
  }
  /** What a person's own situation looks like to their brain: their town's stores ahead as food, raids, siege and war as danger, their kin about them,
   *  the town's hunger as their own, and, for a maker, the unknown they are working at. */
  function situationOf(P, p) {
    const st = (P.settlements || []).find(s => s.id === p.st);
    if (!st) return null;
    const yrs = st.lastRaid !== undefined ? P.year - st.lastRaid : 999;
    return {
      food: clamp(0.2 + 0.8 * (st.food || 0), 0, 1),
      danger: st.besieged ? 0.95 : clamp(Math.exp(-yrs / 20) * 0.8 + (st.realm && (P.wars || []).some(w => !w.ended && (w.ar === st.realm || w.br === st.realm)) ? 0.2 : 0), 0, 1),
      kin: clamp((st.size || 0) / 400, 0.1, 1),
      hunger: clamp(st.short || 0, 0, 1),
      unseen: p.working ? 0.8 : 0.1
    };
  }
  function senseOf(p, sit) {
    const { NI } = Sim().BRAIN,
      nh = p.nh || 6,
      f = fearOf(p),
      inp = new Float64Array(NI);
    inp[SI.bias] = 1;
    inp[SI.energy] = clamp(sit.hunger || 0, 0, 1);
    inp[SI.foodR] = clamp(sit.food || 0, 0, 1) * (1 - 0.4 * f);
    inp[SI.threatR] = clamp(sit.danger || 0, 0, 1) * (1 + f);
    inp[SI.kinR] = clamp(sit.kin || 0, 0, 1);
    if (nh >= 4) inp[SI.callR] = 0.5 * clamp(sit.kin || 0, 0, 1);
    if (nh >= 6) inp[SI.traceR] = clamp(sit.unseen || 0, 0, 1);
    if (nh >= 8) inp[SI.groundR] = 0.5 * clamp(sit.unseen || 0, 0, 1);
    return inp;
  }
  /** A person's network, read live in their own situation (build 107): for the voice. */
  function readings(P, p) {
    const sit = situationOf(P, p);
    if (!sit || !p.brain) return null;
    const R = readNet(p.brain, senseOf(p, sit), p.nh || 6);
    if (R) R.situation = Object.fromEntries(Object.entries(sit).map(([k, v]) => [k, r2(v)]));
    return R;
  }
  /* ---- build 107: the brain decides ----
   * The choices people make in a crisis read through their leader's network, the same way the raid choice already does (warPress): the situation is
   * shown to the leader's brain, set against their kind's brain shown the same thing, and the difference tilts the people-level odds a bounded way.
   * Persons.OFF.decide gives back build 106 (raids and learning read through the network since builds 50s; these are new). */
  /** Leaving a starving or sacked town: food beyond the road, danger on it (more for a sack), the town's hunger. A leader drawn to food through danger
   *  sends more away; one held by danger keeps them. A factor on the share who leave, 0.6 to 1.5. */
  function fleeShare(P, st, sp, why) {
    if (OFF.all || OFF.decide) return { k: 1, p: null };
    const p = leaderOf(P, st);
    if (!p) return { k: 1, p: null };
    let v = rel(p, sp, { food: 0.7, danger: why === 'sack' ? 0.8 : 0.35, kin: 0.2, hunger: clamp(st.short || 0, 0, 1) });
    if (p.goal === 'keep') v -= 0.2;
    if (p.goal === 'share') v += 0.15;
    return { k: clamp(1 + clamp(v, -1, 1) * p.standing * power(P, st) * CAP * 2, 0.6, 1.5), p };
  }
  /** Staying through a calamity: the town's stores and fields as food here, the mountain or river as danger. Returns +1 (the leader holds them: they
   *  stay and rebuild), -1 (the leader leads them out), or 0 (the people's own answer stands). Only a strong lean against the people's answer turns it,
   *  and never against an eruption that killed one in ten. */
  function staysPut(P, st, sp, kind, hit, fleeing) {
    if (OFF.all || OFF.decide) return { d: 0, p: null };
    const p = leaderOf(P, st);
    if (!p) return { d: 0, p: null };
    const v = rel(p, sp, { food: clamp(0.3 + 0.7 * (st.food || 0), 0, 1), danger: kind === 'eruption' ? clamp(0.4 + 3 * hit, 0, 1) : 0.5, kin: 0.6, hunger: clamp(st.short || 0, 0, 1) }) + (p.goal === 'keep' ? 0.2 : 0) + (p.goal === 'secure' ? -0.15 : 0);
    const s = v * (0.5 + p.standing);
    if (fleeing && s > 0.6 && !(kind === 'eruption' && hit > 0.1)) return { d: 1, p };
    if (!fleeing && s < -0.6 && kind !== 'drought') return { d: -1, p };
    return { d: 0, p };
  }
  /** Temperament: five leanings read from the brain (mind.js), and how this person differs from most of their kind. */
  function temper(p, sp) {
    try {
      const T = MindM().temperament(p.brain, sp.brain, p.nh || sp.nh || 6);
      const t = T.traits;
      return {
        caution: t.caution.self,
        food: t.foodSeeking.self,
        kin: t.kinSeeking.self,
        hunger: t.hungerDriven.self,
        restless: t.restless.self,
        dc: Math.tanh(t.caution.diff / 0.3),
        dr: Math.tanh(t.restless.diff / 0.06),
        dk: Math.tanh(t.kinSeeking.diff / 0.3),
        df: Math.tanh(t.foodSeeking.diff / 0.4),
        phrase: T.standout ? T.standout.phrase.replace('its kind', 'their people') : 'much like most of their people'
      };
    } catch (e) {
      return { caution: 0, food: 0, kin: 0, hunger: 0, restless: 0, dc: 0, dr: 0, dk: 0, df: 0, phrase: 'much like most of their people' };
    }
  }
  const Soc = () => (typeof globalThis.Society !== 'undefined' ? globalThis.Society : require('./society.js'));
  /** Bold (0..1): their people's boldness (read from the kind's brain), moved by how their own brain answers danger with food beyond it. */
  const boldness = (p, sp) => clamp((Soc().boldOf ? Soc().boldOf(sp) : 0.5) + 0.3 * rel(p, sp, { food: 0.6, danger: 0.6 }), 0.05, 0.95);
  /* ---- the cast ---- */
  function make(P, sp, role, st, line, extra) {
    const NW = Sim().BRAIN.NW,
      src = sp.brain,
      brain = new Float32Array(NW);
    for (let i = 0; i < NW; i++) brain[i] = (src ? src[i] : 0) + gauss(P) * 0.05; /* each brain is their kind's with its own small differences, as in the close-up */
    const p = {
      id: (P.personSeq = (P.personSeq || 0) + 1),
      nm: givenName(P, sp),
      house: line ? line.nm : '',
      line: line ? line.id : 0,
      st: st ? st.id : 0,
      stName: st ? st.name : '',
      role,
      born: P.clock || 0,
      bornYear: P.year,
      bornGeo: P.geoYears || 0,
      life: 22 + 38 * P.rand(), /* years of adult life left */
      nh: sp.nh || 6,
      brain,
      fear: 0,
      mem: [],
      goal: null,
      grudge: null,
      bonds: [],
      standing: ROLES[role].standing * (0.8 + 0.4 * P.rand()),
      deeds: [],
      rich: line ? line.w : 0
    };
    Object.assign(p, extra || {});
    p.tm = temper(p, sp);
    p.bold = boldness(p, sp);
    p.rb = rel(p, sp, { food: 0.6, danger: 0.6 }); /* bolder or warier than most of their people */
    chooseGoal(P, sp, p);
    /* they carry what their people remember most, as they grew up hearing it */
    const M = Mem();
    if (M && M.strongest) for (const m of M.strongest(P, sp, 6).filter(x => x.kind !== 'story').slice(0, 3)) if (p.mem.length < 2 && !p.mem.some(q => q.text === m.text)) p.mem.push({ kind: m.kind, text: m.text, w: 0.5 * Math.min(1, m.w || 1), year: P.year, told: true });
    return p;
  }
  function chooseGoal(P, sp, p) {
    const t = p.tm,
      griefM = (p.mem || []).find(m => m.enemy),
      r = P.rand() * 0.3;
    const sc = {
      secure: 0.35 + 0.35 * t.dc + 0.3 * (0.5 - p.bold) + (p.role === 'ruler' || p.role === 'elder' ? 0.15 : 0),
      enrich: 0.3 + 0.35 * t.df + (p.rich > 2 ? 0.2 : 0),
      avenge: griefM ? 0.5 + 0.5 * p.bold : -1,
      discover: 0.2 + 0.35 * t.dr + (p.role === 'maker' ? 0.7 : 0),
      keep: 0.25 + 0.35 * t.dk + (p.role === 'keeper' ? 0.7 : 0),
      rise: p.role === 'rival' || p.role === 'heir' ? 0.35 + 0.5 * (p.bold - 0.5) : -1,
      share: p.role === 'voice' ? 0.9 + 0.3 * t.dk : 0.05 + 0.2 * t.dk
    };
    let best = 'secure',
      bv = -9;
    for (const g in sc) {
      const v = sc[g] + (g === p.goal ? 0.2 : 0) + (g === 'secure' ? r : P.rand() * 0.3);
      if (v > bv) {
        bv = v;
        best = g;
      }
    }
    if (best === 'avenge' && griefM) p.grudge = { sp: griefM.enemy, name: griefM.enemyName };
    p.goal = best;
  }
  const W = () => (typeof globalThis.Wealth !== 'undefined' ? globalThis.Wealth : require('./wealth.js'));
  const linesAt = st => (st && st.hh) || [];
  const richest = (st, not) => linesAt(st).filter(h => h.id !== not).sort((a, b) => b.w * (b.k || 1) - a.w * (a.k || 1))[0];
  const poorest = st => linesAt(st).slice().sort((a, b) => a.w - b.w)[0];
  const middling = (P, st) => {
    const L = linesAt(st)
      .slice()
      .sort((a, b) => a.w - b.w);
    return L.length ? L[Math.min(L.length - 1, ((0.35 + 0.4 * P.rand()) * L.length) | 0)] : null;
  };
  /** The people's persons, alive. */
  const castOf = sp => (sp && sp.persons ? sp.persons.filter(p => p.alive !== false) : []);
  const find = (sp, role, realm) => castOf(sp).find(p => p.role === role && (realm === undefined || p.realm === realm));
  /** Choose from a few candidates the one whose brain best suits a role: the maker the most restless, the war leader the boldest, the keeper the fondest of company. */
  function pickFrom(P, sp, role, st, lines, score, extra) {
    let best = null,
      bv = -1e9;
    for (let i = 0; i < 3; i++) {
      const line = lines[(P.rand() * lines.length) | 0] || null,
        p = make(P, sp, role, st, line, extra),
        v = score(p);
      if (v > bv) {
        bv = v;
        best = p;
      }
    }
    return best;
  }
  /** The people's memories of a person: a short line on what they did. */
  function deedLine(p) {
    const d = p.deeds[0];
    return d ? d.text : '';
  }
  function remember(P, p, kind, text, w, enemy, enemyName) {
    const same = p.mem.find(m => m.kind === kind && m.text === text);
    if (same) same.w = Math.min(3, same.w + w);
    else p.mem.unshift({ kind, text, w: Math.min(3, w), year: P.year, enemy, enemyName });
    if (p.mem.length > 6) p.mem.length = 6;
  }
  function deed(P, p, text, gain) {
    if ((gain || 0) >= 0.1) p.notable = text;
    p.deeds.unshift({ year: P.year, geo: P.geoYears || 0, text });
    if (p.deeds.length > 6) p.deeds.length = 6;
    p.standing = clamp(p.standing + (gain || 0), 0.05, 1);
  }
  /** Keep each people's cast: fill roles, age and bury, carry deaths into the people's memory. H: { rev(R, text), ev(st, text), byId }. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    H = Object.assign({}, H, { long: yrs > 30 }); /* in deep time a whole cast lives and dies within one step: only what mattered is told */
    const clockNow = P.clock || 0;
    for (const sp of P.animals) {
      const mine = S.filter(s => s.sp === sp.id);
      if (!mine.length || !sp.skills || !sp.skills.language || !sp.brain) {
        if (sp.persons && sp.persons.length) sp.persons = [];
        continue;
      }
      const cast = (sp.persons = (sp.persons || []).filter(p => p.alive !== false));
      const Rs = (P.realms || []).filter(R => R.sp === sp.id && mine.some(s => s.realm === R.id));
      /* deaths: age, famine, a line that died out, a fallen war leader */
      for (const p of cast) {
        const age = clockNow - p.born,
          st = mine.find(s => s.id === p.st),
          famine = st && st.lastFamine !== undefined && P.year - st.lastFamine <= win(P, long, 1, 2) /* build 101: years */,
          lineGone = p.line && st && !(st.hh || []).some(h => h.id === p.line) && p.role !== 'voice';
        let why = '';
        if (!st) why = 'their town was lost';
        else if (age > p.life) why = 'old age';
        else if (lineGone) why = 'their line died out';
        else if (famine && P.rand() < 0.15 * (p.rich < 0.5 ? 2 : 0.5)) why = 'hunger';
        else if (st.dzDeadYr > 0.004 && P.rand() < Math.min(0.5, 1.2 * st.dzDeadYr * (p.role === 'healer' ? 2 : 1))) why = 'the sickness'; /* plague takes rulers as readily as anyone, healers more (disease.js) */
        else if (p.fell) why = 'battle';
        if (why) die(P, sp, p, why, H, Rs);
      }
      const alive = () => castOf(sp);
      /* roles that follow the realms: ruler, heir, rival, war leader, voice of the poor */
      for (const R of Rs) {
        const seat = mine.find(s => s.id === R.seat) || mine[0];
        let ruler = alive().find(p => p.role === 'ruler' && p.realm === R.id);
        if (ruler && R.houseLine && ruler.line !== R.houseLine && R.succ !== 'chosen') {
          /* the seat passed to another house without them: they step down and become a rival */
          ruler.role = 'rival';
          ruler = null;
        }
        if (!ruler) {
          const heir = alive().find(p => p.role === 'heir' && p.realm === R.id && (!R.houseLine || p.line === R.houseLine || R.succ === 'chosen'));
          if (heir) {
            heir.role = 'ruler';
            heir.standing = Math.max(heir.standing, 0.55);
            ruler = heir;
            deed(P, heir, `took the seat of the ${R.name}`, 0.05);
            if (H.rev && !H.long) H.rev(R, `${heir.nm} of the house of ${heir.house || R.house} took the seat`);
          } else {
            const line = R.houseLine ? W().lineById(seat, R.houseLine) : richest(seat);
            ruler = make(P, sp, 'ruler', seat, line, { realm: R.id });
            ruler.standing = Math.max(ruler.standing, 0.6);
            cast.push(ruler);
            if (H.rev && !long) H.rev(R, `${ruler.nm} of the house of ${ruler.house || R.house || 'the old families'} now ${R.succ === 'chosen' ? 'speaks first in the council of' : 'leads'} the ${R.name}`);
          }
          ruler.realm = R.id;
        }
        if (R.succ !== 'chosen' && !alive().some(p => p.role === 'heir' && p.realm === R.id)) {
          const line = R.houseLine ? W().lineById(seat, R.houseLine) : null;
          if (line) cast.push(make(P, sp, 'heir', seat, line, { realm: R.id, life: 40 + 30 * P.rand() }));
        }
        if (!alive().some(p => p.role === 'rival' && p.realm === R.id)) {
          const line = richest(seat, R.houseLine);
          if (line && (seat.hh || []).length > 2) cast.push(make(P, sp, 'rival', seat, line, { realm: R.id }));
        }
        const atWar = (P.wars || []).some(w => !w.ended && (w.ar === R.id || w.br === R.id)) || mine.some(s => s.realm === R.id && s.lastRaidOut !== undefined && P.year - s.lastRaidOut < 15);
        const wl = alive().find(p => p.role === 'war' && p.realm === R.id);
        if (atWar && !wl && !(ruler && ruler.bold > 0.65)) {
          const p = pickFrom(P, sp, 'war', seat, linesAt(seat), q => q.bold, { realm: R.id });
          cast.push(p);
          if (H.rev && !long) H.rev(R, `${p.nm} of the house of ${p.house || 'the people'} was chosen to lead in war`);
        } else if (!atWar && wl && P.rand() < 0.2) wl.role = 'rival';
        const members = mine.filter(s => s.realm === R.id),
          g = members.reduce((t, s) => t + (s.gini || 0), 0) / Math.max(1, members.length),
          hard = members.some(s => (s.hungryHH || 0) > 0 || (s.bondedNow || 0) > 0 || (s.lastFamine !== undefined && P.year - s.lastFamine < 10));
        const vc = alive().find(p => p.role === 'voice' && p.realm === R.id);
        if (g > 0.38 && hard && !vc) {
          const st = members.slice().sort((a, b) => (b.gini || 0) - (a.gini || 0))[0];
          const p = pickFrom(P, sp, 'voice', st, [poorest(st)].filter(Boolean), q => q.tm.kin - q.tm.caution, { realm: R.id });
          cast.push(p);
          if (H.ev && !long) H.ev(st, `${p.nm}, of a poor house, began to speak for the hungry`);
        } else if (vc && g < 0.3 && P.rand() < 0.3) die(P, sp, vc, 'quiet', H, Rs);
      }
      /* a people without a realm is led by an elder of its biggest place */
      if (!Rs.length && !alive().some(p => p.role === 'elder')) {
        const st = mine.slice().sort((a, b) => b.size - a.size)[0];
        cast.push(make(P, sp, 'elder', st, richest(st)));
      }
      if (Rs.length) for (const p of alive()) if (p.role === 'elder') p.role = 'keeper';
      /* a maker where the people is working something out; a keeper where it keeps stories or writes */
      if (sp.learning && !alive().some(p => p.role === 'maker')) {
        const st = mine[(P.rand() * mine.length) | 0];
        cast.push(pickFrom(P, sp, 'maker', st, [middling(P, st)].filter(Boolean), q => q.tm.restless + 0.5 * q.tm.food, { working: sp.learning.id }));
      }
      /* a healer where the people knows healing and sickness has struck within living memory */
      if (sp.skills.healers && sp.dzPlague !== undefined && P.year - sp.dzPlague < 60 && !alive().some(p => p.role === 'healer')) {
        const st = mine.slice().sort((a, b) => (b.dzDeadYr || 0) - (a.dzDeadYr || 0) || b.size - a.size)[0];
        const h = pickFrom(P, sp, 'healer', st, [middling(P, st)].filter(Boolean), q => q.tm.kin + 0.4 * q.tm.caution);
        cast.push(h);
        if (H.ev && !long) H.ev(st, `${h.nm} of the house of ${h.house || 'the people'} became known for tending the sick`);
      }
      if ((sp.lore || sp.skills.writing || (sp.customs || []).length) && !alive().some(p => p.role === 'keeper')) {
        const st = mine.slice().sort((a, b) => b.size - a.size)[0];
        cast.push(pickFrom(P, sp, 'keeper', st, linesAt(st), q => q.tm.kin - 0.3 * q.tm.restless));
      }
      /* what they live through: famines and raids at home become their own memories; goals change after hard things */
      for (const p of alive()) {
        const st = mine.find(s => s.id === p.st);
        if (!st) continue;
        p.stName = st.name;
        const line = (st.hh || []).find(h => h.id === p.line);
        if (line) p.rich = line.w;
        if (st.lastFamine !== undefined && P.year - st.lastFamine <= win(P, long, 1, 0)) {
          remember(P, p, 'famine', `the famine at ${st.name}`, 0.6);
          if (P.rand() < 0.3) chooseGoal(P, sp, p);
        }
        if (st.dzDeadYr > 0.01) {
          /* they lived through a great dying: it becomes their own memory and their own fear; a healer who stayed is honoured */
          remember(P, p, 'plague', `the ${(st.dzLast && st.dzLast.name) || 'sickness'} at ${st.name}`, Math.min(2, 0.4 + 10 * st.dzDeadYr));
          if (p.role === 'healer') deed(P, p, `tended the sick in the ${(st.dzLast && st.dzLast.name) || 'sickness'} at ${st.name}`, 0.06);
          else if (P.rand() < 0.2) chooseGoal(P, sp, p);
        }
        if (p.role === 'ruler') p.standing = clamp(p.standing + 0.02 * (R0(P, p) ? R0(P, p).conc - 0.5 : 0), 0.05, 1);
        p.tm = p.tm || temper(p, sp);
      }
      /* bonds between the rulers of peoples who trade; they make war less likely, and break when one raids the other */
      const ru = alive().filter(p => p.role === 'ruler' || p.role === 'elder');
      if (sp.contact)
        for (const o of P.animals)
          if (o !== sp && sp.contact.has(o.id) && sp.lore && o.lore)
            for (const p of ru) if (!p.bonds.some(b => b.sp === o.id) && P.rand() < 0.1) p.bonds.push({ sp: o.id, name: o.name });
      for (const p of alive()) if (p.bonds.length > 4) p.bonds.length = 4;
      /* the keeper holds memories longer (memory.js reads sp.keeperK) */
      const kp = alive().find(p => p.role === 'keeper');
      sp.keeperK = kp ? 1 + 0.4 * kp.standing : 1;
      if (castOf(sp).length > 14) {
        const keep = ['ruler', 'heir', 'war', 'voice', 'elder', 'maker', 'healer', 'rival', 'keeper'];
        sp.persons = castOf(sp)
          .sort((a, b) => keep.indexOf(a.role) - keep.indexOf(b.role) || b.standing - a.standing)
          .slice(0, 14); /* the cast stays small: rulers and heirs first, then the most followed */
      }
      sp.persons = sp.persons.filter(p => p.alive !== false);
    }
  }
  const R0 = (P, p) => (p.realm ? (P.realms || []).find(R => R.id === p.realm) : null);
  function die(P, sp, p, why, H, Rs) {
    p.alive = false;
    p.died = { year: P.year, geo: P.geoYears || 0, why };
    const R = R0(P, p),
      title = p.role === 'ruler' && R && R.succ === 'chosen' ? 'first voice of the council' : ROLES[p.role] ? ROLES[p.role].title : p.role;
    const fame = p.standing * (1 + p.deeds.length * 0.3);
    if (why !== 'quiet' && p.notable && fame > 0.5) {
      Mem().remember(P, sp, 'story', `${p.nm} of the house of ${p.house || 'the people'}, the ${title} who ${p.notable}`, Math.min(0.4, 0.1 * fame));
      (sp.remembered || (sp.remembered = [])).unshift({ nm: p.nm, house: p.house, role: p.role, deed: p.notable, year: P.year, geo: P.geoYears || 0, why });
      if (sp.remembered.length > 8) sp.remembered.length = 8;
    }
    if (R && H.rev && !(H.long && why === 'old age') && (p.role === 'ruler' || (p.role === 'war' && why === 'battle')))
      H.rev(R, `${p.nm}, ${title} of the ${R.name}, died (${why === 'old age' ? 'of old age' : why === 'battle' ? 'in battle' : why === 'hunger' ? 'in the famine' : why === 'the sickness' ? 'of the sickness' : why})`);
    if (p.role === 'ruler' && R) succession(P, sp, p, R, H);
  }
  /* ---- campaigns (campaign.js) ---- */
  /** A host's leader fell in battle. */
  function fellInBattle(P, sp, p, H) {
    if (OFF.all || !p || p.alive === false) return;
    die(P, sp, p, 'battle', H || {});
  }
  /** How readily a besieging host's leader tries a storm: a bold one sooner, a cautious one waits for hunger (0.6× to 1.5×). */
  function stormPress(P, L) {
    if (OFF.all || !L) return 1;
    return clamp(0.6 + 1.1 * L.bold, 0.6, 1.5);
  }
  /** A host came home: its leader and the persons who went with it remember the campaign, won or lost; the leader is honoured or blamed. */
  function campaignEnd(P, sp, h, won, lossShare) {
    if (OFF.all) return;
    const text = `the campaign against ${h.targetName}`,
      went = castOf(sp).filter(p => p.id === h.leader || (p.realm === h.realm && (p.role === 'war' || (p.role === 'heir' && p.bold > 0.5) || (p.role === 'rival' && p.bold > 0.6))));
    for (const p of went) {
      remember(P, p, won ? 'victory' : 'defeat', text, won ? 0.8 : Math.min(2, 0.6 + 2 * lossShare));
      p.veteran = (p.veteran || 0) + 1;
      if (!won) p.fear = Math.min(1, (p.fear || 0) + 0.15 * Math.min(1, 2 * lossShare));
    }
    const L = castOf(sp).find(p => p.id === h.leader);
    if (L) deed(P, L, won ? `led the host that ${h.took && h.took.length ? 'took ' + h.took.join(' and ') : 'won in the field'}` : `led the host that failed before ${h.targetName}`, won ? 0.12 : -0.08);
  }
  /** When a ruler dies, the heir takes the seat, unless a rival of far higher standing and a bolder brain takes it first. */
  function succession(P, sp, dead, R, H) {
    if (R.succ === 'chosen') return;
    const heir = castOf(sp).find(p => p.role === 'heir' && p.realm === R.id),
      rival = castOf(sp)
        .filter(p => p.role === 'rival' && p.realm === R.id)
        .sort((a, b) => b.standing - a.standing)[0];
    if (rival && (!heir || rival.standing > heir.standing + 0.2) && rival.bold > 0.5 && P.rand() < 0.5 * rival.bold) {
      const seat = P.settlements.find(s => s.id === R.seat),
        line = seat && W().lineById(seat, rival.line);
      if (!line) return;
      R.houseLine = line.id;
      R.house = line.nm;
      rival.role = 'ruler';
      rival.standing = Math.min(1, rival.standing + 0.15);
      deed(P, rival, `seized the seat of the ${R.name}${heir ? ' from the heir ' + heir.nm : ''}`, 0.05);
      if (heir) {
        heir.role = 'rival';
        heir.grudge = { person: rival.id, name: rival.nm };
        heir.goal = 'avenge';
      }
      R.crisis = P.year;
      P.usurpations = (P.usurpations || 0) + 1;
      if (H.rev) H.rev(R, `${rival.nm} of the house of ${line.nm} seized the seat${heir ? ', passing over the heir ' + heir.nm : ''}`);
    }
  }
  /* ---- the hooks: each returns a bounded tilt, or a multiplier near 1 ---- */
  /** Who leads a settlement's people in war: the war leader, else the ruler, else the elder. */
  function leaderOf(P, st) {
    const sp = P.animals.find(a => a.id === st.sp);
    if (!sp || OFF.all) return null;
    const c = castOf(sp);
    return (
      (st.realm && (c.find(p => p.role === 'war' && p.realm === st.realm) || c.find(p => p.role === 'ruler' && p.realm === st.realm))) ||
      c.find(p => p.role === 'elder') ||
      null
    );
  }
  const power = (P, st) => {
    const R = st.realm ? (P.realms || []).find(r => r.id === st.realm) : null;
    return R ? 0.4 + 0.6 * R.conc : 0.4; /* a leader counts for more where power is concentrated (Jones and Olken 2005) */
  };
  /** How much the leader of X tilts the pressure to raid Y: their brain shown Y's stores as food and Y's walls and arms as danger;
   *  a grudge against Y's people adds, a bond with it takes away. Returns a value in about [-2·CAP, 2·CAP]; society.js uses 1 + it, kept between 0.6 and 1.5, as a factor on the raid rate. */
  function warPress(P, X, sx, Y, sy, odds) {
    const p = leaderOf(P, X);
    if (!p) return 0;
    let v = 0.5 * rel(p, sx, { food: clamp(0.3 + 0.7 * (Y.food || 0), 0, 1), danger: clamp(1 - (odds === undefined ? 0.5 : odds), 0, 1), kin: 0.3, hunger: clamp(X.short || 0, 0, 1) });
    if (p.grudge && p.grudge.sp === sy.id) v += 0.35;
    if (p.goal === 'avenge' && (p.mem || []).some(m => m.enemy === sy.id)) v += 0.2;
    if (p.bonds.some(b => b.sp === sy.id)) v -= 0.35;
    if (p.goal === 'secure') v -= 0.1;
    return clamp(v, -1, 1) * p.standing * power(P, X) * CAP * 2;
  }
  /** What a raid does to the persons on both sides: grudges and memories for the raided, deeds for the raiders' leader. */
  function raided(P, X, sx, Y, sy, times, won) {
    if (OFF.all) return;
    const vic = castOf(sy).filter(p => p.st === Y.id || p.role === 'ruler' || p.role === 'war' || p.role === 'elder');
    for (const p of vic) {
      if (!won) continue;
      remember(P, p, 'raided', `the raids of the ${sx.name} on ${Y.name}`, Math.min(1.2, 0.3 * won), sx.id, sx.name);
      p.bonds = p.bonds.filter(b => b.sp !== sx.id);
      if ((p.role === 'ruler' || p.role === 'war' || p.role === 'elder') && won >= 2) {
        p.standing = clamp(p.standing - 0.04 * won, 0.05, 1);
        if (!p.grudge && p.bold > 0.45) {
          p.grudge = { sp: sx.id, name: sx.name };
          p.goal = 'avenge';
        }
      }
    }
    const lead = leaderOf(P, X),
      def = leaderOf(P, Y);
    if (lead) {
      if (won) deed(P, lead, `led raids on ${Y.name}`, Math.min(0.1, 0.03 * won));
      else lead.standing = clamp(lead.standing - 0.02 * times, 0.05, 1);
      lead.bonds = lead.bonds.filter(b => b.sp !== sy.id);
      if (times - won > 0 && P.rand() < 0.04 * (times - won)) lead.fell = true; /* a leader who leads from the front can fall (battle.js: a leader stands among a bodyguard, and falls now and then) */
    }
    if (def && won > 0 && def.role === 'war' && P.rand() < 0.04 * won) def.fell = true;
    if (def && times - won > 0) deed(P, def, `held ${Y.name} against the ${sx.name}`, Math.min(0.08, 0.02 * (times - won)));
  }
  /** A leader in a watched battle: the side's nerve and dash, and their name. */
  function battleSide(P, st, side) {
    const p = leaderOf(P, st);
    if (!p || !side) return side;
    side.leaderName = `${p.nm} of the house of ${p.house || 'the people'}`;
    side.leaderId = p.id;
    side.leader = true;
    side.nerve = clamp(side.nerve + 0.06 * (p.standing - 0.5) + 0.04 * (p.bold - 0.5), 0.3, 1.1);
    side.aggro = clamp(side.aggro + 0.15 * (p.bold - 0.5), 0, 1);
    return side;
  }
  /** After a watched battle: a fallen leader dies. */
  function battleDone(P, rec) {
    for (const s of [rec && rec.a, rec && rec.b])
      if (s && s.leaderFell && s.leaderId)
        for (const sp of P.animals) for (const p of castOf(sp)) if (p.id === s.leaderId) p.fell = true;
  }
  const RULE_GOAL = {
    secure: ['pricecap', 'evernormal', 'nointerest', 'eldest', 'gates'],
    enrich: ['usury', 'market', 'eldest', 'tax', 'quarantine'],
    keep: ['jubilee', 'release', 'alms', 'partible', 'shun'],
    share: ['dole', 'jubilee', 'alms', 'partible', 'nointerest', 'evernormal'],
    rise: ['tax', 'usury', 'market'],
    avenge: [],
    discover: ['market']
  };
  /** How much the ruler's goal favours a rule when a people makes one. */
  function ruleBias(P, sp, rule) {
    const p = castOf(sp).find(q => q.role === 'ruler') || castOf(sp).find(q => q.role === 'elder');
    if (!p) return 0;
    let v = (RULE_GOAL[p.goal] || []).includes(rule.id) ? 0.45 : 0;
    if (rule.fear) v += 0.3 * (p.bold - 0.5) + (p.goal === 'avenge' ? 0.3 : 0);
    const vc = castOf(sp).find(q => q.role === 'voice');
    if (vc && (RULE_GOAL.share || []).includes(rule.id)) v += 0.3 * vc.standing;
    return v * p.standing;
  }
  function ruleMade(P, sp, rule) {
    const p = castOf(sp).find(q => q.role === 'ruler') || castOf(sp).find(q => q.role === 'elder');
    if (p) deed(P, p, `made the rule: ${rule.text}`, 0.03);
  }
  const WORK_GOAL = { secure: { walls: 1.4, stores: 1.15 }, keep: { worship: 1.4, stores: 1.1 }, enrich: { roads: 1.35, court: 1.2 }, rise: { court: 1.5 }, discover: { roads: 1.25 }, share: { stores: 1.4, worship: 0.9 }, avenge: { walls: 1.3 } };
  /** How the ruler's goal weights a kind of public work (works.js). */
  function worksNeed(P, R, line) {
    if (OFF.all) return 1;
    const sp = P.animals.find(a => a.id === R.sp),
      p = sp && castOf(sp).find(q => q.role === 'ruler' && q.realm === R.id);
    if (!p) return 1;
    const m = (WORK_GOAL[p.goal] || {})[line] || 1;
    return 1 + (m - 1) * p.standing * 1.4;
  }
  function built(P, R, what, st) {
    const sp = P.animals.find(a => a.id === R.sp),
      p = sp && castOf(sp).find(q => q.role === 'ruler' && q.realm === R.id);
    if (p) deed(P, p, `paid for ${what} at ${st.name}`, 0.02);
  }
  /** How fast a people works out its next skill: a maker whose brain is drawn to the unseen more than their kind's pushes it on (up to 1.5×); a dull one slows it (to 0.7×). */
  function learnPace(P, sp, id) {
    if (OFF.all) return 1;
    const p = castOf(sp).find(q => q.role === 'maker');
    if (!p) return 1;
    if (p.working !== id) p.working = id;
    return clamp(0.9 + 0.35 * rel(p, sp, { unseen: 0.8, food: 0.3 }) + 0.15 * (p.goal === 'discover' ? 1 : -0.5) * p.standing, 0.7, 1.5); /* centred so that, across makers chosen for their restlessness, the old pace holds on average */
  }
  function learned(P, sp, sk) {
    const p = castOf(sp).find(q => q.role === 'maker');
    if (!p) return null;
    deed(P, p, `first worked out ${sk.name.toLowerCase()}`, 0.2);
    p.role = 'keeper'; /* their work done, they teach it */
    p.working = null;
    return p;
  }
  /** The turning needs a strongman: a bold rival, war leader or ruler with a grievance. Returns a multiplier (0.6 to 1.6) and the candidate. */
  function strongman(P, sp) {
    if (OFF.all) return { k: 1, p: null };
    let best = null,
      bv = 0;
    for (const p of castOf(sp)) {
      if (!['rival', 'war', 'ruler', 'heir'].includes(p.role)) continue;
      const v = p.standing * (0.4 + 0.6 * p.bold) * (p.goal === 'avenge' || p.goal === 'rise' ? 1.3 : 0.8) * (1 + 0.4 * fearOf(p));
      if (v > bv) {
        bv = v;
        best = p;
      }
    }
    return { k: clamp(0.7 + 0.9 * bv, 0.6, 1.6), p: best }; /* centred near 1 for a typical cast, so turnings keep their old rate on average */
  }
  function turned(P, sp, T) {
    const s = strongman(P, sp).p;
    if (!s) return null;
    s.role = 'ruler';
    s.standing = Math.min(1, s.standing + 0.2);
    s.goal = s.grudge ? 'avenge' : 'secure';
    deed(P, s, `led the turning, promising to undo ${T.why}`, 0.1);
    for (const p of castOf(sp)) if (p !== s && p.role === 'ruler') p.role = 'rival';
    for (const p of castOf(sp)) if (p.role === 'maker' && P.rand() < 0.5) die(P, sp, p, 'flight', {}, []);
    return s;
  }
  /** A rising of the poor needs a voice: with one of high standing, more likely (up to 1.5×); with none, less (0.8×). */
  function riseFactor(P, R) {
    if (OFF.all) return 1;
    const sp = P.animals.find(a => a.id === R.sp),
      v = sp && castOf(sp).find(q => q.role === 'voice' && q.realm === R.id);
    return v ? clamp(1 + 0.5 * v.standing * (0.5 + v.bold), 1, 1.5) : 0.8; /* measured: with these, the hazard summed over whole histories stays close to what it was without persons */
  }
  function rose(P, R, how) {
    const sp = P.animals.find(a => a.id === R.sp);
    if (!sp) return;
    const v = castOf(sp).find(q => q.role === 'voice' && q.realm === R.id),
      ru = castOf(sp).find(q => q.role === 'ruler' && q.realm === R.id);
    if (how === 'won') {
      if (v) {
        deed(P, v, `led the poor of the ${R.name} to victory`, 0.3);
        v.role = 'ruler';
        v.realm = R.id;
      }
      if (ru) {
        ru.role = 'rival';
        ru.standing *= 0.5;
        remember(P, ru, 'defeat', `the rising that took the seat`, 1);
      }
    } else if (v) die(P, sp, v, 'executed after the rising was crushed', {}, []);
  }
  /** Rulers of two peoples who hold a bond trade more along their roads (1.25×); a grudge between them halves it. Within a people: 1. */
  function tradeBond(P, sa, sb) {
    if (OFF.all || !sa || !sb || sa === sb) return 1;
    const ra = castOf(sa).filter(p => p.role === 'ruler' || p.role === 'elder');
    if (ra.some(p => p.grudge && p.grudge.sp === sb.id)) return 0.5;
    return ra.some(p => p.bonds.some(b => b.sp === sb.id)) ? 1.25 : 1;
  }
  /** What one person is: everything a voice (rule-based here, or Brendan's own AI) needs to talk as them. Facts only; no invention. */
  function dossier(P, p, sp) {
    sp = sp || P.animals.find(a => (a.persons || []).includes(p));
    const R = R0(P, p),
      age = Math.round((P.clock || 0) - p.born);
    return {
      id: p.id,
      name: p.nm,
      house: p.house,
      role: p.role,
      title: p.role === 'ruler' && R && R.succ === 'chosen' ? 'first voice of the council' : ROLES[p.role] ? ROLES[p.role].title : p.role,
      people: sp ? sp.name : '',
      realm: R ? R.name : '',
      home: p.stName,
      yearsActive: age,
      alive: p.alive !== false,
      temperament: p.tm,
      bold: p.bold,
      fear: fearOf(p),
      goal: p.goal,
      goalText: GOALS[p.goal] + (p.goal === 'avenge' && p.grudge ? ' the wrongs of the ' + p.grudge.name : ''),
      grudge: p.grudge,
      bonds: p.bonds.map(b => b.name),
      memories: p.mem.map(m => ({ kind: m.kind, text: m.text, strength: m.w, told: !!m.told })),
      deeds: p.deeds.map(d => d.text),
      standing: p.standing,
      rich: p.rich,
      working: p.working || null,
      peopleSkills: sp ? Object.keys(sp.skills || {}) : [],
      network: p.alive !== false ? readings(P, p) : null /* build 107: what their brain sees in their own situation, and where it pulls */
    };
  }
  /** One line about a person, for a card. */
  function line(P, p) {
    const d = dossier(P, p),
      t = d.temperament || {};
    const bits = [p.rb > 0.35 ? 'bolder than most of their people' : p.rb < -0.35 ? 'warier than most of their people' : '', t.phrase && t.phrase !== 'much like most of their people' && !(p.rb > 0.35 && /bolder|warier/.test(t.phrase)) && !(p.rb < -0.35 && /bolder|warier/.test(t.phrase)) ? t.phrase : ''].filter(Boolean);
    const mem = d.memories.find(m => !m.told) || d.memories[0];
    return `<b>${d.name}</b> of the house of ${d.house || 'the people'}, ${d.title}${bits.length ? ': ' + bits.join(', ') : ''}${mem ? '; remembers ' + mem.text : ''}; wants to ${d.goalText}`;
  }
  /** Questions the player can ask a person, answered from the dossier. */
  const ASK = [
    { id: 'fear', q: 'What do you fear?' },
    { id: 'want', q: 'What do you want?' },
    { id: 'trust', q: 'Who do you trust?' },
    { id: 'why', q: 'Why did you do what you did?' },
    { id: 'war', q: 'Will you go to war?' },
    { id: 'sick', q: 'What happened in the sickness?' },
    { id: 'campaign', q: 'Tell me of the campaign.' }
  ];
  /** A person answers, in plain words, from facts; and asks something back. A different voice can be set as Persons.voice = fn(dossier, id) -> text. */
  function answer(P, p, id) {
    const d = dossier(P, p);
    if (api.voice) {
      try {
        const t = api.voice(d, id);
        if (t) return t;
      } catch (e) {}
    }
    const m = d.memories.slice().sort((a, b) => b.strength - a.strength)[0];
    switch (id) {
      case 'fear':
        return d.fear > 0.3 && m
          ? `"I have not forgotten ${m.text}. It could come again." (fear ${Math.round(d.fear * 100)}%, from their memories)`
          : d.bold > 0.6
            ? `"Fear? Let others fear us." (bold: ${Math.round(d.bold * 100)}%, read from their brain)`
            : `"That the stores run low before the rains." (no great fright behind them; fear ${Math.round(d.fear * 100)}%)`;
      case 'want':
        return `"To ${d.goalText}." (their goal${d.working ? '; they are working on ' + d.working : ''})`;
      case 'trust':
        return d.bonds.length
          ? `"The ${d.bonds.join(' and the ')}: we trade, and keep our word." (bonds)`
          : d.grudge
            ? `"Not the ${d.grudge.name}. Never the ${d.grudge.name}." (a grudge)`
            : `"My own house, and not much beyond it." (no bonds yet)`;
      case 'why':
        return d.deeds.length ? `"I ${d.deeds[0]}. Someone had to." (their latest deed)` : `"I have done nothing yet worth a story." (no deeds yet)`;
      case 'war': {
        const sp = P.animals.find(a => (a.persons || []).includes(p));
        const r = sp ? 0.6 * rel(p, sp, { food: 0.6, danger: 0.5, kin: 0.3 }) + (p.bold - 0.5) : p.bold - 0.5;
        const g = d.grudge ? ` Above all against the ${d.grudge.name}.` : '';
        return r > 0.15
          ? `"If they have what we need and they are weak, yes."${g} (leans toward war: bold ${Math.round(d.bold * 100)}%, and their brain answers danger with food beyond it more eagerly than most)`
          : r < -0.15
            ? `"Not while there is another way."${g} (leans away: bold ${Math.round(d.bold * 100)}%)`
            : `"Only if they come for us first."${g} (torn: bold ${Math.round(d.bold * 100)}%)`;
      }
      case 'campaign': {
        const cm = d.memories.filter(x => /^the campaign/.test(x.text)).sort((a, b) => b.strength - a.strength)[0];
        if (!cm) return `"I have not marched with a host." (no campaign in their memory)`;
        return cm.kind === 'victory'
          ? `"${cm.text[0].toUpperCase() + cm.text.slice(1)}. We came home with our heads high, those of us who came home." (a veteran${d.role === 'war' ? '; they led' : ''})`
          : `"${cm.text[0].toUpperCase() + cm.text.slice(1)}. I would not go again unless I had to." (a veteran; fear ${Math.round(d.fear * 100)}%)`;
      }
      case 'sick': {
        const pm = d.memories.filter(x => x.kind === 'plague').sort((a, b) => b.strength - a.strength)[0];
        if (!pm) return `"We have been spared the worst of it, so far." (no great sickness in their memory)`;
        const told = pm.told ? 'They were told of it as a child' : 'They lived through it';
        return d.role === 'healer'
          ? `"I tended them in ${pm.text}. Some lived because of it; many did not." (${told.toLowerCase()}; a healer)`
          : d.fear > 0.4
            ? `"${pm.text[0].toUpperCase() + pm.text.slice(1)}. I still keep away from crowds and strangers." (${told.toLowerCase()}; fear ${Math.round(d.fear * 100)}%)`
            : `"${pm.text[0].toUpperCase() + pm.text.slice(1)}. We buried them and went on." (${told.toLowerCase()})`;
      }
    }
    return '';
  }
  /** What a person would ask the player: from their goal and what they are working on. */
  function asks(P, p) {
    const d = dossier(P, p);
    if (d.role === 'maker' && d.working) return `"How does ${d.working} work? I almost have it."`;
    if (d.role === 'healer') return `"Why do some catch it and others not? Where does it come from?"`;
    if (d.goal === 'avenge' && d.grudge) return `"Why do the ${d.grudge.name} hate us?"`;
    if (d.goal === 'share') return `"Why should some starve while the stores are full?"`;
    if (d.goal === 'secure') return `"How high must a wall be?"`;
    if (d.goal === 'enrich') return `"Where does wealth come from?"`;
    if (d.goal === 'keep') return `"Who will remember us when we are gone?"`;
    if (d.goal === 'rise') return `"Why should one house rule forever?"`;
    return `"What lies beyond the sea?"`;
  }
  /** The player answers a person: a fear eased a little, or their goal steadied. It never commands them. */
  function heard(P, p) {
    p.fear = Math.max(0, (p.fear || 0) - 0.2);
    for (const m of p.mem) m.w *= 0.85;
    p.standing = clamp(p.standing + 0.03, 0.05, 1);
    p.heard = (p.heard || 0) + 1;
    if (p.role === 'maker' || p.role === 'healer') p.inspired = (p.inspired || 0) + 1; /* a heard healer works harder on the healing branch (disease.js) */
    return p;
  }
  /** Persons met in the close-up: a settlement's leading persons walk among its animals, carrying their own brains. */
  function forPatch(P, k) {
    if (OFF.all) return [];
    const st = (P.settlements || []).find(s => s.k === k);
    if (!st) return [];
    const sp = P.animals.find(a => a.id === st.sp);
    return castOf(sp).filter(p => p.st === st.id);
  }
  /** What a person lived through in the close-up comes back with them. */
  function fromPatch(P, pid, fear, text) {
    for (const sp of P.animals)
      for (const p of castOf(sp))
        if (p.id === pid) {
          p.fear = clamp(Math.max(p.fear || 0, 0.7 * fear), 0, 1);
          if (text) remember(P, p, 'raided', text, 0.3 * fear);
        }
  }
  /** All the persons of a settlement or realm, for a card. */
  function of(P, st) {
    const sp = P.animals.find(a => a.id === st.sp);
    return castOf(sp).filter(p => p.st === st.id || (st.realm && p.realm === st.realm && st.id === ((P.realms || []).find(R => R.id === st.realm) || {}).seat));
  }
  const api = {
    make,
    fellInBattle,
    stormPress,
    campaignEnd,
    year,
    lean,
    temper,
    leaderOf,
    warPress,
    raided,
    battleSide,
    battleDone,
    ruleBias,
    ruleMade,
    worksNeed,
    tradeBond,
    built,
    learnPace,
    learned,
    strongman,
    turned,
    riseFactor,
    rose,
    dossier,
    line,
    answer,
    asks,
    heard,
    forPatch,
    fromPatch,
    of,
    castOf,
    ROLES,
    GOALS,
    ASK,
    OFF,
    CAP,
    readNet,
    readings,
    fleeShare,
    staysPut,
    voice: null
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Persons = api;
})(typeof window !== 'undefined' ? window : globalThis);
