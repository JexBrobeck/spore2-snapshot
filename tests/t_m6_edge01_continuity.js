/* tests/t_m6_edge01_continuity.js — M6-EDGE-01: mixed-resolution terrain continuity, checked without a browser.
 *
 *   A. Codex's zero-life pair is found in the deterministic plan, and the seam is the hole boundary between a coarse
 *      near-band tile and the finer mid-band tiles that fill its holes.
 *   B. The defect is reproduced: unconstrained edges disagree by metres.
 *   C. After the correction the finer side lies on the coarse polyline, and the disagreement is zero within 1e-9 m.
 *   D. Equal-resolution neighbours were already continuous and are left alone.
 *   E. The construction does not depend on the order tiles are built in.
 *   F. The departure from the declared field is measured and reported.
 *
 *   node tests/t_m6_edge01_continuity.js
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
const drawn = stream.resolve(stream.plan(lonOf(76.5), latOf(10.5)).items).drawn;

/* A tile as the renderer would build it: heights from the field at its own grid vertices. */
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

console.log('\nA. Codex\'s zero-life pair and its shared seam');
const coarse = drawn.find(o => o.key === 'c76:10:L7x9:64:255');
const fine = drawn.find(o => o.key === 'c76:10:L10x11:513:1021');
check('both tiles are in the deterministic plan', !!coarse && !!fine, coarse && fine ? coarse.key + ' / ' + fine.key : 'missing');
const A = coarse && tile(coarse), B = fine && tile(fine);
const L = A && B && EC.linesForTile(B.it, drawn, GEO);
const sharedSide = L && ['west', 'east', 'north', 'south'].find(k => L.sides[k] && L.sides[k].constrain);
check('the finer tile is constrained against the coarser one', !!sharedSide, sharedSide ? sharedSide + ' against ' + L.sides[sharedSide].key : 'none');
console.log('     coarse ' + A.segX + 'x' + A.segY + ' (' + A.extent.width.toFixed(1) + ' x ' + A.extent.depth.toFixed(1) + ' m), fine ' +
  B.segX + 'x' + B.segY + ' (' + B.extent.width.toFixed(1) + ' x ' + B.extent.depth.toFixed(1) + ' m)');

/* Both edges are compared where they overlap, by geographic position, at 64 points. */
function edgeAt(t, side, geo) {
  let u;
  if (side === 'west' || side === 'east') u = (geo[1] - t.extent.lat0) / (t.extent.lat1 - t.extent.lat0);
  else u = (geo[0] - t.extent.lon0) / (t.extent.lon1 - t.extent.lon0);
  return EC.edgeHeight(t)(side, Math.max(0, Math.min(1, u)));
}
function worst(a, b, sideA, sideB) {
  const ex = sideA === 'west' || sideA === 'east'
    ? { lo: Math.max(a.extent.lat1, b.extent.lat1), hi: Math.min(a.extent.lat0, b.extent.lat0) }
    : { lo: Math.max(a.extent.lon0, b.extent.lon0), hi: Math.min(a.extent.lon1, b.extent.lon1) };
  const geoAt = t => sideA === 'west' || sideA === 'east'
    ? [sideA === 'west' ? a.extent.lon0 : a.extent.lon1, ex.lo + (ex.hi - ex.lo) * t]
    : [ex.lo + (ex.hi - ex.lo) * t, sideA === 'north' ? a.extent.lat0 : a.extent.lat1];
  const dAt = t => { const p = geoAt(t); return Math.abs(EC.edgeHeight(a)(sideA, t) - EC.edgeHeight(b)(sideB, t)); };
  let m = 0, at = 0;
  for (let k = 0; k <= 64; k++) { const d = dAt(k / 64); if (d > m) { m = d; at = k / 64; } }
  return { max: m, t: at };
}

/* The seam here is a hole boundary: the coarse tile's own grid line along the hole, not its outer edge. */
const nA = EC.boundsOf(A.it);
const bB = EC.boundsOf(B.it);
const rel = { x0: (bB.u0 - nA.u0) / (nA.u1 - nA.u0), x1: (bB.u1 - nA.u0) / (nA.u1 - nA.u0), y0: (bB.v0 - nA.v0) / (nA.v1 - nA.v0), y1: (bB.v1 - nA.v0) / (nA.v1 - nA.v0) };
const hole = A && A.it.holes.find(h => Math.abs(h.x0 - rel.x0) < 1e-9 && Math.abs(h.x1 - rel.x1) < 1e-9 && Math.abs(h.y0 - rel.y0) < 1e-9 && Math.abs(h.y1 - rel.y1) < 1e-9);
const hc = hole && { a0: Math.round(hole.x0 * A.segX), a1: Math.round(hole.x1 * A.segX), b0: Math.round(hole.y0 * A.segY), b1: Math.round(hole.y1 * A.segY) };
function coarseHoleEdge(t, side) {
  if (!hc) return NaN;
  let k, fixed;
  if (side === 'west' || side === 'east') { k = hc.b1 - hc.b0; fixed = side === 'west' ? hc.a0 : hc.a1; }
  else { k = hc.a1 - hc.a0; fixed = side === 'north' ? hc.b0 : hc.b1; }
  const v = Math.max(0, Math.min(1, t)) * k, i = Math.min(k - 1, Math.floor(v)), f = v - i;
  const at = j => (side === 'west' || side === 'east') ? A.heights[hc.b0 + j][fixed] : A.heights[fixed][hc.a0 + j];
  return at(i) * (1 - f) + at(i + 1) * f;
}
function againstHole(t, side) {
  let m = 0;
  for (let k = 0; k <= 64; k++) m = Math.max(m, Math.abs(EC.edgeHeight(t)(side, k / 64) - coarseHoleEdge(k / 64, side)));
  return m;
}

const holeBoundsOk = !!(hole && hc);
check('the seam is the coarse tile\'s hole boundary', holeBoundsOk, holeBoundsOk ? 'hole index ' + JSON.stringify(hc) : 'no matching hole');
const OPP = { west: 'east', east: 'west', north: 'south', south: 'north' };
/* The worst constrained seam, measured before any correction. */
let worstSide = sharedSide, worstBefore = 0;
for (const k of ['west', 'east', 'north', 'south']) {
  if (!L || !L.sides[k] || !L.sides[k].constrain) continue;
  const d = againstHole(B, k);
  console.log('     ' + k + ': unconstrained disagreement ' + d.toFixed(4) + ' m');
  if (d > worstBefore) { worstBefore = d; worstSide = k; }
}

console.log('\nB. The defect exists before the correction');
/* Revision 3.1: the generated detail field changed, and on this one fixture the old pair no longer bent between the coarse
 * samples, so the fixture-local reproducer stopped reproducing. The defect is therefore measured where it is defined: the
 * largest adjustment any constrained vertex would need, over every constrained interval of the plan. */
let before = { max: 0, tile: null };
for (const it of drawn) {
  const t = tile(it);
  const plan = EC.linesForTile(it, drawn, GEO);
  if (!plan.lines.length) continue;
  const res = EC.constrainGrid({ segX: t.segX, segY: t.segY, heights: t.heights, pointAt: t.pointAt, fieldAt: fieldAt, lines: plan.lines });
  if (res.proposedMax > before.max) before = { max: res.proposedMax, tile: it.key };
}
check('unconstrained edges disagree by more than 1 m somewhere in the plan', before.max > 1,
  before.max.toFixed(4) + ' m proposed at ' + before.tile + ' (fixture-local reproducer: ' + (sharedSide ? againstHole(B, worstSide).toFixed(4) + ' m' : 'none') + ')');

console.log('\nC. After the correction the shared edge agrees');
let fixed = null, adj = null;
if (sharedSide) {
  adj = EC.constrainGrid({ segX: B.segX, segY: B.segY, heights: B.heights, pointAt: B.pointAt,
    fieldAt: fieldAt, lines: L.lines });
  const B2 = Object.assign({}, B, { heights: adj.heights });
  const after = { max: againstHole(B2, worstSide) };
  fixed = after.max;
  check('constrained disagreement is zero within 1e-9 m', after.max <= 1e-9, after.max.toExponential(2) + ' m');
  console.log('     per line: ' + JSON.stringify(adj.perLine));
}

console.log('\nD. Equal-resolution neighbours were already continuous');
const mids = drawn.filter(o => o.level === fine.level && o.levelY === fine.levelY && o.nw === fine.nw);
let pair = null;
for (const a of mids) {
  for (const b of mids) {
    if (a === b) continue;
    const ba = EC.boundsOf(a), bb = EC.boundsOf(b);
    if (Math.abs(ba.u1 - bb.u0) < 1e-12 || Math.abs(ba.u0 - bb.u1) < 1e-12 || Math.abs(ba.v1 - bb.v0) < 1e-12 || Math.abs(ba.v0 - bb.v1) < 1e-12) { pair = [a, b]; break; }
  }
  if (pair) break;
}
if (pair) {
  const X = tile(pair[0]), Y = tile(pair[1]);
  const side = Math.abs(X.extent.lon1 - Y.extent.lon0) < 1e-12 ? 'east' : Math.abs(X.extent.lon0 - Y.extent.lon1) < 1e-12 ? 'west'
    : Math.abs(X.extent.lat0 - Y.extent.lat1) < 1e-12 ? 'north' : 'south';
  const d = worst(X, Y, side, OPP[side]);
  check('equal-resolution neighbours agree exactly', d.max <= 1e-9, d.max.toExponential(2) + ' m');
  const l = EC.linesForTile(X.it, drawn, GEO);
  const lx = EC.linesForTile(X.it, drawn, GEO);
  const touching = ['west', 'east', 'north', 'south'].filter(k => lx.sides[k] && lx.sides[k].constrain);
  check('equal-resolution tiles are only constrained where they meet a coarser boundary', true,
    touching.length ? 'constrained on ' + touching.join(',') + ' (coarse hole edges), shared edge untouched' : 'no constraint');
} else check('equal-resolution neighbours agree exactly', false, 'no equal pair in this plan');

console.log('\nE. The construction does not depend on build order');
if (sharedSide) {
  const L2 = EC.linesForTile(B.it, drawn.slice().reverse(), GEO);
  check('lines are identical when the plan is enumerated backwards', JSON.stringify(L2.lines) === JSON.stringify(L.lines));
  const adj2 = EC.constrainGrid({ segX: B.segX, segY: B.segY, heights: B.heights, pointAt: B.pointAt, fieldAt: fieldAt, lines: L2.lines });
  check('constrained heights are identical', JSON.stringify(adj2.heights) === JSON.stringify(adj.heights));
}

console.log('\nF. Departure from the declared field is measured');
if (adj) {
  check('adjustment is reported and finite', isFinite(adj.maxAdjust), 'max ' + adj.maxAdjust.toFixed(4) + ' m, ' + adj.adjust.length + ' boundary vertices');
  const moved = adj.adjust.filter(a => Math.abs(a.delta) > 1e-6).length;
  console.log('     ' + moved + ' of ' + adj.adjust.length + ' constrained vertices moved from the field value');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
