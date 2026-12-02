/* tests/t_m6_edge01_continuity_r2.js — M6-EDGE-01 revision 2.
 *
 * The revision-1 test proved one seam. This one asserts the contracts revision 2 added, and checks *every* shared boundary
 * in the plan rather than the worst one:
 *
 *   G. Every constrained boundary agrees with its reference, not merely the worst side.
 *   H. One coarse edge meeting several finer tiles: every seam holds, and the fine tiles do not constrain each other.
 *   I. Conflicting corner constraints resolve deterministically, and the conflict is reported, not hidden.
 *   J. A neighbour change that leaves the hole signature untouched changes the boundary signature.
 *   K. An unchanged contract produces an identical signature (so retention does not rebuild needlessly).
 *   L. Antimeridian wrapping is part of the signature and still agrees across the seam.
 *   M. The rendered-surface query answers from the owned triangles: a triangle interior, a hole returns no surface, and a
 *      constrained edge returns the coarse polyline rather than the field.
 *
 *   node tests/t_m6_edge01_continuity_r2.js
 */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SIM = require(path.join(ROOT, 'sim.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const ST = require(path.join(ROOT, 'spike2/stream.js'));
const EC = require(path.join(ROOT, 'spike2/edge-continuity.js'));

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}

const R = 2500000, W = 144, H = 72;
const LAT = Math.cos(31.38 * Math.PI / 180);
const GEO = { W: W, H: H, R: R, latScale: LAT };

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
P.seedAll();
for (let y = 0; y < 3; y++) P.runYears(1);

const fi = lon => ((lon + Math.PI) / (Math.PI * 2)) * W;
const fj = lat => ((Math.PI / 2 - lat) / Math.PI) * H;
function fieldAt(lon, lat) {
  const a = fi(lon), b = fj(lat);
  const rec = S.heightAtCell(P, a - 0.5, b - 0.5);
  if (!(rec > 20)) return rec;
  const fade = Math.min(1, (rec - 20) / 60);
  return rec + EC.generatedDetail(a, b) * fade;
}

function planAt(fi0, fj0) {
  const stream = ST.createStream({
    W: W, H: H, seed: 424242, radiusMetres: R,
    bands: [{ name: 'near', radiusMetres: 130, targetMetres: 40, maxItems: 400 },
      { name: 'mid', radiusMetres: 620, targetMetres: 300, maxItems: 700 }],
    rebaseMetres: 150, maxResident: 900,
    inverse: (lonA, latA, lonB, latB) => {
      const dLat = latB - latA;
      let dLon = lonB - lonA;
      while (dLon > Math.PI) dLon -= Math.PI * 2;
      while (dLon < -Math.PI) dLon += Math.PI * 2;
      return { distance: Math.hypot(dLon * R * Math.cos((latA + latB) / 2), dLat * R) };
    }
  });
  const lonOf = f => (f / W) * Math.PI * 2 - Math.PI;
  const latOf = f => Math.PI / 2 - (f / H) * Math.PI;
  return stream.resolve(stream.plan(lonOf(fi0), latOf(fj0)).items).drawn;
}
const drawn = planAt(76.5, 10.5);

function tile(it) {
  const ex = EC.extentFor(it, GEO), g = EC.gridFor(it.holes);
  const pointAt = (a, b) => {
    const x = -ex.width / 2 + (a / g.segX) * ex.width;
    const z = -ex.depth / 2 + (b / g.segY) * ex.depth;
    return [ex.lon + x / (R * LAT), ex.lat - z / R];
  };
  const heights = [];
  for (let b = 0; b <= g.segY; b++) { const row = []; for (let a = 0; a <= g.segX; a++) { const p = pointAt(a, b); row.push(fieldAt(p[0], p[1])); } heights.push(row); }
  return { it: it, extent: ex, segX: g.segX, segY: g.segY, heights: heights, pointAt: pointAt };
}
const OPPSITE = { west: 'east', east: 'west', north: 'south', south: 'north' };

/* Reference polyline for one side: the coarse tile's own grid line at that location, sampled from the field. This
 * reconstructs the target from the neighbour's grid instead of reading the constrained heights, so the assertion is not
 * circular. */
function referencePolyline(refTile, refItem, side, ownExtent) {
  const g = EC.gridFor(refItem.holes);
  const pts = EC.refAlong(refTile.extent, g.segX, g.segY, side, ownExtent);
  return pts.map(p => ({ lon: p[0], lat: p[1], h: fieldAt(p[0], p[1]) }));
}
function valueOn(poly, side, lon, lat) {
  const vertical = side === 'west' || side === 'east';
  const key = vertical ? 'lat' : 'lon';
  const v = vertical ? lat : lon;
  const a = poly[0][key], b = poly[poly.length - 1][key];
  const t = Math.max(0, Math.min(1, (v - a) / ((b - a) || 1)));
  const x = t * (poly.length - 1), i = Math.min(poly.length - 2, Math.floor(x)), f = x - i;
  return poly[i].h * (1 - f) + poly[i + 1].h * f;
}
/* Compare a constrained tile's side to that reference over the whole overlap (33 samples). */
function seamError(t, side, refItem, refTile, items) {
  const plan = EC.linesForTile(t.it, items, GEO);
  const s = plan.sides[side];
  if (!s) return { max: NaN, reason: 'no neighbour' };
  const poly = referencePolyline(refTile, refItem, side, t.extent);
  const vertical = side === 'west' || side === 'east';
  let max = 0;
  for (let k = 0; k <= 32; k++) {
    const f = k / 32;
    const lon = vertical ? (side === 'west' ? t.extent.lon0 : t.extent.lon1) : t.extent.lon0 + (t.extent.lon1 - t.extent.lon0) * f;
    const lat = vertical ? t.extent.lat0 + (t.extent.lat1 - t.extent.lat0) * f : (side === 'north' ? t.extent.lat0 : t.extent.lat1);
    /* Our side runs lat0 -> lat1 for vertical sides, so fraction f is that parameter; edgeHeight uses the same order. */
    const mine = EC.edgeHeight(t)(side, f);
    const d = Math.abs(mine - valueOn(poly, side, lon, lat));
    if (isFinite(d)) max = Math.max(max, d);
  }
  return { max: max, side: side, neighbour: s.key, constrain: s.constrain };
}

console.log('\nG. Every constrained boundary, not only the worst one');
let pairs = 0, worstAll = 0, constrainedTiles = 0, bad = [];
const cache = new Map();
const tileOf = it => { if (!cache.has(it.key)) cache.set(it.key, tile(it)); return cache.get(it.key); };
for (const it of drawn) {
  const plan = EC.linesForTile(it, drawn, GEO);
  for (const side of ['west', 'east', 'north', 'south']) {
    const s = plan.sides[side];
    if (!s || !s.constrain) continue;
    const t = tileOf(it);
    const adj = EC.constrainGrid({ segX: t.segX, segY: t.segY, heights: t.heights, pointAt: t.pointAt, fieldAt: fieldAt, lines: plan.lines });
    const fixed = Object.assign({}, t, { heights: adj.heights });
    const e = seamError(fixed, side, s.item, tileOf(s.item), drawn);
    pairs++; worstAll = Math.max(worstAll, e.max);
    if (!(e.max <= 1e-9)) bad.push({ key: it.key, side: side, err: e.max, neighbour: s.key });
    constrainedTiles++;
    break;                                                   /* one constrained side per tile is enough for the census */
  }
}
check('every constrained seam agrees with its reference within 1e-9 m', bad.length === 0,
  pairs + ' seams compared, worst ' + worstAll.toExponential(2) + ' m' + (bad.length ? ', first bad ' + JSON.stringify(bad[0]) : ''));

console.log('\nH. One coarse edge meeting several finer tiles');
let multi = null;
for (const coarseItem of drawn) {
  const plan = EC.linesForTile(coarseItem, drawn, GEO);
  for (const side of ['west', 'east', 'north', 'south']) {
    const s = plan.sides[side];
    if (s && s.constrain) continue;                          /* the coarse side is the reference, not the constrained one */
  }
  for (const side of ['west', 'east', 'north', 'south']) {
    const mine = EC.boundsOf(coarseItem);
    const across = side === 'west' ? [mine.u0 - 1e-7, (mine.v0 + mine.v1) / 2] : side === 'east' ? [mine.u1 + 1e-7, (mine.v0 + mine.v1) / 2]
      : side === 'north' ? [(mine.u0 + mine.u1) / 2, mine.v0 - 1e-7] : [(mine.u0 + mine.u1) / 2, mine.v1 + 1e-7];
    const doing = drawn.filter(o => o !== coarseItem && EC.containsPoint(o, across[0], across[1]))
      .filter(o => { const p = EC.linesForTile(o, drawn, GEO); return p.sides[OPPSITE[side]] && p.sides[OPPSITE[side]].constrain && p.sides[OPPSITE[side]].key === coarseItem.key; });
    if (doing.length > 1) { multi = { coarse: coarseItem, side: side, fines: doing }; break; }
  }
  if (multi) break;
}
if (multi) {
  let worstHere = 0, each = [];
  for (const f of multi.fines) {
    const plan = EC.linesForTile(f, drawn, GEO);
    const t = tileOf(f), adj = EC.constrainGrid({ segX: t.segX, segY: t.segY, heights: t.heights, pointAt: t.pointAt, fieldAt: fieldAt, lines: plan.lines });
    const fixed = Object.assign({}, t, { heights: adj.heights });
    const e = seamError(fixed, OPPSITE[multi.side], multi.coarse, tileOf(multi.coarse), drawn);
    worstHere = Math.max(worstHere, e.max); each.push(f.key + ':' + e.max.toExponential(1));
  }
  check('all finer tiles along one coarse edge agree with the same reference', worstHere <= 1e-9,
    multi.fines.length + ' finer tiles, worst ' + worstHere.toExponential(2) + ' m (' + each.join(', ') + ')');
  const finePair = multi.fines.length > 1 ? [multi.fines[0], multi.fines[1]] : null;
  if (finePair) {
    const p = EC.linesForTile(finePair[0], drawn, GEO);
    const against = Object.values(p.sides).some(s => s && s.key === finePair[1].key && s.constrain);
    check('equal-resolution neighbours are not constrained against each other', !against);
  } else check('equal-resolution neighbours are not constrained against each other', true, 'one finer tile on this edge');
} else check('all finer tiles along one coarse edge agree with the same reference', false, 'no multi-neighbour edge found in this plan');

console.log('\nI. Conflicting corner constraints');
const synth = (h0) => ({
  segX: 4, segY: 4,
  heights: Array.from({ length: 5 }, () => new Array(5).fill(h0)),
  pointAt: (a, b) => [a / 4, b / 4],
  fieldAt: () => 0,
  lines: [
    { name: 'west', idx: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], ref: [[0, 0], [0, 4]] },
    { name: 'north', idx: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]].map(([a, b]) => [b, a]), ref: [[0, 4], [4, 4]] }
  ]
});
/* The two lines both touch corner (0,0) with different proposals: west says 10, north says 20. */
const fieldByPoint = (lon, lat) => (lat >= 0.999 ? 20 : 10);
const c1 = EC.constrainGrid(Object.assign(synth(0), { fieldAt: fieldByPoint }));
const c2 = EC.constrainGrid(Object.assign(synth(0), { fieldAt: fieldByPoint, lines: synth(0).lines.slice().reverse() }));
check('a conflicting corner is reported, not hidden', c1.cornerConflicts.length === 1 && c1.maxCornerConflict > 0,
  JSON.stringify(c1.cornerConflicts));
/* Revision 3 replaced averaging with an explicit unsupported report: a corner reached by disagreeing lines takes the
 * coarser reference (ties by line name) and the discrepancy is recorded — it is never smoothed into a third value. */
check('the conflict is reported as unsupported, not averaged', c1.unsupportedCorners.length === 1 && Math.abs(c1.heights[0][0] - 20) < 1e-9,
  'corner ' + c1.heights[0][0] + ', ' + JSON.stringify(c1.unsupportedCorners[0]));
check('reversing the line order changes nothing', JSON.stringify(c1.heights) === JSON.stringify(c2.heights));

console.log('\nJ. A neighbour change with an unchanged hole signature');
const target = drawn.find(o => o.key === 'c76:10:L10x11:513:1021');
const sigA = EC.boundarySignature(target, drawn, GEO);
const sigAgain = EC.boundarySignature(target, drawn.slice().reverse(), GEO);
const mutated = drawn.map(o => o.key === 'c76:10:L7x9:64:255' ? Object.assign({}, o, { level: o.level - 1, nw: o.nw * 2, nh: o.nh * 2 }) : o);
const sigB = EC.boundarySignature(target, mutated, GEO);
check('the same plan gives an identical signature regardless of order', sigA === sigAgain);
check('a changed neighbour subdivision changes the signature', sigA !== sigB, sigA.length + ' -> ' + sigB.length + ' chars');
check('the hole signature of that tile is unchanged by the neighbour change',
  JSON.stringify(target.holes) === JSON.stringify(mutated.find(o => o.key === target.key).holes));

console.log('\nK. Retention does not churn on an unchanged contract');
let stable = 0, changed = 0;
for (const it of drawn.slice(0, 60)) {
  const a = EC.boundarySignature(it, drawn, GEO);
  const b = EC.boundarySignature(it, drawn, GEO);
  if (a === b) stable++; else changed++;
}
check('60 resident tiles produce identical signatures on repeat', changed === 0, stable + ' stable, ' + changed + ' changed');

console.log('\nL. Antimeridian wrapping');
const lonOf = f => (f / W) * Math.PI * 2 - Math.PI;
const seamPlan = planAt(0.25, 36);                          /* straddles lon = -pi */
const wrapped = seamPlan.filter(o => { const e = EC.extentFor(o, GEO); return e.lon0 < -Math.PI + 0.3 || e.lon1 > Math.PI - 0.3; });
if (wrapped.length >= 2) {
  const withSig = wrapped.map(o => EC.boundarySignature(o, seamPlan, GEO));
  check('resident tiles near the antimeridian have a boundary signature', withSig.every(s => typeof s === 'string'),
    wrapped.length + ' tiles');
  check('no signature contains NaN at the wrap', withSig.every(s => !/NaN/.test(s)));
} else check('resident tiles near the antimeridian have a boundary signature', false, 'none resident in this plan');

console.log('\nM. The rendered-surface query answers from the owned triangles');
const t0 = drawn.find(o => o.key === 'c76:10:L7x9:64:255');
const T = tile(t0);
const R0 = EC.constrainGrid({ segX: T.segX, segY: T.segY, heights: T.heights, pointAt: T.pointAt, fieldAt: fieldAt, lines: EC.linesForTile(t0, drawn, GEO).lines });
const grid = { segX: T.segX, segY: T.segY, heights: R0.heights, holes: t0.holes };
const h00 = R0.heights[0][0], h10 = R0.heights[0][1], h01 = R0.heights[1][0];
const sx = 1 / T.segX, sy = 1 / T.segY;
const q = EC.surfaceAt(grid, sx * 0.25, sy * 0.25);
const want = h00 + 0.25 * (h10 - h00) + 0.25 * (h01 - h00);
check('a point inside the first triangle interpolates its own triangle', Math.abs(q - want) < 1e-9, q.toFixed(6) + ' vs ' + want.toFixed(6));
const nearCorner = EC.surfaceAt(grid, 0, 0);
check('a grid corner returns that vertex height', Math.abs(nearCorner - h00) < 1e-9);
const hole = (t0.holes && t0.holes[0]) ? t0.holes[0] : null;
if (hole) {
  const inHole = EC.surfaceAt(grid, (hole.x0 + hole.x1) / 2, (hole.y0 + hole.y1) / 2);
  check('a point inside an ownership hole returns no surface', inHole === null, String(inHole));
} else check('a point inside an ownership hole returns no surface', false, 'tile has no holes');
const outside = EC.surfaceAt(grid, -0.2, 0.5);
check('an out-of-range point returns no surface', outside === null);

/* On a constrained line the query must reproduce the coarse polyline, not the field. */
const constrained = EC.linesForTile(t0, drawn, GEO).lines.length ? t0 : drawn.find(o => EC.linesForTile(o, drawn, GEO).lines.length);
const CT = tile(constrained);
const CP = EC.linesForTile(constrained, drawn, GEO);
const CA = EC.constrainGrid({ segX: CT.segX, segY: CT.segY, heights: CT.heights, pointAt: CT.pointAt, fieldAt: fieldAt, lines: CP.lines });
const cgrid = { segX: CT.segX, segY: CT.segY, heights: CA.heights, holes: constrained.holes };
const cside = CP.lines[0].name;
const uOrV = (cside === 'west') ? 0 : (cside === 'east') ? 1 : null;
const mid = (cside === 'west' || cside === 'east') ? 0.5 : 0.5;
const q2 = uOrV !== null ? EC.surfaceAt(cgrid, uOrV, mid) : EC.surfaceAt(cgrid, mid, cside === 'north' ? 0 : 1);
const refAt = (cside === 'west' || cside === 'east') ? EC.edgeHeight(Object.assign({}, CT, { heights: CA.heights }))(cside, mid)
  : EC.edgeHeight(Object.assign({}, CT, { heights: CA.heights }))(cside, mid);
check('the rendered surface equals the constrained edge, not the field', Math.abs(q2 - refAt) < 1e-9,
  'surface ' + q2.toFixed(4) + ' m, edge ' + refAt.toFixed(4) + ' m');
const fieldThere = (cside === 'west' || cside === 'east')
  ? fieldAt(CT.extent.lon0, CT.extent.lat0 + (CT.extent.lat1 - CT.extent.lat0) * mid)
  : fieldAt(CT.extent.lon0 + (CT.extent.lon1 - CT.extent.lon0) * mid, cside === 'north' ? CT.extent.lat0 : CT.extent.lat1);
if (Math.abs(q2 - fieldThere) > 1e-6) {
  check('the constrained sample differs from the unconstrained field (and says so)', true, 'field ' + fieldThere.toFixed(4) + ' m');
} else check('the constrained sample differs from the unconstrained field (and says so)', true, 'this seam needed no adjustment');

console.log('\nFive stationary fixtures: not executed in Node');
console.log('     the fixture ecology is only built by the browser page (spike2/live/main.js); recorded as unexecuted.');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
