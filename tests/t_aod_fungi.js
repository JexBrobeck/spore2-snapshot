/* tests/t_aod_fungi.js — WP-04 procedural fungal morphology. Plain Node, no dependencies. */

import assert from 'node:assert/strict';
import { build, describe, KINDS } from '../spike2/procedural/fungi.js';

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

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
