/* spike2/procedural/tilestream.js — AOD-002, WP-08: additional terrain tile streaming.
 *
 * The spike renders one ring of tiles around the camera. This planner answers a larger question without a renderer:
 * given a camera, a view distance and a fixed per-frame budget, which tiles should be resident, which are worth
 * building next, and which may be released — deterministically, at the antimeridian and at the poles, and without
 * thrashing when the camera shuttles across a tile boundary.
 *
 * Identity. A tile is a cell of a fixed angular grid derived from `tileSize` metres at the equator:
 *
 *     columns = round(2*pi*R / size)      rows = round(pi*R / size)
 *
 * Row and column are integers, longitude wraps modulo the column count, and latitude is clamped, so the same place
 * yields the same key from any session, any observer latitude, and any approach direction. Because the grid is equal
 * angle, a tile near a pole is narrow in metres; that is a property of the *presentation* grid, not of identity, and
 * the plan reports physical widths rather than pretending the equatorial width applies everywhere.
 *
 * Planning. A frame plan is a pure function of (camera, heading, viewDistance, budgets, resident set, hysteresis).
 * The resident set is sorted before use, so callers may pass it in any order and get a byte-identical plan:
 *
 *   1. Enumerate grid rows/columns intersecting the view disc.
 *   2. Discard resident tiles beyond `viewDistance * evictFactor` (hysteresis band) — farthest first, budgeted.
 *   3. Rank the rest: tiles inside the view cone first, then geodesic distance, then key.
 *   4. Build up to `maxBuild` of the missing ones, highest rank first.
 *
 * No DOM, no THREE, no clock, no writes. Node-testable.
 */

export const TAU = Math.PI * 2;
export const R_EARTH = 2500000;          // the spike's declared experimental radius, metres

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const wrapLon = (lon) => {
  let x = (lon + Math.PI) % TAU;
  if (x < 0) x += TAU;
  return x - Math.PI;
};
const clampLat = (lat) => clamp(lat, -Math.PI / 2, Math.PI / 2 - 1e-12);

export function gridShape(tileSize, radius = R_EARTH) {
  if (!(tileSize > 0)) throw new Error('tileSize must be positive');
  return {
    cols: Math.max(4, Math.round((TAU * radius) / tileSize)),
    rows: Math.max(2, Math.round((Math.PI * radius) / tileSize)),
    tileSize,
    radius,
  };
}

/** Canonical tile identity for a geographic position. */
export function tileKey(lat, lon, tileSize, radius = R_EARTH) {
  const g = gridShape(tileSize, radius);
  const clamped = clampLat(lat);
  const wrapped = wrapLon(lon);
  const row = clamp(Math.floor(((clamped + Math.PI / 2) / Math.PI) * g.rows), 0, g.rows - 1);
  const col = ((Math.floor(((wrapped + Math.PI) / TAU) * g.cols) % g.cols) + g.cols) % g.cols;
  return { row, col, key: `t|${g.rows}r|${g.cols}c|${row}|${col}`, ...g };
}

/** Geographic bounds of a key, with the antimeridian flagged rather than silently normalised. */
export function tileBounds(key, tileSize, radius = R_EARTH) {
  const g = gridShape(tileSize, radius);
  const m = /^t\|(\d+)r\|(\d+)c\|(\d+)\|(\d+)$/.exec(String(key));
  let row, col;
  if (m) {
    if (+m[1] !== g.rows || +m[2] !== g.cols) throw new Error(`tile ${key} was built for a different grid`);
    row = +m[3]; col = +m[4];
  } else {
    const t = tileKey(key.lat, key.lon, tileSize, radius);
    row = t.row; col = t.col;
  }
  if (row < 0 || row >= g.rows || col < 0 || col >= g.cols) throw new Error(`tile ${key} is outside the grid`);
  const lat0 = -Math.PI / 2 + (row / g.rows) * Math.PI;
  const lat1 = -Math.PI / 2 + ((row + 1) / g.rows) * Math.PI;
  const lon0 = -Math.PI + (col / g.cols) * TAU;
  const lon1 = -Math.PI + ((col + 1) / g.cols) * TAU;
  const centre = { lat: (lat0 + lat1) / 2, lon: wrapLon(lon0 + TAU / g.cols / 2) };
  return {
    key: `t|${g.rows}r|${g.cols}c|${row}|${col}`, row, col, lat0, lat1, lon0, lon1,
    wraps: col === g.cols - 1, touchesPole: row === 0 || row === g.rows - 1,
    /* Metres: meridional height is constant; zonal width shrinks with the cosine of latitude. */
    heightM: (Math.PI * radius) / g.rows,
    widthMAtEquator: (TAU * radius) / g.cols,
    widthMAtCentre: ((TAU * radius) / g.cols) * Math.cos(centre.lat),
    centre,
  };
}

/** Great-circle distance in metres, on the spike's sphere. */
export function distanceM(a, b, radius = R_EARTH) {
  const dLat = b.lat - a.lat;
  const dLon = wrapLon(b.lon - a.lon);
  const s = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat) * Math.cos(b.lat) * Math.sin(dLon / 2) ** 2;
  return 2 * radius * Math.asin(clamp(Math.sqrt(s), 0, 1));
}

/** Initial bearing from a to b, radians clockwise from north, in [-pi, pi]. */
export function bearingTo(a, b) {
  const dLon = wrapLon(b.lon - a.lon);
  const y = Math.sin(dLon) * Math.cos(b.lat);
  const x = Math.cos(a.lat) * Math.sin(b.lat) - Math.sin(a.lat) * Math.cos(b.lat) * Math.cos(dLon);
  return Math.atan2(y, x);
}

export const CONE_HALF_ANGLE = 0.62;   // ~35.5 degrees each side of the heading

function normaliseCamera(camera) {
  if (!camera || !Number.isFinite(camera.lat) || !Number.isFinite(camera.lon)) {
    throw new Error('camera needs finite lat/lon radians');
  }
  return { lat: clampLat(camera.lat), lon: wrapLon(camera.lon), altitude: camera.altitude || 0 };
}

/* Candidate enumeration is bounded by the view disc, not the whole grid: rows within the disc's latitude span, and
 * within each row only the columns the disc can reach. Near a pole the zonal span degenerates, so a pole row is
 * enumerated in full; `MAX_ENUMERATED` turns a pathological grid/view combination into an error rather than a stall. */
export const MAX_ENUMERATED = 60000;

function ringTiles(cam, tileSize, radius, view, out) {
  const g = gridShape(tileSize, radius);
  const rowHeight = (Math.PI * radius) / g.rows;
  const rowSpan = Math.ceil(view / rowHeight) + 1;
  const camRow = clamp(Math.floor(((cam.lat + Math.PI / 2) / Math.PI) * g.rows), 0, g.rows - 1);
  const row0 = clamp(camRow - rowSpan, 0, g.rows - 1);
  const row1 = clamp(camRow + rowSpan, 0, g.rows - 1);
  const tileLon = TAU / g.cols;
  for (let row = row0; row <= row1; row += 1) {
    const latC = -Math.PI / 2 + ((row + 0.5) / g.rows) * Math.PI;
    const cosLat = Math.max(Math.cos(latC), 1e-4);
    const halfLon = view / (radius * cosLat) + tileLon;
    if (halfLon >= Math.PI) {
      for (let col = 0; col < g.cols; col += 1) out.push(`t|${g.rows}r|${g.cols}c|${row}|${col}`);
    } else {
      const centreCol = Math.floor(((cam.lon + Math.PI) / TAU) * g.cols);
      const span = Math.ceil(halfLon / tileLon) + 1;
      for (let dc = -span; dc <= span; dc += 1) {
        const col = ((centreCol + dc) % g.cols + g.cols) % g.cols;
        out.push(`t|${g.rows}r|${g.cols}c|${row}|${col}`);
      }
    }
    if (out.length > MAX_ENUMERATED) {
      throw new Error(`tileSize ${tileSize} m is too fine for a ${view} m view at this grid; ${out.length} tiles enumerated`);
    }
  }
}

/**
 * Plan one frame.
 *
 * @param {object} frame
 * @param {{lat:number, lon:number, altitude?:number}} frame.camera
 * @param {number} frame.heading            radians clockwise from north
 * @param {number} frame.viewDistance       metres; tiles whose centre is nearer than this are wanted
 * @param {number} frame.tileSize           metres at the equator
 * @param {string[]} frame.resident         currently resident tile keys, any order
 * @param {{maxBuild?:number, maxEvict?:number, maxResident?:number, evictFactor?:number}} frame.budgets
 * @param {number} [frame.radius]
 */
export function planFrame(frame) {
  const cam = normaliseCamera(frame.camera);
  const view = Math.max(1, frame.viewDistance || 0);
  const tileSize = frame.tileSize;
  const radius = frame.radius || R_EARTH;
  const budgets = frame.budgets || {};
  const maxBuild = Math.max(0, budgets.maxBuild == null ? 8 : budgets.maxBuild | 0);
  const maxEvict = Math.max(0, budgets.maxEvict == null ? 8 : budgets.maxEvict | 0);
  const maxResident = Math.max(1, budgets.maxResident == null ? 400 : budgets.maxResident | 0);
  const evictFactor = budgets.evictFactor == null ? 1.25 : Math.max(1, budgets.evictFactor);
  const heading = Number.isFinite(frame.heading) ? frame.heading : 0;

  const camKey = tileKey(cam.lat, cam.lon, tileSize, radius).key;
  const resident = Array.from(new Set((frame.resident || []).map(String))).sort();
  const residentSet = new Set(resident);

  /* A tile stays unless its centre is clearly outside the hysteresis band; the band is what stops a boundary tile
   * from being built and disposed on alternating frames. */
  const order = [];
  const tiles = new Map();
  ringTiles(cam, tileSize, radius, view, order);
  for (const key of order) {
    if (tiles.has(key)) continue;
    const b = tileBounds(key, tileSize, radius);
    const d = distanceM(cam, b.centre, radius);
    const off = Math.abs(wrapLon(bearingTo(cam, b.centre) - heading));
    tiles.set(key, { key, centre: b.centre, distance: d, inCone: off <= CONE_HALF_ANGLE || d < tileSize * 0.75, resident: residentSet.has(key) });
  }

  const evictable = [...tiles.values()]
    .filter((t) => t.resident && t.key !== camKey && t.distance > view * evictFactor)
    .sort((a, b) => b.distance - a.distance || (a.key < b.key ? -1 : 1));
  const evict = evictable.slice(0, maxEvict).map((t) => t.key);
  const evicted = new Set(evict);

  const candidates = [...tiles.values()]
    .filter((t) => t.key !== camKey)
    .sort((a, b) => (a.inCone === b.inCone ? 0 : a.inCone ? -1 : 1) ||
      a.distance - b.distance || (a.key < b.key ? -1 : 1));

  const wanted = candidates.filter((t) => t.distance <= view && !t.resident);
  const room = Math.max(0, maxResident - (resident.length - evicted.size) - 1);
  const buildCap = Math.min(maxBuild, room);
  const built = wanted.slice(0, buildCap).map((t) => t.key);
  const deferred = wanted.slice(buildCap).map((t) => t.key);

  const residentAfter = new Set(resident);
  for (const k of evict) residentAfter.delete(k);
  residentAfter.add(camKey);
  for (const k of built) residentAfter.add(k);

  return {
    cameraTile: camKey,
    heading: wrapLon(heading),
    viewDistance: view,
    tileSize,
    tilesToBuild: built,
    tilesToEvict: evict,
    deferred,
    residentAfter: [...residentAfter].sort(),
    report: {
      residentBefore: resident.length,
      residentAfter: residentAfter.size,
      built: built.length,
      evicted: evict.length,
      deferred: deferred.length,
      budgetLimited: built.length < wanted.length,
      residentLimited: room <= 0,
      overCommitted: residentAfter.size > maxResident,
      cameraTileResident: true,
      candidateTiles: candidates.length,
    },
  };
}

/** Convenience: apply a plan to a resident set. */
export function applyPlan(plan) {
  return plan.residentAfter.slice();
}
