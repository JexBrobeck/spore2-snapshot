/* Spore 2 — the Design Engine: one way for a people to design things.
 *
 * Boats, public buildings, wonders and tools are all designed the same way. A people can make only what its skills, lands and numbers allow
 * (limits); a design is a few parts (a genome); a design serves what the people needs (fitness); now and then someone tries something different
 * (vary); the new design is kept when it serves better, or by chance when it serves about as well (drift); and each real change is a line in the
 * design's history. This file holds that loop once. A kind of thing plugs in with its own `spec`: vary, fitness, name, changed, why.
 *
 * Two shapes of design are served:
 *   - a parametric design, one genome that drifts through variation and selection (boats, wonders, tools): `select`;
 *   - a line of options, each option needing something and scoring by how good it is, how it suits the place and the people's own taste,
 *     adopted slowly (houses, public works): `taste`, `scoreOption`, `bestOption`.
 * Engine-agnostic, no DOM. Seeded: every random draw comes from P.rand(), in a fixed order, so a world saved and loaded runs on the same.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const HISTORY = 12; /* lines of history a design keeps */
  /**
   * Try `tries` variations of design `d` (mutated in place when one is kept).
   *   spec.vary(P, d) -> a changed copy        spec.fitness(d) -> number, higher serves the people better
   *   spec.name(d) -> what to call the design  spec.changed(a, b) -> true when the difference is worth a line of history
   *   spec.why(before, d) -> text for the history line
   *   opts.onRename(before, after) is called when a kept change gives the design a new name; opts.eps (0.004) is how much better counts as better;
   *   opts.drift (0.1) is the chance that a design about as good is kept anyway.
   * Returns how many variations were kept.
   */
  function select(P, d, spec, tries, opts) {
    opts = opts || {};
    const eps = opts.eps === undefined ? 0.004 : opts.eps, drift = opts.drift === undefined ? 0.1 : opts.drift;
    let kept = 0;
    if (!d.history) d.history = [];
    for (let t = 0; t < tries; t++) {
      const nb = spec.vary(P, d),
        f0 = spec.fitness(d),
        f1 = spec.fitness(nb);
      if (f1 > f0 + eps || (Math.abs(f1 - f0) <= eps && P.rand() < drift)) {
        const before = spec.name(d),
          big = spec.changed(d, nb);
        Object.assign(d, nb);
        d.gen = (d.gen || 0) + 1;
        kept++;
        if (big) {
          d.since = P.year;
          const h0 = d.history[0], after = spec.name(d);
          if (h0 && h0.name === after) Object.assign(h0, { year: P.year, geo: P.geoYears || 0, why: spec.why(h0.from || before, d) }); /* the same design, improved: one line */
          else d.history.unshift({ year: P.year, geo: P.geoYears || 0, name: after, from: before, why: spec.why(before, d) });
          if (d.history.length > HISTORY) d.history.length = HISTORY;
          if (after !== before && opts.onRename) opts.onRename(before, after);
        }
      }
    }
    return kept;
  }
  /** A people's own lasting taste for one thing: fixed for that people, between -0.5 and 0.5 (the same people always leans the same way). */
  function taste(sp, key) {
    let h = (sp.id * 2654435761) >>> 0;
    for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
    return ((h % 1000) / 1000 - 0.5) * 1.0;
  }
  /** How much a people wants an option: how good it is (q), how it suits the place (fit), its own taste, any lasting leaning, less what it costs (weighed by thrift). */
  function scoreOption(sp, o, E, thrift, key) {
    return o.q + (o.fit ? o.fit(E) : 0) + taste(sp, key) + ((sp.arch && sp.arch.lean && sp.arch.lean[key]) || 0) - thrift * (o.cost || 0);
  }
  /** The best option that can be had now. `opts` are options with ok(sp, E) -> '' when they can be had; `keyOf(o)` names each for taste; `fallback` when none can. */
  function bestOption(sp, opts, E, thrift, keyOf, fallback) {
    let best = fallback, bv = -1e9;
    for (const o of opts) {
      if (o.ok(sp, E)) continue;
      const v = scoreOption(sp, o, E, thrift, keyOf(o));
      if (v > bv) { bv = v; best = o; }
    }
    return best;
  }
  /** A line of history, newest first, for a card. */
  const historyLines = d => (d.history || []).map(h => ({ year: h.year, geo: h.geo, name: h.name, why: h.why }));
  const api = { clamp, HISTORY, select, taste, scoreOption, bestOption, historyLines };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Design = api;
})(typeof window !== 'undefined' ? window : globalThis);
