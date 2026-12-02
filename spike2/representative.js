/* spike2/representative.js — VISUAL-008 M6 Spike 2.5, Track D: representatives, not new individuals.
 *
 * Five things are separated here, because Revision 3 and the density study showed they are not the same:
 *
 *   1. recorded ecological abundance  — the simulation's count per cell (authoritative, never changed here);
 *   2. spatial habitat distribution  — where in the cell organisms can be (distribute.js, water-constrained);
 *   3. representative visual density — how many instances a renderer chooses to draw (a presentation decision);
 *   4. materialized geometry         — the instances actually built this frame (bounded by a cap);
 *   5. persistent interactive individuals — out of scope for this revision.
 *
 * A representative instance is labelled `presentation: true`. When a strategy asks for more instances than the recorded
 * count, the surplus is reported as `representativeOnly`: it stands for the *density* the landscape needs, not for
 * individuals the simulation recorded. `representedRecorded` never exceeds the recorded count and each recorded
 * individual is represented at most once, so `doubleCounted` is computed rather than assumed.
 *
 * Species composition is preserved exactly: the recorded per-species shares at the cell are allocated to instances by
 * largest remainder, deterministically. No species is invented and no share is rounded away silently.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  const DS = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('./distribute.js')
    : root.SpikeDistribute;
  const ST = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('./stream.js')
    : root.SpikeStream;
  const SC = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('./scale.js')
    : root.SpikeScale;

  const STRATEGIES = Object.freeze(['recorded', 'canopy', 'density']);

  /** Recorded per-species cover at a cell, normalised to shares. Falls back to an even split when absent. */
  function speciesShares(P, k) {
    const sp = (P.species || []).filter(s => s.cover);
    if (!sp.length) return [];
    const raw = sp.map(s => Math.max(0, s.cover[k] || 0));
    const sum = raw.reduce((a, b) => a + b, 0);
    if (sum <= 0) return raw.map(() => 1 / raw.length);
    return raw.map(v => v / sum);
  }

  /** Largest-remainder allocation of `n` instances over `shares`, deterministic. Returns integer counts per species. */
  function allocate(n, shares) {
    if (!shares.length) return [];
    const exact = shares.map(s => s * n);
    const out = exact.map(Math.floor);
    let left = n - out.reduce((a, b) => a + b, 0);
    const order = exact.map((v, i) => ({ i: i, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i);
    for (let j = 0; j < order.length && left > 0; j++, left--) out[order[j].i]++;
    return out;
  }

  /**
   * Plan representatives for one cell.
   *
   * @param {object} o { S, P, seed, i, j, recorded, strategy, canopyRadiusMetres, densityPerHectare, cap }
   */
  function planCell(o) {
    const S = o.S, P = o.P;
    const seed = (o.seed | 0) || 424242;
    const i = o.i, j = o.j;
    const recorded = Math.max(0, o.recorded | 0);
    const strategy = STRATEGIES.indexOf(o.strategy) >= 0 ? o.strategy : 'recorded';
    const cap = o.cap === undefined ? 240 : o.cap;

    const latDeg = SC.latOfRow(j);
    /* Physical cell area for the experimental radius; the presentation radius would give 73 m², which is not a cell. */
    const areaM2 = SC.cellAreaMetres2At(j, o.planetRadiusMetres);
    const canopyR = o.canopyRadiusMetres === undefined ? 3 : o.canopyRadiusMetres;

    /* Target instance count for the strategy. All targets are presentation quantities. */
    let target;
    if (strategy === 'recorded') target = recorded;
    else if (strategy === 'canopy') {
      const coverTarget = o.coverTarget === undefined ? 0.55 : o.coverTarget;
      target = Math.round(coverTarget * areaM2 / (Math.PI * canopyR * canopyR));
    } else {
      const perHa = o.densityPerHectare === undefined ? 250 : o.densityPerHectare;
      target = Math.round(perHa * (areaM2 / 10000));
    }
    /* A representative target may be large; geometry is capped and the remainder reported. */
    const materializedTarget = Math.max(0, Math.min(target | 0, cap));
    const habitat = DS.planCell({ S: S, P: P, seed: seed, i: i, j: j, count: materializedTarget, opts: o.opts });
    const placed = habitat.points;

    /* Species shares at this cell, allocated to the instances actually placed. */
    const shares = speciesShares(P, j * P.W + i);
    const counts = allocate(placed.length, shares);
    const species = [];
    for (let s = 0; s < counts.length; s++) for (let n = 0; n < counts[s]; n++) species.push(s);

    const representatives = placed.map((p, k) => ({
      x: p.x, y: p.y, u: p.u, v: p.v,
      species: species[k] === undefined ? -1 : species[k],
      scale: 0.8 + 0.4 * ST.hash01(seed, i, j, k, 733),
      presentation: true,
      /* Ownership key at a fixed microcell level: used to measure duplicate ownership, not to allocate population. */
      owner: i + ':' + j + ':' + Math.floor(p.x * 64) + ':' + Math.floor(p.y * 64)
    }));

    /* Duplicate ownership measured across the placed set (two instances in one microcell). */
    const seen = new Map();
    let duplicateOwnership = 0;
    for (const r of representatives) {
      if (seen.has(r.owner)) duplicateOwnership++; else seen.set(r.owner, true);
    }

    const representedRecorded = Math.min(recorded, representatives.length);
    return {
      cell: { i: i, j: j }, latDeg: latDeg, areaM2: areaM2,
      strategy: strategy, authoritative: recorded,
      target: target, materialized: representatives.length, cap: cap,
      suppressedByCap: Math.max(0, target - representatives.length),
      representedRecorded: representedRecorded,
      representativeOnly: Math.max(0, representatives.length - recorded),
      unrepresented: Math.max(0, recorded - representatives.length),
      doubleCounted: duplicateOwnership,   /* measured: instances sharing an ownership microcell */
      duplicateOwnership: duplicateOwnership,
      speciesCounts: Object.fromEntries(counts.map((n, s) => [String(s), n])),
      speciesShares: Object.fromEntries(shares.map((v, s) => [String(s), +v.toFixed(4)])),
      representatives: representatives,
      presentation: true,
      note: 'instances are representative geometry; recorded abundance is unchanged'
    };
  }

  /**
   * Observer-local representatives for one render tile.
   *
   * This is the extension the live renderer uses: the same largest-remainder species allocation and presentation
   * labelling as `planCell`, but scoped to a tile-sized window instead of a whole 10,000 km2 cell, so a few hundred
   * instances stand for a recorded abundance that could never be materialised in full. `shares` must come from the
   * recorded cover of the tile's own cell; `count` is a presentation decision derived from that cover, not a population.
   */
  function localRepresentatives(o) {
    const seed = (o.seed | 0) || 424242;
    const key = o.key || 'tile';
    const count = Math.max(0, o.count | 0);
    const shares = (o.shares || []).filter(v => v > 0);
    const counts = allocate(count, shares.length ? shares : [1]);
    const out = [];
    const wet = typeof o.wet === 'function' ? o.wet : () => false;
    for (let s = 0; s < counts.length; s++) {
      for (let n = 0; n < counts[s]; n++) {
        const q = s * 100000 + n * 7;
        const u = ST.hash01(seed, key.length + s, key.charCodeAt(0) + n, q, 11);
        const v = ST.hash01(seed, key.length + s, key.charCodeAt(0) + n, q, 29);
        if (wet(u, v)) continue;
        out.push({ u: u, v: v, species: (o.speciesIndex && o.speciesIndex[s] !== undefined) ? o.speciesIndex[s] : s,
          scale: 0.75 + 0.5 * ST.hash01(seed, n, s, q, 41), presentation: true });
      }
    }
    return { representatives: out, counts: counts, materialized: out.length, target: count };
  }

  const api = { STRATEGIES, speciesShares, allocate, planCell, localRepresentatives };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeRepresentative = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
