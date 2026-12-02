/* spike2/procedural/fungi.js — AOD-002 WP-04, procedural fungal morphology.
 *
 * Pure, deterministic geometry: no imports, no three.js, no DOM. Every builder returns mesh-ready typed arrays
 * (positions / normals / colors / indices) plus a morphology descriptor, so the same module runs under Node for tests
 * and inside the experimental renderer for drawing.
 *
 * Growth is a parameter, not a separate species: `build(spec, t)` returns a valid partial fruiting body for any
 * t in [0, 1]. Every extent is monotone non-decreasing in t, and triangle count never exceeds the descriptor's budget.
 *
 * Experimental only: nothing here is imported by production modules.
 */

export const KINDS = ['cap', 'bracket', 'coral', 'puffball', 'mat'];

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
/* Monotone ease with zero slope at both ends; growth extents must never decrease. */
const ease = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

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
  const h = spec.habitat || {};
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
function buildCap(spec, t, habitat, rand) {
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

  const SEG = 14;
  const yBase = 0;
  const yShoulder = Math.max(stemH - capTop, 0.01);
  for (let i = 0; i < SEG; i++) {
    const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
    const r0 = stemR * 1.15, r1 = stemR;
    mesh.quad(
      [Math.cos(a0) * r0, yBase, Math.sin(a0) * r0],
      [Math.cos(a1) * r0, yBase, Math.sin(a1) * r0],
      [Math.cos(a1) * r1, yShoulder, Math.sin(a1) * r1],
      [Math.cos(a0) * r1, yShoulder, Math.sin(a0) * r1],
      stemColour,
    );
  }

  /* Cap as a lathe: profile radius falls to zero at the apex, so growth only widens it. */
  const RINGS = 4;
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
        mesh.tri(p(ring0, a0), p(ring0, a1), [0, ring1.y, 0], c);
      } else {
        mesh.quad(p(ring0, a0), p(ring0, a1), p(ring1, a1), p(ring1, a0), c);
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
    for (let i = 0; i < gillCount; i++) {
      const a = (i / gillCount) * TAU;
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
function buildBracket(spec, t, habitat, rand) {
  const g = ease(t);
  const reach = lerp(0.08, 2.2, g) * (0.8 + habitat.humidity * 0.4);
  const lobes = Math.max(4, Math.round(9 + habitat.humidity * 6));
  const thickness = lerp(0.01, 0.20, g) * (0.8 + habitat.substrate * 0.5);
  const mesh = makeMesh();
  const bandA = sporeColour('bracket', habitat, rand);
  const bandB = mix(bandA, rgb(0.92, 0.86, 0.72), 0.45 + habitat.light * 0.2);

  const rows = [];
  const RINGS = 4;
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
      const outer0 = a.r * lob * wob(t0), outer1 = a.r * lob * wob(t1);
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
      void outer0; void outer1;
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
function buildCoral(spec, t, habitat, rand) {
  const g = ease(t);
  const height = lerp(0.1, 2.4, g) * (0.85 + habitat.humidity * 0.3);
  const mesh = makeMesh();
  const colour = sporeColour('coral', habitat, rand);
  const tip = mix(colour, rgb(0.98, 0.88, 0.72), 0.5);
  const sides = 5;
  const maxDepth = 3;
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
      mesh.quad(ring(from, a0, radius), ring(from, a1, radius), ring(to, a1, radius * 0.82), ring(to, a0, radius * 0.82), c);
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
function buildPuffball(spec, t, habitat, rand) {
  const g = ease(t);
  const radius = lerp(0.04, 0.85, g) * (0.85 + habitat.humidity * 0.35);
  const mesh = makeMesh();
  const colour = sporeColour('puffball', habitat, rand);
  const SEG = 12, RINGS = 6;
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
function buildMat(spec, t, habitat, rand) {
  const g = ease(t);
  const radius = lerp(0.1, 1.8, g) * (0.8 + habitat.humidity * 0.4);
  const mesh = makeMesh();
  const colour = sporeColour('mat', habitat, rand);
  const SEG = 18;
  const RINGS = 2;
  const wave = 0.06 * radius;
  for (let k = 0; k < RINGS; k++) {
    const r0 = radius * (k / RINGS), r1 = radius * ((k + 1) / RINGS);
    for (let i = 0; i < SEG; i++) {
      const a0 = (i / SEG) * TAU, a1 = ((i + 1) / SEG) * TAU;
      const y = (r, a) => Math.sin(a * 3 + r * 4) * wave * (r / (radius || 1));
      const p = (r, a) => [Math.cos(a) * r, y(r, a), Math.sin(a) * r];
      mesh.quad(p(r0, a0), p(r0, a1), p(r1, a1), p(r1, a0), shade(colour, 0.94 + k * 0.04));
    }
  }
  /* Hyphal rim: thin radial spikes lifting off the mat edge. */
  const spikes = 9;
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
  const s = normalise(spec);
  const habitat = habitatOf(s);
  return BUILDERS[s.kind](s, 1, habitat, rngFrom(hashSeed(`${s.seed}|${s.kind}|describe`))).descriptor;
}

export function build(spec, growth = 1) {
  const s = normalise(spec);
  const t = clamp01(Number.isFinite(growth) ? growth : 1);
  const habitat = habitatOf(s);
  const rand = rngFrom(hashSeed(`${s.seed}|${s.kind}`));
  const built = BUILDERS[s.kind](s, t, habitat, rand);
  const descriptor = { ...built.descriptor, growth: t, seed: s.seed };
  const out = built.mesh.result(descriptor);
  if (out.triangles > descriptor.budget) {
    throw new Error(`${s.kind} ${s.seed}: ${out.triangles} triangles exceed budget ${descriptor.budget}`);
  }
  return out;
}

function normalise(spec) {
  const kind = KINDS.includes(spec && spec.kind) ? spec.kind : 'cap';
  const seed = String((spec && spec.seed) ?? '0');
  return { kind, seed, habitat: spec && spec.habitat };
}
