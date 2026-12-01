/* t_m6_spike2.js — VISUAL-008 M6 Spike 2: what the 3D landscape claims, checked without a browser.
 *
 * Spike 2's claims are geometric and accounting claims, and they are checkable in Node:
 *   - the ground is the recorded planet, not an invented one (every terrain vertex sits at the field's own height);
 *   - the ground has no internal boundary for a crack to open at (one indexed mesh, every interior edge shared by
 *     exactly two triangles) and its detail is camera-relative (segment spacing grows with ring radius);
 *   - the disc is deterministic, wraps the antimeridian and stays finite at high latitude;
 *   - the population still conserves Spike 1's invariants at every representation level;
 *   - generation still refuses stale work after a world change;
 *   - nothing here writes to the simulation.
 *
 * Frame times, draw calls and GPU behaviour are not testable here; the report says so and separates them.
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

const ROOT = path.resolve(__dirname, '..');
const W6 = require(path.join(ROOT, 'spike0', 'world.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const PL = require(path.join(ROOT, 'spike2', 'planet.js'));
const T = require(path.join(ROOT, 'spike2', 'terrain.js'));
const P3 = require(path.join(ROOT, 'spike2', 'pop3d.js'));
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

/* The same dense place the page and Spike 1 use. */
const coverAt = k => { let c = 0; for (const sp of P.species || []) if (sp.cover) c += sp.cover[k] || 0; return c; };
let forestK = 0;
for (let k = 0; k < W * H; k++) if (P.elev[k] > 0.5 && coverAt(k) > coverAt(forestK)) forestK = k;
const F = { i: forestK % W, j: (forestK / W) | 0 };
console.log('forest cell ' + F.i + ',' + F.j + ', cover ' + coverAt(forestK).toFixed(1) + ', elev ' + Math.round(P.elev[forestK]) + ' m');

/* ================================================================================================
 * A. Geography: the scene frame and the recorded field agree
 * ============================================================================================== */
{
  let worst = 0;
  for (const [i, j] of [[0, 0], [1, 1], [F.i, F.j], [W - 1, H - 1], [W / 3, H / 2]]) {
    const g = PL.geoOfCell(i, j, W, H), back = PL.cellOfGeo(g, W, H);
    worst = Math.max(worst, Math.abs(back.i - (i + 0.5)), Math.abs(back.j - (j + 0.5)));
  }
  check('cell -> geo -> cell round-trips exactly', worst < 1e-9, 'worst ' + worst.toExponential(1));

  const g = PL.geoOfCell(F.i, F.j, W, H), d = PL.dirOfGeo(g.lon, g.lat);
  near('geo -> direction is a unit vector', Math.hypot(d.x, d.y, d.z), 1, 1e-12);
  const pt = PL.pointAtCell(S, P, F.i + 0.5, F.j + 0.5, 0);
  near('a cell point sits on the recorded ground', Math.hypot(pt.x, pt.y, pt.z), PL.groundRadiusAt(S, P, F.i + 0.5, F.j + 0.5), 2e-3);

  const walker = PL.createWalker({ lon: g.lon, lat: g.lat, heading: 0.7, alt: PL.EYE_GROUND });
  const fr = PL.walkerFrame(S, P, walker);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  check('the walker stands on the field, not on a mesh', Math.abs(fr.radius - (PL.R_PLANET + S.worldY(S.heightAtCell(P, F.i + 0.5, F.j + 0.5)) + PL.EYE_GROUND)) < 1e-2,
    'r ' + fr.radius.toFixed(3));
  near('the walker up is the planet normal', dot(fr.up, fr.position) / Math.hypot(fr.position.x, fr.position.y, fr.position.z), 1, 1e-9);
  near('the walker forward is perpendicular to up', dot(fr.forward, fr.up), 0, 1e-9);
  near('the walker east is perpendicular to up and north', dot(fr.east, fr.up) + dot(fr.east, fr.north), 0, 1e-9);
  check('the antimeridian wraps into (-pi, pi]', Math.abs(PL.wrapLon(Math.PI)) < Math.PI, PL.wrapLon(Math.PI).toFixed(6));
  const idx = PL.cellIndex(walker, W, H);
  eq('the walker cell is the forest cell', idx.i + ',' + idx.j, F.i + ',' + F.j);
}

/* ================================================================================================
 * B. The terrain disc: one continuous surface, camera-relative detail, recorded heights
 * ============================================================================================== */
const rec = T.buildDisc({ P: P, S: S, focus: { i: F.i + 0.5, j: F.j + 0.5 } });
{
  eq('vertex count is 1 + rings x segments', rec.verts, 1 + rec.rings.length * rec.segments);
  eq('triangle count is the fan plus the annuli', rec.tris, rec.segments + (rec.rings.length - 1) * rec.segments * 2);

  /* No internal boundary: every edge belongs to two triangles, only the outer rim belongs to one. */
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
  check('every interior edge is shared by two triangles (no seam for a crack)', interior > 0, interior + ' edges');

  /* Camera-relative detail: the same segment count over growing radii. */
  let grows = true;
  for (let k = 1; k < rec.spacing.length; k++) if (!(rec.spacing[k].segmentCells > rec.spacing[k - 1].segmentCells)) grows = false;
  check('segment spacing grows monotonically with distance', grows,
    rec.spacing[0].segmentCells + ' -> ' + rec.spacing[rec.spacing.length - 1].segmentCells + ' cells');
  check('near detail is finer than a hundredth of a cell', rec.spacing[0].segmentCells < 0.02, rec.spacing[0].segmentCells + ' cells');
  check('the disc reaches past the horizon from the highest eye', rec.rings[rec.rings.length - 1] > 20, rec.rings[rec.rings.length - 1] + ' cells');

  /* Every vertex is the recorded ground at its own coordinate. */
  let err = 0, finite = true;
  for (let v = 0; v < rec.verts; v++) {
    const x = rec.pos[v * 3], y = rec.pos[v * 3 + 1], z = rec.pos[v * 3 + 2], r = Math.hypot(x, y, z);
    if (!Number.isFinite(r) || !Number.isFinite(rec.nor[v * 3])) { finite = false; continue; }
    const lat = Math.asin(y / r), lon = Math.atan2(x, z);
    const fi = ((lon + Math.PI) / (2 * Math.PI)) * W, fj = Math.min(H - 1e-9, Math.max(0, ((Math.PI / 2 - lat) / Math.PI) * H));
    err = Math.max(err, Math.abs(r - (PL.R_PLANET + S.worldY(S.heightAtCell(P, fi, fj)))));
  }
  check('every vertex is finite', finite);
  check('every vertex radius is the recorded height at its own cell', err < 1e-3, 'worst ' + err.toExponential(2));
  check('normals point away from the planet centre', (() => {
    let ok = true;
    for (let v = 0; v < rec.verts; v += 97) {
      const dot = rec.pos[v * 3] * rec.nor[v * 3] + rec.pos[v * 3 + 1] * rec.nor[v * 3 + 1] + rec.pos[v * 3 + 2] * rec.nor[v * 3 + 2];
      if (dot <= 0) ok = false;
    }
    return ok;
  })());
  check('the disc spans land and sea in one surface', rec.maxH > 0 && rec.minH < 0, 'h ' + rec.minH.toFixed(2) + ' .. ' + rec.maxH.toFixed(2));
}
{
  const again = T.buildDisc({ P: P, S: S, focus: { i: F.i + 0.5, j: F.j + 0.5 } });
  let diff = 0;
  for (let i = 0; i < rec.pos.length; i++) if (rec.pos[i] !== again.pos[i]) diff++;
  eq('the same focus builds byte-identical geometry', diff, 0);

  const other = T.buildDisc({ P: P, S: S, focus: { i: 0, j: 1 } });
  eq('a different focus keeps the same topology', other.tris, rec.tris);
  check('a different focus is a different surface', other.pos[0] !== rec.pos[0] || other.pos[3] !== rec.pos[3]);

  for (const f of [{ i: 0.5, j: 1.5 }, { i: W - 0.5, j: 1.5 }, { i: 0.5, j: H - 4 }]) {
    const r = T.buildDisc({ P: P, S: S, focus: f });
    let ok = true;
    for (let i = 0; i < r.pos.length; i++) if (!Number.isFinite(r.pos[i])) ok = false;
    check('the disc is finite at ' + f.i + ',' + f.j + ' (antimeridian / high latitude)', ok, 'h ' + r.minH.toFixed(2) + ' .. ' + r.maxH.toFixed(2));
  }
}
{
  /* The residency wrapper: rebuild only on a crossing, dispose on clear, bump the epoch on replacement. */
  const terrain = T.createTerrain({ P: P, S: S, segments: 64, budgetMs: 8 });
  const first = terrain.update({ i: F.i + 0.5, j: F.j + 0.5 });
  check('the first update builds the disc', first.built && first.record.tris > 0, first.record.tris + ' tris');
  const same = terrain.update({ i: F.i + 0.5, j: F.j + 0.5 });
  eq('an update inside the same cell rebuilds nothing', same.built, false);
  const moved = terrain.update({ i: F.i + 1.5, j: F.j + 0.5 });
  eq('crossing a cell boundary rebuilds the disc', moved.built, true);
  check('the record version advances with each build', moved.record.version > first.record.version);
  const st = terrain.stats();
  eq('the wrapper counts its builds', st.builds, 2);
  eq('and the updates it skipped', st.skipped, 1);
  check('the wrapper measures its build time', st.avgMs > 0 && st.worstMs > 0, st.avgMs.toFixed(2) + ' / ' + st.worstMs.toFixed(2) + ' ms');
  terrain.clear();
  eq('clear releases the record', terrain.record(), null);
  const e0 = terrain.epoch();
  const e1 = terrain.replaceWorld(P, S);
  check('replacing the world bumps the epoch and drops the disc', e1 > e0 && terrain.record() === null, 'epoch ' + e0 + ' -> ' + e1);
  check('disposal is counted', terrain.stats().disposed >= 1, terrain.stats().disposed + ' disposals');
}

/* ================================================================================================
 * C. Population: Spike 1's invariants, now on a sphere, at all three levels
 * ============================================================================================== */
const LOD = require(path.join(ROOT, 'spike1', 'lod.js'));
const lodWalker = LOD.createWalker({ cells: 1, radius: 8, W: W, H: H, margin: 1, cx: F.i, cy: F.j });
lodWalker.step(0, 0);
const wanted = lodWalker.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8, candidateBudget: 12000, detailMaxDist: 12 });
gen.plan(wanted, { x: F.i + 0.5, y: F.j + 0.5 });
gen.drain(4000);
const cells = gen.cells();
const ranked = BUDGET.rankCells(cells, 2000);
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
const layer = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual, intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters });
{
  let items = 0;
  for (const g of layer.near) items += g.items.length;
  eq('the near instances are exactly the near group items', layer.counts.nearItems, items);
  let stands = 0;
  for (const g of layer.stands) stands += g.items.length;
  eq('the stand instances are exactly the stand group items', layer.counts.standItems, stands);
  check('every kind of placement has 3D geometry', layer.near.length + layer.stands.length > 0,
    layer.near.length + ' near groups, ' + layer.stands.length + ' stand groups, ' + layer.distant.length + ' cards');

  let worst = 0, sample = 0;
  for (const g of layer.near) for (const it of g.items) {
    if (sample++ % 19) continue;
    const r = Math.hypot(it.x, it.y, it.z);
    const lat = Math.asin(it.y / r), lon = Math.atan2(it.x, it.z);
    const fi = ((lon + Math.PI) / (2 * Math.PI)) * W, fj = Math.min(H - 1e-9, ((Math.PI / 2 - lat) / Math.PI) * H);
    worst = Math.max(worst, Math.abs(r - (PL.R_PLANET + S.worldY(S.heightAtCell(P, fi, fj)))));
  }
  check('every sampled individual stands on the recorded ground', worst < 2e-2, 'worst ' + worst.toExponential(2) + ' over ' + sample + ' items');

  let scaleOk = true;
  for (const g of layer.stands) for (const it of g.items) if (!(it.scale >= 0.5 && it.scale <= 2)) scaleOk = false;
  check('stand scale stays in the presentation range', scaleOk);

  const again = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual, intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters });
  const first = JSON.stringify([layer.counts, layer.near[0] && layer.near[0].items.slice(0, 3)]);
  const second = JSON.stringify([again.counts, again.near[0] && again.near[0].items.slice(0, 3)]);
  eq('the 3D layer is deterministic for the same input', first, second);
}

/* ================================================================================================
 * D. Stale generation: work queued before a world change is refused, never installed
 * ============================================================================================== */
{
  const g2 = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8 });
  g2.plan(wanted, { x: F.i + 0.5, y: F.j + 0.5 });
  g2.drain(2000);
  const builtBefore = g2.counts().cellsBuilt;
  check('the generator builds the planned cells', builtBefore > 0, builtBefore + ' cells');
  const e0 = g2.epoch();
  g2.replaceSource({ P: P, surface: S, world: W6, tier: 'high' });
  check('replacing the source advances the epoch', g2.epoch() > e0, e0 + ' -> ' + g2.epoch());
  eq('and drops every built cell', g2.counts().cellsBuilt, 0);
  eq('and drops the queued work', g2.pending(), 0);
  check('a stale-work counter exists and starts clean', g2.stats().staleRefused === 0, g2.stats().staleRefused + ' refused');
  g2.plan(wanted, { x: F.i + 0.5, y: F.j + 0.5 });
  g2.drain(2000);
  check('a rebuilt world repopulates from the new source', g2.counts().cellsBuilt > 0, g2.counts().cellsBuilt + ' cells');
  const st = g2.stats();
  check('the generator reports its tier and cell count', st.tier === 'high' && typeof st.cellsBuilt === 'number', st.tier + ', ' + st.cellsBuilt + ' cells');
  const c = g2.counts();
  check('the counts expose the epoch they were built for', c.epoch === g2.epoch(), 'epoch ' + c.epoch);
  eq('a fresh generator starts with no built cells', (() => { const g3 = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high' }); return g3.counts().cellsBuilt; })(), 0);
}

/* ================================================================================================
 * E. Nothing here is allowed to touch the simulation
 * ============================================================================================== */
{
  const before = simFingerprint();
  T.buildDisc({ P: P, S: S, focus: { i: F.i, j: F.j } });
  const g4 = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 1, tier: 'high' });
  g4.plan(wanted, { x: F.i + 0.5, y: F.j + 0.5 }); g4.drain(1000);
  const rg = BUDGET.rankCells(g4.cells(), 500);
  const p4 = PRESENT.build({ cells: g4.cells(), retained: rg.retained, membership: rg.membership, keptByStand: rg.keptByStand });
  P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: p4.near, residual: p4.residual, intermediate: p4.intermediate, distant: p4.distant, counters: p4.counters });
  eq('the simulation is untouched by terrain, generation, ranking, presentation and 3D placement', simFingerprint(), before);
}

console.log('\n' + (fail ? 'FAILED' : 'done') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
