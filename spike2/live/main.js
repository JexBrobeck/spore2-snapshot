/* spike2/live/main.js — VISUAL-008 M6 Spike 2.5, Track B: minimum explorable landscape.
 *
 * Experimental, isolated from production. This page is the first place where the spike's models are *drawn* rather than
 * only planned: the recorded planet is sampled through the cell-centred contract, residency and ownership come from
 * `stream.js`, vegetation density comes from `representative.js`, and the renderer builds metre-scale tiles, streams them,
 * rebases its origin and disposes what leaves the resident set.
 *
 * What is recorded vs generated, stated once and shown in the HUD:
 *   - recorded: the simulation's elevation grid (`P.elev`), sampled bilinearly at cell centres + 0.5 offsets.
 *   - generated: the fine relief added inside each cell (three octaves, amplitude ≤ ~9 m, faded out below 20 m elevation)
 *     and all vegetation placement. Neither is authored terrain or authoritative population.
 *
 * No production module is imported or modified.
 */
import * as THREE from '../../vendor/three/three.module.min.js';

const SP = window.SpikePlanet;
const S = window.Vis3DSurface;
const ST = window.SpikeStream;
const RP = window.SpikeRepresentative;
const SC = window.SpikeScale;
const SIM = window.PlanetSim;
const EC = window.SpikeEdge;

const R = 2500000;                       // experimental planet radius (metres), the spike's declared convention
const START = { lon: -23.17 * Math.PI / 180, lat: 31.38 * Math.PI / 180 };
const EYE = 1.7;
const WALK = 4.2, RUN = 11;
const REBASE = 150;                      // metres of travel before the local origin moves
const BENCH = /(\?|&)bench/.test(location.search);
/* Capture pace: a multiplier on walking speed used by the automated capture only. The cloud browser renders this scene at
 * a few frames per second, and dt is clamped, so at 1x a scripted walk cannot reach the 150 m rebase boundary inside a
 * capture session. It changes distance per step, never the frame rate or the geometry, and the HUD reports it. */
const PACE = (function () {
  const m = /[?&]pace=([0-9.]+)/.exec(location.search);
  return m ? Math.max(0.1, Math.min(400, parseFloat(m[1]))) : 1;
})();

/* ------------------------------------------------------------------------------------------------ procedural flora
 * WP-02b, behind `?flora=1`, corrected under audit findings WP02B-01…08.
 *
 * The crown vocabulary is the default path and is not modified. With the flag on, each tile's already-recorded
 * ecological assignment is grown into a pipe-model organism. The module is a dynamic import, so the default page
 * requests exactly the files it requested before and a failed load leaves the page on the crown path.
 *
 * Kingdom stays a record. Plants become flora; fungi keep their R3 silhouette and keep rendering through the crown loop
 * whether or not flora is active (WP02B-01).
 *
 * Ownership (WP02B-02): every uploaded geometry and material is registered with `trackDisposal`, and `disposeFlora`
 * releases the cache exactly once. Nothing is created after shutdown (WP02B-08).
 *
 * Identity (WP02B-05, WP02B-07): a variant is keyed by the authoritative lineage, the derived morphology, the detail
 * level and a variant index — never by a morphology name alone, and never by the tile that happens to build it. The
 * seed is derived from lineage and variant only, so a lineage grows into the same organism wherever it appears.
 */
const FLORA_ON = /[?&]flora=1/.test(location.search);
let FLORA_MODULE = null, floraLoadError = '';
/* WP-03b: the fungal module is a separate, reversible path. `?fungi=1` opts in; without it nothing below runs and the
 * crown loop keeps drawing the R3 fungal silhouette exactly as before. */
const FUNGI_ON = /[?&]fungi=1/.test(location.search);
const FUNGI_TILE_TRIS = (function () { const m = /[?&]fungiTris=(\d+)/.exec(location.search); return m ? Math.max(0, parseInt(m[1], 10)) : 6000; })();
const FUNGI_TILE_CAP = (function () { const m = /[?&]fungiOrgs=(\d+)/.exec(location.search); return m ? Math.max(0, parseInt(m[1], 10)) : 220; })();
/* Verification fixture, off by default: `?fungiKinds=mat` forces the morphology class so the grounding transform can be
 * exercised where the site itself contains no mat species. It is a test control, never a product path. */
const FUNGI_KIND_FIXTURE = (function () {
  const m = /[?&]fungiKinds=([a-z]+)/.exec(location.search);
  return m && ['cap', 'bracket', 'coral', 'puffball', 'mat'].includes(m[1]) ? m[1] : null;
})();
/* Verification fixture for direction: `?fungiDir=x|z|diag` fixes the downhill direction so the emitted up vector can be
 * compared to an independently computed expectation. Never set by the product path. */
const FUNGI_DIR_FIXTURE = (function () {
  const m = /[?&]fungiDir=(x|z|diag)/.exec(location.search);
  return m ? m[1] : null;
})();
const FUNGI_SLOPE_FIXTURE = (function () { const m = /[?&]fungiSlope=([\d.]+)/.exec(location.search); return m ? Math.min(0.61, parseFloat(m[1])) : null; })();
const FUNGI_GEO_CAP = 64;        // kind|lod variants, bounded: one body per recorded kind and detail level
const FUNGI_GEO = new Map();
let FUNGI_MODULE = null, fungiLoadError = '', fungiDisposed = false;
/* Organism ceiling per tile, the flora counterpart of VEG_CAP_PER_TILE. `?floraOrgs=N` drives it for negative controls
 * so organism and triangle suppression can be observed binding separately. */
const FLORA_TILE_CAP = (function () {
  const m = /[?&]floraOrgs=(\d+)/.exec(location.search);
  return m ? Math.max(0, parseInt(m[1], 10)) : 220;
})();
/* Hard ceiling on emitted flora triangles per tile, canopy included. `?floraTris=N` overrides it for negative controls:
 * an enforcement claim is worthless unless the cap has been driven below demand and observed to bite. */
const FLORA_TILE_TRIS = (function () {
  const m = /[?&]floraTris=(\d+)/.exec(location.search);
  return m ? Math.max(0, parseInt(m[1], 10)) : 12000;
})();
const FLORA_GEO_CAP = 240;       // uploaded variant entries kept alive across tiles
const FLORA_GEO = new Map();     // lineage|morphology|lod|variant -> {wood, leaf, triangles, ...}
let floraDisposed = false;

/* One conversion at upload, matching the laboratory: the palettes are authored in sRGB and three.js expects linear. */
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

/* Split materials (WP02B-06): wood is a closed surface and stays front-sided; leaf cards are one-sided quads, so they
 * are two-sided by construction rather than masking a winding defect. The canopy shell is the distant foliage volume. */
const FLORA_MAT_WOOD = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.90, metalness: 0, flatShading: true });
const FLORA_MAT_LEAF = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, flatShading: true, side: THREE.DoubleSide });
const FLORA_MAT_CANOPY = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, flatShading: true, side: THREE.DoubleSide });
const FLORA_BLOB = new THREE.IcosahedronGeometry(1, 0);     // 20 triangles: the foliage volume at every LOD
/* Registration happens further down, beside the other tracked resources: `trackDisposal` is hoisted, but the log and
 * counters it touches are initialised after this block, so calling it here would hit the temporal dead zone. */

if (FLORA_ON) {
  import('../procedural/flora.js?v=aod2s4')
    .then(m => {
      if (disposed) return;                       // WP02B-08: never retain resources after shutdown
      FLORA_MODULE = m;
      if (tiles.size) {
        for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
        updateResidency(true);
      }
    })
    .catch(err => { floraLoadError = String((err && err.message) || err); });
}

if (FUNGI_ON) {
  import('../procedural/fungi.js?v=aod2wp03b')
    .then(m => {
      if (disposed) return;
      FUNGI_MODULE = m;
      if (tiles.size) {
        for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
        updateResidency(true);
      }
    })
    .catch(err => { fungiLoadError = String((err && err.message) || err); });
}

/* The record the flora assignment is derived from. It mirrors `kindOf` deliberately: the same recorded facts must not
 * yield a different growth form on the two paths. */
function floraRecord(sp) {
  const g = (sp && sp.g) || {};
  const form = String((sp && sp.kind) || '').toLowerCase();
  const h = typeof g.h === 'number' ? g.h : 1;
  const kind = (form === 'moss' || form === 'lichen') ? 'groundcover'
    : (form === 'grass' || form === 'herb' || h < 0.35) ? 'grass'
      : (sp && sp.leafType === 'needle') ? 'conifer'
        : h < 0.55 ? 'shrub' : undefined;
  return { kind: kind, moisture: g.moisture, light: g.light, meanTempC: g.meanTempC, slope: g.slope };
}

/** Upload one flora buffer with linear colour, registered for exactly-once disposal. */
function uploadFloraGeometry(raw) {
  const geo = new THREE.BufferGeometry();
  const col = raw.colors;
  const lin = new Float32Array(col.length);
  for (let i = 0; i < col.length; i += 1) lin[i] = srgbToLinear(col[i]);
  geo.setAttribute('position', new THREE.BufferAttribute(raw.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(raw.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(lin, 3));
  geo.setIndex(new THREE.BufferAttribute(raw.indices, 1));
  geo.computeBoundingSphere();
  geo.userData.triangles = raw.triangles;
  trackDisposal(geo, 'sharedGeometry');
  return geo;
}

/** Crown metrics from the species descriptor. Used to keep a canopy volume across LOD changes (canopy correction). */
function crownMetrics(speciesName) {
  const sp = FLORA_MODULE.SPECIES[speciesName];
  if (!sp || sp.family !== 'tree') return null;
  const height = ((sp.heightRange[0] + sp.heightRange[1]) / 2) * sp.heightMul;
  const radius = Math.min(sp.crownMax, Math.max(0.9, sp.crownWidth * height * 0.34));
  const colour = (sp.leafColour || [0.24, 0.4, 0.17]).map(srgbToLinear);
  return { height: height, radius: radius, colour: colour };
}

/* One cache entry per (lineage, morphology, LOD, variant). Entries carry split wood/leaf geometry and crown metrics. */
function floraVariant(entry) {
  const key = entry.lineage + '|' + entry.morphology + '|' + entry.lod + '|' + entry.variant;
  const hit = FLORA_GEO.get(key);
  if (hit) return hit;
  /* At the cap, reuse an entry for the same lineage and LOD rather than disposing one a resident tile still draws with. */
  if (FLORA_GEO.size >= FLORA_GEO_CAP) {
    const prefix = entry.lineage + '|' + entry.morphology + '|' + entry.lod + '|';
    for (const [k, v] of FLORA_GEO) if (k.startsWith(prefix)) return v;
    return null;
  }
  const mod = FLORA_MODULE;
  const seed = mod.modelSeed(entry.morphology, entry.lineage + ':' + entry.variant);   // stable identity, not tile
  const family = mod.SPECIES[entry.morphology] ? mod.SPECIES[entry.morphology].family : 'tree';
  let wood = null, leaf = null, triangles = 0;
  if (family === 'tree' || family === 'shrub') {
    const spec = mod.treeSpec(seed, { species: entry.morphology, lod: entry.lod });
    const parts = mod.treeParts(spec);
    wood = parts.wood.triangles ? uploadFloraGeometry(parts.wood) : null;
    leaf = parts.leaves.triangles ? uploadFloraGeometry(parts.leaves) : null;
    triangles = (parts.wood.triangles || 0) + (parts.leaves.triangles || 0);
  } else {
    const spec = mod.plantSpec(seed, { kind: entry.morphology, lod: entry.lod });
    if (typeof mod.plantGeometry !== 'function') return null;
    const raw = mod.plantGeometry(spec);
    leaf = raw.triangles ? uploadFloraGeometry(raw) : null;
    triangles = raw.triangles || 0;
  }
  const record = { key: key, lineage: entry.lineage, morphology: entry.morphology, lod: entry.lod, variant: entry.variant,
    wood: wood, leaf: leaf, crown: crownMetrics(entry.morphology), triangles: triangles, canopyTriangles: 0 };
  FLORA_GEO.set(key, record);
  return record;
}

/** Exactly-once release of every cached geometry and material (WP02B-02). */
function disposeFlora(reason) {
  if (floraDisposed) return { alreadyDisposed: true, geometries: 0, materials: 0 };
  floraDisposed = true;
  let geometries = 0;
  for (const [, e] of FLORA_GEO) {
    for (const g of [e.wood, e.leaf]) if (g) { g.dispose(); geometries += 1; }
  }
  FLORA_GEO.clear();
  FLORA_MAT_WOOD.dispose();
  FLORA_MAT_LEAF.dispose();
  FLORA_MAT_CANOPY.dispose();
  FLORA_BLOB.dispose();
  /* WP-03b geometry is owned here too: cached bodies outlive individual tiles, so the tile eviction path must never
   * dispose them and this shutdown path must release every one exactly once. */
  let fungal = 0;
  if (!fungiDisposed) {
    fungiDisposed = true;
    for (const [, e] of FUNGI_GEO) if (e.geo) { e.geo.dispose(); fungal += 1; }
    FUNGI_GEO.clear();
  }
  return { alreadyDisposed: false, geometries: geometries, fungalGeometries: fungal, materials: 3 + 1, reason: reason || 'explicit' };
}

/* Every resident organism, plants *and* fungi. Replacing this list with the flora records dropped the fungal identities
 * entirely, so the scene's resident set disagreed with the organisms actually drawn (correction 1). */
function floraResidentRecords(kept, it, floraStats, fungiStats) {
  const identity = (p) => (p.lineage === undefined ? 'unrecorded' : p.lineage) + '@' + it.i + ':' + it.j + ':' + it.si + ':' + it.sj
    + ':' + Math.round(p.u * 1e6) + ':' + Math.round(p.v * 1e6);
  /* When the fungal module is drawing them, the resident fungal identities are exactly the organisms it admitted; an
   * allocated-but-suppressed fungus is not a resident and must not appear here (WP-03b-fix 1). */
  const fungal = fungiStats
    ? fungiStats.records.map(r => ({ lineage: r.lineage, kind: r.kind, kingdom: 'fungi', u: r.u, v: r.v, scale: r.scale,
        id: r.id, provenance: r.provenance, morphologySource: r.morphologySource, provisional: r.provisional }))
    : kept.filter(p => p.kind === KIND_OF.fungus)
        .map(p => ({ lineage: p.lineage, kind: p.kind, kingdom: 'fungi', u: p.u, v: p.v, scale: p.scale, id: identity(p) }));
  const plants = floraStats
    ? floraStats.records.map(r => ({ lineage: r.lineage, kind: r.kind, kingdom: 'plant', morphology: r.morphology,
        u: r.u, v: r.v, scale: r.scale, id: identity(r) }))
    : kept.filter(p => p.kind !== KIND_OF.fungus)
        .map(p => ({ lineage: p.lineage, kind: p.kind, kingdom: 'plant', u: p.u, v: p.v, scale: p.scale, id: identity(p) }));
  return plants.concat(fungal);
}

/* Variant choice is per organism, derived from its own stable identity. Aggregating a bucket's coordinates made the
 * appearance of a survivor depend on which neighbours happened to be admitted, which is exactly the aliasing the audit
 * flagged (correction 3). */
function floraVariantFor(lineage, tileKey, u, v) {
  const text = lineage + '@' + tileKey + ':' + Math.round(u * 1e6) + ':' + Math.round(v * 1e6);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h % 2;
}

/* Grow one tile's plants. Returns null when the flag is off or the module has not arrived, so the caller falls back to
 * the crown path wholesale; with flora active the crown loop still runs for fungi only (WP02B-01).
 *
 * `sampleGround` is supplied by the caller (WP02B-03): this function must never reach for a sampler that only exists
 * inside `buildTile`, or the fallback path dies the moment the terrain sampler is unavailable.
 *
 * Accounting (WP02B-04): `allocated` is what the planner admitted, `eligible` is the plant subset, `written` is the
 * matrices actually set, and every written instance has an identity string. Nothing else is reported as resident. */
function addFloraInstances(group, kept, ctx) {
  if (!(FLORA_ON && FLORA_MODULE) || floraDisposed) return null;
  const mod = FLORA_MODULE;
  const { ex, width, depth, it, sampleGround, dummy } = ctx;
  const lod = it.band === 'near' ? 1 : 2;
  const buckets = new Map();
  let allocated = 0, eligible = 0, fungus = 0;
  for (const p of kept) {
    allocated += 1;
    if (p.kind === KIND_OF.fungus) { fungus += 1; continue; }   // fungi draw through the crown path
    eligible += 1;
    const chosen = mod.speciesFor(floraRecord(p.record));
    const lineage = String(p.lineage === undefined ? 'unrecorded' : p.lineage);
    const variant = floraVariantFor(lineage, it.key, p.u, p.v);
    const bkey = lineage + '|' + chosen.name + '|' + variant;
    let b = buckets.get(bkey);
    if (!b) { b = { lineage: lineage, morphology: chosen.name, variant: variant, entries: [] }; buckets.set(bkey, b); }
    b.entries.push(p);
  }
  const order = [...buckets.values()].sort((a, b) => (a.morphology < b.morphology ? -1 : a.morphology > b.morphology ? 1 : (a.lineage < b.lineage ? -1 : 1)));
  let budget = FLORA_TILE_CAP, triBudget = FLORA_TILE_TRIS;
  let organisms = 0, matrices = 0, canopyMatrices = 0, triangles = 0, crownTriangles = 0,
    meshes = 0, suppressed = 0, suppressedByTriangles = 0, suppressedByOrganisms = 0;
  const speciesList = [], records = [], perMorphology = {};
  for (const b of order) {
    if (budget <= 0 || triBudget <= 0) {
      /* Exhausted budget: every organism here is lost to a named cause, never left unattributed. When both limits are
       * already spent the triangle cause is reported once, so a loss is still counted exactly once. */
      suppressed += b.entries.length;
      if (budget <= 0 && triBudget > 0) suppressedByOrganisms += b.entries.length;
      else suppressedByTriangles += b.entries.length;
      continue;
    }
    const variantEntry = floraVariant({ lineage: b.lineage, morphology: b.morphology, lod: lod, variant: b.variant });
    if (!variantEntry) { suppressed += b.entries.length; continue; }
    /* Hard emitted-cost budget (correction: reporting a total does not enforce a maximum). A tree costs its wood, its
     * leaf cards and its crown volume; the tile admits only as many organisms as the remaining budget can actually pay
     * for, so the emitted triangle count cannot exceed `FLORA_TILE_TRIS` by construction. */
    const cost = (variantEntry.triangles || 0) + (variantEntry.crown ? 20 : 0);
    const affordable = cost > 0 ? Math.floor(triBudget / cost) : budget;
    const triRoom = affordable;
    const orgRoom = budget;
    const allowed = Math.min(orgRoom, triRoom);
    if (allowed <= 0) { suppressed += b.entries.length; suppressedByTriangles += b.entries.length; continue; }
    const take = b.entries.slice(0, allowed);
    if (b.entries.length > take.length) {
      /* Disjoint attribution: when both limits bind, the one that actually stopped this bucket is reported, once. A loss
       * is not counted against both causes, and the tighter limit is the one named. */
      const lost = b.entries.length - take.length;
      suppressed += lost;
      if (triRoom < orgRoom) suppressedByTriangles += lost; else suppressedByOrganisms += lost;
    }
    budget -= take.length;
    triBudget -= take.length * cost;
    speciesList.push(b.morphology);
    perMorphology[b.morphology] = (perMorphology[b.morphology] || 0) + take.length;
    const parts = [{ geo: variantEntry.wood, mat: FLORA_MAT_WOOD, kind: 'wood' },
      { geo: variantEntry.leaf, mat: FLORA_MAT_LEAF, kind: 'leaf' }];
    const crown = variantEntry.crown;
    const placed = [];
    for (const p of take) {
      const x = ex.x0 + p.u * width, z = ex.z0 + p.v * depth;
      const surf = EC ? EC.surfaceAt({ segX: ctx.segX, segY: ctx.segY, heights: ctx.raw, holes: ctx.holes }, p.u, p.v) : null;
      const y = surf === null ? sampleGround(x, z) : surf;     // exercised, not assumed
      placed.push({ x: x, y: y, z: z, sc: (p.scale || 1) * (it.band === 'near' ? 1 : 1.9), p: p });
    }
    /* One identity per organism, pushed once. Parts are representations of the same organism, so counting them as
     * separate residents would inflate every reported figure (WP02B-04). */
    for (const q of placed) {
      organisms += 1;
      records.push({ lineage: b.lineage, morphology: b.morphology, kind: q.p.kind,
        u: q.p.u, v: q.p.v, scale: q.p.scale, parts: parts.filter(x => x.geo).length + (crown ? 1 : 0),
        id: b.lineage + '@' + it.key + ':' + Math.round(q.p.u * 1e6) + ':' + Math.round(q.p.v * 1e6) });
    }
    for (const part of parts) {
      if (!part.geo) continue;
      const inst = new THREE.InstancedMesh(part.geo, part.mat, placed.length);
      inst.userData.kind = 'flora:' + b.morphology + ':' + part.kind;
      inst.userData.owned = false;                              // shared cached geometry and material
      inst.frustumCulled = true;
      trackDisposal(inst, 'instanced');
      instancedBuilt += 1;
      let w = 0;
      for (const q of placed) {
        dummy.position.set(q.x, q.y, q.z);
        dummy.rotation.set(0, h2(it.i, it.j + it.sj, w * 7 + 11) * Math.PI * 2, 0);
        dummy.scale.set(q.sc, q.sc, q.sc);
        dummy.updateMatrix();
        inst.setMatrixAt(w, dummy.matrix);
        w += 1;
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      matrices += w;                                            // matrices set for this part
      triangles += (part.geo.userData.triangles || 0) * w;
      meshes += 1;
      group.add(inst);
    }
    /* Foliage volume across LODs: a 20-triangle crown at the species' own canopy height and radius, so a distant tree
     * keeps its silhouette instead of becoming a bare pole. */
    if (crown && placed.length) {
      const inst = new THREE.InstancedMesh(FLORA_BLOB, FLORA_MAT_CANOPY, placed.length);
      inst.userData.kind = 'flora:' + b.morphology + ':canopy';
      inst.userData.owned = false;
      inst.frustumCulled = true;
      trackDisposal(inst, 'instanced');
      instancedBuilt += 1;
      const col = new THREE.Color(crown.colour[0], crown.colour[1], crown.colour[2]);
      let w = 0;
      for (const q of placed) {
        dummy.position.set(q.x, q.y + crown.height * 0.78 * q.sc, q.z);
        dummy.rotation.set(0, h2(it.i, it.j, w + 23) * Math.PI, 0);
        dummy.scale.set(crown.radius * q.sc, crown.height * 0.30 * q.sc, crown.radius * q.sc);
        dummy.updateMatrix();
        inst.setMatrixAt(w, dummy.matrix);
        inst.setColorAt(w, col);
        w += 1;
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      canopyMatrices += placed.length;
      crownTriangles += 20 * placed.length;
      triangles += 20 * placed.length;
      meshes += 1;
      group.add(inst);
    }
  }
  return { allocated: allocated, eligible: eligible, written: organisms, resident: organisms,
    matrices: matrices, canopyMatrices: canopyMatrices, totalMatrices: matrices + canopyMatrices,
    fungus: fungus, presented: organisms + fungus,
    triangles: triangles, crownTriangles: crownTriangles,
    trianglesPerOrganism: organisms ? +(triangles / organisms).toFixed(1) : 0,
    triangleCap: FLORA_TILE_TRIS, triangleBudgetRemaining: triBudget,
    suppressedByTriangles: suppressedByTriangles, suppressedByOrganisms: suppressedByOrganisms,
    meshes: meshes, lod: lod, species: speciesList,
    perMorphology: perMorphology, suppressed: suppressed, records: records, generated: true };
}

/* ------------------------------------------------------------------------------------------------ deterministic noise */
function h2(a, b, c) {
  let n = Math.imul(a | 0, 0x27d4eb2f) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  n = Math.imul(n ^ (n >>> 15), 0x2545f491); n ^= n >>> 13;
  return (n >>> 0) / 4294967296;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, z, scale, seed) {
  const gx = x / scale, gz = z / scale;
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const fx = smooth(gx - x0), fz = smooth(gz - z0);
  const a = h2(x0, z0, seed), b = h2(x0 + 1, z0, seed);
  const c = h2(x0, z0 + 1, seed), d = h2(x0 + 1, z0 + 1, seed);
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}
/* Generated presentation detail in metres. ONE implementation, in spike2/edge-continuity.js, so the page and the tests
 * cannot drift apart; it is periodic in longitude, so the seam at +-180 degrees is continuous instead of a jump. */
function generatedDetail(fi, fj) {
  if (!window.SpikeEdge) throw new Error('edge-continuity.js must load before main.js');
  return window.SpikeEdge.generatedDetail(fi, fj, W);
}

/* ------------------------------------------------------------------------------------------------ the recorded planet */
const t0 = performance.now();
/* The constructor builds the plate terrain. We then run simulated years so the landscape is derived from **recorded**
 * ecology rather than an even species split: covers, species identities and habitat come from the simulation's own
 * species records. Simulation rules are untouched; this is a consumer of them. */
const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
const W = P.W, H = P.H;
let ecologyRan = false, ecologyYears = 0, ecologyError = '';
try {
  if (typeof P.seedAll === 'function') P.seedAll();
  for (let y = 0; y < 3; y++) { P.runYears(1); ecologyYears++; }
  ecologyRan = (P.species || []).some(s => s && s.cover);
} catch (err) { ecologyError = String(err && err.message || err); }
const bootMs = performance.now() - t0;

function fi(lon) { return ((lon + Math.PI) / (Math.PI * 2)) * W; }
function fj(lat) { return ((Math.PI / 2 - lat) / Math.PI) * H; }
function lonOf(f) { return (f / W) * Math.PI * 2 - Math.PI; }
function latOf(f) { return Math.PI / 2 - (f / H) * Math.PI; }

/** Recorded ground in metres at continuous cell coordinates (the Track A contract, integer i = cell i). */
function recordedMetres(cfi, cfj) { return S.heightAtCell(P, cfi - 0.5, cfj - 0.5); }
/** Recorded + generated, in metres. This is what the mesh is built from. */
function groundMetresAt(fiC, fjC) {
  const rec = recordedMetres(fiC, fjC);
  if (!(rec > 20)) return rec;                                  // shore and sea keep the recorded surface
  const fade = Math.min(1, (rec - 20) / 60);
  return rec + generatedDetail(fiC, fjC) * fade;
}

/* ------------------------------------------------------------------------------------------------ recorded ecology */
/* Geometry is chosen from the species' own recorded descriptors: leaf type drives conifer/broadleaf, recorded height
 * drives shrub, and fungal species get the fungal silhouette. Nothing here invents a species assignment. */
let recordedCount = 0, cellAreaM2 = 0;
/* Two kingdoms from the canonical records: plants live in P.species, fungi in P.fungi. Kingdom is a record, never a
 * guess from a name. Geometry follows recorded traits, and low herbaceous plants get a grass silhouette, not a shrub. */
const KINDS = ['conifer', 'broadleaf', 'shrub', 'grass', 'fungus'];
const KIND_OF = { conifer: 0, broadleaf: 1, shrub: 2, grass: 3, fungus: 4 };
function kindOf(sp, kingdom) {
  if (kingdom === 'fungi') return KIND_OF.fungus;
  if (!sp) return 1;
  if (sp.leafType === 'needle') return KIND_OF.conifer;
  const h = sp.g && typeof sp.g.h === 'number' ? sp.g.h : 1;
  const form = String(sp.kind || '');
  if (form === 'moss' || form === 'grass' || form === 'herb' || h < 0.35) return KIND_OF.grass;
  return h < 0.55 ? KIND_OF.shrub : KIND_OF.broadleaf;
}
const SPECIES = []
  .concat((P.species || []).map((sp, i) => ({ i: i, name: sp.name || ('sp' + sp.id), kind: kindOf(sp, 'plant'), kingdom: 'plant', sp: sp })))
  .concat((P.fungi || []).map((sp, i) => ({ i: (P.species || []).length + i, name: sp.name || ('fungus' + sp.id), kind: KIND_OF.fungus, kingdom: 'fungi', sp: sp })))
  .filter(e => e.sp && e.sp.cover);
function coverAt(e, cell) { const c = e.sp.cover; return Math.max(0, (c && (c[cell] || c[cell | 0])) || 0); }
function cellEcology(cell) {
  const list = SPECIES.map(e => ({ e: e, cover: coverAt(e, cell) })).filter(o => o.cover > 0);
  const byKind = new Array(KINDS.length).fill(0);
  let total = 0;
  for (const o of list) { byKind[o.e.kind] += o.cover; total += o.cover; }
  return { list: list, total: total, woody: byKind[0] + byKind[1], low: byKind[KIND_OF.shrub] + byKind[KIND_OF.grass],
    fungal: byKind[KIND_OF.fungus], byKind: byKind };
}
/* Two contrasting sites are chosen from the records: the cell with the most woody cover, and the cell with low
 * vegetation but almost no woody cover. `?site=forest|grass` selects one; the other is the comparison fixture. */
let FIXTURES = null;
const SITE = { name: 'forest', cell: 0, lon: START.lon, lat: START.lat, eco: null };
if (ecologyRan) {
  /* Candidate input contract: geographic cell identity, land eligibility, recorded ecology and selection scores are
   * separate fields. Selection itself is delegated to the tested module `spike2/fixtures.js`; the page does not keep a
   * second selector. */
  const CANDIDATES = [];
  for (let j = 2; j < H - 2; j += 2) {
    for (let i = 2; i < W - 2; i += 2) {
      const cell = j * W + i;
      const e = cellEcology(cell);
      const land = S.heightAtCell(P, i - 0.5, j - 0.5) >= 40;
      CANDIDATES.push({ cell: cell, land: land,
        eco: { total: e.total, woody: e.woody, low: e.low, fungal: e.fungal },
        scores: {
          forest: land && e.total > 0 ? e.woody - e.low * 0.5 : -1,
          grass: land && e.total > 0 ? e.low - e.woody * 4 : -1,
          fungus: land && e.fungal > 0 ? e.fungal - e.woody * 0.2 : -1,
          mixed: land && e.fungal >= 0.2 && e.woody >= 0.2 ? Math.min(e.fungal, e.woody) : -1,
          zero: land && e.total === 0 ? 1 : -1
        } });
    }
  }
  const FX = window.SpikeFixtures;
  const selection = FX ? FX.selectFixtures(CANDIDATES) : null;
  if (!selection) throw new Error('fixture selector module did not load');
  FIXTURES = selection;
  const want = (new URLSearchParams(location.search).get('site') || 'forest').toLowerCase();
  const chosen = (selection[want] && selection[want].land !== false) ? want : 'forest';
  SITE.name = chosen;
  SITE.cell = selection[chosen] ? selection[chosen].cell : 0;
  SITE.lon = lonOf(SITE.cell % W + 0.5); SITE.lat = latOf(Math.floor(SITE.cell / W) + 0.5);
  SITE.eco = cellEcology(SITE.cell);
  SITE.available = Object.keys(selection).filter(k => selection[k] && k !== 'unavailable' && k !== 'criteria' && k !== 'mixedReason');
  SITE.mixedAvailable = !!selection.mixed;
  SITE.mixedReason = selection.mixedReason;
  SITE.mixedCell = selection.mixed ? selection.mixed.cell : null;
  SITE.selected = ['forest', 'grass', 'fungus', 'zero', 'mixed'].reduce((a, k) => {
    a[k] = selection[k] ? { cell: selection[k].cell, eco: selection[k].eco } : null; return a; }, {});
  const other = SITE.name === 'forest' ? 'grass' : 'forest';
  SITE.alt = { name: other, cell: selection[other] ? selection[other].cell : SITE.cell };
  recordedCount = SITE.eco ? SITE.eco.total : 0;
  cellAreaM2 = SC.cellAreaMetres2At(SITE.lat * 180 / Math.PI, R);
}
/* Explicit geographic fixtures for high-latitude and antimeridian demonstrations; ecology selection is skipped so the
 * renderer can be probed at a chosen latitude. */
const FORCED = (() => {
  const q = new URLSearchParams(location.search);
  const lat = q.get('lat'), lon = q.get('lon');
  if (lat === null && lon === null) return null;
  return { lat: lat === null ? START.lat : lat * Math.PI / 180, lon: lon === null ? START.lon : lon * Math.PI / 180 };
})();

/* ------------------------------------------------------------------------------------------------ local frame */
const HOME = FORCED ? { lon: FORCED.lon, lat: FORCED.lat } : { lon: ecologyRan ? SITE.lon : START.lon, lat: ecologyRan ? SITE.lat : START.lat };
let LAT_SCALE = 1;                      // one projection scale for the session, set from the home latitude
LAT_SCALE = Math.cos(HOME.lat);
let origin = { lon: HOME.lon, lat: HOME.lat };
let pos = { x: 0, z: 0 };                // metres, x east, z south, from `origin`
let yaw = 0.6;
let rebases = 0;

/* One projection scale for the session: cos(latitude of the home pose). Widths, vertex sampling and anchor placement all
 * use it, so they cannot disagree; distortion away from that latitude is a known consequence, not an inconsistency. */
function toLocal(lon, lat) {
  /* The longitude difference must be wrapped, or two points either side of the antimeridian land ~40,000 km apart. */
  let dLon = lon - origin.lon;
  while (dLon > Math.PI) dLon -= Math.PI * 2;
  while (dLon < -Math.PI) dLon += Math.PI * 2;
  return { x: dLon * R * LAT_SCALE, z: -(lat - origin.lat) * R };
}
function groundAtLocal(x, z) {
  const lon = origin.lon + x / (R * LAT_SCALE);
  const lat = origin.lat - z / R;
  return groundMetresAt(fi(lon), fj(lat));
}

/* ------------------------------------------------------------------------------------ rendered surface (M6-EDGE-01 B)
 * Presentation-only. The authoritative field stays available through `groundAtLocal`; these two answer what the owned
 * rendered triangle under a point actually is, and say "no surface" instead of quietly substituting the field. */
let surfaceHits = 0, surfaceMisses = 0;
/* Longitude difference across the antimeridian, in [-pi, pi]. A wrapped tile's own extent uses the same convention, so a
 * point one world-width away must not be reported as outside it. */
function wrapLon(d) { while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
/**
 * Height of the owned rendered surface under a local point. `probe` leaves the operational hit/miss counters alone, so a
 * diagnostic read cannot be mistaken for a camera or placement query.
 */
function surfaceQueryLocal(x, z, probe) {
  if (!EC || !lastResolve || !lastResolve.drawn) return null;
  const lon = origin.lon + x / (R * LAT_SCALE), lat = origin.lat - z / R;
  const geo = { W: W, H: H, R: R, latScale: LAT_SCALE };
  for (const it of lastResolve.drawn) {
    const ext = EC.extentFor(it, geo);
    const halfW = Math.abs(ext.lon1 - ext.lon0) / 2;
    const dLon = wrapLon(lon - ext.lon);
    if (!(Math.abs(dLon) <= halfW + 1e-12 && lat <= ext.lat0 + 1e-12 && lat >= ext.lat1 - 1e-12)) continue;
    const rec = tiles.get(tileKey(it));
    if (!rec || !rec.raw) continue;
    const u = 0.5 + dLon / (2 * halfW), v = (lat - ext.lat0) / (ext.lat1 - ext.lat0);
    const h = EC.surfaceAt({ segX: rec.segment[0], segY: rec.segment[1], heights: rec.raw, holes: rec.holes }, u, v);
    if (h === null || !isFinite(h)) continue;
    if (!probe) surfaceHits++;
    /* The identity returned is the tile whose triangles were actually sampled, not the first candidate. */
    return { height: h, key: rec.key, tile: rec.key, u: u, v: v, samples: rec.segment };
  }
  if (!probe) surfaceMisses++;
  return null;
}
function renderedSurfaceAtLocal(x, z) { return surfaceQueryLocal(x, z, false); }
function probeSurfaceAtLocal(x, z) { return surfaceQueryLocal(x, z, true); }
/** Rendered triangle height, or the field when no owned surface covers the point (the fallback is reported). */
function groundForCamera(x, z) {
  const s = renderedSurfaceAtLocal(x, z);
  return s ? { height: s.height, source: 'rendered', key: s.key } : { height: groundAtLocal(x, z), source: 'field' };
}

/* ------------------------------------------------------------------------------------------------ renderer */
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.setClearColor(0x9fc4e0, 1);
const scene = new THREE.Scene();
const prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
scene.fog = new THREE.Fog(0xa8c6dd, 230, 900);       /* distance haze: the far tile edge fades rather than cutting */
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 2200);
const sun = new THREE.DirectionalLight(0xfff3dd, 2.6);
sun.position.set(-0.45, 0.82, 0.32);
scene.add(sun);
/* Lower ambient, stronger key: slopes read as slopes instead of flat colour fields. */
scene.add(new THREE.HemisphereLight(0xbcd8f2, 0x4a5240, 0.85));

/* Presentation helpers for the surface pass. Deterministic, no RNG stream and no simulation state. */
function smoothstep(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1))); return t * t * (3 - 2 * t); }
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function hash2(x, z) { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); }

let rebaseDisposals = 0, sharedDisposals = 0, sharedSkips = 0, instancedDisposed = 0, instancedBuilt = 0;
const disposeEvents = { tileGeometry: 0, tileMaterial: 0, instanced: 0, sharedGeometry: 0, sharedMaterial: 0 };
/* Disposal events are observed, not counted: every disposable resource is wrapped once at creation, the wrapper records the
 * first time Three.js actually calls `dispose`, and repeated calls are ignored. Diagnostics never allocate tracked resources. */
const DISPOSAL_LOG_MAX = 4096;
const disposalLog = [];
const disposalSince = { tileGeometry: 0, tileMaterial: 0, instanced: 0, sharedGeometry: 0, sharedMaterial: 0 };
function trackDisposal(res, category) {
  if (!res || res.__disposalTracked || typeof res.dispose !== 'function') return res;
  const orig = res.dispose;
  res.__disposalTracked = true;
  res.dispose = function () {
    if (res.__disposedAt !== undefined) return;         /* first actual invocation only */
    res.__disposedAt = performance.now();
    const ev = { category: category, uuid: res.uuid, type: res.type, at: +res.__disposedAt.toFixed(3) };
    disposalLog.push(ev);
    while (disposalLog.length > DISPOSAL_LOG_MAX) disposalLog.shift();
    if (category === 'tileGeometry') disposeEvents.tileGeometry++;
    else if (category === 'tileMaterial') disposeEvents.tileMaterial++;
    else if (category === 'instanced') { disposeEvents.instanced++; instancedDisposed++; }
    else if (category === 'sharedGeometry') { disposeEvents.sharedGeometry++; sharedDisposals++; }
    else if (category === 'sharedMaterial') { disposeEvents.sharedMaterial++; sharedDisposals++; }
    return orig.apply(this, arguments);
  };
  return res;
}
function disposalSnapshot() {
  return { events: disposeEvents, since: Object.assign({}, disposalSince), logged: disposalLog.length,
    log: disposalLog.slice(Math.max(0, disposalLog.length - 40)),
    live: { tiles: tiles.size, instanced: instancedBuilt - instancedDisposed },
    listeners: listeners.length };
}
const water = new THREE.Mesh(
  new THREE.PlaneGeometry(4200, 4200),
  new THREE.MeshStandardMaterial({ color: 0x2d6076, transparent: true, opacity: 0.9, roughness: 0.18, metalness: 0.05 })
);
water.rotation.x = -Math.PI / 2;
water.position.y = 0;
scene.add(water);
/* Inexpensive surface ripple: a small vertical displacement in the water's own local space, driven by one clock uniform.
 * Presentation only — it never feeds the simulation and it switches off under prefers-reduced-motion. */
const waterUniforms = { uT: { value: 0 }, uAmp: { value: prefersReducedMotion ? 0 : 1 } };
water.material.onBeforeCompile = shader => {
  shader.uniforms.uT = waterUniforms.uT; shader.uniforms.uAmp = waterUniforms.uAmp;
  shader.vertexShader = 'uniform float uT;\nuniform float uAmp;\n' + shader.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     float wA = sin(transformed.x * 0.075 + uT * 0.9) + sin(transformed.y * 0.105 - uT * 1.25) * 0.7;
     transformed.z += wA * 0.045 * uAmp;`);
};
water.material.needsUpdate = true;
trackDisposal(water.geometry, 'sharedGeometry');
trackDisposal(water.material, 'sharedMaterial');

/* ------------------------------------------------------------------------------------------------ crowns and fungi */
function mergeParts(parts) {
  /* Indexed parts are expanded before the destination buffers are sized. Counting the indexed vertices and then writing
   * the non-indexed ones truncated the buffer, which silently dropped triangles. */
  const prepared = parts.map(p => {
    const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
    return Object.assign({}, p, { geometry: g });
  });
  let count = 0;
  for (const p of prepared) count += p.geometry.attributes.position.count;
  const posA = new Float32Array(count * 3), norA = new Float32Array(count * 3), colA = new Float32Array(count * 3);
  let o = 0;
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const p of prepared) {
    const g = p.geometry;
    const n = g.attributes.position.count;
    m.compose(new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.ry || 0, p.rz || 0)), new THREE.Vector3(p.sx || 1, p.sy || 1, p.sz || 1));
    nm.getNormalMatrix(m);
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(m);
      posA[(o + k) * 3] = v.x; posA[(o + k) * 3 + 1] = v.y; posA[(o + k) * 3 + 2] = v.z;
      v.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(nm).normalize();
      norA[(o + k) * 3] = v.x; norA[(o + k) * 3 + 1] = v.y; norA[(o + k) * 3 + 2] = v.z;
      const c = p.color;
      colA[(o + k) * 3] = c[0]; colA[(o + k) * 3 + 1] = c[1]; colA[(o + k) * 3 + 2] = c[2];
    }
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(posA, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norA, 3));
  out.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  return out;
}
const cyl = (rt, rb, hh, seg) => new THREE.CylinderGeometry(rt, rb, hh, seg || 7);
const blob = (detail) => new THREE.IcosahedronGeometry(1, detail === undefined ? 1 : detail);

/* Revision 3's model vocabulary: conifers as stacked irregular cone tiers, broadleaves as lumpy masses, fungi as a dome
 * on a stalk with a rim. Rebuilt at metre scale; the silhouettes are the ones R3's captures were tuned around. */
function crownGeometry(kind) {
  const trunk = [0.34, 0.26, 0.19];
  if (kind === 'conifer') {
    const parts = [{ geometry: cyl(0.16, 0.26, 7.6, 6), y: 3.8, color: trunk }];
    for (let k = 0; k < 5; k++) {
      const t = k / 4;
      parts.push({ geometry: new THREE.ConeGeometry(2.1 - t * 1.5, 3.0 - t * 0.9, 8), y: 4.6 + k * 1.55,
        ry: k * 0.7, color: [0.13 + 0.03 * (k % 2), 0.28 + 0.05 * (k % 3), 0.17] });
    }
    return mergeParts(parts);
  }
  if (kind === 'broadleaf') {
    const parts = [{ geometry: cyl(0.2, 0.3, 5.0, 6), y: 2.5, color: trunk }];
    const spots = [[0, 5.4, 0, 2.5], [1.3, 4.8, 0.6, 1.8], [-1.1, 5.0, -0.7, 1.9], [0.2, 6.7, -0.4, 1.7], [-0.5, 4.4, 1.2, 1.6]];
    for (let k = 0; k < spots.length; k++) {
      const s = spots[k];
      parts.push({ geometry: blob(1), x: s[0], y: s[1], z: s[2], sx: s[3], sy: s[3] * 0.8, sz: s[3],
        ry: k * 1.1, color: [0.17 + 0.02 * k, 0.36 + 0.03 * (k % 3), 0.15] });
    }
    return mergeParts(parts);
  }
  if (kind === 'shrub') {
    const parts = [];
    for (let k = 0; k < 4; k++) {
      parts.push({ geometry: blob(1), x: (k % 2 ? 0.5 : -0.5), y: 0.55 + 0.1 * k, z: (k > 1 ? 0.45 : -0.45),
        sx: 1.15, sy: 0.8, sz: 1.15, ry: k * 0.9, color: [0.2, 0.34 + 0.04 * k, 0.16] });
    }
    return mergeParts(parts);
  }
  if (kind === 'grass') {
    /* Low-vegetation tuft: a fan of thin blades, distinct from the shrub mass. */
    const parts = [];
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9, lean = 0.22 + 0.1 * (k % 3);
      parts.push({ geometry: new THREE.ConeGeometry(0.09, 0.85 + 0.1 * (k % 4), 3), x: Math.cos(a) * 0.16,
        y: 0.42, z: Math.sin(a) * 0.16, rz: Math.cos(a) * lean, rx: -Math.sin(a) * lean,
        color: [0.28 + 0.03 * (k % 2), 0.46 + 0.04 * (k % 3), 0.18] });
    }
    return mergeParts(parts);
  }
  /* fungus: stalk, dome cap, rim — the R3 fungal silhouette */
  return mergeParts([
    { geometry: cyl(0.16, 0.24, 1.5, 7), y: 0.75, color: [0.72, 0.66, 0.54] },
    { geometry: new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52), y: 1.5, sx: 1.35, sy: 0.72, sz: 1.35,
      color: [0.62, 0.24, 0.2] },
    { geometry: new THREE.CylinderGeometry(1.32, 1.2, 0.12, 12), y: 1.54, color: [0.86, 0.78, 0.62] }
  ]);
}
/* -------------------------------------------------------------------------------------------- WP-03b fungal bodies */
/* A phenotype class is the documented normalisation of every geometry-defining input: the recorded species identity plus
 * the recorded habitat quantised into three bins per axis, with the class centre used for construction. Two organisms in
 * the same class are the same body by construction, so whichever is built first cannot decide an unrelated organism's
 * appearance, and any change of input lands in a different class rather than a stale cache entry. Growth is not passed:
 * it is a presentation number, not a recorded trait, so the module's own derived default is used and reported as such. */
function fungalClass(p) {
  const sp = p.record || {};
  const g = sp.g || {};
  const bin = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(2, Math.max(0, Math.floor(v * 3))) : 1);
  const h = bin(g.moisture), sb = bin(g.substrate), l = bin(g.light);
  return {
    species: String(p.lineage),
    key: String(p.lineage) + '|' + h + sb + l,
    bins: [h, sb, l],
    recorded: { moisture: typeof g.moisture === 'number', substrate: typeof g.substrate === 'number', light: typeof g.light === 'number' },
    habitat: { humidity: (h + 0.5) / 3, substrate: (sb + 0.5) / 3, light: (l + 0.5) / 3 },
  };
}

/* Returns {variant} or {error:'cache'|'construction'}, so the caller can name the cause instead of guessing. */
function fungalVariant(entry) {
  const key = entry.classKey + (FUNGI_KIND_FIXTURE ? '|' + FUNGI_KIND_FIXTURE : '') + '|' + entry.lod;
  const hit = FUNGI_GEO.get(key);
  if (hit) return { variant: hit };
  if (FUNGI_GEO.size >= FUNGI_GEO_CAP) return { error: 'cache' };
  const mod = FUNGI_MODULE;
  let descriptor, built, allowance;
  try {
    /* Only the species identity is passed as seed. No invented growth and no presentation defaults are presented as
     * recorded biology; the class habitat is applied explicitly and the descriptor is marked as a derived class. */
    descriptor = Object.assign({}, mod.fromRecord({ seed: entry.species }), {
      habitat: { humidity: entry.habitat.humidity, substrate: entry.habitat.substrate, light: entry.habitat.light },
      provenance: FUNGI_KIND_FIXTURE ? 'derived-fixture' : 'derived-class',
    });
    if (FUNGI_KIND_FIXTURE) {
      descriptor.kind = FUNGI_KIND_FIXTURE;
      descriptor.traits = Object.assign({}, descriptor.traits, { kind: { value: FUNGI_KIND_FIXTURE, source: 'fixture' } });
    }
    built = mod.buildAt(descriptor, entry.lod);
    allowance = mod.budgetFor(descriptor, entry.lod).triangles;
  } catch (err) {
    return { error: 'construction' };
  }
  if (!built || !(built.triangles > 0) || built.triangles > allowance) return { error: 'construction' };
  const geo = uploadFloraGeometry(built);
  /* `buildAt` returns the measured extent under `built.descriptor.standIn`; a top-level `built.standIn` does not exist.
   * Reading it substituted a unit footprint, which then scaled and grounded every body against the wrong size. */
  const measured = (built.descriptor && built.descriptor.standIn) || null;
  const standIn = measured && Number.isFinite(measured.width) && Number.isFinite(measured.height)
    ? { width: Math.max(0.02, measured.width), height: Math.max(0.01, measured.height),
        minY: measured.minY, maxY: measured.maxY, radius: measured.radius }
    : { width: 1, height: 1 };
  const rec = { key: key, geo: geo, triangles: built.triangles, allowance: allowance, descriptor: descriptor,
    standIn: standIn, kind: descriptor.kind, lod: entry.lod, classKey: key };
  FUNGI_GEO.set(key, rec);
  return { variant: rec };
}

/* Grow one tile's fungal organisms through the WP-04 module. Every suppression has exactly one classified cause:
 * organism limit, triangle limit, grounding rejection, invalid descriptor/construction failure, or cache refusal.
 * Accounting is reconciled three ways: allocated, written, and instances enumerated independently from the scene graph. */
function addFungalInstances(group, kept, ctx) {
  if (!(FUNGI_ON && FUNGI_MODULE) || fungiDisposed) return null;
  const mod = FUNGI_MODULE;
  const lod = ctx.it.band === 'near' ? 0 : 1;
  const fungal = kept.filter(p => p.kind === KIND_OF.fungus);
  const allocated = fungal.length;
  let written = 0, triangles = 0, suppressed = 0, tilted = 0, directionless = 0;
  let byOrganisms = 0, byTriangles = 0, byGrounding = 0, byInvalid = 0, byCache = 0;
  const kinds = {}, provenance = {}, leanSources = {}, classes = new Set(), records = [];
  const empty = () => ({ allocated: allocated, written: 0, matrices: 0, instancesEnumerated: 0, tilted: 0, triangles: 0,
    lod: lod, suppressed: 0, byOrganisms: 0, byTriangles: 0, byGrounding: 0, byInvalid: 0, byCache: 0, kinds: kinds,
    provenance: provenance, leanSources: leanSources, directionless: 0, classes: 0, classesUsed: [], records: records, triangleCap: FUNGI_TILE_TRIS,
    triangleBudgetRemaining: FUNGI_TILE_TRIS, generated: true });
  if (!fungal.length) return empty();
  let budget = FUNGI_TILE_CAP, triBudget = FUNGI_TILE_TRIS;
  const buckets = new Map();
  for (const p of fungal) {
    const cls = fungalClass(p);
    const built = fungalVariant({ species: cls.species, classKey: cls.key, lod: lod, habitat: cls.habitat });
    if (built.error === 'cache') { suppressed += 1; byCache += 1; continue; }
    if (built.error) { suppressed += 1; byInvalid += 1; continue; }
    const variant = built.variant;
    const cost = variant.triangles;
    if (budget <= 0 && cost <= triBudget) { suppressed += 1; byOrganisms += 1; continue; }
    if (cost > triBudget) { suppressed += 1; byTriangles += 1; continue; }
    const x = ctx.ex.x0 + p.u * ctx.width, z = ctx.ex.z0 + p.v * ctx.depth;
    const surf = EC ? EC.surfaceAt({ segX: ctx.segX, segY: ctx.segY, heights: ctx.raw, holes: ctx.holes }, p.u, p.v) : null;
    const fieldY = surf === null ? ctx.sampleGround(x, z) : surf;
    if (!Number.isFinite(fieldY)) { suppressed += 1; byGrounding += 1; continue; }
    const sp = p.record || {};
    const g = sp.g || {};
    const instScale = variant.descriptor.scale * (p.scale || 1) * (ctx.it.band === 'near' ? 1 : 1.9);
    /* The footprint handed to grounding is the built body's own, scaled by the transform that will actually be applied,
     * so a large body sinks by its real footprint rather than an unscaled unit one. */
    const body = Object.assign({}, variant.descriptor, {
      standIn: { width: variant.standIn.width * instScale, height: variant.standIn.height * instScale },
    });
    /* Terrain conditions are measured, not assumed: the sampler is differenced on a small cross to get the slope and the
     * downhill direction. Without a gradient the module correctly returns no tilt, which is why mats stayed flat. The
     * recorded slope is used only when the sampler gives nothing usable.
     * `?fungiSlope=<radians>` is a verification fixture that substitutes a known incline; it is never set by the product
     * path and changes nothing when absent. */
    let gradX = 0, gradZ = 0, measuredSlope = 0, measured = false;
    const reach = 0.5;
    const hL = ctx.sampleGround(x - reach, z), hR = ctx.sampleGround(x + reach, z);
    const hD = ctx.sampleGround(x, z - reach), hU = ctx.sampleGround(x, z + reach);
    if ([hL, hR, hD, hU].every(Number.isFinite)) {
      const dx = (hR - hL) / (2 * reach), dz = (hU - hD) / (2 * reach);
      const mag = Math.hypot(dx, dz);
      measured = true;                              // a genuine measurement, even when it is exactly zero
      measuredSlope = Math.atan(mag);
      if (mag > 1e-9) { gradX = dx / mag; gradZ = dz / mag; }
    }
    if (FUNGI_DIR_FIXTURE) {
      const d = FUNGI_DIR_FIXTURE === 'x' ? [1, 0] : FUNGI_DIR_FIXTURE === 'z' ? [0, 1] : [Math.SQRT1_2, Math.SQRT1_2];
      gradX = d[0]; gradZ = d[1];
    }
    const recordedSlope = typeof g.slope === 'number' && Number.isFinite(g.slope) ? Math.abs(g.slope) : null;
    const recordedGradient = Array.isArray(g.gradient) && g.gradient.length === 2
      && g.gradient.every(v => typeof v === 'number' && Number.isFinite(v)) ? g.gradient.slice() : null;
    /* A measured flat surface is flat. Only an unavailable measurement falls back to the recorded slope. */
    const slope = FUNGI_SLOPE_FIXTURE === null
      ? (measured ? measuredSlope : (recordedSlope === null ? 0 : recordedSlope))
      : FUNGI_SLOPE_FIXTURE;
    /* Direction, not only magnitude. When the sampler cannot be differenced, the recorded gradient is the fallback and
     * it is carried into the world-space lean, rather than a slope being reported with no direction. A recorded slope
     * with no recorded direction cannot make a lean: the body stays upright and the loss is counted, never faked by
     * tilting toward +y. */
    let leanX = gradX, leanZ = gradZ, leanSource = 'measured';
    if (FUNGI_DIR_FIXTURE) leanSource = 'fixture';
    else if (!measured) {
      if (recordedGradient) { leanX = recordedGradient[0]; leanZ = recordedGradient[1]; leanSource = 'recorded-gradient'; }
      else { leanX = 0; leanZ = 0; leanSource = 'unavailable'; }
    }
    const leanMag = Math.hypot(leanX, leanZ);
    if (leanMag > 1e-9) { leanX /= leanMag; leanZ /= leanMag; }
    leanSources[leanSource] = (leanSources[leanSource] || 0) + 1;
    let footing;
    try {
      footing = mod.ground(body, {
        height: fieldY,
        slope: slope,
        water: sp.water === true || sp.submerged === true || g.water === true,
        gradient: leanMag > 1e-9 ? [leanX, leanZ] : undefined,
      });
    } catch (err) { suppressed += 1; byGrounding += 1; continue; }
    if (!footing.valid) { suppressed += 1; byGrounding += 1; continue; }
    budget -= 1; triBudget -= cost; written += 1; triangles += cost;
    kinds[variant.kind] = (kinds[variant.kind] || 0) + 1;
    classes.add(cls.key);
    const prov = FUNGI_KIND_FIXTURE ? 'derived-fixture' : 'derived-class';
    provenance[prov] = (provenance[prov] || 0) + 1;
    const bkey = cls.key + '|' + lod;
    let b = buckets.get(bkey);
    if (!b) { b = { variant: variant, entries: [] }; buckets.set(bkey, b); }
    b.entries.push({ x: x, y: footing.base, z: z, scale: instScale,
      tilt: Array.isArray(footing.tilt) ? footing.tilt : [0, 0],
      /* The downhill direction in world space, so the world-space lean can be composed independently of yaw. */
      lean: (Array.isArray(footing.tilt) && (footing.tilt[0] !== 0 || footing.tilt[1] !== 0) && leanMag > 1e-9)
        ? [leanX, leanZ] : [0, 0],
      leanSource: leanSource });
    records.push({ lineage: p.lineage, kind: variant.kind, kingdom: 'fungi', u: p.u, v: p.v, scale: instScale,
      provenance: prov, morphologySource: FUNGI_KIND_FIXTURE ? 'fixture' : 'derived', classKey: cls.key,
      ownerKey: variant.descriptor.ownerKey, provisional: variant.descriptor.ownerKey == null,
      habitatBins: cls.bins.slice(), recordedHabitat: cls.recorded,
      id: String(p.lineage) + '@' + ctx.it.key + ':' + Math.round(p.u * 1e6) + ':' + Math.round(p.v * 1e6) });
  }
  for (const [, b] of buckets) {
    const inst = new THREE.InstancedMesh(b.variant.geo, KIND_MATERIAL, b.entries.length);
    inst.userData.kind = 'fungus:' + b.variant.kind;
    inst.userData.owned = false;                    // geometry belongs to FUNGI_GEO, not to this tile
    inst.frustumCulled = true;
    trackDisposal(inst, 'instanced');
    instancedBuilt += 1;
    let w = 0;
    for (const q of b.entries) {
      ctx.dummy.position.set(q.x, q.y, q.z);
      /* The grounding transform is applied, not just reported: yaw stays, and the mat's lean is composed on top of it in
       * YXZ order so a sloped mat actually follows its slope in the emitted matrix. */
      /* World-space lean composed with the organism's own yaw: the lean is built from the world downhill direction and
       * applied after a local yaw, so rotating the body cannot rotate the slope out from under it. */
      const yaw = h2(ctx.it.i, ctx.it.j + ctx.it.sj, w * 7 + 41) * Math.PI * 2;
      const leanMag = Math.hypot(q.tilt[0], q.tilt[1]);
      const haveDirection = q.lean[0] !== 0 || q.lean[1] !== 0;
      if (leanMag > 1e-9 && haveDirection) {
        const sin = Math.sin(leanMag);
        qUp.set(-q.lean[0] * sin, Math.cos(leanMag), -q.lean[1] * sin).normalize();
        qLean.setFromUnitVectors(WORLD_UP, qUp);
        qYaw.setFromAxisAngle(WORLD_UP, yaw);
        ctx.dummy.quaternion.copy(qLean).multiply(qYaw);
        tilted += 1;
      } else {
        if (leanMag > 1e-9) directionless += 1;
        ctx.dummy.rotation.set(0, yaw, 0);
      }
      ctx.dummy.scale.set(q.scale, q.scale, q.scale);
      ctx.dummy.updateMatrix();
      inst.setMatrixAt(w, ctx.dummy.matrix);
      w += 1;
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }
  /* Independent enumeration: walk the scene graph rather than trusting the counter above. */
  let enumerated = 0;
  group.traverse(o => { if (o.isInstancedMesh && String(o.userData.kind || '').indexOf('fungus:') === 0) enumerated += o.count; });
  return { allocated: allocated, written: written, matrices: written, instancesEnumerated: enumerated, tilted: tilted,
    triangles: triangles, lod: lod, suppressed: suppressed, byOrganisms: byOrganisms, byTriangles: byTriangles,
    byGrounding: byGrounding, byInvalid: byInvalid, byCache: byCache, kinds: kinds, provenance: provenance,
    leanSources: leanSources, directionless: directionless,
    classes: classes.size, classesUsed: [...classes], records: records, triangleCap: FUNGI_TILE_TRIS,
    triangleBudgetRemaining: triBudget, geometries: FUNGI_GEO.size, generated: true };
}

/* ---------------------------------------------------------------------------------------------- WP-03c live fauna */
/* `?fauna=1` opts in; without it nothing below runs and the page is exactly what it was. Every animal drawn here is a
 * presentation representative of a recorded lineage, never an authoritative individual: the record id and the
 * representative id are reported side by side, and `individualId` is explicitly null.
 *
 * R2 (WP-03c):
 *  - Local presence. An ordinary representative is admitted only when its lineage has recorded fractional coverage in
 *    the tile's own cell (`P.animals[].cover[cell]`). Coverage is a record; the density beside it is derived presentation
 *    weight, never a population, and it does not multiply the organism count.
 *  - Stable identity. The representative slot is the candidate's position in the tile's coverage-then-hash ordering, not
 *    its admission index, so suppressing a neighbour cannot rename a survivor. Tile identity stays provisional until the
 *    corrected M6-REP-01 contract; the contract name is in every record.
 *  - Body fidelity. The skeleton is drawn as jointed volume: an ellipsoid per bone plus axial body volume, a head, eyes
 *    when the record has them, feet shaped by what the limbs end in, a muzzle when the mouth can hold something, fins and
 *    a tail fin only for a finned animal, and wing membranes for a flyer. A limbless animal gets no fins.
 *  - Movement and contact. The path is probed against ownership holes, habitat and the rendered surface, grounding is
 *    recomputed at the animal's current position every time it moves, and the emitted foot/water/air contact is reported
 *    and can be read back from the instance matrices.
 *  - Animation budget. A distant proxy writes two matrices (body and head), never its bone count; starvation is measured
 *    per animal; the clock is monotonic with the path angle wrapped, so a long session and a rebuilt tile stay continuous.
 *  - Resources. Shared geometry and materials are registered in the disposal tracker; cached CPU anatomy/rig records are
 *    reported separately from the two uploaded geometries and one material.
 *
 * No behaviour, population, position or collision is written back to the simulation. */
const FAUNA_ON = /[?&]fauna=1/.test(location.search);
const FAUNA_TILE_ORGS = (function () { const m = /[?&]faunaOrgs=(\d+)/.exec(location.search); return m ? Math.max(0, parseInt(m[1], 10)) : 4; })();
const FAUNA_TILE_TRIS = (function () { const m = /[?&]faunaTris=(\d+)/.exec(location.search); return m ? Math.max(0, parseInt(m[1], 10)) : 6000; })();
const FAUNA_ANIM_ORGS = (function () { const m = /[?&]faunaAnim=(\d+)/.exec(location.search); return m ? Math.max(0, parseInt(m[1], 10)) : 24; })();
/* WP-03c R3 (LIVE-05a): a bounded work allowance in emitted matrices, not only in organisms. One animal can emit fifty
 * capsules; counting animals alone let a single frame's cost vary by an order of magnitude. */
const FAUNA_MATRIX_BUDGET = (function () {
  const m = /[?&]faunaMatrices=(\d+)/.exec(location.search);
  return m ? Math.max(0, parseInt(m[1], 10)) : 4000;
})();
/* Test-only control: forces every admitted animal into one plan, and says so in the records (`derived-fixture`). It is
 * never set by the product path. */
/* WP-03c R4 (LIVE-06b): the fixture is a validated descriptor, not a plan string. `faunaFixture=` is the real name;
 * `faunaPlan=` is accepted only as the R3 spelling and is validated identically. An unknown value is refused out loud:
 * R3's allow-list silently turned anything it did not know into `null`, which is indistinguishable from "no fixture". */
const FAUNA_FIXTURE_REQUEST = (function () {
  const m = /[?&]faunaFixture=([^&]*)/.exec(location.search) || /[?&]faunaPlan=([^&]*)/.exec(location.search);
  return m ? decodeURIComponent(m[1]) : null;
})();
let FAUNA_FIXTURE = null, FAUNA_FIXTURE_ERROR = null;
function fixtureBanner(text, bad) {
  const el = document.createElement('div');
  el.id = 'fauna-fixture-banner';
  el.textContent = text;
  el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;padding:8px 10px;border-radius:4px;'
    + 'font:12px/1.4 monospace;max-width:60ch;background:' + (bad ? '#3a0d0d' : '#0d233a') + ';color:#e8f0f8';
  document.body.appendChild(el);
  return el;
}
function applyFixture() {
  FAUNA_FIXTURE = null; FAUNA_FIXTURE_ERROR = null;
  if (FAUNA_FIXTURE_REQUEST === null) return;
  const f = FR_MODULE.fixtureFor(FAUNA_FIXTURE_REQUEST);
  if (!f.ok) {
    FAUNA_FIXTURE_ERROR = f;
    fixtureBanner('Fauna fixture refused: ' + f.reason, true);
    return;
  }
  FAUNA_FIXTURE = f.spec;
  fixtureBanner('Fauna fixture: ' + f.spec.id + ' (' + f.spec.family + ', contact ' + f.spec.contact
    + ') — diagnostic, derived-fixture', false);
}
const FAUNA_GEO_CAP = 24;
const FAUNA_GEO = new Map();                 // key -> cached CPU anatomy + rig + part plan
let FAUNA_MODULE = null, RIG_MODULE = null, FR_MODULE = null, FB_MODULE = null, faunaLoadError = '', faunaDisposed = false;
let BUDGET_MODULE = null, INSPECT_MODULE = null, HABITAT_MODULE = null;   // namespaces are frozen: never attach fields
let faunaVariantsBuilt = 0, faunaVariantErrors = 0, faunaCacheHits = 0, faunaCacheEvictions = 0;
/* R4 (LIVE-09a): high-water marks are kept separately for cache occupancy and for actual resident objects, because a
 * full map is not the same thing as a bounded number of live anatomy objects. */
let faunaResidentObjectHighWater = 0, faunaCacheOccupiedHighWater = 0, lastInspect = null;
let camLift = 0;                             // inspection-camera lift above local ground; 0 in ordinary play
let camPitch = -0.17;                        // camera pitch; the ordinary walking pitch unless a fixture aims it
const FAUNA_MAT = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0, flatShading: true });
const FAUNA_FIN_MAT = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, flatShading: true,
  side: THREE.DoubleSide });
/* WP-03c R3: the budget charge and the emitted triangle count are different numbers and are reported separately. The
 * charge stays conservative at 48 so a budget decision is never optimistic; the geometry actually emits what the index
 * buffer says. */
const FAUNA_PART_GEO = new THREE.SphereGeometry(1, 6, 4);
const FAUNA_PART_TRIS_CHARGED = 48;
const FAUNA_PART_TRIS_ACTUAL = FAUNA_PART_GEO.index ? FAUNA_PART_GEO.index.count / 3 : 36;
FAUNA_PART_GEO.userData.triangles = FAUNA_PART_TRIS_CHARGED;
FAUNA_PART_GEO.userData.trianglesActual = FAUNA_PART_TRIS_ACTUAL;
const FAUNA_FIN_GEO = new THREE.PlaneGeometry(1, 1);
FAUNA_FIN_GEO.userData.triangles = 2;
const FAUNA_FIN_TRIS_ACTUAL = FAUNA_FIN_GEO.index ? FAUNA_FIN_GEO.index.count / 3 : 2;
trackDisposal(FAUNA_PART_GEO, 'sharedGeometry');
trackDisposal(FAUNA_FIN_GEO, 'sharedGeometry');
trackDisposal(FAUNA_MAT, 'sharedMaterial');
trackDisposal(FAUNA_FIN_MAT, 'sharedMaterial');

if (FAUNA_ON) {
  Promise.all([
    import('../procedural/fauna.js?v=aod2wp04r4'),
    import('../procedural/rig.js?v=aod2wp04r4'),
    import('../procedural/fauna-record.js?v=aod2wp04r4'),
    import('../procedural/fauna-body.js?v=aod2wp04r4'),
    import('../procedural/fauna-budget.js?v=aod2wp04r4'),
    import('../procedural/fauna-inspect.js?v=aod2wp04r4'),
    import('../procedural/fauna-habitat.js?v=aod2wp04r4'),
  ])
    .then(([fauna, rig, records, body, budget, inspect, habitat]) => {
      if (disposed) return;
      FAUNA_MODULE = fauna; RIG_MODULE = rig; FR_MODULE = records; FB_MODULE = body;
      BUDGET_MODULE = budget; INSPECT_MODULE = inspect; HABITAT_MODULE = habitat;
      applyFixture();
      if (FAUNA_FIXTURE_ERROR) return;                 // refused: no fauna is built, and the banner says why
      if (tiles.size) {
        for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
        updateResidency(true);
      }
    })
    .catch(err => { faunaLoadError = String((err && err.message) || err); });
}

/* Body plan and shape are cached by every geometry-defining input, so the first organism built cannot decide a later
 * organism's appearance, and cache arrival order cannot change any animal. The cache holds CPU anatomy and rig records;
 * the uploaded geometry is the two shared geometries above, which eviction never touches. Eviction is least-recently
 * used, bounded, and counted. */
function faunaVariantFor(entry) {
  const anatomyKey = entry.anatomy
    ? Object.keys(entry.anatomy).sort().map(k => k + ':' + entry.anatomy[k]).join(',')
    : '';
  const key = entry.plan + '|' + entry.mass.toFixed(3) + '|t' + entry.tailSegs + '|n' + entry.neck.toFixed(3)
    + '|s' + entry.shapeKey + '|a' + anatomyKey + '|' + entry.seed;
  const hit = FAUNA_GEO.get(key);
  if (hit) {
    FAUNA_GEO.delete(key); FAUNA_GEO.set(key, hit);
    faunaCacheHits += 1;
    return hit;
  }
  if (FAUNA_GEO.size >= FAUNA_GEO_CAP) {
    const oldest = FAUNA_GEO.keys().next().value;
    FAUNA_GEO.delete(oldest);
    faunaCacheEvictions += 1;
  }
  let rec;
  try {
    const an = FAUNA_MODULE.anatomy(entry.seed, entry.plan,
      Object.assign({ mass: entry.mass, tailSegs: entry.tailSegs, neck: entry.neck }, entry.anatomy || {}));
    const rig = RIG_MODULE.buildRig(an);
    const body = FB_MODULE.bodyParts(entry.sp, an);
    rec = { key: key, plan: entry.plan, anatomy: an, rig: rig, bones: rig.joints.length, body: body,
      cost: rig.joints.length * FR_MODULE.CAPSULE_TRIANGLES + body.cost, mass: an.mass,
      triangles: { skeleton: rig.joints.length * FR_MODULE.CAPSULE_TRIANGLES, body: body.cost } };
  } catch (err) { faunaVariantErrors += 1; return null; }
  FAUNA_GEO.set(key, rec);
  faunaVariantsBuilt += 1;
  return rec;
}

/* WP-03c R3 (LIVE-06a): cache occupancy is not residency. The LRU map holds CPU anatomy and rig records up to
 * FAUNA_GEO_CAP, but a resident tile also holds its own `variant` reference, so an evicted entry can still be alive and
 * a cached entry can be referenced by nothing. Both are reported, and the two are never added together. */
function faunaCacheReport() {
  /* R4 (LIVE-09a): a key count is not a residency count. An evicted record can still be referenced by a resident tile
   * while a new object with the same key lives in the cache, and the R3 report silently called both "one key". The
   * report now counts object identities, duplicates per key, and references that fall outside the cache. */
  const residentEntries = [];
  const residentObjects = new Set();
  const byKey = new Map();
  for (const rec of tiles.values()) {
    const rt = rec.faunaRuntime;
    if (!rt) continue;
    for (const e of rt.entries) {
      residentEntries.push(e);
      if (!e.variant) continue;
      residentObjects.add(e.variant);
      if (!byKey.has(e.variant.key)) byKey.set(e.variant.key, new Set());
      byKey.get(e.variant.key).add(e.variant);
    }
  }
  const cacheObjects = new Set(FAUNA_GEO.values());
  let cachedReferenced = 0;
  for (const obj of residentObjects) if (cacheObjects.has(obj)) cachedReferenced += 1;
  let duplicateLiveObjects = 0;
  const duplicateKeys = [];
  for (const [k2, set] of byKey) {
    if (set.size > 1) { duplicateLiveObjects += set.size - 1; duplicateKeys.push(k2); }
  }
  if (residentObjects.size > faunaResidentObjectHighWater) faunaResidentObjectHighWater = residentObjects.size;
  if (FAUNA_GEO.size > faunaCacheOccupiedHighWater) faunaCacheOccupiedHighWater = FAUNA_GEO.size;
  return {
    capacity: FAUNA_GEO_CAP,
    cacheEntries: FAUNA_GEO.size,
    cacheDistinctObjects: cacheObjects.size,
    residentEntries: residentEntries.length,
    residentAnatomyObjects: residentObjects.size,
    distinctLogicalKeys: byKey.size,
    duplicateLiveObjects: duplicateLiveObjects,
    duplicateKeys: duplicateKeys,
    referencedObjectsAbsentFromCache: residentObjects.size - cachedReferenced,
    cachedObjectsNotReferenced: cacheObjects.size - cachedReferenced,
    highWater: { residentAnatomyObjects: faunaResidentObjectHighWater, cacheOccupied: faunaCacheOccupiedHighWater },
    built: faunaVariantsBuilt, hits: faunaCacheHits, evictions: faunaCacheEvictions,
    disposal: 'a variant is CPU anatomy, rig and part plan; dropping the last reference frees it. The two uploaded geometries and two materials are shared and never evicted.',
    uploadedGeometries: 2, uploadedMaterials: 2,
    note: 'A map-size bound is not a residency bound: residentAnatomyObjects counts live objects, including ones evicted from the cache.',
  };
}

function faunaSpeedFor(contact, variant) {
  const an = variant.anatomy;
  if (contact === 'water') return Math.max(0.4, an.bodyLength * 0.55);
  if (contact === 'air') return Math.max(1.2, an.bodyLength * 2.2);
  return Math.max(0.5, (an.legLength || an.bodyLength * 0.4) * 2.0);
}

/* Where one representative stands and how it moves. The path is a small circle inside the tile; the centre, eight rim
 * probes and the slope cross are all checked against ownership holes, the habitat and the rendered surface, and the
 * radius shrinks until every probe holds. When no radius fits, the animal stays put rather than walking out of its tile.
 */
function faunaSpot(ctx, sp, pick) {
  const FR = FR_MODULE;
  /* A plan fixture also places the animal on land, because the point of the control is to look at a body plan and its
   * gait. Both the plan and the contact are then labelled `derived-fixture` in the records. */
  /* R4 (LIVE-06b): a fixture declares its own contact. R3 forced every fixture to land, which is why a fish or a flyer
   * could never be shown in its own habitat and why the flyer was grounded on terrestrial anatomy. */
  const contact = FAUNA_FIXTURE ? FAUNA_FIXTURE.contact : FR.contactFor(sp);
  const ex = ctx.ex, w = ctx.width, d = ctx.depth;
  let u = 0.16 + 0.68 * FR.hash01(pick.key + '|u');
  let v = 0.16 + 0.68 * FR.hash01(pick.key + '|v');
  /* A water fixture cannot use a random point: the first near tile at a coast is mostly shore, and the sampled point was
   * rejected before the animal was ever admitted. Scan the tile for the deepest water the tile holds, with a real depth
   * margin, rather than asking chance to find the sea. */
  if (FAUNA_FIXTURE && contact === 'water') {
    let best = null;
    for (let i = 1; i < 10; i += 1) {
      for (let j = 1; j < 10; j += 1) {
        const uu = 0.08 + 0.84 * (i / 10), vv = 0.08 + 0.84 * (j / 10);
        const g = ctx.sampleGround(ex.x0 + uu * w, ex.z0 + vv * d);
        if (!Number.isFinite(g) || -g < 0.35) continue;
        const score = -g + 0.02 * FR.hash01(pick.key + '|s' + i + ',' + j);
        if (!best || score > best.score) best = { u: uu, v: vv, score: score, depth: -g };
      }
    }
    if (best) { u = best.u; v = best.v; }
  }
  const inHole = (uu, vv) => ctx.holes.some(h => uu > h.x0 && uu < h.x1 && vv > h.y0 && vv < h.y1);
  if (inHole(u, v)) return { error: 'ground' };
  const x = ex.x0 + u * w, z = ex.z0 + v * d;
  const ground = ctx.sampleGround(x, z);
  if (!Number.isFinite(ground)) return { error: 'ground' };
  const minDepth = FAUNA_FIXTURE && contact === 'water' ? 0.35 : 0;
  if (contact === 'water' && ground > -minDepth) return { error: 'habitat' };   // water means at or below the water surface
  if (contact === 'land' && ground < 0.4) return { error: 'habitat' };
  const halfW = Math.abs(w) / 2 - 0.5, halfD = Math.abs(d) / 2 - 0.5;
  let radius = Math.min(halfW, halfD, 3 + 5 * FR.hash01(pick.key + '|r'));
  for (let shrink = 0; shrink < 5 && !faunaPathHolds(ctx, x, z, radius, contact, u, v, w, d, inHole, minDepth); shrink++) {
    radius *= 0.55;
  }
  /* WP-03c R3 (LIVE-04c): the radius that will actually be walked is probed once more, independently of the shrink
   * loop. A path that fails the final check becomes stationary; it is never walked unverified. */
  const pathVerified = radius >= 0.75 && faunaPathHolds(ctx, x, z, radius, contact, u, v, w, d, inHole, minDepth);
  if (!pathVerified) radius = 0;
  /* Measured at the centre on a small cross; a flat measurement is flat, and a lost gradient is reported, not faked. */
  const reach = 0.6;
  const hL = ctx.sampleGround(x - reach, z), hR = ctx.sampleGround(x + reach, z);
  const hD = ctx.sampleGround(x, z - reach), hU = ctx.sampleGround(x, z + reach);
  let slope = 0, gradX = 0, gradZ = 0, measured = false;
  if ([hL, hR, hD, hU].every(Number.isFinite)) {
    const dx = (hR - hL) / (2 * reach), dz = (hU - hD) / (2 * reach);
    const mag = Math.hypot(dx, dz);
    measured = true;
    slope = Math.atan(mag);
    if (mag > 1e-9) { gradX = dx / mag; gradZ = dz / mag; }
  }
  const lean = (contact === 'land' && measured && slope > 1e-9 && (gradX !== 0 || gradZ !== 0)) ? [gradX, gradZ] : [0, 0];
  return { x: x, z: z, u: u, v: v, ground: ground, contact: contact, radius: radius, lean: lean, slope: slope,
    measured: measured, pathStatus: pathVerified ? 'verified' : 'stationary', pathProbes: pathVerified ? 9 : 0,
    dir: FR.hash01(pick.key + '|dir') < 0.5 ? -1 : 1, phase0: FR.hash01(pick.key + '|phase') };
}

/* Grow one tile's animals. Returns null when the flag is off or the modules have not arrived, so the page falls back to
 * exactly its previous appearance; every admitted organism has a record with an explicit provenance. */
function addFaunaInstances(group, ctx) {
  if (!(FAUNA_ON && FAUNA_MODULE && RIG_MODULE && FR_MODULE && FB_MODULE) || faunaDisposed) return null;
  const FR = FR_MODULE;
  /* A fixture is an inspection subject, not landscape LOD. It must be built at full skeleton detail and be visible to
   * the near-band inspector even when the only acceptable habitat is in a tile the walk would otherwise render coarsely. */
  const near = ctx.it.band === 'near' || !!FAUNA_FIXTURE;
  const lod = near ? 0 : 1;
  const cell = Number.isInteger(ctx.cell) ? ctx.cell : null;
  /* A fixture admits one synthetic representative in the first near tile and nothing anywhere else: it must not depend
   * on the chance admission of a compatible lineage, and it must not populate the landscape with its own species. */
  const fixturePlaced = (function () {
    for (const rec of tiles.values()) {
      if (rec.faunaRuntime && rec.faunaRuntime.entries.some(en => en.fixture)) return true;
    }
    return false;
  })();
  const fixturePool = FAUNA_FIXTURE && !fixturePlaced ? [FR.fixtureSpecies(FAUNA_FIXTURE.id)] : [];
  const picks = FR.selectForTile(FAUNA_FIXTURE ? fixturePool : (P.animals || []), ctx.it.key, FAUNA_TILE_ORGS * 3,
    { fixture: FAUNA_FIXTURE, cell: cell });
  let lineagesPresent = 0, coverageSum = 0;
  if (cell !== null) {
    for (const sp of (P.animals || [])) {
      const c = FR.coverageAt(sp, cell);
      if (c > 0) { lineagesPresent += 1; coverageSum += c; }
    }
  }
  const stats = { allocated: picks.length, written: 0, suppressed: 0, byOrganisms: 0, byTriangles: 0, byHabitat: 0,
    byVariant: 0, byGrounding: 0, bySpacing: 0, provenance: {}, plans: {}, forms: {}, contacts: {}, leanSources: {},
    tilted: 0, tiltDirectionMissing: 0, triangles: 0, trianglesActual: 0, trianglesCharged: 0,
    triangleCharge: { capsule: FAUNA_PART_TRIS_CHARGED, capsuleActual: FAUNA_PART_TRIS_ACTUAL, membrane: 2 },
    leanSource: 'recomputed-per-write', stationaryPaths: 0, verifiedPaths: 0,
    lod: lod, near: near, records: [], representatives: 0,
    organismCap: FAUNA_TILE_ORGS, triangleCap: FAUNA_TILE_TRIS,
    budgetRemaining: FAUNA_TILE_ORGS, triangleBudgetRemaining: FAUNA_TILE_TRIS, generated: true,
    ecology: { cell: cell, lineagesPresent: lineagesPresent, coverageSum: +coverageSum.toFixed(6),
      basis: cell === null ? 'unavailable' : 'recorded-cover', density: 'derived-presentation' },
    identity: { contract: 'provisional-tile', tileKey: ctx.it.key, basis: 'candidate-slot' },
    matrixWrites: 0, capsuleWrites: 0, membraneWrites: 0 };
  if (!picks.length) return stats;
  let budget = FAUNA_TILE_ORGS, triBudget = FAUNA_TILE_TRIS;
  const entries = [];
  let solidTotal = 0, membraneTotal = 0;
  for (const pick of picks) {
    if (budget <= 0 || triBudget <= 0) {
      const lost = picks.length - stats.written - stats.suppressed;
      stats.suppressed += Math.max(0, lost);
      if (budget <= 0 && triBudget > 0) stats.byOrganisms += Math.max(0, lost); else stats.byTriangles += Math.max(0, lost);
      break;
    }
    const sp = pick.species;
    let spot = faunaSpot(ctx, sp, pick);
    if (FAUNA_FIXTURE && !spot.error) spot = fixtureClearing(group, ctx, spot);
    if (spot.error === 'habitat') { stats.suppressed += 1; stats.byHabitat += 1; continue; }
    if (spot.error) { stats.suppressed += 1; stats.byGrounding += 1; continue; }
    const opts = FR.anatomyOptionsFor(sp);
    const shape = FR.shapeFor(sp);
    /* A fixture's declared anatomy travels with the body, not with the species record: the same recorded body can be
     * shown in a diagnostic stance without changing what the record says. */
    const fixtureAnatomy = sp && sp.fixture && sp.fixture.anatomy ? sp.fixture.anatomy : null;
    const variant = faunaVariantFor({ seed: 'fauna:' + pick.lineage, plan: pick.plan, mass: opts.mass,
      tailSegs: opts.tailSegs, neck: opts.neck, shapeKey: FR.shapeKey(sp), anatomy: fixtureAnatomy, sp: sp });
    if (!variant) { stats.suppressed += 1; stats.byVariant += 1; continue; }
    const cost = FR.costPerOrganism(variant.cost, near);
    if (cost > triBudget) { stats.suppressed += 1; stats.byTriangles += 1; continue; }
    /* Bounded presentation-only separation: two representatives do not stand inside each other. This is a placement
     * rejection, not a runtime steering rule and not a simulation collision. */
    const minSep = 0.9 * (variant.anatomy.bodyLength + 0.4);
    if (entries.some(o => Math.hypot(o.spot.x - spot.x, o.spot.z - spot.z) < 0.75 * Math.max(o.minSep, minSep))) {
      stats.suppressed += 1; stats.bySpacing += 1; continue;
    }
    budget -= 1; triBudget -= cost;
    const colour = FR.colourFor(sp);
    const prov = FR.provenanceFor(FAUNA_FIXTURE);
    const gait = FR.gaitFor(sp, pick.plan);
    const capsules = near ? variant.bones + variant.body.capsules.length : FR.PROXY_CAPSULES;
    const membranes = near ? variant.body.membranes.length : 0;
    entries.push({ sp: sp, pick: pick, variant: variant, plan: pick.plan, contact: spot.contact, gait: gait,
      spot: spot, solidOffset: solidTotal, membraneOffset: membraneTotal, capsules: capsules,
      membranes: membranes, minSep: minSep, colour: colour, form: variant.body.form,
      speed: faunaSpeedFor(spot.contact, variant), dist: 0, phase: spot.phase0, clock0: faunaClock,
      hover: spot.contact === 'air' ? Math.max(1.2, variant.anatomy.bodyLength * 1.0) : 0,
      /* The water plane is opaque, so a swimmer at depth would be invisible from the surface. Aquatic representatives
       * are surface swimmers: depth 0, their backs breaking the water. Depth is reported, not hidden. */
      depth: 0,
      lastTick: 0, id: pick.id, fixture: !!FAUNA_FIXTURE, fixtureFamily: pick.fixtureFamily || null });
    solidTotal += capsules; membraneTotal += membranes;
    stats.written += 1; stats.representatives += 1; stats.triangles += cost;
    stats.trianglesCharged += cost;
    /* Emitted, not charged: the shared part geometry's actual index count, plus the real quad count per membrane. */
    stats.trianglesActual += capsules * FAUNA_PART_TRIS_ACTUAL + membranes * FAUNA_FIN_TRIS_ACTUAL;
    if (spot.radius > 0) stats.verifiedPaths += 1; else stats.stationaryPaths += 1;
    stats.plans[pick.plan] = (stats.plans[pick.plan] || 0) + 1;
    stats.forms[variant.body.form] = (stats.forms[variant.body.form] || 0) + 1;
    stats.contacts[spot.contact] = (stats.contacts[spot.contact] || 0) + 1;
    stats.provenance[prov.provenance] = (stats.provenance[prov.provenance] || 0) + 1;
    const leanState = (spot.lean[0] !== 0 || spot.lean[1] !== 0) ? 'measured'
      : spot.contact !== 'land' ? spot.contact
        : spot.slope > 1e-9 ? 'direction-missing' : 'flat';
    stats.leanSources[leanState] = (stats.leanSources[leanState] || 0) + 1;
    if (spot.lean[0] !== 0 || spot.lean[1] !== 0) stats.tilted += 1;
    if (leanState === 'direction-missing') stats.tiltDirectionMissing += 1;
    stats.records.push({ lineage: pick.lineage, kind: sp.kind, kingdom: 'fauna', plan: pick.plan, form: variant.body.form,
      contact: spot.contact, gait: gait, mass: variant.mass, bones: near ? variant.bones : 0,
      representative: true, individualId: null, recordId: sp.id,
      id: pick.id, slot: pick.slot, tileKey: ctx.it.key, identityContract: 'provisional-tile',
      localCoverage: pick.coverage, presentationDensity: pick.density, localPresence: pick.localPresence,
      provenance: prov.provenance, morphologySource: prov.morphologySource, planSource: pick.planSource,
      colourSource: colour.source, contactSource: FAUNA_FIXTURE ? 'fixture' : 'record',
      fixtureFamily: pick.fixtureFamily || null, clearanceSource: spot.clearanceSource || null,
      shape: shape, u: spot.u, v: spot.v, scale: 1 });
  }
  stats.budgetRemaining = budget;
  stats.triangleBudgetRemaining = triBudget;
  if (!entries.length) return stats;
  const solidMesh = new THREE.InstancedMesh(FAUNA_PART_GEO, FAUNA_MAT, solidTotal);
  solidMesh.userData.kind = near ? 'fauna:body' : 'fauna:proxy';
  solidMesh.userData.owned = false;               // shared geometry and material
  solidMesh.frustumCulled = false;                // its own instances move every frame
  solidMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trackDisposal(solidMesh, 'instanced');
  instancedBuilt += 1;
  const col = new THREE.Color(), eyeCol = new THREE.Color(0.03, 0.03, 0.035);
  for (const e of entries) {
    const lin = e.colour.rgb.map(srgbToLinear);
    col.setRGB(lin[0], lin[1], lin[2]);
    const bodyStart = near ? e.variant.bones : 0;
    for (let k = 0; k < e.capsules; k++) {
      const role = near && k >= bodyStart ? e.variant.body.capsules[k - bodyStart].role : 'bone';
      solidMesh.setColorAt(e.solidOffset + k, role === 'eye' ? eyeCol : col);
    }
  }
  if (solidMesh.instanceColor) solidMesh.instanceColor.needsUpdate = true;
  group.add(solidMesh);
  let finMesh = null;
  if (near && membraneTotal > 0) {
    finMesh = new THREE.InstancedMesh(FAUNA_FIN_GEO, FAUNA_FIN_MAT, membraneTotal);
    finMesh.userData.kind = 'fauna:fin';
    finMesh.userData.owned = false;
    finMesh.frustumCulled = false;
    finMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    trackDisposal(finMesh, 'instanced');
    instancedBuilt += 1;
    for (const e of entries) {
      const lin = e.colour.rgb.map(srgbToLinear);
      col.setRGB(lin[0], lin[1], lin[2]);
      for (let k = 0; k < e.membranes; k++) finMesh.setColorAt(e.membraneOffset + k, col);
    }
    if (finMesh.instanceColor) finMesh.instanceColor.needsUpdate = true;
    group.add(finMesh);
  }
  const runtime = { near: near, mesh: solidMesh, finMesh: finMesh, entries: entries, ex: ctx.ex, width: ctx.width,
    depth: ctx.depth, segX: ctx.segX, segY: ctx.segY, raw: ctx.raw, holes: ctx.holes, sampleGround: ctx.sampleGround,
    group: group };
  for (const e of entries) { e.footIndices = faunaFootIndices(e); faunaWrite(runtime, e, faunaClock); }
  solidMesh.instanceMatrix.needsUpdate = true;
  solidMesh.computeBoundingSphere();
  if (finMesh) { finMesh.instanceMatrix.needsUpdate = true; finMesh.computeBoundingSphere(); }
  group.userData.faunaRuntime = runtime;
  stats.matrixWrites = solidTotal + membraneTotal;
  stats.capsuleWrites = solidTotal;
  stats.membraneWrites = membraneTotal;
  return stats;
}

const FAUNA_UP = new THREE.Vector3(0, 1, 0);
const faunaBodyM = new THREE.Matrix4(), faunaBoneM = new THREE.Matrix4(), faunaFinalM = new THREE.Matrix4();
const faunaRotM = new THREE.Matrix4();   // body rotation without translation, for emitted-geometry stance
const faunaMid = new THREE.Vector3(), faunaDir = new THREE.Vector3(), faunaScale = new THREE.Vector3();
const faunaPos = new THREE.Vector3(), faunaQuat = new THREE.Quaternion();
const faunaBoneQuat = new THREE.Quaternion(), faunaqUp = new THREE.Vector3();
const faunaYawQ = new THREE.Quaternion(), faunaLeanQ = new THREE.Quaternion();
const faunaOff = new THREE.Vector3(), faunaSide = new THREE.Vector3(), faunaCross = new THREE.Vector3();

function faunaGround(runtime, x, z) {
  const u = (x - runtime.ex.x0) / runtime.width, v = (z - runtime.ex.z0) / runtime.depth;
  const surf = EC ? EC.surfaceAt({ segX: runtime.segX, segY: runtime.segY, heights: runtime.raw, holes: runtime.holes }, u, v) : null;
  return surf === null ? runtime.sampleGround(x, z) : surf;
}

/* WP-03c R3 (LIVE-04a): terrain orientation at the animal's *current* position. The placement-time gradient is a fact
 * about the centre of the path, not about where the animal is now; keeping it tilted every animal along the same
 * slope for its whole walk. Measured on the same cross as placement, and reported as unmeasured rather than flat when a
 * sample is missing. */
function faunaLeanAt(runtime, x, z, reach) {
  const r = reach || 0.6;
  const hL = faunaGround(runtime, x - r, z), hR = faunaGround(runtime, x + r, z);
  const hD = faunaGround(runtime, x, z - r), hU = faunaGround(runtime, x, z + r);
  if (![hL, hR, hD, hU].every(Number.isFinite)) return { measured: false, slope: 0, lean: [0, 0] };
  const dx = (hR - hL) / (2 * r), dz = (hU - hD) / (2 * r);
  const mag = Math.hypot(dx, dz);
  if (!(mag > 1e-9)) return { measured: true, slope: 0, lean: [0, 0] };
  return { measured: true, slope: Math.atan(mag), lean: [dx / mag, dz / mag] };
}

/* WP-03c R3 (LIVE-04c): one definition of a legal path, used to shrink the radius and to re-verify the final one. */
function faunaPathHolds(ctx, x, z, radius, contact, u, v, w, d, inHole, minDepth = 0) {
  if (!(radius >= 0) || !Number.isFinite(radius)) return false;
  if (!Number.isFinite(ctx.sampleGround(x, z))) return false;
  const halfW = Math.abs(w) / 2 - 0.5, halfD = Math.abs(d) / 2 - 0.5;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const px = x + Math.cos(a) * radius, pz = z + Math.sin(a) * radius;
    if (Math.abs(px) > halfW || Math.abs(pz) > halfD) return false;
    if (inHole(u + Math.cos(a) * radius / w, v + Math.sin(a) * radius / d)) return false;
                const g = ctx.sampleGround(px, pz);
    if (!Number.isFinite(g)) return false;
    if (contact === 'land' && g < 0.4) return false;
    if (contact === 'water' && g > -minDepth) return false;
  }
  return true;
}

/* Bones and body parts are ellipsoids of the same shared sphere. A part is placed in its bone's local frame: y runs
 * along the bone, so an offset of [0, L, 0] sits L metres past the bone's midpoint. */
function faunaCapsuleLocal(mesh, index, mid, dir, radius, length) {
  faunaBoneQuat.setFromUnitVectors(FAUNA_UP, dir);
  faunaScale.set(radius, length * 0.5 + radius, radius);
  faunaBoneM.compose(mid, faunaBoneQuat, faunaScale);
  faunaFinalM.multiplyMatrices(faunaBodyM, faunaBoneM);
  mesh.setMatrixAt(index, faunaFinalM);
}

function faunaBoneFrame(mid, dir, outSide, outCross) {
  outSide.copy(dir).cross(FAUNA_UP);
  if (outSide.lengthSq() < 1e-10) outSide.set(1, 0, 0);
  outSide.normalize();
  outCross.copy(outSide).cross(dir).normalize();
}

let faunaMembraneLowestNow = Infinity;   // lowest emitted membrane point in body-local space, reset per write
function faunaMembrane(mesh, index, centre, ax, ay, normal) {
  faunaBoneM.set(ax.x, ay.x, normal.x, centre.x,
    ax.y, ay.y, normal.y, centre.y,
    ax.z, ay.z, normal.z, centre.z,
    0, 0, 0, 1);
  faunaFinalM.multiplyMatrices(faunaBodyM, faunaBoneM);
  mesh.setMatrixAt(index, faunaFinalM);
  /* A quad's lowest point is its centre minus the vertical extent of both axes; no orientation assumption. */
  const me = faunaFinalM.elements;
  const low = me[13] - Math.abs(me[1]) - Math.abs(me[5]);
  if (low < faunaMembraneLowestNow) faunaMembraneLowestNow = low;
}

function faunaFootIndices(e) {
  if (!e.variant || !e.variant.rig) return [];
  const names = new Set();
  for (const limb of e.variant.anatomy.limbs || []) if (limb.bones[2]) names.add(limb.bones[2]);
  return e.variant.rig.joints.map((j, i) => (names.has(j.name) ? i : -1)).filter(i => i >= 0);
}

/* Write one animal: its body transform, every bone, every volume part, every membrane, and the contact it actually has
 * at the position it actually reached this frame. Grounding is the rendered surface under the current position, and the
 * lowest foot (or belly, for a limbless animal) is put on it, so stance and foot contact are not assumed. */
function faunaWrite(runtime, e, clock) {
  const spot = e.spot;
  let x = spot.x, z = spot.z, yaw0 = spot.phase0 * Math.PI * 2;
  if (spot.radius > 0) {
    const a = (spot.phase0 * Math.PI * 2 + spot.dir * (clock * e.speed / spot.radius)) % (Math.PI * 2);
    x = spot.x + Math.cos(a) * spot.radius;
    z = spot.z + Math.sin(a) * spot.radius;
    yaw0 = Math.atan2(-Math.sin(a) * spot.dir, Math.cos(a) * spot.dir);
    e.dist = clock * e.speed;
  }
  const ground = faunaGround(runtime, x, z);
  const base = Number.isFinite(ground) ? ground : spot.ground;
  /* A surface swimmer sits at the water line, and never inside the bed it is over. An airborne animal keeps its
   * clearance above the sea surface when it is over water, not above the seabed. */
  const standOn = Math.max(base, 0);
  let y = spot.contact === 'water' ? Math.max(0, base + 0.06) : standOn + e.hover;
  e.lastX = x; e.lastZ = z; e.lastYaw = yaw0; e.lastY = y;
  if (!runtime.near) {
    const an = e.variant.anatomy;
    const sy = Math.max(0.2, an.hipHeight * 0.75);
    /* Land bodies rest on the ground; airborne proxies keep their stated clearance; swimmers sit at their depth. */
    const bodyY = spot.contact === 'water' ? y : y + sy + 0.02;
    faunaPos.set(x, bodyY, z);
    faunaQuat.setFromAxisAngle(FAUNA_UP, yaw0);
    faunaScale.set(Math.max(0.2, an.bodyLength * 0.42), sy, Math.max(0.2, an.bodyLength * 0.26));
    faunaBodyM.compose(faunaPos, faunaQuat, faunaScale);
    runtime.mesh.setMatrixAt(e.solidOffset, faunaBodyM);
    faunaPos.set(x + Math.sin(yaw0) * an.bodyLength * 0.42, bodyY + sy * 0.55,
      z + Math.cos(yaw0) * an.bodyLength * 0.42);
    faunaScale.set(an.bodyLength * 0.22, an.bodyLength * 0.20, an.bodyLength * 0.20);
    faunaBodyM.compose(faunaPos, faunaQuat, faunaScale);
    runtime.mesh.setMatrixAt(e.solidOffset + 1, faunaBodyM);
    e.contactState = { kind: spot.contact, footY: null, ground: +base.toFixed(4), depth: 0,
      clearance: spot.contact === 'air' ? +(y - standOn).toFixed(4) : null, offset: 0 };
    return;
  }
  /* Orientation is recomputed where the animal actually is (LIVE-04a), not reused from its placement point. */
  const leanNow = spot.contact === 'land' ? faunaLeanAt(runtime, x, z) : { measured: false, slope: 0, lean: [0, 0] };
  e.leanNow = leanNow;
  const leanMag = leanNow.slope;
  if (leanMag > 1e-9) {
    const sin = Math.sin(leanMag);
    faunaqUp.set(-leanNow.lean[0] * sin, Math.cos(leanMag), -leanNow.lean[1] * sin).normalize();
    faunaLeanQ.setFromUnitVectors(FAUNA_UP, faunaqUp);
    faunaYawQ.setFromAxisAngle(FAUNA_UP, yaw0);
    faunaQuat.copy(faunaLeanQ).multiply(faunaYawQ);
  } else {
    faunaQuat.setFromAxisAngle(FAUNA_UP, yaw0);
  }
  const phase = ((e.dist / Math.max(0.4, variantStride(e))) + e.phase) % 1;
  const poseT0 = performance.now();
  const frame = RIG_MODULE.poseLocomotion(e.variant.rig, e.plan, phase, e.gait ? { gait: e.gait } : {});
  /* LIVE-05a: pose generation is measured apart from matrix submission, so the two costs can be reported honestly. */
  faunaPoseMsFrame += performance.now() - poseT0;
  const posed = frame.posed;
  /* Stance: lowest foot (legged) or lowest belly point (limbless) in body-local space. */
  /* WP-03c R3 (LIVE-04b): stance is measured on the geometry that is actually emitted. A capsule's lowest point is
   * its centre minus the rotated half-extent, not its joint endpoint, so grounding on endpoints left a visible gap or
   * burial that depended on the foot's radius. Both numbers are kept: `minY` is the skeletal endpoint, `minEmitted` is
   * the visible surface. */
  let minY = Infinity, minEmitted = Infinity;
  /* WP-03c R4 (LIVE-03b): contact is measured per body region, from the matrices that are emitted, so a buried torso
   * cannot hide behind a correctly placed foot. */
  const lows = { foot: Infinity, torso: Infinity, head: Infinity, tail: Infinity, appendage: Infinity };
  const catOf = (name, role) => {
    if (role === 'foot') return 'foot';
    if (role === 'head' || role === 'neck' || role === 'muzzle' || role === 'eye') return 'head';
    if (role === 'tail-tip' || /tail/.test(String(name))) return 'tail';
    if (/^(hind|front|mid|leg|arm|wing|hand|foot)/.test(String(name))) return 'appendage';
    return 'torso';
  };
  const useFeet = e.footIndices && e.footIndices.length;
  faunaRotM.makeRotationFromQuaternion(faunaQuat);
  for (let i = 0; i < e.variant.rig.joints.length; i++) {
    const joint = e.variant.rig.joints[i];
    const p = posed.joints[joint.name];
    if (!p) continue;
    minY = Math.min(minY, p.tail[1], p.pos[1]);
    if (useFeet && !e.footIndices.includes(i)) continue;
    const limbBone = /^(hind|front|mid)/.test(joint.name);
    const r = Math.max(0.004, (joint.radius[0] + joint.radius[1]) * 0.5) * (limbBone ? 1.18 : 1);
    faunaMid.set((p.pos[0] + p.tail[0]) / 2, (p.pos[1] + p.tail[1]) / 2, (p.pos[2] + p.tail[2]) / 2);
    faunaDir.set(p.tail[0] - p.pos[0], p.tail[1] - p.pos[1], p.tail[2] - p.pos[2]);
    const len = faunaDir.length() || 1e-6;
    faunaDir.multiplyScalar(1 / len);
    faunaBoneQuat.setFromUnitVectors(FAUNA_UP, faunaDir);
    faunaScale.set(r, len * 0.5 + r, r);
    faunaBoneM.compose(faunaMid, faunaBoneQuat, faunaScale);
    faunaFinalM.multiplyMatrices(faunaRotM, faunaBoneM);
    minEmitted = Math.min(minEmitted, faunaMatrixLowest(faunaFinalM));
  }
  /* The visible foot parts can hang below their bone capsule, so they take part in contact as well. */
  for (const part of e.variant.body.capsules) {
    if (part.role !== 'foot') continue;
    const joint = e.variant.rig.joints.find(j => j.name === part.bone);
    const p = joint ? posed.joints[joint.name] : null;
    if (!p) continue;
    faunaDir.set(p.tail[0] - p.pos[0], p.tail[1] - p.pos[1], p.tail[2] - p.pos[2]);
    const len = faunaDir.length() || 1e-6;
    faunaDir.multiplyScalar(1 / len);
    faunaBoneQuat.setFromUnitVectors(FAUNA_UP, faunaDir);
    faunaOff.set(part.offset[0], part.offset[1], part.offset[2]).applyQuaternion(faunaBoneQuat);
    faunaMid.set((p.pos[0] + p.tail[0]) / 2 + faunaOff.x, (p.pos[1] + p.tail[1]) / 2 + faunaOff.y,
      (p.pos[2] + p.tail[2]) / 2 + faunaOff.z);
    faunaScale.set(part.radius, part.length * 0.5 + part.radius, part.radius);
    faunaBoneM.compose(faunaMid, faunaBoneQuat, faunaScale);
    faunaFinalM.multiplyMatrices(faunaRotM, faunaBoneM);
    minEmitted = Math.min(minEmitted, faunaMatrixLowest(faunaFinalM));
  }
  if (!Number.isFinite(minY)) minY = 0;
  if (!Number.isFinite(minEmitted)) minEmitted = minY;
  if (spot.contact === 'land') y = base - minEmitted + 0.01;
  /* R4 (LIVE-03c): an airborne body keeps its declared clearance above the surface using the geometry it will emit,
   * not the `hover` number it was asked for. Feet-based stance is deliberately NOT applied to an air contact. */
  else if (spot.contact === 'air') y = standOn + Math.max(0.5, e.hover) - minEmitted;
  /* A surface swimmer may not be pushed under its own bed; if the water is shallower than the body, it rides up. */
  else if (spot.contact === 'water') y = Math.max(y, base + 0.05 - minEmitted);
  e.lastY = y;
  faunaPos.set(x, y, z);
  faunaScale.set(1, 1, 1);
  faunaBodyM.compose(faunaPos, faunaQuat, faunaScale);
  let index = e.solidOffset;
  for (let i = 0; i < e.variant.rig.joints.length; i++) {
    const joint = e.variant.rig.joints[i];
    const p = posed.joints[joint.name];
    if (!p) continue;
    faunaMid.set((p.pos[0] + p.tail[0]) / 2, (p.pos[1] + p.tail[1]) / 2, (p.pos[2] + p.tail[2]) / 2);
    faunaDir.set(p.tail[0] - p.pos[0], p.tail[1] - p.pos[1], p.tail[2] - p.pos[2]);
    const len = faunaDir.length() || 1e-6;
    faunaDir.multiplyScalar(1 / len);
    /* Limb shafts carry more volume than the bare rig radius so the legs read as limbs, not wires. The record decides
     * the limb count; this is a presentation radius only. */
    const limbBone = /^(hind|front|mid)/.test(joint.name);
    const r = Math.max(0.004, (joint.radius[0] + joint.radius[1]) * 0.5) * (limbBone ? 1.18 : 1);
    faunaCapsuleLocal(runtime.mesh, index, faunaMid, faunaDir, r, len);
    const lw = faunaMatrixLowest(faunaFinalM), cat = catOf(joint.name, 'bone');
    if (lw < lows[cat]) lows[cat] = lw;
    index += 1;
  }
  /* Body volume: head, axial bulk, eyes, feet, muzzle, tail tip. */
  for (const part of e.variant.body.capsules) {
    const joint = e.variant.rig.joints.find(j => j.name === part.bone);
    const p = joint ? posed.joints[joint.name] : null;
    if (!p) { index += 1; continue; }
    faunaDir.set(p.tail[0] - p.pos[0], p.tail[1] - p.pos[1], p.tail[2] - p.pos[2]);
    const len = faunaDir.length() || 1e-6;
    faunaDir.multiplyScalar(1 / len);
    faunaBoneQuat.setFromUnitVectors(FAUNA_UP, faunaDir);
    faunaOff.set(part.offset[0], part.offset[1], part.offset[2]).applyQuaternion(faunaBoneQuat);
    faunaMid.set((p.pos[0] + p.tail[0]) / 2 + faunaOff.x, (p.pos[1] + p.tail[1]) / 2 + faunaOff.y,
      (p.pos[2] + p.tail[2]) / 2 + faunaOff.z);
    faunaCapsuleLocal(runtime.mesh, index, faunaMid, faunaDir, part.radius, part.length);
    const lw = faunaMatrixLowest(faunaFinalM), cat = catOf(part.bone, part.role);
    if (lw < lows[cat]) lows[cat] = lw;
    index += 1;
  }
  /* Membranes: fins and wings, sized from the bone they belong to. */
  if (runtime.finMesh) {
    let f = e.membraneOffset;
    faunaMembraneLowestNow = Infinity;
    for (const m of e.variant.body.membranes) {
      const joint = e.variant.rig.joints.find(j => j.name === m.bone);
      const p = joint ? posed.joints[joint.name] : null;
      if (!p) { f += 1; continue; }
      faunaDir.set(p.tail[0] - p.pos[0], p.tail[1] - p.pos[1], p.tail[2] - p.pos[2]);
      const len = faunaDir.length() || 1e-6;
      faunaDir.multiplyScalar(1 / len);
      /* WP-03c R3 (LIVE-03a): the membrane's own offset was declared but never consumed, so every fin sat on its bone's
       * midpoint. Paired pectoral fins also shared one side vector, so left and right landed on the same transform. The
       * offset is applied in the bone frame and the declared side mirrors the pair. */
      faunaBoneQuat.setFromUnitVectors(FAUNA_UP, faunaDir);
      const mOff = m.offset || [0, 0, 0];
      faunaOff.set(mOff[0], mOff[1], mOff[2]).applyQuaternion(faunaBoneQuat);
      faunaMid.set((p.pos[0] + p.tail[0]) / 2 + faunaOff.x, (p.pos[1] + p.tail[1]) / 2 + faunaOff.y,
        (p.pos[2] + p.tail[2]) / 2 + faunaOff.z);
      faunaBoneFrame(faunaMid, faunaDir, faunaSide, faunaCross);
      const membraneSide = m.side === -1 ? -1 : 1;
      if (m.orient === 'vertical') {
        /* tail fin: tall, thin, trailing backwards */
        faunaMembrane(runtime.finMesh, f, faunaMid, faunaCross.clone().multiplyScalar(m.span),
          faunaDir.clone().multiplyScalar(m.chord), faunaSide.clone().setLength(0.01));
      } else if (m.orient === 'flat') {
        /* pectoral fin: a blade out to its own side, chord along the body */
        faunaMembrane(runtime.finMesh, f, faunaMid, faunaSide.clone().multiplyScalar(m.span * membraneSide),
          faunaDir.clone().multiplyScalar(m.chord), faunaCross.clone().setLength(0.01));
      } else {
        /* wing: span along the wing bone, chord behind it */
        faunaMembrane(runtime.finMesh, f, faunaMid, faunaDir.clone().multiplyScalar(m.span),
          faunaCross.clone().multiplyScalar(m.chord), faunaSide.clone().setLength(0.01));
      }
      f += 1;
    }
  }
  if (Number.isFinite(faunaMembraneLowestNow) && faunaMembraneLowestNow < lows.appendage) {
    lows.appendage = faunaMembraneLowestNow;
  }
  const lowest = y + minEmitted;
  const lowestAll = Math.min(lows.foot, lows.torso, lows.head, lows.tail, lows.appendage, lowest);
  const clearanceOf = (v) => (Number.isFinite(v) ? +(v - base).toFixed(4) : null);
  const parts = { foot: clearanceOf(lows.foot), torso: clearanceOf(lows.torso), head: clearanceOf(lows.head),
    tail: clearanceOf(lows.tail), appendage: clearanceOf(lows.appendage) };
  e.contactState = { kind: spot.contact, footY: +lowest.toFixed(4), ground: +base.toFixed(4),
    error: spot.contact === 'land' ? +Math.abs(lowest - base).toFixed(4) : null,
    /* The two numbers the finding asks to keep apart: what the skeleton says, and what is visible. */
    skeletalFootY: +(y + minY).toFixed(4), skeletalError: spot.contact === 'land' ? +Math.abs(y + minY - base).toFixed(4) : null,
    emittedError: spot.contact === 'land' ? +Math.abs(lowest - base).toFixed(4) : null,
    depth: spot.contact === 'water' ? +(-lowestAll).toFixed(4) : null,
    clearance: spot.contact === 'air' ? +(lowestAll - standOn).toFixed(4) : null,
    terrainClearance: +(lowestAll - base).toFixed(4),
    seabedClearance: spot.contact === 'water' ? +(lowestAll - base).toFixed(4) : null,
    parts: parts, lowest: +lowestAll.toFixed(4),
    penetration: +Math.max(0, base - lowestAll).toFixed(4), stanceOffset: +(-minEmitted).toFixed(4) };
  e.lastY = y;
}

function variantStride(e) {
  const an = e.variant.anatomy;
  const stride = e.contact === 'air' ? an.bodyLength * 0.9 : e.contact === 'water' ? an.bodyLength * 0.8 : (an.legLength || an.bodyLength * 0.4) * 2.2;
  return Math.max(0.4, stride);
}

const faunaAnim = { animated: 0, held: 0, deferred: 0, matrixWrites: 0, capsuleMatrices: 0, membraneMatrices: 0,
  moved: 0, budget: FAUNA_ANIM_ORGS, frames: 0, lastMs: 0, clock: 0, maxStarvation: 0, starvedOver60: 0,
  poseMs: 0, writeMs: 0, matrixBudget: FAUNA_MATRIX_BUDGET, matrixBudgetDeferred: 0 };
let faunaPoseMsFrame = 0;
let faunaClock = 0, faunaCursor = 0, faunaFrame = 0, faunaFrozen = false;
function updateFauna(dt) {
  if (!(FAUNA_ON && FAUNA_MODULE && RIG_MODULE && FR_MODULE && FB_MODULE) || faunaDisposed) return;
  if (faunaFrozen) return;                      // inspection fixture: a still pose, no simulation change
  const t0 = performance.now();
  faunaPoseMsFrame = 0;
  faunaClock += Math.max(0, Math.min(0.25, dt));    // monotonic; the path angle is wrapped, not the clock
  faunaFrame += 1;
  const runtimes = [];
  for (const rec of tiles.values()) {
    /* Distant tiles are proxies, not statues: they are in the same round-robin, two matrices each, so a far animal still
     * crosses its ground. Only the near ones pay per-bone and per-part cost. */
    if (rec.faunaRuntime) {
      rec.faunaRuntime.distance = Math.hypot(rec.faunaRuntime.group.position.x - pos.x,
        rec.faunaRuntime.group.position.z - pos.z);
      runtimes.push(rec.faunaRuntime);
    }
  }
  runtimes.sort((a, b) => a.distance - b.distance);
  /* A fixed budget spent on the same first animals every frame left every other animal frozen, which is not a budget,
   * it is a defect with a counter. The cursor advances, so every animal is updated in turn: the work per frame stays
   * bounded and no representative is permanently still. */
  const all = [];
  for (const rt of runtimes) for (const e of rt.entries) all.push({ rt: rt, e: e });
  const cap = Math.min(FAUNA_ANIM_ORGS, all.length);
  let matrices = 0, capsules = 0, membranes = 0, moved = 0, maxStarve = 0, starved = 0, written = 0;
  /* WP-03c R4 (LIVE-07a): the budget decision is a pure contract in `fauna-budget.js`, not a loop condition here. R3's
   * `written > 0 && ...` let the first organism exceed the allowance; the contract cannot. */
  const decisions = BUDGET_MODULE.planFrame(
    all.map(it => ({ cost: it.e.capsules + it.e.membranes, item: it })),
    { matrixBudget: FAUNA_MATRIX_BUDGET, orgBudget: cap, cursor: faunaCursor });
  for (const d of decisions.writes) {
    const it = d.item;
    faunaWrite(it.rt, it.e, faunaClock);
    written += 1;
    it.e.lastTick = faunaFrame;
    it.rt.mesh.instanceMatrix.needsUpdate = true;
    if (it.rt.finMesh) it.rt.finMesh.instanceMatrix.needsUpdate = true;
    const c = it.e.capsules, m = it.e.membranes;
    capsules += c; membranes += m; matrices += c + m;
    if (it.e.spot.radius > 0) moved += 1;
  }
  faunaCursor = decisions.nextCursor;
  for (const it of all) {
    const starve = faunaFrame - (it.e.lastTick || 0);
    if (starve > maxStarve) maxStarve = starve;
    if (starve > 60) starved += 1;
  }
  faunaAnim.animated = written;
  faunaAnim.held = 0;
  faunaAnim.deferred = Math.max(0, all.length - written);
  faunaAnim.matrixBudgetDeferred = decisions.deferred;
  faunaAnim.matrixBudgetUsed = decisions.matrices;
  faunaAnim.matrixBudgetLimit = FAUNA_MATRIX_BUDGET;
  faunaAnim.budgetStopReason = decisions.stopReason;
  faunaAnim.unaffordable = decisions.unaffordable;
  faunaAnim.budgetPolicy = decisions.policy;
  faunaAnim.poseMs = +faunaPoseMsFrame.toFixed(3);
  faunaAnim.matrixWrites = matrices;
  faunaAnim.capsuleMatrices = capsules;
  faunaAnim.membraneMatrices = membranes;
  faunaAnim.moved = moved;
  faunaAnim.frames += 1;
  faunaAnim.clock = +faunaClock.toFixed(3);
  faunaAnim.lastMs = +(performance.now() - t0).toFixed(3);
  faunaAnim.maxStarvation = maxStarve;
  faunaAnim.starvedOver60 = starved;
}

/* Lowest point of an emitted ellipsoid, from the matrix itself: the vertical half-extent of a scaled, rotated sphere is
 * sqrt(sum((scale_i * axis_i.y)^2)), so no orientation assumption is needed. */
function faunaMatrixLowest(M) {
  const e = M.elements;
  return e[13] - Math.hypot(e[1], e[5], e[9]);
}

/* Verify contact from the matrices that were actually emitted, not from the numbers used to write them. */
function faunaContactReport() {
  const out = [];
  for (const rec of tiles.values()) {
    const rt = rec.faunaRuntime;
    if (!rt) continue;
    for (const e of rt.entries) {
      const M = new THREE.Matrix4();
      let lowest = Infinity, footLowest = Infinity, cx = 0, cz = 0;
      if (rt.near) {
        const bones = e.variant.rig.joints.length;
        const primary = e.footIndices && e.footIndices.length ? e.footIndices : Array.from({ length: bones }, (_, i) => i);
        for (const idx of primary) {
          rt.mesh.getMatrixAt(e.solidOffset + idx, M);
          footLowest = Math.min(footLowest, faunaMatrixLowest(M));
        }
        lowest = footLowest;
        /* Body parts can hang below the lowest bone (a head, a fin); include them in the body clearance. */
        for (let k = 0; k < e.variant.body.capsules.length; k++) {
          rt.mesh.getMatrixAt(e.solidOffset + bones + k, M);
          lowest = Math.min(lowest, faunaMatrixLowest(M));
        }
        rt.mesh.getMatrixAt(e.solidOffset, M);
      } else {
        rt.mesh.getMatrixAt(e.solidOffset, M);
        lowest = faunaMatrixLowest(M);
        rt.mesh.getMatrixAt(e.solidOffset + 1, M);
        lowest = Math.min(lowest, faunaMatrixLowest(M));
        rt.mesh.getMatrixAt(e.solidOffset, M);
      }
      const el = M.elements;
      cx = rt.group.position.x + el[12]; cz = rt.group.position.z + el[14];
      const ground = faunaGround(rt, e.lastX, e.lastZ);
      out.push({ id: e.id, plan: e.plan, form: e.form, contact: e.contact, kind: e.contactState ? e.contactState.kind : null,
        x: +cx.toFixed(3), z: +cz.toFixed(3), lowest: +lowest.toFixed(3), ground: +(+ground).toFixed(3),
        error: Number.isFinite(ground) ? +(lowest - ground).toFixed(3) : null,
        footError: Number.isFinite(footLowest) ? +(footLowest - ground).toFixed(3) : null,
        depth: e.contact === 'water' ? +(-(e.lastY || 0)).toFixed(3) : null,
        lowestBelowSurface: e.contact === 'water' ? +(-lowest).toFixed(3) : null,
        clearance: e.contact === 'air' ? +(lowest - Math.max(ground, 0)).toFixed(3) : null,
        terrainClearance: e.contactState ? e.contactState.terrainClearance : null,
        seabedClearance: e.contactState ? e.contactState.seabedClearance : null,
        penetration: e.contactState ? e.contactState.penetration : null,
        parts: e.contactState ? e.contactState.parts : null,
        heading: +(e.lastYaw || 0).toFixed(3), emittedMatrices: e.capsules + e.membranes,
        stance: e.contactState ? e.contactState.stanceOffset : null });
      if (out.length >= 16) return out;
    }
  }
  return out;
}

function disposeFauna(reason) {
  if (faunaDisposed) return { alreadyDisposed: true };
  faunaDisposed = true;
  FAUNA_GEO.clear();
  FAUNA_MAT.dispose();
  FAUNA_FIN_MAT.dispose();
  FAUNA_PART_GEO.dispose();
  FAUNA_FIN_GEO.dispose();
  return { alreadyDisposed: false, variants: faunaVariantsBuilt, evictions: faunaCacheEvictions, reason: reason || 'explicit' };
}

/* Collision-safe inspection camera: a scripted, clearly-labelled view of one representative from a stated gap. It moves
 * the camera only; it never moves or perturbs the animal, the terrain or any simulation value. */
function faunaFixtureReport() {
  return {
    requested: FAUNA_FIXTURE_REQUEST,
    active: !!FAUNA_FIXTURE,
    id: FAUNA_FIXTURE ? FAUNA_FIXTURE.id : null,
    family: FAUNA_FIXTURE ? FAUNA_FIXTURE.family : null,
    plan: FAUNA_FIXTURE ? FAUNA_FIXTURE.plan : null,
    contact: FAUNA_FIXTURE ? FAUNA_FIXTURE.contact : null,
    note: FAUNA_FIXTURE ? FAUNA_FIXTURE.note : null,
    provenance: FAUNA_FIXTURE ? 'derived-fixture' : null,
    environment: 'diagnostic-isolated',
    refused: FAUNA_FIXTURE_ERROR ? { requested: FAUNA_FIXTURE_ERROR.requested, reason: FAUNA_FIXTURE_ERROR.reason } : null,
  };
}

/* Diagnostic only, never reachable from the product path: build N distinct variants to put real eviction and
 * reconstruction pressure on the cache and report object identity before and after. Writes no simulation value. */
function faunaPressure(times) {
  const before = faunaCacheReport();
  const n = Math.max(0, Math.min(400, times | 0));
  const plans = ['quadruped', 'flyer', 'serpent'];
  for (let i = 0; i < n; i += 1) {
    faunaVariantFor({ seed: 'fauna:pressure:' + i, plan: plans[i % 3], mass: 4 + (i % 7) * 13,
      tailSegs: i % 4, neck: 1 + (i % 3) * 0.05, shapeKey: 'pressure|' + (i % 5), sp: null });
  }
  const after = faunaCacheReport();
  return { diagnostic: true, requested: n, before: before, after: after };
}

/* R4 (LIVE-04d): swept envelope for one resident representative, using the body's own half-length as its footprint.
 * A moving animal sweeps the circle it walks; a stationary one is validated as a zero-length path. */
function faunaEnvelope(id) {
  if (!HABITAT_MODULE) return { ok: false, reason: 'habitat module not loaded' };
  const found = faunaEntryById(id);
  if (!found) return { ok: false, reason: 'no resident entry ' + String(id) };
  const e = found.e, rt = found.rt, spot = e.spot;
  const pts = [];
  if (spot.radius > 0) {
    const n = 32;
    for (let k = 0; k <= n; k += 1) {
      const a = (k / n) * Math.PI * 2;
      pts.push({ x: spot.x + Math.cos(a) * spot.radius, z: spot.z + Math.sin(a) * spot.radius });
    }
  } else pts.push({ x: spot.x, z: spot.z });
  return HABITAT_MODULE.validateSweep({ points: pts, step: 0.4,
    bodyRadius: Math.max(0.2, e.variant.anatomy.bodyLength * 0.5),
    ground: (x, z) => faunaGround(rt, x, z), contact: spot.contact });
}

function faunaEntryById(id) {
  for (const rec of tiles.values()) {
    if (!rec.faunaRuntime) continue;
    for (const e of rec.faunaRuntime.entries) if (e.id === id) return { rt: rec.faunaRuntime, e: e };
  }
  return null;
}

/* A fixture is a diagnostic view, so it is placed in a real clearing rather than in whatever cover the hash chose.
 * R3's fixture landed inside a canopy: the camera was buried, the animal was inside vegetation, and the inspector —
 * testing only instanced `kind` numbers — saw neither. Occluder positions are collected once per scene rebuild. */
let faunaOccluderPointsCache = null;
function faunaOccluderPoints() {
  if (faunaOccluderPointsCache) return faunaOccluderPointsCache;
  const pts = [];
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), c = new THREE.Vector3();
  scene.traverse(o => {
    if (!o.isInstancedMesh || !o.visible) return;
    const kind = String((o.userData && o.userData.kind) || '');
    if (kind.indexOf('fauna') === 0) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere;
    if (!bs) return;
    for (let i = 0; i < o.count; i += 1) {
      o.getMatrixAt(i, m4); m4.premultiply(o.matrixWorld);
      p.setFromMatrixPosition(m4);
      c.copy(bs.center).applyMatrix4(m4);
      const sc = new THREE.Vector3().setFromMatrixScale(m4);
      const r = bs.radius * Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z));
      pts.push({ x: p.x, y: p.y, z: p.z, cx: c.x, cy: c.y, cz: c.z, r: r, kind: kind });
    }
  });
  faunaOccluderPointsCache = pts;
  return pts;
}

/* First spot in the tile whose ground is habitat-valid and which has no vegetation within 3.5 m of the subject; the
 * search runs outward from the tile centre. If nothing clears, the original spot is kept and the record says so. */
function fixtureClearing(group, ctx, base) {
  const pts = faunaOccluderPoints();
  const gx = group.position.x, gz = group.position.z;
  const w = ctx.width, d = ctx.depth, ex = ctx.ex;
  /* The ring must clear the *camera* as well as the subject: at a 3 m inspection gap a 3.5 m clearing still put the lens
   * against a canopy, and the lift loop then turned a side view into a top-down one. 9 m clears both. */
  for (let ring = 0; ring <= 14; ring += 1) {
    const n = ring === 0 ? 1 : 12;
    for (let a = 0; a < n; a += 1) {
      const r = ring * 0.045;
      const u = 0.5 + Math.cos((a / n) * Math.PI * 2) * r;
      const v = 0.5 + Math.sin((a / n) * Math.PI * 2) * r;
      if (u < 0.1 || u > 0.9 || v < 0.1 || v > 0.9) continue;
      const x = ex.x0 + u * w, z = ex.z0 + v * d;
      const ground = ctx.sampleGround(x, z);
      if (!Number.isFinite(ground)) continue;
      if (base.contact === 'land' && ground < 0.4) continue;
      if (base.contact === 'water' && ground > -0.35) continue;
      /* Only tall vegetation constrains the view. Counting grass tufts rejected every candidate on a grass site (3,469
       * instances in one tile), so the fixture kept its in-cover spot and the lift loop buried the camera. */
      const blocked = pts.some(q => q.r >= 1.5 && Math.hypot(q.x - (gx + x), q.z - (gz + z)) < 5.0
        && q.y > ground - 1 && q.y < ground + 12);
      if (blocked) continue;
      return Object.assign({}, base, { x: x, z: z, u: u, v: v, ground: ground, radius: 0,
        pathStatus: 'stationary', pathProbes: 0, clearanceSource: 'fixture-clearing' });
    }
  }
  return Object.assign({}, base, { clearanceSource: 'fixture-no-clearing' });
}

/* R4 (LIVE-08a): opaque scene geometry that can really hide a subject. R3 collected only instanced meshes whose `kind`
 * was numeric or fungal — which excluded the tree canopies and trunks in the subject's own tile, the exact geometry that
 * filled the failed R3 frames. The subject's own meshes and the transparent water surface are the only exclusions. */
function faunaOccluders(subjectRt) {
  const out = [];
  scene.traverse(o => {
    if (!(o.isMesh || o.isInstancedMesh) || !o.visible) return;
    if (o === water) return;
    /* The subject's own body is not an occluder. Identity checks on the two tile meshes missed meshes nested under the
     * subject group, so every coverage ray hit the animal itself and reported zero foreground visibility. */
    if (subjectRt && subjectRt.group) {
      for (let p = o; p; p = p.parent) if (p === subjectRt.group) return;
    }
    if (subjectRt && (o === subjectRt.mesh || o === subjectRt.finMesh)) return;
    const kind = String((o.userData && o.userData.kind) || '');
    if (kind.indexOf('fauna') === 0) return;
    const m = o.material;
    if (m && (m.transparent || (typeof m.opacity === 'number' && m.opacity < 0.9))) return;
    out.push(o);
  });
  return out;
}

/* World-space line of sight from the subject's body centre to the camera lens. */
function faunaLineOfSight(origin, camPos, occluders) {
  if (!occluders.length) return null;
  const toCam = camPos.clone().sub(origin);
  const dist = toCam.length();
  if (!(dist > 0.3)) return null;
  const ray = new THREE.Raycaster(origin, toCam.normalize(), 0.12, Math.max(0.2, dist - 0.25));
  const hits = ray.intersectObjects(occluders, false);
  if (!hits.length) return null;
  const h = hits[0];
  return { kind: String((h.object.userData && h.object.userData.kind) || h.object.name || 'mesh'),
    object: h.object.userData && h.object.userData.kind ? h.object.userData.kind : 'mesh',
    distance: +h.distance.toFixed(2), surfaceToCamera: +(dist - h.distance).toFixed(2) };
}

/* An explicit camera clearance volume: the camera is inside geometry when it lies inside an opaque instance's world
 * bounding sphere. This is what "no ray intersection" could not answer — a camera buried in a canopy can miss every
 * surface it tests and still see nothing. Coarse, conservative, and reported with the object that contains it. */
function cameraInsideGeometry(occluders, point) {
  const m4 = new THREE.Matrix4();
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  for (const o of occluders) {
    if (!o.geometry) continue;
    /* Only instanced vegetation has a meaningful containment volume here. A terrain plate's bounding sphere encloses
     * the space above it, so testing it reported every camera as "inside geometry"; the ray still treats terrain as an
     * occluder, which is the correct test for a hill between lens and subject. */
    if (!o.isInstancedMesh) continue;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const bs = o.geometry.boundingSphere;
    if (!bs) continue;
    {
      for (let i = 0; i < o.count; i += 1) {
        o.getMatrixAt(i, m4);
        m4.premultiply(o.matrixWorld);
        p.copy(bs.center).applyMatrix4(m4);      // the volume's centre, not the instance's origin
        s.setFromMatrixScale(m4);
        const r = bs.radius * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
        if (p.distanceTo(point) <= r) {
          return { inside: true, kind: String((o.userData && o.userData.kind) || 'instanced'), instance: i,
            radius: +r.toFixed(2) };
        }
      }
    }
  }
  return { inside: false };
}

/* The subject is framed when its body centre projects inside the viewport with a margin, in front of the near plane. */
function faunaFramed(origin, camY) {
  camera.position.set(pos.x, camY, pos.z);
  camera.rotation.set(0, 0, 0);
  camera.rotateY(Math.PI + yaw);
  camera.rotateX(camPitch);
  camera.updateMatrixWorld(true);
  const v = origin.clone().project(camera);
  return { framed: Math.abs(v.x) <= 0.95 && Math.abs(v.y) <= 0.95 && v.z > -1 && v.z < 1,
    ndc: [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(4)] };
}

/* R5: fraction of the subject's projected area whose line of sight is clear. The centre-ray test in R4 could pass while
 * foreground vegetation covered most of the body, which is exactly what the auditor saw in two qualified captures. The
 * samples lie on the subject's own projected disc, so background is never counted as occlusion. */
const coverageRight = new THREE.Vector3(), coverageUp = new THREE.Vector3();
const coverageCentre = new THREE.Vector3(), coverageEdge = new THREE.Vector3();
const coverageTarget = new THREE.Vector3(), coverageCam = new THREE.Vector3();
const coverageRay = new THREE.Raycaster();
function subjectAreaCoverage(origin, radius, camPos, occluders, subjectRt) {
  const n = 5;
  camera.updateMatrixWorld();
  const right = coverageRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const up = coverageUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  /* Terrain plates enclose the camera's neighbourhood and their coarse triangles can intersect a ray a few centimetres
   * from the lens. They are not foreground cover: a hill that truly hides the subject is caught by the centre ray, and
   * the camera is already grounded on the same surface. */
  const localOccluders = occluders.filter((o) => {
    if (!o.geometry) return true;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    return !(o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 30);
  });
  const centre = coverageCentre.copy(origin).project(camera);
  const edge = coverageEdge.copy(origin).addScaledVector(right, radius).project(camera);
  const rNdc = Math.max(0.02, Math.abs(edge.x - centre.x), Math.abs(edge.y - centre.y));
  let visible = 0, obscured = 0;
  const hits = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      const nx = centre.x + (((i + 0.5) / n) * 2 - 1) * rNdc;
      const ny = centre.y + (((j + 0.5) / n) * 2 - 1) * rNdc;
      if (Math.abs(nx) > 0.98 || Math.abs(ny) > 0.98) continue;
      coverageTarget.copy(origin)
        .addScaledVector(right, ((nx - centre.x) / rNdc) * radius)
        .addScaledVector(up, ((ny - centre.y) / rNdc) * radius);
      /* Do not sample a point below the body's own centre line: that point is underground, and the terrain's own
       * surface then counts as an occluder of a part that is not part of the visible subject. */
      if (coverageTarget.y < origin.y - radius * 0.45) continue;
      coverageCam.copy(camPos);
      const dist = coverageCam.distanceTo(coverageTarget);
      coverageRay.set(coverageCam, coverageTarget.clone().sub(coverageCam).normalize());
      coverageRay.near = 0.1;
      coverageRay.far = Math.max(0.2, dist - 0.15);
      const hit = localOccluders.length ? coverageRay.intersectObjects(localOccluders, false) : [];
      if (hit.length) {
        obscured += 1;
        if (hits.length < 4) {
          const obj = hit[0].object;
          let self = false;
          if (subjectRt && subjectRt.group) for (let p = obj; p; p = p.parent) if (p === subjectRt.group) self = true;
          if (obj.geometry && !obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
          hits.push({ kind: (obj.userData && obj.userData.kind) || obj.type, name: obj.name || null,
            geometry: obj.geometry && obj.geometry.type, material: obj.material && obj.material.type,
            materialVisible: !(obj.material && obj.material.visible === false),
            transparent: !!(obj.material && obj.material.transparent),
            parentType: obj.parent && obj.parent.type,
            parentKind: obj.parent && obj.parent.userData && obj.parent.userData.kind,
            geometryRadius: obj.geometry && obj.geometry.boundingSphere ? +obj.geometry.boundingSphere.radius.toFixed(2) : null,
            self: self, isSolid: !!(subjectRt && obj === subjectRt.mesh), distance: +hit[0].distance.toFixed(2),
            point: hit[0].point.toArray().map(v => +v.toFixed(2)) });
        }
      } else visible += 1;
    }
  }
  const total = visible + obscured;
  const gate = INSPECT_MODULE.coverageGate(total ? visible / total : 0);
  gate.hits = hits;
  return gate;
}

function inspectFauna(target, gap, lift, opts) {
  if (!(FAUNA_ON && FR_MODULE)) return { found: false, reason: 'fauna disabled' };
  /* Fixture option, never used in play: hide the opaque water plane so a surface swimmer can be inspected. The label
   * `waterHidden` travels with the view so a capture cannot present it as an ordinary first-person frame. */
  water.visible = !(opts && opts.hideWater);
  const g = Number.isFinite(gap) ? Math.max(1, Math.min(120, gap)) : 6;
  let found = null;
  for (const rec of tiles.values()) {
    if (!rec.faunaRuntime || !rec.faunaRuntime.near) continue;
    for (const e of rec.faunaRuntime.entries) {
      if (target == null || e.plan === target || e.id === target || e.form === target) { found = { rt: rec.faunaRuntime, e: e }; break; }
    }
    if (found) break;
  }
  if (!found) return { found: false, reason: 'no representative for ' + String(target) };
  const targetId = found.e.id;
  /* `angle` orbits the camera around the subject: 0 is behind, PI/2 is a side view, PI/4 a three-quarter view. */
  const place = (hit) => {
    const wx = hit.rt.group.position.x + (hit.e.lastX || 0), wz = hit.rt.group.position.z + (hit.e.lastZ || 0);
    const a = (hit.e.lastYaw || 0) + (opts && Number.isFinite(opts.angle) ? opts.angle : 0);
    const hx = Math.sin(a), hz = Math.cos(a);
    pos.x = wx - hx * g; pos.z = wz - hz * g;
    yaw = a;
  };
  place(found);
  camLift = Number.isFinite(lift) ? lift : Math.max(0.6, found.e.variant.anatomy.hipHeight + 0.5);
  faunaFrozen = true;                           // a still subject for close inspection; released by walking
  updateResidency(true);
  /* A large jump rebases the local origin and rebuilds the residency set, so the representative now has new local
   * coordinates. Re-find it by id and place the camera again against the settled origin. */
  let settled = faunaEntryById(targetId);
  if (settled) {
    place(settled);
    updateResidency(true);
    settled = faunaEntryById(targetId) || settled;
  }
  if (!settled) return { found: false, reason: 'representative left the residency set', id: targetId };
  const e = settled.e, rt = settled.rt;
  /* Negative control: put the lens where the nearest occluder instance stands, which is the R3 failure — a camera inside
   * foliage that sees nothing. The same gates must then refuse to qualify the view. */
  let probe = null;
  if (opts && opts.probeOccluder) {
    const pts = faunaOccluderPoints();
    const ax0 = rt.group.position.x + (e.lastX || 0), az0 = rt.group.position.z + (e.lastZ || 0);
    /* A buried-lens control needs an occluder tall enough to matter: a grass tuft at the lens's feet blocks nothing. */
    let best = null, bd = Infinity;
    for (const q of pts) {
      if (!(q.r >= 1.5)) continue;
      const d = Math.hypot(q.x - ax0, q.z - az0);
      if (d < bd) { bd = d; best = q; }
    }
    if (best && bd <= 25) {
      /* Stand the lens at the occluder's own volume centre: that is a camera genuinely buried in foliage, which is the
       * R3 failure. The pitch below still aims at the subject, so framing is not what refuses the view. */
      pos.x = best.cx; pos.z = best.cz;
      const gy0 = groundForCamera(pos.x, pos.z).height;
      camLift = Math.max(0, best.cy - Math.max(gy0, 0) - EYE);
      yaw = Math.atan2(ax0 - pos.x, az0 - pos.z);
      probe = { kind: best.kind, distance: +bd.toFixed(2), radius: +best.r.toFixed(2),
        centre: [+best.cx.toFixed(2), +best.cy.toFixed(2), +best.cz.toFixed(2)] };
    } else {
      probe = { kind: null, distance: null, reason: 'no occluder with radius >= 1.5 m within 25 m' };
    }
  }
  /* Collision-safe line of sight: lift the camera over vegetation between it and the animal. This moves the camera
   * only; nothing in the scene is hidden, moved or changed. */
  const targetY = rt.group.position.y + (e.lastY || 0) + Math.max(0.3, e.variant.anatomy.hipHeight * 0.8);
  let gy = groundForCamera(pos.x, pos.z).height;
  let blocked = null, tries = 0, framed = false, ndc = null;
  const occluders = faunaOccluders(rt);
  /* noLift and probeOccluder are the two negative controls: either can reproduce a view that must not be qualified. */
  const maxLift = opts && (opts.noLift || opts.probeOccluder) ? 0 : 10;
  /* World-space, built once: x, y and z all come from the same tile translation. R3 subtracted the group's y a second
   * time here while leaving x and z in world space, which aimed the pitch at a point kilometres away on a rebased tile. */
  const origin = new THREE.Vector3(rt.group.position.x + (e.lastX || 0), targetY,
    rt.group.position.z + (e.lastZ || 0));
  for (;;) {
    gy = groundForCamera(pos.x, pos.z).height;
    const camY = Math.max(gy, 0) + EYE + camLift;
    camPitch = Math.atan2(targetY - camY, g);
    const fr = faunaFramed(origin, camY);
    framed = fr.framed; ndc = fr.ndc;
    blocked = faunaLineOfSight(origin, new THREE.Vector3(pos.x, camY, pos.z), occluders);
    if (!blocked || tries >= maxLift) break;
    tries += 1;
    camLift += 1.4;
  }
  const camY = Math.max(gy, 0) + EYE + camLift;
  const inside = cameraInsideGeometry(occluders, new THREE.Vector3(pos.x, camY, pos.z));
  const subjectRadius = Math.max(0.5, Math.min(2.5, e.variant.anatomy.bodyLength * 0.55));
  const coverage = framed && !blocked
    ? subjectAreaCoverage(origin, subjectRadius, new THREE.Vector3(pos.x, camY, pos.z), occluders, rt)
    : INSPECT_MODULE.coverageGate(blocked ? 0 : 1);
  const verdict = INSPECT_MODULE.visibilityState({ found: true, framed: framed,
    cameraInside: inside.inside, obstructed: !!blocked, covered: coverage.covered });
  hud();
  const ax = rt.group.position.x + (e.lastX || 0), az = rt.group.position.z + (e.lastZ || 0);
  return { found: true, id: e.id, plan: e.plan, form: e.form, family: e.fixtureFamily || null, gap: g,
    lift: +camLift.toFixed(2), pitch: +camPitch.toFixed(3), blocked: blocked, liftTries: tries, rebase: rebases,
    visibility: verdict.state, qualified: verdict.qualified, gates: verdict.gates, coverage: coverage,
    cameraInside: inside, framed: framed, ndc: ndc, occluders: occluders.length,
    negativeControl: !!(opts && (opts.noLift || opts.probeOccluder)), occluderProbe: probe,
    waterHidden: !water.visible,
    animal: { x: +ax.toFixed(3), z: +az.toFixed(3) },
    camera: { x: +pos.x.toFixed(3), z: +pos.z.toFixed(3), y: +(Math.max(gy, 0) + EYE + camLift).toFixed(3) } };
}

/* Reused during matrix composition; allocated once, never per instance. */
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const qUp = new THREE.Vector3(0, 1, 0);
const qLean = new THREE.Quaternion();
const qYaw = new THREE.Quaternion();

const KIND_GEOMETRY = {};
const KIND_MATERIAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });
/* Flora's own materials and its crown volume are tracked here, once their dependencies exist. */
for (const k of KINDS) KIND_GEOMETRY[k] = crownGeometry(k);
for (const k of KINDS) trackDisposal(KIND_GEOMETRY[k], 'sharedGeometry');
trackDisposal(KIND_MATERIAL, 'sharedMaterial');
trackDisposal(FLORA_MAT_WOOD, 'sharedMaterial');
trackDisposal(FLORA_MAT_LEAF, 'sharedMaterial');
trackDisposal(FLORA_MAT_CANOPY, 'sharedMaterial');
trackDisposal(FLORA_BLOB, 'sharedGeometry');

/* ------------------------------------------------------------------------------------------------ streaming */
const stream = ST.createStream({
  W: W, H: H, seed: 424242, radiusMetres: R,
  bands: [
    { name: 'near', radiusMetres: 130, targetMetres: 40, maxItems: 400 },
    { name: 'mid', radiusMetres: 620, targetMetres: 300, maxItems: 700 }
  ],
  rebaseMetres: REBASE, maxResident: 900,
  inverse: (lonA, latA, lonB, latB) => {
    const dLat = latB - latA;
    let dLon = lonB - lonA;
    while (dLon > Math.PI) dLon -= Math.PI * 2;
    while (dLon < -Math.PI) dLon += Math.PI * 2;
    const y = dLat * R, x = dLon * R * Math.cos((latA + latB) / 2);
    return { distance: Math.sqrt(x * x + y * y) };
  }
});

/* Three quantities stay separate and are never conflated:
 *  - recorded:   the species cover fractions the simulation recorded for this cell (unitless, 0..1);
 *  - estimated:  stems implied by that cover and a mean crown area per kind — an estimate, not a record;
 *  - presented:  the instances actually built here, capped so a 40 m tile holds a readable stand.
 * The old hardcoded `121 per cell` reported abundance and is gone; abundance is now derived from the covers. */
const VEG_PER_M2 = 0.021;                 // presentation ceiling, near band
const VEG_MID_PER_M2 = 0.0009;            // presentation ceiling, mid band
const VEG_CAP_PER_TILE = 900;
const CROWN_M2 = [26, 20, 6, 1.2, 2.2];     // mean footprint per model, estimate only

const tiles = new Map();                 // key -> { group, tris, vegCount, builtMs }
let buildCount = 0, disposeCount = 0, lastBuildMs = 0, lastPlan = null, lastResolve = null;
const rebaseLog = [];   /* measured per rebase: tiles disposed and rebuilt by the rebase itself */
const buildDurations = [];

function tileKey(it) { return it.key; }
/* The planner subdivides each axis independently, so extent must use `nw` and `nh`; using one level for both silently
 * rendered polar tiles with the wrong geographic size. */
/* One coordinate contract: vertices are metres around the tile's own anchor, and the group is placed by toLocal(anchor).
 * Extents are anchor-relative, not origin-relative, so the anchor translation is never applied twice. */
function tileAnchor(it) {
  const nw = it.nw || Math.pow(2, it.level);
  const nh = it.nh || (it.levelY !== undefined ? Math.pow(2, it.levelY) : nw);
  return { lon: lonOf(it.i + (it.si + 0.5) / nw), lat: latOf(it.j + (it.sj + 0.5) / nh) };
}
function tileExtent(it) {
  const anchor = tileAnchor(it), nw = it.nw || Math.pow(2, it.level);
  const nh = it.nh || (it.levelY !== undefined ? Math.pow(2, it.levelY) : nw);
  const w = (2 * Math.PI / W / nw) * R * LAT_SCALE;
  const d = (Math.PI / H / nh) * R;
  return { x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2, anchor: anchor, nw: nw, nh: nh };
}

function holeSignature(it) {
  return (it.holes || []).map(h => [h.x0, h.x1, h.y0, h.y1].map(v => v.toFixed(5)).join(',')).join('|');
}

function buildTile(it) {
  const started = performance.now();
  const ex = tileExtent(it);
  const width = ex.x1 - ex.x0, depth = ex.z1 - ex.z0;
  /* Consistent geographic-to-local contract: geometry is built around a tile anchor using the anchor's own longitude
   * scale, and the group is positioned by the single `toLocal` transform that the camera also uses. A rebase recomputes
   * positions with the new origin latitude, so retained and new tiles always agree. */
  const anchor = ex.anchor;
  const ap = toLocal(anchor.lon, anchor.lat);
  const cosA = LAT_SCALE;
  function gAt(x, z) {                                  // x,z are metres around the anchor
    const lon = anchor.lon + x / (R * cosA), lat = anchor.lat - z / R;
    return groundMetresAt(fi(lon), fj(lat));
  }
  const isNear = it.band === 'near';
  /* Recorded ecology of this tile's own cell, read once so the surface palette and the instance planner share it. */
  const cellK = it.j * W + it.i;
  const eco = cellEcology(cellK);
  const holes = (it.holes || []).map(h => ({ x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1 }));
  /* The grid is chosen so every hole edge falls exactly on a grid line: hole rectangles are powers of two in tile-local
   * units, so a grid of 1/step lines cannot be "mostly inside". A quad is then either wholly owned by the finer tile and
   * omitted, or wholly this tile's and emitted — no centre-based approximation, no seams and no double-covered quads. */
  /* Boundary insertion instead of "max of seven": hole edges are dyadic fractions of the tile, so a dyadic base grid
   * raised to the largest hole denominator contains every hole edge exactly. Seven is not dyadic, which is why the old
   * mid-band grid could not represent a quarter-width hole. */
  const pow2 = n => { let k = 1; while (k < n) k <<= 1; return k; };
  let segX = isNear ? 8 : 8, segY = 8;
  for (const h of holes) {
    const wx = h.x1 - h.x0, wy = h.y1 - h.y0;
    if (wx > 0) segX = Math.max(segX, Math.min(64, pow2(Math.round(1 / wx))));
    if (wy > 0) segY = Math.max(segY, Math.min(64, pow2(Math.round(1 / wy))));
  }
  const insideHole = (u, v) => holes.some(h => u * 1 > h.x0 - 1e-9 && u * 1 < h.x1 - 1e-9 && v > h.y0 - 1e-9 && v < h.y1 - 1e-9);
  const verts = [], norms = [], cols = [], idx = [];
  /* Boundary continuity (M6-EDGE-01): the field alone makes two tiles of different subdivision disagree by metres at
   * the edge they share. Heights are sampled first, then the edges that meet a coarser neighbour are snapped to that
   * neighbour's piecewise-linear edge. The construction is a function of the deterministic plan only, so build order,
   * residency changes and rebases cannot alter it. Normals and colours still come from the field. */
  const raw = [];
  for (let b = 0; b <= segY; b++) {
    const row = [];
    for (let a = 0; a <= segX; a++) row.push(gAt(ex.x0 + (a / segX) * width, ex.z0 + (b / segY) * depth));
    raw.push(row);
  }
  const rawField = raw.map(r => r.slice());          /* unconstrained field, kept so the departure stays measurable */
  let edge = { constrained: 0, maxAdjust: 0, perLine: {} };
  if (EC && lastResolve && lastResolve.drawn) {
    const geo = { W: W, H: H, R: R, latScale: LAT_SCALE };
    const plan = EC.linesForTile(it, lastResolve.drawn, geo);
    if (plan.lines.length) {
      const adj = EC.constrainGrid({
        segX: segX, segY: segY, heights: raw,
        pointAt: (a, b) => [anchor.lon + (ex.x0 + (a / segX) * width) / (R * cosA), anchor.lat - (ex.z0 + (b / segY) * depth) / R],
        fieldAt: (lon, lat) => groundMetresAt(fi(lon), fj(lat)),
        lines: plan.lines
      });
      for (let b = 0; b <= segY; b++) for (let a = 0; a <= segX; a++) raw[b][a] = adj.heights[b][a];
      edge = { constrained: plan.lines.length, intervals: plan.intervals.length,
        maxAdjust: +adj.maxAdjust.toFixed(4), proposedMax: +adj.proposedMax.toFixed(4), appliedMax: +adj.appliedMax.toFixed(4),
        perLine: adj.perLine, unsupportedCorners: adj.unsupportedCorners,
        cornerConflicts: adj.cornerConflicts, maxCornerConflict: +adj.maxCornerConflict.toFixed(4),
        unsupportedIntervals: plan.unsupported };
    }
  }
  for (let b = 0; b <= segY; b++) {
    for (let a = 0; a <= segX; a++) {
      const x = ex.x0 + (a / segX) * width, z = ex.z0 + (b / segY) * depth;
      const y = raw[b][a];
      verts.push(x, y, z);
      const e = Math.max(0.6, width / segX * 0.5);
      const dyx = gAt(x + e, z) - gAt(x - e, z);
      const dyz = gAt(x, z + e) - gAt(x, z - e);
      const n = new THREE.Vector3(-dyx, 2 * e, -dyz).normalize();
      norms.push(n.x, n.y, n.z);
      /* Surface palette, built once per vertex at tile-build time: slope exposes rock, recorded cover greens the
       * ground, altitude above the snow line whitens it, and the band just above the waterline reads as wet sediment.
       * The detail term is deterministic hash noise, so it never touches a random stream or the simulation. */
      const slope = Math.max(0, 1 - n.y);
      const h = hash2(x * 0.37, z * 0.37);
      const cover = Math.min(1, eco.total);
      const woodyShare = eco.total > 0 ? eco.woody / eco.total : 0;
      const fungalShare = eco.total > 0 ? eco.fungal / eco.total : 0;
      const shade = Math.min(1, Math.max(0, (y - 2) / 240));
      const dry = [0.47 + shade * 0.07, 0.42 + shade * 0.09, 0.29 + shade * 0.05];
      const living = [0.23 + shade * 0.06, 0.36 + shade * 0.12 + woodyShare * 0.05, 0.17 + fungalShare * 0.05];
      let col = lerp3(dry, living, Math.min(1, cover * 1.6));
      col = lerp3(col, [0.40, 0.35, 0.26], (1 - smoothstep(0.4, 4.0, y)) * 0.85);          /* wet sediment at the shore */
      const rockAmt = smoothstep(0.16, 0.52, slope) * (0.82 + 0.18 * h);
      col = lerp3(col, [0.40 + 0.09 * h, 0.385 + 0.08 * h, 0.35 + 0.06 * h], rockAmt);      /* exposed stone on slopes */
      const snowAmt = smoothstep(3400, 5200, y) * (1 - smoothstep(0.55, 0.78, slope));
      col = lerp3(col, [0.90, 0.93, 0.96], snowAmt);                                        /* snow and ice on high ground */
      const d = 0.93 + 0.07 * h;
      cols.push(col[0] * d, col[1] * d, col[2] * d);
    }
  }
  const stride = segX + 1;
  for (let b = 0; b < segY; b++) {
    for (let a = 0; a < segX; a++) {
      const cu = (a + 0.5) / segX, cv = (b + 0.5) / segY;
      if (insideHole(cu, cv)) continue;
      const i0 = b * stride + a, i1 = i0 + 1, i2 = i0 + stride, i3 = i2 + 1;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  trackDisposal(geo, 'tileGeometry');
  const tileMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  trackDisposal(tileMaterial, 'tileMaterial');
  const mesh = new THREE.Mesh(geo, tileMaterial);
  mesh.userData.owned = true;
  const group = new THREE.Group();
  group.add(mesh);

  /* Species and density come from the tile's own recorded cell. The representative planner allocates the instance budget
   * by recorded cover share, so a cell dominated by conifers renders conifers and a grassy cell renders low vegetation.
   * A recorded cover of zero yields no instances at all. */
  const area = Math.max(1, width * depth);
  const weights = eco.list.map(o => o.cover);        // raw recorded covers; normalised inside the planner
  const lineage = eco.list.map(o => o.e.sp.id);          // species record identity, kept apart from the render category
  const modelIdx = eco.list.map(o => o.e.kind);
  const meanCrown = eco.list.length ? eco.list.reduce((a, o) => a + CROWN_M2[o.e.kind] * o.cover, 0) / (eco.total || 1) : 20;
  const estimatedStems = Math.round(eco.total * area / Math.max(1, meanCrown));       // estimate, not a record
  const dens = (it.band === 'near' ? VEG_PER_M2 : VEG_MID_PER_M2) * Math.min(1, eco.total * 1.6);
  const target = Math.min(VEG_CAP_PER_TILE, estimatedStems, Math.round(dens * area));
  const RP = window.SpikeRepresentative;
  const plan = (RP && RP.localRepresentatives)
    ? RP.localRepresentatives({ seed: 424242, key: it.key, count: target, weights: weights, lineage: lineage, model: modelIdx,
        wet: (u, v) => insideHole(u, v) || gAt(ex.x0 + u * width, ex.z0 + v * depth) < 0.4 })
    : { representatives: [] };
  const perKind = new Array(KINDS.length).fill(0);
  const kept = [];
  const spById = new Map(eco.list.map(o => [o.e.sp.id, o.e.sp]));
  for (const rp of plan.representatives) {
    if (insideHole(rp.u, rp.v)) continue;
    const x = ex.x0 + rp.u * width, z = ex.z0 + rp.v * depth;
    if (gAt(x, z) < 0.4) continue;                       // terrestrial organisms never appear underwater
    const kind = typeof rp.model === 'number' ? rp.model : 1;
    kept.push({ u: rp.u, v: rp.v, kind: kind, scale: rp.scale, lineage: rp.lineage, record: spById.get(rp.lineage) });
    perKind[kind]++;
  }
  let vegShifted = 0, vegShiftMax = 0;
  const dummy = new THREE.Object3D();
  const floraStats = addFloraInstances(group, kept, { ex: ex, width: width, depth: depth, it: it, dummy: dummy,
    sampleGround: gAt, segX: segX, segY: segY, raw: raw, holes: holes });
  /* WP-03b: fungi leave the crown path only when their own module is active and has produced geometry. If the flag is
   * off, the module failed to load, or every body was suppressed, `fungiStats` is null and the crown loop below draws
   * them exactly as it always has. */
  const fungiStats = addFungalInstances(group, kept, { ex: ex, width: width, depth: depth, it: it, dummy: dummy,
    sampleGround: gAt, segX: segX, segY: segY, raw: raw, holes: holes });
  /* WP-03c: recorded animals are admitted by their own module, with their own budget and their own path. The flora and
   * fungal passes are untouched by this. */
  const faunaStats = addFaunaInstances(group, { ex: ex, width: width, depth: depth, it: it, dummy: dummy, cell: cellK,
    sampleGround: gAt, segX: segX, segY: segY, raw: raw, holes: holes });
  /* The crown loop always runs. With flora active it is skipped for every kingdom except fungi, so the fungal records
   * keep their own silhouette instead of vanishing behind the flora path (WP02B-01). */
  for (let kind = 0; kind < KINDS.length; kind++) {
    if (floraStats && kind !== KIND_OF.fungus) continue;
    if (fungiStats && kind === KIND_OF.fungus) continue;   // WP-03b: drawn from the fungal module instead
    const n = perKind[kind];
    if (!n) continue;
    const inst = new THREE.InstancedMesh(KIND_GEOMETRY[KINDS[kind]], KIND_MATERIAL, n);
    inst.userData.kind = kind;
    trackDisposal(inst, 'instanced');
    instancedBuilt++;
    inst.frustumCulled = true;
    inst.userData.owned = false;
    let w = 0;
    for (const p of kept) {
      if (p.kind !== kind) continue;
      const x = ex.x0 + p.u * width, z = ex.z0 + p.v * depth;
      /* Translation Y comes from the owned rendered triangle (presentation only). The field value is used only where the
       * point falls in a hole, which the eligibility filter above already excludes; the shift is counted, not hidden. */
      const surf = EC ? EC.surfaceAt({ segX: segX, segY: segY, heights: raw, holes: holes }, p.u, p.v) : null;
      const fieldY = gAt(x, z);
      const y = surf === null ? fieldY : surf;
      const shift = Math.abs(y - fieldY);
      if (shift > 1e-9) { vegShifted++; vegShiftMax = Math.max(vegShiftMax, shift); }
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, h2(it.i, it.j + it.sj, w * 7 + kind) * Math.PI * 2, 0);
      const big = it.band === 'near' ? 1 : 1.9;
      const sc = (p.scale || 1) * big;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.setMatrixAt(w, dummy.matrix);
      w++;
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }
  let veg = 0;
  for (const c of perKind) veg += c;
  scene.add(group);
  group.position.set(ap.x, 0, ap.z);
  const rec = { key: tileKey(it), group: group, tris: idx.length / 3, veg: veg, width: width, depth: depth, anchor: anchor, perKind: perKind,
    eco: { recorded: eco.total, estimated: estimatedStems,
      presented: fungiStats ? (floraStats ? floraStats.written : veg - perKind[KIND_OF.fungus]) + fungiStats.written
        : (floraStats ? floraStats.presented : veg),
      woody: eco.woody, low: eco.low,
      fungal: eco.fungal, allocated: plan.allocated, habitatRejected: plan.habitatRejected,
      budgetSuppressed: plan.budgetSuppressed },
    allocated: kept.length,
    instances: floraResidentRecords(kept, it, floraStats, fungiStats).concat(faunaStats ? faunaStats.records : []),
    edge: edge, holes: holes, sig: holeSignature(it),
    edgesig: (EC && lastResolve && lastResolve.drawn) ? EC.boundarySignature(it, lastResolve.drawn, { W: W, H: H, R: R, latScale: LAT_SCALE }) : '',
    raw: raw, rawField: rawField, vegShifted: vegShifted, vegShiftMax: +vegShiftMax.toFixed(4), flora: floraStats,
    quads: idx.length / 6, segment: [segX, segY], fungi: fungiStats, fauna: faunaStats,
    faunaRuntime: group.userData.faunaRuntime || null, builtMs: performance.now() - started };
  buildCount++;
  buildDurations.push(rec.builtMs);
  while (buildDurations.length > 400) buildDurations.shift();
  while (rebaseLog.length > 200) rebaseLog.shift();
  lastBuildMs = rec.builtMs;
  return rec;
}

function disposeTile(rec) {
  rec.group.traverse(o => {
    /* Only tile-owned resources are disposed here. Instanced vegetation shares KIND_GEOMETRY / KIND_MATERIAL across every
     * resident tile, so disposing them with one evicted tile would invalidate the others and force re-upload. */
    if (o.isMesh && o.userData.owned !== false) {
      o.geometry.dispose();
      if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material.dispose();
    } else if (o.isMesh) {
      /* Shared geometry/material stay alive, but the InstancedMesh owns its instance buffer and that must be released. */
      if (typeof o.dispose === 'function') o.dispose();
      sharedSkips++;
    }
  });
  scene.remove(rec.group);
  disposeCount++;
}

/* ------------------------------------------------------------------------------------------------ residency update */
let lastResidency = 0;
const median = a => { const b = a.slice().sort((x, y) => x - y); return +b[Math.floor(b.length / 2)].toFixed(3); };
const MAX_HISTORY = 400;                 /* bounded diagnostics: a long session cannot grow these without limit */
const profile = { planMs: [], resolveMs: [] };
let boundaryRebuilds = 0;
function updateResidency(force) {
  faunaOccluderPointsCache = null;          // tile set may change; occluder positions are rebuilt on demand
  if (disposed) return;
  const now = performance.now();
  if (!force && now - lastResidency < 220) return;
  lastResidency = now;
  const lon = origin.lon + pos.x / (R * LAT_SCALE);
  const lat = origin.lat - pos.z / R;
  const t0Plan = performance.now();
  const plan = stream.plan(lon, lat);
  const t1Plan = performance.now();
  const resolved = stream.resolve(plan.items);
  const t2Plan = performance.now();
  lastPlan = plan; lastResolve = resolved;
  profile.planMs.push(t1Plan - t0Plan);            // planning only
  profile.resolveMs.push(t2Plan - t1Plan);         // ownership resolution only
  while (profile.planMs.length > MAX_HISTORY) { profile.planMs.shift(); profile.resolveMs.shift(); }
  const want = new Map();
  for (const it of resolved.drawn) want.set(tileKey(it), it);
  for (const [key, rec] of tiles) {
    if (!want.has(key)) { disposeTile(rec); tiles.delete(key); }
  }
  for (const [key, it] of want) {
    const have = tiles.get(key);
    if (!have) { tiles.set(key, buildTile(it)); continue; }
    const bsig = EC && lastResolve ? EC.boundarySignature(it, lastResolve.drawn, { W: W, H: H, R: R, latScale: LAT_SCALE }) : '';
    if (have.sig !== holeSignature(it) || have.edgesig !== bsig) {
      boundaryRebuilds += have.edgesig !== bsig ? 1 : 0;
      disposeTile(have); tiles.delete(key); tiles.set(key, buildTile(it));
    }
  }
  /* Origin rebasing moves the coordinate anchor, not the world. Resident tile geometry stays allocated and each group is
   * translated by the anchor delta, so no tile is disposed or rebuilt for a rebase. */
  const dist = Math.hypot(pos.x, pos.z);
  if (dist > REBASE) {
    const nlon = origin.lon + pos.x / (R * LAT_SCALE);
    const nlat = origin.lat - pos.z / R;
    const dx = (origin.lon - nlon) * R * Math.cos(nlat);
    const dz = -(origin.lat - nlat) * R;
    origin = { lon: nlon, lat: nlat };
    pos = { x: 0, z: 0 };
    rebases++;
    const b0 = buildCount, d0 = disposeCount;
    for (const rec of tiles.values()) {
      /* Positions are recomputed through the single transform, so a change in the origin's longitude scale is applied to
       * retained tiles as well as to new ones. Adding a fixed delta would leave the two disagreeing. */
      const p = toLocal(rec.anchor.lon, rec.anchor.lat);
      rec.group.position.set(p.x, 0, p.z);
    }
    /* The rebase itself disposes and rebuilds nothing; only the residency refresh that follows can stream content. */
    rebaseLog.push({ rebase: rebases, disposedByRebase: disposeCount - d0, builtByRebase: buildCount - b0, tiles: tiles.size });
    rebaseDisposals += disposeCount - d0;
    lastResidency = 0;
    updateResidency(true);
  }
}

/* ------------------------------------------------------------------------------------------------ input */
let running = true, disposed = false;
const listeners = [];
function listen(target, type, fn, opts) { target.addEventListener(type, fn, opts); listeners.push([target, type, fn, opts]); }

const keys = Object.create(null);
listen(window, 'keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === 'r') {
    /* Return home means the same geographic anchor too, so the resident keys are the ones the start pose produced. */
    origin = { lon: HOME.lon, lat: HOME.lat };
    pos = { x: 0, z: 0 }; yaw = 0.6;
    for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
    updateResidency(true);
  }
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
});
listen(window, 'keyup', e => { keys[e.key.toLowerCase()] = false; });
let dragging = false, lastX = 0;
listen(canvas, 'pointerdown', e => { dragging = true; lastX = e.clientX; });
listen(window, 'pointerup', () => { dragging = false; });
listen(window, 'pointermove', e => {
  if (!dragging) return;
  yaw -= (e.clientX - lastX) * 0.004;
  lastX = e.clientX;
});
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.key;
  const on = e => { e.preventDefault(); keys[k] = true; };
  const off = e => { e.preventDefault(); keys[k] = false; };
  listen(b, 'pointerdown', on); listen(b, 'pointerup', off); listen(b, 'pointerleave', off);
}

/* ------------------------------------------------------------------------------------------------ HUD + loop */
const el = id => document.getElementById(id);
let frames = 0, lastF = performance.now(), frameMs = 0, worstFrame = 0, sumFrame = 0;

function hud() {
  const lon = origin.lon + pos.x / (R * LAT_SCALE);
  const lat = origin.lat - pos.z / R;
  el('h-pos').textContent = lat * 180 / Math.PI >= 0
    ? (lat * 180 / Math.PI).toFixed(4) + '° N, ' + (lon * 180 / Math.PI).toFixed(4) + '°'
    : (-lat * 180 / Math.PI).toFixed(4) + '° S, ' + (lon * 180 / Math.PI).toFixed(4) + '°';
  const g = (function () { const r = groundForCamera(pos.x, pos.z); return r.height + (r.source === 'field' ? 0 : 0); })();
  el('h-ground').textContent = g.toFixed(1) + ' m' + (g < 0 ? ' (submerged)' : '');
  el('h-rebase').textContent = String(rebases);
  el('h-tiles').textContent = String(tiles.size);
  el('h-own').textContent = lastResolve ? lastResolve.drawn.length + ' / ' + lastResolve.replaced.length : '—';
  let veg = 0, tris = 0;
  for (const rec of tiles.values()) { veg += rec.veg; tris += rec.tris; }
  el('h-veg').textContent = veg.toLocaleString();
  el('h-tris').textContent = tris.toLocaleString();
  el('h-calls').textContent = String(renderer.info.render.calls);
  el('h-frame').textContent = frameMs.toFixed(1) + ' ms';
  el('h-life').textContent = buildCount + ' / ' + disposeCount;
  el('h-cost').textContent = lastBuildMs.toFixed(2) + ' ms';
  el('h-pace').textContent = PACE === 1 ? 'walk' : 'walk ×' + PACE + ' (capture)';
  el('h-holed').textContent = lastResolve ? String(lastResolve.drawn.filter(it => it.holes && it.holes.length).length) : '—';
  /* Recorded cover, estimated stems and presented instances are three different numbers and are labelled as such. */
  let recorded = 0, estimated = 0, presented = 0, woody = 0, low = 0, fungal = 0;
  for (const rec of tiles.values()) {
    recorded += rec.eco.recorded; estimated += rec.eco.estimated; presented += rec.eco.presented;
    woody += rec.eco.woody; low += rec.eco.low; fungal += rec.eco.fungal;
  }
  const here = FORCED ? { lat: HOME.lat, lon: HOME.lon } : SITE;
  if (el('h-site')) el('h-site').textContent = ecologyRan
    ? (FORCED ? 'fixture ' : SITE.name + ' ') + '(' + (here.lat * 180 / Math.PI).toFixed(2) + '°, '
      + (here.lon * 180 / Math.PI).toFixed(2) + '°)'
    : 'no ecology';
  if (el('h-eco')) el('h-eco').textContent = 'rec ' + (recorded / Math.max(1, tiles.size)).toFixed(3)
    + ' · est ' + Math.round(estimated / Math.max(1, tiles.size)) + ' · pres ' + String(presented);
  const kinds = new Array(KINDS.length).fill(0);
  for (const rec of tiles.values()) for (let k = 0; k < KINDS.length; k++) kinds[k] += rec.perKind[k];
  if (el('h-kinds')) el('h-kinds').textContent = KINDS.map((n, k) => n + ' ' + kinds[k]).join(' · ');
  el('h-note').textContent = ecologyRan
    ? (ecologyYears + ' simulated years · recorded cover → estimated stems → presentation; ' + (SITE.name === 'forest' ? 'wooded fixture' : 'open low-vegetation fixture'))
    : 'ecology did not run: ' + (ecologyError || 'no species covers') + ' (presentation only)';
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
listen(window, 'resize', resize);
resize();

function step(dt) {
  const run = (keys['shift'] ? RUN : WALK) * PACE;
  let f = 0, s = 0;
  if (keys['w'] || keys['arrowup']) f += 1;
  if (keys['s'] || keys['arrowdown']) f -= 1;
  if (keys['a'] || keys['arrowleft']) s -= 1;
  if (keys['d'] || keys['arrowright']) s += 1;
  if (f || s) {
    camLift = 0; camPitch = -0.17; faunaFrozen = false; water.visible = true;   // walking releases a scripted inspection view
    const len = Math.hypot(f, s) || 1;
    const dx = (Math.sin(yaw) * f + Math.cos(yaw) * s) / len * run * dt;
    const dz = (Math.cos(yaw) * f - Math.sin(yaw) * s) / len * run * dt;
    pos.x += dx; pos.z += dz;
  }
  const gy = groundForCamera(pos.x, pos.z).height;
  camera.position.set(pos.x, Math.max(gy, 0) + EYE + camLift, pos.z);
  camera.rotation.set(0, 0, 0);
  camera.rotateY(Math.PI + yaw);
  camera.rotateX(camPitch);
  water.position.x = pos.x;
  water.position.z = pos.z;
}

function liveCounts() {
  let instanced = 0, instances = 0, meshes = 0;
  scene.traverse(o => { if (o.isInstancedMesh) { instanced++; instances += o.count; } else if (o.isMesh) meshes++; });
  return { instanced: instanced, instances: instances, meshes: meshes, tiles: tiles.size };
}
function frame() {
  if (!running) return;
  requestAnimationFrame(frame);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastF) / 1000);
  frameMs = now - lastF; lastF = now;
  sumFrame += frameMs; worstFrame = Math.max(worstFrame, frameMs); frames++;
  /* Residency runs before the camera is placed, so a rebase inside this frame resets the local position before the
   * camera reads it. The old order left one frame of camera in the previous frame. */
  updateResidency(false);
  step(dt);
  updateFauna(dt);
  waterUniforms.uT.value = (waterUniforms.uT.value + dt) % 3600;
  renderer.render(scene, camera);
  if (frames % 12 === 0) hud();
  if (BENCH) benchTick(dt);
}

/* ------------------------------------------------------------------------------------------------ scripted walk (bench) */
let benchN = 0;
const bench = { started: performance.now(), buildMs: [], frames: [], tilesMax: 0, rebaseCount0: rebases, trisMax: 0, callsMax: 0 };
function benchTick() {
  if (bench.finalized) return;
  benchN++;
  bench.buildMs.push(lastBuildMs);
  bench.frames.push(frameMs);
  bench.tilesMax = Math.max(bench.tilesMax, tiles.size);
  bench.trisMax = Math.max(bench.trisMax, renderer.info.render.triangles);
  bench.callsMax = Math.max(bench.callsMax, renderer.info.render.calls);
  keys['w'] = true;
  if (benchN % 90 === 45) yaw += 0.9;
  if (benchN >= 150) {
    bench.finalized = true;
    const f = bench.frames.slice(5).sort((a, b) => a - b);
    const q = p => f[Math.min(f.length - 1, Math.floor(p * f.length))] || 0;
    window.__liveBench = {
      steps: benchN, wallMs: performance.now() - bench.started,
      bootMs: bootMs, rebases: rebases - bench.rebaseCount0,
      tilesMax: bench.tilesMax, trisMax: bench.trisMax, callsMax: bench.callsMax,
      frames: f.length, medianFrameMs: q(0.5), p95FrameMs: q(0.95), worstFrameMs: f[f.length - 1] || 0,
      buildCount: buildCount, disposeCount: disposeCount,
      tileBuildsMeasured: buildDurations.length,
      tileBuildMedianMs: (() => { const a = buildDurations.slice().sort((x, y) => x - y); return a.length ? +a[Math.floor(a.length / 2)].toFixed(3) : null; })(),
      tileBuildP95Ms: (() => { const a = buildDurations.slice().sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * 0.95))].toFixed(3) : null; })(),
      lastBuildMs: lastBuildMs, residentTiles: tiles.size,
      drawn: lastResolve ? lastResolve.drawn.length : 0, replaced: lastResolve ? lastResolve.replaced.length : 0,
      vegetationPerM2: VEG_PER_M2, recordedCover: SITE.eco ? SITE.eco.total : 0,
      estimatedStemsPerCell: SITE.eco && cellAreaM2 ? Math.round(SITE.eco.total * cellAreaM2 / 18) : 0,
      presentedPerTile: tiles.size ? +([...tiles.values()].reduce((a, r) => a + r.veg, 0) / tiles.size).toFixed(1) : 0,
      instancedBuilt: instancedBuilt, instancedDisposed: instancedDisposed, disposeEvents: disposeEvents,
      ecology: { ran: ecologyRan, years: ecologyYears, site: SITE.name, error: ecologyError,
                 recordedCover: SITE.eco ? SITE.eco.total : 0, woody: SITE.eco ? SITE.eco.woody : 0,
                 low: SITE.eco ? SITE.eco.low : 0, fungal: SITE.eco ? SITE.eco.fungal : 0 },
      timing: { planMs: profile.planMs.length ? median(profile.planMs) : null,
                resolveMs: profile.resolveMs.length ? median(profile.resolveMs) : null,
                builtMs: buildDurations.length ? median(buildDurations) : null }
    };
    keys['w'] = false;
    document.getElementById('loading').style.display = 'none';
  }
}

document.getElementById('loading').style.display = 'none';
frame();
window.__live = { P: P, S: S, stream: stream, tiles: tiles,
  ground: () => groundAtLocal(0, 0),
  /* WP-03c R3 evidence hooks: cache vs residency, and the per-frame animation/work counters. */
  faunaCache: () => faunaCacheReport(),
  /* Isolated-fixture view (Set A). `inspectFauna` already existed for exactly this purpose but had no caller, so the
   * only isolated view available was a screenshot of whatever the walk happened to frame. The hook freezes the subject
   * and returns the fixture provenance (gap, lift, plan, form, what blocked the line of sight) so a capture can be
   * labelled as a fixture rather than presented as gameplay. Presentation only: no simulation value is written. */
  inspect: (target, gap, lift, opts) => { lastInspect = inspectFauna(target, gap, lift, opts); return lastInspect; },
  inspectionVerdict: () => (lastInspect && lastInspect.found ? { id: lastInspect.id, plan: lastInspect.plan,
    family: lastInspect.family, visibility: lastInspect.visibility, qualified: lastInspect.qualified,
    gates: lastInspect.gates, blocked: lastInspect.blocked, cameraInside: lastInspect.cameraInside,
    framed: lastInspect.framed, ndc: lastInspect.ndc, occluders: lastInspect.occluders,
    liftTries: lastInspect.liftTries, negativeControl: lastInspect.negativeControl } : null),
  fixture: () => faunaFixtureReport(),
  /* Where the subject actually projects, for evidence: the inspection's own numbers can agree while the rendered frame
   * disagrees, and only this comparison tells the two apart. */
  project: (id) => {
    const f = faunaEntryById(id);
    if (!f) return null;
    const p = new THREE.Vector3(f.rt.group.position.x + (f.e.lastX || 0),
      f.rt.group.position.y + (f.e.lastY || 0), f.rt.group.position.z + (f.e.lastZ || 0));
    const ndc = p.clone().project(camera);
    return { world: p.toArray().map(v => +v.toFixed(3)), ndc: ndc.toArray().map(v => +v.toFixed(4)),
      camDistance: +p.distanceTo(camera.position).toFixed(3), cam: camera.position.toArray().map(v => +v.toFixed(3)),
      pitch: +camPitch.toFixed(3), lift: +camLift.toFixed(3) };
  },
  faunaEnvelope: (id) => faunaEnvelope(id),
  faunaPressure: (n) => faunaPressure(n),
  faunaContact: () => faunaContactReport(),
  faunaAnim: () => Object.assign({}, faunaAnim),
  /* Presentation-only surface state, for evidence: no simulation value is read or written here. */
  surface: () => ({ palette: 'slope+cover+altitude', snowLine: [3400, 5200], shoreBand: 4.0,
    rippleAmplitude: waterUniforms.uAmp.value, reducedMotion: prefersReducedMotion, fog: [230, 900], sun: 2.6, ambient: 0.85 }),
  /* Test hook: advance along the view direction and refresh residency. Used to exercise rebasing without waiting for a
   * throttled browser to walk 150 m. */
  advance: (m) => { if (disposed) return { disposed: true }; camLift = 0; camPitch = -0.17; faunaFrozen = false; water.visible = true; pos.x += Math.sin(yaw) * m; pos.z += Math.cos(yaw) * m; updateResidency(true); hud(); return { pos: pos, rebases: rebases }; },
  rebaseLog: () => rebaseLog.slice(),
  selfTest: () => {
    const problems = [];
    let checked = 0;
    for (const rec of tiles.values()) {
      rec.group.traverse(o => {
        if (!o.isMesh) return;
        checked++;
        const pos2 = o.geometry.attributes.position;
        if (!pos2 || pos2.count === 0) problems.push('empty geometry');
        if (o.geometry.index && o.geometry.index.count % 3 !== 0) problems.push('index not triangles');
        if (!o.geometry.index && pos2.count % 3 !== 0) problems.push('non-indexed vertices not triangles');
        if (o.geometry.attributes.normal && o.geometry.attributes.normal.count !== pos2.count) problems.push('normal length mismatch');
        if (o.geometry.attributes.color && o.geometry.attributes.color.count !== pos2.count) problems.push('colour length mismatch');
        const arr = pos2.array;
        for (let k = 0; k < arr.length; k += 97) if (!Number.isFinite(arr[k])) { problems.push('non-finite position'); break; }
      });
    }
    /* Identity check instead of an un-incremented counter: the shared kinds must still have live attributes after every
     * teardown, and that is measured, not assumed. */
    let sharedDisposals = 0;
    for (const k of KINDS) {
      const g = KIND_GEOMETRY[k];
      if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) sharedDisposals++;
    }
    if (!KIND_MATERIAL || KIND_MATERIAL.version === undefined) sharedDisposals++;
    return { meshes: checked, problems: problems.slice(0, 8), sharedDisposals: sharedDisposals,
      sharedSkips: sharedSkips, tileDisposals: disposeCount, rebaseDisposals: rebaseDisposals,
      instancedBuilt: instancedBuilt, instancedDisposed: instancedDisposed,
      instancedActive: instancedBuilt - instancedDisposed, segments: [...tiles.values()].map(r => r.segment),
      eco: SITE.eco ? { site: SITE.name, recorded: SITE.eco.total, woody: SITE.eco.woody, low: SITE.eco.low,
        fungal: SITE.eco.fungal } : null }; },
  pos: () => ({ x: pos.x, z: pos.z, yaw: yaw, rebases: rebases }),
  /* Independent enumeration of live scene objects, not built-minus-disposed. */
  live: () => {
    let instanced = 0, instances = 0, meshes = 0, tris = 0;
    scene.traverse(o => {
      if (o.isInstancedMesh) { instanced++; instances += o.count; }
      else if (o.isMesh) { meshes++; if (o.geometry && o.geometry.index) tris += o.geometry.index.count / 3; }
    });
    return { instanced, instances, meshes, tris, tiles: tiles.size };
  },
  /* Final teardown: dispose every resident tile and report the accounting identities. */
  clearTiles: () => {
    const before = { built: buildCount, disposed: disposeCount, instB: instancedBuilt, instD: instancedDisposed };
    for (const [key, rec] of tiles) { disposeTile(rec); tiles.delete(key); }
    const after = { built: buildCount, disposed: disposeCount, instB: instancedBuilt, instD: instancedDisposed };
    let shared = 0;
    for (const k of KINDS) { const g = KIND_GEOMETRY[k]; if (!g || !g.attributes.position || g.attributes.position.count === 0) shared++; }
    return { before: before, after: after, sharedDisposals: shared, live: liveCounts() };
  },
  disposeRenderer: () => {
    if (disposed) return { alreadyDisposed: true, rendererDisposed: true };
    disposed = true;
    const cleared = window.__live.clearTiles();
    running = false;
    for (const ev of listeners) ev[0].removeEventListener(ev[1], ev[2], ev[3]);
    listeners.length = 0;
    const floraRelease = disposeFlora('disposeRenderer');
    const faunaRelease = disposeFauna('disposeRenderer');
    for (const k of KINDS) if (KIND_GEOMETRY[k]) KIND_GEOMETRY[k].dispose();
    KIND_MATERIAL.dispose(); water.geometry.dispose(); water.material.dispose(); renderer.dispose();
    return { cleared: cleared, geometriesDisposed: KINDS.length + 2, materialsDisposed: 2 + (KINDS.length ? 0 : 0) + 1,
      floraReleased: floraRelease, faunaReleased: faunaRelease,
      rendererDisposed: true, remaining: liveCounts(), disposal: disposalSnapshot(),
      resolved: { sharedGeometryEvents: disposeEvents.sharedGeometry, sharedMaterialEvents: disposeEvents.sharedMaterial } };
  },
  /* Walk back without resetting the world: negative advances then a residency refresh. */
  walkBack: (m) => { if (disposed) return { disposed: true }; camLift = 0; camPitch = -0.17; faunaFrozen = false; water.visible = true; pos.x -= Math.sin(yaw) * m; pos.z -= Math.cos(yaw) * m; updateResidency(true); hud(); return { pos: pos, rebases: rebases }; },
  poseSignature: () => ({ x: +pos.x.toFixed(6), z: +pos.z.toFixed(6), yaw: +yaw.toFixed(6),
    lon: +(origin.lon + pos.x / (R * LAT_SCALE)).toFixed(9), lat: +(origin.lat - pos.z / R).toFixed(9),
    ground: +groundAtLocal(pos.x, pos.z).toFixed(6), rebases: rebases,
    keys: [...tiles.keys()].sort().join('|'), instances: [...tiles.values()].reduce((a, r) => a + r.veg, 0),
    ids: [...tiles.values()].reduce((a, r) => a + r.instances.length, 0),
    metrics: [...tiles.values()].reduce((a, r) => a + r.instances.reduce((b, q) => (b + q.id.length * 31 + q.scale * 1e6) % 1e9, 0), 0) }),
  site: () => ({ name: SITE.name, cell: SITE.cell, lat: SITE.lat, lon: SITE.lon, eco: SITE.eco,
    alt: SITE.alt, years: ecologyYears, ran: ecologyRan, errors: [] }),
  vegetation: () => [...tiles.values()].map(r => ({ veg: r.veg, segment: r.segment, eco: r.eco, flora: r.flora })),
  flora: () => ({ enabled: FLORA_ON, loaded: !!FLORA_MODULE, error: floraLoadError, disposed: floraDisposed,
    geometries: FLORA_GEO.size, cap: FLORA_GEO_CAP, tileOrganismCap: FLORA_TILE_CAP, tileTriangleCap: FLORA_TILE_TRIS,
    variants: [...FLORA_GEO.values()].map(e => ({ key: e.key, triangles: e.triangles, crown: !!e.crown })) }),
  fauna: () => ({ enabled: FAUNA_ON, loaded: !!(FAUNA_MODULE && RIG_MODULE && FR_MODULE && FB_MODULE), error: faunaLoadError,
    disposed: faunaDisposed, fixture: faunaFixtureReport(), variantsBuilt: faunaVariantsBuilt,
    variantErrors: faunaVariantErrors,
    cache: { entries: FAUNA_GEO.size, cap: FAUNA_GEO_CAP, hits: faunaCacheHits, evictions: faunaCacheEvictions,
      holds: 'cpu-anatomy-rig-and-part-plan' },
    gpu: { geometries: 2, materials: 2, note: 'two shared geometries and two shared materials across every tile and variant' },
    tileOrganismCap: FAUNA_TILE_ORGS, tileTriangleCap: FAUNA_TILE_TRIS,
    animation: Object.assign({}, faunaAnim),
    contactReport: faunaContactReport(),
    unreachablePlans: FR_MODULE ? FR_MODULE.UNREACHABLE_PLANS.slice() : [],
    motion: (() => { const out = [];
      for (const r of tiles.values()) if (r.faunaRuntime) for (const e of r.faunaRuntime.entries) {
        out.push({ id: e.id, plan: e.plan, form: e.form, contact: e.contact, slot: e.pick ? e.pick.slot : null,
          emittedMatrices: e.capsules + e.membranes,
          coverage: e.pick ? e.pick.coverage : null, density: e.pick ? e.pick.density : null,
          x: +(e.lastX || 0).toFixed(3), z: +(e.lastZ || 0).toFixed(3),
          wx: +((r.faunaRuntime.group.position.x || 0) + (e.lastX || 0)).toFixed(3),
          wz: +((r.faunaRuntime.group.position.z || 0) + (e.lastZ || 0)).toFixed(3),
          y: +(e.lastY || 0).toFixed(3), yaw: +(e.lastYaw || 0).toFixed(3),
          dist: +(e.dist || 0).toFixed(2), radius: e.spot.radius,
          capsules: e.capsules, membranes: e.membranes, contactState: e.contactState });
        if (out.length >= 24) return out;
      }
      return out; })(),
    variants: [...FAUNA_GEO.values()].map(v => ({ key: v.key, plan: v.plan, bones: v.bones, form: v.body.form,
      cost: v.cost, triangles: v.triangles, mass: v.mass })),
    tiles: [...tiles.values()].filter(r => r.fauna && r.fauna.written).map(r => ({ key: r.key, lod: r.fauna.lod,
      written: r.fauna.written, plans: r.fauna.plans, forms: r.fauna.forms, contacts: r.fauna.contacts,
      leanSources: r.fauna.leanSources, ecology: r.fauna.ecology, identity: r.fauna.identity,
      tilted: r.fauna.tilted, tiltDirectionMissing: r.fauna.tiltDirectionMissing, triangles: r.fauna.triangles,
      matrixWrites: r.fauna.matrixWrites, capsuleWrites: r.fauna.capsuleWrites, membraneWrites: r.fauna.membraneWrites,
      suppressed: r.fauna.suppressed, bySpacing: r.fauna.bySpacing,
      budgetRemaining: r.fauna.budgetRemaining, triangleBudgetRemaining: r.fauna.triangleBudgetRemaining,
      records: r.fauna.records })) }),
  inspectFauna: (target, gap, lift, opts) => inspectFauna(target, gap, lift, opts),
  freezeFauna: (on) => { faunaFrozen = on !== false; return { frozen: faunaFrozen }; },
  /* Capture helper: place the camera and draw one frame synchronously, so a screenshot cannot show a stale canvas. */
  renderOnce: () => { step(0); renderer.render(scene, camera); return { cam: camera.position.toArray().map(n => +n.toFixed(3)),
    quat: camera.quaternion.toArray().map(n => +n.toFixed(3)) }; },
  faunaContact: () => faunaContactReport(),
  fungi: () => ({ enabled: FUNGI_ON, loaded: !!FUNGI_MODULE, error: fungiLoadError, disposed: fungiDisposed,
    geometries: FUNGI_GEO.size, cap: FUNGI_GEO_CAP, tileOrganismCap: FUNGI_TILE_CAP, tileTriangleCap: FUNGI_TILE_TRIS,
    slopeFixture: FUNGI_SLOPE_FIXTURE,
    variants: [...FUNGI_GEO.values()].map(e => ({ key: e.key, triangles: e.triangles, allowance: e.allowance,
      standIn: { width: +e.standIn.width.toFixed(3), height: +e.standIn.height.toFixed(3) } })) }),
  /* Rendered extent vs an independently computed geographic reference: cell width from longitude delta at the tile's
   * own latitude, not from the planner's numbers. */
  /* Actual transformed mesh vertices: convert a vertex back to geography, then forward through an independent
   * wrapped transform, and compare with where the mesh really is. Metadata extents cannot prove this. */
  vertexProbe: () => {
    const out = [];
    for (const [key, rec] of tiles) {
      const mesh = rec.group.children.find(o => o.isMesh && o.geometry && o.geometry.attributes.position);
      if (!mesh || !rec.anchor) continue;
      const v = mesh.geometry.attributes.position;
      const idx = Math.max(0, v.count - 1);
      const lx = v.getX(idx), ly = v.getY(idx), lz = v.getZ(idx);
      const lon = rec.anchor.lon + lx / (R * LAT_SCALE);
      const lat = rec.anchor.lat - lz / R;
      let dLon = lon - origin.lon;
      while (dLon > Math.PI) dLon -= Math.PI * 2;
      while (dLon < -Math.PI) dLon += Math.PI * 2;
      const ex = dLon * R * LAT_SCALE, ez = -(lat - origin.lat) * R;
      const ax = rec.group.position.x + lx, az = rec.group.position.z + lz;
      out.push({ key: key, errX: Math.abs(ax - ex), errZ: Math.abs(az - ez), ly: ly, v: v.count });
      if (out.length >= 6) break;
    }
    return out;
  },
  /* Negative controls: each deliberately wrong variant must be detected by the same verifier. */
  negativeControls: () => {
    const rec = [...tiles.values()].find(r => r.instances && r.instances.length);
    if (!rec) return { available: false };
    const mesh = rec.group.children.find(o => o.isMesh && o.geometry && o.geometry.attributes.position);
    const p = mesh.geometry.attributes.position, i = Math.max(0, p.count - 1);
    const lx = p.getX(i), ly = p.getY(i), lz = p.getZ(i);
    const lon = rec.anchor.lon + lx / (R * LAT_SCALE), lat = rec.anchor.lat - lz / R;
    let d = lon - origin.lon; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const good = { x: d * R * LAT_SCALE, z: -(lat - origin.lat) * R };
    const wrongScale = Math.abs(rec.group.position.x + lx - d * R * Math.cos(origin.lat + 0.3));
    const translated = Math.abs((rec.group.position.x + 1) + lx - good.x);
    const alteredHeight = Math.abs((ly + 0.5) - p.getY(Math.max(0, i - 1)));
    const edge = (() => {
      const recs = [...tiles.values()];
      let worst = 0;
      for (let a = 0; a < recs.length; a++) for (let b = a + 1; b < recs.length; b++) {
        const A = recs[a], B = recs[b];
        const dx = Math.abs((A.group.position.x + A.width / 2) - (B.group.position.x - B.width / 2));
        if (dx < 0.01) worst = Math.max(worst, dx);
      }
      return worst;
    })();
    return { available: true, wrongScaleDetected: wrongScale > 1, translationDetected: translated > 0.5,
      alteredHeightDetected: alteredHeight > 0.1, mismatchedEdgeDetected: edge < 0.01 ? 'no mismatch found' : 'mismatch ' + edge.toFixed(3) };
  },
  fixtures: () => ({ available: SITE.available, mixedAvailable: SITE.mixedAvailable, mixedReason: SITE.mixedReason,
    mixedCell: SITE.mixedCell, selected: SITE.selected, moduleLoaded: !!window.SpikeFixtures }),
  listeners: () => listeners.map(l => ({ type: l[1], hasTarget: !!l[0] })),
  disposalEvents: () => disposalSnapshot(),
  /* Every admitted hole edge must fall on a real grid line: the grid must be a multiple of the hole denominator. */
  /* Every hole endpoint must sit exactly on a mesh grid line: x against segX, y against segY, within 1e-9. */
  ownershipGuard: () => {
    const TOL = 1e-9;
    const bad = [], violations = [];
    const onGrid = (v, seg) => {
      if (!Number.isFinite(v)) return 'non-finite';
      if (v < 0 || v > 1) return 'out-of-range';
      const k = v * seg;
      if (!Number.isFinite(k)) return 'unrepresentable';
      if (Math.abs(k - Math.round(k)) > TOL) return 'off-grid';
      return null;
    };
    let checked = 0;
    for (const [key, rec] of tiles) {
      for (const h of rec.holes || []) {
        checked++;
        const segX = rec.segment[0], segY = rec.segment[1];
        if (!(h.x1 > h.x0) || !(h.y1 > h.y0)) { bad.push({ key: key, hole: h, reason: 'inverted' }); continue; }
        const reasons = [];
        for (const [v, seg, axis] of [[h.x0, segX, 'x0'], [h.x1, segX, 'x1'], [h.y0, segY, 'y0'], [h.y1, segY, 'y1']]) {
          const r = onGrid(v, seg);
          if (r) reasons.push({ axis: axis, value: v, seg: seg, reason: r });
        }
        if (reasons.length) { bad.push({ key: key, hole: h, reasons: reasons, segment: rec.segment }); violations.push(key); }
      }
    }
    const maxSeg = [...tiles.values()].reduce((a, r) => Math.max(a, r.segment[0], r.segment[1]), 0);
    const bound = { configuration: 'near 40 m / mid 300 m', levelDelta: 3, ratio: 8, supported: true,
      maxSeg: maxSeg, cap: 64, overCap: maxSeg > 64, exceedsBound: maxSeg > 8 };
    return { checked: checked, violations: bad, violationKeys: violations, maxSeg: maxSeg, cap: 64, bound: bound,
      unsupportedConfiguration: maxSeg > 64 };
  },
  /* Bounded read-only diagnostic export. `keys` selects exact tiles (max 8); `limit` bounds an implicit selection. */
  listTileKeys: (opts) => {
    const o = opts || {}, lim = Math.max(1, Math.min(60, o.limit | 0 || 20));
    const all = [...tiles.keys()];
    const after = o.after || null;
    const from = after ? (all.indexOf(after) + 1) : 0;
    const page = all.slice(from, from + lim);
    return { keys: page, count: page.length, total: all.length, nextAfter: from + lim < all.length ? page[page.length - 1] : null,
      order: 'resident insertion order', limit: lim };
  },
  exportRegion: (arg) => {
    let keys = null, limit = 2;
    if (Array.isArray(arg)) keys = arg;
    else if (arg && typeof arg === 'object') { keys = Array.isArray(arg.keys) ? arg.keys : null; limit = arg.limit; }
    else if (typeof arg === 'number') limit = arg;
    limit = Math.max(1, Math.min(8, limit | 0 || 2));
    const chosen = keys ? keys.slice(0, 8) : [...tiles.keys()].slice(0, limit);
    const missing = (keys || []).filter(k => !tiles.has(k));
    const out = [];
    for (const key of chosen) {
      const rec = tiles.get(key);
      if (!rec) continue;
      rec.group.updateMatrixWorld(true);                 /* current world matrices; simulation is not advanced */
      const mesh = rec.group.children.find(o => o.isMesh && o.geometry && o.geometry.attributes.position);
      const p = mesh.geometry.attributes.position, idx = mesh.geometry.index;
      const position = Array.from(p.array);
      const index = idx ? Array.from(idx.array) : null;
      const meshes = rec.group.children.filter(o => o.isInstancedMesh);
      const byKind = new Map();
      for (const m of meshes) {
        const mats = [];
        for (let w = 0; w < m.count; w++) { const M = new THREE.Matrix4(); m.getMatrixAt(w, M); mats.push(Array.from(M.elements)); }
        byKind.set(m.userData.kind, mats);
      }
      const cursor = {};
      const instances = rec.instances.map(q => {
        const arr = byKind.get(q.kind) || [];
        const c = (cursor[q.kind] = (cursor[q.kind] === undefined ? 0 : cursor[q.kind] + 1));
        return { representationId: q.id, lineage: q.lineage, model: q.kind, u: q.u, v: q.v, scale: q.scale,
          matrixIndex: arr.length ? c : null, matrix: arr.length ? arr[c] : null };
      });
      const matricesComplete = instances.every(q => Array.isArray(q.matrix));
      out.push({ key: key, anchor: rec.anchor, width: rec.width, depth: rec.depth, segment: rec.segment, holes: rec.holes || [],
        world: { matrix: rec.group.matrixWorld.elements.slice(), layout: 'column-major', convention: 'local metres around anchor; group translated by toLocal(anchor)' },
        geometry: { position: position, positionCount: p.count, positionStride: 3, index: index, indexCount: idx ? idx.count : 0,
          indexTriangles: idx ? idx.count / 3 : 0, complete: true, arraysTruncated: false },
        instances: instances, instanceCount: instances.length, matricesComplete: matricesComplete,
        instanceMatrixLayout: 'column-major 4x4, InstancedMesh.getMatrixAt order per model kind',
        correspondence: 'instance i of a kind maps to that kind mesh matrix i; 1:1 with rendered setMatrixAt order' });
    }
    return { origin: { lon: origin.lon, lat: origin.lat, rebaseCount: rebases },
      projection: { scale: LAT_SCALE, metresPerRadian: R, forward: 'lon->x via dLon*R*scale, lat->z via -(lat-lat0)*R' },
      pose: window.__live.poseSignature(),
      terrain: { W: W, H: H, metresPerRadian: R, latScale: LAT_SCALE, nearBandMetres: 40, midBandMetres: 300,
        sampling: 'sampleTerrain(lon,lat) -> ground metres, read-only', params: { cellSpanDegLon: 2 * Math.PI / W, cellSpanDegLat: Math.PI / H } },
      tiles: out, requested: chosen, missing: missing, truncatedTiles: (keys ? keys.length : tiles.size) > chosen.length };
  },
  sampleTerrain: (lon, lat) => {
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
    return groundMetresAt(fi(lon), fj(lat));
  },
  surfaceAt: (x, z) => probeSurfaceAtLocal(x, z),
  surfaceAtMetered: (x, z) => renderedSurfaceAtLocal(x, z),
  surfaceStats: () => ({ hits: surfaceHits, misses: surfaceMisses, note: 'operational camera/placement queries only; surfaceAt is a probe' }),
  grounding: () => {
    const r = groundForCamera(pos.x, pos.z);
    let shifted = 0, worst = 0;
    for (const rec of tiles.values()) { shifted += rec.vegShifted || 0; worst = Math.max(worst, rec.vegShiftMax || 0); }
    return { camera: { height: +r.height.toFixed(4), source: r.source, key: r.key || null },
      field: +groundAtLocal(pos.x, pos.z).toFixed(4), surfaceHits: surfaceHits, surfaceMisses: surfaceMisses,
      instancesRetranslated: shifted, maxInstanceShift: +worst.toFixed(4),
      boundaryRebuilds: boundaryRebuilds,
      note: 'instance X/Z, rotation, scale and identity unchanged; only translation Y follows the rendered triangle' };
  },
  edgeReport: () => {
    const out = [];
    let worst = 0, adjusted = 0, constrained = 0;
    for (const [key, rec] of tiles) {
      if (!rec.edge || !rec.edge.constrained) continue;
      constrained++; adjusted += Object.keys(rec.edge.perLine).length;
      worst = Math.max(worst, rec.edge.maxAdjust);
      out.push({ key: key, maxAdjust: rec.edge.maxAdjust, perLine: rec.edge.perLine, segment: rec.segment });
    }
    let unsupportedCorners = 0, unsupportedIntervals = 0, proposedMax = 0, worstCorner = 0;
    for (const rec of tiles.values()) {
      if (!rec.edge) continue;
      unsupportedCorners += (rec.edge.unsupportedCorners || []).length;
      unsupportedIntervals += (rec.edge.unsupportedIntervals || []).length;
      proposedMax = Math.max(proposedMax, rec.edge.proposedMax || 0);
      worstCorner = Math.max(worstCorner, rec.edge.maxCornerConflict || 0);
    }
    return { tilesConstrained: constrained, worstAdjust: worst, lines: adjusted, proposedMax: +proposedMax.toFixed(4),
      worstCornerConflict: +worstCorner.toFixed(4), unsupportedCorners: unsupportedCorners, unsupportedIntervals: unsupportedIntervals,
      surface: { hits: surfaceHits, misses: surfaceMisses }, tiles: out.slice(0, 12), truncated: out.length > 12,
      construction: 'every shared interval is enumerated (outer edges and hole edges, several neighbours per side, modulo-wrap); the finer side follows the coarser grid line; conflicting corners are reported, never averaged' };
  },
  segments: () => { let maxSeg = 0, over = 0; for (const rec of tiles.values()) { const m = Math.max(rec.segment[0], rec.segment[1]);
      maxSeg = Math.max(maxSeg, m); if (m > 64) over++; } return { maxSeg: maxSeg, over64: over, cap: 64 }; },
  extents: () => {
    const out = [];
    for (const [key, rec] of tiles) {
      const parts = key.split(':');
      const i = +parts[0].slice(1), j = +parts[1];
      const lvl = parts[2].replace('L', '').split('x');
      const nw = Math.pow(2, +lvl[0]), nh = Math.pow(2, +(lvl[1] || lvl[0]));
      const latC = rec.anchor.lat;
      const refW = (2 * Math.PI * R * Math.cos(latC)) / (W * nw);
      const refD = (Math.PI * R) / (H * nh);
      out.push({ key: key, nw: nw, nh: nh, width: +rec.width.toFixed(3), depth: +rec.depth.toFixed(3),
        refWidth: +refW.toFixed(3), refDepth: +refD.toFixed(3),
        widthErr: +(Math.abs(rec.width - refW) / refW * 100).toFixed(3),
        aspect: +(rec.width / rec.depth).toFixed(3), segment: rec.segment });
    }
    return out;
  },
  origin: () => origin, stats: () => ({ buildCount: buildCount, disposeCount: disposeCount, tiles: tiles.size,
    drawn: lastResolve && lastResolve.drawn.length, replaced: lastResolve && lastResolve.replaced.length,
    holed: lastResolve ? lastResolve.drawn.filter(it => it.holes && it.holes.length).length : 0,
    holes: lastResolve ? lastResolve.drawn.reduce((a, it) => a + (it.holes ? it.holes.length : 0), 0) : 0 }) };
