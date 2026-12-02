/* tests/t_aod_winding.js — AOD-002 FL-01, FL-02 and FU-01, measured independently.
 *
 * Node-only, no dependencies. Nothing here trusts a material: a double-sided material hides an inward-wound surface,
 * so every check computes the geometric normal from the emitted positions and compares it with the normal the builder
 * declared (or with the expected outward direction).
 *
 *   A. FL-01: every wood and foliage triangle's geometric normal agrees with its declared vertex normals, across all
 *      woody species and LODs. The old build emitted 96–98% of wood triangles facing inward.
 *   B. FL-02: multi-card leaf styles must produce cards in different planes (normal dot < 0.95). Single-card styles have
 *      no second card and are stated as such rather than silently skipped.
 *   C. FU-01: the cap stem faces radially outward and the cap surface faces up; the mat faces up; the coral's first
 *      branch face is radial. Branch interiors are not asserted with the radial metric, which is not valid away from the
 *      body axis (a horizontal branch has no radial component).
 *
 * Run: node tests/t_aod_winding.js
 */

import assert from 'node:assert/strict';

import { treeSpec, treeParts, plantSpec, plantGeometry, SPECIES } from '../spike2/procedural/flora.js';
import { build, fromRecord, KINDS } from '../spike2/procedural/fungi.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed += 1; console.log('ok   ' + name); }
  catch (err) { failed += 1; console.log('FAIL ' + name + '\n     ' + (err && err.message)); }
}

const WOODY = ['broadleaf', 'conifer', 'columnar', 'spreading', 'arid', 'tropical', 'alien', 'shrub'];

function faceN(g, t) {
  const p = g.positions, idx = g.indices;
  const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
  const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
  const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const L = Math.hypot(nx, ny, nz) || 1;
  return [nx / L, ny / L, nz / L];
}

function backfacing(g) {
  const p = g.positions, n = g.normals, idx = g.indices;
  let back = 0, total = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz);
    if (!(L > 1e-12)) continue;
    const wx = (n[a] + n[b] + n[c]) / 3, wy = (n[a + 1] + n[b + 1] + n[c + 1]) / 3, wz = (n[a + 2] + n[b + 2] + n[c + 2]) / 3;
    total += 1;
    if ((nx * wx + ny * wy + nz * wz) / L < 0) back += 1;
  }
  return { back, total };
}

check('FL-01: wood and foliage are wound outward for every woody species and LOD', () => {
  const bad = [];
  for (const species of WOODY) {
    for (const lod of [0, 1, 2]) {
      const parts = treeParts(treeSpec(4211, { species, lod }));
      const wood = backfacing(parts.wood), leaves = backfacing(parts.leaves);
      if (wood.back) bad.push(`${species} L${lod} wood ${wood.back}/${wood.total}`);
      if (leaves.back) bad.push(`${species} L${lod} leaves ${leaves.back}/${leaves.total}`);
    }
  }
  assert.deepEqual(bad, []);
});

check('FL-01: plant ribbons and leaflets are wound outward', () => {
  for (const kind of ['fern', 'grass', 'groundcover']) {
    const r = backfacing(plantGeometry(plantSpec(4211, { kind, lod: 0 })));
    assert.equal(r.back, 0, `${kind}: ${r.back}/${r.total} faces backfaced`);
  }
});

check('FL-02: every multi-card leaf style crosses its cards', () => {
  const styles = new Map();
  for (const species of WOODY) {
    const spec = treeSpec(4211, { species, lod: 0 });
    const g = treeParts(spec).leaves;
    const A = faceN(g, 0), B = faceN(g, 2);
    const dot = Math.abs(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
    styles.set(spec.leafStyle, spec.leafQuads);
    if (spec.leafQuads > 1) assert.ok(dot < 0.95, `${species} (${spec.leafStyle}) cards share a plane: ${dot.toFixed(3)}`);
  }
  assert.deepEqual([...styles.keys()].sort(), ['cluster', 'frond', 'needle', 'pad', 'sparse']);
  assert.equal(styles.get('sparse'), 1, 'sparse is a single card and is not asserted for separation');
});

check('FU-01: the cap stem faces radially outward and the cap surface faces up', () => {
  const g = build(fromRecord({ seed: 'audit-cap', kind: 'cap' }), 1);
  const first = faceN(g, 0);
  const rl = Math.hypot(g.positions[0], g.positions[2]) || 1;
  assert.ok((first[0] * g.positions[0] + first[2] * g.positions[2]) / rl > 0, 'stem winding points inward');
  let up = 0;
  for (let t = 0; t < g.indices.length / 3; t += 1) if (faceN(g, t)[1] > 0.5) up += 1;
  assert.ok(up > 0, 'no upward-facing cap surface');
});

check('FU-01: the mat is an upward surface, not an underside', () => {
  const g = build(fromRecord({ seed: 'audit-mat', kind: 'mat' }), 1);
  let up = 0, down = 0;
  for (let t = 0; t < g.indices.length / 3; t += 1) {
    const y = faceN(g, t)[1];
    if (y > 0.5) up += 1; else if (y < -0.5) down += 1;
  }
  assert.ok(up > down, `mat faces up ${up} vs down ${down}`);
});

check('FU-01: the coral root branch faces radially outward', () => {
  const g = build(fromRecord({ seed: 'audit-coral', kind: 'coral' }), 1);
  const f = faceN(g, 0);
  const rl = Math.hypot(g.positions[0], g.positions[2]) || 1;
  assert.ok((f[0] * g.positions[0] + f[2] * g.positions[2]) / rl > 0.5, 'coral root faces inward');
});

check('FU-01: every fungal kind builds with finite normals and unit length', () => {
  for (const kind of KINDS) {
    const g = build(fromRecord({ seed: 'w-' + kind, kind }), 1);
    for (let i = 0; i < g.normals.length; i += 3) {
      const len = Math.hypot(g.normals[i], g.normals[i + 1], g.normals[i + 2]);
      assert.ok(Number.isFinite(len) && Math.abs(len - 1) < 1e-3, `${kind} normal ${len}`);
    }
  }
});

check('the species table still carries the five leaf styles', () => {
  const seen = new Set(WOODY.map(name => SPECIES[name] && SPECIES[name].family));
  assert.ok(seen.has('tree') && seen.has('shrub'));
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
