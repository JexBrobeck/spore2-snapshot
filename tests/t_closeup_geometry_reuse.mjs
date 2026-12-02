import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import core from '../vis3d-surface-core.js';

globalThis.window = { Vis3DSurface: core };
const { createSurface, createSurfaceGeometryCache } = await import('../vis3d-surface.js');

function fixture() {
  const size = 24 * 24;
  const planet = {
    W: 24, H: 24, p: { seed: 42 }, elev: new Float32Array(size).fill(110),
    biome: new Uint8Array(size).fill(8), Tmean: new Float32Array(size).fill(10),
    plantTot: new Float32Array(size).fill(0.7),
    species: [{ id: 1, L: { stem: 2, leaves: 2 }, color: [90, 150, 70], cover: new Float32Array(size).fill(0.8) }],
    fungi: [{ id: 2, fungus: true, L: { stalk: 1, cap: 2, digest: 1 }, color: [180, 130, 90], cover: new Float32Array(size).fill(0.4) }],
    animals: []
  };
  return { planet, system: {}, focus: 300, tier: 'high' };
}

function snapshot(surface) {
  const meshes = [];
  let camera;
  surface.render({ render(scene, cam) {
    camera = { position: cam.position.toArray(), rotation: cam.quaternion.toArray() };
    // The first group owns static scene content. The second owns animal instances.
    for (const mesh of scene.children[0].children) meshes.push(mesh);
  } });
  const descriptions = meshes.map(mesh => {
    const hash = createHash('sha256');
    const add = attribute => {
      if (attribute) hash.update(Buffer.from(attribute.array.buffer, attribute.array.byteOffset, attribute.array.byteLength));
    };
    for (const attribute of Object.values(mesh.geometry.attributes)) {
      assert.ok(attribute.array.every(Number.isFinite));
      add(attribute);
    }
    add(mesh.geometry.index);
    add(mesh.instanceMatrix);
    add(mesh.instanceColor);
    return { hash: hash.digest('hex'), kind: mesh.userData.kind, count: mesh.count,
      color: mesh.material.color.toArray(), opacity: mesh.material.opacity };
  });
  return { meshes, descriptors: { camera, descriptions } };
}

function enter(cache, sn) {
  const surface = createSurface({ geometryCache: cache });
  surface.enter(sn);
  return { surface, ...snapshot(surface) };
}
function compareFresh(sn, actual) {
  const fresh = enter(null, sn);
  try { assert.deepEqual(actual.descriptors, fresh.descriptors); }
  finally { fresh.surface.dispose(); }
}
function observeDisposal(geometry) {
  let count = 0;
  geometry.addEventListener('dispose', () => count++);
  return () => count;
}
const geometries = result => result.meshes.map(mesh => mesh.geometry);

test('warm reentry transfers terrain and form ownership through repeated cycles', () => {
  const cache = createSurfaceGeometryCache(), sn = fixture();
  const before = JSON.stringify(sn.planet);
  let result = enter(cache, sn);
  const original = geometries(result);
  const disposed = [original[0], ...original.slice(2)].map(observeDisposal);
  assert.deepEqual(result.meshes.map(mesh => mesh.userData.kind), [undefined, undefined, 'plant', 'fungus']);
  for (let cycle = 0; cycle < 20; cycle++) {
    const old = result;
    old.surface.dispose(true);
    assert.ok(disposed.every(count => count() === 0));
    result = enter(cache, sn);
    assert.equal(result.meshes[0].geometry, original[0]);
    assert.equal(result.meshes[2].geometry, original[2]);
    assert.equal(result.meshes[3].geometry, original[3]);
    assert.notEqual(result.meshes[2], old.meshes[2]);
    assert.notEqual(result.meshes[2].material, old.meshes[2].material);
    assert.notEqual(result.meshes[1].geometry, old.meshes[1].geometry);
    compareFresh(sn, result);
  }
  assert.equal(JSON.stringify(sn.planet), before);
  result.surface.dispose(true);
  cache.clear();
  cache.clear();
  assert.ok(disposed.every(count => count() === 1));
});

test('terrain invalidates on an exact height change and a frost boundary', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  let old = enter(cache, sn);
  let disposed = observeDisposal(old.meshes[0].geometry);
  old.surface.dispose(true);
  sn.planet.elev[sn.focus] += 0.0002;
  let fresh = enter(cache, sn);
  assert.notEqual(fresh.meshes[0].geometry, old.meshes[0].geometry);
  assert.equal(disposed(), 1);
  compareFresh(sn, fresh);
  old = fresh;
  disposed = observeDisposal(old.meshes[0].geometry);
  old.surface.dispose(true);
  sn.planet.Tmean[sn.focus] = -3;
  fresh = enter(cache, sn);
  assert.notEqual(fresh.meshes[0].geometry, old.meshes[0].geometry);
  assert.equal(disposed(), 1);
  compareFresh(sn, fresh);
  fresh.surface.dispose();
});

test('ecology reentry rebuilds placements and drops incompatible forms', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  const old = enter(cache, sn);
  const fungusDisposed = observeDisposal(old.meshes[3].geometry);
  const plantDisposed = observeDisposal(old.meshes[2].geometry);
  old.surface.dispose(true);
  sn.planet.species[0].cover[sn.focus] = 0.08;
  sn.planet.species[0].color = [220, 160, 60];
  sn.planet.fungi[0].cover[sn.focus] = 0;
  const fresh = enter(cache, sn);
  assert.equal(fresh.meshes[0].geometry, old.meshes[0].geometry);
  assert.notEqual(fresh.meshes[2].geometry, old.meshes[2].geometry);
  assert.ok(fresh.meshes[2].count < old.meshes[2].count);
  assert.equal(fungusDisposed(), 1);
  assert.equal(plantDisposed(), 1);
  assert.equal(fresh.meshes.length, 3);
  compareFresh(sn, fresh);
  fresh.surface.dispose();
});

for (const [label, change] of Object.entries({
  'different tile': sn => ({ ...sn, focus: sn.focus + 1 }),
  'quality change': sn => ({ ...sn, tier: 'low' }),
  'same-seed replacement planet': sn => ({ ...sn, planet: structuredClone(sn.planet) }),
  'replacement world with the same planet object': sn => ({ ...sn, system: {} })
})) {
  test(label + ' disposes the previous tile', () => {
    const sn = fixture(), cache = createSurfaceGeometryCache();
    const old = enter(cache, sn);
    const disposed = [old.meshes[0], ...old.meshes.slice(2)].map(mesh => observeDisposal(mesh.geometry));
    old.surface.dispose(true);
    const changed = change(sn);
    const fresh = enter(cache, changed);
    assert.notEqual(fresh.meshes[0].geometry, old.meshes[0].geometry);
    assert.ok(disposed.every(count => count() === 1));
    compareFresh(changed, fresh);
    fresh.surface.dispose();
  });
}

test('active world replacement rebuilds matching descriptors without retaining old geometry', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  const old = enter(cache, sn);
  const replacement = { ...sn, planet: structuredClone(sn.planet), system: {} };
  old.surface.frame(replacement, 0.016);
  assert.notEqual(snapshot(old.surface).meshes[0].geometry, old.meshes[0].geometry);
  old.surface.dispose();
});

test('one tile and at most 32 forms survive capacity pressure', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  let disposed = 0;
  const make = () => ({ dispose: () => disposed++ });
  const forms = new Map(Array.from({ length: 45 }, (_, id) => [id, make()]));
  const store = tile => cache.store({ planet: sn.planet, world: sn.system, tier: sn.tier, tile,
    terrain: { geometry: make() }, forms: tile === 1 ? forms : new Map() });
  store(1);
  assert.equal(disposed, 13);
  store(2);
  assert.equal(disposed, 46);
  const owned = cache.take(sn.planet, sn.system, 2, sn.tier);
  assert.equal(owned.forms.size, 0);
  assert.equal(cache.take(sn.planet, sn.system, 2, sn.tier), null);
  cache.clear();
  assert.equal(disposed, 46);
  owned.terrain.geometry.dispose();
  assert.equal(disposed, 47);
});

test('an active relief change uploads updated positions before the tile can be retained', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  const first = enter(cache, sn);
  const terrain = first.meshes[0].geometry;
  const version = terrain.attributes.position.version;
  sn.planet.elev[sn.focus] += 256;
  first.surface.frame(sn, 0);
  assert.ok(terrain.attributes.position.version > version);
  first.surface.dispose(true);
  const warm = enter(cache, sn);
  assert.equal(warm.meshes[0].geometry, terrain);
  compareFresh(sn, warm);
  warm.surface.dispose();
});

test('staged entry submits only a complete scene and preserves warm geometry and state', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  const before = JSON.stringify(sn.planet);
  const surface = createSurface({ geometryCache: cache, stagedEntry: true });
  surface.enter(sn);
  assert.equal(surface.frame(sn, 0.016), false);
  assert.deepEqual(surface.preparationInfo(), { pending: true, frames: 1, elapsedMs: null });
  assert.equal(surface.frame(sn, 0.016), true);
  const result = snapshot(surface);
  assert.equal(surface.preparationInfo().pending, false);
  assert.equal(surface.preparationInfo().frames, 2);
  assert.ok(Number.isFinite(surface.preparationInfo().elapsedMs));
  const sync = createSurface({});
  sync.enter(sn);
  sync.frame(sn, 0.016);
  assert.deepEqual(result.descriptors.descriptions, snapshot(sync).descriptors.descriptions);
  sync.dispose();
  surface.dispose(true);

  const warm = createSurface({ geometryCache: cache, stagedEntry: true });
  warm.enter(sn);
  assert.equal(warm.frame(sn, 0.016), false);
  assert.equal(warm.frame(sn, 0.016), true);
  const again = snapshot(warm);
  assert.equal(again.meshes[0].geometry, result.meshes[0].geometry);
  assert.equal(JSON.stringify(sn.planet), before);
  warm.dispose();
});

test('staged work restarts after replacement, quality change and rapid exit', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  const previous = enter(cache, sn);
  const disposed = observeDisposal(previous.meshes[0].geometry);
  previous.surface.dispose(true);
  const pending = createSurface({ geometryCache: cache, stagedEntry: true });
  pending.enter(sn);
  assert.equal(pending.frame(sn, 0.016), false);
  const replacement = { ...fixture(), tier: 'low' };
  assert.equal(pending.frame(replacement, 0.016), false);
  assert.equal(disposed(), 1);
  assert.equal(pending.frame(replacement, 0.016), true);
  assert.deepEqual(pending.surfaceInfo().budget, core.tierProfile('low'));
  pending.dispose(true); // no submission, so partial or unpublished resources must never be cached
  assert.equal(cache.take(replacement.planet, replacement.system, replacement.focus, 'low'), null);
});
