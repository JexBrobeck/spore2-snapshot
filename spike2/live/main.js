/* spike2/live/main.js — VISUAL-008 M6 Spike 2.5, Track B: minimum explorable landscape.
 *
 * Experimental, isolated from production. This page is the first place where the spike's models are *drawn* rather than
 * only planned: the recorded planet is sampled through the cell-centred contract, residency and ownership come from
 * `stream.js`, vegetation density comes from `representative.js`, and the renderer builds metre-scale tiles, streams them,
 * rebases its origin and disposes what leaves the resident set.
 *
 * What is recorded vs generated, stated once and shown in the HUD:
 *   - recorded: the simulation's elevation grid (`P.elev`), sampled bilinearly at cell centres + 0.5 offsets.
 *   - generated: the fine relief added inside each cell (three octaves, amplitude ≤ ~9 m, faded out below 20 m elevation)
 *     and all vegetation placement. Neither is authored terrain or authoritative population.
 *
 * No production module is imported or modified.
 */
import * as THREE from '../../vendor/three/three.module.min.js';

const SP = window.SpikePlanet;
const S = window.Vis3DSurface;
const ST = window.SpikeStream;
const RP = window.SpikeRepresentative;
const SC = window.SpikeScale;
const SIM = window.PlanetSim;

const R = 2500000;                       // experimental planet radius (metres), the spike's declared convention
const START = { lon: -23.17 * Math.PI / 180, lat: 31.38 * Math.PI / 180 };
const EYE = 1.7;
const WALK = 4.2, RUN = 11;
const REBASE = 150;                      // metres of travel before the local origin moves
const BENCH = /(\?|&)bench/.test(location.search);
/* Capture pace: a multiplier on walking speed used by the automated capture only. The cloud browser renders this scene at
 * a few frames per second, and dt is clamped, so at 1x a scripted walk cannot reach the 150 m rebase boundary inside a
 * capture session. It changes distance per step, never the frame rate or the geometry, and the HUD reports it. */
const PACE = (function () {
  const m = /[?&]pace=([0-9.]+)/.exec(location.search);
  return m ? Math.max(0.1, Math.min(400, parseFloat(m[1]))) : 1;
})();

/* ------------------------------------------------------------------------------------------------ deterministic noise */
function h2(a, b, c) {
  let n = Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x2545f491); n ^= n >>> 13;
  return (n >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, z, scale, seed) {
  const gx = x / scale, gz = z / scale;
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const fx = smooth(gx - x0), fz = smooth(gz - z0);
  const a = h2(x0, z0, seed), b = h2(x0 + 1, z0, seed);
  const c = h2(x0, z0 + 1, seed), d = h2(x0 + 1, z0 + 1, seed);
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}
/* Generated presentation detail in metres. Continuous in cell coordinates, so adjacent tiles agree at their shared edge. */
function generatedDetail(fi, fj) {
  const x = fi * 109000, z = fj * 109000;      // approximate metre coordinates inside the grid
  return (valueNoise(x, z, 34, 11) - 0.5) * 9 + (valueNoise(x, z, 9, 23) - 0.5) * 2.4
    + (valueNoise(x, z, 3.1, 37) - 0.5) * 0.7;
}

/* ------------------------------------------------------------------------------------------------ the recorded planet */
const t0 = performance.now();
/* The constructor builds the plate terrain (recorded elevation). We deliberately do not run simulated years here: the
 * civilization/ecology stack is production code this experiment must not depend on, and the prototype needs geography,
 * not history. Vegetation composition therefore falls back to an even split of the species list, and the HUD says so. */
const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
const W = P.W, H = P.H;
const bootMs = performance.now() - t0;

function fi(lon) { return ((lon + Math.PI) / (Math.PI * 2)) * W; }
function fj(lat) { return ((Math.PI / 2 - lat) / Math.PI) * H; }
function lonOf(f) { return (f / W) * Math.PI * 2 - Math.PI; }
function latOf(f) { return Math.PI / 2 - (f / H) * Math.PI; }

/** Recorded ground in metres at continuous cell coordinates (the Track A contract, integer i = cell i). */
function recordedMetres(cfi, cfj) { return S.heightAtCell(P, cfi - 0.5, cfj - 0.5); }
/** Recorded + generated, in metres. This is what the mesh is built from. */
function groundMetresAt(fiC, fjC) {
  const rec = recordedMetres(fiC, fjC);
  if (!(rec > 20)) return rec;                                  // shore and sea keep the recorded surface
  const fade = Math.min(1, (rec - 20) / 60);
  return rec + generatedDetail(fiC, fjC) * fade;
}

/* ------------------------------------------------------------------------------------------------ local frame */
const HOME = { lon: START.lon, lat: START.lat };
let origin = { lon: HOME.lon, lat: HOME.lat };
let pos = { x: 0, z: 0 };                // metres, x east, z south, from `origin`
let yaw = 0.6;
let rebases = 0;

function toLocal(lon, lat) {
  const mPerRad = R;
  return {
    x: (lon - origin.lon) * mPerRad * Math.cos(origin.lat),
    z: -(lat - origin.lat) * mPerRad
  };
}
function groundAtLocal(x, z) {
  const lon = origin.lon + x / (R * Math.cos(origin.lat));
  const lat = origin.lat - z / R;
  return groundMetresAt(fi(lon), fj(lat));
}

/* ------------------------------------------------------------------------------------------------ renderer */
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setClearColor(0x9fc4e0, 1);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xa8c6dd, 190, 760);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 2200);
const sun = new THREE.DirectionalLight(0xfff3dd, 2.35);
sun.position.set(-0.45, 0.82, 0.32);
scene.add(sun);
scene.add(new THREE.HemisphereLight(0xbcd8f2, 0x4a5240, 1.15));

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(4200, 4200),
  new THREE.MeshStandardMaterial({ color: 0x2d6076, transparent: true, opacity: 0.9, roughness: 0.18, metalness: 0.05 })
);
water.rotation.x = -Math.PI / 2;
water.position.y = 0;
scene.add(water);

/* ------------------------------------------------------------------------------------------------ crowns and fungi */
function mergeParts(parts) {
  /* Indexed parts are expanded before the destination buffers are sized. Counting the indexed vertices and then writing
   * the non-indexed ones truncated the buffer, which silently dropped triangles. */
  const prepared = parts.map(p => {
    const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
    return Object.assign({}, p, { geometry: g });
  });
  let count = 0;
  for (const p of prepared) count += p.geometry.attributes.position.count;
  const posA = new Float32Array(count * 3), norA = new Float32Array(count * 3), colA = new Float32Array(count * 3);
  let o = 0;
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const p of prepared) {
    const g = p.geometry;
    const n = g.attributes.position.count;
    m.compose(new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.ry || 0, p.rz || 0)), new THREE.Vector3(p.sx || 1, p.sy || 1, p.sz || 1));
    nm.getNormalMatrix(m);
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m);
      posA[(o + k) * 3] = v.x; posA[(o + k) * 3 + 1] = v.y; posA[(o + k) * 3 + 2] = v.z;
      v.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(nm).normalize();
      norA[(o + k) * 3] = v.x; norA[(o + k) * 3 + 1] = v.y; norA[(o + k) * 3 + 2] = v.z;
      const c = p.color;
      colA[(o + k) * 3] = c[0]; colA[(o + k) * 3 + 1] = c[1]; colA[(o + k) * 3 + 2] = c[2];
    }
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posA, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norA, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  return out;
}
const cyl = (rt, rb, hh, seg) => new THREE.CylinderGeometry(rt, rb, hh, seg || 7);
const blob = (detail) => new THREE.IcosahedronGeometry(1, detail === undefined ? 1 : detail);

/* Revision 3's model vocabulary: conifers as stacked irregular cone tiers, broadleaves as lumpy masses, fungi as a dome
 * on a stalk with a rim. Rebuilt at metre scale; the silhouettes are the ones R3's captures were tuned around. */
function crownGeometry(kind) {
  const trunk = [0.34, 0.26, 0.19];
  if (kind === 'conifer') {
    const parts = [{ geometry: cyl(0.16, 0.26, 7.6, 6), y: 3.8, color: trunk }];
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      parts.push({ geometry: new THREE.ConeGeometry(2.1 - t * 1.5, 3.0 - t * 0.9, 8), y: 4.6 + k * 1.55,
        ry: k * 0.7, color: [0.13 + 0.03 * (k % 2), 0.28 + 0.05 * (k % 3), 0.17] });
    }
    return mergeParts(parts);
  }
  if (kind === 'broadleaf') {
    const parts = [{ geometry: cyl(0.2, 0.3, 5.0, 6), y: 2.5, color: trunk }];
    const spots = [[0, 5.4, 0, 2.5], [1.3, 4.8, 0.6, 1.8], [-1.1, 5.0, -0.7, 1.9], [0.2, 6.7, -0.4, 1.7], [-0.5, 4.4, 1.2, 1.6]];
    for (let k = 0; k < spots.length; k++) {
      const s = spots[k];
      parts.push({ geometry: blob(1), x: s[0], y: s[1], z: s[2], sx: s[3], sy: s[3] * 0.8, sz: s[3],
        ry: k * 1.1, color: [0.17 + 0.02 * k, 0.36 + 0.03 * (k % 3), 0.15] });
    }
    return mergeParts(parts);
  }
  if (kind === 'shrub') {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      parts.push({ geometry: blob(1), x: (k % 2 ? 0.5 : -0.5), y: 0.55 + 0.1 * k, z: (k > 1 ? 0.45 : -0.45),
        sx: 1.15, sy: 0.8, sz: 1.15, ry: k * 0.9, color: [0.2, 0.34 + 0.04 * k, 0.16] });
    }
    return mergeParts(parts);
  }
  /* fungus: stalk, dome cap, rim — the R3 fungal silhouette */
  return mergeParts([
    { geometry: cyl(0.16, 0.24, 1.5, 7), y: 0.75, color: [0.72, 0.66, 0.54] },
    { geometry: new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), y: 1.5, sx: 1.35, sy: 0.72, sz: 1.35,
      color: [0.62, 0.24, 0.2] },
    { geometry: new THREE.CylinderGeometry(1.32, 1.2, 0.12, 12), y: 1.54, color: [0.86, 0.78, 0.62] }
  ]);
}
const KINDS = ['conifer', 'broadleaf', 'shrub', 'fungus'];
const KIND_GEOMETRY = {};
const KIND_MATERIAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });
for (const k of KINDS) KIND_GEOMETRY[k] = crownGeometry(k);

/* ------------------------------------------------------------------------------------------------ streaming */
const stream = ST.createStream({
  W: W, H: H, seed: 424242, radiusMetres: R,
  bands: [
    { name: 'near', radiusMetres: 130, targetMetres: 40, maxItems: 400 },
    { name: 'mid', radiusMetres: 620, targetMetres: 300, maxItems: 700 }
  ],
  rebaseMetres: REBASE, maxResident: 900,
  inverse: (lonA, latA, lonB, latB) => {
    const dLat = latB - latA;
    let dLon = lonB - lonA;
    while (dLon > Math.PI) dLon -= Math.PI * 2;
    while (dLon < -Math.PI) dLon += Math.PI * 2;
    const y = dLat * R, x = dLon * R * Math.cos((latA + latB) / 2);
    return { distance: Math.sqrt(x * x + y * y) };
  }
});

/** Vegetation density (presentation). Recorded abundance is 121 per 10,891 km² cell and is reported, never multiplied. */
/* Density per band. Near tiles carry the full presentation density; mid tiles are 8x coarser in geometry and get a
 * sparser, larger stand so the horizon reads as forest without 45,000 crowns. Both are presentation quantities. */
const VEG_PER_M2 = 0.021;
const VEG_MID_PER_M2 = 0.0009;
const VEG_CAP_PER_TILE = 900;
let recordedCount = 121, cellAreaM2 = SC.cellAreaMetres2At(31, R);
const ecologyRan = (P.species || []).some(s => s.cover);

const tiles = new Map();                 // key -> { group, tris, vegCount, builtMs }
let buildCount = 0, disposeCount = 0, lastBuildMs = 0, lastPlan = null, lastResolve = null;
let rebaseDisposals = 0, sharedDisposals = 0, sharedSkips = 0;
const rebaseLog = [];   /* measured per rebase: tiles disposed and rebuilt by the rebase itself */
const buildDurations = [];

function tileKey(it) { return it.key; }
function tileExtent(it) {
  const n = Math.pow(2, it.level);
  const a0 = toLocal(lonOf(it.i + it.si / n), latOf(it.j + it.sj / n));
  const a1 = toLocal(lonOf(it.i + (it.si + 1) / n), latOf(it.j + (it.sj + 1) / n));
  return { x0: Math.min(a0.x, a1.x), x1: Math.max(a0.x, a1.x), z0: Math.min(a0.z, a1.z), z1: Math.max(a0.z, a1.z) };
}

function holeSignature(it) {
  return (it.holes || []).map(h => [h.x0, h.x1, h.y0, h.y1].map(v => v.toFixed(5)).join(',')).join('|');
}

function buildTile(it) {
  const started = performance.now();
  const ex = tileExtent(it);
  const isNear = it.band === 'near';
  const holes = (it.holes || []).map(h => ({ x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1 }));
  /* The grid is chosen so every hole edge falls exactly on a grid line: hole rectangles are powers of two in tile-local
   * units, so a grid of 1/step lines cannot be "mostly inside". A quad is then either wholly owned by the finer tile and
   * omitted, or wholly this tile's and emitted — no centre-based approximation, no seams and no double-covered quads. */
  let segX = isNear ? 8 : 7, segY = segX;
  for (const h of holes) {
    const wx = h.x1 - h.x0, wy = h.y1 - h.y0;
    if (wx > 0) segX = Math.max(segX, Math.min(64, Math.round(1 / wx)));
    if (wy > 0) segY = Math.max(segY, Math.min(64, Math.round(1 / wy)));
  }
  const insideHole = (u, v) => holes.some(h => u * 1 > h.x0 - 1e-9 && u * 1 < h.x1 - 1e-9 && v > h.y0 - 1e-9 && v < h.y1 - 1e-9);
  const verts = [], norms = [], cols = [], idx = [];
  const width = ex.x1 - ex.x0, depth = ex.z1 - ex.z0;
  for (let b = 0; b <= segY; b++) {
    for (let a = 0; a <= segX; a++) {
      const x = ex.x0 + (a / segX) * width, z = ex.z0 + (b / segY) * depth;
      const y = groundAtLocal(x, z);
      verts.push(x, y, z);
      const e = Math.max(0.6, width / segX * 0.5);
      const dyx = groundAtLocal(x + e, z) - groundAtLocal(x - e, z);
      const dyz = groundAtLocal(x, z + e) - groundAtLocal(x, z - e);
      const n = new THREE.Vector3(-dyx, 2 * e, -dyz).normalize();
      norms.push(n.x, n.y, n.z);
      const wet = y < 0.4;
      const shade = Math.min(1, Math.max(0, (y - 2) / 240));
      cols.push(wet ? 0.42 : 0.30 + shade * 0.14, wet ? 0.36 : 0.40 + shade * 0.16, wet ? 0.24 : 0.22 + shade * 0.05);
    }
  }
  const stride = segX + 1;
  for (let b = 0; b < segY; b++) {
    for (let a = 0; a < segX; a++) {
      const cu = (a + 0.5) / segX, cv = (b + 0.5) / segY;
      if (insideHole(cu, cv)) continue;
      const i0 = b * stride + a, i1 = i0 + 1, i2 = i0 + stride, i3 = i2 + 1;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
  mesh.userData.owned = true;
  const group = new THREE.Group();
  group.add(mesh);

  /* Vegetation is placed inside the same ownership mask: an instance whose position falls in a hole belongs to the finer
   * tile, so it is not emitted here. Identities derive only from the tile key and seed. */
  const area = Math.max(1, width * depth);
  const dens = it.band === 'near' ? VEG_PER_M2 : VEG_MID_PER_M2;
  const target = Math.min(VEG_CAP_PER_TILE, Math.round(dens * area));
  const perKind = new Array(4).fill(0);
  const cellK = it.j * W + it.i;
  const covers = (P.species || []).filter(s => s.cover).slice(0, 3).map(s => Math.max(0, s.cover[cellK] || 0));
  const totalCover = covers.reduce((s2, v) => s2 + v, 0) || 1;
  const kept = [];
  for (let k = 0; k < target; k++) {
    const u = h2(it.i + it.si, it.j * 3 + it.sj, k * 17 + 1);
    const v = h2(it.i + it.si, it.j * 3 + it.sj, k * 17 + 2);
    if (insideHole(u, v)) continue;
    const r = h2(it.i * 7 + it.si, it.j * 13 + it.sj, k * 31);
    let pick = 0;
    if (r > 0.86) pick = 3;
    else if (r > 0.62) pick = 2;
    else {
      const t = r / 0.62;
      let acc = 0; pick = 0;
      for (let sp = 0; sp < covers.length; sp++) { acc += covers[sp] / totalCover; if (t <= acc) { pick = sp === 0 ? 0 : 1; break; } }
    }
    kept.push({ u: u, v: v, kind: pick });
    perKind[pick]++;
  }
  const dummy = new THREE.Object3D();
  for (let kind = 0; kind < 4; kind++) {
    const n = perKind[kind];
    if (!n) continue;
    const inst = new THREE.InstancedMesh(KIND_GEOMETRY[KINDS[kind]], KIND_MATERIAL, n);
    inst.frustumCulled = true;
    inst.userData.owned = false;
    let w = 0;
    for (const p of kept) {
      if (p.kind !== kind) continue;
      const x = ex.x0 + p.u * width, z = ex.z0 + p.v * depth;
      dummy.position.set(x, groundAtLocal(x, z), z);
      dummy.rotation.set(0, h2(it.i, it.j + it.sj, w * 7 + kind) * Math.PI * 2, 0);
      const big = it.band === 'near' ? 1 : 1.9;
      const sc = (0.72 + 0.55 * h2(it.i + it.si, it.j, w * 5 + 3)) * big;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.setMatrixAt(w, dummy.matrix);
      w++;
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }
  let veg = 0;
  for (const c of perKind) veg += c;
  scene.add(group);
  const rec = { group: group, tris: idx.length / 3, veg: veg, width: width, depth: depth,
    sig: holeSignature(it), quads: idx.length / 6, segment: [segX, segY], builtMs: performance.now() - started };
  buildCount++;
  buildDurations.push(rec.builtMs);
  lastBuildMs = rec.builtMs;
  return rec;
}

function disposeTile(rec) {
  rec.group.traverse(o => {
    /* Only tile-owned resources are disposed here. Instanced vegetation shares KIND_GEOMETRY / KIND_MATERIAL across every
     * resident tile, so disposing them with one evicted tile would invalidate the others and force re-upload. */
    if (o.isMesh && o.userData.owned !== false) {
      o.geometry.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material.dispose();
    } else if (o.isMesh) {
      /* Counted separately: a shared resource was reached by a tile teardown and deliberately left alive. */
      sharedSkips++;
    }
  });
  scene.remove(rec.group);
  disposeCount++;
}

/* ------------------------------------------------------------------------------------------------ residency update */
let lastResidency = 0;
function updateResidency(force) {
  const now = performance.now();
  if (!force && now - lastResidency < 220) return;
  lastResidency = now;
  const lon = origin.lon + pos.x / (R * Math.cos(origin.lat));
  const lat = origin.lat - pos.z / R;
  const plan = stream.plan(lon, lat);
  const resolved = stream.resolve(plan.items);
  lastPlan = plan; lastResolve = resolved;
  const want = new Map();
  for (const it of resolved.drawn) want.set(tileKey(it), it);
  for (const [key, rec] of tiles) {
    if (!want.has(key)) { disposeTile(rec); tiles.delete(key); }
  }
  for (const [key, it] of want) {
    const have = tiles.get(key);
    if (!have) { tiles.set(key, buildTile(it)); continue; }
    if (have.sig !== holeSignature(it)) { disposeTile(have); tiles.delete(key); tiles.set(key, buildTile(it)); }
  }
  /* Origin rebasing moves the coordinate anchor, not the world. Resident tile geometry stays allocated and each group is
   * translated by the anchor delta, so no tile is disposed or rebuilt for a rebase. */
  const dist = Math.hypot(pos.x, pos.z);
  if (dist > REBASE) {
    const nlon = origin.lon + pos.x / (R * Math.cos(origin.lat));
    const nlat = origin.lat - pos.z / R;
    const dx = (origin.lon - nlon) * R * Math.cos(nlat);
    const dz = -(origin.lat - nlat) * R;
    origin = { lon: nlon, lat: nlat };
    pos = { x: 0, z: 0 };
    rebases++;
    const b0 = buildCount, d0 = disposeCount;
    for (const rec of tiles.values()) {
      rec.group.position.x += dx;
      rec.group.position.z += dz;
    }
    /* The rebase itself disposes and rebuilds nothing; only the residency refresh that follows can stream content. */
    rebaseLog.push({ rebase: rebases, disposedByRebase: disposeCount - d0, builtByRebase: buildCount - b0, tiles: tiles.size });
    rebaseDisposals += disposeCount - d0;
    lastResidency = 0;
    updateResidency(true);
  }
}

/* ------------------------------------------------------------------------------------------------ input */
const keys = Object.create(null);
addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'r') {
    /* Return home means the same geographic anchor too, so the resident keys are the ones the start pose produced. */
    origin = { lon: HOME.lon, lat: HOME.lat };
    pos = { x: 0, z: 0 }; yaw = 0.6;
    for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
    updateResidency(true);
  }
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
let dragging = false, lastX = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * 0.004;
  lastX = e.clientX;
});
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.key;
  const on = e => { e.preventDefault(); keys[k] = true; };
  const off = e => { e.preventDefault(); keys[k] = false; };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off);
}

/* ------------------------------------------------------------------------------------------------ HUD + loop */
const el = id => document.getElementById(id);
let frames = 0, lastF = performance.now(), frameMs = 0, worstFrame = 0, sumFrame = 0;

function hud() {
  const lon = origin.lon + pos.x / (R * Math.cos(origin.lat));
  const lat = origin.lat - pos.z / R;
  el('h-pos').textContent = lat * 180 / Math.PI >= 0
    ? (lat * 180 / Math.PI).toFixed(4) + '° N, ' + (lon * 180 / Math.PI).toFixed(4) + '°'
    : (-lat * 180 / Math.PI).toFixed(4) + '° S, ' + (lon * 180 / Math.PI).toFixed(4) + '°';
  const g = groundAtLocal(pos.x, pos.z);
  el('h-ground').textContent = g.toFixed(1) + ' m' + (g < 0 ? ' (submerged)' : '');
  el('h-rebase').textContent = String(rebases);
  el('h-tiles').textContent = String(tiles.size);
  el('h-own').textContent = lastResolve ? lastResolve.drawn.length + ' / ' + lastResolve.replaced.length : '—';
  let veg = 0, tris = 0;
  for (const rec of tiles.values()) { veg += rec.veg; tris += rec.tris; }
  el('h-veg').textContent = veg.toLocaleString();
  el('h-tris').textContent = tris.toLocaleString();
  el('h-calls').textContent = String(renderer.info.render.calls);
  el('h-frame').textContent = frameMs.toFixed(1) + ' ms';
  el('h-life').textContent = buildCount + ' / ' + disposeCount;
  el('h-cost').textContent = lastBuildMs.toFixed(2) + ' ms';
  el('h-pace').textContent = PACE === 1 ? 'walk' : 'walk ×' + PACE + ' (capture)';
  el('h-holed').textContent = lastResolve ? String(lastResolve.drawn.filter(it => it.holes && it.holes.length).length) : '—';
  el('h-note').textContent = ecologyRan ? 'representative vegetation — presentation only'
    : 'representative vegetation — presentation only (ecology not run in this page)';
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

function step(dt) {
  const run = (keys['shift'] ? RUN : WALK) * PACE;
  let f = 0, s = 0;
  if (keys['w'] || keys['arrowup']) f += 1;
  if (keys['s'] || keys['arrowdown']) f -= 1;
  if (keys['a'] || keys['arrowleft']) s -= 1;
  if (keys['d'] || keys['arrowright']) s += 1;
  if (f || s) {
    const len = Math.hypot(f, s) || 1;
    const dx = (Math.sin(yaw) * f + Math.cos(yaw) * s) / len * run * dt;
    const dz = (Math.cos(yaw) * f - Math.sin(yaw) * s) / len * run * dt;
    pos.x += dx; pos.z += dz;
  }
  const gy = groundAtLocal(pos.x, pos.z);
  camera.position.set(pos.x, Math.max(gy, 0) + EYE, pos.z);
  camera.rotation.set(0, 0, 0);
  camera.rotateY(Math.PI + yaw);
  camera.rotateX(-0.17);
  water.position.x = pos.x;
  water.position.z = pos.z;
}

function frame() {
  requestAnimationFrame(frame);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastF) / 1000);
  frameMs = now - lastF; lastF = now;
  sumFrame += frameMs; worstFrame = Math.max(worstFrame, frameMs); frames++;
  /* Residency runs before the camera is placed, so a rebase inside this frame resets the local position before the
   * camera reads it. The old order left one frame of camera in the previous frame. */
  updateResidency(false);
  step(dt);
  renderer.render(scene, camera);
  if (frames % 12 === 0) hud();
  if (BENCH) benchTick(dt);
}

/* ------------------------------------------------------------------------------------------------ scripted walk (bench) */
let benchN = 0;
const bench = { started: performance.now(), buildMs: [], frames: [], tilesMax: 0, rebaseCount0: rebases, trisMax: 0, callsMax: 0 };
function benchTick() {
  if (bench.finalized) return;
  benchN++;
  bench.buildMs.push(lastBuildMs);
  bench.frames.push(frameMs);
  bench.tilesMax = Math.max(bench.tilesMax, tiles.size);
  bench.trisMax = Math.max(bench.trisMax, renderer.info.render.triangles);
  bench.callsMax = Math.max(bench.callsMax, renderer.info.render.calls);
  keys['w'] = true;
  if (benchN % 90 === 45) yaw += 0.9;
  if (benchN >= 150) {
    bench.finalized = true;
    const f = bench.frames.slice(5).sort((a, b) => a - b);
    const q = p => f[Math.min(f.length - 1, Math.floor(p * f.length))] || 0;
    window.__liveBench = {
      steps: benchN, wallMs: performance.now() - bench.started,
      bootMs: bootMs, rebases: rebases - bench.rebaseCount0,
      tilesMax: bench.tilesMax, trisMax: bench.trisMax, callsMax: bench.callsMax,
      frames: f.length, medianFrameMs: q(0.5), p95FrameMs: q(0.95), worstFrameMs: f[f.length - 1] || 0,
      buildCount: buildCount, disposeCount: disposeCount,
      tileBuildsMeasured: buildDurations.length,
      tileBuildMedianMs: (() => { const a = buildDurations.slice().sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length / 2)].toFixed(3) : null; })(),
      tileBuildP95Ms: (() => { const a = buildDurations.slice().sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * 0.95))].toFixed(3) : null; })(),
      lastBuildMs: lastBuildMs, residentTiles: tiles.size,
      drawn: lastResolve ? lastResolve.drawn.length : 0, replaced: lastResolve ? lastResolve.replaced.length : 0,
      vegetationPerM2: VEG_PER_M2, recordedPerCell: recordedCount, cellAreaM2: cellAreaM2
    };
    keys['w'] = false;
    document.getElementById('loading').style.display = 'none';
  }
}

document.getElementById('loading').style.display = 'none';
frame();
window.__live = { P: P, S: S, stream: stream, tiles: tiles,
  ground: () => groundAtLocal(0, 0),
  /* Test hook: advance along the view direction and refresh residency. Used to exercise rebasing without waiting for a
   * throttled browser to walk 150 m. */
  advance: (m) => { pos.x += Math.sin(yaw) * m; pos.z += Math.cos(yaw) * m; updateResidency(true); hud(); return { pos: pos, rebases: rebases }; },
  rebaseLog: () => rebaseLog.slice(),
  selfTest: () => {
    const problems = [];
    let checked = 0;
    for (const rec of tiles.values()) {
      rec.group.traverse(o => {
        if (!o.isMesh) return;
        checked++;
        const pos2 = o.geometry.attributes.position;
        if (!pos2 || pos2.count === 0) problems.push('empty geometry');
        if (o.geometry.index && o.geometry.index.count % 3 !== 0) problems.push('index not triangles');
        if (!o.geometry.index && pos2.count % 3 !== 0) problems.push('non-indexed vertices not triangles');
        if (o.geometry.attributes.normal && o.geometry.attributes.normal.count !== pos2.count) problems.push('normal length mismatch');
        if (o.geometry.attributes.color && o.geometry.attributes.color.count !== pos2.count) problems.push('colour length mismatch');
        const arr = pos2.array;
        for (let k = 0; k < arr.length; k += 97) if (!Number.isFinite(arr[k])) { problems.push('non-finite position'); break; }
      });
    }
    return { meshes: checked, problems: problems.slice(0, 8), sharedDisposals: sharedDisposals,
      sharedSkips: sharedSkips, tileDisposals: disposeCount, rebaseDisposals: rebaseDisposals }; },
  pos: () => ({ x: pos.x, z: pos.z, yaw: yaw, rebases: rebases }),
  origin: () => origin, stats: () => ({ buildCount: buildCount, disposeCount: disposeCount, tiles: tiles.size,
    drawn: lastResolve && lastResolve.drawn.length, replaced: lastResolve && lastResolve.replaced.length,
    holed: lastResolve ? lastResolve.drawn.filter(it => it.holes && it.holes.length).length : 0,
    holes: lastResolve ? lastResolve.drawn.reduce((a, it) => a + (it.holes ? it.holes.length : 0), 0) : 0 }) };
