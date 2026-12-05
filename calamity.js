/* Spore 2 — calamities and how peoples meet them (build 86).
 *
 * The planet already has fire mountains (sim.js: volc, where plates meet and hot spots rise), great rivers (flow) and lean years (a town's
 * harvest against its usual, society.js). Here they strike towns, and the town's people answer as their ways allow:
 *  - A fire mountain wakes near a town on volcanic ground (a chance each year that grows with how volcanic the ground is and the planet's
 *    volcanism). Some die; a building may fall; ash dims the sun a little.
 *  - A great river bursts its banks (a chance that grows with the river's size). Fields and a few lives are lost.
 *  - A drought: the harvest falls below seven tenths of a usual year.
 * Each is written in the ledger with its measured cause, remembered (a memory that becomes a telling), and answered:
 *  - flee: a share goes to the nearest town of their people (ledger 'migrated');
 *  - rebuild: a town with a treasury or rich lines rebuilds what fell;
 *  - pray: a people with lore or a rite place prays (worship then weighs more in what they build next, works.js);
 *  - store: after a drought or a flood, stores weigh more in what they build next (works.js), so the next lean year finds them ready.
 * Chances come from a private stream (a hash of the planet's seed, the year and the town), never the planet's random stream.
 * Only at history pace (30 years a step or less). Switched off by Calamity.OFF.all.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const LedgerF = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : node ? require('./ledger.js') : null);
  const MemF = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : node ? require('./memory.js') : null);
  const Pers = () => (typeof globalThis.Persons !== 'undefined' ? globalThis.Persons : node ? require('./persons.js') : null);
  const OFF = { all: false };
  const mix = x => { x = (x ^ (x >>> 16)) >>> 0; x = Math.imul(x, 0x7feb352d) >>> 0; x = (x ^ (x >>> 15)) >>> 0; x = Math.imul(x, 0x846ca68b) >>> 0; return (x ^ (x >>> 16)) >>> 0; };
  const stream = (a0) => { let a = a0 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const near = (P, k) => { const W = P.W, H = P.H, i = k % W, j = (k / W) | 0, o = [k]; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const jj = j + dj; if (jj >= 0 && jj < H) o.push(jj * W + ((i + di + W) % W)); } return o; };
  const dist = (P, a, b) => { const W = P.W, di = Math.abs((a % W) - (b % W)); return Math.hypot(Math.min(di, W - di), ((a / W) | 0) - ((b / W) | 0)); };
  /** How volcanic a town's ground is (0..1): the most volcanic of its tile and the four around it. */
  const fire = (P, k) => (P.volc ? Math.max(...near(P, k).map(q => P.volc[q] || 0)) : 0);
  /** How great the river by a town is (m³/s): the largest flow on its tile and the four around it. */
  const river = (P, k) => (P.flow ? Math.max(...near(P, k).map(q => (P.elev[q] > 0 ? P.flow[q] || 0 : 0))) : 0);
  /** Chances a year: a fire mountain wakes; a great river floods. */
  const pErupt = (P, k) => { const v = fire(P, k); return v > 0.3 ? 0.002 * ((v - 0.3) / 0.7) * Math.min(3, (P.p && P.p.volcanism) || 1) : 0; };
  const pFlood = (P, k) => { const f = river(P, k); return f > 1500 ? 0.006 * Math.min(1, (f - 1500) / 6000) : 0; };
  const WORDS = { eruption: 'the fire mountain', deluge: 'the great flood', drought: 'the drought' };
  /** Once a year, after the year's history (society.js). byId: people by id. */
  function year(P, S, yrs, byId) {
    if (OFF.all || !S || !S.length || yrs > 30) return;
    const Lg = LedgerF(), seed = (P.p && P.p.seed) | 0, dry = new Map();
    for (const st of S.slice()) {
      const sp = byId.get(st.sp);
      if (!sp || !sp.land || !sp.skills || !sp.skills.language || !(st.size > 0)) continue;
      const r = stream(mix((seed ^ mix(Math.imul(P.year | 0, 0x9e3779b9) ^ Math.imul(st.id | 0, 0x85ebca6b))) >>> 0));
      const y = Math.max(1, yrs);
      let kind = null, cause = [];
      const pe = pErupt(P, st.k), pf = pFlood(P, st.k);
      if (pe > 0 && r() < 1 - Math.pow(1 - pe, y)) { kind = 'eruption'; cause = [Lg.F('volc', fire(P, st.k), 'how volcanic its ground is (0 to 1)'), Lg.F('volcanism', (P.p && P.p.volcanism) || 1, "the planet's volcanism against Earth's", '×')]; }
      else if (pf > 0 && r() < 1 - Math.pow(1 - pf, y)) { kind = 'deluge'; cause = [Lg.F('flow', river(P, st.k), 'the river beside it', ' m³/s')]; }
      else if (st.harv !== undefined && st.harv < 0.6 && sp.skills.farming && !(st.calam && st.calam.k === 'drought' && P.year - st.calam.y < 5)) { (dry.get(sp) || dry.set(sp, []).get(sp)).push(st); continue; }
      if (!kind) continue;
      strike(P, S, st, sp, kind, cause, r, byId);
    }
    /* a drought is a people's: one entry for all its towns whose harvest failed this year, and one answer */
    for (const [sp, towns] of dry) {
      const n = S.filter(x => x.sp === sp.id).length; /* a lean year at one town is bad luck; a drought is when it spreads, or cuts the harvest below half */
      if (towns.length >= Math.max(3, 0.25 * n) || towns.some(x => x.harv < 0.45)) drought(P, sp, towns.sort((a, b) => a.harv - b.harv));
    }
  }
  function drought(P, sp, towns) {
    const Lg = LedgerF(), M = MemF(), st = towns[0], mean = towns.reduce((t, x) => t + x.harv, 0) / towns.length;
    const names = towns.slice(0, 3).map(x => x.name).join(', ') + (towns.length > 3 ? ` and ${towns.length - 3} more` : '');
    const id = Lg.add(P, 'drought', { text: `A drought struck the ${sp.name}: harvests at ${names} fell to about ${Math.round(mean * 100)}% of a usual year`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.F('harvest', mean, 'the harvest against a usual year', '×'), Lg.F('towns', towns.length, 'towns whose harvest failed')], d: { towns: towns.length, mean } });
    M && M.remember(P, sp, 'calamity', `the drought at ${st.name}`, 0.4 + 0.1 * Math.min(6, towns.length));
    const pray = !!(sp.lore || towns.some(x => x.works && x.works.worship) || (sp.beliefs && sp.beliefs.length));
    for (const x of towns) x.calam = { k: 'drought', y: P.year, store: true, pray };
    Lg.add(P, 'answered', { text: `The ${sp.name} ${pray ? 'prayed for rain and ' : ''}began to store against the next drought`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.E(id, 'the drought'), pray ? Lg.W(sp.lore ? 'they keep the old stories' : 'they have a rite place') : null] });
  }
  function strike(P, S, st, sp, kind, cause, r, byId) {
    const Lg = LedgerF(), M = MemF(), R = (P.realms || []).find(q => q.id === st.realm), was = st.size;
    let hit = 0, fell = '';
    if (kind === 'eruption') {
      hit = 0.04 + 0.16 * r();
      const parts = (st.parts || []).filter(p => !p.ruin && p.kind !== 'house');
      if (parts.length && r() < 0.5) { const p = parts[Math.floor(r() * parts.length)]; p.ruin = P.year; fell = p.name || p.kind; }
      P.dust = Math.min(1, (P.dust || 0) + 0.01 + 0.02 * hit); /* ash in the sky dims the sun for a year or two (sim.js) */
    } else if (kind === 'deluge') hit = 0.01 + 0.04 * r();
    else hit = 0;
    const dead = Math.round(was * hit);
    const D = P._demog?.();
    if (dead > 0) {
      if (D && st.dem) D.remove(st, dead);
      else st.size = Math.max(1, was - dead);
    }
    const what = kind === 'eruption' ? `The fire mountain above ${st.name} woke` : kind === 'deluge' ? `The river burst its banks at ${st.name}` : `A drought at ${st.name}: the harvest was ${Math.round((st.harv || 0) * 100)}% of a usual year`;
    const id = Lg.add(P, kind, { text: `${what}${dead > 0 ? `: about ${dead} of the ${sp.name} died` : ''}${fell ? `, and the ${fell} fell` : ''}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: cause, d: { dead, hit } });
    M && M.remember(P, sp, 'calamity', `${WORDS[kind]} at ${st.name}`, kind === 'drought' ? 0.6 : 1 + 3 * hit);
    /* the answers: each people answers as its ways allow, and the answer is recorded with why */
    const answers = [], C = [Lg.E(id, what)];
    const rich = (st.hh || []).reduce((t, h) => t + Math.max(0, h.w || 0), 0), canPay = (R && (R.purse || 0) > 2) || rich > 5;
    const pray = !!(sp.lore || (st.works && st.works.worship) || (sp.beliefs && sp.beliefs.length));
    const flee0 = kind === 'eruption' ? hit > 0.1 || !canPay : kind === 'deluge' ? (st.calam && st.calam.k === 'deluge' && P.year - st.calam.y < 30) : false;
    const Ps = Pers(), lead = Ps ? Ps.staysPut(P, st, sp, kind, hit, !!flee0) : { d: 0, p: null }; /* build 107: the leader's network can hold them or lead them out */
    const flee = lead.d > 0 ? false : lead.d < 0 ? true : !!flee0;
    if (lead.d && lead.p) C.push(Lg.W(`${lead.p.nm} ${lead.d > 0 ? 'would not leave' : 'led them out'}`));
    if (flee) {
      const to = S.filter(o => o !== st && o.sp === st.sp && (kind !== 'eruption' || fire(P, o.k) < 0.3) && (kind !== 'deluge' || river(P, o.k) < 1500)).sort((a, b) => dist(P, a.k, st.k) - dist(P, b.k, st.k))[0];
      const n = Math.round(st.size * (kind === 'eruption' ? 0.3 : 0.15));
      const blocked = () => Lg.add(P, 'migration-blocked', { text: 'Calamity flight crossed the demographic boundary', p: sp.id, t: st.id, x: to.id });
      if (to && n > 0 && (!D || D.flight(st, to, n, sp, kind, blocked))) {
        if (!D) { st.size -= n; to.size = (to.size || 0) + n; }
        Lg.add(P, 'migrated', { text: `About ${n} of the ${sp.name} fled ${WORDS[kind]} at ${st.name} to ${to.name}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, x: to.id, xn: to.name, q: sp.id, qn: sp.name, c: C.concat([kind === 'deluge' ? Lg.W('the river had flooded them before, within living memory') : Lg.F('dead', hit, 'the share who died', '')]), d: { n } });
        answers.push(`fled to ${to.name}`);
      } else if (kind === 'deluge') answers.push('moved their houses to higher ground');
    }
    if (fell && canPay) {
      const p = (st.parts || []).find(q => q.ruin === P.year && (q.name || q.kind) === fell);
      if (p) { delete p.ruin; if (R) R.purse = Math.max(0, (R.purse || 0) - 1); } /* build 103: paid only when something is rebuilt */
      answers.push(`rebuilt the ${fell}${R ? ' from the treasury of the ' + R.name : ' at the rich lines\' cost'}`);
    } else if (kind !== 'drought' && canPay && !flee) answers.push('rebuilt what was lost');
    if (pray) answers.push(kind === 'drought' ? 'prayed for rain' : kind === 'eruption' ? 'made offerings to the mountain' : 'made offerings to the river');
    const store = kind !== 'eruption';
    if (store) answers.push('began to store food against the next flood');
    st.calam = { k: kind, y: P.year, store, pray };
    if (answers.length) Lg.add(P, 'answered', { text: `At ${st.name} the ${sp.name} ${answers.join(', ')}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: C.concat([canPay ? Lg.W(R ? 'their rulers could pay' : 'their rich lines could pay') : null, pray ? Lg.W(sp.lore ? 'they keep the old stories' : 'they have a rite place') : null]) });
    return { kind, dead, fell, answers };
  }
  /** How much more a town wants stores, or worship, after a calamity (works.js). */
  const storeNeed = (P, s) => (s.calam && s.calam.store && P.year - s.calam.y < 40 ? 1.5 : 0);
  const prayNeed = (P, s) => (s.calam && s.calam.pray && P.year - s.calam.y < 40 ? 0.6 : 0);
  const api = { year, strike, storeNeed, prayNeed, fire, river, pErupt, pFlood, OFF };
  if (node) module.exports = api;
  else root.Calamity = api;
})(typeof window !== 'undefined' ? window : globalThis);
