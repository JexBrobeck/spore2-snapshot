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
  /* M5 R2 (B2): the height the water is drawn at. The terrain under it is the recorded seabed, which is why an animal
   * placed at "the ground" in shallow water stood below the surface with its legs through it. One constant, used by the
   * water mesh and by the animal pose, so the two cannot drift. */
  const WATER_Y = 0.032;
  /* How far the swimming bob can lift or drop a body: a presentation wobble the frame record cannot predict, so the
   * verifier must allow exactly this much and no more. Declared here, beside the rule it perturbs. */
  const BODY_BOB = 0.006;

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
  /**
   * VISUAL-004 M3 R2: plants grow in stands, not an even sprinkle. A few deterministic centres per tile carry most of
   * the instances, with the rest scattered between them — the look of a forest edge without changing one recorded
   * cover value or one population count. The count is still exactly what the tier and the cover ask for.
   */
  function standCentres(seed, k, count, radius) {
    const out = [];
    for (let c = 0; c < count; c++) {
      const a = hash2(seed, k * 13 + c, 101) * Math.PI * 2, r = Math.sqrt(hash2(seed, k * 7 + c, 103)) * radius;
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 0.6 / (1 + c * 0.35) });
    }
    return out;
  }
  function clusteredScatter(seed, k, i, centres, radius) {
    const pick = hash2(seed, k * 19 + i, 107), loose = hash2(seed, k * 23 + i, 109);
    const a = hash2(seed, k * 29 + i, 111) * Math.PI * 2, r = Math.sqrt(hash2(seed, k * 31 + i, 113)) * radius;
    if (pick < 0.72 && centres.length) { // most instances belong to a stand
      const c = centres[Math.floor(pick / 0.72 * centres.length) % centres.length];
      const ja = hash2(seed, k * 37 + i, 115) * Math.PI * 2, jr = Math.sqrt(hash2(seed, k * 41 + i, 117)) * radius * 0.42;
      return { x: c.x + Math.cos(ja) * jr, z: c.z + Math.sin(ja) * jr, rot: hash2(seed, i, k + 3) * Math.PI * 2 };
    }
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, rot: hash2(seed, i, k + 3) * Math.PI * 2 }; // the loose seed between stands
  }
  function placeVegetation(P, k, tier) {
    const prof = tierProfile(tier), s = presentSpecies(P, k);
    if (!s.plants.length) return [];
    const seed = (P.p && P.p.seed) | 0;
    const rich = clamp(s.plants.reduce((a, sp) => a + sp.cover[k], 0) * 2.2, 0, 1);
    const count = Math.round(prof.plants * (0.35 + 0.65 * rich) * (0.55 + 0.45 * prof.leaf));
    const centres = standCentres(seed, k, 3 + Math.round(rich * 4), SIZE * 0.42);
    const out = [];
    for (let i = 0; i < count; i++) {
      const r = hash2(seed, k, i * 3 + 1);
      const sp = pickWeighted(s.plants, k, r);
      if (!sp) break;
      const q = clusteredScatter(seed, k, i, centres, SIZE * 0.46);
      const h = heightAtCell(P, (k % P.W) + q.x / SIZE * WINDOW_CELLS, ((k / P.W) | 0) + q.z / SIZE * WINDOW_CELLS);
      /* M5 R2 (B3): no plant in the sea — except a reed. A blade-leaved, low-stemmed lineage is what the record calls
       * shoreline growth, so it is allowed to stand at the water's edge, which is where it belongs and where the ground
       * used to be bare. The type comes from the recorded traits; nothing new is placed. */
      const reed = sp.leafType === 'blade' && ((sp.L && (sp.L.stem | 0)) || 0) <= 1;
      if (h <= (reed ? 0.02 : 0.5)) continue;
      const scale = (0.72 + 0.55 * hash2(seed, i, k + 5)) * (reed ? 0.85 : 1);
      out.push({ sp, x: q.x, z: q.z, rot: q.rot, scale, phase: hash2(seed, i, k + 9) * Math.PI * 2, h });
    }
    return out;
  }
  function placeFungi(P, k, tier) {
    const prof = tierProfile(tier), s = presentSpecies(P, k);
    if (!s.fungi.length) return [];
    const seed = (P.p && P.p.seed) | 0;
    const count = Math.round(prof.fungi * clamp(s.fungi.reduce((a, sp) => a + sp.cover[k], 0) * 2.4, 0, 1));
    /* Fungi fruit in colonies around one or two centres of their own: a ring of caps on the forest floor, not one cap
     * every two metres. */
    const centres = standCentres(seed ^ 0x5bd1, k, 1 + (s.fungi.length > 1 ? 1 : 0), SIZE * 0.34);
    const out = [];
    for (let i = 0; i < count; i++) {
      const sp = pickWeighted(s.fungi, k, hash2(seed, k, i * 5 + 2));
      if (!sp) break;
      const q = clusteredScatter(seed ^ 0x5bd1, k, i + 17, centres, SIZE * 0.42);
      const h = heightAtCell(P, (k % P.W) + q.x / SIZE * WINDOW_CELLS, ((k / P.W) | 0) + q.z / SIZE * WINDOW_CELLS);
      if (h <= 0.3) continue;
      out.push({ sp, x: q.x, z: q.z, rot: q.rot, scale: 0.7 + 0.6 * hash2(seed, i, k + 11), phase: hash2(seed, i, k + 13) * Math.PI * 2, h });
    }
    return out;
  }

  // ---- model descriptors: traits in, parts out ---------------------------------------------------------------
  const leafShape = type => ({ broad: 'leafBroad', needle: 'leafNeedle', blade: 'leafBlade', succulent: 'leafSucculent', drip: 'leafDrip', deciduous: 'leafBroad' }[type] || 'leafBroad');
  function part(shape, pos, scale, color, rot) { return { shape, pos, scale, color, rot: rot || [0, 0, 0] }; }

  /* A canopy is a shape, not a colour. The leaf type the lineage records decides it; the branch count decides how
   * dense it is. Broad and shedding leaves share the dome because they are the same leaf on the same branch. */
  function canopyOf(leafType, branches) {
    if (leafType === 'needle') return 'conifer';
    if (leafType === 'drip') return 'umbrella';
    if (leafType === 'succulent') return 'column';
    if (leafType === 'blade') return 'reed';
    return branches >= 3 ? 'dome' : 'open';
  }

  function plantDescriptor(sp) {
    const L = sp.L || { stem: 0, branches: 0, leaves: 0, repro: 0 }, h = clamp((sp.g && sp.g.h) || 0.35, 0.03, 0.95);
    const size = 0.55 + 2.9 * h, stem = L.stem | 0, branches = clamp(L.branches | 0, 0, 4), leaves = L.leaves | 0, repro = L.repro | 0;
    const type = stem <= 0 ? (sp.leafType === 'blade' && leaves > 0 ? 'grass' : leaves > 0 ? 'rosette' : 'mat') : stem === 1 ? 'herb' : stem === 2 ? 'shrub' : 'tree';
    const canopy = type === 'tree' || type === 'shrub' ? canopyOf(sp.leafType, branches) : type === 'grass' ? 'tuft' : null;
    const col = rgb(sp.color || [80, 140, 70]), leafCol = rgb(mix(col, [236, 230, 150], 0.18));
    const dark = rgb(mix(col, [30, 40, 26], 0.35));
    const bark = rgb(mix([96, 72, 50], col, 0.1));
    const parts = [];
    if (type === 'mat') {
      parts.push(part('disc', [0, 0.05, 0], [size * 0.5, 0.06, size * 0.5], col));
      for (let i = 0; i < 3; i++) parts.push(part('blade', [Math.cos(i * 2.1) * size * 0.18, size * 0.16, Math.sin(i * 2.1) * size * 0.18], [size * 0.09, size * 0.3, size * 0.09], leafCol, [0, i, 0]));
    } else if (type === 'grass') {
      /* A grass tuft: many thin blades from one crown, so a grassland is not a field of tiny cones. */
      const n = 7 + Math.min(5, branches + leaves);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + 0.4, lean = 0.35 + 0.25 * hash2(sp.id | 0, i, 1);
        parts.push(part('blade', [Math.cos(a) * size * 0.07, size * 0.24, Math.sin(a) * size * 0.07],
          [size * 0.045, size * (0.42 + 0.16 * hash2(sp.id | 0, i, 2)), size * 0.045], leafCol, [lean * Math.cos(a), a, lean * Math.sin(a)]));
      }
      parts.push(part('disc', [0, 0.02, 0], [size * 0.12, 0.03, size * 0.12], dark));
    } else if (type === 'rosette') {
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; parts.push(part('blade', [Math.cos(a) * size * 0.1, size * 0.2, Math.sin(a) * size * 0.1], [size * 0.1, size * 0.38, size * 0.1], leafCol, [0.5, a, 0])); }
      parts.push(part('sphere', [0, size * 0.12, 0], [size * 0.18, size * 0.12, size * 0.18], dark));
    } else {
      const trunkH = type === 'herb' ? size * 0.55 : type === 'shrub' ? size * 0.5 : size * 0.78;
      /* M5.3: a trunk is a post only at the wrong proportion. At five cell-heights of stem per unit of radius the old
       * values read as beams crossing at angles; a tree's own ratio is nearer one in fifteen, so a stand reads as a stand. */
      const trunkR = type === 'tree' ? size * 0.034 : size * 0.042;

      /* VISUAL-004 M3: a species-specific lean and taper, so a stand of one species is not a rank of identical posts.
       * Deterministic from the lineage id: the same plant looks the same on every visit. */
      const lean = ((sp.id | 0) % 3 - 1) * 0.07, taper = 0.7 + 0.05 * ((sp.id | 0) % 4);
      /* M3 R2: the stem is two segments, so a trunk bends with the lean instead of standing as one straight post, and
       * thins toward the crown. Two cylinders where there was one; the species is still a single instanced draw. */
      const lowerH = trunkH * 0.58, upperH = trunkH - lowerH;
      parts.push(part('cyl', [0, lowerH / 2, 0], [trunkR, lowerH, trunkR], bark));
      parts.push(part('cyl', [lean * lowerH * 0.5, lowerH + upperH / 2, 0], [trunkR * taper, upperH, trunkR * taper], bark, [0, 0, -lean]));
      const crownX = lean * lowerH, crownY = trunkH;
      const limbs = [];
      if (type !== 'herb' && canopy !== 'column') {
        const nb = type === 'tree' ? Math.max(2, branches) : Math.max(1, Math.min(2, branches));
        for (let i = 0; i < nb; i++) {
          const a = i / nb * Math.PI * 2 + 0.4, len = size * (0.22 + 0.05 * i), yy = trunkH * (0.62 + 0.1 * (i % 3));
          const bx = Math.cos(a) * len * 0.45, bz = Math.sin(a) * len * 0.45;
          parts.push(part('cyl', [crownX + bx, yy + len * 0.35, bz], [trunkR * 0.55, len, trunkR * 0.55], bark, [0.7, -a, 0]));
          limbs.push({ a, len, yy, bx, bz });
        }
        /* A branching crown: each primary limb carries secondaries when the lineage records more than one branch. Until
         * now every tree was a trunk with spokes; this is what makes a canopy read as a canopy. */
        if (type === 'tree' && branches >= 2) {
          for (const b of limbs) {
            const len2 = b.len * (0.55 + 0.06 * ((sp.id | 0) % 3));
            for (const side of [-1, 1]) {
              const a2 = b.a + side * 0.42;
              parts.push(part('cyl', [crownX + b.bx + Math.cos(a2) * len2 * 0.4, b.yy + b.len * 0.62 + len2 * 0.3, b.bz + Math.sin(a2) * len2 * 0.4],
                [trunkR * 0.34, len2, trunkR * 0.34], bark, [0.8, -a2, 0]));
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
      const leaf = leafShape(sp.leafType), sc0 = size * 0.2;
      /* M5.3: a heavily branched shrub grows as a clump, not a single stem with a skirt. Clonal stems are what makes a
       * scrubland read as scrub rather than as scattered sticks; the branch count is the recorded trait, not a new one. */
      if (type === 'shrub' && branches >= 3) {
        for (let i = 0; i < 2; i++) {
          const a = 2.1 + i * 2.5, off = size * (0.15 + 0.03 * i), hh = trunkH * (0.62 - 0.12 * i);
          parts.push(part('cyl', [Math.cos(a) * off, hh / 2, Math.sin(a) * off], [trunkR * 0.7, hh, trunkR * 0.7], bark, [0, 0, -0.12]));
          parts.push(part(leaf, [Math.cos(a) * off, hh + size * 0.09, Math.sin(a) * off], [sc0 * 0.82, sc0 * 0.62, sc0 * 0.82], leafCol));
        }
      }
      if (canopy === 'conifer') {
        /* Tiered cones up the trunk: the silhouette a needle-leaved tree actually has, narrow at the top. */
        const tiers = 3 + Math.min(2, leaves + (branches >= 3 ? 1 : 0));
        for (let i = 0; i < tiers; i++) {
          const f = i / Math.max(1, tiers - 1), r = size * (0.26 - 0.13 * f) * (0.9 + 0.1 * (i % 2));
          parts.push(part('leafNeedle', [crownX * f, trunkH * (0.42 + 0.5 * f), 0], [r, size * (0.3 - 0.06 * f), r], leafCol, [0, i * 0.7, 0]));
        }
      } else if (canopy === 'umbrella') {
        /* A giant drip-tip leaf makes a high, flat crown on a bare trunk. */
        const r = size * 0.44;
        parts.push(part('leafDrip', [crownX, crownY + size * 0.16, 0], [r, size * 0.1, r], leafCol));
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; parts.push(part('leafDrip', [crownX + Math.cos(a) * r * 0.55, crownY + size * 0.08, Math.sin(a) * r * 0.55], [r * 0.6, size * 0.08, r * 0.6], mix(leafCol, col, 0.2), [0.12, a, 0])); }
      } else if (canopy === 'column') {
        /* Fleshy leaves: stacked pads up a short stem. */
        for (let i = 0; i < 3; i++) parts.push(part('leafSucculent', [crownX, trunkH * (0.55 + 0.16 * i), 0], [size * (0.18 - 0.03 * i), size * 0.22, size * (0.18 - 0.03 * i)], leafCol));
      } else if (canopy === 'reed') {
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; parts.push(part('leafBlade', [crownX + Math.cos(a) * size * 0.06, trunkH, Math.sin(a) * size * 0.06], [size * 0.04, size * 0.42, size * 0.04], leafCol, [0.2, a, 0])); }
      } else {
        const clusters = leaves === 0 ? 0 : type === 'herb' ? 1 : type === 'tree' ? 2 + Math.min(3, branches) : 2;
        for (let i = 0; i < clusters; i++) {
          const a = i / Math.max(1, clusters) * Math.PI * 2 + 0.3, rr = type === 'herb' ? 0 : size * (0.2 + 0.04 * i);
          const yy = type === 'herb' ? trunkH * 0.9 : trunkH * (0.78 + 0.07 * (i % 3));
          const sc = sc0 * (1 + 0.15 * (i % 2));
          parts.push(part(leaf, [crownX + Math.cos(a) * rr, yy + sc * 0.35, Math.sin(a) * rr], [sc, sc * 0.72, sc], leafCol, [0, a, 0]));
        }
        /* A second, smaller canopy layer over the first when the lineage records dense foliage. */
        if (type === 'tree' && leaves >= 2) {
          for (let i = 0; i < 2; i++) {
            const a = i * 3.1 + 0.9, sc = size * 0.15;
            parts.push(part(leaf, [crownX + Math.cos(a) * size * 0.1, trunkH + size * (0.12 + 0.05 * i), Math.sin(a) * size * 0.1], [sc, sc * 0.7, sc], leafCol, [0, a, 0]));
          }
        }
      }
      if (canopy === 'conifer' || canopy === 'umbrella') { // a low skirt of leaves so the crown is not a floating hat
        for (let i = 0; i < 2; i++) {
          const a = i * 3.1 + 0.6;
          parts.push(part(leaf, [crownX + Math.cos(a) * size * 0.12, trunkH * 0.7, Math.sin(a) * size * 0.12], [sc0 * 0.9, sc0 * 0.6, sc0 * 0.9], leafCol, [0.2, a, 0]));
        }
      }
      if (repro >= 2 && type !== 'herb') parts.push(part('berry', [crownX, trunkH + size * 0.16, 0], [size * 0.1, size * 0.08, size * 0.1], [232, 180, 190]));
      if (repro >= 3) for (let i = 0; i < 3; i++) parts.push(part('berry', [crownX + Math.cos(i * 2.1) * size * 0.22, trunkH * 0.72, Math.sin(i * 2.1) * size * 0.22], [size * 0.06, size * 0.06, size * 0.06], [210, 96, 70]));
    }
    return { kingdom: 'plant', type, canopy, size, parts, color: col, leafColor: leafCol, name: sp.name || 'plant', id: sp.id };
  }

  function fungusDescriptor(sp) {
    const L = sp.L || { roots: 0, stalk: 0, cap: 0, digest: 0 }, col = rgb(sp.color || [150, 120, 110]);
    const stalk = clamp(L.stalk | 0, 0, 2), cap = clamp(L.cap | 0, 0, 3), roots = clamp(L.roots | 0, 0, 3), digest = clamp(L.digest | 0, 0, 2);
    const type = cap <= 0 ? (stalk > 0 ? 'club' : 'mat') : stalk > 0 ? (cap >= 3 ? 'gilled' : cap === 2 ? 'broad' : 'button') : 'bracket';
    const parts = [], h = 0.32 + 0.26 * stalk + 0.1 * digest;
    /* M3 R2: a fungus is not a small plant. Its stalk is pale and smooth where a stem is bark, its cap is a shape of
     * its own, and its colour sits apart from the leaves around it — so the two kingdoms are told apart by form and by
     * value at the distance a player actually meets them, not only by hue. */
    const pale = rgb(mix([236, 228, 208], col, 0.16)), capCol = rgb(mix(col, [255, 248, 236], cap >= 2 ? 0.18 : 0.08));
    const rim = rgb(mix(col, [248, 240, 220], 0.35));
    if (roots > 0 || type === 'mat') parts.push(part('disc', [0, 0.045, 0], [0.4 + 0.16 * roots, 0.05, 0.4 + 0.16 * roots], rgb(mix(col, [70, 60, 50], 0.45))));
    if (type !== 'mat') {
      const stalkR = 0.06 + 0.018 * stalk + (type === 'gilled' ? 0.006 : 0);
      parts.push(part('cyl', [0, h / 2, 0], [stalkR, h, stalkR], pale));
      /* A flared base anchors the stalk in the ground instead of standing it on a point. */
      parts.push(part('disc', [0, 0.03, 0], [stalkR * 2.4, 0.04, stalkR * 2.4], rgb(mix(pale, [90, 78, 62], 0.35))));
      if (type === 'gilled' || type === 'broad' || type === 'button') {
        const r = type === 'gilled' ? 0.52 : type === 'broad' ? 0.46 : 0.3, cy = h + 0.02;
        parts.push(part('cap', [0, cy, 0], [r, 0.16, r], capCol));
        if (type === 'gilled') {
          parts.push(part('disc', [0, cy - 0.075, 0], [r * 0.92, 0.03, r * 0.92], rim));
          for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; parts.push(part('box', [Math.cos(a) * r * 0.55, cy - 0.085, Math.sin(a) * r * 0.55], [r * 0.3, 0.018, 0.025], [198, 178, 150], [0, -a, 0])); }
          parts.push(part('disc', [0, h * 0.72, 0], [r * 0.42, 0.022, r * 0.42], rim)); // the ring on the stalk
        } else if (type === 'broad') {
          parts.push(part('disc', [0, cy - 0.05, 0], [r * 0.8, 0.025, r * 0.8], rim));
        }
      } else if (type === 'bracket') {
        /* VISUAL-004 M3: a bracket fungus grows as a stack of shelves up the stem, not one disc. Deterministic in the
         * recorded digest trait, so a colony looks the same every visit. */
        const shelves = 2 + Math.min(3, digest);
        for (let i = 0; i < shelves; i++) {
          const y = h * (0.32 + 0.2 * i), side = i % 2 ? -1 : 1, r = 0.4 - 0.05 * i;
          parts.push(part('cap', [side * 0.22, y, 0], [r, 0.09, r * 0.85], rgb(mix(capCol, [255, 250, 240], 0.12 * i)), [0, side * 0.5, side * 0.1]));
        }
      } else if (type === 'club') {
        parts.push(part('sphere', [0, h + 0.08, 0], [0.14, 0.22 + 0.04 * digest, 0.14], capCol));
      }
    } else {
      /* A mat is a colony: a low disc with a few small caps on it, so it reads as a fungus and not as a stain. */
      const n = 4 + digest * 2 + ((sp.id | 0) % 2);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + 0.6, r = 0.1 + 0.03 * (i % 2);
        parts.push(part('cap', [Math.cos(a) * (0.18 + 0.06 * digest), 0.06, Math.sin(a) * (0.18 + 0.06 * digest)], [r, 0.05, r], rgb(mix(capCol, [240, 232, 214], 0.25))));
      }
    }
    return { kingdom: 'fungus', type, parts, color: col, name: sp.name || 'fungus', id: sp.id };
  }

  /**
   * VISUAL-004 M3 R2: a body assembled from the traits the record carries — limbs, ends, tail, reach, eyes, skin,
   * size and brain — plus the diet and the speed the simulation gave it. Nothing unsupported is invented: a lineage
   * with no beak cannot grow one, and a small soft-footed grazer does not carry a large animal's horns. Related
   * lineages share a body plan and differ in the parts their traits name.
   */
  function animalDescriptor(sp) {
    const L = sp.L || { limbs: 2, ends: 0, tail: 0, reach: 0, eyes: 1, skin: 0, size: 1 };
    const limbs = L.limbs | 0, ends = L.ends | 0, tail = L.tail | 0, reach = L.reach | 0;
    const eyes = clamp(L.eyes | 0, 0, 2), skin = clamp(L.skin | 0, 0, 2);
    const size = clamp(L.size | 0, 0, 2), brain = clamp(L.brain | 0, 0, 3);
    const herb = sp.diet === 'herb', carn = sp.diet === 'carn';
    const legs = limbs === 2, wings = limbs === 3, fins = limbs === 1;
    const hooves = legs && ends === 2, hands = legs && ends === 3;
    const col = rgb(sp.color || [150, 120, 100]);
    /* Markings are the flank panel's value, not a fourteenth draw category: the animal budget fixes the categories at
     * thirteen. Fur lightens the flank, scales darken it into a dorsal band, thin skin leaves it close to the body. */
    const flank = rgb(skin === 2 ? mix(col, [246, 240, 224], 0.3) : skin === 1 ? mix(col, [26, 34, 24], 0.3) : mix(col, [255, 255, 255], 0.16));
    const dark = rgb(mix(col, [30, 26, 22], 0.42));

    /* Mass and proportions. A plant eater carries the bulk of a fermenting gut; a hunter stays lean and long. A runner
     * (hooves) stands taller on a longer leg than the same body on plain tips. */
    const bulk = herb ? 1 : carn ? 0.84 : 0.92;
    /* M5.3: a lineage's diet is already in its record, and it is the clearest thing about its outline. A plant eater
     * carries a deep barrel; a hunter is longer and lower. The difference is proportional, so it holds at every size. */
    const profile = carn ? { len: 1.1, bh: 0.92 } : herb ? { len: 0.97, bh: 1.1 } : { len: 1, bh: 1 };
    const len = ((limbs === 0 ? 0.94 : wings ? 0.62 : fins ? 0.74 : 0.68) + 0.3 * size * (herb ? 1.05 : 0.94) + (hooves ? 0.06 : 0)) * profile.len;
    const bh = ((limbs === 0 ? 0.18 : 0.25) + 0.1 * size) * bulk * (wings ? 0.9 : 1) * profile.bh;
    const legH = legs ? 0.22 + 0.15 * size + (hooves ? 0.08 : hands ? -0.02 : ends ? 0.02 : 0) : 0;
    const bodyY = legH + bh * 0.6;
    const parts = [];
    parts.push(part('body', [0, bodyY, 0], [len, bh, bh * 0.84], col));
    parts.push(part('belly', [0, bodyY - bh * 0.24, 0], [len * (skin === 1 ? 0.9 : 0.74), bh * (skin === 2 ? 0.3 : 0.36), bh * (skin === 1 ? 0.84 : 0.66)], flank));

    /* Neck and head. A browsing plant eater carries its head forward and up on a neck; a hunter's head sits low on the
     * shoulders. Head size follows body size and the recorded brain, so a large-brained lineage reads as larger-headed. */
    const neck = herb && legs ? bh * (0.42 + 0.2 * size) + (hooves ? 0.03 : 0) : fins || wings ? 0 : bh * 0.1;
    /* A hunter reaches forward from the shoulders; a browsing grazer carries its head lower relative to a tall barrel. */
    const hx = len * (0.6 + (herb ? 0.05 : 0)) + neck * 0.22 + (carn ? len * 0.05 : 0);
    const hy = bodyY + bh * 0.3 + neck * 0.6 - (herb && !hooves ? bh * 0.07 : 0);
    const heads = 0.15 + 0.035 * size + 0.012 * brain + (carn ? 0.02 : 0);
    const hlen = heads * (herb ? 1.3 : carn ? 0.94 : 1.06), hh = heads * (carn ? 1.05 : 1);
    parts.push(part('head', [hx, hy, 0], [hlen, hh, heads * (carn ? 1.12 : 0.92)], col));
    if (eyes) {
      const es = 0.03 + 0.007 * eyes;
      for (const z of [-1, 1]) parts.push(part('eye', [hx + hlen * 0.55, hy + hh * 0.3, z * (carn ? 0.34 : 0.5) * heads], [es, es, es], [24, 22, 20]));
    }
    /* Horns belong to horned, heavy plant eaters: a large body or a hoofed runner. A small soft-footed grazer has none. */
    if (herb && (size >= 2 || hooves)) {
      for (const z of [-1, 1]) parts.push(part('tooth', [hx - hlen * 0.15, hy + hh * 0.72, z * hh * 0.5], [0.022 + 0.006 * size, 0.09 + 0.04 * size, 0.022 + 0.006 * size], [232, 226, 206], [0, 0, z * -0.4]));
    }
    /* A beaked predator carries a crest behind the eyes; a jawed one carries a dorsal ridge instead. */
    if (carn && reach === 1) parts.push(part('fin', [hx - hlen * 0.4, hy + hh * 1.02, 0], [0.1 + 0.02 * size, 0.14 + 0.03 * size, 0.03], dark, [0, 0, 0.55]));
    else if (carn && legs) parts.push(part('fin', [hx - len * 0.32, bodyY + bh * 0.9, 0], [len * 0.34, bh * 0.34, 0.03], dark, [0, 0, 0.18]));

    if (legs) {
      const thick = 0.042 + 0.013 * size + (hooves ? -0.003 : 0.005) + (herb && size >= 2 ? 0.009 : 0);
      const legCol = rgb(mix(col, [66, 56, 46], 0.22));
      const stride = bh * (0.3 + 0.03 * size);
      for (let i = 0; i < 4; i++) {
        const fx = (i < 2 ? -1 : 1) * len * (0.32 + (hooves ? 0.03 : 0)), fz = (i % 2 ? 1 : -1) * stride;
        parts.push(part('leg', [fx, legH / 2, fz], [thick, legH, thick], legCol));
        /* The ends=2 feet keep the supported foot's dimensions and colour exactly (t_rendered_frame checks that the
         * two agree): the foot category draws its own fixed tint, so a hoof is told apart by the longer leg above it
         * and by the box shape its descriptor names, not by a colour the renderer would ignore. */
        if (ends) parts.push(part(hooves ? 'box' : 'foot', [fx, 0.045, fz], [0.09, 0.06, 0.07], dark));
      }
    } else if (fins) {
      const finCol = rgb(mix(col, [180, 200, 205], 0.18));
      parts.push(part('fin', [0, bodyY + bh * 0.95, 0], [bh * (0.2 + 0.03 * size), bh * (1.0 + 0.1 * size), 0.04], finCol));
      parts.push(part('fin', [0, bodyY, bh * 0.75], [bh * 0.8, bh * 0.55, 0.05], finCol, [0.4, 0, 0]));
      parts.push(part('fin', [-len * 0.95, bodyY, 0], [bh * (0.5 + 0.04 * size), bh * 0.95, 0.05], finCol, [0, 0, 0.4]));
    } else if (wings) {
      const span = len * (0.95 + 0.06 * size);
      for (const z of [-1, 1]) parts.push(part('wing', [-len * 0.05, bodyY + bh * 0.75, z * bh * 0.7], [span, bh * 0.75, 0.035], dark, [0, 0, z * -0.45]));
    } else {
      parts.push(part('fin', [0, bodyY + bh * 0.7, 0], [len * 0.55, bh * 0.22, 0.03], dark));
    }
    if (tail) {
      const tThick = 0.05 + 0.014 * size;
      parts.push(part('tail', [-len * 0.94, bodyY + (tail === 2 ? bh * 0.25 : 0.02), 0],
        [tThick, 0.3 + 0.12 * size + (tail === 2 ? 0.06 : 0), tThick], col, [0, 0, tail === 2 ? 2 : 1.1]));
    }
    if (reach === 1) parts.push(part('beak', [hx + hlen * 0.72, hy - 0.02, 0], [0.1 + 0.02 * size, 0.055 + 0.01 * size, 0.055], [214, 168, 70], [0, 0, -0.1]));
    else if (reach === 2) parts.push(part('trunk', [hx + hlen * 0.7, hy - 0.16, 0], [0.05 + 0.01 * size, 0.22 + 0.02 * size, 0.05], col, [0.5, 0, 0]));
    else if (reach === 3) {
      const ax = hx - hlen * 0.1;
      for (const z of [-1, 1]) parts.push(part('arm', [ax, hy - bh * 0.35, z * bh * 0.6], [0.035 + 0.006 * size, 0.22 + 0.03 * size, 0.035], mix(col, flank, 0.3), [0, 0, z * 0.2]));
    }
    if (carn && reach !== 1) parts.push(part('tooth', [hx + hlen * 0.62, hy - hh * 0.42, 0], [0.026, 0.055 + 0.01 * size, 0.026], [245, 242, 230]));

    const plan = limbs === 0 ? 'limbless' : limbs === 1 ? 'finned' : limbs === 2 ? 'quadruped' : 'winged';
    /* `build` is a description, not a new geometry category: it names the shape the parts already make. */
    const build = hooves ? 'runner' : fins ? 'swimmer' : wings ? 'flyer' : limbs === 0 ? 'drifter' : carn ? 'hunter' : herb ? 'grazer' : 'walker';
    return { kingdom: 'animal', plan, build, type: plan, size, parts, color: col, name: sp.name || 'animal', id: sp.id, speed: sp.speed, land: sp.land, diet: sp.diet };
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
  function agentState() { return { x: null, y: null, phase: 0, moving: false, still: 0, prevTh: null, w: null }; }
  const wrapAngle = a => { const t = Math.PI * 2; return ((a + Math.PI) % t + t) % t - Math.PI; };
  /**
   * One agent's pose. Position and heading come from the patch; gait phase advances by the distance actually moved
   * this frame (shortest way across the patch seam), so a blocked or sick animal cannot look like it is running.
   * `turn` is the recorded heading change per second; `effort` is the recorded thrust. Both drive presentation only.
   */
  /**
   * The placement rule for a body standing on the ground: the ground itself, or — when the ground is under the water —
   * the waterline, with a finned body just in it and a wading body just clear of it.
   *
   * M5 R2 (B2) introduced this because a seabed pose drew shoreline animals under the sea. The frame verifier kept the
   * older "ground height" expectation, so every animal in water failed its transform check (2 cm for a fish, 4.4 cm for
   * a wader) while the renderer was right. The rule now lives here and nothing else restates it, so the renderer, the
   * verifier and any future consumer cannot drift apart again.
   */
  function bodyY(groundY, swimming) {
    return groundY < WATER_Y ? WATER_Y + (swimming ? -0.012 : 0.012) : groundY;
  }

  function agentPose(st, a, dt, win) {
    if (!a || !a.alive) return null;
    const step = clamp(dt || 0, 0, 0.25);
    if (st.x === null) { st.x = a.x; st.y = a.y; }
    const dx = wrapDelta(a.x - st.x, PATCH_W), dy = wrapDelta(a.y - st.y, PATCH_H);
    st.x = a.x; st.y = a.y;
    const dist = Math.hypot(dx, dy), sick = a.sick === 2;
    const moving = dist > 1e-4 && !sick;
    if (moving) { st.phase = (st.phase + dist * 0.24) % (Math.PI * 2); st.still = 0; }
    else st.still = (st.still || 0) + step;
    st.moving = moving;
    /* The heading the simulation recorded, as a turn rate: a body that turned this frame leans into it. */
    const turn = st.prevTh === null ? 0 : clamp(wrapAngle((a.th || 0) - st.prevTh) / Math.max(0.016, step), -3.2, 3.2);
    st.prevTh = a.th || 0;
    /* VISUAL-004 M3: behaviour the presentation may show is derived from the simulation, never invented. Movement and
     * sickness are recorded; stillness is the observed time since the last movement; diet comes from the lineage. */
    const L = (a.sp && a.sp.L) || {}, limbs = L.limbs | 0, diet = a.sp && a.sp.diet;
    /* A finned body is swimming whenever it is in the water, moving or hovering: it is not standing on anything.
     * A winged body is flying only while it moves; at rest it is perched. */
    const flying = limbs === 3 && moving, swimming = limbs === 1;
    const resting = sick || (!moving && st.still > 3);
    const grazing = !resting && !moving && diet === 'herb'; // a resting animal is not browsing
    const effort = sick ? 0 : clamp(a.thrust === undefined ? 0 : a.thrust, 0, 1);
    const behaviour = sick ? 'Resting (sick)' : resting ? 'Resting' : grazing ? 'Feeding'
      : flying ? 'Flying' : swimming ? 'Swimming'
        : moving ? (effort > 0.55 ? 'Running' : 'Walking') : 'Standing';
    const w = patchToWorld(a.x, a.y), ground = win ? heightAtWorld(win, w.x, w.z) : 0;
    /* M5 R2 (B2): a body in the water is at the waterline, not on the seabed.
     *
     * The reported defect: animals at the shoreline read as sticks with limbs passing through the water. The cause was
     * arithmetic, not art — the pose took the terrain height, and under the sea that height is the seabed, so a body in
     * shallow water was drawn several metres below the surface the water mesh is at. Nothing here invents a habitat: the
     * waterline is the height the renderer already draws the sea at, and the recorded behaviour still decides whether a
     * body is Swimming, Walking or Standing. A finned body sits *in* the water; anything else that has waded in stands on
     * the bottom of it with its body clear of the surface, which is what shallow water looks like. */
    const wet = ground < WATER_Y;
    const bob = swimming && wet ? Math.sin((st.phase || 0) * 0.9) * BODY_BOB : 0;
    const y = bodyY(ground, swimming) + bob;
    return {
      id: a.id, x: w.x, z: w.z, y, wet, yaw: -(a.th || 0), phase: st.phase,
      effort, moving, grazing, resting, flying, swimming, still: st.still || 0,
      turn, behaviour, visible: patchVisible(a.x, a.y), sick: !!a.sick, alive: !!a.alive
    };
  }

  /* ---- behaviour weights: which presentation state is showing, and how far it has eased ----------------
   * The simulation says what the animal is doing; these weights say how much of each pose is on screen. A state change
   * is eased over about a fifth of a second by the renderer, so a walk becomes a rest instead of snapping between them.
   * The weights carry no behaviour of their own: at rest they describe the state the record already reported. */
  const WKEYS = ['walk', 'run', 'graze', 'rest', 'fly', 'swim'];
  function behaviourTargets(pose) {
    const p = pose || {}, moving = !!p.moving;
    const movingOnGround = moving && !p.flying && !p.swimming;
    return {
      walk: movingOnGround ? 1 : 0,
      run: movingOnGround && (p.effort || 0) > 0.55 ? 1 : 0,
      graze: p.grazing ? 1 : 0, rest: p.resting ? 1 : 0,
      fly: p.flying ? 1 : 0, swim: p.swimming ? 1 : 0
    };
  }
  /** Ease the displayed weights toward the target. `span` is the crossing time in seconds. */
  function easeWeights(cur, target, dt, span) {
    const k = clamp((dt || 0.016) / (span || 0.22), 0, 1), out = {};
    for (const n of WKEYS) {
      const have = cur && Number.isFinite(cur[n]) ? cur[n] : 0, want = target && target[n] ? 1 : 0;
      out[n] = have + (want - have) * k;
    }
    return out;
  }

  // ---- observation: what the player is looking at, in the record's own terms --------------------------------
  /* Display names for the recorded levels. They mirror sim.js's upgrade tables so the panel speaks the same words the
   * designer does; t_m3r2_biology checks the ranges, so a new level in the simulation cannot silently fall back. */
  const LEVELS = {
    plant: {
      roots: ['no roots', 'rhizoids', 'short roots', 'long roots', 'taproot'],
      stem: ['no stem', 'veined stem', 'woody stem', 'trunk'],
      branches: ['no branches', 'one branch', 'two branches', 'three branches', 'full crown'],
      leaves: ['green surface', 'microphylls', 'megaphylls'],
      repro: ['spores', 'seeds', 'flowers', 'fruit']
    },
    fungus: {
      roots: ['surface threads', 'short threads', 'long threads', 'deep web'],
      stalk: ['no stalk', 'short stalk', 'tall stalk'],
      cap: ['no cap', 'button cap', 'broad cap', 'gilled cap'],
      digest: ['simple enzymes', 'strong enzymes', 'wood rot']
    },
    animal: {
      limbs: ['no limbs', 'fins', 'legs', 'wings'],
      ends: ['plain tips', 'feet', 'hooves', 'hands'],
      tail: ['no tail', 'tail', 'grasping tail'],
      reach: ['plain mouth', 'beak', 'trunk', 'grasping arms'],
      breath: ['gills', 'lungs'],
      eyes: ['no eyes', 'pinhole eye', 'complex eye'],
      skin: ['thin skin', 'scales', 'fur'],
      size: ['small', 'medium', 'large'],
      brain: ['nerve net', 'ganglia', 'small brain', 'large brain'],
      social: ['solitary', 'family groups', 'herds and packs', 'bands']
    }
  };
  const TRAIT_ORDER = {
    animal: ['limbs', 'ends', 'reach', 'tail', 'eyes', 'skin', 'size'],
    fungus: ['stalk', 'cap', 'roots', 'digest'],
    plant: ['stem', 'branches', 'leaves', 'repro']
  };
  function traitWords(sp) {
    if (!sp) return [];
    const kind = sp.animal ? 'animal' : sp.fungus ? 'fungus' : 'plant';
    const L = sp.L || {}, tab = LEVELS[kind], out = [];
    for (const k of TRAIT_ORDER[kind]) {
      const names = tab[k]; if (!names) continue;
      const v = L[k];
      if (v === undefined || v === null) continue;
      const word = names[clamp(v | 0, 0, names.length - 1)];
      if (word) out.push(word);
    }
    return out;
  }
  /** The record behind one organism, as the observation panel shows it. Presentation never adds a trait to it. */
  function organismRecord(sp, pose) {
    if (!sp) return null;
    const kind = sp.animal ? 'animal' : sp.fungus ? 'fungus' : 'plant';
    const kingdom = kind === 'animal' ? 'Animal' : kind === 'fungus' ? 'Fungus' : 'Plant';
    const how = kind === 'animal'
      ? [sp.land === false ? 'water' : 'land', sp.diet === 'carn' ? 'carnivore' : sp.diet === 'herb' ? 'herbivore' : sp.diet === 'omni' ? 'omnivore' : ''].filter(Boolean).join(' ')
      : kind === 'fungus'
        ? (sp.mode === 'myco' ? 'mycorrhizal' : sp.mode === 'para' ? 'parasitic' : 'decomposer')
        : (sp.leafType && sp.leafType !== 'broad' ? sp.leafType + ' leaf' : 'broad leaf') + ' · ' + ((sp.g && sp.g.h) > 0.5 ? 'tall' : 'low');
    return {
      kind, kingdom, id: sp.id, name: sp.name || kingdom, form: how,
      behaviour: pose ? pose.behaviour : (kind === 'animal' ? 'Not in view' : 'Rooted'),
      traits: traitWords(sp), detail: how,
      lineage: { id: sp.id, name: sp.name || kingdom, kingdom, diet: sp.diet || null, size: sp.size === undefined ? null : sp.size }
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
    SIZE, WINDOW_CELLS, TERRAIN_H, PATCH_W, PATCH_H, CROP, FLAT_R, WATER_Y, BODY_BOB, bodyY, GROUND,
    clamp, lerp, smooth, mix, rgb, hash, hash2, wrapDelta, wrapAngle,
    biomeProfile,
    elevAt, heightAtCell, worldY, terrainWindow, heightAtWorld, gridAt, reliefWindow, reliefKey,
    patchToWorld, patchVisible,
    presentSpecies, surfaceStructureKey, surfaceEcologyKey,
    placeVegetation, placeFungi, standCentres, clusteredScatter,
    modelSpec, plantDescriptor, fungusDescriptor, animalDescriptor, canopyOf,
    silhouette, silhouetteDiff,
    agentState, agentPose, behaviourTargets, easeWeights, WKEYS,
    LEVELS, TRAIT_ORDER, traitWords, organismRecord, fidelityRows,
    TIERS, tierProfile, BUDGETS, budget, budgetSums
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DSurface = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
