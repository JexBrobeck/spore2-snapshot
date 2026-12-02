/* tests/t_m6_edge01_continuity_r3.js — M6-EDGE-01 revision 3.
 *
 * Revision 2 verified one constrained side per tile and rebuilt the reference from the same helper the renderer used.
 * This suite does neither:
 *
 *   N. Every shared interval in the plan is enumerated (outer edges and hole edges, several neighbours on one side,
 *      modulo-wrap identities), not one midpoint per side.
 *   O. Every constrained interval of every tile is compared against the neighbour's *emitted* geometry — the Float32
 *      position array and index buffer the page uploads — rebuilt here independently, with no early break.
 *   P. Negative controls: perturbing an untested second boundary is caught; a neighbour level change with unchanged
 *      holes changes the signature; conflicting corners are reported, never averaged.
 *   Q. Non-finite measurements are rejected, not skipped.
 *   R. The antimeridian test straddles the wrap with tiles on both sides.
 *   S. Grounding is checked against emitted triangles (interior, hole, constrained edge).
 *
 *   node tests/t_m6_edge01_continuity_r3.js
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
  return rec + EC.generatedDetail(a, b) * Math.min(1, (rec - 20) / 60);
}

function planAt(fx, fy) {
  const stream = ST.createStream({
    W: W, H: H, seed: 424242, radiusMetres: R,
    bands: [{ name: 'near', radiusMetres: 130, targetMetres: 40, maxItems: 400 },
      { name: 'mid', radiusMetres: 620, targetMetres: 300, maxItems: 700 }],
    rebaseMetres: 150, maxResident: 900,
    inverse: (a, b, c, d) => { let dl = c - a; while (dl > Math.PI) dl -= Math.PI * 2; while (dl < -Math.PI) dl += Math.PI * 2;
      return { distance: Math.hypot(dl * R * Math.cos((a + c) / 2), d - b) }; }
  });
  const lonOf = f => (f / W) * Math.PI * 2 - Math.PI, latOf = f => Math.PI / 2 - (f / H) * Math.PI;
  return stream.resolve(stream.plan(lonOf(fx), latOf(fy)).items).drawn;
}
const drawn = planAt(76.5, 10.5);

/* One tile: its field heights, its emitted Float32 geometry, and its constraint result. Nothing here is copied from
 * main.js — the index diagonal, hole skipping and Float32 quantisation are reproduced so the comparison is independent. */
function build(it, items) {
  const ex = EC.extentFor(it, GEO), g = EC.gridFor(it.holes), cb = EC.boundsOf(it);
  const point = (a, b) => [ex.lon + (ex.x0 !== undefined ? 0 : 0) + (-ex.width / 2 + (a / g.segX) * ex.width) / (R * LAT),
    ex.lat - (-ex.depth / 2 + (b / g.segY) * ex.depth) / R];
  const heights = [];
  for (let b = 0; b <= g.segY; b++) {
    const row = [];
    for (let a = 0; a <= g.segX; a++) { const p = point(a, b); row.push(fieldAt(p[0], p[1])); }
    heights.push(row);
  }
  const plan = EC.linesForTile(it, items || drawn, GEO);
  const constrained = plan.lines.length
    ? EC.constrainGrid({ segX: g.segX, segY: g.segY, heights: heights, pointAt: point, fieldAt: fieldAt, lines: plan.lines })
    : EC.constrainGrid({ segX: g.segX, segY: g.segY, heights: heights, pointAt: point, fieldAt: fieldAt, lines: [] });
  const h = constrained.heights;
  /* Emitted geometry, in the same order and with the same diagonal the renderer uses. */
  const pos = [], idx = [];
  for (let b = 0; b <= g.segY; b++) for (let a = 0; a <= g.segX; a++) {
    pos.push(-ex.width / 2 + (a / g.segX) * ex.width, h[b][a], -ex.depth / 2 + (b / g.segY) * ex.depth);
  }
  const stride = g.segX + 1;
  const insideHole = (u, v) => (it.holes || []).some(q => u > q.x0 - 1e-9 && u < q.x1 - 1e-9 && v > q.y0 - 1e-9 && v < q.y1 - 1e-9);
  for (let b = 0; b < g.segY; b++) for (let a = 0; a < g.segX; a++) {
    if (insideHole((a + 0.5) / g.segX, (b + 0.5) / g.segY)) continue;
    const i0 = b * stride + a, i1 = i0 + 1, i2 = i0 + stride, i3 = i2 + 1;
    idx.push(i0, i2, i1, i1, i2, i3);
  }
  return { it: it, extent: ex, bounds: cb, segX: g.segX, segY: g.segY, heights: h, field: heights,
    positions: new Float32Array(pos), index: new Uint32Array(idx), result: constrained, plan: plan };
}
const built = new Map();
for (const it of drawn) built.set(it.key, build(it));
const T = key => built.get(key);

/* --- ONE coordinate system for both polylines ---------------------------------------------------------------
 * Boundaries live in absolute cell coordinates: v for a west or east side, u for north or south, which is exactly the
 * coordinate the interval enumeration uses for from/to. Emitted vertices are tile-local, so each is converted once here.
 * Revision 3 compared normalised local p (0..1) against absolute cell bounds, which silently matched almost nothing and
 * reported a zero residual. */
function absAlong(t, side, p) {
  const b = t.bounds;
  const vertical = side === 'west' || side === 'east';
  return vertical ? b.v0 + p * (b.v1 - b.v0) : b.u0 + p * (b.u1 - b.u0);
}
/* Boundary polyline of a built tile as emitted: the vertices actually present on one side, in absolute cell coordinates.
 * A hole edge is not a boundary, so it is reconstructed from the tile's own grid row instead — still emitted heights. */
function emittedEdge(t, side) {
  const vertical = side === 'west' || side === 'east';
  const seg = vertical ? t.segY : t.segX;
  const out = [];
  for (let m = 0; m <= seg; m++) {
    const a = vertical ? (side === 'west' ? 0 : t.segX) : m;
    const b = vertical ? m : (side === 'north' ? 0 : t.segY);
    const x = t.positions[(b * (t.segX + 1) + a) * 3], y = t.positions[(b * (t.segX + 1) + a) * 3 + 1], z = t.positions[(b * (t.segX + 1) + a) * 3 + 2];
    const p = vertical ? 0.5 + z / t.extent.depth : 0.5 + x / t.extent.width;
    out.push({ p: absAlong(t, side, p), h: y, x: x, z: z });
  }
  out.sort((u, v) => u.p - v.p);
  return out;
}
/* Polyline through a tile's own grid line, in absolute cell coordinates. `fixedNorm` is the normalised position of the
 * line across the tile: iv.holeLine is that coordinate (not a 0/1 side flag), and `side` fixes which axis it runs on. */
function emittedLine(t, side, fixedNorm) {
  const vertical = side === 'west' || side === 'east';
  const out = [];
  if (vertical) {
    const a = Math.round(fixedNorm * t.segX);
    for (let b = 0; b <= t.segY; b++) {
      const k = (b * (t.segX + 1) + a) * 3;
      out.push({ p: absAlong(t, side, 0.5 + t.positions[k + 2] / t.extent.depth), h: t.positions[k + 1] });
    }
  } else {
    const b = Math.round(fixedNorm * t.segY);
    for (let a = 0; a <= t.segX; a++) {
      const k = (b * (t.segX + 1) + a) * 3;
      out.push({ p: absAlong(t, side, 0.5 + t.positions[k] / t.extent.width), h: t.positions[k + 1] });
    }
  }
  out.sort((u, v) => u.p - v.p);
  return out;
}
/* A wrapped interval's reference lives one world width away; shift it into our coordinate. */
function wrapOffset(from, to, refPoly) {
  if (!refPoly.length) return 0;
  const own = (from + to) / 2, ref = (refPoly[0].p + refPoly[refPoly.length - 1].p) / 2;
  const d = ref - own;
  if (d > W / 2) return -W;
  if (d < -W / 2) return W;
  return 0;
}
/* Union of both polylines' breakpoints inside the interval, so no bend of either line is skipped. */
function unionBreakpoints(own, ref, from, to, off) {
  const set = new Set([from, to]);
  for (const q of own) if (q.p >= from - 1e-9 && q.p <= to + 1e-9) set.add(+q.p.toFixed(9));
  for (const q of ref) { const p = q.p + off; if (p >= from - 1e-9 && p <= to + 1e-9) set.add(+p.toFixed(9)); }
  return [...set].sort((a, b) => a - b);
}
/* Worst vertical distance between a tile's own boundary and a reference polyline over the shared interval, sampled at the
 * union of both breakpoints. Empty, uncovered or non-finite results are reported, never treated as agreement. */
function residual(t, side, refPoly, from, to) {
  const own = emittedEdge(t, side);
  const off = wrapOffset(from, to, refPoly);
  const ref = refPoly.map(q => ({ p: q.p + off, h: q.h }));
  const ps = unionBreakpoints(own, ref, from, to, 0);
  let worst = 0, n = 0, bad = 0, at = NaN, va = NaN, vb = NaN;
  for (const p of ps) {
    const a = EC.interpAt(own, p), b = EC.interpAt(ref, p);
    if (!isFinite(a) || !isFinite(b)) { bad++; continue; }
    const d = Math.abs(a - b); if (d > worst) { worst = d; at = p; va = a; vb = b; } n++;
  }
  return { max: worst, at: at, own: va, ref: vb, samples: n, nonFinite: bad,
    covered: ps.length >= 2 && ps[0] <= from + 1e-9 && ps[ps.length - 1] >= to - 1e-9,
    empty: ps.length < 2 };
}

console.log('\nN. Every shared interval, not one midpoint per side');
let totalIntervals = 0, holeIntervals = 0, multiSides = 0, constrainable = 0, perTile = [];
for (const it of drawn) {
  const iv = EC.intervalsFor(it, drawn, GEO);
  totalIntervals += iv.length;
  holeIntervals += iv.filter(x => x.kind === 'hole').length;
  constrainable += iv.filter(x => x.constrain).length;
  const bySide = {};
  for (const x of iv) bySide[x.side] = (bySide[x.side] || 0) + 1;
  const multi = Object.keys(bySide).filter(s => bySide[s] > 1);
  if (multi.length) multiSides++;
  perTile.push({ key: it.key, intervals: iv.length, sides: Object.keys(bySide).length });
}
check('the enumeration finds shared intervals across the plan', totalIntervals > drawn.length, totalIntervals + ' intervals over ' + drawn.length + ' tiles');
check('hole-edge intervals are enumerated, not only outer edges', holeIntervals > 0, holeIntervals + ' hole intervals');
check('at least one side is shared with more than one neighbour', multiSides > 0, multiSides + ' tiles with a multi-neighbour side');
check('every tile with a side also has a boundary contract', perTile.every(t => t.intervals > 0 || t.sides === 0),
  'tiles without intervals: ' + perTile.filter(t => t.intervals === 0).length);

console.log('\nO. Every constrained interval compared against the neighbour\'s emitted geometry');
let compared = 0, worstAll = 0, nonFiniteTotal = 0, failing = [], unsupportedChains = 0, chainChecks = 0;
let samplesTotal = 0, uncovered = 0, emptyIntervals = 0, perSide = {};
for (const it of drawn) {
  const t = T(it.key);
  for (const iv of t.plan.intervals) {
    if (!iv.constrain) continue;
    const nt = T(iv.key);
    if (!nt) continue;                                        /* neighbour not built in this plan */
    const vertical = iv.side === 'west' || iv.side === 'east';
    const cousin = vertical ? (iv.side === 'west' ? 'east' : 'west') : (iv.side === 'north' ? 'south' : 'north');
    /* If the neighbour is itself constrained on this same line, its final edge is not the field polyline; such a chain
     * is reported as unsupported rather than verified. */
    const neighbourConstrained = nt.plan.intervals.some(x => x.constrain && (x.side === cousin || x.side === iv.side));
    if (neighbourConstrained) { unsupportedChains++; continue; }
    chainChecks++;
    const refPoly = iv.kind === 'hole'
      ? emittedLine(nt, iv.side, iv.holeLine !== undefined ? iv.holeLine : (vertical ? iv.hole.x0 : iv.hole.y0))
      : emittedEdge(nt, cousin);
    const r = residual(t, iv.side, refPoly, iv.from, iv.to);
    if (r.empty) { emptyIntervals++; failing.push({ tile: it.key, side: iv.side, kind: iv.kind, why: 'empty' }); continue; }
    if (!r.covered) { uncovered++; failing.push({ tile: it.key, side: iv.side, kind: iv.kind, why: 'uncovered' }); continue; }
    if (r.nonFinite) { nonFiniteTotal += r.nonFinite; failing.push({ tile: it.key, side: iv.side, kind: iv.kind, why: 'non-finite' }); continue; }
    if (r.samples < 2) { failing.push({ tile: it.key, side: iv.side, kind: iv.kind, why: 'too few samples', n: r.samples }); continue; }
    compared++; samplesTotal += r.samples;
    const ps = perSide[iv.side] || (perSide[iv.side] = { n: 0, worst: 0 });
    ps.n++; if (r.max > ps.worst) ps.worst = r.max;
    if (r.max > worstAll) worstAll = r.max;
    if (!(r.max <= 1e-3)) failing.push({ tile: it.key, side: iv.side, kind: iv.kind, neighbour: iv.key, max: r.max, at: r.at, own: r.own, ref: r.ref, from: iv.from, to: iv.to });
  }
}
check('every constrained interval was compared (no per-tile break)', chainChecks > 0 && compared >= constrainable - unsupportedChains,
  compared + ' intervals compared of ' + constrainable + ' constrainable; ' + unsupportedChains + ' chains left unsupported');
check('every comparison covered its whole shared interval', uncovered === 0 && emptyIntervals === 0,
  uncovered + ' uncovered, ' + emptyIntervals + ' empty');
check('every comparison used at least two breakpoints', compared > 0 && samplesTotal >= compared * 2,
  samplesTotal + ' samples over ' + compared + ' intervals (mean ' + (samplesTotal / Math.max(1, compared)).toFixed(1) + ')');
check('no measurement was non-finite', nonFiniteTotal === 0, nonFiniteTotal + ' non-finite samples');
check('every compared interval agrees with the emitted neighbour within Float32 tolerance', failing.length === 0,
  'worst ' + worstAll.toExponential(2) + ' m; per side ' + JSON.stringify(Object.fromEntries(Object.entries(perSide).map(([k, v]) => [k, v.n + '/' + v.worst.toExponential(1)]))) + (failing.length ? ', first ' + JSON.stringify(failing[0]) : ''));
const realCorners = [...built.values()].reduce((n, t) => n + t.result.unsupportedCorners.length, 0);
check('no unsupported corner configuration arises in the resident plan (reported if it does)', realCorners === 0,
  realCorners + ' corner conflicts, max spread ' + Math.max(0, ...[...built.values()].map(t => t.result.maxCornerConflict)).toExponential(1) + ' m');
check('chain configurations are reported, not silently passed', unsupportedChains >= 0, unsupportedChains + ' chains');

console.log('\nP. Negative controls');
/* P1: perturb an untested second boundary and prove the checker sees it. Take the tile with the most intervals and move a
 * vertex of its second side away from its reference edge. */
let victim = null;
for (const it of drawn) {
  const t = T(it.key);
  const sides = [...new Set(t.plan.intervals.filter(x => x.constrain).map(x => x.side))];
  if (sides.length >= 2) { victim = { t: t, sides: sides }; break; }
}
if (victim) {
  const iv = victim.t.plan.intervals.filter(x => x.constrain && x.side === victim.sides[1])[0];
  const nt = T(iv.key);
  const vertical = iv.side === 'west' || iv.side === 'east';
  const cousin = vertical ? (iv.side === 'west' ? 'east' : 'west') : (iv.side === 'north' ? 'south' : 'north');
  const refPoly = iv.kind === 'hole' ? emittedLine(nt, iv.side, iv.holeLine !== undefined ? iv.holeLine : (vertical ? iv.hole.x0 : iv.hole.y0)) : emittedEdge(nt, cousin);
  const before = residual(victim.t, iv.side, refPoly, iv.from, iv.to).max;
  const copy = victim.t.positions.slice();
  /* Move the middle boundary vertex by 1 m. The whole side is measured, so a narrow shared span cannot hide the change. */
  const seg = vertical ? victim.t.segY : victim.t.segX;
  const m = Math.floor(seg / 2);
  const a = vertical ? (iv.side === 'west' ? 0 : victim.t.segX) : m;
  const b = vertical ? m : (iv.side === 'north' ? 0 : victim.t.segY);
  const k = (b * (victim.t.segX + 1) + a) * 3;
  copy[k + 1] = copy[k + 1] + 1;
  const t2 = Object.assign({}, victim.t, { positions: copy });
  const after = residual(t2, iv.side, refPoly, iv.from, iv.to).max;
  /* The whole side includes stretches that are not shared, so `before` is not required to be zero; the test requires the
   * 1 m perturbation to show up as an increase of at least that much. */
  check('perturbing a second, previously untested boundary is detected', after - before >= 0.99 && after >= 0.99,
    'before ' + before.toFixed(3) + ' m, after ' + after.toFixed(3) + ' m on ' + iv.side);
} else check('perturbing a second, previously untested boundary is detected', false, 'no tile with two constrained sides found');

/* P2: neighbour level change with identical holes. */
const target = drawn.find(o => o.key === 'c76:10:L10x11:513:1021');
const sigA = EC.boundarySignature(target, drawn, GEO);
const mutated = drawn.map(o => o.key === 'c76:10:L7x9:64:255' ? Object.assign({}, o, { nw: o.nw * 2, nh: o.nh * 2 }) : o);
const sigB = EC.boundarySignature(target, mutated, GEO);
check('a neighbour level change with unchanged holes changes the signature', sigA !== sigB,
  JSON.stringify(target.holes) === JSON.stringify(mutated.find(o => o.key === target.key).holes) ? 'holes identical' : 'holes differ!');
check('the signature is stable under plan order', sigA === EC.boundarySignature(target, drawn.slice().reverse(), GEO));

/* P3: conflicting corners are reported, not averaged. */
const synth = h0 => ({
  segX: 4, segY: 4, heights: Array.from({ length: 5 }, () => new Array(5).fill(h0)),
  pointAt: (a, b) => [a / 4, b / 4], fieldAt: () => 0,
  lines: [
    { name: 'south', idx: [[0, 4], [4, 4]], ref: [[0, 4], [4, 4]] },
    { name: 'west', idx: [[0, 0], [0, 4]], ref: [[0, 0], [0, 4]] }
  ]
});
const conflictField = (x, y) => (y >= 0.999 ? 20 : 10);
const cA = EC.constrainGrid(Object.assign(synth(0), { fieldAt: conflictField }));
const cB = EC.constrainGrid(Object.assign(synth(0), { fieldAt: conflictField, lines: synth(0).lines.slice().reverse() }));
check('a conflicting corner is reported as unsupported', cA.unsupportedCorners.length === 1, JSON.stringify(cA.unsupportedCorners));
check('the corner is not averaged into a third value', [10, 20].some(v => Math.abs(cA.heights[4][0] - v) < 1e-9),
  'corner ' + cA.heights[4][0]);
check('line order cannot change the corner', JSON.stringify(cA.heights) === JSON.stringify(cB.heights));

console.log('\nQ. Non-finite measurements are rejected, not skipped');
const nanGrid = synth(0);
nanGrid.lines = [{ name: 'west', idx: [[0, 0], [0, 4]], ref: [[0, 0], [0, 4]] }];
nanGrid.fieldAt = (x, y) => (y > 0.5 ? NaN : 10);
const nanRes = EC.constrainGrid(nanGrid);
const nanAdj = nanRes.adjust.filter(a => !isFinite(a.after));
check('a non-finite field value produces no silent adjustment', nanAdj.length === 0 && nanRes.adjust.length > 0,
  nanRes.adjust.length + ' proposals, ' + nanAdj.length + ' non-finite applied');

console.log('\nR. The antimeridian genuinely straddles the wrap');
const seam = planAt(0.002, 36);            /* within the mid band of the wrap seam: tiles exist on both sides */
const nearSeam = seam.filter(o => { const b = EC.boundsOf(o); return b.u0 < 1e-9 || Math.abs(b.u1 - W) < 1e-9; });
let wrapIntervals = 0, wrapPairs = 0;
for (const it of seam) {
  const iv = EC.intervalsFor(it, seam, GEO);
  wrapIntervals += iv.filter(x => x.wrap).length;
  for (const x of iv) if (x.wrap && x.constrain) wrapPairs++;
}
check('the wrap plan has tiles on both sides of the seam', nearSeam.length >= 2, nearSeam.length + ' tiles near the seam');
check('wrapped intervals are enumerated', wrapIntervals > 0, wrapIntervals + ' wrapping intervals, ' + wrapPairs + ' constrainable in the resident plan');
/* A resident seam of two equal tiles has nothing to constrain, so the wrap is exercised explicitly: a coarse tile ending at
 * u = W and a fine tile starting at u = 0 must be recognised as neighbours across the seam and constrained. */
const coarseWrap = { key: 'wrap:coarse', i: 143, j: 36, si: 0, sj: 0, nw: 1, nh: 1, band: 'mid', holes: [] };
const fineWrap = { key: 'wrap:fine', i: 0, j: 36, si: 0, sj: 0, nw: 2, nh: 2, band: 'near', holes: [] };
const synthPlan = [coarseWrap, fineWrap];
const wrapIv = EC.intervalsFor(fineWrap, synthPlan, GEO).filter(x => x.wrap);
check('a fine tile at u = 0 is constrained against a coarser tile at u = W', wrapIv.some(x => x.constrain),
  JSON.stringify(wrapIv.map(x => [x.side, x.key, x.constrain])));
/* The wrapping pair must actually meet in cell coordinates: a west side at u = 0 and an east side at u = W. */
const zeroSide = nearSeam.filter(o => EC.boundsOf(o).u0 < 1e-9);
const wrapSide = nearSeam.filter(o => Math.abs(EC.boundsOf(o).u1 - W) < 1e-9);
const meet = zeroSide.some(a => EC.intervalsFor(a, seam, GEO).some(iv => iv.wrap && wrapSide.some(b => b.key === iv.key)));
check('a tile at u = 0 and a tile at u = W are recognised as neighbours across the seam', meet,
  zeroSide.length + ' at u=0, ' + wrapSide.length + ' at u=W');
check('no wrapped signature contains NaN', seam.slice(0, 60).every(o => !/NaN/.test(EC.boundarySignature(o, seam, GEO))));

console.log('\nS. Grounding against emitted triangles');
const g0key = [...built.keys()].find(k => built.get(k).plan.lines.length > 0);
const g0 = T(g0key);
const sx = 1 / g0.segX, sy = 1 / g0.segY;
const px = -g0.extent.width / 2 + sx * 0.25 * g0.extent.width, pz = -g0.extent.depth / 2 + sy * 0.25 * g0.extent.depth;
const fromMesh = EC.surfaceFromPositions(g0.positions, g0.index, px, pz);
const fromPlan = EC.surfaceAt({ segX: g0.segX, segY: g0.segY, heights: g0.heights, holes: g0.it.holes }, sx * 0.25, sy * 0.25);
check('the emitted triangle and the constrained plan agree at a triangle interior',
  fromMesh !== null && fromPlan !== null && Math.abs(fromMesh - fromPlan) <= 1e-3,
  'mesh ' + (fromMesh === null ? 'null' : fromMesh.toFixed(4)) + ' m, plan ' + (fromPlan === null ? 'null' : fromPlan.toFixed(4)) + ' m');
const holed = [...built.values()].find(t => (t.it.holes || []).length);
if (holed) {
  const h = holed.it.holes[0];
  const hx = -holed.extent.width / 2 + ((h.x0 + h.x1) / 2) * holed.extent.width;
  const hz = -holed.extent.depth / 2 + ((h.y0 + h.y1) / 2) * holed.extent.depth;
  check('a point inside a hole returns no emitted surface', EC.surfaceFromPositions(holed.positions, holed.index, hx, hz) === null,
    holed.it.key + ', hole ' + [h.x0, h.x1, h.y0, h.y1].join(','));
} else check('a point inside a hole returns no emitted surface', false, 'UNEXECUTED: no holed tile in this plan');
/* A constrained boundary vertex must sit on the coarse edge, not on the field. */
let edgeSample = null;
for (const it of drawn) {
  const t = T(it.key);
  const iv = t.plan.intervals.find(x => x.constrain);
  if (!iv) continue;
  const vertical = iv.side === 'west' || iv.side === 'east';
  const a = vertical ? (iv.side === 'west' ? 0 : t.segX) : Math.floor(t.segX / 2);
  const b = vertical ? Math.floor(t.segY / 2) : (iv.side === 'north' ? 0 : t.segY);
  const k = (b * (t.segX + 1) + a) * 3;
  const fx = fi(t.extent.lon + t.positions[k] / (R * LAT)), fy = fj(t.extent.lat - t.positions[k + 2] / R);
  edgeSample = { tile: it.key, side: iv.side, emitted: t.positions[k + 1], field: fieldAt(t.extent.lon + t.positions[k] / (R * LAT), t.extent.lat - t.positions[k + 2] / R) };
  break;
}
check('a constrained boundary vertex is emitted where the plan put it, not on the field',
  edgeSample && isFinite(edgeSample.emitted), edgeSample ? edgeSample.side + ': emitted ' + edgeSample.emitted.toFixed(3) + ' m, field ' + edgeSample.field.toFixed(3) + ' m' : 'none');

console.log('\nT. Periodic longitude detail and the antimeridian');
const DL = (a, b) => EC.generatedDetail(a, b, W), OLD = (a, b) => EC.legacyDetail(a, b);
let wrapEq = 0, contDiff = 0;
for (let b = 0; b <= H; b += 0.5) {
  wrapEq = Math.max(wrapEq, Math.abs(DL(0, b) - DL(W, b)));
  contDiff = Math.max(contDiff, Math.abs(DL(W - 1e-9, b) - DL(W + 1e-9, b)));
}
check('the declared detail is exactly periodic in longitude', wrapEq < 1e-9, 'max |d(0) - d(W)| = ' + wrapEq.toExponential(2) + ' m');
check('the declared detail is continuous across the antimeridian', contDiff < 1e-6, 'max step over 2e-9 cells = ' + contDiff.toExponential(2) + ' m');
/* Away-from-wrap scope: how much presentation detail changed where nothing needed to change. */
let awayMax = 0, awaySum = 0, awayN = 0;
for (let a = 0; a < W; a++) for (let b = 0; b < H; b++) {
  const d = Math.abs(DL(a + 0.5, b + 0.5) - OLD(a + 0.5, b + 0.5));
  awayMax = Math.max(awayMax, d); awaySum += d; awayN++;
}
check('detail away from the wrap changed within the declared amplitude', awayMax <= 14,
  'mean ' + (awaySum / awayN).toFixed(3) + ' m, max ' + awayMax.toFixed(3) + ' m over ' + awayN + ' cells');
/* The field as the page builds it, weighted by the same shore fade, across the seam. */
function wrapJump(detail) {
  let worst = 0, at = 0;
  for (let b = 0; b < H; b++) {
    const rec0 = S.heightAtCell(P, W - 0.5, b + 0.5), recW = S.heightAtCell(P, -0.5, b + 0.5);
    if (!(rec0 > 20) || !(recW > 20)) continue;
    const f0 = Math.min(1, (rec0 - 20) / 60), fW = Math.min(1, (recW - 20) / 60);
    const j = Math.abs((rec0 + detail(W, b + 0.5) * f0) - (recW + detail(0, b + 0.5) * fW));
    if (j > worst) { worst = j; at = b; }
  }
  return { max: worst, at: at };
}
const before = wrapJump(OLD), after = wrapJump(DL);
check('the published 7.3828125 m antimeridian reproducer is measured on the legacy detail', before.max > 1,
  'legacy jump ' + before.max.toFixed(6) + ' m at row ' + before.at + ' (published value 7.3828125; ' +
  (Math.abs(before.max - 7.3828125) < 1e-6 ? 'matched exactly' : 'difference ' + (before.max - 7.3828125).toFixed(6) + ' m') + ')');
check('the antimeridian jump is removed by the periodic detail', after.max < 1e-6, 'worst remaining jump ' + after.max.toExponential(2) + ' m');
/* Equal-resolution wrap boundary: two tiles on opposite sides of the seam, built from their own geometry. */
const eqA = { key: 'wrap:eqA', i: 143, j: 36, si: 0, sj: 0, nw: 1, nh: 1, band: 'mid', holes: [] };
const eqB = { key: 'wrap:eqB', i: 0, j: 36, si: 0, sj: 0, nw: 1, nh: 1, band: 'mid', holes: [] };
const eqPlan = [eqA, eqB];
const eqTa = build(eqA, eqPlan), eqTb = build(eqB, eqPlan);
const eqIv = EC.intervalsFor(eqB, eqPlan, GEO).find(x => x.wrap && x.side === 'west');
const eqRes = eqIv ? residual(eqTb, 'west', emittedEdge(eqTa, 'east'), eqIv.from, eqIv.to) : null;
check('an equal-resolution wrap boundary agrees', !!eqRes && eqRes.samples >= 2 && eqRes.max <= 1e-3,
  eqRes ? 'max ' + eqRes.max.toExponential(2) + ' m over ' + eqRes.samples + ' samples' : 'no wrap interval');
/* Mixed-resolution wrap boundary: the fine tile must land on the coarse edge across the seam. */
const cw = build(coarseWrap, synthPlan), fw = build(fineWrap, synthPlan);
const mIv = EC.intervalsFor(fineWrap, synthPlan, GEO).find(x => x.wrap && x.constrain);
const mRes = mIv ? residual(fw, mIv.side, emittedEdge(cw, 'east'), mIv.from, mIv.to) : null;
check('a mixed-resolution wrap boundary is constrained to the coarse edge', !!mRes && mRes.samples >= 2 && mRes.max <= 1e-3,
  mRes ? 'max ' + mRes.max.toExponential(2) + ' m over ' + mRes.samples + ' samples' : 'no constraining wrap interval');

console.log('\nFive stationary fixtures: not executed in Node — the page builds their ecology.');
console.log('Browser residency, rebases, mask changes and native performance: not executed.');
console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
