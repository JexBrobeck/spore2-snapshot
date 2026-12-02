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

test('successive complete frames advance sway, water and the recorder at matched presentation times', () => {
  const sn = { ...fixture(), patch: { agents: [] }, tier: 'low' };
  const model = JSON.stringify(sn);
  const sync = createSurface({});
  const staged = createSurface({ stagedEntry: true });
  const read = surface => {
    const { descriptors } = snapshot(surface);
    const entries = descriptors.descriptions;
    return {
      plants: entries.find(m => m.kind === 'plant').hash,
      fungi: entries.find(m => m.kind === 'fungus').hash,
      water: entries[1].opacity,
      at: surface.debug().frame.at,
      frameId: surface.debug().frame.frameId,
      camera: descriptors.camera
    };
  };
  try {
    sync.enter(sn);
    staged.enter(sn);
    assert.equal(staged.frame(sn, 0.09), false);
    assert.equal(staged.debug().frame.at, 0);
    let last, elapsed = 0;
    for (const dt of [0.03, 0.02, 0.24, 0]) {
      elapsed += Math.min(0.1, dt || 0.016);
      assert.equal(sync.frame(sn, dt), true);
      assert.equal(staged.frame(sn, dt), true);
      const current = read(staged);
      assert.deepEqual(current, read(sync));
      assert.equal(current.at, elapsed);
      assert.ok(Math.abs(current.water - (0.78 + 0.025 * Math.sin(elapsed * 0.8))) < 1e-12);
      if (last) {
        assert.notEqual(current.plants, last.plants);
        assert.notEqual(current.fungi, last.fungi);
        assert.ok(current.frameId > last.frameId);
      }
      last = current;
    }
    assert.equal(JSON.stringify(sn), model);
  } finally {
    sync.dispose();
    staged.dispose();
  }
});

test('the existing day cycle advances sky, fog and lights beyond the night clamps', () => {
  const sn = { ...fixture(), tier: 'low' };
  sn.planet.species = [];
  sn.planet.fungi = [];
  const sync = createSurface({});
  const staged = createSurface({ stagedEntry: true });
  const sky = surface => {
    let result;
    surface.render({ render(scene) {
      result = {
        background: scene.background.toArray(),
        fog: scene.fog.color.toArray(),
        lights: scene.children.filter(object => object.isLight).map(light => light.intensity)
      };
    } });
    return result;
  };
  try {
    sync.enter(sn);
    staged.enter(sn);
    const night = sky(sync);
    assert.equal(staged.frame(sn, 0.1), false);
    for (let i = 0; i < 250; i++) {
      assert.equal(sync.frame(sn, 0.1), true);
      assert.equal(staged.frame(sn, 0.1), true);
      if (i === 0) staged.render({ render() {} });
    }
    const day = sky(staged);
    assert.deepEqual(day, sky(sync));
    assert.notDeepEqual(day.background, night.background);
    assert.notDeepEqual(day.fog, night.fog);
    assert.notDeepEqual(day.lights, night.lights);
  } finally {
    sync.dispose();
    staged.dispose();
  }
});

test('rapid staged cancellation disposes each acquired resource without caching it', () => {
  const sn = fixture(), cache = createSurfaceGeometryCache();
  for (let i = 0; i < 8; i++) {
    const previous = enter(cache, sn);
    const disposed = observeDisposal(previous.meshes[0].geometry);
    previous.surface.dispose(true);
    const pending = createSurface({ stagedEntry:true, geometryCache:cache });
    pending.enter(sn);
    assert.equal(pending.frame(sn, 0.016), false);
    assert.equal(disposed(), 0);
    pending.dispose(true);
    assert.equal(disposed(), 1);
    assert.equal(cache.take(sn.planet, sn.system, sn.focus, sn.tier), null);
  }
});

test('shader readiness preserves one completed scene and presentation clock while polling', () => {
  const sn = {...fixture(), patch:{agents:[]}, tier:'low'};
  const surface = createSurface({stagedEntry:true});
  const sync = createSurface({});
  const material = {}, program = {isReady:()=>ready};
  let ready = false, compiles = 0;
  const renderer = {
    extensions:{has:()=>true},
    properties:{get:()=>({currentProgram:program})},
    compile(scene, camera) {
      compiles++;
      assert.ok(scene.children[0].children.some(mesh=>mesh.userData.kind==='plant'));
      assert.ok(camera.isPerspectiveCamera);
      return new Set([material]);
    }
  };
  try {
    surface.enter(sn);
    assert.equal(surface.frame(sn,0.025,renderer),false);
    assert.equal(surface.frame(sn,0.025,renderer),false);
    for (let i=0;i<4;i++) assert.equal(surface.frame(sn,0.08,renderer),false);
    assert.equal(surface.preparationInfo().frames,2);
    assert.equal(surface.shaderInfo().polls,4);
    assert.equal(surface.debug().frame.at,0);
    assert.equal(compiles,1);
    ready=true;
    assert.equal(surface.frame(sn,0.025,renderer),true);
    sync.enter(sn);
    sync.frame(sn,0.025);
    assert.deepEqual(snapshot(surface).descriptors,snapshot(sync).descriptors);
    assert.equal(surface.debug().frame.at,0.025);
  } finally {
    surface.dispose();
    sync.dispose();
  }
});

test('replacing a pending scene cancels its programs before starting the new tier/world', () => {
  const sn = fixture();
  const replacement = {...fixture(),tier:'low'};
  const surface = createSurface({stagedEntry:true});
  let compiled = 0, stalePolls = 0;
  const renderer = {
    extensions:{has:()=>true},
    properties:{get: token=>({currentProgram:{isReady() {
      if (token===1) stalePolls++;
      return token===2;
    }}})},
    compile(){return new Set([++compiled]);}
  };
  try {
    surface.enter(sn);
    surface.frame(sn,0.016,renderer);
    surface.frame(sn,0.016,renderer);
    assert.equal(surface.shaderInfo().state,'pending');
    assert.equal(surface.frame(replacement,0.016,renderer),false);
    assert.equal(surface.shaderInfo().state,'cancelled');
    assert.equal(surface.frame(replacement,0.016,renderer),false);
    assert.equal(surface.shaderInfo().previous.reason,'presentation-replaced');
    assert.equal(surface.frame(replacement,0.016,renderer),true);
    assert.equal(stalePolls,0);
    assert.equal(compiled,2);
    assert.deepEqual(surface.surfaceInfo().budget,core.tierProfile('low'));
  } finally {
    surface.dispose();
  }
});

test('bounded construction publishes the same scene and clock after genuine work slices', () => {
  const sn = {...fixture(),patch:{agents:[]}};
  const candidate = createSurface({stagedEntry:true,boundedConstruction:true});
  const sync = createSurface({});
  let compiles = 0;
  const renderer = {compile(){compiles++;return new Set();}};
  const saved = JSON.stringify(sn.planet);
  try {
    candidate.enter(sn);
    let finished = false;
    for(let i=0;i<80&&!finished;i++){
      finished = candidate.frame(sn,0.016,renderer);
      if(!finished) {
        assert.equal(candidate.isSubmitted(),false);
        assert.equal(candidate.debug().frame.at,0);
      }
    }
    assert.ok(finished);
    assert.ok(candidate.preparationInfo().frames>=3);
    assert.equal(compiles,1);
    sync.enter(sn);
    sync.frame(sn,0.016);
    assert.deepEqual(snapshot(candidate).descriptors,snapshot(sync).descriptors);
    assert.equal(candidate.debug().frame.at,0.016);
    assert.equal(JSON.stringify(sn.planet),saved);
  } finally {
    candidate.dispose();
    sync.dispose();
  }
});
