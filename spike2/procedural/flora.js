/* spike2/procedural/flora.js — AOD-002 WP-02, procedural flora architecture.
 *
 * Isolated and dependency-free, like `camera.js`: no three.js, no DOM, no imports. A spec is plain data; geometry is
 * plain typed arrays the renderer can upload. The point is that a tree is *grown*, not scattered — the skeleton obeys a
 * pipe model (a branch's cross-section equals the sum of its children's), branching follows phyllotaxis, and the shape
 * responds to habitat (light, moisture, wind) before any vertex is emitted.
 *
 * Determinism is a contract, not an accident: every builder seeds its own stream from the caller's seed and a fixed
 * salt, so the same seed and habitat produce byte-identical buffers. Nothing reads the clock, Math.random, or the DOM.
 *
 * Budgets are enforced by construction, not by clipping afterwards: leaves are counted after the wood is known and
 * thinned evenly to whatever room remains. `floraBudget` recomputes the counts from the spec, so a renderer can ask
 * before uploading, and the test suite checks the estimate against the actual index buffer.
 */

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));   // 137.507…°, the phyllotaxis angle
const PIPE_EXPONENT = 2.49;                          // da Vinci / pipe model, as measured on real trees
export const DEFAULT_TREE_BUDGET = 3000;             // triangles per tree, including leaves
export const FLORA_VERSION = 'aod-002-wp02-r1';

/* ------------------------------------------------------------------------------------------------ deterministic bits */

function normaliseSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  const text = String(seed);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stream(seed, salt) {
  return mulberry32((normaliseSeed(seed) ^ normaliseSeed(salt)) >>> 0);
}

/* ------------------------------------------------------------------------------------------------ small vector maths */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function normalise(v) {
  const n = Math.hypot(v[0], v[1], v[2]);
  if (!(n > 1e-12)) return [0, 1, 0];
  return [v[0] / n, v[1] / n, v[2] / n];
}

/** Perpendicular basis for a direction, rolled by `roll` radians. Never returns a degenerate pair. */
function basis(dir, roll = 0) {
  const d = normalise(dir);
  const ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = normalise(cross(ref, d));
  const v = normalise(cross(d, u));
  if (!roll) return { u, v };
  const c = Math.cos(roll);
  const s = Math.sin(roll);
  return {
    u: normalise([u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]),
    v: normalise([-u[0] * s + v[0] * c, -u[1] * s + v[1] * c, -u[2] * s + v[2] * c]),
  };
}

/** Rodrigues rotation, used to swing a child branch away from its parent. */
function rotateAround(v, axis, angle) {
  const k = normalise(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const kv = cross(k, v);
  const kd = dot(k, v) * (1 - c);
  return [
    v[0] * c + kv[0] * s + k[0] * kd,
    v[1] * c + kv[1] * s + k[1] * kd,
    v[2] * c + kv[2] * s + k[2] * kd,
  ];
}

function habitatOf(opts = {}) {
  const h = { ...(opts.habitat || {}) };
  if (Number.isFinite(opts.light)) h.light = opts.light;
  if (Number.isFinite(opts.moisture)) h.moisture = opts.moisture;
  if (Number.isFinite(opts.wind)) h.wind = opts.wind;
  return {
    light: clamp(Number.isFinite(h.light) ? h.light : 0.6, 0, 1),
    moisture: clamp(Number.isFinite(h.moisture) ? h.moisture : 0.5, 0, 1),
    wind: clamp(Number.isFinite(h.wind) ? h.wind : 0.25, 0, 1),
  };
}

/* ------------------------------------------------------------------------------------------------ tree traits */

function traitsFor(seed, habitat) {
  const { light, moisture, wind } = habitat;
  const height = clamp(
    6.5 * (0.7 + 0.55 * moisture) * (1.18 - 0.35 * wind) * (0.85 + 0.25 * light),
    2.4, 19,
  );
  const trunkRadius = clamp(0.021 * height * (1 + 0.85 * wind), 0.035, 0.45);
  const crownRadius = clamp(height * (0.30 + 0.40 * light) * (1 - 0.22 * wind), 0.5, 11);
  return {
    height,
    trunkRadius,
    crownRadius,
    depth: clamp(Math.round(2.2 + 1.4 * light + 0.6 * moisture), 2, 4),
    children: clamp(Math.round(2.1 + 0.9 * light + 0.4 * moisture), 2, 4),
    branchAngle: clamp(0.38 + 0.30 * (1 - light) + 0.10 * wind, 0.3, 0.95),
    internode: clamp(0.58 + 0.12 * light, 0.5, 0.78),
    leafDensity: clamp(0.35 + 0.65 * moisture, 0.2, 1),
    leafSize: clamp(0.08 + 0.16 * moisture, 0.05, 0.3) * (1 - 0.25 * wind),
    lean: 0.06 + 0.16 * wind,
    leanAzimuth: stream(seed, 'lean')() * TAU,
  };
}

/* Pipe model: each child takes a share of the parent's cross-section. `children` radii are returned such that
 * Σ r^e equals the split total, and the parent's tip is the pipe-combined total of those children. */
function pipeSplit(parentRadius, count, rnd) {
  const target = parentRadius * 0.82;      // deliberate taper at every junction
  const raw = [];
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    const w = Math.pow(0.55 + 0.9 * rnd(), PIPE_EXPONENT);
    raw.push(w);
    total += w;
  }
  return raw.map((w) => Math.pow(w / total, 1 / PIPE_EXPONENT) * target);
}

function pipeCombine(radii) {
  let sum = 0;
  for (const r of radii) sum += Math.pow(r, PIPE_EXPONENT);
  return Math.pow(sum, 1 / PIPE_EXPONENT);
}

function leafAnchor(pos, dir, traits, depth, rnd) {
  return {
    pos,
    dir: normalise([
      dir[0] + (rnd() - 0.5) * 0.7,
      dir[1] + (rnd() - 0.5) * 0.5,
      dir[2] + (rnd() - 0.5) * 0.7,
    ]),
    size: traits.leafSize * (0.65 + 0.7 * rnd()) * (1 - depth * 0.08),
    roll: rnd() * TAU,
    tint: rnd(),
  };
}

/** Keep exactly `target` items, spread evenly through the candidate list. */
function thinEvenly(list, target) {
  if (target >= list.length) return list.slice();
  if (target <= 0) return [];
  const out = [];
  for (let i = 0; i < list.length; i += 1) {
    const before = Math.floor((i * target) / list.length);
    const after = Math.floor(((i + 1) * target) / list.length);
    if (after > before) out.push(list[i]);
  }
  return out;
}

export function treeSpec(seed, opts = {}) {
  const habitat = habitatOf(opts);
  const traits = traitsFor(seed, habitat);
  const budget = Number.isFinite(opts.budget) ? Math.max(64, opts.budget) : DEFAULT_TREE_BUDGET;
  /* The cap is a construction rule, not a report: a small budget gets a shallower, coarser skeleton instead of a tree
   * that overruns and then claims it did not. 400 triangles buys two generations at five sides; 64 buys one. */
  const depthCap = budget >= 1500 ? 4 : budget >= 400 ? 2 : 1;
  const maxDepth = clamp(Math.min(traits.depth, depthCap), 1, 4);
  const trunkSides = clamp(Math.round(opts.trunkSides || (budget >= 800 ? 7 : 5)), 4, 12);
  const sidesFor = (depth) => (depth === 0 ? trunkSides : depth === 1 ? 6 : depth === 2 ? 5 : 4);

  const segments = [];
  const candidates = [];
  const rnd = stream(seed, 'tree');

  function grow(start, dir, length, radius, depth) {
    const sides = sidesFor(depth);
    if (depth >= maxDepth || radius < 0.02) {
      const tipRadius = Math.max(radius * 0.35, 0.004);
      const tip = add(start, mul(dir, length));
      segments.push({
        a: start, b: tip, ra: radius, rb: tipRadius,
        depth, sides, capStart: depth === 0, capEnd: true,
      });
      const clusters = 2 + Math.round(2 * traits.leafDensity);
      for (let i = 0; i < clusters; i += 1) {
        candidates.push(leafAnchor(tip, dir, traits, depth, rnd));
      }
      return tipRadius;
    }

    const childRadii = pipeSplit(radius, traits.children, rnd);
    const tipRadius = pipeCombine(childRadii);
    const end = add(start, mul(dir, length));
    segments.push({
      a: start, b: end, ra: radius, rb: tipRadius,
      depth, sides, capStart: depth === 0, capEnd: false,
    });

    const along = Math.max(2, Math.round(traits.leafDensity * 10 * (1 - 0.15 * depth)));
    for (let k = 1; k <= along; k += 1) {
      const t = 0.3 + 0.65 * (k / (along + 1));
      candidates.push(leafAnchor(add(start, mul(dir, length * t)), dir, traits, depth, rnd));
    }

    const { u, v } = basis(dir, 0);
    for (let i = 0; i < childRadii.length; i += 1) {
      const phi = i * GOLDEN_ANGLE + rnd() * 0.6;
      const axis = normalise(add(mul(u, Math.cos(phi)), mul(v, Math.sin(phi))));
      const spread = traits.branchAngle * (0.85 + 0.3 * rnd()) * (1 - 0.12 * depth);
      const childDir = normalise(rotateAround(dir, axis, spread));
      const childLength = length * traits.internode * (0.9 + 0.2 * rnd());
      grow(end, childDir, childLength, childRadii[i], depth + 1);
    }
    return tipRadius;
  }

  const leanAz = traits.leanAzimuth;
  const rootDir = normalise([
    Math.sin(traits.lean) * Math.cos(leanAz),
    Math.cos(traits.lean),
    Math.sin(traits.lean) * Math.sin(leanAz),
  ]);
  grow([0, 0, 0], rootDir, traits.height * 0.45, traits.trunkRadius, 0);

  const woodTriangles = segments.reduce(
    (n, s) => n + s.sides * 2 + (s.capStart ? s.sides : 0) + (s.capEnd ? s.sides : 0), 0,
  );
  const room = Math.max(0, budget - woodTriangles);
  const leaves = thinEvenly(candidates, Math.min(candidates.length, Math.floor(room / 4)));

  return {
    kind: 'tree',
    version: FLORA_VERSION,
    seed: normaliseSeed(seed),
    habitat,
    traits,
    budget,
    segments,
    leaves,
    stats: {
      segments: segments.length,
      candidateLeaves: candidates.length,
      leaves: leaves.length,
      woodTriangles,
      leafTriangles: leaves.length * 4,
    },
  };
}

/* ------------------------------------------------------------------------------------------------ tree geometry */

function emptyGeometry() {
  return { positions: [], normals: [], colors: [], indices: [] };
}

function finishGeometry(out) {
  return {
    positions: Float32Array.from(out.positions),
    normals: Float32Array.from(out.normals),
    colors: Float32Array.from(out.colors),
    indices: Uint32Array.from(out.indices),
    vertices: out.positions.length / 3,
    triangles: out.indices.length / 3,
  };
}

function pushVertex(out, pos, normal, color) {
  out.positions.push(pos[0], pos[1], pos[2]);
  out.normals.push(normal[0], normal[1], normal[2]);
  out.colors.push(color[0], color[1], color[2]);
}

function addCap(out, center, normal, color, ringStart, sides) {
  const centerIndex = out.positions.length / 3;
  pushVertex(out, center, normal, color);
  for (let i = 0; i < sides; i += 1) {
    const a = ringStart + i;
    const b = ringStart + ((i + 1) % sides);
    out.indices.push(centerIndex, b, a);
  }
}

function addTube(out, seg, color) {
  const dir = normalise(sub(seg.b, seg.a));
  const { u, v } = basis(dir, 0);
  const sides = seg.sides;
  const ringStart = out.positions.length / 3;

  for (const [center, radius] of [[seg.a, seg.ra], [seg.b, seg.rb]]) {
    for (let i = 0; i < sides; i += 1) {
      const ang = (TAU * i) / sides;
      const nx = u[0] * Math.cos(ang) + v[0] * Math.sin(ang);
      const ny = u[1] * Math.cos(ang) + v[1] * Math.sin(ang);
      const nz = u[2] * Math.cos(ang) + v[2] * Math.sin(ang);
      pushVertex(
        out,
        [center[0] + nx * radius, center[1] + ny * radius, center[2] + nz * radius],
        [nx, ny, nz],
        color,
      );
    }
  }

  for (let i = 0; i < sides; i += 1) {
    const a = ringStart + i;
    const b = ringStart + ((i + 1) % sides);
    const c = ringStart + sides + i;
    const d = ringStart + sides + ((i + 1) % sides);
    out.indices.push(a, c, b, b, c, d);
  }

  if (seg.capStart) addCap(out, seg.a, mul(dir, -1), color, ringStart, sides);
  if (seg.capEnd) addCap(out, seg.b, dir, color, ringStart + sides, sides);
}

function addQuad(out, center, ex, ey, size, color) {
  const n = normalise(cross(ex, ey));
  const h = size * 0.5;
  const corners = [
    add(center, add(mul(ex, -h), mul(ey, -h))),
    add(center, add(mul(ex, h), mul(ey, -h))),
    add(center, add(mul(ex, h), mul(ey, h))),
    add(center, add(mul(ex, -h), mul(ey, h))),
  ];
  const base = out.positions.length / 3;
  for (const c of corners) pushVertex(out, c, n, color);
  out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function addLeafCluster(out, anchor, baseColor) {
  const dir = normalise(anchor.dir);
  const { u, v } = basis(dir, anchor.roll || 0);
  const tint = 0.82 + 0.36 * (anchor.tint || 0);
  const color = [baseColor[0] * tint, baseColor[1] * tint, baseColor[2] * tint];
  for (const roll of [0, Math.PI / 2]) {
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    const ex = normalise([u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]);
    const ey = normalise(cross(dir, ex));
    addQuad(out, anchor.pos, ex, ey, anchor.size, color);
  }
}

export function leafColourFor(habitat = {}) {
  const m = clamp(Number.isFinite(habitat.moisture) ? habitat.moisture : 0.5, 0, 1);
  return [0.16 + 0.10 * m, 0.34 + 0.18 * m, 0.12 + 0.06 * m];
}

export function treeGeometry(spec, opts = {}) {
  if (!spec || spec.kind !== 'tree') throw new Error('treeGeometry expects a tree spec');
  const out = emptyGeometry();
  const bark = opts.barkColor || [0.30, 0.24, 0.19];
  const leaf = opts.leafColor || leafColourFor(spec.habitat);
  for (const seg of spec.segments) {
    const shade = 1 - 0.05 * Math.min(3, seg.depth);
    addTube(out, seg, [bark[0] * shade, bark[1] * shade, bark[2] * shade]);
  }
  for (const anchor of spec.leaves) addLeafCluster(out, anchor, leaf);
  return finishGeometry(out);
}

/* ------------------------------------------------------------------------------------------------ plants */

function fernSpec(seed, habitat, rnd, opts) {
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const fronds = [];
  const count = clamp(Math.round(5 + 6 * habitat.moisture), 3, 14);
  const length = clamp(0.5 + 0.7 * habitat.moisture, 0.4, 1.4) * scale;
  const spinePoints = 7;

  for (let i = 0; i < count; i += 1) {
    const azimuth = i * GOLDEN_ANGLE + rnd() * 0.4;
    const tilt = 0.55 + 0.35 * rnd();
    const spine = [];
    for (let k = 0; k < spinePoints; k += 1) {
      const t = k / (spinePoints - 1);
      const reach = length * t * (1 - 0.18 * t) * Math.sin(tilt);
      spine.push([
        Math.cos(azimuth) * reach,
        length * (0.85 * t - 0.4 * t * t),
        Math.sin(azimuth) * reach,
      ]);
    }
    const leaflets = [];
    for (let k = 1; k < spinePoints - 1; k += 1) {
      const t = k / (spinePoints - 1);
      const side = Math.sin(azimuth + Math.PI / 2);
      const across = [Math.cos(azimuth + Math.PI / 2), 0, side];
      for (const sign of [-1, 1]) {
        leaflets.push({
          center: add(spine[k], mul(across, sign * length * 0.12 * (1 - t * 0.5))),
          dir: normalise([across[0] * sign, 0.25, across[2] * sign]),
          size: length * 0.22 * (1 - 0.5 * t),
        });
      }
    }
    fronds.push({ spine, width0: 0.02 * scale, width1: 0.004 * scale, leaflets });
  }

  return {
    kind: 'fern',
    version: FLORA_VERSION,
    seed: normaliseSeed(seed),
    habitat,
    budget: Number.isFinite(opts.budget) ? opts.budget : 600,
    fronds,
  };
}

function grassSpec(seed, habitat, rnd, opts) {
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const blades = [];
  const count = clamp(Math.round((8 + 12 * habitat.moisture) * (0.7 + 0.5 * habitat.light)), 5, 28);
  const height = clamp(0.25 + 0.5 * habitat.moisture, 0.15, 0.85) * scale * (1 - 0.25 * habitat.wind);
  const points = 5;

  for (let i = 0; i < count; i += 1) {
    const azimuth = i * GOLDEN_ANGLE + rnd() * 0.5;
    const lean = (0.25 + 0.5 * habitat.wind + 0.3 * rnd()) * height;
    const bladeHeight = height * (0.65 + 0.5 * rnd());
    const spine = [];
    for (let k = 0; k < points; k += 1) {
      const t = k / (points - 1);
      spine.push([
        Math.cos(azimuth) * lean * t * t,
        bladeHeight * t,
        Math.sin(azimuth) * lean * t * t,
      ]);
    }
    blades.push({
      spine,
      width0: (0.012 + 0.01 * habitat.moisture) * scale,
      width1: 0.0015 * scale,
      leaflets: [],
      tint: rnd(),
    });
  }

  return {
    kind: 'grass',
    version: FLORA_VERSION,
    seed: normaliseSeed(seed),
    habitat,
    budget: Number.isFinite(opts.budget) ? opts.budget : 400,
    blades,
  };
}

export function plantSpec(seed, opts = {}) {
  const kind = String(opts.kind || 'fern').toLowerCase();
  const habitat = habitatOf(opts);
  const rnd = stream(seed, kind);
  if (kind === 'grass') return grassSpec(seed, habitat, rnd, opts);
  if (kind === 'fern') return fernSpec(seed, habitat, rnd, opts);
  throw new Error(`unknown plant kind: ${kind}`);
}

function addRibbon(out, spine, width0, width1, color) {
  const n = spine.length;
  const base = out.positions.length / 3;
  for (let i = 0; i < n; i += 1) {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(n - 1, i + 1)];
    const tangent = normalise(sub(next, prev));
    const upRef = Math.abs(tangent[1]) > 0.97 ? [0, 0, 1] : [0, 1, 0];
    const side = normalise(cross(tangent, upRef));
    const normal = normalise(cross(side, tangent));
    const t = n === 1 ? 0 : i / (n - 1);
    const half = (width0 + (width1 - width0) * t) * 0.5;
    pushVertex(out, add(spine[i], mul(side, half)), normal, color);
    pushVertex(out, add(spine[i], mul(side, -half)), normal, color);
  }
  for (let i = 0; i < n - 1; i += 1) {
    const a = base + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    out.indices.push(a, c, b, b, c, d);
  }
}

export function plantGeometry(spec, opts = {}) {
  if (!spec || (spec.kind !== 'fern' && spec.kind !== 'grass')) {
    throw new Error('plantGeometry expects a fern or grass spec');
  }
  const out = emptyGeometry();
  const base = opts.color || [0.20, 0.38, 0.16];
  const items = spec.kind === 'fern' ? spec.fronds : spec.blades;
  const stemColor = [base[0] * 0.8, base[1] * 0.75, base[2] * 0.7];

  for (const item of items) {
    const tint = 0.85 + 0.3 * (item.tint === undefined ? 0.5 : item.tint);
    addRibbon(out, item.spine, item.width0, item.width1, [
      base[0] * tint, base[1] * tint, base[2] * tint,
    ]);
    for (const leaflet of item.leaflets) {
      const ex = normalise(leaflet.dir);
      const up = Math.abs(ex[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0];
      const ey = normalise(cross(ex, up));
      addQuad(out, leaflet.center, ex, ey, leaflet.size, stemColor);
    }
  }
  return finishGeometry(out);
}

/* ------------------------------------------------------------------------------------------------ budgets */

export function floraBudget(spec) {
  if (!spec || !spec.kind) throw new Error('floraBudget expects a flora spec');
  if (spec.kind === 'tree') {
    const wood = spec.segments.reduce(
      (n, s) => n + s.sides * 2 + (s.capStart ? s.sides : 0) + (s.capEnd ? s.sides : 0), 0,
    );
    const leaves = spec.leaves.length;
    return {
      kind: 'tree',
      segments: spec.segments.length,
      leaves,
      woodTriangles: wood,
      leafTriangles: leaves * 4,
      triangles: wood + leaves * 4,
      vertices: spec.segments.reduce(
        (n, s) => n + s.sides * 2 + (s.capStart ? 1 : 0) + (s.capEnd ? 1 : 0),
        0,
      ) + leaves * 8,
      budget: spec.budget,
    };
  }
  const items = spec.kind === 'fern' ? spec.fronds : spec.blades;
  let ribbons = 0;
  let leaflets = 0;
  let triangles = 0;
  for (const item of items) {
    const n = item.spine.length;
    ribbons += 1;
    leaflets += item.leaflets.length;
    triangles += (n - 1) * 2 + item.leaflets.length * 2;
  }
  return {
    kind: spec.kind,
    ribbons,
    leaflets,
    triangles,
    vertices: items.reduce((n, item) => n + item.spine.length * 2 + item.leaflets.length * 4, 0),
    budget: spec.budget,
  };
}
