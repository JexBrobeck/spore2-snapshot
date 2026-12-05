/* Spore 2 — boats: craft that evolve, and the crossings they make possible.
 * Engine-agnostic, no DOM. Called once a model year from society.js (evolution, voyages, colonies) and asked by sim.js whether two towns can reach
 * each other (trade, contact, raids) and by campaign.js whether a host can go by water.
 *
 * Boats are a lineage, like houses and brains: each people that builds them has one design at a time, and it changes by variation and selection.
 * A boatwright now and then tries something different (a longer hull, a sail, an outrigger, a keel); the new design is kept if it serves the
 * people's crossings better, and a motif carved on the prow drifts at random, kept or lost by chance. That is what Rogers and Ehrlich (2008, PNAS
 * 105: 3416) found in Polynesian canoes: the parts that make a canoe seaworthy changed slowly and in step with the voyages made, while decoration
 * wandered freely. What a people can build bounds what can be tried: a raft or a dugout needs only tools (and fire to burn out the log), planks need
 * metal tools, a framed keeled hull needs iron, a sail needs woven cloth, an engine needs industry. Navigation is learned by doing: every crossing
 * made is a little more of the sea known, and writing (charts) and science (compass and clock) raise how far it can go.
 *
 * What boats do:
 *   - Water now parts peoples. Without boats, towns across open water are not reached by trade, talk or raids; with them, they are, if the crossing is
 *     within the design's range. (The first long crossing we know of, to Sahul, needed boats over tens of kilometres of open sea some 50,000 years
 *     ago; Polynesians crossed thousands of kilometres in double canoes with wayfinding, from about 3,000 years ago.)
 *   - Colonies: a people with boats sends settlers to a free shore across the water that suits its kind; most voyages arrive, some are lost.
 *   - Fishing from boats feeds coastal towns a little more.
 *   - Hosts can go by sea along the coasts within a design's range (campaign.js).
 *   - Losses at sea are remembered; a first landing is remembered with pride.
 */
(function (root) {
  'use strict';
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js')); /* build 61: causes written down when things happen */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false, war: false }; /* war: no sea fights, no want for fighting ships (campaign.js, below) */
  const FORMS = ['raft', 'dugout', 'plank boat', 'framed ship', 'iron ship'];
  const MOTIFS = ['no mark', 'a carved eye', 'a bird', 'a fish', 'a coiled serpent', 'a spiral', 'a face', 'a pair of horns', 'a star', 'a sun', 'a hand', 'a wave'];
  const Mem = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : require('./memory.js'));
  const Design = () => (typeof globalThis.Design !== 'undefined' ? globalThis.Design : require('./design.js'));
  const Pz = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const K = sp => sp.skills || {};
  const LEN = [10, 25, 30, 60, 120]; /* the longest hull of each build, in metres (big Polynesian double canoes reached about 25 m; wooden sailing ships about 60) */
  /** The most a people's crafts allow. */
  function limits(sp) {
    const k = K(sp);
    if (!sp.land || !k.tools) return null;
    return {
      form: k.industry ? 4 : k.iron ? 3 : k.metal ? 2 : k.fire ? 1 : 0,
      len: k.industry ? 90 : k.iron ? 40 : k.metal ? 25 : k.fire ? 16 : 8,
      sail: k.clothing ? (k.metal ? 1 : 0.5) : 0,
      power: k.industry ? 1 : 0,
      navCap: k.science ? 1 : k.writing ? 0.75 : 0.5
    };
  }
  /** What a design can do: how seaworthy, how far it can cross open water, how many it carries. */
  function traits(b) {
    const sea = clamp([0.25, 0.4, 0.55, 0.75, 0.92][b.form] + 0.18 * b.outrig + 0.1 * b.twin + 0.003 * b.len, 0, 0.97),
      speed = 0.12 + 0.35 * b.sail * (b.form >= 3 ? 1.3 : 1) + 0.08 * b.oars + 0.9 * b.power, // tiles of open water a day
      days = 2 + b.len * 0.35 * (1 + 0.6 * b.twin) * (b.power ? 0.7 : 1), // what can be carried to eat and drink
      range = Math.max(0, speed * days * (0.3 + 0.7 * b.nav) * (0.5 + sea)),
      carry = Math.round((b.len * b.len) / 10 * (1 + b.twin));
    return { sea, speed, days, range, carry, loss: (1 - sea) * 0.06 };
  }
  /** A design's name, read from its parts. */
  function name(b) {
    if (b.power) return b.len >= 40 ? 'steamship' : 'steam launch';
    if (b.form === 0) return b.len >= 6 ? 'bamboo raft' : 'log raft';
    if (b.form === 1) return b.twin ? (b.sail > 0.2 ? 'double sailing canoe' : 'double canoe') : b.outrig ? (b.sail > 0.2 ? 'outrigger sailing canoe' : 'outrigger canoe') : b.sail > 0.2 ? 'sailing dugout' : 'dugout canoe';
    if (b.form === 2) return b.sail > 0.5 ? (b.oars > 0.5 ? 'galley' : 'sailing boat') : b.oars > 0.5 ? 'rowed longboat' : 'plank boat';
    if (b.form === 3) return b.sail > 0.7 ? (b.len >= 30 ? 'tall ship' : 'carrack') : b.oars > 0.5 ? 'war galley' : 'keeled ship';
    return b.sail > 0.5 ? 'iron clipper' : 'iron ship';
  }
  /** The plural of a design's name, for the log and the page. */
  const many = nm => (/(ch|sh|s|x)$/.test(nm) ? nm + 'es' : nm + 's');
  /* ---- fighting at sea (build 30) ---- */
  const HULL = [0.3, 0.5, 0.8, 1.2, 2.2]; /* what a hull is worth in a fight: a log raft to an iron ship */
  /** What a design is worth in a sea fight, relative to others: the hull and its length (weight and freeboard: higher sides to shoot or board from),
   *  speed and oars (the power to ram and to choose the moment: oared galleys won at Salamis and Lepanto by it), engines, and seaworthiness. A first
   *  dugout comes to about 0.3, a galley about 1.2, a tall ship about 2, a steamship about 7. Battles take the ratio to the 0.6 power, so a galley
   *  against a dugout is a 2.2-fold edge, not 4: numbers and courage still count. */
  function warEdge(b) {
    const t = traits(b);
    return HULL[b.form] * (0.6 + 0.4 * Math.sqrt(b.len / 10)) * (0.7 + 0.5 * Math.min(1, t.speed / 0.6) + 0.35 * b.oars * (b.form >= 2 ? 1 : 0.4)) * (1 + 0.6 * b.power) * (0.7 + 0.3 * t.sea);
  }
  /** A people's ships in a fight. A sea people fights in its own element (1); a land people without boats is hardly at sea at all. */
  function edge(sp) {
    if (!sp) return 0.2;
    if (sp.land === false) return 1;
    return sp.boat ? warEdge(sp.boat) : 0.2;
  }
  /** How much better one side's ships are than the other's, as a multiplier on its strength (to the 0.6 power, between 0.35 and 2.5). */
  const edgeRatio = (a, b) => clamp(Math.pow(edge(a) / Math.max(0.05, edge(b)), 0.6), 0.35, 2.5);
  /** A sea fight is remembered by the people that fought it: the one that was beaten fears the sea a little more and wants better ships, the winner a
   *  little less. The want fades in a few decades unless more fights come (it is what pushes ship designs towards the fighting kind, see `year`). */
  function stakes(P, sp, won) {
    if (!sp) return;
    const n = sp.navy || (sp.navy = { won: 0, lost: 0 });
    won ? n.won++ : n.lost++;
    sp.seaWar = Math.min(1, (sp.seaWar || 0) + (won ? 0.25 : 0.5));
  }
  /** Rafts and dugouts: the first design a people makes, from what it has. */
  function first(P, sp) {
    const L = limits(sp);
    if (!L) return null;
    return { form: Math.min(L.form, 1), len: Math.min(L.len, 5), sail: 0, oars: 0.3, outrig: 0, twin: 0, power: 0, nav: 0.1, motif: (P.rand() * MOTIFS.length) | 0, since: P.year, gen: 0, history: [] };
  }
  /** The crossings a people wants to make: water gaps to its own towns, to peoples it has met, to free shores that would suit it. */
  function needs(P, sp, S) {
    return sp.boatNeeds || [1, 2];
  }
  /** How well a design serves a people's crossings: each crossing it can make, made safely, against what the boat costs to build. */
  function fitness(b, gaps, coast, war) {
    const t = traits(b);
    let v = 0.3 * Math.min(3, coast) * Math.min(t.sea, 0.5); /* fishing near the shore: any steady boat will do */
    if (war > 0 && !OFF.war) v += 0.5 * war * Math.min(2.2, warEdge(b)); /* a people that has fought at sea wants ships that win there */
    /* a crossing within reach is worth the people's while, made safely; one beyond reach is still worth a little for how near the boats come: the
       scouts and fishers who go farther each year, and the islets on the way (why canoe range grew in steps, island by island) */
    for (const g of gaps) v += g <= t.range ? Math.pow(1 - t.loss, g) * (1 + 0.15 * Math.min(1, t.carry / 30)) /* room for settlers and goods, up to a boatload worth sending */ : 0.5 * (t.range / g) * Math.pow(1 - t.loss, t.range);
    return v - 0.002 * b.len * (1 + b.form * 0.3) - 0.03 * b.twin - 0.02 * b.sail - 0.01 * b.oars - 0.02 * b.outrig; /* timber, rigging, rowers and the work of building */
  }
  /** A boatwright tries something different: one part changed, within what the people can make. */
  function vary(P, b, L) {
    const n = Object.assign({}, b, { history: b.history }),
      r = P.rand();
    if (r < 0.25) n.len = clamp(b.len * Math.exp(0.4 * (P.rand() * 2 - 1)), 3, L.len);
    else if (r < 0.4) n.form = clamp(b.form + (P.rand() < 0.7 ? 1 : -1), 0, L.form);
    else if (r < 0.55) n.sail = clamp(b.sail + 0.25 * (P.rand() * 2 - 1), 0, L.sail);
    else if (r < 0.65) n.oars = clamp(b.oars + 0.3 * (P.rand() * 2 - 1), 0, 1);
    else if (r < 0.78) n.outrig = b.form <= 1 ? 1 - b.outrig : 0;
    else if (r < 0.88) n.twin = b.form <= 1 ? 1 - b.twin : 0;
    else n.power = L.power ? 1 - b.power : 0;
    n.len = Math.min(n.len, LEN[n.form]); /* a hull is only so long in its build: a dugout is one trunk, a plank boat as long as its frames hold */
    if (n.form >= 2) n.outrig = n.twin = 0; /* planked and framed hulls are stable on their own */
    if (n.form < 3) n.power = 0; /* an engine needs a framed hull to sit in */
    return n;
  }
  const changed = (a, b) => a.form !== b.form || a.outrig !== b.outrig || a.twin !== b.twin || a.power !== b.power || Math.abs(a.sail - b.sail) > 0.15 || Math.abs(a.len - b.len) > 3 || name(a) !== name(b);
  /* ---- the land and the water between ---- */
  const cache = new WeakMap();
  /** Which landmass each tile belongs to (0 for sea), recomputed when the coasts move. */
  function landmass(P) {
    const N = P.W * P.H;
    let sig = 0;
    for (let k = 0; k < N; k += 7) sig = (sig * 31 + (P.elev[k] > 0 ? 1 : 0)) | 0;
    const c = cache.get(P);
    if (c && c.sig === sig) return c.id;
    const id = new Int32Array(N),
      W = P.W,
      H = P.H;
    let n = 0;
    for (let s = 0; s < N; s++) {
      if (P.elev[s] <= 0 || id[s]) continue;
      n++;
      const q = [s];
      id[s] = n;
      while (q.length) {
        const k = q.pop(),
          i = k % W,
          j = (k / W) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const jj = j + dj;
          if (jj < 0 || jj >= H) continue;
          const m = jj * W + ((i + di + W) % W);
          if (P.elev[m] > 0 && !id[m]) {
            id[m] = n;
            q.push(m);
          }
        }
      }
    }
    cache.set(P, { sig, id });
    return id;
  }
  /** Tiles of open water on the straight way between two places (the shortest crossing a boat would try). */
  function gap(P, a, b) {
    const W = P.W,
      ai = a % W,
      aj = (a / W) | 0;
    let di = (b % W) - ai;
    if (di > W / 2) di -= W;
    if (di < -W / 2) di += W;
    const dj = ((b / W) | 0) - aj,
      n = Math.max(1, Math.ceil(2 * Math.hypot(di, dj)));
    let sea = 0,
      last = -1;
    for (let s = 1; s < n; s++) {
      const i = Math.round(ai + (di * s) / n),
        j = Math.round(aj + (dj * s) / n),
        k = j * W + ((i % W) + W) % W;
      if (k === last) continue;
      last = k;
      if (P.elev[k] <= 0) sea++;
    }
    return sea;
  }
  /** Can two towns reach each other? Over land if they share a landmass; over water if either people's boats can cross the gap.
   *  Sea peoples live in the water and reach each other by it. Boats off: as before (any two towns within reach). */
  function reach(P, A, B, sa, sb) {
    if (OFF.all) return true;
    if (sa && sa.land === false && sb && sb.land === false) return true;
    if ((sa && sa.land === false) !== (sb && sb.land === false)) return true; /* a land town and a sea town meet at the shore */
    const id = landmass(P);
    if (id[A.k] && id[A.k] === id[B.k]) return true;
    const g = gap(P, A.k, B.k);
    if (g <= 1) return true; /* a strait a swimmer or a log can cross */
    const r = Math.max(rangeOf(sa), rangeOf(sb));
    return g <= r;
  }
  const rangeOf = sp => (sp && sp.boat ? traits(sp.boat).range : 0);
  /* ---- one year ---- */
  /** H: { byId, ev, rev }. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    const id = landmass(P),
      span = Math.min(Math.max(1, yrs), 200);
    for (const sp of P.animals) {
      if (!sp.land || !K(sp).language) continue;
      const mine = S.filter(s => s.sp === sp.id),
        coastal = mine.filter(s => coast(P, s.k));
      if (!coastal.length) continue;
      const L = limits(sp);
      if (!L) continue;
      if (!sp.boat) {
        sp.boat = first(P, sp);
        sp.boat.history.unshift({ year: P.year, geo: P.geoYears || 0, name: name(sp.boat), why: 'first made' });
        if (P.log_) P.log_(sp, `made its first boats: ${many(name(sp.boat))}`);
      }
      const b = sp.boat;
      /* what the people wants to cross: its own towns over water, peoples met over water, free shores across */
      const gaps = [];
      for (const s of coastal) {
        for (const o of S) if (o !== s && id[o.k] !== id[s.k] && near(P, s.k, o.k, 24)) gaps.push(gap(P, s.k, o.k));
        const t = shoreTarget(P, sp, s, S, id, 30);
        if (t) gaps.push(t.g);
      }
      if (!gaps.length) gaps.push(1);
      gaps.sort((a, c) => a - c);
      sp.boatNeeds = gaps.slice(0, 6);
      /* variation and selection, a few times a year in deep time */
      const war = OFF.war ? 0 : clamp(sp.seaWar || 0, 0, 1), /* the want for fighting ships, from sea fights lately lost and won */
        tries = long ? Math.min(30, Math.ceil(span / 10)) : P.rand() < 0.5 + 0.4 * war ? 1 : 0;
      /* variation and selection is the Design Engine's loop (design.js): the same for boats, wonders and tools */
      Design().select(P, b, { vary: (Pp, d) => vary(Pp, d, L), fitness: d => fitness(d, sp.boatNeeds, coastal.length, war), name, changed, why: whyOf },
        tries, { onRename: (before, after) => { if (P.log_ && !long) P.log_(sp, `began to build ${many(after)}`); } });
      /* the prow's motif drifts: no voyage depends on it */
      if (P.rand() < 0.03 * span) b.motif = (b.motif + 1 + ((P.rand() * (MOTIFS.length - 1)) | 0)) % MOTIFS.length;
      /* navigation is learned by crossing: the sea known grows with each year at sea, up to what charts and instruments allow */
      b.nav = Math.min(L.navCap, b.nav + 0.004 * span * Math.min(3, coastal.length) * (1 - b.nav));
      if (sp.seaWar) sp.seaWar = sp.seaWar * Math.pow(0.97, span) < 0.02 ? 0 : sp.seaWar * Math.pow(0.97, span); /* the want fades, over a few decades */
      /* a colony across the water */
      if (S.length < 40 && P.rand() < 1 - Math.exp(-0.02 * span * Math.min(3, coastal.length))) colonize(P, sp, coastal, S, id, H, long);
    }
  }
  function whyOf(before, b) {
    const t = traits(b);
    return `${before} → ${name(b)}: crosses ${t.range.toFixed(1)} tiles of open water, ${Math.round(t.sea * 100)}% seaworthy, carries ${t.carry}`;
  }
  function near(P, a, b, r) {
    const W = P.W,
      di = Math.abs((a % W) - (b % W));
    return Math.hypot(Math.min(di, W - di), ((a / W) | 0) - ((b / W) | 0)) <= r;
  }
  function coast(P, k) {
    const W = P.W,
      i = k % W,
      j = (k / W) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const jj = j + dj;
      if (jj < 0 || jj >= P.H) continue;
      if (P.elev[jj * W + ((i + di + W) % W)] <= 0) return true;
    }
    return false;
  }
  /** The best free shore on another landmass within r tiles that would suit the people's kind. */
  function shoreTarget(P, sp, from, S, id, r) {
    const W = P.W,
      fi = from.k % W,
      fj = (from.k / W) | 0;
    let best = null,
      bv = 0.15;
    for (let dj = -r; dj <= r; dj += 2)
      for (let di = -r; di <= r; di += 2) {
        const j = fj + dj;
        if (j < 1 || j >= P.H - 1 || di * di + dj * dj > r * r) continue;
        const k = j * W + ((fi + di + W) % W);
        if (P.elev[k] <= 0 || id[k] === id[from.k] || !coast(P, k)) continue;
        const suit = sp.suit ? sp.suit[k] || 0 : 0.5;
        if (suit < 0.2 || S.some(s => near(P, s.k, k, 4))) continue;
        const v = suit / (1 + 0.05 * Math.hypot(di, dj));
        if (v > bv) {
          bv = v;
          best = { k, g: gap(P, from.k, k), suit };
        }
      }
    return best;
  }
  /** Settlers set out for a free shore within reach; most arrive and found a town, some are lost at sea. */
  function colonize(P, sp, coastal, S, id, H, long) {
    const from = coastal[(P.rand() * coastal.length) | 0],
      t = shoreTarget(P, sp, from, S, id, 30);
    if (!t) return;
    const T = traits(sp.boat);
    if (t.g > T.range) return;
    const arrive = Math.pow(1 - T.loss, t.g);
    if (P.rand() > arrive) {
      Mem().remember(P, sp, 'sea', `the settlers lost at sea out of ${from.name}`, 0.6);
      sp.boat.lost = (sp.boat.lost || 0) + 1;
      if (H.ev && !long) H.ev(from, `Settlers sailed from here in ${many(name(sp.boat))} and were never heard of again`);
      return;
    }
    const nm = colonyName(P, from, S);
    const st = { k: t.k, sp: sp.id, lineage: sp.name, name: nm, born: P.year, geo: P.geoYears || 0, tier: 0, size: 0, colonyOf: from.id, colonyOfName: from.name };
    if (P.constructor.DEMOG && !P.constructor.OFF_TOWNS && sp.dem?.U != null) {
      const Demog = globalThis.Demog || require('./demog.js');
      if (!Demog.fund(sp.dem, from, st, true)) {
        sp.dem.refused = (sp.dem.refused || 0) + 1;
        Ledger_().add(P, 'founding-refused', {
          text: 'The settlers could not fund a maritime founding party', p: sp.id,
          pn: sp.name, t: from.id, tn: from.name, d: { party: Demog.DEFAULTS.party },
        });
        return;
      }
    }
    /* they land: the people's kind takes root on the new shore, and a town is founded */
    const W = P.W,
      ti = t.k % W,
      tj = (t.k / W) | 0;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const j = tj + dj;
        if (j < 0 || j >= P.H) continue;
        const k = j * W + ((ti + di + W) % W);
        if (P.elev[k] > 0) sp.cover[k] = Math.max(sp.cover[k], 0.15);
      }
    S.push(st);
    if (!st.id) st.id = P._stId = (P._stId || 0) + 1; /* (build 61) the number society.js would give it later this year, so the ledger can name it */
    { const Lg = Ledger_(); Lg.add(P, 'founded', { text: `Settlers of the ${sp.name} sailed from ${from.name} and founded ${nm}`, p: sp.id, pn: sp.name, t: st.id, tn: nm, x: from.id, xn: from.name,
      c: [Lg.W(`free shore within reach of their boats, ${t.g} tiles of open water away`), Lg.W(`they sailed in ${many(name(sp.boat))}`)] }); }
    sp.boat.nav = Math.min(limits(sp).navCap, sp.boat.nav + 0.01 * t.g);
    sp.colonies = (sp.colonies || 0) + 1;
    Mem().remember(P, sp, 'landing', `the landing at ${nm}, across the water from ${from.name}`, 0.5);
    if (P.log_) P.log_(sp, `crossed ${t.g} tiles of open water from ${from.name} in ${many(name(sp.boat))} and settled at ${nm}`);
    if (H.ev && !long) H.ev(from, `Settlers crossed the water in ${many(name(sp.boat))} and founded ${nm}`);
    const lead = Pz().castOf ? Pz().castOf(sp).find(p => p.st === from.id && p.alive !== false && (p.role === 'maker' || p.role === 'rival' || p.role === 'heir')) : null;
    if (lead && Pz().deedOf) Pz().deedOf(P, lead, `led the settlers who founded ${nm} across the water`, 0.08);
    (P.voyages || (P.voyages = [])).unshift({ year: P.year, geo: P.geoYears || 0, sp: sp.name, from: from.name, to: nm, gap: t.g, boat: name(sp.boat), a: from.k, b: t.k });
    if (P.voyages.length > 20) P.voyages.length = 20;
  }
  function colonyName(P, from, S) {
    const home = from.name.replace(/^New /, ''),
      root = home.replace(/(haven|wick|shore|strand|ey|ford|holm|mar|en|a)+$/, '') || home;
    for (let t = 0; t < 6; t++) {
      const nm = P.rand() < 0.35 ? 'New ' + home : root + ['wick', 'shore', 'haven', 'ey', 'strand'][(P.rand() * 5) | 0];
      if (!S.some(s => s.name === nm)) return nm;
    }
    return root + 'haven ' + (S.length + 1);
  }
  /** Fishing from boats: a coastal town of a boat people eats a little more. */
  function fishK(P, st, sp) {
    if (OFF.all || !sp || !sp.boat || !coast(P, st.k)) return 1;
    return 1 + 0.06 * traits(sp.boat).sea;
  }
  /** For the page: a people's boats. */
  function card(sp) {
    if (!sp || !sp.boat) return null;
    const b = sp.boat,
      t = traits(b);
    return { name: name(b), motif: MOTIFS[b.motif], form: FORMS[b.form], len: Math.round(b.len), sail: b.sail, oars: b.oars, outrig: !!b.outrig, twin: !!b.twin, power: !!b.power, nav: b.nav, range: t.range, sea: t.sea, carry: t.carry, history: b.history, lost: b.lost || 0, gen: b.gen, colonies: sp.colonies || 0, edge: warEdge(b), won: (sp.navy || {}).won || 0, lostFights: (sp.navy || {}).lost || 0, want: sp.seaWar || 0 };
  }
  const api = { OFF, many, limits, traits, name, first, fitness, vary, landmass, gap, reach, rangeOf, year, coast, fishK, card, shoreTarget, FORMS, MOTIFS, warEdge, edge, edgeRatio, stakes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Boats = api;
})(typeof window !== 'undefined' ? window : globalThis);
