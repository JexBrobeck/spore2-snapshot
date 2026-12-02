/* tests/t_aod_fungi.js — WP-04 procedural fungal morphology. Plain Node, no dependencies. */

import assert from 'node:assert/strict';
import {
  build, buildAt, describe, budgetFor, silhouette, profileDistance, PLANT_PROFILE,
  fromRecord, ownerKey, dedupe, eligible, ground, budget, KINDS, MAX_SLOPE, FUNGAL_VERSION,
} from '../spike2/procedural/fungi.js';

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (err) { failed++; console.error(`FAIL ${name}\n  ${err.message}`); }
}
const P = (x) => x.toFixed(6);

/* --------------------------------------------------------------------------------------------- determinism and shape */
check('same seed yields identical geometry', () => {
  for (const kind of KINDS) {
    const a = build({ kind, seed: 'spore-7', habitat: { humidity: 0.6, substrate: 0.4, light: 0.5 } }, 0.8);
    const b = build({ kind, seed: 'spore-7', habitat: { humidity: 0.6, substrate: 0.4, light: 0.5 } }, 0.8);
    assert.equal(a.positions.length, b.positions.length);
    assert.equal(a.indices.length, b.indices.length);
    for (let i = 0; i < a.positions.length; i++) assert.equal(a.positions[i], b.positions[i], `${kind} position ${i}`);
    assert.equal(JSON.stringify(a.descriptor), JSON.stringify(b.descriptor));
  }
});

check('different seeds vary the mature body', () => {
  const a = describe({ kind: 'cap', seed: 'a', habitat: { humidity: 0.7 } });
  const b = describe({ kind: 'cap', seed: 'b', habitat: { humidity: 0.7 } });
  assert.notEqual(P(a.capRadius), P(b.capRadius), 'cap radius should respond to seed');
});

check('no NaN or Infinity in any buffer', () => {
  for (const kind of KINDS) {
    for (const t of [0, 0.05, 0.3, 0.75, 1]) {
      const m = build({ kind, seed: `s${t}`, habitat: { humidity: 0.5, substrate: 0.5, light: 0.5 } }, t);
      for (const [name, arr] of [['position', m.positions], ['normal', m.normals], ['color', m.colors]]) {
        for (let i = 0; i < arr.length; i++) {
          assert.ok(Number.isFinite(arr[i]), `${kind} t=${t} ${name}[${i}] = ${arr[i]}`);
        }
      }
      for (let i = 0; i < m.indices.length; i++) assert.ok(Number.isInteger(m.indices[i]), `${kind} index ${i}`);
    }
  }
});

check('index bounds and triangle bookkeeping', () => {
  for (const kind of KINDS) {
    const m = build({ kind, seed: 'bounds', habitat: {} }, 0.9);
    const vertexCount = m.positions.length / 3;
    assert.equal(m.normals.length, m.positions.length, `${kind} normal count`);
    assert.equal(m.colors.length, m.positions.length, `${kind} colour count`);
    assert.equal(m.indices.length % 3, 0, `${kind} index triple`);
    assert.equal(m.triangles, m.indices.length / 3);
    for (let i = 0; i < m.indices.length; i++) {
      assert.ok(m.indices[i] >= 0 && m.indices[i] < vertexCount, `${kind} index ${m.indices[i]} of ${vertexCount}`);
    }
  }
});

check('normals are unit length', () => {
  for (const kind of KINDS) {
    const m = build({ kind, seed: 'normals', habitat: {} }, 1);
    for (let i = 0; i < m.normals.length; i += 3) {
      const len = Math.hypot(m.normals[i], m.normals[i + 1], m.normals[i + 2]);
      assert.ok(Math.abs(len - 1) < 1e-5, `${kind} normal ${i / 3} length ${len}`);
    }
  }
});

/* ---------------------------------------------------------------------------------------------------------------- growth */
check('cap radius and every extent are non-decreasing in growth', () => {
  for (const kind of KINDS) {
    let lastExtent = -1, lastTris = -1;
    for (const t of [0, 0.05, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.95, 1]) {
      const m = build({ kind, seed: 'grow', habitat: { humidity: 0.55, substrate: 0.5, light: 0.5 } }, t);
      const extent = kind === 'cap' ? m.descriptor.capRadius : m.descriptor.extent;
      assert.ok(extent >= lastExtent - 1e-9, `${kind} extent shrank at t=${t}: ${extent} < ${lastExtent}`);
      assert.ok(m.triangles >= lastTris, `${kind} triangle count shrank at t=${t}`);
      lastExtent = extent; lastTris = m.triangles;
    }
    assert.ok(lastExtent > 0, `${kind} mature extent must be positive`);
  }
});

check('a partial body is a valid, smaller body (not a stub mesh)', () => {
  const small = build({ kind: 'cap', seed: 'partial', habitat: {} }, 0.15);
  const full = build({ kind: 'cap', seed: 'partial', habitat: {} }, 1);
  assert.ok(small.triangles > 0 && small.triangles < full.triangles);
  assert.ok(small.descriptor.stemHeight > 0);
  assert.ok(small.descriptor.capRadius < full.descriptor.capRadius);
});

check('gills are evenly spaced and unfurl under the cap', () => {
  const spec = { kind: 'cap', seed: 'gills', habitat: { humidity: 0.7, substrate: 0.5, light: 0.5 } };
  const m = build(spec, 1);
  const d = m.descriptor.gills;
  assert.ok(d.count >= 4, 'gill count');
  assert.ok(Math.abs(d.spacing * d.count - Math.PI * 2 * d.innerRadius) < 1e-9, 'spacing identity');

  /* Read the emitted geometry, not the descriptor: collect the unique angles of gill tips. */
  const tipR = d.outerRadius;
  const angles = new Set();
  for (let i = 0; i < m.positions.length; i += 3) {
    const x = m.positions[i], y = m.positions[i + 1], z = m.positions[i + 2];
    const r = Math.hypot(x, z);
    if (Math.abs(r - tipR) < 1e-4 && y < m.descriptor.stemHeight) {
      angles.add(Math.round(((Math.atan2(z, x) + Math.PI * 2) % (Math.PI * 2)) * 1e6) / 1e6);
    }
  }
  const sorted = [...angles].sort((a, b) => a - b);
  assert.ok(sorted.length >= d.count * 0.9, `expected ~${d.count} gill angles, saw ${sorted.length}`);
  const step = (Math.PI * 2) / d.count;
  for (let i = 1; i < sorted.length; i++) {
    const gap = sorted[i] - sorted[i - 1];
    if (gap < step * 0.5) continue;            // duplicates from the blade's two faces
    assert.ok(Math.abs(gap - step) < 1e-3, `gill gap ${gap} vs ${step}`);
  }
});

/* --------------------------------------------------------------------------------------------------------------- habitat */
check('humidity enlarges the fruiting body', () => {
  for (const kind of KINDS) {
    const dry = describe({ kind, seed: 'hab', habitat: { humidity: 0.1, substrate: 0.5, light: 0.5 } });
    const wet = describe({ kind, seed: 'hab', habitat: { humidity: 0.95, substrate: 0.5, light: 0.5 } });
    const de = kind === 'cap' ? dry.capRadius : dry.extent;
    const we = kind === 'cap' ? wet.capRadius : wet.extent;
    assert.ok(we > de, `${kind} dry ${de} wet ${we}`);
  }
});

check('substrate darkens and light brightens the spore surface', () => {
  const mean = (m) => {
    let s = 0;
    for (let i = 0; i < m.colors.length; i++) s += m.colors[i];
    return s / m.colors.length;
  };
  const dark = mean(build({ kind: 'cap', seed: 'col', habitat: { substrate: 1, light: 0.5 } }, 1));
  const pale = mean(build({ kind: 'cap', seed: 'col', habitat: { substrate: 0, light: 0.5 } }, 1));
  assert.ok(pale > dark, `substrate: pale ${pale} vs dark ${dark}`);
  const dim = mean(build({ kind: 'cap', seed: 'col', habitat: { substrate: 0.5, light: 0.05 } }, 1));
  const bright = mean(build({ kind: 'cap', seed: 'col', habitat: { substrate: 0.5, light: 0.95 } }, 1));
  assert.ok(bright > dim, `light: bright ${bright} vs dim ${dim}`);
});

check('coral branching order and bracket lobing respond to habitat', () => {
  const coral = describe({ kind: 'coral', seed: 'c', habitat: { humidity: 0.8 } });
  assert.equal(coral.branchOrder, 3);
  assert.ok(coral.branches >= 10, `branches ${coral.branches}`);
  const wet = describe({ kind: 'bracket', seed: 'b', habitat: { humidity: 0.95 } });
  const dry = describe({ kind: 'bracket', seed: 'b', habitat: { humidity: 0.05 } });
  assert.ok(wet.lobes > dry.lobes, `lobes wet ${wet.lobes} dry ${dry.lobes}`);
});

/* ---------------------------------------------------------------------------------------------------------------- budget */
check('every body stays inside its declared triangle budget', () => {
  for (const kind of KINDS) {
    for (const t of [0.05, 0.5, 1]) {
      const m = build({ kind, seed: 'budget', habitat: { humidity: 1, substrate: 1, light: 1 } }, t);
      assert.ok(m.descriptor.budget > 0, `${kind} budget`);
      assert.ok(m.triangles <= m.descriptor.budget, `${kind} t=${t}: ${m.triangles} > ${m.descriptor.budget}`);
      assert.ok(m.descriptor.budget <= 900, `${kind} budget too large: ${m.descriptor.budget}`);
    }
  }
});

/* ------------------------------------------------------------------------------------------------------------- timing */
check('500-instance meadow under 2000 ms', () => {
  const t0 = process.hrtime.bigint();
  let tris = 0;
  for (let i = 0; i < 500; i++) {
    const kind = KINDS[i % KINDS.length];
    const m = build({ kind, seed: `meadow-${i}`, habitat: { humidity: (i % 7) / 7, substrate: 0.4, light: 0.6 } }, 0.6 + (i % 4) * 0.13);
    assert.ok(m.triangles > 0);
    tris += m.triangles;
  }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(`  meadow: 500 bodies, ${tris} triangles, ${ms.toFixed(1)} ms`);
  assert.ok(ms < 2000, `took ${ms.toFixed(1)} ms`);
});

/* ---------------------------------------------------------------------------------------------------- detail levels */
const specOf = (kind, habitat = { humidity: 0.6, substrate: 0.5, light: 0.6 }) => ({ kind, seed: 'lod', habitat });

check('lod 2 is cheaper than lod 1, which is cheaper than lod 0, for every kind', () => {
  for (const kind of KINDS) {
    const d = describe(specOf(kind));
    const l0 = buildAt(d, 0), l1 = buildAt(d, 1), l2 = buildAt(d, 2);
    assert.ok(l2.triangles < l1.triangles, `${kind}: lod2 ${l2.triangles} !< lod1 ${l1.triangles}`);
    assert.ok(l1.triangles < l0.triangles, `${kind}: lod1 ${l1.triangles} !< lod0 ${l0.triangles}`);
    assert.ok(l2.triangles <= budgetFor(d, 2).triangles, `${kind} lod2 over allowance`);
    assert.ok(l1.triangles <= budgetFor(d, 1).triangles, `${kind} lod1 over allowance`);
    assert.ok(l0.triangles <= budgetFor(d, 0).triangles, `${kind} lod0 over allowance`);
    assert.ok(budgetFor(d, 2).triangles < budgetFor(d, 1).triangles, `${kind} allowance order`);
    assert.ok(budgetFor(d, 1).triangles < budgetFor(d, 0).triangles, `${kind} allowance order`);
  }
});

check('the cheapest level is a two-quad stand-in, not a decimated body', () => {
  for (const kind of KINDS) {
    const m = buildAt(describe(specOf(kind)), 2);
    assert.equal(m.triangles, 4, `${kind} stand-in triangle count`);
    assert.equal(m.positions.length / 3, 12, `${kind} stand-in vertex count`);
    assert.equal(m.descriptor.detail, 'stand-in');
  }
});

check('silhouette ratio survives the detail transition (measured drift documented)', () => {
  /* Measured on this build: stand-in drift 0.000 for all five kinds; medium drift 0.000-0.088 (coral is the loosest,
   * because dropping a branch order changes the bounding box). The tolerances below are 0.02 and 0.10. */
  for (const kind of KINDS) {
    const d = describe(specOf(kind));
    const full = silhouette(buildAt(d, 0));
    const medium = silhouette(buildAt(d, 1));
    const low = silhouette(buildAt(d, 2));
    const rel = (a, b) => Math.abs(a.aspect - b.aspect) / (b.aspect || 1);
    assert.ok(rel(low, full) < 0.02, `${kind} stand-in aspect drift ${rel(low, full)}`);
    assert.ok(rel(medium, full) < 0.10, `${kind} medium aspect drift ${rel(medium, full)}`);
    /* width and height are the same extents, not merely a similar ratio */
    assert.ok(Math.abs(low.width - full.width) < 1e-4, `${kind} stand-in width`);
    assert.ok(Math.abs(low.height - full.height) < 1e-4, `${kind} stand-in height`);
  }
});

check('a descriptor describes the body build() emits', () => {
  for (const kind of KINDS) {
    const spec = specOf(kind);
    assert.equal(
      JSON.stringify(describe(spec)),
      JSON.stringify(build(spec, 1).descriptor),
      `${kind}: describe and build disagree`,
    );
    assert.equal(JSON.stringify(buildAt(describe(spec), 0)), JSON.stringify(build(spec, 1)), `${kind}: lod 0 differs`);
  }
});

check('buildAt never mutates its descriptor and lod 2 is re-entrant', () => {
  for (const kind of KINDS) {
    const d = describe(specOf(kind));
    const before = JSON.stringify(d);
    const a = buildAt(d, 2);
    const b = buildAt(d, 2);
    assert.equal(JSON.stringify(d), before, `${kind} descriptor mutated`);
    assert.equal(a.triangles, b.triangles, `${kind} stand-in not deterministic`);
    assert.equal(a.descriptor.budget, d.budget, `${kind} kind budget overwritten by lod allowance`);
  }
  assert.throws(() => buildAt({ kind: 'cap' }, 3), /lod must be 0, 1 or 2/);
  assert.throws(() => buildAt({ kind: 'nope' }, 0), /unknown fungal kind/);
});

/* ----------------------------------------------------------------------------------------------- records and ownership */
const RECORD = Object.freeze({
  worldId: 'world-3', siteId: 'site-a', anchorId: 'anchor-77', kind: 'coral', humidity: 0.9, state: { spores: 12 },
});

check('fromRecord tags every trait record or derived', () => {
  const d = fromRecord(RECORD);
  for (const name of ['kind', 'humidity', 'substrate', 'light', 'sizeClass', 'growth']) {
    assert.ok(d.traits[name], `missing trait ${name}`);
    assert.ok(['record', 'derived'].includes(d.traits[name].source), `${name} source ${d.traits[name].source}`);
  }
  assert.equal(d.traits.kind.value, 'coral');
  assert.equal(d.traits.kind.source, 'record');
  assert.equal(d.traits.humidity.value, 0.9);
  assert.equal(d.traits.humidity.source, 'record');
  assert.equal(d.traits.substrate.source, 'derived', 'substrate was not in the record');
  assert.equal(d.provenance, 'record+derived');
  assert.equal(d.version, FUNGAL_VERSION);
  assert.equal(ownerKey(RECORD), 'world-3/site-a/anchor-77');
  assert.equal(d.ownerKey, 'world-3/site-a/anchor-77');
});

check('fromRecord derives a kind when the record has none, and says so', () => {
  const a = fromRecord({ worldId: 'w', siteId: 's', anchorId: 'a1' });
  const b = fromRecord({ worldId: 'w', siteId: 's', anchorId: 'a2' });
  assert.ok(KINDS.includes(a.kind), 'derived kind must be a known kind');
  assert.equal(a.traits.kind.source, 'derived');
  assert.equal(a.provenance, 'derived');
  assert.equal(JSON.stringify(a), JSON.stringify(fromRecord({ worldId: 'w', siteId: 's', anchorId: 'a1' })));
  assert.notEqual(a.seed, b.seed, 'identity must come from the owner key');
});

check('fromRecord does not mutate the record and copies simulation state', () => {
  const record = { ...RECORD, state: { spores: 12 } };
  const snapshot = JSON.stringify(record);
  const d = fromRecord(record);
  assert.equal(JSON.stringify(record), snapshot, 'input mutated');
  d.state.spores = 999;
  assert.equal(record.state.spores, 12, 'state was aliased');
  d.habitat.humidity = 0;
  assert.equal(record.humidity, 0.9, 'habitat was aliased to the record');
});

check('owner key keeps canonical identity across sites and handles provisional records', () => {
  const a = { worldId: 'w', siteId: 'north', anchorId: 'x' };
  const b = { worldId: 'w', siteId: 'south', anchorId: 'x' };
  assert.notEqual(ownerKey(a), ownerKey(b), 'two sites must not share one key');
  assert.equal(ownerKey({ ownerKey: 'given' }), 'given', 'explicit key passes through');
  assert.equal(ownerKey({ seed: 'loose' }), null, 'no id means provisional, not first-come');
  const { kept, rejected } = dedupe([a, { ...a }, b, { seed: 'loose' }]);
  assert.equal(kept.length, 3);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason, 'duplicate-ownership');
  assert.ok(kept.some((k) => k.provisional === true), 'unowned record stays provisional');
});

check('habitat fit is deterministic and refuses water and steep ground', () => {
  const dry = { kind: 'cap', humidity: 0.05, substrate: 0.5, light: 0.5 };
  const wetSite = { humidity: 0.95, substrate: 0.5, light: 0.5 };
  const fit = eligible({ ...dry, humidity: 0.95 }, wetSite);
  const misfit = eligible(dry, wetSite);
  assert.equal(fit.eligible, true);
  assert.equal(misfit.eligible, false);
  assert.equal(misfit.reason, 'habitat-mismatch');
  assert.ok(fit.fit > misfit.fit);
  assert.equal(JSON.stringify(eligible(dry, wetSite)), JSON.stringify(eligible(dry, wetSite)));
  assert.equal(eligible({ ...dry, water: true }, wetSite).reason, 'submerged');
  assert.equal(eligible({ ...dry, slope: MAX_SLOPE + 0.1 }, wetSite).reason, 'too-steep');
  assert.ok(Number.isFinite(misfit.fit) && misfit.fit >= 0 && misfit.fit <= 1);
});

/* ------------------------------------------------------------------------------------------------------------ grounding */
check('grounding plants a body, attaches a bracket and refuses water and cliffs', () => {
  for (const kind of KINDS) {
    const d = describe(specOf(kind));
    const g = ground(d, { height: 12.5, slope: 0.1 });
    assert.equal(g.valid, true, `${kind} should be placeable on gentle ground`);
    assert.ok(Number.isFinite(g.base) && Number.isFinite(g.sink), `${kind} non-finite footing`);
    assert.ok(g.base <= 12.5);
    assert.ok(g.sink >= 0);
    assert.ok(Array.isArray(g.tilt) && g.tilt.every(Number.isFinite), `${kind} tilt`);
    const again = ground(d, { height: 12.5, slope: 0.1 });
    assert.equal(JSON.stringify(g), JSON.stringify(again), `${kind} grounding not deterministic`);
    assert.equal(ground(d, { height: 0, slope: 0, water: true }).reason, 'submerged');
    assert.equal(ground(d, { height: 0, slope: MAX_SLOPE + 0.2 }).reason, 'too-steep');
    assert.equal(ground(d, { height: 0, slope: 0, water: true }).valid, false);
    const steep = ground(d, { height: 0, slope: MAX_SLOPE + 0.2 });
    assert.ok(Number.isFinite(steep.base), 'a refusal must still return finite numbers');
  }
  assert.equal(ground(describe(specOf('bracket')), { height: 2, slope: 0.1 }).reason, 'attached');
  assert.equal(ground(describe(specOf('cap')), { height: 2, slope: 0.1 }).reason, 'planted');
  const tilted = ground(describe(specOf('mat')), { height: 2, slope: 0.4, gradient: [0, 1] });
  assert.ok(tilted.tilt[1] > 0, 'a mat should lean downhill when a gradient is given');
  assert.equal(ground(describe(specOf('cap')), { height: 2, slope: 0.4, gradient: [0, 1] }).tilt[1], 0, 'upright bodies do not tilt');
});

/* -------------------------------------------------------------------------------------------------------------- budget */
check('the meadow budget reports totals and names the excess it refuses', () => {
  const bodies = [buildAt(describe(specOf('cap')), 1), buildAt(describe(specOf('puffball')), 2)];
  const ok = budget(bodies);
  assert.equal(ok.instances, 2);
  assert.equal(ok.triangles, bodies[0].triangles + bodies[1].triangles);
  assert.equal(ok.ok, true);
  let thrown = null;
  try {
    budget(bodies, { instances: 1, triangles: 100000 });
  } catch (err) { thrown = err; }
  assert.ok(thrown, 'over-instance list must be refused');
  assert.match(thrown.message, /exceeded by 1 instances/);
  assert.equal(thrown.budget.instances, 2);
  let tri = null;
  try {
    budget(bodies, { instances: 10, triangles: 10 });
  } catch (err) { tri = err; }
  assert.ok(tri && /triangles/.test(tri.message), 'over-triangle list must be refused naming triangles');
  assert.ok(tri.budget.triangles > 10);
});

/* -------------------------------------------------------------------------------------------------------- silhouette */
check('all five kinds are visually distinct by silhouette, not just by seed', () => {
  /* Measured pair distances on this build run from 0.616 to 1.492; the documented margin is 0.12. */
  const sil = KINDS.map((kind) => silhouette(build(specOf(kind), 1)));
  for (let i = 0; i < KINDS.length; i++) {
    for (let j = i + 1; j < KINDS.length; j++) {
      const distance = profileDistance(sil[i], sil[j]);
      assert.ok(distance >= 0.12, `${KINDS[i]} and ${KINDS[j]} are too alike: ${distance}`);
    }
  }
  /* The widest point of a cap is its crown; a puffball is widest at mid height. */
  assert.ok(sil[KINDS.indexOf('cap')].profile[4] > sil[KINDS.indexOf('cap')].profile[1] + 0.4);
  assert.ok(sil[KINDS.indexOf('puffball')].profile[2] > sil[KINDS.indexOf('puffball')].profile[0]);
});

check('fungi do not read as plants by the same metric', () => {
  for (const kind of KINDS) {
    const distance = profileDistance(silhouette(build(specOf(kind), 1)), PLANT_PROFILE);
    assert.ok(distance >= 0.15, `${kind} reads plant-like (distance ${distance})`);
  }
  assert.equal(profileDistance(PLANT_PROFILE, PLANT_PROFILE), 0);
});

check('silhouette reports its source and never returns NaN', () => {
  const d = describe(specOf('cap'));
  assert.equal(silhouette(build(specOf('cap'), 1)).source, 'geometry');
  assert.equal(silhouette(d).source, 'descriptor');
  for (const kind of KINDS) {
    for (const m of [buildAt(describe(specOf(kind)), 0), buildAt(describe(specOf(kind)), 1), buildAt(describe(specOf(kind)), 2)]) {
      const s = silhouette(m);
      for (const v of [s.height, s.width, s.aspect, ...s.profile]) assert.ok(Number.isFinite(v), `${kind} silhouette NaN`);
      assert.equal(s.profile.length, 5);
    }
  }
});

/* --------------------------------------------------------------------------------------- record to render pipeline */
check('a record becomes a renderable body at every detail level', () => {
  const d = fromRecord(RECORD);
  const levels = [0, 1, 2].map((lod) => buildAt(d, lod));
  for (const m of levels) {
    for (const arr of [m.positions, m.normals, m.colors]) {
      for (let i = 0; i < arr.length; i++) assert.ok(Number.isFinite(arr[i]), 'non-finite buffer');
    }
    assert.ok(m.positions.length > 0 && m.triangles > 0);
  }
  assert.ok(levels[2].triangles < levels[0].triangles, 'low detail must be cheaper');
  assert.equal(budget(levels).instances, 3);
  /* The record itself is untouched by the whole pipeline. */
  assert.equal(RECORD.humidity, 0.9);
  assert.equal(JSON.stringify(RECORD.state), JSON.stringify({ spores: 12 }));
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
