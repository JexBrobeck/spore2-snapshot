/* Spore 2 — wealth: households, prices, debt, and how rich and poor come about. Nothing here sets inequality; it comes out of how wealth works.
 *
 * Households. Each settlement's households (one for about five people) are kept as family lines, up to forty: each line has its households and the wealth
 * of each. Lines grow by births (the better-off raise more children to adulthood), branch when large (under partible inheritance the branch takes an
 * equal share of land; where the eldest inherits, the cadet branch gets little), and die out when few, their land passing to the richest line. Their
 * total follows the town's size: a growing town gains lines, a shrinking one loses its weakest. Each year a household earns its labour (with its own
 * luck: illness, a good or bad plot) plus a return on what it holds (land, herds, stores), eats, and saves or runs down what it has. What can be held
 * decides everything: a forager's meat spoils within days, so there is little to pass on; land, herds and stored grain last and are inherited, so luck
 * compounds (Borgerhoff Mulder et al. 2009, Science: inequality follows how heritable material wealth is). Where land is scarce, a household short
 * in a bad year sells land cheaply to those who can buy, and the dearer grain is, the cheaper land goes (distress sales in famines, as in Bengal
 * in 1943). With money, the short borrow at interest instead (barley loans at a third a year, silver at a fifth, in Mesopotamia), and some fall into
 * debt bondage. Rulers take tribute for their households. Against this: sharing (foragers pool most of what they get), shared fields, free land
 * to walk away to (Boehm), and the rules a people makes.
 *
 * Measured from 600-year runs of this model with no tuning toward targets: foragers about 0.12, gardeners with free land 0.18, settled farmers
 * 0.41, farmers with plough animals 0.42, with money and credit 0.48, under a king's tribute about 0.6. Studies of real houses and herds give
 * foragers 0.17 to 0.25, gardeners 0.27, farmers 0.35 to 0.48 (Kohler et al. 2017; Borgerhoff Mulder et al. 2009).
 *
 * Prices. Grain is priced by how much there is against how much is needed, by Gregory King's law (1696): a tenth short raises the price about a
 * third, a half short several times over (price ∝ (supply/usual)^-2.5). Other goods are priced by want against stock. Goods flow along routes to
 * where they fetch most, and are paid for at those prices. In a famine those who cannot pay go short first (Sen 1981): the deaths fall on the
 * poorest households, and the more unequal the town, the more a shortage kills.
 *
 * Laws arise from trouble: prices that soar (the ruler fixes the price of grain, as the laws of Eshnunna and Diocletian's edict did, and merchants
 * then stop bringing grain; or granaries that buy cheap and sell dear, China's ever-normal granaries from 54 BC; or grain left to fetch what it will,
 * which brings merchants), debts that enslave (interest capped, debt slaves freed after three years as in Hammurabi's laws, or lending at interest
 * forbidden), and the poor dying in bad years (dole, jubilee, alms, a tax on the rich). Each acts through the mechanism above, not on a number.
 *
 * Engine-agnostic: no DOM. Called from society.js.
 */
(function (root) {
  'use strict';
  /* build 101: a window of time. Deep time counts it in steps (as before); the normal and history paces count years: at least `years`, or `steps` steps of the pace */
  const win = (P, long, steps, years) => (long && !(P.yearStep && P.yearStep() > 1) ? steps : Math.max(years, long ? steps * P.yearStep() : 0));

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const LABOUR = 1.08,
    PHI = 0.12,
    EMBODIED = 0.3;
  const rule = (sp, id) => {
    const n = (sp.norms || []).find(x => x.id === id);
    return n ? n.strength * (n.written ? 1.25 : 1) : 0;
  };
  /** Family lines. Each entry is a line of households: k households (it grows, shrinks, branches and dies out), each holding w (wealth per household). */
  const K = h => h.k || 1,
    totK = hh => hh.reduce((t, h) => t + K(h), 0);
  const holdings = st =>
    (st.hh || []).map(h => Math.max(0, h.w) + EMBODIED); /* what each household has, counting the skills and hands everyone has alike */
  /** Gini over households: each line counts as many times as it has households. */
  function wgini(vals, wts) {
    const o = vals.map((v, i) => [v, wts[i]]).sort((a, b) => a[0] - b[0]),
      W = o.reduce((t, x) => t + x[1], 0),
      S = o.reduce((t, x) => t + x[0] * x[1], 0);
    if (!(W > 0) || !(S > 0)) return 0;
    let cw = 0,
      cs = 0,
      area = 0;
    for (const [v, w] of o) {
      const ncs = cs + v * w;
      area += ((w / W) * (cs + ncs)) / S;
      cw += w;
      cs = ncs;
    }
    return clamp(1 - area, 0, 1);
  }
  const giniOf = st => wgini(holdings(st), (st.hh || []).map(K));
  const MAX_LINES = 40,
    PER_HH = 5 /* people to a household */,
    LINE_K = 8;
  // Disasters and relocation run after generations. Reweight existing lines
  // without breeding again or changing the per-household wealth distribution.
  function reconcileSize(st) {
    if (!st.hh || !st.hh.length) return;
    const count = totK(st.hh), target = householdsOf(st);
    if (Math.abs(count - target) < 1e-9) return;
    const f = target / count;
    for (const h of st.hh) h.k = K(h) * f;
    for (const key of ['bonded', 'bondedNow', 'hungryHH'])
      if (typeof st[key] === 'number') st[key] *= f;
  }
  /** How many households a settlement has: its people divided among homes of about five. */
  const householdsOf = st => Math.max(1, (st.size || 5) / PER_HH);
  function ensure(st, H, sp) {
    const T = householdsOf(st),
      nm = () => (H && H.name ? H.name(sp) : 'Line');
    if (!st.hh || !st.hh.length) {
      const n = clamp(Math.round(T / LINE_K), 2, 12);
      st.hh = [];
      for (let i = 0; i < n; i++) st.hh.push({ w: 0.5 * Math.exp(0.35 * (H && H.gauss ? H.gauss() : 0)), k: T / n, nm: nm(), born: 0 });
    } /* a new settlement is founded by several families, not all equally well off */
    if (st.hh.some(h => !h.k)) {
      const n = st.hh.length;
      for (const h of st.hh) {
        h.k = T / n;
        if (!h.nm) h.nm = nm();
      }
    } /* older saves: ten equal lines */
    for (const h of st.hh) {
      if (!h.id) h.id = st.lineSeq = (st.lineSeq || 0) + 1;
      if (/^house of /.test(h.nm)) h.nm = h.nm.slice(9);
    } /* each line has an id its houses and a realm's rulers can point to */
    if (!st.price) st.price = { grain: 1 };
    if (st.availMean === undefined) st.availMean = 1.2;
    st.linesNew = st.linesNew || 0;
    st.linesEnd = st.linesEnd || 0;
  }
  /** How a people's way of life holds wealth. Each number is a property of what is owned, not a target. */
  function lifeOf(sp, st, R, free) {
    const k = sp.skills || {},
      farm = !!(k.farming || k.seafarm),
      herd = !!k.herding;
    const share = rule(sp, 'share'),
      own = rule(sp, 'own'),
      store = rule(sp, 'store'),
      common = rule(sp, 'common'),
      lord = rule(sp, 'lord'),
      alms = rule(sp, 'alms');
    return {
      r: (farm ? 0.08 : 0) + (herd ? 0.04 : 0) + (farm && herd && k.wheel ? 0.04 : 0) /* land, herds and the plough make wealth earn more wealth */,
      sig: 0.15 + (farm ? 0.15 : 0) + (herd ? 0.25 : 0) /* luck on what is held: a plot that floods, a herd that sickens */,
      d: farm || herd ? 0.05 : k.pottery ? 0.35 : 0.7 /* how fast what is held spoils or wears out */,
      tau: clamp(
        (farm || herd ? 0.1 : 0.4) + 0.3 * share + 0.1 * store + 0.05 * alms - 0.08 * own,
        0,
        0.8
      ) /* shared out each year: foragers pool most of what they get */,
      scarce: !free && (farm || herd),
      /* land worth selling */ exit: free,
      common: 0.08 * common,
      credit: !!st.money && (farm || herd) /* a loan needs something to pledge: land or herds */,
      i: Math.max(0, 0.2 - 0.1 * rule(sp, 'usury') - 0.2 * rule(sp, 'nointerest')),
      release: rule(sp, 'release') > 0.3,
      t: R ? 0.05 * R.conc + 0.03 * lord + 0.02 * store : 0,
      tax: 0.05 * rule(sp, 'tax'),
      jubilee: rule(sp, 'jubilee') > 0.3
    };
  }
  /** Grain price this year: King's law against the town's usual supply. Laws can damp or cap it. */
  function grainPrice(st, sp, avail) {
    st.availMean = st.availMean === undefined ? avail : st.availMean + (avail - st.availMean) * 0.1;
    let p = clamp(Math.pow(Math.max(0.05, avail) / Math.max(0.3, st.availMean), -2.5), 0.3, 12);
    const ev = rule(sp, 'evernormal');
    if (ev > 0) p = Math.pow(p, 1 - 0.5 * Math.min(1, ev)); /* granaries sell when it is dear and buy when it is cheap */
    const cap = rule(sp, 'pricecap');
    st.capped = cap > 0.3 && p > 1.5;
    if (st.capped) p = 1.5;
    return p;
  }
  /** Lines grow by births (the better-off raise more children to adulthood, as in pre-industrial England: Clark 2007), branch when large, and die out when
   *  few. Their total follows the town's households, so a growing town has more lines and a shrinking one loses its weakest. */
  function generations(P, st, sp, L, dt, H) {
    const hh = st.hh,
      T = householdsOf(st),
      mean = hh.reduce((t, h) => t + K(h) * h.w, 0) / totK(hh),
      sd = Math.sqrt(hh.reduce((t, h) => t + K(h) * (h.w - mean) * (h.w - mean), 0) / totK(hh)) || 1;
    for (const h of hh)
      h.k =
        K(h) *
        Math.exp(
          dt * (0.015 * Math.tanh((h.w - mean) / sd) - (h.w < 0 ? 0.01 : 0) + 0.01 * H.gauss())
        ); /* richer lines raise more children; debt and bad luck thin a line */
    const f = T / totK(hh);
    for (const h of hh) h.k *= f; /* the town's size is set by its land and food; lines share it */
    // branch: a large line splits; the cadet branch takes half the households and, under partible inheritance, an equal share of the land
    const cap = Math.max(LINE_K, (2.2 * T) / MAX_LINES) /* a line of more than about eight households splits; in a city, lines grow into clans */,
      eldest = rule(sp, 'eldest') > 0.3;
    for (let i = hh.length - 1; i >= 0 && hh.length < MAX_LINES; i--) {
      const h = hh[i];
      if (h.k < cap) continue;
      const half = h.k / 2,
        wMain = eldest ? h.w * 1.6 : h.w,
        wCadet = eldest ? h.w * 0.4 : h.w;
      h.k = half;
      h.w = wMain;
      hh.push({ id: (st.lineSeq = (st.lineSeq || 0) + 1), k: half, w: wCadet, nm: H.name ? H.name(sp) : 'Branch', of: h.nm, born: P.clock });
      st.linesNew++;
      if (L.scarce && !eldest) {
        const pr = sp.npress || (sp.npress = {});
        pr.inheritance = (pr.inheritance || 0) + 0.15;
      }
    } /* land split again and again presses for keeping it whole */
    // die out: a line under half a household ends; its land goes to the richest line (or to the ruler, as escheat)
    for (let i = hh.length - 1; i >= 0 && hh.length > 1; i--) {
      const h = hh[i];
      if (h.k >= 0.5) continue;
      const left = Math.max(0, h.w) * h.k;
      hh.splice(i, 1);
      st.linesEnd++;
      const rich = hh.reduce((a, b) => (b.w > a.w ? b : a), hh[0]);
      rich.w += left / K(rich);
    }
    const f2 = T / totK(hh);
    for (const h of hh) h.k *= f2;
  }
  /** One year (or a long span) of households in every settlement. H: byId, realmOf, freeOf(st) (true if there is free land to walk away to), gauss, name(sp). */
  function year(P, S, yrs, long, H) {
    if (long && P.year & 1 && S.every(st => st.hh && st.hh.length))
      return; /* in fast deep time, households are worked out every other step: what they hold changes slowly, and the page stays smooth */
    const n = long
      ? Math.min(12, Math.ceil(yrs))
      : 1; /* a long span is lived through as its last dozen years: what households hold settles within a few decades, and this keeps fast-forward smooth */
    for (const st of S) {
      const sp = H.byId.get(st.sp);
      if (!sp) continue;
      ensure(st, H, sp);
      const L = lifeOf(sp, st, H.realmOf(st), H.freeOf(st));
      let bonded = 0,
        hungry = 0;
      for (let y = 0; y < n; y++) {
        const hh = st.hh,
          N = hh.length,
          kt = totK(hh),
          hf = long || y > 0 ? clamp(1 + (st.sigma || 0.15) * H.gauss(), 0.3, 1.6) : clamp(st.harv || 1, 0.3, 1.6),
          p = long || y > 0 ? clamp(Math.pow(hf, -2.5), 0.3, 12) : st.price.grain;
        // a line of many households averages out its members' luck; a single household carries all of it
        const sc = st.scarce || 0, /* after a great dying, hands are few and land is plenty: wages rise and land earns less (disease.js) */
          lab = LABOUR * (1 + 0.6 * sc),
          rl = L.r * (1 - 0.6 * sc);
        const inc = hh.map(
          h =>
            hf *
            (lab * (1 + (0.25 * H.gauss()) / Math.sqrt(Math.max(1, K(h)) / 3 + 1)) +
              ((rl * Math.max(0, h.w)) / (1 + Math.max(0, h.w) / 8)) * Math.exp(L.sig * H.gauss() - (L.sig * L.sig) / 2))
        );
        if (L.credit) {
          let debt = 0,
            cred = 0;
          for (const h of hh) {
            if (h.w < 0) debt -= K(h) * h.w;
            else cred += K(h) * h.w;
          }
          if (debt > 0 && cred > 0)
            hh.forEach((h, i) => {
              if (h.w < 0) inc[i] -= L.i * -h.w;
              else inc[i] += (L.i * debt * h.w) / cred;
            });
        } /* interest flows from debtors to lenders */
        const Y = hh.reduce((t, h, i) => t + K(h) * inc[i], 0);
        for (let i = 0; i < N; i++) inc[i] = (1 - L.tau) * inc[i] + (L.tau * Y) / kt;
        if (L.t > 0) {
          const ord = hh.map((h, i) => i).sort((a, b) => hh[b].w - hh[a].w),
            R = H.realmOf(st);
          let T = 0;
          for (let i = 0; i < N; i++) {
            const x = L.t * inc[i];
            inc[i] -= x;
            T += x * K(hh[i]);
          }
          const toRuler = R ? 0.5 * T : 0;
          inc[ord[0]] += (T - toRuler) / K(hh[ord[0]]);
          if (toRuler) {
            const pot = P._tribute || (P._tribute = {});
            pot[R.id] = (pot[R.id] || 0) + toRuler;
          }
        } /* tribute: half stays with the local lords, half goes to the ruling house at the seat */
        const mean = hh.reduce((t, h) => t + K(h) * h.w, 0) / kt;
        if (L.tax > 0) {
          const m = hh.reduce((t, h) => t + K(h) * Math.max(0, h.w), 0) / kt;
          let T = 0;
          hh.forEach((h, i) => {
            if (h.w > m) {
              const x = L.tax * (h.w - m);
              inc[i] -= x;
              T += x * K(h);
            }
          });
          for (let i = 0; i < N; i++) inc[i] += T / kt;
        }
        if (L.scarce) {
          const fire = 0.5 / Math.sqrt(p);
          let sold = 0;
          hh.forEach((h, i) => {
            const need = 1 + (PHI + L.d) * Math.max(0, h.w) - inc[i];
            if (need > 0 && h.w > 0) {
              const s = Math.min(h.w, need / fire);
              h.w -= s;
              inc[i] += s * fire;
              sold += s * K(h);
            }
          }); /* distress sales: land for grain, cheapest when grain is dearest; only what land cannot cover is borrowed */
          if (sold > 0) {
            const rich = hh.map(h => Math.max(0, h.w - mean) * K(h)),
              R2 = rich.reduce((t, v) => t + v, 0);
            hh.forEach((h, i) => {
              const sh = R2 > 0 ? rich[i] / R2 : K(h) / kt,
                got = (sold * sh) / K(h);
              h.w += got;
              inc[i] -= got * fire;
            });
            st.sold = (st.sold || 0) + sold;
          }
        }
        let lack = 0;
        hh.forEach((h, i) => {
          h.w += inc[i] - 1 - (PHI + L.d) * Math.max(0, h.w);
          if (!L.credit && h.w < 0) {
            h.lack = -h.w;
            lack += h.lack * K(h);
            h.w = 0;
          } else h.lack = 0;
        });
        if (lack > 0) {
          // the town's stores are its households' grain: a line with nothing left eats only if the stores are opened to it (by sharing, a chief's store or a dole)
          const open = clamp(rule(sp, 'share') + 0.6 * rule(sp, 'store') + rule(sp, 'dole') + 0.3 * rule(sp, 'alms'), 0, 1),
            give = Math.min((st.food || 0) * kt, lack * open);
          if (give > 0) {
            st.food -= give / kt;
            for (const h of hh) h.lack *= 1 - give / lack;
            st.fed = (st.fed || 0) + give;
          }
          let dead = 0;
          for (const h of hh)
            if (h.lack > 0) {
              const f = Math.min(0.3, 0.25 * h.lack * h.lack + 0.05 * h.lack);
              dead += f * K(h);
              if (f > 0.001) HUNGER.set(h, { year: P.year, f }); /* build 80c: which lines lost kin to hunger, and when (kept in the page, never saved: for what townsfolk say) */
              h.k = K(h) * (1 - f);
              hungry += K(h);
            } /* hunger kills the weakest of a line that cannot eat */
          if (dead > 0) {
            st.hungerDead = (st.hungerDead || 0) + dead * PER_HH;
            if (H.thin) H.thin(st, dead / kt);
          }
        }
        hh.forEach((h, i) => {
          if (L.credit && h.w < (L.release ? -0.8 : -1.5)) {
            if (!(h.bound > P.clock - 20)) bonded += K(h);
            h.bound = P.clock;
            h.w = L.release ? 0 : -0.5;
          } /* a line that cannot pay is bound to its lender; counted once while bound */
          if (L.exit && h.w < 0.25 * mean) h.w += 0.05 * (mean - h.w);
          if (L.common) h.w += L.common * (mean - h.w);
        });
        if (L.jubilee && P.clock - (st.jubilee || -1e9) >= 50) {
          st.jubilee = P.clock;
          const m2 = hh.reduce((t, h) => t + K(h) * Math.max(0, h.w), 0) / kt;
          for (const h of hh) h.w = 0.5 * Math.max(0, h.w) + 0.5 * m2;
        }
        generations(P, st, sp, L, 1, H);
      }
      st.gini = giniOf(st);
      const T = householdsOf(st),
        share = bonded / n / T;
      st.bonded = st.hh.reduce((t, h) => t + (h.bound > P.clock - (L.release ? 4 : 20) ? K(h) : 0), 0);
      /* households bound for debt now: freed in the fourth year where the law says so, otherwise for a generation */ st.bondedNow = bonded / n;
      st.hungryHH = hungry / n;
      if (share >= 0.02) mem().remember(P, sp, 'hardship', `the debts that bound families at ${st.name}`, Math.min(0.6, 5 * share));
      if (bonded) {
        const pr = sp.npress || (sp.npress = {});
        pr.debt = (pr.debt || 0) + Math.min(3, 15 * share * Math.min(yrs, 50));
      }
      if (hungry > 0 && hungry / n / T > 0.05)
        mem().remember(P, sp, 'hardship', `the hungry years at ${st.name}, when the poor went without`, Math.min(0.5, (2 * hungry) / n / T));
    }
    deliver(P, S, H);
  }
  /** The ruling house is a family line at the realm's seat: tribute reaches it, and if it dies out the next richest line takes the seat. */
  function lineById(st, id) {
    return ((st && st.hh) || []).find(h => h.id === id);
  }
  function deliver(P, S, H) {
    const pot = P._tribute || {};
    P._tribute = {};
    for (const R of P.realms || []) {
      const seat = S.find(s => s.id === R.seat);
      if (!seat || !seat.hh || !seat.hh.length) continue;
      let L = lineById(seat, R.houseLine);
      if (!L && R.succ !== 'chosen') {
        const old = R.house,
          heir = seat.hh.reduce((a, b) => (K(b) * Math.max(0, b.w) > K(a) * Math.max(0, a.w) ? b : a), seat.hh[0]);
        R.houseLine = heir.id;
        R.house = heir.nm;
        L = heir;
        if (old && H.rev)
          H.rev(
            R,
            old !== heir.nm
              ? `The house of ${old} died out; the house of ${heir.nm}, richest at ${seat.name}, took the seat`
              : `The senior line of the house of ${old} died out; a cadet branch of the house took the seat`
          );
      }
      if (pot[R.id]) {
        if (L) L.w += (0.3 * pot[R.id]) / K(L); /* a third keeps the court; the rest goes to the treasury (works.js); a council's realm keeps it all for the treasury */
        R.purse = (R.purse || 0) + (L ? 0.7 : 1) * pot[R.id];
        R.tribute = (R.tribute || 0) * 0.9 + pot[R.id];
      }
    }
  }
  /** Choose a family line for a realm's rulers: the richest at the seat to inherit, or one from lower down to seize power. */
  function pickHouse(P, R, how) {
    const seat = P.settlements.find(s => s.id === R.seat);
    if (!seat || !seat.hh || !seat.hh.length) return null;
    const o = seat.hh.slice().sort((a, b) => K(b) * Math.max(0, b.w) - K(a) * Math.max(0, a.w));
    const L = how === 'seize' ? o[Math.min(o.length - 1, 1 + Math.floor(P.rand() * Math.max(1, o.length - 1)))] : o[0];
    R.houseLine = L.id;
    R.house = L.nm;
    return L.nm;
  }
  /** Prices in a settlement: grain by King's law (set during the harvest), other goods by want against stock. */
  function prices(st, sp, want) {
    const pr = st.price || (st.price = { grain: 1 });
    for (const g of ['salt', 'ore', 'tin', 'iron', 'gold', 'timber', 'stone', 'hides', 'coal']) {
      const s = (st.stock && st.stock[g]) || 0,
        w = want(st, sp, g);
      pr[g] = clamp(Math.pow((w + 0.05) / (s + 0.05), 0.8), 0.05, 20);
    }
    return pr;
  } /* wide limits, so a glut or a dearth shows */
  /** How much worse a shortage is here because the poor cannot buy: the shortfall falls on the households that can least pay. 1 where all are alike. */
  function famineMult(st, sp, short) {
    const hh = st.hh;
    if (!hh || !(short > 0)) return 1;
    const p = (st.price && st.price.grain) || 1,
      kt = totK(hh),
      q = hh.map(h => 1 / (0.2 + Math.max(0, h.w) / p)),
      Q = hh.reduce((t, h, i) => t + K(h) * q[i], 0);
    let f = 0;
    hh.forEach((h, i) => {
      const x = Math.min(1, (short * kt * q[i]) / Q);
      f += K(h) * x * x;
    });
    const m = clamp(f / kt / (short * short), 1, 2.5);
    const dole = sp ? rule(sp, 'dole') : 0;
    return 1 + (m - 1) * (1 - 0.7 * Math.min(1, dole));
  } /* a dole feeds the poorest first */
  /** Shares of households that are poor (under half the average) and rich (over twice it). */
  function sharesOf(st) {
    const a = holdings(st),
      k = (st.hh || []).map(K),
      kt = k.reduce((t, v) => t + v, 0);
    if (!a.length || !(kt > 0)) return { poor: 0, rich: 0 };
    const m = a.reduce((t, v, i) => t + v * k[i], 0) / kt;
    let poor = 0,
      rich = 0;
    a.forEach((v, i) => {
      if (v < 0.5 * m) poor += k[i];
      else if (v > 2 * m) rich += k[i];
    });
    return { poor: poor / kt, rich: rich / kt };
  } /* poor: under half the average household; rich: over twice it */
  /** The lines of a settlement in words: how many households and lines, and who holds most. */
  function linesOf(st) {
    const hh = st.hh || [],
      kt = totK(hh),
      W = hh.reduce((t, h) => t + K(h) * Math.max(0, h.w), 0);
    if (!hh.length) return null;
    const top = hh.reduce((a, b) => (K(b) * Math.max(0, b.w) > K(a) * Math.max(0, a.w) ? b : a), hh[0]);
    return {
      households: Math.round(kt),
      lines: hh.length,
      top: top.nm,
      topShare: W > 0 ? (K(top) * Math.max(0, top.w)) / W : 0,
      topK: Math.round(K(top)),
      born: st.linesNew || 0,
      ended: st.linesEnd || 0
    };
  }
  const shares = g => ({
    poor: clamp(1.2 * g - 0.1, 0, 0.75),
    rich: clamp(0.3 * g, 0.02, 0.2)
  }); /* fallback when a town's households are not known */
  /** A famine has fallen: if the poor bore it, pressure builds for a rule against it. A soaring grain price builds pressure for a price law. */
  /** A sickness took a share f of a town: every line loses households alike (plague spared neither rich nor poor), and what the dead held passes to their kin. */
  function plague(P, st, f) {
    if (!st.hh || !(f > 0)) return;
    const k = Math.min(0.6, f);
    for (const h of st.hh) {
      h.k = K(h) * (1 - k);
      if (h.w > 0) h.w /= 1 - k;
    }
  }
  const HUNGER = new WeakMap();
  const hungerOf = h => (h ? HUNGER.get(h) || null : null);
  function famine(P, st, sp) {
    const g = st.gini || 0;
    if (g <= 0.3 || !sp) return;
    const pr = sp.npress || (sp.npress = {});
    pr.poverty = (pr.poverty || 0) + 1 + 3 * (g - 0.3);
  }
  function strain(P, st, sp, yrs, short) {
    if (!sp) return;
    const pr = sp.npress || (sp.npress = {}),
      g = st.gini || 0;
    if (g > 0.35) pr.poverty = (pr.poverty || 0) + Math.min(yrs, 500) * 0.02 * (g - 0.35) + (short > 0.03 ? 0.3 : 0);
    if (st.price && st.price.grain > 2.5) pr.prices = (pr.prices || 0) + 1;
  }
  /** Where many are poor and hungry, they may rise against the realm. H: rev(R, text). */
  function unrest(P, R, members, sp, yrs, long, H) {
    if (Unrest.OFF || !members.length || !sp) return null;
    const g = members.reduce((t, s) => t + (s.gini || 0), 0) / members.length;
    const hungry = members.some(
      s =>
        (s.lastFamine !== undefined && P.year - s.lastFamine <= win(P, long, 1, 10)) ||
        (s.lastLean !== undefined && P.year - s.lastLean <= win(P, long, 1, 3)) ||
        (s.bondedNow || 0) >= (long ? 20 : 2)
    );
    if (g < 0.42 || !hungry) return null;
    const Wk = typeof globalThis.Works !== 'undefined' ? globalThis.Works : require('./works.js'),
      calmed = Wk.calm(members.find(s => s.id === R.seat) || members[0]),
      Pz = typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'),
      lam = 0.03 * (g - 0.42) * 10 * (R.succ !== 'chosen' ? 1.3 : 1) * (1 - calmed) * Pz.riseFactor(P, R); /* temples make rule seem rightful (works.js); a rising needs a voice (persons.js) */
    {
      const RP = P.risePersons || (P.risePersons = [0, 0]),
        f = Pz.riseFactor(P, R);
      RP[0] += lam;
      RP[1] += f > 0 ? lam / f : lam;
    } /* the same moment's hazard without the voice of the poor, for tests */
    if (P.rand() >= 1 - Math.exp(-lam * Math.min(yrs, 30))) return null; /* at most one generation's chance per step */
    const strong = sp.turn || (R.conc > 0.7 && R.legit === 'war');
    (sp.npress || (sp.npress = {})).poverty = ((sp.npress || {}).poverty || 0) + 2;
    P.risings = (P.risings || 0) + 1;
    if (strong) {
      R.conc = Math.min(0.98, R.conc + 0.05);
      if (H.rev) H.rev(R, 'The hungry poor rose up and were crushed');
      mem().remember(P, sp, 'crushed', `the rising of the poor in the ${R.name || 'realm'}, crushed`, 1);
      Pz.rose(P, R, 'crushed');
      return 'crushed';
    }
    R.conc = Math.max(0.1, R.conc - 0.25);
    R.succ = 'chosen';
    for (const s of members)
      for (const h of s.hh || []) {
        if (h.w < 0) h.w = 0;
      }
    /* debts are torn up */ for (const s of members) {
      const hh = s.hh || [],
        kt = totK(hh) || 1,
        m = hh.reduce((t, h) => t + K(h) * h.w, 0) / kt;
      for (const h of hh) h.w += 0.2 * (m - h.w);
      s.gini = giniOf(s);
    } /* and some land taken back */
    if (H.rev) H.rev(R, 'The hungry poor rose against their rulers and won: debts were torn up and power passed to a council');
    mem().remember(P, sp, 'revolt', `the rising of the poor in the ${R.name || 'realm'}`, 1);
    if (P.log_) P.log_(sp, `the poor of the ${R.name || 'realm'} rose up and won`);
    Pz.rose(P, R, 'won');
    return 'won';
  }
  const Unrest = { OFF: false };
  /** In plain words, for a settlement card. */
  function text(st) {
    const g = st.gini;
    if (g === undefined) return '';
    const s = st.hh ? sharesOf(st) : shares(g),
      lvl =
        g < 0.22
          ? 'all much alike'
          : g < 0.32
            ? 'a few better off than the rest'
            : g < 0.42
              ? 'clear rich and poor'
              : g < 0.55
                ? 'deep divides between rich and poor'
                : 'a few rich households and many poor';
    const p = st.price && st.price.grain,
      pt =
        p > 1.4
          ? `; grain at ${p.toFixed(1)}× its usual price${st.capped ? ' (held down by law)' : ''}`
          : p && p < 0.7
            ? '; grain cheap after good harvests'
            : '';
    const Ln = st.hh && st.hh[0] && st.hh[0].k ? linesOf(st) : null,
      lt = Ln
        ? `Households: about ${Ln.households} in ${Ln.lines} family line${Ln.lines === 1 ? '' : 's'}${Ln.lines > 1 ? `; the richest, the house of ${Ln.top} (${Ln.topK} household${Ln.topK === 1 ? '' : 's'}), holds ${Math.round(Ln.topShare * 100)}% of the wealth` : ''}${Ln.born || Ln.ended ? ` (${Ln.born} lines branched off, ${Ln.ended} died out)` : ''}<br>`
        : '';
    const hg =
      st.hungryHH >= 1
        ? ` ${Math.round(st.hungryHH)} household${Math.round(st.hungryHH) === 1 ? '' : 's'} went hungry last year, unable to pay for grain${st.food > 0.1 ? ' though the stores were not empty' : ''}.`
        : '';
    return (
      lt +
      `Wealth: ${lvl} (Gini ${g.toFixed(2)}${s.poor ? `; ${Math.round(s.poor * 100)}% of households poor` : ''})${pt}${st.bonded >= 1 ? `; ${Math.round(st.bonded)} household${Math.round(st.bonded) === 1 ? '' : 's'} (${Math.round((100 * st.bonded) / Math.max(1, householdsOf(st)))}%) bound for debt` : ''}.${hg}`
    );
  }
  const api = {
    plague,
    pickHouse,
    lineById,
    deliver,
    linesOf,
    householdsOf, reconcileSize,
    giniOf,
    wgini,
    MAX_LINES,
    lifeOf,
    grainPrice,
    hungerOf,
    year,
    prices,
    famineMult,
    sharesOf,
    shares,
    famine,
    strain,
    unrest,
    text,
    holdings,
    Unrest
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Wealth = api;
})(typeof window !== 'undefined' ? window : globalThis);
