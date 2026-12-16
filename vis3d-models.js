/* vis3d-models.js — VISUAL-002 M1: procedural geometry from the descriptors in vis3d-surface-core.js.
 *
 * Contract — Owns: the translation of a descriptor's parts into Three.js BufferGeometry, the merged plant/fungus
 * meshes and the shared unit geometries used by the animal instancing. Reads: descriptors (plain data) and a tier for
 * segment counts. Writes: nothing outside its own geometry. No textures, no asset files, no simulation state.
 * T45 adds plantLatticeGeometry: the grown lattice (tapered prism segments with growth-join lips, knot polyhedra,
 * folded leaf sheets and needles) built from the plain growth graph in vis3d-plant-growth.js.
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
    case 'sphere': default: g = new THREE.IcosahedronGeometry(1, 0); break;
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

/* ---- T45 grown lattice: plain growth graph -> one flat-shaded vertex-coloured geometry ------------------------- */
const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vmul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const vlen = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
const vnorm = a => { const l = vlen(a); return [a[0] / l, a[1] / l, a[2] / l]; };
const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vlerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k];
function frame(d) {
  const ref = Math.abs(d[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const u = vnorm(vcross(d, ref));
  return { u, v: vcross(d, u) };
}

/**
 * Build one plant from its growth graph (window.Vis3DPlant.plantGrowth output). Flat-shaded, non-indexed, with
 * position, normal and colour attributes. Throws when the built triangle count differs from the graph's count.
 */
export function plantLatticeGeometry(g) {
  if (!g || !Array.isArray(g.segments)) return null;
  const pos = [], nor = [], col = [];
  let tris = 0;
  function tri(a, b, c, ca, cb, cc) {
    const n = vnorm(vcross(vsub(b, a), vsub(c, a)));
    for (const [p, k] of [[a, ca], [b, cb], [c, cc]]) {
      pos.push(p[0], p[1], p[2]);
      nor.push(n[0], n[1], n[2]);
      col.push(k[0], k[1], k[2]);
    }
    tris++;
  }
  function ring(center, u, v, r, sides, phase) {
    const out = [];
    for (let j = 0; j < sides; j++) {
      const a = phase + j / sides * Math.PI * 2, cs = Math.cos(a) * r, sn = Math.sin(a) * r;
      out.push([center[0] + u[0] * cs + v[0] * sn, center[1] + u[1] * cs + v[1] * sn, center[2] + u[2] * cs + v[2] * sn]);
    }
    return out;
  }
  function octa(p, r, color, light) {
    const phase = p[0] * 3.1 + p[2] * 1.7;
    const top = [p[0], p[1] + r, p[2]], bot = [p[0], p[1] - r, p[2]];
    const eq = [];
    for (let j = 0; j < 4; j++) {
      const a = phase + j * Math.PI / 2;
      eq.push([p[0] + Math.cos(a) * r * 0.9, p[1], p[2] + Math.sin(a) * r * 0.9]);
    }
    for (let j = 0; j < 4; j++) {
      const a = eq[j], b = eq[(j + 1) % 4];
      tri(top, a, b, shade(color, light * 1.06), shade(color, light * 0.96), shade(color, light * 0.96));
      tri(bot, b, a, shade(color, light * 0.84), shade(color, light * 0.92), shade(color, light * 0.92));
    }
  }
  for (let si = 0; si < g.segments.length; si++) {
    const s = g.segments[si], d = vnorm(vsub(s.b, s.a)), { u, v } = frame(d), phase = si * 0.73;
    for (let k = 0; k < s.bands; k++) {
      const t0 = k / s.bands, t1 = (k + 1) / s.bands;
      const p0 = vlerp(s.a, s.b, t0), p1 = vlerp(s.a, s.b, t1);
      /* Growth joins: each band ends in a small lip and the next starts narrower, so the intervals read as joints. */
      const r0 = (s.ra + (s.rb - s.ra) * t0) * (k === 0 ? 1 : 0.93);
      const r1 = (s.ra + (s.rb - s.ra) * t1) * (k === s.bands - 1 ? 1 : 1.07);
      const a0 = ring(p0, u, v, r0, s.sides, phase), a1 = ring(p1, u, v, r1, s.sides, phase);
      const c0 = shade(s.color, 0.84 + 0.16 * t0), c1 = shade(s.color, 0.84 + 0.16 * t1);
      for (let j = 0; j < s.sides; j++) {
        const j2 = (j + 1) % s.sides;
        tri(a0[j], a0[j2], a1[j2], c0, c0, c1);
        tri(a0[j], a1[j2], a1[j], c0, c1, c1);
      }
    }
  }
  for (const k of g.knots || []) octa(k.p, k.r, k.color, 1);
  for (const c of g.caps || []) {
    const apex = [c.p[0], c.p[1] + (c.h === undefined ? c.r * 0.28 : c.h), c.p[2]];
    const rim = [];
    for (let j = 0; j < c.sides; j++) {
      const a = j / c.sides * Math.PI * 2;
      rim.push([c.p[0] + Math.cos(a) * c.r, c.p[1], c.p[2] + Math.sin(a) * c.r]);
    }
    for (let j = 0; j < c.sides; j++) {
      const j2 = (j + 1) % c.sides;
      tri(rim[j], rim[j2], apex, shade(c.color, 0.92), shade(c.color, 0.92), shade(c.color, 1.05));
    }
  }
  for (const s of g.sheets || []) {
    const d = vnorm(s.dir), { u, v } = frame(d);
    if (s.kind === 'needle') {
      const base = ring(s.p, u, v, s.width, 3, 0), tip = vadd(s.p, vmul(d, s.len));
      for (let j = 0; j < 3; j++)
        tri(base[j], base[(j + 1) % 3], tip, shade(s.color, 0.86), shade(s.color, 0.86), shade(s.color, 1.08));
    } else {
      const w = s.width, L = s.len, lift = vnorm(vcross(u, d));
      const mid1 = vadd(s.p, vadd(vmul(d, L * 0.42), vadd(vmul(u, w * 0.5), vmul(lift, w * 0.16))));
      const mid2 = vadd(s.p, vadd(vmul(d, L * 0.42), vadd(vmul(u, -w * 0.5), vmul(lift, w * 0.16))));
      const tip = vadd(s.p, vmul(d, L));
      tri(s.p, mid1, tip, shade(s.color, 0.84), shade(s.color, 0.98), shade(s.color, 1.08));
      tri(s.p, tip, mid2, shade(s.color, 0.84), shade(s.color, 1.08), shade(s.color, 0.98));
    }
  }
  for (const b of g.berries || []) octa(b.p, b.r, b.color, 1);
  if (!tris) return null;
  if (tris !== g.triangles) throw new Error('plant lattice triangle count mismatch: built ' + tris + ', graph ' + g.triangles);
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  out.computeBoundingSphere();
  return out;
}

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
