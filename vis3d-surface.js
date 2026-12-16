/* vis3d-surface.js — VISUAL-002 M1: the living tile in Three.js.
 *
 * Contract — Owns: the surface scene, its terrain/water/lighting, instanced plants and fungi, the animal part
 * instances, the surface camera and the descent. Reads: a snapshot { planet, biomes, patch, focus, tier, sun, view }.
 * Writes: nothing but its own GPU state. The patch is only read; simulation stepping stays in loop.js.
 *
 * Rebuild discipline: surfaceStructureKey decides when geometry is rebuilt; surfaceEcologyKey decides when recorded
 * cover/relief changed and the scene is refreshed in place. A changing world never freezes behind a stale key.
 */
import * as THREE from './vendor/three/three.module.min.js';
import { plantGeometry, plantLatticeGeometry, fungusGeometry, animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';
import { createFrameRecorder, FRAME_LIMITS } from './vis3d-frame-record.js';

import { createCreatureLayer } from './life/creatures.mjs';
import { shorebed } from './life/shorebed.mjs';

const S = window.Vis3DSurface;
const PG = window.Vis3DPlant || null; // T45 growth grammar; null only where a host loads the surface without it
const SIZE = S.SIZE, CROP = S.CROP;
const PART_CAP = { body: 1, belly: 1, head: 1, eye: 2, leg: 4, tail: 1, fin: 3, wing: 2, beak: 1, trunk: 1, arm: 2, foot: 4, tooth: 1 };

export function createSurface(opts) {
  const o = opts || {};
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(52, 1, 0.08, 180);
  const content = new THREE.Group();
  const animalGroup = new THREE.Group();
  const studyGroup = content;
  scene.add(content, animalGroup);
  const creatures = createCreatureLayer();
  let bed = null, reading = false, attached = false, failed = false, narrow = false;
  const layer = {
    THREE, group: studyGroup, level: 'ground', fade: 1,
    cellToLocal(i, j) { return S.cellToLocal(win, P.W, i, j, terrain.geometry.attributes.position.array); },
    heightAt(i, j) { return S.heightAtCell(P, i, j); },
    groundY(x, z) { return S.heightAtWorld(win, x, z); }
  };
  function releaseStudy() {
    if (bed) { bed.dispose(); bed = null; }
    if (attached) creatures.dispose();
    attached = false; reading = false;
    window.__shoreCamera?.release(studyGroup);
  }
  function shorelineFrame(sn) {
    if (sn.shore) {
      if (!bed) bed = shorebed(THREE, studyGroup);
      bed.update(win, P, biome, S.heightAtWorld, time);
      terrain.material = bed.land; water.material = bed.surf;
      // Set aside the full creature envelope before admitting variable
      // vegetation. Only the presentation list can be shortened.
      let budget = (narrow ? 90000 : 240000) - prof.grid * prof.grid * 2 - 2 - 3900 - 40000;
      let calls = (narrow ? 75 : 120) - 3 - 6;
      for (const {mesh, list} of [...plantMeshes, ...fungusMeshes]) {
        const g = mesh.geometry, tris = (g.index?.count ?? g.attributes.position.count) / 3;
        mesh.count = calls > 0 ? Math.min(list.length, Math.floor(budget / tris)) : 0;
        mesh.visible = mesh.count > 0;
        if (mesh.visible) { calls--; budget -= mesh.count * tris; }
      }
    } else if (bed) {
      bed.dispose(); bed = null;
      terrain.material = matTerrain; water.material = matWater;
      for (const {mesh, list} of [...plantMeshes, ...fungusMeshes]) { mesh.visible = true; mesh.count = list.length; }
    }
  }
  function studyFrame(sn, dt) {
    if (failed || !window.__habitats) return;
    try {
      // VIEW-CONTRACT §4. The layer also appears if a manual descent lands
      // here. No call to the scheduler, roamer or CloseUp patch is involved.
      layer.P = P; layer.focus = k;
      if (layer.tile?.win !== win) layer.tile = { win, size: SIZE, crop: CROP };
      layer.h = camDist / 112; layer.tier = tier; layer.narrow = narrow;
      layer.fade = sn.groundFade ?? 1;
      layer.budget = sn.creatureBudget || creatures.budget;
      if (!attached) { creatures.build(layer); attached = true; }
      creatures.frame(layer, sn, dt);
      if (sn.shore) window.__shoreCamera?.present(studyGroup, creatures, cam, sn.planet);
    } catch (e) {
      failed = true; releaseStudy();
      console.warn('Shoreline graphics stopped', e);
      if (sn.shore) window.__shoreCamera?.unavailable();
    }
  }

  const sun = new THREE.DirectionalLight(0xfff1da, 2.1);
  const hemi = new THREE.HemisphereLight(0x9db6d6, 0x4a4636, 0.62);
  scene.add(sun, hemi);

  const matTerrain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true });
  /* DoubleSide: T45 leaf sheets are folded kites, seen from either face. */
  const matPlant = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, flatShading: true, side: THREE.DoubleSide });
  const matFungus = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, flatShading: true });
  const matWater = new THREE.MeshStandardMaterial({ color: 0x2f7fa8, roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.82, depthWrite: false });
  const matAnimal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });

  let tier = o.tier || 'high', prof = S.tierProfile(tier);
  let snap = null, P = null, k = -1, win = null, biome = null;
  let structural = '', ecology = '', terrainKey = '';
  let active = false, entering = 0, time = 0;
  let yaw = 0.62, pitch = 0.34, dist = 15.5, camDist = 15.5;
  const target = new THREE.Vector3();
  let terrain = null, water = null, plantMeshes = [], fungusMeshes = [], plantCache = new Map();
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

  function makeTerrain() {
    const g = new THREE.PlaneGeometry(SIZE, SIZE, prof.grid, prof.grid);
    g.rotateX(-Math.PI / 2);
    terrain = new THREE.Mesh(g, matTerrain);
    terrain.frustumCulled = false;
    content.add(terrain);
    updateTerrain(true);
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
    if (!rebuild) p.needsUpdate = true;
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
    col.needsUpdate = true;
    g.computeBoundingSphere();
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

  function formKey(sp) { return sp.id + ':' + JSON.stringify(sp.L || {}) + ':' + (sp.leafType || '') + ':' + (sp.mode || '') + ':' + (sp.diet || ''); }
  function specFor(sp) { let d = specs.get(sp.id); if (!d) { d = S.modelSpec(sp); specs.set(sp.id, d); } return d; }
  function geoFor(sp) {
    const key = formKey(sp) + ':' + tier, hit = plantCache.get(key); if (hit) return hit;
    const d = specFor(sp);
    /* T45: plants draw from the growth grammar at the current tier; fungi keep their descriptor geometry. */
    const g = sp.fungus ? fungusGeometry(d, prof.leaf > 0.7 ? 1 : 0)
      : PG ? plantLatticeGeometry(PG.plantGrowth(sp, tier)) : plantGeometry(d, prof.leaf > 0.7 ? 1 : 0);
    plantCache.set(key, g); return g;
  }

  function dropPlants() {
    for (const m of plantMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    for (const m of fungusMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    plantMeshes = []; fungusMeshes = [];
  }
  function makeInstances() {
    dropPlants();
    if (!P) return;
    const plants = S.placeVegetation(P, k, tier), fungi = S.placeFungi(P, k, tier);
    const by = new Map();
    for (const q of plants) { const id = q.sp.id; let a = by.get(id); if (!a) by.set(id, a = []); a.push(q); }
    for (const [id, list] of by) {
      const sp = list[0].sp, geo = geoFor(sp);
      if (!geo) continue;
      const mesh = new THREE.InstancedMesh(geo, matPlant, list.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      mesh.userData.kind = 'plant'; mesh.userData.list = list;
      for (let i = 0; i < list.length; i++) {
        const q = list[i], tint = 0.9 + 0.2 * S.hash((P.p && P.p.seed) | 0, q.sp.id * 97 + i);
        mesh.setColorAt(i, new THREE.Color(tint, tint, tint));
        q.y = S.heightAtWorld(win, q.x, q.z);
        q.baseRot = q.rot; q.baseScale = q.scale;
      }
      mesh.instanceColor.needsUpdate = true;
      content.add(mesh); plantMeshes.push({ mesh, list });
    }
    const fy = new Map();
    for (const q of fungi) { const id = q.sp.id; let a = fy.get(id); if (!a) fy.set(id, a = []); a.push(q); }
    for (const [id, list] of fy) {
      const sp = list[0].sp, geo = geoFor(sp);
      if (!geo) continue;
      const mesh = new THREE.InstancedMesh(geo, matFungus, list.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      mesh.userData.kind = 'fungus'; mesh.userData.list = list;
      for (let i = 0; i < list.length; i++) {
        const q = list[i], tint = 0.9 + 0.2 * S.hash((P.p && P.p.seed) | 0, q.sp.id * 89 + i);
        mesh.setColorAt(i, new THREE.Color(tint, tint, tint));
        q.y = S.heightAtWorld(win, q.x, q.z); q.baseRot = q.rot; q.baseScale = q.scale;
      }
      mesh.instanceColor.needsUpdate = true;
      content.add(mesh); fungusMeshes.push({ mesh, list });
    }
    updatePlants(0);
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
    if (!patch) {
      if (lastPatch && animals) for (const t of ANIMAL_PARTS) animals.meshes[t].count = 0;
      lastPatch = null; recorder.clear(); return;
    }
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

  function setStructural(sn) {
    P = sn.planet; k = sn.focus; tier = sn.tier || 'high'; prof = S.tierProfile(tier);
    biome = S.biomeProfile(P.biome[k], sn.biomes);
    win = S.terrainWindow(P, k, prof.grid);
    setSky(biome);
    clearContent(true);
    dropAnimals();
    makeTerrain(); makeWater(); makeInstances(); makeAnimals();
    structural = S.surfaceStructureKey(P, k, tier);
    ecology = S.surfaceEcologyKey(P, k);
    terrainKey = S.reliefKey(win);
    target.set(0, win.centre + 0.9, 0);
  }

  function syncEcology(sn) {
    const now = S.surfaceEcologyKey(sn.planet, sn.focus);
    if (now === ecology) return;
    ecology = now; P = sn.planet; k = sn.focus;
    const next = S.terrainWindow(P, k, prof.grid), rk = S.reliefKey(next);
    if (rk !== terrainKey) { terrainKey = rk; win = next; updateTerrain(false); target.set(0, win.centre + 0.9, 0); }
    makeInstances();
  }

  function clearContent(releaseGeo) {
    for (const m of plantMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    for (const m of fungusMeshes) { content.remove(m.mesh); m.mesh.dispose(); }
    plantMeshes = []; fungusMeshes = [];
    if (terrain) { content.remove(terrain); terrain.geometry.dispose(); terrain = null; }
    if (water) { content.remove(water); water.geometry.dispose(); water = null; }
    if (releaseGeo) { for (const g of plantCache.values()) if (g) g.dispose(); plantCache.clear(); specs.clear(); }
  }

  function studyDistance() { return narrow ? Math.max(12, 6.8 / Math.max(.34, cam.aspect)) : 7.4; }
  function updateSky() {
    if (reading) {
      scene.background.setHex(0xb5d1d6);
      if (scene.fog) scene.fog.color.copy(scene.background);
      return;
    }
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
    if (entering < 1) entering = Math.min(1, entering + dt / (reading ? 0.95 : 1.15));
    const t = S.smooth(0, 1, entering), d0 = reading ? 30 : 60, p0 = reading ? .96 : 1.28, y0 = yaw + 0.55;
    camDist = S.lerp(d0, dist, t);
    const pp = S.lerp(p0, pitch, t), yy = S.lerp(y0, yaw, t);
    const cp = Math.cos(pp);
    cam.position.set(target.x + camDist * cp * Math.sin(yy), target.y + camDist * Math.sin(pp), target.z + camDist * cp * Math.cos(yy));
    cam.lookAt(target);
  }

  const api = {
    enter(sn) {
      snap = sn || snap; active = true; entering = 0; time = 0; yaw = 0.62; pitch = 0.34; dist = 15.5;
      if (sn && sn.focus >= 0) { setStructural(sn); updateSky(); updateCamera(0); }
    },
    exit() { active = false; releaseStudy(); clearContent(true); dropAnimals(); recorder.clear(); if (scene.fog) { /* keep the scene for the next entry */ } structural = ''; ecology = ''; },
    frame(sn, dt) {
      if (!sn || !sn.planet || !(sn.focus >= 0)) return;
      snap = sn; time += Math.min(0.1, dt || 0.016);
      const key = S.surfaceStructureKey(sn.planet, sn.focus, sn.tier || 'high');
      if (sn.planet !== P || key !== structural || !terrain) setStructural(sn);
      else syncEcology(sn);
      if (!!sn.shore !== reading) {
        reading = !!sn.shore;
        if (reading) { entering = 0; yaw = -.17; pitch = .46; dist = studyDistance(); }
        else { window.__shoreCamera?.release(studyGroup); dist = 15.5; }
      }
      updateSky();
      updatePlants(dt);
      shorelineFrame(sn);
      updateAnimals(dt);
      updateCamera(dt);
      studyFrame(sn, dt);
    },
    render(renderer) { renderer.render(scene, cam); },
    resize(w, h) {
      const next = w < h * .94 || w < 640;
      const old = studyDistance();
      narrow = next; cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
      if (reading && old !== studyDistance()) dist = studyDistance();
    },
    orbit(dx, dy) { yaw -= dx * 0.005; pitch = S.clamp(pitch + dy * 0.004, 0.04, 1.18); },
    zoomState() { return { mode: 'surface', dist: +dist.toFixed(4) }; },
    zoom(f) {
      if (reading) {
        if (f < 1 && dist / f >= 30) return 'out';
        dist = S.clamp(dist / f, 3.2, 30);
        return null;
      }
      if (f < 1 && dist <= 7.06) return 'out';
      dist = S.clamp(dist / f, 7, 30);
      return null;
    },
    pick() { return null; },
    surfaceInfo() {
      let tris = 0, calls = 0, geoms = 0;
      const add = (mesh, count) => {
        if (!mesh.geometry || !mesh.visible) return;
        const g = mesh.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
        tris += n * (count === undefined ? 1 : count); calls++;
      };
      if (terrain) add(terrain); if (water) add(water); if (bed) add(bed.rocks, bed.rocks.count);
      for (const m of plantMeshes) add(m.mesh, m.mesh.count);
      for (const m of fungusMeshes) add(m.mesh, m.mesh.count);
      if (animals) for (const t of ANIMAL_PARTS) { const m = animals.meshes[t]; if (m.count > 0) add(m, m.count); }
      geoms = (plantCache.size || 0) + (animals ? ANIMAL_PARTS.length : 0) + (terrain ? 1 : 0) + (water ? 1 : 0);
      const study = creatures.info();
      calls += study.draws || 0; tris += study.tris || 0;
      if (study.bytes) geoms += 2;
      if (bed) geoms++;
      return { study, calls, triangles: Math.round(tris), geometries: geoms, plants: plantMeshes.reduce((a, m) => a + m.list.length, 0), fungi: fungusMeshes.reduce((a, m) => a + m.list.length, 0), animals: renderedAnimals, budget: prof };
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
    clear() { releaseStudy(); clearContent(true); dropAnimals(); recorder.clear(); structural = ''; ecology = ''; },
    dispose() {
      releaseStudy(); clearContent(true); dropAnimals(); recorder.clear();
      matTerrain.dispose(); matPlant.dispose(); matFungus.dispose(); matWater.dispose(); matAnimal.dispose();
      scene.clear();
    }
  };
  return api;
}
