/* vis3d-surface.js — VISUAL-002 M1: the living tile in Three.js.
 *
 * Contract — Owns: the surface scene, its terrain/water/lighting, ground layers, the animal part
 * instances, the surface camera and the descent. Reads: a snapshot { planet, biomes, patch, focus, tier, sun, view }.
 * Writes: nothing but its own GPU state. The patch is only read; simulation stepping stays in loop.js.
 *
 * Rebuild discipline: surfaceStructureKey decides when geometry is rebuilt; surfaceEcologyKey decides when recorded
 * cover/relief changed and the scene is refreshed in place. A changing world never freezes behind a stale key.
 */
import * as THREE from './vendor/three/three.module.min.js';
import { animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';
import { createWeather } from './vis3d-weather.js';
import { groundRivers } from './vis3d-current.js';
import { createSettlementsLayer } from './vis3d-settlements-layer.js';
import { createBoats } from './vis3d-boats.js';
import { createWater } from './vis3d-water.js';
import { createFrameRecorder, FRAME_LIMITS } from './vis3d-frame-record.js';

import { lightWindows } from './vis3d-windows.js';
import { sunShadows } from './vis3d-shadows.js';
import { createSky, hazeRange } from './vis3d-sky.js';
import { familyPass } from './life/handoff.mjs';
import { shorebed } from './life/shorebed.mjs';

const S = window.Vis3DSurface;
const SIZE = S.SIZE, CROP = S.CROP;
const PART_CAP = { body: 1, belly: 1, head: 1, eye: 2, leg: 4, tail: 1, fin: 3, wing: 2, beak: 1, trunk: 1, arm: 2, foot: 4, tooth: 1 };

export function createSurface(opts) {
  const o = opts || {};
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(52, 1, 0.08, 180);
  const content = new THREE.Group();
  const drawFamilies = familyPass(THREE);
  let arriving = false;
  const animalGroup = new THREE.Group();
  scene.add(content, animalGroup);
  // VIEW-CONTRACT §4. Registrations survive a trip back to orbit. The
  // surface owns attachment and each layer owns its meshes and materials.
  const dropped = o.droppedLayers || new WeakSet();
  const ground = new Map();
  for (const mod of [...(o.layers || []), groundRivers(), createBoats(), createSettlementsLayer()]) {
    if (!mod.levels?.includes('ground') || ground.has(mod.id)) continue;
    const ctx = {
      THREE, group: content, level: 'ground',
      cellToLocal(i, j) { return S.cellToLocal(win, P.W, i, j, terrain.geometry.attributes.position.array); },
      heightAt(i, j) { return S.heightAtCell(P, i, j); },
      groundY(x, z) { return S.heightAtWorld(win, x, z); }
    };
    ground.set(mod.id, { mod, ctx, live: false });
  }
  let bed = null, reading = false, narrow = false;
  function releaseStudy() {
    if (bed) { bed.dispose(); bed = null; }
    reading = false;
    window.__shoreCamera?.release(content);
  }
  function dropLayer(entry, error) {
    const { mod } = entry;
    if (dropped.has(mod)) return;
    dropped.add(mod);
    console.warn('Ground layer disabled: ' + mod.id, error);
    if (entry.live) detach(entry);
    if (mod.id === 'creatures' && snap?.shore) window.__shoreCamera?.unavailable();
  }
  function detach(entry) {
    if (!entry.live) return;
    entry.live = false;
    if (entry.mod.id === 'creatures') window.__shoreCamera?.release(content);
    try { entry.mod.dispose(); } catch (e) { dropLayer(entry, e); }
  }
  /* T87 (DIR-D431): the close-up ceiling min(viewport cap, tier total) less the surface's shared ground reserve.
     The sea term is the water mesh's own triangle count for this tier and width, not the BUDGETS water figure. */
  function groundFrameRoom() {
    const tierBudget = S.budget(tier);
    const ceiling = Math.min(narrow ? 90000 : 240000, tierBudget && tierBudget.total ? tierBudget.total[0] : (narrow ? 90000 : 240000));
    const sea = tier === 'high' ? (narrow ? 288 : 968) : tier === 'mid' ? (narrow ? 288 : 800) : 288;
    const skyGeo = sky?.mesh?.geometry;
    const skyTris = skyGeo ? (skyGeo.index ? skyGeo.index.count : skyGeo.attributes.position.count) / 3 : 0;
    return ceiling - prof.grid * prof.grid * 2 - sea - 3900 - 40000 - skyTris;
  }
  function context(entry, sn) {
    const { mod, ctx } = entry;
    ctx.P = P; ctx.focus = k; ctx.tier = tier;
    // T111. Boats sample the shader's phase. Entry fades keep their local clock.
    ctx.time = time;
    if (ctx.tile?.win !== win) ctx.tile = { win, size: SIZE, crop: CROP };
    ctx.h = camDist / 112; ctx.fade = sn.groundFade ?? 1;
    ctx.phone = ctx.narrow = narrow;
    if (mod.id === 'creatures') ctx.handoff = arriving ? Math.max(0, 1 - time / .25) : 0;
    ctx.budget = mod.budget?.ground || mod.budget;
    if (mod.id === 'creatures' && sn.creatureBudget) ctx.budget = sn.creatureBudget;
    if (mod.id === 'settlements') {
      // Count actual submitted geometry, including animals and vegetation.
      // Round room down to avoid rebuilding at every one-triangle change.
      let room = Math.min(narrow ? 90000 : 240000, S.budget(tier).total[0]) - 80;
      for (const group of [content, animalGroup]) for (const m of group.children) {
        if (!m.visible || !m.isMesh || m.userData.layer === 'settlements') continue;
        const g = m.geometry;
        const count = Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count);
        room -= count / 3 * (m.isInstancedMesh ? m.count : 1);
      }
      ctx.triBudget = Math.max(0, Math.floor(room / 128) * 128);
    }
    if (mod.id === 'plants') {
      /* T87 (DIR-D431): send the plants layer its declared ground budget (64000 desktop, 30000 phone), capped by
         the room left in the close-up ceiling min(viewport cap, tier total) after the terrain grid, sea, shore
         stones, full creature envelope, sky and T65's 8000-triangle river reserve.
         A low-tier desktop window takes the 30000 phone figure on purpose (phoneBudget = narrow || tier === 'low'). */
      const phoneBudget = narrow || tier === 'low';
      const declared = ctx.budget && Number.isFinite(phoneBudget ? ctx.budget.trisPhone : ctx.budget.tris)
        ? (phoneBudget ? ctx.budget.trisPhone : ctx.budget.tris) : Infinity;
      const room = groundFrameRoom() - 8000;
      ctx.triBudget = Math.max(1, Math.floor(Math.min(room, declared)));
    }
    if (mod.id === 'rivers') {
      /* T87/T109-F10: the ground rivers get the 8000 reserve kept for T65 inside the same close-up ceiling, after plants. */
      const plant = ground.get('plants');
      const plantRoom = plant && plant.live && Number.isFinite(plant.ctx.triBudget) ? plant.ctx.triBudget : 0;
      ctx.triBudget = Math.max(1, Math.min(8000, Math.floor(groundFrameRoom() - plantRoom)));
    }
    return ctx;
  }
  function attach(entry, sn) {
    detach(entry);
    if (dropped.has(entry.mod)) return;
    entry.live = true; // also dispose a partially built layer on failure
    try { entry.mod.build(context(entry, sn)); }
    catch (e) { dropLayer(entry, e); }
  }
  function groundFrame(sn, dt) {
    for (const entry of ground.values()) {
      if (!entry.live) continue;
      const { mod, ctx } = entry;
      if (mod.id === 'plants' && ctx.phone !== narrow) attach(entry, sn);
      if (!entry.live) continue;
      try {
        const ctx = context(entry, sn);
        if (mod.id === 'boats') ctx.time = sea.mat.uniforms.clock.value;
        mod.frame(ctx, sn, dt);
        if (mod.id === 'creatures') window.__shoreCamera?.present(content, mod, cam, P);
      } catch (e) { dropLayer(entry, e); }
    }
  }
  function shorelineFrame(sn, waveTime) {
    water.geometry = sea.update(win, SIZE, S.heightAtWorld, tier, narrow);
    sea.frame(waveTime, biome.sea, scene.fog.color, sun, !!sn.shore);
    if (sn.shore) {
      if (!bed) bed = shorebed(THREE, content);
      bed.update(win, P, biome, S.heightAtWorld, time, scene.fog.color, daylight);
      weather.shade(bed.land);
      terrain.material = bed.land;
    } else if (bed) {
      bed.dispose(); bed = null;
      terrain.material = matTerrain;
    }
  }

  const sun = new THREE.DirectionalLight(0xfff1da, 2.1);
  const hemi = new THREE.HemisphereLight(0x9db6d6, 0x4a4636, 0.62);
  scene.add(sun, sun.target, hemi);
  const sky = createSky(scene, sun, hemi);
  const shadows = sunShadows(sun);
  let daylight = 1;

  const matTerrain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true });
  const sea = createWater(), matWater = sea.mat;
  const weather = createWeather(scene);
  weather.shade(matTerrain); weather.shade(matWater);
  const matAnimal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });

  let tier = o.tier || 'high', prof = S.tierProfile(tier);
  let snap = null, P = null, k = -1, win = null, biome = null;
  let structural = '', ecology = '', terrainKey = '';
  let active = false, entering = 0, time = 0;
  let yaw = 0.62, pitch = 0.34, dist = 15.5, camDist = 15.5;
  const target = new THREE.Vector3();
  let terrain = null, water = null;
  let animals = null; // { meshes: {type: InstancedMesh}, geos }
  const states = new Map();
  const specs = new Map();
  let lastPatch = null, renderedAnimals = 0, animalCap = 0;
  /* Bounded, read-only record of what this frame submitted (vis3d-frame-record.js). Never consulted by rendering. */
  const recorder = createFrameRecorder(FRAME_LIMITS);
  const outM = new THREE.Matrix4(), partM = new THREE.Matrix4();

  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();

  function setSky(prof) {
    scene.background = new THREE.Color(prof.skyLow[0] / 255, prof.skyLow[1] / 255, prof.skyLow[2] / 255);
    const { near, far } = hazeRange(entering === 1 ? dist : reading ? 30 : 60);
    scene.fog = new THREE.Fog(scene.background, near, far);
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
      if (y >= 0 && win.ice) base = S.frost(base, win.ice[i] / 255);
      c.setRGB(base[0] / 255, base[1] / 255, base[2] / 255);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
    g.computeBoundingSphere();
  }
  function makeWater() {
    const g = sea.update(win, SIZE, S.heightAtWorld, tier, narrow);
    water = new THREE.Mesh(g, matWater);
    water.position.y = sea.datum;
    water.frustumCulled = false;
    content.add(water);
  }

  function specFor(sp) { let d = specs.get(sp.id); if (!d) { d = S.modelSpec(sp); specs.set(sp.id, d); } return d; }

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
    clearContent();
    dropAnimals();
    makeTerrain(); makeWater(); makeAnimals();
    for (const entry of ground.values()) attach(entry, sn);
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
    if (rk !== terrainKey || next.coverKey !== win.coverKey) { terrainKey = rk; win = next; updateTerrain(false); target.set(0, win.centre + 0.9, 0); }
    // Ecology can change under the same focus. Replace only the plant
    // layer, leaving moving residents and the camera intact.
    const plants = ground.get('plants');
    if (plants) attach(plants, sn);
  }

  function clearContent() {
    shadows.release();
    for (const entry of ground.values()) detach(entry);
    if (terrain) { content.remove(terrain); terrain.geometry.dispose(); terrain = null; }
    if (water) { content.remove(water); sea.clear(); water = null; }
    specs.clear();
  }

  function studyDistance() { return narrow ? Math.max(12, 6.8 / Math.max(.34, cam.aspect)) : 7.4; }
  function updateSky(direction) {
    sun.target.position.set(0, win.centre, 0);
    daylight = sky.update(P, k, direction || snap?.sun, biome);
    weather.frame(P, k, narrow || tier === 'low', time, sky, sun, hemi, daylight);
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
    /* T43 step 3 (duet): pose {yaw, pitch, dist} is the region camera handing over at h 0.27; the close-up opens in
       that pose with no fly-in, so nothing moves at the handoff. Without a pose it opens as before. */
    enter(sn, pose) {
      arriving = !!pose;
      snap = sn || snap; active = true; entering = 0; time = 0; yaw = 0.62; pitch = 0.34; dist = 15.5;
      if (pose && Number.isFinite(pose.dist)) { yaw = pose.yaw; pitch = S.clamp(pose.pitch, 0.04, 1.18); dist = pose.dist; entering = 1; }
      if (sn && sn.focus >= 0) { setStructural(sn); updateSky(); updateCamera(0); }
    },
    exit() { active = false; releaseStudy(); clearContent(); dropAnimals(); recorder.clear(); if (scene.fog) { /* keep the scene for the next entry */ } structural = ''; ecology = ''; },
    frame(sn, dt, globeLight, waveTime) {
      if (!sn || !sn.planet || !(sn.focus >= 0)) return;
      snap = sn; time += Math.min(0.1, dt || 0.016);
      const key = S.surfaceStructureKey(sn.planet, sn.focus, sn.tier || 'high');
      if (sn.planet !== P || key !== structural || !terrain) setStructural(sn);
      else syncEcology(sn);
      if (!!sn.shore !== reading) {
        reading = !!sn.shore;
        if (reading) { entering = 0; yaw = -.17; pitch = .46; dist = studyDistance(); }
        else { window.__shoreCamera?.release(content); dist = 15.5; }
      }
      updateSky(globeLight);
      shorelineFrame(sn, waveTime ?? time);
      updateAnimals(dt);
      updateCamera(dt);
      // Focus stays clear as the camera moves. The far rim reaches the sky.
      Object.assign(scene.fog, hazeRange(camDist));
      groundFrame(sn, dt);
      lightWindows(content, P, k, globeLight || sn.sun);
      shadows.frame(tier, narrow || o.shadows === false, dt, [content, animalGroup], terrain);
    },
    render(renderer, overlay) { shadows.render(renderer, () => drawFamilies(renderer, scene, cam, content, overlay)); },
    resize(w, h) {
      const next = w < h * .94 || w < 640;
      const old = studyDistance();
      narrow = next; cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix();
      if (reading && old !== studyDistance()) dist = studyDistance();
    },
    orbit(dx, dy) { yaw -= dx * 0.005; pitch = S.clamp(pitch + dy * 0.004, 0.04, 1.18); },
    zoomState() { return { mode: 'surface', dist: +dist.toFixed(4) }; },
    /** The camera pose, for the region camera to take back at the handoff (T43 step 3). */
    pose() { return { yaw, pitch, dist }; },
    zoom(f) {
      if (reading) {
        if (f < 1 && dist / f >= 30) return 'out';
        dist = S.clamp(dist / f, 3.2, 30);
        return null;
      }
      /* T43 step 3: zooming out at the far limit hands back to the region camera (was: at the near limit) */
      if (f < 1 && dist >= 29.99) return 'out';
      dist = S.clamp(dist / f, 7, Math.max(30, dist));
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
      add(sky.mesh);
      if (terrain) add(terrain); if (water) add(water); if (bed) add(bed.rocks, bed.rocks.count);
      let plants = 0, fungi = 0;
      const layerGeometry = new Set();
      for (const mesh of content.children) {
        if (mesh.userData.layer !== 'plants') continue;
        if (mesh.userData.kind === 'fungus') fungi += mesh.count;
        else plants += mesh.count;
        layerGeometry.add(mesh.geometry);
        add(mesh, mesh.count);
      }
      if (animals) for (const t of ANIMAL_PARTS) { const m = animals.meshes[t]; if (m.count > 0) add(m, m.count); }
      geoms = layerGeometry.size + (animals ? ANIMAL_PARTS.length : 0) + (terrain ? 1 : 0) + (water ? 1 : 0);
      const flora = ground.get('plants');
      const riverLayer = ground.get('rivers');
      const rivers = riverLayer?.live ? riverLayer.mod.stats?.() : null;
      if (rivers?.draws) { calls += rivers.draws; tris += rivers.triangles; geoms++; }
      const towns = ground.get('settlements');
      const homes = towns?.live ? towns.mod.stats?.() : null;
      if (homes?.draws) { calls += homes.draws; tris += homes.triangles; geoms++; }
      const fleet = ground.get('boats');
      const boats = fleet?.live ? fleet.mod.stats?.() : null;
      if (boats?.draws) { calls += boats.draws; tris += boats.triangles; geoms++; }
      const vegetation = flora?.live ? flora.mod.stats?.() : null;
      const creatures = ground.get('creatures');
      const study = (creatures?.live && creatures.mod.info?.()) || {};
      calls += study.draws || 0; tris += study.tris || 0;
      if (study.bytes) geoms += 2;
      geoms++; // sky dome
      if (bed) geoms++;
      const climate = weather.info();
      if (climate.lines) { calls++; geoms++; }
      return { shadowSize: shadows.info(), haze: scene.fog && { near: scene.fog.near, far: scene.fog.far, colour: scene.fog.color.getHex() }, sky: sky.info(), weather: climate, study, vegetation, rivers, boats, homes, calls, triangles: Math.round(tris), geometries: geoms, plants, fungi, animals: renderedAnimals, budget: prof };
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
    clear() { releaseStudy(); clearContent(); dropAnimals(); recorder.clear(); structural = ''; ecology = ''; },
    dispose() {
      releaseStudy(); clearContent(); dropAnimals(); recorder.clear();
      weather.dispose(); sky.dispose(); sea.dispose();
      matTerrain.dispose(); matAnimal.dispose();
      scene.clear();
    }
  };
  return api;
}
