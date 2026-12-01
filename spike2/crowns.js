/* spike2/crowns.js — VISUAL-008 M6 Spike 2: a spike-local crown builder for trees.
 *
 * The production model (`vis3d-models.js`) draws a broadleaf crown as one flat `disc` — a single cylinder one unit
 * tall. From an orbit camera that reads as a canopy. From inside the forest at eye height it reads as a stack of
 * green plates, which is not a game environment.
 *
 * This module keeps every authoritative input: the species descriptor's parts, positions, scales and colours all come
 * from `modelSpec`, and the counts, placement and tint stay presentation's. The only change is geometric: a `disc`
 * part is drawn as three stacked discs of decreasing radius and a few rim clusters, so the crown has volume and a
 * broken silhouette from below. It is a Spike 2 experiment, opt-in through `createCrownBuilder`, and is not wired
 * into the production renderer.
 */
import * as THREE from '../vendor/three/three.module.min.js';

const cache = new Map();
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

function clonePlace(geo, p, dx, dy, dz, sx, sy, sz) {
  const g = geo.clone();
  _p.set(p.pos[0] + (dx || 0), p.pos[1] + (dy || 0), p.pos[2] + (dz || 0));
  _e.set(p.rot[0] || 0, p.rot[1] || 0, p.rot[2] || 0);
  _q.setFromEuler(_e);
  _s.set((p.scale[0] || 1) * (sx === undefined ? 1 : sx), (p.scale[1] || 1) * (sy === undefined ? 1 : sy), (p.scale[2] || 1) * (sz === undefined ? 1 : sz));
  _m.compose(_p, _q, _s);
  return g.applyMatrix4(_m).toNonIndexed();
}

function painted(g, colour) {
  const n = g.attributes.position.count, col = new Float32Array(n * 3), c = colour || [200, 200, 200];
  for (let i = 0; i < n; i++) { col[i * 3] = c[0] / 255; col[i * 3 + 1] = c[1] / 255; col[i * 3 + 2] = c[2] / 255; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * Build one crown geometry for a descriptor. `detail` 1 is the near form (three discs plus rim clusters), 0 the
 * stand form (two discs, no clusters) — the same two levels the population already uses.
 */
export function createCrownBuilder(THREE_) {
  const T = THREE_ || THREE;
  const disc = new T.CylinderGeometry(1, 1, 1, 8);
  const blob = new T.IcosahedronGeometry(1, 0);
  return function crownGeometry(desc, detail) {
    const key = JSON.stringify([desc.parts.map(p => [p.shape, p.pos, p.scale, p.rot, p.color]), detail]);
    const hit = cache.get(key);
    if (hit) return hit;
    const parts = [];
    for (const p of desc.parts || []) {
      if (p.shape === 'disc') {
        const sy = p.scale[1] || 1;
        /* Three thinning discs make a lens; the bottom one is widest so the crown overhangs the trunk. */
        parts.push(painted(clonePlace(disc, p, 0, 0.06 * sy, 0, 1.0, 0.55, 1.0), p.color));
        parts.push(painted(clonePlace(disc, p, 0, -0.16 * sy, 0, 0.8, 0.4, 0.8), p.color));
        if (detail >= 1) {
          parts.push(painted(clonePlace(disc, p, 0, 0.3 * sy, 0, 0.62, 0.45, 0.62), p.color));
          const r = p.scale[0] || 1;
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + 0.4;
            parts.push(painted(clonePlace(blob, p, Math.cos(a) * r * 0.78, -0.06 * sy, Math.sin(a) * r * 0.78, 0.34, 0.26, 0.34), p.color));
          }
        }
      } else {
        const g = p.shape === 'cap' ? new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.55)
          : p.shape === 'cyl' ? new T.CylinderGeometry(0.78, 1, 1, detail >= 1 ? 7 : 5)
          : p.shape === 'blade' ? new T.ConeGeometry(0.55, 1, 4)
          : p.shape === 'cone' ? new T.ConeGeometry(0.7, 1, 5)
          : p.shape === 'leafBroad' ? new T.OctahedronGeometry(1, 0)
          : p.shape === 'berry' ? new T.OctahedronGeometry(1, 0)
          : p.shape === 'sphere' ? new T.SphereGeometry(1, 6, 4)
          : new T.BoxGeometry(1, 1, 1);
        parts.push(painted(clonePlace(g, p), p.color));
        g.dispose();
      }
    }
    if (!parts.length) return null;
    let total = 0;
    for (const g of parts) total += g.attributes.position.count;
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3);
    let o = 0;
    for (const g of parts) {
      pos.set(g.attributes.position.array, o * 3);
      if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3);
      col.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count;
      g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    cache.set(key, out);
    return out;
  };
}
