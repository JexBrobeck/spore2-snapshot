/* spike2/ownership-report.js — VISUAL-008 M6 Spike 2.5, Tracks B/C/D benchmark entry point.
 *
 * Reproducible from the command line: `node spike2/ownership-report.js` writes bench-ownership.json and
 * bench-representative.json next to this file. Pure Node; safe to run on any hardware for independent comparison.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ST = require('./stream.js');
const RP = require('./representative.js');
const PL = require('./planet.js');
const SIM = require('../sim.js');
const S = require('../vis3d-surface-core.js');

const D2R = Math.PI / 180;
const FOREST = { lon: -23.17 * D2R, lat: 31.38 * D2R };

function stream() {
  return ST.createStream({
    W: 144, H: 72, seed: 424242, radiusMetres: 2500000,
    bands: [
      { name: 'near', radiusMetres: 150, targetMetres: 40, maxItems: 320 },
      { name: 'mid', radiusMetres: 1500, targetMetres: 300, maxItems: 900 },
      { name: 'far', radiusMetres: 60000, targetMetres: 4000, maxItems: 700 }
    ],
    rebaseMetres: 150, maxResident: 800,
    inverse: (a, b, c, d) => { const r = PL.inverse(a, b, c, d); return { distance: r.dist * (2500000 / PL.R_PLANET) }; }
  });
}

const s = stream();
const plan = s.plan(FOREST.lon, FOREST.lat);
const t0 = process.hrtime.bigint();
const resolved = s.resolve(plan.items);
const t1 = process.hrtime.bigint();
const dup = s.duplicateProbe(resolved.drawn, 1200);
const dupRaw = s.duplicateProbe(plan.items.map(it => Object.assign({}, it, { holes: [] })), 1200);
const budgeted = s.planBudgeted(FOREST.lon, FOREST.lat, 100);
const bandStats = {};
for (const b of s.bands) {
  const its = plan.items.filter(x => x.band === b.name);
  bandStats[b.name] = {
    radiusMetres: b.radiusMetres, targetMetres: b.targetMetres,
    resident: its.length, level: its.length ? its[0].level : null,
    subcellMetres: its.length ? s.cellArcMetres / Math.pow(2, its[0].level) : null
  };
}
const coverage = {};
for (const [name, lon, lat] of [['equator', 0.3, 0], ['mid', FOREST.lon, FOREST.lat],
  ['high', 0.4, 85 * D2R], ['antimeridian', Math.PI - 0.001, 0]]) {
  const p2 = s.plan(lon, lat);
  const r2 = s.resolve(p2.items);
  coverage[name] = s.coverageFraction(lon, lat, 'near', r2.drawn, 44);
}

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
P.runYears(1); P.seedAll(); P.runYears(3);
const W = P.W, H = P.H;
let k = 0, best = 0;
for (let c = 0; c < W * H; c++) {
  if (P.elev[c] < 300) continue;
  let cover = 0;
  for (const sp of P.species || []) if (sp.cover) cover += sp.cover[c] || 0;
  if (cover > best) { best = cover; k = c; }
}
const strategies = {};
for (const st of RP.STRATEGIES) {
  const r = RP.planCell({ S, P, seed: 424242, i: k % W, j: (k / W) | 0, recorded: 121, strategy: st, cap: 240,
    planetRadiusMetres: 2500000 });
  strategies[st] = {
    target: r.target, materialized: r.materialized, suppressedByCap: r.suppressedByCap,
    representedRecorded: r.representedRecorded, representativeOnly: r.representativeOnly,
    unrepresented: r.unrepresented, duplicateOwnership: r.duplicateOwnership,
    speciesCounts: r.speciesCounts, speciesShares: r.speciesShares, areaM2: r.areaM2
  };
}

const out = {
  generated: new Date().toISOString(),
  radiusMetres: 2500000,
  fixture: { lon: FOREST.lon, lat: FOREST.lat },
  plan: { items: plan.items.length, total: plan.total, resident: plan.resident, bands: bandStats },
  ownership: {
    resolveMicroseconds: Number(t1 - t0) / 1000,
    stats: resolved.stats,
    duplicatesAfterReplacement: dup,
    duplicatesWithoutReplacement: dupRaw,
    coverageFractionAt95PercentRadius: coverage
  },
  budget: { cap: 100, kept: budgeted.items.length, budget: budgeted.budget },
  note: 'Coverage is measured by point-in-item containment on a 44x44 local grid, independent of leaf keys.'
};
fs.writeFileSync(path.join(__dirname, 'bench-ownership.json'), JSON.stringify(out, null, 2) + '\n');

fs.writeFileSync(path.join(__dirname, 'bench-representative.json'), JSON.stringify({
  generated: out.generated, cell: { i: k % W, j: (k / W) | 0 }, recorded: 121, cap: 240,
  areaM2: strategies.recorded.areaM2,
  strategies: strategies,
  note: 'Representative instances are presentation geometry. Recorded abundance is unchanged; representativeOnly counts instances that stand for density, not for recorded individuals.'
}, null, 2) + '\n');
console.log('wrote bench-ownership.json and bench-representative.json');
console.log('drawn', resolved.stats.drawn, 'replaced', resolved.stats.replaced, 'dup', dup.duplicated + '/' + dup.samples,
  'coverage', Object.entries(coverage).map(([n, c]) => n + ' ' + (100 * c.fraction).toFixed(1) + '%').join(', '));
console.log('strategies', Object.entries(strategies).map(([n, v]) => n + ': target ' + v.target + ' materialized ' + v.materialized).join(' | '));
