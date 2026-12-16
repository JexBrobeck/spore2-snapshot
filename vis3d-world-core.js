/* vis3d-world-core.js — T43 step 2 (VISIBLE-001 / VIEW-CONTRACT.md sections 1 to 4): the pure maths behind the one
 * camera and the region level.
 *
 * Contract — Owns: the altitude bands (globe, region, handoff), the tilt and fade curves, the planet-riding camera pose
 * for the region band, panning on the sphere, the phone fit of the whole globe, the vertical scale that blends from the
 * globe's relief to the close-up's, and the region ctx's cellToLocal (close-up units, +x east, +z south, y on the
 * visible ground or water, including the planet's curvature). Reads: plain numbers and a height function.
 * Writes: nothing. No DOM, no Three.js, no simulation, no planet RNG. Camera state is presentation only and never saved.
 *
 * Cell geometry is vis3d-core spherePointFromCell: (i + 0.5, j + 0.5) are cell centres, longitude from -pi, latitude
 * from the north pole. Loaded by vis3d.js as a side-effect import (it publishes window.Vis3DWorld) and by node tests
 * through require.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  /* smooth(a, b, x): 0 at a, 1 at b, eased; a may be larger than b. */
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* Globe relief (vis3d-globe-core): 9000 m of land is 0.022 R. Close-up (vis3d-surface-core): 44 units over 9 cells,
   * 5000 m is 4.2 units, depths clamp at -2500 m. */
  const RELIEF = 0.022, RELIEF_M = 9000, SIZE = 44, WINDOW_CELLS = 9, TERRAIN_H = 4.2, CLOSE_M = 5000;

  /* Altitude h above the ground in planet radii (VIEW-CONTRACT section 2). The globe level becomes the region level
   * below 0.92 and returns above 1.08 (1.0 with the 8 % hysteresis); the close-up takes over at 0.27. */
  const ALT = Object.freeze({
    REGION_IN: 0.92, REGION_OUT: 1.08, HANDOFF: 0.27, TILT_MAX: 55 * Math.PI / 180,
    CLOUD_OUT: [0.6, 0.35], TOWNS_OUT: [0.75, 0.4], MAX: 7, RADIUS_CELLS: 12, REBUILD_CELLS: 4, FOV: 42
  });

  /** Close-up units in one planet radius: a cell is 44/9 units and 2 pi / W radians. About 112 for W = 144. */
  function unitsPerR(W) { return (SIZE / WINDOW_CELLS) / (TAU / W); }
  /** 0 above the region band, 1 at the handoff: how far the chunk's relief has moved to the close-up's scale. */
  function regionBlend(h) { return smooth(ALT.REGION_IN, ALT.HANDOFF, h); }
  /** Camera tilt from straight down (radians): 0 at h 1.0, 55 degrees at the handoff. */
  function tiltFor(h) { return ALT.TILT_MAX * smooth(1.0, ALT.HANDOFF, h); }
  /** Cloud opacity: whole above 0.6, gone below 0.35. */
  function cloudAlpha(h) { return smooth(ALT.CLOUD_OUT[1], ALT.CLOUD_OUT[0], h); }
  /** T120 region cloud layer: fades in as the globe clouds fade out (0.6 to 0.35), then out across the handoff band (0.36 to 0.27). */
  function regionCloudAlpha(h) { return (1 - cloudAlpha(h)) * smooth(ALT.HANDOFF, ALT.HANDOFF + 0.09, h); }
  /** Town markers: whole above 0.75, gone below 0.4, where the ground's own night glow is large enough to read. */
  function townAlpha(h) { return smooth(ALT.TOWNS_OUT[1], ALT.TOWNS_OUT[0], h); }
  /** The region layers' fade: 0 at the top of the band, 1 from 0.8 down (ctx.fade). */
  function regionFade(h) { return smooth(1.0, 0.8, h); }
  /** The handoff blend toward the close-up: 0 above 0.36, 1 at 0.27 (ctx.handoff, for T60). */
  function handoffBlend(h) { return smooth(0.36, ALT.HANDOFF, h); }

  /**
   * Height of the ground above the sea surface, in planet radii, at relief blend t (0 globe scale, 1 close-up scale).
   * The sea surface stays at 0 at every scale, so water is never lifted or sunk; land never crosses it.
   */
  function liftAt(metres, t, W) {
    const m = Math.max(0, metres || 0);
    const globe = RELIEF * m / RELIEF_M, close = Math.min(m, CLOSE_M) / CLOSE_M * TERRAIN_H / unitsPerR(W);
    return globe + (close - globe) * clamp(t, 0, 1);
  }

  /** Fractional cell coordinates to a unit direction (vis3d-core spherePointFromCell, but fractional and allocation-free). */
  function dirFromCell(ci, cj, W, H, out) {
    const lon = ((ci + 0.5) / W) * TAU - Math.PI, lat = Math.PI / 2 - ((cj + 0.5) / H) * Math.PI, cl = Math.cos(lat);
    const o = out || {};
    o.x = cl * Math.sin(lon); o.y = Math.sin(lat); o.z = cl * Math.cos(lon);
    return o;
  }
  /** A direction to fractional cell coordinates, the inverse of dirFromCell. i is in [-0.5, W - 0.5). */
  function cellFromDir(v, W, H) {
    const len = Math.hypot(v.x, v.y, v.z) || 1, lat = Math.asin(clamp(v.y / len, -1, 1)), lon = Math.atan2(v.x, v.z);
    let ci = (lon + Math.PI) / TAU * W - 0.5;
    if (ci < -0.5) ci += W;
    if (ci >= W - 0.5) ci -= W;
    return { ci, cj: (Math.PI / 2 - lat) / Math.PI * H - 0.5 };
  }
  /** The tangent frame at a cell: up, east (i grows), south (j grows). Right-handed: east x up = south. */
  function frameAt(ci, cj, W, H) {
    const lon = ((ci + 0.5) / W) * TAU - Math.PI, lat = Math.PI / 2 - ((cj + 0.5) / H) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), so = Math.sin(lon);
    return {
      up: { x: cl * so, y: sl, z: cl * co },
      east: { x: co, y: 0, z: -so },
      south: { x: sl * so, y: -cl, z: sl * co }
    };
  }
  /** Keep the focus off the poles, where the tangent frame turns too fast to steer by. */
  function clampCell(s, W, H) {
    const lim = (Math.PI / 2 - 1.35) / Math.PI * H - 0.5;
    s.cj = clamp(s.cj, lim, H - 1 - lim);
    s.ci = ((s.ci + 0.5) % W + W) % W - 0.5;
    return s;
  }

  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  /**
   * The region camera in planet-local space. state: { ci, cj, h, heading } (heading 0 faces north, positive turns east).
   * groundLift: the ground under the focus in R. The camera sits h above that ground, tilted back from straight down by
   * tiltFor(h), and looks at it. Returns { pos, target, up } as plain vectors.
   */
  function regionPose(state, W, H, groundLift) {
    const f = frameAt(state.ci, state.cj, W, H), tau = tiltFor(state.h), c = Math.cos(state.heading || 0), s = Math.sin(state.heading || 0);
    const u = f.up, e = f.east, n = { x: -f.south.x, y: -f.south.y, z: -f.south.z };
    const d = { x: n.x * c + e.x * s, y: n.y * c + e.y * s, z: n.z * c + e.z * s };
    const r = 1 + (groundLift || 0), ct = Math.cos(tau), st = Math.sin(tau), h = state.h;
    const target = { x: u.x * r, y: u.y * r, z: u.z * r };
    const back = { x: u.x * ct - d.x * st, y: u.y * ct - d.y * st, z: u.z * ct - d.z * st };
    return {
      target,
      pos: { x: target.x + back.x * h, y: target.y + back.y * h, z: target.z + back.z * h },
      up: { x: d.x * ct + u.x * st, y: d.y * ct + u.y * st, z: d.z * ct + u.z * st },
      tilt: tau
    };
  }
  /** The heading (radians from north toward east) of a direction v projected onto the tangent plane at a cell. */
  function headingOf(v, ci, cj, W, H) {
    const f = frameAt(ci, cj, W, H);
    const east = dot(v, f.east), north = -dot(v, f.south);
    if (Math.abs(east) + Math.abs(north) < 1e-9) return 0;
    return Math.atan2(east, north);
  }
  /** Ground distance (R) one screen pixel covers at altitude h, straight down, for a view viewH pixels tall. */
  function panRate(h, viewH, fov) {
    return 2 * h * Math.tan((fov || ALT.FOV) * Math.PI / 360) / Math.max(1, viewH || 600);
  }
  /**
   * Drag the ground by (dx, dy) screen pixels: the spot under the finger stays under it (straight down; close under tilt).
   * Moves the focus along the heading's own axes, then converts the arc to cells.
   */
  function pan(state, dx, dy, W, H, viewH) {
    const a = panRate(state.h, viewH), c = Math.cos(state.heading || 0), s = Math.sin(state.heading || 0);
    /* screen right on the ground is (east cos - north sin), screen up is (north cos + east sin) */
    const right = -dx * a, fwd = dy * a;
    const arcE = right * c + fwd * s, arcN = -right * s + fwd * c;
    const lat = Math.PI / 2 - ((state.cj + 0.5) / H) * Math.PI;
    state.ci += arcE / (TAU / W) / Math.max(0.2, Math.cos(lat));
    state.cj -= arcN / (Math.PI / H);
    return clampCell(state, W, H);
  }
  /**
   * The globe camera's distance from the planet's centre that shows the whole globe, with its atmosphere (radius r),
   * on a screen of this aspect (width / height), with a small margin. A tall phone screen needs about twice the desktop's.
   */
  function fitDistance(aspect, fov, r, margin) {
    const vHalf = (fov || ALT.FOV) * Math.PI / 360, hHalf = Math.atan(Math.tan(vHalf) * Math.max(0.05, aspect || 1));
    return (r || 1.055) / Math.sin(Math.min(vHalf, hHalf)) * (margin || 1.04);
  }
  /** The shortest signed step from b to a round a ring of W. */
  function wrapDelta(d, W) { return ((d % W) + W * 1.5) % W - W / 2; }

  /**
   * The region ctx's cellToLocal (VIEW-CONTRACT section 4): close-up units in the focus-anchored frame at the chunk
   * centre {i, j} on the unit sphere, +x east, +y up, +z south. y is the ground (or the sea surface) at relief blend t,
   * and falls away with the planet's curvature, so marks sit on what the chunk draws. heightAt(i, j) is metres.
   */
  function makeCellToLocal(centre, W, H, heightAt, t) {
    const f = frameAt(centre.i, centre.j, W, H), U = unitsPerR(W), d = {};
    return function cellToLocal(i, j) {
      const jj = clamp(j, -0.49, H - 0.51);
      dirFromCell(i, jj, W, H, d);
      const r = 1 + liftAt(heightAt(i, jj), t, W);
      const p = { x: d.x * r - f.up.x, y: d.y * r - f.up.y, z: d.z * r - f.up.z };
      return { x: dot(p, f.east) * U, y: dot(p, f.up) * U, z: dot(p, f.south) * U };
    };
  }
  /*
   * T43 step 3: the handoff to the close-up with no cut. The close-up camera (vis3d-surface.js) orbits a target 0.9
   * units above the tile's flattened centre at (yaw, pitch, dist), x east and z south; its forward heading is -yaw.
   * At h = HANDOFF the region camera is the same camera: dist = h in close-up units, pitch = 90 deg minus the tilt,
   * and its field of view has eased from the globe's 42 deg to the close-up's 52 deg.
   */
  const SURFACE_FOV = 52, TARGET_UP = 0.9, CELL = SIZE / WINDOW_CELLS, TILE_HALF = SIZE / 2, FLAT_OUT = 40;
  function fovFor(h) { return ALT.FOV + (SURFACE_FOV - ALT.FOV) * handoffBlend(h); }
  /** The close-up camera that continues the region camera at this state. */
  function surfacePose(state, W) {
    return { yaw: -(state.heading || 0), pitch: Math.PI / 2 - tiltFor(state.h), dist: state.h * unitsPerR(W) };
  }
  /** Where the region camera resumes after the close-up hands back at its far limit: just past the handoff (8 % hysteresis). */
  function regionFromSurface(pose, k, W, H) {
    return clampCell({ ci: k % W, cj: (k / W) | 0, h: ALT.HANDOFF * 1.08, heading: -((pose && pose.yaw) || 0) }, W, H);
  }
  /** How far a chunk vertex (dx, dz close-up units from the centre cell) takes the tile's flat shape at the handoff:
      all of it on the tile, none beyond FLAT_OUT, so the chunk still meets the curved globe at its edge. */
  function flatWeight(dx, dz) { return 1 - smooth(TILE_HALF, FLAT_OUT, Math.max(Math.abs(dx), Math.abs(dz))); }
  /** The focus the region camera looks at: eased onto the chunk's centre cell as the handoff nears, so the close-up
      opens on the same spot. */
  function handoffFocus(state, centre, W) {
    const b = handoffBlend(state.h);
    return { ci: state.ci + wrapDelta(centre.i - state.ci, W) * b, cj: state.cj + (centre.j - state.cj) * b, h: state.h, heading: state.heading };
  }

  /** Rebuild the chunk once the focus has moved more than REBUILD_CELLS from the chunk's centre. */
  function needsRebuild(centre, ci, cj, W) {
    if (!centre) return true;
    return Math.abs(wrapDelta(ci - centre.i, W)) > ALT.REBUILD_CELLS || Math.abs(cj - centre.j) > ALT.REBUILD_CELLS;
  }

  const api = {
    ALT, RELIEF, RELIEF_M, SIZE, WINDOW_CELLS, TERRAIN_H, CLOSE_M, smooth,
    unitsPerR, regionBlend, tiltFor, cloudAlpha, regionCloudAlpha, townAlpha, regionFade, handoffBlend, liftAt,
    dirFromCell, cellFromDir, frameAt, clampCell, regionPose, headingOf, panRate, pan, fitDistance, wrapDelta,
    makeCellToLocal, needsRebuild, SURFACE_FOV, TARGET_UP, CELL, TILE_HALF, FLAT_OUT, fovFor, surfacePose, regionFromSurface, flatWeight, handoffFocus
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
