/* spike2/sampling.js — VISUAL-008 M6 Spike 2.5: the terrain sampling contract.
 *
 * Revision 3 reported a coastal offset of +1.57 units and could not say why. This module says why, with numbers, and
 * prices the three ways of sampling a cell grid.
 *
 * The coordinate convention (spike2/planet.js):
 *   geoOfCell(i, j)          = ((i + 0.5)/W)·2π − π,  π/2 − ((j + 0.5)/H)·π
 *   geoOfContinuousCell(fi)  = (fi/W)·2π − π
 * so a cell's **centre** is at continuous coordinate `fi = i + 0.5`. Meanwhile the surface's sampler,
 * `S.heightAtCell(P, i, j)`, takes **cell indices**: the integer `i` means "cell i's value", and it interpolates
 * bilinearly between them.
 *
 * Revision 3's `heightAt` passed the continuous coordinate straight through:
 *
 *   S.heightAtCell(P, fi, fj)          // fi = 62.5 for the centre of cell 62
 *
 * which reads the average of cells 62 and 63. Every height in the spike is therefore half a cell east and half a cell
 * south of the cell its coordinate names. On the equator that is 4.3 m; at a coast, where one neighbour may be sea at
 * −680 m and the other land at +21 m, it draws the land at the average and the shore below the waterline.
 *
 * Three conventions are implemented so the choice is measured rather than argued:
 *
 *   cornerBilinear     the Revision 3 call, unchanged (the shift, for the record);
 *   cellCentredBilinear  sample at (fi − 0.5, fj − 0.5): exact cell values at cell centres, still continuous across
 *                        boundaries, and the sampled **field** is a bilinear patch of the recorded grid;
 *   nearestCell        snap to the containing cell's value: exact at centres, flat inside the cell, discontinuous at
 *                        every boundary. Implemented to demonstrate the mesas Revision 3 reported when it tried to
 *                        "fix" the offset by snapping.
 *
 * Everything here is measured in recorded metres (the authoritative unit), not scene units, so the numbers do not
 * depend on the presentation scale.
 *
 * What this does **not** establish: exactness at cell centres is exactness of the sample, not of the terrain. The
 * rendered mesh is a chord approximation of this field, so between centres it can be kilometres from it — measured
 * across three seeds and four difficult regions at p95 739 m / max 7,243 m field error and p95 2,511 m / max 10,139 m
 * chord sag (spike2/bench-fidelity.json). A correct centre sample is a necessary condition for a correct coast and a
 * sufficient one for nothing; `contract().limits` records this so no caller can read the tolerances as a fidelity claim.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  const CONVENTIONS = Object.freeze(['cornerBilinear', 'cellCentredBilinear', 'nearestCell']);
  const CHOSEN = 'cellCentredBilinear';

  /** Recorded cell elevation in metres, as the simulator stores it (row-major, j·W + i). */
  function cellMetres(P, i, j) {
    const W = P.W, H = P.H;
    const ii = ((i % W) + W) % W;
    const jj = Math.max(0, Math.min(H - 1, j));
    return P.elev[jj * W + ii];
  }

  /**
   * Sample the recorded field at continuous cell coordinates (cell centre = index + 0.5).
   * Returns metres.
   */
  function sample(S, P, fi, fj, convention) {
    const c = convention || CHOSEN;
    if (c === 'cornerBilinear') {
      /* Revision 3's call: the continuous coordinate is treated as if it were already an index. */
      return S.heightAtCell(P, fi, fj);
    }
    if (c === 'nearestCell') {
      const i = Math.floor(fi), j = Math.floor(fj);
      return cellMetres(P, i, j);
    }
    /* Cell-centred: an index of 62 samples cell 62 exactly, and 62.5 is halfway to cell 63. */
    return S.heightAtCell(P, fi - 0.5, fj - 0.5);
  }

  /** Signed error, in metres, at every cell centre: sampled surface minus the recorded value. */
  function centreErrors(S, P, convention) {
    const W = P.W, H = P.H, out = [];
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const truth = cellMetres(P, i, j);
        const drawn = sample(S, P, i + 0.5, j + 0.5, convention);
        out.push({ i: i, j: j, truth: truth, drawn: drawn, error: drawn - truth });
      }
    }
    return out;
  }

  function stats(values) {
    if (!values.length) return { n: 0, mean: 0, p50: 0, p95: 0, p99: 0, max: 0 };
    const a = values.slice().sort((x, y) => x - y);
    const q = p => a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))];
    const mean = a.reduce((s, x) => s + x, 0) / a.length;
    return { n: a.length, mean: mean, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: a[a.length - 1], min: a[0] };
  }

  /** Error distribution at cell centres, by terrain type. */
  function errorReport(S, P, convention) {
    const rows = centreErrors(S, P, convention);
    const abs = rows.map(r => Math.abs(r.error));
    const land = rows.filter(r => r.truth > 0).map(r => Math.abs(r.error));
    const sea = rows.filter(r => r.truth <= 0).map(r => Math.abs(r.error));
    const coast = rows.filter(r => Math.abs(r.truth) < 300).map(r => Math.abs(r.error));
    return {
      convention: convention || CHOSEN,
      all: stats(abs),
      land: stats(land),
      sea: stats(sea),
      coast: stats(coast),
      signed: stats(rows.map(r => r.error))
    };
  }

  /**
   * Land/sea classification disagreement at cell centres: a cell recorded as land but drawn below the sea datum (or
   * the reverse). This is the property a coastal render must not violate, and it is independent of the vertical
   * mapping, because it is measured on the recorded metres.
   */
  function classificationReport(S, P, convention) {
    const W = P.W, H = P.H;
    let disagree = 0, coastal = 0, worst = null;
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const truth = cellMetres(P, i, j);
        if (Math.abs(truth) > 300) continue;      // coastal cells only
        coastal++;
        const drawn = sample(S, P, i + 0.5, j + 0.5, convention);
        if ((truth > 0) !== (drawn > 0)) {
          disagree++;
          if (!worst || Math.abs(drawn - truth) > Math.abs(worst.drawn - worst.truth)) {
            worst = { i: i, j: j, truth: truth, drawn: drawn };
          }
        }
      }
    }
    return { convention: convention || CHOSEN, coastal: coastal, disagree: disagree,
      fraction: coastal ? disagree / coastal : 0, worst: worst };
  }

  /**
   * Continuity across a cell boundary. Samples a line east-west through a row in fine steps and reports the largest
   * jump between consecutive samples (metres) and the largest slope (metres per cell). A continuous *field* has a
   * bounded slope; a mesa has a jump equal to the difference between two recorded values. This measures the sampled
   * field, not the rendered mesh — a mesh of chords is piecewise flat regardless of how continuous the field is.
   */
  function continuityReport(S, P, convention, steps) {
    const n = steps || 400;
    const rows = [4, 18, 36, 54, 68];
    let maxJump = 0, maxSlope = 0, at = null;
    for (const j of rows) {
      let prev = null;
      for (let s = 0; s <= n; s++) {
        const fi = 10 + (s / n);                     // one cell, 10 → 11
        const h = sample(S, P, fi, j + 0.5, convention);
        if (prev !== null) {
          const jump = Math.abs(h - prev.h);
          const slope = jump / (fi - prev.fi);
          if (jump > maxJump) { maxJump = jump; at = { i: 10, j: j, fi: fi }; }
          if (slope > maxSlope) maxSlope = slope;
        }
        prev = { h: h, fi: fi };
      }
    }
    return { convention: convention || CHOSEN, maxJumpMetres: maxJump, maxSlopeMetresPerCell: maxSlope, at: at };
  }

  /** The contract, as text, for the decision record. */
  function contract() {
    return {
      chosen: CHOSEN,
      coordinate: 'continuous cell coordinate; cell i centre at fi = i + 0.5, cell j centre at fj = j + 0.5',
      sampler: 'S.heightAtCell(P, fi - 0.5, fj - 0.5); bilinear between recorded cell values',
      exactness: 'exact at cell centres: the sampled value equals the recorded cell value (measured |error| < 1e-6 m at '
        + 'all 10,368 centres). This is a property of the sample only; it is not a claim that the rendered terrain is '
        + 'correct.',
      continuity: 'the sampled field is continuous everywhere and its slope is the recorded gradient. The rendered mesh '
        + 'is a chord approximation of that field and is piecewise flat, so this is not a claim about the mesh either.',
      rejected: {
        cornerBilinear: 'half-cell shift: exact nowhere, and a coast is drawn as an average of land and sea',
        nearestCell: 'exact at centres but discontinuous at every boundary (mesas)'
      },
      tolerances: {
        centreErrorMetres: 1e-6,
        classificationDisagreement: 0
      },
      limits: {
        whatIsEstablished: 'where the ground query sits at a cell centre, and that the land/sea sign there matches the '
          + 'recorded cell',
        whatIsNotEstablished: 'the shape of the ground between centres. The mesh is a chord approximation: measured '
          + 'field error p95 739 m / max 7,243 m and chord sag p95 2,511 m / max 10,139 m over three seeds and four '
          + 'difficult regions (spike2/bench-fidelity.json)',
        alsoNotEstablished: 'that a coastline reads correctly at the rendered resolution, or that hills and slopes are '
          + 'faithful; both require sub-cell detail and a denser mesh, neither of which exists in this spike'
      }
    };
  }

  const api = { CONVENTIONS, CHOSEN, cellMetres, sample, centreErrors, errorReport, classificationReport,
    continuityReport, contract, stats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeSampling = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
