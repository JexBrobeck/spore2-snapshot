/* vis3d-geo.js — VISUAL-006 M5.1: a world's surface as the presentation layer renders it.
 *
 * Contract — Owns: the interpolation of the authoritative grid into a continuous surface field, the shading derived from
 * that field (slope, depth, coastal shelf, rivers, ice), and the deterministic material detail that breaks the grid up
 * into something a player can read as terrain. Reads: a planet's arrays (elev, ice, flow, plank, biome, cloud) as plain
 * data, plus the biome palette. Writes: nothing. No THREE, no DOM, no clock, no random: every function is pure and
 * node-testable, so what a test measures is what the texture builder draws.
 *
 * The separation this file exists to keep:
 *   · the simulation decides what is there — which cell is land, how high, how much ice, where a river runs;
 *   · this module decides only how convincingly that is presented — how the boundary between a land cell and a water
 *     cell is drawn, how a slope catches light, how the sea deepens offshore.
 * Nothing here adds a geographic fact. A pixel is land when the interpolated elevation of the recorded field is above
 * sea level; at a cell's own centre the interpolation returns that cell's value exactly, so every recorded land cell is
 * still land and every recorded water cell is still water. The detail noise is a function of the planet's recorded seed
 * and the position it is drawn at; it never moves a coastline, and it is disclosed as material detail, not geography.
 */
export const TAU = Math.PI * 2;

const wrap = (i, n) => ((i % n) + n) % n;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = v => clamp(Number(v) || 0, 0, 1);

/** A stable integer hash, 0 .. 2^32-1. The detail field's only source of variation, so it is the same every load. */
export function hash2(a, b) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2d);
  h ^= h >>> 13;
  return h >>> 0;
}

/** Value noise on a lattice that wraps in longitude: `period` cells around the world, so u = 0 and u = 1 are the same
 *  sample and no seam is possible. Bilinear, deterministic, cheap enough for a texture row. */
export function valueNoise(u, v, period, seed, row) {
  const n = Math.max(2, period | 0);
  const x = u * n, y = v * n;
  const i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0, fy = y - j0;
  const s = (row | 0) * 733 + (seed | 0);
  const a = hash2(s, wrap(i0, n) * 31 + wrap(j0, n) * 131) / 4294967296;
  const b = hash2(s, wrap(i0 + 1, n) * 31 + wrap(j0, n) * 131) / 4294967296;
  const c = hash2(s, wrap(i0, n) * 31 + wrap(j0 + 1, n) * 131) / 4294967296;
  const d = hash2(s, wrap(i0 + 1, n) * 31 + wrap(j0 + 1, n) * 131) / 4294967296;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); // smoothstep: no lattice creases
  const top = a + (b - a) * sx, bot = c + (d - c) * sx;
  return top + (bot - top) * sy; // 0 .. 1
}

/** Two octaves on top of a base: broad patches plus a fine grain. Still wraps. */
export function fbm(u, v, seed, octaves) {
  const n = Math.max(1, octaves | 0);
  let sum = 0, amp = 0.62, norm = 0, period = 9;
  for (let o = 0; o < n; o++) {
    sum += amp * valueNoise(u, v, period, seed + o * 977, o);
    norm += amp;
    amp *= 0.46;
    period *= 2;
  }
  return norm ? sum / norm : 0;
}

/** Bilinear sample of a recorded field at (u, v): u is longitude 0..1 (wraps), v is latitude 0..1 from the north row.
 *  At a cell's centre this returns that cell's value exactly, which is what keeps the coastline honest. */
export function sampleGrid(P, u, v, field) {
  if (!P) return 0;
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  const src = P[field || 'elev'];
  if (!src) return 0;
  const x = (Number(u) || 0) * W - 0.5, y = clamp((Number(v) || 0) * H - 0.5, -0.5, H - 0.5);
  const i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0;
  const j0c = clamp(j0, 0, H - 1), j1c = clamp(j0 + 1, 0, H - 1), fy = clamp(y - j0c, 0, 1);
  const a = src[j0c * W + wrap(i0, W)], b = src[j0c * W + wrap(i0 + 1, W)];
  const c = src[j1c * W + wrap(i0, W)], d = src[j1c * W + wrap(i0 + 1, W)];
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/**
 * A world's biome palette as a per-cell colour field, so the boundary between two biomes can be blended when it is
 * drawn. The biome of a cell is not changed: this is only the colour that cell contributes to the picture.
 */
export function paletteOf(P, biomes) {
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  const pal = new Float32Array(W * H * 3);
  for (let k = 0; k < W * H; k++) {
    const b = biomes && P.biome ? biomes[P.biome[k]] : null;
    const c = b && b.color ? b.color : [120, 120, 120];
    pal[k * 3] = c[0]; pal[k * 3 + 1] = c[1]; pal[k * 3 + 2] = c[2];
  }
  return pal;
}

const _blend = [120, 120, 120];
/** Bilinear blend of that palette at (u, v). Census boundaries drawn as stepped squares read as a broken texture; the
 *  cells that meet there are unchanged, so the blend is a drawing decision, not a new classification. */
export function samplePalette(pal, P, u, v, out) {
  const dst = out || _blend;
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  const x = (Number(u) || 0) * W - 0.5, y = clamp((Number(v) || 0) * H - 0.5, -0.5, H - 0.5);
  const i0 = Math.floor(x), j0 = Math.floor(y), fx = x - i0;
  const j0c = clamp(j0, 0, H - 1), j1c = clamp(j0 + 1, 0, H - 1), fy = clamp(y - j0c, 0, 1);
  for (let ch = 0; ch < 3; ch++) {
    const a = pal[(j0c * W + wrap(i0, W)) * 3 + ch], b = pal[(j0c * W + wrap(i0 + 1, W)) * 3 + ch];
    const c = pal[(j1c * W + wrap(i0, W)) * 3 + ch], d = pal[(j1c * W + wrap(i0 + 1, W)) * 3 + ch];
    dst[ch] = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  return dst;
}

/** Which authoritative cell a position falls in. Used for categorical lookups (biome), never for elevation. */
export function cellIndex(P, u, v) {
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  const i = clamp(Math.floor((Number(u) || 0) * W), 0, W - 1);
  const j = clamp(Math.floor((Number(v) || 0) * H), 0, H - 1);
  return j * W + i;
}

/** Land or water at a position, from the interpolated recorded elevation. The one classification the whole file uses. */
export function landAt(P, u, v) { return sampleGrid(P, u, v, 'elev') > 0; }

/**
 * Elevation gradient over one cell, in recorded units per cell: [east, north].
 *
 * Taken from the interpolated field, not from the cell's own neighbours. A per-cell slope is a constant across the whole
 * cell, and drawn at five times the grid's resolution that constant shows up as a staircase of flat blocks along the
 * cell boundaries — the shading, not the coastline, was what made the first M5 globe look pixelated. Continuous sampling
 * costs two more field reads per pixel and removes the stair-steps.
 */
export function gradient(P, u, v) {
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  const e = sampleGrid(P, u, v, 'elev'), d = 1 / W, dq = 1 / H;
  return [sampleGrid(P, u + d, v, 'elev') - e, sampleGrid(P, u, v - dq, 'elev') - e];
}

/* Shading writes into a caller's buffer. A per-pixel array literal is what made the first version cost a second: at a
 * million pixels the allocations, not the arithmetic, are the price. `mixInto` is the same blend without a new array. */
function mixInto(dst, a, b, t) {
  dst[0] = a[0] + (b[0] - a[0]) * t;
  dst[1] = a[1] + (b[1] - a[1]) * t;
  dst[2] = a[2] + (b[2] - a[2]) * t;
  return dst;
}
const mix3 = (a, b, t) => mixInto([0, 0, 0], a, b, t);

/* The palette the shading writes into. Kept here so a test can ask what colour a 4 km sea is without a canvas. */
export const GEO = Object.freeze({
  deep: [9, 30, 66],
  shelf: [150, 205, 205],
  shallow: [78, 146, 164],
  plankton: [42, 120, 98],
  river: [56, 120, 170],
  riverCore: [138, 186, 214],
  sand: [204, 190, 150],
  rock: [126, 118, 110],
  snow: [238, 243, 247],
  iceSeam: [206, 226, 234]
});

/**
 * One pixel's colour, in 0–255 units, from the recorded field at (u, v).
 * `opts.detail` false gives the plain interpolated surface (used by tests to separate shading from noise).
 */
export function colourAt(P, biomes, u, v, opts, out) {
  const o = opts || {};
  const c = out || [0, 0, 0];
  const elev = sampleGrid(P, u, v, 'elev');
  const lat = (0.5 - v) * Math.PI;
  const k = cellIndex(P, u, v);
  const biome = biomes && P.biome ? biomes[P.biome[k]] : null;
  const seed = Number.isFinite(o.seed) ? o.seed : ((P.p && P.p.seed) | 0);
  const detailOn = o.detail !== false;
  /* The drawn colour of this pixel's ground: the blended palette when the builder supplied one, otherwise the biome's
   * own colour. Either way the pixel's biome is the nearest cell's, unchanged. */
  const base = o.palette ? samplePalette(o.palette, P, u, v) : (biome && biome.color ? biome.color : [120, 120, 120]);
  c[0] = base[0]; c[1] = base[1]; c[2] = base[2];

  if (elev > 0) {
    /* --- land: the biome's own colour, then the shape of the ground --- */
    const g = gradient(P, u, v);
    /* A light from the north-west, the convention a map reader already knows. This is relief shading of the recorded
     * elevation, not a second light in the scene. */
    const relief = clamp((g[1] * 0.8 - g[0] * 0.6) / 420, -1, 1);
    const steep = clamp(Math.hypot(g[0], g[1]) / 700, 0, 1);
    let shade = 1 + relief * 0.24 - steep * 0.12;
    if (elev < 140) mixInto(c, c, GEO.sand, 0.55 * (1 - elev / 140));      // beach / low shore
    if (elev > 2400) mixInto(c, c, GEO.rock, clamp((elev - 2400) / 2600, 0, 0.8));
    const ice = P.ice ? clamp01(sampleGrid(P, u, v, 'ice')) : 0;
    const snowLine = 3000;                                                // elevation-derived, disclosed in the doc
    const snow = Math.max(clamp01((elev - snowLine) / 1400), ice * 0.9);
    if (snow > 0) mixInto(c, c, GEO.snow, clamp01(snow));
    if (detailOn) {
      /* Material detail: a broad periodic tone (two octaves, so it reads as terrain patches rather than as haze) and a
       * one-hash grain per pixel. Both come from the planet's seed; neither moves the coastline and two loads of the same
       * world are identical. Damped toward the poles, where a row of samples covers less ground. */
      const latDamp = Math.min(1, Math.abs(Math.sin(lat)) * 1.6);
      const broad = fbm(u, v, seed, 1) - 0.5; // one octave: the second was indistinguishable and cost half the build
      /* The grain lattice wraps at the same longitude, so the seam stays invisible; +seed keeps two worlds' grains apart. */
      const fine = hash2(seed + wrap((u * 4096) | 0, 4096), (v * 2048) | 0) / 4294967296 - 0.5;
      shade += (broad * 0.13 + fine * 0.09) * latDamp;
      mixInto(c, c, GEO.rock, Math.max(0, broad) * 0.12 * steep);
    }
    /* Rivers: the recorded flow field, drawn where the record has water moving. */
    if (P.flow) {
      const f = sampleGrid(P, u, v, 'flow');
      if (f > 6000) {
        const a = clamp01(0.35 + 0.5 * Math.log10(f / 6000));
        mixInto(c, c, GEO.river, a);
        if (f > 26000) mixInto(c, c, GEO.riverCore, 0.35);
      }
    }
    c[0] *= shade; c[1] *= shade; c[2] *= shade;
  } else {
    /* --- water: depth from the recorded elevation, plankton from the recorded field --- */
    const depth = clamp01(-elev / 5000);
    mixInto(c, GEO.shallow, GEO.deep, Math.sqrt(depth) * 0.75 + depth * 0.25); // a shelf that reads, without a pow() a pixel
    if (-elev < 90) mixInto(c, c, GEO.shelf, 0.5 * (1 + elev / 90)); // the shelf you can see through
    if (P.plank) mixInto(c, c, GEO.plankton, 0.55 * clamp01(sampleGrid(P, u, v, 'plank')));
    if (detailOn) {
      const latDamp = Math.min(1, Math.abs(Math.sin(lat)) * 1.6);
      const broad = fbm(u, v, seed + 31, 2) - 0.5;
      c[0] *= 1 + broad * 0.05 * latDamp; c[1] *= 1 + broad * 0.06 * latDamp; c[2] *= 1 + broad * 0.05 * latDamp;
    }
    /* Sea ice at the recorded cover, strongest where the record already put ice. */
    const ice = P.ice ? clamp01(sampleGrid(P, u, v, 'ice')) : 0;
    if (ice > 0) mixInto(c, c, GEO.iceSeam, ice * 0.85);
  }
  c[0] = clamp(c[0], 0, 255); c[1] = clamp(c[1], 0, 255); c[2] = clamp(c[2], 0, 255);
  return c;
}

/**
 * The whole equirectangular texture, as RGBA bytes: `width` x `height`, row 0 at the north.
 * Returns the pixels and a small summary the evidence file records (land share, river pixels, the cost of the build).
 * One build per planet, never per frame: the caller caches it by the planet's texture key.
 */
/**
 * VISUAL-006 M5 R2: an identity for the *data* a field is drawn from, not for the planet that happens to own it.
 *
 * A cache key that names only the seed and the grid cannot tell two worlds apart when a save is loaded over this one, a
 * world is replaced, or the biome table is edited: the seed can be identical while the arrays underneath it are not, and
 * the texture on screen would then be geography that no longer exists. This walks the five recorded fields the drawing
 * reads, at a stride that keeps the cost near a tenth of a millisecond, and folds them into one short string. It is a
 * fingerprint for cache invalidation, not a checksum for integrity, and it is never shown to the player.
 */
export function fingerprint(P) {
  if (!P) return '0';
  let h = 2166136261 >>> 0, seen = 0;
  for (const f of ['elev', 'ice', 'flow', 'plank', 'biome']) {
    const a = P[f];
    if (!a || !a.length) continue;
    const stride = Math.max(1, Math.floor(a.length / 257));
    for (let i = 0; i < a.length; i += stride) {
      h ^= Math.round(a[i]) & 0xffff; h = Math.imul(h, 16777619) >>> 0; seen++;
    }
  }
  return seen ? h.toString(36) + '.' + seen.toString(36) : '0';
}

export function buildPixels(P, biomes, width, height, opts) {
  const w = Math.max(8, width | 0), h = Math.max(4, height | 0);
  const px = new Uint8ClampedArray(w * h * 4);
  const o = Object.assign({ detail: true }, opts || {});
  const W = Math.max(1, P.W | 0), H = Math.max(1, P.H | 0);
  if (!o.palette) o.palette = paletteOf(P, biomes); // built once per texture, not per pixel
  let land = 0, ice = 0, river = 0, coast = 0;
  const col = [0, 0, 0]; // one pixel buffer for the whole build: no allocation in the loop
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w;
      const c = colourAt(P, biomes, u, v, o, col);
      const at = (y * w + x) * 4;
      px[at] = c[0]; px[at + 1] = c[1]; px[at + 2] = c[2]; px[at + 3] = 255;
      const e = sampleGrid(P, u, v, 'elev');
      if (e > 0) land++;
      /* Counts are of drawn pixels, not of grid cells: they describe the picture, not the world. */
      if (e > 0 && e < 300) coast++;
      if (P.flow && e > 0 && sampleGrid(P, u, v, 'flow') > 6000) river++;
      if (P.ice && sampleGrid(P, u, v, 'ice') > 0.5) ice++;
    }
  }
  const n = w * h;
  return {
    width: w, height: h, pixels: px,
    summary: {
      width: w, height: h, sourceGrid: W + 'x' + H,
      landPixels: land, landShare: +(land / n).toFixed(4),
      coastPixels: coast, riverPixels: river, icePixels: ice,
      apparentGain: +(w / W).toFixed(2) // drawn pixels per recorded cell along a row — the point of M5.1
    }
  };
}

/** The RGB of a pixel in a built texture, for tests and the evidence file. */
export function pixelAt(built, x, y) {
  const at = ((y | 0) * built.width + (x | 0)) * 4;
  return [built.pixels[at], built.pixels[at + 1], built.pixels[at + 2]];
}
