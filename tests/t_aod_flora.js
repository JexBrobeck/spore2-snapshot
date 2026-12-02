/* tests/t_aod_flora.js — AOD-002 WP-02, procedural flora architecture.
 *
 * Node-only, no dependencies. What it checks, and why each check exists:
 *
 *   A. Determinism: same seed byte-identical geometry, different seed different geometry. "Procedural" is worthless if
 *      the same seed drifts between sessions, and a renderer streams the same tree twice.
 *   B. Geometry sanity: finite values, indices integers in range, unit normals, radii tapering toward the tips.
 *   C. Budget: the estimate `floraBudget` reports equals the real index buffer, and the tree respects its cap.
 *   D. Habitat: light widens the crown, wind shortens and thickens the trunk, moisture grows the leaves, and the same
 *      seed in another habitat is a different tree rather than the same one re-coloured.
 *   E. Ring counts: the vertex count is exactly the sum of the tube rings, caps and leaf quads — a wrong ring count
 *      would leave cracks between branch segments.
 *   F. Plants: fern and grass specs are deterministic, non-empty, and their budgets match their buffers.
 *   G. A 200-tree forest builds well inside a second, and the module reads no clock and no Math.random.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import * as FLORA from '../spike2/procedural/flora.js';
import {
  treeSpec, treeGeometry, plantSpec, plantGeometry, floraBudget, leafColourFor,
  DEFAULT_TREE_BUDGET, FLORA_VERSION,
} from '../spike2/procedural/flora.js';

const HERE = dirname(fileURLToPath(import.meta.url));
let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (err) {
    failed += 1;
    console.error(`not ok - ${name}\n  ${err.message}`);
  }
}

const sameBuffer = (a, b) => Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength),
  Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;

function assertFinite(geom, label) {
  for (const [i, v] of geom.positions.entries()) assert.ok(Number.isFinite(v), `${label} position[${i}] not finite`);
  for (const [i, v] of geom.normals.entries()) assert.ok(Number.isFinite(v), `${label} normal[${i}] not finite`);
  for (const [i, v] of geom.colors.entries()) assert.ok(Number.isFinite(v), `${label} colour[${i}] not finite`);
}

function assertIndices(geom, label) {
  assert.equal(geom.indices.length % 3, 0, `${label}: index count is not a whole number of triangles`);
  const vertices = geom.positions.length / 3;
  for (const idx of geom.indices) {
    assert.ok(Number.isInteger(idx), `${label}: non-integer index ${idx}`);
    assert.ok(idx >= 0 && idx < vertices, `${label}: index ${idx} outside 0..${vertices - 1}`);
  }
}

function assertUnitNormals(geom, label) {
  for (let i = 0; i < geom.normals.length; i += 3) {
    const len = Math.hypot(geom.normals[i], geom.normals[i + 1], geom.normals[i + 2]);
    assert.ok(Math.abs(len - 1) < 1e-4, `${label}: normal at vertex ${i / 3} has length ${len}`);
  }
}

/* ---------------------------------------------------------------------------------------------------- A, B, C, E */

const seed = 4211;
const spec = treeSpec(seed, { light: 0.65, moisture: 0.55, wind: 0.3 });
const geom = treeGeometry(spec);

check('same seed and habitat produce identical specs', () => {
  assert.equal(JSON.stringify(treeSpec(seed, { light: 0.65, moisture: 0.55, wind: 0.3 })), JSON.stringify(spec));
});

check('same seed produces byte-identical geometry', () => {
  const again = treeGeometry(treeSpec(seed, { light: 0.65, moisture: 0.55, wind: 0.3 }));
  for (const key of ['positions', 'normals', 'colors', 'indices']) {
    assert.ok(sameBuffer(geom[key], again[key]), `${key} differs between builds`);
  }
});

check('a different seed is a different tree', () => {
  const otherSpec = treeSpec(seed + 1, { light: 0.65, moisture: 0.55, wind: 0.3 });
  const other = treeGeometry(otherSpec);
  assert.ok(!sameBuffer(geom.positions, other.positions), 'positions match across seeds');
  assert.notEqual(JSON.stringify(spec.segments), JSON.stringify(otherSpec.segments), 'branching matches across seeds');
});

check('tree geometry is finite and indexable', () => {
  assertFinite(geom, 'tree');
  assertIndices(geom, 'tree');
  assert.ok(geom.triangles > 0, 'empty geometry');
});

check('tree normals are unit length', () => assertUnitNormals(geom, 'tree'));

check('every branch tapers toward its tip', () => {
  for (const seg of spec.segments) {
    assert.ok(seg.rb <= seg.ra + 1e-9, `segment at depth ${seg.depth} widens: ${seg.ra} -> ${seg.rb}`);
    assert.ok(seg.rb > 0, 'segment tip radius is zero or negative');
  }
});

check('children never outgrow the parent they branch from', () => {
  const tipsByDepth = new Map();
  for (const seg of spec.segments) {
    const rb = tipsByDepth.get(seg.depth) || 0;
    tipsByDepth.set(seg.depth, Math.max(rb, seg.rb));
  }
  for (const [depth, tip] of tipsByDepth) {
    if (depth === 0) continue;
    const parentTip = tipsByDepth.get(depth - 1);
    assert.ok(tip <= parentTip + 1e-9, `depth ${depth} radius ${tip} exceeds parent tip ${parentTip}`);
  }
});

check('trunk ring vertex count is exactly rings + caps + leaf quads', () => {
  const budget = floraBudget(spec);
  assert.equal(geom.positions.length / 3, budget.vertices, 'vertex count differs from the ring sum');
  assert.equal(geom.indices.length / 3, budget.triangles, 'triangle count differs from the ring sum');
  const leafVerts = spec.leaves.length * 8;
  const woodVerts = geom.positions.length / 3 - leafVerts;
  const expectedWood = spec.segments.reduce(
    (n, s) => n + s.sides * 2 + (s.capStart ? 1 : 0) + (s.capEnd ? 1 : 0), 0,
  );
  assert.equal(woodVerts, expectedWood, 'wood vertices do not equal the closed tube vertices');
});

check('a tree stays inside its declared triangle budget', () => {
  const budget = floraBudget(spec);
  assert.equal(spec.budget, DEFAULT_TREE_BUDGET);
  assert.ok(budget.triangles <= spec.budget, `${budget.triangles} triangles exceeds ${spec.budget}`);
  assert.ok(spec.leaves.length > 0, 'the canopy was thinned away entirely');
});

check('a smaller budget is honoured, not merely reported', () => {
  const small = treeSpec(seed, { budget: 400 });
  const smallGeom = treeGeometry(small);
  assert.ok(smallGeom.triangles <= 400, `${smallGeom.triangles} triangles for a 400 budget`);
  assert.equal(smallGeom.triangles, floraBudget(small).triangles);
});

check('the crown carries leaves at every terminal', () => {
  const terminals = spec.segments.filter((s) => s.capEnd).length;
  assert.ok(terminals > 3, `only ${terminals} terminal branches`);
  assert.ok(spec.leaves.length >= terminals, 'fewer leaves than terminal branches');
});

/* ---------------------------------------------------------------------------------------------------- D */

check('more light widens the crown and deepens the branching', () => {
  const shade = treeSpec(seed, { light: 0.1, moisture: 0.5, wind: 0.2 });
  const sun = treeSpec(seed, { light: 0.95, moisture: 0.5, wind: 0.2 });
  assert.ok(sun.traits.crownRadius > shade.traits.crownRadius, 'crown did not widen with light');
  assert.ok(sun.traits.depth >= shade.traits.depth, 'branching did not deepen with light');
  assert.ok(sun.segments.length > shade.segments.length, 'sun tree has no more branches');
});

check('wind shortens and thickens the trunk', () => {
  const calm = treeSpec(seed, { light: 0.5, moisture: 0.5, wind: 0.0 });
  const gale = treeSpec(seed, { light: 0.5, moisture: 0.5, wind: 0.95 });
  assert.ok(gale.traits.height < calm.traits.height, 'height did not fall with wind');
  assert.ok(gale.traits.trunkRadius > calm.traits.trunkRadius, 'trunk did not thicken with wind');
  assert.ok(gale.traits.lean > calm.traits.lean, 'lean did not increase with wind');
});

check('moisture grows the leaves and the canopy', () => {
  const dry = treeSpec(seed, { light: 0.5, moisture: 0.1, wind: 0.2 });
  const wet = treeSpec(seed, { light: 0.5, moisture: 0.95, wind: 0.2 });
  assert.ok(wet.traits.leafSize > dry.traits.leafSize, 'leaf size did not respond to moisture');
  assert.ok(wet.traits.leafDensity > dry.traits.leafDensity, 'leaf density did not respond to moisture');
  assert.ok(wet.leaves.length > dry.leaves.length, 'wet canopy is not fuller');
});

check('the same seed in another habitat is different geometry', () => {
  const dryGeom = treeGeometry(treeSpec(seed, { light: 0.5, moisture: 0.1, wind: 0.2 }));
  const wetGeom = treeGeometry(treeSpec(seed, { light: 0.5, moisture: 0.95, wind: 0.2 }));
  assert.ok(!sameBuffer(geom.positions, dryGeom.positions), 'habitat had no effect on placement');
  assert.ok(!sameBuffer(dryGeom.positions, wetGeom.positions), 'habitats produced identical trees');
});

check('leaf colour tracks moisture but stays a plausible green', () => {
  const dry = leafColourFor({ moisture: 0 });
  const wet = leafColourFor({ moisture: 1 });
  assert.ok(wet[1] > dry[1], 'leaf green did not deepen with moisture');
  for (const c of [...dry, ...wet]) assert.ok(c >= 0 && c <= 1, `colour channel ${c} outside 0..1`);
});

/* ---------------------------------------------------------------------------------------------------- F */

check('fern and grass specs are deterministic and non-empty', () => {
  for (const kind of ['fern', 'grass']) {
    const a = plantSpec('plant-' + kind, { kind, moisture: 0.6 });
    const b = plantSpec('plant-' + kind, { kind, moisture: 0.6 });
    assert.equal(JSON.stringify(a), JSON.stringify(b), `${kind} spec is not deterministic`);
    const ga = plantGeometry(a);
    const gb = plantGeometry(b);
    for (const key of ['positions', 'normals', 'colors', 'indices']) {
      assert.ok(sameBuffer(ga[key], gb[key]), `${kind} ${key} differs between builds`);
    }
    assertFinite(ga, kind);
    assertIndices(ga, kind);
    assertUnitNormals(ga, kind);
    const budget = floraBudget(a);
    assert.equal(ga.triangles, budget.triangles, `${kind} budget does not match its buffer`);
    assert.equal(ga.vertices, budget.vertices, `${kind} vertex estimate is wrong`);
    assert.ok(ga.triangles > 0, `${kind} produced no triangles`);
    assert.ok(ga.triangles <= a.budget, `${kind} exceeded its budget`);
  }
});

check('plants differ by seed and by species', () => {
  const fernA = plantGeometry(plantSpec('one', { kind: 'fern' }));
  const fernB = plantGeometry(plantSpec('two', { kind: 'fern' }));
  const grass = plantGeometry(plantSpec('one', { kind: 'grass' }));
  assert.ok(!sameBuffer(fernA.positions, fernB.positions), 'seed did not change the fern');
  assert.ok(!sameBuffer(fernA.positions, grass.positions), 'fern and grass are identical');
});

check('an unknown plant kind is refused rather than guessed', () => {
  assert.throws(() => plantSpec('x', { kind: 'lichen' }), /unknown plant kind/);
});

/* ---------------------------------------------------------------------------------------------------- G */

check('a 200-tree forest builds well inside a second', () => {
  const started = performance.now();
  let triangles = 0;
  for (let i = 0; i < 200; i += 1) {
    const s = treeSpec(9000 + i, {
      light: 0.3 + (i % 7) * 0.1,
      moisture: 0.2 + (i % 5) * 0.15,
      wind: (i % 4) * 0.2,
    });
    const g = treeGeometry(s);
    triangles += g.triangles;
    assertFinite(g, `forest tree ${i}`);
  }
  const ms = performance.now() - started;
  assert.ok(ms < 1000, `200 trees took ${ms.toFixed(1)} ms`);
  assert.ok(triangles > 0, 'forest produced no triangles');
  console.log(`  forest: 200 trees, ${triangles} triangles, ${ms.toFixed(1)} ms`);
});

check('the module has no clock, random or DOM dependency', () => {
  const source = readFileSync(join(HERE, '..', 'spike2', 'procedural', 'flora.js'), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.ok(!/Math\.random\s*\(/.test(source), 'flora.js calls Math.random');
  assert.ok(!/Date\.now\s*\(|new Date\s*\(|performance\.now\s*\(/.test(source), 'flora.js reads a clock');
  assert.ok(!/\bdocument\b|\bwindow\b/.test(source), 'flora.js touches the DOM');
  assert.ok(!/^\s*import\s/m.test(source), 'flora.js has an import');
});

check('the version tag is present so evidence can name it', () => {
  assert.match(FLORA_VERSION, /aod-002-wp02/);
});

/* ---------------------------------------------------------------------------------------- H */

/* AOD-002 S2 §4: species morphology descriptors. A species must change the silhouette, not just a tint, and the
 * families must not collapse into one branching shape with different colours. */

function bbox(geom) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < geom.positions.length; i += 3) {
    minX = Math.min(minX, geom.positions[i]); maxX = Math.max(maxX, geom.positions[i]);
    minY = Math.min(minY, geom.positions[i + 1]); maxY = Math.max(maxY, geom.positions[i + 1]);
  }
  return { width: maxX - minX, height: maxY - minY };
}

check('every species descriptor builds a tree with a crown', () => {
  for (const name of FLORA.TREE_SPECIES) {
    const s = treeSpec('species-check', { species: name, light: 0.6, moisture: 0.55, wind: 0.2 });
    assert.equal(s.species, name);
    assert.ok(s.leaves.length > 0, `${name} has no leaves`);
    const g = treeGeometry(s);
    assert.ok(g.triangles > 40, `${name} produced ${g.triangles} triangles`);
    assert.ok(g.triangles <= s.budget, `${name} overran its budget`);
    assert.equal(g.triangles, floraBudget(s).triangles, `${name} budget disagrees with its buffer`);
    assertFinite(g, name);
  }
});

check('tree families are visually distinguishable, not one shape recoloured', () => {
  const aspects = new Map();
  const counts = new Map();
  for (const name of FLORA.TREE_SPECIES) {
    const g = treeGeometry(treeSpec('silhouette', { species: name, light: 0.6, moisture: 0.55, wind: 0.2 }));
    const b = bbox(g);
    aspects.set(name, b.width / Math.max(0.001, b.height));
    counts.set(name, g.triangles);
  }
  const names = [...aspects.keys()];
  let distinctPairs = 0;
  for (let i = 0; i < names.length; i += 1) {
    for (let j = i + 1; j < names.length; j += 1) {
      const da = Math.abs(aspects.get(names[i]) - aspects.get(names[j]));
      const dt = Math.abs(counts.get(names[i]) - counts.get(names[j]));
      if (da > 0.06 || dt > 100) distinctPairs += 1;
      else assert.fail(`${names[i]} and ${names[j]} are too similar (aspect delta ${da.toFixed(3)}, tri delta ${dt})`);
    }
  }
  assert.ok(distinctPairs >= 15, `only ${distinctPairs} distinguishable species pairs`);
  const row = names.map((n) => `${n} ${aspects.get(n).toFixed(2)}`).join(' · ');
  console.log(`  species aspect: ${row}`);
});

check('speciesFor maps records to species and marks the assignment as derived', () => {
  assert.equal(FLORA.speciesFor({ kind: 'conifer' }).name, 'conifer');
  assert.equal(FLORA.speciesFor({ kind: 'fern' }).name, 'fern');
  assert.equal(FLORA.speciesFor({ kind: 'grass' }).name, 'grass');
  assert.equal(FLORA.speciesFor({ kind: 'shrub' }).name, 'shrub');
  assert.equal(FLORA.speciesFor({ slope: 1.0 }).name, 'arid');
  assert.equal(FLORA.speciesFor({ meanTempC: 28, moisture: 0.9 }).name, 'tropical');
  assert.equal(FLORA.speciesFor({ form: 'alien' }).name, 'alien');
  for (const record of [{ kind: 'conifer' }, { slope: 1.0 }, { meanTempC: 28, moisture: 0.9 }]) {
    const picked = FLORA.speciesFor(record);
    assert.equal(picked.derived, true, 'species assignment claimed to be recorded');
    assert.ok(picked.basis.length > 0, 'species assignment has no stated basis');
  }
});

check('model seeds are stable per species and anchor', () => {
  assert.equal(FLORA.modelSeed('conifer', 'anchor-1'), FLORA.modelSeed('conifer', 'anchor-1'));
  assert.notEqual(FLORA.modelSeed('conifer', 'anchor-1'), FLORA.modelSeed('conifer', 'anchor-2'));
  assert.notEqual(FLORA.modelSeed('conifer', 'anchor-1'), FLORA.modelSeed('broadleaf', 'anchor-1'));
});

/* AOD-002 S2 §3.8–3.10: detail levels. Low LOD must be cheap and still recognisable in silhouette. */
check('LOD levels get cheaper and stay inside their budgets', () => {
  const tris = [];
  for (const lod of [0, 1, 2]) {
    const s = treeSpec('lod-check', { species: 'broadleaf', lod, light: 0.6, moisture: 0.6, wind: 0.2 });
    const g = treeGeometry(s);
    assert.equal(s.lod, lod);
    assert.equal(g.triangles, floraBudget(s).triangles);
    assert.ok(g.triangles <= FLORA.LOD_BUDGETS[lod], `lod ${lod}: ${g.triangles} > ${FLORA.LOD_BUDGETS[lod]}`);
    tris.push(g.triangles);
    const b = bbox(g);
    assert.ok(b.height > 0.4, `lod ${lod} has no height`);
    assert.ok(b.width > 0.2, `lod ${lod} has no crown width`);
  }
  assert.ok(tris[0] > tris[1] && tris[1] > tris[2], `LOD triangles are not descending: ${tris.join(', ')}`);
  console.log(`  lod triangles: ${tris.join(' > ')}`);
});

check('a low-detail tree keeps a recognisable silhouette', () => {
  const high = bbox(treeGeometry(treeSpec('sil', { species: 'conifer', lod: 0, light: 0.6, moisture: 0.5, wind: 0.2 })));
  const low = bbox(treeGeometry(treeSpec('sil', { species: 'conifer', lod: 2, light: 0.6, moisture: 0.5, wind: 0.2 })));
  const aspectHigh = high.width / high.height;
  const aspectLow = low.width / low.height;
  assert.ok(Math.abs(aspectHigh - aspectLow) < 0.35, `aspect moved from ${aspectHigh.toFixed(2)} to ${aspectLow.toFixed(2)}`);
  assert.ok(Math.abs(low.height - high.height) / high.height < 0.35, 'low LOD changed the tree height substantially');
});

check('wood and leaves split cleanly and recombine to the whole tree', () => {
  const s = treeSpec('parts', { species: 'tropical', light: 0.7, moisture: 0.8, wind: 0.2 });
  const parts = FLORA.treeParts(s);
  const whole = treeGeometry(s);
  assert.equal(parts.wood.triangles + parts.leaves.triangles, whole.triangles);
  assert.equal(parts.wood.vertices + parts.leaves.vertices, whole.vertices);
  assert.equal(parts.leaves.triangles, s.leaves.length * 2 * s.leafQuads);
  assert.ok(parts.wood.triangles > 0 && parts.leaves.triangles > 0);
  assertFinite(parts.wood, 'wood');
  assertFinite(parts.leaves, 'leaves');
});

check('each leaf style emits the quad count its budget assumes', () => {
  for (const name of FLORA.TREE_SPECIES) {
    const s = treeSpec('leafstyle', { species: name, light: 0.6, moisture: 0.6, wind: 0.2 });
    const quads = FLORA.LEAF_QUADS[s.leafStyle];
    assert.ok(quads > 0, `${name} has an unknown leaf style ${s.leafStyle}`);
    assert.equal(s.leafQuads, quads);
    const parts = FLORA.treeParts(s);
    assert.equal(parts.leaves.vertices, s.leaves.length * 4 * quads, `${name} leaf vertex count drifted`);
  }
});

check('ground cover is a mat, lower and wider than grass', () => {
  const mat = plantSpec('cover', { kind: 'groundcover', moisture: 0.6, light: 0.7 });
  const grass = plantSpec('cover', { kind: 'grass', moisture: 0.6, light: 0.7 });
  assert.equal(mat.kind, 'groundcover');
  const gm = plantGeometry(mat);
  const gg = plantGeometry(grass);
  const bm = bbox(gm);
  const bg = bbox(gg);
  assert.ok(bm.width > bg.width, `mat width ${bm.width.toFixed(2)} not wider than grass ${bg.width.toFixed(2)}`);
  assert.ok(bm.height < bg.height, `mat height ${bm.height.toFixed(2)} not lower than grass ${bg.height.toFixed(2)}`);
  assert.equal(gm.triangles, floraBudget(mat).triangles);
  assertFinite(gm, 'groundcover');
});

check('morphology is labelled presentation and the record is named', () => {
  const s = treeSpec('prov', { species: 'arid', recordId: 'anchor-9', light: 0.6, moisture: 0.3 });
  assert.equal(s.provenance.speciesAssignment, 'presentation');
  assert.equal(s.provenance.morphology, 'presentation');
  assert.equal(s.provenance.record, 'anchor-9');
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exitCode = 1;
