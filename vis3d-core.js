/* vis3d-core.js — VISUAL-001: the pure maths behind the 3D layer. No DOM, no WebGL, no Three.js, no simulation.
 *
 * Contract — Owns: the mapping between the planet's grid and a sphere, the orbit and moon angles the 2D views already
 * use, the drawing-buffer budget, and the decision to fall back to 2D. Reads: nothing. Writes: nothing.
 * Node-testable (tests/t_vis3d.js) so the mappings can be checked without a browser.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  // Readability choice (R3 §3.6): a 24-hour day takes 90 presentation seconds.
  // Preserve inverse day ratios. A locked globe has no free spin.
  function rotationRate(p) {
    if (p && p.locked === 1) return 0;
    return p && Number.isFinite(p.day) && p.day > 0 ? (TAU * 24 / 90) / p.day : TAU / 60;
  }
  /** The angle a body has reached at system time t — the same formula render.js's sysPos uses. */
  const orbitAngle = (b, t) => b.angle + TAU * t / b.period;
  /** A moon's angle: render.js:47's formula, unchanged. */
  const moonAngle = (m, t, n) => t * 12 / Math.pow(m.dist, 1.5) + n * 2.1;
  /** The direction from a planet toward its star: the planet's outward orbital position, reversed. The globe's light
   * must come from this side, or the lit and dark halves sit on the wrong sides of the system. */
  function sunDirection(p) {
    const len = Math.hypot(p.x, p.z) || 1;
    return { x: -p.x / len, y: 0.1, z: -p.z / len };
  }
  /** A moon's displayed orbital radius: derived from its recorded dist (makeSystem records 0.6–2.0), on a log scale so
   * near and far moons stay visibly apart. The angle stays moonAngle's; only the distance is a display choice. */
  function moonOrbitRadius(dist, bodyRadius) {
    const d = Math.max(0.05, dist || 1);
    return bodyRadius + 0.14 + 0.36 * Math.min(1, Math.log(1 + d) / Math.log(3));
  }
  /** A moon's mass as both the structural key and the sphere radius use it: a finite number clamped to 0–2. An imported
   * world can carry a missing, null or non-finite mass (saves.js validates planets but never moons), and the old code
   * disagreed about it — the key read a missing mass as 0 while the geometry got NaN. One rule, used in both places. */
  function moonMass(m) {
    const v = m && typeof m === 'object' ? m.mass : 0;
    return Number.isFinite(v) ? Math.min(2, Math.max(0, v)) : 0;
  }
  /** The scene's structural key: the properties buildSystem's geometry and markers are built from, in body and moon
   * order. Claim state, body size and each moon's effective mass (the input to its sphere radius, see moonMass). One JSON
   * structure, so no two numbers can run together: a flat join let two moons [1, 1] and one moon [1.1] both read "1.1".
   * A moon's recorded distance is excluded on purpose: placement is recalculated every frame, so it must never rebuild
   * the scene. Body colour is excluded for the same reason — it is refreshed per frame. */
  function systemStructureKey(system, bodies) {
    const seed = system && system.seed !== undefined ? system.seed : '';
    return JSON.stringify([seed, (bodies || []).map(b => [
      b.claimed ? 1 : 0,
      b.size,
      (b.moons || []).map(moonMass)
    ])]);
  }
  /** Orbit radii as canvas fractions, log-scaled between the first and last body — sysPos:32-35's mapping. */
  function orbitLayout(bodies) {
    const d0 = Math.log(bodies[0].dist), d1 = Math.log(bodies[bodies.length - 1].dist);
    return bodies.map(b => {
      const f = d1 > d0 ? (Math.log(b.dist) - d0) / (d1 - d0) : 0;
      return { f, rx: 0.11 + 0.36 * f }; // the fraction sysPos gives, before multiplying by canvas width
    });
  }
  /** A body's place on one flat orbital plane (audit: V1/V2 use one accurate plane, no invented inclinations). */
  function orbitPoint(b, t, layout) {
    const a = orbitAngle(b, t);
    return { x: layout.rx * Math.cos(a), z: layout.rx * Math.sin(a), a };
  }
  /** Cell -> point on the unit sphere. (i+0.5, j+0.5) are cell centres, so the round trip is exact. */
  function spherePointFromCell(i, j, W, H) {
    const lon = ((i + 0.5) / W) * TAU - Math.PI, lat = Math.PI / 2 - ((j + 0.5) / H) * Math.PI;
    const cl = Math.cos(lat);
    return { x: cl * Math.sin(lon), y: Math.sin(lat), z: cl * Math.cos(lon) };
  }
  /** A point on a sphere -> the grid cell under it. Matches globeLUT/cellAt: j from latitude, i wrapping in longitude. */
  function cellFromSpherePoint(p, W, H, radius) {
    const r = radius || 1, len = Math.hypot(p.x, p.y, p.z);
    if (!(len > 0)) return -1;
    const y = Math.max(-1, Math.min(1, p.y / len * (r / r)));
    const lat = Math.asin(y), lon = Math.atan2(p.x, p.z);
    const j = Math.min(H - 1, Math.max(0, Math.floor((Math.PI / 2 - lat) / Math.PI * H)));
    const i = Math.floor(((((lon + Math.PI) / TAU) % 1) + 1) % 1 * W) % W;
    return j * W + i;
  }
  function cellFromUV(u, v, W, H) {
    const i = Math.floor((((u % 1) + 1) % 1) * W) % W, j = Math.min(H - 1, Math.max(0, Math.floor((1 - v) * H)));
    return j * W + i;
  }
  function uvFromCell(i, j, W, H) { return { u: (i + 0.5) / W, v: 1 - (j + 0.5) / H }; }
  /** Where a ray from o along d first meets the sphere. -1 when it misses. Pure; the renderer feeds it a raycast ray. */
  function pickSphere(o, d, radius, W, H) {
    const len = Math.hypot(d.x, d.y, d.z);
    if (!(len > 0)) return -1;
    const dx = d.x / len, dy = d.y / len, dz = d.z / len;
    const b = o.x * dx + o.y * dy + o.z * dz, c = o.x * o.x + o.y * o.y + o.z * o.z - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return -1;
    const t = -b - Math.sqrt(disc);
    if (!(t > 0)) return -1;
    return cellFromSpherePoint({ x: o.x + dx * t, y: o.y + dy * t, z: o.z + dz * t }, W, H, radius);
  }
  /** The drawing-buffer size for a CSS box, under frame.js:37's rule: DPR at most 2, at most 900,000 pixels. */
  function fitCanvas(cssW, cssH, dpr, cap) {
    const C = cap || 900000;
    let d = Math.min(2, dpr || 1);
    const px = cssW * cssH * d * d;
    if (px > C) d *= Math.sqrt(C / px);
    return { w: Math.max(200, Math.round(cssW * d)), h: Math.max(150, Math.round(cssH * d)), dpr: d };
  }
  /** webgl when a context is available and nothing has failed; 2d otherwise. The loader never probes the map canvas. */
  function decide3D(cap) {
    if (!cap || cap.failed) return '2d';
    return cap.webgl2 || cap.webgl ? 'webgl' : '2d';
  }
  const api = { TAU, rotationRate, orbitAngle, moonAngle, orbitLayout, orbitPoint, sunDirection, moonOrbitRadius, moonMass, systemStructureKey, spherePointFromCell, cellFromSpherePoint, cellFromUV, uvFromCell, pickSphere, fitCanvas, decide3D };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vis3DMath = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
