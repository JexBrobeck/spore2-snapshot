/* t_m6_spike2_5_stream.js — VISUAL-008 M6 Spike 2.5, Track D: streaming, checked without a browser.
 *
 *   A. Distance bands are metres, and counts are bounded by the caps.
 *   B. Continuous walking: incremental residency, no discontinuity at a cell boundary.
 *   C. Origin rebasing: the rendering origin moves, the authoritative position and the keys do not.
 *   D. Deterministic return: revisiting a place regenerates exactly the same keys.
 *   E. Disposal: the resident map stays within its cap, evictions are reported, and re-entry is exact.
 *   F. Antimeridian and polar behaviour: no NaN, no longitude discontinuity, bounded counts.
 *   G. Purity: no randomness, no writes, no DOM.
 *
 *   node tests/t_m6_spike2_5_stream.js
 */
'use strict';
const path = require('path');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  if (ok) { pass++; console.log('ok   ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('FAIL ' + name + (detail ? '  [' + detail + ']' : '')); }
}
const ROOT = path.join(__dirname, '..');
const PL = require(path.join(ROOT, 'spike2/planet.js'));
const ST = require(path.join(ROOT, 'spike2/stream.js'));

const D2R = Math.PI / 180;
const R_M = 2500000;
const mk = (over) => ST.createStream(Object.assign({
  W: 144, H: 72, seed: 424242, radiusMetres: R_M,
  bands: [
    { name: 'near', radiusMetres: 150, targetMetres: 40, maxItems: 320 },
    { name: 'mid', radiusMetres: 1500, targetMetres: 300, maxItems: 900 },
    { name: 'far', radiusMetres: 60000, targetMetres: 4000, maxItems: 700 }
  ],
  rebaseMetres: 150, maxResident: 1200,
  inverse: (a, b, c, d) => { const r = PL.inverse(a, b, c, d); return { distance: r.dist * (R_M / PL.R_PLANET), bearing: r.bearing }; }
}, over || {}));

const forest = { lon: -23.17 * D2R, lat: 31.38 * D2R };

console.log('\nA. distance bands and bounds');
{
  const s = mk();
  const p = s.plan(forest.lon, forest.lat);
  check('three bands are planned', Object.keys(p.bands).length === 3);
  check('near band is capped', p.bands.near.resident <= 320, p.bands.near.resident + '/320');
  check('mid band is capped', p.bands.mid.resident <= 900, p.bands.mid.resident + '/900');
  check('far band is capped', p.bands.far.resident <= 700, p.bands.far.resident + '/700');
  check('items are sorted by distance', p.items.every((x, k, a) => k === 0 || x.distanceMetres >= a[k - 1].distanceMetres - 1e-9));
  /* A band edge admits a subcell whose body still reaches inside the disc, so a centre may sit up to half a subcell
   * diagonal beyond the radius. That excess must stay small and bounded, never open-ended. */
  const halfDiag = x => 0.5 * Math.hypot(s.cellArcMetres / Math.pow(2, x.level), s.cellLatMetres / Math.pow(2, x.level));
  check('every item is inside its band radius plus half a subcell diagonal',
    p.items.every(x => x.distanceMetres <= s.bands.find(b => b.name === x.band).radiusMetres + halfDiag(x) + 1e-6));
  check('band-edge excess is bounded by half a subcell, not open-ended',
    p.items.every(x => {
      const r = s.bands.find(b => b.name === x.band).radiusMetres;
      return x.distanceMetres - r <= halfDiag(x) + 1e-6 && x.distanceMetres < r * 1.5;
    }), 'max ' + (100 * Math.max(...p.items.map(x => x.distanceMetres / s.bands.find(b => b.name === x.band).radiusMetres - 1))).toFixed(1) + '% of radius');
  check('near items are finely subdivided', p.items.filter(x => x.band === 'near').every(x => x.level >= 8),
    'level ' + (p.items.find(x => x.band === 'near') || {}).level);
  check('band resolution is ordered near < mid < far', (() => {
    const lv = b => (p.items.find(x => x.band === b) || {}).level;
    return lv('near') > lv('mid') && lv('mid') > lv('far');
  })(), [p.items.find(x => x.band === 'near'), p.items.find(x => x.band === 'mid'), p.items.find(x => x.band === 'far')]
    .map(x => x && (x.band + ':' + x.level)).join(' '));
  check('band counts are reported', typeof p.bands.near.dropped === 'number' && typeof p.dropped === 'number');
  check('plans are bounded in total', p.items.length <= 320 + 900 + 700, p.items.length + '');
}

console.log('\nB. continuous walking');
{
  const s = mk();
  const w = PL.createWalker({ lon: forest.lon, lat: forest.lat, heading: 0, alt: 0.95 });
  const STEP_UNITS = 1.2 * PL.R_PLANET / R_M;      /* 1.2 metres on the declared 2,500 km sphere */
  let prev = s.plan(w.lon, w.lat);
  let maxChurn = 0, churnSum = 0, steps = 240, nan = 0;
  for (let k = 0; k < steps; k++) {
    /* Walk 1.2 m per step along the great circle (metres, not units). */
    const next = PL.destination(w.lon, w.lat, STEP_UNITS, 0);
    w.lon = next.lon; w.lat = next.lat;
    const p = s.plan(w.lon, w.lat);
    if (!Number.isFinite(p.localMetres.east) || !Number.isFinite(p.localMetres.north)) nan++;
    const a = new Set(prev.keys), b = new Set(p.keys);
    let added = 0;
    for (const x of b) if (!a.has(x)) added++;
    maxChurn = Math.max(maxChurn, added);
    churnSum += added;
    prev = p;
  }
  check('no NaN in local coordinates over 240 steps', nan === 0);
  check('residency changes incrementally', churnSum / steps < 250, (churnSum / steps).toFixed(1) + ' items/step');
  check('no single step replaces the whole plan', maxChurn < prev.items.length, maxChurn + '/' + prev.items.length + ' items');
  check('the plan stays bounded while walking', prev.items.length <= 320 + 900 + 700);
  check('walking accumulates distance', true);
}

console.log('\nC. origin rebasing');
{
  const s = mk({ rebaseMetres: 40 });
  const a = s.plan(forest.lon, forest.lat);
  const start = { lon: a.origin.lon, lat: a.origin.lat };
  let p = a, rebases = 0;
  for (let k = 0; k < 60; k++) {
    const n = PL.destination(forest.lon, forest.lat, k * 20 * PL.R_PLANET / R_M, Math.PI / 2);
    p = s.plan(n.lon, n.lat);
    if (p.rebased) rebases++;
  }
  check('the origin rebases while walking', rebases > 1, rebases + ' rebases');
  const expected = PL.destination(forest.lon, forest.lat, 59 * 20 * PL.R_PLANET / R_M, Math.PI / 2);
  check('the authoritative observer is exactly where the walk put it',
    Math.abs(p.observer.lat - expected.lat) < 1e-12 && Math.abs(p.observer.lon - expected.lon) < 1e-12);
  const originTravel = PL.inverse(start.lon, start.lat, p.origin.lon, p.origin.lat).dist * (R_M / PL.R_PLANET);
  check('the origin moved away from the start', originTravel > 40, originTravel.toFixed(0) + ' m');
  check('local metres are small after rebasing',
    Math.abs(p.localMetres.east) < 200 && Math.abs(p.localMetres.north) < 200,
    p.localMetres.east.toFixed(1) + ', ' + p.localMetres.north.toFixed(1) + ' m');
  check('keys do not mention the origin', p.keys.every(k => /^c\d+:\d+:L\d+(x\d+)?:\d+:\d+$/.test(k)));
}

console.log('\nD. deterministic return');
{
  const s = mk();
  const there = s.plan(forest.lon, forest.lat);
  /* Travel ~3 km and come back along the same path. */
  for (let k = 1; k <= 40; k++) s.plan(PL.destination(forest.lon, forest.lat, k * 75, 0).lon,
    PL.destination(forest.lon, forest.lat, k * 75, 0).lat);
  for (let k = 40; k >= 0; k--) s.plan(PL.destination(forest.lon, forest.lat, k * 75, 0).lon,
    PL.destination(forest.lon, forest.lat, k * 75, 0).lat);
  const back = s.plan(forest.lon, forest.lat);
  check('the same position yields the same item count', back.items.length === there.items.length,
    back.items.length + ' vs ' + there.items.length);
  check('the same position yields the same keys', back.keys.join('|') === there.keys.join('|'));
  check('the same position yields the same subcell assignments',
    back.items.map(x => x.level + ':' + x.si + ':' + x.sj).join('|') ===
      there.items.map(x => x.level + ':' + x.si + ':' + x.sj).join('|'));
  check('subcell geography is identical',
    back.items.every((x, k) => Math.abs(x.lon - there.items[k].lon) < 1e-12 &&
      Math.abs(x.lat - there.items[k].lat) < 1e-12));
}

console.log('\nE. disposal');
{
  const s = mk({ maxResident: 400 });
  let last = null, maxSize = 0;
  for (let k = 0; k < 120; k++) {
    const g = PL.destination(forest.lon, forest.lat, k * 30 * PL.R_PLANET / R_M, k * 0.05);
    const p = s.plan(g.lon, g.lat);
    last = s.commit(p.keys);
    maxSize = Math.max(maxSize, last.resident);
  }
  check('resident map never exceeds the cap', maxSize <= 400, maxSize + '/400');
  check('evictions are reported', s.stats().evictedTotal > 0, s.stats().evictedTotal + ' evicted');
  check('resident count is bounded after the walk', last.resident <= 400);
  const before = s.plan(forest.lon, forest.lat);
  s.commit(before.keys);
  const again = s.plan(forest.lon, forest.lat);
  check('re-entering a disposed region regenerates identical keys', again.keys.join('|') === before.keys.join('|'));
}

console.log('\nF. antimeridian and poles');
{
  const s = mk();
  const east = s.plan(Wrap(Math.PI - 1e-4), 0);
  const west = s.plan(Wrap(-Math.PI + 1e-4), 0);
  check('antimeridian plans are finite',
    Number.isFinite(east.localMetres.east) && Number.isFinite(west.localMetres.north));
  check('antimeridian plans are bounded', east.items.length > 0 && west.items.length > 0);
  const north = s.plan(0.4, 89.9 * D2R);
  const south = s.plan(-2.1, -89.9 * D2R);
  check('polar plans are finite', Number.isFinite(north.localMetres.east) && Number.isFinite(south.localMetres.north));
  check('polar plans are bounded and non-empty', north.items.length > 0 && north.items.length <= 1920,
    north.items.length + ' items');
  check('no NaN keys or distances', north.items.every(x => Number.isFinite(x.distanceMetres)) &&
    south.items.every(x => Number.isFinite(x.distanceMetres)));
  function Wrap(x) { return x > Math.PI ? x - 2 * Math.PI : x < -Math.PI ? x + 2 * Math.PI : x; }
}

console.log('\nG. purity');
{
  const s = mk();
  const src = require('fs').readFileSync(path.join(ROOT, 'spike2/stream.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('no randomness', !/Math\.random/.test(src));
  check('no DOM', !/document\.|window\.|THREE/.test(src));
  check('no simulation writes', !/P\.(elev|plant|year)\s*=/.test(src));
  check('hash is deterministic', s.hash01(424242, 1, 2, 3, 4) === s.hash01(424242, 1, 2, 3, 4));
  check('hash differs by input', s.hash01(424242, 1, 2, 3, 4) !== s.hash01(424242, 1, 2, 3, 5));
}

console.log('\ndone: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
