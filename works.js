/* Spore 2 — works: a realm's treasury, and the public works it pays for.
 *
 * Tribute that reaches the ruling house no longer all stays in its family: about a third keeps the court, and the rest goes to the treasury.
 * Each year the realm spends where trouble has been, as rulers did: walls where raiders got in, granaries where famines struck, relief in a famine,
 * soldiers in a war, roads where trade runs, temples where the stories are kept, and a court when there is nothing pressing. The money is paid
 * out as wages to the households of the town where the work is done (the builders of Egypt's pyramids were paid workers fed on bread and beer,
 * not slaves), so spending carries wealth back down from the ruling house.
 *
 * Public works evolve along lines, like homes: each level needs skills and materials, and costs more in a bigger town.
 *   Walls: earthwork, mud brick, dressed stone, towered stone.     Stores: pits, granary, stone granary, the state's granaries.
 *   Worship: shrine, temple, great temple.     Roads: tracks, packed roads, paved roads.     Court: hall, palace, a court with scribes.
 * Each changes something: walls hold off raids, stores hold food, temples make rule seem rightful (fewer risings), roads carry more trade, an army
 * strengthens raids and defence, relief feeds the hungry in a famine.
 *
 * Engine-agnostic: no DOM. Called once a model year from society.js.
 */
(function (root) {
  const Cal = () => (typeof globalThis.Calamity !== 'undefined' ? globalThis.Calamity : require('./calamity.js'));
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const K = sp => sp.skills || {};
  const Pz = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const LINES = {
    learning: { /* build 93: schools and libraries (not in ORDER, so towns that never build one keep their saved shape) */
      name: 'Learning',
      opts: [
        { name: 'no school' },
        { name: 'a school for scribes', ok: sp => (!K(sp).writing ? 'Writing' : ''), cost: 1.5 },
        { name: 'a library', ok: (sp, st) => (!K(sp).writing ? 'Writing' : (st.tier || 0) < 3 ? 'a city' : ''), cost: 3 },
        { name: 'an academy', ok: sp => (!K(sp).philosophy ? 'Philosophy' : ''), cost: 5 }
      ]
    },
    walls: {
      name: 'Walls',
      opts: [
        { name: 'no walls' },
        { name: 'earthworks and a palisade', ok: () => '', cost: 1 },
        { name: 'mud-brick walls', ok: (sp, st) => (!K(sp).pottery ? 'Pottery' : !(K(sp).farming || K(sp).seafarm) ? 'Farming' : ''), cost: 2 },
        { name: 'walls of dressed stone', ok: (sp, st, E) => (!E.stone ? 'stone' : !K(sp).metal ? 'Metalworking' : ''), cost: 4 },
        { name: 'towered stone walls with gates', ok: (sp, st, E) => (!E.stone ? 'stone' : !K(sp).iron ? 'Ironworking' : !E.state ? 'a state' : ''), cost: 7 }
      ]
    },
    stores: {
      name: 'Stores',
      opts: [
        { name: 'no common stores' },
        { name: 'storage pits', ok: () => '', cost: 0.5 },
        { name: 'a granary', ok: sp => (!(K(sp).farming || K(sp).seafarm) ? 'Farming' : ''), cost: 1.5 },
        { name: 'a stone granary', ok: (sp, st, E) => (!E.stone ? 'stone' : !K(sp).metal ? 'Metalworking' : ''), cost: 3 },
        { name: "the state's granaries, counted by scribes", ok: (sp, st, E) => (!K(sp).writing ? 'Writing' : !E.state ? 'a state' : ''), cost: 5 }
      ]
    },
    worship: {
      name: 'Worship',
      opts: [
        { name: 'no shrine' },
        { name: 'a shrine', ok: sp => (!sp.lore ? 'kept stories' : ''), cost: 0.5 },
        { name: 'a temple', ok: (sp, st) => (!sp.lore ? 'kept stories' : (st.tier || 0) < 2 ? 'a town' : ''), cost: 2.5 },
        { name: 'a great temple', ok: (sp, st, E) => ((st.tier || 0) < 3 ? 'a city' : !E.stone ? 'stone' : !K(sp).writing ? 'Writing' : ''), cost: 6 }
      ],
      calm: [0, 0.1, 0.2, 0.3]
    },
    roads: {
      name: 'Roads',
      opts: [
        { name: 'paths' },
        { name: 'cleared tracks', ok: (sp, st) => ((st.routeN || 0) < 1 ? 'a trade route' : ''), cost: 1 },
        { name: 'packed roads for carts', ok: sp => (!K(sp).wheel ? 'the Wheel' : ''), cost: 2.5 },
        { name: 'paved roads with bridges', ok: (sp, st, E) => (!E.stone ? 'stone' : !E.state ? 'a state' : !K(sp).metal ? 'Metalworking' : ''), cost: 5 }
      ],
      trade: [0, 0.15, 0.35, 0.6]
    },
    // houses for the sick: a pest house outside the walls (Venice's lazaretto of 1423), clean water and drains, a hospital (disease.js reads the level)
    health: {
      name: 'Health',
      opts: [
        { name: 'no house for the sick' },
        { name: 'a pest house outside the walls', ok: sp => (!sp.dzSeen ? 'a sickness to answer' : ''), cost: 0.8 },
        { name: 'an aqueduct and drains', ok: (sp, st, E) => (!K(sp).sanitation ? 'Clean water and drains' : !E.stone ? 'stone' : ''), cost: 4 },
        { name: 'a hospital', ok: sp => (!K(sp).medicine ? 'Medicine' : ''), cost: 3 }
      ]
    },
    court: {
      name: 'Court',
      opts: [
        { name: 'no court' },
        { name: 'a hall', ok: () => '', cost: 0.5 },
        { name: 'a palace', ok: (sp, st, E, R) => (!R || R.conc < 0.5 ? 'a strong ruler' : ''), cost: 3 },
        { name: 'a court with scribes and officials', ok: (sp, st, E, R) => (!K(sp).writing ? 'Writing' : !E.state ? 'a state' : ''), cost: 5 }
      ]
    }
  };
  // A sea people builds the same kinds of works its own way: coral for stone, current markers for roads, tooth-and-spine tools for metal ones.
  const SEA = {
    walls: [
      null,
      { name: 'a ring of piled stone and thorny kelp' },
      { name: 'walls of vent-hardened mud', ok: sp => (!K(sp).vents ? 'Vent craft' : !K(sp).seafarm ? 'Sea farming' : '') },
      { name: 'walls of living coral', ok: sp => (!K(sp).reef ? 'Reef building' : '') },
      { name: 'towered coral walls with gates', ok: (sp, st, E) => (!K(sp).reef ? 'Reef building' : !K(sp).teeth ? 'Tooth and spine arms' : !E.state ? 'a state' : '') }
    ],
    stores: [null, { name: 'storage hollows' }, { name: 'kelp stores and shellfish pens' }, { name: 'a coral store', ok: sp => (!K(sp).reef ? 'Reef building' : '') }, null],
    worship: [null, null, null, { name: 'a great coral temple', ok: (sp, st) => ((st.tier || 0) < 3 ? 'a city' : !K(sp).reef ? 'Reef building' : !K(sp).writing ? 'Writing' : '') }],
    roads: [
      { name: 'open water' },
      { name: 'marked sea lanes' },
      { name: 'current roads with way-markers', ok: sp => (!K(sp).currents ? 'Current roads' : '') },
      { name: 'great current roads with coral way-stations', ok: (sp, st, E) => (!K(sp).reef ? 'Reef building' : !E.state ? 'a state' : '') }
    ],
    court: [null, null, { name: 'a coral palace' }, null],
    health: [null, { name: 'a sick-reef apart from the town' }, { name: 'clean current channels through the town', ok: sp => (!K(sp).sanitation ? 'Clean water and drains' : '') }, null]
  };
  /** One level of a line for this people: the land way, or the sea's own where it has one. */
  const lvlOf = (line, i, sp) => {
    const o = LINES[line].opts[i];
    if (!o) return null;
    const x = sp && sp.land === false && SEA[line] && SEA[line][i];
    return x ? { name: x.name, cost: o.cost, ok: x.ok || o.ok || (() => '') } : o;
  };
  const IDEA_IDS = new Set(['writing', 'healers', 'philosophy', 'sanitation', 'inoculation', 'science', 'germs', 'medicine', 'vaccines']);
  const ORDER = ['walls', 'stores', 'worship', 'roads', 'health', 'court'];
  /* Build 67: towns grow their own shape. Works.OFF.shape gives back the build 66 works (no upkeep, no ruin, no taste). */
  const OFF = { shape: false, learning: false };
  const learnOn = () => !OFF.shape && !OFF.learning;
  const LINES_ALL = () => (learnOn() ? ORDER.concat(['learning']) : ORDER);
  const Design_ = () => (typeof globalThis.Design !== 'undefined' ? globalThis.Design : require('./design.js'));
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js'));
  /** A people's lasting leaning toward each kind of work (design.js taste, the same people always leans the same way): 0.7 to 1.3. So one people
   *  ends with high walls and few granaries, its neighbour with temples and roads, from the same troubles. */
  const lean = (sp, l) => (OFF.shape ? 1 : 1 + 0.6 * Design_().taste(sp, 'works:' + l));
  const UPKEEP = 0.012; /* a year, of what a level cost to raise: a wall untended for a lifetime is a ruin */
  const DECAY_YEARS = 80; /* years unpaid before a level falls */
  /* parts a town built for itself, by the level of works each stands for (fromParts) */
  const PARTLVL = { walls: { palisade: 1, bank: 1, wall: 3, ring: 3 }, stores: { pits: 1, granary: 2 }, worship: { temple: 2 } };
  /** How hard sickness struck a town lately (0 to about 0.25), from disease.js. */
  const sickOf = (P, s) => (s.dzLast && P.year - s.dzLast.year < 40 ? Math.min(0.25, s.dzLast.f) : 0);
  const households = st => Math.max(1, (st.size || 5) / 5);
  /** What a level costs in a town: household-years of work, growing a little slower than the town (a wall's length grows with the square root of the area). */
  const costOf = (line, lvl, st) => LINES[line].opts[lvl].cost * Math.pow(households(st), 0.75) * 0.6;
  function worksOf(st) { const w = st.works || (st.works = {}); for (const l of ORDER) if (w[l] === undefined) w[l] = 0; return w; }
  /** Match the works to what a town already built before there were treasuries (older saves, and places outside any realm). */
  function fromParts(st) { const w = worksOf(st), has = k => (st.parts || []).some(p => p.kind === k && !p.ruin);
    if (has('palisade') || has('bank')) w.walls = Math.max(w.walls, 1); if (has('wall')) w.walls = Math.max(w.walls, 3); if (has('ring')) w.walls = Math.max(w.walls, 3);
    if (has('pits')) w.stores = Math.max(w.stores, 1); if (has('granary')) w.stores = Math.max(w.stores, 2); if (has('temple')) w.worship = Math.max(w.worship, 2);
    if (has('hall')) w.court = Math.max(w.court, 1); if (has('palace')) w.court = Math.max(w.court, 2); return w; }
  /** Pay wages for work in a town: an equal share for each household, so the work carries wealth to those who have least. */
  function pay(st, amt) { const hh = st.hh || []; const kt = hh.reduce((t, h) => t + (h.k || 1), 0); if (!(amt > 0)) return; if (!kt) { st.owed = (st.owed || 0) + amt; return; } /* build 103: wages for a town with no households yet are kept for it, not lost */ if (st.owed) { amt += st.owed; st.owed = 0; } for (const h of hh) h.w += amt / kt; st.wages = (st.wages || 0) + amt; }
  /** One year of a realm's treasury: what it needs, what it can afford, what it builds. H: byId, realmOf, rev, ev, atWar(R), state(R), stone(st, sp), hungry(st). */
  function year(P, S, yrs, long, H) {
    for (const st of S) fromParts(st);
    if (!OFF.shape) upkeep(P, S, yrs, H); /* build 80c: what stands is kept up first, then new works are paid for (the other way round, new building spent the money upkeep needed, and at ten years a step walls rose and fell over and over) */
    for (const R of P.realms || []) {
      if (!(R.purse > 0)) { R.purse = R.purse || 0; continue; }
      const mem = S.filter(s => s.realm === R.id), sp = H.byId.get(R.sp); if (!mem.length || !sp) continue; const E0 = { state: H.state(R) }, war = H.atWar(R);
      // soldiers in a war: paid from the treasury, they strengthen the realm in raids and defence; unpaid, they go home
      const armyCost = 0.02 * mem.reduce((t, s) => t + households(s), 0) * Math.min(yrs, 30);
      /* build 108: at a history pace (2 to 30 years a step) soldiers are raised with what the treasury can actually pay. It was all or
         nothing there — if the purse fell short of the whole step's army cost the realm kept no soldiers at all and its army decayed —
         and since a ten-year step's spending drains the purse before the army is paid, no realm ever mustered, so wars were declared and
         never fought. The normal pace is left exactly as it was. */
      const partPay = P.yearStep && P.yearStep() > 1;
      if (war && R.purse > 0 && partPay) {
        const paid = Math.min(R.purse, armyCost), share = paid / Math.max(1e-9, armyCost);
        R.purse -= paid; R.army = clamp((R.army || 0) + 0.2 * Math.min(yrs, 5) * share, 0, 1);
        const seat = mem.find(s => s.id === R.seat) || mem[0]; pay(seat, paid); R.spent = R.spent || {}; R.spent.army = (R.spent.army || 0) + paid;
      } else if (war && R.purse > armyCost) { R.purse -= armyCost; R.army = clamp((R.army || 0) + 0.2 * Math.min(yrs, 5), 0, 1); const seat = mem.find(s => s.id === R.seat) || mem[0]; pay(seat, armyCost); R.spent = R.spent || {}; R.spent.army = (R.spent.army || 0) + armyCost; }
      else R.army = (R.army || 0) * Math.exp(-0.2 * Math.min(yrs, 30));
      // relief in a famine: the treasury buys grain for the hungry
      for (const s of mem) if (H.hungry(s) > 0 && R.purse > 0) { const give = Math.min(R.purse, H.hungry(s)); R.purse -= give; s.relief = (s.relief || 0) + give; pay(s, give); R.spent = R.spent || {}; R.spent.relief = (R.spent.relief || 0) + give; }
      // projects: the most needed one it can afford, a few a year at most
      for (let tries = 0; tries < 3; tries++) {
        let best = null, bv = 0;
        for (const s of mem) { const w = worksOf(s), E = { state: E0.state, stone: H.stone(s, sp) };
          for (const l of LINES_ALL()) { const lvl = w[l] || 0, nxt = lvlOf(l, lvl + 1, sp); if (!nxt || nxt.ok(sp, s, E, R)) continue; const c = costOf(l, lvl + 1, s); if (c > R.purse) continue;
            const need = l === 'walls' ? 1 + 2 * Math.min(3, s.wallRaids || 0) + (war ? 1 : 0) + (s.lastSiege !== undefined && P.year - s.lastSiege < 60 ? 2 : 0) /* a town that was besieged builds its walls higher (campaign.js) */ : l === 'stores' ? 0.5 + 1.5 * Math.min(3, s.famines || 0) + (s.calam ? Cal().storeNeed(P, s) : 0) /* build 86: a town that met a drought or flood stores against the next */ : l === 'worship' ? (sp.lore ? 0.8 : 0) + 0.5 * (R.legit === 'gods') + ((s.risings || 0) > 0 ? 0.5 : 0) + (sickOf(P, s) > 0.02 ? 0.4 : 0) + (s.calam ? Cal().prayNeed(P, s) : 0) /* a plague fills the temples */
              : l === 'health' ? (sickOf(P, s) > 0 ? 0.8 + 8 * sickOf(P, s) : 0)
              : l === 'learning' ? (K(sp).writing ? 0.4 + (sp.learning && Cal && IDEA_IDS.has(sp.learning.id) ? 0.5 : 0) + 0.3 * ((s.tier || 0) >= 3) + (sp.lore ? 0.2 : 0) : 0) /* build 93: a people at work on an idea wants scribes and books */
              : l === 'roads' ? 0.3 * Math.min(4, s.routeN || 0) + (s.money ? 0.3 : 0) : /* court */ (s.id === R.seat ? 0.4 + 0.6 * R.conc : 0);
            const v = need * (s.id === R.seat ? 1.2 : 1) / (1 + lvl * 0.3) * Pz().worksNeed(P, R, l) * lean(sp, l); /* the ruler's goal weighs what is built (persons.js) */ if (v > bv) { bv = v; best = { s, l, lvl: lvl + 1, c }; } } }
        if (!best || bv < 0.6) break;
        R.purse -= best.c; worksOf(best.s)[best.l] = best.lvl; pay(best.s, best.c); R.spent = R.spent || {}; R.spent[best.l] = (R.spent[best.l] || 0) + best.c; R.built = (R.built || 0) + 1;
        const what = lvlOf(best.l, best.lvl, best.sp || sp).name; if (H.ev) H.ev(best.s, `The ${R.name} paid for ${what} here`); if (H.rev) H.rev(R, `Paid for ${what} at ${best.s.name}`); Pz().built(P, R, what, best.s);
        if (!OFF.shape) builtNote(P, R, sp, best.s, best.l, best.lvl, what, war, bv);
      }
      // a full treasury with nothing pressing: the court spends it on itself
      const income = R.tribute || 0; if (R.purse > 20 * Math.max(1, income)) { const L = (P.settlements.find(s => s.id === R.seat) || {}).hh, line = L && L.find(h => h.id === R.houseLine), x = R.purse - 10 * Math.max(1, income); if (line) line.w += x / (line.k || 1); R.purse -= x; R.spent = R.spent || {}; R.spent.court = (R.spent.court || 0) + x; }
    }
  }
  /** Build 67: a work the realm paid for, in the ledger with the trouble that called for it; a ruin it raised again is whole. */
  function builtNote(P, R, sp, s, l, lvl, what, war, need) {
    for (const p of s.parts || []) if (p.ruin && PARTLVL[l] && PARTLVL[l][p.kind] && PARTLVL[l][p.kind] <= lvl) { delete p.ruin; p.rebuilt = P.year; }
    const Lg = Ledger_(), c = [];
    if (l === 'walls') { if (s.wallRaids) c.push(Lg.F('raids', s.wallRaids, 'raids got through')); if (war) c.push(Lg.W('the realm was at war')); if (s.lastSiege !== undefined && P.year - s.lastSiege < 60) c.push(Lg.W('the town had been besieged')); }
    else if (l === 'stores' && s.famines) c.push(Lg.F('famines', s.famines, 'famines here'));
    else if (l === 'health' && s.dzLast) c.push(Lg.W('a sickness had struck'));
    else if (l === 'roads') c.push(Lg.F('routes', s.routeN || 0, 'trade routes met here'));
    else if (l === 'worship') c.push(Lg.F('unrest', R.unrest || 0, 'unrest in the realm'));
    else if (l === 'court') c.push(Lg.W(s.id === R.seat ? 'the seat of the realm' : 'a town of the realm'));
    if (need !== undefined) c.push(Lg.F('need', need, 'how much it was needed, weighed against the other works'));
    const t = lean(sp, l); if (Math.abs(t - 1) > 0.15) c.push(Lg.W(t > 1 ? `the ${sp.name} set store by ${LINES[l].name.toLowerCase()}` : `the ${sp.name} cared little for ${LINES[l].name.toLowerCase()}, yet built`));
    Lg.add(P, 'built', { text: `The ${R.name} raised ${what} at ${s.name}`, p: sp.id, pn: sp.name, t: s.id, tn: s.name, c });
  }
  /** Build 67: works cost something every year to keep. The realm pays from its treasury (a town outside any realm, from its households);
   *  walls only while raiders are remembered (150 years) or there is a war: a peace long enough lets them crumble. A level unpaid for 80 years falls a step,
   *  the part that stood for it is left a ruin (town.js draws it broken), and the ledger says why. Each year raiders came to a kept wall, a tower is added. */
  function upkeep(P, S, yrs, H) {
    const y = Math.min(yrs, 30);
    for (const s of S) {
      const w = worksOf(s), R = (P.realms || []).find(r => r.id === s.realm), war = R ? H.atWar(R) : false;
      for (const l of ['walls', 'stores', 'worship', 'roads', 'learning']) {
        const lvl = w[l]; if (!lvl || !LINES[l].opts[lvl]) continue;
        const u = UPKEEP * costOf(l, lvl, s) * y, quiet = s.lastRaid === undefined ? Infinity : P.year - s.lastRaid;
        const want = l === 'walls' ? quiet < 150 || war : true;
        let paid = false;
        if (want) {
          if (R) { if (R.purse >= u) { R.purse -= u; pay(s, u); R.spent = R.spent || {}; R.spent.upkeep = (R.spent.upkeep || 0) + u; paid = true; } }
          else { const hh = s.hh || [], tot = hh.reduce((t, h) => t + Math.max(0, h.w || 0), 0); if (tot >= u) { for (const h of hh) h.w -= (u * Math.max(0, h.w || 0)) / tot; paid = true; } }
        }
        const un = s.unpaid || (s.unpaid = {});
        if (paid) {
          un[l] = 0;
          if (l === 'walls' && quiet < y) { const p = (s.parts || []).filter(q => (q.kind === 'wall' || q.kind === 'ring') && !q.ruin).pop(); if (p && (p.towers || 0) < 60) p.towers = (p.towers || 0) + 1; }
          continue;
        }
        un[l] = (un[l] || 0) + y;
        if (un[l] < DECAY_YEARS) continue;
        w[l] = lvl - 1; un[l] = 0;
        const gone = LINES[l].opts[lvl].name;
        for (const p of s.parts || []) if (!p.ruin && PARTLVL[l] && PARTLVL[l][p.kind] > lvl - 1) p.ruin = P.year;
        const Lg = Ledger_(), sp = H.byId ? H.byId.get(s.sp) : null, c = [Lg.F('unpaid', DECAY_YEARS, 'years no one paid to keep them')];
        if (!want) c.push(Lg.F('quiet', quiet === Infinity ? 0 : quiet, quiet === Infinity ? 'no raider had ever come' : 'years since raiders last came'));
        else c.push(Lg.W(R ? `the treasury of the ${R.name} could not pay` : 'the households were too poor'));
        Lg.add(P, 'decayed', { text: `The ${gone} of ${s.name} fell into ruin`, p: s.sp, pn: sp ? sp.name : '', t: s.id, tn: s.name, c });
        if (H.ev) H.ev(s, `The ${gone} fell into ruin: ${want ? 'no one could pay to keep them' : 'no raiders had come in living memory'}`);
      }
    }
  }
  /** Effects, for the other systems. */
  const WALL = [0, 1, 1.25, 1.5, 2], STORE = [0, 0, 0, 0.6, 1.2]; /* walls slow raiders and make them pay, but never end raiding: a towered wall counts as much as a stone wall a town raised itself */
  /** How strong a town's walls are from its works (society.js takes the stronger of this and what the town built for itself). */
  const wallLevel = st => (st.works ? WALL[st.works.walls || 0] : 0) + (st.wb ? st.wb.wall : 0); /* a wonder (wonders.js) adds its own */
  /** Extra storage from works beyond what pits and granaries already hold. */
  const storeBonus = st => (st.works ? STORE[st.works.stores || 0] : 0) + (st.wb ? st.wb.store : 0);
  const Tellings_ = () => (typeof globalThis.Tellings !== 'undefined' ? globalThis.Tellings : require('./tellings.js'));
  const calm = st => (st.works ? LINES.worship.calm[st.works.worship || 0] : 0) + (st.wb ? st.wb.calm : 0) + (st.rite ? Tellings_().riteCalm(st) : 0); /* build 70: a rite place calms its town a little */
  const roadBonus = st => (st.works ? LINES.roads.trade[st.works.roads || 0] : 0) + (st.wb ? st.wb.trade : 0);
  /** The public works of a town, for its card: each line's current level, and the next one with what it needs. */
  function card(P, st, sp, R, E) { const w = worksOf(st); return LINES_ALL().map(l => { const v = w[l] || 0, nxt = lvlOf(l, v + 1, sp); return { line: l, name: LINES[l].name, cur: lvlOf(l, v, sp).name, lvl: v, next: nxt ? nxt.name : '', needs: nxt ? nxt.ok(sp, st, E, R) : '', cost: nxt ? costOf(l, v + 1, st) : 0 }; }); }
  /** Build 93: a town sacked by strangers loses its library to the fire, and its people lose half of the idea they were working on. */
  function burned(P, st, sp, by) {
    const w = st.works; if (!learnOn() || !w || !(w.learning >= 2)) return;
    w.learning = 1; for (const p of st.parts || []) if (p.kind === 'library' && !p.ruin) p.ruin = P.year;
    let lost = '';
    if (sp && sp.learning && IDEA_IDS.has(sp.learning.id) && sp.learning.prog > 0.05) { sp.learning.prog *= 0.5; lost = sp.learning.id; }
    const Lg = Ledger_(); Lg.add(P, 'decayed', { text: `The library of ${st.name} burned in the sack${lost ? `, and half of what the ${sp.name} had worked out toward ${lost} with it` : ''}`, p: st.sp, pn: sp ? sp.name : '', t: st.id, tn: st.name, q: by ? by.id : undefined, qn: by ? by.name : undefined, c: [Lg.W(`the town was sacked${by ? ' by the ' + by.name : ''}`)] });
  }
  const api = { OFF, learnOn, burned, PARTLVL, lean, upkeep, LINES, ORDER, year, pay, worksOf, fromParts, costOf, wallLevel, storeBonus, calm, roadBonus, card };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Works = api;
})(typeof window !== 'undefined' ? window : globalThis);
