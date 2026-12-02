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
export const FLORA_VERSION = 'aod-002-wp02-r2';

/* ------------------------------------------------------------------------------------------------ species
 * A species is a *morphology descriptor*: it sets the silhouette (crown shape, apical dominance, branch spread),
 * the leaf form and the size envelope. Per-instance randomness then varies a species rather than inventing one, so two
 * conifers read as the same kind of tree and a conifer never reads as a broadleaf that rolled badly.
 *
 * These are presentation descriptors. They are derived from whatever ecological record the caller passes and are NOT
 * simulated biological traits: nothing here is a growth model, a physiology, or a claim about the planet's botany.
 */
export const SPECIES = Object.freeze({
  broadleaf: {
    label: 'Broad-canopied tree', family: 'tree', crown: 'round', heightMul: 1.00, crownWidth: 1.20,
    heightRange: [3.5, 13], crownMax: 9, depthBias: 0, childrenBias: 0.2, angleMul: 1.00, internodeMul: 1.00,
    apical: 1.00, leafStyle: 'cluster', leafScale: 2.10, leafColour: [0.24, 0.40, 0.17],
  },
  conifer: {
    label: 'Conical tree', family: 'tree', crown: 'cone', heightMul: 1.30, crownWidth: 0.82,
    heightRange: [4, 19], crownMax: 7, depthBias: -0.4, childrenBias: -0.5, angleMul: 0.66, internodeMul: 0.86,
    apical: 1.30, leafStyle: 'needle', leafScale: 1.35, leafColour: [0.15, 0.30, 0.19],
  },
  columnar: {
    label: 'Tall narrow tree', family: 'tree', crown: 'column', heightMul: 1.25, crownWidth: 0.50,
    heightRange: [5, 18], crownMax: 3.2, depthBias: -0.8, childrenBias: -1.0, angleMul: 0.48, internodeMul: 1.22,
    apical: 1.55, leafStyle: 'cluster', leafScale: 1.30, leafColour: [0.21, 0.36, 0.18],
  },
  spreading: {
    label: 'Spreading tree', family: 'tree', crown: 'spread', heightMul: 0.82, crownWidth: 1.55,
    heightRange: [2.8, 11], crownMax: 11, depthBias: 0.4, childrenBias: 0.9, angleMul: 1.45, internodeMul: 0.92,
    apical: 0.85, leafStyle: 'cluster', leafScale: 1.90, leafColour: [0.26, 0.42, 0.16],
  },
  arid: {
    label: 'Sparse dry-adapted tree', family: 'tree', crown: 'sparse', heightMul: 0.78, crownWidth: 0.95,
    heightRange: [2.0, 8], crownMax: 5, depthBias: 0.6, childrenBias: 0.5, angleMul: 1.15, internodeMul: 1.10,
    apical: 1.05, leafStyle: 'sparse', leafScale: 0.85, leafColour: [0.34, 0.38, 0.16],
  },
  tropical: {
    label: 'Tropical canopy tree', family: 'tree', crown: 'umbrella', heightMul: 1.18, crownWidth: 1.75,
    heightRange: [4, 16], crownMax: 12, depthBias: -0.2, childrenBias: 0.7, angleMul: 1.30, internodeMul: 1.05,
    apical: 1.35, leafStyle: 'pad', leafScale: 2.60, leafColour: [0.20, 0.44, 0.15],
  },
  alien: {
    label: 'Unusual alien form', family: 'tree', crown: 'spire', heightMul: 1.08, crownWidth: 1.00,
    heightRange: [3, 14], crownMax: 8, depthBias: 1.0, childrenBias: 0.0, angleMul: 0.92, internodeMul: 1.32,
    apical: 1.10, leafStyle: 'frond', leafScale: 2.20, leafColour: [0.26, 0.32, 0.30],
  },
  shrub: {
    label: 'Shrub', family: 'shrub', crown: 'round', heightMul: 0.30, crownWidth: 1.30,
    heightRange: [0.6, 2.4], crownMax: 2.6, depthBias: -0.5, childrenBias: 1.6, angleMul: 1.35, internodeMul: 0.74,
    apical: 0.90, leafStyle: 'cluster', leafScale: 1.15, leafColour: [0.22, 0.38, 0.17],
  },
  fern: { label: 'Fern-like plant', family: 'fern', crown: 'fern', leafStyle: 'frond', leafScale: 1.0 },
  grass: { label: 'Grass-like plant', family: 'grass', crown: 'tuft', leafStyle: 'blade', leafScale: 1.0 },
  groundcover: { label: 'Ground cover', family: 'groundcover', crown: 'mat', leafStyle: 'pad', leafScale: 1.0 },
});

export const SPECIES_NAMES = Object.freeze(Object.keys(SPECIES));
export const TREE_SPECIES = Object.freeze(SPECIES_NAMES.filter((n) => SPECIES[n].family === 'tree'));

/** Quads each leaf style emits per anchor. Kept next to the geometry so `floraBudget` cannot drift from the buffers. */
export const LEAF_QUADS = Object.freeze({ cluster: 2, needle: 3, sparse: 1, pad: 2, frond: 3 });

/** Detail levels, coarse to fine. A budget, not a promise: `treeSpec` still enforces its real triangle cap. */
export const LOD_BUDGETS = Object.freeze({ 0: 1800, 1: 700, 2: 220 });

export function speciesList() {
  return SPECIES_NAMES.map((name) => ({ name, ...SPECIES[name] }));
}

/**
 * Map an ecological record to a species descriptor. `record.kind` is the record's own growth form and is honoured;
 * `record.form` may name a species directly. Everything returned is marked `derived`, because a species *assignment*
 * is presentation derived from the record, not a trait of the organism.
 */
export function speciesFor(record = {}) {
  const kind = String(record.kind || record.growthForm || '').toLowerCase();
  const form = String(record.form || record.species || '').toLowerCase();
  const moisture = clamp(Number.isFinite(record.moisture) ? record.moisture : 0.5, 0, 1);
  const light = clamp(Number.isFinite(record.light) ? record.light : 0.6, 0, 1);
  const slope = clamp(Number.isFinite(record.slope) ? record.slope : 0, 0, 1.57);
  const tempC = Number.isFinite(record.meanTempC) ? record.meanTempC : 14;

  if (SPECIES[form] && SPECIES[form].family !== 'fern' && SPECIES[form].family !== 'grass') {
    return { name: form, species: SPECIES[form], basis: ['record.form'], derived: true };
  }
  if (kind === 'fern') return { name: 'fern', species: SPECIES.fern, basis: ['record.kind'], derived: true };
  if (kind === 'grass') return { name: 'grass', species: SPECIES.grass, basis: ['record.kind'], derived: true };
  if (kind === 'groundcover' || kind === 'moss' || kind === 'lichen') {
    return { name: 'groundcover', species: SPECIES.groundcover, basis: ['record.kind'], derived: true };
  }
  if (kind === 'shrub' || kind === 'bush') return { name: 'shrub', species: SPECIES.shrub, basis: ['record.kind'], derived: true };
  if (kind === 'conifer' || kind === 'needle' || kind === 'evergreen') {
    return { name: 'conifer', species: SPECIES.conifer, basis: ['record.kind'], derived: true };
  }

  /* No growth form on the record: pick from the physical record, deterministically and explainably. */
  if (slope > 0.62 || moisture < 0.28) {
    return { name: 'arid', species: SPECIES.arid, basis: ['slope', 'moisture'], derived: true };
  }
  if (tempC > 22 && moisture > 0.6) {
    return { name: 'tropical', species: SPECIES.tropical, basis: ['meanTempC', 'moisture'], derived: true };
  }
  if (light < 0.35) return { name: 'columnar', species: SPECIES.columnar, basis: ['light'], derived: true };
  if (light > 0.78) return { name: 'spreading', species: SPECIES.spreading, basis: ['light'], derived: true };
  return { name: 'broadleaf', species: SPECIES.broadleaf, basis: ['default'], derived: true };
}

/** Stable per-organism model seed: species and canonical anchor id, never the camera or the frame. */
export function modelSeed(species, anchorId) {
  return (normaliseSeed(species) ^ normaliseSeed(String(anchorId))) >>> 0;
}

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

function traitsFor(seed, habitat, species, lod) {
  const { light, moisture, wind } = habitat;
  const sp = species || SPECIES.broadleaf;
  /* A coarse LOD has fewer leaf anchors, so the anchors it keeps must cover more silhouette or a distant tree reads as
   * sticks. Leaf *count* falls with distance; leaf *size* rises to compensate (§3.12: recognisable morphology across
   * detail transitions). */
  const leafBoost = lod === 2 ? 2.6 : lod === 1 ? 1.55 : 1;
  const height = clamp(
    6.5 * (0.7 + 0.55 * moisture) * (1.18 - 0.35 * wind) * (0.85 + 0.25 * light) * sp.heightMul,
    sp.heightRange[0], sp.heightRange[1],
  );
  const trunkRadius = clamp(0.028 * height * (1 + 0.85 * wind), 0.05, 0.5);
  const crownRadius = clamp(height * (0.30 + 0.40 * light) * (1 - 0.22 * wind) * sp.crownWidth, 0.4, sp.crownMax);
  return {
    species: sp.family === 'shrub' ? 'shrub' : (sp.label || 'tree'),
    height,
    trunkRadius,
    crownRadius,
    depth: clamp(Math.round(2.2 + 1.4 * light + 0.6 * moisture + sp.depthBias), 1, 4),
    children: clamp(Math.round(2.1 + 0.9 * light + 0.4 * moisture + sp.childrenBias), 2, 5),
    branchAngle: clamp((0.38 + 0.30 * (1 - light) + 0.10 * wind) * sp.angleMul, 0.18, 1.42),
    internode: clamp((0.58 + 0.12 * light) * sp.internodeMul, 0.42, 0.9),
    apical: sp.apical,
    leafStyle: sp.leafStyle,
    leafQuads: LEAF_QUADS[sp.leafStyle] || 2,
    leafDensity: clamp(0.35 + 0.65 * moisture, 0.2, 1),
    /* Leaf size scales with the crown, not with an absolute constant: a 0.1 m leaf on a 12 m crown is why a tree used to
     * read as a bare twig at any distance. Crown-relative leaves survive the camera pulling back. */
    leafSize: clamp(
      (0.06 + 0.10 * moisture) * (0.6 + 0.20 * crownRadius) * sp.leafScale * leafBoost * (1 - 0.25 * wind),
      0.06, 2.6,
    ),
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
    depth,
    quads: traits.leafQuads || 2,
    style: traits.leafStyle || 'cluster',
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
  const chosen = opts.species && SPECIES[opts.species]
    ? { name: opts.species, species: SPECIES[opts.species], basis: ['opts.species'], derived: true }
    : speciesFor(opts.record || { ...habitat, ...(opts.recordForm || {}) });
  const lod = Number.isFinite(opts.lod) ? clamp(Math.round(opts.lod), 0, 2) : null;
  const traits = traitsFor(seed, habitat, chosen.species, lod);
  const lodBudget = lod === null ? DEFAULT_TREE_BUDGET : LOD_BUDGETS[lod];
  /* Documented bounded fallback: a request below the smallest representable tree (one four-sided segment with both caps,
   * 16 triangles) is raised to that floor and the raise is recorded, rather than silently pretending to honour it. */
  const requested = Number.isFinite(opts.budget) ? opts.budget : lodBudget;
  const minimumRepresentable = 16;
  const budget = Math.max(minimumRepresentable, requested);
  const budgetFallback = budget !== requested ? { requested: requested, applied: budget } : null;
  /* The cap is a construction rule, not a report: a small budget gets a shallower, coarser skeleton instead of a tree
   * that overruns and then claims it did not. 400 triangles buys two generations at five sides; 64 buys one. */
  const depthCap = budget >= 1500 ? 4 : budget >= 400 ? 2 : 1;
  const maxDepth = clamp(Math.min(traits.depth, depthCap), 1, 4);
  const trunkSides = clamp(Math.round(opts.trunkSides || (budget >= 800 ? 7 : budget >= 300 ? 5 : 4)), 4, 12);
  const sidesFor = (depth) => (depth === 0 ? trunkSides : depth === 1 ? 6 : depth === 2 ? 5 : 4);

  let segments = [];
  let candidates = [];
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
      const clusters = 2 + Math.round(2.5 * traits.leafDensity);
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
      /* Apical dominance: on columnar and conifer forms one child continues the parent's direction instead of the
       * generation forking evenly. This is what makes a spire read as a spire and not a ball. */
      const dominant = i === 0 && traits.apical > 1.01;
      const childLength = length * traits.internode * (0.9 + 0.2 * rnd()) * (dominant ? traits.apical : 1);
      const branchDir = dominant
        ? normalise(add(mul(dir, 0.7), mul(childDir, 0.3)))
        : childDir;
      grow(end, branchDir, childLength, childRadii[i], depth + 1);
    }
    return tipRadius;
  }

  const leanAz = traits.leanAzimuth;
  const rootDir = normalise([
    Math.sin(traits.lean) * Math.cos(leanAz),
    Math.cos(traits.lean),
    Math.sin(traits.lean) * Math.sin(leanAz),
  ]);
  /* A coarser LOD builds fewer generations. Without compensation those generations would also be shorter, so a distant
   * tree would visibly shrink as it crossed an LOD boundary (§3.12). The first segment is sized so the summed chain
   * still reaches the species height: trunk + internode + internode² … = 1. */
  let reach = 0;
  for (let k = 0, seg = 1; k < maxDepth; k += 1) { reach += seg; seg *= traits.internode; }
  grow([0, 0, 0], rootDir, traits.height / Math.max(1, reach), traits.trunkRadius, 0);

  /* FL-03: the cap is enforced, not reported. Wood is measured from the emitted segments, a foliage allowance is
   * reserved before leaves are chosen, and when the skeleton alone would overrun, the deepest generation is pruned and
   * the new tips are capped so the surface stays closed. A budget that cannot pay for even one closed segment is
   * rejected with an explicit error. */
  const woodCost = (list) => list.reduce(
    (n, s) => n + s.sides * 2 + (s.capStart ? s.sides : 0) + (s.capEnd ? s.sides : 0), 0,
  );
  const trisPerLeafPre = 2 * traits.leafQuads;
  const leafReserve = Math.min(Math.floor(budget * 0.25), candidates.length * trisPerLeafPre);
  let woodTriangles = woodCost(segments);
  let usedDepth = maxDepth;
  let pruned = 0;
  while (woodTriangles + leafReserve > budget && usedDepth > 0) {
    usedDepth -= 1;
    for (const seg of segments) if (seg.depth >= usedDepth) seg.capEnd = true;
    segments = segments.filter((seg) => seg.depth <= usedDepth);
    candidates = candidates.filter((c) => c.depth <= usedDepth);
    pruned += 1;
    woodTriangles = woodCost(segments);
  }
  if (woodTriangles > budget) {
    throw new Error(`tree budget ${budget} below the minimum representable ${woodTriangles} for this morphology`);
  }
  const room = Math.max(0, budget - woodTriangles);
  /* Leaf styles emit 1, 2 or 3 quads per anchor (§4). The thinning divisor must be the style's own triangle count,
   * otherwise a frond tree overruns a budget that the two-quad maths said it fit. */
  const trisPerLeaf = 2 * traits.leafQuads;
  const leaves = thinEvenly(candidates, Math.min(candidates.length, Math.floor(room / trisPerLeaf)));
  const emittedTriangles = woodTriangles + leaves.length * trisPerLeaf;
  if (emittedTriangles > budget) {
    /* Unreachable by construction; kept as a guard so a future change cannot silently reintroduce the overshoot. */
    throw new Error(`emitted ${emittedTriangles} exceeds budget ${budget}`);
  }

  return {
    kind: 'tree',
    version: FLORA_VERSION,
    seed: normaliseSeed(seed),
    species: chosen.name,
    family: chosen.species.family,
    crown: chosen.species.crown,
    lod,
    leafStyle: traits.leafStyle,
    leafQuads: traits.leafQuads,
    habitat,
    traits,
    budget,
    segments,
    leaves,
    /* Which parts of this model are record-derived and which are presentation choices made here. */
    provenance: {
      speciesAssignment: 'presentation', speciesBasis: chosen.basis.slice(),
      morphology: 'presentation', habitat: 'presentation',
      record: opts.recordId == null ? null : String(opts.recordId),
    },
    stats: {
      segments: segments.length,
      candidateLeaves: candidates.length,
      leaves: leaves.length,
      woodTriangles,
      leafTriangles: leaves.length * 2 * traits.leafQuads,
      leafReserve,
      emittedTriangles,
      budgetMet: emittedTriangles <= budget,
      prunedGenerations: pruned,
      usedDepth,
      budgetFallback,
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

function addCap(out, center, normal, color, ringStart, sides, flip) {
  const centerIndex = out.positions.length / 3;
  pushVertex(out, center, normal, color);
  for (let i = 0; i < sides; i += 1) {
    const a = ringStart + i;
    const b = ringStart + ((i + 1) % sides);
    /* The cap normal is the declared outward direction; the fan must wind CCW seen from outside it. The two ends face
     * opposite ways along the segment, so they need opposite winding (FL-01). */
    if (flip) out.indices.push(centerIndex, b, a);
    else out.indices.push(centerIndex, a, b);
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
    /* Outward winding: the ring basis has u × v = dir, so (a, b, c) faces radially out. The previous (a, c, b) emitted
     * every wood triangle facing inward while its vertex normals faced outward (FL-01). */
    out.indices.push(a, b, c, b, d, c);
  }

  if (seg.capStart) addCap(out, seg.a, mul(dir, -1), color, ringStart, sides, true);
  if (seg.capEnd) addCap(out, seg.b, dir, color, ringStart + sides, sides, false);
}

function addQuadSized(out, center, ex, ey, width, height, color) {
  const n = normalise(cross(ex, ey));
  const hw = width * 0.5, hh = height * 0.5;
  const corners = [
    add(center, add(mul(ex, -hw), mul(ey, -hh))),
    add(center, add(mul(ex, hw), mul(ey, -hh))),
    add(center, add(mul(ex, hw), mul(ey, hh))),
    add(center, add(mul(ex, -hw), mul(ey, hh))),
  ];
  const base = out.positions.length / 3;
  for (const c of corners) pushVertex(out, c, n, color);
  out.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function addQuad(out, center, ex, ey, size, color) {
  addQuadSized(out, center, ex, ey, size, size, color);
}

/* One leaf anchor, drawn according to its species' leaf style. The quad count must match `LEAF_QUADS` exactly, because
 * `floraBudget` derives the triangle count from it without rebuilding the geometry. */
function addLeafCluster(out, anchor, baseColor) {
  const dir = normalise(anchor.dir);
  const { u, v } = basis(dir, anchor.roll || 0);
  const tint = 0.82 + 0.36 * (anchor.tint || 0);
  const color = [baseColor[0] * tint, baseColor[1] * tint, baseColor[2] * tint];
  const style = anchor.style || 'cluster';
  const size = anchor.size;

  const rolled = (roll) => {
    const c = Math.cos(roll);
    const s = Math.sin(roll);
    return normalise([u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]);
  };

  if (style === 'needle') {
    let k = 0;
    for (const roll of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const ex = rolled(roll);
      const ey = normalise(cross(dir, ex));
      /* Alternate the card plane between the tangent plane and one containing the shoot axis, so consecutive cards cross
       * instead of lying in one plane (FL-02). */
      if (k % 2 === 0) addQuadSized(out, anchor.pos, ex, ey, size * 0.42, size * 1.9, color);
      else addQuadSized(out, anchor.pos, dir, ey, size * 1.9, size * 0.42, color);
      k += 1;
    }
    return;
  }
  if (style === 'sparse') {
    const ex = rolled(0);
    const ey = normalise(cross(dir, ex));
    addQuadSized(out, anchor.pos, ex, ey, size * 1.1, size * 0.8, color);
    return;
  }
  if (style === 'pad') {
    /* A broad, mostly horizontal pad plus one upright blade: the tropical read is a flat canopy, not a ball. */
    const up = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const side = normalise(cross(dir, up));
    const flat = normalise(add(mul(dir, 0.25), [0, 0.95, 0]));
    addQuadSized(out, anchor.pos, side, normalise(cross(flat, side)), size * 2.4, size * 1.5, color);
    /* The second pad card is perpendicular to the first: its plane contains the flat card's normal, so the two cards
     * cross instead of stacking in the same plane (FL-02). */
    addQuadSized(out, anchor.pos, flat, side, size * 1.4, size * 1.4, color);
    return;
  }
  if (style === 'frond') {
    let k = 0;
    for (const [roll, droop] of [[0, 0], [Math.PI / 3, -0.35], [(-Math.PI) / 3, -0.35]]) {
      const ex = rolled(roll);
      const tip = normalise([dir[0] + ex[0] * 0.5, dir[1] + droop, dir[2] + ex[2] * 0.5]);
      const ey = normalise(cross(tip, ex));
      /* Alternating planes: a frond set that all face the same way is a flat fan, not a crown (FL-02). */
      if (k % 2 === 0) addQuadSized(out, anchor.pos, ex, ey, size * 1.6, size * 0.6, color);
      else addQuadSized(out, anchor.pos, dir, ey, size * 1.6, size * 0.6, color);
      k += 1;
    }
    return;
  }
  /* Two cards in perpendicular planes: the first lies in the tangent plane, the second contains the shoot direction, so
   * their normals are orthogonal instead of identical and the cluster has volume from every angle (FL-02). */
  const first = rolled(0);
  const second = rolled(Math.PI / 2);
  addQuadSized(out, anchor.pos, first, normalise(cross(dir, first)), size, size, color);
  addQuadSized(out, anchor.pos, dir, normalise(cross(dir, second)), size, size, color);
}

export function leafColourFor(habitat = {}, speciesName) {
  const sp = speciesName && SPECIES[speciesName];
  if (sp && sp.leafColour) {
    const m = clamp(Number.isFinite(habitat.moisture) ? habitat.moisture : 0.5, 0, 1);
    const dry = 0.86 + 0.28 * m;
    return [sp.leafColour[0] * dry, sp.leafColour[1] * dry, sp.leafColour[2] * dry];
  }
  const m = clamp(Number.isFinite(habitat.moisture) ? habitat.moisture : 0.5, 0, 1);
  return [0.16 + 0.10 * m, 0.34 + 0.18 * m, 0.12 + 0.06 * m];
}

function concatGeometries(a, b) {
  const positions = new Float32Array(a.positions.length + b.positions.length);
  positions.set(a.positions, 0);
  positions.set(b.positions, a.positions.length);
  const normals = new Float32Array(a.normals.length + b.normals.length);
  normals.set(a.normals, 0);
  normals.set(b.normals, a.normals.length);
  const colors = new Float32Array(a.colors.length + b.colors.length);
  colors.set(a.colors, 0);
  colors.set(b.colors, a.colors.length);
  const base = a.vertices;
  const indices = new Uint32Array(a.indices.length + b.indices.length);
  indices.set(a.indices, 0);
  for (let i = 0; i < b.indices.length; i += 1) indices[a.indices.length + i] = base + b.indices[i];
  return {
    positions, normals, colors, indices,
    vertices: positions.length / 3,
    triangles: indices.length / 3,
  };
}

/** Wood and leaves as separate soups, so a renderer can give leaves a two-sided material and a different cull mode. */
export function treeParts(spec, opts = {}) {
  if (!spec || spec.kind !== 'tree') throw new Error('treeParts expects a tree spec');
  const wood = emptyGeometry();
  const leaves = emptyGeometry();
  const bark = opts.barkColor || [0.30, 0.24, 0.19];
  const leaf = opts.leafColor || leafColourFor(spec.habitat, spec.species);
  for (const seg of spec.segments) {
    const shade = 1 - 0.05 * Math.min(3, seg.depth);
    addTube(wood, seg, [bark[0] * shade, bark[1] * shade, bark[2] * shade]);
  }
  for (const anchor of spec.leaves) addLeafCluster(leaves, anchor, leaf);
  return { wood: finishGeometry(wood), leaves: finishGeometry(leaves) };
}

export function treeGeometry(spec, opts = {}) {
  if (!spec || spec.kind !== 'tree') throw new Error('treeGeometry expects a tree spec');
  const parts = treeParts(spec, opts);
  return concatGeometries(parts.wood, parts.leaves);
}

/* ------------------------------------------------------------------------------------------------ plants */

function fernSpec(seed, habitat, rnd, opts) {
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const detail = opts.lod === 2 ? 0.45 : opts.lod === 1 ? 0.75 : 1;
  const fronds = [];
  const count = clamp(Math.round((5 + 6 * habitat.moisture) * detail), 3, 14);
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
  const detail = opts.lod === 2 ? 0.45 : opts.lod === 1 ? 0.75 : 1;
  const blades = [];
  const count = clamp(Math.round((8 + 12 * habitat.moisture) * (0.7 + 0.5 * habitat.light) * detail), 5, 28);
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

/** Exact emitted cost of a herbaceous spec, matching plantGeometry's own formula. */
function plantCostOf(items) {
  return items.reduce((n, item) => n + (item.spine.length - 1) * 2 + item.leaflets.length * 2, 0);
}

/* FL-04: the declared budget was carried on the spec and never enforced. A spec whose emitted ribbons and leaflets cost
 * more than its budget (or the caller's smaller request) is thinned until it fits: whole fronds/blades first, then
 * leaflets, then spine points, down to one two-point ribbon. A request below that floor is raised and recorded. */
function applyPlantBudget(spec, requested) {
  const items = spec.kind === 'fern' ? spec.fronds : spec.blades;
  const floor = 2;
  const budget = Math.max(floor, requested);
  const fallback = budget !== requested ? { requested: requested, applied: budget } : null;
  const full = plantCostOf(items);
  let prunedItems = 0, prunedLeaflets = 0, prunedPoints = 0;
  if (full > budget) {
    let kept = null;
    for (let k = items.length - 1; k >= 1; k -= 1) {
      const candidate = thinEvenly(items, k);
      if (plantCostOf(candidate) <= budget) { kept = candidate; prunedItems = items.length - k; break; }
    }
    if (!kept) {
      const one = [items[Math.floor(items.length / 2)]];
      prunedItems = items.length - 1;
      const item = one[0];
      let leaflets = item.leaflets.length;
      while (leaflets > 0 && (item.spine.length - 1) * 2 + leaflets * 2 > budget) { leaflets -= 1; prunedLeaflets += 1; }
      let spine = item.spine;
      while (spine.length > 2 && (spine.length - 1) * 2 + leaflets * 2 > budget) { spine = spine.slice(0, spine.length - 1); prunedPoints += 1; }
      kept = [Object.assign({}, item, { spine: spine, leaflets: thinEvenly(item.leaflets, leaflets) })];
    }
    if (spec.kind === 'fern') spec.fronds = kept; else spec.blades = kept;
  }
  const emitted = plantCostOf(spec.kind === 'fern' ? spec.fronds : spec.blades);
  spec.budget = budget;
  spec.stats = { budget: budget, requested: requested, budgetFallback: fallback, emitted: emitted,
    budgetMet: emitted <= budget, prunedItems: prunedItems, prunedLeaflets: prunedLeaflets, prunedPoints: prunedPoints };
  if (emitted > budget) throw new Error(`plant emitted ${emitted} exceeds budget ${budget}`);
  return spec;
}

export function plantSpec(seed, opts = {}) {
  const kind = String(opts.kind || 'fern').toLowerCase();
  const habitat = habitatOf(opts);
  const rnd = stream(seed, kind);
  const lod = Number.isFinite(opts.lod) ? clamp(Math.round(opts.lod), 0, 2) : null;
  if (kind === 'grass') {
    const spec = grassSpec(seed, habitat, rnd, { ...opts, lod });
    spec.lod = lod;
    return applyPlantBudget(spec, Number.isFinite(opts.budget) ? opts.budget : spec.budget);
  }
  if (kind === 'groundcover' || kind === 'moss') {
    /* A mat, not a tuft: the same blade builder, flattened and splayed so it covers ground instead of standing up. */
    const spec = grassSpec(seed, habitat, rnd, { ...opts, lod });
    for (const blade of spec.blades) {
      for (const p of blade.spine) { p[0] *= 1.9; p[1] *= 0.28; p[2] *= 1.9; }
      blade.width0 *= 1.6;
    }
    spec.kind = 'groundcover';
    spec.lod = lod;
    return applyPlantBudget(spec, Number.isFinite(opts.budget) ? opts.budget : spec.budget);
  }
  if (kind === 'fern') {
    const spec = fernSpec(seed, habitat, rnd, { ...opts, lod });
    spec.lod = lod;
    return applyPlantBudget(spec, Number.isFinite(opts.budget) ? opts.budget : spec.budget);
  }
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
  if (!spec || (spec.kind !== 'fern' && spec.kind !== 'grass' && spec.kind !== 'groundcover')) {
    throw new Error('plantGeometry expects a fern, grass or groundcover spec');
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
    const quads = spec.leafQuads || 2;
    return {
      kind: 'tree',
      species: spec.species || null,
      lod: spec.lod === undefined ? null : spec.lod,
      segments: spec.segments.length,
      leaves,
      leafQuads: quads,
      woodTriangles: wood,
      leafTriangles: leaves * 2 * quads,
      triangles: wood + leaves * 2 * quads,
      vertices: spec.segments.reduce(
        (n, s) => n + s.sides * 2 + (s.capStart ? 1 : 0) + (s.capEnd ? 1 : 0),
        0,
      ) + leaves * 4 * quads,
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
