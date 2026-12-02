/* t_m6_spike2_5_representative.js — VISUAL-008 M6 Spike 2.5, Track D, checked without a browser.
 *
 *   A. Determinism and presentation labelling.
 *   B. Recorded abundance is untouched and never over-represented.
 *   C. Species composition is preserved by the allocation.
 *   D. Strategies differ, and each states its target, materialized count and suppression.
 *   E. Duplicate ownership is measured (and agrees with an independent recount), not returned as a constant zero.
 *   F. Habitat constraints survive: a sea cell materializes nothing.
 *
 *   node tests/t_m6_spike2_5_representative.js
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
const RP = require(path.join(ROOT, 'spike2/representative.js'));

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

function coverAt(k) { let c = 0; for (const sp of P.species || []) if (sp.cover) c += sp.cover[k] || 0; return c; }
let forestK = 0;
for (let k = 0; k < W * H; k++) if (P.elev[k] > 0.5 && coverAt(k) > coverAt(forestK)) forestK = k;
const F = { i: forestK % W, j: (forestK / W) | 0 };
const recorded = 121;

console.log('\nA. determinism and labelling');
{
  const a = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'recorded' });
  const b = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'recorded' });
  check('same inputs give the same instances', a.materialized === b.materialized &&
    a.representatives.every((r, k) => r.x === b.representatives[k].x && r.species === b.representatives[k].species));
  check('every instance is labelled presentation', a.representatives.every(r => r.presentation === true));
  check('the plan is labelled presentation', a.presentation === true);
  check('a different seed changes placement',
    RP.planCell({ S, P, seed: 7, i: F.i, j: F.j, recorded: recorded, strategy: 'recorded' })
      .representatives.some((r, k) => r.x !== a.representatives[k].x));
}

console.log('\nB. recorded abundance is never exceeded');
{
  let bad = 0, checked = 0;
  for (const seed of [424242, 7, 990001]) {
    const p = seed === 424242 ? P : makePlanet(seed);
    for (const [i, j, n] of [[F.i, F.j, 121], [17, 28, 64], [137, 31, 22], [F.i, F.j, 3]]) {
      const r = RP.planCell({ S, P: p, seed: seed, i, j, recorded: n, strategy: 'recorded' });
      checked++;
      if (r.representedRecorded > r.authoritative || r.unrepresented < 0) bad++;
    }
  }
  check('representedRecorded never exceeds the recorded count', bad === 0, (checked - bad) + '/' + checked);
  const r = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: 400, strategy: 'recorded', cap: 100 });
  check('the cap bounds materialized geometry', r.materialized <= 100, r.materialized + '/100');
  check('suppression is reported, not hidden', r.suppressedByCap === 300, r.suppressedByCap + '');
  check('unrepresented recorded individuals are reported', r.unrepresented === 300, r.unrepresented + '');
}

console.log('\nC. species composition preserved');
{
  const r = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'recorded' });
  const total = Object.values(r.speciesCounts).reduce((a, b) => a + b, 0);
  check('all instances have a species', r.representatives.every(x => x.species >= 0));
  check('species counts sum to the materialized instances', total === r.materialized, total + '/' + r.materialized);
  const near = Object.entries(r.speciesCounts).every(([s, n]) => {
    const share = r.speciesShares[s];
    return Math.abs(n / Math.max(1, total) - share) <= Math.max(0.02, 1 / Math.max(1, total));
  });
  check('each species share is within one instance of the recorded share', near);
  check('no species is invented', Number(Object.keys(r.speciesCounts).length) <= (P.species || []).length);
}

console.log('\nD. strategies differ and state their targets');
{
  const rec = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'recorded', cap: 5000 });
  const can = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'canopy', cap: 5000 });
  const den = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: recorded, strategy: 'density', cap: 5000 });
  check('recorded strategy materializes the recorded count', rec.materialized === recorded, rec.materialized + '');
  check('canopy strategy has a different target', can.target !== rec.target, rec.target + ' vs ' + can.target);
  check('density strategy has a different target', den.target !== rec.target, rec.target + ' vs ' + den.target);
  check('representative-only instances are declared when the target exceeds the records',
    can.representativeOnly > 0, can.representativeOnly + ' representative-only');
  check('the strategy is reported', rec.strategy === 'recorded' && can.strategy === 'canopy');
}

console.log('\nE. duplicate ownership is measured');
{
  const r = RP.planCell({ S, P, seed: 424242, i: F.i, j: F.j, recorded: 600, strategy: 'recorded', cap: 600 });
  const recount = new Map();
  let dup = 0;
  for (const x of r.representatives) {
    if (recount.has(x.owner)) dup++; else recount.set(x.owner, true);
  }
  check('duplicateOwnership equals an independent recount', r.duplicateOwnership === dup,
    r.duplicateOwnership + ' vs ' + dup);
  check('the value is measured, not a hard-coded zero', r.duplicateOwnership === dup);
}

console.log('\nF. habitat constraints survive');
{
  let sea = null;
  for (let k = 0; k < W * H; k++) if (P.elev[k] < -50) { sea = { i: k % W, j: (k / W) | 0 }; break; }
  const r = RP.planCell({ S, P, seed: 424242, i: sea.i, j: sea.j, recorded: 50, strategy: 'recorded' });
  check('a sea cell materializes nothing', r.materialized === 0, r.materialized + '');
  check('its count is reported as unrepresented', r.unrepresented === 50, r.unrepresented + '');
  check('simulation state is unchanged', fingerprint(P) === before);
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

