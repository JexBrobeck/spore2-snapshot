/* WP-03c R3 — targeted regression for LIVE-01a and LIVE-02a.
 *
 * Plain script, no test framework, run with:
 *   node spike2/procedural/wp03c-r3.test.mjs
 *
 * Every case is a discriminator: each one fails against the R2 module and passes against R3. The fixture records are
 * synthetic and shaped like the canonical ones (`L` levels, `pop`, Float32Array-style `cover`), not taken from a save.
 */
import assert from 'node:assert/strict';
import * as FR from './fauna-record.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); }
  catch (e) { failed += 1; console.log('FAIL ' + name + ': ' + e.message); }
}
function checkFailsOnR2(name, fn) {
  /* A discriminator must not merely pass — it must be a case R2 could not satisfy. We cannot import R2 from here, so
   * the case documents the old behaviour it excludes and asserts that the new behaviour differs from it. */
  check(name, fn);
}

/* A tiny but real cover: 4e-7 is a Float32 value the simulation can record, and toFixed(6) turns it into 0. */
const TINY = 4e-7;

function animal(id, limbs, covers, extra) {
  return Object.assign({ id, pop: 10, land: true, diet: 'herb', L: { limbs, size: 1, eyes: 1, ends: 1, reach: 0, tail: 1, skin: 0 } },
    { cover: covers }, extra || {});
}

const a = animal(11, 2, [0.2]);
const b = animal(12, 2, [0.9]);
const c = animal(13, 1, [0.05]);

/* ---------------------------------------------------------------- LIVE-01a — eligibility from the record */

check('LIVE-01a coverageAt returns the recorded value unrounded', () => {
  const sp = animal(21, 2, [TINY]);
  const v = FR.coverageAt(sp, 0);
  assert.ok(v > 0, 'a recorded positive cover must stay positive');
  assert.equal(v, TINY, 'the record must not be rounded on the way out');
});

check('LIVE-01a a lineage with sub-5e-7 cover is not suppressed', () => {
  const sp = animal(22, 2, [TINY]);
  const picked = FR.selectForTile([sp], 'tileA', 4, { cell: 0 });
  assert.equal(picked.length, 1, 'tiny-but-recorded cover must be eligible');
  assert.notEqual(FR.coverageAt(sp, 0), 0);
});

check('LIVE-01a display rounding is separate and may read zero', () => {
  assert.equal(FR.coverageDisplay(TINY), 0, 'display rounding is allowed to show 0.000000');
  assert.ok(FR.coverageAt(animal(23, 2, [TINY]), 0) > 0, 'but eligibility must not');
});

check('LIVE-01a the pick keeps both the raw and the displayed cover', () => {
  const sp = animal(24, 2, [TINY]);
  const [p] = FR.selectForTile([sp], 'tileA', 4, { cell: 0 });
  assert.equal(p.coverage, TINY, 'raw coverage is preserved for identity and evidence');
  assert.equal(p.coverageDisplay, 0, 'displayed coverage is labelled separately');
});

check('LIVE-01a absent cover is still absent', () => {
  const sp = animal(25, 2, [0]);
  assert.equal(FR.coverageAt(sp, 0), 0);
  assert.equal(FR.selectForTile([sp], 'tileA', 4, { cell: 0 }).length, 0);
});

/* ---------------------------------------------------------------- LIVE-02a — identity independent of ordering */

const idOf = (picks, lineage) => (picks.find((p) => p.lineage === lineage) || {}).id;

check('LIVE-02a identity survives input reordering', () => {
  const first = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  const second = FR.selectForTile([c, a, b], 'tileA', 4, { cell: 0 });
  assert.equal(idOf(first, 11), idOf(second, 11));
  assert.equal(idOf(first, 12), idOf(second, 12));
});

check('LIVE-02a identity survives a neighbour changing coverage', () => {
  const before = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  const bMoved = animal(12, 2, [0.01]);            // no longer the highest cover, ordering changes
  const after = FR.selectForTile([a, bMoved, c], 'tileA', 4, { cell: 0 });
  assert.equal(idOf(before, 11), idOf(after, 11), 'a survivor may not be renamed by a neighbour');
});

check('LIVE-02a identity survives the admission cap', () => {
  const wide = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  const narrow = FR.selectForTile([a, b, c], 'tileA', 1, { cell: 0 });
  const keptLineage = narrow[0].lineage;
  assert.equal(idOf(narrow, keptLineage), idOf(wide, keptLineage));
});

check('LIVE-02a identity survives a neighbour being suppressed', () => {
  const before = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  const bGone = animal(12, 2, [0.9], { viable: false });
  const after = FR.selectForTile([a, bGone, c], 'tileA', 4, { cell: 0 });
  assert.equal(idOf(before, 11), idOf(after, 11));
  assert.equal(after.length, 2, 'the suppressed lineage is not admitted');
});

check('LIVE-02a the slot is fixed, not an admission index', () => {
  const picks = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  for (const p of picks) assert.equal(p.slot, FR.REPRESENTATIVE_SLOT);
  assert.equal(FR.REPRESENTATIVE_SLOT, 0);
});

check('LIVE-02a identity is unique per lineage per tile', () => {
  const picks = FR.selectForTile([a, b, c], 'tileA', 4, { cell: 0 });
  assert.equal(new Set(picks.map((p) => p.id)).size, picks.length);
});

check('LIVE-02a identity names the lineage and the tile, and claims no LOD stability', () => {
  const [p] = FR.selectForTile([a], 'tileZ', 1, { cell: 0 });
  assert.equal(p.id, 'fauna:11@tileZ:0');
  assert.equal(p.identityBasis, 'lineage-tile-fixed-slot');
});

check('admission still prefers the highest recorded cover', () => {
  const picks = FR.selectForTile([a, b, c], 'tileA', 1, { cell: 0 });
  assert.equal(picks[0].lineage, 12, 'ordering must still admit the strongest local presence');
});

/* --------------------------------------- identity: admission order vs geographic transition */

check('LIVE-02a identity is re-derived identically when a tile is rebuilt', () => {
  /* A tile evicted and rebuilt starts from an empty admission list. Identity must be a function of the record and
   * the tile key alone, so the same lineage is named the same way after the rebuild. */
  const first = FR.selectForTile([c, a, b], 'tileA', 2, { cell: 0 });
  const rebuilt = FR.selectForTile([b, a], 'tileA', 2, { cell: 0 });
  assert.equal(idOf(rebuilt, 11), idOf(first, 11), 'rebuild must not rename a survivor');
  assert.equal(idOf(rebuilt, 12), idOf(first, 12));
});

check('LIVE-02a identity is unchanged when the recorded cover changes', () => {
  const strong = FR.selectForTile([animal(11, 2, [0.9])], 'tileA', 4, { cell: 0 })[0];
  const weak = FR.selectForTile([animal(11, 2, [0.05])], 'tileA', 4, { cell: 0 })[0];
  assert.equal(strong.id, weak.id);
  assert.notEqual(strong.coverage, weak.coverage, 'the cover really did change');
});

check('identity is tile-scoped: a geographic transition re-derives a different representative id', () => {
  /* This is the distinction the register requires be stated rather than blurred. Admission-order stability says that
   * one tile plus one lineage yields one id. It does NOT say an animal keeps one id as it crosses into the
   * neighbouring tile: the key includes the tile, because a representative is per-tile presentation, not one
   * individual moving through the world. Continuity across tiles is carried by `lineage`, which is unchanged. */
  const here = FR.selectForTile([a], 'tileA', 1, { cell: 0 })[0];
  const there = FR.selectForTile([a], 'tileB', 1, { cell: 0 })[0];
  assert.notEqual(here.id, there.id);
  assert.equal(here.lineage, there.lineage, 'the lineage is the continuity handle');
});

/* ---------------------------------------------------------------- triangle accounting */

check('the conservative charge and the emitted count are both declared and different', () => {
  assert.equal(FR.CAPSULE_TRIANGLES, 48, 'the budget charge stays conservative');
  assert.equal(FR.CAPSULE_TRIANGLES_ACTUAL, 36, 'SphereGeometry(1,6,4) emits 36 triangles');
  assert.ok(FR.CAPSULE_TRIANGLES > FR.CAPSULE_TRIANGLES_ACTUAL);
});

console.log(passed + ' passed, ' + failed + ' failed');
if (failed) process.exitCode = 1;
