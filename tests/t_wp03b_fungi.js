/* tests/t_wp03b_fungi.js — WP-03b-fix contracts the live path relies on.
 *
 * Node-only, no dependencies. The renderer cannot be imported here (it needs THREE and a DOM), so this file pins the
 * module-level behaviour the integration depends on, with the exact inputs it passes:
 *
 *   A. Provenance is not invented: a descriptor built without recorded growth reports growth as `derived`, so the path
 *      cannot present a presentation number as a biological trait (WP-03b-fix 3).
 *   B. Every kind builds within its own allowance at every LOD, and a fabricated kind is refused rather than defaulted.
 *   C. Grounding uses the footprint it is given: a scaled-up stand-in sinks deeper, because the renderer passes the
 *      built body's extent multiplied by the transform it will apply (WP-03b-fix 4).
 *   D. Refusals are values: water and over-steep ground come back invalid with a reason, mats are the only bodies that
 *      tilt, and a non-finite height still yields finite numbers instead of NaN reaching the scene.
 *   E. The meadow budget names both excesses rather than silently clamping.
 *
 * Run: node tests/t_wp03b_fungi.js
 */

import assert from 'node:assert/strict';

import { KINDS, buildAt, budgetFor, fromRecord, ground, budget, MAX_SLOPE } from '../spike2/procedural/fungi.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); }
  catch (err) { failed += 1; console.log('FAIL ' + name + '\n     ' + (err && err.message)); }
}

check('a descriptor built without recorded growth reports growth as derived', () => {
  const d = fromRecord({ seed: 'sp-1' });
  assert.equal(d.traits.growth.source, 'derived');
  assert.equal(d.traits.kind.source, 'derived');
  /* The renderer must not pass a growth number it invented; this is the check that keeps it honest. */
  const recorded = fromRecord({ seed: 'sp-1', growth: 0.4 });
  assert.equal(recorded.traits.growth.source, 'record');
  assert.equal(recorded.traits.growth.value, 0.4);
});

check('every kind builds within its own allowance at every LOD', () => {
  for (const kind of KINDS) {
    for (const lod of [0, 1, 2]) {
      const d = fromRecord({ seed: 'sp-' + kind, kind });
      const body = buildAt(d, lod);
      assert.ok(body.triangles > 0, `${kind} lod ${lod} emitted nothing`);
      assert.ok(body.triangles <= budgetFor(d, lod).triangles, `${kind} lod ${lod}: ${body.triangles}`);
    }
  }
});

check('a fabricated kind is refused instead of silently defaulted', () => {
  assert.throws(() => buildAt({ kind: 'mushroom-that-does-not-exist', seed: 'x' }, 0), /unknown fungal kind/);
});

check('grounding sink scales with the footprint it is given', () => {
  const d = fromRecord({ seed: 'sp-2', kind: 'cap' });
  const small = ground(Object.assign({}, d, { standIn: { width: 1, height: 1 } }), { height: 5, slope: 0.1 });
  const large = ground(Object.assign({}, d, { standIn: { width: 6, height: 1 } }), { height: 5, slope: 0.1 });
  assert.ok(small.valid && large.valid);
  assert.ok(large.sink > small.sink, `sink did not grow: ${small.sink} then ${large.sink}`);
  assert.ok(large.base < small.base, 'the larger body must sit lower');
});

check('water and over-steep ground are refusals, not throws', () => {
  const d = fromRecord({ seed: 'sp-3', kind: 'cap' });
  const wet = ground(d, { height: 1, slope: 0, water: true });
  assert.equal(wet.valid, false);
  assert.equal(wet.reason, 'submerged');
  const steep = ground(d, { height: 1, slope: MAX_SLOPE + 0.1 });
  assert.equal(steep.valid, false);
  assert.equal(steep.reason, 'too-steep');
  const edge = ground(d, { height: 1, slope: MAX_SLOPE });
  assert.equal(edge.valid, true, 'the documented limit itself must be allowed');
});

check('mats tilt and upright bodies do not', () => {
  const mat = fromRecord({ seed: 'sp-4', kind: 'mat' });
  const cap = fromRecord({ seed: 'sp-5', kind: 'cap' });
  const sample = { height: 1, slope: 0.4, gradient: [1, 0] };
  const m = ground(mat, sample), c = ground(cap, sample);
  assert.equal(m.upright, false);
  assert.ok(Math.abs(m.tilt[0]) > 0, 'a mat should follow the slope');
  assert.equal(c.upright, true);
  assert.deepEqual(c.tilt, [0, 0]);
});

check('a non-finite height yields finite numbers rather than NaN', () => {
  const d = fromRecord({ seed: 'sp-6', kind: 'puffball' });
  const g = ground(d, { height: NaN, slope: NaN });
  for (const v of [g.base, g.sink, g.footprint, g.tilt[0], g.tilt[1]]) assert.ok(Number.isFinite(v), `non-finite ${v}`);
});

check('the meadow budget names both excesses instead of clamping', () => {
  const bodies = Array.from({ length: 5 }, () => ({ triangles: 400 }));
  assert.throws(() => budget(bodies, { instances: 3, triangles: 100 }), /2 instances and 1900 triangles/);
  assert.equal(budget(bodies, { instances: 5, triangles: 2000 }).ok, true);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
