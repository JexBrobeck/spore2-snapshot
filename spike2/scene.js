/* spike2/scene.js — VISUAL-008 M6 Spike 2 R2: the navigable 3D living landscape (browser only).
 *
 * This module is the only place in Spike 2 that owns a GPU. It takes the pure modules — planet.js (exact geodesy),
 * terrain.js (persistent geodesic ground), Spike 1's content/budget/present (population rules), pop3d.js (placement),
 * crowns.js (volumetric vegetation) and collide.js (ground/trunk collision) — and turns them into Three.js objects.
 * Nothing here decides where an organism stands: it asks the rules and uploads the answer.
 *
 * What changed in Revision 2:
 *   ground        the disc is re-anchored on the walker's **continuous** cell every frame (terrain.update), so there is
 *                 no rebuild pop, no cell snap and no LOD transition. The mesh buffers are updated in place.
 *   placement     vegetation, animals and the observer stand on the **rendered** triangle surface, not the bilinear
 *                 field, which removes the measured 3.5 mm average / 5.5 mm worst float.
 *   vegetation     three geometry levels (near/mid/far), volumetric crowns, curved blades, better fungus caps.
 *   light         sun elevation and azimuth from the planet's recorded axial tilt and solar declination at the observer's
 *                 latitude; fog colour and density from the recorded biome at the focus; a fill light for canopy interiors.
 *   observation   accelerated walking/running, smooth turning and look, ground-following eye height, trunk collision.
 *   evidence      terrain anchors, 50 rebuilds, repeated world replacement, extended traversal, per-level triangle and
 *                 draw-call comparison, a GPU overdraw measurement, and an explicit GPU-timer capability probe.
 *
 * Frame statistics are measured here and are clearly labelled as this page's own numbers on this machine. They are not a
 * hardware claim, and the report says so.
 */
import * as THREE from '../vendor/three/three.module.min.js';
import { animalGeometries, ANIMAL_PARTS } from '../vis3d-models.js';
import { createFloraBuilder } from './crowns.js';

const S = window.Vis3DSurface;
const PL = window.SpikePlanet;
const T = window.SpikeTerrain;
const P3 = window.SpikePop3D;
const LOD = window.SpikeLod;
const CONTENT = window.SpikeContent;
const BUDGET = window.SpikeBudget;
const PRESENT = window.SpikePresent;
const COLLIDE = window.SpikeCollide;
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
function speciesIsTree(sp) {
  const d = S.modelSpec(sp);
  return !!(d && (d.type === 'tree' || d.type === 'shrub'));
}

export function createLandscape(opts) {
  const o = opts || {};
  const canvas = o.canvas;
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(64, 1, 0.05, 700);
  const flora = createFloraBuilder(THREE);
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
  /* The water is a transparent surface drawn *after* the opaque terrain (the transparent pass), so submerged ground is
   * seen through it instead of overwriting it. R2 drew it first with renderOrder -1, which is why a shore could show a
   * dark band where the two surfaces disagreed. */
  const matWater = new THREE.MeshLambertMaterial({ color: 0x2e6f96, transparent: true, opacity: 0.82, depthWrite: false });
  const materials = [matTerrain, matPlant, matFungus, matCard, matAnimal, matWater];

  /* Recorded sun, a weak opposite fill, and a stronger sky/ground hemisphere than R2. Under a canopy the sun is blocked
   * by geometry, so the fill and hemisphere are the only light on a trunk; at R2 values the understory was nearly black
   * and the only readable thing was the lit crown above. These are presentation values and the report says so. */
  const sun = new THREE.DirectionalLight(0xfff1d8, 1.45);
  const fill = new THREE.DirectionalLight(0xbfd6e8, 0.52);
  const hemi = new THREE.HemisphereLight(0xbcd4e8, 0x6d7a52, 1.18);
  const ambient = new THREE.AmbientLight(0x9fb0c4, 0.40);
  scene.add(sun, sun.target, fill, fill.target, hemi, ambient);

  /* ---------------------------------------------------------------- state ------------------------------------- */
  let P = o.P, W = P.W, H = P.H;
  let tier = o.tier || 'high';
  const demo = {
    seed: (P.p && P.p.seed) || 0,
    cells: 1, ringRadius: 8,
    terrainSegments: 192, terrainBudgetMs: 8,
    candidateBudget: 12000, detailMaxDist: 12,
    presentationBudget: 2400,
    nearMax: 2.5, midMax: 5.5,
    /* Track B2: the per-cell canopy budget, in multiples of the cell's ground area. Individuals beyond it are represented
     * by their cell's residual stand, so the population total does not change. */
    canopyCover: 0.9,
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

  let levels = null, lastLayer = null, lastSignature = '', lastFocusKey = '', settledAt = null, idleSince = null;
  let presentationBudget = demo.presentationBudget, candidateBudget = demo.candidateBudget, detailMaxDist = demo.detailMaxDist;
  let showBands = false, forceDetail = null;
  let populationMs = 0, rankMs = 0, generationMs = 0;
  let populationInfo = { instances: 0, standInstances: 0, cards: 0, triangles: 0, geometryBytes: 0, byDetail: { 0: 0, 1: 0, 2: 0 } };
  let terrainMs = 0, lastTerrainBuildMs = 0, lastAnchorMs = 0, coloursDirty = false;
  let terrainAnchors = 0;

  let terrainMesh = null;
  const geoCache = new Map();
  const resources = { created: 0, disposed: 0 };
  const track = obj => { resources.created++; if (obj) obj.userData = Object.assign({}, obj.userData, { tracked: true }); return obj; };

  /* Population meshes (instanced) are recreated on population change; their geometries are shared and cached. */
  const plantMeshes = [], standMeshes = [];
  let cardMesh = null;
  let animal = null;
  let patch = null, patchAnchor = null, patchMs = 0, patchAge = 0;
  let trunksNear = [];
  let trunkHits = 0;
  let groundSeparation = 0;

  /* ---------------------------------------------------------------- terrain meshes ---------------------------- */
  function syncTerrainMesh(force) {
    const rec = terrain.record();
    if (!rec) return 0;
    if (!terrainMesh || terrainMesh.userData.version !== rec.version || force) {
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
    const g = terrainMesh.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
    if (coloursDirty) { g.attributes.color.needsUpdate = true; coloursDirty = false; }
    return 0;
  }
  function clearTerrainMesh() {
    if (!terrainMesh) return false;
    terrainGroup.remove(terrainMesh);
    terrainMesh.geometry.dispose();
    terrainMesh = null;
    resources.disposed++;
    return true;
  }

  /** Radius of the ground that is actually drawn under a continuous cell coordinate, or null outside the disc. */
  function renderedGround(fi, fj) {
    const rec = terrain.record();
    if (rec) {
      const hit = T.renderedRadiusAt(rec, P, fi, fj);
      if (hit.radius !== null) return Math.max(hit.radius, PL.R_PLANET + 0.02);
    }
    return Math.max(PL.groundRadiusAt(S, P, fi, fj), PL.R_PLANET + 0.02);
  }
  const groundForPop = (fi, fj) => renderedGround(fi, fj);

  /* ---------------------------------------------------------------- sky and sea ------------------------------ */
  let sky = null, sea = null;
  function buildSkyAndSea() {
    const g = new THREE.SphereGeometry(PL.R_PLANET * 3.4, 32, 20);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    const top = [0.24, 0.40, 0.65], low = [0.74, 0.80, 0.85];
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
    sky.renderOrder = -2;
    scene.add(sky);
    track(g);
    /* Sea level sits exactly WATER_GAP below the recorded zero waterline — the same constant the terrain colours and
     * the shore probe use. One number, so the visible shore cannot disagree with the shaded one. */
    const sg = new THREE.SphereGeometry(PL.R_PLANET - T.WATER_GAP, 128, 64);
    sea = new THREE.Mesh(sg, matWater);
    sea.frustumCulled = false;
    sea.renderOrder = 3;
    scene.add(sea);
    track(sg);
    scene.fog = new THREE.FogExp2(new THREE.Color(0.62, 0.70, 0.74), 0.011);
    /* Nothing may ever read as a black hole in the world. Whatever a gap exposes, it is sky. */
    scene.background = new THREE.Color(0.62, 0.70, 0.74);
  }

  /* ---------------------------------------------------------------- atmosphere and sun ---------------------- */
  /** Recorded biome at a cell, for fog, light tint and the HUD. */
  function focusProfile() {
    const c = PL.cellIndex(walker, W, H), k = c.j * W + c.i;
    return S.biomeProfile(P.biome ? P.biome[k] : 4, o.biomes);
  }
  /**
   * The sun's direction in the observer's local frame, from recorded conditions only: the planet's axial tilt gives the
   * current solar declination (`P.decl`), and the observer's latitude gives the noon elevation
   * (90° − |lat − decl|). Local noon is a presentation choice; the elevation and azimuth are not invented geography.
   * The elevation is clamped to [10°, 80°] so a polar night is documented as a lighting clamp rather than a black
   * screen, and the report says so.
   */
  function sunForWalker() {
    const decl = P.decl === undefined ? 0 : P.decl;
    const lat = walker.lat;
    const elev = clamp(Math.PI / 2 - Math.abs(lat - decl), 10 * PL.D2R, 80 * PL.D2R);
    const az = lat >= decl ? Math.PI : 0; /* noon sun toward the equator */
    const f = PL.frameOfGeo(walker.lon, walker.lat);
    const h = PL.headingDir(f, az);
    return {
      elevation: elev, azimuth: az,
      dir: { x: h.x * Math.cos(elev) + f.up.x * Math.sin(elev), y: h.y * Math.cos(elev) + f.up.y * Math.sin(elev), z: h.z * Math.cos(elev) + f.up.z * Math.sin(elev) }
    };
  }
  function applyAtmosphere() {
    const prof = focusProfile();
    const bg = prof ? prof.skyLow : [190, 205, 212];
    scene.fog.color.setRGB(bg[0] / 255, bg[1] / 255, bg[2] / 255);
    /* R2 multiplied the recorded density by 1.25 and the forest interiors were hazy-green at 30 units. R3 keeps the
     * recorded density but never exceeds a readable ceiling, and the background matches the fog so distance reads as
     * atmosphere instead of as a grey wall. */
    scene.fog.density = Math.min(0.0125, (prof ? prof.fogDensity : 0.011) * 0.9);
    if (scene.background) scene.background.setRGB(bg[0] / 255, bg[1] / 255, bg[2] / 255);
    if (sky) sky.material.color.setRGB(1, 1, 1);
    /* Biome tint on the light: cold ground reads cooler, tropical ground warmer. Presentation only. */
    const warm = prof && (prof.id === 10 || prof.id === 11) ? 1 : 0;
    sun.color.setRGB(1, 0.93 + 0.04 * warm, 0.82 + 0.08 * (1 - warm));
    hemi.groundColor.setRGB((prof ? prof.ground[0] : 90) / 255 * 0.55, (prof ? prof.ground[1] : 100) / 255 * 0.55, (prof ? prof.ground[2] : 70) / 255 * 0.55);
  }

  /* ---------------------------------------------------------------- population ------------------------------- */
  function geoFor(sp, detail) {
    const key = formKey(sp) + ':' + detail;
    const hit = geoCache.get(key);
    if (hit) return hit;
    const desc = S.modelSpec(sp);
    if (!desc) return null;
    const geo = flora.flora(desc, detail);
    if (!geo) return null;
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
   * Turn pop3d's groups into instanced meshes. Each species is one draw call per (level, geometry level); every instance
   * is placed by the same quaternion composition (up from the planet's centre, then the placement's own yaw), so a plant
   * that moves from individual to stand keeps its position and orientation. `forceDetail` lets the bench compare the
   * three geometry levels on the same population in the same frame.
   */
  function applyLayer(layer) {
    clearPopulationMeshes();
    const bandColors = {
      near: new THREE.Color(0.45, 0.95, 0.55),
      stand: new THREE.Color(1.0, 0.78, 0.30),
      far: new THREE.Color(0.65, 0.75, 1.0)
    };
    let tris = 0;
    const byDetail = { 0: 0, 1: 0, 2: 0 };
    const addGroup = (g, isStand) => {
      const detail = forceDetail === null ? (isStand ? 0 : g.detail) : forceDetail;
      const geo = geoFor(g.sp, detail);
      if (!geo || !g.items.length) return;
      const mesh = new THREE.InstancedMesh(geo, g.kind === 'plant' ? matPlant : matFungus, g.items.length);
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.frustumCulled = false;
      const base = speciesColor(g.sp);
      for (let i = 0; i < g.items.length; i++) {
        const tint = base.clone().multiplyScalar(showBands ? 1 : (isStand ? (g.residual ? 0.78 : 0.92) : 0.94 + 0.10 * ((i * 37) % 100) / 100));
        placeInstance(mesh, i, g.items[i], 1, showBands ? (isStand ? bandColors.stand : bandColors.near) : tint);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.userData.detail = detail;
      (isStand ? standGroup : plantGroup).add(mesh);
      (isStand ? standMeshes : plantMeshes).push(mesh);
      resources.created++;
      const t = (geo.userData.triangles || geo.attributes.position.count / 3) * g.items.length;
      tris += t;
      byDetail[detail] += t;
    };
    for (const g of layer.near) addGroup(g, false);
    for (const g of layer.stands) addGroup(g, true);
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
      byDetail[0] += 4 * layer.distant.length;
    }
    populationInfo = {
      instances: layer.counts.nearItems, standInstances: layer.counts.standItems, cards: layer.counts.distantCards,
      groups: { near: layer.near.length, stands: layer.stands.length, distant: layer.distant.length },
      triangles: Math.round(tris), geometryBytes: [...geoCache.values()].reduce((a, g) => a + g.attributes.position.array.byteLength, 0),
      byDetail: byDetail, detailMix: layer.counts.nearByDetail
    };
    collectTrunks(layer);
  }

  /** Trunk cylinders for collision: only tree/shrub instances, only those within 4 units of the walker. */
  function collectTrunks(layer) {
    const wp = PL.walkerFrame(S, P, walker, renderedGround).position;
    trunksNear = [];
    for (const g of layer.near) {
      if (!speciesIsTree(g.sp)) continue;
      const desc = S.modelSpec(g.sp);
      const trunkR = (desc.size || 1) * 0.05;
      for (const it of g.items) {
        const dx = it.x - wp.x, dy = it.y - wp.y, dz = it.z - wp.z;
        if (dx * dx + dy * dy + dz * dz > 36) continue;
        trunksNear.push({ x: it.x, y: it.y, z: it.z, r: trunkR * (it.scale || 1) });
      }
    }
  }

  function cardTexture() {
    if (cardTex) return cardTex;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    /* A clump with a visible trunk and a broken crown, so a far coast reads as woodland rather than as a green cloud. */
    const blobs = [[64, 84, 30], [44, 68, 24], [84, 70, 22], [60, 50, 26], [70, 34, 17], [50, 40, 15], [78, 96, 12]];
    for (const b of blobs) {
      const grd = g.createRadialGradient(b[0], b[1], b[2] * 0.15, b[0], b[1], b[2]);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.72, 'rgba(255,255,255,0.92)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(b[0], b[1], b[2], 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fillRect(60, 102, 8, 26);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 1;
    cardTex = t;
    return t;
  }
  function cardGeometry() {
    if (cardGeo) return cardGeo;
    /* Three quads through the same vertical axis, so the clump has volume from every bearing. */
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
    const set = P3.animalInstances({ P: P, S: S, PL: PL, radius: PL.R_PLANET, patch: patch, anchor: patchAnchor,
      windowCells: demo.patchWindow, time: clockTime, ground: groundForPop });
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

  /** The resident cells the streaming walker currently holds. The path-dependent part of the presentation. */
  function residentKeys() { return lodWalker.resident().map(e => e.cx + ',' + e.cy).sort().join('|'); }

  /**
   * Presentation signature: the instance partition, not the place. It hashes each drawn mesh's own identity, count and
   * geometry plus the population counters. Two visits to the same pose may legitimately give different values here if
   * the walker still holds a different set of cells; the canonical re-plan below is the path-independent answer.
   */
  function presentationSignature() {
    const parts = ['n' + lodWalker.resident().length];
    for (const m of plantMeshes) parts.push('p', m.count, m.userData.detail || 0, m.geometry.userData.triangles || 0);
    for (const m of standMeshes) parts.push('s', m.count, m.geometry.userData.triangles || 0);
    if (cardMesh) parts.push('c', cardMesh.count);
    if (levels) parts.push(levels.counters.represented.plant, levels.counters.represented.fungi, levels.counters.individuals, levels.counters.stands, levels.counters.impostors);
    let h = 2166136261 >>> 0;
    const s = parts.join(',');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(36) + ':' + s.length;
  }

  /**
   * Re-plan the presentation from the pose alone: rebuild the streaming walker at the observer's own cell, plan and drain
   * generation, settle, and re-apply the layer. Any path-dependent residue is discarded, so this is the presentation a
   * first visit to this pose would show. Used by the bench and by the A1 regression check.
   */
  function canonicalPresentation() {
    const c = focusCell();
    lodWalker = LOD.createWalker({ cells: demo.cells, radius: demo.ringRadius, W: W, H: H, margin: 1, cx: c.i, cy: c.j });
    lodWalker.step(0, 0);
    const frac = PL.cellOfWalker(walker, W, H);
    const wanted = lodWalker.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
    gen.refocus(wanted, { x: frac.i, y: frac.j });
    gen.plan(wanted, { x: frac.i, y: frac.j });
    for (let n = 0; n < 80 && gen.pending(); n++) gen.step(8);
    lodWalker.settle();
    lastFocusKey = focusKey(); lastSignature = ''; settledAt = performance.now(); idleSince = null;
    stepContent(true);
    return { signature: presentationSignature(), counters: levels ? levels.counters : null, resident: lodWalker.stats().resident, keys: residentKeys() };
  }

  /** The four components of R3's equivalence contract, plus the presentation state that is allowed to differ. */
  function signatures() {
    const rec = terrain.record();
    if (!rec) return null;
    const fr = PL.frameOfGeo(walker.lon, walker.lat);
    return {
      terrain: T.signature(rec, P),
      presentation: presentationSignature(),
      walker: { lon: walker.lon, lat: walker.lat, heading: walker.heading, alt: walker.alt, frame: fr },
      residency: residentKeys().split('|').filter(Boolean),
      counters: levels ? levels.counters : null
    };
  }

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
    applyAtmosphere();
    return true;
  }

  function contentSignature() {
    const c = gen.counts(), ws = lodWalker.stats();
    return [c.epoch, c.cellsBuilt, c.total, c.aggregates, presentationBudget, candidateBudget, detailMaxDist,
      lastFocusKey, gen.pending(), ws.rebands, ws.settled, demo.nearMax, demo.midMax, showBands, forceDetail].join('|');
  }

  function stepContent(force) {
    const t0 = performance.now();
    if (gen.pending()) gen.step(4);
    generationMs = performance.now() - t0;
    const sig = contentSignature();
    if (!force && sig === lastSignature && levels) return;
    lastSignature = sig;
    const cells = gen.cells();
    const cellDist = new Map();
    for (const c of cells) cellDist.set(c.k, c.dist);
    const t1 = performance.now();
    const ranked = BUDGET.rankCells(cells, presentationBudget);
    rankMs = performance.now() - t1;
    const t2 = performance.now();
    const pres = PRESENT.build({
      cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand,
      previous: levels ? levels.levels : null, nearMax: demo.nearMax, midMax: demo.midMax
    });
    levels = pres;
    const layer = P3.build({ P: P, S: S, PL: PL, radius: PL.R_PLANET, near: pres.near, residual: pres.residual,
      intermediate: pres.intermediate, distant: pres.distant, counters: pres.counters, ground: groundForPop, cellDist: cellDist,
      canopyCover: demo.canopyCover });
    lastLayer = layer;
    applyLayer(layer);
    populationMs = performance.now() - t2;
  }

  /** Bring the ground under the observer up to date: one persistent surface, re-anchored continuously. */
  let lastFocusFraction = { i: 0, j: 0 };
  function syncTerrain() {
    const frac = PL.cellOfWalker(walker, W, H);
    lastFocusFraction = { i: frac.i, j: frac.j };
    const t0 = performance.now();
    const wantColour = frameCount % 32 === 0;
    const res = terrain.update({ i: frac.i, j: frac.j }, { continuous: true, colours: wantColour });
    if (wantColour) coloursDirty = true;
    if (res.built) { syncTerrainMesh(true); lastTerrainBuildMs = res.ms; }
    else if (res.updated) {
      syncTerrainMesh(false); lastAnchorMs = res.ms; terrainAnchors++;
    }
    terrainMs = performance.now() - t0;
    return res;
  }

  /* ---------------------------------------------------------------- camera and input ------------------------ */
  const input = { forward: 0, strafe: 0, turn: 0, pitch: 0, rise: 0, run: false };
  let clockTime = 0, disposedWorlds = 0;
  let speed = 0, eyeRadius = 0, lastGround = null;

  function updateCamera(dt) {
    const target = PL.walkerFrame(S, P, walker, renderedGround);
    const targetR = target.radius;
    /* Ground following: snap up (never let the eye enter the mesh), ease down (no stair-stepping on a descent). */
    if (!eyeRadius || targetR > eyeRadius) eyeRadius = targetR;
    else eyeRadius += (targetR - eyeRadius) * Math.min(1, (dt || 0) * 12);
    if (eyeRadius < targetR - 0.0001) eyeRadius = targetR;
    lastGround = targetR - (walker.alt || 0);
    camera.position.set(target.up.x * eyeRadius, target.up.y * eyeRadius, target.up.z * eyeRadius);
    camera.up.set(target.up.x, target.up.y, target.up.z);
    const cp = Math.cos(walker.pitch), sp = Math.sin(walker.pitch);
    _p.set(
      camera.position.x + target.forward.x * cp * 30 + target.up.x * sp * 30,
      camera.position.y + target.forward.y * cp * 30 + target.up.y * sp * 30,
      camera.position.z + target.forward.z * cp * 30 + target.up.z * sp * 30
    );
    camera.lookAt(_p);
    /* Recorded-condition sun, plus a weak fill from the opposite side so canopy interiors are readable without
     * flattening the shading. */
    const sunInfo = sunForWalker();
    sun.position.set(camera.position.x + sunInfo.dir.x * 80, camera.position.y + sunInfo.dir.y * 80, camera.position.z + sunInfo.dir.z * 80);
    sun.target.position.copy(camera.position);
    sun.target.updateMatrixWorld();
    fill.position.set(camera.position.x - sunInfo.dir.x * 60 + target.up.x * 20, camera.position.y - sunInfo.dir.y * 60 + target.up.y * 20, camera.position.z - sunInfo.dir.z * 60 + target.up.z * 20);
    fill.target.position.copy(camera.position);
    fill.target.updateMatrixWorld();
    if (sea) matWater.opacity = 0.78 + 0.03 * Math.sin(clockTime * 0.6);
    return sunInfo;
  }

  function move(dt) {
    const turnRate = (input.run ? 1.35 : 1.9);
    walker.heading = ((walker.heading + input.turn * turnRate * dt + Math.PI) % PL.TAU + PL.TAU) % PL.TAU - Math.PI;
    walker.pitch = clamp(walker.pitch + input.pitch * 1.15 * dt, -1.32, 1.2);
    if (input.rise) walker.alt = clamp(walker.alt + input.rise * 2.4 * dt, 0, PL.EYE_HIGH);
    /* Acceleration: a walker starts and stops over a few tenths of a second, but running is immediately faster. */
    const targetSpeed = (input.run ? 8.5 : 2.9) * Math.min(1, Math.hypot(input.forward, input.strafe));
    speed += (targetSpeed - speed) * Math.min(1, dt * 9);
    if (input.forward || input.strafe) PL.walk(S, P, walker, input.forward, input.strafe, speed * dt);
    COLLIDE.clampAltitude(walker, 0);
    /* Trunk collision: a short tangential push out of any trunk the body has entered. */
    if (trunksNear.length) {
      const fr = PL.walkerFrame(S, P, walker, renderedGround);
      const pos = { x: fr.position.x, y: fr.position.y, z: fr.position.z };
      const push = COLLIDE.trunkPush(walker, fr, pos, trunksNear, 0.34);
      trunkHits = push.hits;
      if (push.hits) COLLIDE.applyPush(PL, walker, push, PL.R_PLANET);
    } else trunkHits = 0;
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
  let running = true, lastNow = 0, frameCount = 0, sunInfo = null;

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
    sunInfo = updateCamera(dt);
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
    walker.heading = ((walker.heading + dx * 0.0032 + Math.PI) % PL.TAU + PL.TAU) % PL.TAU - Math.PI;
    walker.pitch = clamp(walker.pitch - dy * 0.0026, -1.32, 1.2);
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
    flora.dispose();
    if (cardGeo) { cardGeo.dispose(); resources.disposed++; cardGeo = null; }
    P3.clearSpecs();
    /* 2. install the new authority in every consumer */
    P = nextP; W = P.W; H = P.H;
    gen.replaceSource({ P: P, surface: S, world: W6, tier: tier });
    gen.setCandidateBudget(candidateBudget);
    gen.setDetailMaxDist(detailMaxDist);
    walker.lon = 0; walker.lat = 0; walker.alt = PL.EYE_GROUND; walker.heading = 0; walker.pitch = 0;
    speed = 0; eyeRadius = 0; lastGround = null;
    lodWalker = LOD.createWalker({ cells: demo.cells, radius: demo.ringRadius, W: W, H: H, margin: 1, cx: 0, cy: 0 });
    levels = null; lastSignature = ''; lastFocusKey = ''; settledAt = null; idleSince = null;
    demo.seed = (P.p && P.p.seed) || 0;
    disposedWorlds++;
    applyAtmosphere();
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
    const terrainBytes = trec ? trec.pos.byteLength + trec.nor.byteLength + trec.col.byteLength + trec.idx.byteLength + trec.lon.byteLength * 2 + trec.dir.byteLength : 0;
    const instBytes = (populationInfo.instances + populationInfo.standInstances + populationInfo.cards) * 64;
    const mem = (typeof performance !== 'undefined' && performance.memory) ? performance.memory.usedJSHeapSize / 1048576 : null;
    const cell = focusCell(), prof = focusProfile();
    const walkerFrame = PL.walkerFrame(S, P, walker, renderedGround);
    const analytic = PL.groundRadiusAt(S, P, lastFocusFraction.i, lastFocusFraction.j);
    groundSeparation = walkerFrame.radius - (walker.alt || 0) - analytic;
    return {
      seed: demo.seed, year: P.year | 0,
      focus: { i: cell.i, j: cell.j },
      focusFraction: { i: +lastFocusFraction.i.toFixed(3), j: +lastFocusFraction.j.toFixed(3) },
      biome: prof ? prof.name : 'unknown',
      walker: {
        lonDeg: +(PL.wrapLon(walker.lon) * PL.R2D).toFixed(2), latDeg: +(walker.lat * PL.R2D).toFixed(2),
        headingDeg: +(((walker.heading * PL.R2D) % 360 + 360) % 360).toFixed(1), alt: +walker.alt.toFixed(2),
        eyeHeight: +walkerFrame.radius.toFixed(2), groundSeparation: +groundSeparation.toFixed(4), speed: +speed.toFixed(2),
        trunkHits: trunkHits
      },
      sun: sunInfo ? { elevationDeg: +(sunInfo.elevation * PL.R2D).toFixed(1), azimuthDeg: +(sunInfo.azimuth * PL.R2D).toFixed(0), declinationDeg: +((P.decl || 0) * PL.R2D).toFixed(1) } : null,
      band: { nearMax: demo.nearMax, midMax: demo.midMax },
      terrain: {
        rings: ts.rings, segments: ts.segments, verts: ts.verts, tris: ts.tris, built: ts.builds, anchors: ts.anchors,
        disposed: ts.disposed, overshoot: ts.overshoot, avgMs: +ts.avgMs.toFixed(3), worstMs: +ts.worstMs.toFixed(2),
        lastMs: +lastTerrainBuildMs.toFixed(2), anchorMs: +ts.avgAnchorMs.toFixed(3), anchorWorst: +ts.worstAnchorMs.toFixed(2),
        spacing: trec ? trec.spacing : [], anchorEvents: terrainAnchors
      },
      content: { cells: c.cellsBuilt, pending: gen.pending(), candidates: c.total, records: c.candidateRecords, aggregates: c.aggregates, detailedCells: c.detailedCells, summaryCells: c.summaryCells, candidateBudget: gs.candidateBudget, detailMaxDist: gs.detailMaxDist, epoch: c.epoch, staleRefused: gs.staleRefused, revised: gs.revisedCells, generationMs: +gs.generationMs.toFixed(1) },
      levels: pc ? {
        individuals: pc.individuals, residual: pc.residualStands, stands: pc.stands, impostors: pc.impostors,
        residualPopulation: pc.residualPopulation, omitted: pc.omittedStands, partial: pc.partialStands,
        represented: pc.represented, authoritative: pc.authoritative, doubleCounted: pc.doubleCounted,
        distinctSpecies: pc.distinctSpecies
      } : null,
      detail: populationInfo.detailMix || { 0: 0, 1: 0, 2: 0 },
      detailTriangles: populationInfo.byDetail || { 0: 0, 1: 0, 2: 0 },
      draw: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, instancedMeshes: plantMeshes.length + standMeshes.length + (cardMesh ? 1 : 0) + (animal ? ANIMAL_PARTS.length : 0), terrainMeshes: terrainMesh ? 1 : 0, populationTriangles: populationInfo.triangles, instances: populationInfo.instances, standInstances: populationInfo.standInstances, cards: populationInfo.cards },
      canopy: lastLayer && lastLayer.canopy ? lastLayer.canopy : null,
      animals: { alive: animalInfo.alive, drawn: animalInfo.drawn, cropped: animalInfo.cropped, parts: animalInfo.parts, species: animalInfo.species, behaviour: animalInfo.behaviour, patchMs: +patchMs.toFixed(1), anchor: patchAnchor, age: +patchAge.toFixed(1) },
      frame: fc,
      timing: { generation: +generationMs.toFixed(2), rank: +rankMs.toFixed(2), population: +populationMs.toFixed(2), terrain: +terrainMs.toFixed(2), cpu: fc.cpu.p50 === null ? null : +fc.cpu.p50.toFixed(2) },
      memory: { terrainBytes, geometryBytes, instanceBytes: instBytes, jsHeapMB: mem === null ? null : +mem.toFixed(1) },
      resources: { live: liveResources(), created: resources.created, disposed: resources.disposed, worlds: disposedWorlds },
      streaming: { resident: ws.resident, wanted: ws.wanted || 0, newChunks: ws.newChunks, rebands: ws.rebands, tracking: ws.tracking, settled: settledAt !== null, settleChanges: ws.lastSettleChanges || 0 },
      config: { candidateBudget, presentationBudget, detailMaxDist, showBands, forceDetail, tier, cells: demo.cells, ringRadius: demo.ringRadius, terrainSegments: demo.terrainSegments, terrainBudgetMs: demo.terrainBudgetMs }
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

  /** GPU overdraw, measured by drawing each layer additively at 1/255 into an offscreen target and reading it back. */
  function measureOverdraw() {
    const Wd = 160, Hd = 90;
    const rt = new THREE.WebGLRenderTarget(Wd, Hd, { type: THREE.UnsignedByteType, depthBuffer: true });
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 / 255, blending: THREE.AdditiveBlending, depthTest: true, depthWrite: false, side: THREE.DoubleSide });
    const prevOverride = scene.overrideMaterial, prevTarget = renderer.getRenderTarget();
    scene.overrideMaterial = mat;
    const out = {};
    const layers = { all: [terrainGroup, plantGroup, standGroup, cardGroup, animalGroup], terrain: [terrainGroup], plants: [plantGroup], stands: [standGroup], cards: [cardGroup], animals: [animalGroup] };
    const vis = {};
    for (const g of layers.all) vis[g.uuid] = g.visible;
    const buf = new Uint8Array(Wd * Hd * 4);
    for (const [name, groups] of Object.entries(layers)) {
      for (const g of layers.all) g.visible = groups.indexOf(g) >= 0;
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(rt, 0, 0, Wd, Hd, buf);
      let sum = 0, covered = 0;
      for (let i = 0; i < Wd * Hd; i++) {
        const v = buf[i * 4]; /* additive white: R counts fragments, 1 per fragment */
        if (v > 0) { covered++; sum += v; }
      }
      out[name] = { fragments: sum, coveredPixels: covered, pixels: Wd * Hd, overdraw: covered ? +(sum / covered).toFixed(2) : 0, coverage: +(covered / (Wd * Hd)).toFixed(3) };
    }
    for (const g of layers.all) g.visible = vis[g.uuid];
    scene.overrideMaterial = prevOverride;
    renderer.setRenderTarget(prevTarget);
    mat.dispose(); rt.dispose();
    return out;
  }

  function gpuTimerProbe() {
    const gl = renderer.getContext();
    const ext2 = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const ext1 = ext2 ? null : gl.getExtension('EXT_disjoint_timer_query');
    return {
      available: !!(ext2 || ext1), extension: ext2 ? 'EXT_disjoint_timer_query_webgl2' : ext1 ? 'EXT_disjoint_timer_query' : null,
      note: ext2 || ext1 ? 'available but not measured here (asynchronous readback needs a settled frame; the extension is frequently disabled in cloud Chrome)'
        : 'GPU timing extension unavailable: no GPU time was measured. Renderer.info timing is submission counts only.'
    };
  }

  /** Mobile/narrow observation: a compact information block that can be collapsed, leaving the world visible. */
  function observationInfo() {
    const s = stats();
    return {
      place: s.focus.i + ', ' + s.focus.j + ' · ' + s.walker.latDeg + '°',
      biome: s.biome, heading: s.walker.headingDeg + '°', alt: s.walker.alt.toFixed(2), speed: s.walker.speed.toFixed(1),
      population: s.levels ? s.levels.represented.plant + s.levels.represented.fungi : null,
      authoritative: s.levels ? s.levels.authoritative.plant + s.levels.authoritative.fungi : null,
      animals: s.animals.drawn, triangles: s.draw.triangles, calls: s.draw.calls
    };
  }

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
      gpuTimer: gpuTimerProbe(),
      note: 'cloud browser on a shared virtual machine; not representative hardware performance'
    };
    const result = { environment, stages: {}, seed: demo.seed, revision: 'spike2-r2' };

    /* 1. Terrain: 50 full rebuilds (R1 measured three) and the continuous anchor path. */
    const buildSamples = [], anchorSamples = [];
    for (let rep = 0; rep < 50; rep++) {
      clearTerrainMesh();
      terrain.replaceWorld(P, S);
      const t0 = performance.now();
      terrain.update({ i: lastFocusFraction.i, j: lastFocusFraction.j }, { continuous: true, colours: true });
      syncTerrainMesh(true);
      buildSamples.push(performance.now() - t0);
    }
    for (let rep = 0; rep < 200; rep++) {
      const t0 = performance.now();
      const res = terrain.update({ i: lastFocusFraction.i + rep * 0.01, j: lastFocusFraction.j + rep * 0.005 }, { continuous: true, colours: rep % 32 === 0 });
      anchorSamples.push(res.ms);
    }
    terrain.update({ i: lastFocusFraction.i, j: lastFocusFraction.j }, { continuous: true, colours: true });
    syncTerrainMesh(true);
    renderer.info.reset(); renderer.render(scene, camera);
    const trec = terrain.record();
    result.stages.terrain = {
      buildMs: computeFrameStats(buildSamples), anchors: computeFrameStats(anchorSamples),
      rings: trec ? trec.rings.length : 0, segments: trec ? trec.segments : 0,
      verts: trec ? trec.verts : 0, triangles: trec ? trec.tris : 0,
      drawCalls: renderer.info.render.calls, submittedTriangles: renderer.info.render.triangles,
      radiusCells: trec ? trec.rings[trec.rings.length - 1] : 0,
      spacing: trec ? trec.spacing : [], terrainBytes: stats().memory.terrainBytes,
      integrity: trec ? T.meshIntegrity(trec) : null,
      /* Track A2: the empirical interpolation distribution, separated by annulus, terrain type and latitude. */
      interpolation: trec ? T.interpolationReport(trec, { P: P, S: S, stride: 3 }) : null,
      rim: trec ? [0.95, 1.35, 4, 7.5].map(alt => ({ alt: alt, maxExposure: T.rimExposure(trec, { alt: alt }).maxExposure })) : [],
      anchorsMeasured: anchorSamples.length, rebuildsMeasured: buildSamples.length
    };

    /* 2. Population: rebuild from cache; then each geometry level on the identical population. */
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
      counters: levels ? levels.counters : null, content: stats().content, detailMix: populationInfo.detailMix
    };
    const levelsOut = {};
    for (const d of [0, 1, 2]) {
      forceDetail = d; lastSignature = '';
      const t0 = performance.now();
      stepContent(true);
      const buildMs = performance.now() - t0;
      renderer.info.reset(); renderer.render(scene, camera);
      levelsOut[d] = {
        triangles: populationInfo.triangles, submitted: renderer.info.render.triangles, calls: renderer.info.render.calls,
        instances: populationInfo.instances + populationInfo.standInstances, buildMs: +buildMs.toFixed(1),
        byDetail: populationInfo.byDetail, overdraw: measureOverdraw()
      };
    }
    forceDetail = null; lastSignature = ''; stepContent(true);
    result.stages.levels = levelsOut;
    result.stages.overdraw = measureOverdraw();
    /* Track B2/D: how much canopy the drawn woodland asks for, and whether it fits its own footprint. */
    result.stages.density = lastLayer ? P3.densityReport({ near: lastLayer.near, stands: lastLayer.stands, P: P, S: S, PL: PL }) : null;

    /* 3. Frame distribution: real rAF frames, idle / walking / turning. */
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
    const idle = await rafSample(45, () => { input.forward = 0; input.turn = 0; input.run = false; });
    const walk = await rafSample(45, () => { input.forward = 1; input.run = true; }, () => { input.forward = 0; input.run = false; });
    const turn = await rafSample(30, () => { input.turn = 1; }, () => { input.turn = 0; });
    result.stages.frames = { idle, walk, turn, note: 'rAF interval and in-page CPU time, this cloud browser, this viewport' };

    /* 4. Budget changes. */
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
    gen.setCandidateBudget(candBefore); lastSignature = ''; stepContent(true);
    result.stages.candidates = { budget: 2000, rebuildMs: +candMs.toFixed(1), counters: candCounters };

    /* 5. Replacement: ten worlds in a row, and what each one released. */
    const repRuns = [];
    for (let i = 0; i < 10; i++) {
      const before = stats();
      const rep = replaceWorld();
      repRuns.push({ ms: +rep.ms.toFixed(1), disposed: rep.disposed, liveBefore: before.resources.live, liveAfter: stats().resources.live, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, fingerprint: rep.fingerprint });
    }
    result.stages.replacement = { runs: repRuns, count: repRuns.length };
    const after = stats();

    /* 6. Traversal and repeatability (Track A1). Go somewhere, come back to the same pose, and compare the four
     * components of the equivalence contract separately, naming the first that differs. */
    const startCell = focusCell();
    const startHeading = walker.heading;
    goToCell(startCell.i, startCell.j, startHeading);
    const snap = r => ({
      pos: r.pos.slice(), nor: r.nor.slice(), col: r.col.slice(), h: r.h.slice(), fi: r.fi.slice(), fj: r.fj.slice(),
      idx: r.idx.slice(), lon: r.lon.slice(), lat: r.lat.slice(), focus: { i: r.focus.i, j: r.focus.j },
      /* The probes intersect the snapshot with the disc, which needs the layout and the focus geography: without these
       * the bench's surface-probe step threw on the snapshot (R3's first bench run). */
      focusGeo: r.focusGeo, layout: r.layout, maxR: r.maxR,
      rings: r.rings, segments: r.segments, verts: r.verts, tris: r.tris, radius: r.radius, anchors: r.anchors, version: r.version
    });
    const probeR = r => T.SURFACE_PROBES.map(p => {
      const hit = T.renderedRadiusAt(r, P, r.focus.i + p[0], r.focus.j + p[1]);
      return hit.radius === null ? 0 : hit.radius;
    });
    const recA = snap(terrain.record());
    const sigA = T.signature(terrain.record(), P);
    const headingA = walker.heading, frameA = PL.frameOfGeo(walker.lon, walker.lat);
    const residencyA = residentKeys().split('|').filter(Boolean);
    const presentationA = presentationSignature();
    const countersA = JSON.stringify(levels ? levels.counters : null);
    const canonA = canonicalPresentation();
    const trav = traverse(420, Math.PI / 2 + 0.05);
    result.stages.traversal = trav;
    goToCell(startCell.i, startCell.j, startHeading);
    const recB = terrain.record();
    const sigB = T.signature(recB, P);
    const headingB = walker.heading, frameB = PL.frameOfGeo(walker.lon, walker.lat);
    const residencyB = residentKeys().split('|').filter(Boolean);
    const presentationB = presentationSignature();
    const divergence = T.firstDivergence(recA, recB, {
      headingA: headingA, headingB: headingB, frameA: frameA, frameB: frameB,
      residencyA: residencyA, residencyB: residencyB, probeA: probeR(recA), probeB: probeR(recB)
    });
    const canonB = canonicalPresentation();
    result.stages.traversalRepeat = {
      start: { i: startCell.i, j: startCell.j, headingDeg: +(startHeading * PL.R2D).toFixed(2) },
      divergence: divergence,
      firstDivergentComponent: divergence.component,
      geographySame: sigA.geography === sigB.geography, topologySame: sigA.topology === sigB.topology,
      surfaceSame: sigA.surface === sigB.surface, headingSame: Math.abs(headingA - headingB) < 1e-9,
      countersSame: JSON.stringify(levels ? levels.counters : null) === countersA,
      presentationLiveSame: presentationA === presentationB,
      /* The path-independent answer: re-planning from the same pose gives the same presentation after a 420-step
       * traversal, even though the live resident set differs. */
      canonical: {
        sameAfterTraversal: canonA.signature === canonB.signature,
        countersSame: JSON.stringify(canonA.counters) === JSON.stringify(canonB.counters),
        liveDiffersFromCanonical: presentationB !== canonB.signature
      },
      signatures: { before: sigA, after: sigB },
      note: 'geography/topology/surface are pose functions and must match; presentation differs only because the live resident set is path-dependent. The canonical re-plan is the path-independent presentation.'
    };

    /* 7. Memory. */
    result.memory = {
      terrainAttributeBytes: stats().memory.terrainBytes,
      populationGeometryBytes: stats().memory.geometryBytes,
      instanceMatrixBytes: stats().memory.instanceBytes,
      jsHeapMB: stats().memory.jsHeapMB,
      rendererGeometries: renderer.info.memory.geometries,
      rendererTextures: renderer.info.memory.textures
    };
    result.counters = stats();
    return result;
  }

  /* ---------------------------------------------------------------- debug hooks ------------------------------- */
  /**
   * Move the observer out of any plant standing on the spawn point. A cell centre is not guaranteed to be open ground: a
   * tree in the neighbouring cell, compressed into its own footprint, can stand a unit from the eye and fill the frame
   * with canopy (this happened at the first R2 opening view). The correction is a few small geodesic steps away from the
   * nearest instance, never into water, and only at spawn — walking is not teleported.
   */
  /** The horizontal reach of a species' foliage, and whether any of it reaches an ordinary eye. Cached per species. */
  const blockReachCache = new Map();
  function blockReach(sp) {
    const key = sp && (sp.id !== undefined ? 'id:' + sp.id : 'n:' + sp.name);
    const hit = blockReachCache.get(key); if (hit) return hit;
    const desc = S.modelSpec(sp);
    let r = Math.max(0.12, (desc && desc.size ? desc.size : 1) * 0.06), low = false;
    for (const p of (desc && desc.parts) || []) {
      if (p.shape === 'cyl' || p.shape === 'cap' || p.shape === 'berry') continue;
      const reach = Math.hypot((p.pos && p.pos[0]) || 0, (p.pos && p.pos[2]) || 0) + 0.5 * Math.hypot((p.scale && p.scale[0]) || 0, (p.scale && p.scale[2]) || 0);
      if (reach > r) r = reach;
      const bottom = ((p.pos && p.pos[1]) || 0) - 0.5 * Math.abs((p.scale && p.scale[1]) || 0);
      if (bottom < PL.EYE_GROUND + 0.3) low = true;
    }
    const out = { r: r, low: low };
    blockReachCache.set(key, out);
    return out;
  }

  function spawnClearance(minDist, maxRadius) {
    if (!lastLayer) return 0;
    /* Only woody plants block a spawn. R2 measured distance to every instance, so a 3-unit clearance was impossible in a
     * forest and the loop gave up inside a trunk (the R3 diagnostic capture is a purple trunk filling the frame). Grass
     * and herbs are not obstacles; a tree is. */
    const items = [];
    for (const g of lastLayer.near.concat(lastLayer.stands)) {
      if (!speciesIsTree(g.sp)) continue;
      const reach = blockReach(g.sp);
      for (const it of g.items) items.push({ x: it.x, y: it.y, z: it.z, r: reach.r * (it.scale || 1), low: reach.low });
    }
    if (!items.length) return 0;
    const need = minDist === undefined ? 2.2 : Math.max(0.35, minDist * 0.7);
    const bearing = walker.heading;
    const p0 = PL.walkerFrame(S, P, walker, groundForPop).position;
    /* A species whose foliage reaches below the eye blocks by its crown, not only by its bole: a conifer keeps its
     * needles to the ground, so spawning beside one put the camera inside a green wall (R3's first 0.95-unit capture).
     * A species whose crown starts above the head is passed under, and only its trunk is an obstacle. */
    const nearestAt = p => {
      let nd = Infinity;
      for (const it of items) {
        /* Low crowns block at chest height, where the eye is; high crowns only at the bole. */
        const r = it.low ? it.r : it.r * 0.18 + 0.12;
        const d = Math.hypot(it.x - p.x, it.z - p.z) - r;
        if (d < nd) nd = d;
      }
      return nd;
    };
    const clear0 = nearestAt(p0);
    if (clear0 >= need) return 0;
    /* Search the tangent plane around the spawn for the open spot nearest to it, on dry ground. Sampling 24 bearings at
     * three radii is a few hundred distance tests, once, at start. */
    let best = null;
    const start = { lon: walker.lon, lat: walker.lat };
    const reach = maxRadius === undefined ? 4.6 : Math.max(0.5, maxRadius);
    for (const rad of [1.0, 2.0, 3.2, 4.6].filter(r => r <= reach + 1e-9)) {
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * PL.TAU;
        const g = PL.destination(start.lon, start.lat, rad, a, PL.LAT_LIMIT);
        const c = PL.cellOfGeo(g, W, H);
        /* Dry ground, not a beach: the first R3 pass accepted 2 cm above the waterline and a Places jump could land on a
         * shelf whose cell is labelled shallow sea. */
        if (!(PL.heightAt(S, P, c.i, c.j) > 0.3)) continue;
        const pos = PL.pointAtCell(S, P, c.i, c.j, 0, groundForPop);
        const cl = nearestAt(pos);
        if (!best || cl > best.clear + 1e-9) best = { lon: g.lon, lat: g.lat, clear: cl, rad: rad };
        if (cl >= need + 1.0) { best = { lon: g.lon, lat: g.lat, clear: cl, rad: rad }; k = 24; }
      }
      if (best && best.clear >= need) break;
    }
    if (!best || best.clear <= clear0 + 0.15) return 0;
    const from = PL.walkerFrame(S, P, walker, groundForPop).position;
    walker.lon = best.lon; walker.lat = best.lat;
    const to = PL.walkerFrame(S, P, walker, groundForPop).position;
    walker.heading = bearing;
    return Math.max(0, Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z));
  }

  function goToCell(i, j, heading) {
    const g = PL.geoOfCell(i, j, W, H);
    walker.lon = g.lon; walker.lat = g.lat;
    if (heading !== undefined) walker.heading = heading;
    speed = 0; eyeRadius = 0;
    lastFocusKey = ''; lastSignature = '';
    syncFocus(true);
    syncTerrain();
    stepContent(true);
    updateAnimals(0);
    updateCamera(1);
    return stats();
  }

  /** Spawn clearance is a one-time presentation action, not part of every jump: applying it on each goToCell made a return
   * to the same cell produce a different instanced signature (the bench's traversalRepeat check caught it), because the
   * nudge depended on the streaming state left by the previous visit. */
  function clearSpawn(minDist, maxRadius) {
    const moved = spawnClearance(minDist === undefined ? 3.0 : minDist, maxRadius);
    syncFocus(true);
    syncTerrain();
    stepContent(true);
    updateAnimals(0);
    updateCamera(1);
    return moved;
  }

  function settle() {
    for (let n = 0; n < 60 && gen.pending(); n++) { stepContent(true); syncTerrain(); }
    lodWalker.settle(); settledAt = performance.now();
    lastSignature = '';
    stepContent(true);
    return stats();
  }

  /** Walk without rAF for a measured traversal: real geodesic steps, real content and terrain updates. */
  function traverse(steps, turnBias) {
    const dt = 1 / 30;
    let moved = 0, previous = { lon: walker.lon, lat: walker.lat }, anchors0 = terrain.stats().anchors, builds0 = terrain.stats().builds;
    const visited = new Set(), resident = [], signatures = [];
    const t0 = performance.now();
    const anchorMs = [];
    for (let i = 0; i < steps; i++) {
      input.forward = 1; input.run = true;
      input.turn = turnBias ? Math.sin(i / 37) * 0.3 : 0;
      move(dt);
      const before = terrain.stats();
      syncFocus(false);
      syncTerrain();
      const after = terrain.stats();
      if (after.anchors > before.anchors) anchorMs.push(after.anchorMs - before.anchorMs);
      stepContent(false);
      moved += PL.distance(previous.lon, previous.lat, walker.lon, walker.lat);
      previous = { lon: walker.lon, lat: walker.lat };
      const cell = focusCell();
      visited.add(cell.i + ',' + cell.j);
      if (i % 60 === 0) { resident.push(lodWalker.stats().resident); signatures.push(api.signature()); }
    }
    input.forward = 0; input.turn = 0; input.run = false;
    const ms = performance.now() - t0;
    settle();
    const ts = terrain.stats();
    return {
      steps: steps, distanceUnits: +moved.toFixed(1), distanceCells: +(moved / PL.CELL_UNITS).toFixed(1),
      wallMs: +ms.toFixed(0), cellsVisited: visited.size,
      resident: resident, signatures: signatures.length, distinctSignatures: new Set(signatures).size,
      terrainAnchors: ts.anchors - anchors0, terrainBuilds: ts.builds - builds0,
      anchorMs: computeFrameStats(anchorMs),
      final: { lonDeg: +(walker.lon * PL.R2D).toFixed(2), latDeg: +(walker.lat * PL.R2D).toFixed(2), cell: focusCell() },
      popDoubleCounted: levels ? levels.counters.doubleCounted : null
    };
  }

  const api = {
    frame, loop, resize, look, goToCell, clearSpawn, settle, bench, traverse, replaceWorld, stats, resetFrames,
    setHud, worldFingerprint, observationInfo,
    setCap(n) { presentationBudget = n; lastSignature = ''; stepContent(true); return stats(); },
    setCandidates(n) { candidateBudget = n; gen.setCandidateBudget(n); lastSignature = ''; stepContent(true); return stats(); },
    setDetail(n) { detailMaxDist = n; gen.setDetailMaxDist(n); lastSignature = ''; stepContent(true); return stats(); },
    setBands(on) { showBands = !!on; lastSignature = ''; stepContent(true); return stats(); },
    setForceDetail(n) { forceDetail = n === null || n === undefined ? null : n; lastSignature = ''; stepContent(true); return stats(); },
    setElevated(on) { walker.alt = on ? PL.EYE_HIGH : PL.EYE_GROUND; eyeRadius = 0; updateCamera(1); return stats(); },
    setAlt(h) { walker.alt = clamp(h, 0, PL.EYE_HIGH); eyeRadius = 0; updateCamera(1); return stats(); },
    setPitch(p) { walker.pitch = clamp(p, -1.32, 1.2); updateCamera(1); return stats(); },
    setHeading(h) { walker.heading = h; updateCamera(1); return stats(); },
    input, walker: () => walker,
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
        detail: populationInfo.detailMix, triangles: { terrain: terrainMesh ? terrainMesh.geometry.index.count / 3 : 0, instances: populationInfo.instances, stands: populationInfo.standInstances, cards: populationInfo.cards, byDetail: populationInfo.byDetail }
      };
    },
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
          out.push({ kind: kind, detail: m.userData.detail, count: m.count, maxScale: +maxS.toFixed(2), maxRadius: +maxT.toFixed(1), nan: nan, geometry: [+sz.x.toFixed(2), +sz.y.toFixed(2), +sz.z.toFixed(2)] });
        }
      };
      scan(plantMeshes, 'plant'); scan(standMeshes, 'stand'); if (cardMesh) scan([cardMesh], 'card');
      if (animal) scan(animal.meshes, 'animal');
      return out.sort((x, y) => Math.max(y.geometry[0], y.geometry[1]) - Math.max(x.geometry[0], x.geometry[1]));
    },
    planet: () => P, levels: () => levels, content: () => gen, terrain: () => terrain,
    vocabulary() { return { S: S, PL: PL, T: T, P3: P3, LOD: LOD, CONTENT: CONTENT, BUDGET: BUDGET, PRESENT: PRESENT, COLLIDE: COLLIDE }; },
    start() { running = true; lastNow = 0; requestAnimationFrame(loop); },
    stop() { running = false; },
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
    /** The R2 single signature, kept for comparison. Prefer `signatures()`: it separates the four components. */
    signature() { return presentationSignature(); },
    signatures: signatures,
    canonicalPresentation: canonicalPresentation,
    presentationSignature: presentationSignature,
    interpolation: () => { const r = terrain.record(); return r ? T.interpolationReport(r, { P: P, S: S }) : null; },
    density: () => lastLayer ? P3.densityReport({ near: lastLayer.near, stands: lastLayer.stands, P: P, S: S, PL: PL }) : null,
    canopy: () => (lastLayer && lastLayer.canopy ? lastLayer.canopy : null),
    /** Diagnostic view of the render graph, for isolating a rendering defect layer by layer. */
    view() { return { scene: scene, camera: camera, renderer: renderer, sea: sea, sky: sky, matWater: matWater, matTerrain: matTerrain }; },
    setWaterVisible(on) { if (sea) sea.visible = !!on; return sea ? sea.visible : null; },
    measureOverdraw: measureOverdraw,
    gpuTimer: gpuTimerProbe,
    dispose() {
      api.stop();
      clearPopulationMeshes(); clearAnimals(); clearTerrainMesh();
      if (sky) { scene.remove(sky); sky.geometry.dispose(); resources.disposed++; }
      if (sea) { scene.remove(sea); sea.geometry.dispose(); resources.disposed++; }
      for (const g of geoCache.values()) { g.dispose(); resources.disposed++; }
      geoCache.clear(); flora.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
    }
  };

  buildSkyAndSea();
  resize();
  applyAtmosphere();
  return api;
}
