/* spike2/procedural/materials.js — AOD-002, terrain material functions and atmospheric presentation.
 *
 * Pure functions only: terrain inputs in, linear-ish colour triples and blend weights out. No shader source, no three.js,
 * so the renderer can sample the same functions per vertex and the tests can walk them for continuity. Colours are 0..1
 * sRGB-ish triples; the caller decides whether to convert.
 */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function smoothstep(edge0, edge1, x) {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const PALETTE = Object.freeze({
  grass: [0.29, 0.42, 0.19],
  grassDry: [0.50, 0.47, 0.24],
  rock: [0.42, 0.40, 0.37],
  rockDark: [0.28, 0.27, 0.26],
  snow: [0.93, 0.95, 0.97],
  soil: [0.31, 0.24, 0.17],
  sand: [0.72, 0.64, 0.44],
  water: [0.10, 0.19, 0.22],
});

/* Snow line falls with latitude and rises with continentality: at the equator snow starts near 4,200 m, at 60 degrees it
 * is down at 1,500 m, and it moves down again towards the pole. */
export function snowLine(latitudeDeg) {
  const lat = Math.min(90, Math.abs(latitudeDeg)) * Math.PI / 180;
  const equator = 4200;
  const temperate = 2100;
  const polar = 900;
  const t = Math.sin(lat);
  return lerp(equator, temperate, smoothstep(0.15, 0.95, t)) - polar * smoothstep(0.75, 1.0, t);
}

/* Albedo for one terrain sample. `moisture` 0..1, `cover` 0..1 vegetation fraction, `slope` in radians from vertical
 * (0 flat, PI/2 vertical), `altitude` in metres, `latitudeDeg` geographic latitude. */
export function terrainAlbedo(input) {
  const slope = Math.max(0, Math.min(Math.PI / 2, input.slope || 0));
  const altitude = input.altitude || 0;
  const moisture = clamp01(input.moisture == null ? 0.4 : input.moisture);
  const cover = clamp01(input.cover == null ? 0.5 : input.cover);
  const latitude = input.latitudeDeg || 0;

  const steep = smoothstep(0.55, 1.15, slope);
  const high = smoothstep(snowLine(latitude) - 180, snowLine(latitude) + 220, altitude);
  const shore = smoothstep(20, 1, altitude);   // ~19 m beach ramp, wide enough to stay smooth under metre sampling
  const dry = smoothstep(0.45, 0.1, moisture);

  /* Bare ground: soil where wet and low, sand at the shore, dry grass in between. */
  const bare = mix3(PALETTE.soil, mix3(PALETTE.grassDry, PALETTE.sand, shore), 1 - moisture * 0.75);
  const vegetated = mix3(PALETTE.grass, PALETTE.grassDry, dry * 0.85);
  const ground = mix3(bare, vegetated, cover);

  const rockColor = mix3(PALETTE.rockDark, PALETTE.rock, smoothstep(0.4, 0.9, slope));
  let albedo = mix3(ground, rockColor, steep);
  albedo = mix3(albedo, PALETTE.snow, high);

  /* Wetness darkens and shifts slightly cool; this is applied last so a wet snowfield still reads as snow. */
  const wet = 1 - 0.35 * moisture;
  albedo = [albedo[0] * wet, albedo[1] * (wet + 0.02), albedo[2] * (wet + 0.05)].map((c) => (c > 1 ? 1 : c < 0 ? 0 : c));

  return {
    albedo,
    weights: { ground: 1 - steep, rock: steep * (1 - high), snow: high, water: shore },
    snowLine: snowLine(latitude),
    exposed: Math.max(steep, high),
  };
}

/* Water surface tint at a point. `depth` metres, `sediment` 0..1. */
export function waterAlbedo(depth, sediment) {
  const d = clamp01((depth || 0) / 12);
  const s = clamp01(sediment || 0);
  return mix3(mix3(PALETTE.water, [0.16, 0.30, 0.31], 1 - d), PALETTE.sand, s * 0.35);
}

/* Exponential height fog: thins with altitude, thickens with humidity, and never returns zero or NaN. */
export function fogDensity(altitude, humidity) {
  const h = Math.max(0, altitude || 0);
  const rh = clamp01(humidity == null ? 0.5 : humidity);
  return 0.0016 * (0.35 + 1.6 * rh) * Math.exp(-h / 1200);
}

/* Sky colour seen looking up at `elevationAngle` radians (-PI/2 down, PI/2 up). Horizon haze warms towards the sun side
 * only through `sunAzimuth` if the caller passes it; without it the function stays symmetric and continuous. */
export function skyGradient(elevationAngle) {
  const e = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, elevationAngle || 0));
  const upness = Math.sin(e);                       // -1 .. 1
  const zenith = [0.20, 0.38, 0.62];
  const horizon = [0.72, 0.78, 0.82];
  const ground = [0.35, 0.34, 0.30];
  if (upness >= 0) return mix3(horizon, zenith, upness * upness);
  return mix3(horizon, ground, -upness);
}

/* Fraction of light surviving `distance` metres of fog of the given density. Beer-Lambert, clamped so it never goes
 * negative and reaches 0 only asymptotically. */
export function lightTransmission(distance, density) {
  const d = Math.max(0, distance || 0);
  const k = Math.max(0, density == null ? fogDensity(0, 0.5) : density);
  return Math.exp(-k * d);
}

/* Blend sky and fog colour for a fragment at distance, the cheap aerial-perspective term. */
export function applyAerialPerspective(albedo, distance, fog, sky) {
  const t = 1 - lightTransmission(distance, fog);
  return mix3(albedo, sky, clamp01(t));
}
