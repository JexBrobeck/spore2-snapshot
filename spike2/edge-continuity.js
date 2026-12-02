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

  /* ------------------------------------------------------------------------------------ boundary enumeration
   * Revision 2 probed one midpoint per side and kept a single neighbour. A side can be shared with several neighbours
   * over different spans and at different levels, and a neighbour's *hole* edge can coincide with our side while neither
   * outer edge does. The functions below enumerate every actual shared interval in cell coordinates.
   *
   * The antimeridian is treated as the seam it is: cell u is compared modulo W, so a west side at u = 0 meets an east
   * side at u = W. Subdivision identity is dyadic by construction (levelsOf), and coincidence comparisons are exact
   * within 1e-9 rather than derived from a midpoint or a hole count.
   */

  /** Metres of ground per grid segment across the whole tile: the quantity that decides which side is coarser. */
  function spacingOf(it, geo) {
    const ex = extentFor(it, geo), g = gridFor(it.holes);
    return Math.max(ex.width / g.segX, ex.depth / g.segY);
  }

  /** Cell-coordinate bounds, which are the coordinate in which neighbouring and wrapping are exact. */
  function cellBounds(it) { return boundsOf(it); }

  /** Vertical span of a tile between two of its own hole edges, in cell coordinates. */
  function spanOf(bounds, vertical, a0, a1) {
    return vertical ? [bounds.v0 + a0 * (bounds.v1 - bounds.v0), bounds.v0 + a1 * (bounds.v1 - bounds.v0)]
      : [bounds.u0 + a0 * (bounds.u1 - bounds.u0), bounds.u0 + a1 * (bounds.u1 - bounds.u0)];
  }

  /** True when a point lies inside a tile's bounds (used by the compatibility view and the tests). */
  function containsPoint(it, u, v) {
    const b = boundsOf(it);
    return u > b.u0 - 1e-9 && u < b.u1 + 1e-9 && v > b.v0 - 1e-9 && v < b.v1 + 1e-9;
  }

  /** Geographic positions of a tile's vertices along one side, in order (revision 1/2 compatibility). */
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

  /** A line descriptor in the revision 2 shape: our indices and the reference's samples. */
  function lineFor(side, extent, segX, segY, refExtent, refSeg) {
    return { name: side, idx: edgeIndices(segX, segY, side), ref: edgePoints(refExtent, side, refSeg) };
  }

  /** Reference samples of a neighbour's grid line over the span our side covers (revision 2 compatibility). */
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

  /**
   * Every shared interval of one tile, one entry per (side, neighbour, span):
   *   {side, axis, from, to, item, key, kind: 'outer'|'hole', seg, spacing, ownSeg, ownSpacing, constrain, wrap}
   * `from`/`to` are cell coordinates along the side (v for west/east, u for north/south). A side open to the void (world
   * edge, or a neighbour not drawn) simply produces no interval; nothing is invented for it.
   */
  function intervalsFor(it, items, geo) {
    const b = boundsOf(it), g = gridFor(it.holes), own = extentFor(it, geo);
    const W = geo.W, out = [];
    const sides = [['west', b.u0], ['east', b.u1], ['north', b.v0], ['south', b.v1]];
    for (const [side, at] of sides) {
      const vertical = side === 'west' || side === 'east';
      const lo = vertical ? b.v0 : b.u0, hi = vertical ? b.v1 : b.u1;
      const ownSeg = vertical ? g.segY : g.segX;
      const ownSpacing = spacingAlong(side, own, ownSeg);
      for (const o of items || []) {
        if (!o || o === it || o.key === it.key) continue;
        const ob = boundsOf(o), og = gridFor(o.holes), oe = extentFor(o, geo);
        const oSeg = vertical ? og.segY : og.segX;
        const oSpacing = spacingAlong(side, oe, oSeg);
        const wrap = Math.abs(oe.lon - own.lon) > Math.PI;
        /* Outer side coincidence: our line is the neighbour's opposite side. Wrapped by one world width if needed. */
        let d = vertical
          ? (side === 'west' ? ob.u1 - at : ob.u0 - at)
          : (side === 'north' ? ob.v1 - at : ob.v0 - at);
        if (vertical) { if (Math.abs(d - W) < 1e-9) d -= W; if (Math.abs(d + W) < 1e-9) d += W; }
        if (Math.abs(d) <= 1e-9) {
          const olo = vertical ? ob.v0 : ob.u0, ohi = vertical ? ob.v1 : ob.u1;
          const a = Math.max(lo, olo), z = Math.min(hi, ohi);
          if (z - a > 1e-9) out.push({ side: side, axis: vertical ? 'v' : 'u', from: a, to: z, item: o, key: o.key,
            kind: 'outer', seg: oSeg, spacing: oSpacing, ownSeg: ownSeg, ownSpacing: ownSpacing,
            constrain: ownSpacing < oSpacing - 1e-9, wrap: wrap,
            outerFrom: vertical ? ob.v0 : ob.u0, outerTo: vertical ? ob.v1 : ob.u1,
            refFrom: vertical ? ob.v0 : ob.u0, refTo: vertical ? ob.v1 : ob.u1, refSeg: oSeg });
        }
        /* Hole coincidence: one vertical side of a hole rectangle lies on our line (u), or one horizontal side (v).
         * The reference is then the neighbour's own grid line through that hole edge. */
        for (const h of o.holes || []) {
          const hSpan = vertical ? [h.y0, h.y1] : [h.x0, h.x1];
          const hFixed = vertical ? [h.x0, h.x1] : [h.y0, h.y1];
          for (const hf of hFixed) {
            let e = vertical ? (ob.u0 + hf * (ob.u1 - ob.u0)) - at : (ob.v0 + hf * (ob.v1 - ob.v0)) - at;
            if (vertical) { if (Math.abs(e - W) < 1e-9) e -= W; if (Math.abs(e + W) < 1e-9) e += W; }
            if (Math.abs(e) > 1e-9) continue;
            const sp = spanOf(ob, vertical, hSpan[0], hSpan[1]);
            const a = Math.max(lo, sp[0]), z = Math.min(hi, sp[1]);
            if (z - a <= 1e-9) continue;
            out.push({ side: side, axis: vertical ? 'v' : 'u', from: a, to: z, item: o, key: o.key,
              kind: 'hole', seg: oSeg, spacing: oSpacing, ownSeg: ownSeg, ownSpacing: ownSpacing,
              constrain: ownSpacing < oSpacing - 1e-9, wrap: wrap, hole: { x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1 },
              /* Which side of the hole rectangle lies on our line (0 = low edge, 1 = high edge). A test must not assume
               * the low side: the neighbour's grid line through the high edge is a different line. */
              holeLine: hf,
              outerFrom: sp[0], outerTo: sp[1],
              /* The neighbour's grid step is uniform across its whole side; a hole edge is only part of it. */
              refFrom: vertical ? ob.v0 : ob.u0, refTo: vertical ? ob.v1 : ob.u1, refSeg: oSeg });
          }
        }
      }
    }
    /* A hole that spans the full side names the same edge twice; keep one interval per (side, neighbour, span). */
    const seen = new Set(), uniq = [];
    for (const iv of out) {
      const id = [iv.side, iv.kind, iv.key, iv.from.toFixed(12), iv.to.toFixed(12)].join('|');
      if (seen.has(id)) continue;
      seen.add(id); uniq.push(iv);
    }
    /* Stable order: by side, then span, then neighbour, so nothing downstream depends on plan order. */
    uniq.sort((p, q) => (p.side < q.side ? -1 : p.side > q.side ? 1 : p.from - q.from || p.to - q.to || (p.key < q.key ? -1 : p.key > q.key ? 1 : 0)));
    return uniq;
  }

  /** Compatibility view of the enumeration: the coarsest interval on each side, if any. */
  function sidesFor(it, items, geo) {
    const out = { west: null, east: null, north: null, south: null };
    for (const iv of intervalsFor(it, items, geo)) {
      const cur = out[iv.side];
      if (!cur || iv.spacing > cur.spacing) out[iv.side] = iv;
    }
    return out;
  }

  /**
   * Reference breakpoints for one constrained interval: the coarser tile's grid positions, including the points that
   * BRACKET the interval. Revision 3 clipped to the interval and then padded its ends with fresh field samples, which
   * silently re-introduced the fine tile's own curvature at the ends (a measured 0.104 m mismatch against the neighbour's
   * straight edge on a 1/1024-cell tile). Bracketing samples make the interpolation between them the coarse straight
   * edge everywhere on the interval, which is the quantity the finer tile must copy.
   */
  function refPointsFor(iv, geo) {
    const n = Math.max(1, iv.refSeg || iv.seg);
    const rf = (iv.refFrom === undefined ? iv.outerFrom : iv.refFrom), rt = (iv.refTo === undefined ? iv.outerTo : iv.refTo);
    const step = (rt - rf) / n, out = [];
    for (let k = 0; k <= n; k++) {
      const p = rf + step * k;
      if (p >= iv.from - Math.abs(step) - 1e-9 && p <= iv.to + Math.abs(step) + 1e-9) out.push(p);
    }
    if (out.length < 2) out.push(iv.from - Math.abs(step), iv.to + Math.abs(step));
    return out;
  }

  /** Linear interpolation of a polyline given as [{p, h}] at cell coordinate p; clamped at both ends. */
  function interpAt(pts, p) {
    if (!pts.length) return NaN;
    if (p <= pts[0].p) return pts[0].h;
    if (p >= pts[pts.length - 1].p) return pts[pts.length - 1].h;
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].p <= p) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[hi], f = (p - a.p) / ((b.p - a.p) || 1);
    return a.h * (1 - f) + b.h * f;
  }

  /** Geographic position of a cell-coordinate point on a side, used only to sample the field at reference points. */
  function geoAtCell(ext, side, p, bounds) {
    const cb = bounds || { u0: 0, u1: 1, v0: 0, v1: 1 };
    if (side === 'west' || side === 'east') {
      return [side === 'west' ? ext.lon0 : ext.lon1, ext.lat0 + (ext.lat1 - ext.lat0) * ((p - cb.v0) / ((cb.v1 - cb.v0) || 1))];
    }
    return [ext.lon0 + (ext.lon1 - ext.lon0) * ((p - cb.u0) / ((cb.u1 - cb.u0) || 1)), side === 'north' ? ext.lat0 : ext.lat1];
  }

  /**
   * Lines for one tile. A line is {name, side, spacing, verts:[{a,b,p}], target(p), interval}. The target is the field
   * sampled on the *neighbour's* grid over the shared span, so it reproduces the neighbour's own piecewise-linear edge
   * without reading the neighbour's constrained heights (that would make the result depend on build order).
   *
   * `unsupported` records configurations this construction does not claim to solve: a neighbour that is itself finer than
   * something else on the same line (a chain across three levels). Nothing is silently averaged to hide one.
   */
  function linesForTile(it, items, geo) {
    const ext = extentFor(it, geo), cb = boundsOf(it), g = gridFor(it.holes), intervals = intervalsFor(it, items, geo);
    const lines = [], unsupported = [];
    let k = 0;
    for (const iv of intervals) {
      if (!iv.constrain) continue;
      const vertical = iv.side === 'west' || iv.side === 'east';
      const seg = vertical ? g.segY : g.segX;
      const refPts = refPointsFor(iv, geo);
      const pts = refPts.map(p => { const gp = geoAtCell(ext, iv.side, p, cb); return { p: p, h: 0, lon: gp[0], lat: gp[1] }; });
      const lo = refPts[0], hi = refPts[refPts.length - 1];
      /* A neighbour that is itself constrained on this same line would need its own final values; that chain is not
       * claimed continuous here. */
      const chain = intervalsFor(iv.item, items, geo).some(o => o.constrain && o.key !== it.key && o.spacing > iv.spacing + 1e-9);
      if (chain) unsupported.push({ reason: 'neighbour-constrained-against-coarser', side: iv.side, key: iv.key });
      const verts = [];
      for (let m = 0; m <= seg; m++) {
        const p = vertical ? cb.v0 + (cb.v1 - cb.v0) * (m / seg) : cb.u0 + (cb.u1 - cb.u0) * (m / seg);
        if (p < iv.from - 1e-9 || p > iv.to + 1e-9) continue;
        const a = vertical ? (iv.side === 'west' ? 0 : g.segX) : m;
        const b = vertical ? m : (iv.side === 'north' ? 0 : g.segY);
        verts.push({ a: a, b: b, p: p, lon: 0, lat: 0 });
      }
      lines.push({ name: iv.side + (iv.kind === 'hole' ? 'H' : '') + (k++ ? '#' + k : ''), side: iv.side, kind: iv.kind,
        spacing: iv.spacing, interval: iv, verts: verts, pts: pts, lo: lo, hi: hi });
    }
    return { lines: lines, sides: sidesFor(it, items, geo), intervals: intervals, unsupported: unsupported };
  }

  /**
   * Apply every line's requirement to the tile's vertex grid.
   *
   * Two rules replaced revision 2's behaviour:
   *  - nothing is averaged. A vertex reached by two lines gets one value only when their proposals agree within the
   *    tolerance; when they do not, the configuration is reported as unsupported and the coarser reference wins (ties by
   *    line name), so the failure is visible rather than smoothed into a third number;
   *  - statistics separate what was *proposed* from what was finally *applied*, and both departures from the field are
   *    measured per line.
   *
   * A line is {name, verts:[{a,b,p}], target(p), spacing} in the new contract, or {name, idx:[[a,b]], ref:[[lon,lat]]}
   * from revision 2, in which case the target is the field sampled on the reference polyline.
   */
  function constrainGrid(o) {
    const segX = o.segX, segY = o.segY, stride = segX + 1;
    const initial = o.heights.map(r => r.slice());
    const proposals = new Map();
    const lines = [];
    for (const raw of o.lines || []) {
      let verts = raw.verts, target = raw.target;
      /* The new contract supplies the reference as geographic points on the neighbour's grid; the revision 2 contract
       * supplied `ref` as a polyline of [lon, lat] pairs. Both end up as one target(p) over cell coordinates p. */
      if (!target && raw.pts && raw.pts.length) {
        const pts = raw.pts.map(q => ({ p: q.p, h: o.fieldAt(q.lon, q.lat) }));
        target = p => interpAt(pts, p);
      }
      if (!target && raw.ref) {
        const ref = raw.ref.map(p => ({ p: 0, h: o.fieldAt(p[0], p[1]), x: p[0], y: p[1] }));
        const vertical = raw.name === 'west' || raw.name === 'east';
        for (const r of ref) r.p = vertical ? r.y : r.x;
        target = p => interpAt(ref, p);
      }
      if (!verts && raw.idx) {
        const vertical = raw.name === 'west' || raw.name === 'east';
        verts = raw.idx.map(([a, b]) => { const q = o.pointAt(a, b); return { a: a, b: b, p: vertical ? q[1] : q[0] }; });
      }
      if (!verts || !target) continue;
      lines.push({ name: raw.name, side: raw.side, spacing: raw.spacing, verts: verts, target: target });
    }
    for (const line of lines) {
      for (const v of line.verts) {
        const want = line.target(v.p);
        if (!isFinite(want)) continue;
        const flat = v.b * stride + v.a;
        if (!proposals.has(flat)) proposals.set(flat, []);
        proposals.get(flat).push({ h: want, spacing: (line.spacing === undefined ? Infinity : line.spacing), line: line.name });
      }
    }
    const heights = initial.map(r => r.slice());
    const adjust = [], lineStats = {}, unsupported = [];
    for (const line of lines) lineStats[line.name] = { vertices: 0, proposedMax: 0, appliedMax: 0, meanAbsApplied: 0, sumAbs: 0 };
    for (const [flat, list] of proposals) {
      const i = flat % stride, j = (flat - i) / stride;
      const values = list.map(p => p.h);
      const spread = Math.max.apply(null, values) - Math.min.apply(null, values);
      let chosen;
      if (spread <= 1e-9) { chosen = values[0]; }
      else {
        const sorted = list.slice().sort((a, b) => (b.spacing - a.spacing) || (a.line < b.line ? -1 : a.line > b.line ? 1 : 0));
        chosen = sorted[0].h;
        unsupported.push({ kind: 'corner', i: i, j: j, spread: +spread.toFixed(6), chosen: +chosen.toFixed(6),
          values: values.map(v => +v.toFixed(6)), lines: list.map(p => p.line) });
      }
      heights[j][i] = chosen;
      const applied = chosen - initial[j][i];
      const proposed = values.map(v => v - initial[j][i]);
      adjust.push({ i: i, j: j, before: initial[j][i], proposed: proposed, after: chosen, delta: applied,
        lines: list.map(p => p.line) });
      for (const p of list) {
        const st = lineStats[p.line];
        if (!st) continue;
        st.vertices++; st.proposedMax = Math.max(st.proposedMax, Math.abs(p.h - initial[j][i]));
        st.appliedMax = Math.max(st.appliedMax, Math.abs(applied)); st.sumAbs += Math.abs(applied);
      }
    }
    for (const name in lineStats) {
      const st = lineStats[name];
      st.meanAbsApplied = +(st.vertices ? st.sumAbs / st.vertices : 0).toFixed(6);
      st.proposedMax = +st.proposedMax.toFixed(6); st.appliedMax = +st.appliedMax.toFixed(6);
      delete st.sumAbs;
    }
    const appliedDel = adjust.map(a => Math.abs(a.delta));
    const proposedMax = adjust.reduce((m, a) => Math.max(m, ...a.proposed.map(Math.abs)), 0);
    return { heights: heights, adjust: adjust, perLine: lineStats, unsupportedCorners: unsupported,
      cornerConflicts: unsupported, maxCornerConflict: unsupported.reduce((m, c) => Math.max(m, c.spread), 0),
      maxAdjust: appliedDel.length ? Math.max.apply(null, appliedDel) : 0, proposedMax: proposedMax,
      appliedMax: appliedDel.length ? Math.max.apply(null, appliedDel) : 0 };
  }

  /**
   * Deterministic boundary-dependency signature: everything a tile's constrained edge depends on besides its own holes.
   * Retention compares this alongside the hole signature, so a retained tile is rebuilt when a neighbour's subdivision or
   * the shared interval changes even though its holes did not, and is not rebuilt when nothing about the contract moved.
   * Entries are sorted and every number is quantised, so plan enumeration order cannot affect the string.
   */
  function boundarySignature(it, items, geo) {
    const intervals = intervalsFor(it, items, geo);
    const parts = intervals.map(iv => [iv.side, iv.kind, iv.key, iv.constrain ? 1 : 0,
      iv.seg, iv.ownSeg, iv.wrap ? 1 : 0,
      +(iv.from * 1e9).toFixed(0), +(iv.to * 1e9).toFixed(0),
      iv.hole ? [iv.hole.x0, iv.hole.x1, iv.hole.y0, iv.hole.y1].join(',') : '-'].join(':'));
    parts.sort();
    /* A complete contract must also notice a neighbour that disappears; the count is part of the identity. */
    return intervals.length + '|' + parts.join('|');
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

  /**
   * Height of the *emitted* triangle mesh under a point, in the tile's own local metres.
   *
   * `positions` is the Float32Array the renderer uploads (x,y,z per vertex) and `index` its triangle list. This is
   * deliberately independent of `surfaceAt`: it searches the triangles that were actually built, so a test can compare
   * the plan against what the page really emitted. Returns null where no emitted triangle covers the point.
   */
  function surfaceFromPositions(positions, index, x, z) {
    if (!positions || !index) return null;
    const px = i => positions[i * 3], pz = i => positions[i * 3 + 2], py = i => positions[i * 3 + 1];
    for (let t = 0; t + 2 < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2];
      const x0 = px(a), z0 = pz(a), x1 = px(b), z1 = pz(b), x2 = px(c), z2 = pz(c);
      const den = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      if (Math.abs(den) < 1e-12) continue;
      const l0 = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / den;
      const l1 = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / den;
      const l2 = 1 - l0 - l1;
      const eps = -1e-7;
      if (l0 < eps || l1 < eps || l2 < eps) continue;
      return l0 * py(a) + l1 * py(b) + l2 * py(c);
    }
    return null;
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

  /* Smooth value noise in noise-lattice units (period 1 in each argument). */
  function latticeNoise(x, z, seed) {
    const h2 = (a, b, c) => { let n = Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); n = Math.imul(n ^ (n >>> 15), 0x2545f491); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const gx = x, gz = z, x0 = Math.floor(gx), z0 = Math.floor(gz);
    const fx = sm(gx - x0), fz = sm(gz - z0);
    const a = h2(x0, z0, seed), b = h2(x0 + 1, z0, seed), c = h2(x0, z0 + 1, seed), d = h2(x0 + 1, z0 + 1, seed);
    return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
  }
  /*
   * Declared presentation detail in metres — THE single implementation, used by the page and the tests.
   *
   * Longitude is genuinely periodic: instead of sampling a flat lattice at `u * circumference` (which jumps when u wraps),
   * longitude is mapped onto a circle of the same circumference and the noise is sampled at that circle's coordinates,
   * `cos(2*pi*u)*rho` and `sin(2*pi*u)*rho`. Equivalent longitudes therefore give the same point, the field is continuous
   * across the antimeridian, and the detail keeps its original character: the same three noise scales (34 m, 9 m, 3.1 m)
   * and the same amplitudes as the revision-3 field. Latitude stays a straight coordinate (a sphere needs no seam away
   * from the poles). This is a periodic construction, not a wrapped call to a non-periodic function.
   */
  function generatedDetail(fi, fj, W) {
    const w = W || 144, TAU = Math.PI * 2, METRES_PER_CELL = 109000;
    const u = fi / w, v = fj / 72;
    const at = (scale, seed, phase) => {
      const rho = w * METRES_PER_CELL / (TAU * scale);
      const z = v * 72 * METRES_PER_CELL / scale + phase;
      const x = Math.cos(TAU * u) * rho, y = Math.sin(TAU * u) * rho;
      return 0.5 * (latticeNoise(x, z, seed) + latticeNoise(y, z + 0.37, seed));
    };
    return (at(34, 11, 0) - 0.5) * 9 + (at(9, 23, 1.7) - 0.5) * 2.4 + (at(3.1, 37, 3.3) - 0.5) * 0.7;
  }

  /** The detail the renderer used before revision 3.1 — kept only so the test can measure what changed and reproduce the
   *  antimeridian defect. Not used by the page. */
  function legacyDetail(fi, fj) {
    const h2 = (a, b, c) => { let n = Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1); n = Math.imul(n ^ (n >>> 15), 0x2545f491); n ^= n >>> 13; return (n >>> 0) / 4294967296; };
    const sm = t => t * t * (3 - 2 * t);
    const noise = (x, z, scale, seed) => { const gx = x / scale, gz = z / scale, x0 = Math.floor(gx), z0 = Math.floor(gz), fx = sm(gx - x0), fz = sm(gz - z0); const a = h2(x0, z0, seed), b = h2(x0 + 1, z0, seed), c = h2(x0, z0 + 1, seed), d = h2(x0 + 1, z0 + 1, seed); return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz; };
    const x = fi * 109000, z = fj * 109000;
    return (noise(x, z, 34, 11) - 0.5) * 9 + (noise(x, z, 9, 23) - 0.5) * 2.4 + (noise(x, z, 3.1, 37) - 0.5) * 0.7;
  }

  const api = { gridFor: gridFor, levelsOf: levelsOf, extentFor: extentFor, boundsOf: boundsOf, containsPoint: containsPoint,
    sidesFor: sidesFor, constrainGrid: constrainGrid, edgePoints: edgePoints, edgeIndices: edgeIndices,
    lineFor: lineFor, refAlong: refAlong, linesForTile: linesForTile, spacingAlong: spacingAlong, edgeHeight: edgeHeight, disagreement: disagreement,
    boundarySignature: boundarySignature, surfaceAt: surfaceAt, surfaceFromPositions: surfaceFromPositions,
    gridOf: gridOf, generatedDetail: generatedDetail, legacyDetail: legacyDetail, intervalsFor: intervalsFor, spacingOf: spacingOf,
    cellBounds: cellBounds, geoAtCell: geoAtCell, interpAt: interpAt, containsPoint: containsPoint };
  root.SpikeEdge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
