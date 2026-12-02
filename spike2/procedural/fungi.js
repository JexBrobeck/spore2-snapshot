/* spike2/procedural/fungi.js — AOD-002 WP-04, procedural fungal morphology.
 *
 * Pure, deterministic geometry: no imports, no three.js, no DOM. Every builder returns mesh-ready typed arrays
 * (positions / normals / colors / indices) plus a morphology descriptor, so the same module runs under Node for tests
 * and inside the experimental renderer for drawing.
 *
 * Growth is a parameter, not a separate species: `build(spec, t)` returns a valid partial fruiting body for any
 * t in [0, 1]. Every extent is monotone non-decreasing in t, and triangle count never exceeds the descriptor's budget.
 *
 * Revision r2 adds the presentation scaffolding WP-04 needs to meet ecology: `fromRecord` (an available record in, a
 * morphology descriptor out, with every trait tagged `record` or `derived`), `ownerKey`/`dedupe` (canonical identity, so
 * two sites cannot both claim one organism), `eligible` (habitat fit), `buildAt`/`budgetFor` (three detail levels with a
 * two-quad stand-in for the cheapest), `ground` (a terrain sample in, a base elevation and sink out) and a whole-meadow
 * `budget` that refuses an over-large list and names the excess.
 *
 * Purity is a contract: neither `fromRecord` nor `buildAt` mutates its input, and every descriptor returned is a fresh
 * object. Nothing here reads the clock, Math.random or the DOM.
 *
 * Experimental only: nothing here is imported by production modules.
 */

export const KINDS = ['cap', 'bracket', 'coral', 'puffball', 'mat'];
export const FUNGAL_VERSION = 'aod-002-wp04-r2';
export const MAX_SLOPE = 0.62;                       // radians; a body on steeper ground is refused, not placed

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------------------------------------------------ random */
function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function rngFrom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a, b, t) => a + (b - a) * t;
const round = (v, d = 6) => Number(v.toFixed(d));
/* Monotone ease with zero slope at both ends; growth extents must never decrease. */
const ease = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/* ---------------------------------------------------------------------------------------------------------- detail */
/* One table per kind rather than one global constant, so each builder's full-detail numbers stay exactly what r1
 * emitted. `buildAt(..., 2)` does not use this table at all: it draws a two-quad stand-in instead. */
const FULL_DETAIL = {
  cap: { seg: 14, rings: 4, gills: 1 },
  bracket: { rings: 4, lobes: 1 },
  coral: { depth: 3, sides: 5 },
  puffball: { seg: 12, rings: 6 },
  mat: { seg: 18, rings: 2, spikes: 9 },
};
const MEDIUM_DETAIL = {
  cap: { seg: 8, rings: 3, gills: 0.65 },
  bracket: { rings: 3, lobes: 0.6 },
  /* Coral keeps its branch order: the branching *is* the coral's silhouette, so medium only coarsens each tube. */
  coral: { depth: 3, sides: 4 },
  puffball: { seg: 8, rings: 4 },
  mat: { seg: 10, rings: 2, spikes: 5 },
};
const LOD_FACTORS = [1, 0.75, 0.02];

function lodFor(lod) {
  const n = Number(lod);
  if (!Number.isFinite(n)) throw new Error(`lod must be a number, got ${lod}`);
  const level = Math.round(n);
  if (level < 0 || level > 2) throw new Error(`lod must be 0, 1 or 2, got ${lod}`);
  return level;
}

function detailFor(kind, lod) {
  return lod >= 1 ? MEDIUM_DETAIL[kind] : FULL_DETAIL[kind];
}

/* ------------------------------------------------------------------------------------------------------------- mesh */
function makeMesh() {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  return {
    positions,
    normals,
    colors,
    indices,
    tri(a, b, c, color) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (!(len > 1e-12)) return;              // degenerate faces are dropped, never emitted with a zero normal
      nx /= len; ny /= len; nz /= len;
      const base = positions.length / 3;
      for (const p of [a, b, c]) {
        positions.push(p[0], p[1], p[2]);
        normals.push(nx, ny, nz);
        colors.push(color[0], color[1], color[2]);
      }
      indices.push(base, base + 1, base + 2);
    },
    quad(a, b, c, d, color) {
      this.tri(a, b, c, color);
      this.tri(a, c, d, color);
    },
    /* Exact extents of what was emitted, so a stand-in derived from them keeps the real silhouette ratio. */
    bounds() {
      let minY = Infinity, maxY = -Infinity, rMax = 0;
      for (let i = 0; i < positions.length; i += 3) {
        const y = positions[i + 1];
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        const r = Math.hypot(positions[i], positions[i + 2]);
        if (r > rMax) rMax = r;
      }
      if (!(maxY >= minY)) return { width: 0.02, height: 0.01, minY: 0, maxY: 0.01, radius: 0.01 };
      return { width: rMax * 2, height: maxY - minY, minY, maxY, radius: rMax };
    },
    result(descriptor) {
      return {
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
        triangles: indices.length / 3,
        descriptor,
      };
    },
  };
}

const rgb = (r, g, b) => [clamp01(r), clamp01(g), clamp01(b)];
const mix = (a, b, t) => rgb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
const shade = (c, k) => rgb(c[0] * k, c[1] * k, c[2] * k);

/* --------------------------------------------------------------------------------------------------------- habitats */
const HABITAT_DEFAULTS = { humidity: 0.5, substrate: 0.5, light: 0.5 };

function habitatOf(spec) {
  const h = (spec && spec.habitat) || {};
  return {
    humidity: clamp01(h.humidity ?? HABITAT_DEFAULTS.humidity),
    substrate: clamp01(h.substrate ?? HABITAT_DEFAULTS.substrate),
    light: clamp01(h.light ?? HABITAT_DEFAULTS.light),
  };
}

/* Spore colour: substrate darkens, light desaturates toward cream, humidity deepens the tint. */
function sporeColour(kind, habitat, rand) {
  const base = {
    cap: rgb(0.72, 0.34, 0.26),
    bracket: rgb(0.55, 0.40, 0.26),
    coral: rgb(0.84, 0.46, 0.44),
    puffball: rgb(0.87, 0.84, 0.72),
    mat: rgb(0.82, 0.80, 0.76),
  }[kind] || rgb(0.7, 0.7, 0.7);
  const damp = mix(base, rgb(base[0] * 0.72, base[1] * 0.78, base[2] * 0.82), habitat.humidity * 0.5);
  const lit = mix(damp, rgb(0.94, 0.92, 0.86), habitat.light * 0.35);
  const dulled = shade(lit, 1 - habitat.substrate * 0.25);
  const j = 0.92 + rand() * 0.12;
  return shade(dulled, j);
}

/* ---------------------------------------------------------------------------------------------------- cap and stem */
function buildCap(spec, t, habitat, rand, detail) {
  const g = ease(t);
  const jitter = 0.85 + rand() * 0.3;          // seed-driven shape variation, drawn once before colour
  const stemH = lerp(0.5, 4.2, g) * (0.85 + habitat.humidity * 0.35) * (0.9 + rand() * 0.2);
  const capR = lerp(0.05, 2.6, g) * (0.8 + habitat.humidity * 0.4) * jitter;
  const capH = lerp(0.02, 1.05, g) * (0.9 + habitat.light * 0.15);
  const stemR = lerp(0.03, 0.22, g) * (0.85 + habitat.substrate * 0.4);
  const capTop = Math.max(capH * 0.55, 0.01);
  const mesh = makeMesh();
  const colour = sporeColour('cap', habitat, rand);
  const stemColour = shade(colour, 0.9);
  const gillColour = mix(colour, rgb(0.93, 0.90, 0.82), 0.55);

  const SEG = detail.seg;
  const yBase = 0;
  const yShoulder = Math.max(stemH - capTop, 0.01);
  for (let i = 0; i < SEG; i++) {
    const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
    const r0 = stemR * 1.15, r1 = stemR;
    /* Wound outward: (a0, a1, b1, b0) produced a normal pointing at the axis (FU-01). */
    mesh.quad(
      [Math.cos(a0) * r0, yBase, Math.sin(a0) * r0],
      [Math.cos(a0) * r1, yShoulder, Math.sin(a0) * r1],
      [Math.cos(a1) * r1, yShoulder, Math.sin(a1) * r1],
      [Math.cos(a1) * r0, yBase, Math.sin(a1) * r0],
      stemColour,
    );
  }

  /* Cap as a lathe: profile radius falls to zero at the apex, so growth only widens it. */
  const RINGS = detail.rings;
  const capBaseY = yShoulder;
  const ringPts = [];
  for (let k = 0; k <= RINGS; k++) {
    const u = k / RINGS;
    ringPts.push({ r: capR * Math.cos(u * Math.PI * 0.5), y: capBaseY + Math.sin(u * Math.PI * 0.5) * capH, v: u });
  }
  for (let k = 0; k < RINGS; k++) {
    const ring0 = ringPts[k], ring1 = ringPts[k + 1];
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
      const c = shade(colour, 0.92 + ring0.v * 0.16);
      const p = (ring, a) => [Math.cos(a) * ring.r, ring.y, Math.sin(a) * ring.r];
      if (ring1.r < 1e-6) {
        mesh.tri(p(ring0, a1), p(ring0, a0), [0, ring1.y, 0], c);
      } else {
        /* Outward-facing cap surface: the lathe ring runs CCW, so the quad order is reversed (FU-01). */
        mesh.quad(p(ring0, a0), p(ring1, a0), p(ring1, a1), p(ring0, a1), c);
      }
    }
  }

  /* Gills: radial blades under the cap. Count is a trait of the mature body; they unfurl with growth. */
  const gillCount = Math.max(4, Math.round(lerp(6, 34, 0.35 + habitat.humidity * 0.5)));
  const gillInner = capR * 0.22;
  const gillOuter = Math.max(capR * 0.94, gillInner + 1e-3);
  const gillDrop = capH * 0.28;
  const gillStart = 0.18;
  if (t > gillStart) {
    const unfurl = ease(clamp01((t - gillStart) / (1 - gillStart)));
    const outer = lerp(gillInner + 1e-3, gillOuter, unfurl);
    const blades = Math.max(4, Math.round(gillCount * detail.gills));
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      const yIn = capBaseY - gillDrop * 0.35;
      const yOut = capBaseY - gillDrop;
      mesh.quad(
        [ca * gillInner, yIn, sa * gillInner],
        [ca * outer, yOut, sa * outer],
        [ca * outer, yOut + gillDrop * 0.5, sa * outer],
        [ca * gillInner, yIn + gillDrop * 0.2, sa * gillInner],
        gillColour,
      );
    }
  }

  return {
    mesh,
    descriptor: {
      kind: 'cap',
      capRadius: capR,
      stemHeight: stemH,
      capHeight: capH,
      stemRadius: stemR,
      gills: { count: gillCount, innerRadius: gillInner, outerRadius: gillOuter, spacing: (TAU * gillInner) / gillCount },
      budget: 200 + 34 * 4,
    },
  };
}

/* --------------------------------------------------------------------------------------------------------- bracket */
function buildBracket(spec, t, habitat, rand, detail) {
  const g = ease(t);
  const reach = lerp(0.08, 2.2, g) * (0.8 + habitat.humidity * 0.4);
  const lobes = Math.max(3, Math.round((9 + habitat.humidity * 6) * detail.lobes));
  const thickness = lerp(0.01, 0.20, g) * (0.8 + habitat.substrate * 0.5);
  const mesh = makeMesh();
  const bandA = sporeColour('bracket', habitat, rand);
  const bandB = mix(bandA, rgb(0.92, 0.86, 0.72), 0.45 + habitat.light * 0.2);

  const rows = [];
  const RINGS = detail.rings;
  for (let k = 0; k <= RINGS; k++) {
    const u = k / RINGS;
    const r = reach * u;
    const y = -0.35 * reach * u * u + Math.sin(u * Math.PI) * reach * 0.12;
    rows.push({ r, y, u });
  }
  const arc = Math.PI * (0.75 + habitat.humidity * 0.45);
  for (let k = 0; k < RINGS; k++) {
    const a = rows[k], b = rows[k + 1];
    for (let i = 0; i < lobes; i++) {
      const t0 = i / lobes, t1 = (i + 1) / lobes;
      const lob = 0.90 + 0.10 * Math.sin(t0 * Math.PI * 3 + rand() * 0.2);
      const ang0 = -arc / 2 + arc * t0, ang1 = -arc / 2 + arc * t1;
      const wob = (u) => 0.86 + 0.14 * Math.sin(u * Math.PI * (2 + habitat.humidity * 2));
      const p = (row, ang, mult) => [Math.cos(ang) * row.r * mult, row.y, Math.sin(ang) * row.r * mult];
      const colour = (k + i) % 2 ? bandA : bandB;
      mesh.quad(
        p(a, ang0, lob * wob(t0)), p(a, ang1, lob * wob(t1)),
        p(b, ang1, lob * wob(t1)), p(b, ang0, lob * wob(t0)),
        colour,
      );
      /* Underside, offset by thickness, wound the other way. */
      const under = (pt) => [pt[0], pt[1] - thickness, pt[2]];
      mesh.quad(
        under(p(b, ang0, lob * wob(t0))), under(p(b, ang1, lob * wob(t1))),
        under(p(a, ang1, lob * wob(t1))), under(p(a, ang0, lob * wob(t0))),
        shade(colour, 0.82),
      );
      if (k === RINGS - 1) {
        const edge0 = p(b, ang0, lob * wob(t0)), edge1 = p(b, ang1, lob * wob(t1));
        mesh.quad(edge0, edge1, under(edge1), under(edge0), shade(colour, 0.9));
      }
    }
  }
  return {
    mesh,
    descriptor: {
      kind: 'bracket',
      extent: reach,
      lobes,
      thickness,
      budget: 480,
    },
  };
}

/* ------------------------------------------------------------------------------------------------------------ coral */
function buildCoral(spec, t, habitat, rand, detail) {
  const g = ease(t);
  const height = lerp(0.1, 2.4, g) * (0.85 + habitat.humidity * 0.3);
  const mesh = makeMesh();
  const colour = sporeColour('coral', habitat, rand);
  const tip = mix(colour, rgb(0.98, 0.88, 0.72), 0.5);
  const sides = detail.sides;
  const maxDepth = detail.depth;
  let branches = 0;

  function basis(dir) {
    const ax = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ux = dir[1] * ax[2] - dir[2] * ax[1];
    let uy = dir[2] * ax[0] - dir[0] * ax[2];
    let uz = dir[0] * ax[1] - dir[1] * ax[0];
    const l = Math.hypot(ux, uy, uz) || 1;
    ux /= l; uy /= l; uz /= l;
    const vx = uy * dir[2] - uz * dir[1];
    const vy = uz * dir[0] - ux * dir[2];
    const vz = ux * dir[1] - uy * dir[0];
    return [[ux, uy, uz], [vx, vy, vz]];
  }

  function tube(from, to, radius, depth) {
    const dir = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    dir[0] /= len; dir[1] /= len; dir[2] /= len;
    const [u, v] = basis(dir);
    const c = depth >= maxDepth ? tip : shade(colour, 0.9 + depth * 0.04);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * TAU, a1 = ((i + 1) / sides) * TAU;
      const ring = (p, a, r) => [
        p[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
        p[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
        p[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
      ];
      /* Outward branch surface (FU-01). A cross product does not change handedness because `basis` picked a different
       * reference axis: u × v is +dir for one choice and -dir for the other, and the expression below measures that
       * sign. The winding is chosen from the measured sign rather than assumed to be one way. */
      const handed = (u[1] * v[2] - u[2] * v[1]) * dir[0] + (u[2] * v[0] - u[0] * v[2]) * dir[1]
        + (u[0] * v[1] - u[1] * v[0]) * dir[2] > 0;
      if (handed) {
        mesh.quad(ring(from, a0, radius), ring(from, a1, radius), ring(to, a1, radius * 0.82), ring(to, a0, radius * 0.82), c);
      } else {
        mesh.quad(ring(from, a0, radius), ring(to, a0, radius * 0.82), ring(to, a1, radius * 0.82), ring(from, a1, radius), c);
      }
    }
    branches++;
  }

  function grow(origin, dir, len, radius, depth) {
    if (depth > maxDepth || len < 0.02) return;
    const end = [origin[0] + dir[0] * len, origin[1] + dir[1] * len, origin[2] + dir[2] * len];
    tube(origin, end, radius, depth);
    if (depth === maxDepth) return;
    const kids = depth === 0 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const spread = 0.5 + habitat.humidity * 0.5;
      const ang = rand() * TAU;
      const tilt = spread * (0.45 + rand() * 0.35);
      const nd = [
        dir[0] + Math.cos(ang) * tilt,
        dir[1] + 0.35 + rand() * 0.2,
        dir[2] + Math.sin(ang) * tilt,
      ];
      const nl = Math.hypot(nd[0], nd[1], nd[2]) || 1;
      grow(end, [nd[0] / nl, nd[1] / nl, nd[2] / nl], len * (0.62 + rand() * 0.12), radius * 0.68, depth + 1);
    }
  }

  if (height > 0.02) grow([0, 0, 0], [0, 1, 0], height * 0.5, lerp(0.02, 0.11, g), 0);
  return {
    mesh,
    descriptor: {
      kind: 'coral',
      extent: height * 0.5 * (1 + 0.62 + 0.38),
      branchOrder: maxDepth,
      branches,
      budget: 900,
    },
  };
}

/* --------------------------------------------------------------------------------------------------------- puffball */
function buildPuffball(spec, t, habitat, rand, detail) {
  const g = ease(t);
  const radius = lerp(0.04, 0.85, g) * (0.85 + habitat.humidity * 0.35);
  const mesh = makeMesh();
  const colour = sporeColour('puffball', habitat, rand);
  const SEG = detail.seg, RINGS = detail.rings;
  for (let k = 0; k < RINGS; k++) {
    const v0 = k / RINGS, v1 = (k + 1) / RINGS;
    const y0 = Math.cos(v0 * Math.PI) * radius, r0 = Math.sin(v0 * Math.PI) * radius;
    const y1 = Math.cos(v1 * Math.PI) * radius, r1 = Math.sin(v1 * Math.PI) * radius;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
      const p = (y, r, a) => [Math.cos(a) * r, y, Math.sin(a) * r];
      const c = shade(colour, 0.86 + v0 * 0.2);
      if (r1 < 1e-6) mesh.tri(p(y0, r0, a0), p(y0, r0, a1), [0, y1, 0], c);
      else mesh.quad(p(y0, r0, a0), p(y0, r0, a1), p(y1, r1, a1), p(y1, r1, a0), c);
    }
  }
  /* Mature bodies open a pore at the apex: a small dark ring, not a hole in the surface. */
  let poreRadius = 0;
  if (t > 0.85) {
    poreRadius = radius * 0.14;
    const y = radius * 1.01;
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
      mesh.tri(
        [0, y, 0],
        [Math.cos(a1) * poreRadius, y, Math.sin(a1) * poreRadius],
        [Math.cos(a0) * poreRadius, y, Math.sin(a0) * poreRadius],
        shade(colour, 0.45),
      );
    }
  }
  return {
    mesh,
    descriptor: {
      kind: 'puffball',
      extent: radius,
      radius,
      poreRadius,
      budget: 320,
    },
  };
}

/* ------------------------------------------------------------------------------------------------------------- mat */
function buildMat(spec, t, habitat, rand, detail) {
  const g = ease(t);
  const radius = lerp(0.1, 1.8, g) * (0.8 + habitat.humidity * 0.4);
  const mesh = makeMesh();
  const colour = sporeColour('mat', habitat, rand);
  const SEG = detail.seg;
  const RINGS = detail.rings;
  const wave = 0.06 * radius;
  for (let k = 0; k < RINGS; k++) {
    const r0 = radius * (k / RINGS), r1 = radius * ((k + 1) / RINGS);
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
      const y = (r, a) => Math.sin(a * 3 + r * 4) * wave * (r / (radius || 1));
      const p = (r, a) => [Math.cos(a) * r, y(r, a), Math.sin(a) * r];
      /* Mat surface faces up: the original ring order already gives an upward normal, so it is preserved. */
      mesh.quad(p(r0, a0), p(r0, a1), p(r1, a1), p(r1, a0), shade(colour, 0.94 + k * 0.04));
    }
  }
  /* Hyphal rim: thin radial spikes lifting off the mat edge. */
  const spikes = Math.max(3, Math.round(detail.spikes));
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * TAU + rand() * 0.05;
    const r0 = radius * 0.9, r1 = radius * (1.06 + rand() * 0.08);
    const base0 = [Math.cos(a - 0.02) * r0, 0, Math.sin(a - 0.02) * r0];
    const base1 = [Math.cos(a + 0.02) * r0, 0, Math.sin(a + 0.02) * r0];
    const tipPt = [Math.cos(a) * r1, radius * 0.05, Math.sin(a) * r1];
    mesh.tri(base0, base1, tipPt, mix(colour, rgb(0.95, 0.93, 0.86), 0.4));
  }
  return {
    mesh,
    descriptor: {
      kind: 'mat',
      extent: radius,
      radius,
      hyphae: spikes,
      budget: 260,
    },
  };
}

const BUILDERS = { cap: buildCap, bracket: buildBracket, coral: buildCoral, puffball: buildPuffball, mat: buildMat };

/* ----------------------------------------------------------------------------------------------------------- entry */
export function describe(spec) {
  /* Defined as the descriptor build() attaches to its own geometry, so the two can never drift apart. */
  return build(spec, 1).descriptor;
}

/** Full-detail build. Signature unchanged from r1: `build(spec, growth)`. */
export function build(spec, growth = 1) {
  return assemble(spec, growth, 0);
}

/**
 * Build any of the three detail levels from a morphology descriptor (or a bare spec).
 * lod 0 is the full body, lod 1 drops segment and branch counts, lod 2 is a two-quad stand-in sized to the mature
 * silhouette. The input is never mutated.
 */
export function buildAt(descriptor, lod = 0) {
  const level = lodFor(lod);
  const spec = specOf(descriptor);
  if (level === 2) return standIn(descriptor, level);
  return assemble(spec, descriptor.growth === undefined ? 1 : descriptor.growth, level);
}

function assemble(spec, growth, lod) {
  const s = normalise(spec);
  const t = clamp01(Number.isFinite(growth) ? growth : 1);
  const habitat = habitatOf(s);
  const detail = detailFor(s.kind, lod);
  const rand = rngFrom(hashSeed(`${s.seed}|${s.kind}`));
  const built = BUILDERS[s.kind](s, t, habitat, rand, detail);
  const descriptor = {
    ...built.descriptor, standIn: built.mesh.bounds(), growth: t, seed: s.seed, habitat, lod, version: FUNGAL_VERSION,
  };
  const out = built.mesh.result(descriptor);
  const cap = budgetFor(descriptor, lod).triangles;
  if (out.triangles > cap) {
    throw new Error(`${s.kind} ${s.seed}: ${out.triangles} triangles exceed lod ${lod} budget ${cap}`);
  }
  return out;
}

function normalise(spec) {
  const kind = KINDS.includes(spec && spec.kind) ? spec.kind : 'cap';
  const seed = String((spec && spec.seed) ?? '0');
  return { kind, seed, habitat: spec && spec.habitat };
}

function specOf(descriptor) {
  if (!descriptor || typeof descriptor !== 'object') throw new Error('buildAt needs a descriptor or spec');
  if (!KINDS.includes(descriptor.kind)) throw new Error(`unknown fungal kind: ${descriptor.kind}`);
  const seed = descriptor.seed ?? descriptor.ownerKey ?? '0';
  return { kind: descriptor.kind, seed: String(seed), habitat: descriptor.habitat };
}

/* ------------------------------------------------------------------------------------------------------ stand-in */
/* A low detail level is a cheap stand-in, not a decimated copy: two crossed quads sized to the mature body. It keeps
 * the silhouette ratio the full body reports, so a distant fungus is still recognisably a tall cap or a flat mat. */
function standIn(descriptor, lod) {
  const stand = descriptor.standIn || { width: 1, height: 1 };
  const w = Math.max(0.02, stand.width);
  const h = Math.max(0.01, stand.height);
  const habitat = habitatOf({ habitat: descriptor.habitat });
  const colour = sporeColour(descriptor.kind, habitat, () => 0.5);
  const mesh = makeMesh();
  const hw = w * 0.5;
  for (const a of [0, Math.PI / 2]) {
    const cy = Math.cos(a), sy = Math.sin(a);
    const p = (x, y) => [x * cy, y, x * sy];
    mesh.quad(p(-hw, 0), p(hw, 0), p(hw, h), p(-hw, h), a ? shade(colour, 0.88) : colour);
  }
  const out = {
    ...descriptor,
    standIn: { width: w, height: h },
    lod,
    detail: 'stand-in',
    allowance: budgetFor(descriptor, lod).triangles,
    version: FUNGAL_VERSION,
  };
  return mesh.result(out);
}

/** Triangle allowance for a descriptor at a level. Derived from the kind's own budget, not a global number. */
export function budgetFor(descriptor, lod = 0) {
  const level = lodFor(lod);
  const full = Number.isFinite(descriptor && descriptor.budget) ? descriptor.budget : 900;
  return {
    lod: level,
    triangles: Math.max(4, Math.ceil(full * LOD_FACTORS[level])),
    basis: `kind budget ${full} x lod factor ${LOD_FACTORS[level]}`,
  };
}

/* -------------------------------------------------------------------------------------------------------- records */
const SIZE_CLASSES = Object.freeze({ small: 0.62, medium: 0.85, large: 1.15 });
const DEFAULT_TOTAL_BUDGET = Object.freeze({ instances: 400, triangles: 60000 });

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * Canonical identity for an organism. Returns null when the record carries no per-organism identifier, which means
 * "provisional, unowned" rather than "first come, first served". World/site/anchor are joined, so two sites reporting
 * the same anchor id produce different keys and neither can claim the other's organism.
 */
export function ownerKey(record) {
  if (!record || typeof record !== 'object') return null;
  if (record.ownerKey) return String(record.ownerKey);
  const world = record.worldId ?? record.planetId ?? record.world ?? null;
  const site = record.siteId ?? record.site ?? null;
  const anchor = record.anchorId ?? record.anchor ?? record.organismId ?? record.id ?? null;
  if (anchor == null && site == null && world == null) return null;
  const part = (v) => (v == null || v === '' ? '-' : String(v));
  return `${part(world)}/${part(site)}/${part(anchor)}`;
}

/** Split records into the ones an owner may place and the duplicates it must refuse, keyed by canonical identity. */
export function dedupe(records) {
  const kept = [];
  const rejected = [];
  const seen = new Map();
  for (const record of records || []) {
    const key = ownerKey(record);
    if (key == null) { kept.push({ record, key: null, provisional: true }); continue; }
    if (seen.has(key)) { rejected.push({ record, key, reason: 'duplicate-ownership' }); continue; }
    seen.set(key, record);
    kept.push({ record, key, provisional: false });
  }
  return { kept, rejected };
}

/**
 * Record in, morphology out. Every trait carries `source: 'record' | 'derived'`, so a renderer or reviewer can see which
 * numbers came from the simulation and which this module invented as a presentation default. The record is not mutated
 * and simulation state is carried through as a fresh copy.
 */
export function fromRecord(record = {}) {
  const r = record && typeof record === 'object' ? record : {};
  const habitatRaw = (r.habitat && typeof r.habitat === 'object') ? r.habitat : {};
  const traits = {};
  function trait(name, value, fromRecord) {
    traits[name] = { value, source: fromRecord ? 'record' : 'derived' };
    return value;
  }

  const kindText = String(r.kind ?? r.morphology ?? r.form ?? '').toLowerCase();
  const key = ownerKey(r);
  const kindFromRecord = KINDS.includes(kindText);
  const derivedKind = KINDS[hashSeed(key || String(r.seed ?? r.id ?? 'fungus')) % KINDS.length];
  const kind = trait('kind', kindFromRecord ? kindText : derivedKind, kindFromRecord);

  const humFromRecord = isNum(r.humidity) || isNum(habitatRaw.humidity);
  const subFromRecord = isNum(r.substrate) || isNum(habitatRaw.substrate);
  const litFromRecord = isNum(r.light) || isNum(habitatRaw.light);
  const humidity = trait('humidity', clamp01(isNum(r.humidity) ? r.humidity : isNum(habitatRaw.humidity) ? habitatRaw.humidity : HABITAT_DEFAULTS.humidity), humFromRecord);
  const substrate = trait('substrate', clamp01(isNum(r.substrate) ? r.substrate : isNum(habitatRaw.substrate) ? habitatRaw.substrate : HABITAT_DEFAULTS.substrate), subFromRecord);
  const light = trait('light', clamp01(isNum(r.light) ? r.light : isNum(habitatRaw.light) ? habitatRaw.light : HABITAT_DEFAULTS.light), litFromRecord);

  const sizeText = String(r.sizeClass ?? r.size ?? '').toLowerCase();
  const sizeFromRecord = Object.prototype.hasOwnProperty.call(SIZE_CLASSES, sizeText);
  const sizeClass = trait('sizeClass', sizeFromRecord ? sizeText : 'medium', sizeFromRecord);

  const growthFromRecord = isNum(r.growth) || isNum(r.maturity);
  const growth = trait('growth', clamp01(isNum(r.growth) ? r.growth : isNum(r.maturity) ? r.maturity : 0.85), growthFromRecord);

  const seed = key || String(r.seed ?? 'fungus');
  const scale = SIZE_CLASSES[sizeClass];
  const recordSources = Object.keys(traits).filter((k) => traits[k].source === 'record');

  return {
    version: FUNGAL_VERSION,
    kind,
    seed,
    ownerKey: key,
    habitat: { humidity, substrate, light },
    sizeClass,
    growth,
    scale,
    traits,
    provenance: recordSources.length ? (recordSources.length === 6 ? 'record' : 'record+derived') : 'derived',
    recordSources,
    /* Simulation state is copied, never aliased: mutating the returned descriptor must not reach the simulation. */
    state: r.state === undefined ? null : (Array.isArray(r.state) ? r.state.slice() : { ...r.state }),
  };
}

/** Does an available record fit the habitat measured where it would be placed? Deterministic, no randomness. */
export function eligible(record, habitat = {}) {
  const species = fromRecord(record);
  const site = {
    humidity: clamp01(isNum(habitat.humidity) ? habitat.humidity : species.habitat.humidity),
    substrate: clamp01(isNum(habitat.substrate) ? habitat.substrate : species.habitat.substrate),
    light: clamp01(isNum(habitat.light) ? habitat.light : species.habitat.light),
  };
  if (record && (record.water || record.submerged)) return { eligible: false, reason: 'submerged', fit: 0, ownerKey: species.ownerKey };
  if (record && isNum(record.slope) && record.slope > MAX_SLOPE) {
    return { eligible: false, reason: 'too-steep', fit: 0, ownerKey: species.ownerKey };
  }
  const dh = Math.abs(site.humidity - species.habitat.humidity);
  const ds = Math.abs(site.substrate - species.habitat.substrate);
  const dl = Math.abs(site.light - species.habitat.light);
  const fit = round(clamp01(1 - (dh * 0.6 + ds * 0.3 + dl * 0.1)), 6);
  return {
    eligible: fit >= 0.55,
    reason: fit >= 0.55 ? 'habitat-fit' : 'habitat-mismatch',
    fit,
    ownerKey: species.ownerKey,
    measured: site,
  };
}

/* ------------------------------------------------------------------------------------------------------- grounding */
/* How far a body is set into the ground, as a fraction of its own footprint. Brackets sit on a surface rather than in
 * it, so they sink by nothing and are flagged as attached, not planted. */
const SINK_FRACTION = Object.freeze({ cap: 0.02, bracket: 0, coral: 0.015, puffball: 0.05, mat: 0.01 });

/**
 * Terrain sample in ({height, slope, water, gradient?}), footing out. Refusals are values, not throws: a body on water
 * or on ground steeper than MAX_SLOPE comes back `valid:false` with a reason. Every number returned is finite.
 */
export function ground(descriptor, sample = {}) {
  const kind = descriptor && KINDS.includes(descriptor.kind) ? descriptor.kind : null;
  if (!kind) throw new Error('ground needs a fungal descriptor with a known kind');
  const height = isNum(sample.height) ? sample.height : 0;
  const slope = isNum(sample.slope) ? Math.abs(sample.slope) : 0;
  const stand = descriptor.standIn || { width: 1, height: 1 };
  const footprint = Math.max(0.02, stand.width * 0.5);

  if (sample.water) {
    return { valid: false, reason: 'submerged', kind, base: height, sink: 0, tilt: [0, 0], upright: true, footprint };
  }
  if (slope > MAX_SLOPE) {
    return { valid: false, reason: 'too-steep', kind, base: height, sink: 0, tilt: [0, 0], upright: true, footprint };
  }

  const sink = round(footprint * SINK_FRACTION[kind], 6);
  /* Mats follow the slope; upright bodies stay upright and only report the lean they refuse. */
  const upright = kind !== 'mat';
  const g = Array.isArray(sample.gradient) && sample.gradient.length >= 2 ? sample.gradient : null;
  const lean = upright ? 0 : Math.min(0.35, slope * 0.5);
  const tilt = g && lean > 0 ? [round(lean * g[0], 6), round(lean * g[1], 6)] : [0, 0];

  return {
    valid: true,
    reason: sink > 0 ? 'planted' : 'attached',
    kind,
    base: round(height - sink, 6),
    sink,
    tilt,
    upright,
    footprint: round(footprint, 6),
  };
}

/* -------------------------------------------------------------------------------------------------- meadow budget */
/**
 * Independent fungal presentation budget. Accepts built bodies or descriptors (anything with a numeric `triangles`).
 * Refuses an over-large list with an error that names the excess in instances and triangles.
 */
export function budget(entries, limits = DEFAULT_TOTAL_BUDGET) {
  const list = Array.isArray(entries) ? entries : [];
  let triangles = 0;
  for (const entry of list) {
    if (entry && isNum(entry.triangles)) triangles += entry.triangles;
  }
  const instances = list.length;
  const over = [];
  if (instances > limits.instances) over.push(`${instances - limits.instances} instances`);
  if (triangles > limits.triangles) over.push(`${triangles - limits.triangles} triangles`);
  const result = { instances, triangles, limits: { ...limits }, ok: over.length === 0 };
  if (over.length) {
    const err = new Error(`fungal presentation budget exceeded by ${over.join(' and ')}`);
    err.budget = result;
    throw err;
  }
  return result;
}

/* ----------------------------------------------------------------------------------------------------- silhouette */
/**
 * Silhouette metrics measured from the emitted geometry (or, for a stand-in descriptor, from its declared extents).
 * `profile` is the widest radius in each of five equal height bands, normalised by the widest radius overall, so a
 * mushroom (narrow stem, wide cap) and a puffball (widest at mid height) cannot share a silhouette.
 */
export function silhouette(source) {
  const positions = source && source.positions ? source.positions : null;
  if (!positions || positions.length < 9) {
    const stand = (source && source.standIn) || { width: 1, height: 1 };
    const width = Math.max(0, stand.width);
    const height = Math.max(0, stand.height);
    return {
      height, width, aspect: round(height / (width || 1), 6),
      profile: [0.5, 0.5, 0.5, 0.5, 0.5], source: 'descriptor',
    };
  }
  let minY = Infinity, maxY = -Infinity, rMax = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const y = positions[i + 1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    const r = Math.hypot(positions[i], positions[i + 2]);
    if (r > rMax) rMax = r;
  }
  const height = maxY - minY;
  const bands = [0, 0, 0, 0, 0];
  const span = height > 1e-9 ? height : 1;
  for (let i = 0; i < positions.length; i += 3) {
    const f = clamp01((positions[i + 1] - minY) / span);
    const b = Math.min(4, Math.floor(f * 5));
    const r = Math.hypot(positions[i], positions[i + 2]);
    if (r > bands[b]) bands[b] = r;
  }
  return {
    height: round(height, 6),
    width: round(rMax * 2, 6),
    aspect: round(height / ((rMax * 2) || 1), 6),
    profile: bands.map((r) => round(rMax > 0 ? r / rMax : 0, 4)),
    source: 'geometry',
  };
}

/** Relative distance between two silhouettes: aspect difference plus mean profile difference, 0 identical. */
export function profileDistance(a, b) {
  const aspect = Math.abs(a.aspect - b.aspect) / (Math.max(a.aspect, b.aspect) || 1);
  let profile = 0;
  const n = Math.min(a.profile.length, b.profile.length);
  for (let i = 0; i < n; i++) profile += Math.abs(a.profile[i] - b.profile[i]);
  return round(aspect + profile / (n || 1), 6);
}

/** A reference broadleaf silhouette: narrow trunk, wide crown. Used to prove fungi do not read as plants. */
export const PLANT_PROFILE = Object.freeze({ aspect: 3.4, profile: [0.12, 0.07, 0.16, 0.52, 0.78] });

export default {
  KINDS, FUNGAL_VERSION, MAX_SLOPE, PLANT_PROFILE,
  build, buildAt, describe, budgetFor, silhouette, profileDistance,
  fromRecord, ownerKey, dedupe, eligible, ground, budget,
};
