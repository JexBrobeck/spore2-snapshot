/* spike2/radius-study.js — VISUAL-008 M6 Spike 2.5, Track A: what an experimental planet radius changes.
 *
 * The simulator does not establish a physical radius. 2,500 km is an experimental parameter, and this script prices
 * several alternatives with the same arithmetic: cell footprint, recorded relief relative to a cell, observer relative
 * to a cell, walking time, streaming band composition, and the spacing implied by a recorded count.
 *
 * The last one is the finding that matters for Track E. A cell carries a count but no area. At a small radius the count
 * is a thicket; at a large radius the same count is one tree per tens of square kilometres. Neither is "the recorded
 * density", because the simulation never defined one. Any forest we draw is therefore a *representation* with a
 * declared density, which is exactly what the canopy-accounting rules require.
 *
 *   node spike2/radius-study.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const PL = require(path.join(__dirname, 'planet.js'));
const SC = require(path.join(__dirname, 'scale.js'));
const ST = require(path.join(__dirname, 'stream.js'));

const RADII_KM = [1000, 1750, 2500, 4000, 6371];
const D2R = Math.PI / 180;
const FOREST = { lon: -23.17 * D2R, lat: 31.38 * D2R };
const RECORDED_WOODY_PER_CELL = 121;     /* the forest cell measured in Revision 3 */
const CANOPY_DIAMETER_M = 6;             /* a broadleaf crown, at 1.75 m per unit and R3's 0.5–3.4 u crowns */

function bandCounts(radiusMetres) {
  const inv = (a, b, c, d) => {
    const r = PL.inverse(a, b, c, d);
    return { distance: r.dist * (radiusMetres / PL.R_PLANET) };
  };
  const s = ST.createStream({ W: 144, H: 72, seed: 424242, radiusMetres: radiusMetres, inverse: inv,
    rebaseMetres: 150, maxResident: 2000 });
  const p = s.plan(FOREST.lon, FOREST.lat);
  return {
    near: p.bands.near.resident, mid: p.bands.mid.resident, far: p.bands.far.resident,
    dropped: p.dropped, total: p.items.length,
    levels: { near: p.bands.near.level, mid: p.bands.mid.level, far: p.bands.far.level }
  };
}

const out = {
  generated: new Date().toISOString(),
  seed: 424242,
  note: 'Experimental radii; the simulator defines no physical radius. ' + RECORDED_WOODY_PER_CELL +
    ' woody individuals per cell is the Revision 3 forest-cell count, used here only to show what a count without an area implies.',
  canopyDiameterMetres: CANOPY_DIAMETER_M,
  recordedWoodyPerCell: RECORDED_WOODY_PER_CELL,
  radii: []
};

for (const km of RADII_KM) {
  const R = km * 1000;
  const cellW = (2 * Math.PI * R) / 144;
  const cellH = (Math.PI * R) / 72;
  const cellKm2 = (cellW * cellH) / 1e6;
  const spacingM = Math.sqrt((cellW * cellH) / RECORDED_WOODY_PER_CELL);
  const walkSecPerCell = cellW / 1.4;                       /* 1.4 m/s, a walking pace */
  const reliefRatio = 7500 / cellW;
  const observerRatio = 1.6625 / cellW;
  const streams = bandCounts(R);
  out.radii.push({
    radiusKm: km,
    cellWidthMetres: +cellW.toFixed(1),
    cellHeightMetres: +cellH.toFixed(1),
    cellAreaKm2: +cellKm2.toFixed(1),
    reliefToCell: +reliefRatio.toFixed(1),
    observerToCellPercent: +(100 * observerRatio).toFixed(3),
    walkingMinutesPerCell: +(walkSecPerCell / 60).toFixed(1),
    recordedSpacingMetres: +spacingM.toFixed(2),
    recordedSpacingOverCanopy: +(spacingM / CANOPY_DIAMETER_M).toFixed(2),
    readsAsForest: spacingM <= CANOPY_DIAMETER_M,
    streaming: streams,
    float32SpacingUnits: +SC.float32Spacing(km * 1000 / 1.75).toExponential(2)
  });
}

fs.writeFileSync(path.join(__dirname, 'bench-radii.json'), JSON.stringify(out, null, 2) + '\n');

const pad = (s, n) => String(s).padStart(n);
console.log('radius | cell width | cell area | relief/cell | walk/cell | tree spacing | spacing/canopy | near/mid/far | float32');
for (const r of out.radii) {
  console.log([
    pad(r.radiusKm + ' km', 8), pad((r.cellWidthMetres / 1000).toFixed(1) + ' km', 10),
    pad(r.cellAreaKm2.toLocaleString('en-US') + ' km²', 14), pad(r.reliefToCell, 11),
    pad(r.walkingMinutesPerCell + ' min', 10), pad(r.recordedSpacingMetres + ' m', 12),
    pad(r.recordedSpacingOverCanopy + 'x', 14),
    pad(r.streaming.near + '/' + r.streaming.mid + '/' + r.streaming.far, 14),
    pad(r.float32SpacingUnits, 8)
  ].join(' | '));
}
console.log('\nwrote spike2/bench-radii.json');
