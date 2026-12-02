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
 *
 * Persistence scope (AOD-002 §7) — what this file does and does not promise
 * -----------------------------------------------------------------------------------------------
 * Does:
 *   - derives a settlement id from (world identity, canonical geography, planet radius) and nothing else;
 *   - preserves an authoritative settlement id verbatim when the caller supplies one, and says so in the metadata;
 *   - gives every building a slot key that is a pure function of (world, site, block, slot), so the same building is
 *     the same building after a rebase, a camera move, a session restart or a re-layout;
 *   - marks every building `recorded` (it came from authoritative input) or `regenerated` (this file made it up);
 *   - grows a settlement by appending to the deterministic candidate sequence;
 *   - refuses to retire or demote a recorded building without explicit authorisation;
 *   - grounds building bases against the site sampler and reports foundation relief.
 * Does not, and cannot without future authorisation:
 *   - prove a regenerated building was ever approved by simulation or by a save file;
 *   - survive a change of world identity, geography, site sampler, or building-record set unchanged;
 *   - authorise demolition, destruction, abandonment or replacement in the simulation (it records rules and events,
 *     it does not decide policy);
 *   - detect a conflict with another settlement's ownership record unless the caller passes both layouts to
 *     `checkDuplicates`;
 *   - persist anything. There is no save-format change here and no storage: the caller owns persistence.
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
  var FOUNDATION_TOLERANCE = 0.35;   // metres of ground relief under one footprint before the building is reported
  var DEFAULT_WORLD_ID = 'world:unspecified';
  var DEFAULT_TILE_M = 1024;         // only used by checkDuplicates to look for a footprint crossing a tile edge

  /* Lifecycle rules (§7.5). `authorised: true` means the change is a data decision the caller must make explicitly;
   * `simulated: true` means the trigger is a simulation event this file does not implement. Nothing is removed from a
   * layout without one of these codes. */
  var LIFECYCLE = {
    demolished: {
      code: 'demolished', authorised: true, simulated: false, keepsSlot: true, removesBuilding: true,
      newGeneration: false, description: 'cleared by an authorised actor; the slot stays vacant, the id is retired'
    },
    destroyed: {
      code: 'destroyed', authorised: false, simulated: true, keepsSlot: true, removesBuilding: true,
      newGeneration: false, description: 'lost to a simulated event; requiring the event to be recorded is future work'
    },
    abandoned: {
      code: 'abandoned', authorised: false, simulated: true, keepsSlot: true, removesBuilding: false,
      newGeneration: false, description: 'the footprint and id remain; occupancy is simulated away'
    },
    replaced: {
      code: 'replaced', authorised: false, simulated: true, keepsSlot: true, removesBuilding: false,
      newGeneration: true, description: 'the same slot is rebuilt with a new generation counter; the id is reused'
    }
  };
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

  function hashText(text) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  /** World identity, or the documented placeholder when the caller has not supplied one. */
  function worldIdOf(site) {
    var w = site && site.worldId;
    var text = typeof w === 'string' && w.length ? w
      : (typeof w === 'number' && isFinite(w) ? String(w) : '');
    return text ? { worldId: text, source: 'site' } : { worldId: DEFAULT_WORLD_ID, source: 'default' };
  }

  /** Canonical identity: world identity, position and planet radius only — never seed, population or camera. */
  function settlementId(site) {
    var w = worldIdOf(site);
    var q = function (v) { return Math.round((v || 0) * 1e6); };
    var h = hash(hashText(w.worldId) | 0, q(site.lon), q(site.lat), Math.round((site.radius || 2500000) / 1000), 0);
    return 'stl-' + Math.floor(h * 0xffffffff).toString(36);
  }

  /** Everything a reviewer needs to say whether an id is authoritative, derived, or built on a placeholder world. */
  function identity(L) {
    var w = worldIdOf(L.site);
    return {
      id: L.id,
      derivedId: settlementId(L.site),
      authoritativeId: L.authoritativeId || null,
      idProvenance: L.authoritativeId ? 'authoritative' : 'derived',
      worldId: L.worldId,
      /* recorded when the layout was built: copying the resolved id into site.worldId must not turn a default into a
       * caller-supplied one. */
      worldIdSource: L.worldIdSource || w.source,
      synthetic: !!L.synthetic,
      provenance: L.provenance,
      buildingCount: L.buildings.length
    };
  }

  /** Stable slot key: world + settlement geography + block + slot. Camera, seed and population cannot change it. */
  function buildingKey(L, b) {
    if (!L || !b) throw new Error('buildingKey needs a layout and a building');
    if (b.persistentKey) return b.persistentKey;
    var q = function (v) { return Math.round((v || 0) * 1e6); };
    return 'w:' + L.worldId + '|' + q(L.site.lon) + '|' + q(L.site.lat) + '|' + b.block + ':' + b.slot;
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

    var persistentKey = 'w:' + layout.worldId + '|' + Math.round(layout.site.lon * 1e6) + '|' +
      Math.round(layout.site.lat * 1e6) + '|' + blk.bi + ',' + blk.bj + ':' + slot;

    return {
      id: layout.id + '-b' + index,
      persistentKey: persistentKey,
      provenance: 'regenerated',
      authoritativeId: null,
      generation: 1,
      status: 'active',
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

  function numberOr(value, fallback) {
    return typeof value === 'number' && isFinite(value) ? value : fallback;
  }

  /**
   * Authoritative building records, applied once. A record keeps its id verbatim and is marked `recorded`; nothing here
   * invents or rewrites one. Records are accepted even when the site would refuse a regenerated candidate at that spot,
   * because a recorded building is data about the world, not a placement this file is allowed to second-guess.
   */
  function applyRecords(layout) {
    if (layout.recordsApplied) return 0;
    layout.recordsApplied = true;
    var records = layout.site.records;
    if (!records || !records.length) return 0;
    var added = 0;
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      if (!rec || typeof rec.id !== 'string' || !rec.id) {
        throw new Error('authoritative building record ' + i + ' needs a string id');
      }
      var duplicate = false;
      for (var j = 0; j < layout.buildings.length; j++) if (layout.buildings[j].id === rec.id) { duplicate = true; break; }
      if (duplicate) continue;
      var storeys = numberOr(rec.storeys, 1);
      layout.buildings.push({
        id: rec.id,
        persistentKey: 'rec:' + layout.worldId + ':' + rec.id,
        provenance: 'recorded',
        authoritativeId: rec.id,
        generation: numberOr(rec.generation, 1),
        status: 'active',
        index: -1 - i,
        block: typeof rec.block === 'string' ? rec.block : 'recorded',
        slot: numberOr(rec.slot, -1),
        x: numberOr(rec.x, 0), z: numberOr(rec.z, 0),
        baseY: numberOr(rec.baseY, 0),
        w: numberOr(rec.w, 8), d: numberOr(rec.d, 8),
        rotation: numberOr(rec.rotation, 0),
        storeys: storeys,
        height: numberOr(rec.height, storeys * STOREY),
        roof: rec.roof === 'flat' || rec.roof === 'hip' ? rec.roof : 'gable',
        use: PALETTE[rec.use] ? rec.use : 'house'
      });
      added++;
    }
    return added;
  }

  function applyPopulation(layout, population) {
    layout.population = population;
    layout.stage = stageFor(population).name;
    applyRecords(layout);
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
   * @param {number|string} seed a number is used directly; a string is hashed, so two different strings are two
   *   different settlements. (Before this, a string seed silently coerced to 0 and every string seed produced the same
   *   town; the lab passes `\`${'${SEED}'}:town\``.)
   * @param {object} site { lon, lat, radius, population, sample(lon,lat)->{height,water}, worldId?, settlementId?,
   *   records?, synthetic?, buildingsPerPerson? }
   */
  function layout(seed, site) {
    var s = site || {};
    var seedNum = typeof seed === 'number' && isFinite(seed) ? (seed | 0)
      : (hashText(String(seed == null ? 'seed' : seed)) | 0);
    var world = worldIdOf(s);
    var authoritative = typeof s.settlementId === 'string' && s.settlementId ? s.settlementId
      : (typeof s.authoritativeId === 'string' && s.authoritativeId ? s.authoritativeId : null);
    var norm = {
      lon: s.lon || 0,
      lat: s.lat || 0,
      radius: s.radius || 2500000,
      population: Math.max(0, s.population || 0),
      sample: typeof s.sample === 'function' ? s.sample : flatSampler,
      buildingsPerPerson: s.buildingsPerPerson,
      maxBuildings: s.maxBuildings,
      worldId: world.worldId,
      settlementId: authoritative,
      records: s.records,
      synthetic: s.synthetic
    };
    var L = {
      id: authoritative || settlementId(norm),
      authoritativeId: authoritative,
      worldId: world.worldId,
      worldIdSource: world.source,
      provenance: authoritative ? 'recorded' : 'regenerated',
      /* Synthetic unless the caller says otherwise: every current caller scatters site data by hand, and a label that
       * has to be opted into is a label that will be forgotten. */
      synthetic: s.synthetic !== false,
      seed: seedNum,
      site: norm,
      anchor: { lon: norm.lon, lat: norm.lat },
      buildings: [],
      streets: [],
      walls: [],
      fields: [],
      lifecycle: [],
      retired: [],
      recordsApplied: false,
      grounding: null,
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

  /** What a growth step actually did to identity, not just to the count. */
  function growthAudit(before, after) {
    var kept = [], added = [], removed = [], collisions = [];
    var was = {}, now = {};
    var i;
    if (before && before.buildings) for (i = 0; i < before.buildings.length; i++) was[before.buildings[i].id] = before.buildings[i];
    if (after && after.buildings) for (i = 0; i < after.buildings.length; i++) now[after.buildings[i].id] = after.buildings[i];
    for (var id in now) {
      if (!Object.prototype.hasOwnProperty.call(now, id)) continue;
      if (!Object.prototype.hasOwnProperty.call(was, id)) { added.push(id); continue; }
      kept.push(id);
      var keyWas = buildingKey(before, was[id]);
      var keyNow = buildingKey(after, now[id]);
      if (keyWas !== keyNow) collisions.push({ id: id, before: keyWas, after: keyNow });
    }
    for (var gone in was) {
      if (!Object.prototype.hasOwnProperty.call(was, gone)) continue;
      if (!Object.prototype.hasOwnProperty.call(now, gone)) removed.push(gone);
    }
    return {
      kept: kept, added: added, removed: removed, collisions: collisions,
      keptCount: kept.length, addedCount: added.length, removedCount: removed.length
    };
  }

  /** A recorded building may not be demoted to a regenerated one (or vice versa) without authorisation. */
  function canDemote(b, opts) {
    if (!b) return { allowed: false, reason: 'no-building' };
    if (b.provenance === 'recorded') {
      var authorised = !!(opts && opts.authorised);
      return { allowed: authorised, reason: authorised ? 'authorised' : 'recorded-building-requires-authorisation' };
    }
    return { allowed: true, reason: 'regenerated' };
  }

  /**
   * Apply one lifecycle rule (§7.5). The caller must name the code; nothing is removed without one. A recorded building
   * is refused unless `opts.authorised` is true, because this file may not decide that recorded data is gone.
   */
  function retireBuilding(L, idOrKey, code, opts) {
    var o = opts || {};
    var rule = LIFECYCLE[code];
    if (!rule) throw new Error('unknown lifecycle code: ' + code + '; expected ' + Object.keys(LIFECYCLE).join(', '));
    var idx = -1, b = null, i;
    for (i = 0; i < L.buildings.length; i++) {
      if (L.buildings[i].id === idOrKey || buildingKey(L, L.buildings[i]) === idOrKey) { idx = i; b = L.buildings[i]; break; }
    }
    if (idx < 0) return { ok: false, reason: 'unknown-building', code: code };
    if (b.provenance === 'recorded' && !o.authorised) {
      return { ok: false, reason: 'recorded-building-requires-authorisation', code: code, id: b.id };
    }
    var event = {
      id: b.id, key: buildingKey(L, b), code: code, generation: b.generation || 1,
      authorised: !!o.authorised, recorded: b.provenance === 'recorded',
      simulated: rule.simulated, event: L.lifecycle.length
    };
    if (rule.newGeneration) {
      b.generation = (b.generation || 1) + 1;
      b.status = 'active';
    } else if (rule.removesBuilding) {
      b.status = code;
      b.retired = { code: code, event: L.lifecycle.length };
      L.retired.push(b);
      L.buildings.splice(idx, 1);
    } else {
      b.status = code;
    }
    L.lifecycle.push(event);
    L.layoutVersion++;
    return { ok: true, code: code, id: b.id, status: b.status, generation: b.generation || 1, event: event };
  }

  /**
   * Duplicate and boundary audit. Pass one layout to check it against itself, or two (for example the same geography
   * sampled by two overlapping ownership records) to check them against each other.
   */
  function checkDuplicates(a, b, opts) {
    var o = opts || {};
    var tile = o.tileSize || DEFAULT_TILE_M;
    var layouts = b ? [a, b] : [a];
    var seen = {};
    var duplicates = [], boundaryWarnings = [], checked = 0, li, i;
    for (li = 0; li < layouts.length; li++) {
      var L = layouts[li];
      if (!L) continue;
      for (i = 0; i < L.buildings.length; i++) {
        var bld = L.buildings[i];
        var key = buildingKey(L, bld);
        checked++;
        if (Object.prototype.hasOwnProperty.call(seen, key)) {
          duplicates.push({ key: key, first: seen[key], second: { layout: li, id: bld.id } });
        } else {
          seen[key] = { layout: li, id: bld.id };
        }
        var reach = Math.hypot(bld.w, bld.d) / 2;
        var axes = ['x', 'z'];
        for (var ai = 0; ai < 2; ai++) {
          var axis = axes[ai];
          var centre = axis === 'x' ? bld.x : bld.z;
          var lo = centre - reach, hi = centre + reach;
          var loTile = Math.floor(lo / tile), hiTile = Math.floor(hi / tile);
          if (loTile !== hiTile) {
            var edge = hiTile * tile;
            boundaryWarnings.push({
              id: bld.id, key: key, axis: axis, boundaryM: edge,
              marginM: Math.min(hi - edge, edge - lo)
            });
          }
        }
      }
      for (var lj = 0; lj < li; lj++) {
        var other = layouts[lj];
        if (!other) continue;
        var metres = Math.hypot(L.site.lon - other.site.lon, L.site.lat - other.site.lat) * (L.site.radius || 2500000);
        if (metres < 1000) {
          boundaryWarnings.push({ type: 'overlapping-anchors', layouts: [lj, li], metresApart: Math.round(metres) });
        }
      }
    }
    return { duplicates: duplicates, boundaryWarnings: boundaryWarnings, checkedBuildings: checked, tileM: tile };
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

  /* ----------------------------------------------------------------------------------------------- grounding */

  function round6(v) { return Math.round(v * 1e6) / 1e6; }

  /** Five samples across a footprint: the four corners and the centre, in local metres. */
  function footprintCorners(b) {
    var hw = b.w / 2, hd = b.d / 2;
    var pts = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]];
    return pts.map(function (q) {
      var t = rot(q[0], q[1], b.rotation || 0);
      return [b.x + t[0], b.z + t[1]];
    });
  }

  /** Default ground query: geographic sampling through the site sampler, so near-boundary sites stay authoritative. */
  function defaultGroundSample(L) {
    return function (x, z) {
      var g = toGeo(L.site, x, z);
      var s = L.site.sample(g.lon, g.lat) || flatSampler();
      return typeof s.height === 'number' && isFinite(s.height) ? s.height : 0;
    };
  }

  /**
   * How far the ground under each footprint rises above the building base (positive = cut into the slope) or falls
   * below it (negative = the base hangs in the air). Read-only: it measures, it does not move anything.
   */
  function foundationReport(L, sample, opts) {
    var o = opts || {};
    var tolerance = o.tolerance == null ? FOUNDATION_TOLERANCE : o.tolerance;
    var s = typeof sample === 'function' ? sample : defaultGroundSample(L);
    var report = {
      toleranceM: tolerance, count: L.buildings.length,
      minPenetration: 0, maxPenetration: 0, maxRelief: 0, exceeds: 0, worst: null, buildings: []
    };
    for (var i = 0; i < L.buildings.length; i++) {
      var b = L.buildings[i];
      var heights = footprintCorners(b).map(function (p) { return s(p[0], p[1]); });
      var lo = Math.min.apply(null, heights), hi = Math.max.apply(null, heights);
      var base = typeof b.baseY === 'number' ? b.baseY : lo;
      var relief = hi - lo;
      var penetration = hi - base;
      var entry = {
        id: b.id, baseY: round6(base), groundMin: round6(lo), groundMax: round6(hi),
        relief: round6(relief), penetration: round6(penetration), float: round6(base - lo),
        exceeds: relief > tolerance + 1e-9
      };
      report.buildings.push(entry);
      if (i === 0 || penetration < report.minPenetration) report.minPenetration = penetration;
      if (i === 0 || penetration > report.maxPenetration) report.maxPenetration = penetration;
      if (relief > report.maxRelief) report.maxRelief = relief;
      if (entry.exceeds) report.exceeds++;
      if (!report.worst || relief > report.worst.relief) report.worst = entry;
    }
    return report;
  }

  /**
   * Ground a layout against the site sampler: each building base moves to the lowest ground under its footprint, streets
   * to the lower end, walls to the lowest corner, fields to the centre. Does not change ids, slots or placement.
   */
  function groundLayout(L, opts) {
    var o = opts || {};
    var s = typeof o.sample === 'function' ? o.sample : defaultGroundSample(L);
    var tolerance = o.tolerance == null ? FOUNDATION_TOLERANCE : o.tolerance;
    var i, pts, heights;
    for (i = 0; i < L.buildings.length; i++) {
      var b = L.buildings[i];
      pts = footprintCorners(b);
      heights = pts.map(function (p) { return s(p[0], p[1]); });
      var lo = Math.min.apply(null, heights), hi = Math.max.apply(null, heights);
      b.baseY = o.mode === 'mean' ? (lo + hi) / 2 : lo;
      b.foundation = { min: round6(lo), max: round6(hi), relief: round6(hi - lo), exceeds: (hi - lo) > tolerance + 1e-9 };
    }
    for (i = 0; i < L.streets.length; i++) {
      var st = L.streets[i];
      st.baseY = Math.min(s(st.ax, st.az), s(st.bx, st.bz));
    }
    for (i = 0; i < L.walls.length; i++) {
      var w = L.walls[i];
      w.baseY = Math.min(s(w.ax, w.az), s(w.bx, w.bz));
    }
    for (i = 0; i < L.fields.length; i++) {
      var f = L.fields[i];
      f.baseY = s(f.x, f.z);
    }
    L.grounding = foundationReport(L, s, { tolerance: tolerance });
    L.layoutVersion++;
    return L;
  }

  /** Grounded triangle soup: `groundLayout` then `geometry`, with the foundation report attached. */
  function groundGeometry(L, opts) {
    groundLayout(L, opts);
    var g = geometry(L, opts);
    g.grounding = L.grounding;
    return g;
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
    identity: identity,
    worldIdOf: worldIdOf,
    buildingKey: buildingKey,
    growthAudit: growthAudit,
    canDemote: canDemote,
    retireBuilding: retireBuilding,
    checkDuplicates: checkDuplicates,
    groundLayout: groundLayout,
    groundGeometry: groundGeometry,
    foundationReport: foundationReport,
    LIFECYCLE: LIFECYCLE,
    FOUNDATION_TOLERANCE: FOUNDATION_TOLERANCE,
    DEFAULT_WORLD_ID: DEFAULT_WORLD_ID,
    SLOPE_LIMIT: SLOPE_LIMIT,
    STREET_SLOPE_LIMIT: STREET_SLOPE_LIMIT,
    STAGES: STAGES
  };
});
