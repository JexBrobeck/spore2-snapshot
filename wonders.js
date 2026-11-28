/* Spore 2 — wonders: the great works a ruler's ambition starts, and a people takes decades to finish.
 *
 * Nothing here is scheduled. A realm with a proper ruler (a standing leader, a town big enough to be called one, a treasury with something over)
 * may, now and then, form an ambition, shaped by what the ruler wants (a tomb to be remembered by, a wall for the people's safety, a canal to be
 * richer, a statue to rise above the others). The ambition is a design in the Design Engine (design.js): a form the people has the skills and the
 * material to raise, a scale, an ornament; and it is judged before it is begun, the way real rulers had it judged by their scribes and stewards:
 * how many years of work it is, against the hands and the treasury the realm has. A design too big to be reasonably finished (more years than a
 * ruler can expect to see, or than the people will bear) is cut down until it is, and if even the smallest is out of reach, the ambition is shelved.
 *
 * A wonder is raised over years. Each year the realm pays wages (works.js `pay`: the households of the town that raise it are paid) and the
 * people's hands (their tools, tools.js `workPower`, and their numbers) do what labour they can; war and hunger pull the hands away, an empty
 * treasury stalls the work, and a work stalled for decades is left unfinished. A finished wonder gives something back (a tomb or temple calms the
 * people, a wall holds raiders off, a canal or a lighthouse carries trade, a granary of stone keeps food), needs upkeep, wears, is wounded when
 * the town is besieged, and if neglected falls into ruin, which a later ruler may raise again.
 *
 * Engine-agnostic, no DOM. Called once a model year from society.js, after the treasury has spent.
 */
(function (root) {
  'use strict';
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); /* build 61: causes written down when things happen */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false };
  const Design = () => (typeof globalThis.Design !== 'undefined' ? globalThis.Design : require('./design.js'));
  const Tools = () => (typeof globalThis.Tools !== 'undefined' ? globalThis.Tools : require('./tools.js'));
  const Works = () => (typeof globalThis.Works !== 'undefined' ? globalThis.Works : require('./works.js'));
  const K = sp => sp.skills || {};
  /* Each form: what it is, what it takes (money in years of the realm's tribute, labour in household-years), what the people needs to have to raise it, what it gives back
     (calm: fewer risings; wall: raid defence; trade; store: food kept; fame), what the ruler's goals make of it, how fast it wears, how long its ruin lasts (years). */
  const FORMS = [
    { id: 'mound', name: 'a great burial mound', money: 5, labour: 70, need: sp => (!K(sp).tools ? 'Tools' : !K(sp).farming ? 'Farming' : ''), calm: 0.08, fame: 1, goals: { keep: 1.5, rise: 1.1 }, wear: 0.5, life: 3000 },
    { id: 'stones', name: 'a circle of standing stones', money: 7, labour: 100, need: (sp, E) => (!E.stone ? 'stone' : !K(sp).tools ? 'Tools' : !sp.lore ? 'kept stories' : ''), calm: 0.1, fame: 1.2, goals: { keep: 1.5, discover: 1.4 }, wear: 0.2, life: 6000 },
    { id: 'pyramid', name: 'a stepped pyramid', money: 24, labour: 1500, need: (sp, E) => (!E.stone ? 'stone' : !K(sp).metal ? 'Metalworking' : !E.state ? 'a state' : ''), calm: 0.2, fame: 3, goals: { keep: 1.4, rise: 1.5 }, wear: 0.15, life: 8000 },
    { id: 'wall', name: 'a great wall along the frontier', money: 40, labour: 2400, need: (sp, E) => (!E.stone ? 'stone' : !K(sp).iron ? 'Ironworking' : !E.state ? 'a state' : ''), wall: 1, fame: 2, goals: { secure: 1.6, avenge: 1.4 }, wear: 0.4, life: 5000 },
    { id: 'canal', name: 'a great canal', money: 28, labour: 1700, need: (sp, E) => (!K(sp).farming ? 'Farming' : !K(sp).wheel ? 'the Wheel' : !E.state ? 'a state' : ''), store: 0.6, trade: 0.2, fame: 2, goals: { enrich: 1.5, share: 1.5 }, wear: 0.8, life: 2000 },
    { id: 'lighthouse', name: 'a lighthouse tower', money: 14, labour: 700, coast: true, need: (sp, E) => (!E.stone ? 'stone' : !K(sp).metal ? 'Metalworking' : !E.state ? 'a state' : ''), trade: 0.25, fame: 1.5, goals: { enrich: 1.4, discover: 1.3 }, wear: 0.5, life: 4000 },
    { id: 'colossus', name: 'a colossal statue', money: 18, labour: 800, need: (sp, E) => (!E.stone ? 'stone' : !K(sp).metal ? 'Metalworking' : !E.state ? 'a state' : ''), calm: 0.12, fame: 2.5, goals: { rise: 1.7, avenge: 1.1 }, wear: 0.3, life: 5000 },
    /* a sea people raises its wonders of coral, shell and current */
    { id: 'shellmound', sea: true, name: 'a great mound of shell', money: 5, labour: 60, need: sp => (!sp.lore ? 'kept stories' : ''), calm: 0.08, fame: 1, goals: { keep: 1.5, rise: 1.1 }, wear: 0.6, life: 2000 },
    { id: 'spire', sea: true, name: 'a spire of grown coral', money: 20, labour: 900, need: sp => (!K(sp).reef ? 'Reef building' : ''), calm: 0.15, fame: 2.5, goals: { keep: 1.4, rise: 1.5 }, wear: 0.2, life: 6000 },
    { id: 'reefwall', sea: true, name: 'a barrier reef raised round the realm', money: 34, labour: 2000, need: (sp, E) => (!K(sp).reef ? 'Reef building' : !K(sp).teeth ? 'Tooth and spine arms' : !E.state ? 'a state' : ''), wall: 1, fame: 2, goals: { secure: 1.6, avenge: 1.4 }, wear: 0.3, life: 5000 },
    { id: 'lanes', sea: true, name: 'a great lantern road through the currents', money: 22, labour: 1200, need: (sp, E) => (!K(sp).currents ? 'Current roads' : !E.state ? 'a state' : ''), trade: 0.3, store: 0.2, fame: 2, goals: { enrich: 1.5, discover: 1.3 }, wear: 0.5, life: 3000 }
  ];
  const byId = id => FORMS.find(f => f.id === id);
  /* Build 67: a great work is composed of parts as well as a form: what it stands on, what crowns it, how its face is worked. Each people leans its
     own way (design.js taste) and the ruler's goal pulls toward its own crown, so two peoples raising "a stepped pyramid" raise different things.
     Linear works (a wall, a canal, a road) stand on nothing and wear no crown. Works.OFF.shape: no parts (build 66). */
  const LINEAR = ['wall', 'canal', 'reefwall', 'lanes'];
  const BASES = [
    { id: 'ground', name: '' },
    { id: 'terrace', name: 'on a raised terrace', need: sp => !!K(sp).tools },
    { id: 'platform', name: 'on a stepped platform', need: (sp, E) => !!E.stone },
    { id: 'lake', name: 'on an island in a dug lake', need: sp => !!K(sp).farming && !!K(sp).wheel, goals: { enrich: 0.3, share: 0.4 } },
    { id: 'shoal', sea: true, name: 'on a raised shoal', need: () => true },
    { id: 'coral', sea: true, name: 'in a ring of standing coral', need: sp => !!K(sp).reef }
  ];
  const CROWNS = [
    { id: 'none', name: '' },
    { id: 'flame', name: 'crowned with an undying flame', need: () => true, goals: { secure: 0.5, discover: 0.5 } },
    { id: 'statue', name: 'crowned with a likeness of its maker', need: sp => !!K(sp).tools, goals: { rise: 0.8, avenge: 0.3 } },
    { id: 'gold', name: 'capped in gold', need: sp => !!K(sp).metal, goals: { enrich: 0.8, rise: 0.3 } },
    { id: 'tomb', name: 'with a tomb at its heart', need: () => true, goals: { keep: 0.9 } },
    { id: 'pearl', sea: true, name: 'crowned with a great pearl', need: () => true, goals: { rise: 0.6, enrich: 0.5 } }
  ];
  const FACES = [
    { id: 'plain', name: '', min: 0 },
    { id: 'painted', name: 'painted bright', min: 0.3 },
    { id: 'carved', name: "carved all over with the people's stories", min: 0.6, need: sp => !!sp.lore }
  ];
  /** The parts of a great work, chosen by the people's taste and the ruler's goal; each part adds a tenth to the labour. */
  function compose(sp, F, goal, adorn, E) {
    const D = Design(), sea = sp.land === false, pick = (L, key) => {
      let best = L[0], bv = -1e9;
      for (const o of L) { if (o.need && (!!o.sea !== sea || !o.need(sp, E))) continue; const v = (o.need ? D.taste(sp, key + o.id) + 0.5 * ((o.goals && o.goals[goal]) || 0) : 0); if (v > bv) { bv = v; best = o; } }
      return best;
    };
    const lin = LINEAR.includes(F.id), base = lin ? BASES[0] : pick(BASES, 'wb:'), crown = lin ? CROWNS[0] : pick(CROWNS, 'wc:');
    const face = FACES.filter(f => adorn >= f.min && (!f.need || f.need(sp))).pop();
    return { base: base.id, crown: crown.id, face: face.id, extra: [base, crown, face].filter(o => o.id !== 'ground' && o.id !== 'none' && o.id !== 'plain').length };
  }
  const partName = w => { if (!w.parts) return ''; const b = BASES.find(o => o.id === w.parts.base), c = CROWNS.find(o => o.id === w.parts.crown), f = FACES.find(o => o.id === w.parts.face);
    return [b && b.name, f && f.name, c && c.name].filter(Boolean).join(', '); };
  const MAXN = 40; /* the most wonders a planet keeps on record (ruins first to go) */
  const households = st => Math.max(1, (st.size || 5) / 5);
  const rulerOf = (sp, R) => (sp.persons || []).find(p => p.alive !== false && p.role === 'ruler' && p.realm === R.id);
  const realmOf = (P, st) => (P.realms || []).find(R => R.id === st.realm);
  /** What a wonder gives or costs by its genome. */
  const scaleF = g => Math.pow(g.scale, 1.5);
  /** Years of work this design is, given the realm's means (the judgement a people makes before it begins). */
  function judge(g, F, M) {
    const money = F.money * scaleF(g) * M.income, labour = F.labour * scaleF(g) * (1 + 0.25 * g.adorn);
    const yrsMoney = money / Math.max(1e-6, M.spend), yrsLabour = labour / Math.max(1e-6, M.hands);
    return { money, labour, years: Math.max(yrsMoney, yrsLabour, 4), by: yrsMoney > yrsLabour ? 'money' : 'hands' };
  }
  /** The ruler's means: income a year, what the treasury can put in a year, the hands the realm can spare, how many years of work the ruler and people will accept. */
  function means(P, R, sp, mem, p) {
    const income = Math.max(0.15, R.tribute || 0), hh = mem.reduce((t, s) => t + households(s), 0);
    return { income, spend: 0.45 * income + 0.05 * Math.max(0, R.purse || 0), hands: 0.06 * hh * Tools().workPower(sp), maxYears: clamp(14 + 40 * (p ? p.standing : 0.5) * (0.5 + 0.8 * (R.conc || 0)), 14, 55) };
  }
  /** What it is worth to this ruler: the form's gifts weighted by the ruler's goal, the war and the people's wants, grander with scale and ornament, much less if it cannot be finished. */
  function fitness(g, ctx) {
    const F = ctx.forms[g.form], j = judge(g, F, ctx.M);
    const gift = F.fame + 3 * (F.calm || 0) * (ctx.unrest ? 1.6 : 1) + 2 * (F.wall || 0) * (ctx.war ? 1.8 : 1) + 2 * (F.trade || 0) + 2 * (F.store || 0) * (ctx.hunger ? 1.8 : 1);
    const want = F.goals[ctx.goal] || 1;
    const over = Math.max(0, j.years / ctx.M.maxYears - 1);
    return want * gift * Math.sqrt(g.scale) * (1 + 0.3 * g.adorn) - 0.25 * j.years / ctx.M.maxYears - 6 * over * over - (over > 0 ? 2 : 0);
  }
  function vary(P, g, ctx) {
    const n = Object.assign({}, g, { history: g.history }), r = P.rand();
    if (r < 0.3 && ctx.forms.length > 1) n.form = (g.form + 1 + Math.floor(P.rand() * (ctx.forms.length - 1))) % ctx.forms.length;
    else if (r < 0.75) n.scale = clamp(g.scale * Math.exp(0.35 * (P.rand() * 2 - 1)), 0.4, 2.4);
    else n.adorn = clamp(g.adorn + 0.3 * (P.rand() * 2 - 1), 0, 1);
    return n;
  }
  const nameOf = (g, ctx) => `${ctx.forms[g.form].name}`;
  const sized = (g, F) => (g.scale < 0.7 ? 'a modest ' : g.scale > 1.6 ? 'a vast ' : g.scale > 1.2 ? 'a great ' : '') + F.name.replace(/^an? /, '').replace(/^a great /, '');
  /** Plain-words title of a wonder. */
  const title = w => { const F = byId(w.form), pn = partName(w); return (w.ruler ? w.ruler + "'s " : '') + sized(w, F) + (pn ? ' ' + pn : '') + (w.town ? ' at ' + w.town : ''); };
  const an = t => (/^an? /i.test(t) ? t : (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t);
  /** A realm's ambition: design, judge, and (if it can be done) begin. */
  function ambition(P, S, R, sp, seat, mem, p, H) {
    const E = { state: !!R.state, stone: H.stone ? H.stone(seat, sp) : true };
    const coastal = typeof globalThis.Boats !== 'undefined' && globalThis.Boats.coast ? globalThis.Boats.coast(P, seat.k) : false;
    const forms = FORMS.filter(F => (sp.land === false ? F.sea : !F.sea) && !F.need(sp, E) && (!F.coast || coastal));
    if (!forms.length) return false;
    const M = means(P, R, sp, mem, p), ctx = { forms, M, goal: p.goal, war: H.atWar(R), unrest: (R.unrest || 0) > 0.3 || (seat.hungryHH || 0) > 0, hunger: (seat.hungryHH || 0) > 0 };
    const g = { form: Math.floor(P.rand() * forms.length), scale: 0.5, adorn: 0.3, since: P.year, gen: 0, history: [] };
    Design().select(P, g, { vary: (Pp, d) => vary(Pp, d, ctx), fitness: d => fitness(d, ctx), name: d => nameOf(d, ctx), changed: () => false, why: () => '' }, 24, { drift: 0.05 });
    const F = forms[g.form], j = judge(g, F, M);
    if (j.years > M.maxYears) return false; /* not reasonably attainable: shelved */
    const w = { id: (P._wId = (P._wId || 0) + 1), form: F.id, scale: +g.scale.toFixed(2), adorn: +g.adorn.toFixed(2), realm: R.id, seat: seat.id, k: seat.k, town: seat.name, sp: sp.id, people: sp.name, ruler: p.nm, goal: p.goal, state: 'building', progress: 0, cost: j.money, labour: j.labour, planned: Math.round(j.years), by: j.by, start: P.year, geo: P.geoYears || 0, cond: 1, stall: 0, gen: g.gen, history: [{ year: P.year, text: `${p.nm} resolved to raise ${an(sized(g, F))}; the stewards judged it ${Math.round(j.years)} years of work, held back by ${j.by}` }] };
    if (!Works().OFF.shape) { w.parts = compose(sp, F, p.goal, g.adorn, E); w.labour *= 1 + 0.1 * w.parts.extra; w.cost *= 1 + 0.05 * w.parts.extra; }
    (P.wonders || (P.wonders = [])).push(w);
    const t = `${p.nm} resolved to raise ${an(sized(g, F))} at ${seat.name}; the stewards judged it ${Math.round(j.years)} years of work`;
    if (H.rev) H.rev(R, t); if (P.log_) P.log_(sp, `began ${an(sized(g, F))} at ${seat.name}`);
    { const Lg = Ledger_(); Lg.add(P, 'wonder', { text: `${p.nm} began ${an(sized(g, F))} at ${seat.name}`, p: sp.id, pn: sp.name, t: seat.id, tn: seat.name,
      c: [Lg.W(`the ruler ${p.nm} wanted ${p.goal === 'keep' ? 'to be remembered' : p.goal === 'secure' ? 'the people kept safe' : p.goal === 'enrich' ? 'the realm richer' : p.goal === 'rise' ? 'to rise above the others' : 'a great work'}`), Lg.F('years', j.years, 'years of work the stewards judged it', ''), Lg.W(`held back most by ${j.by}`)], d: { wonder: w.id, state: 0 } }); }
    return true;
  }
  const note = (w, P, text) => { w.history.unshift({ year: P.year, text }); if (w.history.length > 12) w.history.length = 12; };
  /** A year (or a span) of every wonder: the building, the wear, and the ambitions. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    const dt = Math.min(Math.max(1, yrs), long ? 200 : 30), W = P.wonders || (P.wonders = []);
    const Sn = id => S.find(s => s.id === id);
    for (const w of W) {
      const F = byId(w.form); if (!F) continue;
      if (w.state === 'ruin') { w.d = (w.d || 0) + dt / F.life; continue; }
      const seat = Sn(w.seat), R = seat && realmOf(P, seat), sp = P.animals.find(a => a.id === w.sp);
      if (!seat) { if (w.state !== 'ruin') { w.state = 'ruin'; w.d = w.progress < 1 ? 0.2 : 0; note(w, P, 'the town was lost, and the work with it'); if (H.rev && R) H.rev(R, `${title(w)} was left to ruin`); } continue; }
      if (w.state === 'building') {
        if (!R || !sp) { w.stall += dt; } else {
          const mem = S.filter(s => s.realm === R.id), hh = mem.reduce((t, s) => t + households(s), 0), p = rulerOf(sp, R);
          const hands = 0.06 * hh * Tools().workPower(sp) * (H.atWar(R) ? 0.4 : 1) * (seat.hungryHH > 0 ? 0.3 : 1) * (p ? 1 : 0.6);
          const fLab = hands / Math.max(1e-6, w.labour), fMoney = (0.8 * Math.max(0, R.purse || 0) + (dt > 1 ? 0.45 * Math.max(0, R.tribute || 0) * (dt - 1) : 0)) / Math.max(1e-6, w.cost); /* what the treasury can put in this span */
          const f = Math.min(fLab, 1.4 / Math.max(4, w.planned || 4)), done = Math.min(1 - w.progress, Math.min(f * dt, fMoney));
          if (done > 0) { const pay = done * w.cost; R.purse = Math.max(0, R.purse - pay); Works().pay(seat, pay); w.progress += done; R.spent = R.spent || {}; R.spent.wonder = (R.spent.wonder || 0) + pay; }
          w.stall = done < 0.004 * dt ? w.stall + dt : 0;
          if (w.progress >= 0.9999) {
            w.progress = 1; w.state = 'standing'; w.end = P.year; w.cond = 1;
            const yrsTook = P.year - w.start; note(w, P, `finished after ${yrsTook} years`);
            { const Lg = Ledger_(), b = Lg.last(P, e => e.k === 'wonder' && e.d && e.d.wonder === w.id); Lg.add(P, 'wonder', { text: `${title(w)} was finished at ${seat.name}, after ${yrsTook} years`, p: w.sp, pn: w.people, t: seat.id, tn: seat.name, c: [b ? Lg.E(b.id, b.text) : null, Lg.F('years', yrsTook, 'years it took', ''), Lg.F('planned', w.planned, 'years the stewards had judged', '')], d: { wonder: w.id, state: 1 } }); }
            if (H.rev) H.rev(R, `${title(w)} was finished, after ${yrsTook} years`); if (H.ev) H.ev(seat, `${title(w)} was finished, after ${yrsTook} years`); if (P.log_) P.log_(sp, `finished ${an(sized(w, F))} at ${seat.name}`);
          }
        }
        if (w.state === 'building' && w.stall > 40) { w.state = 'ruin'; w.d = 0.3; note(w, P, 'work stopped for want of means; the unfinished work stands'); { const Lg = Ledger_(), b = Lg.last(P, e => e.k === 'wonder' && e.d && e.d.wonder === w.id); Lg.add(P, 'wonder', { text: `Work on ${title(w)} was given up, unfinished`, p: w.sp, pn: w.people, t: w.seat, tn: w.town, c: [Lg.F('stall', w.stall, 'years the work had stood still for want of wages or hands', ''), b ? Lg.E(b.id, b.text) : null], d: { wonder: w.id, state: 2 } }); } if (H.rev && R) H.rev(R, `Work on ${title(w)} was given up, unfinished`); }
        continue;
      }
      /* standing: wear, upkeep, wounds, and ruin */
      if (seat.lastSiege !== undefined && P.year - seat.lastSiege < Math.max(2, dt)) { w.cond -= 0.15; note(w, P, 'wounded in the siege'); }
      w.cond -= 0.0016 * F.wear * dt;
      const up = 0.004 * w.cost * dt;
      if (R && R.purse > 1.5 * up + 0.5) { R.purse -= up; Works().pay(seat, up); w.cond = Math.min(1, w.cond + 0.004 * dt); w.kept = (w.kept || 0) + up; }
      else if (R && w.cond < 0.5 && R.purse > 0.2 * w.cost) { const rep = 0.1 * w.cost; R.purse -= rep; Works().pay(seat, rep); w.cond = Math.min(1, w.cond + 0.3); note(w, P, 'repaired'); if (H.rev && !long) H.rev(R, `${title(w)} was repaired`); }
      if (w.cond <= 0.15) { w.state = 'ruin'; w.d = 0; note(w, P, 'fell into ruin through neglect'); { const Lg = Ledger_(); Lg.add(P, 'wonder', { text: `${title(w)} fell into ruin`, p: w.sp, pn: w.people, t: w.seat, tn: w.town, c: [Lg.W('no one paid for its upkeep'), Lg.F('cond', w.cond, 'what was left standing (0 to 1)')], d: { wonder: w.id, state: 3 } }); } if (H.rev && R && !long) H.rev(R, `${title(w)} fell into ruin`); }
    }
    /* ruins that crumble away; ruins raised again by a later ruler */
    for (let i = W.length - 1; i >= 0; i--) { const w = W[i]; if (w.state === 'ruin' && (w.d || 0) >= 1) W.splice(i, 1); }
    if (W.length > MAXN) { const old = W.findIndex(w => w.state === 'ruin'); if (old >= 0) W.splice(old, 1); }
    for (const w of W) if (w.state === 'ruin' && (w.progress || 0) > 0.3) {
      const seat = Sn(w.seat), R = seat && realmOf(P, seat), sp = R && P.animals.find(a => a.id === R.sp), p = sp && rulerOf(sp, R);
      if (seat && R && p && R.purse > 0.6 * w.cost * 0.5 && P.rand() < Math.min(0.2, 0.012 * dt) * (w.goal === p.goal ? 1.5 : 1)) { w.state = 'building'; w.progress = Math.min(w.progress, 0.55); w.d = 0; w.stall = 0; w.cost *= 0.5; note(w, P, `${p.nm} took up the work again`); if (H.rev) H.rev(R, `${p.nm} took up the work on ${title(w)} again`); }
    }
    /* what the standing ones give, kept on each town for works.js to read */
    for (const st of S) { const b = { calm: bonusOf(P, st, 'calm'), wall: bonusOf(P, st, 'wall'), trade: bonusOf(P, st, 'trade'), store: bonusOf(P, st, 'store') }; if (b.calm || b.wall || b.trade || b.store) st.wb = b; else if (st.wb) delete st.wb; }
    /* new ambitions: a realm with a proper ruler and something over, with no great work in hand */
    for (const R of P.realms || []) {
      if (!(R.purse > 0.4)) continue;
      const sp = P.animals.find(a => a.id === R.sp); if (!sp || !sp.persons) continue; const p = rulerOf(sp, R); if (!p || p.standing < 0.45) continue;
      const mem = S.filter(s => s.realm === R.id); if (!mem.length) continue;
      if (W.some(w => w.realm === R.id && w.state === 'building')) continue;
      const last = W.reduce((m, w) => (w.realm === R.id ? Math.max(m, w.end || w.start) : m), -1e9); if (P.year - last < 30 && last > -1e9) continue;
      if ((R.cool || 0) > P.year) continue;
      const seat = mem.find(s => s.id === R.seat) || mem[0]; if ((seat.tier || 0) < 2) continue;
      const press = (0.012 + 0.03 * p.standing + 0.05 * (R.conc || 0)) * Math.min(dt, 10) * (R.purse > 3 * Math.max(0.15, R.tribute || 0) ? 1.6 : 1);
      if (P.rand() > press) continue;
      if (!ambition(P, S, R, sp, seat, mem, p, H)) R.cool = P.year + 25; /* shelved: it will not think of it again for a generation */
    }
  }
  /** What a standing wonder gives the town it stands in, by kind (calm, wall, trade, store), worn down by its condition. */
  function bonusOf(P, st, kind) {
    if (OFF.all || !P || !P.wonders) return 0;
    let v = 0;
    for (const w of P.wonders) if (w.seat === st.id && w.state === 'standing') { const F = byId(w.form); if (F && F[kind]) v += F[kind] * Math.sqrt(w.scale) * clamp(w.cond, 0.2, 1); }
    return Math.min(kind === 'wall' ? 1.5 : 0.5, v);
  }
  /** For a card: the wonders of a town, and what each is doing now. */
  function card(P, st) {
    return (P.wonders || []).filter(w => w.seat === st.id).map(w => { const F = byId(w.form); return { id: w.id, title: title(w), form: w.form, state: w.state, progress: w.progress, cond: w.cond, planned: w.planned, start: w.start, end: w.end, ruler: w.ruler, why: w.goal, gives: ['calm', 'wall', 'trade', 'store'].filter(k => F && F[k]).join(', '), history: w.history.slice(0, 4) }; });
  }
  const api = { OFF, FORMS, BASES, CROWNS, FACES, compose, partName, byId, year, title, bonusOf, card, judge, means, fitness, rulerOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Wonders = api;
})(typeof window !== 'undefined' ? window : globalThis);
