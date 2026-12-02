/* spike2/crowns.js — VISUAL-008 M6 Spike 2 R2: volumetric vegetation from the production descriptors.
 *
 * Revision 1 replaced a `disc` part with three flat discs. That was almost a no-op: the production tree canopy is made of
 * `leaf*` parts, not discs, so the crowns the report showed were the production flat leaf plates. An auditor standing in
 * that forest saw stacked green plates, and was right to call it stylised.
 *
 * This builder keeps every authoritative input — the species' parts, positions, rotations, scales and colours all come
 * from `modelSpec` — and changes only the geometry each part is drawn as:
 *
 *   tree / shrub   every leaf plate becomes a **volumetric cluster** (a centre blob, a ring of blobs and a crown blob)
 *                  whose size, height and species colour come from that plate. Twigs connect each cluster to the crown
 *                  centre, so the canopy hangs on the trunk and limbs the descriptor already records. Conifer tiers
 *                  become broken cone clusters rather than single smooth cones.
 *   grass          blades become tapered, curved prisms (a 4-sided blade has a silhouette from any bearing).
 *   fungus         caps become hemisphdomes with a rim and an underside instead of one cone; gills remain, from the
 *                  descriptor's own `box` parts.
 *   detail         three levels: 2 near (80-face blobs, twigs, more clusters), 1 mid (20-face blobs, fewer clusters),
 *                  0 far (two blobs, no twigs). The population is identical at every level; only triangles change.
 *
 * Vertex colour carries a vertical ambient-occlusion term (darker below and inside a crown, lighter on upward faces). That
 * is presentation, not biology: no new species, colour or part is invented, and the descriptor is never mutated.
 *
 * This is a Spike 2 experiment, opt-in through `createFloraBuilder`; it is not wired into the production renderer.
 */
import * as THREE from '../vendor/three/three.module.min.js';

const cache = new Map();
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dir = new THREE.Vector3(), _mid = new THREE.Vector3();

/** Species identity, for tests: the inputs the builder is allowed to read. */
export function floraSignature(desc) {
  if (!desc) return 'none';
  const parts = (desc.parts || []).map(p => [p.shape, p.pos.map(v => +v.toFixed(5)), p.scale.map(v => +v.toFixed(5)),
    (p.rot || [0, 0, 0]).map(v => +v.toFixed(5)), (p.color || []).join(',')]);
  return JSON.stringify([desc.kingdom, desc.type, desc.canopy, desc.id, desc.name, parts]);
}

function bboxOf(parts) {
  let minY = Infinity, maxY = -Infinity, maxR = 0;
  for (const p of parts) {
    const half = (p.shape === 'cyl' || p.shape === 'disc' || p.shape === 'blade') ? Math.abs(p.scale[1]) / 2 : Math.abs(p.scale[1]);
    minY = Math.min(minY, p.pos[1] - half); maxY = Math.max(maxY, p.pos[1] + half);
    maxR = Math.max(maxR, Math.abs(p.pos[0]) + Math.abs(p.scale[0]), Math.abs(p.pos[2]) + Math.abs(p.scale[2]));
  }
  return { minY: minY === Infinity ? 0 : minY, maxY: maxY === -Infinity ? 1 : maxY, maxR: Math.max(1e-3, maxR) };
}

/** A tapered, slightly curved blade: four sides, three segments, so it has an outline from every bearing. */
function bladeGeometry(curve, sides) {
  const sidesN = sides || 4, seg = 3;
  const pos = [], idx = [];
  for (let k = 0; k <= seg; k++) {
    const t = k / seg, w = 0.5 * (1 - t * 0.82), y = t;
    const bend = (curve || 0) * t * t;
    for (let s = 0; s < sidesN; s++) {
      const a = (s / sidesN) * Math.PI * 2;
      pos.push(Math.cos(a) * w + bend * 0.6, y, Math.sin(a) * w);
    }
  }
  for (let k = 0; k < seg; k++) for (let s = 0; s < sidesN; s++) {
    const a = k * sidesN + s, b = k * sidesN + ((s + 1) % sidesN);
    const c = (k + 1) * sidesN + ((s + 1) % sidesN), d = (k + 1) * sidesN + s;
    idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function unitMesh(shape, detail) {
  const key = 'u:' + shape + ':' + detail;
  const hit = cache.get(key); if (hit) return hit;
  const seg = detail >= 2 ? 8 : detail >= 1 ? 6 : 5;
  let g;
  switch (shape) {
    case 'blob': g = new THREE.IcosahedronGeometry(1, 0); break;
    case 'blobHi': g = new THREE.IcosahedronGeometry(1, 1); break;
    case 'disc': g = new THREE.CylinderGeometry(1, 1, 1, Math.max(6, seg)); break;
    case 'cyl': g = new THREE.CylinderGeometry(0.7, 1, 1, seg); break;
    case 'cone': g = new THREE.ConeGeometry(0.62, 1, seg); break;
    case 'blade': g = bladeGeometry(0.35, detail >= 1 ? 4 : 3); break;
    case 'cap': {
      /* A cap with a rim: upper dome, a thin underside ring so it is not a hollow shell from a low eye. */
      const dome = new THREE.SphereGeometry(1, detail >= 1 ? 10 : 7, detail >= 1 ? 5 : 3, 0, Math.PI * 2, 0, Math.PI * 0.52);
      dome.scale(1, 0.55, 1);
      const rim = new THREE.CylinderGeometry(0.99, 0.9, 0.08, detail >= 1 ? 10 : 7);
      rim.translate(0, -0.005, 0);
      const merged = mergeSimple([dome, rim]);
      dome.dispose(); rim.dispose();
      g = merged;
      break;
    }
    case 'box': g = new THREE.BoxGeometry(1, 1, 1); break;
    case 'sphere': g = new THREE.SphereGeometry(1, detail >= 2 ? 7 : 5, detail >= 2 ? 5 : 4); break;
    case 'octa': g = new THREE.OctahedronGeometry(1, 0); break;
    default: g = new THREE.IcosahedronGeometry(1, 0);
  }
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  out.computeBoundingSphere();
  cache.set(key, out);
  return out;
}

function mergeSimple(list) {
  const geos = list.map(x => x.index ? x.toNonIndexed() : x);
  let n = 0; for (const x of geos) n += x.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const x of geos) {
    pos.set(x.attributes.position.array, o * 3);
    if (x.attributes.normal) nor.set(x.attributes.normal.array, o * 3);
    o += x.attributes.position.count;
    if (x !== list[0]) x.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/**
 * Build a new flora builder. One instance per renderer is enough; geometries are cached by descriptor identity and
 * detail, so a species costs one geometry at each level it is drawn at.
 */
export function createFloraBuilder(THREE_) {
  const T = THREE_ || THREE;

  function paint(g, colour, bbox, opts) {
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3), c = colour || [200, 200, 200];
    const pos = g.attributes.position.array, nor = g.attributes.normal ? g.attributes.normal.array : null;
    const span = Math.max(0.05, bbox.maxY - bbox.minY);
    const aoStrength = opts && opts.ao !== undefined ? opts.ao : 0.34;
    const base = (opts && opts.base) || 0.72;
    for (let i = 0; i < n; i++) {
      const y = pos[i * 3 + 1];
      const h = Math.max(0, Math.min(1, (y - bbox.minY) / span));
      /* Baked ambient occlusion: ground-level and under-crown faces are darker; upward faces catch more sky. */
      const up = nor ? Math.max(0, nor[i * 3 + 1]) : 0.5;
      const f = Math.max(0, Math.min(1.15, base + (1 - base) * h * 0.85 + aoStrength * (up - 0.5) * 0.55 + (0.08 * h)));
      col[i * 3] = Math.min(1, c[0] / 255 * f); col[i * 3 + 1] = Math.min(1, c[1] / 255 * f); col[i * 3 + 2] = Math.min(1, c[2] / 255 * f);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }

  function placed(shape, p, detail, colour, bbox, opts) {
    const g = unitMesh(shape, detail);
    /* Descriptors are not uniform: some leaf parts carry no rotation, and relying on that crashed the first pass at a
     * forest with a species the opening cell did not contain. Defaults are identity, not guesswork. */
    const pos = p.pos || [0, 0, 0], rot = p.rot || [0, 0, 0], scale = p.scale || [1, 1, 1];
    _p.set(pos[0], pos[1], pos[2]);
    _e.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    _q.setFromEuler(_e);
    _s.set(scale[0] || 1, scale[1] || 1, scale[2] || 1);
    _m.compose(_p, _q, _s);
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(g.attributes.position.array.slice(), 3));
    out.setAttribute('normal', new T.BufferAttribute(g.attributes.normal.array.slice(), 3));
    out.applyMatrix4(_m);
    return paint(out, colour || p.color, bbox, opts);
  }

  /** A tapered prism between two points: a twig, a limb, a root. */
  function limb(a, b, r0, r1, colour, bbox) {
    _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]);
    _dir.subVectors(_b, _a);
    const len = _dir.length();
    if (!(len > 1e-5)) return null;
    const g = new T.CylinderGeometry(r1, r0, len, 5).toNonIndexed();
    _q.setFromUnitVectors(new T.Vector3(0, 1, 0), _dir.normalize());
    _mid.addVectors(_a, _b).multiplyScalar(0.5);
    _m.compose(_mid, _q, _s.set(1, 1, 1));
    g.applyMatrix4(_m);
    return paint(g, colour, bbox, { ao: 0.2 });
  }

  function merge(list) {
    const geos = list.filter(Boolean);
    if (!geos.length) return null;
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const g of geos) {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal ? g.attributes.normal.array : new Float32Array(g.attributes.position.count * 3), o * 3);
      col.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count;
      g.dispose();
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('color', new T.BufferAttribute(col, 3));
    out.computeBoundingSphere();
    out.userData = { triangles: out.attributes.position.count / 3 };
    return out;
  }

  /* ---------------------------------------------------------------- tree crowns ------------------------------- */

  /** The trunk dimensions the descriptor already records: tallest cylinder and its radius. */
  function trunkOf(desc) {
    let top = 0, r = 0.06;
    for (const p of desc.parts || []) {
      if (p.shape !== 'cyl') continue;
      const t = p.pos[1] + Math.abs(p.scale[1]) / 2;
      if (t > top) { top = t; r = Math.max(0.02, Math.abs(p.scale[0])); }
    }
    return { top: top || (desc.size || 1) * 0.7, r: r };
  }

  /** A volumetric cluster around one recorded leaf plate. */
  function crownCluster(p, detail, bbox, out) {
    const rx = Math.max(0.02, Math.abs(p.scale[0])), rz = Math.max(0.02, Math.abs(p.scale[2]));
    const r = Math.max(rx, rz), ry = Math.max(0.03, Math.abs(p.scale[1]));
    /* Vertical half-thickness. Using the plate's *width* for it hung the crown underside to eye height on a big-crowned
     * tree: plate at y 2.2, r 1.45, ry 0.33 gave a blob bottom at 1.35, exactly the old default eye, and the ground view
     * was the inside of a green shell. The plate's own height sets the thickness, with a floor for volume. */
    const hy = Math.max(0.14, Math.min(r * 0.68, ry * 1.6 + 0.18));
    const blobs = detail >= 2 ? 4 : detail >= 1 ? 3 : 2;
    const dark = p.color ? shade(p.color, 0.82) : [80, 110, 70];
    /* Centre mass, wider than tall: a crown is a lump, not a plate. Only the centre carries the 80-face sphere at the
     * nearest level; the satellites are 20-face icosahedra. A plate drawn as five 80-face blobs cost 2.6M triangles for
     * 2,400 individuals in the forest view, and the extra subdivision of a satellite is invisible inside the silhouette. */
    out.push(placed(detail >= 2 ? 'blobHi' : 'blob', { pos: [p.pos[0], p.pos[1] + hy * 0.55, p.pos[2]], scale: [r * 0.95, hy, rz * 0.95], rot: p.rot }, detail, p.color, bbox, { ao: 0.42 }));
    if (blobs >= 2) out.push(placed('blob', { pos: [p.pos[0], p.pos[1] + hy * 0.55 + hy * 0.9, p.pos[2]], scale: [r * 0.55, hy * 0.6, rz * 0.55], rot: p.rot }, detail, p.color, bbox, { ao: 0.5 }));
    if (blobs >= 3) {
      const ring = detail >= 2 ? 3 : 1;
      for (let k = 0; k < ring; k++) {
        const a = (k / ring) * Math.PI * 2 + 0.6;
        out.push(placed('blob', {
          pos: [p.pos[0] + Math.cos(a) * r * 0.62, p.pos[1] + hy * 0.3 - (k % 2) * hy * 0.25, p.pos[2] + Math.sin(a) * rz * 0.62],
          scale: [r * 0.48, hy * 0.55, rz * 0.48], rot: [0, a, 0]
        }, detail, k % 2 ? dark : p.color, bbox, { ao: 0.3 }));
      }
    }
    return { r: r, y: p.pos[1] + ry * 0.3 };
  }

  function treeGeometry(desc, detail) {
    const bbox = bboxOf(desc.parts || []);
    const out = [];
    const trunk = trunkOf(desc);
    const wood = (desc.parts.find(p => p.shape === 'cyl') || {}).color || [96, 72, 50];
    const crown = { x: 0, y: trunk.top * 0.82, z: 0 };
    let leafParts = 0;
    for (const p of desc.parts || []) {
      if (p.shape === 'cyl') { out.push(placed('cyl', p, detail, p.color, bbox, { ao: 0.22 })); continue; }
      if (p.shape === 'berry') { out.push(placed('octa', p, detail, p.color, bbox)); continue; }
      if (p.shape === 'disc') { if (desc.type !== 'tree' && desc.type !== 'shrub') out.push(placed('disc', p, detail, p.color, bbox)); continue; }
      if (p.shape === 'leafNeedle') {
        /* A conifer tier: three overlapping cones, so the silhouette is broken rather than one smooth hat. */
        const r = Math.max(0.02, Math.abs(p.scale[0])), h = Math.max(0.05, Math.abs(p.scale[1]));
        for (let k = 0; k < (detail >= 2 ? 3 : 2); k++) {
          const a = k * 2.1, off = k ? r * 0.22 : 0;
          out.push(placed('cone', { pos: [p.pos[0] + Math.cos(a) * off, p.pos[1] - k * h * 0.14, p.pos[2] + Math.sin(a) * off], scale: [r * (1 - k * 0.16), h * (1 - k * 0.12), Math.abs(p.scale[2]) * (1 - k * 0.16)], rot: p.rot }, detail, p.color, bbox, { ao: 0.38 }));
        }
        if (detail >= 2 && leafParts < 5) out.push(limb([crown.x, crown.y * 0.9, crown.z], [p.pos[0], p.pos[1] - h * 0.1, p.pos[2]], trunk.r * 0.26, trunk.r * 0.12, wood, bbox));
        leafParts++;
        continue;
      }
      if (p.shape === 'leafDrip') {
        const r = Math.max(0.02, Math.abs(p.scale[0]));
        out.push(placed('blob', { pos: [p.pos[0], p.pos[1] + Math.abs(p.scale[1]) * 0.3, p.pos[2]], scale: [r * 0.95, Math.abs(p.scale[1]) * 0.9, Math.abs(p.scale[2]) * 0.95], rot: p.rot }, detail, p.color, bbox, { ao: 0.4 }));
        if (detail >= 1) for (let k = 0; k < 3; k++) {
          const a = k / 3 * Math.PI * 2 + 0.4;
          out.push(placed('blob', { pos: [p.pos[0] + Math.cos(a) * r * 0.5, p.pos[1], p.pos[2] + Math.sin(a) * Math.abs(p.scale[2]) * 0.5], scale: [r * 0.45, Math.abs(p.scale[1]) * 0.5, r * 0.45] }, detail, p.color, bbox, { ao: 0.35 }));
        }
        leafParts++;
        continue;
      }
      if (p.shape === 'leafSucculent') { out.push(placed('sphere', p, detail, p.color, bbox, { ao: 0.3 })); leafParts++; continue; }
      /* Broadleaf / blade leaf plates: a volumetric cluster. */
      const c = crownCluster(p, detail, bbox, out);
      /* Twigs read as branches only if they are thin. At trunk.r * 0.45 they were 0.08–0.1 units across and, at eye height,
       * looked like dark logs lying across the canopy (first R2 desktop capture). */
      if (detail >= 2 && leafParts < 6) out.push(limb([crown.x, crown.y, crown.z], [p.pos[0], c.y, p.pos[2]], trunk.r * 0.28, trunk.r * 0.12, wood, bbox));
      leafParts++;
    }
    if (!out.length) return null;
    return merge(out);
  }

  /* ---------------------------------------------------------------- fungi ------------------------------------- */

  function fungusGeometry(desc, detail) {
    const bbox = bboxOf(desc.parts || []);
    const out = [];
    for (const p of desc.parts || []) {
      if (p.shape === 'cap') {
        out.push(placed('cap', p, detail, p.color, bbox, { ao: 0.45 }));
        if (detail >= 1) {
          /* The underside rim, so a cap has thickness at the distance a player meets it. */
          const r = Math.max(0.02, Math.abs(p.scale[0]));
          out.push(placed('disc', { pos: [p.pos[0], p.pos[1] - Math.abs(p.scale[1]) * 0.24, p.pos[2]], scale: [r * 0.96, 0.02, Math.abs(p.scale[2]) * 0.96], rot: p.rot }, detail, shade(p.color || [200, 180, 160], 0.72), bbox, { ao: 0.2 }));
        }
        continue;
      }
      if (p.shape === 'box') {
        /* Gills: the descriptor's own boxes, kept as geometry at the two nearer levels. */
        if (detail >= 1) out.push(placed('box', p, detail, p.color, bbox, { ao: 0.3 }));
        continue;
      }
      if (p.shape === 'cyl') { out.push(placed('cyl', p, detail, p.color, bbox, { ao: 0.3 })); continue; }
      if (p.shape === 'disc') { out.push(placed('disc', p, detail, p.color, bbox, { ao: 0.2 })); continue; }
      if (p.shape === 'sphere') { out.push(placed('sphere', p, detail, p.color, bbox, { ao: 0.35 })); continue; }
      out.push(placed('octa', p, detail, p.color, bbox, { ao: 0.3 }));
    }
    if (!out.length) return null;
    return merge(out);
  }

  /* ---------------------------------------------------------------- non-tree plants --------------------------- */

  function plantGeometry(desc, detail) {
    if (desc && (desc.type === 'tree' || desc.type === 'shrub')) return treeGeometry(desc, detail);
    const bbox = bboxOf(desc.parts || []);
    const out = [];
    for (const p of desc.parts || []) {
      if (p.shape === 'blade' || p.shape === 'leafBlade') {
        out.push(placed('blade', p, detail, p.color, bbox, { ao: 0.3 }));
      } else if (p.shape === 'leafNeedle') {
        out.push(placed('cone', p, detail, p.color, bbox, { ao: 0.3 }));
      } else if (p.shape === 'leafDrip') {
        out.push(placed('blob', { pos: p.pos, scale: [Math.abs(p.scale[0]) * 0.9, Math.abs(p.scale[1]) * 1.1, Math.abs(p.scale[2]) * 0.9], rot: p.rot }, detail, p.color, bbox, { ao: 0.35 }));
      } else if (p.shape === 'disc') {
        out.push(placed('disc', p, detail, p.color, bbox, { ao: 0.15 }));
      } else if (p.shape === 'cap') {
        out.push(placed('cap', p, detail, p.color, bbox, { ao: 0.3 }));
      } else if (p.shape === 'cyl') {
        out.push(placed('cyl', p, detail, p.color, bbox, { ao: 0.25 }));
      } else if (p.shape === 'sphere') {
        out.push(placed('sphere', p, detail, p.color, bbox, { ao: 0.3 }));
      } else if (p.shape === 'berry') {
        out.push(placed('octa', p, detail, p.color, bbox));
      } else {
        out.push(placed('octa', p, detail, p.color, bbox, { ao: 0.3 }));
      }
    }
    if (!out.length) return null;
    return merge(out);
  }

  return {
    plant: plantGeometry,
    fungus: fungusGeometry,
    /** One call for any descriptor, picking the kingdom's own builder. */
    flora(desc, detail) {
      if (!desc) return null;
      const key = 'f:' + floraSignature(desc) + ':' + detail;
      const hit = cache.get(key);
      if (hit) return hit;
      const g = desc.fungus ? fungusGeometry(desc, detail) : plantGeometry(desc, detail);
      if (g) cache.set(key, g);
      return g;
    },
    triangles(geo) { return geo ? geo.attributes.position.count / 3 : 0; },
    dispose() { for (const g of cache.values()) g.dispose(); cache.clear(); }
  };
}

/** Kept for the R1 import site; a crown builder is now the full flora builder. */
export function createCrownBuilder(THREE_) { return createFloraBuilder(THREE_); }
