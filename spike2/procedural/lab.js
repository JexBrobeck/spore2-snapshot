/* spike2/procedural/lab.js — AOD-002 WP-09: a page that draws the procedural modules.
 *
 * The modules in this folder are renderer-free on purpose. This file is the one place that turns their plain geometry
 * into three.js objects, so a reviewer can see trees, fruiting bodies, an animal and a settlement without any of them
 * being wired into the spike's terrain renderer yet.
 *
 * What is a prototype here, stated once and shown in the panel:
 *   - the terrain is a synthetic 260 m patch from the height function below, not recorded planet elevation;
 *   - the tree, fungus, animal and settlement placements are scattered by this page, not by ecology;
 *   - the terrain materials, foliar colours and species *assignments* are presentation, not simulated biology;
 *   - the animal is posed by rig.js, which is hierarchical and welded, but it is not skinned and its feet slide.
 *
 * Colour: materials.js returns sRGB-ish triples and says the caller decides whether to convert. This caller converts
 * every vertex colour into the renderer's linear working space exactly once (see `srgbToLinear`); before AOD-002 S2
 * they were uploaded as-is, which is why the ground read near-white.
 *
 * Deterministic: the same ?seed, ?view and ?plan always produce the same instance, triangle and cache counts.
 */

/* Module URLs carry a build tag. The harness is served by plain static servers that send no cache headers, and a stale
 * ES module in the browser cache silently renders old code — a rig fix once appeared to have no effect for exactly this
 * reason. Bump LAB_BUILD whenever a procedural module changes. */
const LAB_BUILD = 'aod2s2';   // must match the ?v= suffix on every import below
import * as THREE from '../../vendor/three/three.module.min.js';
import * as FLORA from './flora.js?v=aod2s2';
import * as FUNGI from './fungi.js?v=aod2s2';
import * as FAUNA from './fauna.js?v=aod2s2';
import * as RIG from './rig.js?v=aod2s2';
import * as MAT from './materials.js?v=aod2s2';
import * as HUD from './hud.js?v=aod2s2';

const SETTLE = window.SpikeSettlement;

/* ------------------------------------------------------------------------------------------------ query and helpers */
const Q = new URLSearchParams(location.search);
const SEED = (Q.get('seed') || 'aod2').replace(/[^0-9a-z_-]/gi, '');
const VIEW = ['forest', 'fungi', 'fauna', 'town', 'wide'].includes(Q.get('view')) ? Q.get('view') : 'wide';
const PLAN = FAUNA.PLANS.includes(Q.get('plan')) ? Q.get('plan') : 'quadruped';
const STATS = Q.get('stats') === '1';
const FLORA_ON = Q.get('flora') !== '0';
const FOG_OFF = Q.get('fog') === '0';
const UI_ON = Q.get('ui') !== '0';

function fail(err) {
  const box = document.getElementById('err');
  if (box) {
    box.style.display = 'block';
    box.textContent = `lab failed: ${err && err.stack ? err.stack : err}`;
  }
  throw err;
}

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
/* The settlement prototype spreads its blocks over roughly 1.5x the radius it is given, so the shelf radius here is
 * the town's visual half-extent (76 m), not a population radius. TOWN.radius is only used by this page: for terrain
 * flattening and for keeping scattered vegetation out of the streets. */
/* settlement.js lays blocks on a 46 m pitch, so a town is ~270-340 m across whatever its population: the town is the
 * east half of this patch and the ecological subjects (grove, fungal floor, animal) are the west half. */
const TOWN = { x: 95, z: -70, radius: 160, latDeg: 31.38 };
const POND = { x: -170, z: 150, r: 55 };
const GROVE = { x: -120, z: 40 };
const FUNGAL = { x: -88, z: 6 };
const ANIMAL = { x: -104, z: 28 };
const SITE_R = 2500000;                       // the spike's declared planet radius, metres
const SITE_LAT = TOWN.latDeg * Math.PI / 180; // settlement.js works in radians, not degrees

/* sRGB → linear, the one conversion the whole page shares. three.js treats a `color` vertex attribute as already in
 * the working (linear-sRGB) space; the module palettes are sRGB numbers. Skipping this step lightens every surface by
 * roughly a gamma step, which is what made grass look like chalk. */
function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function linearColour(c) {
  const col = new THREE.Color();
  if (THREE.ColorManagement && THREE.SRGBColorSpace && col.setRGB.length >= 4) {
    col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  } else {
    col.setRGB(c[0], c[1], c[2]);
  }
  return col;
}

/* ----------------------------------------------------------------------------------------------------- synthetic land */
function baseHeight(x, z) {
  let h = 3.2 * Math.sin(x * 0.045) * Math.cos(z * 0.038)
        + 1.6 * Math.sin((x + z) * 0.09)
        + 0.75 * Math.sin(x * 0.21) * Math.sin(z * 0.17);
  const pd = Math.hypot(x - POND.x, z - POND.z);
  h -= 3.4 * Math.exp(-(pd * pd) / 620);              // pond basin
  /* The settlement shelf is flat inside the town footprint and blends back to open terrain well outside it, so every
   * building lands on level ground instead of straddling a fold. The 5 cm ripple keeps it from looking like a perfect
   * plane and stays inside settlement.js's 0.35 m foundation tolerance. */
  const td = Math.hypot(x - TOWN.x, z - TOWN.z);
  const shelf = 1.15 + 0.05 * Math.sin(x * 0.07);
  h += (shelf - h) * smooth(TOWN.radius * 1.9, TOWN.radius * 0.95, td);
  return h;
}
const WATER = -0.55;
function heightAt(x, z) { return baseHeight(x, z); }
function moistureAt(x, z) {
  const base = 0.5 + 0.22 * Math.sin(x * 0.021) + 0.14 * Math.cos(z * 0.033);
  const pd = Math.hypot(x - POND.x, z - POND.z);
  return clamp01(base + 0.3 * Math.exp(-(pd * pd) / 900));
}
function slopeAt(x, z) {
  const e = 0.75;
  const dx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e);
  const dz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
  return Math.atan(Math.hypot(dx, dz));
}
const isWater = (x, z) => heightAt(x, z) < WATER;
/* settlement.js's toGeo/toLocal use radians and the planet radius: x = dLon · R · cos(lat), z = dLat · R. `toGeo`
 * returns an ABSOLUTE latitude (site.lat + dLat), and settlement.js passes that straight to `site.sample`, so the sampler
 * must subtract the anchor back off. Reading `lat` as an offset instead displaced every footprint by site.lat · R —
 * about 1,370 km here — and the foundation report then measured terrain a continent away. */
function settlementSite() {
  return {
    lon: 0, lat: SITE_LAT, radius: SITE_R, population: 240,
    /* A synthetic sampler, explicitly labelled: this shelf is not recorded geography. */
    synthetic: true,
    sample(lon, lat) {
      const x = TOWN.x + (lon - 0) * SITE_R * Math.cos(SITE_LAT);
      const z = TOWN.z + (lat - SITE_LAT) * SITE_R;
      return { height: heightAt(x, z), water: isWater(x, z) ? 1 : 0 };
    },
  };
}

/* ---------------------------------------------------------------------------------------------------- mesh utilities */
/* Merge plain {positions,normals,colors,indices} soup into one geometry, optionally transformed.
 * Colours arrive as sRGB-ish triples and are linearised here, so no other call site has to remember. */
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
  for (let i = 0; i < C.length; i++) target.colors.push(srgbToLinear(C[i]));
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
const skyRaw = MAT.skyGradient(0.06);
const skyColor = linearColour(skyRaw);
scene.background = skyColor;
const fogDensity = MAT.fogDensity(30, 0.42);
if (!FOG_OFF) scene.fog = new THREE.FogExp2(skyColor.getHex(), fogDensity);

const camera = new THREE.PerspectiveCamera(55, 1, 0.2, 2600);

/* Two lights, deliberately modest: with vertex colours now linear, a 2.35 sun plus a 1.05 sky used to clip every
 * upward-facing surface to white. The sun does the shaping; the sky only lifts the shadow side off black. */
scene.add(new THREE.HemisphereLight(0xdfeaf6, 0x2f3226, 0.62));
const sun = new THREE.DirectionalLight(0xffe9c9, 1.85);
sun.position.set(-180, 220, 120);
scene.add(sun);

/* ----------------------------------------------------------------------------------------------------------- terrain */
const HALF = 260, SEG = 168;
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
    colors[i * 3] = srgbToLinear(a.albedo[0]);
    colors[i * 3 + 1] = srgbToLinear(a.albedo[1]);
    colors[i * 3 + 2] = srgbToLinear(a.albedo[2]);
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
}
const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.97, metalness: 0,
}));
scene.add(terrain);

/* Water plane, only where the basin is below the waterline. */
{
  const w = new THREE.Mesh(
    new THREE.CircleGeometry(POND.r + 6, 56).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2b5d63, roughness: 0.18, metalness: 0.05, transparent: true, opacity: 0.88 }),
  );
  w.position.set(POND.x, WATER, POND.z);
  scene.add(w);
}

/* Palette swatches in the panel: CSS is sRGB, so the raw PALETTE triples are the right thing to show there. */
function paintSwatches() {
  const host = document.getElementById('swatches');
  if (!host) return;
  host.replaceChildren();
  for (const key of ['grass', 'soil', 'rock', 'sand', 'water']) {
    const c = MAT.PALETTE[key];
    const chip = document.createElement('span');
    chip.className = 'swatch';
    chip.style.background = `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;
    chip.title = key;
    chip.append(key);
    host.append(chip);
  }
}

/* ------------------------------------------------------------------------------------------- placement + budgets */
const counts = { instances: 0, triangles: 0 };
const cache = { hits: 0, misses: 0, geometry: new Map() };
const floraStats = { species: {}, lod: { 0: 0, 1: 0, 2: 0 }, trees: 0, plants: 0, sharedVariants: 0 };
const fungiStats = { bodies: 0, kinds: {}, lod: { 0: 0, 1: 0, 2: 0 }, refused: 0 };
const poses = {
  wide:     { pos: [215, 125, 225], target: [-10, 0, 20] },
  forest:   { pos: [GROVE.x + 20, 11, GROVE.z + 36], target: [GROVE.x + 2, 8, GROVE.z] },
  fungi:    { pos: [FUNGAL.x + 7, 3.0, FUNGAL.z + 15], target: [FUNGAL.x, 0.7, FUNGAL.z] },
  fauna:    { pos: [ANIMAL.x + 6, 3.2, ANIMAL.z + 11], target: [ANIMAL.x, 1.1, ANIMAL.z] },
  town:     { pos: [TOWN.x - 40, 62, TOWN.z + 132], target: [TOWN.x, 5, TOWN.z] },
};
const sight = new THREE.Vector3(...poses[VIEW].target);
const distanceTo = (x, z) => Math.hypot(x - sight.x, z - sight.z);
/* LOD is chosen once, from the view's subject, not from the live orbit camera: orbiting must not rebuild a forest. */
function lodAt(x, z) {
  const d = distanceTo(x, z);
  return d < 42 ? 0 : d < 105 ? 1 : 2;
}

/* ------------------------------------------------------------------------------------------------------------ flora */
const floraWood = emptySoup();
const floraLeaves = emptySoup();
const SPECIES_CYCLE = ['broadleaf', 'conifer', 'columnar', 'spreading', 'arid', 'tropical', 'alien'];
{
  const rand = rng(`flora:${SEED}`);
  const treeCount = VIEW === 'forest' ? 190 : 120;
  let placed = 0, guard = 0;
  while (placed < treeCount && guard++ < 24000) {
    /* 70% of the trees stand in the grove the subject views frame; the rest are regional scatter, which is what makes
     * the forest read as a place in the wide shot rather than a stage set. */
    const clump = rand() < 0.7;
    const cx = clump ? GROVE.x : 0, cz = clump ? GROVE.z : 0;
    const spread = clump ? 95 : HALF - 14;
    const x = Math.max(-HALF + 6, Math.min(HALF - 6, cx + (rand() * 2 - 1) * spread));
    const z = Math.max(-HALF + 6, Math.min(HALF - 6, cz + (rand() * 2 - 1) * spread));
    if (isWater(x, z)) continue;
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.radius) continue;
    const slope = slopeAt(x, z);
    if (slope > 0.8) continue;
    const wet = moistureAt(x, z);
    const light = 0.5 + 0.45 * rand();
    const wind = 0.25 + 0.4 * rand();
    const lod = lodAt(x, z);
    const anchorId = `${SEED}:tree:${placed}`;
    const species = SPECIES_CYCLE[placed % SPECIES_CYCLE.length];

    if (FLORA_ON) {
      /* Shared geometry: the model seed is derived from species + a deterministic variant bucket taken from the
       * canonical anchor id, so anchors that land on the same variant share one uploaded geometry. §3.7, §3.4. */
      const variant = hash(anchorId) % 5;
      const key = `${species}:${lod}:${variant}`;
      let parts = cache.geometry.has(key) ? cache.geometry.get(key) : null;
      if (parts) cache.hits += 1;
      if (!parts) {
        cache.misses += 1;
        const spec = FLORA.treeSpec(`variant:${key}`, {
          species, lod, habitat: { light, moisture: wet, wind }, recordId: anchorId,
        });
        parts = FLORA.treeParts(spec);
        parts.budget = FLORA.floraBudget(spec);
        cache.geometry.set(key, parts);
      }
      const scale = 0.85 + 0.45 * rand();
      const yaw = rand() * Math.PI * 2;
      const y = heightAt(x, z) - 0.12;
      const before = triangleCount(floraWood) + triangleCount(floraLeaves);
      mergeInto(floraWood, parts.wood, { x, y, z, yaw, scale });
      mergeInto(floraLeaves, parts.leaves, { x, y, z, yaw, scale });
      counts.triangles += triangleCount(floraWood) + triangleCount(floraLeaves) - before;
      counts.instances += 1;
      floraStats.trees += 1;
      floraStats.species[species] = (floraStats.species[species] || 0) + 1;
      floraStats.lod[lod] += 1;
    } else {
      /* ?flora=0 — a stand-in crown, not the live page's qualified vegetation renderer. The point of the switch is to
       * make "the procedural flora is what you are looking at" falsifiable. */
      const simple = new THREE.ConeGeometry(1.4, 5.2, 6, 1);
      const soup = { positions: Array.from(simple.attributes.position.array), normals: Array.from(simple.attributes.normal.array), colors: [], indices: Array.from(simple.index.array) };
      for (let i = 0; i < soup.positions.length / 3; i++) soup.colors.push(0.24, 0.34, 0.18);
      mergeInto(floraWood, soup, { x, y: heightAt(x, z) + 2.4, z, yaw: rand() * 6.28, scale: 0.8 + 0.5 * rand() });
      counts.triangles += 8;
      counts.instances += 1;
    }
    placed += 1;
  }
  floraStats.sharedVariants = cache.geometry.size;

  /* Ground cover: ferns, grass tufts, mats and shrubs, concentrated where the subject views look. */
  const plantCount = VIEW === 'forest' ? 190 : 90;
  for (let i = 0; i < plantCount; i++) {
    const near = i < plantCount * 0.65;
    const cx = near ? GROVE.x : 0, cz = near ? GROVE.z : 0;
    const spread = near ? 45 : HALF - 10;
    const x = Math.max(-HALF + 4, Math.min(HALF - 4, cx + (rand() * 2 - 1) * spread));
    const z = Math.max(-HALF + 4, Math.min(HALF - 4, cz + (rand() * 2 - 1) * spread));
    if (isWater(x, z) || slopeAt(x, z) > 0.9) continue;
    if (Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.radius) continue;
    const kind = ['fern', 'grass', 'groundcover', 'grass', 'fern'][i % 5];
    const lod = lodAt(x, z);
    const spec = FLORA.plantSpec(`${SEED}:plant:${i}`, {
      kind, lod, habitat: { moisture: moistureAt(x, z), light: 0.7, wind: 0.3 },
    });
    const geo = FLORA.plantGeometry(spec);
    const before = triangleCount(floraLeaves);
    mergeInto(floraLeaves, geo, {
      x, y: heightAt(x, z), z, yaw: rand() * 6.28, scale: 1.35 + 0.6 * rand(),
    });
    counts.triangles += triangleCount(floraLeaves) - before;
    counts.instances += 1;
    floraStats.plants += 1;
  }
}
scene.add(new THREE.Mesh(soupToGeometry(floraWood), new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.94, metalness: 0,
})));
/* Leaves are one-sided quads; drawing both sides is the correctness fix, not a cheat — a leaf plane has no back. */
scene.add(new THREE.Mesh(soupToGeometry(floraLeaves), new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide,
})));

/* ------------------------------------------------------------------------------------------------------------ fungi */
const fungiSoup = emptySoup();
{
  const rand = rng(`fungi:${SEED}`);
  const kinds = FUNGI.KINDS;
  for (let i = 0; i < 150; i++) {
    const near = i % 3 !== 0;
    const spread = near ? 22 : 150;
    const cx = near ? FUNGAL.x : 0, cz = near ? FUNGAL.z : 0;
    const x = Math.max(-HALF + 4, Math.min(HALF - 4, cx + (rand() * 2 - 1) * spread));
    const z = Math.max(-HALF + 4, Math.min(HALF - 4, cz + (rand() * 2 - 1) * spread));
    const height = heightAt(x, z);
    const slope = slopeAt(x, z);
    if (isWater(x, z) || Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.radius) continue;
    const record = {
      id: `${SEED}:fungus:${i}`,
      kind: kinds[i % kinds.length],
      worldId: 'aod2-lab', siteId: 'shelf', anchorId: `${SEED}:anchor:${i}`,
      humidity: moistureAt(x, z), light: 0.4, substrate: 0.55,
    };
    const descriptor = FUNGI.fromRecord(record);
    const fit = FUNGI.eligible(record, { humidity: record.humidity, light: 0.4, substrate: 0.55 });
    if (!fit.eligible) { fungiStats.refused += 1; continue; }
    const grounded = FUNGI.ground(descriptor, { height, slope, water: false });
    if (!grounded.valid) { fungiStats.refused += 1; continue; }
    const lod = distanceTo(x, z) < 30 ? 0 : distanceTo(x, z) < 80 ? 1 : 2;
    const body = FUNGI.buildAt(descriptor, lod);
    const before = triangleCount(fungiSoup);
    mergeInto(fungiSoup, body, { x, y: grounded.base, z, yaw: rand() * 6.28, scale: descriptor.scale || 1 });
    counts.triangles += triangleCount(fungiSoup) - before;
    counts.instances += 1;
    fungiStats.bodies += 1;
    fungiStats.lod[lod] += 1;
    fungiStats.kinds[descriptor.kind] = (fungiStats.kinds[descriptor.kind] || 0) + 1;
  }
  scene.add(new THREE.Mesh(soupToGeometry(fungiSoup), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.72, metalness: 0, side: THREE.DoubleSide,
  })));
}

/* ----------------------------------------------------------------------------------------------------- settlement */
let settlementInfo = { buildings: 0 };
{
  const layout = SETTLE.layout(`${SEED}:town`, settlementSite());
  /* Ground the layout through settlement.js's own sampler path (local metres → site lon/lat → terrain), then translate
   * it into world metres. `baseY` is already a sampled terrain height, so y must NOT get `heightAt` added again. */
  const geo = SETTLE.groundGeometry(layout, {});
  const identity = SETTLE.identity ? SETTLE.identity(layout) : { id: layout.id, provenance: 'regenerated' };
  settlementInfo = {
    buildings: layout.buildings.length,
    id: identity.id || layout.id,
    stage: layout.stage,
    provenance: identity.provenance || 'regenerated',
    worldId: identity.worldId || 'default',
    synthetic: identity.synthetic !== false,
    grounding: geo.grounding || null,
  };
  const P = new Float32Array(geo.positions);
  for (let i = 0; i < P.length; i += 3) { P[i] += TOWN.x; P[i + 2] += TOWN.z; }
  const colours = new Float32Array(geo.colors.length);
  for (let i = 0; i < colours.length; i++) colours[i] = srgbToLinear(geo.colors[i]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide,
  })));
  counts.triangles += P.length / 9;
  counts.instances += settlementInfo.buildings;
}

/* ---------------------------------------------------------------------------------------------------------- animal */
const animal = { phase: 0, rig: null, bones: new Map(), joints: new Map(), group: null, weld: 0, contract: null };
{
  const an = FAUNA.anatomy(`${SEED}:fauna`, PLAN, {});
  const rig = RIG.buildRig(an);
  animal.rig = rig;
  animal.contract = RIG.contractFor(PLAN);
  const group = new THREE.Group();
  const px = ANIMAL.x, pz = ANIMAL.z;
  group.position.set(px, heightAt(px, pz) + 0.02, pz);
  group.scale.setScalar(VIEW === 'fauna' ? 1.5 : 1.15);
  /* In the showcase the animal is turned broadside to the camera. Facing +Z with the camera at +Z put the viewer
   * straight down the spine, which is why an articulated rig rendered as a stack of end-on discs. */
  group.rotation.y = VIEW === 'fauna' ? -Math.PI / 2 : -0.7;
  for (const joint of rig.joints) {
    const [r0, r1] = joint.radius;
    const mat = new THREE.MeshStandardMaterial({ color: 0x8f7b63, roughness: 0.9, metalness: 0 });
    const geo = new THREE.CylinderGeometry(r1, r0, joint.length, 6, 1);
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    animal.bones.set(joint.name, mesh);
    /* A joint ball at every bone head. The rig welds the spine chain to 1e-16 m, but a limb root attaches to the side
     * of the chest rather than its tail, so without a shoulder ball a correct rig still reads as detached segments. */
    const ball = new THREE.Mesh(new THREE.SphereGeometry(Math.max(r0, r1) * 1.25, 8, 6), mat);
    group.add(ball);
    animal.joints.set(joint.name, ball);
    counts.triangles += 6 * 4 + 8 * 6 * 2;
  }
  scene.add(group);
  animal.group = group;
  counts.instances += 1;
  if (VIEW === 'fauna') {
    /* Frame the plan, not the quadruped: a 2.2 m serpent and a 0.3 m flyer need different distances. */
    poses.fauna.target = [px, group.position.y + Math.max(0.15, an.hipHeight), pz];
    poses.fauna.pos = [
      px + Math.max(1.6, an.bodyLength * 1.4),
      group.position.y + Math.max(1.6, an.hipHeight * 2.2),
      pz + Math.max(4.6, an.bodyLength * 4.4),
    ];
  }
}

/* ---------------------------------------------------------------------------------------------------------- camera */
const pose = poses[VIEW];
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
/* ?ui=0 hides both panels, so a subject view can be captured without interface chrome over it. */
if (!UI_ON) {
  for (const id of ['hud', 'legend']) {
    const panel = document.getElementById(id);
    if (panel) panel.style.display = 'none';
  }
}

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
  orbit.radius = Math.max(2, Math.min(420, orbit.radius * (1 + Math.sign(e.deltaY) * 0.08)));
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
  el('count-submitted').textContent = (renderer.info.render.triangles || 0).toLocaleString('en-US');
  el('count-calls').textContent = String(renderer.info.render.calls);
  el('count-geometries').textContent = String(renderer.info.memory.geometries);
  el('seed').textContent = SEED;
  el('view-name').textContent = VIEW;
  const mix = Object.entries(floraStats.species).map(([k, v]) => `${k} ${v}`).join(' · ');
  el('species').textContent = FLORA_ON ? `${mix} · lod ${floraStats.lod[0]}/${floraStats.lod[1]}/${floraStats.lod[2]}` : 'fallback stand-ins';
  el('fungi-line').textContent = `${fungiStats.bodies} bodies · ${Object.keys(fungiStats.kinds).length} kinds · lod ${fungiStats.lod[0]}/${fungiStats.lod[1]}/${fungiStats.lod[2]}`;
  el('cache-line').textContent = `${cache.geometry.size} geometries · ${cache.hits} shared · ${cache.misses} built`;
  el('animal-line').textContent = `${PLAN} · weld ${animal.weld.toExponential(1)} m`;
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
paintSwatches();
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

const up = new THREE.Vector3(0, 1, 0);
const dirVec = new THREE.Vector3();
const mid = new THREE.Vector3();
function poseAnimal(dt) {
  const speed = PLAN === 'serpent' ? 0.7 : PLAN === 'flyer' ? 1.6 : 1.05;
  animal.phase = (animal.phase + dt * speed) % 1;
  const loco = RIG.poseLocomotion(animal.rig, PLAN, animal.phase, {});
  animal.weld = loco.connectivity.maxWeldError;
  for (const name of loco.posed.order) {
    const joint = loco.posed.joints[name];
    const mesh = animal.bones.get(name);
    if (!mesh) continue;
    dirVec.set(joint.tail[0] - joint.pos[0], joint.tail[1] - joint.pos[1], joint.tail[2] - joint.pos[2]);
    const len = dirVec.length();
    if (!(len > 1e-9)) continue;
    mesh.quaternion.setFromUnitVectors(up, dirVec.clone().normalize());
    mid.set(
      (joint.pos[0] + joint.tail[0]) / 2,
      (joint.pos[1] + joint.tail[1]) / 2,
      (joint.pos[2] + joint.tail[2]) / 2,
    );
    mesh.position.copy(mid);
    const ball = animal.joints.get(name);
    if (ball) ball.position.set(joint.pos[0], joint.pos[1], joint.pos[2]);
  }
}

/* ----------------------------------------------------------------------------------------------------------- frame */
let frames = 0;
function statsSnapshot() {
  const info = renderer.info;
  return {
    seed: SEED, view: VIEW, plan: PLAN, flora: FLORA_ON,
    /* arithmetic counts, from the geometry this page built and merged */
    arithmetic: {
      instances: counts.instances, triangles: counts.triangles,
      trees: floraStats.trees, plants: floraStats.plants, fungi: fungiStats.bodies,
      buildings: settlementInfo.buildings,
    },
    /* what the renderer actually submitted for the last frame */
    submitted: {
      triangles: info.render.triangles, calls: info.render.calls,
      points: info.render.points, lines: info.render.lines,
      geometries: info.memory.geometries, textures: info.memory.textures,
    },
    species: floraStats.species, floraLod: floraStats.lod, fungiKinds: fungiStats.kinds,
    cache: { variants: cache.geometry.size, hits: cache.hits, misses: cache.misses },
    animal: { plan: PLAN, weld: animal.weld, bones: animal.rig.joints.length },
    settlement: {
      ...settlementInfo,
      grounding: settlementInfo.grounding ? {
        toleranceM: settlementInfo.grounding.toleranceM,
        count: settlementInfo.grounding.count,
        minPenetration: settlementInfo.grounding.minPenetration,
        maxPenetration: settlementInfo.grounding.maxPenetration,
        maxRelief: settlementInfo.grounding.maxRelief,
        exceeds: settlementInfo.grounding.exceeds,
      } : null,
    },
    camera: [camera.position.x, camera.position.y, camera.position.z],
    terrainAlbedoSample: MAT.terrainAlbedo({
      slope: slopeAt(0, 0), altitude: heightAt(0, 0) - WATER, moisture: moistureAt(0, 0),
      cover: 0.7, latitudeDeg: 31,
    }).albedo,
  };
}

function frame() {
  const dt = Math.min(0.05, clock.getDelta());
  poseAnimal(dt);
  hud = HUD.update(hud, { type: 'tick', tick: hud.tick + 1 });
  renderer.render(scene, camera);
  if (frames % 10 === 0) {
    /* These three are renderer facts, not build arithmetic, so they are only valid after a frame has been submitted. */
    el('count-submitted').textContent = (renderer.info.render.triangles || 0).toLocaleString('en-US');
    el('count-calls').textContent = String(renderer.info.render.calls);
    el('count-geometries').textContent = String(renderer.info.memory.geometries);
    el('animal-line').textContent = `${PLAN} · weld ${animal.weld.toExponential(1)} m`;
  }
  if (STATS && frames % 20 === 0) {
    const stats = statsSnapshot();
    window.__labStats = stats;
    console.log('LAB_STATS ' + JSON.stringify(stats));
  }
  frames += 1;
  requestAnimationFrame(frame);
}

/* Explicit disposal so a reviewer can prove the page does not leak when it is torn down. */
function disposeLab() {
  scene.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    }
  });
  cache.geometry.clear();
  renderer.dispose();
}

try {
  requestAnimationFrame(frame);
} catch (err) {
  fail(err);
}

window.addEventListener('error', (e) => fail(e.error || e.message));
window.__lab = {
  counts, camera, orbit, placeCamera, settlementInfo, heightAt, statsSnapshot, disposeLab,
  floraStats, fungiStats, cache, animal,
};
