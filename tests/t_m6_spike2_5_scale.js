/* t_m6_spike2_5_scale.js — VISUAL-008 M6 Spike 2.5: the scale contract, checked without a browser.
 *
 *   A. The contract agrees with the simulator's own declarations (144 × 72 cells, 2.5° steps, row centres at
 *      90 − (j + 0.5)·dLat) and with the spike's presentation constants.
 *   B. Spherical geometry is exact: the 10,368 cell areas sum to 4πR², a latitude band's area matches a numerical
 *      integral, meridians sum to πR, and cells shrink toward the poles by their true solid angle.
 *   C. Arc and chord are distinguished; a chord is always shorter, and the difference is small on this grid.
 *   D. The current presentation is internally contradictory, and the contradiction is quantified rather than asserted:
 *      relief exceeds the planet's circumference; relief exceeds a cell by ~900×; the observer is 1/5 of a cell.
 *   E. Three candidate architectures are priced with the same arithmetic, including float32 vertex precision.
 *   F. The production window (44 units / 9 cells) is the same local scale the spike uses — the "nine times too small"
 *      reading of Revision 3 was a category error, not a defect. This is asserted against production's own source.
 *   G. The module is pure: no RNG, no DOM, no filesystem, no writes, frozen contracts.
 *
 *   node tests/t_m6_spike2_5_scale.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1e-9 : tol);
const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));

const SC = require('../spike2/scale.js');
const PL = require('../spike2/planet.js');
const ROOT = path.join(__dirname, '..');
const simSrc = fs.readFileSync(path.join(ROOT, 'sim.js'), 'utf8');
const prodSrc = fs.readFileSync(path.join(ROOT, 'vis3d-surface-core.js'), 'utf8');

console.log('\nA. contract agrees with the simulator');
{
  const mW = /this\.W = W \|\| (\d+)/.exec(simSrc);
  const mH = /this\.H = H \|\| (\d+)/.exec(simSrc);
  check('simulator grid is 144 x 72', !!mW && !!mH && +mW[1] === 144 && +mH[1] === 72,
    mW && mH ? mW[1] + ' x ' + mH[1] : 'not found');
  check('contract declares the same grid', SC.AUTHORITATIVE.cellsLon === 144 && SC.AUTHORITATIVE.cellsLat === 72);
  check('longitude step is 2.5°', near(SC.AUTHORITATIVE.dLonDeg, 2.5));
  check('latitude step is 2.5°', near(SC.AUTHORITATIVE.dLatDeg, 2.5));
  check('row 0 centre is 88.75° N', near(SC.latOfRow(0), 88.75));
  check('row 71 centre is 88.75° S', near(SC.latOfRow(71), -88.75));
  check('column 0 centre is -178.75°', near(SC.lonOfColumn(0), -178.75));
  check('simulator computes the same row centres',
    /90 - \(j \+ 0\.5\) \* dl/.test(simSrc));
  check('contract matches the spike radius', rel(SC.radiusUnits, PL.R_PLANET) < 1e-12,
    SC.radiusUnits.toFixed(4) + ' vs ' + PL.R_PLANET.toFixed(4));
  check('contract matches the spike cell scale', rel(SC.PRESENTATION.unitsPerCell, PL.CELL_UNITS) < 1e-12);
  check('contract matches the spike eye height', SC.PRESENTATION.eyeUnits === PL.EYE_GROUND);
  check('contract matches metres per unit', SC.PRESENTATION.metresPerUnit === PL.METRES_PER_UNIT);
  check('observer height in metres is 1.6625', near(SC.eyeMetres, 1.6625, 1e-12), SC.eyeMetres + ' m');
}

console.log('\nB. spherical geometry is exact');
{
  const R = SC.radiusUnits;
  const total = SC.totalAreaUnits2();
  check('10,368 cells sum to 4πR²', rel(total, 4 * Math.PI * R * R) < 1e-9,
    total.toFixed(6) + ' vs ' + (4 * Math.PI * R * R).toFixed(6));
  /* Numerical integral of a band's area, as an independent check of the closed form. */
  const j = 17;
  const latTop = 90 - j * 2.5, latBot = 90 - (j + 1) * 2.5;
  let band = 0;
  const N = 20000;
  for (let s = 0; s < N; s++) {
    const lat = (latTop + (s + 0.5) / N * (latBot - latTop)) * Math.PI / 180;
    band += Math.cos(lat) * (Math.abs(latTop - latBot) * Math.PI / 180 / N);
  }
  band *= R * R * 2 * Math.PI;
  check('row 17 area matches a numerical integral', rel(SC.cellAreaUnits2(j) * 144, band) < 1e-6,
    (SC.cellAreaUnits2(j) * 144).toFixed(8) + ' vs ' + band.toFixed(8));
  let meridians = 0;
  for (let r = 0; r < 72; r++) meridians += SC.cellHeightUnits();
  check('72 north-south cells span πR', rel(meridians, Math.PI * R) < 1e-9);
  const eq = SC.cellAreaUnits2(SC.EQUATOR_ROW), pole = SC.cellAreaUnits2(0);
  check('row 0 is the polar row, not the equator', near(SC.latOfRow(0), 88.75));
  check('equatorial cell is ~46x the polar cell', eq / pole > 40 && eq / pole < 50, (eq / pole).toFixed(2) + 'x');
  check('area ratio matches the sin-difference identity',
    rel(eq / pole, (Math.sin(2.5 * Math.PI / 180) - Math.sin(0)) /
      (Math.sin(Math.PI / 2) - Math.sin(87.5 * Math.PI / 180))) < 1e-9);
  check('cos(lat) shrinks the east-west width toward the pole',
    SC.cellWidthUnits(88.75) < SC.cellWidthUnits(0) * 0.03);
  check('cell at the equator is about 23.9 u²', near(eq, 23.9, 0.05), eq.toFixed(3) + ' u²');
  check('polar cell is about 0.52 u²', near(pole, 0.522, 0.01), pole.toFixed(3) + ' u²');
}

console.log('\nC. arc and chord are distinct quantities');
{
  for (const lat of [0, 45, 75, 88.75]) {
    check('chord < arc at ' + lat + '°', SC.cellChordUnits(lat) < SC.cellWidthUnits(lat));
  }
  check('chord approaches arc on this 2.5° grid', SC.cellChordUnits(0) / SC.cellWidthUnits(0) > 0.9999,
    (SC.cellChordUnits(0) / SC.cellWidthUnits(0)).toFixed(6));
  check('equatorial cell width is 8.556 m at 1.75 m/u', near(SC.cellWidthMetres(0), 8.5556, 1e-3),
    SC.cellWidthMetres(0).toFixed(4) + ' m');
}

console.log('\nD. the current presentation is contradictory, and measured');
{
  const f = SC.contractFindings();
  const byId = Object.fromEntries(f.map(x => [x.id, x]));
  check('five findings are reported', f.length === 5, f.length + '');
  check('every finding has a positive finite severity',
    f.every(x => Number.isFinite(x.severity) && x.severity > 0));
  check('planet circumference is about 1.23 km', near(SC.circumferenceMetres, 1232, 2),
    SC.circumferenceMetres.toFixed(1) + ' m');
  check('recorded relief exceeds the planet circumference', byId['relief-exceeds-world'].severity > 6,
    byId['relief-exceeds-world'].severity.toFixed(1) + 'x');
  check('recorded relief exceeds one cell by ~876x', byId['relief-exceeds-cell'].severity > 800,
    byId['relief-exceeds-cell'].severity.toFixed(0) + 'x');
  check('the observer occupies about a fifth of a cell', byId['observer-in-cell'].severity > 4.5 &&
    byId['observer-in-cell'].severity < 6, byId['observer-in-cell'].severity.toFixed(2) + 'x');
  check('the contract states that counts have no metric area',
    byId['cell-is-not-metric'].detail.indexOf('no cell area') >= 0);
  check('polar cells are ~46x smaller than equatorial cells', byId['polar-area'].severity > 40,
    byId['polar-area'].severity.toFixed(1) + 'x');
}

console.log('\nE. candidates are priced with the same arithmetic');
{
  const c = SC.candidates();
  check('three candidates', c.length === 3 && c.map(x => x.id).join(',') === 'compressed,expanded,hierarchical');
  check('each candidate has strengths and limitations',
    c.every(x => x.strengths.length >= 2 && x.limitations.length >= 2));
  const [comp, exp, hier] = c;
  check('compressed radius equals the spike radius', comp.radiusUnits === SC.radiusUnits);
  check('expanded radius is the declared 2,500 km', exp.radiusMetres === 2500000);
  check('expanded cell arc is ~109 km', near(exp.cellArcMetres, 109083, 50),
    (exp.cellArcMetres / 1000).toFixed(1) + ' km');
  check('hierarchical has no global radius', hier.radiusUnits === null);
  check('float32 precision degrades with radius', comp.precisionUnits < exp.precisionUnits);
  check('expanded precision exceeds what a 1.66 m eye needs', exp.precisionUnits > 0.05,
    exp.precisionUnits.toFixed(3) + ' u');
  check('hierarchical keeps positions precise', hier.precisionUnits < 1e-3,
    hier.precisionUnits.toExponential(1) + ' u');
  check('the expanded limitation names camera-relative frames',
    exp.limitations.join(' ').indexOf('camera-relative') >= 0);
  check('each candidate declares its residency model', c.every(x => typeof x.residency === 'string' && x.residency));
}

console.log('\nF. the production window is a presentation, not a cell width');
{
  const mSize = /const SIZE = (\d+);/.exec(prodSrc);
  const mWin = /const WINDOW_CELLS = (\d+);/.exec(prodSrc);
  check('production declares SIZE = 44', !!mSize && +mSize[1] === 44);
  check('production declares WINDOW_CELLS = 9', !!mWin && +mWin[1] === 9);
  check('production\'s own units per cell equals the spike\'s', near(44 / 9, PL.CELL_UNITS, 1e-12),
    (44 / 9).toFixed(4) + ' vs ' + PL.CELL_UNITS.toFixed(4));
  check('production labels the window as stylised, not metres',
    /stylised, never reported as metres/.test(prodSrc));
  check('the contract says a window does not define a cell', /does not define a cell/.test(SC.PRESENTATION.note));
}

console.log('\nG. the contract is a pure description');
{
  check('contract objects are frozen', Object.isFrozen(SC.AUTHORITATIVE) && Object.isFrozen(SC.PRESENTATION));
  const srcAll = fs.readFileSync(path.join(ROOT, 'spike2/scale.js'), 'utf8');
  const src = srcAll.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('no randomness', !/Math\.random/.test(src));
  check('no DOM', !/document\.|window\.|THREE/.test(src));
  check('no filesystem or storage', !/require\('fs'\)|localStorage|indexedDB/.test(src));
  check('no evaluation of simulation state', !/\bsave\b|\bstep_\b|\byear\b/.test(src));
  const lf = SC.localFrame(45, 10);
  check('local frame round-trips metres and units', near(lf.metresOfUnits(lf.unitsOfMetres(120)), 120));
  check('local frame cell width is latitude-dependent',
    rel(lf.cellWidthMetres, 2500000 * Math.PI / 180 * 2.5 * Math.cos(45 * Math.PI / 180)) < 1e-12,
    (lf.cellWidthMetres / 1000).toFixed(1) + ' km at 45°');
  check('local frame metres per degree latitude is πR/180',
    near(lf.metresPerDegLat, 2500000 * Math.PI / 180, 1e-6));
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
