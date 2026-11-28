/* Spore 2 — disease: sickness that is born in animals, lives or dies by the numbers, travels with people, and changes history.
 * Engine-agnostic, no DOM. Called once a model year from society.js, after food, trade and raids and before households (wealth.js),
 * so that the dead are counted where labour, memory and persons look for them.
 *
 * Where a disease comes from. Each year a settlement has a small chance of a spillover: a germ of some animal living on its tile takes in its
 * people. Herds kept close raise the chance (most temperate crowd diseases came from domestic animals), hunting raises it (many tropical diseases
 * came from wild primates; an animal built like the people is the likeliest source), and warm wet country breeds the insects that carry fevers
 * (Wolfe, Dunavan and Diamond 2007, Nature 447: 279). Nothing is drawn from a list: each new disease gets a genome when it is born.
 *
 * The genome: how catching it is (b0), how long the sick stay sick (per0) and how long before they fall ill (lat), how hard it hits (v, virulence),
 * how long survivors stay immune (immune, in years; 1000 = for life), how it travels (air, touch, water, or biting insects), and its animal host.
 * Virulence trades against spread: a germ that kills fast has less time to pass on, so R0 = b0 (0.3 + √v) per0 (1 − 0.6 v) peaks near v = 0.45.
 * Each crossing to a new place may change the genome a little, and the changes that spread better tend to win: newly jumped diseases start too
 * deadly and too poorly suited to their new host, and drift toward catching more and killing less over the centuries (Anderson and May 1982).
 *
 * Inside a settlement: Susceptible, Exposed, Infected, Recovered (SEIR) in weekly steps, with births feeding in new susceptibles. The town's real
 * numbers decide whether a disease can stay: when the last few infected recover, it is gone. A crowd disease with lasting immunity cannot stay
 * in a small people; it needs a population, counting the places tied to it by trade, of a few hundred thousand (Bartlett 1957: measles fades out
 * in cities below about 250,000 to 300,000; Black 1966). That threshold is not written in: it comes out of the weekly counts.
 * Between settlements it travels as people do: along trade routes (sea routes fastest), with raiders, and with people fleeing famine or the sickness.
 * Peoples who have never met it have no immunity, so a first wave kills far more than later ones (virgin soil).
 *
 * Answers are skills and rules, and each works on some routes only: healers, shunning the sick, quarantine (Ragusa's trentino of 1377, a trading
 * city that could not afford to shut), closing the gates, pest houses, clean water and drains, inoculation (practised in China by the Ming dynasty,
 * long before Jenner's vaccine of 1796), germ theory, vaccines and medicine.
 */
(function (root) {
  'use strict';
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); /* build 61: causes written down when things happen */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false }; /* tests switch disease off to measure what it changes */
  const SUB = 48, /* weekly-ish steps in a year: 12 months of 4 */
    DT = 365 / SUB,
    BIRTH = 0.035, /* births a year, as a share of the people (pre-modern) */
    SPILL = 0.00008, /* a settlement's yearly chance of a spillover before herds, hunting, crowding and climate */
    IMPORT = 0.0009, /* chance a link carries a disease in a month, per infected person at the far end */
    LIFE = 1000,
    SEASON = 0.25; /* how much the seasons raise and lower spread (measles in schools, fevers in the rains: about this much) */
  const Mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const Wl = () => (typeof globalThis.Wealth !== 'undefined' ? globalThis.Wealth : require('./wealth.js'));
  const Lang = () => (typeof globalThis.Language !== 'undefined' ? globalThis.Language : require('./language.js'));
  const ROUTE = {
    air: { word: 'on the breath', sym: ['fire', 'hard', 'wet'], gloss: ['fever', 'cough', 'sweating'] },
    touch: { word: 'by touch', sym: ['skin', 'round', 'hand'], gloss: ['spotted', 'swelling', 'skin'] },
    water: { word: 'in the water', sym: ['water', 'eat', 'ground'], gloss: ['water', 'gut', 'flux'] },
    vector: { word: 'by biting insects', sym: ['night', 'sun', 'grass'], gloss: ['night', 'shaking', 'marsh'] }
  };
  const SKILL_IDS = ['healers', 'sanitation', 'inoculation', 'germs', 'vaccines', 'medicine'];
  function gauss(P) {
    let u = P.rand();
    if (u < 1e-9) u = 1e-9;
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * P.rand());
  }
  /* ---- the genome ---- */
  const cfrOf = d => 0.002 + 0.35 * d.v * d.v * d.v;
  /* where survivors are not immune for life, most cases in a place that has lived with it for years are second and third bouts, which are milder (malaria
     kills children, rarely the adults who have had it many times); where it is new, every case is a first one */
  const boutK = (d, c, sp) => (d.immune >= LIFE || !c ? 1 : 0.2 + 0.8 * Math.exp(-Math.max(c.age || 0, ((sp && sp.dzEnd) || {})[d.id] || 0) / 8));
  const perOf = d => d.per0 * (1 - 0.6 * d.v);
  const betaOf = d => d.b0 * (0.3 + Math.sqrt(d.v));
  const r0Of = d => betaOf(d) * perOf(d);
  /** The genome a little changed; kept if it spreads at least about as well, or now and then by chance. */
  function mutate(P, d) {
    const old = r0Of(d),
      b0 = d.b0,
      v = d.v;
    d.b0 = b0 * Math.exp(0.07 * gauss(P));
    d.v = clamp(v + 0.05 * gauss(P), 0.05, 1);
    if (r0Of(d) > d.rmax) d.b0 *= d.rmax / r0Of(d);
    if (!(r0Of(d) > old || P.rand() < 0.15)) {
      d.b0 = b0;
      d.v = v;
    } else d.gen = (d.gen || 0) + 1;
  }
  /** A new disease is born in an animal and takes in a people. src: 'herd', 'hunt' or 'marsh'. */
  function birth(P, st, sp, host, src) {
    const warm = clamp((P.Tmean[st.k] - 14) / 10, 0, 1.2),
      wet = clamp((P.rain[st.k] || 0) / 900, 0, 1.3);
    let route;
    const r = P.rand();
    if (src === 'marsh') route = 'vector';
    else if (src === 'herd') route = r < 0.5 ? 'air' : r < 0.8 ? 'touch' : 'water';
    else route = r < 0.45 ? 'touch' : r < 0.45 + 0.35 * Math.min(1, warm * wet) && sp.land ? 'vector' : r < 0.85 ? 'air' : 'water';
    if (!sp.land && route === 'vector') route = 'touch'; /* no biting insects under the sea */
    const per0 = { air: 5 + 7 * P.rand(), touch: 8 + 12 * P.rand(), water: 3 + 5 * P.rand(), vector: 10 + 20 * P.rand() }[route],
      lat = 3 + 9 * P.rand(),
      v = 0.25 + 0.65 * Math.pow(P.rand(), 1.5),
      immune = route === 'air' || route === 'touch' ? (P.rand() < 0.7 ? LIFE : 2 + 10 * P.rand()) : route === 'water' ? 1 + 3 * P.rand() : 1 + 5 * P.rand(),
      R0 = Math.exp(Math.log(1.1) + 0.5 * gauss(P)),
      d = {
        id: (P.dzSeq = (P.dzSeq || 0) + 1),
        born: P.year,
        geo: P.geoYears || 0,
        route,
        per0,
        lat,
        v,
        immune,
        b0: 0,
        rmax: 2.5 + 10 * P.rand(),
        host: host ? host.id : 0,
        hostName: host ? host.name : '',
        src,
        from: sp.id,
        fromName: sp.name,
        firstAt: st.name,
        name: '',
        gloss: '',
        dead: 0,
        peoples: [sp.id],
        gen: 0,
        peak: 0
      };
    d.b0 = R0 / ((0.3 + Math.sqrt(v)) * per0 * (1 - 0.6 * v));
    if (r0Of(d) > d.rmax) d.b0 *= d.rmax / r0Of(d);
    nameIt(P, d, sp);
    (P.diseases || (P.diseases = [])).push(d);
    { const Lg = Ledger_(); Lg.add(P, 'plague', { text: `A new sickness broke out at ${st.name}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name,
      c: [host ? Lg.W(`it passed to people from the ${host.name}`) : null, src === 'herd' ? Lg.W('herds were kept close') : src === 'marsh' ? Lg.W('warm, wet marsh near the town') : null, Lg.F('warm', P.Tmean[st.k], 'mean temperature there', ' °C'), Lg.F('rain', P.rain[st.k] || 0, 'rain there', ' mm'), Lg.W(`it spreads by ${route === 'vector' ? 'biting insects' : route}`)], d: { dz: d.id } }); }
    seed(P, st, d, 3);
    return d;
  }
  /** Named in the tongue of the people it first struck: the word for its sign, and the word for the dead. */
  function nameIt(P, d, sp) {
    const L = sp && sp.lang,
      R = ROUTE[d.route];
    const taken = new Set((P.diseases || []).map(x => x.name));
    let w = '',
      i = 0;
    for (; i < R.sym.length; i++) {
      w = L && L.lex ? ((L.lex[R.sym[i]] || '').slice(0, 4) + (L.lex.dead || '').slice(0, 4)).replace(/(.)\1+/g, '$1') : '';
      if (w.length < 3) w = ['kav', 'mor', 'sel', 'tum', 'ras'][(d.id + i) % 5] + ['en', 'ok', 'ash', 'il'][(d.id >> 2) % 4];
      w = w[0].toUpperCase() + w.slice(1);
      if (!taken.has(w)) break;
    }
    if (taken.has(w)) w += ['a', 'en', 'ik', 'or'][d.id % 4];
    d.name = w;
    d.gloss = R.gloss[Math.min(i, R.gloss.length - 1)] + '-death';
  }
  const dzOf = st => st.dz || (st.dz = {});
  /** A few people carry a disease into a place. */
  function seed(P, st, d, n) {
    const N = Math.max(20, st.size || 0),
      c = dzOf(st)[d.id] || (dzOf(st)[d.id] = { S: 1, E: 0, I: 0, R: 0, yr: 0, cum: 0 });
    const x = Math.min(c.S, (n || 3) / N);
    c.S -= x;
    c.E += x;
    if (!d.peoples.includes(st.sp)) d.peoples.push(st.sp);
  }
  /* ---- what a people knows and has decided ---- */
  const skQ = (sp, id) => (sp && sp.skills && sp.skills[id] ? sp.skills[id].q || 1 : 0);
  const normS = (sp, id) => {
    const n = (sp && sp.norms || []).find(x => x.id === id);
    return n ? n.strength * (n.written ? 1.25 : 1) : 0;
  };
  const healthLvl = st => (st.works && st.works.health) || 0;
  /** How catching a disease is in one place: its route met by the country, the crowding, and the people's answers. */
  function betaHere(P, d, st, sp) {
    const crowd = clamp((st.size || 0) / 20000, 0, 1),
      clean = skQ(sp, 'sanitation');
    let e = 1;
    if (d.route === 'vector') {
      if (!sp.land) return 0;
      const warm = clamp((P.Tmean[st.k] - 14) / 10, 0, 1.2),
        wet = clamp((P.rain[st.k] || 0) / 900, 0.1, 1.3);
      e = warm * wet * (1 - 0.3 * clean);
    } else if (d.route === 'water') e = (0.5 + 0.6 * crowd) * (1 - 0.7 * clean) * (healthLvl(st) >= 2 ? 0.5 : 1);
    else if (d.route === 'air') e = (0.8 + 0.4 * crowd + (P.Tmean[st.k] < 5 ? 0.15 : 0)) * (1 - 0.2 * normS(sp, 'shun')) * (healthLvl(st) >= 1 ? 0.85 : 1);
    else e = (0.8 + 0.3 * crowd) * (1 - 0.25 * normS(sp, 'shun')) * (healthLvl(st) >= 1 ? 0.85 : 1);
    return betaOf(d) * e * (1 - 0.15 * skQ(sp, 'germs'));
  }
  /** How deadly it is in one place: hunger makes it worse; healers, medicine and a hospital make it less. */
  function cfrHere(P, d, st, sp, c) {
    const healer = (sp.persons || []).some(p => p.role === 'healer' && p.alive !== false && p.inspired) ? 0.05 : 0;
    return Math.min(
      0.9,
      cfrOf(d) *
        boutK(d, c, sp) *
        (1 + 0.6 * clamp((st.short || 0) / 0.3, 0, 1)) *
        (1 - 0.15 * skQ(sp, 'healers') - healer) *
        (1 - 0.1 * skQ(sp, 'germs')) *
        (1 - 0.65 * skQ(sp, 'medicine')) *
        (healthLvl(st) >= 3 ? 0.8 : 1)
    );
  }
  /** The share of each year's children made immune: inoculation for lasting-immunity diseases a people lives with, vaccines for any. */
  function guard(P, d, sp) {
    const life = d.immune >= LIFE,
      vac = skQ(sp, 'vaccines'),
      ino = life && (d.route === 'air' || d.route === 'touch') && (sp.dzEnd || {})[d.id] >= 1 ? skQ(sp, 'inoculation') : 0;
    return clamp(Math.max(0.5 * ino, (life ? 0.9 : 0.4) * vac), 0, 0.95);
  }
  /* ---- links: how people move between places this year ---- */
  function links(P, S, byId) {
    const W = P.W,
      L = [],
      kOf = new Map(S.map(s => [s.k, s])),
      seen = new Set();
    const dist = (a, b) => {
      const di = Math.abs((a.k % W) - (b.k % W));
      return Math.hypot(Math.min(di, W - di), ((a.k / W) | 0) - ((b.k / W) | 0));
    };
    for (const rt of P.routes || []) {
      const A = kOf.get(rt.a),
        B = kOf.get(rt.b);
      if (!A || !B) continue;
      const sp = byId.get(A.sp);
      seen.add(A.id + ':' + B.id);
      L.push({ a: A, b: B, w: sp && (sp.skills.currents || sp.land === false) ? 1.5 : 1, kind: 'trade' });
    }
    for (let i = 0; i < S.length; i++)
      for (let j = i + 1; j < S.length; j++) {
        const A = S[i],
          B = S[j];
        if (seen.has(A.id + ':' + B.id) || seen.has(B.id + ':' + A.id)) continue;
        const d = dist(A, B);
        if (A.sp === B.sp) {
          if (d <= 12) L.push({ a: A, b: B, w: 0.15, kind: 'foot' });
        } else if (d <= 14) {
          const sa = byId.get(A.sp),
            sb = byId.get(B.sp);
          if (!sa || !sb) continue;
          const und = (sa.under && sa.under[sb.id]) || 0,
            drive = Math.max(normS(sa, 'drive'), normS(sb, 'drive'));
          L.push({ a: A, b: B, w: 0.25 * (und >= 0.25 ? 1.6 : 0.6) * (1 - 0.5 * drive), kind: 'strangers' });
        }
      }
    for (const m of P._dzMoves || []) {
      const A = S.find(s => s.id === m.a),
        B = S.find(s => s.id === m.b);
      if (A && B) L.push({ a: A, b: B, w: 2 * Math.min(3, m.n || 1), kind: 'raid' });
    }
    P._dzMoves = [];
    return L;
  }
  /** How open a place is to a disease arriving from another: quarantine, closed gates. */
  function gate(st, from, sp) {
    const q = normS(sp, 'quarantine'),
      strange = from.sp !== st.sp;
    return (1 - (strange ? 0.9 : 0.8) * clamp(q, 0, 1)) * (1 - 0.9 * (st.dzShut || 0)); /* held apart for a month, most who carry it fall sick outside: quarantine cuts arrivals, never to nothing (Ragusa was struck again in 1391 and 1397) */
  }
  /* ---- one year ---- */
  /** H: { byId, thin(st, frac), ev(st, text), rev(R, text) }. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    const byId = H.byId,
      D = P.diseases || (P.diseases = []);
    for (const st of S) {
      st.dzDeadYr = 0;
      st.dzShutWas = st.dzShut || 0;
      st.dzShut = 0;
      if (st.dz) for (const id in st.dz) st.dz[id].yr = 0;
    }
    if (!S.length) return;
    if (P.dzCarry) P.dzCarry = P.dzCarry.filter(c => P.year - c.year < 3); /* the map shows the last few years' journeys */
    const Lk = links(P, S, byId),
      span = Math.min(yrs, 30);
    /* spillovers: herds, hunting, marshes */
    for (const st of S) {
      const sp = byId.get(st.sp);
      if (!sp || !sp.skills.language) continue;
      const crowd = clamp(Math.sqrt((st.size || 0) / 2000), 0.2, 3),
        warm = clamp((P.Tmean[st.k] - 14) / 10, 0, 1.2),
        wet = clamp((P.rain[st.k] || 0) / 900, 0, 1.3);
      const near = P.animals.filter(a => a !== sp && a.cover && a.cover[st.k] > 0.05);
      const herd = sp.skills.herding ? near.filter(a => a.diet !== 'carn') : [],
        akin = near.filter(a => a.L && sp.L && a.L.limbs === sp.L.limbs);
      const hunt = sp.diet !== 'herb' ? near : [];
      const lam = SPILL * crowd * ((herd.length ? 3 : 0) + (hunt.length ? 1 + 1.5 * Math.min(2, akin.length) : 0) + (sp.land ? 2 * warm * wet : 0) + 0.3);
      if (P.rand() < 1 - Math.exp(-lam * span)) {
        const pickA = a => (a.length ? a[(P.rand() * a.length) | 0] : null),
          rr = P.rand() * ((herd.length ? 3 : 0) + (hunt.length ? 1 + 1.5 * Math.min(2, akin.length) : 0) + (sp.land ? 2 * warm * wet : 0) + 0.3);
        let src = 'hunt',
          host = null;
        if (rr < (herd.length ? 3 : 0)) {
          src = 'herd';
          host = pickA(herd);
        } else if (rr < (herd.length ? 3 : 0) + (hunt.length ? 1 + 1.5 * Math.min(2, akin.length) : 0)) host = pickA(akin.length && P.rand() < 0.6 ? akin : hunt);
        else if (sp.land && warm * wet > 0.1) src = 'marsh';
        else host = pickA(near);
        birth(P, st, sp, host, src);
      }
      /* a disease still living in its animal host comes back to the places beside it */
      for (const d of D)
        if (!d.gone && d.host && !(st.dz && st.dz[d.id] && st.dz[d.id].I + st.dz[d.id].E > 0)) {
          const h = P.animals.find(a => a.id === d.host);
          if (h && h.cover && h.cover[st.k] > 0.05 && P.rand() < 1 - Math.exp(-0.06 * span * h.cover[st.k])) seed(P, st, d, 2);
        }
    }
    /* the year, month by month: carried along the links, then four weeks inside each place */
    const act = st => st.dz && Object.keys(st.dz).length,
      adj = new Map(S.map(s => [s, []])),
      sick = st => {
        if (!st.dz) return false;
        for (const id in st.dz) if (st.dz[id].I > 0 || st.dz[id].Imo > 0) return true;
        return false;
      };
    for (const l of Lk) {
      adj.get(l.a).push(l);
      adj.get(l.b).push(l);
    }
    const gated = S.filter(st => normS(byId.get(st.sp), 'gates') > 0);
    for (let mo = 0; mo < 12; mo++) {
      for (const X of S) {
        if (!sick(X)) continue;
        for (const l of adj.get(X)) {
          const Y = l.a === X ? l.b : l.a;
          const sy = byId.get(Y.sp);
          if (!sy) continue;
          const flee = (X.short || 0) > 0.12 ? 2 : 1;
          for (const id in X.dz) {
            const c = X.dz[id], Ieff = Math.max(c.I, c.Imo || 0); /* the sick this month, not only those still sick at its end */
            if (!(Ieff > 0)) continue;
            const inf = Ieff * Math.max(20, X.size || 0),
              lam = IMPORT * l.w * inf * flee * gate(Y, X, sy) * (1 - 0.9 * (X.dzShut || 0));
            if (lam <= 0) continue;
            const here = Y.dz && Y.dz[id];
            if (here && here.I + here.E > 0) continue;
            if (P.rand() < 1 - Math.exp(-lam)) {
              const d = D.find(q => q.id === +id);
              if (!d || d.gone) continue;
              if (!d.peoples.includes(Y.sp) && P.rand() < 0.5) mutate(P, d); /* a new people is a new host: the germ changes as it adapts */
              seed(P, Y, d, 3);
              const CR = P.dzCarry || (P.dzCarry = []);
              CR.push({ a: X.k, b: Y.k, d: d.id, year: P.year, kind: l.kind });
              if (CR.length > 40) CR.splice(0, CR.length - 40);
            }
          }
        }
      }
      for (const st of S) if (act(st)) month(P, st, byId.get(st.sp), D, mo);
      /* closing the gates: a ruled people with that rule shuts a place when sickness is near */
      for (const st of gated) {
        if (st.dzShut) continue;
        for (const l of adj.get(st)) {
          const o = l.a === st ? l.b : l.a;
          if (o.dz && Object.values(o.dz).some(c => c.I > 0.002)) {
            st.dzShut = clamp(normS(byId.get(st.sp), 'gates'), 0, 1);
            break;
          }
        }
      }
    }
    /* what the year did */
    const deadBy = new Map(),
      seenSp = new Set();
    for (const st of S) {
      const sp = byId.get(st.sp);
      if (!sp || !st.dz) continue;
      let f = 0;
      for (const id in st.dz) {
        const c = st.dz[id],
          d = D.find(q => q.id === +id);
        f += c.yr;
        if (d) {
          const n = c.yr * Math.max(20, st.size || 0);
          d.dead += n;
          deadBy.set(d, (deadBy.get(d) || 0) + n);
          if (c.I + c.E > 0) {
            c.age = (c.age || 0) + span;
            const E = sp.dzEnd || (sp.dzEnd = {});
            E[d.id] = (E[d.id] || 0) + (c.yr < 0.003 ? 1 : 0.25); /* years it lived among them: it settles in, and they grow used to it */
            sp.dzSeen = P.year;
          }
        }
        if (!(c.I + c.E > 0) && c.R < 0.01) delete st.dz[id];
        else if (!(c.I + c.E > 0) && d && d.gone) delete st.dz[id];
      }
      f = Math.min(0.5, f);
      st.dzDeadYr = f;
      if (!(f > 0)) continue;
      seenSp.add(sp);
      const top = Object.keys(st.dz)
        .map(id => [D.find(q => q.id === +id), st.dz[id].yr])
        .filter(x => x[0])
        .sort((a, b) => b[1] - a[1])[0];
      st.dzLast = { year: P.year, f, name: top ? top[0].name : '' };
      /* a sickness that lives among a people kills a steady few each year, and more children are born to make up for it (high births and high deaths
         went together before medicine); what thins a place is the excess, the great dyings */
      const ex = Math.max(0, f - 0.01);
      if (ex > 0) {
        st.vigor = long ? Math.min(st.vigor, 1 - Math.min(0.3, ex)) : st.vigor * (1 - ex);
        if (H.thin) H.thin(st, ex);
        Wl().plague(P, st, ex);
        st.scarce = clamp((st.scarce || 0) + 1.5 * ex, 0, 0.8);
      }
      if (f > 0.01) {
        const nm = top ? top[0].name : 'sickness';
        Mem().remember(P, sp, 'plague', `the ${nm} at ${st.name}`, Math.min(3, f * 12));
        const pr = sp.npress || (sp.npress = {});
        pr.sickness = (pr.sickness || 0) + Math.min(3, f * 40);
        if (top && top[0].from !== sp.id) pr.strangers = (pr.strangers || 0) + Math.min(2, f * 20); /* a sickness that came from outside turns a people against strangers */
        sp.dzPlague = P.year;
        if (!st.dzEv || P.year - st.dzEv > 3) {
          if (H.ev) H.ev(st, `Sickness: the ${nm}${top ? ' (' + top[0].gloss + ')' : ''} took about ${Math.max(1, Math.round(f * 100))}% of the people`);
          st.dzEv = P.year;
        }
      }
    }
    for (const st of S) if (!(st.dzDeadYr > 0.01)) st.scarce = (st.scarce || 0) * Math.pow(0.96, span); /* labour stays scarce until the numbers grow back */
    /* the ledger of great sicknesses */
    const L = P.plagues || (P.plagues = []);
    for (const [d, n] of deadBy) {
      d.peak = Math.max(d.peak, n);
      if (n < 1500) continue;
      const at = S.filter(s => s.dz && s.dz[d.id] && s.dz[d.id].yr > 0.002),
        pp = [...new Set(at.map(s => (byId.get(s.sp) || {}).name).filter(Boolean))];
      const last = L.find(x => x.d === d.id && P.year - x.end <= 3);
      if (last) {
        last.end = P.year;
        last.dead += n;
        last.places = Math.max(last.places, at.length);
        for (const q of pp) if (!last.peoples.includes(q)) last.peoples.push(q);
      } else {
        L.unshift({ d: d.id, name: d.name, gloss: d.gloss, route: d.route, year: P.year, geo: P.geoYears || 0, end: P.year, at: at[0] ? at[0].name : d.firstAt, peoples: pp, dead: n, places: at.length, from: d.hostName });
        if (L.length > 20) L.length = 20;
        for (const sp of seenSp) if (pp.includes(sp.name) && P.log_) P.log_(sp, `the ${d.name} (${d.gloss}) came${d.hostName ? ', a sickness first caught from the ' + d.hostName : ''}`);
      }
    }
    /* endemic diseases change a little each year they live on; diseases with no one left to carry them die out */
    for (const d of D) {
      if (d.gone) continue;
      const live = S.some(s => s.dz && s.dz[d.id] && s.dz[d.id].I + s.dz[d.id].E > 0),
        host = d.host && P.animals.some(a => a.id === d.host);
      if (live) {
        d.lastLive = P.year;
        if (P.rand() < 0.05) mutate(P, d);
      } else if (!host && P.year - (d.lastLive || d.born) > 5) {
        d.gone = P.year;
        d.goneGeo = P.geoYears || 0;
      }
    }
    if (D.length > 24) P.diseases = D.filter(d => !d.gone || P.year - d.gone < 200 || S.some(s => s.dz && s.dz[d.id])).slice(-24);
  }
  /** Four weeks of one place's sicknesses. */
  function month(P, st, sp, D, mo) {
    if (!sp) return;
    const N = Math.max(20, st.size || 0);
    for (const id in st.dz) {
      const c = st.dz[id],
        d = D.find(q => q.id === +id);
      if (!d || d.gone) continue;
      if (!(c.I + c.E > 0)) {
        /* only immunity is left: it wanes, and is diluted by births */
        const fade = Math.exp((-4 * DT) / (365 * Math.min(d.immune, 80))) * Math.pow(1 - BIRTH, (4 * DT) / 365);
        c.S += c.R * (1 - fade);
        c.R *= fade;
        continue;
      }
      /* sickness has its seasons: crowding indoors in the cold, the insects in the wet; on a tilted world they come round each year */
      const beta = betaHere(P, d, st, sp) * (1 + SEASON * Math.cos((6.2832 * (mo || 0)) / 12 + (d.route === 'vector' ? Math.PI : 0) + (P.lat && P.lat[(st.k / P.W) | 0] < 0 ? Math.PI : 0))),
        per = perOf(d),
        cfr = cfrHere(P, d, st, sp, c),
        g = guard(P, d, sp),
        pE = 1 - Math.exp(-DT / d.lat),
        pI = 1 - Math.exp(-DT / per),
        pR = d.immune >= LIFE ? 0 : 1 - Math.exp(-DT / (365 * d.immune)),
        b = (BIRTH * DT) / 365;
      c.Imo = 0; /* build 56: how many were sick on average through the month: a quick sickness can rise and pass inside one month, and the roads must still carry it */
      for (let w = 0; w < 4; w++) {
        /* new cases are counted in whole people, by chance: where few are sick, chance decides whether the chain goes on, which is why a disease
           fades out of a small people and not a big one (the critical community size is a matter of numbers, not of a rule) */
        const nE = Math.min(c.S, count(P, c.S * (1 - Math.exp(-beta * c.I * DT)) * N) / N),
          nI = c.E * pE,
          out = c.I * pI,
          dead = out * cfr,
          nR = c.R * pR;
        c.S += nR - nE;
        c.E += nE - nI;
        c.I += nI - out;
        c.Imo += c.I / 4;
        c.R += out - dead - nR;
        c.yr += dead;
        c.cum += dead;
        /* births and the old dying: a share of each year's children guarded by inoculation or vaccines */
        c.S = c.S * (1 - b) + b * (1 - g);
        c.E *= 1 - b;
        c.I *= 1 - b;
        c.R = c.R * (1 - b) + b * g;
        if (g > 0.05 && skQ(sp, 'vaccines')) {
          const x = (c.S * 0.3 * skQ(sp, 'vaccines') * DT) / 365;
          c.S -= x;
          c.R += x;
        }
        const tot = c.S + c.E + c.I + c.R;
        if (tot > 0) {
          c.S /= tot;
          c.E /= tot;
          c.I /= tot;
          c.R /= tot;
        }
        /* the last cases: when fewer than one is left sick or waiting to fall sick, it is gone from here */
        if (c.I * N < 0.5 && c.E * N < 0.5) {
          c.R += c.I + c.E;
          c.I = 0;
          c.E = 0;
          break;
        }
      }
    }
  }
  /** A count drawn by chance around its expected value: Poisson for few, near-normal for many. */
  function count(P, m) {
    if (!(m > 0)) return 0;
    if (m > 30) return Math.max(0, m + Math.sqrt(m) * gauss(P));
    const L = Math.exp(-m);
    let k = 0,
      p = 1;
    do {
      k++;
      p *= P.rand();
    } while (p > L && k < 200);
    return k - 1;
  }
  /* ---- hooks for the other systems ---- */
  /** A raid carries sickness both ways (society.js calls this). */
  function contact(P, X, Y, n) {
    if (OFF.all || !X || !Y) return;
    (P._dzMoves || (P._dzMoves = [])).push({ a: X.id, b: Y.id, n: n || 1 });
  }
  /** Trade along a route while a place has shut its gates, or holds arrivals in quarantine. */
  function tradeK(P, A, B, sa, sb) {
    if (OFF.all) return 1;
    const shut = Math.max(A.dzShutWas || 0, B.dzShutWas || 0),
      q = (A.dzLast && P.year - A.dzLast.year < 3) || (B.dzLast && P.year - B.dzLast.year < 3) ? 0.25 * clamp(Math.max(normS(sa, 'quarantine'), sb ? normS(sb, 'quarantine') : 0), 0, 1) : 0; /* build 103: the stricter side's quarantine holds (the buyer's too) */
    return (1 - 0.7 * shut) * (1 - q);
  }
  /** Whether a people can take up a skill of the healing branch: only those that have known a sickness look for answers to it. */
  function canLearn(P, sp, id) {
    if (!SKILL_IDS.includes(id)) return true;
    if (OFF.all || !sp.dzSeen) return false;
    if (id === 'inoculation') return Object.keys(sp.dzEnd || {}).some(k => sp.dzEnd[k] >= 40); /* it grows out of generations of living with one */
    return true;
  }
  /** Plague years drive the search for answers: a people works the healing branch faster while the memory is raw. */
  function learnPace(P, sp, id) {
    if (OFF.all || !SKILL_IDS.includes(id)) return 1;
    const raw = sp.dzPlague !== undefined && P.year - sp.dzPlague < 40 ? 2 : 1,
      sci = sp.skills && sp.skills.science ? 2 : 1; /* a people that tests its guesses finds the causes of sickness far sooner */
    const healer = (sp.persons || []).find(p => p.role === 'healer' && p.alive !== false);
    return raw * sci * (healer && healer.inspired ? 1.25 : 1);
  }
  /** How much sickness a place holds now, 0 to 1, for the map. */
  function load(st) {
    if (!st.dz) return 0;
    let x = 0;
    for (const id in st.dz) x += st.dz[id].I;
    return clamp(x * 25, 0, 1);
  }
  const endemic = st => !!(st.dz && Object.values(st.dz).some(c => c.I + c.E > 0));
  /** A place's sicknesses in plain words, for its card. */
  function card(P, st, sp) {
    const out = [];
    for (const id in st.dz || {}) {
      const c = st.dz[id],
        d = (P.diseases || []).find(q => q.id === +id);
      if (!d) continue;
      const now = c.I + c.E > 0;
      out.push({
        name: d.name,
        gloss: d.gloss,
        route: ROUTE[d.route].word,
        from: d.hostName ? `first caught from the ${d.hostName}` : d.src === 'marsh' ? 'from the marshes' : '',
        state: now ? (c.I > 0.005 ? 'raging' : 'lingering') : 'gone; survivors immune',
        sick: Math.round(c.I * Math.max(20, st.size || 0)),
        immune: Math.round(c.R * 100),
        dead: Math.round(c.cum * Math.max(20, st.size || 0)),
        deadly: Math.round(cfrOf(d) * 100)
      });
    }
    const answers = [];
    for (const id of SKILL_IDS) if (sp && sp.skills && sp.skills[id]) answers.push({ healers: 'healers', sanitation: 'clean water and drains', inoculation: 'inoculation', germs: 'germ theory', vaccines: 'vaccines', medicine: 'medicine' }[id]);
    for (const id of ['shun', 'quarantine', 'gates']) if (normS(sp, id)) answers.push({ shun: 'the sick kept apart', quarantine: 'quarantine', gates: 'gates closed to the sick' }[id]);
    if (healthLvl(st)) answers.push(['', 'a pest house', 'an aqueduct and drains', 'a hospital'][healthLvl(st)]);
    return { list: out, answers, shut: !!st.dzShutWas };
  }
  /** One line for a person who lived through it (speech, persons' talk). */
  function lastAt(P, st) {
    return st && st.dzLast && P.year - st.dzLast.year < 60 ? st.dzLast : null;
  }
  const api = { OFF, ROUTE, SKILL_IDS, year, birth, seed, mutate, r0Of, cfrOf, perOf, betaOf, betaHere, cfrHere, guard, links, contact, tradeK, canLearn, learnPace, load, endemic, card, lastAt, LIFE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Disease = api;
})(typeof window !== 'undefined' ? window : globalThis);
