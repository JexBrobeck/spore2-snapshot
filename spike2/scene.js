/* spike2/scene.js — VISUAL-008 M6 Spike 2: the navigable 3D landscape (browser only).
 *
 * This module is the only place in Spike 2 that owns a GPU. It takes the pure modules — planet.js (geography),
 * terrain.js (chunked LOD), Spike 1's content/budget/present (population rules) and pop3d.js (3D placement) — and
 * turns them into Three.js objects. Nothing here decides where an organism stands: it asks the rules and uploads the
 * answer.
 *
 * Architecture:
 *   terrain      one Mesh for the camera-centred geodesic disc terrain.js builds; a single indexed surface, so
 *                there is no internal seam for a crack to open at, and rebuilt only on a cell crossing.
 *   population   one InstancedMesh per (kind, species) for individual plants/fungi, one for stand clumps, one for
 *                distant cards; rebuilt only when the population actually changed (dirty signature).
 *   animals      the 13 shared production part geometries, instanced once and refilled each frame from a live
 *                CloseUp patch anchored where the observer is standing.
 *   resources    every geometry, material and mesh is registered; disposal is counted and checked after replacement.
 *
 * Frame statistics are measured here (rAF interval and CPU time around update+render) and are clearly labelled as this
 * page's own numbers on this machine. They are not a hardware claim.
 */
import * as THREE from '../vendor/three/three.module.min.js';
import { plantGeometry, fungusGeometry, animalGeometries, ANIMAL_PARTS } from '../vis3d-models.js';
import { createCrownBuilder } from './crowns.js';

const S = window.Vis3DSurface;
const PL = window.SpikePlanet;
const T = window.SpikeTerrain;
const P3 = window.SpikePop3D;
const LOD = window.SpikeLod;
const CONTENT = window.SpikeContent;
const BUDGET = window.SpikeBudget;
const PRESENT = window.SpikePresent;
const W6 = window.SpikeWorld;

const PART_CAP = { body: 1, belly: 1, head: 1, eye: 2, leg: 4, tail: 1, fin: 3, wing: 2, beak: 1, trunk: 1, arm: 2, foot: 4, tooth: 2 };
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function formKey(sp) {
  return [sp.id, JSON.stringify(sp.L || {}), sp.leafType || '', sp.mode || '', sp.diet || '', sp.animal ? 'a' : sp.fungus ? 'f' : 'p'].join(':');
}
function speciesColor(sp) {
  const c = (sp && sp.color) || [120, 150, 110];
  return new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255);
}

export function createLandscape(opts) {
  const o = opts || {};
  const canvas = o.canvas;
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 700);
  const crownGeometry = createCrownBuilder(THREE);
  const terrainGroup = new THREE.Group();
  const plantGroup = new THREE.Group();
  const standGroup = new THREE.Group();
  const cardGroup = new THREE.Group();
  const animalGroup = new THREE.Group();
  scene.add(terrainGroup, plantGroup, standGroup, cardGroup, animalGroup);

  let cardGeo = null, cardTex = null;
  const matTerrain = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matPlant = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matFungus = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matCard = new THREE.MeshLambertMaterial({ vertexColors: true, map: cardTexture(), side: THREE.DoubleSide, alphaTest: 0.38, transparent: false });
  const matAnimal = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matWater = new THREE.MeshLambertMaterial({ color: 0x2e6f96, transparent: true, opacity: 0.78, depthWrite: false });
  const materials = [matTerrain, matPlant, matFungus, matCard, matAnimal, matWater];

  const sun = new THREE.DirectionalLight(0xfff2dc, 1.35);
  const hemi = new THREE.HemisphereLight(0x9fb9d8, 0x55603f, 0.75);
  const ambient = new THREE.AmbientLight(0x93a7bb, 0.55);
  scene.add(sun, hemi, ambient);

  /* ---------------------------------------------------------------- state ------------------------------------- */
  let P = o.P, W = P.W, H = P.H;
  let tier = o.tier || 'high';
  let demo = {
    seed: (P.p && P.p.seed) || 0,
    cells: 1, ringRadius: 8,
    terrainSegments: 192, terrainBudgetMs: 8,
    candidateBudget: 12000, detailMaxDist: 12,
    presentationBudget: 2000,
    nearMax: 2.5, midMax: 5.5,
    patchWindow: 9
  };
  if (o.config) Object.assign(demo, o.config);

  const walker = PL.createWalker({ lon: 0, lat: 0, heading: 0, alt: PL.EYE_GROUND });
  let lodWalker = LOD.createWalker({ cells: demo.cells, radius: demo.ringRadius, W: W, H: H, margin: 1, cx: 0, cy: 0 });
  let gen = CONTENT.createGenerator({
    P: P, surface: S, world: W6, cells: demo.cells, tier: tier, budgetMs: 4,
    candidateBudget: demo.candidateBudget, detailMaxDist: demo.detailMaxDist
  });
  const terrain = T.createTerrain({ P: P, S: S, segments: demo.terrainSegments, budgetMs: demo.terrainBudgetMs });

  let levels = null, lastSignature = '', lastFocusKey = '', settledAt = null, idleSince = null;
  let presentationBudget = demo.presentationBudget, candidateBudget = demo.candidateBudget, detailMaxDist = demo.detailMaxDist;
  let showBands = false;
  let populationMs = 0, rankMs = 0, generationMs = 0;
  let populationInfo = { instances: 0, standInstances: 0, cards: 0, triangles: 0, geometryBytes: 0 };
  let terrainMs = 0, lastTerrainBuildMs = 0;

  let terrainMesh = null;
  const geoCache = new Map();
  const resources = { created: 0, disposed: 0 };
  const track = obj => { resources.created++; if (obj) obj.userData = Object.assign({}, obj.userData, { tracked: true }); return obj; };
  function disposeObject(obj, disposeGeometry) {
    if (!obj) return;
    if (obj.isInstancedMesh) obj.dispose();
    if (disposeGeometry && obj.geometry) obj.geometry.dispose();
    resources.disposed++;
  }

  /* Population meshes (instanced) are recreated on population change; their geometries are shared and cached. */
  const plantMeshes = [], standMeshes = [];
  let cardMesh = null;
  let animal = null; /* { meshes, counts, capacity } */
  let patch = null, patchAnchor = null, patchMs = 0, patchAge = 0;

  /* ---------------------------------------------------------------- terrain meshes ---------------------------- */
  /**
   * The disc is one indexed mesh in planet coordinates: every ring shares its vertices with the ring inside it, so the
   * surface is continuous by construction. Released explicitly when the disc is rebuilt and when the world is replaced.
   */
  function syncTerrainMesh() {
    const rec = terrain.record();
    if (!rec) return 0;
    if (terrainMesh && terrainMesh.userData.version === rec.version) return 0;
    if (terrainMesh) { terrainGroup.remove(terrainMesh); terrainMesh.geometry.dispose(); resources.disposed++; terrainMesh = null; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(rec.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(rec.nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(rec.col, 3));
    g.setIndex(new THREE.BufferAttribute(rec.idx, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, matTerrain);
    mesh.frustumCulled = false;
    mesh.userData.version = rec.version;
    terrainGroup.add(mesh);
    terrainMesh = mesh;
    track(g);
    resources.created++;
    return 1;
  }
  function clearTerrainMesh() {
    if (!terrainMesh) return false;
    terrainGroup.remove(terrainMesh);
    terrainMesh.geometry.dispose();
    terrainMesh = null;
    resources.disposed++;
    return true;
  }

  /* ---------------------------------------------------------------- sky and sea ------------------------------ */
  let sky = null, sea = null;
  function buildSkyAndSea() {
    const g = new THREE.SphereGeometry(PL.R_PLANET * 3.4, 32, 20);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    const top = [0.26, 0.42, 0.66], low = [0.72, 0.79, 0.84];
    for (let i = 0; i < n; i++) {
      const y = g.attributes.position.getY(i) / (PL.R_PLANET * 3.4);
      const f = clamp(y * 1.4 + 0.45, 0, 1);
      col[i * 3] = low[0] + (top[0] - low[0]) * f;
      col[i * 3 + 1] = low[1] + (top[1] - low[1]) * f;
      col[i * 3 + 2] = low[2] + (top[2] - low[2]) * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    sky.frustumCulled = false;
    scene.add(sky);
    track(g);
    /* Sea level sits a little below the recorded coast so the waterline does not z-fight with the shore. */
    const sg = new THREE.SphereGeometry(PL.R_PLANET - 0.06, 128, 64);
    sea = new THREE.Mesh(sg, matWater);
    sea.frustumCulled = false;
    sea.renderOrder = -1;
    scene.add(sea);
    track(sg);
    scene.fog = new THREE.FogExp2(new THREE.Color(0.62, 0.70, 0.74), 0.016);
  }

  /* ---------------------------------------------------------------- population ------------------------------- */
  function geoFor(sp, detail) {
    const key = formKey(sp) + ':' + detail;
    const hit = geoCache.get(key);
    if (hit) return hit;
    const desc = S.modelSpec(sp);
    if (!desc) return null;
    /* Trees get the spike's volumetric crown; fungi and non-tree plants keep the production model exactly. */
    const geo = sp.fungus ? fungusGeometry(desc, detail) : desc.type === 'tree' ? crownGeometry(desc, detail) : plantGeometry(desc, detail);
    if (!geo) return null;
    geo.userData = { triangles: geo.attributes.position.count / 3 };
    geoCache.set(key, geo);
    track(geo);
    return geo;
  }
  function clearPopulationMeshes() {
    for (const m of plantMeshes) { plantGroup.remove(m); m.dispose(); resources.disposed++; }
    for (const m of standMeshes) { standGroup.remove(m); m.dispose(); resources.disposed++; }
    plantMeshes.length = 0; standMeshes.length = 0;
    if (cardMesh) { cardGroup.remove(cardMesh); cardMesh.dispose(); resources.disposed++; cardMesh = null; }
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = new THREE.Vector3(), _c = new THREE.Color();
  const _e = new THREE.Euler();

  function placeInstance(mesh, i, item, scaleMul, tint) {
    _up.set(item.x, item.y, item.z).normalize();
    _qa.setFromUnitVectors(Y_AXIS, _up);
    _qy.setFromAxisAngle(Y_AXIS, item.yaw || 0);
    _q.copy(_qa).multiply(_qy);
    _p.set(item.x, item.y, item.z);
    _s.setScalar((item.scale || 1) * (scaleMul || 1));
    _m.compose(_p, _q, _s);
    mesh.setMatrixAt(i, _m);
    if (tint) mesh.setColorAt(i, tint);
  }

  /**
   * Turn pop3d's groups into instanced meshes. Each species is one draw call per level; every instance is placed by
   * the same quaternion composition (up from the planet's centre, then the placement's own yaw), so a plant that
   * moves from individual to stand keeps its position and its orientation.
   */
  function applyLayer(layer) {
    clearPopulationMeshes();
    const bandColors = {
      near: new THREE.Color(0.45, 0.95, 0.55),
      stand: new THREE.Color(1.0, 0.78, 0.30),
      far: new THREE.Color(0.65, 0.75, 1.0)
    };
    let tris = 0;
    for (const g of layer.near) {
      const geo = geoFor(g.sp, 1);
      if (!geo || !g.items.length) continue;
      const mesh = new THREE.InstancedMesh(geo, g.kind === 'plant' ? matPlant : matFungus, g.items.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.frustumCulled = false;
      const base = speciesColor(g.sp);
      for (let i = 0; i < g.items.length; i++) {
        const tint = base.clone().multiplyScalar(showBands ? 1 : 0.92 + 0.16 * ((i * 37) % 100) / 100);
        placeInstance(mesh, i, g.items[i], 1, showBands ? bandColors.near : tint);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      plantGroup.add(mesh); plantMeshes.push(mesh); resources.created++;
      tris += (geo.userData.triangles || 0) * g.items.length;
    }
    for (const g of layer.stands) {
      const geo = geoFor(g.sp, 0);
      if (!geo || !g.items.length) continue;
      const mesh = new THREE.InstancedMesh(geo, g.kind === 'plant' ? matPlant : matFungus, g.items.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.frustumCulled = false;
      const base = speciesColor(g.sp);
      for (let i = 0; i < g.items.length; i++) {
        const tint = base.clone().multiplyScalar(g.residual ? 0.78 : 0.9 + 0.1 * ((i * 23) % 100) / 100);
        placeInstance(mesh, i, g.items[i], 1, showBands ? bandColors.stand : tint);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      standGroup.add(mesh); standMeshes.push(mesh); resources.created++;
      tris += (geo.userData.triangles || 0) * g.items.length;
    }
    if (layer.distant.length) {
      const geo = cardGeometry();
      cardMesh = new THREE.InstancedMesh(geo, matCard, layer.distant.length);
      cardMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      cardMesh.frustumCulled = false;
      for (let i = 0; i < layer.distant.length; i++) {
        const d = layer.distant[i];
        _up.set(d.x, d.y, d.z).normalize();
        _qa.setFromUnitVectors(Y_AXIS, _up);
        _p.set(d.x, d.y, d.z);
        _s.set(d.width, d.height, d.width);
        _m.compose(_p, _qa, _s);
        cardMesh.setMatrixAt(i, _m);
        cardMesh.setColorAt(i, showBands ? bandColors.far : speciesColor(d.sp));
      }
      if (cardMesh.instanceColor) cardMesh.instanceColor.needsUpdate = true;
      cardMesh.instanceMatrix.needsUpdate = true;
      cardGroup.add(cardMesh); resources.created++;
      tris += 4 * layer.distant.length;
    }
    populationInfo = {
      instances: layer.counts.nearItems, standInstances: layer.counts.standItems, cards: layer.counts.distantCards,
      groups: { near: layer.near.length, stands: layer.stands.length, distant: layer.distant.length },
      triangles: Math.round(tris), geometryBytes: [...geoCache.values()].reduce((a, g) => a + g.attributes.position.array.byteLength, 0)
    };
  }

  /**
   * The distant representation: crossed cards carrying a canopy cut-out, tinted by the species' own colour. It is a
   * silhouette of vegetation, not a new species — the same convention the proposal described. The cut-out is drawn as
   * an opaque alpha-tested clump instead of a solid quad so a far coast reads as woodland rather than as flat sheets.
   */
  function cardTexture() {
    if (cardTex) return cardTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    const blobs = [[64, 92, 27], [46, 74, 22], [83, 77, 20], [62, 57, 25], [70, 40, 16], [52, 44, 14]];
    for (const b of blobs) {
      const grd = g.createRadialGradient(b[0], b[1], b[2] * 0.15, b[0], b[1], b[2]);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.72, 'rgba(255,255,255,0.92)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(b[0], b[1], b[2], 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fillRect(60, 98, 7, 26);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 1;
    cardTex = t;
    return t;
  }
  function cardGeometry() {
    if (cardGeo) return cardGeo;
    /* Three quads through the same vertical axis, so the clump has volume from every bearing. Unit footprint (x/z in
     * [-0.5, 0.5], y in [0, 1]) is scaled by the instance matrix. */
    const quads = [
      [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]],
      [[0, 0, -0.5], [0, 0, 0.5], [0, 1, 0.5], [0, 1, -0.5]],
      [[-0.5, 0, -0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, -0.5]]
    ];
    const pos = [], col = [], uv = [], idx = [];
    const low = 0.34, high = 1.0;
    let v = 0;
    for (const q of quads) {
      for (let k = 0; k < 4; k++) {
        pos.push(q[k][0], q[k][1], q[k][2]);
        const c = q[k][1] === 0 ? low : high;
        col.push(c, c, c);
      }
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      v += 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    cardGeo = g;
    return g;
  }

  /* ---------------------------------------------------------------- animals ---------------------------------- */
  function ensureAnimalMeshes() {
    if (animal) return animal;
    const geos = animalGeometries(tier);
    const meshes = {}, counts = { max: 0 };
    const capacity = 260;
    for (const type of ANIMAL_PARTS) {
      const cap = 8 + capacity * (PART_CAP[type] || 1);
      const m = new THREE.InstancedMesh(geos[type], matAnimal, cap);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      animalGroup.add(m);
      meshes[type] = m;
      counts[type] = 0;
      resources.created++;
    }
    animal = { meshes: meshes, counts: counts, geometries: geos, capacity: capacity };
    return animal;
  }
  function clearAnimals() {
    if (!animal) return;
    for (const type of ANIMAL_PARTS) { animalGroup.remove(animal.meshes[type]); animal.meshes[type].dispose(); resources.disposed++; }
    for (const type of ANIMAL_PARTS) animal.geometries[type].dispose();
    animal = null;
  }
  function dropPatch() { patch = null; patchAnchor = null; patchAge = 0; }

  function ensurePatch(dt) {
    const cell = PL.cellIndex(walker, W, H);
    if (!patch || !patchAnchor) {
      if (!window.CloseUp || !window.CloseUp.Patch) return;
      const t0 = performance.now();
      try { patch = new window.CloseUp.Patch(P, cell.j * W + cell.i); } catch (e) { patch = null; }
      patchMs = performance.now() - t0;
      patchAnchor = { i: cell.i, j: cell.j };
      patchAge = 0;
    } else {
      const dLon = Math.abs(PL.wrapDelta((cell.i + 0.5) / W * PL.TAU - Math.PI, (patchAnchor.i + 0.5) / W * PL.TAU - Math.PI)) * W / PL.TAU;
      const dLat = Math.abs(cell.j - patchAnchor.j);
      if (Math.hypot(dLon, dLat) > 2.5) {
        if (!window.CloseUp || !window.CloseUp.Patch) return;
        const t0 = performance.now();
        try { patch = new window.CloseUp.Patch(P, cell.j * W + cell.i); } catch (e) { patch = null; }
        patchMs = performance.now() - t0;
        patchAnchor = { i: cell.i, j: cell.j };
        patchAge = 0;
      }
    }
    if (patch) {
      patchAge += dt;
      const step = Math.min(dt, 0.05);
      try { patch.step(step); } catch (e) { /* a patch failure must not stop the landscape */ }
    }
  }

  const animalInfo = { alive: 0, drawn: 0, cropped: 0, parts: 0, species: 0, behaviour: {} };
  function updateAnimals(dt) {
    ensurePatch(dt);
    animalInfo.alive = 0; animalInfo.parts = 0; animalInfo.behaviour = {};
    if (!patch) { if (animal) for (const t of ANIMAL_PARTS) { animal.meshes[t].count = 0; } return; }
    const set = P3.animalInstances({ P: P, S: S, PL: PL, radius: PL.R_PLANET, patch: patch, anchor: patchAnchor, windowCells: demo.patchWindow, time: clockTime });
    animalInfo.drawn = set.drawn; animalInfo.cropped = set.cropped; animalInfo.alive = set.animals.length;
    animalInfo.species = new Set(set.animals.map(a => a.sid)).size;
    if (!set.animals.length) { if (animal) for (const t of ANIMAL_PARTS) { animal.meshes[t].count = 0; } return; }
    const A = ensureAnimalMeshes();
    const counts = {};
    const animalMatrix = new THREE.Matrix4(), partMatrix = new THREE.Matrix4();
    for (const a of set.animals) {
      _up.set(a.pos[0], a.pos[1], a.pos[2]).normalize();
      _qa.setFromUnitVectors(Y_AXIS, _up);
      _qy.setFromAxisAngle(Y_AXIS, a.yaw || 0);
      _q.copy(_qa).multiply(_qy);
      animalMatrix.compose(_p.set(a.pos[0], a.pos[1], a.pos[2]), _q, _s.set(1, 1, 1));
      const base = speciesColor(a.sp);
      animalInfo.behaviour[a.behaviour] = (animalInfo.behaviour[a.behaviour] || 0) + 1;
      for (const part of a.partList) {
        const mesh = A.meshes[part.cat];
        if (!mesh) continue;
        const i = counts[part.cat] || 0;
        if (i >= mesh.instanceMatrix.count) continue;
        _e.set(part.rot[0] || 0, part.rot[1] || 0, part.rot[2] || 0);
        partMatrix.compose(_p.set(part.pos[0], part.pos[1], part.pos[2]), _q.setFromEuler(_e), _s.set(part.scale[0], part.scale[1], part.scale[2]));
        _m.multiplyMatrices(animalMatrix, partMatrix);
        mesh.setMatrixAt(i, _m);
        const fixed = part.cat === 'eye' || part.cat === 'beak' || part.cat === 'foot' || part.cat === 'tooth';
        mesh.setColorAt(i, fixed ? _c.setRGB(1, 1, 1) : base);
        counts[part.cat] = i + 1;
        animalInfo.parts++;
      }
    }
    for (const t of ANIMAL_PARTS) {
      const m = A.meshes[t];
      m.count = Math.min(counts[t] || 0, m.instanceMatrix.count);
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  /* ---------------------------------------------------------------- streaming --------------------------------- */
  function focusCell() { return PL.cellIndex(walker, W, H); }
  function focusKey() { const c = focusCell(); return c.i + ',' + c.j; }

  function syncFocus(force) {
    const key = focusKey();
    if (!force && key === lastFocusKey) return false;
    lastFocusKey = key;
    const c = focusCell();
    lodWalker.step(c.i - lodWalker.focus().cx, c.j - lodWalker.focus().cy);
    const wanted = lodWalker.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
    const frac = PL.cellOfWalker(walker, W, H);
    gen.refocus(wanted, { x: frac.i, y: frac.j });
    gen.plan(wanted, { x: frac.i, y: frac.j });
    settledAt = null; idleSince = null;
    return true;
  }

  function contentSignature() {
    const c = gen.counts(), ws = lodWalker.stats();
    return [c.epoch, c.cellsBuilt, c.total, c.aggregates, presentationBudget, candidateBudget, detailMaxDist,
      lastFocusKey, gen.pending(), ws.rebands, ws.settled, demo.nearMax, demo.midMax, showBands].join('|');
  }

  function stepContent(force) {
    const t0 = performance.now();
    if (gen.pending()) gen.step(4);
    generationMs = performance.now() - t0;
    const sig = contentSignature();
    if (!force && sig === lastSignature && levels) return;
    lastSignature = sig;
    const cells = gen.cells();
    const t1 = performance.now();
    const ranked = BUDGET.rankCells(cells, presentationBudget);
    rankMs = performance.now() - t1;
    const t2 = performance.now();
    const pres = PRESENT.build({
      cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand,
      previous: levels ? levels.levels : null, nearMax: demo.nearMax, midMax: demo.midMax
    });
    levels = pres;
    const layer = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual, intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters });
    applyLayer(layer);
    populationMs = performance.now() - t2;
  }

  /** Bring the ground under the observer up to date. The disc rebuilds itself only on a cell crossing. */
  function syncTerrain() {
    const c = focusCell();
    const t0 = performance.now();
    const res = terrain.update({ i: c.i, j: c.j });
    if (res.built) { syncTerrainMesh(); lastTerrainBuildMs = res.ms; }
    terrainMs = performance.now() - t0;
    return res;
  }

  /* ---------------------------------------------------------------- camera and input ------------------------ */
  const input = { forward: 0, strafe: 0, turn: 0, pitch: 0, rise: 0, run: false };
  let clockTime = 0, disposedWorlds = 0;

  function updateCamera() {
    const f = PL.walkerFrame(S, P, walker);
    camera.position.set(f.position.x, f.position.y, f.position.z);
    camera.up.set(f.up.x, f.up.y, f.up.z);
    const cp = Math.cos(walker.pitch), sp = Math.sin(walker.pitch);
    _p.set(
      camera.position.x + f.forward.x * cp * 30 + f.up.x * sp * 30,
      camera.position.y + f.forward.y * cp * 30 + f.up.y * sp * 30,
      camera.position.z + f.forward.z * cp * 30 + f.up.z * sp * 30
    );
    camera.lookAt(_p);
    /* The sun follows the local sky so a walker always has a lit landscape instead of a world that turns dark. */
    sun.position.set(camera.position.x + f.up.x * 60 + 25, camera.position.y + f.up.y * 60 + 25, camera.position.z + f.up.z * 60 + 25);
    sun.target.position.copy(camera.position);
    sun.target.updateMatrixWorld();
    if (sea) matWater.opacity = 0.74 + 0.03 * Math.sin(clockTime * 0.6);
  }

  function move(dt) {
    const turnRate = 1.7;
    walker.heading = PL.wrapLon(walker.heading + input.turn * turnRate * dt);
    walker.pitch = clamp(walker.pitch + input.pitch * 1.1 * dt, -1.35, 1.25);
    if (input.rise) walker.alt = clamp(walker.alt + input.rise * 2.2 * dt, 0, PL.EYE_HIGH);
    const speed = (input.run ? 9 : 3.2) * dt;
    if (input.forward || input.strafe) PL.walk(S, P, walker, input.forward, input.strafe, speed);
  }

  /* ---------------------------------------------------------------- frame statistics ------------------------- */
  const frames = { intervals: [], cpu: [], max: 240 };
  function recordFrame(interval, cpu) {
    frames.intervals.push(interval); frames.cpu.push(cpu);
    if (frames.intervals.length > frames.max) { frames.intervals.shift(); frames.cpu.shift(); }
  }
  function pct(arr, p) {
    if (!arr.length) return null;
    const a = arr.slice().sort((x, y) => x - y);
    return a[Math.min(a.length - 1, Math.max(0, Math.round((p / 100) * (a.length - 1))))];
  }
  function frameStats() {
    const i = frames.intervals, c = frames.cpu;
    return {
      samples: i.length,
      interval: { p50: pct(i, 50), p95: pct(i, 95), p99: pct(i, 99), worst: i.length ? i[i.length - 1] : null },
      cpu: { p50: pct(c, 50), p95: pct(c, 95), p99: pct(c, 99), worst: c.length ? Math.max.apply(null, c) : null },
      last: i.length ? i[i.length - 1] : null
    };
  }
  function resetFrames() { frames.intervals.length = 0; frames.cpu.length = 0; }

  /* ---------------------------------------------------------------- public API ------------------------------- */
  let running = true, lastNow = 0, frameCount = 0;

  function frame(dt) {
    const t0 = performance.now();
    clockTime += dt;
    move(dt);
    syncFocus(false);
    syncTerrain();
    stepContent(false);
    if (settledAt === null) {
      if (!idleSince) idleSince = performance.now();
      else if (performance.now() - idleSince > 700 && !input.forward && !input.strafe && !input.turn) { lodWalker.settle(); settledAt = performance.now(); lastSignature = ''; }
    } else if (input.forward || input.strafe || input.turn) { settledAt = null; idleSince = null; }
    updateAnimals(dt);
    updateCamera();
    renderer.info.reset();
    renderer.render(scene, camera);
    const cpu = performance.now() - t0;
    recordFrame(dt * 1000, cpu);
    frameCount++;
    return cpu;
  }

  function loop(now) {
    if (!running) return;
    const dt = lastNow ? Math.min(0.25, (now - lastNow) / 1000) : 0;
    lastNow = now;
    frame(dt);
    updateHud();
    requestAnimationFrame(loop);
  }

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function look(dx, dy) {
    walker.heading = PL.wrapLon(walker.heading + dx * 0.0032);
    walker.pitch = clamp(walker.pitch - dy * 0.0026, -1.35, 1.25);
  }

  /* ---------------------------------------------------------------- world replacement ----------------------- */
  function worldFingerprint(planet) {
    const h = a => { let x = 0; for (let i = 0; i < a.length; i++) x = (Math.imul(x, 31) + (a[i] * 1000 | 0)) | 0; return x; };
    return [planet.p && planet.p.seed, h(planet.elev), (planet.species || []).length, (planet.fungi || []).length, (planet.animals || []).length].join('/');
  }

  function makePlanet(seed) {
    const Sim = window.PlanetSim;
    const p = new Sim.Planet(Object.assign({}, Sim.DEFAULTS, { seed: seed }));
    p.runYears(1); p.seedAll(); p.runYears(3);
    return p;
  }
  function replaceWorld(next) {
    const t0 = performance.now();
    const nextP = (next && next.runYears) ? next
      : makePlanet(typeof next === 'number' ? next : ((P.p.seed | 0) * 7 + 13) % 99991);
    /* 1. drop every GPU resource that belonged to the previous world, before a new one can be drawn */
    clearPopulationMeshes();
    clearAnimals();
    dropPatch();
    clearTerrainMesh();
    terrain.replaceWorld(nextP, S);
    for (const g of geoCache.values()) { g.dispose(); resources.disposed++; }
    geoCache.clear();
    if (cardGeo) { cardGeo.dispose(); resources.disposed++; cardGeo = null; }
    P3.clearSpecs();
    /* 2. install the new authority in every consumer */
    P = nextP; W = P.W; H = P.H;
    gen.replaceSource({ P: P, surface: S, world: W6, tier: tier });
    gen.setCandidateBudget(candidateBudget);
    gen.setDetailMaxDist(detailMaxDist);
    walker.lon = 0; walker.lat = 0; walker.alt = PL.EYE_GROUND; walker.heading = 0; walker.pitch = 0;
    lodWalker = LOD.createWalker({ cells: demo.cells, radius: demo.ringRadius, W: W, H: H, margin: 1, cx: 0, cy: 0 });
    levels = null; lastSignature = ''; lastFocusKey = ''; settledAt = null; idleSince = null;
    demo.seed = (P.p && P.p.seed) || 0;
    disposedWorlds++;
    return { ms: performance.now() - t0, epoch: gen.epoch(), disposed: resources.disposed, live: liveResources(), fingerprint: worldFingerprint(P) };
  }

  const liveResources = () => (terrainMesh ? 1 : 0) + plantMeshes.length + standMeshes.length + (cardMesh ? 1 : 0) + (animal ? ANIMAL_PARTS.length : 0) + (sky ? 1 : 0) + (sea ? 1 : 0) + geoCache.size;

  /* ---------------------------------------------------------------- HUD -------------------------------------- */
  let hud = null;
  function setHud(fn) { hud = fn; }
  function updateHud() { if (hud && frameCount % 3 === 0) hud(stats()); }

  function stats() {
    const c = gen.counts(), gs = gen.stats(), ts = terrain.stats(), ws = lodWalker.stats();
    const fc = frameStats();
    const pc = levels ? levels.counters : null;
    const geometryBytes = [...geoCache.values()].reduce((a, g) => a + g.attributes.position.array.byteLength + (g.attributes.normal ? g.attributes.normal.array.byteLength : 0) + (g.attributes.color ? g.attributes.color.array.byteLength : 0), 0);
    const trec = terrain.record();
    const terrainBytes = trec ? trec.pos.byteLength + trec.nor.byteLength + trec.col.byteLength + trec.idx.byteLength : 0;
    const instBytes = (populationInfo.instances + populationInfo.standInstances + populationInfo.cards) * 64;
    const mem = (typeof performance !== 'undefined' && performance.memory) ? performance.memory.usedJSHeapSize / 1048576 : null;
    const cell = focusCell();
    return {
      seed: demo.seed, year: P.year | 0,
      focus: { i: cell.i, j: cell.j },
      walker: { lonDeg: +(PL.wrapLon(walker.lon) * PL.R2D).toFixed(2), latDeg: +(walker.lat * PL.R2D).toFixed(2), headingDeg: +(((walker.heading * PL.R2D) % 360 + 360) % 360).toFixed(1), alt: +walker.alt.toFixed(2), eyeHeight: +PL.walkerFrame(S, P, walker).radius.toFixed(1) },
      band: { nearMax: demo.nearMax, midMax: demo.midMax },
      terrain: { rings: ts.rings, segments: ts.segments, verts: ts.verts, tris: ts.tris, built: ts.builds, skipped: ts.skipped, disposed: ts.disposed, overshoot: ts.overshoot, avgMs: +ts.avgMs.toFixed(3), worstMs: +ts.worstMs.toFixed(2), lastMs: +lastTerrainBuildMs.toFixed(2), spacing: trec ? trec.spacing : [] },
      content: { cells: c.cellsBuilt, pending: gen.pending(), candidates: c.total, records: c.candidateRecords, aggregates: c.aggregates, detailedCells: c.detailedCells, summaryCells: c.summaryCells, candidateBudget: gs.candidateBudget, detailMaxDist: gs.detailMaxDist, epoch: c.epoch, staleRefused: gs.staleRefused, revised: gs.revisedCells, generationMs: +gs.generationMs.toFixed(1) },
      levels: pc ? {
        individuals: pc.individuals, residual: pc.residualStands, stands: pc.stands, impostors: pc.impostors,
        residualPopulation: pc.residualPopulation, omitted: pc.omittedStands, partial: pc.partialStands,
        represented: pc.represented, authoritative: pc.authoritative, doubleCounted: pc.doubleCounted,
        distinctSpecies: pc.distinctSpecies
      } : null,
      draw: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, instancedMeshes: plantMeshes.length + standMeshes.length + (cardMesh ? 1 : 0) + (animal ? ANIMAL_PARTS.length : 0), terrainMeshes: terrainMesh ? 1 : 0, populationTriangles: populationInfo.triangles, instances: populationInfo.instances, standInstances: populationInfo.standInstances, cards: populationInfo.cards },
      animals: { alive: animalInfo.alive, drawn: animalInfo.drawn, cropped: animalInfo.cropped, parts: animalInfo.parts, species: animalInfo.species, behaviour: animalInfo.behaviour, patchMs: +patchMs.toFixed(1), anchor: patchAnchor, age: +patchAge.toFixed(1) },
      frame: fc,
      timing: { generation: +generationMs.toFixed(2), rank: +rankMs.toFixed(2), population: +populationMs.toFixed(2), terrain: +terrainMs.toFixed(2), cpu: fc.cpu.p50 === null ? null : +fc.cpu.p50.toFixed(2) },
      memory: { terrainBytes, geometryBytes, instanceBytes: instBytes, jsHeapMB: mem === null ? null : +mem.toFixed(1) },
      resources: { live: liveResources(), created: resources.created, disposed: resources.disposed, worlds: disposedWorlds },
      streaming: { resident: ws.resident, wanted: ws.wanted || 0, newChunks: ws.newChunks, rebands: ws.rebands, tracking: ws.tracking, settled: settledAt !== null, settleChanges: ws.lastSettleChanges || 0 },
      config: { candidateBudget, presentationBudget, detailMaxDist, showBands, tier, cells: demo.cells, ringRadius: demo.ringRadius, terrainSegments: demo.terrainSegments, terrainBudgetMs: demo.terrainBudgetMs }
    };
  }

  /* ---------------------------------------------------------------- bench ------------------------------------ */
  function stepFrames(n, dt) {
    for (let i = 0; i < n; i++) frame(dt === undefined ? 1 / 60 : dt);
  }
  function computeFrameStats(list) {
    const sort = a => a.slice().sort((x, y) => x - y);
    const q = (a, p) => a[Math.min(a.length - 1, Math.max(0, Math.round((p / 100) * (a.length - 1))))];
    const a = sort(list);
    return { n: a.length, p50: q(a, 50), p95: q(a, 95), p99: q(a, 99), worst: a[a.length - 1] };
  }

  /**
   * Staged measurement. Each stage is timed with performance.now and the frame distribution is measured over real
   * rAF frames at a fixed pose (idle), while walking, and while turning. Nothing here is extrapolated.
   */
  async function bench() {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const environment = {
      userAgent: navigator.userAgent,
      platform: navigator.platform || '',
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemoryGB: navigator.deviceMemory || null,
      viewport: { w: canvas.clientWidth, h: canvas.clientHeight, dpr: window.devicePixelRatio || 1 },
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
      vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : 'unknown',
      threeRevision: THREE.REVISION,
      note: 'cloud browser on a shared virtual machine; not representative hardware performance'
    };
    const result = { environment, stages: {}, seed: demo.seed };

    /* 1. Terrain: drop the ring, rebuild it from scratch, count what it cost and what it submits. */
    clearTerrainMesh();
    terrain.replaceWorld(P, S);
    const samples = [];
    for (let rep = 0; rep < 3; rep++) {
      if (rep) { terrain.replaceWorld(P, S); clearTerrainMesh(); }
      const t0 = performance.now();
      syncTerrain();
      samples.push(performance.now() - t0);
    }
    renderer.info.reset(); renderer.render(scene, camera);
    const trec = terrain.record();
    result.stages.terrain = {
      buildMs: computeFrameStats(samples),
      rings: trec ? trec.rings.length : 0, segments: trec ? trec.segments : 0,
      verts: trec ? trec.verts : 0, triangles: trec ? trec.tris : 0,
      drawCalls: renderer.info.render.calls, submittedTriangles: renderer.info.render.triangles,
      radiusCells: trec ? trec.rings[trec.rings.length - 1] : 0,
      spacing: trec ? trec.spacing : [], terrainBytes: stats().memory.terrainBytes
    };

    /* 2. Population: force a rebuild from cache, measure the whole pipeline. */
    const popSamples = [];
    for (let rep = 0; rep < 3; rep++) {
      const t0 = performance.now();
      lastSignature = '';
      stepContent(true);
      popSamples.push(performance.now() - t0);
    }
    renderer.info.reset(); renderer.render(scene, camera);
    result.stages.population = {
      buildMs: computeFrameStats(popSamples), instances: populationInfo.instances, standInstances: populationInfo.standInstances,
      cards: populationInfo.cards, triangles: populationInfo.triangles, drawCalls: renderer.info.render.calls,
      counters: levels ? levels.counters : null, content: stats().content
    };

    /* 3. Frame distribution: real rAF frames at a fixed pose, while walking, and while turning. The interval is
     * the browser's — on this host it includes the cloud browser's own throttling — and the CPU figure is what the
     * page spent updating and submitting. Both are this environment's numbers, never a hardware claim. */
    const rafSample = (n, setup, teardown) => new Promise(resolve => {
      resetFrames();
      if (setup) setup();
      const intervals = [];
      let k = 0, last = performance.now();
      const tick = now => {
        intervals.push(now - last); last = now; k++;
        if (k >= n) { if (teardown) teardown(); resolve({ interval: computeFrameStats(intervals), cpu: computeFrameStats(frames.cpu.slice()) }); }
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const idle = await rafSample(45, () => { input.forward = 0; input.turn = 0; });
    const walk = await rafSample(45, () => { input.forward = 1; input.run = true; }, () => { input.forward = 0; input.run = false; });
    const turn = await rafSample(30, () => { input.turn = 1; }, () => { input.turn = 0; });
    result.stages.frames = { idle, walk, turn, note: 'rAF interval and in-page CPU time, this cloud browser, this viewport' };

    /* 4. Budget changes: presentation cap and candidate residency, with the accounting each produces. */
    const capBefore = presentationBudget;
    const tCap = performance.now();
    presentationBudget = 300; lastSignature = ''; stepContent(true);
    const capMs = performance.now() - tCap;
    const capCounters = levels ? JSON.parse(JSON.stringify(levels.counters)) : null;
    presentationBudget = capBefore; lastSignature = ''; stepContent(true);
    result.stages.cap = { budget: 300, rebuildMs: +capMs.toFixed(1), counters: capCounters };

    const candBefore = candidateBudget;
    const tCand = performance.now();
    gen.setCandidateBudget(2000); lastSignature = ''; stepContent(true);
    const candMs = performance.now() - tCand;
    const candCounters = levels ? JSON.parse(JSON.stringify(levels.counters)) : null;
    const candContent = stats().content;
    gen.setCandidateBudget(candBefore); lastSignature = ''; stepContent(true);
    result.stages.candidates = { budget: 2000, rebuildMs: +candMs.toFixed(1), counters: candCounters, content: candContent };

    /* 5. Disposal: replace the world and check every resource the old world owned is gone. */
    const before = stats();
    const tRep = performance.now();
    const rep = replaceWorld();
    const after = stats();
    result.stages.replacement = {
      ms: +rep.ms.toFixed(1), disposed: rep.disposed, liveBefore: before.resources.live, liveAfter: after.resources.live,
      terrainRings: after.terrain.rings, populationInstances: after.draw.instances, epoch: rep.epoch,
      fingerprint: rep.fingerprint, geometryObjects: renderer.info.memory.geometries
    };

    /* 6. Memory, measured where it can be measured: attribute bytes we allocated, and the JS heap if exposed. */
    result.memory = {
      terrainAttributeBytes: after.memory.terrainBytes,
      populationGeometryBytes: after.memory.geometryBytes,
      instanceMatrixBytes: after.memory.instanceBytes,
      jsHeapMB: after.memory.jsHeapMB,
      rendererGeometries: renderer.info.memory.geometries,
      rendererTextures: renderer.info.memory.textures
    };
    result.counters = after;
    return result;
  }

  /* ---------------------------------------------------------------- debug hooks ------------------------------- */
  function goToCell(i, j, heading) {
    const c = PL.cellOfGeo(PL.geoOfCell(i, j, W, H), W, H);
    walker.lon = PL.geoOfCell(i, j, W, H).lon;
    walker.lat = PL.geoOfCell(i, j, W, H).lat;
    if (heading !== undefined) walker.heading = heading;
    lastFocusKey = ''; lastSignature = '';
    syncFocus(true);
    syncTerrain();
    stepContent(true);
    updateAnimals(0);
    updateCamera();
    return stats();
  }

  function settle() {
    for (let n = 0; n < 60 && gen.pending(); n++) { stepContent(true); syncTerrain(); }
    lodWalker.settle(); settledAt = performance.now();
    lastSignature = '';
    stepContent(true);
    return stats();
  }

  const api = {
    frame, loop, resize, look, goToCell, settle, bench, replaceWorld, stats, resetFrames,
    setHud, worldFingerprint,
    setCap(n) { presentationBudget = n; lastSignature = ''; stepContent(true); return stats(); },
    setCandidates(n) { candidateBudget = n; gen.setCandidateBudget(n); lastSignature = ''; stepContent(true); return stats(); },
    setDetail(n) { detailMaxDist = n; gen.setDetailMaxDist(n); lastSignature = ''; stepContent(true); return stats(); },
    setBands(on) { showBands = !!on; lastSignature = ''; stepContent(true); return stats(); },
    setElevated(on) { walker.alt = on ? PL.EYE_HIGH : PL.EYE_GROUND; updateCamera(); return stats(); },
    setAlt(h) { walker.alt = clamp(h, 0, PL.EYE_HIGH); updateCamera(); return stats(); },
    setPitch(p) { walker.pitch = clamp(p, -1.35, 1.25); updateCamera(); return stats(); },
    setHeading(h) { walker.heading = h; updateCamera(); return stats(); },
    input, walker: () => walker,
    /** Layer visibility and material inspection, used while judging the captures. Read-only otherwise. */
    toggle(name, on) {
      const g = { terrain: terrainGroup, plants: plantGroup, stands: standGroup, cards: cardGroup, animals: animalGroup }[name];
      if (g) g.visible = !!on;
      return { name: name, visible: g ? g.visible : null };
    },
    layers() {
      return {
        terrain: terrainGroup.children.length, plants: plantGroup.children.length, stands: standGroup.children.length,
        cards: cardGroup.children.length, animals: animalGroup.children.length,
        visible: { terrain: terrainGroup.visible, plants: plantGroup.visible, stands: standGroup.visible, cards: cardGroup.visible, animals: animalGroup.visible },
        cardMaterial: { hasMap: !!matCard.map, alphaTest: matCard.alphaTest, transparent: matCard.transparent },
        cardCount: cardMesh ? cardMesh.count : 0, cardCapacity: cardMesh ? cardMesh.instanceMatrix.count : 0,
        triangles: { terrain: terrainMesh ? terrainMesh.geometry.index.count / 3 : 0, instances: populationInfo.instances, stands: populationInfo.standInstances, cards: populationInfo.cards }
      };
    },
    /** Geometry and instance extents, used while judging what a mesh really contributes to the frame. */
    inspectMeshes() {
      const out = [];
      const scan = (list, kind) => {
        for (const m of list) {
          let maxS = 0, maxT = 0, nan = 0;
          const a = m.instanceMatrix.array;
          for (let i = 0; i < m.count; i++) {
            const o = i * 16;
            const sx = Math.hypot(a[o], a[o + 1], a[o + 2]), sy = Math.hypot(a[o + 4], a[o + 5], a[o + 6]);
            if (!Number.isFinite(sx) || !Number.isFinite(a[o + 12])) nan++;
            maxS = Math.max(maxS, sx, sy);
            maxT = Math.max(maxT, Math.hypot(a[o + 12], a[o + 13], a[o + 14]));
          }
          m.geometry.computeBoundingBox();
          const bb = m.geometry.boundingBox, sz = new THREE.Vector3(); bb.getSize(sz);
          out.push({ kind: kind, name: m.userData.name || '', count: m.count, maxScale: +maxS.toFixed(2), maxRadius: +maxT.toFixed(1), nan: nan, geometry: [+sz.x.toFixed(2), +sz.y.toFixed(2), +sz.z.toFixed(2)] });
        }
      };
      scan(plantMeshes, 'plant'); scan(standMeshes, 'stand'); if (cardMesh) scan([cardMesh], 'card');
      if (animal) scan(animal.meshes, 'animal');
      return out.sort((x, y) => Math.max(y.geometry[0], y.geometry[1]) - Math.max(x.geometry[0], x.geometry[1]));
    },
    planet: () => P, levels: () => levels, content: () => gen, terrain: () => terrain,
    vocabulary() { return { S: S, PL: PL, T: T, P3: P3, LOD: LOD, CONTENT: CONTENT, BUDGET: BUDGET, PRESENT: PRESENT }; },
    /** Start the render loop (called after the page has settled the first ring). */
    start() { running = true; lastNow = 0; requestAnimationFrame(loop); },
    stop() { running = false; },
    /** One deterministic camera move for the traversal capture: walk `seconds` at a fixed step without rAF. */
    walkFor(seconds, opts) {
      const w = opts || {};
      const dt = 1 / 30, n = Math.round((seconds || 1) / dt);
      input.forward = 1; input.run = w.run !== false; input.turn = w.turn || 0;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) { move(dt); syncFocus(false); syncTerrain(); stepContent(false); }
      input.forward = 0; input.turn = 0; input.run = false;
      const walkMs = performance.now() - t0;
      const t1 = performance.now();
      settle();
      return { walkMs: +walkMs.toFixed(1), settleMs: +(performance.now() - t1).toFixed(1), stats: stats() };
    },
    /** A stable fingerprint of what is drawn here, used to check deterministic regeneration. */
    signature() {
      const parts = [];
      for (const m of plantMeshes) parts.push(m.count, m.instanceMatrix.array[0], m.instanceMatrix.array[1], m.instanceMatrix.array[2]);
      for (const m of standMeshes) parts.push(m.count, m.instanceMatrix.array[0], m.instanceMatrix.array[1], m.instanceMatrix.array[2]);
      if (cardMesh) parts.push(cardMesh.count, cardMesh.instanceMatrix.array[0]);
      if (levels) parts.push(levels.counters.represented.plant, levels.counters.represented.fungi);
      let h = 2166136261 >>> 0;
      for (const v of parts) { const s = String(Math.round(v * 1000)); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } }
      return h.toString(36) + ':' + parts.length;
    },
    dispose() {
      api.stop();
      clearPopulationMeshes(); clearAnimals(); clearTerrainMeshes();
      if (sky) { scene.remove(sky); sky.geometry.dispose(); resources.disposed++; }
      if (sea) { scene.remove(sea); sea.geometry.dispose(); resources.disposed++; }
      for (const g of geoCache.values()) { g.dispose(); resources.disposed++; }
      geoCache.clear();
      for (const m of materials) m.dispose();
      renderer.dispose();
    }
  };

  buildSkyAndSea();
  resize();
  return api;
}
