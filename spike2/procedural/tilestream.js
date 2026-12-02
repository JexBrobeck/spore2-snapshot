/* spike2/procedural/tilestream.js — AOD-002 WP-08: additional terrain tile streaming.
 *
 * OWNERSHIP, STATED BEFORE ANY CODE. This module does not own terrain. The resident set, the eviction order and the
 * ownership-with-holes resolution all belong to `spike2/stream.js` (`SpikeStream.commit`, `resolve`), which the live
 * page already drives. This file is a *proposal* layer: it ranks candidate tiles by visibility and distance and says
 * "these are worth building next", plus an advisory release list. Every mutating decision stays with the owner, which
 * may accept or reject any proposal. `planFrame` never writes to its inputs and never mutates a resident map.
 *
 * Why that matters. A second planner that also decides residency would be a competing terrain authority: two modules
 * disagreeing about which tiles exist, and a page that has to guess which one is right. There is exactly one authority
 * (`stream.js`) and one advisory ranking (here).
 *
 * IDENTITY, AND HOW IT MAPS ONTO THE OWNER. A tile is a cell of a fixed angular grid derived from `tileSize` metres at
 * the equator:
 *
 *     columns = round(2*pi*R / size)      rows = round(pi*R / size)
 *
 * Row and column are integers, longitude wraps modulo the column count, and latitude is clamped, so the same place
 * yields the same key from any session, any observer latitude, and any approach direction.
 *
 * With the owner's grid in hand — `{ W, H }` authoritative cells — `ownerGrid()` chooses the level L whose subcell is at
 * least as fine as `tileSize`, builds `cols = W * 2^L`, `rows = H * 2^L`, and from then on `ownerAddress()` returns the
 * owner's own key for every tile:
 *
 *     c<cellI>:<cellJ>:L<L>:<si>:<sj>
 *
 * which is byte-identical to `stream.js`'s `keyOf(i, j, lw, lh, si, sj)`. A tile is therefore a subcell of the existing
 * cell quadtree, not a rival grid, and tile edges fall on owner edges by construction — which is what keeps the seams
 * the M6 terrain pass already draws. Without a grid the planner still works standalone, but its keys are not owner keys
 * and `ownerAddress()` returns null instead of inventing a mapping.
 *
 * PLANNING. A frame plan is a pure function of (camera, heading, view distance, budgets, resident set, hysteresis):
 *
 *   1. Enumerate candidate tiles, nearest-first, bounded before per-tile work:
 *      - full mode when the estimated candidate count fits in the admission cap: every candidate is measured, so the
 *        build, defer and release lists are exact;
 *      - distance-ordered mode when it does not (high latitude is the real case): rows are visited in |dlat| order and
 *        columns in |dlon| order, and enumeration stops as soon as the admission cap is filled or the next row's nearest
 *        point is beyond the hysteresis band. Work is then O(cap + rows), not O(tiles in the view disc).
 *   2. Release candidates come from the *resident set*, not from enumeration, so a tile that drifted out of the ring is
 *      still releasable. A tile is only releasable beyond `viewDistance * evictFactor` — the hysteresis band that stops
 *      a boundary tile from being built and released on alternating frames.
 *   3. Rank the rest: tiles inside the view cone first, then geodesic distance, then key.
 *   4. Propose up to `maxBuild` of the missing ones, highest rank first; the owner decides what to do with the list.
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

/* ------------------------------------------------------------------------------------------------ the grid */

/** Equal-angle tile grid from a tile size in metres. Unchanged standalone behaviour. */
export function gridShape(tileSize, radius = R_EARTH) {
  if (!(tileSize > 0)) throw new Error('tileSize must be positive');
  return {
    cols: Math.max(4, Math.round((TAU * radius) / tileSize)),
    rows: Math.max(2, Math.round((Math.PI * radius) / tileSize)),
    tileSize,
    radius,
    aligned: false,
    owner: null,
    level: null,
  };
}

/**
 * A tile grid that subdivides the owner's authoritative cell grid exactly.
 *
 * Level L is the smallest level whose subcell is at least as fine as `tileSize`, so the planner never proposes a tile
 * coarser than the caller asked for. `opts` is the owner's world: `{ W, H, radius }`.
 */
export function ownerGrid(tileSize, opts = {}) {
  if (!(tileSize > 0)) throw new Error('tileSize must be positive');
  const W = Math.max(2, opts.W == null ? 144 : opts.W | 0);
  const H = Math.max(2, opts.H == null ? 72 : opts.H | 0);
  const radius = opts.radius || R_EARTH;
  const cellArc = (TAU * radius) / W;
  const cellLat = (Math.PI * radius) / H;
  let level = 0;
  while (level < 14 && (cellArc / Math.pow(2, level)) > tileSize) level += 1;
  const actual = cellArc / Math.pow(2, level);
  return {
    cols: W * Math.pow(2, level),
    rows: H * Math.pow(2, level),
    tileSize,
    actualTileSize: actual,
    radius,
    aligned: true,
    owner: { W, H },
    level,
  };
}

/** Accept a tile size or an already-built grid, and return the grid. */
export function resolveGrid(sizeOrGrid, radius = R_EARTH) {
  if (sizeOrGrid && typeof sizeOrGrid === 'object' && sizeOrGrid.cols > 0 && sizeOrGrid.rows > 0) {
    return sizeOrGrid;
  }
  return gridShape(sizeOrGrid, radius);
}

/** Canonical tile identity for a geographic position. */
export function tileKey(lat, lon, sizeOrGrid, radius = R_EARTH) {
  const g = resolveGrid(sizeOrGrid, radius);
  const clamped = clampLat(lat);
  const wrapped = wrapLon(lon);
  const row = clamp(Math.floor(((clamped + Math.PI / 2) / Math.PI) * g.rows), 0, g.rows - 1);
  const col = ((Math.floor(((wrapped + Math.PI) / TAU) * g.cols) % g.cols) + g.cols) % g.cols;
  return { row, col, key: `t|${g.rows}r|${g.cols}c|${row}|${col}`, ...g };
}

function parseKey(key, g) {
  const m = /^t\|(\d+)r\|(\d+)c\|(\d+)\|(\d+)$/.exec(String(key));
  if (m) {
    if (+m[1] !== g.rows || +m[2] !== g.cols) throw new Error(`tile ${key} was built for a different grid`);
    return { row: +m[3], col: +m[4] };
  }
  const t = tileKey(key.lat, key.lon, g);
  return { row: t.row, col: t.col };
}

/** Geographic bounds of a key, with the antimeridian flagged rather than silently normalised. */
export function tileBounds(key, sizeOrGrid, radius = R_EARTH) {
  const g = resolveGrid(sizeOrGrid, radius);
  const { row, col } = parseKey(key, g);
  if (row < 0 || row >= g.rows || col < 0 || col >= g.cols) throw new Error(`tile ${key} is outside the grid`);
  const lat0 = -Math.PI / 2 + (row / g.rows) * Math.PI;
  const lat1 = -Math.PI / 2 + ((row + 1) / g.rows) * Math.PI;
  const lon0 = -Math.PI + (col / g.cols) * TAU;
  const lon1 = -Math.PI + ((col + 1) / g.cols) * TAU;
  const centre = { lat: (lat0 + lat1) / 2, lon: wrapLon(lon0 + TAU / g.cols / 2) };
  return {
    key: `t|${g.rows}r|${g.cols}c|${row}|${col}`, row, col, lat0, lat1, lon0, lon1,
    wraps: col === g.cols - 1,
    touchesPole: row === 0 || row === g.rows - 1,
    /* Metres: meridional height is constant; zonal width shrinks with the cosine of latitude. */
    heightM: (Math.PI * g.radius) / g.rows,
    widthMAtEquator: (TAU * g.radius) / g.cols,
    widthMAtCentre: ((TAU * g.radius) / g.cols) * Math.cos(centre.lat),
    centre,
  };
}

/**
 * Map a tile onto the owner's cell-quadtree key, when the grid came from `ownerGrid()`.
 *
 * `null` otherwise: a standalone grid is not the owner's grid, and inventing a mapping would be the second authority
 * this module exists to avoid. `si`/`sj` are the subcell indices inside the owner's cell; `sj` counts southward
 * because `stream.js` numbers its cell rows from the north pole down.
 */
export function ownerAddress(key, sizeOrGrid, radius = R_EARTH) {
  const g = resolveGrid(sizeOrGrid, radius);
  if (!g.aligned || !g.owner || !(g.level >= 0)) return null;
  const { row, col } = parseKey(key, g);
  const n = Math.pow(2, g.level);
  const tileJ = g.rows - 1 - row;              // owner rows count from the north pole; tile rows from the south
  const cellI = Math.floor(col / n);
  const cellJ = Math.floor(tileJ / n);
  const si = col % n;
  const sj = tileJ % n;
  const ownerKey = 'c' + cellI + ':' + cellJ + ':L' + g.level + ':' + si + ':' + sj;
  return { cellI, cellJ, level: g.level, si, sj, ownerKey };
}

/** Owner key for one tile, or null when the grid is not owner-aligned. */
export function ownerKeyFor(key, sizeOrGrid, radius = R_EARTH) {
  const a = ownerAddress(key, sizeOrGrid, radius);
  return a ? a.ownerKey : null;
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

/* Hard ceiling on enumerated candidates. `budgets.maxCandidates` is the working cap; this is the emergency stop that
 * turns a pathological grid/view combination into an error rather than a stall. */
export const MAX_ENUMERATED = 60000;
export const DEFAULT_MAX_CANDIDATES = 4096;

function normaliseCamera(camera) {
  if (!camera || !Number.isFinite(camera.lat) || !Number.isFinite(camera.lon)) {
    throw new Error('camera needs finite lat/lon radians');
  }
  return { lat: clampLat(camera.lat), lon: wrapLon(camera.lon), altitude: camera.altitude || 0 };
}

/* ------------------------------------------------------------------------------------------------ enumeration */

/* How many tiles a view disc can touch, estimated without enumerating them. At the pole the column term diverges, which
 * is exactly the signal to switch to distance-ordered enumeration. */
function estimateCandidates(cam, g, view) {
  const rowHeight = (Math.PI * g.radius) / g.rows;
  const tileLon = TAU / g.cols;
  const rows = 2 * Math.ceil(view / rowHeight) + 3;
  const cosLat = Math.max(Math.cos(cam.lat), 1 / g.rows);
  const halfLon = Math.min(Math.PI, view / (g.radius * cosLat) + tileLon);
  const cols = Math.min(g.cols, 2 * Math.ceil(halfLon / tileLon) + 3);
  return { rows, cols, estimate: rows * cols, rowHeight, tileLon };
}

function candidateFor(cam, g, key, tileSize, heading, residentSet) {
  const b = tileBounds(key, g);
  const d = distanceM(cam, b.centre, g.radius);
  const off = Math.abs(wrapLon(bearingTo(cam, b.centre) - heading));
  return {
    key, centre: b.centre, distance: d,
    inCone: off <= CONE_HALF_ANGLE || d < tileSize * 0.75,
    resident: residentSet.has(key),
  };
}

/**
 * Enumerate candidate tiles near the camera.
 *
 * Returns `{ admitted, enumerated, mode, truncated }`. `admitted` is in enumeration order; the caller sorts. Rows are
 * visited nearest-first in latitude and columns nearest-first in longitude, so a cap fills with the tiles that matter.
 */
function enumerateCandidates(cam, g, view, heading, residentSet, maxCandidates) {
  const { estimate, rowHeight, tileLon } = estimateCandidates(cam, g, view);
  const camRow = clamp(Math.floor(((cam.lat + Math.PI / 2) / Math.PI) * g.rows), 0, g.rows - 1);
  const camCol = ((Math.floor(((cam.lon + Math.PI) / TAU) * g.cols) % g.cols) + g.cols) % g.cols;
  const band = view * 1.25;
  const full = estimate <= maxCandidates;         // measure everything when it all fits
  const admitted = [];
  const seen = new Set();
  const keyOf = (row, col) => `t|${g.rows}r|${g.cols}c|${row}|${col}`;
  const push = (row, col) => {
    const key = keyOf(row, col);
    if (seen.has(key)) return;
    seen.add(key);
    admitted.push(candidateFor(cam, g, key, g.tileSize, heading, residentSet));
  };

  push(camRow, camCol);                            // the camera tile is admitted first and never released

  const maxRowDelta = Math.min(g.rows, Math.ceil(band / rowHeight) + 2);
  let truncated = false;
  for (let dr = 0; dr <= maxRowDelta; dr += 1) {
    const rows = dr === 0 ? [camRow] : [camRow - dr, camRow + dr];
    for (const row of rows) {
      if (row < 0 || row >= g.rows) continue;
      /* Nearest point of this row's ring. Rows are visited in increasing |dlat|, so once this exceeds the band no
       * remaining row can contribute and the loop ends. */
      const rowLat = -Math.PI / 2 + ((row + 0.5) / g.rows) * Math.PI;
      const rowNear = Math.max(0, Math.abs(rowLat - cam.lat) * g.radius - rowHeight / 2);
      if (rowNear > band) return { admitted, enumerated: admitted.length, mode: full ? 'full' : 'distance-ordered', truncated };
      const cosLat = Math.max(Math.cos(rowLat), 1 / g.rows);
      const maxColDelta = Math.min(Math.floor(g.cols / 2), Math.ceil(band / (g.radius * cosLat * tileLon)) + 2);
      for (let dc = 0; dc <= maxColDelta; dc += 1) {
        const cols = dc === 0 ? [camCol] : [camCol - dc, camCol + dc];
        for (const raw of cols) {
          const col = ((raw % g.cols) + g.cols) % g.cols;
          if (!full) {
            /* Distance-ordered mode: stop as soon as the cap is full. Deferred tiles are picked up on later frames as
             * resident tiles move the frontier outward. */
            if (admitted.length >= maxCandidates) { truncated = true; return { admitted, enumerated: admitted.length, mode: 'distance-ordered', truncated }; }
          }
          push(row, col);
          if (admitted.length > MAX_ENUMERATED) {
            throw new Error(`tileSize ${g.tileSize} m is too fine for a ${view} m view at this grid; ${admitted.length} tiles enumerated`);
          }
        }
      }
    }
    if (full && admitted.length > maxCandidates) {
      /* The estimate undercounted (a wrap or a pole row). Drop back to the cap rather than measuring the whole ring. */
      truncated = true;
      admitted.length = maxCandidates;
      return { admitted, enumerated: admitted.length, mode: 'full-capped', truncated };
    }
  }
  return { admitted, enumerated: admitted.length, mode: full ? 'full' : 'distance-ordered', truncated };
}

/* ------------------------------------------------------------------------------------------------ planning */

/**
 * Plan one frame. Proposals only: the resident set the caller passes is read, never written.
 *
 * @param {object} frame
 * @param {{lat:number, lon:number, altitude?:number}} frame.camera
 * @param {number} frame.heading            radians clockwise from north
 * @param {number} frame.viewDistance       metres; tiles whose centre is nearer than this are wanted
 * @param {number} frame.tileSize           metres at the equator, or a grid from `ownerGrid()`
 * @param {{W:number,H:number}} [frame.grid] owner world size; when present the grid is snapped to it
 * @param {string[]} frame.resident         currently resident tile keys, any order (advisory input)
 * @param {{maxBuild?:number, maxEvict?:number, maxResident?:number, evictFactor?:number, maxCandidates?:number}} frame.budgets
 * @param {number} [frame.radius]
 */
export function planFrame(frame) {
  const cam = normaliseCamera(frame.camera);
  const radius = frame.radius || R_EARTH;
  const g = frame.grid
    ? ownerGrid(frame.tileSize, { W: frame.grid.W, H: frame.grid.H, radius })
    : resolveGrid(frame.tileSize, radius);
  const view = Math.max(1, frame.viewDistance || 0);
  const budgets = frame.budgets || {};
  const maxBuild = Math.max(0, budgets.maxBuild == null ? 8 : budgets.maxBuild | 0);
  const maxEvict = Math.max(0, budgets.maxEvict == null ? 8 : budgets.maxEvict | 0);
  const maxResident = Math.max(1, budgets.maxResident == null ? 400 : budgets.maxResident | 0);
  const evictFactor = budgets.evictFactor == null ? 1.25 : Math.max(1, budgets.evictFactor);
  const maxCandidates = Math.max(16, budgets.maxCandidates == null ? DEFAULT_MAX_CANDIDATES : budgets.maxCandidates | 0);
  const heading = Number.isFinite(frame.heading) ? frame.heading : 0;

  const camTile = tileKey(cam.lat, cam.lon, g);
  const camKey = camTile.key;
  const resident = Array.from(new Set((frame.resident || []).map(String))).sort();
  const residentSet = new Set(resident);

  const enumResult = enumerateCandidates(cam, g, view, heading, residentSet, maxCandidates);
  const tiles = new Map();
  for (const t of enumResult.admitted) tiles.set(t.key, t);

  /* Releases are decided from the resident set, not from enumeration: a tile that drifted out of the ring must still
   * be releasable, and a tile inside the hysteresis band must not be. Advisory only — `stream.commit` evicts. */
  const evictable = [];
  for (const key of resident) {
    if (key === camKey) continue;
    let centre;
    try {
      centre = tileBounds(key, g).centre;
    } catch (_) {
      continue;                       // a key from another grid: not ours to judge, so do not release it
    }
    const d = distanceM(cam, centre, radius);
    if (d > view * evictFactor) evictable.push({ key, distance: d });
  }
  evictable.sort((a, b) => b.distance - a.distance || (a.key < b.key ? -1 : 1));
  const release = evictable.slice(0, maxEvict).map((t) => t.key);
  const released = new Set(release);

  const candidates = [...tiles.values()]
    .filter((t) => t.key !== camKey)
    .sort((a, b) => (a.inCone === b.inCone ? 0 : a.inCone ? -1 : 1) ||
      a.distance - b.distance || (a.key < b.key ? -1 : 1));

  const wanted = candidates.filter((t) => t.distance <= view && !t.resident && !released.has(t.key));
  const room = Math.max(0, maxResident - (resident.length - released.size) - 1);
  const buildCap = Math.min(maxBuild, room);
  const built = wanted.slice(0, buildCap).map((t) => t.key);
  const deferred = wanted.slice(buildCap).map((t) => t.key);

  const residentAfter = new Set(resident);
  for (const k of release) residentAfter.delete(k);
  residentAfter.add(camKey);
  for (const k of built) residentAfter.add(k);

  const proposals = built.map((key, i) => {
    const t = tiles.get(key);
    return {
      key,
      rank: i + 1,
      priority: Number(((t.inCone ? 1 : 0) + 1 / (1 + t.distance / Math.max(1, view))).toFixed(6)),
      distanceM: Number(t.distance.toFixed(3)),
      inCone: t.inCone,
      ownerKey: ownerKeyFor(key, g),
    };
  });

  return {
    mode: 'proposal',
    ownership: 'proposal-only',
    releaseAuthority: 'SpikeStream.commit',
    cameraTile: camKey,
    heading: wrapLon(heading),
    viewDistance: view,
    tileSize: frame.tileSize,
    grid: { rows: g.rows, cols: g.cols, aligned: g.aligned, level: g.level, actualTileSize: g.actualTileSize || g.tileSize },
    proposals,
    tilesToBuild: built,              // legacy name: proposals, not commitments
    tilesToEvict: release,            // legacy name: advisory releases, not evictions
    releases: release,
    deferred,
    projectedResident: [...residentAfter].sort(),
    residentAfter: [...residentAfter].sort(),   // legacy alias of projectedResident
    report: {
      residentBefore: resident.length,
      residentAfter: residentAfter.size,
      built: built.length,
      evicted: release.length,
      deferred: deferred.length,
      budgetLimited: built.length < wanted.length,
      residentLimited: room <= 0,
      overCommitted: residentAfter.size > maxResident,
      cameraTileResident: true,
      candidateTiles: candidates.length,
      enumerated: enumResult.enumerated,
      enumerationMode: enumResult.mode,
      enumerationTruncated: enumResult.truncated,
      estimatedCandidates: estimateCandidates(cam, g, view).estimate,
      maxCandidates,
      ownerAligned: g.aligned,
      ownership: 'proposal-only',
    },
  };
}

/** Convenience: the resident set a caller would get by accepting every proposal and release. */
export function applyPlan(plan) {
  return plan.residentAfter.slice();
}

/**
 * Join a plan's proposals against the keys the owner actually owns.
 *
 * This is the adapter. A proposal is not renderable content: it is a key. The page hands this function the owner's own
 * drawn keys (`SpikeStream.resolve(...).drawn.map(it => it.key)`), and only the intersection is something the owner can
 * act on. A proposal in `unmatched` is a key the owner did not produce at this level, and the page must not invent
 * terrain for it — that is exactly the "second authority" failure this module is built to make visible.
 */
export function joinWithOwner(plan, ownedKeys) {
  const owned = new Set((ownedKeys || []).map(String));
  const matched = [];
  const unmatched = [];
  for (const p of plan.proposals) {
    const key = p.ownerKey;
    if (key && owned.has(key)) matched.push(key); else unmatched.push(key);
  }
  return {
    matched, unmatched,
    matchedCount: matched.length, unmatchedCount: unmatched.length,
    ownerOwned: owned.size, proposed: plan.proposals.length,
  };
}

/* ------------------------------------------------------------------------------------------------ churn */

/**
 * A small stateful driver around `planFrame`, for measuring churn across a traversal (§8.13).
 *
 * It is a *test and diagnostics* aid, not an authority: it keeps the projected resident set the caller would have, and
 * records which keys were proposed more than once. Rebuilding a tile that is still resident shows up as a rebuild, and
 * so does build → release → build.
 */
export function createPlanner(defaults = {}) {
  let resident = Array.isArray(defaults.resident) ? defaults.resident.slice() : [];
  let frame = 0;
  let events = [];
  const builds = new Map();          // key -> number of times proposed
  const releases = new Map();
  const timeline = new Map();        // key -> [frame numbers of proposals]

  function step(camera, overrides = {}) {
    const plan = planFrame({ ...defaults, ...overrides, camera, resident });
    for (const key of plan.tilesToBuild) {
      builds.set(key, (builds.get(key) || 0) + 1);
      if (!timeline.has(key)) timeline.set(key, []);
      timeline.get(key).push(frame);
      events.push({ frame, kind: 'build', key });
    }
    for (const key of plan.releases) {
      releases.set(key, (releases.get(key) || 0) + 1);
      events.push({ frame, kind: 'release', key });
    }
    resident = plan.residentAfter;
    frame += 1;
    return plan;
  }

  function churnReport() {
    const worst = [...builds.entries()]
      .filter(([, n]) => n > 1)
      .map(([key, n]) => ({ key, builds: n, frames: timeline.get(key).slice() }))
      .sort((a, b) => b.builds - a.builds || (a.key < b.key ? -1 : 1));
    const distinctBuilt = builds.size;
    return {
      frames: frame,
      builds: [...builds.values()].reduce((s, n) => s + n, 0),
      distinctBuilt,
      rebuilds: worst.reduce((s, w) => s + (w.builds - 1), 0),
      churnRate: distinctBuilt ? Number((worst.reduce((s, w) => s + (w.builds - 1), 0) / distinctBuilt).toFixed(6)) : 0,
      releases: [...releases.values()].reduce((s, n) => s + n, 0),
      resident: resident.length,
      worst: worst.slice(0, 8),
      events: events.length,
    };
  }

  function reset(nextResident) {
    resident = Array.isArray(nextResident) ? nextResident.slice() : [];
    frame = 0;
    events = [];
    builds.clear();
    releases.clear();
    timeline.clear();
  }

  const state = () => ({ frame, resident: resident.slice() });

  return { step, state, churnReport, reset, resident: () => resident.slice() };
}
