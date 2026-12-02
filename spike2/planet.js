/* spike2/planet.js — VISUAL-008 M6 Spike 2 R2: the geographic frame, on exact spherical geodesy.
 *
 * Spike 2 R1 converted cells to lon/lat and then moved around the sphere with a **rhumb-line approximation**:
 * dLat = d·cos(h)/R and dLon = d·sin(h)/(R·cos(lat)), with the cosine clamped at 0.05–0.08 so nothing divided by zero
 * near a pole. That is not a geodesic. It overstates or understates the distance walked except exactly on a meridian or
 * the equator, its longitude term is artificially compressed above ~85° (the clamp), and a walker who holds a compass
 * heading follows a rhumb line that spirals into the pole instead of the great circle a body actually walks.
 * The auditor was right to withhold acceptance on it.
 *
 * This module now uses the spherical direct and inverse geodesic formulae, with no cosine clamp anywhere:
 *
 *   destination(lon, lat, distance, bearing)   the point reached by walking `distance` along the great circle whose
 *                                              initial azimuth is `bearing` (0 = north, +east);
 *   inverse(lonA, latA, lonB, latB)            exact great-circle distance and initial bearing;
 *   distance(...)                              the same distance, for callers that only need the length.
 *
 * A ring built with `destination` at constant distance is a true small circle of the sphere — every vertex is exactly
 * that far from the focus — which is what removes the polar compression from terrain generation: segment spacing is a
 * property of the mesh, not of the latitude the mesh happens to sit at. The ring is still the azimuthal-equidistant
 * parametrisation around the focus, so (distance, bearing) is a bijection with points inside the disc and the terrain
 * module can invert it to find the rendered triangle under an arbitrary point.
 *
 * Walking is a great-circle step, and the heading is carried forward as the azimuth of the same great circle at the new
 * point (plus whatever the player is adding with the turn key). That is why a circumnavigation returns the walker to the
 * same place still facing the way it was travelling, without a map seam or a compass rotation from the grid.
 *
 * Contract — Owns: cell <-> geo <-> direction, exact geodesy, the local east/north/up frame, walking, and the camera's
 * world transform. Reads: the planet's recorded grid through the surface's own `heightAtCell` / `worldY` (`S`), and
 * optionally a rendered-ground radius function supplied by the caller. Writes: nothing. No DOM, no THREE, no RNG.
 * Node-testable.
 *
 * The geometry is a presentation scale, not a measurement: one simulation cell is drawn at 44/9 = 4.889 units, which is
 * the production window's own local scale (SIZE = 44 across WINDOW_CELLS = 9 — production's source labels that window
 * "stylised, never reported as metres"). Revision 3 misread the 44 as one cell and concluded the spike was nine times
 * too compressed; Revision 2.5 corrected that reading, and this comment no longer repeats it. No radius and no cell
 * width is authoritative: the simulator defines neither, its counts carry no area, and the 144 x 72 grid is a map
 * rather than a human-scale surface (spike2/scale.js, spike2/bench-radii.json). Plant and observer sizes are unchanged
 * in units — a 2.3-unit plant is still 2.3 units.
 * R_PLANET is derived from that scale and the grid: a 144-cell circumference is 144 * CELL_UNITS long.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /* Production surface scale: SIZE (44) across WINDOW_CELLS (9). Kept as a literal because reading it from
   * Vis3DSurface at load time would make this module depend on load order; t_m6_spike2 checks the two agree. */
  const CELL_UNITS = 44 / 9;   /* the production surface's own cell scale (SIZE / WINDOW_CELLS) */
  /* One turn around the planet: the grid's circumference at the same scene scale. */
  const R_PLANET = 144 * CELL_UNITS / TAU;
  /* R2 clamped walking at 85° because its rhumb-line step needed a cosine clamp and the polar row of the height raster
   * looked unstable. R3 removed the 85° boundary after measuring both poles:
   *   - the exact geodesic crosses a pole correctly (the step continues on the far side with longitude advanced 180°);
   *   - heading transport along the great circle stays continuous through the crossing (0° becomes 180°, which is the
   *     same direction of travel on the other side);
   *   - the disc can now be built *at* the pole: `writeExact` uses the tangent-basis form, so the pole no longer collapses
   *     every bearing onto one meridian (that was 6,615 degenerate triangles before the fix).
   * `LAT_LIMIT` is therefore the geographic pole itself, kept as the coordinate bound for a walker (a latitude cannot
   * exceed ±90°) and as a named constant for callers and tests. */
  const LAT_LIMIT = 90 * D2R;
  /* A coherent world scale (R3, Track B5). The production descriptors put a mature tree at roughly 1.6–3.6 units and a
   * trunk 0.06–0.22 units across. Read as metres that is a 2.8–6.3 m tree with a 12–39 cm trunk, so one scene unit is
   * about 1.75 m; an adult eye at 1.66 m is 0.95 units. This is the primary exploration height. It is above the old
   * 0.35 (0.61 m, a crouch) and below the lowest crown underside the crown plan allows (0.55), so a player walks under a
   * canopy rather than through it. The report states the convention and the captures show the same place at 0.95, 1.35,
   * 3 and 7.5 units so the relationship is visible rather than asserted. */
  const METRES_PER_UNIT = 1.75;
  const EYE_GROUND = 0.95, EYE_HIGH = 7.5;
  const EYE_METRES = EYE_GROUND * METRES_PER_UNIT;

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapI = (i, W) => ((i % W) + W) % W;
  const lerp = (a, b, t) => a + (b - a) * t;

  /** Longitude into [-PI, PI). The antimeridian belongs to one side only, as in spike0/world.js. */
  function wrapLon(lon) {
    let x = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (x === -Math.PI) x = Math.PI - 1e-12;
    return x;
  }
  /** Shortest signed difference a-b in longitude. */
  function wrapDelta(a, b) {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  /** Centre of cell (i, j). Longitude wraps; latitude clamps, exactly as the surface sampler does. */
  function geoOfCell(i, j, W, H) {
    return {
      lon: ((wrapI(i, W) + 0.5) / W) * TAU - Math.PI,
      lat: Math.PI / 2 - ((clamp(j, 0, H - 1) + 0.5) / H) * Math.PI
    };
  }
  /** Geographic coordinate of continuous cell coordinates (fi, fj), the form the scatter functions produce. */
  function geoOfContinuousCell(fi, fj, W, H) {
    return { lon: wrapLon((fi / W) * TAU - Math.PI), lat: Math.PI / 2 - (clamp(fj, 0, H) / H) * Math.PI };
  }
  /** Continuous cell coordinates for a geographic point. */
  function cellOfGeo(geo, W, H) {
    const lon = wrapLon(geo.lon);
    return {
      i: ((lon + Math.PI) / TAU) * W,
      j: clamp(((Math.PI / 2 - clamp(geo.lat, -Math.PI / 2, Math.PI / 2)) / Math.PI) * H, 0, H - 1e-9)
    };
  }
  function cellIndexOfGeo(geo, W, H) {
    const f = cellOfGeo(geo, W, H);
    return { i: wrapI(Math.floor(f.i), W), j: clamp(Math.floor(f.j), 0, H - 1) };
  }

  /** Unit direction of a geographic coordinate. Same formula as the production globe (vis3d-core.js). */
  function dirOfGeo(lon, lat) {
    const cl = Math.cos(lat);
    return { x: cl * Math.sin(lon), y: Math.sin(lat), z: cl * Math.cos(lon) };
  }
  function geoOfDir(d) {
    const len = Math.hypot(d.x, d.y, d.z) || 1;
    return { lon: Math.atan2(d.x, d.z), lat: Math.asin(clamp(d.y / len, -1, 1)) };
  }
  /** Centre direction of a cell. */
  function dirOfCell(i, j, W, H) {
    const g = geoOfCell(i, j, W, H);
    return dirOfGeo(g.lon, g.lat);
  }

  /** The local frame at a coordinate: the surface normal (up), north and east as unit tangents. */
  function frameOfGeo(lon, lat) {
    const sl = Math.sin(lon), cl = Math.cos(lon), sp = Math.sin(lat), cp = Math.cos(lat);
    return {
      up: { x: cp * sl, y: sp, z: cp * cl },
      north: { x: -sp * sl, y: cp, z: -sp * cl },
      east: { x: cl, y: 0, z: -sl }
    };
  }
  /** The tangent direction an observer facing `heading` (0 = north, +east, radians) looks along. */
  function headingDir(frame, heading) {
    const s = Math.sin(heading), c = Math.cos(heading);
    return {
      x: frame.north.x * c + frame.east.x * s,
      y: frame.north.y * c + frame.east.y * s,
      z: frame.north.z * c + frame.east.z * s
    };
  }
  /** Inverse of headingDir: the compass heading of a tangent vector at a coordinate. */
  function headingOf(lon, lat, v) {
    const f = frameOfGeo(lon, lat);
    return Math.atan2(v.x * f.east.x + v.y * f.east.y + v.z * f.east.z,
      v.x * f.north.x + v.y * f.north.y + v.z * f.north.z);
  }

  /* ============================================================================================
   * Exact spherical geodesy
   * ========================================================================================== */

  /**
   * The point reached by travelling `dist` scene units along the great circle that leaves (lon, lat) with initial
   * azimuth `bearing`. Standard spherical direct formula, no cosine clamp:
   *
   *   sin φ2 = sin φ1 cos δ + cos φ1 sin δ cos θ
   *   Δλ     = atan2(sin θ sin δ cos φ1, cos δ − sin φ1 sin φ2)
   *
   * `latLimit` is a presentation boundary, not part of the geodesic: when supplied, a destination beyond it is
   * returned at the limit with `clamped: true`, and the caller decides what to do. Terrain never passes it (a disc 23
   * cells across cannot reach the limit from a supported focus); walking does, to keep the documented polar boundary.
   */
  function destination(lon, lat, dist, bearing, latLimit) {
    const delta = dist / R_PLANET;
    const sinP = Math.sin(lat), cosP = Math.cos(lat);
    const sinD = Math.sin(delta), cosD = Math.cos(delta), sinB = Math.sin(bearing), cosB = Math.cos(bearing);
    const sinLat2 = sinP * cosD + cosP * sinD * cosB;
    const lat2 = Math.asin(clamp(sinLat2, -1, 1));
    const dLon = Math.atan2(sinB * sinD * cosP, cosD - sinP * sinLat2);
    const lon2 = wrapLon(lon + dLon);
    if (latLimit === undefined || latLimit === null) return { lon: lon2, lat: lat2, clamped: false };
    const limited = clamp(lat2, -latLimit, latLimit);
    return { lon: lon2, lat: limited, clamped: limited !== lat2 };
  }

  /** Exact great-circle distance in scene units, and the initial bearing from A to B. */
  function inverse(lonA, latA, lonB, latB) {
    const dLon = wrapDelta(lonB, lonA);
    const sd = Math.sin(dLon / 2), sl = Math.sin((latB - latA) / 2);
    const h = sl * sl + Math.cos(latA) * Math.cos(latB) * sd * sd;
    const dist = 2 * R_PLANET * Math.asin(Math.min(1, Math.sqrt(h)));
    /* Initial bearing at A (0 = north, +east). */
    const y = Math.sin(dLon) * Math.cos(latB);
    const x = Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(dLon);
    return { dist: dist, bearing: Math.atan2(y, x) };
  }

  /** Exact great-circle distance between two geographic points, in scene units. */
  function distance(lonA, latA, lonB, latB) {
    return inverse(lonA, latA, lonB, latB).dist;
  }

  /* ============================================================================================
   * Recorded ground
   * ========================================================================================== */

  /**
   * Recorded height in scene units, from the recorded metres.
   *
   * The production surface maps its full range linearly (±5000 m → ±4.2 units), which is right for a single 44-unit
   * patch but not for a planet-scale spike: one unit of relief is ≈1190 m, so a 21 m coastal lowland sits 0.018 units
   * above the sea and every shore, savanna and forest floor reads as a flooded plain (R3's first coastal captures had
   * trunks standing in water). The spike uses a square-root compression instead: the extremes still reach ±4.2 units, but
   * low ground keeps a readable relief (21 m → 0.28 u, 100 m → 0.59 u, 1000 m → 1.88 u, 5000 m → 4.2 u). This is a
   * documented presentation mapping local to Spike 2; the production surface, the simulator and the save format are
   * untouched.
   */
  function heightOf(S, metres) {
    const range = (S && S.TERRAIN_H) || 4.2;
    const full = 5000;
    const c = Math.max(-full, Math.min(full, metres || 0));
    return Math.sign(c) * Math.sqrt(Math.abs(c) / full) * range;
  }

  /**
   * Recorded height (scene units) at a continuous cell coordinate.
   *
   * `S.heightAtCell` takes **cell indices**, where the integer `i` is the value of cell i. This spike's continuous
   * coordinates are the ones `cellOfGeo` / `cellOfWalker` return, where a cell's *centre* is `i + 0.5`: geoOfCell(i)
   * and geoOfContinuousCell(i + 0.5) are the same longitude. Passing the continuous coordinate straight in therefore
   * read the average of cells i and i+1 — a half-cell shift east and south. Revision 3 measured the consequence but
   * misattributed it to the vertical mapping: at cell centres the shift left a p50 error of 100 m, a p95 of 824 m and
   * a maximum of 6.3 km, and drew **289 of 1,425 coastal cells on the wrong side of the sea datum** (measured in
   * spike2/bench-sampling.json). Subtracting half a cell before sampling is exact at every cell centre and leaves the
   * sampled field continuous; it is now the contract in spike2/sampling.js (cellCentredBilinear). The nearest-cell
   * alternative was also measured: exact at centres, but discontinuous at every boundary (mesas, 307 m jumps).
   *
   * Exactness at a cell centre is exactness of the **sample**, not of the terrain. Between centres the rendered mesh is a
   * chord approximation of this field, and that is where the remaining error lives: across three seeds and four difficult
   * regions the field error is p95 739 m and max 7,243 m, and chord sag is p95 2,511 m and max 10,139 m
   * (spike2/bench-fidelity.json). Returning the recorded value at a centre says nothing about how faithful the triangle
   * between two centres is; no comment here should be read as a terrain-fidelity claim. */
  function heightAt(S, P, fi, fj) {
    return heightOf(S, S.heightAtCell(P, fi - 0.5, fj - 0.5));
  }
  /** Radius of the ground at a coordinate: the planet's radius plus the recorded relief. */
  function groundRadiusAt(S, P, fi, fj) {
    return R_PLANET + heightAt(S, P, fi, fj);
  }
  /**
   * World position of a continuous cell coordinate. `alt` is height above the ground (0 for the ground itself).
   * `groundRadius` optionally replaces the analytic ground with the rendered surface's own radius — this is what stops
   * a plant or an eye floating above (or sinking below) the mesh, because a chord between two terrain samples lies
   * below the bilinear field. When it is supplied it is the authority for the ground.
   */
  function pointAtCell(S, P, fi, fj, alt, groundRadius) {
    const g = geoOfContinuousCell(fi, fj, P.W, P.H);
    const r = (groundRadius ? groundRadius(fi, fj) : groundRadiusAt(S, P, fi, fj)) + (alt || 0);
    const d = dirOfGeo(g.lon, g.lat);
    return { x: d.x * r, y: d.y * r, z: d.z * r, lon: g.lon, lat: g.lat, radius: r };
  }
  /** World position of a geographic coordinate at a radius. */
  function pointOfGeo(lon, lat, r) {
    const d = dirOfGeo(lon, lat);
    return { x: d.x * r, y: d.y * r, z: d.z * r };
  }

  /* ============================================================================================
   * Walking — a great-circle step, heading carried along the geodesic
   * ========================================================================================== */

  /**
   * Move a walker by `dist` scene units along the ground.
   *
   * forward/strafe are combined into one tangent azimuth relative to the current heading; the step is a direct geodesic
   * of exactly `dist` units, and the body heading is carried forward by the difference between the travel azimuth and
   * its forward continuation at the destination. That is the "heading preserved" property done correctly: the compass
   * bearing changes along a great circle (unless on a meridian or the equator), and the walker's body follows it, so
   * walking east for a full circumference returns you facing east at the place you started instead of spinning.
   *
   * Latitude clamps at LAT_LIMIT (a documented boundary). Longitude wraps at the antimeridian; there is no coordinate
   * seam in 3D.
   */
  function walk(S, P, walker, forward, strafe, dist) {
    const heading = walker.heading;
    /* The travel azimuth relative to the compass heading: forward is the heading, +strafe is 90° right of it. */
    const moveAz = heading + Math.atan2(strafe || 0, forward || 0);
    const travel = Math.hypot(forward || 0, strafe || 0);
    if (travel < 1e-9 || !(dist > 0)) {
      walker.alt = clamp(walker.alt, 0, EYE_HIGH);
      return walker;
    }
    const start = { lon: walker.lon, lat: walker.lat };
    const p = destination(start.lon, start.lat, dist, moveAz, LAT_LIMIT);
    /* Forward azimuth of the same great circle at the destination: step a hair further along the same circle from the
     * start and take the bearing from the destination to that point. */
    const beyondPoint = destination(start.lon, start.lat, dist + 0.5, moveAz);
    const beyond = bearingBetween(p.lon, p.lat, beyondPoint.lon, beyondPoint.lat);
    walker.lon = p.lon;
    walker.lat = p.lat;
    let h2 = heading + (beyond - moveAz);
    h2 = ((h2 + Math.PI) % TAU + TAU) % TAU - Math.PI;
    walker.heading = h2;
    walker.lastStep = { dist: dist, clamped: p.clamped, moveAz: moveAz, convergence: beyond - moveAz };
    walker.alt = clamp(walker.alt, 0, EYE_HIGH);
    return walker;
  }

  /** Bearing from A to B, initial azimuth at A. */
  function bearingBetween(lonA, latA, lonB, latB) {
    const dLon = wrapDelta(lonB, lonA);
    const y = Math.sin(dLon) * Math.cos(latB);
    const x = Math.cos(latA) * Math.sin(latB) - Math.sin(latA) * Math.cos(latB) * Math.cos(dLon);
    return Math.atan2(y, x);
  }

  /** Ground radius under a walker, with water treated as walkable (the sea surface, not the seabed). */
  function walkerRadius(S, P, walker, groundRadius) {
    const c = cellOfGeo(walker, P.W, P.H);
    const ground = groundRadius ? groundRadius(c.i, c.j) : R_PLANET + heightAt(S, P, c.i, c.j);
    return Math.max(ground, R_PLANET + 0.02) + (walker.alt || 0);
  }
  /** The walker's world position and the local frame it is standing in. */
  function walkerFrame(S, P, walker, groundRadius) {
    const f = frameOfGeo(walker.lon, walker.lat);
    const r = walkerRadius(S, P, walker, groundRadius);
    return {
      position: { x: f.up.x * r, y: f.up.y * r, z: f.up.z * r },
      up: f.up, north: f.north, east: f.east,
      forward: headingDir(f, walker.heading),
      heading: walker.heading, lon: walker.lon, lat: walker.lat, radius: r
    };
  }
  function createWalker(opts) {
    const o = opts || {};
    return {
      lon: o.lon === undefined ? 0 : wrapLon(o.lon),
      lat: o.lat === undefined ? 0 : clamp(o.lat, -LAT_LIMIT, LAT_LIMIT),
      heading: o.heading === undefined ? 0 : o.heading,
      alt: o.alt === undefined ? EYE_GROUND : clamp(o.alt, 0, EYE_HIGH),
      pitch: o.pitch === undefined ? 0 : o.pitch
    };
  }

  /** Continuous cell coordinates of a walker, so content can be planned around it without losing the fraction. */
  function cellOfWalker(walker, W, H) {
    return cellOfGeo(walker, W, H);
  }
  /** Cell index of a walker. */
  function cellIndex(walker, W, H) {
    return cellIndexOfGeo(walker, W, H);
  }

  const api = {
    TAU, D2R, R2D, CELL_UNITS, R_PLANET, LAT_LIMIT, EYE_GROUND, EYE_HIGH, METRES_PER_UNIT, EYE_METRES,
    clamp, wrapI, lerp, wrapLon, wrapDelta, distance, inverse, destination, bearingBetween,
    geoOfCell, geoOfContinuousCell, cellOfGeo, cellIndexOfGeo, dirOfGeo, geoOfDir, dirOfCell,
    frameOfGeo, headingDir, headingOf,
    heightOf, heightAt, groundRadiusAt, pointAtCell, pointOfGeo,
    walk, walkerRadius, walkerFrame, createWalker, cellOfWalker, cellIndex
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePlanet = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
