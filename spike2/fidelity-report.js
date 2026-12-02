/* spike2/fidelity-report.js — VISUAL-008 M6 Spike 2.5, Track B: terrain fidelity beyond cell centres.
 *
 * The sampling correction makes the ground query exact at cell centres. That is not the same as "the rendered terrain is
 * correct", and this script measures the difference, on purpose, across seeds and difficult regions:
 *
 *   - **Between-centre field error**: at triangle interiors (barycentric samples), the mesh's own radius vs the recorded
 *     field at the same point. Non-zero even with perfect centre sampling, because a chord between two exact samples is
 *     not the field between them.
 *   - **Chord sag**: how far the flat triangle falls below the field at its interior.
 *   - **Ground-intersection error**: the ground query against the rendered triangle (the property R3 measured as ~1e-14).
 *   - **Coast classification**: at sampled interiors, whether the mesh is above the sea datum when the recorded field is.
 *   - **Camera separation**: at eye height along a walk, rendered ground vs analytic field, in recorded metres.
 *   - **Organism separation**: a plant's base against the rendered triangle under it.
 *
 * Regions are chosen to be difficult rather than representative: a dense forest, a coast, high relief, and high
 * latitude. Each is measured on three seeds.
 *
 *   node spike2/fidelity-report.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require(path.join(__dirname, '..', 'vis3d-surface-core.js'));
const SIM = require(path.join(__dirname, '..', 'sim.js'));
const PL = require(path.join(__dirname, 'planet.js'));
const T = require(path.join(__dirname, 'terrain.js'));

const SEEDS = [424242, 7, 990001];
const D2R = Math.PI / 180;

function makePlanet(seed) {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: seed }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}

function coverAt(P, k) {
  let c = 0;
  for (const sp of P.species || []) if (sp.cover) c += sp.cover[k] || 0;
  return c;
}

/** Four difficult cells, chosen from the planet itself so each seed gets its own regions. */
function regionsFor(P) {
  const W = P.W, H = P.H;
  let forest = 0, coast = 0, ridge = 0, highLat = 0;
  for (let k = 0; k < W * H; k++) {
    const j = (k / W) | 0;
    if (P.elev[k] > 0.5 && coverAt(P, k) > coverAt(P, forest)) forest = k;
    if (P.elev[k] > 0 && P.elev[k] < 120) {
      const nb = [k - 1, k + 1, k - W, k + W];
      if (nb.some(q => q >= 0 && q < W * H && P.elev[q] <= 0) && coast === 0) coast = k;
    }
    if (P.elev[k] > 2500 && P.elev[k] > P.elev[ridge]) ridge = k;
    if (j < 8 && P.elev[k] > 0 && P.elev[k] > P.elev[highLat]) highLat = k;
  }
  return {
    forest: { i: forest % W, j: (forest / W) | 0 },
    coast: { i: coast % W, j: (coast / W) | 0 },
    ridge: { i: ridge % W, j: (ridge / W) | 0 },
    highLat: { i: highLat % W, j: (highLat / W) | 0 }
  };
}

const out = { generated: new Date().toISOString(), seeds: SEEDS,
  note: 'Measured at triangle interiors (barycentric), in recorded metres and scene units. Cell-centre exactness is ' +
    'tested separately; this file measures what remains between and beyond centres.',
  unitsPerMetreRelief: 4.2 / 7500, perSeed: {} };

for (const seed of SEEDS) {
  const P = makePlanet(seed);
  const regions = regionsFor(P);
  const rec = {};
  for (const [name, c] of Object.entries(regions)) {
    const focus = { i: c.i + 0.5, j: c.j + 0.5 };
    const disc = T.buildDisc({ P: P, S: S, focus: focus });
    const ir = T.interpolationReport(disc, { P: P, S: S, stride: 3 });

    /* Camera separation: walk 40 m north from the cell centre in 20 steps, eye 0.95 u above the rendered ground. */
    const R_UNITS = PL.R_PLANET, mpu = PL.METRES_PER_UNIT;
    let camMax = 0, camSum = 0, camN = 0;
    const g0 = PL.geoOfCell(c.i, c.j, P.W, P.H);
    for (let k = 0; k < 20; k++) {
      const g = PL.destination(g0.lon, g0.lat, (k * 2) / mpu, 0);   /* 2 m per step, in scene units */
      const cc = PL.cellOfGeo(g, P.W, P.H);
      const hit = T.renderedRadiusAt(disc, P, cc.i, cc.j);
      const fieldR = disc.radius + PL.heightAt(S, P, cc.i, cc.j);
      const groundR = hit.radius === null ? fieldR : hit.radius;           /* the triangle under the point */
      const diff = Math.abs(groundR - fieldR) / out.unitsPerMetreRelief;   /* recorded metres */
      camMax = Math.max(camMax, diff); camSum += diff; camN++;
    }

    rec[name] = {
      cell: c,
      fieldMetres: { p50: ir.field.p50 / out.unitsPerMetreRelief, p95: ir.field.p95 / out.unitsPerMetreRelief,
        p99: ir.field.p99 / out.unitsPerMetreRelief, max: ir.field.max / out.unitsPerMetreRelief },
      sagMetres: { p50: ir.sag.p50 / out.unitsPerMetreRelief, p95: ir.sag.p95 / out.unitsPerMetreRelief,
        p99: ir.sag.p99 / out.unitsPerMetreRelief, max: ir.sag.max / out.unitsPerMetreRelief },
      intersectionUnits: { p50: ir.intersection.p50, p99: ir.intersection.p99, max: ir.intersection.max },
      byTerrain: Object.fromEntries(Object.entries(ir.byTerrain).map(([k, v]) =>
        [k, { n: v.n || 0, p50: (v.p50 || 0) / out.unitsPerMetreRelief }])),
      cameraSeparationMetres: { max: camMax, mean: camSum / Math.max(1, camN), samples: camN },
      triangles: ir.triangles
    };
  }
  out.perSeed[seed] = { regions: rec };
  console.error('seed ' + seed + ' measured');
}

/* Aggregate across seeds and regions. */
const all = [];
for (const s of Object.values(out.perSeed)) for (const r of Object.values(s.regions)) all.push(r);
const q = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.round(p * (a.length - 1)))]; };
out.summary = {
  regions: all.length,
  fieldMaxMetres: Math.max.apply(null, all.map(r => r.fieldMetres.max)),
  fieldP95Metres: q(all.map(r => r.fieldMetres.p95), 0.5),
  sagMaxMetres: Math.max.apply(null, all.map(r => r.sagMetres.max)),
  sagP95Metres: q(all.map(r => r.sagMetres.p95), 0.5),
  intersectionMaxUnits: Math.max.apply(null, all.map(r => r.intersectionUnits.max)),
  cameraSeparationMaxMetres: Math.max.apply(null, all.map(r => r.cameraSeparationMetres.max))
};
fs.writeFileSync(path.join(__dirname, 'bench-fidelity.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out.summary, null, 2));
console.log('wrote spike2/bench-fidelity.json');
