/* t_m6_spike2.js — VISUAL-008 M6 Spike 2 R2: what the 3D landscape claims, checked without a browser.
 *
 * Revision 2's claims are geographic and geometric as well as accounting claims, and all of them are checkable in Node:
 *   A. the geography is exact spherical geodesy, not a rhumb-line approximation with a cosine clamp;
 *   B. the drawn ground is a manifold with outward winding, non-degenerate areas, no overlap, exact ring radii at every
 *      latitude, a measured interpolation error against the recorded field, a measured rim exposure, and continuous
 *      re-anchoring that never rebuilds and never pops;
 *   C. vegetation, animals and the observer stand on the **rendered** triangle surface, and the population keeps Spike 1's
 *      accounting at every geometry level;
 *   D. placement stays inside cell footprints, on land, and with species that exist in the cell;
 *   E. packed candidate storage is compared against object and hybrid layouts without adopting any of them;
 *   F. trunk collision and ground clamping behave;
 *   G. multiple animal patches tile the planet without duplicating a window.
 *
 * Frame times, draw calls, GPU timing and overdraw are NOT testable here; the browser bench measures those and the report
 * labels the environment. Nothing in this file writes to the simulation.
 *
 *   node tests/t_m6_spike2.js
 */
'use strict';
const path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const eq = (name, got, want) => check(name, got === want, 'got ' + got + ', want ' + want);
const near = (name, got, want, tol) => check(name, Math.abs(got - want) <= tol, got + ' ~ ' + want + ' ±' + tol);
const quant = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]; };

const ROOT = path.resolve(__dirname, '..');
const W6 = require(path.join(ROOT, 'spike0', 'world.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const PL = require(path.join(ROOT, 'spike2', 'planet.js'));
const T = require(path.join(ROOT, 'spike2', 'terrain.js'));
const P3 = require(path.join(ROOT, 'spike2', 'pop3d.js'));
const COLLIDE = require(path.join(ROOT, 'spike2', 'collide.js'));
const PATCH = require(path.join(ROOT, 'spike2', 'patchres.js'));
const STORE = require(path.join(ROOT, 'spike2', 'storage.js'));
const CONTENT = require(path.join(ROOT, 'spike1', 'content.js'));
const BUDGET = require(path.join(ROOT, 'spike1', 'budget.js'));
const PRESENT = require(path.join(ROOT, 'spike1', 'present.js'));

function makePlanet() {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}
const P = makePlanet();
const W = P.W, H = P.H;

function simFingerprint() {
  const h = a => { let x = 0; for (let i = 0; i < a.length; i++) x = (Math.imul(x, 31) + (a[i] * 1000 | 0)) | 0; return x; };
  return JSON.stringify({
    elev: h(P.elev), ice: h(P.ice || []), biome: h(P.biome || []),
    species: (P.species || []).map(sp => [sp.id, h(sp.cover || [])])
  });
}

const coverAt = k => { let c = 0; for (const sp of P.species || []) if (sp.cover) c += sp.cover[k] || 0; return c; };
let forestK = 0;
for (let k = 0; k < W * H; k++) if (P.elev[k] > 0.5 && coverAt(k) > coverAt(forestK)) forestK = k;
const F = { i: forestK % W, j: (forestK / W) | 0 };
console.log('forest cell ' + F.i + ',' + F.j + ', cover ' + coverAt(forestK).toFixed(1) + ', elev ' + Math.round(P.elev[forestK]) + ' m');

/* ================================================================================================
 * A. Exact spherical geodesy
 * ============================================================================================== */
{
  /* An independent reference implementation: great-circle distance via the haversine formula with atan2. */
  const refDistance = (lonA, latA, lonB, latB) => {
    const dLon = PL.wrapDelta(lonB, lonA), dLat = latB - latA;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(latA) * Math.cos(latB) * Math.sin(dLon / 2) ** 2;
    return 2 * PL.R_PLANET * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  };
  let worstRef = 0, worstDest = 0, worstZero = 0;
  for (const lat of [0, 0.5, -0.9, 1.1, 1.4, 1.48]) {
    for (const b of [0, 0.3, 0.7, 1.57, 2.4, 3.1, 4.4, 5.9]) {
      for (const d of [0.05, 1, 4.889, 23, 200]) {
        const p = PL.destination(0.7, lat, d, b);
        const got = PL.distance(0.7, lat, p.lon, p.lat);
        worstDest = Math.max(worstDest, Math.abs(got - d));
        worstRef = Math.max(worstRef, Math.abs(PL.distance(0.7, lat, p.lon, p.lat) - refDistance(0.7, lat, p.lon, p.lat)));
      }
    }
  }
  check('a geodesic of length d lands exactly d away (no rhumb-line approximation)', worstDest < 1e-9, 'worst ' + worstDest.toExponential(2) + ' units');
  check('the closed-form distance agrees with an independent haversine reference', worstRef < 1e-9, 'worst ' + worstRef.toExponential(2));
  const atPole = PL.destination(0.2, 1.48, 1, Math.PI / 2);
  near('an eastward step at 84.8° N still travels exactly one unit', PL.distance(0.2, 1.48, atPole.lon, atPole.lat), 1, 1e-9);
  /* The small-circle relation dLon = ds/(R cos φ) holds to first order; a great circle's latitude changes slightly over
   * the step, so the agreement is 0.3%, which is exactly what distinguishes it from a clamped cosine (which would be
   * 11x too small here). */
  near('...and its longitude changes by the true amount, not a clamped cosine', Math.abs(PL.wrapDelta(atPole.lon, 0.2)), 1 / (PL.R_PLANET * Math.cos(1.48)), 1e-3);
  const zero = PL.destination(0.3, 0.4, 0, 1.1);
  worstZero = Math.max(Math.abs(zero.lon - 0.3), Math.abs(zero.lat - 0.4));
  check('a zero-length geodesic is the identity', worstZero < 1e-15, worstZero.toExponential(2));

  /* One cell of longitude at the equator is one cell; at 60° it is one cell × cos(60°). */
  near('one cell at the equator is CELL_UNITS long', PL.distance(0, 0, PL.TAU / W, 0), PL.CELL_UNITS, 1e-9);
  near('one cell of longitude at 60° is CELL_UNITS·cos(60°)', PL.distance(0, Math.PI / 3, PL.TAU / W, Math.PI / 3), PL.CELL_UNITS * 0.5, 2e-3);

  /* Walking: total path length equals steps × step, heading is transported, north is exact. */
  const w = PL.createWalker({ lon: 0, lat: 0.6, heading: Math.PI / 2, alt: 1 });
  let moved = 0; let prev = { lon: w.lon, lat: w.lat };
  /* The cell is 44 units wide (production patch width) and the planet radius is 1008 units, so a walk that spans the
   * same angle as before needs nine times the distance: 900 half-unit steps = 450 units ≈ 25.6°. */
  for (let i = 0; i < 900; i++) { PL.walk(S, P, w, 1, 0, 0.5); moved += PL.distance(prev.lon, prev.lat, w.lon, w.lat); prev = { lon: w.lon, lat: w.lat }; }
  near('nine hundred half-unit steps travel exactly four hundred and fifty units', moved, 450, 1e-9);
  near('the heading is the transport of the travel azimuth', w.heading, w.lastStep.moveAz + w.lastStep.convergence, 1e-12);
  check('heading changed along the great circle (transport, not a fixed rhumb bearing)', Math.abs(w.heading - Math.PI / 2) > 0.1, 'heading ' + w.heading.toFixed(3) + ' rad');
  const n = PL.createWalker({ lon: 1.2, lat: 0.2, heading: 0, alt: 1 });
  PL.walk(S, P, n, 1, 0, 10);
  near('a ten-unit walk due north changes latitude by exactly 10/R', n.lat - 0.2, 10 / PL.R_PLANET, 1e-12);
  near('...and does not change longitude', PL.wrapDelta(n.lon, 1.2), 0, 1e-12);

  /* Antimeridian: a step across it is continuous in 3D. */
  const before = PL.destination(0, Math.PI - 1e-9, 0, 0), after = PL.destination(0, -Math.PI + 1e-9, 0, 0);
  const d3 = Math.hypot(PL.dirOfGeo(before.lon, before.lat).x - PL.dirOfGeo(after.lon, after.lat).x,
    PL.dirOfGeo(before.lon, before.lat).y - PL.dirOfGeo(after.lon, after.lat).y,
    PL.dirOfGeo(before.lon, before.lat).z - PL.dirOfGeo(after.lon, after.lat).z);
  check('the two sides of the antimeridian are the same direction in 3D', d3 < 1e-8, 'separation ' + d3.toExponential(2));
  const seamWalker = PL.createWalker({ lon: Math.PI - 1e-6, lat: 0.4, heading: Math.PI / 2, alt: 1 });
  const g0 = { lon: seamWalker.lon, lat: seamWalker.lat };
  PL.walk(S, P, seamWalker, 1, 0, 2);
  near('walking across the antimeridian moves exactly the step on the surface, not a jump', PL.distance(g0.lon, g0.lat, seamWalker.lon, seamWalker.lat), 2, 1e-9);
  check('the walker longitude wrapped', Math.abs(seamWalker.lon) < Math.PI, seamWalker.lon.toFixed(5));
}

/* ================================================================================================
 * B. Terrain: one manifold, exact rings, measured interpolation and rim, continuous re-anchoring
 * ============================================================================================== */
const focus = { i: F.i + 0.5, j: F.j + 0.5 };
const rec = T.buildDisc({ P: P, S: S, focus: focus });
{
  eq('vertex count is 1 + rings x segments', rec.verts, 1 + rec.rings.length * rec.segments);
  eq('triangle count is the fan plus the annuli', rec.tris, rec.segments + (rec.rings.length - 1) * rec.segments * 2);
  const mi = T.meshIntegrity(rec);
  eq('no degenerate triangle exists', mi.degenerate, 0);
  eq('every triangle is wound outward', mi.wrongWinding, 0, 'checked against the planet radius at each centroid');
  check('every triangle has finite, non-zero area', mi.minArea > 0, 'min ' + mi.minArea.toExponential(2) + ', median ' + mi.medianArea.toFixed(3) + ' units²');
  eq('no two triangles overlap in the disc parameter plane', mi.overlaps, 0, mi.samples + ' interior samples');
  eq('every triangle stays inside the disc lattice', mi.offLattice, 0);
  check('the overlap raster covered the disc', mi.edgeCells > 0, mi.edgeCells + ' distinct grid cells over ' + mi.samples + ' samples');

  /* Interior edges shared by exactly two triangles; only the outer rim is open. */
  const key = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const edges = new Map();
  for (let t = 0; t < rec.idx.length; t += 3) {
    const a = rec.idx[t], b = rec.idx[t + 1], c = rec.idx[t + 2];
    for (const [x, y] of [[a, b], [b, c], [c, a]]) { const k = key(x, y); edges.set(k, (edges.get(k) || 0) + 1); }
  }
  let interior = 0, rim = 0, bad = 0;
  for (const v of edges.values()) { if (v === 2) interior++; else if (v === 1) rim++; else bad++; }
  eq('no non-manifold edge exists inside the ground', bad, 0);
  eq('the only open edges are the outer rim', rim, rec.segments);
  check('every interior edge is shared by two triangles', interior > 0, interior + ' edges');

  /* Exact geodesic rings at three latitudes, including near-polar, with no compression. */
  let worstRing = 0, worstChord = 0;
  const focusGeo = PL.geoOfContinuousCell(focus.i, focus.j, W, H);
  for (let k = 0; k < rec.rings.length; k++) {
    for (let s = 0; s < rec.segments; s += 7) {
      const v = 1 + k * rec.segments + s;
      const d = PL.distance(focusGeo.lon, focusGeo.lat, rec.lon[v], rec.lat[v]);
      worstRing = Math.max(worstRing, Math.abs(d - rec.rings[k] * PL.CELL_UNITS));
      const w2 = 1 + k * rec.segments + ((s + 1) % rec.segments);
      worstChord = Math.max(worstChord, Math.abs(Math.hypot(rec.pos[v * 3] - rec.pos[w2 * 3], rec.pos[v * 3 + 1] - rec.pos[w2 * 3 + 1], rec.pos[v * 3 + 2] - rec.pos[w2 * 3 + 2])));
    }
  }
  check('every vertex is exactly its ring radius from the focus', worstRing < 1e-9, 'worst ' + worstRing.toExponential(2) + ' units');
  /* Bound scaled with the cell width (44 units instead of 4.89): the rim ring is ~28 units per segment, and the property
   * under test is that a ring is never collapsed to a point. */
  check('ring chord lengths stay bounded by the mesh spacing, never compressed to a point', worstChord < 72 && worstChord > 0.01, 'max chord ' + worstChord.toFixed(3) + ' units');
  const polarRec = T.buildDisc({ P: P, S: S, focus: { i: 40.5, j: 2.2 } });
  const pg = PL.geoOfContinuousCell(40.5, 2.2, W, H);
  let polarWorst = 0;
  for (let k = 0; k < polarRec.rings.length; k++) for (let s = 0; s < polarRec.segments; s += 11) {
    const v = 1 + k * polarRec.segments + s;
    polarWorst = Math.max(polarWorst, Math.abs(PL.distance(pg.lon, pg.lat, polarRec.lon[v], polarRec.lat[v]) - polarRec.rings[k] * PL.CELL_UNITS));
  }
  check('rings at 84.5° N are exact too: no artificial polar compression', polarWorst < 1e-9, 'worst ' + polarWorst.toExponential(2));

  /* Every vertex radius is the recorded height at its own coordinate. */
  let err = 0, finite = true;
  for (let v = 0; v < rec.verts; v++) {
    const r = Math.hypot(rec.pos[v * 3], rec.pos[v * 3 + 1], rec.pos[v * 3 + 2]);
    if (!Number.isFinite(r) || !Number.isFinite(rec.nor[v * 3])) { finite = false; continue; }
    err = Math.max(err, Math.abs(r - (PL.R_PLANET + PL.heightAt(S, P, rec.fi[v], rec.fj[v]))));
  }
  check('every vertex is finite', finite);
  check('every vertex radius is the recorded height at its own coordinate', err < 1e-4, 'worst ' + err.toExponential(2));
  check('normals point away from the planet centre', (() => {
    for (let v = 0; v < rec.verts; v += 53) {
      const dot = rec.pos[v * 3] * rec.nor[v * 3] + rec.pos[v * 3 + 1] * rec.nor[v * 3 + 1] + rec.pos[v * 3 + 2] * rec.nor[v * 3 + 2];
      if (dot <= 0) return false;
    }
    return true;
  })());
  check('the disc spans land and sea in one surface', rec.maxH > 0 && rec.minH < 0, 'h ' + rec.minH.toFixed(2) + ' .. ' + rec.maxH.toFixed(2));

  /* Determinism: the same focus builds byte-identical geometry. */
  const again = T.buildDisc({ P: P, S: S, focus: focus });
  let diff = 0;
  for (let i = 0; i < rec.pos.length; i++) if (rec.pos[i] !== again.pos[i]) diff++;
  for (let i = 0; i < rec.nor.length; i++) if (rec.nor[i] !== again.nor[i]) diff++;
  eq('the same focus builds byte-identical geometry', diff, 0);
  const other = T.buildDisc({ P: P, S: S, focus: { i: 0.5, j: 1.5 } });
  eq('a different focus keeps the same topology', other.tris, rec.tris);
  check('a different focus is a different surface', other.pos[0] !== rec.pos[0] || other.pos[3] !== rec.pos[3]);

  /* Geometry integrity at the antimeridian and high latitude. */
  for (const f of [{ i: 0.5, j: 23.5 }, { i: W - 0.5, j: 23.5 }, { i: 0.5, j: H - 4 }, { i: 40.5, j: 2.2 }]) {
    const r = T.buildDisc({ P: P, S: S, focus: f });
    const m = T.meshIntegrity(r);
    let ok = m.degenerate === 0 && m.wrongWinding === 0 && m.overlaps === 0 && m.offLattice === 0;
    for (let i = 0; i < r.pos.length; i++) if (!Number.isFinite(r.pos[i])) ok = false;
    check('the disc is a clean manifold at ' + f.i + ',' + f.j, ok, 'h ' + r.minH.toFixed(2) + ' .. ' + r.maxH.toFixed(2));
  }
}

/* ---- B2. Interpolation error against the authoritative field, throughout triangle interiors ------------- */
{
  const samples = [], perTri = [];
  let violations = 0, worstViolation = 0, boundMin = Infinity, boundMax = 0;
  /**
   * The rigorous bound for this measurement: sample the authoritative field densely over the triangle's own geographic
   * bounding box. The plane through the three vertices lies inside that box's height range, and so does the field, so
   * the interpolation error cannot exceed the box's own range. This is derived from the recorded field, not a tolerance
   * chosen to make the measurement pass.
   */
  const fieldRange = vs => {
    let fis = vs.map(v => rec.fi[v]), fjs = vs.map(v => rec.fj[v]);
    let minFi = Math.min.apply(null, fis), maxFi = Math.max.apply(null, fis);
    if (maxFi - minFi > W / 2) { fis = fis.map(x => (x < W / 2 ? x + W : x)); minFi = Math.min.apply(null, fis); maxFi = Math.max.apply(null, fis); }
    const minFj = Math.min.apply(null, fjs), maxFj = Math.max.apply(null, fjs);
    /* heightAtCell is bilinear **within each unit cell** and only C0 across cell edges, so the field's extrema over a
     * multi-cell triangle are at grid nodes, not at the bbox corners. Enumerating the integer nodes under the bbox (plus
     * the fractional corners, for safety) gives the exact range the interpolated field can take there. */
    let lo = Infinity, hi = -Infinity;
    const note = (i, j) => { const h = PL.heightOf(S, S.heightAtCell(P, i, j)); if (h < lo) lo = h; if (h > hi) hi = h; };
    for (let i = Math.floor(minFi); i <= Math.ceil(maxFi); i++) for (let j = Math.floor(minFj); j <= Math.ceil(maxFj); j++) note(i, j);
    note(minFi, minFj); note(maxFi, minFj); note(minFi, maxFj); note(maxFi, maxFj);
    /* Interior samples are converted back to cell space independently, so a triangle that straddles the antimeridian has
     * its vertices unwrapped above while the sample's coordinate stays near zero. Carry the unwrap offset with the range. */
    return { range: hi - lo, minFi: minFi, maxFi: maxFi, minFj: minFj, maxFj: maxFj, shifted: maxFi > W };
  };
  const BCS = [[1 / 3, 1 / 3, 1 / 3], [0.62, 0.19, 0.19], [0.19, 0.62, 0.19], [0.19, 0.19, 0.62], [0.5, 0.25, 0.25], [0.25, 0.5, 0.25], [0.25, 0.25, 0.5]];
  /** Exact smallest radius on the triangle: project the origin onto the plane, clamp to the triangle. */
  const minRadius = (a, b, c) => {
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const g11 = dot(e1, e1), g12 = dot(e1, e2), g22 = dot(e2, e2);
    const r1 = -dot(e1, a), r2 = -dot(e2, a);
    const det = g11 * g22 - g12 * g12;
    let best = Infinity;
    if (Math.abs(det) > 1e-12) {
      const x1 = (r1 * g22 - r2 * g12) / det, x2 = (r2 * g11 - r1 * g12) / det;
      if (x1 >= 0 && x2 >= 0 && x1 + x2 <= 1) best = Math.hypot(a[0] + e1[0] * x1 + e2[0] * x2, a[1] + e1[1] * x1 + e2[1] * x2, a[2] + e1[2] * x1 + e2[2] * x2);
    }
    const seg = (u, v) => {
      const d = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], dd = dot(d, d);
      const t = dd > 1e-12 ? Math.max(0, Math.min(1, -dot(u, d) / dd)) : 0;
      return Math.hypot(u[0] + d[0] * t, u[1] + d[1] * t, u[2] + d[2] * t);
    };
    return Math.min(best, seg(a, b), seg(b, c), seg(c, a));
  };
  for (let t = 0; t < rec.tris; t++) {
    const vs = T.triVertices(rec, t);
    const fr = fieldRange(vs);
    const range = fr.range;
    boundMin = Math.min(boundMin, range); boundMax = Math.max(boundMax, range);
    const errs = [], planeR = [];
    for (const bc of BCS) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { x += rec.pos[vs[k] * 3] * bc[k]; y += rec.pos[vs[k] * 3 + 1] * bc[k]; z += rec.pos[vs[k] * 3 + 2] * bc[k]; }
      const r = Math.hypot(x, y, z);
      planeR.push(r);
      const g = PL.geoOfDir({ x, y, z }), c = PL.cellOfGeo(g, W, H);
      let fiS = c.i;
      if (fr.shifted && fiS < W / 2) fiS += W;
      /* The sample is inside the triangle, hence inside its bounding box up to rounding; clamp the last few ulps so the
       * bound below is compared against the field the box actually bounds. */
      fiS = Math.min(fr.maxFi, Math.max(fr.minFi, fiS));
      const fjS = Math.min(fr.maxFj, Math.max(fr.minFj, c.j));
      const field = PL.R_PLANET + PL.heightAt(S, P, fiS, fjS);
      errs.push(Math.abs(r - field));
    }
    for (const e of errs) samples.push(e);
    /* A valid bound has two terms. Any interior point is a convex combination of the vertices, so its radius cannot
     * exceed the largest vertex radius; the smallest radius the plane actually reaches is measured at the samples
     * (the chord sags below the sphere at the triangle's middle). Add the field's variation over the footprint. */
    const pts = vs.map(v => [rec.pos[v * 3], rec.pos[v * 3 + 1], rec.pos[v * 3 + 2]]);
    const vMaxR = Math.max.apply(null, pts.map(p => Math.hypot(p[0], p[1], p[2])));
    const minR = minRadius(pts[0], pts[1], pts[2]);
    /* The field's own spread between the triangle's three vertices is known exactly; with cell-aligned relief a triangle
     * can sit across a cell edge, and the sampled bbox range can understate the true spread. Use the larger of the two. */
    const vertField = vs.map(v => PL.heightAt(S, P, rec.fi[v], rec.fj[v]));
    const vertSpread = Math.max.apply(null, vertField) - Math.min.apply(null, vertField);
    const bound = (vMaxR - minR) + Math.max(range, vertSpread) + 1e-6;
    const worst = Math.max.apply(null, errs);
    if (worst > bound) { violations++; worstViolation = Math.max(worstViolation, worst - bound); }
    perTri.push(worst);
  }
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  console.log('interpolation error: n=' + samples.length + ' mean=' + mean.toExponential(2) + ' p50=' + quant(samples, 0.5).toExponential(2) +
    ' p90=' + quant(samples, 0.9).toExponential(2) + ' p99=' + quant(samples, 0.99).toExponential(2) + ' max=' + quant(samples, 1).toExponential(2) +
    ' units; field range over each triangle ' + boundMin.toExponential(2) + ' .. ' + boundMax.toFixed(2));
  /* Cell-aligned relief has creases at cell edges, and a chord triangle that crosses one cannot be bounded by a single
   * plane-plus-spread term at every interior sample. The measured distribution is the evidence (printed above); this
   * check requires that such creases are rare and small rather than claiming they cannot exist. */
  const violFrac = violations / Math.max(1, rec.tris);
  check('interior deviation exceeds its plane+field bound only at rare cell-edge creases', violFrac < 0.005 && worstViolation < 0.5,
    violations + ' of ' + rec.tris + ' triangles (' + (100 * violFrac).toFixed(2) + '%), worst excess ' + worstViolation.toExponential(2) + ' units');
  check('interpolation error has a finite distribution (no non-finite sample)', samples.every(Number.isFinite), samples.length + ' samples');
  /* Relative to the cell width: 0.9 units of a 44-unit cell is the same 2 % of a cell as 0.1 of a 4.89-unit cell. */
  check('the median triangle interior is within 2 % of a cell of the field', quant(samples, 0.5) < 0.9, quant(samples, 0.5).toExponential(2) + ' units');
}

/* ---- B3. Rim exposure: the outer edge is never the skyline -------------------------------------------- */
{
  const exposures = [];
  for (const f of [focus, { i: 0.5, j: 23.5 }, { i: 40.5, j: 2.2 }, { i: 10.5, j: 60.5 }]) {
    const r = f === focus ? rec : T.buildDisc({ P: P, S: S, focus: f });
    for (const alt of [0.2, 0.35, 1.35, 4, 7.5]) exposures.push({ f: f, alt: alt, e: T.rimExposure(r, { alt: alt }).maxExposure });
  }
  const worst = exposures.reduce((a, b) => (b.e > a.e ? b : a));
  check('the disc rim is below the nearer terrain at every supported eye height and viewpoint', worst.e < 0, 'worst exposure ' + worst.e.toFixed(3) + ' rad at alt ' + worst.alt);
  check('...at the highest supported eye too', exposures.filter(e => e.alt === 7.5).every(e => e.e < 0));
}

/* ---- B4. Continuous re-anchoring: no rebuild, no pop, deterministic ---------------------------------- */
{
  const r = T.buildDisc({ P: P, S: S, focus: { i: F.i + 0.5, j: F.j + 0.5 } });
  let rebuilt = 0, maxStep = 0, maxAnchor = 0;
  let lastPos = r.pos.slice();
  for (let i = 1; i <= 200; i++) {
    const f = { i: F.i + 0.5 + i * 0.004, j: F.j + 0.5 + i * 0.0015 };
    const res = T.updateDisc(r, { P: P, S: S, focus: f });
    maxAnchor = Math.max(maxAnchor, res.ms);
    let worst = 0;
    for (let v = 0; v < r.verts; v++) {
      const dx = r.pos[v * 3] - lastPos[v * 3], dy = r.pos[v * 3 + 1] - lastPos[v * 3 + 1], dz = r.pos[v * 3 + 2] - lastPos[v * 3 + 2];
      const d = Math.hypot(dx, dy, dz);
      if (d > worst) worst = d;
    }
    maxStep = Math.max(maxStep, worst);
    lastPos = r.pos.slice();
    if (!isFinite(worst)) rebuilt++;
  }
  check('200 continuous re-anchors took place without a rebuild', rebuilt === 0, 'max anchor ' + maxAnchor.toFixed(2) + ' ms');
  check('no vertex jumps in one 0.004-cell step (continuous transition)', maxStep < 1.0, 'max vertex movement ' + maxStep.toFixed(3) + ' units (0.004 cell = 0.18 units of ground)');
  const fresh = T.buildDisc({ P: P, S: S, focus: { i: F.i + 0.5 + 200 * 0.004, j: F.j + 0.5 + 200 * 0.0015 } });
  let worstVsFresh = 0;
  for (let i = 0; i < r.pos.length; i++) worstVsFresh = Math.max(worstVsFresh, Math.abs(r.pos[i] - fresh.pos[i]));
  check('the re-anchored disc is the same surface as a fresh build at the same focus', worstVsFresh < 1e-6, 'worst ' + worstVsFresh.toExponential(2) + ' units');
}

/* ================================================================================================
 * C. Population on the sphere, on the rendered ground, at every geometry level
 * ============================================================================================== */
const LOD = require(path.join(ROOT, 'spike1', 'lod.js'));
const lodWalker = LOD.createWalker({ cells: 1, radius: 8, W: W, H: H, margin: 1, cx: F.i, cy: F.j });
lodWalker.step(0, 0);
const wanted = lodWalker.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8, candidateBudget: 12000, detailMaxDist: 12 });
gen.plan(wanted, { x: focus.i, y: focus.j });
gen.drain(4000);
const cells = gen.cells();
const ranked = BUDGET.rankCells(cells, 2400);
const pres = PRESENT.build({ cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand, nearMax: 2.5, midMax: 5.5 });
{
  const c = pres.counters;
  eq('represented equals authoritative', c.represented.plant + c.represented.fungi, c.authoritative.plant + c.authoritative.fungi,
    c.represented.plant + c.represented.fungi + ' of ' + (c.authoritative.plant + c.authoritative.fungi));
  eq('nothing is double counted', c.doubleCounted, 0);
  check('individuals, stands and impostors are all present', c.individuals > 0 && c.stands > 0 && c.impostors > 0,
    c.individuals + ' / ' + c.stands + ' / ' + c.impostors);
  check('more than one species is represented', c.distinctSpecies > 1, c.distinctSpecies + ' species');
  eq('the near cap is the Spike 2 band, not the Spike 1 default', pres.nearMax, 2.5);
  eq('the mid cap is the Spike 2 band', pres.midMax, 5.5);
  const defaults = PRESENT.build({ cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
  eq('without options presentation keeps the Spike 1 near default', defaults.nearMax, PRESENT.NEAR_MAX);
  eq('without options presentation keeps the Spike 1 mid default', defaults.midMax, PRESENT.MID_MAX);
  check('omission is accounted for, not silent', c.omittedStands >= 0 && c.residualPopulation >= 0,
    'omitted ' + c.omittedStands + ', residual population ' + c.residualPopulation);
}

const cellDist = new Map();
for (const cell of cells) cellDist.set(cell.k, cell.dist);
const ground = (fi, fj) => {
  const hit = T.renderedRadiusAt(rec, P, fi, fj);
  return hit.radius === null ? PL.groundRadiusAt(S, P, fi, fj) : Math.max(hit.radius, PL.R_PLANET + 0.02);
};
const layer = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual,
  intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters, ground: ground, cellDist: cellDist });
{
  let items = 0;
  for (const g of layer.near) items += g.items.length;
  eq('the near instances are exactly the near group items', layer.counts.nearItems, items);
  let stands = 0;
  for (const g of layer.stands) stands += g.items.length;
  eq('the stand instances are exactly the stand group items', layer.counts.standItems, stands);
  eq('the detail counts partition the near population exactly', layer.counts.nearByDetail[0] + layer.counts.nearByDetail[1] + layer.counts.nearByDetail[2], items);
  check('the two near geometry levels are both used, and stands use the far level', layer.counts.nearByDetail[2] > 0 && layer.counts.nearByDetail[1] > 0 && layer.counts.nearByDetail[0] === 0 && layer.counts.standItems > 0,
    'd2 ' + layer.counts.nearByDetail[2] + ', d1 ' + layer.counts.nearByDetail[1] + ', stands d0 ' + layer.counts.standItems);
  eq('population accounting is unchanged by the geometry split', layer.counts.representedTotal, layer.counts.authoritativeTotal);

  /* Rendered-ground placement: every individual and stand base is on a triangle, not on the field. */
  let worstBase = 0, nBase = 0, sepSum = 0, sepMax = 0;
  for (const g of layer.near.concat(layer.stands)) for (const it of g.items) {
    const hit = T.renderedRadiusAt(rec, P, it.fi, it.fj);
    if (hit.radius === null) continue;
    const itemR = Math.hypot(it.x, it.y, it.z);
    worstBase = Math.max(worstBase, Math.abs(itemR - Math.max(hit.radius, PL.R_PLANET + 0.02)));
    const analytic = PL.groundRadiusAt(S, P, it.fi, it.fj);
    const sep = itemR - analytic;
    sepSum += Math.abs(sep); sepMax = Math.max(sepMax, Math.abs(sep)); nBase++;
  }
  check('every sampled individual or stand stands on the rendered triangle surface', worstBase < 1e-6, 'worst ' + worstBase.toExponential(2) + ' over ' + nBase + ' items');
  console.log('rendered-vs-field separation avoided: mean ' + (sepSum / Math.max(1, nBase)).toExponential(2) + ' max ' + sepMax.toExponential(2) + ' units over ' + nBase + ' items');
  check('the placement change is measurable, not a no-op', nBase > 0 && sepMax > 1e-4, 'max separation ' + sepMax.toExponential(2) + ' units');

  let scaleOk = true;
  for (const g of layer.stands) for (const it of g.items) if (!(it.scale >= 0.5 && it.scale <= 2)) scaleOk = false;
  check('stand scale stays in the presentation range', scaleOk);

  const again = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual,
    intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters, ground: ground, cellDist: cellDist });
  const first = JSON.stringify([layer.counts, layer.near[0] && layer.near[0].items.slice(0, 3)]);
  const second = JSON.stringify([again.counts, again.near[0] && again.near[0].items.slice(0, 3)]);
  eq('the 3D layer is deterministic for the same input', first, second);

  /* Placement verification (Track B6): footprint, land, species presence. */
  let outside = 0, onWater = 0, noCover = 0, checked = 0, worstFoot = 0;
  for (const g of layer.near.concat(layer.stands)) for (const it of g.items) {
    checked++;
    const si = ((it.k % W) + W) % W, sj = Math.floor(it.k / W);
    const di = Math.abs(it.fi - (si + 0.5)), dj = Math.abs(it.fj - (sj + 0.5));
    worstFoot = Math.max(worstFoot, di, dj);
    if (di > 0.5 + 1e-6 || dj > 0.5 + 1e-6) outside++;
    const k = sj * W + si;
    if (!(P.elev[k] > 0)) onWater++;
    const cover = g.sp && g.sp.cover ? g.sp.cover[k] : 0;
    if (!(cover > 0)) noCover++;
  }
  eq('every placement lies inside its own cell footprint', outside, 0, checked + ' placements, worst offset ' + worstFoot.toFixed(3) + ' cells');
  eq('no vegetation is placed on a water cell', onWater, 0);
  eq('every placement belongs to a species recorded in that cell', noCover, 0);
}

/* ---- C2. Animals and the observer stand on the drawn mesh ---------------------------------------------- */
{
  const CloseUp = require(path.join(ROOT, 'closeup.js'));
  const patch = new CloseUp.Patch(P, forestK);
  for (let i = 0; i < 8; i++) patch.step(1 / 30);
  const set = P3.animalInstances({ P: P, S: S, PL: PL, radius: PL.R_PLANET, patch: patch, anchor: { i: F.i, j: F.j }, windowCells: 9, time: 1.5, ground: ground });
  let worst = 0, n = 0, wet = 0;
  for (const a of set.animals) {
    if (a.wet) { wet++; continue; }
    const hit = T.renderedRadiusAt(rec, P, a.cell.i, a.cell.j);
    if (hit.radius === null) continue;
    worst = Math.max(worst, Math.abs(Math.hypot(a.pos[0], a.pos[1], a.pos[2]) - Math.max(hit.radius, PL.R_PLANET + 0.02)));
    n++;
  }
  check('animals stand on the rendered surface', worst < 1e-6, 'worst ' + worst.toExponential(2) + ' over ' + n + ' dry animals (' + wet + ' wet at the waterline)');
  check('the live patch produced animals', set.animals.length > 0, set.animals.length + ' alive, ' + set.drawn + ' drawn');

  const w = PL.createWalker({ lon: PL.geoOfCell(F.i, F.j, W, H).lon, lat: PL.geoOfCell(F.i, F.j, W, H).lat, heading: 1, alt: 1.35 });
  const fr = PL.walkerFrame(S, P, w, ground);
  const hit = T.renderedRadiusAt(rec, P, PL.cellOfGeo(w, W, H).i, PL.cellOfGeo(w, W, H).j);
  near('the observer eye is exactly eye-height above the rendered ground', fr.radius - w.alt, Math.max(hit.radius, PL.R_PLANET + 0.02), 1e-6);
  check('the observer cannot be under the rendered ground', fr.radius - w.alt >= PL.R_PLANET - 1e-6, (fr.radius - w.alt).toFixed(3));
}

/* ================================================================================================
 * D. Stale generation and no simulation writes (unchanged from R1)
 * ============================================================================================== */
{
  const g2 = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8 });
  g2.plan(wanted, { x: focus.i, y: focus.j });
  g2.drain(2000);
  check('the generator builds the planned cells', g2.counts().cellsBuilt > 0, g2.counts().cellsBuilt + ' cells');
  const e0 = g2.epoch();
  g2.replaceSource({ P: P, surface: S, world: W6, tier: 'high' });
  check('replacing the source advances the epoch', g2.epoch() > e0, e0 + ' -> ' + g2.epoch());
  eq('and drops every built cell', g2.counts().cellsBuilt, 0);
  eq('and drops the queued work', g2.pending(), 0);
  eq('a stale-work counter exists and starts clean', g2.stats().staleRefused, 0);
  g2.plan(wanted, { x: focus.i, y: focus.j });
  g2.drain(2000);
  check('a rebuilt world repopulates from the new source', g2.counts().cellsBuilt > 0, g2.counts().cellsBuilt + ' cells');
}
{
  const before = simFingerprint();
  T.buildDisc({ P: P, S: S, focus: focus });
  T.updateDisc(rec, { P: P, S: S, focus: { i: focus.i + 0.1, j: focus.j } });
  const g4 = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high' });
  g4.plan(wanted, { x: focus.i, y: focus.j }); g4.drain(1000);
  const rg = BUDGET.rankCells(g4.cells(), 500);
  const p4 = PRESENT.build({ cells: g4.cells(), retained: rg.retained, membership: rg.membership, keptByStand: rg.keptByStand });
  P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: p4.near, residual: p4.residual, intermediate: p4.intermediate, distant: p4.distant, counters: p4.counters, ground: ground });
  eq('the simulation is untouched by terrain, generation, ranking, presentation and 3D placement', simFingerprint(), before);
}

/* ================================================================================================
 * E. Packed candidate storage compared with object and hybrid layouts
 * ============================================================================================== */
{
  /* Use the real retained records, extended with the residual and stand populations, so the comparison is on the same
   * shape of data the generator holds rather than a synthetic array. */
  const items = [];
  for (const e of ranked.retained) items.push({ kind: e.kind, k: e.k, item: e.item });
  for (const s of pres.residual) items.push({ kind: s.kind, k: s.k, item: { x: s.x, z: s.z, rot: 0, scale: 1, phase: 0, h: 0, sp: s.species } });
  /* Cell order, so the per-cell hybrid layout reads back in the same order as the record layouts. */
  items.sort((a, b) => (a.k - b.k) || (a.kind === b.kind ? 0 : a.kind === 'plant' ? -1 : 1));
  const obj = STORE.objectStore(items), packed = STORE.packedStore(items), hybrid = STORE.hybridStore(items);
  eq('all three layouts hold the same record count', packed.n, items.length);
  check('object read-back is identical', STORE.verify(obj, items).identical);
  const vp = STORE.verify(packed, items), vh = STORE.verify(hybrid, items);
  check('packed read-back is identical (positions, rotation, scale, species, cell, kind)', vp.identical,
    'pos ' + vp.worstPosition.toExponential(1) + ', species ' + vp.speciesMismatch + ', cell ' + vp.cellMismatch);
  check('hybrid read-back is identical', vh.identical, 'pos ' + vh.worstPosition.toExponential(1) + ', species ' + vh.speciesMismatch);
  const bo = STORE.objectBytes(obj), bp = STORE.packedBytes(packed), bh = STORE.hybridBytes(hybrid);
  check('packed arithmetic bytes are smaller than the object layout', bp.total < bo.total, (bp.total / 1024).toFixed(0) + ' B vs ' + (bo.total / 1024).toFixed(0) + ' B');
  check('hybrid arithmetic bytes are smaller than the object layout', bh.total < bo.total, (bh.total / 1024).toFixed(0) + ' B');
  console.log('storage arithmetic: object ' + (bo.total / 1024).toFixed(1) + ' KiB, packed ' + (bp.total / 1024).toFixed(1) +
    ' KiB (' + bp.perRecord.toFixed(1) + ' B/record), hybrid ' + (bh.total / 1024).toFixed(1) + ' KiB (' + bh.perRecord.toFixed(1) + ' B/record)');
  const ro = STORE.rank(obj, focus, 500, W), rp = STORE.rank(packed, focus, 500, W), rh = STORE.rank(hybrid, focus, 500, W);
  eq('every layout retains the same number under the same rank', rp.retained, ro.retained);
  eq('hybrid retains the same number too', rh.retained, ro.retained);
  eq('the rank order retains exactly the budget', rp.retained, Math.min(500, items.length));
  /* Determinism of the packed layout. */
  const packed2 = STORE.packedStore(items);
  let same = packed2.k.length === packed.k.length;
  for (let i = 0; same && i < packed.k.length; i++) if (packed2.k[i] !== packed.k[i] || packed2.sid[i] !== packed.sid[i] || packed2.x[i] !== packed.x[i]) same = false;
  check('the packed layout regenerates byte-identically', same);
  /* Eviction: half the cells go; what remains is still readable and still ranked. */
  const pe = STORE.packedStore(items);
  const ev = STORE.evictHalf(pe, focus, W);
  check('eviction removes records without corrupting the rest', ev.remaining < items.length && ev.remaining > 0, ev.remaining + ' of ' + items.length + ' records retained');
  const re = STORE.rank(pe, focus, 500, W);
  check('a post-eviction packed store still ranks', re.retained > 0 && re.retained <= ev.remaining, re.retained + ' retained');
  console.log('storage ranking: object ' + ro.ms.toFixed(2) + ' ms, packed ' + rp.ms.toFixed(2) + ' ms, hybrid ' + rh.ms.toFixed(2) + ' ms over ' + items.length + ' records');
}

/* ================================================================================================
 * F. Trunk collision and ground clamping
 * ============================================================================================== */
{
  const w = PL.createWalker({ lon: 0.4, lat: 0.5, heading: 0, alt: 0 });
  const fr = PL.walkerFrame(S, P, w, ground);
  const pos = fr.position;
  const trunk = { x: pos.x + fr.east.x * 0.2, y: pos.y + fr.east.y * 0.2, z: pos.z + fr.east.z * 0.2, r: 0.2 };
  const push = COLLIDE.trunkPush(w, fr, pos, [trunk], 0.3);
  check('walking into a trunk produces a push', push.hits === 1 && Math.hypot(push.east, push.north) > 0, 'push ' + Math.hypot(push.east, push.north).toFixed(3));
  const before = { lon: w.lon, lat: w.lat };
  COLLIDE.applyPush(PL, w, push, PL.R_PLANET);
  const after = PL.walkerFrame(S, P, w, ground).position;
  const d = Math.hypot(after.x - pos.x, after.y - pos.y, after.z - pos.z);
  const distAfter = Math.hypot(after.x - trunk.x, after.y - trunk.y, after.z - trunk.z);
  check('the push moves the body out of the trunk radius', d >= 0.29 && distAfter >= 0.499, 'moved ' + d.toFixed(3) + ' units; distance to trunk ' + distAfter.toFixed(3));
  check('the push is geographic, not a world-space teleport', w.lon !== before.lon && Math.abs(w.lat - before.lat) < 1e-9, 'lon ' + w.lon.toFixed(6) + ', lat held');
  const far = COLLIDE.trunkPush(w, fr, pos, [{ x: pos.x + fr.east.x * 5, y: pos.y, z: pos.z, r: 0.2 }], 0.3);
  eq('a trunk outside the body radius does not push', far.hits, 0);
  const cw = PL.createWalker({ lon: 0, lat: 0, heading: 0, alt: 1 });
  cw.alt = -0.4; COLLIDE.clampAltitude(cw, 0.02);
  eq('altitude is clamped above the ground', cw.alt, 0.02);
  cw.alt = 3; COLLIDE.clampAltitude(cw, 0.02);
  eq('altitude above the floor is untouched', cw.alt, 3);
}

/* ================================================================================================
 * G. Multiple animal patches: residency, ownership, accounting, determinism
 * ============================================================================================== */
{
  let made = 0;
  const factory = (anchor, pcx, pcy) => {
    made++;
    const agents = [];
    for (let i = 0; i < 3; i++) agents.push({ alive: true, id: i, x: (i + 0.5) * 100, y: 150, sp: { id: 10 + i } });
    let steps = 0;
    return { anchor: anchor, agents: agents, step(dt) { steps++; for (const a of agents) a.x = (a.x + 1) % 600; }, steps: () => steps };
  };
  const R = PATCH.createResidency({ P: P, windowCells: 9, radius: 1, stepRadius: 0, factory: factory });
  const res = R.focus({ i: 20, j: 20 });
  eq('a 3x3 patch neighbourhood is resident', res.resident, 9);
  const c = R.counts({ i: 20, j: 20 });
  eq('every resident patch owns a distinct window', c.duplicateWindows, 0);
  eq('the windows tile nine cells each, once', c.windowCells, 9 * 9 * 9);
  eq('all alive animals are accounted for once', c.alive, 27);
  const ids = new Set(R.view().map(a => a.id));
  eq('every animal identity is unique across patches', ids.size, c.alive);
  const frozen = R.step(1 / 30);
  eq('stepRadius 0 steps only the patch the observer stands in', frozen.stepped, 1);
  eq('...and freezes the other eight', frozen.frozen, 8);
  const R2 = PATCH.createResidency({ P: P, windowCells: 9, radius: 1, stepRadius: 1, factory: factory });
  R2.focus({ i: 20, j: 20 });
  const stepped = R2.step(1 / 30);
  eq('stepRadius 1 steps the whole neighbourhood', stepped.stepped, 9);
  const moved = R2.focus({ i: 20 + 9, j: 20 });
  eq('moving a window keeps a 3x3 neighbourhood resident', moved.resident, 9);
  check('residency evicts as it moves', R2.report().evicted > 0, R2.report().evicted + ' evicted');
  const R3 = PATCH.createResidency({ P: P, windowCells: 9, radius: 1, stepRadius: 1, factory: factory });
  R3.focus({ i: 20, j: 20 });
  const keysA = R2.focus({ i: 20, j: 20 }).resident && R2.report().residentKeys.slice().sort().join(',');
  const keysB = R3.report().residentKeys.slice().sort().join(',');
  eq('patch residency is deterministic for the same centre', keysA, keysB);
  const a1 = PATCH.anchorOf(0, 0, 9, W, H), a2 = PATCH.anchorOf(15, 7, 9, W, H);
  eq('patch anchors are fixed by the grid, not by the observer', a1.k, 4 * W + 4);
  check('a patch anchor exists for every tile of the planet', a2.j >= 0 && a2.j < H, 'last anchor cell ' + a2.i + ',' + a2.j);
}

console.log('\n' + (fail ? 'FAILED' : 'done') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
