/* spike2/planet.js — VISUAL-008 M6 Spike 2: the geographic frame the 3D landscape is built on.
 *
 * Spike 0 fixed the coordinate language (radians; lon in [-PI, PI); lat in [-PI/2, PI/2); cell centres at +0.5;
 * k = j*W + i). Spike 1 stayed in that flat cell plane because a 2D prototype is a top-down map. A navigable
 * landscape is not a map: the ground curves away, the horizon exists because the world is round, and walking west
 * across the antimeridian must not end at a wall. This module therefore turns the recorded cell grid into a sphere
 * and back, and it is the only place in Spike 2 that does so.
 *
 * Contract — Owns: cell <-> geo <-> direction conversion, the recorded height as a radius, the local east/north/up
 * frame, geodesic walking that preserves heading, and the camera's world transform. Reads: the planet's recorded grid
 * through the surface's own `heightAtCell` / `worldY` (passed in as `S`), and nothing else. Writes: nothing.
 * No DOM, no THREE, no RNG, no simulation step. Node-testable.
 *
 * The geometry is a presentation scale, not a measurement: one simulation cell is `CELL_UNITS` scene units (the same
 * SIZE/9 relationship the production surface already uses), so a plant whose descriptor is 2.3 units tall is 2.3
 * units tall whether it stands in the production tile or in this spike. R_PLANET is derived from that scale and the
 * grid, not chosen for looks: a 144-cell circumference is 144 * CELL_UNITS long, and a sphere is that long around.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /* Production surface scale: SIZE (44) across WINDOW_CELLS (9). Kept as a literal because reading it from
   * Vis3DSurface at load time would make this module depend on load order; t_m6_spike2 checks the two agree. */
  const CELL_UNITS = 44 / 9;
  /* One turn around the planet: the grid's circumference at the same scene scale. */
  const R_PLANET = 144 * CELL_UNITS / TAU;
  /* The camera may not walk past this latitude; the recorded latitude does not wrap, and Spike 0 documented the
   * polar clamp as a hard boundary. Spike 2 keeps that boundary but places it where the terrain is still coherent. */
  const LAT_LIMIT = 85 * D2R;
  /* Eye height above the ground for ground-level exploration, and the highest the prototype lets the observer rise.
   * Presentation values; the report records them as configuration, not as a player-character contract. */
  const EYE_GROUND = 0.35, EYE_HIGH = 7.5;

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

  /** Recorded height (scene units) at continuous cell coordinates, through the surface's own sampler. */
  function heightAt(S, P, fi, fj) {
    return S.worldY(S.heightAtCell(P, fi, fj));
  }
  /** Radius of the ground at a coordinate: the planet's radius plus the recorded relief. */
  function groundRadiusAt(S, P, fi, fj) {
    return R_PLANET + heightAt(S, P, fi, fj);
  }
  /** World position of a continuous cell coordinate. `alt` is height above the ground (0 for the ground itself). */
  function pointAtCell(S, P, fi, fj, alt) {
    const g = geoOfContinuousCell(fi, fj, P.W, P.H);
    const r = groundRadiusAt(S, P, fi, fj) + (alt || 0);
    const d = dirOfGeo(g.lon, g.lat);
    return { x: d.x * r, y: d.y * r, z: d.z * r, lon: g.lon, lat: g.lat, radius: r };
  }
  /** World position of a geographic coordinate at a radius. */
  function pointOfGeo(lon, lat, r) {
    const d = dirOfGeo(lon, lat);
    return { x: d.x * r, y: d.y * r, z: d.z * r };
  }

  /* ============================================================================================
   * Walking — continuous movement along the surface, heading preserved
   * ========================================================================================== */

  /**
   * Move a walker by `dist` scene units along the tangent, then project it back onto the ground.
   *
   * The step is a great-circle step in the local frame (dLat = d*cos(h)/R, dLon = d*sin(h)/(R*cos(lat))), which is
   * exactly what "walk forward" means on a sphere and is why the compass heading survives a circumnavigation: after
   * 360 degrees of eastward travel the walker returns to the same longitude still facing east, rather than having
   * turned by the map's own distortion. Latitude clamps at LAT_LIMIT (a documented boundary, not a wall the player
   * can fall off); longitude wraps at the antimeridian without a seam because there is no coordinate seam in 3D.
   */
  function walk(S, P, walker, forward, strafe, dist) {
    const heading = walker.heading;
    /* A strafe is a step along the heading 90 degrees to the right; the two combine into one tangent step. */
    const hx = Math.sin(heading) * forward + Math.cos(heading) * strafe;
    const hy = Math.cos(heading) * forward - Math.sin(heading) * strafe;
    const mag = Math.hypot(hx, hy);
    if (mag > 1e-9) {
      const dLat = (dist * (hy / mag)) / R_PLANET;
      const dLon = (dist * (hx / mag)) / (R_PLANET * Math.max(0.05, Math.cos(walker.lat)));
      walker.lat = clamp(walker.lat + dLat, -LAT_LIMIT, LAT_LIMIT);
      walker.lon = wrapLon(walker.lon + dLon);
    }
    walker.alt = clamp(walker.alt, 0, EYE_HIGH);
    return walker;
  }

  /** Ground radius under a walker, with water treated as walkable (the sea surface, not the seabed). */
  function walkerRadius(S, P, walker) {
    const c = cellOfGeo(walker, P.W, P.H);
    const ground = R_PLANET + heightAt(S, P, c.i, c.j);
    return Math.max(ground, R_PLANET + 0.02) + (walker.alt || 0);
  }
  /** The walker's world position and the local frame it is standing in. */
  function walkerFrame(S, P, walker) {
    const f = frameOfGeo(walker.lon, walker.lat);
    const r = walkerRadius(S, P, walker);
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

  /* Distance along the surface between two geographic points, in scene units. */
  function distance(lonA, latA, lonB, latB) {
    const dLon = wrapDelta(lonB, lonA);
    const x = dLon * Math.cos((latA + latB) / 2), y = latB - latA;
    return Math.hypot(x, y) * R_PLANET;
  }

  const api = {
    TAU, D2R, R2D, CELL_UNITS, R_PLANET, LAT_LIMIT, EYE_GROUND, EYE_HIGH,
    clamp, wrapI, lerp, wrapLon, wrapDelta, distance,
    geoOfCell, geoOfContinuousCell, cellOfGeo, cellIndexOfGeo, dirOfGeo, geoOfDir, dirOfCell,
    frameOfGeo, headingDir, headingOf,
    heightAt, groundRadiusAt, pointAtCell, pointOfGeo,
    walk, walkerRadius, walkerFrame, createWalker, cellOfWalker, cellIndex
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePlanet = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
