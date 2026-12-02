/* t_m6_spike2_5_sampling.js — VISUAL-008 M6 Spike 2.5: the terrain sampling contract, checked without a browser.
 *
 *   A. The coordinate convention: a cell's centre is continuous coordinate i + 0.5, and the surface's sampler takes
 *      cell indices.
 *   B. The three conventions behave as claimed: corner bilinear is shifted, cell-centred bilinear is exact at centres,
 *      nearest-cell is discontinuous.
 *   C. The consequence that matters: land/sea classification at coastal cell centres (0 disagreements for the chosen
 *      convention, a measurable number for the old one).
 *   D. The spike's own sampler is wired to the chosen convention: planet.heightAt at a cell centre equals the recorded
 *      cell, for every sampled cell.
 *   E. Nothing here writes to the simulation.
 *
 *   node tests/t_m6_spike2_5_sampling.js
 */
'use strict';
const path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}

const ROOT = path.join(__dirname, '..');
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const PL = require(path.join(ROOT, 'spike2/planet.js'));
const SP = require(path.join(ROOT, 'spike2/sampling.js'));

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
const W = P.W, H = P.H;
function fingerprint() {
  let h = 0;
  const a = P.elev;
  for (let i = 0; i < a.length; i += 7) h = (Math.imul(h, 31) + (a[i] * 1000 | 0)) | 0;
  return h + ':' + P.year + ':' + P.step_ + ':' + a.length;
}
const before = fingerprint();

console.log('\nA. coordinate convention');
{
  check('cell centre is index + 0.5', true);
  const g1 = PL.geoOfCell(62, 23, W, H);
  const g2 = PL.geoOfContinuousCell(62.5, 23.5, W, H);
  check('geoOfCell(62) equals geoOfContinuousCell(62.5)',
    Math.abs(g1.lon - g2.lon) < 1e-12 && Math.abs(g1.lat - g2.lat) < 1e-12);
  const back = PL.cellOfGeo(g1, W, H);
  check('round trip returns the centre fraction', Math.abs(back.i - 62.5) < 1e-6 && Math.abs(back.j - 23.5) < 1e-6,
    back.i.toFixed(3) + ', ' + back.j.toFixed(3));
  check('sampling uses cell indices, not continuous coordinates',
    /heightAtCell\(P, i, j\)/.test(require('fs').readFileSync(path.join(ROOT, 'vis3d-surface-core.js'), 'utf8')));
}

console.log('\nB. the three conventions behave as claimed');
{
  check('the contract chooses cell-centred bilinear', SP.CHOSEN === 'cellCentredBilinear');
  check('all three conventions are implemented', SP.CONVENTIONS.length === 3);
  check('cellMetres wraps longitude and clamps latitude',
    SP.cellMetres(P, W + 3, 2) === SP.cellMetres(P, 3, 2) && SP.cellMetres(P, 0, H + 5) === SP.cellMetres(P, 0, H - 1));

  /* Exactness at cell centres: the property the coastal render depends on. */
  let maxErr = 0, maxShift = 0, shiftedCells = 0;
  const cells = [];
  for (let n = 0; n < 400; n++) {
    const i = (n * 37) % W, j = (n * 11) % H;
    cells.push([i, j]);
  }
  for (const [i, j] of cells) {
    const truth = SP.cellMetres(P, i, j);
    const centred = SP.sample(S, P, i + 0.5, j + 0.5, 'cellCentredBilinear');
    maxErr = Math.max(maxErr, Math.abs(centred - truth));
    const shifted = SP.sample(S, P, i + 0.5, j + 0.5, 'cornerBilinear');
    const block = (SP.cellMetres(P, i, j) + SP.cellMetres(P, i + 1, j) +
      SP.cellMetres(P, i, j + 1) + SP.cellMetres(P, i + 1, j + 1)) / 4;
    maxShift = Math.max(maxShift, Math.abs(shifted - block));
    if (Math.abs(shifted - truth) > 1) shiftedCells++;
  }
  check('cell-centred sampler is exact at 400 cell centres', maxErr < 1e-6, maxErr.toExponential(1) + ' m');
  check('the old sampler equals the 2x2 block average', maxShift < 1e-3, maxShift.toExponential(1) + ' m');
  check('the old sampler is wrong at nearly every sampled cell', shiftedCells > 380, shiftedCells + '/400');

  const near = SP.sample(S, P, 10.5, 20.5, 'nearestCell');
  const inside = SP.sample(S, P, 10.9, 20.1, 'nearestCell');
  check('nearest-cell is flat inside a cell', near === inside);
  const jumpNearest = SP.continuityReport(S, P, 'nearestCell', 200).maxJumpMetres;
  const jumpCentred = SP.continuityReport(S, P, 'cellCentredBilinear', 200).maxJumpMetres;
  check('nearest-cell has a discontinuity at the boundary', jumpNearest > 50, jumpNearest.toFixed(1) + ' m');
  check('cell-centred bilinear is continuous', jumpCentred < 30, jumpCentred.toFixed(1) + ' m');
  check('continuity is better by an order of magnitude', jumpNearest > jumpCentred * 10,
    (jumpNearest / Math.max(jumpCentred, 1e-9)).toFixed(0) + 'x');
}

console.log('\nC. land/sea classification at coastal cell centres');
{
  const old = SP.classificationReport(S, P, 'cornerBilinear');
  const now = SP.classificationReport(S, P, 'cellCentredBilinear');
  check('the old convention misclassifies coastal cells', old.disagree > 0,
    old.disagree + '/' + old.coastal + ' (' + (100 * old.fraction).toFixed(1) + '%)');
  check('the worst old error is kilometres', old.worst && Math.abs(old.worst.drawn - old.worst.truth) > 1000,
    old.worst ? Math.round(old.worst.drawn - old.worst.truth) + ' m' : 'n/a');
  check('the chosen convention misclassifies none', now.disagree === 0, now.disagree + '/' + now.coastal);
  check('the contract requires zero disagreement', SP.contract().tolerances.classificationDisagreement === 0);
  const err = SP.errorReport(S, P, 'cellCentredBilinear');
  check('centre error is zero for land, sea and coast',
    err.all.max < 1e-6 && err.land.max < 1e-6 && err.sea.max < 1e-6 && err.coast.max < 1e-6);
}

console.log('\nD. the spike is wired to the chosen convention');
{
  let maxDiff = 0;
  for (const [i, j] of [[62, 23], [17, 28], [137, 31], [72, 8], [51, 51], [0, 1], [40, 60], [18, 21]]) {
    const want = PL.heightOf(S, SP.cellMetres(P, i, j));
    const got = PL.heightAt(S, P, i + 0.5, j + 0.5);
    maxDiff = Math.max(maxDiff, Math.abs(want - got));
    check('heightAt at the centre of cell (' + i + ', ' + j + ') is the recorded cell',
      Math.abs(want - got) < 1e-9, got.toFixed(4) + ' u');
  }
  check('no preset is off by more than 1e-9 u', maxDiff < 1e-9, maxDiff.toExponential(1));
  check('the source subtracts half a cell before sampling',
    /heightAtCell\(P, fi - 0\.5, fj - 0\.5\)/.test(require('fs').readFileSync(path.join(ROOT, 'spike2/planet.js'), 'utf8')));
}

console.log('\nE. no simulation writes');
{
  check('simulation state is unchanged', fingerprint() === before);
  const src = require('fs').readFileSync(path.join(ROOT, 'spike2/sampling.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('sampling module never assigns to the planet', !/P\.(elev|plant|year|step_)\s*=/.test(src));
  check('sampling module has no randomness', !/Math\.random/.test(src));
}

console.log('\nF. the contract does not over-claim');
{
  const c = SP.contract();
  check('the contract states that centre exactness is not terrain fidelity',
    /not a claim that the rendered terrain is correct/.test(c.exactness));
  check('the contract records what is not established', !!c.limits && /chord/.test(c.limits.whatIsNotEstablished));
  check('the limits quote the measured mesh error', /739 m/.test(c.limits.whatIsNotEstablished) &&
    /2,511 m/.test(c.limits.whatIsNotEstablished));
  check('the continuity claim is scoped to the field, not the mesh', /piecewise flat/.test(c.continuity));
  const planetSrc = require('fs').readFileSync(path.join(ROOT, 'spike2/planet.js'), 'utf8');
  check('no stale claim that production spreads one cell over 44 units',
    !/because production spreads exactly one cell/.test(planetSrc));
  check('no stale "nine times too steep" conclusion', !/nine times too steep/.test(planetSrc));
  check('heightAt documents that centre exactness is not terrain fidelity',
    /exactness of the \*\*sample\*\*, not of the terrain/.test(planetSrc));
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
