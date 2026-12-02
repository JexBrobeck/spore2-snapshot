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

/* The biology/render contract lives in a pure module (no THREE), loaded as a classic script before this one. */
const PLAN = (typeof window !== 'undefined' && window.SpikeCrownPlan) || (typeof globalThis !== 'undefined' && globalThis.SpikeCrownPlan) || null;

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

/**
 * Radial jitter of a unit sphere, from the species' own hash stream. Two species with the same part list still have
 * different outlines, and the same species is identical on every load. This is what stops a crown reading as a
 * mathematically perfect icosahedron at every distance.
 */
function jitterRadial(g, seed, amount) {
  const a = g.attributes.position.array, n = g.attributes.position.count;
  for (let i = 0; i < n; i++) {
    const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2];
    /* Hash the *position*, not the vertex index. The geometry is non-indexed, so each triangle carries its own copy of
     * every shared vertex; hashing by index moved those copies apart and split the surface open (R3's first capture had
     * blue sky through the crowns). Coincident vertices get the same quantised key and therefore the same displacement. */
    const q = ((Math.imul(Math.round(x * 4096), 73856093) ^ Math.imul(Math.round(y * 4096), 19349663) ^ Math.imul(Math.round(z * 4096), 83492791)) >>> 0);
    const k = 1 + amount * ((PLAN ? PLAN.hash01(seed, q) : 0.5) - 0.5) * 2;
    a[i * 3] = x * k; a[i * 3 + 1] = y * k; a[i * 3 + 2] = z * k;
  }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

function unitMesh(shape, detail, seed) {
  const s = (seed | 0) & 1023;
  const key = 'u:' + shape + ':' + detail + ':' + (shape === 'blob' || shape === 'blobHi' || shape === 'sphere' ? s % 23 : 0);
  const hit = cache.get(key); if (hit) return hit;
  const seg = detail >= 2 ? 8 : detail >= 1 ? 6 : 5;
  let g;
  switch (shape) {
    case 'blob': g = jitterRadial(new THREE.IcosahedronGeometry(1, 0), s, 0.24); break;
    case 'blobHi': g = jitterRadial(new THREE.IcosahedronGeometry(1, 1), s, 0.18); break;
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
    case 'sphere': g = jitterRadial(new THREE.SphereGeometry(1, detail >= 2 ? 7 : 5, detail >= 2 ? 5 : 4), s, 0.12); break;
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
    const g = unitMesh(shape, detail, (opts && opts.seed) || 0);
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

  /**
   * Tree, shrub and herb geometry from the species' own plan. The trunk and any recorded wood/berries keep their exact
   * descriptor transforms; the foliage comes from `crownplan.js`, which has already lifted each crown mass clear of the
   * species' head space and arranged the masses from the species' own hash stream.
   *
   * Silhouettes are preserved by family: conifer tiers stay cones, palms keep drooping fronds, broadleaves and shrubs
   * are lumpy masses, and the far level is one aggregate crown silhouette rather than a fixed pair of spheres — so a
   * distant conifer still reads as a conifer and a distant broadleaf still has the species' colour.
   */
  function treeGeometry(desc, detail) {
    const bbox = bboxOf(desc.parts || []);
    const d = PLAN ? PLAN.describe(desc) : null;
    const seed = d ? d.seed : 0;
    const out = [];
    const trunk = trunkOf(desc);
    const wood = (desc.parts.find(p => p.shape === 'cyl') || {}).color || [96, 72, 50];
    const leafPlates = [];
    for (const p of desc.parts || []) {
      if (p.shape === 'cyl') { out.push(placed('cyl', p, detail, p.color, bbox, { ao: 0.22, seed })); continue; }
      if (p.shape === 'berry') { out.push(placed('octa', p, detail, p.color, bbox, { seed })); continue; }
      if (p.shape === 'disc') { if (desc.type !== 'tree' && desc.type !== 'shrub') out.push(placed('disc', p, detail, p.color, bbox, { ao: 0.12, seed })); continue; }
      leafPlates.push(p);
    }
    if (!d || !leafPlates.length) return out.length ? merge(out) : null;

    if (d.silhouette === 'conifer') {
      /* Stacked, slightly irregular cone tiers: the tier count and twist come from the species, so two conifers are not
       * the same hat. The tiers follow the descriptor's own leafNeedle plates and heights. */
      let tier = 0;
      for (const p of leafPlates) {
        if (p.shape !== 'leafNeedle') continue;
        const r = Math.max(0.02, Math.abs(p.scale[0])), h = Math.max(0.05, Math.abs(p.scale[1]));
        const twist = (PLAN ? PLAN.hash01(seed, tier * 7 + 1) : 0.5) * Math.PI * 2;
        for (let k = 0; k < (detail >= 2 ? 3 : 2); k++) {
          const a = twist + k * 2.1, off = k ? r * (0.16 + 0.1 * k) : 0;
          out.push(placed('cone', {
            pos: [p.pos[0] + Math.cos(a) * off, p.pos[1] - k * h * 0.13, p.pos[2] + Math.sin(a) * off],
            scale: [r * (1 - k * 0.15), h * (1 - k * 0.11), Math.abs(p.scale[2]) * (1 - k * 0.15)],
            rot: [0, a * 0.3, 0]
          }, detail, p.color, bbox, { ao: 0.38, seed: seed + tier * 31 + k }));
        }
        if (detail >= 2 && tier < 4) out.push(limb([0, trunk.top * 0.85, 0], [p.pos[0], p.pos[1] - h * 0.1, p.pos[2]], trunk.r * 0.26, trunk.r * 0.12, wood, bbox));
        tier++;
      }
      return out.length ? merge(out) : null;
    }

    /* Broadleaf, palm, shrub, herb, tuft: the plan's masses. */
    const masses = PLAN.crownMasses(desc, detail);
    if (!masses.length) return out.length ? merge(out) : null;
    const cyTop = d.clearance + d.crownHeight * 0.55;
    for (let i = 0; i < masses.length; i++) {
      const m = masses[i];
      const plate = leafPlates[Math.min(leafPlates.length - 1, m.plate || 0)] || leafPlates[0];
      const colour = plate.color || [120, 150, 110];
      /* A crown is a cluster of foliage, not one solid ellipsoid: on R3's first captures a 2.4-unit crown at a 0.95-unit
       * eye read as a faceted boulder, because its only surface structure was its 20 facets. Each mass is now built from
       * 4-6 smaller lumps, offset inside the mass, so the silhouette is bumpy at roughly a quarter of the crown radius and
       * the surface has the break-up a player reads as leaves. The far levels stay one lump per mass for the silhouette. */
      const lumps = detail >= 2 ? 6 : detail >= 1 ? 4 : 1;
      for (let j = 0; j < lumps; j++) {
        const h = PLAN ? PLAN.hash01(seed, i * 131 + j * 17 + 3) : (j / lumps);
        const h2 = PLAN ? PLAN.hash01(seed, i * 137 + j * 23 + 7) : 0.5;
        const yaw = (PLAN ? PLAN.hash01(seed, i * 19 + 5) : 0.5) * Math.PI * 2 + j * 2.4;
        const tilt = (PLAN ? PLAN.hash01(seed, i * 23 + 9) - 0.5 : 0) * 0.5;
        /* The first lump sits at the mass centre and carries most of the volume; the others ring it. */
        const ring = j === 0 ? 0 : 0.5 + 0.22 * h2;
        const a = yaw + j * 2.399963;
        const lift = j === 0 ? 0 : (h - 0.5) * 0.7;
        const shrink = j === 0 ? 0.72 : 0.42 + 0.14 * h;
        out.push(placed(detail >= 2 && j === 0 && !m.satellite ? 'blobHi' : 'blob', {
          pos: [m.x + Math.cos(a) * m.rx * ring, m.y + m.ry * lift * 0.6, m.z + Math.sin(a) * m.rz * ring],
          scale: [m.rx * shrink, m.ry * shrink * (0.9 + 0.25 * h2), m.rz * shrink], rot: [tilt, a, 0]
        }, detail, shade(colour, m.shade * (j === 0 ? 1 : 0.94 + 0.12 * h)), bbox, { ao: m.satellite ? 0.34 : 0.44, seed: seed + i * 13 + j * 5 }));
      }
    }
    /* A palm's fronds droop from the crown; without them a palm reads as a broadleaf bush on a stick. */
    if (d.silhouette === 'palm' && detail >= 1) {
      const top = leafPlates[0].pos, r = Math.max(0.25, d.radius * 0.85);
      for (let k = 0; k < 5; k++) {
        const a = (PLAN ? PLAN.hash01(seed, k * 11 + 3) : k / 5) * Math.PI * 2;
        out.push(placed('cone', {
          pos: [top[0] + Math.cos(a) * r * 0.45, top[1] + 0.12, top[2] + Math.sin(a) * r * 0.45],
          scale: [r * 0.3, r * 1.15, r * 0.3], rot: [0.95, a, 0]
        }, detail, shade(leafPlates[0].color || [90, 130, 80], 0.92), bbox, { ao: 0.3, seed: seed + k * 7 }));
      }
    }
    /* Thin twigs from the bole to the crown: branches, not the logs the first R2 pass drew. */
    if (detail >= 2 && !d.low && masses.length > 1) {
      const base = [0, Math.max(0.05, d.clearance * 0.75), 0];
      for (let k = 0; k < Math.min(2, masses.length); k++) {
        const m = masses[k];
        out.push(limb([base[0], base[1], base[2]], [m.x, m.y - m.ry * 0.6, m.z], trunk.r * 0.26, trunk.r * 0.1, wood, bbox));
      }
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
      /* `modelSpec` marks a fungus by kingdom, not by a `fungus` flag (the R2 check read the flag, so fungi were built
       * with the plant builder all through Revision 2). Accept both forms. */
      const g = (desc.fungus || desc.kingdom === 'fungus') ? fungusGeometry(desc, detail) : plantGeometry(desc, detail);
      if (g) cache.set(key, g);
      return g;
    },
    triangles(geo) { return geo ? geo.attributes.position.count / 3 : 0; },
    dispose() { for (const g of cache.values()) g.dispose(); cache.clear(); }
  };
}

/** Kept for the R1 import site; a crown builder is now the full flora builder. */
export function createCrownBuilder(THREE_) { return createFloraBuilder(THREE_); }
