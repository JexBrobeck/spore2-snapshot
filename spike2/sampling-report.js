/* spike2/sampling-report.js — measures the three terrain sampling conventions and writes spike2/bench-sampling.json.
 *
 *   node spike2/sampling-report.js
 *
 * Records, in recorded metres (the authoritative unit):
 *   - signed and absolute centre error, by terrain type;
 *   - land/sea classification disagreement among coastal cells;
 *   - the largest jump across a cell boundary (continuity vs mesa);
 * and the same numbers converted to scene units at the declared presentation scale, so the +1.57 u Revision 3
 * reported can be compared directly.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require(path.join(__dirname, '..', 'vis3d-surface-core.js'));
const SIM = require(path.join(__dirname, '..', 'sim.js'));
const SP = require('./sampling.js');
const SC = require('./scale.js');

const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
const uPerM = SC.PRESENTATION.terrainUnits / (SC.AUTHORITATIVE.elevationMax - SC.AUTHORITATIVE.elevationMin);

const out = {
  generated: new Date().toISOString(),
  seed: 424242,
  note: 'Sampling conventions measured at cell centres and across a cell boundary, seed 424242.',
  scale: {
    metresPerUnit: SC.PRESENTATION.metresPerUnit,
    terrainUnits: SC.PRESENTATION.terrainUnits,
    sceneUnitsPerMetreOfRelief: uPerM,
    cellWidthMetresEquator: SC.cellWidthMetres(0)
  },
  conventions: {}
};

for (const c of SP.CONVENTIONS) {
  const err = SP.errorReport(S, p, c);
  const cls = SP.classificationReport(S, p, c);
  const con = SP.continuityReport(S, p, c, 400);
  out.conventions[c] = {
    centreErrorMetres: err,
    centreErrorUnits: {
      absP50: err.all.p50 * uPerM,
      absMax: err.all.max * uPerM,
      signedMin: err.signed.min * uPerM,
      signedMax: err.signed.max * uPerM
    },
    classification: cls,
    continuity: con
  };
}

out.contract = SP.contract();
fs.writeFileSync(path.join(__dirname, 'bench-sampling.json'), JSON.stringify(out, null, 2) + '\n');

/* A compact table for the terminal and for the report. */
const fmt = (x, d) => (x === null || x === undefined ? 'n/a' : x.toFixed(d === undefined ? 1 : d));
console.log('convention            |  |err| p50 |  |err| p95 |  |err| max |  signed min..max | coastal disagree | max jump');
for (const c of SP.CONVENTIONS) {
  const r = out.conventions[c];
  const e = r.centreErrorMetres, s = r.centreErrorMetres.signed;
  console.log([
    c.padEnd(20),
    fmt(e.all.p50).padStart(9),
    fmt(e.all.p95).padStart(11),
    fmt(e.all.max).padStart(11),
    (fmt(s.min) + ' .. ' + fmt(s.max)).padStart(17),
    (r.classification.disagree + '/' + r.classification.coastal).padStart(16),
    fmt(r.continuity.maxJumpMetres).padStart(9)
  ].join(' | '));
}
console.log('\nwrote spike2/bench-sampling.json');
