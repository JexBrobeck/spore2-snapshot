/* spike2/collide.js — VISUAL-008 M6 Spike 2 R2: ground-following and lightweight trunk collision (pure).
 *
 * Track D asks for experimental collision against the rendered terrain and against trunks, and for no camera burial or
 * floating. The ground part is solved by construction in scene.js: the observer's radius is the **rendered** triangle
 * radius under them plus their eye height, so there is no state in which the eye can be below the mesh or hovering at a
 * stale altitude. This module holds the parts that are worth checking without a browser:
 *
 *   clampAltitude   alt >= 0 (the observer may not go under the ground);
 *   trunkPush       the tangential correction that moves a walker out of a trunk it has walked into;
 *   applyPush       that correction expressed in latitude and longitude, so the walker's record stays geographic.
 *
 * Nothing here steps the simulation or knows about a camera. Node-testable.
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /**
   * Push a walker out of a set of vertical cylinders.
   *   walker  { lon, lat }             geographic, mutated only through `applyPush` by the caller
   *   frame   { up, north, east }      local frame at the walker
   *   pos     { x, y, z }              walker world position on the ground
   *   trunks  [{ x, y, z, r }]         trunk centres on the ground and their radii
   *   bodyR   the walker's own radius, in scene units
   * Returns the tangential push (east/north components) and how many trunks it touched. A trunk whose centre is more
   * than `bodyR + r` away in the tangent plane is ignored, so this is O(nearby), not O(forest).
   */
  function trunkPush(walker, frame, pos, trunks, bodyR) {
    let e = 0, n = 0, hits = 0;
    const br = bodyR === undefined ? 0.28 : bodyR;
    for (const t of trunks || []) {
      /* Away from the trunk: the push must separate the body, not move it through the axis. */
      const dx = pos.x - t.x, dy = pos.y - t.y, dz = pos.z - t.z;
      /* Tangent-plane offset: remove the component along up, so a trunk on a slope is not treated as a hill. */
      const hu = dx * frame.up.x + dy * frame.up.y + dz * frame.up.z;
      const te = dx * frame.east.x + dy * frame.east.y + dz * frame.east.z;
      const tn = dx * frame.north.x + dy * frame.north.y + dz * frame.north.z;
      const lim = (t.r || 0.1) + br;
      const d2 = te * te + tn * tn;
      if (d2 >= lim * lim) continue;
      const d = Math.sqrt(d2);
      if (d < 1e-6) {
        /* Exactly on the axis: push north, deterministically. */
        n += lim; hits++; continue;
      }
      const push = (lim - d) / d;
      e += te * push; n += tn * push; hits++;
      /* The vertical component tells the caller whether the trunk is actually at this height; a canopy instance high
       * above the eye is not something the observer walks into. */
      if (Math.abs(hu) > 1.6) { e -= te * push; n -= tn * push; hits--; }
    }
    return { east: e, north: n, hits: hits };
  }

  /** Apply a tangent-plane push to a walker's geographic coordinate. Small angles; exact enough for a body radius. */
  function applyPush(PL, walker, push, radius) {
    if (!push || (!push.east && !push.north)) return walker;
    const R = radius || PL.R_PLANET;
    const dLat = push.north / R;
    const dLon = push.east / (R * Math.max(0.05, Math.cos(walker.lat)));
    walker.lat = clamp(walker.lat + dLat, -PL.LAT_LIMIT, PL.LAT_LIMIT);
    walker.lon = PL.wrapLon(walker.lon + dLon);
    return walker;
  }

  function clampAltitude(walker, min) {
    const m = min === undefined ? 0 : min;
    if (!(walker.alt >= m)) walker.alt = m;
    return walker.alt;
  }

  const api = { trunkPush, applyPush, clampAltitude };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeCollide = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
