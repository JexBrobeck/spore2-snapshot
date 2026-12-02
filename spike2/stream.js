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
    const keyOf = (i, j, level, si, sj) => 'c' + i + ':' + j + ':L' + level + ':' + si + ':' + sj;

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
      const cellW = Math.max(1, cellArcMetres * Math.cos(latC));
      const cellH = cellLatMetres;
      /* Level chosen so that a subcell is about `targetMetres` across, capped by the band. */
      const target = band.targetMetres || Math.max(8, band.radiusMetres / 3);
      const level = Math.max(0, Math.min(band.maxLevel === undefined ? 14 : band.maxLevel,
        Math.round(Math.log2(cellW / target))));
      const sub = Math.pow(2, level);
      /* The cell's geographic box, as fractions of the cell. */
      const lon0 = wrapLon((i / W) * TAU - Math.PI);
      const dLonCell = TAU / W, dLatCell = Math.PI / H;
      const du = wrapLon(observer.lon - lon0) / dLonCell;
      const dv = ((Math.PI / 2 - observer.lat) - j * dLatCell) / dLatCell;
      const ru = band.radiusMetres / cellW;
      const rv = band.radiusMetres / cellH;
      /* The circle can only touch this cell if its box reaches it. */
      if (du + ru < 0 || du - ru > 1 || dv + rv < 0 || dv - rv > 1) return [];
      const siLo = Math.max(0, Math.floor((du - ru) * sub));
      const siHi = Math.min(sub - 1, Math.ceil((du + ru) * sub));
      const sjLo = Math.max(0, Math.floor((dv - rv) * sub));
      const sjHi = Math.min(sub - 1, Math.ceil((dv + rv) * sub));
      const out = [];
      for (let sj = sjLo; sj <= sjHi; sj++) {
        for (let si = siLo; si <= siHi; si++) {
          const fi = i + (si + 0.5) / sub, fj = j + (sj + 0.5) / sub;
          const g = geoOf(fi, fj);
          out.push({ key: keyOf(i, j, level, si, sj), band: band.name, i: i, j: j,
            level: level, si: si, sj: sj, fi: fi, fj: fj, lon: g.lon, lat: g.lat });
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
        const cellW = Math.max(1, cellArcMetres * Math.cos(latC));
        const cols = band.radiusMetres / cellW + 1;
        const i0 = Math.round(c0.i);
        for (let di = -Math.ceil(cols); di <= Math.ceil(cols); di++) {
          const i = wrapI(i0 + di, W);
          for (const it of subcellsInCell(observer, i, j, band)) {
            it.distanceMetres = metresBetween(observer, { lon: it.lon, lat: it.lat });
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

    return { W: W, H: H, seed: seed, radiusMetres: radiusMetres, cellArcMetres: cellArcMetres,
      cellLatMetres: cellLatMetres, bands: bands,
      geoOf: geoOf, cellOf: cellOf, metresBetween: metresBetween, hash01: hash01,
      plan: plan, commit: commit, reset: reset, stats: stats };
  }

  const api = { createStream, hash01, wrapLon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStream = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
