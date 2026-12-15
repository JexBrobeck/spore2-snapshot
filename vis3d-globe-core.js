/* vis3d-globe-core.js — T43 (VISUAL-001 / VIEW-CONTRACT.md): the pure maths behind the better globe and the one camera.
 *
 * Contract — Owns: the globe's relief radius, bilinear sampling of the recorded 144x72 grid, the colour, roughness,
 * cloud and night-light pixels the globe textures are filled from, a fixed star field, and the camera levels by
 * altitude. Reads: a planet's recorded arrays (elev, biome, ice, cloud, flow, plank, settlements) and the biome table.
 * Writes: nothing. No DOM, no Three.js, no simulation steps, no planet RNG: every cosmetic grain comes from a fixed
 * integer hash, so the same planet always looks the same and looking never changes it.
 *
 * Sub-cell detail here is reconstructed for looks only. It never moves a cell across sea level and is never reported
 * as data: at every cell centre the land/sea class and the colour are exactly the cell's own.
 *
 * Loaded by vis3d.js as a side-effect import (it publishes window.Vis3DGlobe) and by node tests through require.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (i, W) => ((i % W) + W) % W;

  /** Relief on the globe: 9000 m of land is 2.2 % of the radius; the sea surface stays at radius 1. */
  const RELIEF = 0.022, RELIEF_M = 9000;
  function reliefRadius(metres) { return 1 + RELIEF * Math.max(0, metres) / RELIEF_M; }

  /** Camera levels by altitude above the ground, in planet radii (VIEW-CONTRACT.md section 2). */
  const LEVELS = Object.freeze({ system: 7, region: 1.0, ground: 0.27, hysteresis: 0.08 });
  function levelForAltitude(h, prev) {
    const up = 1 + LEVELS.hysteresis, dn = 1 - LEVELS.hysteresis;
    const base = h > LEVELS.system ? 'system' : h >= LEVELS.region ? 'globe' : h >= LEVELS.ground ? 'region' : 'ground';
    if (!prev || prev === base) return base;
    /* stay where we are while h is inside the band round the boundary we would cross */
    const edges = { system: LEVELS.system, globe: [LEVELS.system, LEVELS.region], region: [LEVELS.region, LEVELS.ground], ground: LEVELS.ground };
    if (prev === 'system') return h > LEVELS.system * dn ? 'system' : base;
    if (prev === 'ground') return h < LEVELS.ground * up ? 'ground' : base;
    const [hi, lo] = edges[prev];
    return h <= hi * up && h >= lo * dn ? prev : base;
  }

  /** Longitude and latitude (radians) to fractional cell-centre coordinates: (i, j) integers are cell centres. */
  function cellCoord(lon, lat, W, H) {
    return { ci: (lon + Math.PI) / TAU * W - 0.5, cj: (Math.PI / 2 - lat) / Math.PI * H - 0.5 };
  }
  /** The four cells round a fractional centre coordinate and their weights. Longitude wraps; latitude clamps. */
  function corners(ci, cj, W, H, out) {
    const i0 = Math.floor(ci), j0 = Math.floor(cj), ti = ci - i0, tj = cj - j0;
    const a = wrap(i0, W), b = wrap(i0 + 1, W), r0 = clamp(j0, 0, H - 1), r1 = clamp(j0 + 1, 0, H - 1);
    out[0] = r0 * W + a; out[1] = r0 * W + b; out[2] = r1 * W + a; out[3] = r1 * W + b;
    out[4] = (1 - ti) * (1 - tj); out[5] = ti * (1 - tj); out[6] = (1 - ti) * tj; out[7] = ti * tj;
    return out;
  }
  /** Bilinear value of a per-cell array at a fractional cell-centre coordinate. */
  function sample(arr, ci, cj, W, H) {
    const c = corners(ci, cj, W, H, SCR);
    return (arr[c[0]] || 0) * c[4] + (arr[c[1]] || 0) * c[5] + (arr[c[2]] || 0) * c[6] + (arr[c[3]] || 0) * c[7];
  }
  const SCR = new Float64Array(8);

  /** One colour for a grid cell, following the same rules as the 2D surface layer (closeview.js drawView). */
  function cellColour(P, biomes, k, out) {
    const b = biomes && biomes[P.biome[k]];
    const c = b && b.color ? b.color : [120, 120, 120];
    let r = c[0], g = c[1], bl = c[2];
    const land = P.elev[k] > 0;
    if (!land) {
      const dep = Math.min(1, Math.max(0, -P.elev[k] / 5000));
      r *= 1.12 - 0.3 * dep; g *= 1.12 - 0.28 * dep; bl *= 1.08 - 0.2 * dep;
      if (P.plank) { const v = P.plank[k] || 0; r = 14 + 30 * v; g = 40 + 130 * v; bl = 84 + 40 * v; }
    } else if (P.flow && P.flow[k] > 6000) {
      const a = Math.min(0.9, 0.35 + 0.55 * Math.log10(P.flow[k] / 6000));
      r += (52 - r) * a; g += (120 - g) * a; bl += (190 - bl) * a;
    }
    const ice = (P.ice ? P.ice[k] : 0) * (land ? 0.85 : 0.9);
    r += (238 - r) * ice; g += (243 - g) * ice; bl += (247 - bl) * ice;
    out[0] = r; out[1] = g; out[2] = bl;
    return out;
  }
  function cellColours(P, biomes) {
    const n = P.W * P.H, cc = new Float32Array(n * 3), t = [0, 0, 0];
    for (let k = 0; k < n; k++) { cellColour(P, biomes, k, t); cc[k * 3] = t[0]; cc[k * 3 + 1] = t[1]; cc[k * 3 + 2] = t[2]; }
    return cc;
  }

  /** Deterministic 0..1 from two integers and a seed. The only randomness the globe uses. */
  function hash2(x, y, seed) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 0x27d4eb2d);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  /** A tileable grain: value-noise octaves on an n x n tile that wraps on both axes. Built once, reused for every planet. */
  function grainTile(n, seed) {
    const out = new Float32Array(n * n);
    let amp = 0.5, tot = 0;
    for (let oct = 0, cells = 8; oct < 4; oct++, cells *= 2, amp *= 0.5) {
      const step = n / cells;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / step, fy = y / step, x0 = Math.floor(fx), y0 = Math.floor(fy);
        const sx = smooth(0, 1, fx - x0), sy = smooth(0, 1, fy - y0);
        const h = (a, b) => hash2(wrap(a, cells), wrap(b, cells), seed + oct * 131);
        const v = (h(x0, y0) * (1 - sx) + h(x0 + 1, y0) * sx) * (1 - sy) + (h(x0, y0 + 1) * (1 - sx) + h(x0 + 1, y0 + 1) * sx) * sy;
        out[y * n + x] += v * amp;
      }
      tot += amp;
    }
    for (let q = 0; q < out.length; q++) out[q] /= tot;
    return out;
  }

  /**
   * One point of the globe's surface at a fractional cell-centre coordinate: the bilinear elevation decides land or
   * sea (so coastlines follow the recorded heights), and the colour blends only the corners of the same class, so sea
   * blue never bleeds into land. At a cell centre this returns the cell's own class and colour exactly.
   */
  function surfacePoint(P, cc, ci, cj, out) {
    const W = P.W, H = P.H, c = corners(ci, cj, W, H, SCR2);
    const e = P.elev[c[0]] * c[4] + P.elev[c[1]] * c[5] + P.elev[c[2]] * c[6] + P.elev[c[3]] * c[7];
    const land = e > 0;
    let r = 0, g = 0, b = 0, ws = 0;
    for (let q = 0; q < 4; q++) {
      const k = c[q], w = c[4 + q];
      if ((P.elev[k] > 0) !== land || !(w > 0)) continue;
      r += cc[k * 3] * w; g += cc[k * 3 + 1] * w; b += cc[k * 3 + 2] * w; ws += w;
    }
    if (!(ws > 0)) { const k = c[0]; r = cc[k * 3]; g = cc[k * 3 + 1]; b = cc[k * 3 + 2]; ws = 1; }
    out.r = r / ws; out.g = g / ws; out.b = b / ws; out.e = e; out.land = land;
    out.ice = P.ice ? P.ice[c[0]] * c[4] + P.ice[c[1]] * c[5] + P.ice[c[2]] * c[6] + P.ice[c[3]] * c[7] : 0;
    return out;
  }
  const SCR2 = new Float64Array(8);

  /**
   * The globe's colour and roughness pixels (w x h, equirectangular, row 0 at the north pole: the layout three.js's
   * sphere UVs read once the mesh is turned to match spherePointFromCell). grain is a grainTile; gn its side.
   */
  function globePixels(P, biomes, w, h, grain, gn) {
    const rgba = new Uint8ClampedArray(w * h * 4), rough = new Uint8ClampedArray(w * h * 4);
    globeRows(P, cellColours(P, biomes), w, h, grain, gn, 0, h, rgba, rough);
    return { rgba, rough };
  }
  /** Rows y0..y1-1 of globePixels into existing buffers, so a rebuild can be spread over several frames. */
  function globeRows(P, cc, w, h, grain, gn, y0, y1, rgba, rough) {
    const W = P.W, H = P.H, pt = {};
    for (let y = y0; y < y1; y++) {
      const cj = (y + 0.5) / h * H - 0.5;
      for (let x = 0; x < w; x++) {
        const ci = (x + 0.5) / w * W - 0.5;
        surfacePoint(P, cc, ci, cj, pt);
        const n = grain ? grain[(y % gn) * gn + (x % gn)] - 0.5 : 0;
        let r = pt.r, g = pt.g, b = pt.b;
        if (pt.land) {
          const f = 1 + 0.16 * n; r *= f; g *= f; b *= f;
        } else {
          const sh = smooth(-450, 0, pt.e) * (1 - pt.ice) * 0.45; // shallow shelf water reads lighter and greener
          r += (r * 1.25 + 8 - r) * sh; g += (g * 1.3 + 26 - g) * sh; b += (b * 1.15 + 22 - b) * sh;
          const f = 1 + 0.05 * n; r *= f; g *= f; b *= f;
        }
        const o = (y * w + x) * 4;
        rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = 255;
        const ro = pt.land ? 242 : 74 + 168 * clamp(pt.ice, 0, 1); // open water is glossy, land and sea ice are matte
        rough[o] = ro; rough[o + 1] = ro; rough[o + 2] = ro; rough[o + 3] = 255;
      }
    }
  }

  /** Cloud cover as grey pixels (alphaMap reads the green channel): bilinear cover broken up by the grain. */
  function cloudPixels(P, w, h, grain, gn) {
    const rgba = new Uint8ClampedArray(w * h * 4);
    cloudRows(P, w, h, grain, gn, 0, h, rgba);
    return rgba;
  }
  function cloudRows(P, w, h, grain, gn, y0, y1, rgba) {
    const W = P.W, H = P.H;
    if (!P.cloud) return;
    for (let y = y0; y < y1; y++) {
      const cj = (y + 0.5) / h * H - 0.5;
      for (let x = 0; x < w; x++) {
        const ci = (x + 0.5) / w * W - 0.5, c = sample(P.cloud, ci, cj, W, H);
        const n = grain ? grain[((y * 3) % gn) * gn + ((x * 3 + 17) % gn)] - 0.5 : 0;
        const a = Math.round(255 * 0.92 * smooth(0.18, 0.88, clamp(c, 0, 1) + 0.55 * n));
        const o = (y * w + x) * 4;
        rgba[o] = a; rgba[o + 1] = a; rgba[o + 2] = a; rgba[o + 3] = 255;
      }
    }
  }

  /** Night lights: a warm glow round each settlement, larger for a higher tier. Black everywhere else. */
  function lightPixels(P, w, h) {
    const acc = new Float32Array(w * h), W = P.W, H = P.H, cellPx = w / W;
    for (const st of P.settlements || []) {
      if (!(st.k >= 0)) continue;
      const i = st.k % W, j = (st.k / W) | 0, cx = (i + 0.5) / W * w, cy = (j + 0.5) / H * h;
      const tier = clamp(st.tier || 1, 1, 6), rad = cellPx * (0.22 + 0.1 * tier), amp = 0.45 + 0.12 * tier;
      const R = Math.ceil(rad * 2.5);
      for (let dy = -R; dy <= R; dy++) {
        const y = Math.floor(cy + dy); if (y < 0 || y >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const x = wrap(Math.floor(cx + dx), w), ddx = x + 0.5 - cx, ddy = y + 0.5 - cy;
          const ex = Math.abs(ddx) > w / 2 ? w - Math.abs(ddx) : ddx;
          acc[y * w + x] += amp * Math.exp(-(ex * ex + ddy * ddy) / (2 * rad * rad));
        }
      }
    }
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let q = 0; q < acc.length; q++) {
      const v = 1 - Math.exp(-acc[q] * 1.6), o = q * 4;
      rgba[o] = 255 * v; rgba[o + 1] = 196 * v; rgba[o + 2] = 118 * v; rgba[o + 3] = 255;
    }
    return rgba;
  }

  /** A fixed star field: positions on a sphere of the given radius and a grey level each. Same stars every visit. */
  function starField(n, radius) {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let q = 0; q < n; q++) {
      const u = hash2(q, 1, 77), v = hash2(q, 2, 77), m = hash2(q, 3, 77);
      const z = 2 * u - 1, a = TAU * v, s = Math.sqrt(1 - z * z);
      pos[q * 3] = radius * s * Math.cos(a); pos[q * 3 + 1] = radius * z; pos[q * 3 + 2] = radius * s * Math.sin(a);
      const lum = 0.25 + 0.75 * Math.pow(m, 3), warm = hash2(q, 4, 77) - 0.5;
      col[q * 3] = lum * (1 + 0.12 * warm); col[q * 3 + 1] = lum; col[q * 3 + 2] = lum * (1 - 0.12 * warm);
    }
    return { pos, col };
  }

  /**
   * Relief for one vertex direction (unit x, y, z in the spherePointFromCell frame): the displaced radius and a shading
   * normal. The normal is taken from the height field itself, so the two copies of a vertex on the texture seam get the
   * same normal and no seam of light shows. gain steepens the shading only, not the silhouette.
   */
  function reliefVertex(P, x, y, z, gain, out) {
    const W = P.W, H = P.H, lat = Math.asin(clamp(y, -1, 1)), lon = Math.atan2(x, z);
    const rAt = (lo, la) => { const c = cellCoord(lo, la, W, H); return 1 + (reliefRadius(sample(P.elev, c.ci, c.cj, W, H)) - 1) * gain; };
    out.r = reliefRadius(sample(P.elev, (lon + Math.PI) / TAU * W - 0.5, (Math.PI / 2 - lat) / Math.PI * H - 0.5, W, H));
    const la = clamp(lat, -1.55, 1.55), eps = 0.6 * Math.PI / H, cl = Math.cos(la);
    const r0 = rAt(lon, la), rE = rAt(lon + eps / cl, la), rN = rAt(lon, la + eps);
    /* surface normal of r(lon, lat) on a sphere: n = u - (dr/dEast) e - (dr/dNorth) nrth, slopes per unit arc */
    const sE = (rE - r0) / (eps * r0), sN = (rN - r0) / (eps * r0);
    const ux = cl * Math.sin(lon), uy = Math.sin(la), uz = cl * Math.cos(lon);
    const ex = Math.cos(lon), ey = 0, ez = -Math.sin(lon);
    const nx = -Math.sin(la) * Math.sin(lon), ny = cl, nz = -Math.sin(la) * Math.cos(lon);
    let a = ux - sE * ex - sN * nx, b = uy - sE * ey - sN * ny, c = uz - sE * ez - sN * nz;
    const len = Math.hypot(a, b, c) || 1;
    out.nx = a / len; out.ny = b / len; out.nz = c / len;
    return out;
  }

  const api = { RELIEF, RELIEF_M, LEVELS, reliefRadius, levelForAltitude, cellCoord, sample, cellColour, cellColours, hash2, grainTile, surfacePoint, globePixels, globeRows, cloudPixels, cloudRows, lightPixels, starField, reliefVertex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DGlobe = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
