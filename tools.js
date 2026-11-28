/* Spore 2 — tools that evolve, held by whatever a people has to hold them with.
 *
 * A people that has tools keeps up to three implements: something to hunt with, something to cut with, something to dig with. Each is a design in
 * the Design Engine (design.js): a head (nothing but fire-hardened wood, then stone, copper, bronze, iron), a length, a haft, an edge and, for
 * hunting, a barb. What a people can make is bounded by its skills (stone tools, hafting needs clothing's cordage, metals need the metal skills) and
 * by its body: a tool is held by hands, a trunk, a beak or a grasping tail, and a poor grip means short, plain implements (crows shape hooks with
 * their beaks; chimpanzees fish for termites with stripped twigs; neither swings an axe). Each implement serves one use, judged by how well it does
 * the job against what it costs to make.
 *
 * What tools do: they set how much work a people's hands can do in a season (`workPower`), which is what raising a wonder or a wall draws on.
 * Engine-agnostic, no DOM. Called once a model year from society.js.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const OFF = { all: false };
  const Design = () => (typeof globalThis.Design !== 'undefined' ? globalThis.Design : require('./design.js'));
  const K = sp => sp.skills || {};
  const HEADS = ['fire-hardened wood', 'flaked stone', 'copper', 'bronze', 'iron'], MAT = [0.35, 1, 1.35, 1.8, 2.6]; /* how much a head is worth */
  const USES = { hunt: 'hunting', cut: 'cutting', dig: 'digging' };
  /** What this people can make, from its skills and its grip. null when it has no tools at all. */
  function limits(sp) {
    const k = K(sp);
    if (!k.tools || !(sp.grasp >= 0.3)) return null;
    const g = clamp(sp.grasp, 0, 1);
    return { head: k.iron ? 4 : k.bronze ? 3 : k.metal ? 2 : 1, len: 0.5 + 2 * g, haft: !!k.clothing, grip: g, uses: ['cut', 'hunt'].concat(k.farming ? ['dig'] : []).filter(u => u !== 'hunt' || k.spear || k.tools) };
  }
  const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  function name(t) {
    const h = HEADS[t.head].replace('flaked ', '');
    if (t.use === 'hunt') return t.head === 0 ? 'a fire-hardened stick' : an(`${h}-tipped ${t.haft ? 'spear' : 'stabbing stick'}${t.barb ? ' with barbs' : ''}`);
    if (t.use === 'cut') return t.head === 0 ? 'a sharpened shell or edge of wood' : t.haft ? an(`hafted ${h} axe`) : an(`${h} blade held in the hand`);
    return t.head === 0 ? 'a digging stick' : t.haft ? an(`${h} hoe`) : an(`${h}-tipped digging stick`);
  }
  /** How well an implement does its job, against the cost of making it: the head's worth, edge and reach, within what the grip can wield. */
  function fitness(t, g) {
    const reach = Math.min(t.len, 0.5 + 2 * g), use = t.use, m = MAT[t.head];
    let v = use === 'hunt' ? m * (0.3 + t.edge) * (0.5 + Math.min(2.2, reach)) * (1 + 0.3 * t.barb) * (t.haft ? 1.25 : 1) : use === 'cut' ? m * (0.3 + t.edge) * (t.haft ? 1.5 : 1) * (0.7 + 0.3 * Math.min(1, reach)) : m * (0.5 + 0.5 * t.edge) * (t.haft ? 1.4 : 1) * (0.5 + 0.5 * Math.min(1, reach));
    if (t.len > reach) v *= 0.6; /* too long to wield well */
    return v - 0.12 * t.len - 0.15 * t.head - 0.1 * (t.haft ? 1 : 0) - 0.05 * t.barb - 0.05 * t.edge;
  }
  /** One part changed, within what the people can make. */
  function vary(P, t, L) {
    const n = Object.assign({}, t, { history: t.history }), r = P.rand();
    if (r < 0.3) n.head = clamp(t.head + (P.rand() < 0.75 ? 1 : -1), 0, L.head);
    else if (r < 0.5) n.len = clamp(t.len * Math.exp(0.35 * (P.rand() * 2 - 1)), 0.2, L.len);
    else if (r < 0.65) n.haft = L.haft ? 1 - t.haft : 0;
    else if (r < 0.85) n.edge = clamp(t.edge + 0.25 * (P.rand() * 2 - 1), 0, 1);
    else n.barb = t.use === 'hunt' && t.head > 0 ? 1 - t.barb : 0;
    if (!t.head && n.head === 0) n.edge = Math.min(n.edge, 0.4); /* wood takes only so keen an edge */
    n.len = Math.min(n.len, L.len); if (n.head > L.head) n.head = L.head; if (n.haft && !L.haft) n.haft = 0;
    return n;
  }
  const changed = (a, b) => a.head !== b.head || a.haft !== b.haft || a.barb !== b.barb || Math.abs(a.len - b.len) > 0.4 || Math.abs(a.edge - b.edge) > 0.3 || name(a) !== name(b);
  const why = (before, t) => `${before} → ${name(t)}: worth ${(fitness(t, 1) + 0).toFixed(2)} in the hand`;
  const first = (P, use, L) => ({ use, head: 0, len: Math.min(L.len, 1), haft: 0, edge: 0.2, barb: 0, since: P.year, gen: 0, history: [] });
  /** A year (or a long span) of toolmaking for every people that has tools. */
  function year(P, S, yrs, long) {
    if (OFF.all) return;
    const span = Math.min(Math.max(1, yrs), 200);
    for (const sp of P.animals) {
      const L = limits(sp);
      if (!L) continue;
      sp.tools = sp.tools || [];
      for (const use of L.uses) {
        let t = sp.tools.find(x => x.use === use);
        if (!t) { t = first(P, use, L); t.history.unshift({ year: P.year, geo: P.geoYears || 0, name: name(t), why: 'first made' }); sp.tools.push(t); if (P.log_) P.log_(sp, `made its first ${USES[use]} tool: ${name(t)}`); }
        const tries = long ? Math.min(20, Math.ceil(span / 10)) : P.rand() < 0.3 ? 1 : 0;
        Design().select(P, t, { vary: (Pp, d) => vary(Pp, d, L), fitness: d => fitness(d, L.grip), name, changed, why }, tries, { onRename: (b, a) => { if (P.log_ && !long) P.log_(sp, `took up ${a} for ${USES[use]}`); } });
      }
    }
  }
  /** How much work a people's hands do in a season, as a multiple of bare hands: cutting and digging tools set it, a trade of timber and earth. 1 to about 3. */
  function workPower(sp) {
    if (!sp || !sp.tools || !sp.tools.length) return 1;
    let w = 1;
    for (const t of sp.tools) if (t.use !== 'hunt') w += 0.45 * Math.max(0, fitness(t, sp.grasp || 0.5)) / 2;
    return clamp(w, 1, 3);
  }
  function card(sp) { return (sp.tools || []).map(t => ({ use: USES[t.use], name: name(t), head: HEADS[t.head], len: +t.len.toFixed(1), haft: !!t.haft, edge: t.edge, barb: !!t.barb, gen: t.gen, worth: +fitness(t, sp.grasp || 0.5).toFixed(2), history: Design().historyLines(t) })); }
  const api = { OFF, limits, name, fitness, vary, year, workPower, card, HEADS, USES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tools = api;
})(typeof window !== 'undefined' ? window : globalThis);
