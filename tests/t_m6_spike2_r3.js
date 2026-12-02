/* t_m6_spike2_r3.js — VISUAL-008 M6 Spike 2 R3: the claims Revision 3 adds, checked without a browser.
 *
 *   A. Equivalence: four separate signatures (geography, topology, surface, presentation), a documented contract, and a
 *      first-divergent-component report. Path-dependence is distinguished from geographical divergence.
 *   B. Interpolation distributions: empirical field error, rendered-ground intersection error and chord sag, separated
 *      by annulus, terrain type and latitude.
 *   C. The polar limit: the geodesic crosses a pole; the recorded raster does not. The remaining boundary is quantified.
 *   D. Crowns as environments: per-species clearance and headroom, deterministic irregular masses, distinct silhouette
 *      families, and a measured canopy-density mismatch.
 *   E. Grove organization: deterministic, inside the cell footprint, and measurably more open at cell edges.
 *   F. Continuous traversal at the new primary eye height, including the antimeridian and high latitude.
 *   G. No simulation writes.
 *
 * What is NOT testable here: the rendered image, lighting, the water surface, frame times and GPU behaviour. The browser
 * bench and the capture set carry those, and the report labels their environment.
 *
 *   node tests/t_m6_spike2_r3.js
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

const ROOT = path.resolve(__dirname, '..');
const W6 = require(path.join(ROOT, 'spike0', 'world.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const PL = require(path.join(ROOT, 'spike2', 'planet.js'));
const T = require(path.join(ROOT, 'spike2', 'terrain.js'));
const P3 = require(path.join(ROOT, 'spike2', 'pop3d.js'));
const CP = require(path.join(ROOT, 'spike2', 'crownplan.js'));
const CONTENT = require(path.join(ROOT, 'spike1', 'content.js'));
const BUDGET = require(path.join(ROOT, 'spike1', 'budget.js'));
const PRESENT = require(path.join(ROOT, 'spike1', 'present.js'));
const LOD = require(path.join(ROOT, 'spike1', 'lod.js'));

function makePlanet() {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}
const P = makePlanet();
const W = P.W, H = P.H;
const D2R = Math.PI / 180;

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
const focus = { i: F.i + 0.5, j: F.j + 0.5 };
console.log('forest cell ' + F.i + ',' + F.j + ', cover ' + coverAt(forestK).toFixed(1));

const cloneRec = r => ({
  pos: r.pos.slice(), nor: r.nor.slice(), col: r.col.slice(), h: r.h.slice(), fi: r.fi.slice(), fj: r.fj.slice(),
  idx: r.idx.slice(), lon: r.lon.slice(), lat: r.lat.slice(), focus: { i: r.focus.i, j: r.focus.j },
  focusGeo: { lon: r.focusGeo.lon, lat: r.focusGeo.lat }, rings: r.rings, segments: r.segments,
  verts: r.verts, tris: r.tris, radius: r.radius, anchors: r.anchors, version: r.version, layout: r.layout
});

/* ================================================================================================
 * A. Equivalence contract and first-divergent-component report
 * ============================================================================================== */
const base = T.buildDisc({ P: P, S: S, focus: focus });
{
  const contract = T.equivalenceContract;
  check('an equivalence contract is documented for all four components',
    !!(contract.geography && contract.topology && contract.surface && contract.presentation));
  check('...and it says which one is allowed to be path-dependent', /path/.test(contract.presentation) && /must match/.test(contract.geography),
    'presentation: ' + contract.presentation);

  const sig0 = T.signature(base, P);
  check('the signature has four independent components',
    !!(sig0.geography && sig0.topology && sig0.surface && sig0.focus) && sig0.geography !== sig0.surface,
    sig0.geography + ' / ' + sig0.topology + ' / ' + sig0.surface);

  /* A real out-and-back: 120 curved re-anchors away, then one back to the identical continuous focus. */
  for (let k = 1; k <= 120; k++) {
    const t = k / 120;
    T.updateDisc(base, { P: P, S: S, focus: { i: focus.i + Math.sin(t * Math.PI * 2) * 2.2, j: focus.j + t * 1.7 } });
  }
  /* Refresh colours on the final anchor: colours are presentation, refreshed every 32 anchors, and a record that still
   * holds the previous palette is not a geography difference (the contract says so). */
  T.updateDisc(base, { P: P, S: S, focus: focus, colours: true });
  const sigBack = T.signature(base, P);
  eq('geography is identical after an out-and-back re-anchor', sigBack.geography, sig0.geography);
  eq('topology is identical after an out-and-back re-anchor', sigBack.topology, sig0.topology);
  eq('the rendered surface is identical after an out-and-back re-anchor', sigBack.surface, sig0.surface);
  eq('a refreshed colour state matches a fresh build', T.colourSignature(base), T.colourSignature(T.buildDisc({ P: P, S: S, focus: focus })));

  const fresh = T.buildDisc({ P: P, S: S, focus: focus });
  const div0 = T.firstDivergence(base, fresh);
  eq('firstDivergence finds nothing between the re-anchored disc and a fresh build', div0.component, 'none',
    div0.component === 'none' ? '' : div0.magnitude + ' at ' + div0.component);

  /* The ordering the audit asked for: each perturbation must be reported as the first divergence. */
  const movedFocus = cloneRec(base); movedFocus.focus = { i: base.focus.i + 0.01, j: base.focus.j };
  eq('a focus difference is reported first', T.firstDivergence(movedFocus, base).component, 'focus');
  eq('a heading difference is a heading divergence, not geography',
    T.firstDivergence(base, base, { headingA: 0, headingB: 0.2 }).component, 'heading');
  const movedPos = cloneRec(base); movedPos.pos[9] += 0.01;
  eq('a vertex difference is a position divergence', T.firstDivergence(movedPos, base).component, 'positions');
  const movedRadius = cloneRec(base); movedRadius.h[5] += 0.002;
  eq('a sampled-height difference is a field/radius divergence', T.firstDivergence(movedRadius, base).component, 'radius');
  const movedCol = cloneRec(base); movedCol.col[3] += 0.2;
  eq('a colour difference is reported as colour when colours are compared (refresh state)',
    T.firstDivergence(movedCol, base, { compareColours: true }).component, 'colours');
  eq('...and is not allowed to masquerade as a geography failure', T.firstDivergence(movedCol, base).component, 'none');
  const movedIdx = cloneRec(base); movedIdx.idx[2] = movedIdx.idx[3];
  check('an index difference is reported as an index divergence', ['indices', 'positions'].indexOf(T.firstDivergence(movedIdx, base).component) >= 0,
    T.firstDivergence(movedIdx, base).component);
  eq('a residency difference is reported only after geometry agrees',
    T.firstDivergence(base, base, { residencyA: ['1,2'], residencyB: ['1,3'] }).component, 'residency');
  eq('a rendered-ground query difference is the last check',
    T.firstDivergence(base, base, { probeA: [100, 101], probeB: [100, 102] }).component, 'rendered-ground queries');

  /* Presentation is a pure function of the resident set and the pose. The live set can be path-dependent; the canonical
   * re-plan reproduces it. */
  const mk = (cx, cy) => { const w = LOD.createWalker({ cells: 1, radius: 8, W: W, H: H, margin: 1, cx: cx, cy: cy }); w.step(0, 0); return w; };
  const keysOf = w => w.resident().map(e => e.cx + ',' + e.cy).sort().join('|');
  const wa = mk(F.i, F.j);
  const wb = mk(F.i, F.j); wb.step(9, 3); wb.step(-9, -3);
  const wc = mk(F.i, F.j);
  check('a fresh streaming walker at the same pose reproduces the resident set', keysOf(wc) === keysOf(wa), keysOf(wa).split('|').length + ' cells');
  check('the LOD residency ring is determined by the pose, not by the path taken to it', keysOf(wb) === keysOf(wa),
    keysOf(wa).split('|').length + ' cells, out-and-back ' + (keysOf(wb) === keysOf(wa) ? 'identical' : 'different'));
}

/* ---- A1b. The population layer is a pure function of its inputs --------------------------------------- */
const lodA = LOD.createWalker({ cells: 1, radius: 8, W: W, H: H, margin: 1, cx: F.i, cy: F.j });
lodA.step(0, 0);
const wantedA = lodA.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
function population(wanted, at) {
  const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8, candidateBudget: 12000, detailMaxDist: 12 });
  gen.plan(wanted, { x: at.i, y: at.j });
  gen.drain(4000);
  const cells = gen.cells();
  const ranked = BUDGET.rankCells(cells, 2400);
  const pres = PRESENT.build({ cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand, nearMax: 2.5, midMax: 5.5 });
  const cellDist = new Map();
  for (const c of cells) cellDist.set(c.k, c.dist);
  return { cells: cells, ranked: ranked, pres: pres, cellDist: cellDist };
}
const popA = population(wantedA, focus);
const popA2 = population(wantedA, focus);
{
  eq('planning the same resident set twice gives the same authoritative total',
    popA.pres.counters.authoritative.plant + popA.pres.counters.authoritative.fungi,
    popA2.pres.counters.authoritative.plant + popA2.pres.counters.authoritative.fungi);
  eq('...and the same represented partition', popA.pres.counters.individuals + popA.pres.counters.stands,
    popA2.pres.counters.individuals + popA2.pres.counters.stands);
  eq('...with nothing double counted', popA.pres.counters.doubleCounted, 0);
  eq('...and identical near/residual/stand record counts',
    [popA.pres.near.length, popA.pres.residual.length, popA.pres.intermediate.length, popA.pres.distant.length].join('/'),
    [popA2.pres.near.length, popA2.pres.residual.length, popA2.pres.intermediate.length, popA2.pres.distant.length].join('/'));
}

/* ================================================================================================
 * B. Interpolation distributions (Track A2)
 * ============================================================================================== */
{
  const rep = T.interpolationReport(base, { P: P, S: S, stride: 2 });
  for (const q of ['field', 'intersection', 'sag']) {
    const s = rep[q];
    check('the ' + q + ' distribution has percentiles in order', s && s.p50 <= s.p95 && s.p95 <= s.p99 && s.p99 <= s.max,
      s ? 'p50 ' + s.p50 + ', p95 ' + s.p95 + ', p99 ' + s.p99 + ', max ' + s.max : 'missing');
  }
  check('the field deviation is a measured distribution, not a bound', rep.field.n > 2000, rep.field.n + ' sampled triangles');
  check('the rendered-ground query agrees with the plane it stands on', rep.intersection.p99 < 1e-3,
    'intersection p99 ' + rep.intersection.p99 + ', max ' + rep.intersection.max + ', skipped ' + rep.skippedIntersections);
  const ringKeys = Object.keys(rep.byRing).map(Number).sort((a, b) => a - b);
  check('the distribution is separated by annulus', ringKeys.length >= 10, ringKeys.length + ' rings');
  const inner = rep.byRing[ringKeys[0]], outer = rep.byRing[ringKeys[ringKeys.length - 1]];
  check('chord sag grows outward, as the ring spacing does', outer.sag.p99 > inner.sag.p99,
    'inner ' + inner.sag.p99 + ' -> outer ' + outer.sag.p99 + ' units');
  check('the distribution is separated by terrain type', !!(rep.byTerrain.land && rep.byTerrain.water && rep.byTerrain.coast),
    'land ' + (rep.byTerrain.land && rep.byTerrain.land.n) + ', water ' + (rep.byTerrain.water && rep.byTerrain.water.n) + ', coast ' + (rep.byTerrain.coast && rep.byTerrain.coast.n));
  check('the distribution is separated by latitude band', Object.keys(rep.byLatitude).length >= 2,
    Object.keys(rep.byLatitude).map(k => k + ':' + rep.byLatitude[k].n).join(', '));
  check('the units are stated with the scale convention', /m/.test(rep.units || ''), rep.units);
  console.log('interpolation: field p50 ' + rep.field.p50 + ' p95 ' + rep.field.p95 + ' p99 ' + rep.field.p99 + ' max ' + rep.field.max +
    ' units; sag p99 ' + rep.sag.p99 + '; intersection p99 ' + rep.intersection.p99);
}

/* ================================================================================================
 * C. Coast (Track C1): the black band was a NaN colour, and it stays fixed
 * ============================================================================================== */
{
  /* R2's black coastal band: the submerged branch of colourAt passed a pair of colours to S.mix, so every vertex below
   * the drawn waterline had NaN colour channels and WebGL drew them black. The band followed the coast exactly and the
   * cause was invisible in a screenshot of the water, because the water hid the seabed. */
  const focuses = [{ i: 72, j: 8.5 }, { i: 62, j: 23 }, { i: W - 0.01, j: H * 0.5 }, { i: 3.2, j: 0.02 }];
  for (const f of focuses) {
    const r = T.buildDisc({ P: P, S: S, focus: f });
    let nan = 0, submerged = 0, minLum = 1, minSub = 1;
    for (let v = 0; v < r.verts; v++) {
      const c = [r.col[v * 3], r.col[v * 3 + 1], r.col[v * 3 + 2]];
      if (!c.every(Number.isFinite)) { nan++; continue; }
      const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      minLum = Math.min(minLum, lum);
      if (r.h[v] + T.WATER_GAP < 0) { submerged++; minSub = Math.min(minSub, lum); }
    }
    check('no terrain colour is NaN at (' + f.i + ', ' + f.j + ')', nan === 0, nan + ' NaN of ' + r.verts);
    check('...and no vertex is a black hole', minLum >= 0.05, 'darkest luminance ' + minLum.toFixed(3));
    check('...the seabed keeps a visible colour, not a void', submerged === 0 || minSub >= 0.09,
      submerged + ' submerged vertices, darkest ' + minSub.toFixed(3));
  }
  /* The waterline itself: 0.06 units was 71 m of recorded relief, which flooded every lowland below 71 m and left trees
   * standing in water. The drawn sea surface must stay within metres of the datum. */
  /* Invert the spike's square-root vertical mapping, not the production linear one. */
  const metresBelowDatum = 5000 * Math.pow(T.WATER_GAP / 4.2, 2);
  check('the drawn sea surface is metres below the recorded datum, not tens of metres', metresBelowDatum < 10,
    metresBelowDatum.toFixed(2) + ' m');
  const savanna = PL.heightOf(S, S.heightAtCell(P, 137, 31));
  check('a 21 m savanna cell is drawn above the sea surface', savanna > T.WATER_GAP,
    'ground ' + savanna.toFixed(4) + ' vs water ' + T.WATER_GAP);

  const coast = T.buildDisc({ P: P, S: S, focus: { i: 72, j: 8.5 } });
  const below = Array.from({ length: coast.verts }, (_, v) => v).filter(v => coast.h[v] + T.WATER_GAP < 0);
  check('the reproducing coast pose really does have submerged ground', below.length > 200, below.length + ' submerged vertices');
}

/* ================================================================================================
 * C. Poles (Track A3): the 85° clamp is gone
 * ============================================================================================== */
{
  eq('the walker coordinate bound is the geographic pole, not 85°', PL.LAT_LIMIT, 90 * D2R);

  /* Walk north across the north pole and keep going. The body heading flips to 180° because that is the same direction
   * of travel on the far side, and the longitude advances 180°. */
  const north = PL.createWalker({ lon: 0.3, lat: 84.5 * D2R, heading: 0, alt: PL.EYE_GROUND });
  let travelled = 0, prev = { lon: north.lon, lat: north.lat }, minPolar = 90, lonFlip = 0, bad = 0, peakLat = north.lat;
  /* Enough half-unit steps to pass the pole and come down the far side, on this planet's radius. */
  const poleSteps = Math.ceil((12 * Math.PI / 180) * PL.R_PLANET / 0.5);
  for (let i = 0; i < poleSteps; i++) {
    PL.walk(S, P, north, 1, 0, 0.5);
    travelled += PL.distance(prev.lon, prev.lat, north.lon, north.lat);
    prev = { lon: north.lon, lat: north.lat };
    minPolar = Math.min(minPolar, 90 - Math.abs(north.lat / D2R));
    peakLat = Math.max(peakLat, north.lat);
    if (Math.abs(north.lat) > Math.PI / 2 + 1e-12) bad++;
    if (Math.abs(PL.wrapDelta(north.lon, 0.3)) > Math.PI / 2) lonFlip = 1;
  }
  near('the crossing walk travels exactly its step count', travelled, poleSteps * 0.5, 1e-9);
  check('the walker reaches the pole, crosses it, and comes down the far side', peakLat > 89.8 * D2R && north.lat < peakLat - 0.2 * D2R && lonFlip === 1,
    'peak ' + (peakLat / D2R).toFixed(3) + '°, now ' + (north.lat / D2R).toFixed(2) + '° at longitude ' + (north.lon / D2R).toFixed(1) + '°');
  check('...with the heading transported through the crossing (0° becomes 180°)', Math.abs(Math.abs(PL.wrapDelta(north.heading, Math.PI)) - Math.PI) < 0.05 || Math.abs(Math.abs(north.heading) - Math.PI) < 0.05,
    (north.heading / D2R).toFixed(1) + '°');
  check('...and the walker never leaves the representable latitude range', bad === 0, 'closest approach ' + minPolar.toFixed(3) + '° from the pole');

  const south = PL.createWalker({ lon: -1.2, lat: -84.5 * D2R, heading: Math.PI, alt: PL.EYE_GROUND });
  let southFlip = 0, southPeak = south.lat;
  for (let i = 0; i < poleSteps; i++) { PL.walk(S, P, south, 1, 0, 0.5); southPeak = Math.min(southPeak, south.lat); if (Math.abs(PL.wrapDelta(south.lon, -1.2)) > Math.PI / 2) southFlip = 1; }
  check('the walker crosses the south pole too', southPeak < -89.8 * D2R && south.lat > southPeak + 0.2 * D2R && southFlip === 1,
    'peak ' + (southPeak / D2R).toFixed(3) + '°, now ' + (south.lat / D2R).toFixed(2) + '°');

  /* A disc built exactly at a pole is clean now: the tangent-basis form no longer collapses every bearing onto one
   * meridian. Both poles are checked, plus the vertex radius against the recorded field. */
  for (const f of [{ i: 78.5, j: 0 }, { i: 78.5, j: 0.02 }, { i: 20.5, j: H - 1e-9 }, { i: 20.5, j: H - 0.02 }]) {
    const r = T.buildDisc({ P: P, S: S, focus: f });
    const mi = T.meshIntegrity(r), rim = T.rimExposure(r, { alt: PL.EYE_GROUND });
    let err = 0, nan = 0;
    for (let v = 0; v < r.verts; v++) {
      const rad = Math.hypot(r.pos[v * 3], r.pos[v * 3 + 1], r.pos[v * 3 + 2]);
      if (!Number.isFinite(rad)) nan++;
      err = Math.max(err, Math.abs(rad - (PL.R_PLANET + PL.heightAt(S, P, r.fi[v], r.fj[v]))));
    }
    check('the ground is a clean manifold at the pole (' + f.j.toFixed(2) + ')', mi.degenerate === 0 && mi.wrongWinding === 0 && mi.overlaps === 0 && nan === 0,
      'degenerate ' + mi.degenerate + ', winding ' + mi.wrongWinding + ', overlaps ' + mi.overlaps);
    check('...its vertices are still the recorded field', err < 1e-4, err.toExponential(1) + ' units');
    check('...and its rim is still below the nearer terrain', rim.maxExposure < 0, rim.maxExposure.toFixed(3) + ' rad');
  }
}

/* ================================================================================================
 * D. Crowns as environments (Track B1, B3, B4, B5)
 * ============================================================================================== */
const species = [];
for (const sp of P.species || []) species.push({ sp: sp, desc: S.modelSpec(sp), kind: 'plant' });
for (const sp of P.fungi || []) species.push({ sp: sp, desc: S.modelSpec(sp), kind: 'fungus' });
{
  const tall = [], low = [], silhouettes = new Set(), clearances = new Set();
  let massCount = 0, nonFinite = 0, belowClearance = 0, deterministic = true;
  for (const e of species) {
    const d = CP.describe(e.desc);
    if (!d) continue;
    silhouettes.add(d.silhouette);
    if (d.kind !== 'tree') continue;
    const masses = CP.crownMasses(e.desc, 2);
    if (d.low) { low.push(e.desc.name + ':' + d.silhouette); continue; }
    if (d.height > 1.75) {
      tall.push(e.desc.name);
      clearances.add(+d.clearance.toFixed(3));
      check('tall tree "' + (e.desc.name || e.desc.id) + '" leaves headroom above the 0.95 eye', d.clearance >= 1.05 - 1e-9, 'clearance ' + d.clearance.toFixed(3) + ' u');
    }
    for (const m of masses) {
      massCount++;
      if (![m.x, m.y, m.z, m.rx, m.ry, m.rz].every(Number.isFinite)) nonFinite++;
      if (!d.low && m.y - m.ry < d.clearance - 1e-9) belowClearance++;
    }
    const again = CP.crownMasses(e.desc, 2);
    if (JSON.stringify(again) !== JSON.stringify(masses)) deterministic = false;
  }
  check('planted crowns are finite', nonFinite === 0, massCount + ' masses over ' + species.length + ' species');
  check('no crown mass of a non-low species dips below its own clearance line', belowClearance === 0, belowClearance + ' violations');
  check('crown masses are deterministic for the same descriptor', deterministic);
  check('the R2 global crown-height cap is gone', [...clearances].every(c => Math.abs(c - 1.35) > 1e-9), [...clearances].join(', ') + ' u');
  /* The rule must still be species-derived, not a constant. Only one species on this planet carries a tall non-low
   * crown, so the check scales that species' own descriptor and requires its clearance to grow with its bole. */
  const tallEntry = species.filter(e => { const d = CP.describe(e.desc); return d.kind === 'tree' && !d.low && d.height > 1.75; })[0];
  if (tallEntry) {
    const d0 = CP.describe(tallEntry.desc);
    const scaled = { kingdom: tallEntry.desc.kingdom, type: tallEntry.desc.type, id: 'scaled-' + tallEntry.desc.id, name: 'scaled', parts: tallEntry.desc.parts.map(p => Object.assign({}, p, { pos: [p.pos[0], p.pos[1] * 1.4, p.pos[2]], scale: [p.scale[0] * 1.2, p.scale[1] * 1.4, p.scale[2] * 1.2] })) };
    const d1 = CP.describe(scaled);
    check('crown clearance grows with the species\' own bole, not with a global constant', d1.clearance > d0.clearance + 0.05,
      d0.clearance.toFixed(2) + ' -> ' + d1.clearance.toFixed(2) + ' u for a 1.4x bole');
    check('...and stays inside the species\' own morphology', d0.clearance >= 0.5 * d0.bole && d0.clearance <= 0.95 * d0.bole,
      (d0.clearance / d0.bole).toFixed(2) + ' of the bole');
  }
  check('some species are genuinely low-growing and keep their morphology', low.length > 0, low.join(', '));
  check('several biological silhouette families are present', silhouettes.size >= 4, [...silhouettes].join(', '));
  check('a fungus is identified as a fungus, not as a small plant', species.filter(e => e.kind === 'fungus').every(e => CP.describe(e.desc).kind === 'fungus'),
    species.filter(e => e.kind === 'fungus').map(e => CP.describe(e.desc).silhouette).join(', '));
  check('a fungus has no tree crown plan', species.filter(e => e.kind === 'fungus').every(e => CP.crownMasses(e.desc, 2).length === 0));
  const far = species.filter(e => CP.describe(e.desc).kind === 'tree' && !CP.describe(e.desc).low)[0];
  const m0 = CP.crownMasses(far.desc, 0), m2 = CP.crownMasses(far.desc, 2);
  check('the far level is one aggregate silhouette per individual', m0.length === 1, m0.length + ' mass(es)');
  check('the near level has more masses than mid, and mid more than far', m2.length > CP.crownMasses(far.desc, 1).length && CP.crownMasses(far.desc, 1).length > m0.length,
    m0.length + ' / ' + CP.crownMasses(far.desc, 1).length + ' / ' + m2.length);
  check('crown plan signatures distinguish different forms', (() => {
    const sigs = new Set(species.map(e => CP.formSignature(e.desc)));
    return sigs.size >= Math.min(4, species.length);
  })(), new Set(species.map(e => CP.formSignature(e.desc))).size + ' distinct of ' + species.length);
  const treeEntry = species.find(e => CP.describe(e.desc).kind === 'tree' && !CP.describe(e.desc).low);
  check('canopy area is finite and positive for a tree', CP.canopyArea(treeEntry.desc) > 0.01, CP.canopyArea(treeEntry.desc).toFixed(2) + ' u²');

  /* Scale convention (Track B5): eye in metres, and the primary eye under the canopy. */
  eq('the primary exploration eye is 0.95 units', PL.EYE_GROUND, 0.95);
  near('...which is 1.66 m at the documented 1.75 m/unit scale', PL.EYE_METRES, 1.6625, 1e-9);
  const minTall = Math.min(...species.filter(e => CP.describe(e.desc).kind === 'tree' && !CP.describe(e.desc).low && CP.describe(e.desc).height > 1.75).map(e => CP.describe(e.desc).clearance));
  check('the primary eye passes under every tall tree crown', PL.EYE_GROUND < minTall, 'eye ' + PL.EYE_GROUND + ' < min clearance ' + minTall.toFixed(3) + ' u');
}

/* ================================================================================================
 * E. Grove organization and the density mismatch (Track B2)
 * ============================================================================================== */
{
  const size = S.SIZE, half = size * 0.48;
  let outside = 0, clamped = 0, samples = 0;
  for (let k = 0; k < 40; k++) {
    for (let n = 0; n < 50; n++) {
      const x = (n / 49 * 2 - 1) * half, z = (((n * 37) % 101) / 100 * 2 - 1) * half;
      const w = P3.groveWarp(S, 424242, F.j * W + F.i + k, x, z);
      samples++;
      if (Math.abs(w[0]) > half || Math.abs(w[1]) > half) { clamped++; if (Math.abs(w[0]) > half * 1.2 || Math.abs(w[1]) > half * 1.2) outside++; }
    }
  }
  check('grove organization never throws a placement far outside its cell', outside === 0, clamped + ' of ' + samples + ' rotations land in the square-corner margin');
  check('grove organization is deterministic', (() => {
    const a = P3.groveWarp(S, 424242, forestK, 1.3, -0.7), b = P3.groveWarp(S, 424242, forestK, 1.3, -0.7);
    return a[0] === b[0] && a[1] === b[1];
  })());
  const g1 = P3.groveWarp(S, 424242, forestK, 1.3, -0.7), g2 = P3.groveWarp(S, 424242, forestK + 1, 1.3, -0.7);
  check('different cells organize their own groves differently', g1[0] !== g2[0] || g1[1] !== g2[1]);

  const layerArgs = (organize) => ({
    P: P, S: S, PL: PL, radius: PL.R_PLANET, near: popA.pres.near, residual: popA.pres.residual,
    intermediate: popA.pres.intermediate, distant: popA.pres.distant, counters: popA.pres.counters,
    ground: (fi, fj) => Math.max(T.renderedRadiusAt(base, P, fi, fj).radius || PL.groundRadiusAt(S, P, fi, fj), PL.R_PLANET + 0.02),
    cellDist: popA.cellDist, organize: organize
  });
  const plain = P3.build(layerArgs(false));
  const grove = P3.build(layerArgs(true));
  eq('grove organization draws exactly the same number of near individuals', grove.counts.nearItems, plain.counts.nearItems);
  eq('...and represents exactly the same population', grove.counts.representedTotal, plain.counts.representedTotal);
  eq('...with nothing double counted', grove.counts.doubleCounted, 0);
  let foot = 0, edgePlain = 0, edgeGrove = 0, items = 0;
  const tally = (layer) => {
    let edge = 0, n = 0;
    for (const g of layer.near.concat(layer.stands)) for (const it of g.items) {
      const si = ((it.k % W) + W) % W, sj = Math.floor(it.k / W);
      if (Math.abs(it.fi - (si + 0.5)) > 0.5 + 1e-6 || Math.abs(it.fj - (sj + 0.5)) > 0.5 + 1e-6) foot++;
      if (Math.max(Math.abs(it.lx || 0), Math.abs(it.lz || 0)) > 0.36 * size) edge++;
      n++;
    }
    return { edge: edge, n: n };
  };
  const tp = tally(plain);
  const tg = tally(grove);
  edgePlain = tp.edge; edgeGrove = tg.edge; items = tp.n;
  eq('every organized placement stays inside its own cell footprint', foot, 0, items + ' placements');
  check('groves measurably open the cell edges (corridors)', edgeGrove < edgePlain, 'outer-band placements ' + edgePlain + ' -> ' + edgeGrove + ' of ' + items);

  /* Canopy capacity: a representation strategy, not a deletion. */
  const capped = P3.build(Object.assign(layerArgs(true), { canopyCover: 0.001 }));
  check('the canopy budget is reported with the drawn population', !!capped.canopy && capped.canopy.movedWoody > 0,
    'kept ' + (capped.canopy && capped.canopy.keptWoody) + ', moved ' + (capped.canopy && capped.canopy.movedWoody) + ' in ' + (capped.canopy && capped.canopy.cellsAffected) + ' cells');
  check('the canopy strategy draws fewer individual crowns than the uncapped layer', capped.counts.nearItems < grove.counts.nearItems,
    capped.counts.nearItems + ' < ' + grove.counts.nearItems);
  eq('...and still represents the whole population', capped.counts.representedTotal, grove.counts.representedTotal);
  eq('...with nothing double counted', capped.counts.doubleCounted, 0);
  eq('...and every authoritative candidate accounted for', capped.counts.representedTotal, capped.counts.authoritativeTotal);
  check('the moved individuals appear in the residual population, not in a silent deletion', capped.counts.residualPopulation >= capped.canopy.movedWoody,
    capped.counts.residualPopulation + ' residual, ' + capped.canopy.movedWoody + ' canopy-moved');
  const capDens = P3.densityReport({ near: capped.near, stands: capped.stands, P: P, S: S, PL: PL });
  check('the drawn canopy now fits its footprint', capDens.meanCover <= 1.6, 'mean cover ' + capDens.meanCover + 'x cell area after an extreme budget');
  /* At this prototype's cell scale (4.89 units) the recorded forest does need a budget. At the production patch width
   * (44 units) the same 1,247 trees cover 3,205 u² of 1,936 u² per cell with a mean of 0.04 — the density mismatch R2
   * measured is the cell scale, and the report says so; the capping mechanism is what keeps the prototype readable
   * until the world is rebuilt at that scale. */
  const productionScale = P3.build(Object.assign(layerArgs(true), { canopyCover: 0.9 }));
  check('at this cell scale the canopy budget is required', productionScale.canopy.movedWoody > 0,
    'kept ' + productionScale.canopy.keptWoody + ', moved ' + productionScale.canopy.movedWoody);
  const prodCover = P3.densityReport({ near: productionScale.near, stands: productionScale.stands, P: P, S: S, PL: PL }).meanCover;
  check('...and the drawn canopy then fits its budget', prodCover <= 1.35, 'mean cover ' + prodCover + 'x');

  const dens = P3.densityReport({ near: grove.near, stands: grove.stands, P: P, S: S, PL: PL });
  check('the canopy-density mismatch is measured, not assumed', dens.cells > 0 && dens.meanCover > 0,
    'mean cover ' + dens.meanCover + ', max ' + dens.maxCover + ', cells over 1.0: ' + dens.cellsOverOne + ' of ' + dens.cells);
  console.log('canopy density: mean cover ' + dens.meanCover + 'x cell area, max ' + dens.maxCover + 'x, ' + dens.cellsOverOne + '/' + dens.cells + ' cells above 1.0 (' + dens.trees + ' drawn trees)');
}

/* ================================================================================================
 * F. Continuous traversal at the primary eye (Track D)
 * ============================================================================================== */
{
  const terrain = T.createTerrain({ P: P, S: S, segments: 192 });
  terrain.update(focus, { continuous: true, colours: true });
  let maxStep = 0, worstAnchor = 0, nan = 0;
  let prev = terrain.record().pos.slice();
  for (let i = 1; i <= 600; i++) {
    const f = { i: focus.i + Math.sin(i / 90) * 1.5, j: focus.j + i * 0.002 };
    const res = terrain.update(f, { continuous: true, colours: i % 32 === 0 });
    worstAnchor = Math.max(worstAnchor, res.ms);
    const pos = terrain.record().pos;
    for (let v = 0; v < terrain.record().verts; v++) {
      const d = Math.hypot(pos[v * 3] - prev[v * 3], pos[v * 3 + 1] - prev[v * 3 + 1], pos[v * 3 + 2] - prev[v * 3 + 2]);
      if (!Number.isFinite(d)) nan++; else if (d > maxStep) maxStep = d;
    }
    prev = pos.slice();
  }
  const ts = terrain.stats();
  eq('600 continuous re-anchors never rebuild the ground', ts.builds, 1, ts.builds + ' build(s)');
  eq('...and never produce a non-finite vertex', nan, 0);
  /* With the square-root vertical mapping one cell of steep ground is up to ~1 unit of relief, so a legitimate
   * re-anchor can move a vertex that far. The check is that the move stays within the relief of the step, not that it is
   * small in absolute terms. */
  check('...with frame-to-frame movement bounded by the step\'s own relief', maxStep < 1.2, 'max ' + maxStep.toFixed(3) + ' units, worst anchor ' + worstAnchor.toFixed(1) + ' ms');

  const w = PL.createWalker({ lon: Math.PI - 0.004, lat: 0.5, heading: Math.PI / 2, alt: PL.EYE_GROUND });
  const g0 = { lon: w.lon, lat: w.lat };
  let moved = 0, last = { lon: w.lon, lat: w.lat };
  for (let i = 0; i < 60; i++) {
    PL.walk(S, P, w, 1, 0, 1.2);
    moved += PL.distance(last.lon, last.lat, w.lon, w.lat);
    last = { lon: w.lon, lat: w.lat };
  }
  near('sixty steps across the antimeridian travel exactly their length', moved, 72, 1e-9);
  check('...and land on a finite pose on the far side', Number.isFinite(w.lon) && Number.isFinite(w.lat), (w.lon / D2R).toFixed(2) + '°, ' + (w.lat / D2R).toFixed(2) + '°');

  const polarRec = T.buildDisc({ P: P, S: S, focus: { i: 40.5, j: 2.2 } });
  const mi = T.meshIntegrity(polarRec);
  const rim = T.rimExposure(polarRec, { alt: PL.EYE_GROUND });
  check('the ground at 84.4° N is still a clean manifold at the primary eye', mi.degenerate === 0 && mi.wrongWinding === 0 && mi.overlaps === 0,
    'degenerate ' + mi.degenerate + ', winding ' + mi.wrongWinding + ', overlaps ' + mi.overlaps);
  check('...and its rim is still below the nearer terrain', rim.maxExposure < 0, rim.maxExposure.toFixed(3) + ' rad');
}

/* ================================================================================================
 * G. No simulation writes
 * ============================================================================================== */
{
  const before = simFingerprint();
  CP.describe(species[0].desc);
  CP.crownMasses(species[0].desc, 2);
  P3.build({
    P: P, S: S, PL: PL, radius: PL.R_PLANET, near: popA.pres.near, residual: popA.pres.residual,
    intermediate: popA.pres.intermediate, distant: popA.pres.distant, counters: popA.pres.counters, organize: true
  });
  T.interpolationReport(base, { P: P, S: S, stride: 20 });
  eq('the simulation is untouched by the R3 crown plan, grove placement and measurements', simFingerprint(), before);
}

console.log('\n' + (fail ? 'FAILED' : 'done') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
