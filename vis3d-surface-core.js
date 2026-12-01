/* vis3d-surface-core.js — VISUAL-002 M1: the pure maths and data behind the 3D surface.
 *
 * Contract — Owns: the tile window, the biome profiles, deterministic placement, the model descriptors, the
 * agent->pose mapping and the tier budgets. Reads: a planet's recorded arrays and the species records already in the
 * save. Writes: nothing. No DOM, no Three.js, no simulation steps, no RNG from the planet. Node-testable
 * (tests/t_vis3d_surface.js) so terrain, placement, fidelity and budgets are checked without a browser.
 *
 * The window is a compressed, stylised view of planetary geography: SIZE is a scene measurement, not a distance in
 * the simulation. The planet grid stays 144x72; nothing here claims finer terrain than the cells record.
 */
(function (root) {
  'use strict';

  const SIZE = 44;               // scene units across the window (stylised, never reported as metres)
  const WINDOW_CELLS = 9;        // 9x9 planet cells around the focus tile
  const TERRAIN_H = 4.2;         // scene units for the full recorded relief
  const PATCH_W = 600, PATCH_H = 300;
  const CROP = 0.8;              // the central 80 % of the patch is on screen; edge wraps stay hidden
  const CROP_HALF = CROP * SIZE / 2;
  const FLAT_R = 10;             // the playable centre is gently flattened inside this radius

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapI = (i, W) => ((i % W) + W) % W;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = c => [clamp(c[0] | 0, 0, 255), clamp(c[1] | 0, 0, 255), clamp(c[2] | 0, 0, 255)];

  /** The ground colours ground.js already uses, kept as data so every biome has a profile. */
  const GROUND = {
    0: [24, 70, 120], 1: [40, 100, 150], 2: [226, 236, 242], 3: [240, 244, 247],
    4: [138, 140, 112], 5: [70, 96, 62], 6: [176, 164, 138], 7: [170, 168, 96],
    8: [84, 130, 64], 9: [52, 104, 70], 10: [222, 196, 140], 11: [184, 168, 84],
    12: [70, 138, 56], 13: [40, 104, 48], 14: [120, 84, 70], 15: [156, 140, 120]
  };
  const NAMES = ['Deep ocean', 'Shallow sea', 'Sea ice', 'Ice sheet', 'Tundra', 'Taiga', 'Cold desert', 'Steppe',
    'Temperate forest', 'Temperate rainforest', 'Hot desert', 'Savanna', 'Tropical forest', 'Rainforest',
    'Scorched rock', 'Barren ground'];

  function biomeProfile(id, biomes) {
    const b = (biomes && biomes[id]) || null, c = (b && b.color) || GROUND[id] || [120, 120, 120];
    const g = GROUND[id] || c, water = id <= 1 || id === 2, cold = id === 2 || id === 3 || id === 4 || id === 5 || id === 6;
    const skyTop = cold ? mix([90, 118, 158], c, 0.16) : mix([64, 116, 172], c, 0.12);
    const skyLow = cold ? mix([196, 208, 218], c, 0.18) : mix([206, 218, 205], c, 0.22);
    return {
      id, name: (b && b.name) || NAMES[id] || 'Ground', water, cold,
      ground: rgb(g),
      groundLight: rgb(mix(g, [255, 255, 245], 0.16)),
      groundDark: rgb(mix(g, [18, 22, 20], 0.3)),
      rock: rgb(mix(g, [116, 108, 98], 0.62)),
      sand: rgb(mix(g, [214, 198, 152], 0.68)),
      sea: id === 0 ? [22, 64, 104] : [42, 108, 148],
      seaLight: id === 0 ? [36, 94, 140] : [72, 148, 176],
      skyTop: rgb(skyTop), skyLow: rgb(skyLow),
      fog: rgb(mix(skyLow, g, 0.28)),
      /* VISUAL-004 M3: atmospheric depth is a property of the place, not one constant for every world. Cold and wet ground
       * holds haze; hot desert air does not. The renderer reads this instead of a fixed fog density. */
      fogDensity: water ? 0.009 : cold ? 0.0125 : id === 10 || id === 11 ? 0.0065 : id === 12 || id === 13 ? 0.011 : 0.0095,
      /* Ground that holds water reads darker and greener; dry ground keeps its own colour. */
      moisture: clamp(water ? 1 : id === 10 || id === 11 || id === 14 ? 0.12 : id === 12 || id === 13 ? 0.9 : 0.45, 0, 1),
      foliage: rgb(c), trunk: [96, 72, 50], cap: rgb(mix(c, [190, 140, 120], 0.35)),
      density: water ? 0 : clamp(0.45 + (id >= 8 && id !== 10 && id !== 14 && id !== 15 ? 0.45 : 0.1), 0, 1),
      snow: cold ? 0.55 : 0
    };
  }

  /** Deterministic 0..1 from integers: the only randomness the surface uses. */
  function hash(seed, n) {
    let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n | 0, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
  const hash2 = (seed, a, b) => hash(Math.imul(seed | 0, 73856093) ^ Math.imul(a | 0, 19349663), b);

  function elevAt(P, i, j) {
    const W = P.W, H = P.H;
    return P.elev[clamp(j, 0, H - 1) * W + wrapI(i, W)];
  }
  /** Bilinear height in metres at fractional cell coordinates. Longitude wraps; latitude clamps. */
  function heightAtCell(P, i, j) {
    const i0 = Math.floor(i), j0 = Math.floor(j), ti = i - i0, tj = j - j0;
    const a = elevAt(P, i0, j0), b = elevAt(P, i0 + 1, j0), c = elevAt(P, i0, j0 + 1), d = elevAt(P, i0 + 1, j0 + 1);
    return lerp(lerp(a, b, ti), lerp(c, d, ti), tj);
  }
  function worldY(metres) { return clamp(metres, -2500, 5000) / 5000 * TERRAIN_H; }

  /**
   * A tile window: a square of (cells+1)^2 vertices sampled from the recorded grid, with the scene's vertical scale.
   * The playable centre is flattened in heightAtWorld, not in the stored heights, so the hills still read.
   */
  function terrainWindow(P, k, cells) {
    const n = (cells || WINDOW_CELLS) + 1, W = P.W, H = P.H;
    const ki = k % W, kj = (k / W) | 0, half = (n - 1) / 2;
    const heights = new Float32Array(n * n), metres = new Float32Array(n * n);
    let min = Infinity, max = -Infinity;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const m = heightAtCell(P, ki + c - half, kj + r - half);
      metres[r * n + c] = m;
      const y = worldY(m);
      heights[r * n + c] = y;
      if (y < min) min = y; if (y > max) max = y;
    }
    const centre = worldY(heightAtCell(P, ki + 0.5, kj + 0.5));
    return { n, cells: n - 1, size: SIZE, cell: SIZE / (n - 1), heights, metres, min, max, centre, ki, kj, k, seaLevel: 0 };
  }

  function gridAt(win, x, z) {
    const f = (x + win.size / 2) / win.cell, g = (z + win.size / 2) / win.cell;
    return { c: clamp(f, 0, win.n - 1.0001), r: clamp(g, 0, win.n - 1.0001) };
  }
  /** Interpolated scene height; the playable centre eases toward the focus tile's own height. */
  function heightAtWorld(win, x, z) {
    const q = gridAt(win, x, z), c0 = Math.floor(q.c), r0 = Math.floor(q.r), tc = q.c - c0, tr = q.r - r0;
    const a = win.heights[r0 * win.n + c0], b = win.heights[r0 * win.n + c0 + 1];
    const c = win.heights[(r0 + 1) * win.n + c0], d = win.heights[(r0 + 1) * win.n + c0 + 1];
    const raw = lerp(lerp(a, b, tc), lerp(c, d, tc), tr);
    const f = smooth(FLAT_R, FLAT_R + 7, Math.hypot(x, z));
    return lerp(win.centre, raw, f * 0.75 + 0.25);
  }

  /** The patch's central crop mapped onto the window. Edge wraps land outside this rectangle and are hidden. */
  function patchToWorld(px, py) {
    const span = CROP * PATCH_W;
    return { x: (px - PATCH_W / 2) / span * (2 * CROP_HALF), z: (py - PATCH_H / 2) / span * (2 * CROP_HALF) };
  }
  function patchVisible(px, py) {
    const m = (1 - CROP) / 2;
    return px >= PATCH_W * m && px <= PATCH_W * (1 - m) && py >= PATCH_H * m && py <= PATCH_H * (1 - m);
  }
  const wrapDelta = (d, span) => d - span * Math.round(d / span);

  // ---- structural vs dynamic keys (safeguard D) -------------------------------------------------------------
  /** Geometry only: the tile, the tier and the *forms* of the lineages present. Cover and weather are excluded. */
  function formOf(sp) {
    if (!sp) return null;
    if (sp.animal) { const L = sp.L || {}; return ['a', sp.id, L.limbs, L.ends, L.tail, L.reach, L.eyes, L.skin, L.size, sp.diet]; }
    if (sp.fungus) { const L = sp.L || {}; return ['f', sp.id, L.roots, L.stalk, L.cap, L.digest, sp.mode]; }
    const L = sp.L || {};
    return ['p', sp.id, L.stem, L.branches, L.leaves, L.repro, sp.leafType];
  }
  function presentSpecies(P, k) {
    const at = sp => sp && sp.cover && sp.cover[k] > 0.02;
    return {
      plants: (P.species || []).filter(at),
      fungi: (P.fungi || []).filter(at),
      animals: (P.animals || []).filter(at)
    };
  }
  function surfaceStructureKey(P, k, tier) {
    const s = presentSpecies(P, k);
    return JSON.stringify([k | 0, tier, P.biome[k], s.plants.map(formOf), s.fungi.map(formOf), s.animals.map(formOf)]);
  }
  /** Quantised relief for the whole sampled window; the terrain mesh uses every one of these samples. */
  function reliefWindow(P, k) {
    const q = v => Math.round((v || 0) * 1000) / 1000;
    const n = WINDOW_CELLS + 1, ki = k % P.W, kj = (k / P.W) | 0, half = (n - 1) / 2, out = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) out.push(q(heightAtCell(P, ki + c - half, kj + r - half)));
    return out;
  }
  /** The same signature from an already-built window, so the scene can tell whether its terrain must be rebuilt. */
  function reliefKey(win) {
    const q = v => Math.round((v || 0) * 1000) / 1000, out = [win.n];
    for (let i = 0; i < win.metres.length; i++) out.push(q(win.metres[i]));
    return out.join(',');
  }
  /** Appearance that may change without a species-set change: relief (all neighbouring samples), cover, biome, productivity. */
  function surfaceEcologyKey(P, k) {
    const q = v => Math.round((v || 0) * 1000) / 1000;
    const s = presentSpecies(P, k);
    return JSON.stringify([reliefWindow(P, k), P.biome[k], q(P.plantTot ? P.plantTot[k] : 0), q(P.Tmean ? P.Tmean[k] : 0),
      s.plants.map(sp => q(sp.cover[k])), s.fungi.map(sp => q(sp.cover[k]))]);
  }

  // ---- placement: every instance is recorded cover, never invented life --------------------------------------
  function pickWeighted(list, k, r) {
    let total = 0; for (const s of list) total += Math.max(0, (s.cover && s.cover[k]) || 0);
    if (!(total > 0)) return null;
    let x = r * total;
    for (const s of list) { x -= Math.max(0, (s.cover && s.cover[k]) || 0); if (x <= 0) return s; }
    return list[list.length - 1];
  }
  function scatter(seed, n, radius, rfn) {
    const a = rfn() * Math.PI * 2, r = Math.sqrt(rfn()) * radius;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, rot: rfn() * Math.PI * 2 };
  }
  function placeVegetation(P, k, tier) {
    const prof = tierProfile(tier), s = presentSpecies(P, k);
    if (!s.plants.length) return [];
    const rich = clamp(s.plants.reduce((a, sp) => a + sp.cover[k], 0) * 2.2, 0, 1);
    const count = Math.round(prof.plants * (0.35 + 0.65 * rich) * (0.55 + 0.45 * prof.leaf));
    const out = [];
    for (let i = 0; i < count; i++) {
      const r = hash2((P.p && P.p.seed) | 0, k, i * 3 + 1);
      const sp = pickWeighted(s.plants, k, r);
      if (!sp) break;
      const q = scatter((P.p && P.p.seed) | 0, i, SIZE * 0.46, () => hash2((P.p && P.p.seed) | 0, k * 31 + i, 7));
      const h = heightAtCell(P, (k % P.W) + q.x / SIZE * WINDOW_CELLS, ((k / P.W) | 0) + q.z / SIZE * WINDOW_CELLS);
      if (h <= 0.5) continue; // no plant in the sea
      out.push({ sp, x: q.x, z: q.z, rot: q.rot, scale: 0.72 + 0.55 * hash2((P.p && P.p.seed) | 0, i, k + 5), phase: hash2((P.p && P.p.seed) | 0, i, k + 9) * Math.PI * 2, h });
    }
    return out;
  }
  function placeFungi(P, k, tier) {
    const prof = tierProfile(tier), s = presentSpecies(P, k);
    if (!s.fungi.length) return [];
    const count = Math.round(prof.fungi * clamp(s.fungi.reduce((a, sp) => a + sp.cover[k], 0) * 2.4, 0, 1));
    const out = [];
    for (let i = 0; i < count; i++) {
      const sp = pickWeighted(s.fungi, k, hash2((P.p && P.p.seed) | 0, k, i * 5 + 2));
      if (!sp) break;
      const q = scatter((P.p && P.p.seed) | 0, i + 17, SIZE * 0.42, () => hash2((P.p && P.p.seed) | 0, k * 17 + i, 3));
      const h = heightAtCell(P, (k % P.W) + q.x / SIZE * WINDOW_CELLS, ((k / P.W) | 0) + q.z / SIZE * WINDOW_CELLS);
      if (h <= 0.3) continue;
      out.push({ sp, x: q.x, z: q.z, rot: q.rot, scale: 0.7 + 0.6 * hash2((P.p && P.p.seed) | 0, i, k + 11), phase: hash2((P.p && P.p.seed) | 0, i, k + 13) * Math.PI * 2, h });
    }
    return out;
  }

  // ---- model descriptors: traits in, parts out ---------------------------------------------------------------
  const leafShape = type => ({ broad: 'leafBroad', needle: 'leafNeedle', blade: 'leafBlade', succulent: 'leafSucculent', drip: 'leafDrip', deciduous: 'leafBroad' }[type] || 'leafBroad');
  function part(shape, pos, scale, color, rot) { return { shape, pos, scale, color, rot: rot || [0, 0, 0] }; }

  function plantDescriptor(sp) {
    const L = sp.L || { stem: 0, branches: 0, leaves: 0, repro: 0 }, h = clamp((sp.g && sp.g.h) || 0.35, 0.03, 0.95);
    const size = 0.55 + 2.9 * h, stem = L.stem | 0, branches = L.branches | 0, leaves = L.leaves | 0, repro = L.repro | 0;
    const type = stem <= 0 ? (leaves > 0 ? 'rosette' : 'mat') : stem === 1 ? 'herb' : stem === 2 ? 'shrub' : 'tree';
    const col = rgb(sp.color || [80, 140, 70]), leafCol = rgb(mix(col, [236, 230, 150], 0.18));
    const dark = rgb(mix(col, [30, 40, 26], 0.35));
    const parts = [];
    if (type === 'mat') {
      parts.push(part('disc', [0, 0.05, 0], [size * 0.5, 0.06, size * 0.5], col));
      for (let i = 0; i < 3; i++) parts.push(part('blade', [Math.cos(i * 2.1) * size * 0.18, size * 0.16, Math.sin(i * 2.1) * size * 0.18], [size * 0.09, size * 0.3, size * 0.09], leafCol, [0, i, 0]));
    } else if (type === 'rosette') {
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; parts.push(part('blade', [Math.cos(a) * size * 0.1, size * 0.2, Math.sin(a) * size * 0.1], [size * 0.1, size * 0.38, size * 0.1], leafCol, [0.5, a, 0])); }
      parts.push(part('sphere', [0, size * 0.12, 0], [size * 0.18, size * 0.12, size * 0.18], dark));
    } else {
      const trunkH = type === 'herb' ? size * 0.55 : type === 'shrub' ? size * 0.5 : size * 0.78;
      const trunkR = type === 'tree' ? size * 0.075 : size * 0.06;
      /* VISUAL-004 M3: a species-specific lean and taper, so a stand of one species is not a rank of identical posts.
       * Deterministic from the lineage id: the same plant looks the same on every visit. */
      const lean = ((sp.id | 0) % 3 - 1) * 0.07, taper = 0.82 + 0.06 * ((sp.id | 0) % 4);
      parts.push(part('cyl', [lean * trunkH * 0.25, trunkH / 2, 0], [trunkR * taper, trunkH, trunkR * taper], [96, 72, 50], [0, 0, -lean]));
      const limbs = [];
      if (type !== 'herb') {
        const nb = type === 'tree' ? Math.max(2, branches) : Math.max(1, Math.min(2, branches));
        for (let i = 0; i < nb; i++) {
          const a = i / nb * Math.PI * 2 + 0.4, len = size * (0.22 + 0.05 * i), yy = trunkH * (0.62 + 0.1 * (i % 3));
          const bx = Math.cos(a) * len * 0.45, bz = Math.sin(a) * len * 0.45;
          parts.push(part('cyl', [bx, yy + len * 0.35, bz], [trunkR * 0.55, len, trunkR * 0.55], [88, 66, 48], [0.7, -a, 0]));
          limbs.push({ a, len, yy, bx, bz });
        }
        /* A branching crown: each primary limb carries secondaries when the lineage records more than one branch. Until
         * now every tree was a trunk with spokes; this is what makes a canopy read as a canopy. */
        if (type === 'tree' && branches >= 2) {
          for (const b of limbs) {
            const len2 = b.len * (0.55 + 0.06 * ((sp.id | 0) % 3));
            for (const side of [-1, 1]) {
              const a2 = b.a + side * 0.42;
              parts.push(part('cyl', [b.bx + Math.cos(a2) * len2 * 0.4, b.yy + b.len * 0.62 + len2 * 0.3, b.bz + Math.sin(a2) * len2 * 0.4],
                [trunkR * 0.34, len2, trunkR * 0.34], [82, 62, 45], [0.8, -a2, 0]));
            }
          }
        }
      }
      if (type === 'shrub') { // low growth around the stem, so a shrub has a skirt rather than a single leaf
        for (let i = 0; i < 2; i++) {
          const a = i * 2.4 + (sp.id | 0) % 5;
          parts.push(part('blade', [Math.cos(a) * size * 0.16, size * 0.12, Math.sin(a) * size * 0.16], [size * 0.07, size * 0.24, size * 0.07], leafCol, [0.25, a, 0]));
        }
      }
      const clusters = leaves === 0 ? 0 : type === 'herb' ? 1 : type === 'tree' ? 2 + Math.min(3, branches) : 2;
      for (let i = 0; i < clusters; i++) {
        const a = i / Math.max(1, clusters) * Math.PI * 2 + 0.3, rr = type === 'herb' ? 0 : size * (0.2 + 0.04 * i);
        const yy = type === 'herb' ? trunkH * 0.9 : trunkH * (0.78 + 0.07 * (i % 3));
        const sc = size * (0.2 + 0.03 * (i % 2));
        parts.push(part(leafShape(sp.leafType), [Math.cos(a) * rr, yy + sc * 0.35, Math.sin(a) * rr], [sc, sc * 0.72, sc], leafCol, [0, a, 0]));
      }
      /* A second, smaller canopy layer over the first when the lineage records dense foliage. */
      if (type === 'tree' && leaves >= 2) {
        for (let i = 0; i < 2; i++) {
          const a = i * 3.1 + 0.9, sc = size * 0.15;
          parts.push(part(leafShape(sp.leafType), [Math.cos(a) * size * 0.1, trunkH + size * (0.12 + 0.05 * i), Math.sin(a) * size * 0.1], [sc, sc * 0.7, sc], leafCol, [0, a, 0]));
        }
      }
      if (repro >= 2 && type !== 'herb') parts.push(part('berry', [0, trunkH + size * 0.16, 0], [size * 0.1, size * 0.08, size * 0.1], [232, 180, 190]));
      if (repro >= 3) for (let i = 0; i < 3; i++) parts.push(part('berry', [Math.cos(i * 2.1) * size * 0.22, trunkH * 0.72, Math.sin(i * 2.1) * size * 0.22], [size * 0.06, size * 0.06, size * 0.06], [210, 96, 70]));
    }
    return { kingdom: 'plant', type, size, parts, color: col, leafColor: leafCol, name: sp.name || 'plant', id: sp.id };
  }

  function fungusDescriptor(sp) {
    const L = sp.L || { roots: 0, stalk: 0, cap: 0, digest: 0 }, col = rgb(sp.color || [150, 120, 110]);
    const stalk = L.stalk | 0, cap = L.cap | 0, roots = L.roots | 0;
    const type = cap <= 0 ? (stalk > 0 ? 'club' : 'mat') : stalk > 0 ? (cap >= 3 ? 'gilled' : cap === 2 ? 'broad' : 'button') : 'bracket';
    const parts = [], h = 0.35 + 0.28 * stalk + 0.12 * (sp.L ? sp.L.digest : 0);
    if (roots > 0 || type === 'mat') parts.push(part('disc', [0, 0.045, 0], [0.42 + 0.16 * roots, 0.05, 0.42 + 0.16 * roots], rgb(mix(col, [70, 60, 50], 0.45))));
    if (type !== 'mat') {
      parts.push(part('cyl', [0, h / 2, 0], [0.075 + 0.02 * stalk, h, 0.075 + 0.02 * stalk], [224, 214, 196]));
      if (type === 'gilled' || type === 'broad' || type === 'button') {
        const r = type === 'gilled' ? 0.52 : type === 'broad' ? 0.46 : 0.3, cy = h + 0.02;
        parts.push(part('cap', [0, cy, 0], [r, 0.16, r], col));
        if (type === 'gilled') {
          parts.push(part('disc', [0, cy - 0.075, 0], [r * 0.92, 0.03, r * 0.92], [236, 222, 198]));
          for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; parts.push(part('box', [Math.cos(a) * r * 0.55, cy - 0.085, Math.sin(a) * r * 0.55], [r * 0.3, 0.018, 0.025], [198, 178, 150], [0, -a, 0])); }
        }
      } else if (type === 'bracket') {
        /* VISUAL-004 M3: a bracket fungus grows as a stack of shelves up the stem, not one disc. Deterministic in the
         * recorded digest trait, so a colony looks the same every visit. */
        const shelves = 2 + Math.min(3, sp.L ? sp.L.digest | 0 : 0);
        for (let i = 0; i < shelves; i++) {
          const y = h * (0.35 + 0.22 * i), side = i % 2 ? -1 : 1, r = 0.4 - 0.05 * i;
          parts.push(part('cap', [side * 0.22, y, 0], [r, 0.09, r * 0.85], rgb(mix(col, [255, 250, 240], 0.12 * i)), [0, side * 0.5, side * 0.1]));
        }
      } else if (type === 'club') {
        parts.push(part('sphere', [0, h + 0.06, 0], [0.16, 0.2, 0.16], col));
      }
    } else {
      /* A mat is a colony: a low disc with a few small caps on it, so it reads as a fungus and not as a stain. */
      const n = 3 + ((sp.id | 0) % 3);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + 0.6, r = 0.09 + 0.03 * (i % 2);
        parts.push(part('cap', [Math.cos(a) * 0.22, 0.06, Math.sin(a) * 0.22], [r, 0.05, r], rgb(mix(col, [240, 232, 214], 0.25))));
      }
    }
    return { kingdom: 'fungus', type, parts, color: col, name: sp.name || 'fungus', id: sp.id };
  }

  function animalDescriptor(sp) {
    const L = sp.L || { limbs: 2, ends: 0, tail: 0, reach: 0, eyes: 1, skin: 0, size: 1 };
    const limbs = L.limbs | 0, size = L.size | 0, col = rgb(sp.color || [150, 120, 100]);
    const belly = rgb(mix(col, [245, 238, 220], 0.38)), dark = rgb(mix(col, [30, 26, 22], 0.4));
    const len = limbs === 0 ? 0.98 + 0.3 * size : limbs === 3 ? 0.6 + 0.22 * size : 0.68 + 0.32 * size;
    const bh = limbs === 0 ? 0.22 + 0.05 * size : 0.31 + 0.11 * size, legH = limbs === 2 ? 0.3 + 0.14 * size : 0;
    const bodyY = legH + bh * 0.62;
    const parts = [];
    parts.push(part('body', [0, bodyY, 0], [len, bh, bh * 0.82], col));
    parts.push(part('belly', [0, bodyY - bh * 0.28, 0], [len * 0.72, bh * 0.34, bh * 0.62], belly));
    /* VISUAL-004 M3: proportions that follow the recorded traits, so a body plan is recognisable at a glance rather than
     * by colour. A browsing herbivore carries its head forward on a neck; a large one carries horns; a predator with a
     * beak carries a crest; a heavy body stands lower on thicker legs. All of it is deterministic in the record. */
    const grazer = sp.diet === 'herb' && limbs === 2, heavy = size >= 2;
    const neck = grazer ? bh * (0.5 + 0.18 * Math.min(2, size)) : 0;
    const hx = len * (0.66 + (grazer ? 0.06 : 0)), hy = bodyY + bh * (0.28 + (L.reach === 2 ? 0.18 : 0)) + neck * 0.55;
    /* The neck is carried by where the head sits and how it is proportioned, not by a fifth leg-shaped part: the body plan
     * keeps exactly four legs, and t_rendered_frame checks that. */
    const headScale = 0.19 + 0.03 * size + (sp.diet === 'carn' ? 0.03 : 0);
    parts.push(part('head', [hx, hy, 0], [headScale, headScale * 0.95, headScale * 0.95], col));
    if (L.eyes) for (const z of [-1, 1]) parts.push(part('eye', [hx + 0.09, hy + 0.05, z * (0.09 + 0.01 * size)], [0.035, 0.035, 0.035], [24, 22, 20]));
    if (grazer && heavy) for (const z of [-1, 1]) parts.push(part('tooth', [hx - 0.01, hy + 0.13, z * 0.08], [0.026, 0.1 + 0.02 * size, 0.026], [232, 226, 206], [0, 0, z * -0.35]));
    if (sp.diet === 'carn' && L.reach === 1) parts.push(part('fin', [hx - 0.07, hy + 0.15, 0], [0.12, 0.17, 0.03], dark, [0, 0, 0.55]));

    if (limbs === 2) {
      for (let i = 0; i < 4; i++) {
        const fx = (i < 2 ? -1 : 1) * len * 0.34, fz = (i % 2 ? 1 : -1) * bh * 0.34;
        const foot = L.ends === 2 ? 'box' : 'foot';
        parts.push(part('leg', [fx, legH / 2, fz], [0.055 + 0.01 * size + (heavy ? 0.018 : 0), legH, 0.055 + 0.01 * size + (heavy ? 0.018 : 0)], col));
        if (L.ends) parts.push(part(foot, [fx, 0.045, fz], [0.09, 0.06, 0.07], dark));
      }
    } else if (limbs === 1) {
      parts.push(part('fin', [0, bodyY + bh * 0.95, 0], [bh * 0.22, bh * 1.15, 0.04], col));
      parts.push(part('fin', [0, bodyY, bh * 0.75], [bh * 0.8, bh * 0.55, 0.05], col, [0.4, 0, 0]));
      parts.push(part('fin', [-len * 0.95, bodyY, 0], [bh * 0.55, bh * 0.95, 0.05], col, [0, 0, 0.4]));
    } else if (limbs === 0) {
      parts.push(part('fin', [0, bodyY + bh * 0.7, 0], [len * 0.55, bh * 0.22, 0.03], dark));
    } else if (limbs === 3) {
      for (const z of [-1, 1]) parts.push(part('wing', [-len * 0.05, bodyY + bh * 0.75, z * bh * 0.7], [len * 1.0, bh * 0.75, 0.035], dark, [0, 0, z * -0.45]));
    }
    if (L.tail) parts.push(part('tail', [-len * 0.92, bodyY + 0.02, 0], [0.07 + 0.02 * L.tail, 0.35 + 0.12 * L.tail, 0.07 + 0.02 * L.tail], col, [0, 0, 1.1]));
    if (L.reach === 1) parts.push(part('beak', [hx + 0.2, hy - 0.02, 0], [0.13, 0.07, 0.07], [214, 168, 70], [0, 0, -0.1]));
    else if (L.reach === 2) parts.push(part('trunk', [hx + 0.18, hy - 0.16, 0], [0.06, 0.26, 0.06], col, [0.5, 0, 0]));
    else if (L.reach === 3) for (const z of [-1, 1]) parts.push(part('arm', [hx - 0.05, hy - 0.2, z * 0.12], [0.04, 0.24, 0.04], col, [0, 0, z * 0.2]));
    if (sp.diet === 'carn' && L.reach !== 1) parts.push(part('tooth', [hx + 0.14, hy - 0.12, 0], [0.03, 0.06, 0.03], [245, 242, 230]));
    const plan = limbs === 0 ? 'limbless' : limbs === 1 ? 'finned' : limbs === 2 ? 'quadruped' : 'winged';
    return { kingdom: 'animal', plan, type: plan, size, parts, color: col, name: sp.name || 'animal', id: sp.id, speed: sp.speed, land: sp.land, diet: sp.diet };
  }

  function modelSpec(sp) {
    if (!sp) return null;
    if (sp.animal) return animalDescriptor(sp);
    if (sp.fungus) return fungusDescriptor(sp);
    return plantDescriptor(sp);
  }

  // ---- silhouettes: a measurable outline for the contact sheet, not a substitute for judgement ----------------
  function silhouette(desc, grid) {
    const n = grid || 64, mask = new Uint8Array(n * n), ps = desc.parts || [];
    if (!ps.length) return { n, mask, empty: true };
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of ps) {
      const rx = Math.abs(p.scale[0]), ry = Math.abs(p.scale[1]);
      const r = p.shape === 'cyl' || p.shape === 'leg' || p.shape === 'blade' || p.shape === 'tail' ? Math.max(rx, ry) : Math.max(rx, ry);
      minX = Math.min(minX, p.pos[0] - r); maxX = Math.max(maxX, p.pos[0] + r);
      minY = Math.min(minY, p.pos[1] - r); maxY = Math.max(maxY, p.pos[1] + r);
    }
    if (!(maxX > minX) || !(maxY > minY)) return { n, mask, empty: true };
    const pad = 0.08, sx = (n * (1 - pad * 2)) / (maxX - minX), sy = (n * (1 - pad * 2)) / (maxY - minY);
    const s = Math.min(sx, sy), ox = (n - (maxX - minX) * s) / 2 - minX * s, oy = (n - (maxY - minY) * s) / 2 + maxY * s;
    const mark = (x, y) => { const c = Math.round(ox + x * s), r = Math.round(oy - y * s); if (c >= 0 && c < n && r >= 0 && r < n) mask[r * n + c] = 1; };
    for (const p of ps) {
      const rx = Math.abs(p.scale[0]) * s, ry = Math.abs(p.scale[1]) * s, cx = ox + p.pos[0] * s, cy = oy - p.pos[1] * s;
      for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(n - 1, Math.ceil(cy + ry)); y++)
        for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(n - 1, Math.ceil(cx + rx)); x++) {
          const dx = (x + 0.5 - cx) / Math.max(0.5, rx), dy = (y + 0.5 - cy) / Math.max(0.5, ry);
          if (dx * dx + dy * dy <= 1) mask[y * n + x] = 1;
        }
    }
    return { n, mask };
  }
  function silhouetteDiff(a, b) {
    const n = a.n, ma = a.mask, mb = b.mask; let union = 0, diff = 0;
    for (let i = 0; i < n * n; i++) { if (ma[i] || mb[i]) union++; if (ma[i] !== mb[i]) diff++; }
    return union ? diff / union : 0;
  }

  // ---- agents: exactly the recorded state, no invented behaviour ----------------------------------------------
  function agentState() { return { x: null, y: null, phase: 0, moving: false, still: 0 }; }
  /**
   * One agent's pose. Position and heading come from the patch; gait phase advances by the distance actually moved
   * this frame (shortest way across the patch seam), so a blocked or sick animal cannot look like it is running.
   */
  function agentPose(st, a, dt, win) {
    if (!a || !a.alive) return null;
    if (st.x === null) { st.x = a.x; st.y = a.y; }
    const dx = wrapDelta(a.x - st.x, PATCH_W), dy = wrapDelta(a.y - st.y, PATCH_H);
    st.x = a.x; st.y = a.y;
    const dist = Math.hypot(dx, dy), sick = a.sick === 2;
    const moving = dist > 1e-4 && !sick;
    if (moving) { st.phase = (st.phase + dist * 0.24) % (Math.PI * 2); st.still = 0; }
    else st.still = (st.still || 0) + clamp(dt || 0, 0, 0.25);
    st.moving = moving;
    /* VISUAL-004 M3: behaviour the presentation may show is derived from the simulation, never invented. Movement and
     * sickness are recorded; stillness is the observed time since the last movement; diet comes from the lineage. */
    const L = (a.sp && a.sp.L) || {}, limbs = L.limbs | 0, diet = a.sp && a.sp.diet;
    const flying = limbs === 3 && moving, swimming = limbs === 1;
    const resting = sick || (!moving && st.still > 3);
    const grazing = !resting && !moving && diet === 'herb'; // a resting animal is not browsing
    const w = patchToWorld(a.x, a.y), y = win ? heightAtWorld(win, w.x, w.z) : 0;
    return {
      id: a.id, x: w.x, z: w.z, y, yaw: -(a.th || 0), phase: st.phase,
      effort: sick ? 0 : clamp(a.thrust === undefined ? 0 : a.thrust, 0, 1), moving,
      grazing, resting, flying, swimming, still: st.still || 0,
      visible: patchVisible(a.x, a.y), sick: !!a.sick, alive: !!a.alive
    };
  }

  // ---- tiers and budgets -------------------------------------------------------------------------------------
  const TIERS = {
    high: { plants: 260, fungi: 60, animals: 160, grid: 64, leaf: 1, gills: true, effects: true },
    mid: { plants: 180, fungi: 45, animals: 160, grid: 48, leaf: 0.75, gills: true, effects: true },
    low: { plants: 110, fungi: 30, animals: 160, grid: 32, leaf: 0.5, gills: false, effects: false }
  };
  function tierProfile(tier) { return TIERS[tier] || TIERS.high; }

  /* Per-category ceilings. Calls: 1 terrain + 1 water + <=5 plant species + <=3 fungus species + 13 animal part
   * categories + 2 effects = 26 on the high tier, inside the aggregate. A body plan uses only a subset. Triangles are the sum of the categories,
   * which the totals leave headroom over. tests/t_vis3d_surface.js checks that the arithmetic holds. */
  const BUDGETS = {
    high: { terrain: [10000, 1], water: [1000, 1], vegetation: [52000, 6], fungi: [12000, 3], animals: [55000, 13], effects: [2000, 2], total: [135000, 48] },
    mid: { terrain: [6000, 1], water: [800, 1], vegetation: [36000, 5], fungi: [9000, 3], animals: [55000, 13], effects: [1500, 2], total: [110000, 40] },
    low: { terrain: [3000, 1], water: [600, 1], vegetation: [22000, 4], fungi: [6000, 3], animals: [55000, 13], effects: [1000, 1], total: [88000, 40] }
  };
  function budget(tier) { return BUDGETS[tier] || BUDGETS.high; }
  function budgetSums(tier) {
    const b = budget(tier); let tris = 0, calls = 0;
    for (const k of ['terrain', 'water', 'vegetation', 'fungi', 'animals', 'effects']) { tris += b[k][0]; calls += b[k][1]; }
    return { tris, calls, total: b.total };
  }

  /** A compact debug snapshot for page tests: real agents and the pose the renderer used. */
  function fidelityRows(patch, win, states) {
    if (!patch) return [];
    return patch.agents.filter(a => a.alive).slice(0, 24).map(a => {
      const st = states && states.get(a.id) ? states.get(a.id) : agentState();
      const p = agentPose(st, a, 0, win);
      return p ? { id: a.id, px: a.x, py: a.y, th: a.th, x: p.x, z: p.z, yaw: p.yaw, visible: p.visible } : null;
    }).filter(Boolean);
  }

  const api = {
    SIZE, WINDOW_CELLS, TERRAIN_H, PATCH_W, PATCH_H, CROP, FLAT_R, GROUND,
    clamp, lerp, smooth, mix, rgb, hash, hash2, wrapDelta,
    biomeProfile,
    elevAt, heightAtCell, worldY, terrainWindow, heightAtWorld, gridAt, reliefWindow, reliefKey,
    patchToWorld, patchVisible,
    presentSpecies, surfaceStructureKey, surfaceEcologyKey,
    placeVegetation, placeFungi,
    modelSpec, plantDescriptor, fungusDescriptor, animalDescriptor,
    silhouette, silhouetteDiff,
    agentState, agentPose, fidelityRows,
    TIERS, tierProfile, BUDGETS, budget, budgetSums
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DSurface = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
