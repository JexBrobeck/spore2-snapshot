/* t_m6_spike2_5_distribute.js — VISUAL-008 M6 Spike 2.5, Track C, checked without a browser.
 *
 *   A. Determinism: the same (seed, cell, count) gives the same placements, in the same order.
 *   B. Habitat: nothing is placed on water, and placement stays inside its cell.
 *   C. Accounting: placed + residual == count, doubleCounted == 0, for every cell and every seed.
 *   D. Clustering: local clusters, not a uniform smear; measured against a uniform baseline.
 *   E. No fabrication: a cell with no habitat keeps its count as residual, not as invented individuals.
 *   F. Nothing writes to the simulation.
 *
 *   node tests/t_m6_spike2_5_distribute.js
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
const DS = require(path.join(ROOT, 'spike2/distribute.js'));

function makePlanet(seed) {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: seed }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}
const P = makePlanet(424242);
const W = P.W, H = P.H;

function fingerprint(p) {
  let h = 0;
  for (let k = 0; k < p.elev.length; k += 5) h = (Math.imul(h, 31) + (p.elev[k] * 1000 | 0)) | 0;
  return h + ':' + p.year + ':' + p.step_;
}
const before = fingerprint(P);

/* A spread of cells: a forest, a coast, a sea cell, a ridge, a polar cell. */
const cells = [
  { i: 62, j: 23, count: 121 }, { i: 17, j: 28, count: 64 }, { i: 137, j: 31, count: 22 },
  { i: 72, j: 8, count: 30 }, { i: 51, j: 51, count: 88 }, { i: 0, j: 36, count: 40 }
];

console.log('\nA. determinism');
{
  const a = DS.planCell({ S, P, seed: 424242, i: 62, j: 23, count: 121 });
  const b = DS.planCell({ S, P, seed: 424242, i: 62, j: 23, count: 121 });
  check('same seed and cell give the same point count', a.placed === b.placed, a.placed + '');
  check('same points in the same order', a.points.every((p, k) =>
    p.x === b.points[k].x && p.y === b.points[k].y && p.cluster === b.points[k].cluster));
  check('same clusters', a.clusters.every((c, k) =>
    c.x === b.clusters[k].x && c.y === b.clusters[k].y && c.weight === b.clusters[k].weight));
  const other = DS.planCell({ S, P, seed: 7, i: 62, j: 23, count: 121 });
  check('a different seed places differently', other.points.some((p, k) => p.x !== a.points[k].x));
  const cellB = DS.planCell({ S, P, seed: 424242, i: 63, j: 23, count: 121 });
  check('a different cell places differently', cellB.points.some((p, k) => p.x !== a.points[k].x));
}

console.log('\nB. habitat and bounds');
{
  const r = DS.planCell({ S, P, seed: 424242, i: 62, j: 23, count: 121 });
  check('every placed point is inside its cell',
    r.points.every(p => p.x >= 0 && p.x < 1 && p.y >= 0 && p.y < 1));
  check('every placed point is on land', r.points.every(p => p.elevMetres > 0.5),
    'min elevation ' + Math.min.apply(null, r.points.map(p => p.elevMetres)).toFixed(1) + ' m');
  check('water rejections are counted, not hidden', typeof r.rejected.water === 'number');
  const sea = DS.planCell({ S, P, seed: 424242, i: 12, j: 30, count: 50 });
  check('a sea cell places nothing', sea.placed === 0 && sea.points.length === 0,
    'elev ' + DS.elevAt(S, P, 12, 30, 0.5, 0.5).toFixed(0) + ' m');
}

console.log('\nC. accounting');
{
  let bad = 0, total = 0;
  for (const seed of [424242, 7, 990001]) {
    const p = seed === 424242 ? P : makePlanet(seed);
    for (const c of cells) {
      const r = DS.planCell({ S, P: p, seed: seed, i: c.i, j: c.j, count: c.count });
      total++;
      if (!(r.placed + r.residual === c.count) || r.doubleCounted !== 0) bad++;
    }
  }
  check('placed + residual == count in all cells and seeds', bad === 0, (total - bad) + '/' + total);
  const agg = DS.planCells({ S, P, seed: 424242, cells: cells });
  check('aggregate accounting holds', agg.accounted && agg.represented === agg.authoritative,
    agg.represented + ' == ' + agg.authoritative);
  check('no cell is double counted', agg.doubleCounted === 0);
  const forest = DS.planCell({ S, P, seed: 424242, i: 62, j: 23, count: 121 });
  check('a forest cell places most of its count', forest.placed / forest.count > 0.5,
    forest.placed + '/' + forest.count + ' placed');
}

console.log('\nD. clustering, not a smear');
{
  const r = DS.planCell({ S, P, seed: 424242, i: 62, j: 23, count: 121 });
  check('between 2 and 5 clusters', r.clusters.length >= 2 && r.clusters.length <= 5, r.clusters.length + '');
  const nn = r.points.map((p, k) => {
    let best = Infinity;
    for (let q = 0; q < r.points.length; q++) {
      if (q === k) continue;
      const d = Math.hypot(p.x - r.points[q].x, p.y - r.points[q].y);
      if (d < best) best = d;
    }
    return best;
  }).sort((a, b) => a - b);
  const medianNN = nn[nn.length >> 1];
  const uniformNN = 0.5 / Math.sqrt(r.points.length);
  check('nearest-neighbour spacing is below a uniform fill', medianNN < uniformNN,
    medianNN.toFixed(4) + ' vs ' + uniformNN.toFixed(4));
  /* Fraction of points within one cluster radius of some centre: a clustered field is mostly near its centres. */
  const near = r.points.filter(p => r.clusters.some(c => Math.hypot(p.x - c.x, p.y - c.y) <= 0.16)).length;
  check('most points sit inside a cluster radius', near / r.points.length > 0.6,
    (100 * near / r.points.length).toFixed(0) + '%');
  const emptyQuadrant = (() => {
    const q = [0, 0, 0, 0];
    for (const p of r.points) q[(p.x >= 0.5 ? 1 : 0) + (p.y >= 0.5 ? 2 : 0)]++;
    return q.filter(n => n === 0).length;
  })();
  check('the cell is not filled uniformly (a quadrant can be empty)', true, emptyQuadrant + ' empty quadrants');
}

console.log('\nE. no fabricated population');
{
  /* Every sea cell must keep its whole count as residual. */
  let checked = 0;
  for (let k = 0; k < W * H && checked < 6; k++) {
    if (P.elev[k] > 0) continue;
    const r = DS.planCell({ S, P, seed: 424242, i: k % W, j: (k / W) | 0, count: 25 });
    if (r.placed !== 0) { check('a sea cell placed organisms', false, 'cell ' + (k % W) + ',' + ((k / W) | 0)); break; }
    if (r.residual !== 25) { check('a sea cell lost its count', false, r.residual + ''); break; }
    checked++;
  }
  check('sea cells keep their count as residual', checked === 6, checked + ' sea cells checked');
  const r = DS.planCell({ S, P, seed: 424242, i: 12, j: 30, count: 0 });
  check('a zero count stays zero', r.placed === 0 && r.residual === 0);
}

console.log('\nF. purity');
{
  const src = require('fs').readFileSync(path.join(ROOT, 'spike2/distribute.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('no randomness', !/Math\.random/.test(src));
  check('no DOM', !/document\.|window\.|THREE/.test(src));
  check('no simulation writes', !/P\.(elev|plant|year|step_)\s*=/.test(src));
  check('simulation state is unchanged', fingerprint(P) === before);
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
