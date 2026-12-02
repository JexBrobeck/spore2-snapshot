/* spike2/distribute.js — VISUAL-008 M6 Spike 2.5, Track C: how a recorded count becomes local placement.
 *
 * A recorded count is a count per cell. It is not a statement that the individuals are spread evenly over the cell,
 * and the simulation never says how large the cell is (see `scale.js`). Two consequences:
 *
 *   1. Placement is a **presentation** decision, constrained by recorded geography: land only, and clustered where the
 *      species' own habitat exists, not smeared uniformly across a cell that may be half water.
 *   2. When habitat cannot hold the recorded count at the local scale, the remainder is **not** fabricated as extra
 *      individuals. It is reported as `residual` — population represented by a stand rather than by individual
 *      geometry. `placed + residual == count` always, and `doubleCounted` stays zero.
 *
 * The distribution is deterministic from (seed, cell, count): grove centres and offsets come from an integer hash, so a
 * revisit reproduces the same organisms in the same places. No RNG state is shared or advanced.
 *
 * Coordinates: `x`, `y` are cell-local in [0, 1); (0.5, 0.5) is the cell centre. Elevation is sampled through the
 * surface's own bilinear sampler, so "habitat" is the same ground the renderer draws.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  const ST = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('./stream.js')
    : root.SpikeStream;
  const SP = (typeof require === 'function' && typeof module !== 'undefined')
    ? require('./sampling.js')
    : root.SpikeSampling;
  const hash01 = ST.hash01;

  const DEFAULTS = Object.freeze({
    clustersMin: 2,
    clustersMax: 5,
    spread: 0.16,          /* cluster radius as a fraction of a cell */
    maxTries: 5,           /* deterministic attempts to find land before a point becomes residual */
    minElevMetres: 1       /* above the sea datum; a shoreline cell may still hold trees, a sea cell cannot */
  });

  /**
   * Recorded elevation at a cell-local point (x, y in [0, 1); (0.5, 0.5) is the cell centre).
   *
   * The sample goes through the Spike 2.5 sampling contract (`cellCentredBilinear`), which subtracts half a cell before
   * calling the surface's index-based sampler. Passing `i + x` straight to `heightAtCell` — as this function did before
   * the Track A correction — reads the average of the cell and its eastern/southern neighbour, so a coastal habitat test
   * would accept points that the corrected terrain draws under water.
   */
  function elevAt(S, P, i, j, x, y) {
    return SP.sample(S, P, i + x, j + y, SP.CHOSEN);
  }

  /**
   * Deterministic cluster centres for a cell. Weights sum to 1 and are used to apportion the count.
   */
  function clusterCentres(seed, i, j, n) {
    const out = [];
    let wsum = 0;
    for (let k = 0; k < n; k++) {
      const x = 0.12 + 0.76 * hash01(seed, i, j, k * 3 + 1, 11);
      const y = 0.12 + 0.76 * hash01(seed, i, j, k * 3 + 2, 23);
      const w = 0.35 + hash01(seed, i, j, k * 3 + 3, 37);
      wsum += w;
      out.push({ x: x, y: y, weight: w });
    }
    for (const c of out) c.weight /= wsum;
    return out;
  }

  /**
   * Plan the visible individuals of one cell.
   *
   * @param {object} o  { S, P, seed, i, j, count, opts }
   * @returns {{ cell, land, clusters, points, placed, residual, rejected, attempted }}
   */
  function planCell(o) {
    const S = o.S, P = o.P;
    const seed = (o.seed | 0) || 424242;
    const i = o.i, j = o.j;
    const count = Math.max(0, o.count | 0);
    const opt = Object.assign({}, DEFAULTS, o.opts || {});
    const nClusters = Math.max(1, Math.min(opt.clustersMax,
      opt.clustersMin + Math.floor(hash01(seed, i, j, 91, 7) * (opt.clustersMax - opt.clustersMin + 1))));
    const clusters = count > 0 ? clusterCentres(seed, i, j, nClusters) : [];
    const points = [];
    let residual = 0, tried = 0;
    const rejected = { water: 0, outside: 0 };

    for (let n = 0; n < count; n++) {
      /* Which cluster this individual belongs to: apportioned by weight, deterministically. */
      const pick = hash01(seed, i, j, n, 101);
      let acc = 0, ci = clusters.length - 1;
      for (let k = 0; k < clusters.length; k++) { acc += clusters[k].weight; if (pick <= acc) { ci = k; break; } }
      const c = clusters[ci];
      let placed = null, attempts = 0;
      for (let t = 0; t < opt.maxTries; t++) {
        attempts++;
        /* Radial offset with sqrt for an even disc density, deterministic angle. */
        const r = opt.spread * Math.sqrt(hash01(seed, i, j, n, 131 + t * 7));
        const a = Math.PI * 2 * hash01(seed, i, j, n, 197 + t * 13);
        const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
        if (x < 0 || x >= 1 || y < 0 || y >= 1) { rejected.outside++; continue; }
        const e = elevAt(S, P, i, j, x, y);
        if (!(e > opt.minElevMetres)) { rejected.water++; continue; }
        placed = { x: x, y: y, u: i + x, v: j + y, elevMetres: e, cluster: ci };
        break;
      }
      tried += attempts;
      if (placed) points.push(placed);
      else residual++;
    }

    const land = elevAt(S, P, i, j, 0.5, 0.5) > opt.minElevMetres;
    return {
      cell: { i: i, j: j }, land: land, clusters: clusters, points: points,
      placed: points.length, residual: residual, count: count,
      rejected: rejected, attempted: tried,
      /* The accounting identity this module exists to keep. */
      accounted: points.length + residual === count,
      doubleCounted: 0
    };
  }

  /** Plan several cells, with the same accounting identity across all of them. */
  function planCells(o) {
    const cells = o.cells || [];
    const perCell = [];
    let placed = 0, residual = 0, count = 0, waterCells = 0;
    for (const c of cells) {
      const r = planCell({ S: o.S, P: o.P, seed: o.seed, i: c.i, j: c.j, count: c.count, opts: o.opts });
      perCell.push(r);
      placed += r.placed; residual += r.residual; count += r.count;
      if (!r.land) waterCells++;
    }
    return {
      perCell: perCell, placed: placed, residual: residual, count: count, waterCells: waterCells,
      represented: placed + residual, authoritative: count,
      accounted: placed + residual === count, doubleCounted: 0
    };
  }

  const api = { DEFAULTS, elevAt, clusterCentres, planCell, planCells };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeDistribute = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
