/* spike2/terrain.js — VISUAL-008 M6 Spike 2 R2: one continuous geodesic ground, re-anchored every frame.
 *
 * Revision 1 used a single camera-centred disc, but it snapped to the observer's integer cell: walking across a cell
 * boundary threw the whole surface away and rebuilt it at the new centre, so the ground jumped and the rim flickered.
 * It also built its rings with an approximate rhumb-line destination (see planet.js) whose cosine clamp compressed the
 * mesh near the poles. Both are corrected here.
 *
 * What the terrain is now
 *   - **Exact geodesic rings.** Every vertex of ring k is exactly `RINGS[k]` cells from the focus along the surface,
 *     placed by planet.js's spherical direct formula. A ring is a true small circle, so segment spacing is a property of
 *     the mesh and not of the latitude: no polar compression, no cosine clamp, no approximation to be "good enough".
 *   - **Persistent tessellation.** The topology (one centre fan, 11 annuli, 192 segments) is allocated once. When the
 *     observer moves, the *same vertices* are re-anchored on the new continuous focus and their heights re-sampled from
 *     the recorded field — no rebuild, no seam, no pop. A full rebuild happens only for a new world or new topology.
 *     This is the continuous-transition answer: there is no level transition to blend, because there is no level.
 *   - **A rendered surface query.** `renderedRadiusAt` intersects the ray through an arbitrary geographic point with
 *     the disc's own triangles. That is how vegetation, animals and the observer are placed on the *drawn* ground rather
 *     than on the bilinear field, which is the difference between standing on the mesh and hovering above (or sinking
 *     into) it by the interpolation error measured in the tests.
 *   - **A rim measurement.** `rimExposure` compares the outer ring's elevation with the terrain nearer the eye, in every
 *     azimuth sector, so "the rim is never the skyline" is a measured claim rather than a hope.
 *
 * The record is owned by the caller: `clear` is explicit, disposal is counted. Heights come from the surface's own
 * `heightAtCell` / `worldY`, so the ground is the recorded planet, never an invented one. No vertex position depends on
 * camera heading, altitude or budget. Engine-agnostic: no DOM, no THREE, no RNG. Node-testable.
 */
(function (root) {
  'use strict';

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TAU = Math.PI * 2;

  /* Ring radii in simulation cells. Geometric, so the annulus area grows while the segment count stays fixed: that is
   * what makes the tessellation camera-relative. The outer ring is 23 cells (~112 scene units), far beyond the horizon
   * at any supported eye height, so its edge can never be the skyline (measured by rimExposure). */
  /* The outer rings are closer together than a purely geometric progression would put them: a chord between two
   * samples of a sphere sags below it by about gap²/(2R), and at 112 units a 5.6-cell gap sagged 3.3 units — the
   * largest single deviation from the recorded field in the whole mesh. Filling the outer annuli with mid-rings keeps
   * every radial gap at or below 1.7 cells for 768 more vertices, which is cheaper than any other correction. */
  const RINGS = [0.45, 0.9, 1.45, 2.15, 3.05, 4.2, 5.7, 7.7, 10.2, 11.7, 13.4, 15.2, 16.5, 17.8, 18.9, 20.4, 21.7, 23];
  const SEGMENTS = 192;
  const CELL_UNITS = 44 / 9;       /* the production surface's own scene scale (SIZE / WINDOW_CELLS); tested */
  const R_PLANET = 144 * CELL_UNITS / TAU;

  const planet = () => {
    const PL = root.SpikePlanet;
    if (!PL) throw new Error('terrain needs spike2/planet.js loaded first');
    return PL;
  };

  /** Legacy cell-space destination, now just the geodesic one. */
  function destination(P, fi, fj, cells, bearing, latLimit) {
    const PL = planet();
    const g = PL.geoOfContinuousCell(fi, fj, P.W, P.H);
    const p = PL.destination(g.lon, g.lat, cells * CELL_UNITS, bearing, latLimit);
    const c = PL.cellOfGeo(p, P.W, P.H);
    return { i: c.i, j: c.j, lon: p.lon, lat: p.lat };
  }

  /* ============================================================================================
   * 1. The disc
   * ========================================================================================== */

  /** Build the fixed geometry of the disc: bearings, ring radii, ring/segment bookkeeping. */
  function discLayout(opts) {
    const o = opts || {};
    const rings = (o.rings || RINGS).slice(), segments = o.segments || SEGMENTS;
    const bearings = new Float64Array(segments);
    for (let s = 0; s < segments; s++) bearings[s] = (s / segments) * TAU;
    const verts = 1 + rings.length * segments;
    const idx = new Uint32Array(segments * 3 + (rings.length - 1) * segments * 6);
    let at = 0;
    /* Centre fan: outward-facing order is centre -> next bearing -> this bearing. */
    for (let s = 0; s < segments; s++) {
      const a = 1 + s, b = 1 + ((s + 1) % segments);
      idx[at++] = 0; idx[at++] = b; idx[at++] = a;
    }
    /* Annuli. Every ring shares the same bearing parameter, so the quad split is fixed for the life of the surface. */
    for (let k = 0; k < rings.length - 1; k++) {
      const baseA = 1 + k * segments, baseB = 1 + (k + 1) * segments;
      for (let s = 0; s < segments; s++) {
        const s1 = (s + 1) % segments;
        const a = baseA + s, b = baseA + s1, c = baseB + s1, d = baseB + s;
        idx[at++] = a; idx[at++] = b; idx[at++] = c;
        idx[at++] = a; idx[at++] = c; idx[at++] = d;
      }
    }
    /* Per-ring angular constants of the exact destination formula: a ring's angular radius is fixed for the life of
     * the layout, so an exact re-anchor is a few flops and two transcendentals per vertex. */
    const sinD = new Float64Array(rings.length), cosD = new Float64Array(rings.length);
    for (let k = 0; k < rings.length; k++) { const a = rings[k] * TAU / 144; sinD[k] = Math.sin(a); cosD[k] = Math.cos(a); }
    const sinB = new Float64Array(segments), cosB = new Float64Array(segments);
    for (let s = 0; s < segments; s++) { sinB[s] = Math.sin(bearings[s]); cosB[s] = Math.cos(bearings[s]); }
    return { rings: rings, segments: segments, bearings: bearings, verts: verts, idx: idx, tris: at / 3, sinD: sinD, cosD: cosD, sinB: sinB, cosB: cosB };
  }

  /** Ring/segment of a vertex index; the centre vertex is ring -1. */
  function vertexPlace(layout, v) {
    if (v === 0) return { ring: -1, segment: 0 };
    const n = v - 1;
    return { ring: Math.floor(n / layout.segments), segment: n % layout.segments };
  }
  const ringVertex = (layout, k, s) => 1 + k * layout.segments + (((s % layout.segments) + layout.segments) % layout.segments);

  /**
   * Write one vertex of the disc: its world position, its geographic coordinate and the recorded height there.
   * The focus is continuous; `dist` is the ring's geodesic radius in scene units.
   */
  function writeVertex(rec, P, S, v, focusGeo, dist, bearing) {
    const lay = rec.layout;
    const pl = vertexPlace(lay, v);
    const d = dist === undefined ? (pl.ring < 0 ? 0 : lay.rings[pl.ring] * CELL_UNITS) : dist;
    const b = bearing === undefined ? (pl.ring < 0 ? 0 : lay.bearings[pl.segment]) : bearing;
    writeExact(rec, P, S, v, focusGeo, d, b);
  }

  /**
   * Exact direct geodesic from the focus, in the form the layout precomputed: only the focus's sine and cosine are
   * fresh per update, so the per-vertex cost is the formula itself (two trig calls and an asin) rather than a general
   * destination call that recomputes the sphere each time.
   */
  function writeExact(rec, P, S, v, focusGeo, dist, bearing) {
    const lay = rec.layout;
    const delta = dist / R_PLANET;
    const sinD = Math.sin(delta), cosD = Math.cos(delta);
    const sinB = Math.sin(bearing), cosB = Math.cos(bearing);
    const sinP = Math.sin(focusGeo.lat), cosP = Math.cos(focusGeo.lat);
    const sinLat2 = sinP * cosD + cosP * sinD * cosB;
    const lat2 = Math.asin(clamp(sinLat2, -1, 1));
    const dLon = Math.atan2(sinB * sinD * cosP, cosD - sinP * sinLat2);
    const lon2 = wrapLon(focusGeo.lon + dLon);
    const cosLat2 = Math.sqrt(Math.max(0, 1 - sinLat2 * sinLat2));
    setVertex(rec, P, S, v, lon2, lat2, sinLat2, cosLat2 * Math.sin(lon2), cosLat2 * Math.cos(lon2));
  }

  const wrapLon = lon => { let x = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI; return x === -Math.PI ? Math.PI - 1e-12 : x; };

  /** Write a vertex from a unit direction (x, y, z) and its geographic coordinate. */
  function setVertex(rec, P, S, v, lon, lat, y, x, z) {
    const fi = ((lon + Math.PI) / TAU) * P.W;
    const fj = clamp(((Math.PI / 2 - lat) / Math.PI) * P.H, 0, P.H - 1e-9);
    const h = S.worldY(S.heightAtCell(P, fi, fj));
    const r = rec.radius + h;
    rec.pos[v * 3] = x * r; rec.pos[v * 3 + 1] = y * r; rec.pos[v * 3 + 2] = z * r;
    rec.dir[v * 3] = x; rec.dir[v * 3 + 1] = y; rec.dir[v * 3 + 2] = z;
    rec.lon[v] = lon; rec.lat[v] = lat; rec.fi[v] = fi; rec.fj[v] = fj; rec.h[v] = h;
    if (r < rec.minR) rec.minR = r; if (r > rec.maxR) rec.maxR = r;
    if (h < rec.minH) rec.minH = h; if (h > rec.maxH) rec.maxH = h;
  }

  /** Smooth vertex normals from the mesh itself, so lighting matches the triangles that are actually drawn. */
  function computeNormals(rec) {
    const lay = rec.layout, seg = lay.segments, rings = lay.rings, pos = rec.pos;
    const n = rec.verts, nor = rec.nor;
    const px = v => pos[v * 3], py = v => pos[v * 3 + 1], pz = v => pos[v * 3 + 2];
    /* Centre: average of the fan's own normals. */
    {
      let cx = 0, cy = 0, cz = 0;
      for (let s = 0; s < seg; s += Math.max(1, seg >> 4)) {
        const a = ringVertex(lay, 0, s), b = ringVertex(lay, 0, s + 1);
        const ex = px(a) - px(0), ey = py(a) - py(0), ez = pz(a) - pz(0);
        const fx = px(b) - px(0), fy = py(b) - py(0), fz = pz(b) - pz(0);
        /* Increasing bearing is east; increasing radius is north/outward. east × north is up, so the fan uses f × e. */
        cx += fy * ez - fz * ey; cy += fz * ex - fx * ez; cz += fx * ey - fy * ex;
      }
      const len = Math.hypot(cx, cy, cz) || 1;
      nor[0] = cx / len; nor[1] = cy / len; nor[2] = cz / len;
    }
    for (let k = 0; k < rings.length; k++) {
      for (let s = 0; s < seg; s++) {
        const v = ringVertex(lay, k, s);
        const e = ringVertex(lay, k, s + 1), w = ringVertex(lay, k, s - 1);
        const inner = k === 0 ? 0 : ringVertex(lay, k - 1, s);
        const outer = k === rings.length - 1 ? v : ringVertex(lay, k + 1, s);
        /* Tangent with increasing bearing (east-ish) and with increasing radius (outward-ish); their cross is up. */
        const ax = px(e) - px(w), ay = py(e) - py(w), az = pz(e) - pz(w);
        const bx = px(outer) - px(inner), by = py(outer) - py(inner), bz = pz(outer) - pz(inner);
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nor[v * 3] = nx / len; nor[v * 3 + 1] = ny / len; nor[v * 3 + 2] = nz / len;
      }
    }
  }

  /** The ground's colour from the recorded biome, relief, slope and coastline. No biome is invented. */
  function colourAt(rec, P, S, v, biomes) {
    const PL = planet();
    const fi = rec.fi[v], fj = rec.fj[v], h = rec.h[v];
    const i = ((Math.floor(fi) % P.W) + P.W) % P.W, j = clamp(Math.floor(fj), 0, P.H - 1), k = j * P.W + i;
    const prof = S.biomeProfile(P.biome ? P.biome[k] : 4, biomes);
    const base = prof ? prof.ground : [70, 96, 62];
    const up = Math.max(0, rec.nor[v * 3] * rec.pos[v * 3] + rec.nor[v * 3 + 1] * rec.pos[v * 3 + 1] + rec.nor[v * 3 + 2] * rec.pos[v * 3 + 2]) / Math.max(1e-6, rec.maxR);
    const slope = 1 - clamp(up, 0, 1);
    const seed = (P.p && P.p.seed) | 0;
    const noise = S.hash ? S.hash(seed, Math.floor(fi) * 71 + Math.floor(fj) * 131) : 0.5;
    let c = base;
    if (h < 0) {
      /* Submerged ground reads as its own sea floor, darker with depth; the water mesh above it is transparent. */
      const depth = smoothstep(0, -1.4, h);
      c = S.mix([prof ? prof.groundDark : [26, 60, 92], prof ? prof.sea : [20, 58, 96]], depth * 0.72);
    } else {
      /* A beach band around the recorded waterline, then the biome, then rock on the steep faces. Smooth blends keep
       * coastlines and biome edges from reading as contour bands. */
      const beach = smoothstep(0.16, 0.0, h);
      if (prof && prof.sand) c = S.mix(base, prof.sand, clamp(beach * 0.92, 0, 1));
      const rock = smoothstep(0.12, 0.42, slope);
      if (prof && prof.rock) c = S.mix(c, prof.rock, rock * 0.85);
      if (noise > 0.82) c = S.mix(c, [255, 250, 225], 0.08);
      else if (noise < 0.18) c = S.mix(c, [18, 22, 18], 0.10);
      const tmean = P.Tmean ? P.Tmean[k] : 0, ice = P.ice ? P.ice[k] : 0;
      if (ice > 0.35 || tmean < -6) c = S.mix(c, [235, 241, 246], clamp(ice, 0.35, 0.78) * smoothstep(0.0, 0.12, h));
    }
    rec.col[v * 3] = c[0] / 255; rec.col[v * 3 + 1] = c[1] / 255; rec.col[v * 3 + 2] = c[2] / 255;
  }

  function writeColours(rec, P, S, biomes) {
    for (let v = 0; v < rec.verts; v++) colourAt(rec, P, S, v, biomes);
  }

  /**
   * Build the terrain disc around a continuous cell focus.
   *   { P, S, focus: {i, j}, radius, segments, rings, biomes, version }
   * Returns plain arrays (positions, normals, colours, indices), the per-vertex geography, and the measurements a
   * report needs.
   */
  function buildDisc(opts) {
    const o = opts || {};
    const P = o.P, S = o.S;
    if (!P || !S) throw new Error('buildDisc needs P and S');
    const PL = planet();
    const focus = o.focus || { i: 0, j: 0 };
    const lay = discLayout({ rings: o.rings, segments: o.segments });
    const radius = o.radius === undefined ? R_PLANET : o.radius;
    const verts = lay.verts;
    const rec = {
      layout: lay, rings: lay.rings, segments: lay.segments,
      pos: new Float32Array(verts * 3), nor: new Float32Array(verts * 3), col: new Float32Array(verts * 3),
      idx: lay.idx, verts: verts, tris: lay.tris,
      dir: new Float64Array(verts * 3),
      lon: new Float64Array(verts), lat: new Float64Array(verts), fi: new Float64Array(verts), fj: new Float64Array(verts), h: new Float32Array(verts),
      focus: { i: focus.i, j: focus.j }, radius: radius,
      minR: Infinity, maxR: -Infinity, minH: Infinity, maxH: -Infinity,
      anchors: 0, version: o.version === undefined ? 0 : o.version, biomes: o.biomes
    };
    const focusGeo = PL.geoOfContinuousCell(focus.i, focus.j, P.W, P.H);
    rec.focusGeo = focusGeo;
    writeVertex(rec, P, S, 0, focusGeo, 0, 0);
    for (let k = 0; k < lay.rings.length; k++) {
      for (let s = 0; s < lay.segments; s++) writeVertex(rec, P, S, 1 + k * lay.segments + s, focusGeo, lay.rings[k] * CELL_UNITS, lay.bearings[s]);
    }
    computeNormals(rec);
    writeColours(rec, P, S, o.biomes);
    rec.spacing = lay.rings.map((r, i) => ({ ring: i, cells: r, segmentCells: +(r * TAU / lay.segments).toFixed(4) }));
    return rec;
  }

  /**
   * Re-anchor an existing record on a new continuous focus, in place. No allocation, no rebuild: the same vertices
   * sample new ground.
   *
   * The fast path is a **rigid rotation** of the disc's own unit directions: a rotation that maps the old focus to the
   * new one is an isometry, so every vertex keeps exactly its geodesic distance and bearing from the focus — the
   * re-anchored lattice is exact, not approximate — and only the heights have to be sampled again. Every 32nd anchor
   * (and any large jump) rebases from the spherical direct formula instead, so floating-point drift cannot accumulate
   * past a few centimetres worth of angle over an entire circumnavigation. Colours are refreshed every eighth anchor:
   * they change far more slowly than the ground does, and recomputing biome profiles per vertex per frame is not free.
   */
  function updateDisc(rec, opts) {
    const o = opts || {};
    const P = o.P, S = o.S, PL = planet();
    const focus = o.focus || rec.focus;
    const t0 = nowMs();
    rec.minR = Infinity; rec.maxR = -Infinity; rec.minH = Infinity; rec.maxH = -Infinity;
    const focusGeo = PL.geoOfContinuousCell(focus.i, focus.j, P.W, P.H);
    const lay = rec.layout;
    const jump = rec.focusGeo ? PL.distance(rec.focusGeo.lon, rec.focusGeo.lat, focusGeo.lon, focusGeo.lat) / CELL_UNITS : Infinity;
    /* Exact spherical basis form, no per-vertex destination trig:
     *   dir(δ, θ) = cos δ · up + sin δ · (cos θ · north + sin θ · east)
     * This is the same point as the direct geodesic formula (they agree to 1e-13 in the suite), but it is twist-free:
     * the segment phase is always the same bearing at the focus, so the lattice cannot rotate under the player, and it
     * costs one asin and one atan2 per vertex (for the cell lookup) instead of four transcendentals. */
    const up = PL.dirOfGeo(focusGeo.lon, focusGeo.lat);
    const fr = PL.frameOfGeo(focusGeo.lon, focusGeo.lat);
    const N = fr.north, E = fr.east;
    setVertex(rec, P, S, 0, focusGeo.lon, focusGeo.lat, up.y, up.x, up.z);
    for (let k = 0; k < lay.rings.length; k++) {
      const sinD = lay.sinD[k], cosD = lay.cosD[k];
      for (let s = 0; s < lay.segments; s++) {
        const cb = lay.cosB[s], sb = lay.sinB[s];
        const nx = cosD * up.x + sinD * (cb * N.x + sb * E.x);
        const ny = cosD * up.y + sinD * (cb * N.y + sb * E.y);
        const nz = cosD * up.z + sinD * (cb * N.z + sb * E.z);
        const lon2 = Math.atan2(nx, nz), lat2 = Math.asin(clamp(ny, -1, 1));
        setVertex(rec, P, S, 1 + k * lay.segments + s, lon2, lat2, ny, nx, nz);
      }
    }
    computeNormals(rec);
    rec.focusGeo = focusGeo; rec.focus = { i: focus.i, j: focus.j };
    rec.anchors++;
    /* Terrain colour is a function of the biome, slope and relief, and changes far more slowly than height does.
     * Refreshing it every 32nd anchor costs one ~5 ms spike every half second of walking instead of every eighth frame. */
    const wantColour = o.colours === undefined ? rec.anchors % 32 === 0 : !!o.colours;
    if (wantColour) writeColours(rec, P, S, rec.biomes);
    return { ms: nowMs() - t0, focus: rec.focus, jump: jump };
  }

  /* ============================================================================================
   * 2. The rendered surface: the triangles that are actually drawn
   * ========================================================================================== */

  function triangleOf(rec, tri) {
    const i = rec.idx;
    return { a: i[tri * 3], b: i[tri * 3 + 1], c: i[tri * 3 + 2] };
  }
  function triVertices(rec, tri) {
    const t = triangleOf(rec, tri);
    return [t.a, t.b, t.c];
  }
  /** Barycentric coordinates of point p on the plane of triangle (a,b,c); also the plane's normal and area. */
  function barycentric(pos, a, b, c, px, py, pz) {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const bx = pos[b * 3], by = pos[b * 3 + 1], bz = pos[b * 3 + 2];
    const cx = pos[c * 3], cy = pos[c * 3 + 1], cz = pos[c * 3 + 2];
    const v0x = bx - ax, v0y = by - ay, v0z = bz - az;
    const v1x = cx - ax, v1y = cy - ay, v1z = cz - az;
    const nx = v0y * v1z - v0z * v1y, ny = v0z * v1x - v0x * v1z, nz = v0x * v1y - v0y * v1x;
    const area2 = Math.hypot(nx, ny, nz);
    if (!(area2 > 1e-12)) return { inside: false, area: 0 };
    const v2x = px - ax, v2y = py - ay, v2z = pz - az;
    const d00 = v0x * v0x + v0y * v0y + v0z * v0z;
    const d01 = v0x * v1x + v0y * v1y + v0z * v1z;
    const d11 = v1x * v1x + v1y * v1y + v1z * v1z;
    const d20 = v2x * v0x + v2y * v0y + v2z * v0z;
    const d21 = v2x * v1x + v2y * v1y + v2z * v1z;
    const den = d00 * d11 - d01 * d01;
    if (Math.abs(den) < 1e-16) return { inside: false, area: area2 / 2 };
    const v = (d11 * d20 - d01 * d21) / den;
    const w = (d00 * d21 - d01 * d20) / den;
    const u = 1 - v - w;
    return { u: u, v: v, w: w, inside: u >= -1e-7 && v >= -1e-7 && w >= -1e-7, area: area2 / 2 };
  }
  /** Intersect the ray from the planet centre through `dir` with a triangle's plane. */
  function rayPlane(pos, tri, dx, dy, dz) {
    const a = tri[0], b = tri[1], c = tri[2];
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const denom = nx * dx + ny * dy + nz * dz;
    if (Math.abs(denom) < 1e-12) return null;
    const t = (nx * ax + ny * ay + nz * az) / denom;
    if (!(t > 0)) return null;
    return { x: dx * t, y: dy * t, z: dz * t, radius: t };
  }
  const triIndex = (lay, k, s, second) => (lay.segments + k * lay.segments * 2) + ((((s % lay.segments) + lay.segments) % lay.segments) * 2) + (second ? 1 : 0);
  const centreTriIndex = (lay, s) => (((s % lay.segments) + lay.segments) % lay.segments);

  /**
   * Radius of the drawn ground under a geographic point, by intersecting the ray through the point with the disc's
   * triangles. Returns null outside the disc. `segment`/`ring` are the lattice cell the hit fell in, and `bary` the
   * barycentric weights, which the interpolation-error measurement reuses.
   */
  function renderedRadiusAt(rec, P, fi, fj) {
    const PL = planet();
    const q = PL.geoOfContinuousCell(fi, fj, P.W, P.H);
    const inv = PL.inverse(rec.focusGeo.lon, rec.focusGeo.lat, q.lon, q.lat);
    const rCells = inv.dist / CELL_UNITS;
    const lay = rec.layout, rings = lay.rings;
    const dir = PL.dirOfGeo(q.lon, q.lat);
    const out = { radius: null, ring: -1, segment: -1, bary: null, fallback: false, rCells: rCells };
    const tryTri = (tri, ring, s) => {
      const vs = triVertices(rec, tri);
      const hit = rayPlane(rec.pos, vs, dir.x, dir.y, dir.z);
      if (!hit) return null;
      const bc = barycentric(rec.pos, vs[0], vs[1], vs[2], hit.x, hit.y, hit.z);
      return { radius: hit.radius, ring: ring, segment: s, bary: bc, tri: tri, inside: bc.inside };
    };
    if (rCells <= rings[0]) {
      const sFrac = ((inv.bearing % TAU) + TAU) % TAU / TAU * lay.segments;
      const s0 = Math.floor(sFrac) % lay.segments;
      let best = null;
      for (const ds of [0, -1, 1]) {
        const s = ((s0 + ds) % lay.segments + lay.segments) % lay.segments;
        const r = tryTri(centreTriIndex(lay, s), 0, s);
        if (r && r.inside) { best = r; break; }
        if (r && !best) best = r;
      }
      if (best) { out.radius = best.radius; out.ring = 0; out.segment = best.segment; out.bary = best.bary; out.fallback = !best.inside; }
      return out;
    }
    let k = 0;
    for (let i = 0; i < rings.length - 1; i++) if (rCells >= rings[i] && rCells <= rings[i + 1]) { k = i; break; }
    if (rCells > rings[rings.length - 1]) { out.rCells = rCells; return out; }
    const sFrac = ((inv.bearing % TAU) + TAU) % TAU / TAU * lay.segments;
    const s0 = Math.floor(sFrac) % lay.segments;
    let best = null;
    for (const ds of [0, -1, 1]) {
      const s = ((s0 + ds) % lay.segments + lay.segments) % lay.segments;
      for (const second of [false, true]) {
        const t = triIndex(lay, k, s, second);
        if (t < 0) continue;
        const r = tryTri(t, k, s);
        if (r && r.inside) { best = r; break; }
        if (r && !best) best = r;
      }
      if (best && best.inside) break;
    }
    if (best) { out.radius = best.radius; out.ring = best.ring; out.segment = best.segment; out.bary = best.bary; out.fallback = !best.inside; }
    return out;
  }

  /** Radius of the drawn ground at a continuous cell coordinate, or the analytic field beyond the disc. */
  function groundRadiusAt(S, P, rec, fi, fj) {
    if (rec) {
      const hit = renderedRadiusAt(rec, P, fi, fj);
      if (hit.radius !== null) return hit.radius;
    }
    return planet().groundRadiusAt(S, P, fi, fj);
  }

  /* ============================================================================================
   * 3. Rim exposure and geometric integrity
   * ========================================================================================== */

  /**
   * How far the outer ring rises above the terrain nearer the eye, per azimuth sector, for a given eye height.
   * A positive value would mean the disc's own edge is the skyline (a visible rim). The test asserts it is never
   * positive across the supported eye range and a set of viewpoints.
   */
  function rimExposure(rec, opts) {
    const o = opts || {};
    const PL = planet();
    const alt = o.alt === undefined ? 0.35 : o.alt;
    const seg = rec.layout.segments, rings = rec.rings;
    const up = PL.dirOfGeo(rec.focusGeo.lon, rec.focusGeo.lat);
    const fr = PL.frameOfGeo(rec.focusGeo.lon, rec.focusGeo.lat);
    const eyeR = rec.radius + alt;
    const outerMax = new Float64Array(seg).fill(-Infinity);
    const innerMax = new Float64Array(seg).fill(-Infinity);
    let outerAz = -1;
    const scan = (v, isOuter) => {
      const dx = rec.pos[v * 3] - up.x * eyeR, dy = rec.pos[v * 3 + 1] - up.y * eyeR, dz = rec.pos[v * 3 + 2] - up.z * eyeR;
      const len = Math.hypot(dx, dy, dz) || 1;
      const elev = Math.asin(clamp((dx * up.x + dy * up.y + dz * up.z) / len, -1, 1));
      const az = Math.atan2(dx * fr.east.x + dy * fr.east.y + dz * fr.east.z, dx * fr.north.x + dy * fr.north.y + dz * fr.north.z);
      const bin = ((Math.round((az + Math.PI) / TAU * seg) % seg) + seg) % seg;
      if (isOuter) { if (elev > outerMax[bin]) outerMax[bin] = elev; }
      else if (elev > innerMax[bin]) innerMax[bin] = elev;
    };
    for (let s = 0; s < seg; s++) scan(ringVertex(rec.layout, rings.length - 1, s), true);
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < seg; s++) scan(ringVertex(rec.layout, k, s), false);
    let max = -Infinity, positives = 0, worst = -1;
    for (let b = 0; b < seg; b++) {
      if (outerMax[b] === -Infinity || innerMax[b] === -Infinity) continue;
      const d = outerMax[b] - innerMax[b];
      if (d > max) { max = d; worst = b; }
      if (d > 1e-6) positives++;
    }
    return { maxExposure: max, exposedSectors: positives, sectors: seg, worstSector: worst, alt: alt };
  }

  /** Winding, area and edge census of the drawn triangles. */
  function meshIntegrity(rec) {
    const pos = rec.pos, PL = planet();
    let minArea = Infinity, maxArea = 0, degenerate = 0, wrong = 0, minRadius = Infinity;
    const areas = new Float64Array(rec.tris);
    for (let t = 0; t < rec.tris; t++) {
      const a = rec.idx[t * 3], b = rec.idx[t * 3 + 1], c = rec.idx[t * 3 + 2];
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
      const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
      const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const area = Math.hypot(nx, ny, nz) / 2;
      areas[t] = area;
      if (!(area > 0) || !Number.isFinite(area)) degenerate++; else { if (area < minArea) minArea = area; if (area > maxArea) maxArea = area; }
      /* Outward winding: the face normal must point away from the planet centre at the triangle's centroid. */
      const cx = (ax + pos[b * 3] + pos[c * 3]) / 3, cy = (ay + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3, cz = (az + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
      const len = Math.hypot(cx, cy, cz) || 1;
      if ((nx * cx + ny * cy + nz * cz) / len <= 0) wrong++;
    }
    /* Geometric overlap, measured in the disc's own (distance, bearing) parameter plane. Every vertex maps to the
     * exact polar coordinate it was built at; each triangle is sampled at a barycentric raster and every sample is
     * mapped to a fine grid over the disc. Two triangles that share any part of the disc must share a grid cell. The
     * grid is sized so its cells are much smaller than a triangle near the eye and much smaller than the wedge of a
     * segment at the rim, so an overlap of any visible size cannot hide between samples. */
    const lay = rec.layout;
    const polar = new Float64Array(rec.verts * 2);
    for (let v = 0; v < rec.verts; v++) {
      const pl = vertexPlace(lay, v);
      const ring = pl.ring < 0 ? 0 : rec.rings[pl.ring];
      polar[v * 2] = ring; polar[v * 2 + 1] = (pl.segment / lay.segments) * TAU;
    }
    const GRID_R = 256, GRID_S = 1440;
    const claimed = new Set();
    let overlaps = 0, offLattice = 0, samples = 0;
    const N = 6; /* barycentric raster: interior samples only, so shared edges are not mistaken for overlap */
    for (let t = 0; t < rec.tris; t++) {
      const vs = triVertices(rec, t);
      let r0 = polar[vs[0] * 2], r1 = polar[vs[1] * 2], r2 = polar[vs[2] * 2];
      let a0 = polar[vs[0] * 2 + 1], a1 = polar[vs[1] * 2 + 1], a2 = polar[vs[2] * 2 + 1];
      /* Unwrap the three bearings onto one short arc. The fan's last triangle spans the seam, and interpolating 0° and
       * 358° the long way would sweep the whole disc. */
      if (Math.max(a0, a1, a2) - Math.min(a0, a1, a2) > Math.PI) {
        if (a0 < Math.PI) a0 += TAU;
        if (a1 < Math.PI) a1 += TAU;
        if (a2 < Math.PI) a2 += TAU;
      }
      /* The centre vertex has no bearing of its own: give it the middle of the fan triangle's arc. */
      if (vs[0] === 0 && vs[1] !== 0 && vs[2] !== 0) a0 = (a1 + a2) / 2;
      else if (vs[1] === 0 && vs[0] !== 0 && vs[2] !== 0) a1 = (a0 + a2) / 2;
      else if (vs[2] === 0 && vs[0] !== 0 && vs[1] !== 0) a2 = (a0 + a1) / 2;
      for (let ii = 0; ii <= N; ii++) for (let jj = 0; jj <= N - ii; jj++) {
        const u = ii / N, v = jj / N, w = 1 - u - v;
        if (u < 1e-6 || v < 1e-6 || w < 1e-6) continue; /* edges are shared by construction */
        const rr = u * r0 + v * r1 + w * r2;
        let aa = u * a0 + v * a1 + w * a2;
        aa = ((aa % TAU) + TAU) % TAU;
        const gr = clamp(Math.floor(rr / rec.rings[rec.rings.length - 1] * GRID_R), 0, GRID_R - 1);
        const gs = Math.floor(aa / TAU * GRID_S) % GRID_S;
        const key = gr * GRID_S + gs;
        if (claimed.has(key)) overlaps++; else claimed.add(key);
        if (rr > rec.rings[rec.rings.length - 1] + 1e-9) offLattice++;
        samples++;
      }
    }
    areas.sort();
    const q = p => areas[Math.min(areas.length - 1, Math.max(0, Math.floor(p * (areas.length - 1))))];
    return {
      triangles: rec.tris, minArea: minArea, maxArea: maxArea, medianArea: q(0.5), p01Area: q(0.01), p99Area: q(0.99),
      degenerate: degenerate, wrongWinding: wrong, overlaps: overlaps, offLattice: offLattice,
      edgeCells: claimed.size, samples: samples
    };
  }

  /* ============================================================================================
   * 4. Residency: one persistent surface, re-anchored continuously
   * ========================================================================================== */

  /**
   * createTerrain({ P, S, rings, segments, budgetMs, clock, mode })
   *
   * mode 'continuous' (default) keeps one disc for the life of the world and re-anchors it every update; mode 'cell'
   * rebuilds only when the observer's integer cell changes, which is the R1 behaviour and is kept for comparison.
   * `update(focusCell)` returns `{ record, built, updated, ms }`; `clear` releases the record and counts the disposal;
   * `replaceWorld` drops it and bumps the epoch. All timings are synchronous CPU time, never frame time.
   */
  function createTerrain(opts) {
    const o = opts || {};
    if (!o.P || !o.S) throw new Error('terrain needs P and S');
    let P = o.P, S = o.S;
    const clock = o.clock || nowMs;
    const mode = o.mode || 'continuous';
    const stat = {
      builds: 0, buildMs: 0, worstMs: 0, anchors: 0, anchorMs: 0, worstAnchorMs: 0, skipped: 0,
      epochs: 0, disposed: 0, overshoot: 0, rebuilds: 0,
      verts: 0, tris: 0, rings: 0, segments: 0
    };
    const budgetMs = o.budgetMs === undefined ? 8 : o.budgetMs;
    let record = null, lastKey = '', epoch = 0, version = 0;

    function update(focusCell, uo) {
      const u = uo || {};
      const key = Math.floor(focusCell.i) + ',' + Math.floor(focusCell.j);
      const continuous = u.continuous === undefined ? mode === 'continuous' : !!u.continuous;
      if (!record) {
        const t0 = clock();
        version++;
        record = buildDisc({ P: P, S: S, focus: { i: focusCell.i, j: focusCell.j }, rings: o.rings, segments: o.segments, biomes: o.biomes, version: version });
        const ms = clock() - t0;
        stat.builds++; stat.buildMs += ms; if (ms > stat.worstMs) stat.worstMs = ms; if (ms > budgetMs) stat.overshoot++;
        stat.verts = record.verts; stat.tris = record.tris; stat.rings = record.rings.length; stat.segments = record.segments;
        lastKey = key;
        return { record: record, built: true, updated: false, ms: ms };
      }
      if (!continuous && key === lastKey) { stat.skipped++; return { record: record, built: false, updated: false, ms: 0 }; }
      if (!continuous) {
        /* R1 comparison path: throw the surface away and rebuild at the new cell centre. */
        const t0 = clock();
        version++;
        record = buildDisc({ P: P, S: S, focus: { i: focusCell.i, j: focusCell.j }, rings: o.rings, segments: o.segments, biomes: o.biomes, version: version });
        const ms = clock() - t0;
        stat.builds++; stat.buildMs += ms; stat.rebuilds++; if (ms > stat.worstMs) stat.worstMs = ms; if (ms > budgetMs) stat.overshoot++;
        stat.verts = record.verts; stat.tris = record.tris; stat.rings = record.rings.length; stat.segments = record.segments;
        lastKey = key;
        return { record: record, built: true, updated: false, ms: ms };
      }
      const t0 = clock();
      updateDisc(record, { P: P, S: S, focus: { i: focusCell.i, j: focusCell.j }, colours: u.colours !== false });
      const ms = clock() - t0;
      stat.anchors++; stat.anchorMs += ms; if (ms > stat.worstAnchorMs) stat.worstAnchorMs = ms; if (ms > budgetMs) stat.overshoot++;
      lastKey = key;
      return { record: record, built: false, updated: true, ms: ms };
    }
    function clear() { if (record) { stat.disposed++; record = null; } lastKey = ''; }
    function replaceWorld(nextP, nextS) {
      clear(); P = nextP || P; S = nextS || S; epoch++; stat.epochs++;
      return epoch;
    }
    return {
      update: update, clear: clear, replaceWorld: replaceWorld,
      record: () => record, epoch: () => epoch, source: () => ({ P: P, S: S }),
      stats: () => Object.assign({}, stat, {
        epoch: epoch, mode: mode,
        current: record ? { focus: record.focus, version: record.version, verts: record.verts, tris: record.tris, anchors: record.anchors } : null,
        avgMs: stat.builds ? stat.buildMs / stat.builds : 0,
        avgAnchorMs: stat.anchors ? stat.anchorMs / stat.anchors : 0
      })
    };
  }

  const api = {
    RINGS, SEGMENTS, CELL_UNITS, R_PLANET, RING_COUNT: RINGS.length,
    destination, discLayout, buildDisc, updateDisc, computeNormals,
    renderedRadiusAt, groundRadiusAt, rimExposure, meshIntegrity, barycentric, triVertices, triangleOf,
    createTerrain
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeTerrain = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
