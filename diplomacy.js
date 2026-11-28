/* Spore 2 — diplomacy (build 69): wars from recorded reasons, peace terms, alliances.
 *
 * Before this, a war was the name given to raids between two sides, and a war of conquest began when a realm saw a much weaker neighbour and a
 * die came up. Now realms keep grievances, each one an event in the ledger: raids suffered, towns lost, a famine beside a neighbour's full
 * granaries, tribute paid, an ambitious ruler beside a weaker realm. Grievances fade (half in 80 years). A realm goes to war when its grievances
 * against a neighbour, weighed by how the two compare in strength and by its ruler's boldness, add up: the war is recorded with those grievances
 * as its causes, and with an aim (retake a lost town, take land, avenge raids, or ambition). Allies are drawn in.
 *
 * A war ends with terms. A side clearly beaten pays tribute (a tenth of its income for 50 years) and both keep a truce for 30 years; an even war
 * ends in a truce of 40. Paying tribute is itself a grievance, so an old defeat can feed a new war. A side worn down sues for peace early.
 *
 * Two realms with a grievance against the same third, who can understand each other, may ally. Allies do not raid each other, and join each
 * other's wars. An alliance lapses when the shared enemy is long quiet, and breaks when the allies fall out.
 *
 * Diplomacy.OFF.all gives back build 68 (wars from raids, wars of conquest by chance). Engine-agnostic, no DOM; seeded draws from P.rand().
 */
(function (root) {
  'use strict';
  const OFF = { all: false, deep: false }; /* deep: build 75 (raids no longer start wars between realms; envoys, marriages, leagues, tribute on suing) */
  const deep = () => !OFF.all && !OFF.deep;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const Ledger_ = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : require('./ledger.js'));
  const Persons_ = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : require('./persons.js'));
  const HALF = 80, /* years for a grievance to fade by half */
    REACH = 16, /* tiles between seats for two realms to be neighbours */
    TRIBUTE = 0.1, TRIBUTE_YEARS = 50, TRUCE_WIN = 30, TRUCE_EVEN = 40;
  const WEIGHT = { raid: 0.6, through: 0.6, conquest: 6, sack: 8, envy: 0.5, tribute: 0.15, ambition: 0.08, betrayal: 4 };
  const book = P => { const D = P.dip || (P.dip = { g: {}, allies: [], truces: [], tribute: [], seen: 0 }); if (!D.marriages) D.marriages = []; if (!D.envoys) D.envoys = {}; return D; };
  const key = (a, b) => a + '>' + b; /* grievance of a against b */
  const pk = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const rk = R => 'r' + R.id;
  const dist = (P, a, b) => { const W = P.W, di = Math.abs((a % W) - (b % W)); return Math.hypot(Math.min(di, W - di), ((a / W) | 0) - ((b / W) | 0)); };
  function grieve(P, a, b, why, w, e, text) {
    if (!a || !b || a === b) return;
    const G = book(P).g, k = key(a, b), L = G[k] || (G[k] = []);
    const same = L.find(x => x.why === why && P.year - x.y < 10);
    if (same) { same.w += w; same.y = P.year; if (e) same.e = e; if (text) same.t = text; }
    else L.push({ why, w, y: P.year, e: e || 0, t: text || '' });
    L.sort((x, y) => y.w - x.w); if (L.length > 12) L.length = 12;
  }
  const total = (P, a, b) => (book(P).g[key(a, b)] || []).reduce((t, x) => t + x.w, 0);
  const allied = (P, a, b) => book(P).allies.some(x => !x.end && pk(x.a, x.b) === pk(a, b));
  const inTruce = (P, a, b) => book(P).truces.some(x => x.until > P.year && pk(x.a, x.b) === pk(a, b));
  const atWar = (P, a, b) => (P.wars || []).some(w => !w.ended && pk(w.a, w.b) === pk(a, b));
  /** The stock a people comes from: the people it split from, followed back (a lineage of its own when it split from none). */
  const stock = sp => { let x = sp, n = 0; const P0 = stock.P; while (x && x.peopleOf && n++ < 20) { const up = P0 && (P0.animals || []).find(a => a.id === x.peopleOf.id); if (!up) return 'g' + x.peopleOf.id; x = up; } return x ? x.id : 0; };
  const married = (P, a, b) => book(P).marriages.some(m => m.until > P.year && pk(m.a, m.b) === pk(a, b));
  const alliesOf = (P, a) => book(P).allies.filter(x => !x.end && (x.a === a || x.b === a)).map(x => (x.a === a ? x.b : x.a));
  /* What one realm suffers at another's hands, told by society.js as it happens (not read back from the ledger, so the world is the same with the
     ledger off; the entry id, when there is one, is kept so a war can name the event). */
  function onRaid(P, X, Y, won, eid) { if (OFF.all || !X.realm || !Y.realm || X.realm === Y.realm) return; grieve(P, 'r' + Y.realm, 'r' + X.realm, 'raids', WEIGHT.raid + (won > 0 ? WEIGHT.through : 0), eid, 'raids by them'); }
  function onTaken(P, from, taker, how, eid, text) { if (OFF.all || !from || !taker || from === taker) return; grieve(P, 'r' + from, 'r' + taker, how === 'sack' ? 'sack' : 'lost', WEIGHT[how === 'sack' ? 'sack' : 'conquest'], eid, text); }
  function onFamine(P, S, st, eid) {
    if (OFF.all || !st.realm) return;
    let best = null, bf = 0;
    for (const o of S) { if (!o.realm || o.realm === st.realm || dist(P, o.k, st.k) > 10) continue; const f = o.food || 0; if (f > bf) { bf = f; best = o; } }
    if (best && bf > 0.5) grieve(P, 'r' + st.realm, 'r' + best.realm, 'envy', WEIGHT.envy, eid, `famine at ${st.name} while ${best.name} had full stores`);
  }
  /** One year (or one clock step) of diplomacy. H: byId, might, wallLevel, warNote, rev, boldOf. */
  function year(P, S, yrs, long, H) {
    if (OFF.all) return;
    const D = book(P), Lg = Ledger_(), R = (P.realms || []).filter(r => S.some(s => s.realm === r.id)); stock.P = P;
    /* grievances fade */
    const fade = Math.pow(0.5, Math.min(yrs, 400) / HALF);
    for (const k of Object.keys(D.g)) { const L = D.g[k].filter(x => (x.w *= fade) >= 0.05); if (L.length) D.g[k] = L; else delete D.g[k]; }
    const seatOf = r => S.find(s => s.id === r.seat) || S.find(s => s.realm === r.id);
    const spOf = r => H.byId.get(r.sp);
    const strength = r => S.filter(s => s.realm === r.id).reduce((t, s) => t + H.might(s, H.byId.get(s.sp) || spOf(r)), 0);
    const near = (a, b) => { const x = seatOf(a), y = seatOf(b); return x && y && dist(P, x.k, y.k) <= REACH; };
    const byKey = new Map(R.map(r => [rk(r), r]));
    /* tribute: paid each year, and resented */
    for (const t of D.tribute) {
      if (t.until <= P.year) continue;
      const a = byKey.get(t.from), b = byKey.get(t.to); if (!a || !b) { t.until = P.year; continue; }
      const amt = Math.min(Math.max(0, a.purse || 0), TRIBUTE * (a.tribute || 0) * Math.min(yrs, 50));
      a.purse = (a.purse || 0) - amt; b.purse = (b.purse || 0) + amt; t.paid = (t.paid || 0) + amt;
      grieve(P, t.from, t.to, 'tribute', WEIGHT.tribute * Math.min(yrs, 50), t.e, `tribute paid to the ${b.name}`);
    }
    /* land: where two realms' towns stand so close their fields meet, each wants the other gone; more so when hungry */
    const rad = st => Math.round(Math.min(7, 2 + Math.sqrt(st.size || 0) / 30));
    for (const a of R) {
      const mine = S.filter(s => s.realm === a.id), hungry = mine.reduce((t, s) => t + (s.short || 0), 0) / Math.max(1, mine.length);
      for (const b of R) {
        if (b === a || !near(a, b)) continue;
        let n = 0; for (const A of mine) for (const B of S) if (B.realm === b.id && dist(P, A.k, B.k) <= rad(A) + rad(B)) n++;
        if (n) grieve(P, rk(a), rk(b), 'land', (deep() ? 0.05 : 0.02) * Math.min(5, n) * (1 + 3 * clamp(hungry, 0, 1)) * Math.min(yrs, 20), 0, `their towns crowd ours: ${n} place${n > 1 ? 's' : ''} where the fields meet`);
      }
    }
    /* ambition: a ruler who wants to rise or grow rich, beside a much weaker neighbour */
    for (const a of R) {
      const seat = seatOf(a), L = seat && P.animals && Persons_().leaderOf ? Persons_().leaderOf(P, seat) : null, goal = L && L.goal;
      if (!(goal === 'rise' || goal === 'enrich') || (a.conc || 0) < 0.35) continue;
      const sa = strength(a);
      for (const b of R) if (b !== a && near(a, b) && sa > 2 * strength(b)) grieve(P, rk(a), rk(b), 'ambition', WEIGHT.ambition * Math.min(yrs, 20), 0, `${L.nm} wanted ${goal === 'rise' ? 'to rise above them' : 'their wealth'}`);
    }
    if (long && !(deep() && yrs <= 20)) return; /* in deep time wars are fought as raids; grievances still gather and fade (build 79: at the history pace, 10 years a step, realms still declare wars) */
    /* war: grievance weighed by strength and boldness */
    for (const a of R) {
      const sa = spOf(a), seat = seatOf(a); if (!sa || !seat || !sa.skills.language) continue;
      for (const b of R) {
        if (b === a || !near(a, b) || allied(P, rk(a), rk(b)) || inTruce(P, rk(a), rk(b)) || atWar(P, rk(a), rk(b))) continue;
        const G = total(P, rk(a), rk(b)); if (G < 1) continue;
        const foeAll = strength(b) + alliesOf(P, rk(b)).reduce((t, k) => t + (byKey.get(k) ? strength(byKey.get(k)) : 0), 0);
        const ratio = clamp(strength(a) / Math.max(1, foeAll), 0.2, 4), bold = H.boldOf(sa);
        const rate = (deep() ? 0.03 : 0.01) * G * ratio * (0.5 + bold) * (ratio < 0.7 ? 0.3 : 1) * (deep() && married(P, rk(a), rk(b)) ? 0.3 : 1); /* build 75: kin by marriage are slower to fight */
        if (P.rand() >= 1 - Math.exp(-rate * Math.min(yrs, 30))) continue;
        declare(P, S, H, a, b, G, ratio, bold, byKey, seatOf, spOf);
      }
    }
    /* a worn-down side sues for peace */
    for (const w of P.wars || []) {
      if (w.ended || w.sue || P.year - w.year < 10) continue;
      const gA = w.takenA * 3 + w.wonA, gB = w.takenB * 3 + w.wonB;
      if (Math.abs(gA - gB) >= 4 && P.year - w.year >= 10) w.sue = P.year;
    }
    /* alliances: a shared grievance and a shared tongue */
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j], ka = rk(a), kb = rk(b);
      if (!near(a, b) || atWar(P, ka, kb)) continue;
      const cur = D.allies.find(x => !x.end && pk(x.a, x.b) === pk(ka, kb));
      const fallOut = total(P, ka, kb) + total(P, kb, ka);
      let shared = null, sv = 0;
      for (const c of R) { if (c === a || c === b) continue; const kc = rk(c), v = Math.min(total(P, ka, kc) + (atWar(P, ka, kc) ? 2 : 0), total(P, kb, kc) + (atWar(P, kb, kc) ? 2 : 0)); if (v > sv) { sv = v; shared = c; } }
      if (cur) {
        if (fallOut > 3) { cur.end = P.year; cur.how = 'broken';
          Lg.add(P, 'alliance', { text: `The alliance of the ${a.name} and the ${b.name} broke`, p: a.sp, pn: a.name, q: b.sp, qn: b.name, c: [Lg.F('grievance', fallOut, 'grievances between them')], d: { end: 1 } });
          grieve(P, ka, kb, 'betrayal', WEIGHT.betrayal, 0, 'the alliance broke'); grieve(P, kb, ka, 'betrayal', WEIGHT.betrayal, 0, 'the alliance broke'); }
        else if (sv < 0.5 && P.year - cur.since >= 80) { cur.end = P.year; cur.how = 'lapsed';
          Lg.add(P, 'alliance', { text: `The alliance of the ${a.name} and the ${b.name} lapsed, its old enemy long quiet`, p: a.sp, pn: a.name, q: b.sp, qn: b.name, c: [Lg.F('years', P.year - cur.since, 'years it held')], d: { end: 1 } }); }
        continue;
      }
      if (!shared || sv < 1 || fallOut > 1) continue;
      const pa = spOf(a), pb = spOf(b), und = pa && pb ? (pa === pb ? 1 : (pa.under && pa.under[pb.id]) || 0) : 0;
      if (und < 0.25) continue;
      if (P.rand() >= 1 - Math.exp(-0.03 * sv * Math.min(yrs, 30))) continue;
      const ga = (D.g[key(ka, rk(shared))] || [])[0], gb = (D.g[key(kb, rk(shared))] || [])[0];
      const id = Lg.add(P, 'alliance', { text: `The ${a.name} and the ${b.name} made an alliance against the ${shared.name}`, p: a.sp, pn: a.name, q: b.sp, qn: b.name,
        c: [ga && ga.e ? Lg.E(ga.e, ga.t || 'what the ' + shared.name + ' did to the ' + a.name) : Lg.W(`the ${a.name} had a grievance against the ${shared.name}`),
          gb && gb.e ? Lg.E(gb.e, gb.t || 'what the ' + shared.name + ' did to the ' + b.name) : Lg.W(`the ${b.name} had a grievance against the ${shared.name}`),
          Lg.F('shared', sv, 'their shared grievance'), Lg.F('under', und, 'how well they understand each other')], d: { against: shared.id } });
      D.allies.push({ a: ka, b: kb, since: P.year, against: rk(shared), e: id });
      if (H.rev) { H.rev(a, `Made an alliance with the ${b.name} against the ${shared.name}`); H.rev(b, `Made an alliance with the ${a.name} against the ${shared.name}`); }
    }
    if (deep()) {
      /* envoys: neighbours at peace who understand each other send envoys, and small grievances between them soften (3% a year) */
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        const a = R[i], b = R[j], ka = rk(a), kb = rk(b); if (!near(a, b) || atWar(P, ka, kb)) continue;
        const pa = spOf(a), pb = spOf(b), und = pa && pb ? (pa === pb ? 1 : (pa.under && pa.under[pb.id]) || 0) : 0; if (und < 0.25) continue;
        const soften = Math.pow(0.97, Math.min(yrs, 30)); /* words mend small wrongs (raids, envy, tribute), not lost towns, crowded fields or a ruler's ambition */
        for (const k of [key(ka, kb), key(kb, ka)]) for (const g of D.g[k] || []) if (g.why === 'raids' || g.why === 'envy' || g.why === 'tribute') g.w *= soften;
        const pkk = pk(ka, kb); if (!D.envoys[pkk]) { D.envoys[pkk] = P.year;
          Lg.add(P, 'envoy', { text: `The ${a.name} and the ${b.name} began to send envoys to each other`, p: a.sp, pn: a.name, q: b.sp, qn: b.name, c: [Lg.F('under', und, 'how well they understand each other'), Lg.W('they were neighbours at peace')] }); }
      }
      const houseOf = r => { if (r.house) return r.house; const st = seatOf(r), L = st && (st.hh || []).slice().sort((x, y) => (y.w || 0) - (x.w || 0))[0]; return L ? L.nm : ''; };
      /* marriages: two ruling houses, allied or at truce, wed; for 60 years the kin by marriage fight less */
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        const a = R[i], b = R[j], ka = rk(a), kb = rk(b);
        const ha = houseOf(a), hb = houseOf(b); /* build 80c: a realm without a hereditary house still has a leading family: the richest line at its seat */
        if (!ha || !hb || ha === hb || married(P, ka, kb) || atWar(P, ka, kb) || !(allied(P, ka, kb) || inTruce(P, ka, kb))) continue;
        if (stock(spOf(a)) !== stock(spOf(b))) continue; /* build 80c: ruling houses wed only within one stock (kin peoples), never across kinds */
        if (P.rand() >= 1 - Math.exp(-0.02 * Math.min(yrs, 30))) continue;
        const why = allied(P, ka, kb) ? 'to bind their alliance' : 'to keep the peace after their war';
        D.marriages.push({ a: ka, b: kb, year: P.year, until: P.year + 60 });
        Lg.add(P, 'marriage', { text: `The house of ${ha} of the ${a.name} and the house of ${hb} of the ${b.name} were joined by a marriage, ${why}`, p: a.sp, pn: a.name, q: b.sp, qn: b.name, c: [Lg.W(why)] });
        if (H.rev) { H.rev(a, `A marriage joined the house of ${ha} to the house of ${hb} of the ${b.name}`); H.rev(b, `A marriage joined the house of ${hb} to the house of ${ha} of the ${a.name}`); }
      }
      /* leagues: realms allied against the same enemy are one league */
      const by = {};
      for (const x of D.allies) if (!x.end && x.against) (by[x.against] = by[x.against] || new Set()).add(x.a).add(x.b);
      D.leagues = Object.entries(by).filter(([, m]) => m.size >= 3).map(([against, m]) => ({ against, members: [...m].sort() }));
      for (const L of D.leagues) { const kk = L.against + ':' + L.members.join(','); if (!(D.leagueSeen || (D.leagueSeen = {}))[kk]) { D.leagueSeen[kk] = P.year; const names = L.members.map(k => (byKey.get(k) || {}).name).filter(Boolean);
        const foe = byKey.get(L.against); Lg.add(P, 'alliance', { text: `${names.join(', ')} stood together as a league against the ${foe ? foe.name : 'enemy'}`, c: [Lg.F('members', names.length, 'realms in the league')], d: { league: 1 } }); } }
      D.marriages = D.marriages.filter(m => m.until > P.year);
    }
    if (D.allies.length > 60) D.allies = D.allies.filter(x => !x.end).concat(D.allies.filter(x => x.end).slice(-20));
    D.truces = D.truces.filter(x => x.until > P.year);
    D.tribute = D.tribute.filter(x => x.until > P.year);
  }
  /** Go to war: the war is the society's (warNote), its reasons and aim are ours. */
  function declare(P, S, H, a, b, G, ratio, bold, byKey, seatOf, spOf, ally) {
    const Lg = Ledger_(), seat = seatOf(a), sa = spOf(a), sb = spOf(b), L = book(P).g[key(rk(a), rk(b))] || [];
    const lost = L.find(x => x.why === 'lost' || x.why === 'sack'), land = L.find(x => x.why === 'envy' || x.why === 'land'), raid = L.find(x => x.why === 'raids');
    const theirs = S.filter(s => s.realm === b.id);
    let target = null, aim = '';
    if (ally) { target = theirs.slice().sort((x, y) => dist(P, seat.k, x.k) - dist(P, seat.k, y.k))[0]; aim = `to stand by the ${ally.name}`; }
    else if (lost) { target = theirs.find(s => lost.t && (lost.t.startsWith(s.name + ' was ') || lost.t === s.name)) /* build 103: the very town (a name inside another, Mar in Marek, no longer matches) */ || theirs.slice().sort((x, y) => dist(P, seat.k, x.k) - dist(P, seat.k, y.k))[0]; aim = lost.why === 'sack' ? 'to avenge a sacked town' : `to take back ${target ? target.name : 'what was lost'}`; }
    else if (land) { target = theirs.slice().sort((x, y) => (y.food || 0) - (x.food || 0))[0]; aim = `to take ${target ? target.name + ' and its fields' : 'land'}`; }
    else if (raid) { target = theirs.slice().sort((x, y) => dist(P, seat.k, x.k) - dist(P, seat.k, y.k))[0]; aim = 'to put an end to their raids'; }
    else { target = theirs.slice().sort((x, y) => (x.size || 0) - (y.size || 0))[0]; aim = L[0] && L[0].why === 'tribute' ? 'to throw off the tribute' : 'out of ambition'; }
    if (!target || !sa || !sb) return null;
    const before = (P.wars || []).length;
    H.warNote(seat, target, sa, sb, 0, 0);
    const w = (P.wars || []).find(x => !x.ended && pk(x.a, x.b) === pk(rk(a), rk(b)));
    if (!w || (P.wars || []).length === before && w.reasons) return w;
    w.aim = aim; w.declared = rk(a); w.target = target.id; w.targetName = target.name; w.reasons = L.slice(0, 4).map(x => ({ why: x.why, w: +x.w.toFixed(2), e: x.e, t: x.t }));
    const e = Lg.last(P, x => x.k === 'war' && x.d && x.d.war === w.id);
    if (e) {
      e.text = `The ${a.name} went to war with the ${b.name}, ${aim}`;
      e.c = [].concat(ally ? [Lg.W(`bound by their alliance with the ${ally.name}`)] : [],
        L.slice(0, 4).map(x => (x.e ? Lg.E(x.e, x.t || x.why) : Lg.W(x.t || x.why))),
        [Lg.F('grievance', G, `the ${a.name}'s grievances against the ${b.name}`), Lg.F('ratio', ratio, 'their strength against the enemy and its allies', '×'), Lg.F('bold', bold, `the ${sa.name}'s boldness`)]);
      e.d = Object.assign(e.d || {}, { aim, declared: rk(a) });
    }
    if (H.rev) H.rev(a, `Went to war with the ${b.name}, ${aim}`);
    /* allies are drawn in: the enemy's allies stand by it, and ours by us */
    if (!ally) {
      for (const k of alliesOf(P, rk(b))) { const c = byKey.get(k); if (c && c !== a && !atWar(P, rk(c), rk(a)) && P.rand() < 0.7) declare(P, S, H, c, a, 0, 1, 0.5, byKey, seatOf, spOf, b); }
      for (const k of alliesOf(P, rk(a))) { const c = byKey.get(k); if (c && c !== b && !atWar(P, rk(c), rk(b)) && P.rand() < 0.7) declare(P, S, H, c, b, 0, 1, 0.5, byKey, seatOf, spOf, a); }
    }
    return w;
  }
  /** The terms a war ends with (called by society's endWars). Returns words for the ledger, and records truce and tribute. */
  function peace(P, w, gainA, gainB) {
    if (OFF.all) return '';
    const D = book(P), d = gainA - gainB, Lg = Ledger_();
    const lead = w.sue && deep() ? 2 : 3; /* build 75: a side that sued for peace pays even after a narrower defeat */
    const winner = d >= lead ? w.a : d <= -lead ? w.b : null, loser = winner ? (winner === w.a ? w.b : w.a) : null;
    /* build 82: terms follow what the war was for. A town fought over that the attackers now hold is theirs by the peace; attackers who failed pay */
    let ceded = '';
    if (deep() && w.declared && w.target) {
      const st = (P.settlements || []).find(x => x.id === w.target), att = w.declared, def = att === w.a ? w.b : w.a;
      if (st && 'r' + st.realm === att) ceded = `${st.name} passed to the ${att === w.a ? w.an : w.bn}`;
      else if (st && winner === def) { D.tribute.push({ from: att, to: def, until: P.year + 30, war: w.id }); D.truces.push({ a: w.a, b: w.b, until: P.year + TRUCE_WIN, war: w.id }); return (w.terms = `the attackers, the ${att === w.a ? w.an : w.bn}, failed ${w.aim || 'in their aim'} and paid a tenth of their income for 30 years; a truce of ${TRUCE_WIN}`); }
    }
    if (winner && loser && winner[0] === 'r' && loser[0] === 'r') {
      const e = Lg.last(P, x => x.k === 'war' && x.d && x.d.war === w.id);
      D.tribute.push({ from: loser, to: winner, until: P.year + TRIBUTE_YEARS, e: e ? e.id : 0, war: w.id });
      D.truces.push({ a: w.a, b: w.b, until: P.year + TRUCE_WIN, war: w.id });
      w.terms = `${ceded ? ceded + '; ' : ''}the ${winner === w.a ? w.bn : w.an} to pay a tenth of their income to the ${winner === w.a ? w.an : w.bn} for ${TRIBUTE_YEARS} years, and a truce of ${TRUCE_WIN}`;
    } else {
      D.truces.push({ a: w.a, b: w.b, until: P.year + TRUCE_EVEN, war: w.id });
      w.terms = `${ceded ? ceded + '; ' : ''}a truce of ${TRUCE_EVEN} years`;
    }
    return w.terms;
  }
  /** Is there an alliance between the realms of two towns? (society.js leaves allies out of each other's raids) */
  function friends(P, A, B) { return !OFF.all && !!A.realm && !!B.realm && allied(P, 'r' + A.realm, 'r' + B.realm); }
  /** Realm pairs at a declared war (society.js lets their towns raid each other even if their peoples trade and share stories). */
  function declaredPairs(P) { return OFF.all ? [] : (P.wars || []).filter(w => !w.ended && w.declared && w.a[0] === 'r' && w.b[0] === 'r').map(w => [+w.a.slice(1), +w.b.slice(1)]); }
  /** For cards: a realm's allies, truces, tribute, and its strongest grievances. */
  function card(P, R) {
    const D = book(P), k = 'r' + R.id, name = kk => { const r = (P.realms || []).find(x => 'r' + x.id === kk); return r ? r.name : kk; };
    return {
      allies: alliesOf(P, k).map(name),
      truces: D.truces.filter(x => x.until > P.year && (x.a === k || x.b === k)).map(x => ({ with: name(x.a === k ? x.b : x.a), until: x.until })),
      pays: D.tribute.filter(x => x.until > P.year && x.from === k).map(x => ({ to: name(x.to), until: x.until })),
      gets: D.tribute.filter(x => x.until > P.year && x.to === k).map(x => ({ from: name(x.from), until: x.until })),
      leagues: (D.leagues || []).filter(L => L.members.includes(k)).map(L => ({ against: name(L.against), with: L.members.filter(x => x !== k).map(name) })),
      married: D.marriages.filter(m => m.until > P.year && (m.a === k || m.b === k)).map(m => name(m.a === k ? m.b : m.a)),
      grievances: Object.keys(D.g).filter(g => g.startsWith(k + '>')).map(g => ({ against: name(g.split('>')[1]), w: +total(P, k, g.split('>')[1]).toFixed(2), top: D.g[g][0] && (D.g[g][0].t || D.g[g][0].why) })).sort((x, y) => y.w - x.w)
    };
  }
  const api = { OFF, deep, married, WEIGHT, onRaid, onTaken, onFamine, year, peace, friends, declaredPairs, card, grieve, total, book };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Diplomacy = api;
})(typeof window !== 'undefined' ? window : globalThis);
