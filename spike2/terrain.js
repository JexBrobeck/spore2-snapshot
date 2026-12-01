/* spike2/terrain.js — VISUAL-008 M6 Spike 2: camera-relative terrain as one continuous geodesic disc.
 *
 * Why not chunks with skirts. The first Spike 2 build tessellated 6-cell chunks at three resolutions and hid the
 * level seams with skirts. Measured on the real planet, a coarse chunk edge next to a fine one separated by up to
 * **1.46 scene units**, because a one-cell coastal rise-and-fall disappears between coarse samples. A skirt deep enough
 * to hide that is a 1.5-unit wall at every chunk boundary — a visible ledge, which is worse than the crack. Stitching
 * the edges would fix the crack but not the wall, and the terrain is the ground the player stands on.
 *
 * What this module does instead. The terrain is **one indexed mesh**, a disc of rings centred on the observer's cell.
 * Every ring shares its vertices with the ring inside and outside it, so there is no boundary anywhere inside the disc
 * for a crack to open at: continuity is a property of the topology, not of a skirt that covers the failure. Detail is
 * camera-relative by construction: ring radii grow geometrically, and every ring has the same number of segments, so
 * the ground a few metres from the eye is sampled far more finely than the ground at the horizon, on the same mesh.
 *
 * The disc is rebuilt only when the observer crosses a cell boundary (a few milliseconds), and the record it returns
 * is owned by the caller: `dispose` is explicit and counted. Heights come from the surface's own `heightAtCell` /
 * `worldY`, so the ground is the recorded planet, never an invented one; no vertex position depends on the camera's
 * heading, altitude or budget.
 *
 * Engine-agnostic: no DOM, no THREE, no RNG. Node-testable.
 */
(function (root) {
  'use strict';

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TAU = Math.PI * 2;

  /* Ring radii in simulation cells. Geometric so the area of each annulus grows while its segment count stays fixed:
   * that is what makes the tessellation camera-relative. The outer ring is 23 cells (~112 scene units), beyond the
   * horizon at every altitude the prototype allows. */
  const RINGS = [0.45, 0.9, 1.45, 2.15, 3.05, 4.2, 5.7, 7.7, 10.2, 13.4, 17.4, 23];
  const SEGMENTS = 192;
  const CELL_UNITS = 44 / 9;       /* the production surface's own scene scale (SIZE / WINDOW_CELLS); tested */
  const R_PLANET = 144 * CELL_UNITS / TAU;

  /** Geographic coordinate of continuous cell coordinates. */
  function geoOfCellF(fi, fj, W, H) {
    return { lon: ((fi / W) * TAU - Math.PI), lat: Math.PI / 2 - (clamp(fj, 0, H) / H) * Math.PI };
  }
  function cellOfGeoF(lon, lat, W, H) {
    return { i: ((lon + Math.PI) / TAU) * W, j: clamp(((Math.PI / 2 - lat) / Math.PI) * H, 0, H - 1e-9) };
  }
  function wrapLon(lon) { let x = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI; return x === -Math.PI ? Math.PI - 1e-12 : x; }

  /** Geodesic destination from a continuous cell coordinate: `cells` away on bearing `bearing` (0 = north). */
  function destination(P, fi, fj, cells, bearing, latLimit) {
    const g = geoOfCellF(fi, fj, P.W, P.H);
    const d = cells * CELL_UNITS;
    const lat = clamp(g.lat + (d * Math.cos(bearing)) / R_PLANET, -(latLimit || Math.PI / 2), latLimit || Math.PI / 2);
    const lon = wrapLon(g.lon + (d * Math.sin(bearing)) / (R_PLANET * Math.max(0.08, Math.cos(lat))));
    const c = cellOfGeoF(lon, lat, P.W, P.H);
    return { i: c.i, j: c.j, lon: lon, lat: lat };
  }
  function dirOf(lon, lat) {
    const cl = Math.cos(lat);
    return { x: cl * Math.sin(lon), y: Math.sin(lat), z: cl * Math.cos(lon) };
  }

  /* ============================================================================================
   * 1. The disc
   * ========================================================================================== */

  /**
   * Build the terrain disc around a continuous cell focus.
   *   { P, S, focus: {i, j}, radius, segments, latLimit, biomes }
   * Returns plain arrays (positions, normals, colours, indices) and the measurements a report needs.
   */
  function buildDisc(opts) {
    const o = opts || {};
    const P = o.P, S = o.S;
    const focus = o.focus || { i: 0, j: 0 };
    const rings = o.rings || RINGS, segments = o.segments || SEGMENTS;
    const radius = o.radius === undefined ? R_PLANET : o.radius;
    const latLimit = o.latLimit === undefined ? 85 * Math.PI / 180 : o.latLimit;
    const verts = 1 + rings.length * segments;
    const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3);
    const idx = new Uint32Array(segments * 3 + (rings.length - 1) * segments * 6);
    let at = 0, minR = Infinity, maxR = -Infinity, minH = Infinity, maxH = -Infinity;

    const height = (fi, fj) => S.worldY(S.heightAtCell(P, fi, clamp(fj, 0, P.H)));
    const samplePoint = (fi, fj) => {
      const g = geoOfCellF(fi, fj, P.W, P.H), d = dirOf(g.lon, g.lat), h = height(fi, fj);
      return { x: d.x * (radius + h), y: d.y * (radius + h), z: d.z * (radius + h), h: h, d: d };
    };
    const put = (v, s, normal, colour) => {
      pos[v * 3] = s.x; pos[v * 3 + 1] = s.y; pos[v * 3 + 2] = s.z;
      nor[v * 3] = normal.x; nor[v * 3 + 1] = normal.y; nor[v * 3 + 2] = normal.z;
      col[v * 3] = colour[0]; col[v * 3 + 1] = colour[1]; col[v * 3 + 2] = colour[2];
      const r = Math.hypot(s.x, s.y, s.z);
      if (r < minR) minR = r; if (r > maxR) maxR = r;
      if (s.h < minH) minH = s.h; if (s.h > maxH) maxH = s.h;
    };
    /* Analytic normal from the recorded field, using the same sampler the vertex heights use. */
    const normalAt = (fi, fj) => {
      const e = 0.02;
      const pe = samplePoint(fi + e, fj), pw = samplePoint(fi - e, fj), pn = samplePoint(fi, fj + e), ps = samplePoint(fi, fj - e);
      const ex = (pe.x - pw.x) / (2 * e), ey = (pe.y - pw.y) / (2 * e), ez = (pe.z - pw.z) / (2 * e);
      const nx = (pn.x - ps.x) / (2 * e), ny = (pn.y - ps.y) / (2 * e), nz = (pn.z - ps.z) / (2 * e);
      let cx = ey * nz - ez * ny, cy = ez * nx - ex * nz, cz = ex * ny - ey * nx;
      const len = Math.hypot(cx, cy, cz) || 1;
      cx /= len; cy /= len; cz /= len;
      const base = samplePoint(fi, fj).d;
      if (cx * base.x + cy * base.y + cz * base.z < 0) { cx = -cx; cy = -cy; cz = -cz; }
      return { x: cx, y: cy, z: cz };
    };
    /* The ground's colour from the recorded biome, relief and slope. No new biome is invented. */
    const colourAt = (fi, fj, h, n, d) => {
      const i = ((Math.floor(fi) % P.W) + P.W) % P.W, j = clamp(Math.floor(fj), 0, P.H - 1), k = j * P.W + i;
      const prof = S.biomeProfile(P.biome ? P.biome[k] : 4, o.biomes);
      const base = prof ? prof.ground : [70, 96, 62];
      const up = Math.max(0, n.x * d.x + n.y * d.y + n.z * d.z), slope = 1 - clamp(up, 0, 1);
      const seed = (P.p && P.p.seed) | 0;
      const noise = S.hash ? S.hash(seed, Math.floor(fi) * 71 + Math.floor(fj) * 131) : 0.5;
      let c = base;
      if (h < 0) c = prof ? S.mix(prof.groundDark, prof.sea, 0.45) : [26, 60, 92];
      else if (slope > 0.2) c = prof ? S.mix(prof.rock, base, 0.3) : [120, 112, 100];
      else if (noise > 0.82) c = S.mix(base, [255, 250, 225], 0.1);
      else if (noise < 0.18) c = S.mix(base, [18, 22, 18], 0.12);
      const tmean = P.Tmean ? P.Tmean[k] : 0, ice = P.ice ? P.ice[k] : 0;
      if (h > 0.05 && (ice > 0.35 || tmean < -6)) c = S.mix(c, [235, 241, 246], clamp(ice, 0.35, 0.8));
      return [c[0] / 255, c[1] / 255, c[2] / 255];
    };

    /* Centre vertex. */
    {
      const s = samplePoint(focus.i, focus.j), n = normalAt(focus.i, focus.j), c = colourAt(focus.i, focus.j, s.h, n, s.d);
      put(0, s, n, c);
    }
    /* Ring vertices, from the inside out. */
    for (let k = 0; k < rings.length; k++) {
      for (let s = 0; s < segments; s++) {
        const bearing = (s / segments) * TAU;
        const p = destination(P, focus.i, focus.j, rings[k], bearing, latLimit);
        const pt = samplePoint(p.i, p.j), n = normalAt(p.i, p.j), c = colourAt(p.i, p.j, pt.h, n, pt.d);
        put(1 + k * segments + s, pt, n, c);
      }
    }
    /* Centre fan: outward-facing order is centre -> east neighbour -> this bearing. */
    for (let s = 0; s < segments; s++) {
      const a = 1 + s, b = 1 + ((s + 1) % segments);
      idx[at++] = 0; idx[at++] = b; idx[at++] = a;
    }
    /* Annulus strips. `a` is the inner ring vertex, `b` the next bearing on the inner ring, and the outer ring shares
     * the same bearing parameter because every ring has the same segment count. */
    for (let k = 0; k < rings.length - 1; k++) {
      const baseA = 1 + k * segments, baseB = 1 + (k + 1) * segments;
      for (let s = 0; s < segments; s++) {
        const s1 = (s + 1) % segments;
        const a = baseA + s, b = baseA + s1, c = baseB + s1, d = baseB + s;
        idx[at++] = a; idx[at++] = b; idx[at++] = c;
        idx[at++] = a; idx[at++] = c; idx[at++] = d;
      }
    }
    return {
      pos: pos, nor: nor, col: col, idx: idx.slice(0, at),
      verts: verts, tris: at / 3, rings: rings.slice(), segments: segments,
      focus: { i: focus.i, j: focus.j }, radius: radius,
      minR: minR, maxR: maxR, minH: minH, maxH: maxH,
      /* detail evidence: the same segment count over a growing radius, so spacing grows with distance */
      spacing: rings.map((r, i) => ({ ring: i, cells: r, segmentCells: +(r * TAU / segments).toFixed(3) })),
      version: o.version === undefined ? 0 : o.version
    };
  }

  /* ============================================================================================
   * 2. The residency of the disc: one record, rebuilt on a cell crossing
   * ========================================================================================== */

  /**
   * createTerrain({ P, S, rings, segments, latLimit, budgetMs, clock })
   *
   * Holds at most one disc. `update(focusCell)` rebuilds only when the observer's integer cell changes and returns
   * `{ record, built, ms }`; `dispose` is called by the caller through `clear()`. `replaceWorld` drops the disc and
   * bumps the epoch so nothing from the old planet can be drawn.
   */
  function createTerrain(opts) {
    const o = opts || {};
    if (!o.P || !o.S) throw new Error('terrain needs P and S');
    let P = o.P, S = o.S;
    const clock = o.clock || nowMs;
    const stat = {
      builds: 0, buildMs: 0, worstMs: 0, skipped: 0, epochs: 0, disposed: 0, overshoot: 0,
      verts: 0, tris: 0, rings: 0, segments: 0
    };
    const budgetMs = o.budgetMs === undefined ? 8 : o.budgetMs;
    let record = null, lastKey = '', epoch = 0, version = 0;

    function update(focusCell) {
      const key = Math.floor(focusCell.i) + ',' + Math.floor(focusCell.j);
      if (key === lastKey && record) { stat.skipped++; return { record: record, built: false, ms: 0 }; }
      const t0 = clock();
      version++;
      const rec = buildDisc({ P: P, S: S, focus: { i: focusCell.i, j: focusCell.j }, rings: o.rings, segments: o.segments,
        latLimit: o.latLimit, biomes: o.biomes, version: version });
      const ms = clock() - t0;
      stat.builds++; stat.buildMs += ms; if (ms > stat.worstMs) stat.worstMs = ms;
      if (ms > budgetMs) stat.overshoot++;
      stat.verts = rec.verts; stat.tris = rec.tris; stat.rings = rec.rings.length; stat.segments = rec.segments;
      record = rec; lastKey = key;
      return { record: rec, built: true, ms: ms };
    }
    function clear() { if (record) { stat.disposed++; record = null; } lastKey = ''; }
    function replaceWorld(nextP, nextS) {
      clear(); P = nextP || P; S = nextS || S; epoch++; stat.epochs++;
      return epoch;
    }
    return {
      update: update, clear: clear, replaceWorld: replaceWorld,
      record: () => record, epoch: () => epoch, source: () => ({ P: P, S: S }),
      stats: () => Object.assign({}, stat, { epoch: epoch, current: record ? { focus: record.focus, version: record.version, verts: record.verts, tris: record.tris } : null,
        avgMs: stat.builds ? stat.buildMs / stat.builds : 0 })
    };
  }

  const api = {
    RINGS, SEGMENTS, CELL_UNITS, R_PLANET, RING_COUNT: RINGS.length,
    destination, geoOfCellF, cellOfGeoF, buildDisc, createTerrain
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeTerrain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
