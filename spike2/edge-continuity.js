/* spike2/edge-continuity.js — M6-EDGE-01: shared-edge continuity between tiles of different subdivision.
 *
 * The planner subdivides each axis independently, so a tile's neighbour can have a different grid along the edge they
 * share. Each tile samples the continuous ground field at its own vertices, which makes the two boundary polylines
 * disagree wherever the field bends between the coarse samples (measured up to ~7 m on the zero-life fixture).
 *
 * The construction here is one rule: an edge belongs to the coarser of its two tiles. The finer tile resamples the ground
 * at the coarse grid's positions along the shared line and interpolates between those samples, so its boundary polyline
 * lies exactly on the coarse piecewise-linear edge and the two meshes share the same geometry. The rule depends only on
 * the two tiles' subdivision (from the deterministic plan), never on which tile was built first, so a rebuild, a
 * residency change or a rebase cannot change the result.
 *
 * Three quantities stay separate:
 *   recorded  — the simulation's elevation grid, sampled by the caller;
 *   field     — recorded + declared generated detail, the continuous function both tiles sample;
 *   rendered  — the field, except on a constrained boundary vertex, which sits on the coarse edge instead.
 * `adjust` reports how far each adjusted vertex departs from the field; nothing here claims that adjusted vertices still
 * sample the field exactly.
 *
 * Loaded as a plain script in the page (window.SpikeEdge) and required by the Node tests.
 */
(function (root) {
  'use strict';

  /** Subdivision for a tile: a dyadic base raised to the largest ownership-hole denominator, so every hole edge is a
   *  grid line. Shared by the renderer and the boundary solver so both agree on the grid. */
  function gridFor(holes) {
    const pow2 = n => { let k = 1; while (k < n) k <<= 1; return k; };
    let segX = 8, segY = 8;
    for (const h of holes || []) {
      const wx = h.x1 - h.x0, wy = h.y1 - h.y0;
      if (wx > 0) segX = Math.max(segX, Math.min(64, pow2(Math.round(1 / wx))));
      if (wy > 0) segY = Math.max(segY, Math.min(64, pow2(Math.round(1 / wy))));
    }
    return { segX: segX, segY: segY };
  }

  function levelsOf(it) {
    const nw = it.nw || Math.pow(2, it.level);
    const nh = it.nh || (it.levelY !== undefined ? Math.pow(2, it.levelY) : nw);
    return { nw: nw, nh: nh };
  }

  /** Geographic extent of a tile, in the same contract the renderer uses (metres around the tile's own anchor). */
  function extentFor(it, geo) {
    const lv = levelsOf(it);
    const lon = (it.i + (it.si + 0.5) / lv.nw) / geo.W * Math.PI * 2 - Math.PI;
    const lat = Math.PI / 2 - (it.j + (it.sj + 0.5) / lv.nh) / geo.H * Math.PI;
    const width = (Math.PI * 2 / geo.W / lv.nw) * geo.R * geo.latScale;
    const depth = (Math.PI / geo.H / lv.nh) * geo.R;
    return { lon: lon, lat: lat, width: width, depth: depth, nw: lv.nw, nh: lv.nh,
      lon0: lon - width / 2 / (geo.R * geo.latScale), lon1: lon + width / 2 / (geo.R * geo.latScale),
      lat0: lat + depth / 2 / geo.R, lat1: lat - depth / 2 / geo.R };
  }

  /** Cell-local coordinates of a tile's corners: u in cell units (i is the integer cell index), v likewise. */
  function boundsOf(it) {
    const lv = levelsOf(it);
    return { u0: it.i + it.si / lv.nw, u1: it.i + (it.si + 1) / lv.nw,
      v0: it.j + it.sj / lv.nh, v1: it.j + (it.sj + 1) / lv.nh };
  }

  function containsPoint(it, u, v) {
    const b = boundsOf(it);
    return u > b.u0 - 1e-9 && u < b.u1 + 1e-9 && v > b.v0 - 1e-9 && v < b.v1 + 1e-9;
  }

  /** Metres of edge per segment along `side`, the quantity that decides which side is the reference. */
  function spacingAlong(side, extent, seg) {
    const len = (side === 'west' || side === 'east') ? extent.depth : extent.width;
    return len / Math.max(1, seg);
  }

  /* Which tile is immediately across each edge: the item containing a point a whisker outside it. Resolved plans list
   * only drawn tiles, so a tile hidden inside a finer one is not considered. The comparison is in metres per segment:
   * a tile can have eight segments and still be far coarser than a neighbour if it spans a larger area. */
  function sidesFor(it, items, geo) {
    const b = boundsOf(it), g = gridFor(it.holes), own = extentFor(it, geo);
    const epsU = 1e-7 * (b.u1 - b.u0), epsV = 1e-7 * (b.v1 - b.v0);
    const cu = (b.u0 + b.u1) / 2, cv = (b.v0 + b.v1) / 2;
    const probe = { west: [b.u0 - epsU, cv], east: [b.u1 + epsU, cv], north: [cu, b.v0 - epsV], south: [cu, b.v1 + epsV] };
    const out = { west: null, east: null, north: null, south: null };
    for (const side in probe) {
      const [u, v] = probe[side];
      const ownSeg = (side === 'west' || side === 'east') ? g.segY : g.segX;
      const ownSpacing = spacingAlong(side, own, ownSeg);
      let best = null;
      for (const o of items || []) {
        if (o === it || o.key === it.key) continue;
        if (!containsPoint(o, u, v)) continue;
        const og = gridFor(o.holes), oe = extentFor(o, geo);
        const oSeg = (side === 'west' || side === 'east') ? og.segY : og.segX;
        const oSpacing = spacingAlong(side, oe, oSeg);
        /* The coarsest drawn neighbour at that point is the one whose edge is the reference. */
        if (!best || oSpacing > best.spacing) best = { item: o, seg: oSeg, extent: oe, spacing: oSpacing };
      }
      if (best) {
        /* Only constrain where the two tiles actually meet: our edge must lie on the neighbour's outer edge or on one of
         * its hole boundaries. A coarse tile also lies behind the surface of equal tiles, and snapping to its interior
         * grid line there would pull a correct equal-resolution seam apart. */
        const onBoundary = (() => {
          const eps = 1e-9;
          const ownEdgeLon = side === 'west' ? own.lon0 : side === 'east' ? own.lon1 : null;
          const ownEdgeLat = side === 'north' ? own.lat0 : side === 'south' ? own.lat1 : null;
          const near = (a, b) => Math.abs(a - b) <= eps;
          if (ownEdgeLon !== null) {
            if (near(ownEdgeLon, best.extent.lon0) || near(ownEdgeLon, best.extent.lon1)) return true;
            for (const h of best.item.holes || []) {
              const lon = best.extent.lon0 + (h.x0 === 0 ? 0 : h.x1 === 1 ? 1 : h.x0) * (best.extent.lon1 - best.extent.lon0);
              const lon1 = best.extent.lon0 + (h.x1 === 1 ? 1 : h.x1) * (best.extent.lon1 - best.extent.lon0);
              if (near(ownEdgeLon, lon) || near(ownEdgeLon, lon1)) return true;
              /* our edge may coincide with either vertical side of the hole */
              const lx0 = best.extent.lon0 + h.x0 * (best.extent.lon1 - best.extent.lon0);
              const lx1 = best.extent.lon0 + h.x1 * (best.extent.lon1 - best.extent.lon0);
              if (near(ownEdgeLon, lx0) || near(ownEdgeLon, lx1)) return true;
            }
            return false;
          }
          if (near(ownEdgeLat, best.extent.lat0) || near(ownEdgeLat, best.extent.lat1)) return true;
          for (const h of best.item.holes || []) {
            const ly0 = best.extent.lat0 + h.y0 * (best.extent.lat1 - best.extent.lat0);
            const ly1 = best.extent.lat0 + h.y1 * (best.extent.lat1 - best.extent.lat0);
            if (near(ownEdgeLat, ly0) || near(ownEdgeLat, ly1)) return true;
          }
          return false;
        })();
        out[side] = { item: best.item, key: best.item.key, extent: best.extent, seg: best.seg, spacing: best.spacing,
          ownSeg: ownSeg, ownSpacing: ownSpacing, onBoundary: onBoundary,
          constrain: onBoundary && ownSpacing < best.spacing - 1e-9 };
      }
    }
    return out;
  }

  /** Geographic positions of a tile's vertices along one side, in order. */
  function edgePoints(extent, side, seg) {
    const out = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      if (side === 'west' || side === 'east') out.push([side === 'west' ? extent.lon0 : extent.lon1, extent.lat0 + (extent.lat1 - extent.lat0) * t]);
      else out.push([extent.lon0 + (extent.lon1 - extent.lon0) * t, side === 'north' ? extent.lat0 : extent.lat1]);
    }
    return out;
  }

  /** Grid indices of the vertices on one side, in the same order as edgePoints. */
  function edgeIndices(segX, segY, side) {
    const out = [];
    if (side === 'west' || side === 'east') { const a = side === 'west' ? 0 : segX; for (let k = 0; k <= segY; k++) out.push([a, k]); }
    else { const b = side === 'north' ? 0 : segY; for (let k = 0; k <= segX; k++) out.push([k, b]); }
    return out;
  }

  /** A line descriptor: our vertices, and the reference samples (geo) they must lie on. */
  function lineFor(side, extent, segX, segY, refExtent, refSeg) {
    return { name: side, idx: edgeIndices(segX, segY, side), ref: edgePoints(refExtent, side, refSeg) };
  }

  /** The reference samples on the coarse tile's grid that lie on the same line as our edge, restricted to the span we
   *  share (with the two samples that straddle our endpoints). Handles the case where our edge lies inside the neighbour
   *  (a hole boundary): the reference is then the neighbour's interior grid line, not its outer edge. */
  function refAlong(neighbourExtent, segX, segY, side, ownExtent) {
    const out = [];
    if (side === 'west' || side === 'east') {
      const lon = side === 'west' ? ownExtent.lon0 : ownExtent.lon1;
      const n0 = neighbourExtent.lat0, n1 = neighbourExtent.lat1;
      const a = Math.max(0, Math.min(1, (lon - neighbourExtent.lon0) / (neighbourExtent.lon1 - neighbourExtent.lon0)));
      const nlon = neighbourExtent.lon0 + (neighbourExtent.lon1 - neighbourExtent.lon0) * a;
      const t0 = (ownExtent.lat0 - n0) / (n1 - n0), t1 = (ownExtent.lat1 - n0) / (n1 - n0);
      const lo = Math.max(0, Math.floor(Math.min(t0, t1) * segY) - 1), hi = Math.min(segY, Math.ceil(Math.max(t0, t1) * segY) + 1);
      for (let k = lo; k <= hi; k++) out.push([nlon, n0 + (n1 - n0) * (k / segY)]);
    } else {
      const lat = side === 'north' ? ownExtent.lat0 : ownExtent.lat1;
      const n0 = neighbourExtent.lon0, n1 = neighbourExtent.lon1;
      const a = Math.max(0, Math.min(1, (lat - neighbourExtent.lat0) / (neighbourExtent.lat1 - neighbourExtent.lat0)));
      const nlat = neighbourExtent.lat0 + (neighbourExtent.lat1 - neighbourExtent.lat0) * a;
      const t0 = (ownExtent.lon0 - n0) / (n1 - n0), t1 = (ownExtent.lon1 - n0) / (n1 - n0);
      const lo = Math.max(0, Math.floor(Math.min(t0, t1) * segX) - 1), hi = Math.min(segX, Math.ceil(Math.max(t0, t1) * segX) + 1);
      for (let k = lo; k <= hi; k++) out.push([n0 + (n1 - n0) * (k / segX), nlat]);
    }
    return out;
  }

  /** Every line of one tile that must follow a coarser neighbour, ready for constrainGrid. */
  function linesForTile(it, items, geo) {
    const ext = extentFor(it, geo), g = gridFor(it.holes);
    const sides = sidesFor(it, items, geo);
    const lines = [];
    for (const side of ['west', 'east', 'north', 'south']) {
      const s = sides[side];
      if (!s || !s.constrain) continue;
      const seg = (side === 'west' || side === 'east') ? g.segY : g.segX;
      lines.push({ name: side, idx: edgeIndices(g.segX, g.segY, side),
        ref: refAlong(s.extent, gridFor(s.item.holes).segX, gridFor(s.item.holes).segY, side, ext) });
    }
    return { lines: lines, sides: sides };
  }

  /**
   * Snap every vertex on each line to the reference polyline: reference heights are the field at the reference's own
   * sample positions, and each of our vertices takes the linear interpolation between the two samples that straddle it.
   * Returns the new heights plus every adjustment, so the departure from the field stays visible.
   *
   * A corner can belong to two constrained lines (or to two neighbours on one edge). Each line proposes a height; where
   * the proposals disagree the vertex takes their mean, which is deterministic and symmetric in the lines' order, and the
   * conflict is recorded in `cornerConflicts` so an unresolved disagreement is reported rather than hidden.
   */
  function constrainGrid(o) {
    const segX = o.segX, segY = o.segY;
    const heights = o.heights.map(r => r.slice());
    const adjust = [], perLine = {}, proposals = new Map();
    for (const line of o.lines || []) {
      const ref = line.ref.map(p => ({ x: p[0], y: p[1], h: o.fieldAt(p[0], p[1]) }));
      /* Parameter along the line by position, not by index, so unequal subdivisions are compared honestly. */
      const axis = (line.name === 'west' || line.name === 'east' || line.name === 'holeW' || line.name === 'holeE') ? 1 : 0;
      const r0 = ref[0][axis === 1 ? 'y' : 'x'], r1 = ref[ref.length - 1][axis === 1 ? 'y' : 'x'];
      const rn = ref.length - 1;
      let maxAdj = 0, sum = 0;
      const verts = line.verts || line.idx.map(([a, b]) => ({ a: a, b: b, x: o.pointAt(a, b)[0], y: o.pointAt(a, b)[1] }));
      for (const v of verts) {
        const val = axis === 1 ? v.y : v.x;
        const t = Math.max(0, Math.min(1, (val - r0) / (r1 - r0 || 1)));
        const x = t * rn, i = Math.min(rn - 1, Math.floor(x)), f = x - i;
        const want = ref[i].h * (1 - f) + ref[i + 1].h * f;
        if (!proposals.has(v.b * (segX + 1) + v.a)) proposals.set(v.b * (segX + 1) + v.a, []);
        proposals.get(v.b * (segX + 1) + v.a).push(want);
        adjust.push({ line: line.name, i: v.a, j: v.b, before: o.heights[v.b][v.a], after: want,
          delta: want - o.heights[v.b][v.a] });
      }
      perLine[line.name] = { vertices: verts.length, maxAdjust: +maxAdj.toFixed(6), meanAdjust: +(sum / verts.length).toFixed(6) };
    }
    const cornerConflicts = [];
    for (const [flat, list] of proposals) {
      const i = flat % (segX + 1), j = (flat - i) / (segX + 1);
      const want = list.reduce((a, b) => a + b, 0) / list.length;
      const spread = Math.max.apply(null, list) - Math.min.apply(null, list);
      if (list.length > 1 && spread > 1e-9) cornerConflicts.push({ i: i, j: j, spread: spread, lines: list.length });
      heights[j][i] = want;
    }
    return { heights: heights, adjust: adjust, perLine: perLine, cornerConflicts: cornerConflicts,
      maxCornerConflict: cornerConflicts.reduce((m, c) => Math.max(m, c.spread), 0),
      maxAdjust: adjust.reduce((m, a) => Math.max(m, Math.abs(a.delta)), 0) };
  }

  /**
   * Deterministic boundary-dependency signature: everything a tile's constrained edge depends on besides its own holes.
   * Retention compares this alongside the hole signature, so a retained tile is rebuilt when a neighbour's subdivision or
   * the shared interval changes even though its holes did not, and is not rebuilt when nothing about the contract moved.
   * Entries are sorted and every number is quantised, so plan enumeration order cannot affect the string.
   */
  function boundarySignature(it, items, geo) {
    const ext = extentFor(it, geo), g = gridFor(it.holes);
    const sides = sidesFor(it, items, geo);
    const parts = [];
    for (const side of ['west', 'east', 'north', 'south']) {
      const s = sides[side];
      if (!s) continue;
      const og = gridFor(s.item.holes);
      /* Shared span along the edge, in cell coordinates of this tile; quantised so float noise cannot churn rebuilds. */
      const along = (side === 'west' || side === 'east')
        ? [Math.max(ext.lat1, s.extent.lat1), Math.min(ext.lat0, s.extent.lat0)]
        : [Math.max(ext.lon0, s.extent.lon0), Math.min(ext.lon1, s.extent.lon1)];
      const wrap = Math.abs(s.extent.lon - ext.lon) > Math.PI;
      parts.push([side, s.key, og.segX, og.segY, g.segX, g.segY,
        s.constrain ? 1 : 0, s.onBoundary ? 1 : 0, wrap ? 1 : 0,
        +(along[0] * 1e6).toFixed(0), +(along[1] * 1e6).toFixed(0),
        (s.item.holes || []).length].join(':'));
    }
    parts.sort();
    return parts.join('|');
  }

  /**
   * Height of the actual rendered surface at tile-local (u,v) in [0,1], using the post-constraint grid and the same
   * diagonal the index buffer uses (i0-i2-i1 and i1-i2-i3). Returns null when the point falls in an ownership hole, so a
   * caller can tell "no surface here" from a valid sample instead of silently falling back to the field.
   */
  function surfaceAt(grid, u, v) {
    if (!grid || !grid.heights) return null;
    const segX = grid.segX, segY = grid.segY;
    if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) return null;
    for (const h of grid.holes || []) {
      if (u > h.x0 + 1e-9 && u < h.x1 - 1e-9 && v > h.y0 + 1e-9 && v < h.y1 - 1e-9) return null;
    }
    const fx = Math.min(segX - 1e-12, u * segX), fy = Math.min(segY - 1e-12, v * segY);
    const a = Math.max(0, Math.floor(fx)), b = Math.max(0, Math.floor(fy));
    const tx = fx - a, ty = fy - b;
    const h00 = grid.heights[b][a], h10 = grid.heights[b][a + 1];
    const h01 = grid.heights[b + 1][a], h11 = grid.heights[b + 1][a + 1];
    /* The index buffer splits each quad along the i1-i2 diagonal: (00,01,10) and (10,01,11). */
    return tx + ty <= 1
      ? h00 + tx * (h10 - h00) + ty * (h01 - h00)
      : h11 + (1 - tx) * (h01 - h11) + (1 - ty) * (h10 - h11);
  }

  /** A grid the surface query can use, from a built tile record. */
  function gridOf(tileRec) {
    return { segX: tileRec.segment[0], segY: tileRec.segment[1], heights: tileRec.raw, holes: tileRec.holes };
  }

  /** Boundary height of a tile along one side at fraction t, interpolated from its own vertices. */
  function edgeHeight(o) {
    const { segX, segY, heights } = o;
    return (side, t) => {
      if (side === 'west' || side === 'east') {
        const a = side === 'west' ? 0 : segX, x = Math.max(0, Math.min(1, t)) * segY;
        const i = Math.min(segY - 1, Math.floor(x)), f = x - i;
        return heights[i][a] * (1 - f) + heights[i + 1][a] * f;
      }
      const b = side === 'north' ? 0 : segY, x = Math.max(0, Math.min(1, t)) * segX;
      const i = Math.min(segX - 1, Math.floor(x)), f = x - i;
      return heights[b][i] * (1 - f) + heights[b][i + 1] * f;
    };
  }

  /** Maximum vertical disagreement between two adjacent tiles along their shared edge, sampled at every fine vertex and
   *  every midpoint, in metres. The edges must run along the same line; `a` is the finer tile. */
  function disagreement(fine, coarse, side, samples) {
    const ea = edgeHeight(fine), eb = edgeHeight(coarse);
    let worst = 0, at = 0;
    const n = samples || 64;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const d = Math.abs(ea(side, t) - eb(side, t));
      if (d > worst) { worst = d; at = t; }
    }
    return { max: worst, t: at };
  }

  /** Declared presentation detail in metres, continuous in cell coordinates so adjacent tiles agree on the field. */
  function generatedDetail(fi, fj) {
    const h2 = (a, b, c) => { let n = Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); n = Math.imul(n ^ (n >>> 15), 0x2545f491); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const noise = (x, z, scale, seed) => { const gx = x / scale, gz = z / scale, x0 = Math.floor(gx), z0 = Math.floor(gz), fx = sm(gx - x0), fz = sm(gz - z0); const a = h2(x0, z0, seed), b = h2(x0 + 1, z0, seed), c = h2(x0, z0 + 1, seed), d = h2(x0 + 1, z0 + 1, seed); return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz; };
    const x = fi * 109000, z = fj * 109000;
    return (noise(x, z, 34, 11) - 0.5) * 9 + (noise(x, z, 9, 23) - 0.5) * 2.4 + (noise(x, z, 3.1, 37) - 0.5) * 0.7;
  }

  const api = { gridFor: gridFor, levelsOf: levelsOf, extentFor: extentFor, boundsOf: boundsOf, containsPoint: containsPoint,
    sidesFor: sidesFor, constrainGrid: constrainGrid, edgePoints: edgePoints, edgeIndices: edgeIndices,
    lineFor: lineFor, refAlong: refAlong, linesForTile: linesForTile, spacingAlong: spacingAlong, edgeHeight: edgeHeight, disagreement: disagreement,
    boundarySignature: boundarySignature, surfaceAt: surfaceAt, gridOf: gridOf, generatedDetail: generatedDetail };
  root.SpikeEdge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
