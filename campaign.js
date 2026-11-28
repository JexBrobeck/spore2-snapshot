/* Spore 2 — campaigns: hosts that march and eat, sieges against walls, field battles, and the veterans who come home.
 * Engine-agnostic, no DOM. Called once a model year from society.js, after raids and before wars are judged ended, in history time only
 * (in deep time a war is fought as raids, as before).
 *
 * Raids are the small war: a band goes out and comes back. A campaign is the large one. When a realm is at war and can pay for soldiers
 * (works.js), it may raise a host from all its towns, about a twentieth of their people, led by its war leader or its ruler (persons.js), and
 * send it against an enemy town it can reach. The host is a thing on the map that moves, eats and dwindles:
 *   - It marches about eight tiles (about 2,200 km) in a campaigning season: some 150 days at 15 km a day with halts, which is what pre-modern
 *     armies managed (Engels 1978, Alexander the Great and the Logistics of the Macedonian Army: about 15 miles, 24 km, a day on the march, with
 *     halts to rest and gather food between).
 *   - It carries about 20 days of food on backs (40 with carts; Philip of Macedon had his men carry as much as 30 days of flour) and must
 *     live off the land for the rest. A tile feeds as many men as its plants
 *     and its towns' stores allow; what the host eats, the towns it passes go without. Short of food, men sicken and desert: a host that outruns
 *     its supply melts away (Napoleon's march into Russia in 1812 lost most of its men to hunger, sickness and desertion before any great battle).
 *   - A town with no walls is stormed on arrival. A walled town is besieged: each month the defenders eat their stores (more mouths: the
 *     countryside crowds in), the besiegers dwindle in camp (camps bred dysentery and fevers; disease.js), and now and then a storm is tried.
 *     Walls multiply the defence (the raid model's 1 + 1.2 per level); siege engines (the wheel and metal) and later cannon (science or industry)
 *     wear walls down month by month, as cannon ended the medieval wall (Constantinople, 1453). Most sieges ended by hunger or terms, not storm.
 *   - Two hosts that meet fight a field battle with the raid model's odds (P(win) = 1 / (1 + (D/A)^3.8)); the loser loses far more and goes home.
 *   - A town taken by storm is often sacked; one starved into terms is taken whole.
 * When a host comes home, its dead are missed: households lost, labour scarce (wealth.js); its people remember the campaign as a victory or
 * a defeat (memory.js), and so do those who went, the veterans among the persons, who carry it in what they fear and want (persons.js).
 * Every number that would change history goes through the same might and defence the raids use, so a campaign is a larger raid, not a new rule.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false };
  const PACE = 8, /* tiles a season */
    CARRY = 20, /* days of food carried on backs */
    DAYS_PER_TILE = 150 / PACE,
    RANGE = 36, /* the farthest a host will be sent, in tiles of road */
    EXP = 3.8;
  const Pz = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const Mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const Wl = () => (typeof globalThis.Wealth !== 'undefined' ? globalThis.Wealth : require('./wealth.js'));
  const Wk = () => (typeof globalThis.Works !== 'undefined' ? globalThis.Works : require('./works.js'));
  const Dz = () => (typeof globalThis.Disease !== 'undefined' ? globalThis.Disease : require('./disease.js'));
  const Bt = () => (typeof globalThis.Boats !== 'undefined' ? globalThis.Boats : require('./boats.js'));
  /** How many tiles of open water a people's host can cross by ship in one stretch (boats.js); 0 without boats. */
  const seaReach = sp => (!sp || sp.land === false || Bt().OFF.all ? 0 : Math.floor(Bt().rangeOf(sp)));
  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); /* build 73: the same text as toLocaleString('en-US'), without its slow lookup */
  /** A road over the people's own element (land, or sea for a sea people), breadth-first, wrapping east to west. */
  function road(P, from, to, land, sea) {
    const W = P.W,
      H = P.H,
      prev = new Map([[from, -1]]),
      depth = new Map([[from, 0]]),
      run = new Map([[from, 0]]), /* open water crossed since the last shore, for a land host that can take ship (boats.js) */
      q = [from];
    const okLand = k => (P.elev[k] > 0) === land && !(land && P.ice && P.ice[k] > 0.8);
    let cur = 0;
    const ok = sea > 0 && land ? k => okLand(k) || (P.elev[k] <= 0 && cur + 1 <= sea && !(P.ice && P.ice[k] > 0.8)) : okLand;
    for (let h = 0; h < q.length; h++) {
      const k = q[h];
      if (k === to) break;
      const dk = depth.get(k);
      if (dk >= RANGE) continue;
      cur = run.get(k);
      const i = k % W,
        j = (k / W) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const jj = j + dj;
        if (jj < 0 || jj >= H) continue;
        const n = jj * W + ((i + di + W) % W);
        if (prev.has(n) || (n !== to && !ok(n))) continue;
        prev.set(n, k);
        depth.set(n, dk + 1);
        run.set(n, P.elev[n] > 0 === land ? 0 : cur + 1);
        q.push(n);
      }
    }
    if (!prev.has(to)) return null;
    const path = [];
    for (let c = to; c !== -1; c = prev.get(c)) path.push(c);
    return path.reverse();
  }
  /** How many men a tile feeds as a host passes: its growth, and the stores of any town on it or beside it. */
  function forage(P, k, S, skip) { /* build 103: skip = the town under siege, whose stores the siege itself eats (they were counted twice) */
    const npp = P.npp ? P.npp[k] || 0 : 0.5;
    let cap = 20000 * clamp(npp / 0.6, 0.05, 1.6); /* a tile is some 77,000 km2: farmland along a host's road feeds tens of thousands passing through, wilderness few */
    for (const st of S) if (st.id !== skip && near(P, st.k, k, 1)) cap += (st.size || 0) * 0.6 * clamp(st.food || 0, 0, 1.5);
    return cap;
  }
  function near(P, a, b, r) {
    const W = P.W,
      di = Math.abs((a % W) - (b % W));
    return Math.max(Math.min(di, W - di), Math.abs(((a / W) | 0) - ((b / W) | 0))) <= r;
  }
  /** What a host's men bring to a fight, each: the raid model's might of its seat, per head. */
  const perMan = (H, st, sp) => H.might(st, sp) / ((st.size || 0) + 10);
  function engines(sp) {
    const k = sp.skills || {};
    if (k.science || k.industry || k.ventpower) return { name: 'cannon', cut: 0.6, wear: 0.85 };
    if ((k.wheel || k.currents) && (k.metal || k.teeth)) return { name: 'siege engines', cut: 0.35, wear: 0.96 };
    return null;
  }
  /** The enemy towns of a war, as seen from a realm. */
  function enemyTowns(P, S, w, R) {
    const key = w.a === 'r' + R.id ? w.b : w.a,
      id = +key.slice(1);
    return key[0] === 'r' ? S.filter(s => s.realm === id) : S.filter(s => s.id === id);
  }
  const hostsOf = P => P.hosts || (P.hosts = []);
  const homeOf = (P, h) => P.settlements.find(s => s.id === h.seat);
  /** One year of campaigning. H: { byId, might, defence, wallLevel, storeCap, thin, ev, rev, conquer(X, Y, sx, sy, kin, how), warNote(X, Y, sx, sy, times, won, took), boldOf, realmOf }. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    /* build 108: `long` means the step covers more than one year. That is deep time (100 years a step or more), where
       there are no campaigns to watch, or a history pace (2 to 30 years a step), where the calendar still moves a few
       years at a time and a war must still be marched, fought and won. yearStep() is >1 only at a history pace. */
    const pace = P.yearStep ? P.yearStep() : 1;
    if (long && pace <= 1) {
      /* deep time: any host still out goes home */
      for (const h of hostsOf(P).slice()) disband(P, S, h, H, 'went home');
      return;
    }
    const n = long ? Math.min(pace, 40) : 1;
    if (n <= 1) return oneYear(P, S, H);
    /* a history pace stands for `pace` years: fight them one at a time, as the harvests are reaped one year at a time.
       Each year's events are stamped with their own year in the record; the clock is put back before anything else runs. */
    const y0 = P.year;
    try { for (let i = 0; i < n; i++) { P.year = y0 + i; oneYear(P, S, H); } } finally { P.year = y0; }
  }
  /** One year of campaigning: raise hosts, march, forage, fight, besiege. */
  function oneYear(P, S, H) {
    const hs = hostsOf(P);
    /* wars of conquest: an organised realm with a bold leader looks at a weaker neighbour and goes to war (a leader with a grudge sooner) */
    const reasoned = typeof globalThis.Diplomacy !== 'undefined' ? !globalThis.Diplomacy.OFF.all : !require('./diplomacy.js').OFF.all; /* build 69: wars begin from recorded reasons (diplomacy.js), not by chance */
    for (const R of reasoned ? [] : P.realms || []) {
      if ((R.conc || 0) < 0.35 || (P.wars || []).some(w => !w.ended && (w.ar === R.id || w.br === R.id))) continue;
      const seat = S.find(s => s.id === R.seat),
        sp = seat && H.byId.get(seat.sp);
      if (!seat || !sp || !sp.skills.language) continue;
      const mine = S.filter(s => s.realm === R.id),
        ours = mine.reduce((t, s) => t + H.might(s, sp), 0);
      let pick = null,
        pv = 0;
      for (const Y of S) {
        if (Y.realm === R.id || !near(P, seat.k, Y.k, 14)) continue;
        const sy = H.byId.get(Y.sp);
        if (!sy) continue;
        const theirs = Y.realm ? S.filter(s => s.realm === Y.realm).reduce((t, s) => t + H.might(s, H.byId.get(s.sp) || sy), 0) : H.might(Y, sy);
        const v = ours / Math.max(1, theirs) / (1 + 0.5 * H.wallLevel(Y));
        if (v > pv) {
          pv = v;
          pick = Y;
        }
      }
      if (!pick || pv < 1.5) continue;
      const sy = H.byId.get(pick.sp),
        L = Pz().leaderOf(P, seat),
        grudge = L && L.grudge && L.grudge.sp === sy.id ? 3 : 1,
        tilt = clamp(1 + Pz().warPress(P, seat, sp, pick, sy, 0.5), 0.6, 1.5);
      if (P.rand() < 0.006 * clamp(pv / 2, 0.5, 2) * (0.5 + H.boldOf(sp)) * tilt * grudge) {
        H.warNote(seat, pick, sp, sy, 0, 0);
        H.rev(R, `${L ? L.nm + ' led the ' + R.name : 'The ' + R.name + ' went'} to war against ${pick.name}${grudge > 1 ? ', settling an old grudge' : ', seeing it weak'}`);
        P.warsOfConquest = (P.warsOfConquest || 0) + 1;
      }
    }
    /* the share of its people a realm can send to war: a twentieth of a state of farmers; a small realm sends nearly every grown man, up to a
       sixth (build 69: towns are as big as their food since build 65, and most realms are small) */
    const frac = pop => (reasoned ? clamp(0.15 - pop / 40000, 0.05, 0.15) : 0.05);
    /* raise hosts */
    for (const w of P.wars || []) {
      if (w.ended) continue;
      for (const rid of [w.ar, w.br]) {
        if (!rid) continue;
        const R = (P.realms || []).find(r => r.id === rid);
        if (!R || hs.some(h => h.realm === R.id) || (R.army || 0) < 0.25) continue;
        const seat = S.find(s => s.id === R.seat),
          sp = seat && H.byId.get(seat.sp);
        if (!seat || !sp) continue;
        const foes = enemyTowns(P, S, w, R);
        if (!foes.length) continue;
        const L = Pz().leaderOf(P, seat),
          bold = clamp(0.6 + (L ? L.bold : H.boldOf(sp)), 0.6, 1.6);
        if (P.rand() > 0.3 * bold) continue;
        /* the target: the most tempting enemy town within reach, its stores against its defence and the road to it */
        let best = null,
          bv = 0,
          bestPath = null;
        const mem0 = S.filter(s => s.realm === R.id).reduce((t, s) => t + (s.size || 0), 0);
        for (const Y of foes) {
          if (!near(P, seat.k, Y.k, RANGE) || (Y.size || 0) < (reasoned ? 60 : 300)) continue; /* build 69: towns are as big as their food (build 65), so a war takes smaller places too */ /* a camp is for raiders, not a host */
          const sy = H.byId.get(Y.sp);
          if (!sy) continue;
          const path = road(P, seat.k, Y.k, sp.land !== false, seaReach(sp));
          if (!path || path.length < 2) continue;
          /* worth taking (its people and stores) times the odds of taking it, against the length of the road */
          const est = mem0 * frac(mem0) * (0.6 + 0.8 * (R.army || 0)),
            odds = stormOdds(est * perMan(H, seat, sp), Math.max(20, (Y.size || 0) * 0.15) * (H.defence(Y, sy) / ((Y.size || 0) + 10))),
            v = ((Y.size || 0) + 200) * (0.5 + Math.min(1.5, Y.food || 0)) * (0.2 + odds) / Math.sqrt(path.length);
          if (v > bv) {
            bv = v;
            best = Y;
            bestPath = path;
          }
        }
        if (!best) continue;
        const mem = S.filter(s => s.realm === R.id),
          men = Math.round(mem0 * frac(mem0) * (0.6 + 0.8 * (R.army || 0)));
        if (men < (reasoned ? 40 : 200)) continue;
        const h = {
          id: (P.hostSeq = (P.hostSeq || 0) + 1),
          realm: R.id,
          rname: R.name,
          sp: sp.id,
          spName: sp.name,
          war: w.id,
          wname: w.name,
          seat: seat.id,
          seatName: seat.name,
          target: best.id,
          targetName: best.name,
          path: bestPath,
          at: 0,
          k: seat.k,
          men,
          start: men,
          supply: CARRY * (sp.skills.wheel || sp.skills.currents ? 2 : 1),
          state: 'march',
          year: P.year,
          months: 0,
          leader: L ? L.id : 0,
          leaderName: L ? `${L.nm} of the house of ${L.house || sp.name}` : '',
          log: [],
          dead: 0,
          eng: engines(sp) ? engines(sp).name : ''
        };
        say(h, P, `Raised, ${fmt(men)} strong, against ${best.name}${h.leaderName ? ', led by ' + h.leaderName : ''}`);
        H.rev(R, `A host of ${fmt(men)} marched against ${best.name}${h.leaderName ? ' under ' + h.leaderName : ''}`);
        hs.push(h);
      }
    }
    /* march, forage, fight, besiege */
    for (const h of hs.slice()) {
      if (!hs.includes(h)) continue;
      const R = (P.realms || []).find(r => r.id === h.realm),
        sp = H.byId.get(h.sp),
        home = homeOf(P, h),
        w = (P.wars || []).find(x => x.id === h.war);
      if (!R || !sp || !home) {
        disband(P, S, h, H, 'broke up: there was no home to go back to');
        continue;
      }
      if (h.state !== 'home' && (!w || w.ended)) goHome(P, h, sp, 'the war was over');
      const tgt = S.find(s => s.id === h.target);
      if (h.state === 'march' && !tgt) goHome(P, h, sp, `${h.targetName} was gone`);
      /* the year's upkeep comes out of the treasury; when it runs dry the men go short */
      const cost = h.men * 0.0015;
      if (R.purse >= cost) {
        R.purse -= cost;
        R.spent = R.spent || {};
        R.spent.army = (R.spent.army || 0) + cost;
        Wk().pay(home, cost); /* the soldiers' pay goes home to their households */
      } else h.supply -= 10;
      if (h.state === 'siege') siege(P, S, h, R, sp, tgt, H);
      else march(P, S, h, R, sp, H);
      if (hs.includes(h) && h.men < Math.max(60, 0.25 * h.start) && h.state !== 'home') { if (H.held) { const Yt = S.find(x => x.id === h.target); if (Yt) H.held(homeOf(P, h), Yt); } goHome(P, h, sp, 'too few were left'); } /* build 82: a host that melts away counts for the defenders */
    }
    /* hosts on their way home that reached it are disbanded */
    for (const h of hs.slice()) if (h.state === 'home' && h.at >= h.path.length - 1) disband(P, S, h, H, h.endWhy || 'came home');
  }
  /** The raid model's odds of an attack of strength A against a defence D (walls already in D). */
  const stormOdds = (A, D) => 1 / (1 + Math.pow(D / Math.max(1e-9, A), EXP));
  /** How much a wall of level wl multiplies the defence, after siege engines (cut) and months of wear (wallK, 1 down to 0). */
  const wallFactor = (wl, cut, wallK) => 1 + 1.2 * wl * (1 - (cut || 0)) * (wallK === undefined ? 1 : wallK);
  function say(h, P, text) {
    h.log.unshift({ year: P.year, text });
    if (h.log.length > 12) h.log.length = 12;
  }
  /** A season's march: tile by tile, eating as it goes, until it reaches its target, meets a host, or the season ends. */
  function march(P, S, h, R, sp, H) {
    let steps = 0;
    while (steps < PACE && h.at < h.path.length - 1) {
      const k = h.path[h.at + 1];
      /* a hostile host on the way: a field battle */
      const foe = hostsOf(P).find(o => o !== h && o.state !== 'home' && near(P, o.k, k, 1) && enemies(P, h, o));
      if (foe && h.state !== 'home') {
        field(P, S, h, foe, H);
        if (!hostsOf(P).includes(h) || h.state === 'home') return;
      }
      h.at++;
      h.k = k;
      steps++;
      eat(P, S, h, sp, k, H);
      if (h.atSea && h.state === 'march' && intercept(P, S, h, R, sp, H, k)) return; /* a fleet met off a coast: the ships of the enemy's towns (build 30) */
      if (h.state === 'march' && h.at >= h.path.length - 1) {
        const Y = S.find(s => s.id === h.target);
        if (!Y) return goHome(P, h, sp, `${h.targetName} was gone`);
        const sy = H.byId.get(Y.sp);
        if (H.wallLevel(Y) > 0) {
          h.state = 'siege';
          h.months = 0;
          h.wallK = 1;
          Y.besieged = h.id;
          say(h, P, `Laid siege to ${Y.name}`);
          H.ev(Y, `Besieged by a host of the ${h.rname}, ${fmt(h.men)} strong`);
        } else storm(P, S, h, R, sp, Y, sy, H, 'stormed the open town');
        return;
      }
    }
    if (h.state !== 'home' && h.at < h.path.length - 1) {
      /* the season is over before the road is: winter in the field costs men */
      const lost = Math.round(h.men * 0.08);
      h.men -= lost;
      h.dead += lost;
      say(h, P, `Wintered in the field, ${lost ? fmt(lost) + ' lost to cold and sickness' : 'losing few'}`);
    }
  }
  const enemies = (P, a, b) => {
    const w = (P.wars || []).find(x => x.id === a.war);
    return !!w && !w.ended && b.war === a.war && b.realm !== a.realm;
  };
  /** A tile's worth of marching: what the land and its towns give, what the host carries, and what hunger and the road take. */
  function eat(P, S, h, sp, k, H) {
    if (sp && sp.land !== false && P.elev[k] <= 0) {
      /* at sea: the ships carry the host and its stores; nothing to forage, and some ships are lost (boats.js) */
      const T = sp.boat ? Bt().traits(sp.boat) : { loss: 0.05 };
      if (!h.atSea) {
        h.ships = shipsFor(sp, h.men);
        say(h, P, `Took ship in ${h.ships ? fmt(h.ships) + ' ' : ''}${sp.boat ? Bt().many(Bt().name(sp.boat)) : 'boats'}`);
      }
      h.atSea = true;
      h.supply -= DAYS_PER_TILE * 0.5;
      const lost = Math.round(h.men * (0.004 + T.loss));
      if (h.ships && lost > 0) h.ships = Math.max(1, Math.round(h.ships * (1 - lost / Math.max(1, h.men))));
      h.men -= lost;
      h.dead += lost;
      h.drowned = (h.drowned || 0) + lost;
      h.hungry = h.supply < 0;
      return;
    }
    if (h.atSea) {
      say(h, P, `Landed${h.drowned ? ', ' + fmt(h.drowned) + ' lost at sea' : ''}`);
      h.atSea = false;
      h.ships = 0;
    }
    const cap = forage(P, k, S),
      got = Math.min(1, cap / Math.max(1, h.men));
    h.supply += DAYS_PER_TILE * got - DAYS_PER_TILE;
    h.supply = Math.min(h.supply, CARRY * 2);
    /* the towns beside the road are stripped: their own and the enemy's */
    for (const st of S)
      if (near(P, st.k, k, 1) && (st.food || 0) > 0) {
        const take = Math.min(st.food, (0.25 * Math.min(h.men, cap)) / Math.max(200, st.size || 0));
        st.food -= take;
        st.foraged = P.year;
        if (st.realm !== h.realm && take > 0.02) H.ev(st, `Stripped of food by a passing host of the ${h.rname}`);
      }
    let loss = 0.008; /* stragglers, sickness, desertion on the road */
    if (h.supply < 0) {
      loss += 0.06 * Math.min(2, -h.supply / DAYS_PER_TILE); /* hunger: men sicken, fall out and slip away */
      h.supply = Math.max(h.supply, -2 * DAYS_PER_TILE);
    }
    const lost = Math.round(h.men * loss);
    h.men -= lost;
    h.dead += lost;
    h.hungry = h.supply < 0;
  }
  /* ---- fleets and sea fights (build 30) ---- */
  const seaOn = () => !Bt().OFF.all && !Bt().OFF.war;
  /** Is a host on the water? A land people's host is once it has taken ship; a sea people's whenever its tile is sea. */
  const wet = (P, h) => !!h.atSea || P.elev[h.k] <= 0;
  /** How many ships a host fills: its men over what one carries (a ship of a design carries about a tenth of its length squared, boats.js). */
  const shipsFor = (sp, men) => (sp && sp.boat ? Math.max(1, Math.ceil(men / Math.max(8, Bt().traits(sp.boat).carry))) : 0);
  /** What a fight leaves in a people's memory and in its shipbuilders' wants (boats.js stakes): a lost fleet is grief at sea, a won one pride. */
  function seaAfter(P, sp, won, where, men, H) {
    if (!sp) return;
    Bt().stakes(P, sp, won);
    if (won) Mem().remember(P, sp, 'victory', `the sea battle off ${where}`, 0.35);
    else Mem().remember(P, sp, 'sea', `the fleet lost off ${where}${men > 0 ? ', ' + fmt(men) + ' drowned or killed' : ''}`, Math.min(1.2, 0.4 + men / 8000));
  }
  /** A fleet meets the ships of a coastal town of the enemy: the town's people turn out in what boats they have. Once a season per town; chances
   *  rise with the size of the town (a harbour of thousands has ships to send, a fishing camp none). */
  function intercept(P, S, h, R, sp, H, k) {
    if (!seaOn() || sp.land === false || !h.atSea) return false;
    const w = (P.wars || []).find(x => x.id === h.war),
      home = homeOf(P, h);
    if (!w || w.ended || !home) return false;
    if (h.metYr !== P.year) {
      h.metYr = P.year;
      h.met = [];
    }
    for (const Y of enemyTowns(P, S, w, R)) {
      if (h.met.includes(Y.id) || (Y.size || 0) < 200 || !near(P, Y.k, k, 3) || !Bt().coast(P, Y.k)) continue;
      const sy = H.byId.get(Y.sp);
      if (!sy || (sy.land !== false && !sy.boat)) continue;
      h.met.push(Y.id);
      if (P.rand() > 0.35 * Math.min(1.5, (Y.size || 0) / 2000)) continue;
      const md = Math.max(30, Math.round((Y.size || 0) * 0.15)), /* a harbour musters about a seventh of its people in what boats it has */
        A = h.men * perMan(H, home, sp) * (h.hungry ? 0.7 : 1) * lead(P, h) * Bt().edgeRatio(sp, sy),
        D = md * perMan(H, Y, sy) * 1.15, /* the defenders fight off their own coast, with it to fall back on */
        won = P.rand() < stormOdds(A, D),
        lw = Math.round(h.men * (0.06 + 0.06 * P.rand())),
        ll = Math.round(h.men * (0.35 + 0.2 * P.rand())),
        lossH = won ? lw : ll,
        shipsBefore = h.ships || 0;
      h.men -= lossH;
      h.dead += lossH;
      h.drowned = (h.drowned || 0) + (won ? 0 : Math.round(ll * 0.5));
      if (h.ships) h.ships = Math.max(1, Math.round(h.ships * (1 - lossH / Math.max(1, h.men + lossH))));
      h.seaWon = (h.seaWon || 0) + (won ? 1 : 0);
      h.seaLost = (h.seaLost || 0) + (won ? 0 : 1);
      const dl = won ? Math.round(md * (0.35 + 0.2 * P.rand())) : Math.round(md * (0.06 + 0.06 * P.rand()));
      if (dl > 0) H.thin(Y, Math.min(0.05, dl / Math.max(200, Y.size || 0)));
      const eaS = Bt().edge(sp).toFixed(1),
        edS = Bt().edge(sy).toFixed(1);
      say(h, P, `${won ? 'Broke through' : 'Was beaten by'} the ships of ${Y.name} at sea (${fmt(lossH)} lost${shipsBefore ? ', ' + Math.max(0, shipsBefore - (h.ships || 0)) + ' ships' : ''}; strength ${eaS} against ${edS})`);
      H.ev(Y, won ? `Its ships were beaten at sea by a fleet of the ${h.rname}` : `Its ships drove off a fleet of the ${h.rname}, ${fmt(lossH)} lost`);
      const RY = (P.realms || []).find(r => r.id === Y.realm);
      if (RY) H.rev(RY, `A sea battle off ${Y.name}: the ${h.rname}'s fleet ${won ? 'broke through' : 'was beaten'}`);
      logFight(P, home, Y, sp, sy, won ? 1 : 0, 'sea', h.men + lossH, md, `Sea battle off ${Y.name}`);
      H.warNote(home, Y, sp, sy, 1, won ? 1 : 0);
      seaAfter(P, sp, won, Y.name, won ? 0 : lossH, H);
      seaAfter(P, sy, !won, Y.name, won ? dl : 0, H);
      fell(P, h, won ? 0.02 : 0.1, H);
      if (!won) {
        goHome(P, h, sp, `beaten at sea off ${Y.name}`);
        return true;
      }
    }
    return false;
  }
  /** A field battle between two hosts: the raid model's odds, the loser loses far more and turns for home. Two hosts both on the water fight a sea
   *  battle, where the ships count (boats.js edge); a host on the water against one on the shore is an opposed landing, and the shore holds the advantage. */
  function field(P, S, a, b, H) {
    const A = homeOf(P, a),
      B = homeOf(P, b),
      sa = H.byId.get(a.sp),
      sb = H.byId.get(b.sp);
    if (!A || !B || !sa || !sb) return;
    const wa = wet(P, a),
      wb = wet(P, b),
      naval = wa && wb && seaOn(),
      landing = seaOn() && wa !== wb, /* one on the water, one on land */
      er = naval ? Bt().edgeRatio(sa, sb) : 1,
      ma = a.men * perMan(H, A, sa) * (a.hungry ? 0.7 : 1) * lead(P, a) * (naval ? er : 1) * (landing && wa ? 0.8 : 1),
      mb = b.men * perMan(H, B, sb) * (b.hungry ? 0.7 : 1) * lead(P, b) * (landing && wb ? 0.8 : 1),
      pa = 1 / (1 + Math.pow(mb / Math.max(1e-9, ma), EXP)),
      aWon = P.rand() < pa,
      [win, lose] = aWon ? [a, b] : [b, a];
    const lw = Math.round(win.men * (naval ? 0.06 + 0.06 * P.rand() : 0.04 + 0.04 * P.rand())),
      ll = Math.round(lose.men * (naval ? 0.35 + 0.2 * P.rand() : 0.25 + 0.15 * P.rand())); /* ships that go down take their crews with them */
    win.men -= lw;
    lose.men -= ll;
    win.dead += lw;
    lose.dead += ll;
    for (const x of naval ? [win, lose] : []) {
      x.ships = x.ships ? Math.max(1, Math.round(x.ships * (1 - (x === win ? lw : ll) / Math.max(1, x.men + (x === win ? lw : ll))))) : 0;
      x.seaWon = (x.seaWon || 0) + (x === win ? 1 : 0);
      x.seaLost = (x.seaLost || 0) + (x === win ? 0 : 1);
    }
    const where = nearestName(P, S, a.k),
      noun = naval ? 'sea battle' : 'battle';
    for (const [x, o, won] of [[a, b, aWon], [b, a, !aWon]]) say(x, P, `${won ? 'Won' : 'Lost'} a ${noun} near ${where} against the ${naval ? 'fleet' : 'host'} of the ${o.rname} (${fmt(won ? lw : ll)} fell${naval ? '; ships ' + Bt().edge(H.byId.get(x.sp)).toFixed(1) + ' against ' + Bt().edge(H.byId.get(o.sp)).toFixed(1) : ''})`);
    const RA = (P.realms || []).find(r => r.id === a.realm),
      RB = (P.realms || []).find(r => r.id === b.realm);
    if (RA) H.rev(RA, `${naval ? 'Sea battle' : 'Battle'} near ${where}: the ${naval ? 'fleet' : 'host'} ${aWon ? 'won' : 'lost'} against the ${b.rname}`);
    if (RB) H.rev(RB, `${naval ? 'Sea battle' : 'Battle'} near ${where}: the ${naval ? 'fleet' : 'host'} ${aWon ? 'lost' : 'won'} against the ${a.rname}`);
    fell(P, win, 0.03, H);
    fell(P, lose, 0.12, H);
    logFight(P, A, B, sa, sb, aWon ? 1 : 0, naval ? 'sea' : 'field', a.men + (aWon ? lw : ll), b.men + (aWon ? ll : lw), `${naval ? 'Sea battle' : 'Battle'} near ${where}`);
    H.warNote(A, B, sa, sb, 1, aWon ? 1 : 0);
    if (H.battle) H.battle(A, B, aWon, naval ? 'sea' : 'field'); /* build 82: a battle won counts for more than a raid when the war is weighed */
    if (naval) {
      seaAfter(P, H.byId.get(win.sp), true, where, 0, H);
      seaAfter(P, H.byId.get(lose.sp), false, where, ll, H);
    }
    goHome(P, lose, H.byId.get(lose.sp), naval ? 'beaten at sea' : 'beaten in the field');
    (win.wins = win.wins || []).push(where);
  }
  const lead = (P, h) => {
    if (!h.leader) return 1;
    const sp = P.animals.find(a => a.id === h.sp),
      L = sp && Pz().castOf(sp).find(p => p.id === h.leader);
    return L ? clamp(0.9 + 0.25 * L.standing + 0.15 * (L.bold - 0.5), 0.8, 1.25) : 1;
  };
  /** The leader may fall in a fight. */
  function fell(P, h, chance, H) {
    if (!h.leader || P.rand() > chance) return;
    const sp = P.animals.find(a => a.id === h.sp),
      L = sp && Pz().castOf(sp).find(p => p.id === h.leader);
    if (!L) return;
    say(h, P, `${L.nm} fell`);
    Pz().fellInBattle(P, sp, L, { rev: H.rev, ev: H.ev, byId: H.byId });
    h.leader = 0;
    h.leaderFell = L.nm;
  }
  function nearestName(P, S, k) {
    let best = null,
      bd = 1e9;
    for (const st of S) {
      const W = P.W,
        di = Math.abs((st.k % W) - (k % W)),
        d = Math.hypot(Math.min(di, W - di), ((st.k / W) | 0) - ((k / W) | 0));
      if (d < bd) {
        bd = d;
        best = st;
      }
    }
    return best ? best.name : 'the frontier';
  }
  /** A storm: the host against the town's fighting men behind what is left of its walls. */
  function storm(P, S, h, R, sp, Y, sy, H, how) {
    const home = homeOf(P, h),
      wl = H.wallLevel(Y),
      e = engines(sp),
      wallK = wallFactor(wl, e ? e.cut : 0, h.wallK),
      dPer = (H.defence(Y, sy) / ((Y.size || 0) + 10) / (1 + 1.2 * wl)) * wallK * (Y.food < 0 ? 0.7 : 1),
      garrison = Math.max(20, (Y.size || 0) * 0.15),
      A = h.men * perMan(H, home, sp) * (h.hungry ? 0.7 : 1) * lead(P, h),
      D = garrison * dPer,
      pw = stormOdds(A, D),
      won = P.rand() < pw;
    const lost = Math.round(h.men * (won ? 0.05 + 0.05 * P.rand() : 0.1 + 0.08 * P.rand()));
    h.men -= lost;
    h.dead += lost;
    logFight(P, home, Y, sp, sy, won ? 1 : 0, 'storm', h.men + lost, Math.round(garrison), `Storm of ${Y.name}`);
    H.warNote(home, Y, sp, sy, 1, won ? 1 : 0);
    fell(P, h, won ? 0.03 : 0.08, H);
    if (!won) {
      say(h, P, `A storm of ${Y.name} failed (${fmt(lost)} fell)`);
      H.ev(Y, `Threw back a storm by the host of the ${h.rname}`);
      if (h.state !== 'siege') {
        if (wl > 0) {
          h.state = 'siege';
          h.months = 0;
          h.wallK = 1;
          Y.besieged = h.id;
        } else { if (H.held) H.held(homeOf(P, h), Y); goHome(P, h, sp, `thrown back from ${Y.name}`); } /* build 82: a storm thrown back counts for the defenders */
      }
      return false;
    }
    say(h, P, `${how[0].toUpperCase() + how.slice(1)}: took ${Y.name} (${fmt(lost)} fell)`);
    const kin = Y.sp === h.sp,
      sack = !kin && wl > 0 && P.rand() < 0.35; /* a town taken by storm was the soldiers' by custom */
    Y.besieged = 0;
    H.conquer(home, Y, sp, sy, kin, sack ? 'sack' : 'take', `stormed by the host of the ${h.rname}`);
    (h.took = h.took || []).push(Y.name);
    h.supply = CARRY * 2; /* the town's stores feed the host home */
    goHome(P, h, sp, `took ${Y.name}`);
    return true;
  }
  /** A month at a time: stores eaten inside, men lost outside, walls worn, a storm now and then, until hunger, a storm, or the host gives up. */
  function siege(P, S, h, R, sp, Y, H) {
    if (!Y) return goHome(P, h, sp, `${h.targetName} was gone`);
    const sy = H.byId.get(Y.sp),
      e = engines(sp),
      L = h.leader ? Pz().castOf(sp).find(p => p.id === h.leader) : null,
      press = Pz().stormPress(P, L);
    Y.besieged = h.id;
    Y.lastSiege = P.year;
    for (let m = 0; m < 12; m++) {
      h.months++;
      /* inside: the stores go, faster with the countryside crowded in; once gone, hunger kills and the town may yield */
      Y.food = (Y.food || 0) - (1.3 / 12) / Math.max(0.5, H.storeCap(Y, sy) / 1.5);
      if (Y.food < 0) {
        Y.short = Math.max(Y.short || 0, 0.3);
        const f = 0.03;
        Y.vigor *= 1 - f;
        H.thin(Y, f);
        Y.siegeDead = (Y.siegeDead || 0) + f * (Y.size || 0);
        if (P.rand() < 0.3) {
          say(h, P, `${Y.name} yielded, starved, after ${h.months} months`);
          H.ev(Y, `Yielded to the host of the ${h.rname} after ${h.months} months, starving`);
          H.warNote(homeOf(P, h), Y, sp, sy, 0, 0);
          Y.besieged = 0;
          H.conquer(homeOf(P, h), Y, sp, sy, Y.sp === h.sp, 'take', `starved into yielding to the ${h.rname}`);
          (h.took = h.took || []).push(Y.name);
          h.supply = Math.max(h.supply, CARRY); /* what little was left inside, and the fields around it now theirs to gather */
          return goHome(P, h, sp, `took ${Y.name}`);
        }
      }
      /* outside: the camp; sickness in the town or the camp makes it worse */
      const sick = Dz().load ? Dz().load(Y) : 0;
      let loss = 0.009 + 0.03 * Math.min(1, sick * 4) + (h.supply < 0 ? 0.025 : 0);
      h.supply += 30 * Math.min(1, forage(P, h.k, S, h.target) / Math.max(1, h.men) * Math.pow(0.85, h.months)) - 30; /* the countryside around is eaten bare as the months go on */
      h.supply = clamp(h.supply, -2 * DAYS_PER_TILE, CARRY * 2);
      h.hungry = h.supply < 0;
      const lost = Math.round(h.men * loss);
      h.men -= lost;
      h.dead += lost;
      /* the walls are worn down by engines, and faster by cannon */
      if (e) h.wallK = (h.wallK === undefined ? 1 : h.wallK) * e.wear;
      /* a storm: likelier with a bold leader, worn walls, or a hungry camp */
      const pStorm = clamp(0.05 * press * (e ? 1.5 : 1) * (h.hungry ? 1.6 : 1) * (1 + 0.5 * (1 - (h.wallK || 1))), 0, 0.5);
      if (P.rand() < pStorm) {
        if (storm(P, S, h, R, sp, Y, sy, H, `stormed after ${h.months} months`)) return;
        if (!hostsOf(P).includes(h) || h.state === 'home') return;
      }
      if (h.men < Math.max(60, 0.45 * h.start) || h.months > 24) {
        Y.besieged = 0;
        say(h, P, `Gave up the siege of ${Y.name} after ${h.months} months`);
        H.ev(Y, `The host of the ${h.rname} gave up its siege after ${h.months} months`);
        if (H.held) H.held(homeOf(P, h), Y); /* build 82: a siege held off counts for the defenders */
        return goHome(P, h, sp, `gave up the siege of ${Y.name}`);
      }
      /* a relieving host of the town's realm on its way comes to break the siege */
      const relief = hostsOf(P).find(o => o !== h && o.state !== 'home' && enemies(P, h, o) && near(P, o.k, h.k, 2));
      if (relief) {
        field(P, S, relief, h, H);
        if (!hostsOf(P).includes(h) || h.state === 'home') {
          Y.besieged = 0;
          return;
        }
      }
    }
    /* each year of siege the camp and the town trade sickness */
    Dz().contact(P, homeOf(P, h), Y, 2);
    say(h, P, `Still before ${Y.name}: ${fmt(h.men)} left${e ? ', the walls wearing under its ' + e.name : ''}`);
  }
  function goHome(P, h, sp, why) {
    if (h.state === 'home') return;
    h.state = 'home';
    h.endWhy = why;
    const home = homeOf(P, h);
    const back = home ? road(P, h.k, home.k, sp ? sp.land !== false : true, seaReach(sp)) : null;
    h.path = back && back.length ? back : [h.k];
    h.at = 0;
    if (home && !(back && back.length) && h.k !== home.k) { /* build 103: no road home within reach: the host does not walk through walls; it scatters, and half are lost on the way */
      const lost = Math.round(h.men * 0.5); h.men -= lost; h.dead = (h.dead || 0) + lost; h.scattered = 1; say(h, P, `Cut off from home: ${why}; the host scattered, and about ${fmt(lost)} never came back`); return; }
    say(h, P, `Turned for home: ${why}`);
  }
  /** The host comes home and breaks up: its dead are missed, its people and its veterans remember it. */
  function disband(P, S, h, H, why) {
    const hs = hostsOf(P),
      i = hs.indexOf(h);
    if (i >= 0) hs.splice(i, 1);
    const R = (P.realms || []).find(r => r.id === h.realm),
      sp = P.animals.find(a => a.id === h.sp),
      mem = S.filter(s => s.realm === h.realm);
    const total = mem.reduce((t, s) => t + (s.size || 0), 0),
      dead = h.dead;
    if (total > 0 && dead > 0)
      for (const st of mem) {
        const f = Math.min(0.3, dead / total);
        Wl().plague(P, st, f); /* the households of the dead are missed */
        st.scarce = clamp((st.scarce || 0) + f, 0, 0.8);
      }
    const won = (h.took || []).length > 0 || (h.wins || []).length > 0,
      recalled = !won && h.endWhy === 'the war was over' && !(h.losses || []).length && !h.scattered, /* build 103: a host called home by the peace was not beaten */
      text = `the campaign against ${h.targetName}${h.took && h.took.length ? ', which took ' + h.took.join(' and ') : ''}`;
    if (sp && !recalled) {
      const lossShare = h.start ? dead / h.start : 0;
      if (won) Mem().remember(P, sp, 'victory', text, Math.min(1.2, 0.3 + 0.3 * (h.took || []).length));
      else Mem().remember(P, sp, 'defeat', text, Math.min(1.5, 0.3 + lossShare));
      Pz().campaignEnd(P, sp, h, won, lossShare);
    }
    const outcome = `The host came home from ${text}: ${fmt(h.men)} of ${fmt(h.start)} returned`;
    if (R) H.rev(R, outcome);
    (P.campaigns || (P.campaigns = [])).unshift({
      id: h.id,
      realm: h.realm,
      rname: h.rname,
      spName: h.spName,
      target: h.targetName,
      year: h.year,
      end: P.year,
      geo: P.geoYears || 0,
      start: h.start,
      back: h.men,
      took: h.took || [],
      wins: h.wins || [],
      leader: h.leaderName,
      fell: h.leaderFell || '',
      why: h.endWhy || why,
      months: h.months,
      sea: [h.seaWon || 0, h.seaLost || 0],
      log: h.log.slice(0, 8)
    });
    if (P.campaigns.length > 20) P.campaigns.length = 20;
    for (const st of S) if (st.besieged === h.id) st.besieged = 0;
  }
  function logFight(P, X, Y, sx, sy, won, kind, ma, mb, name) {
    const L = P.fightLog || (P.fightLog = []);
    L.push({ id: (P.fightN = (P.fightN || 0) + 1), year: P.year, geo: P.geoYears || 0, x: X.id, y: Y.id, xn: X.name, yn: Y.name, xp: sx.name, yp: sy.name, times: 1, won, kind, menA: Math.round(ma), menB: Math.round(mb), name });
    if (L.length > 30) L.splice(0, L.length - 30);
  }
  /** What the page shows about the hosts now in the field. */
  function view(P) {
    return hostsOf(P).map(h => ({
      id: h.id,
      k: h.k,
      realm: h.realm,
      sp: h.sp,
      state: h.state,
      men: h.men,
      start: h.start,
      atSea: !!h.atSea,
      ships: h.ships || 0,
      target: h.targetName,
      targetK: (P.settlements.find(s => s.id === h.target) || {}).k,
      ahead: h.path.slice(h.at),
      months: h.months,
      text: hostLine(h),
      log: h.log.slice(0, 5)
    }));
  }
  function hostLine(h) {
    return h.state === 'siege'
      ? `The host of the ${h.rname}, ${fmt(h.men)} strong, besieging ${h.targetName} (${h.months ? 'month ' + h.months : 'just begun'})${h.eng ? ' with ' + h.eng : ''}`
      : h.state === 'home'
        ? `The host of the ${h.rname}, ${fmt(h.men)} left of ${fmt(h.start)}, going home: ${h.endWhy}`
        : h.atSea
          ? `The fleet of the ${h.rname}, ${fmt(h.men)} strong${h.ships ? ' in ' + fmt(h.ships) + ' ships' : ''}, sailing against ${h.targetName}${h.hungry ? ', hungry' : ''}`
          : `The host of the ${h.rname}, ${fmt(h.men)} strong, marching on ${h.targetName}${h.hungry ? ', hungry' : ''}`;
  }
  const api = { OFF, year, road, forage, engines, view, hostLine, disband, stormOdds, wallFactor, PACE, CARRY, RANGE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Campaign = api;
})(typeof window !== 'undefined' ? window : globalThis);
