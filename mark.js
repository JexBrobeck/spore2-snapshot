/* Spore 2 — the peoples' mark on the planet (build 85).
 *
 * The planet has long shaped its peoples. Now they shape it back, through the fields the planet already has:
 *  - Cleared forest. Towns already cut back the tall growth around them (sim.js). Here the carbon in that wood goes into the air: about 25
 *    tonnes for each new mouth a farming town feeds, scaled by how wooded its ground was (Earth: about 150 billion tonnes of carbon from land
 *    clearing as five billion people were added, 1850–2000). It is added to the air's CO2 a whole part per million at a time, so a world whose
 *    peoples are too few to matter is exactly as it was.
 *  - Smoke. Kilns, forges and coal fires put soot and sulphate in the air, which shades the ground: about −0.1 W/m² for each billion tonnes of
 *    carbon burned a year (Earth's aerosols, roughly −1 W/m² against ~10 GtC/yr), a little from metalworking towns. Below 0.05 W/m² it is nothing.
 *  - The rising sea. When the sea rises (sim.js: ice sheets melting), towns near the shore measure it and answer: those that can raise dikes,
 *    which hold back the sea (sim.js lets a diked town stand below sea level); the rest send people to higher towns of their own people; and
 *    every people that saw it remembers the flood, which becomes a telling.
 *  Gentle by default; the strong setting (P.markStrong) makes each four times greater, and the flight from the coast larger.
 *  Fully switched off by Mark.OFF.all.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const LedgerF = () => (typeof globalThis.Ledger !== 'undefined' ? globalThis.Ledger : node ? require('./ledger.js') : null);
  const MemF = () => (typeof globalThis.Memory !== 'undefined' ? globalThis.Memory : node ? require('./memory.js') : null);
  const OFF = { all: false };
  const GTC_PER_PPM = 2.12, AIRBORNE = 0.45, T_PER_HEAD = 25;
  const strength = P => (P.markStrong ? 4 : 1);
  /** How wooded a town's ground is: tall plants on its tile and the four around it, 0..1. */
  function wooded(P, k) {
    const W = P.W, H = P.H, i = k % W, j = (k / W) | 0;
    let s = 0, n = 0;
    for (const [di, dj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const jj = j + dj; if (jj < 0 || jj >= H) continue;
      const q = jj * W + ((i + di + W) % W); if (P.elev[q] <= 0) continue;
      let c = 0; for (const pl of P.species || []) if (pl.g && pl.g.h > 0.35) c += pl.cover[q] || 0;
      s += Math.min(1, c); n++;
    }
    return n ? s / n : 0;
  }
  const coastal = (P, k) => { const W = P.W, H = P.H, i = k % W, j = (k / W) | 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const jj = j + dj; if (jj < 0 || jj >= H) continue; if (P.elev[jj * W + ((i + di + W) % W)] <= 0) return true; } return false; };
  const dist = (P, a, b) => { const W = P.W, di = Math.abs((a % W) - (b % W)); return Math.hypot(Math.min(di, W - di), ((a / W) | 0) - ((b / W) | 0)); };
  /** Once a year, after the year's history (society.js). byId: people by id. */
  function year(P, S, yrs, byId) {
    if (OFF.all || !S || !S.length) return;
    const farming = S.filter(st => { const sp = byId.get(st.sp); return sp && sp.skills && sp.skills.farming; });
    if (!farming.length && !P.mark) return; /* nothing to mark yet: the planet is as it was */
    const mk = P.mark || (P.mark = { c: 0, tot: 0, ppm: 0, f: 0, sea: P.seaLevelM || 0, n: {} }), K = strength(P);
    /* cleared forest: carbon from the wood cut to feed new mouths */
    const seen = {};
    for (const st of farming) {
      const prev = mk.n[st.id], now = st.size || 0;
      seen[st.id] = now;
      if (prev === undefined || now <= prev) continue;
      const g = ((now - prev) * T_PER_HEAD * (0.15 + 0.85 * wooded(P, st.k)) * K) / 1e9;
      mk.c += g; mk.tot += g;
    }
    mk.n = seen;
    if (mk.c >= GTC_PER_PPM) {
      const whole = Math.floor(mk.c / GTC_PER_PPM);
      mk.c -= whole * GTC_PER_PPM;
      const add = whole * AIRBORNE;
      P.p.co2 = Math.min(500000, P.p.co2 + add);
      mk.ppm = Math.round((mk.ppm + add) * 100) / 100;
      if (P.note) P.note(`Forests cleared for fields have added about ${Math.round(mk.ppm)} ppm of CO2 to the air`);
    }
    /* smoke: soot and sulphate from coal fires, kilns and forges shade the ground */
    let metalHeads = 0;
    for (const st of S) { const sp = byId.get(st.sp); if (sp && sp.skills && sp.skills.metal) metalHeads += st.size || 0; }
    const f = (0.1 * (P.emitRate || 0) + 0.02 * (metalHeads / 1e6)) * K;
    mk.f = f >= 0.05 ? Math.round(f * 100) / 100 : 0;
    /* the sea: towns near the shore measure its rise and answer it */
    const lvl = P.seaLevelM || 0, rise = lvl - mk.sea; /* mk.sea is the highest the sea has stood in living record: a sea that falls and comes back to where it was is no new flood (build 89) */
    if (rise >= 4) { mk.sea = lvl; flood(P, S, rise, byId, K); }
  }
  function flood(P, S, rise, byId, K) {
    const Lg = LedgerF(), M = MemF(), risk = 2 * rise + 10, told = new Set();
    for (const st of S.slice()) {
      const sp = byId.get(st.sp);
      if (!sp || !sp.land || !sp.skills || !sp.skills.language || !coastal(P, st.k)) continue;
      const h = P.elev[st.k];
      if (!told.has(sp.id) && Lg) { told.add(sp.id); Lg.add(P, 'flood', { text: `The ${sp.name} measured the sea rising about ${Math.round(rise)} m at ${st.name}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.F('rise', rise, 'metres the sea rose', ' m'), Lg.F('co2', P.p.co2, 'CO2 in the air', ' ppm'), Lg.W('ice sheets melted')], d: { rise } }); }
      if (h > risk) continue;
      M && M.remember(P, sp, 'flood', `the rising sea at ${st.name}`, 1);
      const canDike = (st.tier || 0) >= 1 && (st.size || 0) >= 400 && sp.skills.shelter && sp.skills.farming; /* farmers with enough hands to heap earth, like the Frisian mound-villages */
      if (canDike) {
        const add = Math.ceil(rise * (K > 1 ? 1.1 : 1.5));
        st.dike = Math.min(30, (st.dike || 0) + add);
        Lg && Lg.add(P, 'flood', { text: `The sea rose about ${Math.round(rise)} m at ${st.name}; its people raised dikes ${st.dike} m high`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.F('rise', rise, 'metres the sea rose', ' m'), Lg.F('height', h, 'height of the town above the sea', ' m')], d: { rise, dike: st.dike } });
        continue;
      }
      const to = S.filter(o => o !== st && o.sp === st.sp && P.elev[o.k] > risk).sort((a, b) => dist(P, a.k, st.k) - dist(P, b.k, st.k))[0];
      const n = Math.round((st.size || 0) * (K > 1 ? 0.5 : 0.25));
      const D = P._demog?.();
      const blocked = () => Lg && Lg.add(P, 'migration-blocked', { text: 'Flood flight crossed the demographic boundary', p: sp.id, t: st.id, x: to.id });
      if (to && n > 0 && (!D || D.flight(st, to, n, sp, 'flood', blocked))) {
        if (!D) { st.size -= n; to.size = (to.size || 0) + n; }
        Lg && Lg.add(P, 'migrated', { text: `About ${n} of the ${sp.name} fled the rising sea at ${st.name} to ${to.name}`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, x: to.id, xn: to.name, q: sp.id, qn: sp.name, c: [Lg.F('rise', rise, 'metres the sea rose', ' m'), Lg.F('height', h, 'height of the town above the sea', ' m'), Lg.W('they could not build dikes')], d: { n } });
      } else Lg && Lg.add(P, 'flood', { text: `The sea rose about ${Math.round(rise)} m at ${st.name}, and its people had nowhere higher to go`, p: sp.id, pn: sp.name, t: st.id, tn: st.name, c: [Lg.F('rise', rise, 'metres the sea rose', ' m'), Lg.F('height', h, 'height of the town above the sea', ' m')], d: { rise } });
    }
  }
  /** What the peoples have done to the planet, for the planet card. */
  function card(P) {
    const mk = P.mark; if (!mk || OFF.all) return null;
    return { cleared: mk.tot, ppm: mk.ppm, smoke: mk.f, strong: !!P.markStrong, dikes: (P.settlements || []).filter(s => s.dike).length };
  }
  const api = { year, flood, card, wooded, OFF, GTC_PER_PPM, T_PER_HEAD };
  if (node) module.exports = api;
  else root.Mark = api;
})(typeof window !== 'undefined' ? window : globalThis);
