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
import { plantGeometry, fungusGeometry, animalGeometries, ANIMAL_PARTS } from './vis3d-models.js';
import { createFrameRecorder, FRAME_LIMITS } from './vis3d-frame-record.js';

const S = window.Vis3DSurface;
const SIZE = S.SIZE, CROP = S.CROP;
const PART_CAP = { body: 1, belly: 1, head: 1, eye: 2, leg: 4, tail: 1, fin: 3, wing: 2, beak: 1, trunk: 1, arm: 2, foot: 4, tooth: 2 }; // a horned body carries a pair: the tooth cap is two, not one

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
  let snap = null, P = null, k = -1, win = null, biome = null;
  let structural = '', ecology = '', terrainKey = '';
  let active = false, entering = 0, time = 0;
  let yaw = 0.62, pitch = 0.34, dist = 15.5, camDist = 15.5;
  let fogBase = 0.0105;   // the biome's own fog density; the entry wash scales it, never replaces it
  let washNow = 0;        // M5 R2 (B4): how much of the atmospheric entry wash is showing, 0..1
  const target = new THREE.Vector3();
  let terrain = null, water = null, plantMeshes = [], fungusMeshes = [], plantCache = new Map();
  /* M4: the plants shade the ground under them. The factor is computed from the same placements the instances use and
   * baked into the terrain's vertex colours, so a canopy scene has depth without a shadow map and without a draw call. */
  let shadePts = [];
  let animals = null; // { meshes: {type: InstancedMesh}, geos }
  const states = new Map();
  const specs = new Map();
  let lastPatch = null, renderedAnimals = 0, animalCap = 0, selected = null;
  /* Bounded, read-only record of what this frame submitted (vis3d-frame-record.js). Never consulted by rendering. */
  const recorder = createFrameRecorder(FRAME_LIMITS);
  const outM = new THREE.Matrix4(), partM = new THREE.Matrix4();
  /* VISUAL-004 M3: the thing the player tapped. A ring that faces the camera, placed where the ray met the organism. */
  const selMarker = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 6, 20),
    new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.9, depthTest: false }));
  selMarker.visible = false; selMarker.renderOrder = 6; scene.add(selMarker);
  const raycaster = new THREE.Raycaster();

  const color = c => new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255);
  const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();

  function setSky(prof) {
    scene.background = new THREE.Color(prof.skyLow[0] / 255, prof.skyLow[1] / 255, prof.skyLow[2] / 255);
    /* VISUAL-004 M3: atmospheric depth is the biome's (vis3d-surface-core biomeProfile), not one number for every world. */
    fogBase = prof.fogDensity || 0.0105;
    scene.fog = new THREE.FogExp2(new THREE.Color(prof.fog[0] / 255, prof.fog[1] / 255, prof.fog[2] / 255), fogBase);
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
    const wetGround = S.mix(biome.groundDark, [42, 78, 50], 0.45);
    const wetMix = Math.max(0, Math.min(0.25, ((biome.moisture === undefined ? 0.45 : biome.moisture) - 0.4) * 0.3));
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
      /* VISUAL-004 M3: wet ground reads darker and greener than dry ground of the same biome, so a coastline and a desert
       * of the same base colour no longer meet in the same shade. */
      if (y > 0.05 && wetMix > 0) base = S.mix(base, wetGround, wetMix);
      if (shadePts.length && y > -0.02) {
        let d = 0;
        for (let s = 0; s < shadePts.length; s++) {
          const q = shadePts[s], dx = x - q.x, dz = z - q.z, f = 1 - (dx * dx + dz * dz) / 2.4;
          if (f > 0) d += f;
        }
        if (d > 0) base = S.mix(base, [24, 32, 22], Math.min(0.3, d * 0.17)); // a canopy's own shade, baked into the ground
      }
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
    water.position.y = S.WATER_Y; // the same height the animal pose floats a body at (M5 R2, B2)
    water.frustumCulled = false;
    content.add(water);
    matWater.color.setRGB(biome.sea[0] / 255, biome.sea[1] / 255, biome.sea[2] / 255);
  }

  function formKey(sp) { return sp.id + ':' + JSON.stringify(sp.L || {}) + ':' + (sp.leafType || '') + ':' + (sp.mode || '') + ':' + (sp.diet || ''); }
  function specFor(sp) { let d = specs.get(sp.id); if (!d) { d = S.modelSpec(sp); specs.set(sp.id, d); } return d; }
  function geoFor(sp) {
    const key = formKey(sp), hit = plantCache.get(key); if (hit) return hit;
    const d = specFor(sp);
    const g = sp.fungus ? fungusGeometry(d, prof.leaf > 0.7 ? 1 : 0) : plantGeometry(d, prof.leaf > 0.7 ? 1 : 0);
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
    /* Remember where the plants stand so the terrain can be shaded under them (bounded: the nearest few hundred). */
    shadePts = [];
    for (const { list } of plantMeshes) for (const q of list) if (shadePts.length < 420) shadePts.push({ x: q.x, z: q.z });
    updatePlants(0);
    updateTerrain(false); // re-tint the ground now that the stands are known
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

  /**
   * VISUAL-004 M3 R2: one part's matrix, given the behaviour weights the simulation just produced. Legs swing in
   * diagonal pairs, feet follow the leg that carries them and only lift on the swing, the body bobs at twice the stride
   * and leans into a recorded turn. Every term is multiplied by the weight its state has eased to, so a walk becomes a
   * rest over a few frames rather than cutting between two poses. Nothing here invents behaviour: with every weight at
   * zero the animal stands exactly as its descriptor describes it.
   */
  function poseMatrix(p, pose, cat) {
    const w = pose.w || {}, walk = w.walk || 0, run = w.run || 0, graze = w.graze || 0,
      rest = w.rest || 0, fly = w.fly || 0, swim = w.swim || 0;
    const gait = pose.gait || 0, onGround = Math.max(walk, run), turn = S.clamp(pose.turn || 0, -3.2, 3.2);
    /* Diagonal pairs: front-left with back-right, front-right with back-left. The leg and the foot on that leg share the
     * offset, so a foot never slides out from under the limb that carries it. */
    const off = ((p.pos[0] > 0) !== (p.pos[2] > 0)) ? Math.PI : 0;
    const swing = Math.sin(gait + off);
    const stride = (0.1 + 0.16 * run) * onGround;
    let x = p.pos[0], y = p.pos[1], z = p.pos[2], rz = p.rot[2] || 0, ry = p.rot[1] || 0;
    if (cat === 'leg' || cat === 'foot') {
      x += swing * stride;
      y += Math.max(0, Math.cos(gait + off)) * 0.035 * onGround; // the swing foot lifts; the stance foot stays down
      rz += swing * 0.22 * onGround;
    }
    if (p.shape === 'body' || p.shape === 'belly' || p.shape === 'head') {
      y += Math.sin(gait * 2) * 0.02 * onGround;
      rz -= turn * 0.05; // the body banks into the heading change the simulation recorded
    }
    if (p.shape === 'tail') {
      ry += Math.sin(gait * 0.7) * 0.24 * onGround;
      ry -= turn * 0.06;
      ry += Math.sin(time * 0.9 + gait) * 0.1 * graze;
    }
    if (cat === 'head' || p.shape === 'beak' || p.shape === 'tooth' || p.shape === 'eye' || p.shape === 'trunk') {
      y -= 0.14 * graze; rz -= 0.5 * graze; // browsing: the head comes down to the ground
      y += 0.06 * rest; rz += 0.35 * rest;  // resting: the head tucks rather than drops
      ry += turn * 0.06;
    }
    if (p.shape === 'fin') {
      rz += Math.sin(gait * 1.2) * 0.16 * Math.max(onGround, swim);
      rz += Math.sin(gait * 1.5) * 0.1 * swim;
    }
    if (cat === 'wing') {
      rz += Math.sin(gait * 2.1 + z * 2) * 0.5 * fly; // flying flaps fast
      rz += 0.55 * (1 - fly);                         // on the ground the wings fold against the body
      y += Math.sin(gait * 2.1) * 0.02 * fly;
    }
    if (rest) {
      if (p.shape === 'body' || p.shape === 'belly') y += 0.02 * rest;
      if (cat === 'leg') rz += 1.05 * rest; // legs fold under a settled body
      else if (p.shape !== 'head') y -= 0.1 * rest;
    }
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
    if (patch !== lastPatch) { lastPatch = patch; states.clear(); if (selected && selected.agentId != null) { selected = null; selMarker.visible = false; } }
    /* The selected animal is re-found in this frame's patch: identity is the agent's, not the screen point it was tapped
     * at, so the ring and the panel stay with it while it walks. */
    if (selected && selected.agentId != null) selected.seen = false;
    /* The frame token ties these inputs to the matrices submitted below. */
    recorder.begin({ time, win, winKey: win ? S.reliefKey(win) : '', focus: k, tierCap: prof.animals, agents: alive });
    const counts = {};
    const group = new THREE.Matrix4(), c = new THREE.Color();
    for (const a of alive) {
      const slotA = recorder.agent(a);
      let st = states.get(a.id); if (!st) states.set(a.id, st = S.agentState());
      const pose = S.agentPose(st, a, snapDt, win);
      if (!pose) { recorder.outcome(slotA, 'invalid'); continue; }
      st.behaviour = pose.behaviour; // kept for the next tap, so a pick can name the recorded behaviour at once
      if (!pose.visible) { recorder.outcome(slotA, 'cropped'); continue; }
      const d = specFor(a.sp);
      if (!d) { recorder.outcome(slotA, 'nospec'); continue; }
      group.compose(pos.set(pose.x, pose.y + 0.02, pose.z), quat.setFromEuler(euler.set(0, pose.yaw, 0)), scl.set(1, 1, 1));
      const near = cam.position.distanceTo(pos) < 22; // distance-dependent detail: a far animal keeps its pose, not its motion
      /* M3 R2: the state the record reported is eased into the pose over about a fifth of a second. A far animal keeps
       * the pose it had; nothing is invented for it. */
      st.w = S.easeWeights(st.w, S.behaviourTargets(pose), snapDt);
      const w = near ? st.w : { walk: 0, run: 0, graze: 0, rest: 0, fly: 0, swim: 0 };
      const act = { gait: pose.phase, w, turn: pose.turn };
      if (selected && selected.agentId === a.id) {
        selected.seen = pose.visible;
        if (pose.visible) { selected.point = { x: pose.x, y: pose.y + 0.55, z: pose.z }; selected.behaviour = pose.behaviour; }
      }
      const tint = a.sick ? 0.72 : 1, base = d.color;
      c.setRGB(base[0] / 255 * tint, base[1] / 255 * tint, base[2] / 255 * tint);
      let wrote = 0, full = 0;
      for (let pi = 0; pi < d.parts.length; pi++) {
        const p = d.parts[pi];
        const cat = meshCategory(p.shape);
        const m = animals.meshes[cat]; if (!m) continue;
        const i = counts[cat] || 0; if (i >= m.instanceMatrix.count) { full++; continue; }
        outM.multiplyMatrices(group, poseMatrix(p, act, cat));
        m.setMatrixAt(i, outM);
        /* Remember whose instance this slot is, so a tap can name what it hit. */
        m.userData.slots = m.userData.slots || [];
        m.userData.slots[i] = { sp: a.sp, agentId: a.id };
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
    /* An organism that left the patch (died, moved out, or the tile changed) takes its selection with it. */
    if (selected && selected.agentId != null && !selected.seen) { selected = null; selMarker.visible = false; }
    const finished = {};
    for (const t of ANIMAL_PARTS) finished[t] = animals.meshes[t].count;
    recorder.meshCounts(finished);
  }

  /** What a tap hit, in the record's own terms: kingdom, name, form, behaviour and the traits that distinguish it. */
  function describe(sp, point, behaviour) {
    /* A tap only happens on a visible organism. An animal's behaviour comes from the pose the last frame used; before
     * that arrives the record says only what is certain, that it is in view. */
    const rec = S.organismRecord(sp, behaviour ? { behaviour } : sp && sp.animal ? { behaviour: 'In view' } : null);
    if (!rec) return null;
    return Object.assign({}, rec, { point: point || null, record: rec });
  }
  /** Keep the ring on the organism the player picked, at the size the current distance calls for. */
  function syncSelectionMarker() {
    if (!selected || !selected.point) { selMarker.visible = false; return; }
    selMarker.visible = true;
    selMarker.position.set(selected.point.x, selected.point.y, selected.point.z);
    selMarker.quaternion.copy(cam.quaternion);
    selMarker.scale.setScalar(S.clamp(cam.position.distanceTo(selMarker.position) * 0.06, 0.35, 2.5));
  }
  function pickOrganism(ndcX, ndcY) {
    if (!active || !finishable()) return null;
    const targets = [];
    for (const m of plantMeshes) targets.push(m.mesh);
    for (const m of fungusMeshes) targets.push(m.mesh);
    if (animals) for (const t of ANIMAL_PARTS) if (animals.meshes[t].count > 0) targets.push(animals.meshes[t]);
    if (!targets.length) return null;
    raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), cam);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit) { selMarker.visible = false; selected = null; return null; }
    const o = hit.object;
    const slot = o.userData.slots ? o.userData.slots[hit.instanceId] : null;
    const sp = slot ? slot.sp : (o.userData.list && o.userData.list[hit.instanceId] ? o.userData.list[hit.instanceId].sp : null);
    const known = slot && slot.agentId != null && states.get(slot.agentId) ? states.get(slot.agentId).behaviour : null;
    const info = describe(sp, { x: hit.point.x, y: hit.point.y, z: hit.point.z }, known);
    if (!info) { selMarker.visible = false; selected = null; return null; }
    /* An animal is tracked by its agent id from here on; a plant or fungus stays where it was found. */
    selected = Object.assign(info, { point: { x: hit.point.x, y: hit.point.y, z: hit.point.z }, agentId: slot && slot.agentId != null ? slot.agentId : null, seen: true });
    syncSelectionMarker();
    return selected;
  }
  const finishable = () => !!(terrain || plantMeshes.length || animalGroup.children.length);

  function setStructural(sn) {
    P = sn.planet; k = sn.focus; tier = sn.tier || 'high'; prof = S.tierProfile(tier);
    biome = S.biomeProfile(P.biome[k], sn.biomes);
    win = S.terrainWindow(P, k, prof.grid);
    setSky(biome);
    clearContent(true);
    selMarker.visible = false;
    selected = null;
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

  /* M5.4: the plane's own atmosphere, derived once per structural change from the same planetLook the globe uses, so the
   * ground haze and the globe's limb are the same air rather than two guesses. */
  let lookCache = { key: '', look: null };
  function planetLookNow() {
    const PR = window.Presentation;
    if (!PR || !P) return null;
    const p = (P.p || {}), st = P.stats || {};
    const key = [p.seed, p.pressure, p.day, st.meanT, st.ocean, st.ice, st.cloud].join('~');
    if (lookCache.key !== key) lookCache = { key, look: PR.planetLook(p, st) };
    return lookCache.look;
  }

  function updateSky() {
    /*
     * M5.4: one sun for orbit and ground. vis3d.js passes the star's direction in this world's own frame
     * (`snapshot.sunLocal`), derived from the rotation the globe is actually drawn with; presentation.sunOver turns it
     * into the star's height and bearing over the cell the player is standing on. So descending onto the day side lands
     * in daylight, the terminator lands at sunrise, and the night side is night — because it is the same star, not
     * because two clocks happen to agree. A snapshot without the field falls back to the old presentation cycle, which
     * still never claims to be the record's actual time of day.
     */
    const PR = window.Presentation, K = snap && snap.focus >= 0 ? snap.focus : -1;
    let star = null;
    if (PR && snap && snap.sunLocal && P && K >= 0) {
      const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
      const lon = ((K % W) + 0.5) / W * Math.PI * 2, lat = (0.5 - (((K / W) | 0) + 0.5) / H) * Math.PI;
      star = PR.sunOver(snap.sunLocal, lon, lat);
    }
    const day = (time / 72) % 1, up = Math.sin((day - 0.25) * Math.PI * 2);
    const level = star ? star.daylight : S.clamp(0.5 + up * 0.5, 0, 1);      // 0 night .. 1 noon
    const warm = star ? S.clamp(star.warm, 0, 1) : S.clamp(1 - Math.abs(up) * 2.4, 0, 1);
    const lit = S.clamp(0.22 + level * 1.5, 0.1, 1.4), night = S.clamp(1 - lit * 1.15, 0, 0.82);
    const hi0 = S.mix(biome.skyLow, biome.skyTop, level), lo = S.mix(biome.skyLow, [12, 16, 30], night * 0.7);
    /* M4: a sunrise/sunset tint at the horizon of the sky itself, and a warmer star at the same moment. */
    const hiBase = S.mix(hi0, [238, 156, 96], warm * 0.38);
    /* M5.4: horizon haze is the planet's own atmosphere colour, so the ground horizon and the globe's limb agree. */
    const look = planetLookNow();
    /* M5 R2 (B4): the descent starts inside the air. For the length of the entry swoop the sky is washed toward the
     * planet's own atmosphere colour and the haze is thicker, then both clear. It is a presentation wash over an
     * existing camera move, not a claim that the surface is reached continuously — the globe and the ground are still
     * two representations, and this shortens the jump between them without pretending they are one. */
    washNow = 1 - S.smooth(0, 1, Math.min(1, entering));
    const hi = look ? S.mix(hiBase, look.haze, 0.55 * washNow) : hiBase;
    const fogCol = look ? S.mix(lo, look.haze, 0.14 + 0.2 * (1 - night)) : lo;
    scene.background.setRGB(hi[0] / 255, hi[1] / 255, hi[2] / 255);
    sun.color.setRGB(1, 0.95 - 0.1 * warm, 0.85 - 0.3 * warm);
    if (scene.fog) {
      scene.fog.color.setRGB(fogCol[0] / 255, fogCol[1] / 255, fogCol[2] / 255);
      scene.fog.density = fogBase * (1 + 1.8 * washNow);
    }
    sun.intensity = 0.3 + 2.2 * lit;
    hemi.intensity = 0.28 + 0.6 * lit;
    hemi.color.setRGB(hi[0] / 255, hi[1] / 255, hi[2] / 255);
    hemi.groundColor.setRGB(biome.ground[0] / 255, biome.ground[1] / 255, biome.ground[2] / 255);
    if (star) {
      /* The star's bearing on this patch, in the patch's own frame (0 = north, +east), with its height above the
       * horizon. A light placed this way is the same star the globe is lit by, and moves with the world's turn. */
      const elev = Math.max(0.06, Math.min(1, star.height));
      const horiz = Math.max(6, 40 * Math.sqrt(Math.max(0, 1 - elev * elev)));
      sun.position.set(target.x + Math.sin(star.azimuth) * horiz, target.y + Math.max(6, 40 * elev), target.z - Math.cos(star.azimuth) * horiz);
    } else {
      const sd = (snap && snap.sun) || { x: 0.6, y: 0.7, z: 0.4 };
      sun.position.set(sd.x * 40, Math.max(8, sd.y * 40), sd.z * 40);
    }
    if (water) matWater.opacity = 0.78 + 0.025 * Math.sin(time * 0.8);
  }

  function updateCamera(dt) {
    if (entering < 1) entering = Math.min(1, entering + dt / 1.15);
    /* M5 R2 (B4): the swoop starts on the heading the globe handed over, not 31 degrees off it. The old offset turned
     * the descent into a swing followed by a correction; the entry now arrives where the player was looking. */
    const t = S.smooth(0, 1, entering), d0 = 60, p0 = 1.28, y0 = yaw;
    camDist = S.lerp(d0, dist, t);
    const pp = S.lerp(p0, pitch, t), yy = S.lerp(y0, yaw, t);
    const cp = Math.cos(pp);
    cam.position.set(target.x + camDist * cp * Math.sin(yy), target.y + camDist * Math.sin(pp), target.z + camDist * cp * Math.cos(yy));
    cam.lookAt(target);
  }

  const api = {
    enter(sn, pose) {
      snap = sn || snap; active = true; entering = 0; time = 0;
      /* M5.2: the descent inherits the globe camera's heading (presentation.descentPose), so the horizon the player was
       * flying toward is the horizon ahead of them on the ground. Without a pose the old fixed north-west view stands. */
      yaw = pose && Number.isFinite(pose.yaw) ? pose.yaw : 0.62;
      pitch = pose && Number.isFinite(pose.pitch) ? pose.pitch : 0.34;
      dist = 15.5;
      if (sn && sn.focus >= 0) { setStructural(sn); updateSky(); updateCamera(0); }
    },
    exit() { active = false; clearContent(true); dropAnimals(); recorder.clear(); if (scene.fog) { /* keep the scene for the next entry */ } structural = ''; ecology = ''; },
    frame(sn, dt) {
      if (!sn || !sn.planet || !(sn.focus >= 0)) return;
      snap = sn; time += Math.min(0.1, dt || 0.016);
      const key = S.surfaceStructureKey(sn.planet, sn.focus, sn.tier || 'high');
      if (key !== structural || !terrain) setStructural(sn);
      else syncEcology(sn);
      updateSky();
      updatePlants(dt);
      updateAnimals(dt);
      syncSelectionMarker();
      updateCamera(dt);
    },
    render(renderer) { renderer.render(scene, cam); },
    resize(w, h) { cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); },
    orbit(dx, dy) { yaw -= dx * 0.005; pitch = S.clamp(pitch + dy * 0.004, 0.04, 1.18); },
    zoom(f) {
      if (f < 1 && dist <= 7.06) return 'out';
      dist = S.clamp(dist / f, 7, 30);
      return null;
    },
    /** VISUAL-004 M3: name the organism under a screen point, in normalised device coordinates. */
    pick(ndcX, ndcY) { return pickOrganism(ndcX, ndcY); },
    /** The organism the player picked, as the observation panel shows it (null when nothing is selected). */
    selection() { return selected; },
    /** Clear the selection (the panel's close button), so a player can dismiss it without tapping empty sky. */
    clearSelection() { selected = null; selMarker.visible = false; },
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
      return { calls, triangles: Math.round(tris), geometries: geoms, plants: plantMeshes.reduce((a, m) => a + m.list.length, 0), fungi: fungusMeshes.reduce((a, m) => a + m.list.length, 0), animals: renderedAnimals, budget: prof, selected, fogDensity: biome ? biome.fogDensity : null, entering: +entering.toFixed(3), entryWash: +washNow.toFixed(3) };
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
    dispose() {
      clearContent(true); dropAnimals(); recorder.clear();
      matTerrain.dispose(); matPlant.dispose(); matFungus.dispose(); matWater.dispose(); matAnimal.dispose();
      scene.clear();
    }
  };
  return api;
}
