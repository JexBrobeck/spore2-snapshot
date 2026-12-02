/* vis3d-models.js — VISUAL-002 M1: procedural geometry from the descriptors in vis3d-surface-core.js.
 *
 * Contract — Owns: the translation of a descriptor's parts into Three.js BufferGeometry, the merged plant/fungus
 * meshes and the shared unit geometries used by the animal instancing. Reads: descriptors (plain data) and a tier for
 * segment counts. Writes: nothing outside its own geometry. No textures, no asset files, no simulation state.
 */
import * as THREE from './vendor/three/three.module.min.js';

const cache = new Map();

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
    case 'leg': case 'tail': case 'trunk': case 'arm': g = new THREE.CylinderGeometry(0.62, 0.9, 1, 5); break;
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

/** Yield after bounded transforms and copies without publishing a partly merged geometry. */
export function* buildDescriptorParts(desc, detail) {
  const parts = [];
  let total = 0;
  try {
    for (const p of desc.parts || []) {
      const clone = place(unit(p.shape, detail).clone(), p);
      const g = clone.index ? clone.toNonIndexed() : clone;
      if (g !== clone) clone.dispose();
      parts.push(g);
      const n = g.attributes.position.count, col = new Float32Array(n * 3), c = p.color || [200, 200, 200];
      for (let i = 0; i < n; i++) { col[i * 3] = c[0] / 255; col[i * 3 + 1] = c[1] / 255; col[i * 3 + 2] = c[2] / 255; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      total += n;
      yield;
    }
    if (!parts.length) return null;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let offset = 0;
    for (let i = 0; i < parts.length; i++) {
      const g = parts[i], n = g.attributes.position.count;
      pos.set(g.attributes.position.array, offset);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, offset);
      col.set(g.attributes.color.array, offset);
      offset += n * 3;
      g.dispose();
      parts[i] = null;
      yield;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    return out;
  } finally {
    for (const g of parts) g?.dispose();
  }
}

/** Synchronous consumers use the same geometry and ordering without frame boundaries. */
export function buildDescriptor(desc, detail) {
  const work = buildDescriptorParts(desc, detail);
  let step;
  do { step = work.next(); } while (!step.done);
  return step.value;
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
