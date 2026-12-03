/* vis3d-models.js — VISUAL-002 M1: procedural geometry from the descriptors in vis3d-surface-core.js.
 *
 * Contract — Owns: the translation of a descriptor's parts into Three.js BufferGeometry, the merged plant/fungus
 * meshes and the shared unit geometries used by the animal instancing. Reads: descriptors (plain data) and a tier for
 * segment counts. Writes: nothing outside its own geometry. No textures, no asset files, no simulation state.
 */
import * as THREE from './vendor/three/three.module.min.js';

const cache = new Map();

/** Merge non-indexed geometries into one, keeping position and normal. Local to this file: the surface layer caps its
 *  draw calls per category, so a shape made of several pieces must still be one geometry. */
function mergeGeos(list) {
  const geos = list.map(g => g.toNonIndexed());
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3);
    if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

/**
 * VISUAL-006 M5.3: a leg with a knee.
 *
 * A single tapered cylinder reads as a post, so four of them read as a table — every quadruped had the same silhouette
 * below the body. This shape bends at mid-length: a thigh angled back, a shank angled forward, and a joint that carries
 * the bend. It is still one unit geometry in one draw category (the animal budget fixes thirteen of them), so an animal
 * costs the same number of instances it did; only the outline below its body changes.
 */
function bentLeg(detail) {
  const seg = detail >= 1 ? 6 : 4;
  const thigh = new THREE.CylinderGeometry(0.52, 0.78, 0.54, seg);
  thigh.translate(0, 0.27, 0); thigh.rotateX(-0.2); thigh.translate(0, -0.01, -0.05);
  const shank = new THREE.CylinderGeometry(0.42, 0.56, 0.5, seg);
  shank.translate(0, -0.25, 0); shank.rotateX(0.26); shank.translate(0, 0.02, 0);
  const knee = new THREE.SphereGeometry(0.58, seg, 3);
  knee.translate(0, 0.015, 0.01);
  return mergeGeos([thigh, shank, knee]);
}

function unit(shape, detail) {
  const key = shape + ':' + detail;
  const hit = cache.get(key); if (hit) return hit;
  const seg = detail >= 1 ? 8 : 6;
  let g;
  switch (shape) {
    case 'disc': g = new THREE.CylinderGeometry(1, 1, 1, 8); break;
    case 'cyl': g = new THREE.CylinderGeometry(0.78, 1, 1, detail >= 1 ? 7 : 5); break;
    case 'blade': g = new THREE.ConeGeometry(0.55, 1, 4); break;
    case 'cap': g = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55); break;
    case 'box': g = new THREE.BoxGeometry(1, 1, 1); break;
    case 'fin': case 'wing': g = new THREE.ConeGeometry(1, 1, 3); break;
    case 'leg': g = bentLeg(detail); break;
    case 'tail': case 'trunk': case 'arm': g = new THREE.CylinderGeometry(0.62, 0.9, 1, 5); break;
    case 'foot': g = new THREE.BoxGeometry(1, 1, 1); break;
    case 'beak': case 'tooth': g = new THREE.ConeGeometry(1, 1, 5); break;
    case 'eye': g = new THREE.SphereGeometry(1, 4, 3); break;
    case 'body': case 'head': g = new THREE.SphereGeometry(1, 6, 4); break;
    case 'belly': g = new THREE.SphereGeometry(1, 5, 3); break;
    case 'berry': g = new THREE.OctahedronGeometry(1, 0); break;
    case 'leafBroad': g = new THREE.OctahedronGeometry(1, 0); break;
    case 'leafNeedle': g = new THREE.ConeGeometry(0.55, 1, 4); break;
    case 'leafBlade': g = new THREE.ConeGeometry(0.38, 1, 3); break;
    case 'leafSucculent': g = new THREE.SphereGeometry(1, 6, 4); break;
    case 'leafDrip': g = new THREE.ConeGeometry(0.7, 1, 5); break;
    case 'sphere': default: g = new THREE.IcosahedronGeometry(1, 0);
  }
  cache.set(key, g);
  return g;
}

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
function place(geo, p) {
  _p.set(p.pos[0], p.pos[1], p.pos[2]);
  _e.set(p.rot[0] || 0, p.rot[1] || 0, p.rot[2] || 0);
  _q.setFromEuler(_e);
  _s.set(p.scale[0] || 1, p.scale[1] || 1, p.scale[2] || 1);
  _m.compose(_p, _q, _s);
  return geo.applyMatrix4(_m);
}

/** One descriptor -> one merged, vertex-coloured, non-indexed BufferGeometry. */
export function buildDescriptor(desc, detail) {
  const parts = [];
  for (const p of desc.parts || []) {
    const g = place(unit(p.shape, detail).clone(), p).toNonIndexed();
    const n = g.attributes.position.count, col = new Float32Array(n * 3), c = p.color || [200, 200, 200];
    for (let i = 0; i < n; i++) { col[i * 3] = c[0] / 255; col[i * 3 + 1] = c[1] / 255; col[i * 3 + 2] = c[2] / 255; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  }
  if (!parts.length) return null;
  let total = 0; for (const g of parts) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal ? g.attributes.normal.array : new Float32Array(g.attributes.position.count * 3), o * 3);
    col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

export function plantGeometry(desc, detail) { return buildDescriptor(desc, detail); }
export function fungusGeometry(desc, detail) { return buildDescriptor(desc, detail); }

/** Shared animal part geometries. Every animal of every species uses only the categories its body plan needs. */
export const ANIMAL_PARTS = ['body', 'belly', 'head', 'eye', 'leg', 'tail', 'fin', 'wing', 'beak', 'trunk', 'arm', 'foot', 'tooth'];
const FIXED = { eye: [0.07, 0.06, 0.05], beak: [0.84, 0.66, 0.28], tooth: [0.95, 0.94, 0.9], foot: [0.12, 0.1, 0.08] };
/** The shared part geometries, each carrying the colour the per-instance tint multiplies. */
export function animalGeometries(tier) {
  const detail = tier === 'low' ? 0 : 1, out = {};
  for (const k of ANIMAL_PARTS) {
    const g = unit(k, detail);
    if (!g.attributes.color) {
      const n = g.attributes.position.count, c = FIXED[k] || [1, 1, 1], a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c[0]; a[i * 3 + 1] = c[1]; a[i * 3 + 2] = c[2]; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    out[k] = g;
  }
  return out;
}

export function disposeCache() {
  for (const g of cache.values()) g.dispose();
  cache.clear();
}

export { THREE };
