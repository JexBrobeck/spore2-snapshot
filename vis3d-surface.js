/* vis3d-surface.js — VISUAL-002 M1: the living tile in Three.js.
 *
 * Contract — Owns: the surface scene, its terrain/water/lighting, instanced plants and fungi, the animal part
 * instances, the surface camera and the descent. Reads: a snapshot { planet, biomes, patch, focus, tier, sun, view }.
 * Writes: nothing but its own GPU state. The patch is only read; simulation stepping stays in loop.js.
 *
 * Rebuild discipline: surfaceStructureKey decides when geometry is rebuilt; surfaceEcologyKey decides when recorded
 * cover/relief changed and the scene is refreshed in place. A changing world never freezes behind a stale key.
 */
import { createShaderReadiness } from './vis3d-shader-readiness.js';
import * as THREE from './vendor/three/three.module.min.js';
import { buildDescriptorParts, animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';
import { createFrameRecorder, FRAME_LIMITS } from './vis3d-frame-record.js';

const S = window.Vis3DSurface;
const SIZE = S.SIZE, CROP = S.CROP;
const PART_CAP = { body: 1, belly: 1, head: 1, eye: 2, leg: 4, tail: 1, fin: 3, wing: 2, beak: 1, trunk: 1, arm: 2, foot: 4, tooth: 1 };
const RETAINED_FORMS = 32;

// One detached tile per renderer. The cache owns only buffer geometries and
// the terrain's input stamp. It never owns meshes, materials or a live world.
export function createSurfaceGeometryCache() {
  let entry = null;
  function clear() {
    if (!entry) return;
    entry.terrain.geometry.dispose();
    for (const geometry of entry.forms.values()) geometry.dispose();
    entry = null;
  }
  function invalidate(planet, world, tier) {
    if (entry && (entry.planet.deref() !== planet || entry.world.deref() !== world || entry.tier !== tier)) clear();
  }
  return {
    clear, invalidate,
    take(planet, world, tile, tier) {
      invalidate(planet, world, tier);
      if (entry && entry.tile !== tile) clear();
      const owned = entry;
      entry = null;
      return owned;
    },
    store({ planet, world, tile, tier, terrain, forms }) {
      clear();
      const retained = new Map();
      for (const [key, geometry] of forms) {
        if (retained.size < RETAINED_FORMS) retained.set(key, geometry);
        else geometry.dispose();
      }
      entry = { planet: new WeakRef(planet), world: new WeakRef(world), tile, tier, terrain, forms: retained };
    }
  };
}

export function createSurface(opts) {
  const o = opts || {};
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(52, 1, 0.08, 180);
  const content = new THREE.Group();
  const animalGroup = new THREE.Group();
  scene.add(content, animalGroup);

  const sun = new THREE.DirectionalLight(0xfff1da, 2.1);
  const hemi = new THREE.HemisphereLight(0x9db6d6, 0x4a4636, 0.62);
  scene.add(sun, hemi);

  const matTerrain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true });
  const matPlant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true });
  const matFungus = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, flatShading: true });
  const matWater = new THREE.MeshStandardMaterial({ color: 0x2f7fa8, roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.82, depthWrite: false });
  const matAnimal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });

  let tier = o.tier || 'high', prof = S.tierProfile(tier);
  let snap = null, P = null, world = null, k = -1, win = null, biome = null;
  let structural = '', ecology = '', terrainKey = '';
  let preparation = null, preparationStarted = null, preparationFrames = 0;
  let preparationMs = null, submitted = false, shaders = null, previousShaderState = null;
  let active = false, entering = 0, time = 0;
  let yaw = 0.62, pitch = 0.34, dist = 15.5, camDist = 15.5;
  const target = new THREE.Vector3();
  let terrain = null, terrainStamp = null, water = null, plantMeshes = [], fungusMeshes = [];
  const plantCache = new Map();
  let animals = null; // { meshes: {type: InstancedMesh}, geos }
  const states = new Map();
  const specs = new Map();
  let lastPatch = null, renderedAnimals = 0, animalCap = 0;
  /* Bounded, read-only record of what this frame submitted (vis3d-frame-record.js). Never consulted by rendering. */
  const recorder = createFrameRecorder(FRAME_LIMITS);
  const outM = new THREE.Matrix4(), partM = new THREE.Matrix4();

  const color = c => new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255);
  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();

  function setSky(prof) {
    scene.background = new THREE.Color(prof.skyLow[0] / 255, prof.skyLow[1] / 255, prof.skyLow[2] / 255);
    scene.fog = new THREE.FogExp2(new THREE.Color(prof.fog[0] / 255, prof.fog[1] / 255, prof.fog[2] / 255), 0.0105);
  }

  function currentTerrainStamp() {
    return { heights: win.heights, centre: win.centre, palette: JSON.stringify(biome),
      seed: (P.p && P.p.seed) | 0, frost: P.Tmean?.[k] < -2 };
  }
  function makeTerrain(cached) {
    const stamp = currentTerrainStamp(), old = cached?.stamp;
    const matches = old && stamp.centre === old.centre && stamp.palette === old.palette &&
      stamp.seed === old.seed && stamp.frost === old.frost && stamp.heights.length === old.heights.length &&
      stamp.heights.every((height, i) => height === old.heights[i]);
    let g;
    if (matches) g = cached.geometry;
    else {
      if (cached) cached.geometry.dispose();
      g = new THREE.PlaneGeometry(SIZE, SIZE, prof.grid, prof.grid);
      g.rotateX(-Math.PI / 2);
    }
    terrain = new THREE.Mesh(g, matTerrain);
    terrain.frustumCulled = false;
    content.add(terrain);
    if (!matches) updateTerrain(true);
    else terrainStamp = stamp;
  }
  function updateTerrain(rebuild) {
    if (!terrain || !win) return;
    const g = terrain.geometry, p = g.attributes.position, n = p.count;
    if (rebuild || !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const col = g.attributes.color, c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), z = p.getZ(i), y = S.heightAtWorld(win, x, z);
      p.setY(i, y);
    }
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    for (let i = 0; i < n; i++) {
      const x = p.getX(i), z = p.getZ(i), y = p.getY(i), slope = 1 - Math.max(0, nor.getY(i));
      const t = S.hash((P.p && P.p.seed) | 0, (x * 17 + z * 31) | 0);
      let base;
      if (y < -0.02) base = S.mix(biome.groundDark, biome.sea, 0.35);
      else if (y < 0.18 && !biome.cold) base = S.mix(biome.ground, biome.sand, 0.55);
      else if (slope > 0.52) base = biome.rock;
      else base = t > 0.82 ? biome.groundLight : t < 0.18 ? biome.groundDark : biome.ground;
      if (biome.snow > 0 && y > biome.snow * 2.4) base = S.mix(base, [238, 243, 247], 0.62);
      if (P.Tmean && P.Tmean[k] !== undefined && P.Tmean[k] < -2 && y > 0.2) base = S.mix(base, [230, 238, 242], 0.35);
      c.setRGB(base[0] / 255, base[1] / 255, base[2] / 255);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    p.needsUpdate = true;
    col.needsUpdate = true;
    g.computeBoundingSphere();
    terrainStamp = currentTerrainStamp();
  }
  function makeWater() {
    const g = new THREE.PlaneGeometry(SIZE, SIZE);
    g.rotateX(-Math.PI / 2);
    water = new THREE.Mesh(g, matWater);
    water.position.y = 0.032;
    water.frustumCulled = false;
    content.add(water);
    matWater.color.setRGB(biome.sea[0] / 255, biome.sea[1] / 255, biome.sea[2] / 255);
  }

  function specFor(sp) { let d = specs.get(sp.id); if (!d) { d = S.modelSpec(sp); specs.set(sp.id, d); } return d; }
  function* geoFor(sp) {
    const d = S.modelSpec(sp);
    const key = JSON.stringify([d.kingdom, d.parts]), hit = plantCache.get(key); if (hit) return hit;
    const g = yield* buildDescriptorParts(d, prof.leaf > 0.7 ? 1 : 0);
    plantCache.set(key, g); return g;
  }

  function dropPlants() {
    for (const m of plantMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    for (const m of fungusMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    plantMeshes = []; fungusMeshes = [];
  }
  function* buildInstances() {
    dropPlants();
    if (!P) return;
    const used = new Set();
    // Both placement lists describe the same ecology snapshot. Only their geometry work is spread across frames.
    const plants = S.placeVegetation(P, k, tier), fungi = S.placeFungi(P, k, tier);
    for (const [kind, records, material, tintSalt, destination] of [
      ['plant', plants, matPlant, 97, plantMeshes], ['fungus', fungi, matFungus, 89, fungusMeshes]
    ]) {
      const groups = new Map();
      for (const q of records) {
        if (!groups.has(q.sp.id)) groups.set(q.sp.id, []);
        groups.get(q.sp.id).push(q);
      }
      yield;
      for (const list of groups.values()) {
        const geo = yield* geoFor(list[0].sp);
        if (!geo) continue;
        used.add(geo);
        const mesh = new THREE.InstancedMesh(geo, material, list.length);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
        mesh.userData.kind = kind; mesh.userData.list = list;
        // Register ownership before suspension so a cancelled scene releases the mesh.
        content.add(mesh); destination.push({mesh,list});
        for (let i = 0; i < list.length; i++) {
          const q = list[i], tint = 0.9 + 0.2 * S.hash((P.p && P.p.seed) | 0, q.sp.id * tintSalt + i);
          mesh.setColorAt(i, new THREE.Color(tint, tint, tint));
          q.y = S.heightAtWorld(win, q.x, q.z);
          q.baseRot = q.rot; q.baseScale = q.scale;
          if ((i + 1) % 16 === 0) yield;
        }
        mesh.instanceColor.needsUpdate = true;
        yield;
      }
    }
    for (const [key, geometry] of plantCache) {
      if (!used.has(geometry)) { geometry.dispose(); plantCache.delete(key); }
    }
    updatePlants(0);
  }

  function makeInstances() {
    const work = buildInstances();
    while (!work.next().done) { /* live ecology refresh stays synchronous */ }
  }

  // Cooperative scheduling. Each non-barrier yield accounts for a primitive transform/copy,
  // a small batch of instance writes, or a complete bounded placement or allocation step.
  function advancePreparation(work) {
    const started = performance.now();
    for (let units = 0; units < 128; units++) {
      const step = work.next();
      if (step.done) return true;
      if (step.value === true || performance.now() - started >= 8) return false;
    }
    return false;
  }

  function makeAnimals(want) {
    const need = Math.max(prof.animals, want || 0);
    if (animals && animalCap >= need) return;
    dropAnimals();
    const geos = animalGeometries(tier), meshes = {};
    for (const type of ANIMAL_PARTS) {
      const cap = Math.max(8, need * (PART_CAP[type] || 1) + 8);
      const m = new THREE.InstancedMesh(geos[type], matAnimal, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 0; m.userData.type = type;
      animalGroup.add(m); meshes[type] = m;
    }
    animals = { meshes, geos };
    animalCap = need;
  }
  function dropAnimals() {
    if (!animals) return;
    for (const t of ANIMAL_PARTS) { animalGroup.remove(animals.meshes[t]); animals.meshes[t].dispose(); }
    animals = null; animalCap = 0;
  }

  function updatePlants(dt) {
    for (const { mesh, list } of plantMeshes) {
      for (let i = 0; i < list.length; i++) {
        const q = list[i], sway = Math.sin(time * 1.3 + q.phase) * 0.018;
        quat.setFromEuler(euler.set(0, q.baseRot, sway));
        pos.set(q.x, q.y, q.z); scl.setScalar(q.baseScale);
        mat4.compose(pos, quat, scl); mesh.setMatrixAt(i, mat4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (const { mesh, list } of fungusMeshes) {
      for (let i = 0; i < list.length; i++) {
        const q = list[i], sway = Math.sin(time * 0.9 + q.phase) * 0.012;
        quat.setFromEuler(euler.set(0, q.baseRot, sway));
        pos.set(q.x, q.y, q.z); scl.setScalar(q.baseScale);
        mat4.compose(pos, quat, scl); mesh.setMatrixAt(i, mat4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* Descriptor categories the renderer draws through an existing mesh. The animal descriptor writes `box` feet for
     `L.ends === 2`; the foot mesh is the same unit box, with the same fixed colour and the same gait swing, so the
     category is reused rather than duplicated. The descriptor shape is still recorded as the part's identity. */
  const MESH_ALIAS = { box: 'foot' };
  const meshCategory = shape => MESH_ALIAS[shape] || shape;

  function poseMatrix(p, bob, gait, moving, cat) {
    let x = p.pos[0], y = p.pos[1], z = p.pos[2], rz = p.rot[2] || 0, ry = p.rot[1] || 0;
    if (moving && (cat === 'leg' || cat === 'foot')) { const sw = Math.sin(gait + (x > 0 ? 1.7 : 0)) * 0.26; x += sw * 0.16; rz += sw * 0.2; }
    if (moving && (p.shape === 'body' || p.shape === 'belly' || p.shape === 'head')) y += bob;
    if (moving && p.shape === 'tail') ry += Math.sin(gait * 0.7) * 0.22;
    if (p.shape === 'fin') rz += moving ? Math.sin(gait * 1.2) * 0.16 : 0;
    euler.set(p.rot[0] || 0, ry, rz);
    quat.setFromEuler(euler);
    pos.set(x, y, z); scl.set(p.scale[0] || 1, p.scale[1] || 1, p.scale[2] || 1);
    partM.compose(pos, quat, scl);
    return partM;
  }

  function updateAnimals(snapDt) {
    const patch = snap && snap.patch;
    renderedAnimals = 0;
    if (!patch) { lastPatch = null; recorder.clear(); return; }
    const alive = patch.agents.filter(a => a.alive);
    makeAnimals(alive.length);
    for (const t of ANIMAL_PARTS) animals.meshes[t].count = 0;
    if (patch !== lastPatch) { lastPatch = patch; states.clear(); }
    /* The frame token ties these inputs to the matrices submitted below. */
    recorder.begin({ time, win, winKey: win ? S.reliefKey(win) : '', focus: k, tierCap: prof.animals, agents: alive });
    const counts = {};
    const group = new THREE.Matrix4(), c = new THREE.Color();
    for (const a of alive) {
      const slotA = recorder.agent(a);
      let st = states.get(a.id); if (!st) states.set(a.id, st = S.agentState());
      const pose = S.agentPose(st, a, snapDt, win);
      if (!pose) { recorder.outcome(slotA, 'invalid'); continue; }
      if (!pose.visible) { recorder.outcome(slotA, 'cropped'); continue; }
      const d = specFor(a.sp);
      if (!d) { recorder.outcome(slotA, 'nospec'); continue; }
      group.compose(pos.set(pose.x, pose.y + 0.02, pose.z), quat.setFromEuler(euler.set(0, pose.yaw, 0)), scl.set(1, 1, 1));
      const moving = pose.moving && pose.effort > 0.02;
      const bob = Math.sin(pose.phase * 2) * 0.022;
      const gait = pose.phase;
      const tint = a.sick ? 0.72 : 1, base = d.color;
      c.setRGB(base[0] / 255 * tint, base[1] / 255 * tint, base[2] / 255 * tint);
      let wrote = 0, full = 0;
      for (let pi = 0; pi < d.parts.length; pi++) {
        const p = d.parts[pi];
        const cat = meshCategory(p.shape);
        const m = animals.meshes[cat]; if (!m) continue;
        const i = counts[cat] || 0; if (i >= m.instanceMatrix.count) { full++; continue; }
        outM.multiplyMatrices(group, poseMatrix(p, bob, gait, moving, cat));
        m.setMatrixAt(i, outM);
        const fixed = cat === 'eye' || cat === 'beak' || cat === 'foot' || cat === 'tooth';
        m.setColorAt(i, fixed ? c.setRGB(1, 1, 1) : c.setRGB(base[0] / 255 * tint, base[1] / 255 * tint, base[2] / 255 * tint));
        counts[cat] = i + 1;
        /* the world matrix is copied out of the buffer that was just written, not from outM; the descriptor ordinal
           is the identity, so four legs are four parts rather than a duplicate category. The descriptor shape and the
           mesh that drew it are both recorded, so a reused category stays visible. */
        recorder.submit(slotA, a.id, pi, p.shape, cat, i, partM.elements, m.instanceMatrix.array, i);
        wrote++;
      }
      if (wrote) { renderedAnimals++; recorder.outcome(slotA, 'submitted'); }
      else recorder.outcome(slotA, full ? 'capacity' : 'noparts');
    }
    for (const t of ANIMAL_PARTS) {
      const m = animals.meshes[t]; m.count = Math.min(counts[t] || 0, m.instanceMatrix.count);
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    const finished = {};
    for (const t of ANIMAL_PARTS) finished[t] = animals.meshes[t].count;
    recorder.meshCounts(finished);
  }

  function* prepareStructure(sn, staged = false) {
    P = sn.planet; world = sn.system || P; k = sn.focus; tier = sn.tier || 'high'; prof = S.tierProfile(tier);
    biome = S.biomeProfile(P.biome[k], sn.biomes);
    win = S.terrainWindow(P, k, prof.grid);
    setSky(biome);
    clearContent(true);
    dropAnimals();
    const cached = o.geometryCache?.take(P, world, k, tier);
    if (cached) for (const [key, geometry] of cached.forms) plantCache.set(key, geometry);
    makeTerrain(cached?.terrain);
    makeWater();
    terrainKey = S.reliefKey(win);
    if (staged) yield true;
    ecology = S.surfaceEcologyKey(P, k);
    // Terrain can change in place while the playing simulation advances between work units.
    if (staged) {
      const current = S.terrainWindow(P, k, prof.grid);
      const currentKey = S.reliefKey(current);
      if (currentKey !== terrainKey) {
        win = current;
        terrainKey = currentKey;
        updateTerrain(false);
      }
    }
    const bounded = staged && o.boundedConstruction;
    if (bounded) yield* buildInstances();
    else makeInstances();
    makeAnimals();
    if (bounded && !cached) yield true; // keep cold construction and shader compile in separate callbacks
    structural = S.surfaceStructureKey(P, k, tier);
    target.set(0, win.centre + 0.9, 0);
  }

  function setStructural(sn) {
    const work = prepareStructure(sn);
    while (!work.next().done) { /* keep live scene rebuilds synchronous */ }
  }

  function syncEcology(sn) {
    const now = S.surfaceEcologyKey(sn.planet, sn.focus);
    if (now === ecology) return;
    ecology = now; P = sn.planet; k = sn.focus;
    const next = S.terrainWindow(P, k, prof.grid), rk = S.reliefKey(next);
    if (rk !== terrainKey) { terrainKey = rk; win = next; updateTerrain(false); target.set(0, win.centre + 0.9, 0); }
    makeInstances();
  }

  function clearContent(releaseGeo, retainedTerrain) {
    dropPlants();
    if (terrain) {
      content.remove(terrain);
      if (terrain.geometry !== retainedTerrain) terrain.geometry.dispose();
      terrain = null; terrainStamp = null;
    }
    if (water) { content.remove(water); water.geometry.dispose(); water = null; }
    if (releaseGeo) { for (const g of plantCache.values()) if (g) g.dispose(); plantCache.clear(); specs.clear(); }
  }

  function updateSky() {
    const day = (time / 72) % 1, up = Math.sin((day - 0.25) * Math.PI * 2);
    const lit = S.clamp(0.22 + up * 1.2, 0.1, 1.4), night = S.clamp(1 - lit * 1.15, 0, 0.82);
    const hi = S.mix(biome.skyLow, biome.skyTop, S.clamp(up, 0, 1)), lo = S.mix(biome.skyLow, [12, 16, 30], night * 0.7);
    scene.background.setRGB(hi[0] / 255, hi[1] / 255, hi[2] / 255);
    if (scene.fog) scene.fog.color.setRGB(lo[0] / 255, lo[1] / 255, lo[2] / 255);
    sun.intensity = 0.3 + 2.2 * lit;
    hemi.intensity = 0.28 + 0.6 * lit;
    hemi.color.setRGB(hi[0] / 255, hi[1] / 255, hi[2] / 255);
    hemi.groundColor.setRGB(biome.ground[0] / 255, biome.ground[1] / 255, biome.ground[2] / 255);
    const sd = (snap && snap.sun) || { x: 0.6, y: 0.7, z: 0.4 };
    sun.position.set(sd.x * 40, Math.max(8, sd.y * 40), sd.z * 40);
    if (water) matWater.opacity = 0.78 + 0.025 * Math.sin(time * 0.8);
  }

  function updateCamera(dt) {
    if (entering < 1) entering = Math.min(1, entering + dt / 1.15);
    const t = S.smooth(0, 1, entering), d0 = 60, p0 = 1.28, y0 = yaw + 0.55;
    camDist = S.lerp(d0, dist, t);
    const pp = S.lerp(p0, pitch, t), yy = S.lerp(y0, yaw, t);
    const cp = Math.cos(pp);
    cam.position.set(target.x + camDist * cp * Math.sin(yy), target.y + camDist * Math.sin(pp), target.z + camDist * cp * Math.cos(yy));
    cam.lookAt(target);
  }

  const api = {
    enter(sn) {
      snap = sn || snap; active = true; entering = 0; time = 0; yaw = 0.62; pitch = 0.34; dist = 15.5;
      if (!o.stagedEntry && sn && sn.focus >= 0) { setStructural(sn); updateSky(); updateCamera(0); }
    },
    exit() { active = false; clearContent(true); dropAnimals(); recorder.clear(); if (scene.fog) { /* keep the scene for the next entry */ } structural = ''; ecology = ''; },
    frame(sn, dt, renderer) {
      if (!sn || !sn.planet || !(sn.focus >= 0)) return;
      snap = sn;
      const key = S.surfaceStructureKey(sn.planet, sn.focus, sn.tier || 'high');
      if (shaders && !submitted &&
          (key !== structural || sn.planet !== P || (sn.system || sn.planet) !== world)) {
        shaders.cancel('presentation-replaced');
        previousShaderState = shaders.info();
        shaders = null;
      }
      if (shaders && !submitted) {
        if (!shaders.poll()) return false;
      } else if (o.stagedEntry && !submitted) {
        preparationStarted ??= performance.now();
        preparationFrames++;
        if (!preparation || preparation.key !== key || sn.planet !== P || (sn.system || sn.planet) !== world) {
          preparation?.work.return();
          preparation = { key, work: prepareStructure(sn, true) };
        }
        const done = o.boundedConstruction ? advancePreparation(preparation.work) : preparation.work.next().done;
        if (!done) return false;
        preparation = null;
        preparationMs = performance.now() - preparationStarted;
        if (renderer) {
          shaders = createShaderReadiness();
          shaders.begin(renderer, scene, cam);
          // Let preparation finish in its own callback. Do not update the presentation clock
          // or construct the scene again while the completed shader set is pending.
          return false;
        }
      }
      // Only complete presentation frames advance this local clock. Pending work leaves it at zero,
      // so the first staged frame matches the first synchronous frame at the same dt.
      time += Math.min(0.1, dt || 0.016);
      if (key !== structural || !terrain || sn.planet !== P || (sn.system || sn.planet) !== world) setStructural(sn);
      else syncEcology(sn);
      updateSky();
      updatePlants(dt);
      updateAnimals(dt);
      updateCamera(dt);
      return true;
    },
    render(renderer) {
      renderer.render(scene, cam);
      submitted = true;
    },
    preparationInfo() {
      return { pending: !submitted, frames: preparationFrames, elapsedMs: preparationMs };
    },
    isSubmitted() { return submitted; },
    shaderInfo() { return shaders ? { ...shaders.info(), previous: previousShaderState } : previousShaderState; },
    resize(w, h) { cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); },
    orbit(dx, dy) { yaw -= dx * 0.005; pitch = S.clamp(pitch + dy * 0.004, 0.04, 1.18); },
    zoom(f) {
      if (f < 1 && dist <= 7.06) return 'out';
      dist = S.clamp(dist / f, 7, 30);
      return null;
    },
    pick() { return null; },
    surfaceInfo() {
      let tris = 0, calls = 0, geoms = 0;
      const add = (mesh, count) => {
        if (!mesh.geometry) return;
        const g = mesh.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
        tris += n * (count === undefined ? 1 : count); calls++;
      };
      if (terrain) add(terrain); if (water) add(water);
      for (const m of plantMeshes) add(m.mesh, m.mesh.count);
      for (const m of fungusMeshes) add(m.mesh, m.mesh.count);
      if (animals) for (const t of ANIMAL_PARTS) { const m = animals.meshes[t]; if (m.count > 0) add(m, m.count); }
      geoms = (plantCache.size || 0) + (animals ? ANIMAL_PARTS.length : 0) + (terrain ? 1 : 0) + (water ? 1 : 0);
      return { calls, triangles: Math.round(tris), geometries: geoms, plants: plantMeshes.reduce((a, m) => a + m.list.length, 0), fungi: fungusMeshes.reduce((a, m) => a + m.list.length, 0), animals: renderedAnimals, budget: prof };
    },
    /** Read-only: a copy of the last submitted frame. Nothing here recomputes a pose or touches animation state. */
    debug() {
      const live = snap && snap.patch ? snap.patch.agents.filter(a => a.alive).length : 0;
      return {
        focus: k, tier, structural, ecology, animals: renderedAnimals, agents: live,
        hidden: Math.max(0, live - renderedAnimals),
        win: win ? { min: win.min, max: win.max, centre: win.centre, n: win.n } : null,
        frame: recorder.snapshot(win ? S.reliefKey(win) : '')
      };
    },
    clear() { clearContent(true); dropAnimals(); recorder.clear(); structural = ''; ecology = ''; },
    dispose(retainGeometry = false, reason = 'surface-disposed') {
      if (!submitted) shaders?.cancel(reason);
      preparation?.work.return();
      let retainedTerrain;
      preparation = null;
      if (retainGeometry && o.geometryCache && terrain && (!o.stagedEntry || submitted)) {
        retainedTerrain = terrain.geometry;
        o.geometryCache.store({ planet: P, world, tile: k, tier,
          terrain: { geometry: retainedTerrain, stamp: terrainStamp }, forms: plantCache });
        plantCache.clear();
      }
      clearContent(true, retainedTerrain); dropAnimals(); recorder.clear();
      matTerrain.dispose(); matPlant.dispose(); matFungus.dispose(); matWater.dispose(); matAnimal.dispose();
      scene.clear();
    }
  };
  return api;
}
