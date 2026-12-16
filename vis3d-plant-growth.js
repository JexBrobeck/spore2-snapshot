/* vis3d-plant-growth.js — T45 (VISIBLE-001, CLAUDE-R500): the growth grammar that draws 3D trees and plants.
 *
 * Contract — Owns: one species' deterministic growth graph (tapered segments, join knots, leaf sheets, berries, mound
 * cap; T50 adds fungus bodies: stalk, domed cap, gill disc, fringe blades) for a tier, and its exact triangle count. Reads: a species record (L traits, g.h, colour, leafType, id) and a
 * tier name. Writes: nothing. No RNG, no DOM, no Three.js, no simulation state. Node-testable (tests/t_t45_plant_growth.js).
 * Drawing only: the simulation, placement (placeVegetation) and recorded cover are untouched.
 *
 * Look (T42 option B, astra's SPEC-LIFE growth grammar): every growth segment is a tapered prism; each growth interval
 * is its own band with a small lip at the join so the joins stay visible up close; branch junctions carry a small
 * polyhedron knot; leaves are folded kite sheets or needles fanned from the tips. At distance (mid, low tiers) the
 * prisms lose sides and bands, knots drop, leaves thin out: simple facets, the same silhouette.
 */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = c => [clamp(c[0] | 0, 0, 255), clamp(c[1] | 0, 0, 255), clamp(c[2] | 0, 0, 255)];
  function hash(seed, n) {
    let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(n | 0, 0xc2b2ae35);
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  }
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const sph = (az, tilt) => [Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az)];
  const GOLD = 2.399963229728653; // golden angle: branch and leaf azimuths never line up

  /* Tier detail. high = near the camera, mid, low = distant. The test checks the resulting triangle ceilings against
     the declared vegetation budgets for the maximum instance count of each tier. */
  const LOD = {
    high: { trunkSides: 5, branchSides: 4, twigSides: 3, trunkBands: 3, branchBands: 2, twigBands: 1, knots: true,
      twigs: true, tipSheets: 2, branchSheets: 1, needlesTip: 2, needlesBranch: 1, berriesMax: 3, moundSides: 6, blades: 7,
      stalkSides: 5, stalkBands: 2, capSides: 8, fringe: 6 },
    mid: { trunkSides: 4, branchSides: 4, twigSides: 3, trunkBands: 2, branchBands: 1, twigBands: 1, knots: true,
      twigs: true, tipSheets: 1, branchSheets: 1, needlesTip: 1, needlesBranch: 1, berriesMax: 2, moundSides: 6, blades: 5,
      stalkSides: 4, stalkBands: 2, capSides: 6, fringe: 4 },
    low: { trunkSides: 4, branchSides: 3, twigSides: 3, trunkBands: 1, branchBands: 1, twigBands: 1, knots: false,
      twigs: false, tipSheets: 1, branchSheets: 1, needlesTip: 1, needlesBranch: 1, berriesMax: 1, moundSides: 5, blades: 4,
      stalkSides: 4, stalkBands: 1, capSides: 5, fringe: 0 }
  };
  const leafKind = type => ({ broad: 'broad', deciduous: 'broad', needle: 'needle', blade: 'blade', succulent: 'succulent', drip: 'drip' }[type] || 'broad');
  /* Folded kite sheet proportions per leaf kind: tilt from vertical (radians), length and width against the base leaf length. */
  const SHEET = {
    broad: { tilt: [0.85, 1.25], len: 1.0, width: 0.55 },
    blade: { tilt: [0.25, 0.50], len: 1.15, width: 0.24 },
    drip: { tilt: [1.70, 1.95], len: 1.25, width: 0.36 },
    succulent: { tilt: [0.55, 0.80], len: 0.70, width: 0.50 }
  };

  function addSeg(G, a, b, ra, rb, bands, sides, color) {
    G.segments.push({ a: a.slice(), b: b.slice(), ra, rb, bands, sides, color: color.slice() });
    G.triangles += bands * sides * 2;
  }
  function addKnot(G, p, r, color) {
    G.knots.push({ p: p.slice(), r, color: color.slice() });
    G.triangles += 8;
  }
  function addCap(G, p, r, sides, color, h) {
    G.caps.push(h === undefined ? { p: p.slice(), r, sides, color: color.slice() } : { p: p.slice(), r, sides, color: color.slice(), h });
    G.triangles += sides;
  }
  function addBerry(G, p, r, color) {
    G.berries.push({ p: p.slice(), r, color: color.slice() });
    G.triangles += 8;
  }
  /* One leaf cluster: n sheets fanned around azimuth az0; needles are 3-sided spikes, other kinds folded kites. */
  function cluster(G, p, az0, n, leafLen, R, i0) {
    const kind = G.leafType;
    for (let j = 0; j < n; j++) {
      const az = az0 + j * GOLD + (R(i0 + j) - 0.5) * 0.5;
      if (kind === 'needle') {
        G.sheets.push({ kind: 'needle', p: p.slice(), dir: sph(az, 0.5 + 0.4 * R(i0 + 20 + j)),
          len: leafLen * (1.15 + 0.3 * R(i0 + 40 + j)), width: leafLen * 0.1, color: G.leafColor.slice() });
        G.triangles += 3;
      } else {
        const pr = SHEET[kind];
        const len = leafLen * pr.len * (0.9 + 0.25 * R(i0 + 80 + j));
        G.sheets.push({ kind, p: p.slice(), dir: sph(az, lerp(pr.tilt[0], pr.tilt[1], R(i0 + 60 + j))),
          len, width: len * pr.width * (0.9 + 0.2 * R(i0 + 100 + j)), color: G.leafColor.slice() });
        G.triangles += 2;
      }
    }
  }
  function berries(G, repro, lod, anchors, size, smallOnly) {
    const n = repro >= 3 ? Math.min(3, lod.berriesMax) : (!smallOnly && repro >= 2 ? 1 : 0);
    for (let i = 0; i < n && i < anchors.length; i++)
      addBerry(G, anchors[i], size * (i === 0 ? 0.042 : 0.03), i === 0 ? [232, 180, 190] : [210, 96, 70]);
  }

  function tree(G, L, size, lod, R, seed) {
    const wood = G.woodColor, trunkH = size * 0.78, trunkR = size * 0.075;
    const base = [0, 0, 0], top = [(R(1) - 0.5) * size * 0.08, trunkH, (R(2) - 0.5) * size * 0.08];
    addSeg(G, base, top, trunkR, trunkR * 0.6, lod.trunkBands, lod.trunkSides, wood);
    const nb = clamp(L.branches, 2, 4), leafLen = size * 0.21;
    const anchors = [[top[0], top[1] + size * 0.04, top[2]]];
    for (let i = 0; i < nb; i++) {
      const f = clamp(0.55 + 0.38 * ((i + 0.5 + 0.4 * (R(10 + i) - 0.5)) / nb), 0.42, 0.95);
      const at = lerp3(base, top, f), a = i * GOLD + seed * 0.37;
      const tilt = 0.80 + 0.25 * R(20 + i), len = size * (0.36 - 0.13 * f) * (0.9 + 0.2 * R(30 + i));
      const dir = sph(a, tilt), end = add(at, mul(dir, len));
      addSeg(G, at, end, trunkR * 0.5, trunkR * 0.24, lod.branchBands, lod.branchSides, wood);
      if (lod.knots) addKnot(G, at, trunkR * 0.68, wood);
      anchors.push(add(end, mul(dir, size * 0.03)));
      if (lod.twigs) {
        const a2 = a + (i % 2 ? -1 : 1) * (0.6 + 0.9 * R(40 + i));
        const dir2 = sph(a2, tilt + 0.38), end2 = add(end, mul(dir2, len * 0.52));
        addSeg(G, end, end2, trunkR * 0.24, trunkR * 0.1, lod.twigBands, lod.twigSides, wood);
        anchors.push(add(end2, mul(dir2, size * 0.025)));
        cluster(G, end2, a2, G.leafType === 'needle' ? lod.needlesTip : lod.tipSheets, leafLen, R, 300 + i * 40);
        cluster(G, end, a, G.leafType === 'needle' ? lod.needlesBranch : lod.branchSheets, leafLen * 0.9, R, 500 + i * 40);
      } else {
        cluster(G, end, a, G.leafType === 'needle' ? lod.needlesBranch : lod.branchSheets, leafLen, R, 300 + i * 40);
      }
    }
    berries(G, L.repro, lod, anchors, size, false);
  }

  function shrub(G, L, size, lod, R, seed) {
    const wood = G.woodColor, ns = clamp(L.branches < 1 ? 1 : L.branches, 1, 3), stemR = size * 0.055, leafLen = size * 0.19;
    const bands = lod.trunkBands > 1 ? 2 : 1, anchors = [];
    if (lod.knots) addKnot(G, [0, stemR * 0.9, 0], stemR * 1.15, wood);
    for (let i = 0; i < ns; i++) {
      const a = i * GOLD + seed * 0.41, tilt = 0.38 + 0.28 * R(10 + i);
      const len = size * 0.5 * (0.85 + 0.3 * R(20 + i)), dir = sph(a, tilt), end = mul(dir, len);
      addSeg(G, [0, 0, 0], end, stemR, stemR * 0.36, bands, lod.branchSides, wood);
      anchors.push(add(end, mul(dir, size * 0.025)));
      if (lod.twigs) {
        const a2 = a + (i % 2 ? 1 : -1) * (0.7 + 0.6 * R(30 + i)), dir2 = sph(a2, tilt + 0.45);
        const from = lerp3([0, 0, 0], end, 0.55), tip = add(from, mul(dir2, len * 0.5));
        addSeg(G, from, tip, stemR * 0.5, stemR * 0.2, lod.twigBands, lod.twigSides, wood);
        anchors.push(tip);
        cluster(G, tip, a2, G.leafType === 'needle' ? lod.needlesTip : lod.tipSheets, leafLen, R, 300 + i * 40);
      }
      cluster(G, end, a, G.leafType === 'needle' ? lod.needlesBranch : lod.branchSheets, leafLen, R, 500 + i * 40);
    }
    berries(G, L.repro, lod, anchors, size, false);
  }

  function herb(G, L, size, lod, R, seed) {
    const h = size * 0.55, r0 = size * 0.045, leafLen = size * 0.16;
    const base = [0, 0, 0], top = [(R(1) - 0.5) * size * 0.12, h, (R(2) - 0.5) * size * 0.12];
    addSeg(G, base, top, r0, r0 * 0.55, lod.trunkBands > 1 ? 2 : 1, lod.branchSides, G.stemColor);
    const anchors = [add(top, [0, size * 0.03, 0])];
    if (L.leaves > 0) {
      cluster(G, lerp3(base, top, 0.55), seed * 0.37, G.leafType === 'needle' ? lod.needlesBranch : 1, leafLen, R, 300);
      cluster(G, top, seed * 0.37 + GOLD, G.leafType === 'needle' ? lod.needlesTip : lod.tipSheets, leafLen, R, 400);
    }
    berries(G, L.repro, lod, anchors, size, true);
  }

  function rosette(G, size, lod, R, seed) {
    const leafLen = size * 0.26;
    if (lod.knots) addKnot(G, [0, size * 0.05, 0], size * 0.055, G.stemColor);
    cluster(G, [0, size * 0.04, 0], seed * 0.37, lod.blades, leafLen, R, 300);
  }

  function mat(G, size, lod, R, seed) {
    const r = size * 0.34, topR = size * 0.22, h = size * 0.11, p = [0, h, 0];
    addSeg(G, [0, -0.02, 0], p, r, topR, 1, lod.moundSides, G.color);
    addCap(G, p, topR, lod.moundSides, G.color);
    const n = lod.twigs ? (lod.branchBands > 1 ? 4 : 3) : 2, len = size * 0.22;
    for (let j = 0; j < n; j++) {
      const az = j * GOLD + seed * 0.37, l = len * (0.85 + 0.3 * R(300 + j));
      G.sheets.push({ kind: 'blade', p: p.slice(), dir: sph(az, 0.35 + 0.3 * R(320 + j)), len: l, width: l * 0.24, color: G.leafColor.slice() });
      G.triangles += 2;
    }
  }

  /**
   * The growth graph of one plant species for a tier. Deterministic: same species record and tier, same graph.
   */
  function plantGrowth(sp, tier) {
    const lod = LOD[tier] || LOD.high;
    const L = Object.assign({ roots: 0, stem: 0, branches: 0, leaves: 0, repro: 0 }, (sp && sp.L) || {});
    const stem = L.stem | 0, leaves = L.leaves | 0;
    const h = clamp((sp && sp.g && sp.g.h) || 0.35, 0.03, 0.95), size = 0.55 + 2.9 * h;
    const col = rgb((sp && sp.color) || [80, 140, 70]);
    const leafCol = rgb(mix(col, [236, 230, 150], 0.18));
    const woodCol = rgb(mix([96, 72, 50], col, 0.16));
    const stemCol = stem >= 2 ? woodCol : rgb(mix(col, [110, 140, 76], 0.45));
    const form = stem <= 0 ? (leaves > 0 ? 'rosette' : 'mat') : stem === 1 ? 'herb' : stem === 2 ? 'shrub' : 'tree';
    const seed = (sp && sp.id) | 0;
    const G = { form, size, tier: LOD[tier] ? tier : 'high', leafType: leafKind(sp && sp.leafType), color: col,
      leafColor: leafCol, woodColor: woodCol, stemColor: stemCol,
      segments: [], knots: [], sheets: [], berries: [], caps: [], triangles: 0 };
    const R = i => hash(seed * 131 + 17, i * 7 + 3);
    if (form === 'tree') tree(G, L, size, lod, R, seed);
    else if (form === 'shrub') shrub(G, L, size, lod, R, seed);
    else if (form === 'herb') herb(G, L, size, lod, R, seed);
    else if (form === 'rosette') rosette(G, size, lod, R, seed);
    else mat(G, size, lod, R, seed);
    return G;
  }

  /* Fungal bodies (T50): the same growth graph language as plants, built from the fungus traits
     L = { roots, stalk, cap, digest } and the species colour. Forms: mat, club, bracket, button, broad, gilled.
     Deterministic from the species id and tier; no RNG, no simulation state. */
  function fungusGrowth(sp, tier) {
    const lod = LOD[tier] || LOD.high;
    const L = Object.assign({ roots: 0, stalk: 0, cap: 0, digest: 0 }, (sp && sp.L) || {});
    const roots = L.roots | 0, stalk = L.stalk | 0, cap = L.cap | 0, digest = clamp(L.digest | 0, 0, 3);
    const h = clamp((sp && sp.g && sp.g.h) || 0.2, 0.03, 0.95), size = 0.55 + 2.9 * h;
    const col = rgb((sp && sp.color) || [150, 120, 110]);
    const stalkCol = rgb(mix([224, 214, 196], col, 0.14));
    const gillCol = rgb(mix([236, 222, 198], col, 0.1));
    const rootCol = rgb(mix(col, [70, 60, 50], 0.45));
    const form = cap <= 0 ? (stalk > 0 ? 'club' : 'mat') : stalk > 0 ? (cap >= 3 ? 'gilled' : cap === 2 ? 'broad' : 'button') : 'bracket';
    const seed = (sp && sp.id) | 0;
    const G = { form, size, tier: LOD[tier] ? tier : 'high', leafType: 'blade', color: col,
      capColor: col, stalkColor: stalkCol, gillColor: gillCol, rootColor: rootCol,
      segments: [], knots: [], sheets: [], berries: [], caps: [], triangles: 0 };
    const R = i => hash(seed * 131 + 17, i * 7 + 3);
    const capSides = lod.capSides, base = [0, 0, 0];
    if (roots > 0 || form === 'mat') {
      const rr = size * (0.13 + 0.05 * roots);
      addSeg(G, [0, -0.02, 0], [0, size * 0.05, 0], rr, rr * 0.6, 1, capSides, rootCol);
    }
    if (form === 'mat') {
      const r = size * 0.34, p = [0, size * 0.11, 0];
      addSeg(G, [0, -0.02, 0], p, r * 0.7, r * 0.5, 1, capSides, rootCol);
      addCap(G, p, r, capSides, col, r * 0.3);
      for (let j = 0; j < digest; j++) {
        const a = j * GOLD + seed * 0.37;
        addKnot(G, [Math.cos(a) * r * 0.45, p[1] + r * 0.34, Math.sin(a) * r * 0.45], r * 0.14, gillCol);
      }
      return G;
    }
    const stalkH = size * (0.42 + 0.07 * stalk) * (form === 'bracket' ? 0.55 : 1);
    const r0 = size * (0.05 + 0.012 * stalk), top = [(R(1) - 0.5) * size * 0.08, stalkH, (R(2) - 0.5) * size * 0.08];
    if (form !== 'bracket') addSeg(G, base, top, r0, r0 * 0.7, lod.stalkBands, lod.stalkSides, stalkCol);
    else addSeg(G, base, top, r0 * 0.8, r0 * 0.55, lod.stalkBands, lod.stalkSides, rootCol);
    if (form === 'club') {
      addKnot(G, [top[0], top[1] + size * 0.06, top[2]], size * 0.14, col);
      if (digest > 0) addKnot(G, [top[0] - size * 0.08, top[1] + size * 0.02, top[2] + size * 0.05], size * 0.07, gillCol);
      return G;
    }
    const r = size * (form === 'gilled' ? 0.52 : form === 'broad' ? 0.46 : form === 'bracket' ? 0.36 : 0.3);
    const cp = form === 'bracket' ? [top[0] + r * 0.55, top[1] + size * 0.05, top[2]] : [top[0], top[1], top[2]];
    addCap(G, cp, r, capSides, col, r * (form === 'gilled' ? 0.42 : form === 'broad' ? 0.34 : form === 'bracket' ? 0.22 : 0.38));
    addCap(G, cp, r * 0.88, capSides, gillCol, -r * 0.16);
    if (form === 'gilled' && lod.fringe > 0) {
      for (let j = 0; j < lod.fringe; j++) {
        const az = j * GOLD + seed * 0.37, dir = sph(az, 1.62 + 0.22 * R(400 + j)), l = r * (0.42 + 0.16 * R(420 + j));
        G.sheets.push({ kind: 'blade', p: [cp[0] + Math.cos(az) * r * 0.86, cp[1] - r * 0.02, cp[2] + Math.sin(az) * r * 0.86],
          dir, len: l, width: l * 0.26, color: gillCol.slice() });
        G.triangles += 2;
      }
    }
    return G;
  }

  /* The largest triangle count any single fungus can take on a tier; the test multiplies it by the tier's fungus cap. */
  function maxFungusTriangles(tier) {
    const traits = [
      { roots: 1, stalk: 3, cap: 3, digest: 2 }, { roots: 1, stalk: 2, cap: 2, digest: 0 },
      { roots: 1, stalk: 2, cap: 1, digest: 0 }, { roots: 1, stalk: 0, cap: 2, digest: 2 },
      { roots: 1, stalk: 2, cap: 0, digest: 1 }, { roots: 1, stalk: 0, cap: 0, digest: 3 }
    ];
    let best = 0;
    for (const L of traits) for (const id of [1, 2, 3])
      best = Math.max(best, fungusGrowth({ id, fungus: true, g: { h: 0.95 }, L, color: [150, 110, 100] }, tier).triangles);
    return best;
  }

  /* The largest triangle count any single plant can take on a tier; the test multiplies it by the tier's instance cap. */
  function maxPlantTriangles(tier) {
    const traits = [
      { stem: 3, branches: 4, leaves: 2, repro: 3 }, { stem: 2, branches: 4, leaves: 2, repro: 3 },
      { stem: 1, branches: 0, leaves: 2, repro: 3 }, { stem: 0, branches: 0, leaves: 2, repro: 0 },
      { stem: 0, branches: 0, leaves: 0, repro: 0 }
    ];
    let best = 0;
    for (const L of traits) for (const leafType of ['broad', 'needle', 'blade', 'succulent', 'drip'])
      best = Math.max(best, plantGrowth({ id: 1, g: { h: 0.95 }, L, leafType, color: [80, 140, 70] }, tier).triangles);
    return best;
  }

  const api = { LOD, SHEET, plantGrowth, leafKind, maxPlantTriangles, fungusGrowth, maxFungusTriangles };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DPlant = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
