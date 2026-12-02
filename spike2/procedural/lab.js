/* spike2/procedural/lab.js — AOD-002 WP-09: a page that draws the procedural modules.
 *
 * The modules in this folder are renderer-free on purpose. This file is the one place that turns their plain geometry
 * into three.js objects, so a reviewer can see trees, fruiting bodies, an animal and a settlement without any of them
 * being wired into the spike's terrain renderer yet.
 *
 * What is a prototype here, stated once and shown in the panel:
 *   - the terrain is a synthetic 260 m patch from the height function below, not recorded planet elevation;
 *   - the tree, fungus, animal and settlement placements are scattered by this page, not by ecology;
 *   - the animal's bones are rotated as independent pivots: it reads as a walking quadruped, but it is not a solved
 *     hierarchical rig, and nothing is skinned.
 *
 * Deterministic: the same ?seed and ?view always produce the same instance and triangle counts.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import * as FLORA from './flora.js';
import * as FUNGI from './fungi.js';
import * as FAUNA from './fauna.js';
import * as ANIM from './animation.js';
import * as MAT from './materials.js';
import * as HUD from './hud.js';

const SETTLE = window.SpikeSettlement;

/* ------------------------------------------------------------------------------------------------ query and helpers */
const Q = new URLSearchParams(location.search);
const SEED = (Q.get('seed') || 'aod2').replace(/[^0-9a-z_-]/gi, '');
const VIEW = ['forest', 'fungi', 'fauna', 'town', 'wide'].includes(Q.get('view')) ? Q.get('view') : 'wide';
const STATS = Q.get('stats') === '1';

function hash(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rng(seedText) {
  let a = hash(seedText);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TOWN = { x: 74, z: -34, radius: 34, lat: 31.38 };

/* ----------------------------------------------------------------------------------------------------- synthetic land */
/* Deliberately simple and documented: three sine octaves for relief, a pond south-west of the origin, and a levelled
 * shelf under the settlement so its streets have something flat to stand on. */
function baseHeight(x, z) {
  let h = 3.2 * Math.sin(x * 0.045) * Math.cos(z * 0.038)
        + 1.6 * Math.sin((x + z) * 0.09)
        + 0.75 * Math.sin(x * 0.21) * Math.sin(z * 0.17);
  const pd = Math.hypot(x + 52, z - 34);
  h -= 3.4 * Math.exp(-(pd * pd) / 620);              // pond basin
  const td = Math.hypot(x - TOWN.x, z - TOWN.z);
  const shelf = 1.15 + 0.25 * Math.sin(x * 0.07);
  h += (shelf - h) * smooth(TOWN.radius + 12, TOWN.radius - 6, td);
  return h;
}
const WATER = -0.55;
function heightAt(x, z) { return baseHeight(x, z); }
function moistureAt(x, z) {
  const base = 0.5 + 0.22 * Math.sin(x * 0.021) + 0.14 * Math.cos(z * 0.033);
  const pd = Math.hypot(x + 52, z - 34);
  return clamp01(base + 0.3 * Math.exp(-(pd * pd) / 900));
}
function slopeAt(x, z) {
  const e = 0.75;
  const dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e);
  const dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
  return Math.atan(Math.hypot(dx, dz));
}
const isWater = (x, z) => heightAt(x, z) < WATER;
/* settlement.js samples geography as (lon, lat) degrees relative to its anchor; this page's town is small enough that
 * a flat metres-per-degree mapping is exact to well under a centimetre over the shelf. */
const M_PER_DEG_LAT = 110540;
function settlementSite() {
  const mPerDegLon = 111320 * Math.cos(TOWN.lat * Math.PI / 180);
  return {
    lon: 0, lat: TOWN.lat, radius: 2500000, population: 900,
    sample(lon, lat) {
      const x = TOWN.x + lon * mPerDegLon;
      const z = TOWN.z + lat * M_PER_DEG_LAT;
      return { height: heightAt(x, z), water: isWater(x, z) ? 1 : 0 };
    },
  };
}

/* ---------------------------------------------------------------------------------------------------- mesh utilities */
/* Merge plain {positions,normals,colors,indices} soup into one geometry, optionally transformed. */
function mergeInto(target, geo, opts) {
  const o = opts || {};
  const tx = o.x || 0, ty = o.y || 0, tz = o.z || 0;
  const s = o.scale == null ? 1 : o.scale;
  const yaw = o.yaw || 0;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const base = target.positions.length / 3;
  const P = geo.positions, N = geo.normals, C = geo.colors;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] * s, y = P[i + 1] * s, z = P[i + 2] * s;
    target.positions.push(tx + x * cy - z * sy, ty + y, tz + x * sy + z * cy);
  }
  for (let i = 0; i < N.length; i += 3) {
    const x = N[i], y = N[i + 1], z = N[i + 2];
    target.normals.push(x * cy - z * sy, y, x * sy + z * cy);
  }
  for (let i = 0; i < C.length; i++) target.colors.push(C[i]);
  const I = geo.indices;
  for (let i = 0; i < I.length; i++) target.indices.push(base + I[i]);
  return target;
}
function emptySoup() { return { positions: [], normals: [], colors: [], indices: [] }; }
function soupToGeometry(soup) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(soup.positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(soup.normals, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(soup.colors, 3));
  g.setIndex(soup.indices);
  g.computeBoundingSphere();
  return g;
}
const triangleCount = (soup) => soup.indices.length / 3;

/* -------------------------------------------------------------------------------------------------------- the scene */
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
else if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();
const sky = MAT.skyGradient(0.06);
const skyColor = new THREE.Color(sky[0], sky[1], sky[2]);
scene.background = skyColor;
const fogDensity = MAT.fogDensity(30, 0.62);
scene.fog = new THREE.FogExp2(skyColor.getHex(), fogDensity);

const camera = new THREE.PerspectiveCamera(55, 1, 0.25, 2600);

scene.add(new THREE.HemisphereLight(0xdfeaf6, 0x2f3226, 1.05));
const sun = new THREE.DirectionalLight(0xffe9c9, 2.35);
sun.position.set(-180, 220, 120);
scene.add(sun);

/* ----------------------------------------------------------------------------------------------------------- terrain */
const HALF = 130, SEG = 96;
const terrainGeo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, SEG, SEG);
terrainGeo.rotateX(-Math.PI / 2);
{
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    const wet = moistureAt(x, z);
    const cover = isWater(x, z) ? 0 : clamp01(0.85 - slopeAt(x, z) * 0.9) * (0.5 + 0.5 * wet);
    const a = MAT.terrainAlbedo({
      slope: slopeAt(x, z), altitude: h - WATER, moisture: wet, cover, latitudeDeg: 31,
    });
    colors[i * 3] = a.albedo[0]; colors[i * 3 + 1] = a.albedo[1]; colors[i * 3 + 2] = a.albedo[2];
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
}
const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.96, metalness: 0,
}));
scene.add(terrain);

/* Water plane, only where the basin is below the waterline. */
{
  const w = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90, 1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2b5d63, roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.86 }),
  );
  w.position.set(-52, WATER, 34);
  scene.add(w);
}

/* ------------------------------------------------------------------------------------------------------------ flora */
const counts = { instances: 0, triangles: 0 };
const floraSoup = emptySoup();
{
  const rand = rng(`flora:${SEED}`);
  let placed = 0, guard = 0;
  while (placed < 44 && guard++ < 4000) {
    const x = (rand() * 2 - 1) * (HALF - 6);
    const z = (rand() * 2 - 1) * (HALF - 6);
    if (isWater(x, z)) continue;
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.radius + 6) continue;
    if (slopeAt(x, z) > 0.75) continue;
    const wet = moistureAt(x, z);
    const habitat = { light: 0.5 + 0.45 * rand(), moisture: wet, wind: 0.25 + 0.4 * rand() };
    const spec = FLORA.treeSpec(`${SEED}:tree:${placed}`, { habitat, budget: 520 });
    const geo = FLORA.treeGeometry(spec);
    const before = triangleCount(floraSoup);
    mergeInto(floraSoup, geo, { x, y: heightAt(x, z) - 0.12, z, yaw: rand() * Math.PI * 2, scale: 0.85 + 0.45 * rand() });
    counts.triangles += triangleCount(floraSoup) - before;
    counts.instances += 1;
    placed += 1;
  }
  /* Two fern clumps and a grass tuft near the origin, so the ground cover is not only trunks. */
  for (let i = 0; i < 14; i++) {
    const x = (rand() * 2 - 1) * 26, z = (rand() * 2 - 1) * 26;
    if (isWater(x, z)) continue;
    const spec = FLORA.plantSpec(`${SEED}:plant:${i}`, { kind: i % 3 === 0 ? 'fern' : 'grass', habitat: { moisture: moistureAt(x, z), light: 0.7 } });
    const geo = FLORA.plantGeometry(spec);
    const before = triangleCount(floraSoup);
    mergeInto(floraSoup, geo, { x, y: heightAt(x, z), z, yaw: rand() * 6.28, scale: 0.9 + 0.5 * rand() });
    counts.triangles += triangleCount(floraSoup) - before;
    counts.instances += 1;
  }
  scene.add(new THREE.Mesh(soupToGeometry(floraSoup), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.88, metalness: 0, flatShading: false,
  })));
}

/* ------------------------------------------------------------------------------------------------------------ fungi */
const fungiSoup = emptySoup();
{
  const rand = rng(`fungi:${SEED}`);
  for (let i = 0; i < 52; i++) {
    const x = (rand() * 2 - 1) * 22, z = (rand() * 2 - 1) * 22;
    if (isWater(x, z) || slopeAt(x, z) > 0.6) continue;
    const kind = FUNGI.KINDS[i % FUNGI.KINDS.length];
    const body = FUNGI.build({ kind, seed: `${SEED}:fungus:${i}`, habitat: { humidity: moistureAt(x, z), light: 0.4, substrate: 0.5 } }, 0.55 + 0.45 * rand());
    const before = triangleCount(fungiSoup);
    mergeInto(fungiSoup, body, { x, y: heightAt(x, z), z, yaw: rand() * 6.28, scale: 0.4 + 0.35 * rand() });
    counts.triangles += triangleCount(fungiSoup) - before;
    counts.instances += 1;
  }
  scene.add(new THREE.Mesh(soupToGeometry(fungiSoup), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.7, metalness: 0,
  })));
}

/* ----------------------------------------------------------------------------------------------------- settlement */
let settlementInfo = { buildings: 0 };
{
  const layout = SETTLE.layout(`${SEED}:town`, settlementSite());
  settlementInfo = { buildings: layout.buildings.length, id: layout.id, stage: layout.stage };
  const geo = SETTLE.geometry(layout);
  /* settlement.geometry is a non-indexed triangle soup in local metres. Lift it onto the shelf, shift it to the town
   * centre and let three compute normals, rather than faking an up normal for walls as well as roofs. */
  const P = new Float32Array(geo.positions);
  for (let i = 0; i < P.length; i += 3) {
    const x = TOWN.x + P[i], z = TOWN.z + P[i + 2];
    P[i] = x;
    P[i + 1] = heightAt(x, z) + P[i + 1];
    P[i + 2] = z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.colors), 3));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide,
  }));
  scene.add(mesh);
  counts.triangles += P.length / 9;
  counts.instances += settlementInfo.buildings;
}

/* ---------------------------------------------------------------------------------------------------------- animal */
const animal = { pivot: null, bones: [], gaitName: 'walk', phase: 0 };
{
  const an = FAUNA.anatomy(`${SEED}:fauna`, 'quadruped');
  const group = new THREE.Group();
  const byName = new Map();
  /* Independent pivots at each bone head. This is a pose sketch, not a solved rig: no bone's transform is inherited. */
  for (const bone of an.bones) {
    const dir = new THREE.Vector3(bone.tail[0] - bone.head[0], bone.tail[1] - bone.head[1], bone.tail[2] - bone.head[2]);
    const len = dir.length();
    if (len < 1e-4) continue;
    const mat = new THREE.MeshStandardMaterial({ color: 0x8f7b63, roughness: 0.9, metalness: 0 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(bone.r1, bone.r0, len, 6, 1), mat);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    mesh.position.copy(dir).multiplyScalar(0.5);
    counts.triangles += 6 * 4;                                  // 6 sides, cap-less cylinder
    const pivot = new THREE.Group();
    pivot.position.set(bone.head[0], bone.head[1], bone.head[2]);
    pivot.add(mesh);
    pivot.userData.bone = bone;
    group.add(pivot);
    animal.bones.push(pivot);
    byName.set(bone.name, pivot);
  }
  const px = 2, pz = 15;
  group.position.set(px, heightAt(px, pz) + 0.02, pz);
  group.scale.setScalar(1.15);
  group.rotation.y = -0.7;
  scene.add(group);
  animal.pivot = group;
  animal.byName = byName;
  counts.instances += 1;
}

/* ---------------------------------------------------------------------------------------------------------- camera */
const POSES = {
  wide:     { pos: [118, 62, 148], target: [10, 0, 4] },
  forest:   { pos: [26, 8, 46],    target: [4, 7, 2] },
  fungi:    { pos: [10, 2.4, 20],  target: [0, 0.6, 0] },
  fauna:    { pos: [7, 2.8, 22],   target: [2, 0.9, 15] },
  town:     { pos: [104, 20, 4],   target: [74, 3, -34] },
};
const pose = POSES[VIEW];
const orbit = { yaw: 0, pitch: 0, radius: 1, target: new THREE.Vector3(...pose.target) };
{
  const off = new THREE.Vector3(...pose.pos).sub(orbit.target);
  orbit.radius = off.length();
  orbit.yaw = Math.atan2(off.x, off.z);
  orbit.pitch = Math.asin(off.y / orbit.radius);
}
function placeCamera() {
  const cp = Math.cos(orbit.pitch);
  camera.position.set(
    orbit.target.x + Math.sin(orbit.yaw) * cp * orbit.radius,
    orbit.target.y + Math.sin(orbit.pitch) * orbit.radius,
    orbit.target.z + Math.cos(orbit.yaw) * cp * orbit.radius,
  );
  camera.lookAt(orbit.target);
}
placeCamera();

let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', (e) => { dragging = false; try { canvas.releasePointerCapture(e.pointerId); } catch (_) { /* already released */ } });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  orbit.yaw -= (e.clientX - lastX) * 0.006;
  orbit.pitch = Math.max(-0.25, Math.min(1.35, orbit.pitch + (e.clientY - lastY) * 0.005));
  lastX = e.clientX; lastY = e.clientY;
  placeCamera();
});
canvas.addEventListener('wheel', (e) => {
  orbit.radius = Math.max(3, Math.min(420, orbit.radius * (1 + Math.sign(e.deltaY) * 0.08)));
  placeCamera();
  e.preventDefault();
}, { passive: false });

/* ------------------------------------------------------------------------------------------------------------- HUD */
const el = (id) => document.getElementById(id);
let hud = HUD.createHud({
  heading: orbit.yaw,
  prompts: [
    { id: 'inspect', label: 'Inspect', priority: 3 },
    { id: 'track', label: 'Track', priority: 2 },
    { id: 'sample', label: 'Sample soil', priority: 1 },
  ],
});
hud = HUD.update(hud, {
  type: 'focus',
  target: {
    kind: 'terrain', id: 'patch', name: 'Synthetic shelf',
    fields: [
      { label: 'elevation', value: HUD.formatElevation(heightAt(0, 0) - WATER), confidence: 'generated' },
      { label: 'moisture', value: `${Math.round(moistureAt(0, 0) * 100)}%`, confidence: 'generated' },
    ],
  },
});
hud = HUD.update(hud, { type: 'notice', notice: { id: 'lab', text: 'Procedural prototypes — not recorded planet content.', ttlTicks: 100000 } });
function renderHud() {
  el('where').textContent = `${VIEW} view · ${settlementInfo.stage || 'settlement'} · ${settlementInfo.buildings} buildings`;
  el('compass').textContent = `${hud.compass.cardinal} ${hud.compass.headingDeg}°`;
  el('count-instances').textContent = String(counts.instances);
  el('count-triangles').textContent = counts.triangles.toLocaleString('en-US');
  el('count-calls').textContent = String(renderer.info.render.calls);
  el('seed').textContent = SEED;
  el('view-name').textContent = VIEW;
  el('focus').replaceChildren();
  if (hud.focus) {
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = `${hud.focus.name} (${hud.focus.kind})`;
    el('focus').append(name);
    for (const f of hud.focus.fields) {
      const row = document.createElement('div');
      row.className = 'field';
      const k = document.createElement('span'); k.textContent = f.label;
      const v = document.createElement('span'); v.textContent = f.value;
      row.append(k, v);
      el('focus').append(row);
    }
  }
  el('prompts').replaceChildren();
  for (const p of hud.prompts) {
    const s = document.createElement('span');
    s.textContent = p.label;
    el('prompts').append(s);
  }
  el('notices').replaceChildren();
  for (const n of hud.notices) {
    const d = document.createElement('div');
    d.textContent = n.text;
    el('notices').append(d);
  }
}
renderHud();

/* -------------------------------------------------------------------------------------------------------- animation */
const clock = new THREE.Clock();
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function poseAnimal(dt) {
  animal.phase = (animal.phase + dt * 1.15) % 1;
  const pose = ANIM.gait(animal.gaitName, animal.phase, {});
  for (const pivot of animal.bones) {
    const name = pivot.userData.bone.name;
    const joint = pose.joints[name];
    if (!joint || !joint.rot) continue;
    pivot.rotation.set(joint.rot[0], joint.rot[1], joint.rot[2]);
  }
  animal.pivot.position.y = heightAt(animal.pivot.position.x, animal.pivot.position.z) + 0.02 +
    0.018 * Math.sin(animal.phase * Math.PI * 4);
}

let frames = 0;
function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  poseAnimal(dt);
  hud = HUD.update(hud, { type: 'tick', tick: hud.tick + 1 });
  renderer.render(scene, camera);
  if (frames % 30 === 0) el('count-calls').textContent = String(renderer.info.render.calls);
  if (STATS && frames % 30 === 0) {
    const stats = {
      seed: SEED, view: VIEW, instances: counts.instances, triangles: counts.triangles,
      buildings: settlementInfo.buildings, cameras: [camera.position.x, camera.position.y, camera.position.z],
      modules: ['flora', 'fungi', 'fauna', 'animation', 'materials', 'hud', 'settlement'],
    };
    window.__labStats = stats;
    console.log('LAB_STATS ' + JSON.stringify(stats));
  }
  frames += 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
renderHud();

window.__lab = { counts, camera, orbit, placeCamera, settlementInfo, heightAt };
