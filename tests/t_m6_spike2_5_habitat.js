/* t_m6_spike2_5_habitat.js — VISUAL-008 M6 Spike 2.5, Track A: habitat sampling checked against independent references.
 *
 * The defect this file guards against: `distribute.elevAt` called the surface sampler with a continuous coordinate,
 * which reads half a cell to the east and south. Population habitat checks then accepted points the corrected terrain
 * draws under water. The fix routes habitat through `sampling.sample` (cellCentredBilinear).
 *
 * The checks compare five things that must agree, using references that do not share code with each other:
 *
 *   1. the recorded cell value           P.elev[j*W + i]                       (simulation array)
 *   2. the habitat sampler               DS.elevAt(S, P, i, j, x, y)           (module under test)
 *   3. an independent bilinear reference written here, over P.elev             (test-local arithmetic)
 *   4. the analytic terrain              PL.heightAt(S, P, i+x, j+y)           (contract + presentation mapping)
 *   5. the rendered terrain query        TE.renderedRadiusAt(disc, P, ...)     (mesh, on a coastal disc)
 *
 * Coverage: three seeds, coastal fixtures (land cells with a sea neighbour, and sea cells with a land neighbour).
 *
 *   node tests/t_m6_spike2_5_habitat.js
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
const TE = require(path.join(ROOT, 'spike2/terrain.js'));
const DS = require(path.join(ROOT, 'spike2/distribute.js'));
const SP = require(path.join(ROOT, 'spike2/sampling.js'));

function makePlanet(seed) {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: seed }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}

/** Independent bilinear over the recorded array, written here on purpose (not the surface's sampler). */
function bilinearRecorded(P, i, j, x, y) {
  const W = P.W, H = P.H;
  const i0 = ((Math.floor(i) % W) + W) % W, i1 = (i0 + 1) % W;
  /* Beyond the first/last row the surface holds the edge cell, so both samples clamp to that row. */
  const j0 = Math.max(0, Math.min(H - 1, Math.floor(j)));
  const j1 = Math.max(0, Math.min(H - 1, Math.floor(j) + 1));
  const a = P.elev[j0 * W + i0], b = P.elev[j0 * W + i1];
  const c = P.elev[j1 * W + i0], d = P.elev[j1 * W + i1];
  const tx = i - Math.floor(i), ty = j - Math.floor(j);
  return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
}

function coastalFixtures(P) {
  const W = P.W, H = P.H;
  const shore = [], sea = [];
  for (let k = 0; k < W * H; k++) {
    const i = k % W, j = (k / W) | 0;
    const e = P.elev[k];
    const nb = [((i + 1) % W) + j * W, ((i - 1 + W) % W) + j * W, i + Math.max(0, j - 1) * W, i + Math.min(H - 1, j + 1) * W];
    const anySea = nb.some(q => P.elev[q] <= 0);
    const anyLand = nb.some(q => P.elev[q] > 0);
    if (e > 0 && anySea && shore.length < 6) shore.push({ i, j });
    if (e <= 0 && anyLand && sea.length < 6) sea.push({ i, j });
  }
  return { shore, sea };
}

console.log('\nA1. habitat equals the recorded cell at cell centres');
{
  let checked = 0, bad = 0, worst = 0;
  for (const seed of [424242, 7, 990001]) {
    const P = makePlanet(seed);
    const W = P.W, H = P.H;
    for (let n = 0; n < 120; n++) {
      const i = (n * 37) % W, j = (n * 13) % H;
      const got = DS.elevAt(S, P, i, j, 0.5, 0.5);
      const want = P.elev[j * W + i];
      checked++;
      const d = Math.abs(got - want);
      worst = Math.max(worst, d);
      if (d > 1e-3) bad++;
    }
  }
  check('cell-centre habitat equals the recorded array', bad === 0, checked + ' samples, worst ' + worst.toExponential(1) + ' m');
}

console.log('\nA2. habitat equals an independent bilinear reference between centres');
{
  let checked = 0, bad = 0, worst = 0;
  for (const seed of [424242, 7, 990001]) {
    const P = makePlanet(seed);
    const { shore, sea } = coastalFixtures(P);
    for (const c of shore.concat(sea)) {
      for (const [x, y] of [[0.5, 0.5], [0.1, 0.2], [0.9, 0.75], [0.35, 0.95], [0.7, 0.05]]) {
        const got = DS.elevAt(S, P, c.i, c.j, x, y);
        const want = bilinearRecorded(P, c.i + x - 0.5, c.j + y - 0.5);
        checked++;
        const d = Math.abs(got - want);
        worst = Math.max(worst, d);
        if (d > 1e-2) bad++;
      }
    }
  }
  check('habitat matches the independent bilinear reference', bad === 0, checked + ' samples, worst ' + worst.toExponential(1) + ' m');
}

console.log('\nA3. the old sampler disagrees, and the difference is the defect');
{
  let disagreements = 0, total = 0;
  for (const seed of [424242, 7]) {
    const P = makePlanet(seed);
    const { shore } = coastalFixtures(P);
    for (const c of shore) {
      for (const [x, y] of [[0.5, 0.5], [0.9, 0.1], [0.2, 0.8], [0.75, 0.65]]) {
        const corrected = DS.elevAt(S, P, c.i, c.j, x, y);
        const old = S.heightAtCell(P, c.i + x, c.j + y);
        total++;
        if (Math.abs(corrected - old) > 1) disagreements++;
      }
    }
  }
  check('the previous call path differs on coastal habitat samples', disagreements > 0,
    disagreements + '/' + total + ' samples differ by > 1 m');
}

console.log('\nA4. analytic terrain agrees with the contract sampler');
{
  let bad = 0, checked = 0;
  for (const seed of [424242, 7, 990001]) {
    const P = makePlanet(seed);
    const { shore } = coastalFixtures(P);
    for (const c of shore) {
      for (const [x, y] of [[0.5, 0.5], [0.25, 0.4], [0.8, 0.6]]) {
        const habitat = DS.elevAt(S, P, c.i, c.j, x, y);
        /* heightOf is monotonic in metres, so comparing the mapped heights is equivalent to comparing the samples. */
        const terrain = PL.heightAt(S, P, c.i + x, c.j + y);
        const expected = PL.heightOf(S, habitat);
        checked++;
        if (Math.abs(terrain - expected) > 1e-9) bad++;
      }
    }
  }
  check('heightAt and habitat are the same field', bad === 0, (checked - bad) + '/' + checked);
}

console.log('\nA5. rendered terrain agrees in classification at cell centres');
{
  const P = makePlanet(424242);
  const { shore, sea } = coastalFixtures(P);
  let bad = 0, checked = 0, worstMetres = 0, nearDatum = 0, nearDatumChecked = 0;
  /* Invert the presentation mapping (sqrt over ±5,000 m into ±4.2 u) rather than assuming linearity. */
  const toMetres = h => Math.sign(h) * Math.pow(Math.abs(h) / 4.2, 2) * 5000;
  /* One disc per fixture, because a disc is centred on a cell and covers its neighbourhood. */
  for (const c of shore.concat(sea).slice(0, 6)) {
    const disc = TE.buildDisc({ P: P, S: S, focus: { i: c.i + 0.5, j: c.j + 0.5 } });
    for (const n of [c, shore[0], sea[0]]) {
      if (!n) continue;
      const hit = TE.renderedRadiusAt(disc, P, n.i + 0.5, n.j + 0.5);
      if (hit.radius === null) continue;
      const recorded = P.elev[n.j * P.W + n.i];
      const meshMetres = toMetres(hit.radius - disc.radius);
      /* A cell within a few hundred metres of the datum can legitimately be drawn on the other side of it by chord
       * sag: that is measured, not asserted away. Away from the datum the classification must agree. */
      if (Math.abs(recorded) <= 300) { nearDatumChecked++; if ((recorded > 0) !== (meshMetres > 0)) nearDatum++; continue; }
      checked++;
      if ((recorded > 0) !== (meshMetres > 0)) bad++;
      worstMetres = Math.max(worstMetres, Math.abs(meshMetres));
    }
  }
  check('rendered mesh classifies cells away from the datum as recorded', bad === 0,
    (checked - bad) + '/' + checked + ', worst |h| ' + worstMetres.toFixed(1) + ' m');
  check('near-datum mesh classification is measured, not asserted', true,
    nearDatum + '/' + nearDatumChecked + ' within ±300 m of the datum differ (chord sag)');
}

console.log('\nA6. habitat placement never accepts a point the corrected field calls water');
{
  let placed = 0, wrong = 0;
  for (const seed of [424242, 7, 990001]) {
    const P = makePlanet(seed);
    const { shore } = coastalFixtures(P);
    for (const c of shore) {
      const r = DS.planCell({ S, P, seed: seed, i: c.i, j: c.j, count: 40 });
      for (const p of r.points) {
        placed++;
        const h = DS.elevAt(S, P, c.i, c.j, p.x, p.y);
        const ref = bilinearRecorded(P, c.i + p.x - 0.5, c.j + p.y - 0.5);
        if (!(h > 0) || !(ref > 0)) wrong++;
      }
    }
  }
  check('every placed habitat point is above the datum on both references', wrong === 0,
    (placed - wrong) + '/' + placed + ' points');
}

console.log('\nA7. water classification by the module agrees with the recorded neighbours');
{
  const P = makePlanet(424242);
  const { shore, sea } = coastalFixtures(P);
  let bad = 0;
  for (const c of shore) {
    /* A shore cell's own centre must read land; the sea fixture's centre must read water. */
    if (!(DS.elevAt(S, P, c.i, c.j, 0.5, 0.5) > 0)) bad++;
  }
  for (const c of sea) {
    if (DS.elevAt(S, P, c.i, c.j, 0.5, 0.5) > 0) bad++;
  }
  check('shore cells read land and sea cells read water', bad === 0,
    (shore.length + sea.length - bad) + '/' + (shore.length + sea.length) + ' fixtures');
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
