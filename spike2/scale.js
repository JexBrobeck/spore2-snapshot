/* spike2/scale.js — VISUAL-008 M6 Spike 2.5: the planetary scale contract.
 *
 * Revision 3 mixed three different quantities and called them "the cell": the simulation's angular cell (2.5° × 2.5°),
 * a presentation window (44 scene units across nine cells), and a local terrain cell (4.889 units). It then compared
 * populations and relief across those quantities, and its report concluded that one of them was "nine times wrong".
 * The auditor is right that a presentation window is not an authoritative physical distance. This module replaces the
 * implicit convention with an explicit one, and it is written so the numbers can be checked without a browser.
 *
 * The contract has two layers, and every quantity below is labelled with the layer it belongs to.
 *
 *   AUTHORITATIVE — owned by the simulator. Never derived from a presentation size.
 *     W × H cells, dLon = 360/W, dLat = 180/H, cell (i, j) at latitude 90 − (j + 0.5)·dLat, longitude i·dLon.
 *     Elevation is recorded in metres. Population counts are per cell: the simulation states how many individuals a
 *     cell carries, but it does not state the cell's area in metres, so a count is a count, not a density.
 *
 *   PRESENTATION — owned by the renderer. Declared, never inferred from the simulation.
 *     Units per cell, metres per unit, the vertical mapping, the observer height and the residency radii. These are
 *     choices; the module records them so a revision cannot silently change the meaning of "one cell".
 *
 * The one thing the contract forbids is deriving an authoritative quantity from a presentation one. `cellUnits` is a
 * presentation number. It is *not* evidence about how wide a simulation cell "really" is, because the simulation does
 * not define that. The production CloseUp draws nine cells across 44 units (vis3d-surface-core.js: `SIZE = 44`,
 * `WINDOW_CELLS = 9`, both commented "stylised, never reported as metres"); that makes 4.889 units per cell *in that
 * window*, which is the same local scale this spike uses. It is a look, not a measurement.
 *
 * What the contract makes measurable, and what Revision 3 could not state:
 *   - the angular cell is 2.5° × 2.5°, and its surface area shrinks as cos(latitude) toward the poles; a per-cell
 *     population is therefore not a per-area density anywhere except the equator;
 *   - at the current presentation scale the planet's circumference is ~1.2 km while the recorded relief spans
 *     7,500 m, so the world is smaller than the height range it is drawing;
 *   - the observer is 1.66 m tall inside an 8.6 m cell, so one cell is a thicket, not a landscape.
 * Candidate architectures (`candidates()`) price those consequences instead of arguing about them.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const D2R = Math.PI / 180;

  /** Authoritative geography, read from the simulator's own declarations (sim.js: W || 144, H || 72). */
  const AUTHORITATIVE = Object.freeze({
    cellsLon: 144,
    cellsLat: 72,
    dLonDeg: 360 / 144,          // 2.5°
    dLatDeg: 180 / 72,           // 2.5°
    elevationUnits: 'metres',
    elevationMin: -2500,         // production's display clamp (vis3d-surface-core.js worldY)
    elevationMax: 5000,
    countsPerCell: true,         // individuals are recorded per cell, not per area
    countsHaveArea: false        // the simulation does not state a cell's metric area
  });

  /** Presentation conventions, declared by the renderer. `source` says where each value comes from. */
  const PRESENTATION = Object.freeze({
    unitsPerCell: 44 / 9,        // production window: 44 units across 9 cells
    windowCells: 9,
    windowUnits: 44,
    metresPerUnit: 1.75,         // spike2/planet.js METRES_PER_UNIT
    terrainUnits: 4.2,           // production TERRAIN_H, also the spike's relief range
    eyeUnits: 0.95,              // spike2/planet.js EYE_GROUND
    verticalMapping: 'sqrt',     // spike-local; production is linear over the same range
    note: 'A window width is a presentation choice. It does not define a cell\'s physical size.'
  });

  const dLon = AUTHORITATIVE.dLonDeg * D2R;
  const dLat = AUTHORITATIVE.dLatDeg * D2R;

  /** Row whose centre is nearest the equator. Row 0 is the north polar row (88.75°), not the equator. */
  const EQUATOR_ROW = Math.round(AUTHORITATIVE.cellsLat / 2) - 1;   // 35, centre 1.25° N

  /** Presentation radius derived from the angular grid and the declared units-per-cell. */
  const radiusUnits = (AUTHORITATIVE.cellsLon * PRESENTATION.unitsPerCell) / TAU;   // ≈ 112.045 u
  const circumferenceUnits = TAU * radiusUnits;                                       // = 144 * cellUnits
  const circumferenceMetres = circumferenceUnits * PRESENTATION.metresPerUnit;
  const eyeMetres = PRESENTATION.eyeUnits * PRESENTATION.metresPerUnit;

  /** Latitude of a cell row's centre, in degrees (matches sim.js: 90 − (j + 0.5)·dLat). */
  function latOfRow(j) { return 90 - (j + 0.5) * AUTHORITATIVE.dLatDeg; }
  /** Longitude of a cell column's centre, in degrees. */
  function lonOfColumn(i) { return -180 + (i + 0.5) * AUTHORITATIVE.dLonDeg; }
  /** cos(latitude) of a row's centre: the east-west shrink factor. */
  function cosLatOfRow(j) { return Math.cos(latOfRow(j) * D2R); }

  /** Exact spherical area of one cell in a row, in square units of a sphere of radius R. */
  function cellAreaUnits2(j, R) {
    const r = R === undefined ? radiusUnits : R;
    const top = (90 - j * AUTHORITATIVE.dLatDeg) * D2R;
    const bottom = (90 - (j + 1) * AUTHORITATIVE.dLatDeg) * D2R;
    /* A latitude band's area is 2πR²|sin latTop − sin latBottom|; one column is 1/W of the band. */
    return (TAU * r * r * Math.abs(Math.sin(top) - Math.sin(bottom))) / AUTHORITATIVE.cellsLon;
  }
  /** Total area of the grid, which must be the sphere's. */
  function totalAreaUnits2(R) {
    const r = R === undefined ? radiusUnits : R;
    let sum = 0;
    for (let j = 0; j < AUTHORITATIVE.cellsLat; j++) sum += cellAreaUnits2(j, r);
    return sum * AUTHORITATIVE.cellsLon;   /* one band is all 144 columns */
  }
  /** East-west arc length of one cell at a row's centre (the parallel's circumference / W). */
  function cellWidthUnits(latDeg, R) {
    const r = R === undefined ? radiusUnits : R;
    return r * dLon * Math.cos(latDeg * D2R);
  }
  /** North-south arc length of one cell: constant, because every cell spans the same latitude step. */
  function cellHeightUnits(R) {
    const r = R === undefined ? radiusUnits : R;
    return r * dLat;
  }
  /** Straight-line (chord) spacing of adjacent cell centres along a parallel — the mesh's own spacing. */
  function cellChordUnits(latDeg, R) {
    const r = R === undefined ? radiusUnits : R;
    return 2 * r * Math.cos(latDeg * D2R) * Math.sin(dLon / 2);
  }
  /** Cell width in metres at the current presentation scale. */
  function cellWidthMetres(latDeg) {
    return cellWidthUnits(latDeg) * PRESENTATION.metresPerUnit;
  }
  /** A cell's area in square metres at the current presentation scale. */
  function cellAreaMetres2(j) {
    return cellAreaUnits2(j) * PRESENTATION.metresPerUnit * PRESENTATION.metresPerUnit;
  }
  /** A cell's area in square metres for an arbitrary (experimental) planet radius, exact on the sphere. */
  function cellAreaMetres2At(j, planetRadiusMetres) {
    const Rm = planetRadiusMetres || DEFAULT_PLANET_RADIUS_M;
    const top = (90 - j * AUTHORITATIVE.dLatDeg) * D2R;
    const bottom = (90 - (j + 1) * AUTHORITATIVE.dLatDeg) * D2R;
    return (TAU * Rm * Rm * Math.abs(Math.sin(top) - Math.sin(bottom))) / AUTHORITATIVE.cellsLon;
  }
  /** float32 spacing at a given magnitude: the vertex precision a world of that radius can offer, in units. */
  function float32Spacing(value) {
    const a = Math.abs(value) || 1;
    const e = Math.floor(Math.log2(a));
    return Math.pow(2, e - 23);
  }

  /**
   * The contradictions the current scale contains, as numbers rather than adjectives. Empty means coherent.
   * `severity` is a ratio: how many times the larger quantity exceeds the smaller.
   */
  function contractFindings(R) {
    const r = R === undefined ? radiusUnits : R;
    const reliefMetres = AUTHORITATIVE.elevationMax - AUTHORITATIVE.elevationMin;
    const eqWidth = cellWidthMetres(0);
    const out = [];
    out.push({
      id: 'relief-exceeds-world',
      severity: reliefMetres / circumferenceMetres,
      detail: 'recorded relief ' + reliefMetres + ' m spans ' + (reliefMetres / circumferenceMetres).toFixed(2) +
        'x the planet circumference (' + circumferenceMetres.toFixed(0) + ' m at ' + PRESENTATION.metresPerUnit + ' m/u)'
    });
    out.push({
      id: 'relief-exceeds-cell',
      severity: reliefMetres / eqWidth,
      detail: 'recorded relief is ' + (reliefMetres / eqWidth).toFixed(0) + 'x one equatorial cell width (' +
        eqWidth.toFixed(1) + ' m)'
    });
    out.push({
      id: 'observer-in-cell',
      severity: eqWidth / eyeMetres,
      detail: 'the observer (' + eyeMetres.toFixed(2) + ' m) is ' + (100 * eyeMetres / eqWidth).toFixed(0) +
        '% of one cell width'
    });
    out.push({
      id: 'cell-is-not-metric',
      severity: 1,
      detail: 'counts are recorded per cell and the simulation defines no cell area in metres; any density is a ' +
        'presentation assumption'
    });
    const eqArea = cellAreaUnits2(EQUATOR_ROW, r);
    const poleArea = cellAreaUnits2(0, r);
    out.push({
      id: 'polar-area',
      severity: eqArea / poleArea,
      detail: 'the equatorial cell (row ' + EQUATOR_ROW + ') is ' + (eqArea / poleArea).toFixed(1) +
        'x the area of the polar cell; per-cell counts are not per-area densities'
    });
    return out;
  }

  /**
   * Three candidate architectures, each with the numbers that decide it.
   *
   *   1. compressed — today: one small planet, one unit scale, vertical compression.
   *   2. expanded   — a declared planet radius with distance streaming and one unit scale.
   *   3. hierarchical — authoritative metres; observer-relative local frame; the planet arc is geography, not vertex
   *                     positions at human scale.
   */
  function candidates(planetRadiusMetres) {
    const Rp = planetRadiusMetres || 2500000;                    // candidate 2's declared radius, 2,500 km
    const cellArcM = (TAU * Rp / AUTHORITATIVE.cellsLon);
    const unitsPerMetre = 1 / PRESENTATION.metresPerUnit;
    const R2u = Rp * unitsPerMetre;
    const reliefU = (AUTHORITATIVE.elevationMax - AUTHORITATIVE.elevationMin) * unitsPerMetre;

    return [
      {
        id: 'compressed',
        name: 'Compressed planetary scale, corrected local presentation',
        authoritative: 'angular grid + recorded metres',
        radiusUnits: radiusUnits,
        radiusMetres: radiusUnits * PRESENTATION.metresPerUnit,
        cellArcMetres: cellWidthMetres(0),
        unitsPerMetre: PRESENTATION.metresPerUnit,
        vertical: 'sqrt over ±5000 m into ±4.2 u',
        eyeUnits: PRESENTATION.eyeUnits,
        precisionUnits: float32Spacing(radiusUnits),
        residency: '18-ring disc, 23 cells',
        strengths: [
          'already implemented; captures exist; float32 precision is ample (spacing ' +
            float32Spacing(radiusUnits).toExponential(1) + ' u)',
          'the whole planet is one scene, so the orbit-to-ground transition is a camera move, not a scene swap'
        ],
        limitations: [
          'the planet (circumference ' + circumferenceMetres.toFixed(0) + ' m) is smaller than its own relief (' +
            (AUTHORITATIVE.elevationMax - AUTHORITATIVE.elevationMin) + ' m)',
          'a 1.66 m observer in an 8.6 m cell reads a thicket, not a landscape; density is forced upward',
          'relief per cell is ' + ((AUTHORITATIVE.elevationMax - AUTHORITATIVE.elevationMin) / cellWidthMetres(0)).toFixed(0) +
            'x, so every cell edge is a cliff unless the vertical mapping is compressed (and then lowlands flood)'
        ]
      },
      {
        id: 'expanded',
        name: 'Expanded planet with distance-based streaming',
        authoritative: 'angular grid + recorded metres',
        radiusUnits: R2u,
        radiusMetres: Rp,
        cellArcMetres: cellArcM,
        unitsPerMetre: PRESENTATION.metresPerUnit,
        vertical: 'linear, 1 u = 1.75 m (relief ' + reliefU.toFixed(0) + ' u)',
        eyeUnits: PRESENTATION.eyeUnits,
        precisionUnits: float32Spacing(R2u),
        residency: 'observer-relative distance bands',
        strengths: [
          'one honest unit scale everywhere: relief, observer and organism sizes are all real',
          'a 109 km cell is a landscape; populations per cell become plausible densities'
        ],
        limitations: [
          'float32 spacing at the planet radius is ' + float32Spacing(R2u).toFixed(3) + ' u (' +
            (float32Spacing(R2u) * PRESENTATION.metresPerUnit * 100).toFixed(1) + ' cm), larger than what a 1.66 m eye ' +
            'can resolve: vertex positions need a camera-relative frame anyway',
          'the planet cannot be one mesh: residency must be distance-based and the far field needs its own scale',
          'migration: every ring, LOD band, patch window and population radius is currently expressed in cells'
        ]
      },
      {
        id: 'hierarchical',
        name: 'Hierarchical geographic coordinates with an observer-relative frame',
        authoritative: 'angular grid + recorded metres',
        radiusUnits: null,
        radiusMetres: Rp,
        cellArcMetres: cellArcM,
        unitsPerMetre: PRESENTATION.metresPerUnit,
        vertical: 'linear in the local frame; the planet arc is used for geography and the sky only',
        eyeUnits: PRESENTATION.eyeUnits,
        precisionUnits: float32Spacing(2000),
        residency: 'distance bands in metres, subdivided inside a cell',
        strengths: [
          'authoritative values stay in metres; presentation never feeds back into them',
          'positions stay small (' + float32Spacing(2000).toExponential(1) + ' u at 2 km), so precision and z-fighting ' +
            'are non-issues',
          'supports both views without one contradicting the other: a stylised system view and a metre-accurate surface'
        ],
        limitations: [
          'two presentations of the same planet must be reconciled at the transition (the "descent" seam)',
          'requires a coordinate service: cell + local metres + frame, not a single global position',
          'largest migration of the three'
        ]
      }
    ];
  }

  /**
   * What the renderer needs from the contract for a local frame, in metres. This is the shape Spike 2.5 adopts:
   * the authoritative position is (cell, local metres); units are a rendering detail.
   */
  const DEFAULT_PLANET_RADIUS_M = 2500000;   // declared presentation planet, 2,500 km

  function localFrame(centreLatDeg, centreLonDeg, metresPerUnit, planetRadiusMetres) {
    const mpu = metresPerUnit || PRESENTATION.metresPerUnit;
    const Rm = planetRadiusMetres || DEFAULT_PLANET_RADIUS_M;
    const mPerDeg = (Math.PI / 180) * Rm;
    const arcAtLat = mPerDeg * Math.cos(centreLatDeg * D2R) * AUTHORITATIVE.dLonDeg;
    return {
      centreLatDeg: centreLatDeg,
      centreLonDeg: centreLonDeg,
      metresPerUnit: mpu,
      planetRadiusMetres: Rm,
      unitsOfMetres: function (m) { return m / mpu; },
      metresOfUnits: function (u) { return u * mpu; },
      /* Local offsets only; the geodesic remains the authority beyond a few kilometres. */
      metresPerDegLat: mPerDeg,
      metresPerDegLon: mPerDeg * Math.cos(centreLatDeg * D2R),
      /* A cell's footprint here, in metres — computed per latitude, never assumed from a window. */
      cellWidthMetres: arcAtLat
    };
  }

  const api = {
    TAU, D2R, AUTHORITATIVE, PRESENTATION, DEFAULT_PLANET_RADIUS_M,
    radiusUnits, circumferenceUnits, circumferenceMetres, eyeMetres,
    EQUATOR_ROW, latOfRow, lonOfColumn, cosLatOfRow,
    cellAreaUnits2, totalAreaUnits2, cellWidthUnits, cellHeightUnits, cellChordUnits,
    cellWidthMetres, cellAreaMetres2, cellAreaMetres2At, float32Spacing,
    contractFindings, candidates, localFrame
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeScale = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
