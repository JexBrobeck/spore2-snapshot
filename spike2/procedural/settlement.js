/* spike2/procedural/settlement.js — AOD-002 WP-06: persistent settlement geometry, built once and grown.
 *
 * A settlement is authored by geography, not by a camera. Its id is a hash of its canonical position on the planet, so
 * the same harbour is the same settlement in every session, at every LOD and after every rebase. Its layout is a pure
 * function of (seed, site), and growth appends to that layout instead of regenerating it:
 *
 *   layout(seed, site)      → buildings, streets, walls, fields for the site's current population
 *   growth(layout, pop)     → the same layout with more buildings; nothing already placed moves or changes id
 *   geometry(layout)        → triangle soup (positions, colours) plus part counts, ready for any renderer
 *
 * Placement rules, all testable without drawing anything:
 *   - no building on water;
 *   - no building on ground steeper than `slopeLimit`;
 *   - streets are kept only where the graded slope along the segment is within `streetSlopeLimit`;
 *   - blocks are enumerated in a deterministic spiral and slots inside a block in a fixed order, so the candidate
 *     sequence is identical across runs and a larger population only takes *more* of the same sequence.
 *
 * Local coordinates are metres east (x) and north (z) of the anchor; `toGeo` converts back. Nothing here reads a clock,
 * a screen, a session or a random source.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SpikeSettlement = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOREY = 3.2;
  var PITCH = 54;              // block 46 m + street 8 m
  var BLOCK = 46;
  var SLOTS = 9;               // 3 x 3 building slots per block
  var SLOPE_LIMIT = 0.35;      // rise over run
  var STREET_SLOPE_LIMIT = 0.15;
  var STAGES = [
    { name: 'hamlet', min: 0, span: 2 },
    { name: 'village', min: 200, span: 4 },
    { name: 'town', min: 800, span: 9 }
  ];
  var PALETTE = {
    house: [0.72, 0.66, 0.56],
    workshop: [0.58, 0.50, 0.42],
    hall: [0.78, 0.70, 0.55],
    temple: [0.82, 0.78, 0.68],
    roof: [0.42, 0.27, 0.22],
    street: [0.52, 0.48, 0.42],
    wall: [0.60, 0.57, 0.50],
    field: [0.44, 0.54, 0.30]
  };

  function hash(seed, a, b, c, d) {
    var n = Math.imul(seed | 0, 0x9e3779b1);
    n = Math.imul(n ^ (a | 0), 0x85ebca6b);
    n = Math.imul(n ^ (b | 0), 0xc2b2ae35);
    n = Math.imul(n ^ ((c | 0) + 0x27d4eb2f), 0x165667b1);
    n = Math.imul(n ^ ((d | 0) + 0x9e3779b9), 0x27d4eb2f);
    n ^= n >>> 15; n = Math.imul(n, 0x2545f491); n ^= n >>> 13;
    return (n >>> 0) / 4294967296;
  }
  function pick(seed, a, b, c, d, lo, hi) { return lo + (hi - lo) * hash(seed, a, b, c, d); }

  /** Canonical geographic identity: position and planet radius only — never seed, population or camera. */
  function settlementId(site) {
    var q = function (v) { return Math.round(v * 1e6); };
    var h = hash(q(site.lon), q(site.lat), Math.round((site.radius || 2500000) / 1000), 0, 0);
    return 'stl-' + Math.floor(h * 0xffffffff).toString(36);
  }

  function stageFor(population) {
    var s = STAGES[0];
    for (var i = 0; i < STAGES.length; i++) if (population >= STAGES[i].min) s = STAGES[i];
    return s;
  }

  /** Default sampler: a flat, dry plain. Real callers inject terrain. */
  function flatSampler() { return { height: 0, water: false }; }

  function localSlope(sample, lon, lat, radius, metres) {
    var m = metres || 2;
    var dLat = m / radius;
    var dLon = m / (radius * Math.max(0.05, Math.cos(lat)));
    var h0 = sample(lon, lat).height || 0;
    var hx = sample(lon + dLon, lat).height || 0;
    var hz = sample(lon, lat + dLat).height || 0;
    return Math.max(Math.abs(hx - h0), Math.abs(hz - h0)) / m;
  }

  /** Metres east/north from the anchor to a geographic point, on the local tangent plane. */
  function toLocal(site, lon, lat) {
    var dLon = lon - site.lon, dLat = lat - site.lat;
    while (dLon > Math.PI) dLon -= Math.PI * 2;
    while (dLon < -Math.PI) dLon += Math.PI * 2;
    return {
      x: dLon * site.radius * Math.cos(site.lat),
      z: dLat * site.radius
    };
  }
  function toGeo(site, x, z) {
    return {
      lon: site.lon + x / (site.radius * Math.cos(site.lat)),
      lat: site.lat + z / site.radius
    };
  }

  /** Block order is a deterministic outward spiral; index k is stable forever. */
  function blockAt(k) {
    var r = 0;
    while ((2 * r + 1) * (2 * r + 1) <= k) r++;
    var start = (2 * r - 1) * (2 * r - 1);
    var side = 2 * r;
    var t = k - start;
    var bi = -r, bj = -r;
    if (r === 0) return { bi: 0, bj: 0 };
    if (t < side) { bi = -r + t; bj = -r; }
    else if (t < side * 2) { bi = r; bj = -r + (t - side); }
    else if (t < side * 3) { bi = r - (t - side * 2); bj = r; }
    else { bi = -r; bj = r - (t - side * 3); }
    return { bi: bi, bj: bj };
  }

  function blockCountTo(rings) { return (2 * rings + 1) * (2 * rings + 1); }

  /**
   * The n-th candidate building, independent of population. Returns null where the site refuses it (water, slope), but
   * the index is still consumed: a later population sees the same sequence.
   */
  function candidate(layout, index) {
    if (index < 0) return null;
    var blk = blockAt(Math.floor(index / SLOTS));
    var slot = index % SLOTS;
    var site = layout.site;
    var seed = layout.seed;
    var span = stageFor(Math.max(layout.population, 800)).span;
    if (Math.abs(blk.bi) > span || Math.abs(blk.bj) > span) return null;

    var cx = blk.bi * PITCH, cz = blk.bj * PITCH;
    var sx = ((slot % 3) - 1) * BLOCK * 0.30;
    var sz = (Math.floor(slot / 3) - 1) * BLOCK * 0.30;
    var jx = pick(seed, blk.bi, blk.bj, slot, 1, -2.5, 2.5);
    var jz = pick(seed, blk.bi, blk.bj, slot, 2, -2.5, 2.5);
    var x = cx + sx + jx, z = cz + sz + jz;

    var w = pick(seed, blk.bi, blk.bj, slot, 3, 6, 11);
    var d = pick(seed, blk.bi, blk.bj, slot, 4, 6, 11);
    var along = hash(seed, blk.bi, blk.bj, slot, 5) < 0.5;
    var rotation = along ? 0 : Math.PI / 2;
    var core = Math.abs(blk.bi) + Math.abs(blk.bj);
    var roll = hash(seed, blk.bi, blk.bj, slot, 6);
    var use = 'house', storeys = 1;
    if (core <= 1 && roll > 0.82) { use = 'temple'; storeys = 2; }
    else if (core <= 2 && roll > 0.62) { use = 'hall'; storeys = 2; }
    else if (roll > 0.40) { use = 'workshop'; storeys = 2; }
    else storeys = roll > 0.18 ? 2 : 1;

    var geo = toGeo(site, x, z);
    var centre = site.sample(geo.lon, geo.lat) || flatSampler();
    if (centre.water) return null;
    var radius = site.radius;
    var slope = localSlope(site.sample, geo.lon, geo.lat, radius, 2);
    if (slope > SLOPE_LIMIT) return null;

    // Footprint corners must be dry too; a building that overhangs a shore is refused, not sunk.
    for (var i = 0; i < 4; i++) {
      var ox = (i === 0 || i === 3 ? -0.5 : 0.5) * w;
      var oz = (i < 2 ? -0.5 : 0.5) * d;
      var corner = toGeo(site, x + ox, z + oz);
      var s = site.sample(corner.lon, corner.lat) || flatSampler();
      if (s.water) return null;
    }

    return {
      id: layout.id + '-b' + index,
      index: index,
      block: blk.bi + ',' + blk.bj,
      slot: slot,
      x: x, z: z,
      baseY: centre.height || 0,
      w: w, d: d,
      rotation: rotation,
      storeys: storeys,
      height: storeys * STOREY,
      roof: use === 'temple' ? 'flat' : (hash(seed, blk.bi, blk.bj, slot, 7) < 0.7 ? 'gable' : 'hip'),
      use: use
    };
  }

  function targetBuildings(site, population) {
    var per = site.buildingsPerPerson || 1 / 6;
    return Math.max(4, Math.min(site.maxBuildings || 4000, Math.round(population * per)));
  }

  function buildStreets(layout) {
    var span = stageFor(layout.population).span;
    var out = [], rejected = 0;
    var site = layout.site;
    var step = 2; // streets subdivided every 2 blocks so grading is measured locally
    for (var line = -span; line <= span; line += 1) {
      for (var a = -span; a < span; a += step) {
        var b = Math.min(span, a + step);
        // East-west street at z = line * PITCH, and north-south at x = line * PITCH.
        var runs = [
          { ax: a * PITCH, az: line * PITCH, bx: b * PITCH, bz: line * PITCH },
          { ax: line * PITCH, az: a * PITCH, bx: line * PITCH, bz: b * PITCH }
        ];
        for (var r = 0; r < runs.length; r++) {
          var seg = runs[r];
          var ga = toGeo(site, seg.ax, seg.az), gb = toGeo(site, seg.bx, seg.bz);
          var ha = (site.sample(ga.lon, ga.lat) || flatSampler()).height || 0;
          var hb = (site.sample(gb.lon, gb.lat) || flatSampler()).height || 0;
          var len = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az) || 1;
          var grade = Math.abs(hb - ha) / len;
          if (grade > STREET_SLOPE_LIMIT) { rejected++; continue; }
          out.push({
            id: layout.id + '-s' + line + '_' + a + '_' + r,
            ax: seg.ax, az: seg.az, bx: seg.bx, bz: seg.bz,
            width: 8, baseY: (ha + hb) / 2, grade: grade
          });
        }
      }
    }
    layout.streets = out;
    layout.streetRejected = rejected;
  }

  function buildWalls(layout) {
    var span = stageFor(layout.population).span;
    if (layout.stage === 'hamlet') { layout.walls = []; return; }
    var half = (span + 0.5) * PITCH;
    var site = layout.site;
    var y = (site.sample(site.lon, site.lat) || flatSampler()).height || 0;
    layout.walls = [
      { id: layout.id + '-w0', ax: -half, az: -half, bx: half, bz: -half, height: 5, thickness: 1.4, baseY: y },
      { id: layout.id + '-w1', ax: half, az: -half, bx: half, bz: half, height: 5, thickness: 1.4, baseY: y },
      { id: layout.id + '-w2', ax: half, az: half, bx: -half, bz: half, height: 5, thickness: 1.4, baseY: y },
      { id: layout.id + '-w3', ax: -half, az: half, bx: -half, bz: -half, height: 5, thickness: 1.4, baseY: y }
    ];
  }

  function buildFields(layout) {
    var span = stageFor(layout.population).span;
    var out = [];
    var site = layout.site;
    var count = layout.stage === 'hamlet' ? 3 : layout.stage === 'village' ? 6 : 10;
    var base = (span + 1.5) * PITCH;
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + hash(layout.seed, i, 11, 0, 0) * 0.4;
      var dist = base + pick(layout.seed, i, 12, 0, 0, 0, 40);
      var cx = Math.cos(ang) * dist, cz = Math.sin(ang) * dist;
      var geo = toGeo(site, cx, cz);
      var s = site.sample(geo.lon, geo.lat) || flatSampler();
      if (s.water) continue;
      out.push({
        id: layout.id + '-f' + i,
        x: cx, z: cz,
        w: pick(layout.seed, i, 13, 0, 0, 26, 44),
        d: pick(layout.seed, i, 14, 0, 0, 18, 34),
        rotation: hash(layout.seed, i, 15, 0, 0) < 0.5 ? 0 : Math.PI / 2,
        baseY: s.height || 0
      });
    }
    layout.fields = out;
  }

  function applyPopulation(layout, population) {
    layout.population = population;
    layout.stage = stageFor(population).name;
    var target = targetBuildings(layout.site, population);
    var guard = 0, maxScan = target * 40 + 400;
    while (layout.buildings.length < target && layout.scanned < maxScan && guard++ < maxScan) {
      var c = candidate(layout, layout.scanned);
      layout.scanned++;
      if (c) layout.buildings.push(c);
    }
    layout.targetBuildings = target;
    buildStreets(layout);
    buildWalls(layout);
    buildFields(layout);
    layout.layoutVersion++;
    return layout;
  }

  /**
   * @param {number} seed
   * @param {object} site { lon, lat, radius, population, sample(lon,lat)->{height,water}, buildingsPerPerson? }
   */
  function layout(seed, site) {
    var s = site || {};
    var norm = {
      lon: s.lon || 0,
      lat: s.lat || 0,
      radius: s.radius || 2500000,
      population: Math.max(0, s.population || 0),
      sample: typeof s.sample === 'function' ? s.sample : flatSampler,
      buildingsPerPerson: s.buildingsPerPerson,
      maxBuildings: s.maxBuildings
    };
    var L = {
      id: settlementId(norm),
      seed: seed | 0,
      site: norm,
      anchor: { lon: norm.lon, lat: norm.lat },
      buildings: [],
      streets: [],
      walls: [],
      fields: [],
      scanned: 0,
      targetBuildings: 0,
      population: 0,
      stage: 'hamlet',
      layoutVersion: 0,
      slopeLimit: SLOPE_LIMIT,
      streetSlopeLimit: STREET_SLOPE_LIMIT
    };
    return applyPopulation(L, norm.population);
  }

  /** Add population without moving anything already placed. */
  function growth(L, population) {
    if (!L) return null;
    var next = Math.max(L.population, population || 0);
    if (next === L.population) return L;
    return applyPopulation(L, next);
  }

  /* ----------------------------------------------------------------------------------------------- geometry */

  function pushTri(out, a, b, c, col) {
    out.positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (var i = 0; i < 3; i++) out.colors.push(col[0], col[1], col[2]);
    out.triangles++;
  }
  function pushQuad(out, a, b, c, d, col) {
    pushTri(out, a, b, c, col);
    pushTri(out, a, c, d, col);
  }
  function rot(x, z, r) {
    var c = Math.cos(r), s = Math.sin(r);
    return [x * c - z * s, x * s + z * c];
  }
  function box(out, cx, cz, w, d, y0, y1, r, col) {
    var hw = w / 2, hd = d / 2;
    var p = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (q) {
      var t = rot(q[0], q[1], r);
      return [cx + t[0], cz + t[1]];
    });
    for (var i = 0; i < 4; i++) {
      var a = p[i], b = p[(i + 1) % 4];
      pushQuad(out, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
    }
    pushQuad(out, [p[0][0], y1, p[0][1]], [p[1][0], y1, p[1][1]], [p[2][0], y1, p[2][1]], [p[3][0], y1, p[3][1]], col);
    return p;
  }
  function gable(out, cx, cz, w, d, y, r, col) {
    var hw = w / 2, hd = d / 2, rise = Math.min(w, d) * 0.35;
    var a = rot(-hw, -hd, r), b = rot(hw, -hd, r), c = rot(hw, hd, r), e = rot(-hw, hd, r);
    var r0 = rot(-hw, 0, r), r1 = rot(hw, 0, r);
    var A = [cx + a[0], y, cz + a[1]], B = [cx + b[0], y, cz + b[1]], C = [cx + c[0], y, cz + c[1]], E = [cx + e[0], y, cz + e[1]];
    var R0 = [cx + r0[0], y + rise, cz + r0[1]], R1 = [cx + r1[0], y + rise, cz + r1[1]];
    pushQuad(out, A, B, R1, R0, col);
    pushQuad(out, E, R0, R1, C, col);
    pushTri(out, A, E, R0, col);
    pushTri(out, B, R1, C, col);
  }
  function hip(out, cx, cz, w, d, y, r, col) {
    var hw = w / 2, hd = d / 2, rise = Math.min(w, d) * 0.4;
    var pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (q) {
      var t = rot(q[0], q[1], r);
      return [cx + t[0], y, cz + t[1]];
    });
    var apex = [cx, y + rise, cz];
    for (var i = 0; i < 4; i++) pushTri(out, pts[i], pts[(i + 1) % 4], apex, col);
  }
  function quad(out, cx, cz, w, d, y, r, col) {
    var hw = w / 2, hd = d / 2;
    var p = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (q) {
      var t = rot(q[0], q[1], r);
      return [cx + t[0], y, cz + t[1]];
    });
    pushQuad(out, p[0], p[1], p[2], p[3], col);
  }

  /** Triangle soup for the whole layout; rendering never re-decides placement. */
  function geometry(L, opts) {
    var o = opts || {};
    var out = { positions: [], colors: [], triangles: 0, parts: { buildings: 0, streets: 0, walls: 0, fields: 0 } };
    var i, b;
    for (i = 0; i < L.buildings.length; i++) {
      b = L.buildings[i];
      var col = PALETTE[b.use] || PALETTE.house;
      box(out, b.x, b.z, b.w, b.d, b.baseY, b.baseY + b.height, b.rotation, col);
      if (b.roof === 'gable') gable(out, b.x, b.z, b.w + 0.6, b.d + 0.6, b.baseY + b.height, b.rotation, PALETTE.roof);
      else if (b.roof === 'hip') hip(out, b.x, b.z, b.w + 0.6, b.d + 0.6, b.baseY + b.height, b.rotation, PALETTE.roof);
      out.parts.buildings++;
    }
    for (i = 0; i < L.streets.length; i++) {
      var s = L.streets[i];
      var mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
      var len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
      var ang = Math.atan2(s.bz - s.az, s.bx - s.ax);
      quad(out, mx, mz, len + s.width, s.width, s.baseY + 0.05, ang, PALETTE.street);
      out.parts.streets++;
    }
    for (i = 0; i < L.walls.length; i++) {
      var w = L.walls[i];
      var wlen = Math.hypot(w.bx - w.ax, w.bz - w.az) || 1;
      var wang = Math.atan2(w.bz - w.az, w.bx - w.ax);
      var wx = (w.ax + w.bx) / 2, wz = (w.az + w.bz) / 2;
      box(out, wx, wz, wlen, w.thickness, w.baseY, w.baseY + w.height, wang, PALETTE.wall);
      out.parts.walls++;
    }
    for (i = 0; i < L.fields.length; i++) {
      var f = L.fields[i];
      quad(out, f.x, f.z, f.w, f.d, f.baseY + 0.03, f.rotation, PALETTE.field);
      out.parts.fields++;
    }
    return {
      positions: new Float32Array(out.positions),
      colors: new Float32Array(out.colors),
      triangles: out.triangles,
      parts: out.parts
    };
  }

  return {
    layout: layout,
    growth: growth,
    geometry: geometry,
    settlementId: settlementId,
    candidate: candidate,
    toLocal: toLocal,
    toGeo: toGeo,
    stageFor: stageFor,
    SLOPE_LIMIT: SLOPE_LIMIT,
    STREET_SLOPE_LIMIT: STREET_SLOPE_LIMIT,
    STAGES: STAGES
  };
});
