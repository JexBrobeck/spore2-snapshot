/* spike0/world.js — VISUAL-007 M6 Spike 0: continuous terrain, the parts that can be reasoned about without a GPU.
 *
 * This is a prototype, not the M6 implementation. It exists to answer the questions the audit said must be measured
 * rather than assumed: what a chunk is, how its identity is derived, how neighbours are found, how edges stay
 * continuous, who owns a feature that crosses a boundary, and what a chunk costs to build.
 *
 * Coordinate convention (checked against the modules that already do this, not invented):
 *   vis3d-core.js spherePointFromCell:  lon = ((i+0.5)/W)*TAU - PI,  lat = PI/2 - ((j+0.5)/H)*PI
 *                                       x = cos(lat)sin(lon), y = sin(lat), z = cos(lat)cos(lon)
 *   vis3d-core.js cellFromSpherePoint:  j = floor((PI/2 - lat)/PI * H), clamped; i wraps in longitude
 *   vis3d-surface-core.js heightAtCell: bilinear in cell space, longitude wraps (wrapI), latitude clamps
 * The globe, the surface and this module therefore speak one language: radians, lon in [-PI, PI), lat in [-PI/2, PI/2),
 * cell centres at +0.5, cell k = j*W + i.
 *
 * Heights are sampled through the surface's own sampler (`heightAtCell`) and converted with its own `worldY`, so this
 * prototype cannot quietly disagree with the surface about where the ground is. `CELL_UNITS` is a prototype-specific
 * scene scale (one cell = one unit); production M6 should keep the surface's SIZE/9 relationship instead.
 *
 * Engine-agnostic: no DOM, no THREE. `require` in Node, `window.SpikeWorld` in the page.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const CELL_UNITS = 1; /* scene units across one simulation cell (prototype scale) */
  const LOD_SKIRT = 0.35; /* how far a skirt vertex drops below its edge, in scene units per LOD step */

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapI = (i, W) => ((i % W) + W) % W;

  /* ============================================================================================
   * 1. Geography — one coordinate, three representations, verified round trips
   * ========================================================================================== */

  /** Centre of cell (i, j) as a geographic coordinate. */
  function geoOfCell(i, j, W, H) {
    return { lon: ((wrapI(i, W) + 0.5) / W) * TAU - Math.PI, lat: Math.PI / 2 - ((clamp(j, 0, H - 1) + 0.5) / H) * Math.PI };
  }
  /** Continuous cell coordinates (i + fraction, j + fraction) for a geographic point. Longitude wraps; latitude clamps. */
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
  /** The globe's own point for a coordinate, so a surface position and a globe selection cannot disagree. */
  function pointOfGeo(geo, r) {
    const rad = r === undefined ? 1 : r, cl = Math.cos(geo.lat);
    return { x: rad * cl * Math.sin(geo.lon), y: rad * Math.sin(geo.lat), z: rad * cl * Math.cos(geo.lon) };
  }
  function geoOfPoint(p) {
    const len = Math.hypot(p.x, p.y, p.z) || 1;
    return { lon: Math.atan2(p.x, p.z), lat: Math.asin(clamp(p.y / len, -1, 1)) };
  }
  function wrapLon(lon) {
    let x = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI;
    if (x === -Math.PI) x = Math.PI - 1e-12; /* [-PI, PI): the antimeridian belongs to one side only */
    return x;
  }
  const lonToDeg = lon => (lon * 180) / Math.PI;
  const latToDeg = lat => (lat * 180) / Math.PI;

  /* ============================================================================================
   * 2. Identity — six separate things, because one string cannot mean all of them
   * ========================================================================================== */

  /**
   * Permanent world identity: what the save stores and what a player's world is. Never a runtime counter.
   * (The ordinal disambiguates two worlds that happen to share a seed inside one system.)
   */
  function worldId(P, ordinal) {
    return [P.p && P.p.seed, P.W, P.H, ordinal === undefined ? 0 : ordinal].join('.');
  }
  /**
   * Runtime world incarnation: bumped when a save is loaded over the live world, a world is replaced, or the page
   * re-creates its state. It is deliberately NOT part of a chunk's content key (the content key names the data, which
   * changes when the data changes); it exists to abandon work that belonged to the previous incarnation.
   */
  function createIncarnation() {
    let n = 0;
    return { next: () => ++n, now: () => n };
  }
  /** A chunk's place in the grid. Longitude wraps; latitude does not. */
  function chunkOfCell(i, j, cells, W, H) {
    const cw = Math.ceil(W / cells), ch = Math.ceil(H / cells);
    return { cx: wrapI(Math.floor(wrapI(i, W) / cells), cw), cy: clamp(Math.floor(clamp(j, 0, H - 1) / cells), 0, ch - 1) };
  }
  function chunkOfGeo(geo, cells, W, H) {
    const c = cellIndexOfGeo(geo, W, H);
    return chunkOfCell(c.i, c.j, cells, W, H);
  }
  function chunkCount(cells, W, H) {
    return { cw: Math.ceil(W / cells), ch: Math.ceil(H / cells) };
  }
  /** The cell rectangle a chunk covers, with longitude wrapping and latitude clamped. */
  function chunkCells(cx, cy, cells, W, H) {
    const n = chunkCount(cells, W, H);
    const cxx = wrapI(cx, n.cw), cyy = clamp(cy, 0, n.ch - 1);
    return { i0: cxx * cells, j0: cyy * cells, cells, cw: n.cw, ch: n.ch };
  }
  /** Chebyshev distance between chunks, shortest the long way round in longitude. */
  function chunkDistance(a, b, cw) {
    const dx = Math.abs(a.cx - b.cx), wrapDx = Math.min(dx, cw - dx);
    return Math.max(wrapDx, Math.abs(a.cy - b.cy));
  }
  /**
   * A content revision for the *neighbourhood* of a chunk, not the whole world: the cells the chunk draws plus a halo.
   * A change 20 cells away must not invalidate this chunk (the audit's §3), and the halo is the honest size of the
   * dependency — geometry bilinearly samples the next cell out, and shoreline/river predicates look one cell out too.
   */
  const CHUNK_HALO = 1;
  function chunkFingerprint(P, cx, cy, cells, halo) {
    const h = halo === undefined ? CHUNK_HALO : halo, W = P.W, H = P.H;
    const r = chunkCells(cx, cy, cells, W, H);
    let acc = 2166136261 >>> 0, seen = 0;
    const fields = ['elev', 'ice', 'flow', 'plank', 'biome'];
    for (const f of fields) {
      const a = P[f];
      if (!a || !a.length) continue;
      for (let j = r.j0 - h; j < r.j0 + cells + h; j++) {
        if (j < 0 || j >= H) continue;
        for (let i = r.i0 - h; i < r.i0 + cells + h; i++) {
          const v = a[j * W + wrapI(i, W)];
          acc ^= (Math.round(v) & 0xffff) + f.length; acc = Math.imul(acc, 16777619) >>> 0; seen++;
        }
      }
    }
    return (seen ? acc.toString(36) : '0') + '.' + seen.toString(36);
  }

  /* ============================================================================================
   * 3. Chunk geometry — sampled through the surface's own sampler, so edges are continuous by construction
   * ========================================================================================== */

  /**
   * Build one chunk's geometry. `res` is vertices per side (the LOD), `cells` the chunk's cells per side.
   * Heights come from `heightAtCell` (bilinear, wrapping, clamping) and `worldY` — the surface's own functions — so a
   * vertex shared by two chunks is the same number in both.
   */
  function chunkGeometry(P, S, cx, cy, opts) {
    const o = opts || {}, cells = o.cells || 3, res = Math.max(2, o.res || 9), W = P.W, H = P.H;
    const r = chunkCells(cx, cy, cells, W, H);
    const n = res + 1, verts = n * n;
    /* a skirt ring of the same size, dropped below the edge, so an LOD step cannot open a crack */
    const skirt = o.skirt === false ? 0 : 1;
    const total = verts + (skirt ? 4 * n : 0);
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    const wet = new Uint8Array(total);
    const uPerCell = CELL_UNITS / cells; /* scene units per cell in this chunk */
    let minY = Infinity, maxY = -Infinity;
    const sample = (fi, fj) => S.worldY(S.heightAtCell(P, fi, fj));

    for (let v = 0; v < n; v++) {
      for (let u = 0; u < n; u++) {
        const fi = r.i0 + (u / res) * cells, fj = clamp(r.j0 + (v / res) * cells, 0, H - 1e-6);
        const y = sample(fi, fj);
        const idx = v * n + u;
        pos[idx * 3] = (u / res - 0.5) * cells * uPerCell;
        pos[idx * 3 + 1] = y;
        pos[idx * 3 + 2] = (v / res - 0.5) * cells * uPerCell;
        /* Normals by central difference on the same sampler: a shared edge vertex gets the same normal from both sides. */
        const e = 0.25;
        const hx = sample(fi + e, fj) - sample(fi - e, fj), hz = sample(fi, fj + e) - sample(fi, fj - e);
        const dx = hx / (2 * e) / uPerCell, dz = hz / (2 * e) / uPerCell;
        const len = Math.hypot(dx, 1, dz) || 1;
        nor[idx * 3] = -dx / len; nor[idx * 3 + 1] = 1 / len; nor[idx * 3 + 2] = -dz / len;
        uv[idx * 2] = fi / W; uv[idx * 2 + 1] = 1 - fj / H;
        wet[idx] = y < S.worldY(0) ? 1 : 0;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    /* Index buffer: two triangles per quad, plus the skirt strips. */
    const quads = res * res;
    const idx = new Uint16Array(quads * 6 + (skirt ? 4 * res * 6 : 0));
    let at = 0;
    for (let v = 0; v < res; v++) {
      for (let u = 0; u < res; u++) {
        const a = v * n + u, b = a + 1, c = a + n, d = c + 1;
        idx[at++] = a; idx[at++] = c; idx[at++] = b;
        idx[at++] = b; idx[at++] = c; idx[at++] = d;
      }
    }
    let next = verts;
    if (skirt) {
      /* four edges, each a strip between the edge row and a copy of it dropped by LOD_SKIRT */
      const edges = [
        { pick: k => k, count: n }, { pick: k => k + res * n, count: n },
        { pick: k => k * n, count: n }, { pick: k => k * n + res, count: n }
      ];
      for (const e of edges) {
        const base = next;
        for (let k = 0; k < e.count; k++) {
          const src = e.pick(k), t = next + k;
          pos[t * 3] = pos[src * 3]; pos[t * 3 + 1] = pos[src * 3 + 1] - LOD_SKIRT; pos[t * 3 + 2] = pos[src * 3 + 2];
          nor[t * 3] = nor[src * 3]; nor[t * 3 + 1] = nor[src * 3 + 1]; nor[t * 3 + 2] = nor[src * 3 + 2];
          uv[t * 2] = uv[src * 2]; uv[t * 2 + 1] = uv[src * 2 + 1];
          wet[t] = wet[src];
        }
        next += e.count;
        for (let k = 0; k < e.count - 1; k++) {
          const a = e.pick(k), b = e.pick(k + 1), c = base + k, d = base + k + 1;
          idx[at++] = a; idx[at++] = c; idx[at++] = b;
          idx[at++] = b; idx[at++] = c; idx[at++] = d;
        }
      }
    }
    return {
      cx: cx, cy: cy, cells: cells, res: res,
      i0: r.i0, j0: r.j0,
      width: cells * uPerCell,
      pos: pos, nor: nor, uv: uv, idx: idx.slice(0, at), wet: wet,
      verts: total, tris: at / 3,
      minY: minY, maxY: maxY,
      waterY: S.worldY(0),
      /* the world-space centre of the chunk, used to place it and to sort it by distance */
      centre: { x: 0, y: (minY + maxY) / 2, z: 0 }
    };
  }

  /* ============================================================================================
   * 4. Features that cross boundaries — one owner, so nothing is drawn twice
   * ========================================================================================== */

  /**
   * A feature (a plant, an animal, a settlement) is owned by the chunk that contains its *anchor cell*: the cell whose
   * record gave rise to it. Drawing by the owner only is what prevents the duplicate-organism defect; the neighbour is
   * free to sample the same fields for continuity, but it does not draw the feature.
   */
  function featureOwner(cell, cells, W, H) {
    const i = wrapI(cell.i, W), j = clamp(cell.j, 0, H - 1);
    return chunkOfCell(i, j, cells, W, H);
  }
  function ownsFeature(chunk, cell, cells, W, H) {
    const o = featureOwner(cell, cells, W, H);
    return o.cx === chunk.cx && o.cy === chunk.cy;
  }
  /** Deterministic per-cell scatter inside the anchor cell: the same feature has the same local spot from any chunk. */
  function featureLocal(cell, kind, W, H) {
    let h = 2166136261 >>> 0;
    const s = (cell.i | 0) * 73856093 ^ (cell.j | 0) * 19349663 ^ (kind | 0) * 83492791;
    h ^= s; h = Math.imul(h, 16777619) >>> 0;
    const a = (h % 1000) / 1000, b = ((h >>> 10) % 1000) / 1000, c = ((h >>> 20) % 1000) / 1000;
    return { x: a, z: b, yaw: c * TAU };
  }

  const api = {
    TAU, CELL_UNITS, LOD_SKIRT, CHUNK_HALO, clamp, wrapI, wrapLon,
    geoOfCell, cellOfGeo, cellIndexOfGeo, pointOfGeo, geoOfPoint, lonToDeg, latToDeg,
    worldId, createIncarnation, chunkOfCell, chunkOfGeo, chunkCount, chunkCells, chunkDistance, chunkFingerprint,
    chunkGeometry, featureOwner, ownsFeature, featureLocal
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeWorld = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
