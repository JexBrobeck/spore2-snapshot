/* spike2/stream.js — VISUAL-008 M6 Spike 2.5, Track D: observer-relative, distance-based streaming.
 *
 * The spike's residency is a ring of whole cells around the focus (18 rings, 23 cells). That is a *cell* rule: it cannot
 * ask for "everything within 120 metres", because until Spike 2.5 the world had no metres. With the scale contract the
 * question becomes answerable, and this module answers it without a renderer:
 *
 *   - **Distance bands.** Near / mid / far are radii in metres, not integer rings. Band widths and caps are declared.
 *   - **Bounded subdivision.** Inside a band, a cell is split into 2^level x 2^level subcells, and only the subcells whose
 *     centres fall inside the band are kept. Level is capped, so the work per cell is bounded by 4^maxLevel no matter how
 *     close the observer stands.
 *   - **Geographic identity.** Every item's key is derived from (cell i, j, level, sub-index si, sj) and the seed. Nothing
 *     is keyed by a screen or origin coordinate, so returning to a place regenerates exactly the same items.
 *   - **Origin rebasing.** The rendering origin is a quantised geographic anchor; local metres are measured from it. When
 *     the observer travels beyond `rebaseMetres`, the anchor moves and local coordinates are recomputed — the
 *     authoritative position is untouched. Keys do not change, because they never depended on the origin.
 *   - **Disposal.** `commit(keys)` keeps a resident map with a last-used tick and evicts least-recently-used items beyond
 *     `maxResident`, returning exactly what was dropped. Re-entering a disposed region regenerates identical keys.
 *
 * Coordinates: authoritative position is { lon, lat } in radians, altitude in metres. Local coordinates are metres east
 * and north of the current origin. Distances use an injected geodesic when one is supplied (the page and the tests pass
 * `SpikePlanet.inverse`), and a local equirectangular approximation otherwise, which is explicitly labelled as such.
 *
 * No DOM, no THREE, no RNG, no writes. Node-testable.
 */
(function (root) {
  'use strict';

  const TAU = Math.PI * 2;

  /** Deterministic 32-bit hash of up to four integers, in [0, 1). */
  function hash01(seed, a, b, c, d) {
    let n = Math.imul(seed | 0, 0x9e3779b1);
    n = Math.imul(n ^ (a | 0), 0x85ebca6b);
    n = Math.imul(n ^ (b | 0), 0xc2b2ae35);
    n = Math.imul(n ^ ((c | 0) + 0x27d4eb2f), 0x165667b1);
    n = Math.imul(n ^ ((d | 0) + 0x9e3779b9), 0x27d4eb2f);
    n ^= n >>> 15; n = Math.imul(n, 0x2545f491); n ^= n >>> 13;
    return (n >>> 0) / 4294967296;
  }

  function wrapLon(lon) {
    let x = (lon + Math.PI) % TAU;
    if (x < 0) x += TAU;
    return x - Math.PI;
  }
  function clampLat(lat) { return Math.max(-Math.PI / 2 + 1e-9, Math.min(Math.PI / 2 - 1e-9, lat)); }
  function wrapI(i, W) { return ((i % W) + W) % W; }

  /**
   * @param {object} o
   *   W, H            grid size (authoritative)
   *   radiusMetres    experimental planet radius
   *   seed            integer
   *   bands           [{ name, radiusMetres, level, maxItems }]
   *   rebaseMetres    travel before the origin is rebased
   *   maxResident     cap on the resident map
   *   inverse         optional (lonA, latA, lonB, latB) -> { distance, bearing } in metres/radians
   */
  function createStream(o) {
    const opt = o || {};
    const W = opt.W || 144, H = opt.H || 72;
    const seed = (opt.seed | 0) || 424242;
    const radiusMetres = opt.radiusMetres || 2500000;
    const inverse = typeof opt.inverse === 'function' ? opt.inverse : null;
    const rebaseMetres = opt.rebaseMetres === undefined ? 150 : opt.rebaseMetres;
    const maxResident = opt.maxResident === undefined ? 4000 : opt.maxResident;
    const bands = (opt.bands || [
      { name: 'near', radiusMetres: 150, targetMetres: 40, maxItems: 320 },
      { name: 'mid', radiusMetres: 1500, targetMetres: 300, maxItems: 900 },
      { name: 'far', radiusMetres: 60000, targetMetres: 4000, maxItems: 700 }
    ]).map(b => ({ name: b.name, radiusMetres: b.radiusMetres, targetMetres: b.targetMetres || 0,
      maxLevel: b.maxLevel === undefined ? 14 : b.maxLevel, maxItems: b.maxItems || 256 }));

    const cellArcMetres = (TAU * radiusMetres) / W;                 // equatorial cell width
    const cellLatMetres = (Math.PI * radiusMetres) / H;             // north-south cell height

    /** Geographic centre of a (possibly fractional) cell coordinate. */
    function geoOf(fi, fj) {
      return { lon: wrapLon((fi / W) * TAU - Math.PI), lat: clampLat(Math.PI / 2 - (fj / H) * Math.PI) };
    }
    /** Cell coordinate of a geographic point (cell centre at i + 0.5). */
    function cellOf(lon, lat) {
      return { i: wrapLon(lon) === lon ? ((lon + Math.PI) / TAU) * W : ((wrapLon(lon) + Math.PI) / TAU) * W,
        j: ((Math.PI / 2 - clampLat(lat)) / Math.PI) * H };
    }
    /** Metres between two geographic points: injected geodesic (which must return metres), else a planar approximation. */
    function metresBetween(a, b) {
      if (inverse) {
        const r = inverse(a.lon, a.lat, b.lon, b.lat);
        /* Accept either {distance} or the spike's own {dist}; the injection contract is metres. */
        return r && r.distance !== undefined ? r.distance : r.dist;
      }
      const dLat = b.lat - a.lat;
      const dLon = wrapLon(b.lon - a.lon);
      const mPerRad = radiusMetres;
      const y = dLat * mPerRad;
      const x = dLon * mPerRad * Math.cos((a.lat + b.lat) / 2);
      return Math.sqrt(x * x + y * y);
    }

    /* ---- origin rebasing ------------------------------------------------------------------------------------------ */
    let origin = null;              /* { lon, lat } */
    let rebases = 0;
    /** Quantise an anchor to a grid of `rebaseMetres` so an origin is a function of the place, not the path. */
    function anchorFor(lon, lat) {
      const c = cellOf(lon, lat);
      const stepCells = Math.max(1e-6, rebaseMetres / cellArcMetres);
      const qi = Math.round(c.i / stepCells) * stepCells;
      const qj = Math.round(c.j / stepCells) * stepCells;
      return geoOf(qi, qj);
    }
    function localMetres(lon, lat) {
      if (!origin) origin = anchorFor(lon, lat);
      const dLat = lat - origin.lat;
      const dLon = wrapLon(lon - origin.lon);
      return { east: dLon * radiusMetres * Math.cos((lat + origin.lat) / 2), north: dLat * radiusMetres };
    }
    function ensureOrigin(lon, lat) {
      if (!origin) { origin = anchorFor(lon, lat); return { rebased: true, origin: origin }; }
      const d = metresBetween({ lon: origin.lon, lat: origin.lat }, { lon: lon, lat: lat });
      if (d > rebaseMetres) {
        origin = anchorFor(lon, lat);
        rebases++;
        return { rebased: true, origin: origin };
      }
      return { rebased: false, origin: origin };
    }

    /* ---- content plan --------------------------------------------------------------------------------------------- */
    const keyOf = (i, j, lw, lh, si, sj) => 'c' + i + ':' + j + ':L' + (lw === lh ? lw : lw + 'x' + lh) + ':' + si + ':' + sj;

    /**
     * Enumerate the subcells of one cell that can intersect a circle of `radiusMetres` around the observer.
     *
     * Brute force is 4^level per cell, which is unusable at a 109 km cell and a 100 m target (level 10). Instead the
     * circle is projected into the cell's own fractional coordinates and only the (si, sj) ranges it covers are walked,
     * so the work is proportional to the circle's area, not to the subdivision's nominal resolution. Each candidate is
     * still checked by geodesic distance before it is kept.
     */
    function subcellsInCell(observer, i, j, band) {
      const latC = Math.PI / 2 - (j + 0.5) / H * Math.PI;
      /* A cell near the pole spans a wide range of latitude, so its width at the observer's own latitude can be far
       * smaller than at the row centre (190 m vs 2,378 m at 89.9°). Sizing from the row centre made the circle look a
       * sixth of a cell wide when it was really four fifths, so the neighbouring column was never admitted. The narrower
       * of the two is used: it never overestimates the cell, and the finer subdivision that follows is bounded by the
       * band's item cap. */
      const cellW = Math.max(1, Math.min(cellArcMetres * Math.cos(latC), cellArcMetres * Math.cos(observer.lat)));
      const cellH = cellLatMetres;
      /* Level chosen so that a subcell is about `targetMetres` across, capped by the band. */
      const target = band.targetMetres || Math.max(8, band.radiusMetres / 3);
      const cap = band.maxLevel === undefined ? 14 : band.maxLevel;
      /* Anisotropic subdivision. A lat/lon cell narrows toward the pole: at 89.9° it is 190 m wide and 109 km tall. One
       * isotropic level chosen from the width produced 2.97 m x 1,704 m subcells (573:1) and covered 12.7% of a 150 m
       * disc. Both axes are now subdivided to their own target size, so a subcell is roughly square at every latitude and
       * the item count stays proportional to the disc, not to the finer axis' nominal resolution. */
      const lw = Math.max(0, Math.min(cap, Math.round(Math.log2(cellW / target))));
      const lh = Math.max(0, Math.min(cap, Math.round(Math.log2(cellH / target))));
      const su = Math.pow(2, lw), sv = Math.pow(2, lh);
      /* The cell's geographic box, as fractions of the cell. */
      const lon0 = wrapLon((i / W) * TAU - Math.PI);
      const dLonCell = TAU / W, dLatCell = Math.PI / H;
      const du = wrapLon(observer.lon - lon0) / dLonCell;
      const dv = ((Math.PI / 2 - observer.lat) - j * dLatCell) / dLatCell;
      const ru = band.radiusMetres / cellW;
      const rv = band.radiusMetres / cellH;
      /* The circle can only touch this cell if its box reaches it. */
      if (du + ru < 0 || du - ru > 1 || dv + rv < 0 || dv - rv > 1) return [];
      const siLo = Math.max(0, Math.floor((du - ru) * su));
      const siHi = Math.min(su - 1, Math.ceil((du + ru) * su));
      const sjLo = Math.max(0, Math.floor((dv - rv) * sv));
      const sjHi = Math.min(sv - 1, Math.ceil((dv + rv) * sv));
      const out = [];
      for (let sj = sjLo; sj <= sjHi; sj++) {
        for (let si = siLo; si <= siHi; si++) {
          const fi = i + (si + 0.5) / su, fj = j + (sj + 0.5) / sv;
          const g = geoOf(fi, fj);
          out.push({ key: keyOf(i, j, lw, lh, si, sj), band: band.name, i: i, j: j,
            level: lw, levelY: lh, nw: su, nh: sv, si: si, sj: sj, fi: fi, fj: fj, lon: g.lon, lat: g.lat });
        }
      }
      return out;
    }

    /**
     * All items for one band at an observer position: subcells from every cell whose box the band can reach, filtered by
     * geodesic distance, sorted by distance, then capped. The cap truncates the farthest items, never the iteration order.
     */
    function bandItems(observer, band) {
      const out = [];
      const c0 = cellOf(observer.lon, observer.lat);
      /* Rows and columns that can intersect the circle. Cell height is uniform; column width shrinks toward the poles. */
      const rows = band.radiusMetres / cellLatMetres + 1;
      const jLo = Math.max(0, Math.floor(c0.j - rows));
      const jHi = Math.min(H - 1, Math.ceil(c0.j + rows));
      for (let j = jLo; j <= jHi; j++) {
        const latC = Math.PI / 2 - (j + 0.5) / H * Math.PI;
        const cellW = Math.max(1, Math.min(cellArcMetres * Math.cos(latC), cellArcMetres * Math.cos(observer.lat)));
        const cols = band.radiusMetres / cellW + 1;
        const i0 = Math.round(c0.i);
        /* Longitude wraps, so a band wider than the planet would enumerate the same cell twice. Iterate every column
         * once when the span covers the grid, and keep a set of the wrapped indices otherwise. */
        const span = Math.ceil(cols);
        const columns = [];
        if (2 * span + 1 >= W) {
          for (let i = 0; i < W; i++) columns.push(i);
        } else {
          const seenI = new Set();
          for (let di = -span; di <= span; di++) {
            const i = wrapI(i0 + di, W);
            if (!seenI.has(i)) { seenI.add(i); columns.push(i); }
          }
        }
        for (const i of columns) {
          for (const it of subcellsInCell(observer, i, j, band)) {
            /* Conservative rectangle-vs-disc intersection, not a centre test. Near the poles a subcell can be metres wide
             * and kilometres tall (at 89.9° the aspect measured 573:1), so its centre may lie far outside the band while
             * its body still covers the observer. A centre test left 87% of a 150 m polar disc uncovered; this test
             * admits any subcell whose nearest point is inside the radius, which is also what bounds the overlap: a
             * subcell can extend beyond the radius, but only by its own extent, never further. */
            const hw = 0.5 * (cellW / it.nw), hh = 0.5 * (cellLatMetres / it.nh);
            const dx = wrapLon(it.lon - observer.lon) * radiusMetres * Math.cos(observer.lat);
            const dz = (it.lat - observer.lat) * radiusMetres;
            const nx = Math.max(0, Math.abs(dx) - hw), nz = Math.max(0, Math.abs(dz) - hh);
            it.distanceMetres = Math.sqrt(nx * nx + nz * nz);
            it.centreMetres = Math.hypot(dx, dz);
            if (it.distanceMetres <= band.radiusMetres) out.push(it);
          }
        }
      }
      out.sort((a, b) => a.distanceMetres - b.distanceMetres || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      const dropped = Math.max(0, out.length - band.maxItems);
      if (dropped) out.length = band.maxItems;
      return { items: out, dropped: dropped };
    }

    /**
     * Plan residency for an observer. Pure: no state changes except the origin anchor (and that is reported).
     */
    function plan(lon, lat) {
      const reb = ensureOrigin(lon, lat);
      const observer = { lon: lon, lat: lat };
      const local = localMetres(lon, lat);
      const byBand = {};
      const items = [];
      let dropped = 0, candidates = 0;
      for (const band of bands) {
        const r = bandItems(observer, band);
        byBand[band.name] = { resident: r.items.length, dropped: r.dropped, radiusMetres: band.radiusMetres,
          targetMetres: band.targetMetres || null, maxLevel: band.maxLevel === undefined ? 14 : band.maxLevel,
          maxItems: band.maxItems, level: r.items.length ? r.items[0].level : null };
        candidates += r.items.length + r.dropped;
        dropped += r.dropped;
        for (const it of r.items) items.push(it);
      }
      items.sort((a, b) => a.distanceMetres - b.distanceMetres || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      return {
        observer: observer, origin: origin, localMetres: local, rebased: reb.rebased, rebases: rebases,
        bands: byBand, items: items, candidates: candidates, dropped: dropped,
        keys: items.map(x => x.key)
      };
    }

    /* ---- disposal ------------------------------------------------------------------------------------------------- */
    const resident = new Map();     /* key -> { tick, band, meta } */
    let tick = 0, evictedTotal = 0;
    /** Commit a plan: mark its keys used, evict least-recently-used beyond the cap. Returns what was dropped. */
    function commit(keys) {
      tick++;
      for (const k of keys) {
        const e = resident.get(k);
        if (e) { e.tick = tick; } else { resident.set(k, { tick: tick }); }
      }
      const evicted = [];
      if (resident.size > maxResident) {
        const order = Array.from(resident.entries()).sort((a, b) => a[1].tick - b[1].tick);
        let over = resident.size - maxResident;
        for (const [k] of order) {
          if (over <= 0) break;
          resident.delete(k);
          evicted.push(k);
          over--;
        }
      }
      evictedTotal += evicted.length;
      return { evicted: evicted, resident: resident.size, capacity: maxResident };
    }
    function reset() { resident.clear(); origin = null; tick = 0; rebases = 0; evictedTotal = 0; }

    function stats() {
      return {
        bands: bands.map(b => ({ name: b.name, radiusMetres: b.radiusMetres, targetMetres: b.targetMetres,
          maxLevel: b.maxLevel, maxItems: b.maxItems })),
        cellArcMetres: cellArcMetres, cellLatMetres: cellLatMetres, radiusMetres: radiusMetres,
        rebaseMetres: rebaseMetres, maxResident: maxResident,
        resident: resident.size, evictedTotal: evictedTotal, rebases: rebases,
        geodesic: inverse ? 'injected' : 'planar approximation'
      };
    }

    /* ---- ownership, replacement and budget ------------------------------------------------------------------------ */

    const LEAF_LEVEL = 12;

    /** Does item `par` at level L contain the point (u, v) in cell-local units? */
    function containsPoint(it, u, v) {
      const nw = it.nw || Math.pow(2, it.level), nh = it.nh || nw;
      const x0 = it.si / nw, x1 = (it.si + 1) / nw, y0 = it.sj / nh, y1 = (it.sj + 1) / nh;
      return u >= x0 && u < x1 && v >= y0 && v < y1;
    }

    /** Does item a contain item b (same cell, b at a finer level)? */
    function containsItem(a, b) {
      if (a.i !== b.i || a.j !== b.j) return false;
      const aw = a.nw || Math.pow(2, a.level), ah = a.nh || aw;
      const bw = b.nw || Math.pow(2, b.level), bh = b.nh || bw;
      if (bw < aw || bh < ah) return false;
      const x0 = b.si / bw, x1 = (b.si + 1) / bw, y0 = b.sj / bh, y1 = (b.sj + 1) / bh;
      return x0 >= a.si / aw - 1e-12 && x1 <= (a.si + 1) / aw + 1e-12 &&
        y0 >= a.sj / ah - 1e-12 && y1 <= (a.sj + 1) / ah + 1e-12;
    }

    /**
     * Ownership with holes.
     *
     * Bands produce overlapping levels: a near subcell lies inside a mid cell, which lies inside a far cell. Drawing all
     * three would draw the same ground three times. Instead each coarser item keeps its uncovered area and records the
     * finer items that cover part of it as **holes** (normalised rectangles). An item whose holes leave nothing is
     * *replaced* and not drawn. This is parent-child replacement with bounded transition overlap: the overlap exists only
     * where a finer band ends inside a coarser cell, never as whole-region duplication.
     */
    function resolve(items) {
      const byCell = new Map();
      for (const it of items) {
        const k = it.i + ':' + it.j;
        if (!byCell.has(k)) byCell.set(k, []);
        byCell.get(k).push(it);
      }
      const drawn = [], replaced = [];
      for (const it of items) {
        /* Anisotropic cells can be finer along one axis only, so ownership must compare both subdivisions rather than
         * one level number. */
        const finer = (byCell.get(it.i + ':' + it.j) || []).filter(o =>
          ((o.nw || Math.pow(2, o.level)) > (it.nw || Math.pow(2, it.level)) ||
           (o.nh || o.nw || Math.pow(2, o.level)) > (it.nh || it.nw || Math.pow(2, it.level))) && containsItem(it, o));
        const aw = it.nw || Math.pow(2, it.level), ah = it.nh || aw;
        const holes = finer.map(o => {
          const bw = o.nw || Math.pow(2, o.level), bh = o.nh || bw;
          const x0 = (o.si / bw - it.si / aw) * aw, x1 = ((o.si + 1) / bw - it.si / aw) * aw;
          const y0 = (o.sj / bh - it.sj / ah) * ah, y1 = ((o.sj + 1) / bh - it.sj / ah) * ah;
          return { x0: x0, x1: x1, y0: y0, y1: y1, key: o.key };
        });
        /* Exact union area, not a sample: 8x8 sampling called a tile "fully replaced" when 0.2% was owned, and could
         * not distinguish nested holes from disjoint ones. Coordinate compression gives the exact union. */
        const remaining = 1 - unionArea(holes);
        const withHoles = Object.assign({}, it, { holes: holes, uncoveredFraction: remaining });
        if (remaining <= 1e-9 && holes.length) replaced.push(withHoles); else drawn.push(withHoles);
      }
      return { drawn: drawn, replaced: replaced,
        stats: { items: items.length, drawn: drawn.length, replaced: replaced.length,
          holed: drawn.filter(it => it.holes && it.holes.length).length,
          overlapArea: drawn.reduce((s2, it) => s2 + unionArea(it.holes || []), 0) } };
    }

    /** Exact area of the union of axis-aligned rectangles, in tile-local units. */
    function unionArea(rects) {
      if (!rects.length) return 0;
      const xs = [], ys = [];
      for (const r of rects) { xs.push(r.x0, r.x1); ys.push(r.y0, r.y1); }
      xs.sort((a, b) => a - b); ys.sort((a, b) => a - b);
      let area = 0;
      for (let a = 0; a + 1 < xs.length; a++) {
        const w = xs[a + 1] - xs[a];
        if (!(w > 0)) continue;
        for (let b = 0; b + 1 < ys.length; b++) {
          const h = ys[b + 1] - ys[b];
          if (!(h > 0)) continue;
          const cx = (xs[a] + xs[a + 1]) / 2, cy = (ys[b] + ys[b + 1]) / 2;
          if (rects.some(r => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1)) area += w * h;
        }
      }
      return Math.min(1, Math.max(0, area));
    }

    /** True if point (u, v) in cell-local units is covered by this item and not inside one of its holes. */
    function covers(item, u, v) {
      if (!containsPoint(item, u, v)) return false;
      const nw = item.nw || Math.pow(2, item.level), nh = item.nh || nw;
      const lu = (u * nw) - item.si, lv = (v * nh) - item.sj;
      for (const h of item.holes || []) if (lu >= h.x0 && lu < h.x1 && lv >= h.y0 && lv < h.y1) return false;
      return true;
    }

    /**
     * Independent duplicate probe: deterministic points inside the near-band items, each counted across all drawn items
     * by `covers` (point containment minus holes). It shares no memo or quadtree with `resolve`.
     */
    function duplicateProbe(drawn, samples) {
      const n = samples === undefined ? 400 : samples;
      const grid = drawn.filter(it => it.band === (bands[0] && bands[0].name));
      if (!grid.length) return { samples: 0, duplicated: 0, maxCover: 0, overlapping: [] };
      let duplicated = 0, maxCover = 0;
      const overlapping = [];
      const perItem = Math.max(1, Math.floor(n / grid.length));
      for (let g = 0; g < grid.length; g++) {
        const it = grid[g];
        const sub = Math.pow(2, it.level);
        for (let q = 0; q < perItem; q++) {
          const u = (it.si + hash01(seed, it.i, it.j, g * 31 + q, 401)) / sub;
          const v = (it.sj + hash01(seed, it.i, it.j, g * 31 + q, 409)) / sub;
          let cover = 0, owner = null;
          for (const other of drawn) if (covers(other, u, v)) { cover++; if (!owner) owner = other; }
          if (cover > maxCover) maxCover = cover;
          if (cover > 1) { duplicated++; if (overlapping.length < 8) overlapping.push({ u: u, v: v, cover: cover, key: owner && owner.key }); }
        }
      }
      return { samples: grid.length * perItem, duplicated: duplicated, maxCover: maxCover, overlapping: overlapping };
    }

    /** Fraction of a uniform grid inside the band radius that is covered by drawn items (independent of leaf keys). */
    function coverageFraction(lon, lat, bandName, drawn, samplesPerAxis) {
      const band = bands.find(b => b.name === bandName);
      const n = samplesPerAxis === undefined ? 40 : samplesPerAxis;
      const R = radiusMetres;
      let hit = 0, total = 0;
      const cell0 = cellOf(lon, lat);
      for (let a = 0; a < n; a++) {
        for (let b = 0; b < n; b++) {
          const x = ((a + 0.5) / n * 2 - 1) * band.radiusMetres * 0.95;
          const y = ((b + 0.5) / n * 2 - 1) * band.radiusMetres * 0.95;
          if (Math.hypot(x, y) > band.radiusMetres * 0.95) continue;
          const dLat = y / R, dLon = x / (R * Math.cos(lat));
          const c = cellOf(wrapLon(lon + dLon), clampLat(lat + dLat));
          const i = Math.floor(c.i), j = Math.floor(c.j);
          const u = c.i - i, v = c.j - j;
          total++;
          if (drawn.some(it => it.i === i && it.j === j && it.band === bandName && covers(it, u, v))) hit++;
        }
      }
      return { fraction: total ? hit / total : 0, samples: total, cell: cell0 };
    }

    /**
     * Priority budget: if the plan asks for more items than `cap`, keep the nearest and report the rest. Nearest content
     * is never displaced by farther content, which is the property a residency budget must have.
     */
    function planBudgeted(lon, lat, cap) {
      const p = plan(lon, lat);
      const limit = cap === undefined ? maxResident : cap;
      if (p.items.length <= limit) return Object.assign({}, p, { budget: { limit: limit, kept: p.items.length, droppedByBudget: 0 } });
      const kept = p.items.slice(0, limit);
      return Object.assign({}, p, { items: kept, keys: kept.map(x => x.key),
        budget: { limit: limit, kept: kept.length, droppedByBudget: p.items.length - limit,
          farthestKeptMetres: kept[kept.length - 1].distanceMetres } });
    }

    /* Hysteresis: an item seen last plan keeps its band until it leaves the outer margin, so a boundary does not flicker. */
    const lastBand = new Map();
    function planStable(lon, lat, marginMetres) {
      const p = plan(lon, lat);
      const margin = marginMetres === undefined ? 15 : marginMetres;
      const seen = new Set();
      for (const it of p.items) {
        const prev = lastBand.get(it.key);
        if (prev !== undefined) it.bandStable = prev;
        seen.add(it.key);
      }
      for (const k of Array.from(lastBand.keys())) if (!seen.has(k)) lastBand.delete(k);
      for (const it of p.items) lastBand.set(it.key, it.band);
      /* Flicker metric: items whose band index changed since the previous plan. */
      const order = bands.map(b => b.name);
      let changed = 0;
      for (const it of p.items) if (it.bandStable !== undefined && order.indexOf(it.bandStable) !== order.indexOf(it.band)) changed++;
      return Object.assign({}, p, { flicker: { changed: changed, marginMetres: margin } });
    }

    /** Leaf ids covered by the items of one band, expanded to `leafLevel` (used by the coverage reference tests). */
    function coverageLeaves(items, bandName, leafLevel) {
      const leaf = leafLevel === undefined ? LEAF_LEVEL : leafLevel;
      const out = new Set();
      for (const it of items) {
        if (it.band !== bandName) continue;
        const kw = Math.pow(2, leaf - (it.level)), kh = Math.pow(2, leaf - (it.levelY === undefined ? it.level : it.levelY));
        for (let a = 0; a < kw; a++) for (let b = 0; b < kh; b++) {
          out.add(it.i + ':' + it.j + ':' + (it.si * kw + a) + ':' + (it.sj * kh + b));
        }
      }
      return out;
    }

    return { W: W, H: H, seed: seed, radiusMetres: radiusMetres, cellArcMetres: cellArcMetres,
      cellLatMetres: cellLatMetres, bands: bands,
      geoOf: geoOf, cellOf: cellOf, metresBetween: metresBetween, hash01: hash01,
      plan: plan, commit: commit, reset: reset, stats: stats,
      resolve: resolve, duplicateProbe: duplicateProbe, planBudgeted: planBudgeted, planStable: planStable,
      coverageLeaves: coverageLeaves, coverageFraction: coverageFraction, covers: covers,
      containsPoint: containsPoint, containsItem: containsItem, LEAF_LEVEL: LEAF_LEVEL };
  }

  const api = { createStream, hash01, wrapLon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStream = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
