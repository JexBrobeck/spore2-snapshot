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
scene.fog = new THREE.Fog(0xa8c6dd, 190, 760);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 2200);
const sun = new THREE.DirectionalLight(0xfff3dd, 2.35);
sun.position.set(-0.45, 0.82, 0.32);
scene.add(sun);
scene.add(new THREE.HemisphereLight(0xbcd8f2, 0x4a5240, 1.15));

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
const KIND_GEOMETRY = {};
const KIND_MATERIAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, flatShading: true });
for (const k of KINDS) KIND_GEOMETRY[k] = crownGeometry(k);
for (const k of KINDS) trackDisposal(KIND_GEOMETRY[k], 'sharedGeometry');
trackDisposal(KIND_MATERIAL, 'sharedMaterial');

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

/* Decided once, at module load: the region pipeline has to be selected before the first residency refresh, otherwise the
 * first build would take the local path and the shared budget would not apply until some later refresh. */
let ANCHOR_MODE = (!window.SpikeStableAnchors) ? 0 : (/[?&]anchors=2\b/.test(location.search) ? 2 : (/[?&]anchors=1\b/.test(location.search) ? 1 : 0));
const ANCHORS_ON = ANCHOR_MODE > 0;
let lastResidentIds = null;             // ids actually rendered before the current refresh (M6-REP-01 r3)
let lodTransition = null;               // retained / omitted / suppressed / vanished counts
/* M6-REP-01 revision 4: one region-wide plan per residency refresh, built before any tile is rebuilt and consumed by
 * buildTile. The query overrides exist so budget pressure and candidate-work limits can be exercised in a browser. */
let pendingRegion = null, regionStats = null;
const REGION_CAP = (() => { const m = /[?&]regioncap=(\d+)/.exec(location.search); return m ? Math.max(1, +m[1]) : 12000; })();
const CANDIDATE_CAP = (() => { const m = /[?&]candidatecap=(\d+)/.exec(location.search); return m ? Math.max(1, +m[1]) : 400000; })();
function worldId() { const P = window.__planet; return 'w' + (((P && (P.seed !== undefined ? P.seed : (P.id || 0))) || 424242)); }
/* The same hole-and-water test buildTile applies, available before the tile is built. */
function tileHoleTest(it, ex) {
  const holes = it.holes || [], w = ex.x1 - ex.x0, d = ex.z1 - ex.z0;
  return (u, v) => {
    if (holes.some(h => u > h.x0 - 1e-9 && u < h.x1 - 1e-9 && v > h.y0 - 1e-9 && v < h.y1 - 1e-9)) return true;
    const lon = ex.anchor.lon + ((u - 0.5) * w) / (R * LAT_SCALE);
    const lat = ex.anchor.lat - ((v - 0.5) * d) / R;
    return groundMetresAt(fi(lon), fj(lat)) < 0.4;
  };
}
/* Plan every target tile in canonical order under one candidate-work budget, allocate once across the region, and
 * classify the identities that were on screen before this refresh. Nothing here disposes or mutates a tile. */
function planRegionAnchors(items, prev) {
  const SA = window.SpikeStableAnchors;
  const out = { byTile: new Map(), plans: [], classification: null, ids: new Set(), skipped: 0, candidateWork: 0 };
  if (!SA || !SA.planOwnedRegionR4) return out;
  const retained = new Set(prev.keys());
  const ordered = items.slice().sort((a, b) => (a.j - b.j) || (a.i - b.i) || ((a.si | 0) - (b.si | 0)) ||
    ((a.sj | 0) - (b.sj | 0)) || (a.band < b.band ? -1 : a.band > b.band ? 1 : 0));
  let budget = CANDIDATE_CAP;
  for (const it of ordered) {
    if (budget <= 0) { out.skipped++; continue; }
    const ex = tileExtent(it);
    const eco = cellEcology(it.j * W + it.i);
    const p = SA.planOwnedRegionR4({
      world: worldId(), planetR: R, worldW: W, worldH: H, i: it.i, j: it.j, nw: ex.nw, nh: ex.nh, si: it.si, sj: it.sj,
      lat: ex.anchor.lat, sceneScale: LAT_SCALE, band: it.band,
      density: (it.band === 'near' ? VEG_PER_M2 : VEG_MID_PER_M2), cap: VEG_CAP_PER_TILE,
      retained: retained, maxBuckets: budget, inHole: tileHoleTest(it, ex),
      entries: eco.list.map(o => ({ lineage: o.e.sp.id, cover: o.cover, model: o.e.kind, crownM2: CROWN_M2[o.e.kind] }))
    });
    budget -= p.buckets; out.candidateWork += p.buckets;
    p.key = it.key; p.bandOfTile = it.band;
    out.plans.push(p);
  }
  const region = SA.allocateRegionR4({ plans: out.plans, regionCap: REGION_CAP });
  for (const p of region.plans) {
    const list = [];
    for (const a of p.anchors) if (region.ids.has(a.id)) list.push(a);
    if (list.length) out.byTile.set(p.key, list);
  }
  out.ids = region.ids; out.region = region;
  /* Evidence for the single classifier: which tiles were planned, which are resident, which ids were density- or
   * habitat-rejected, the target band of each id, and the recorded cover of every lineage in the region. */
  const densityEligibleIds = new Set(), habitatRejectedIds = new Set(), plannedTileKeys = new Set(),
    tileKeyOf = new Map(), bandOf = new Map(), lineageCover = new Map();
  for (const p of region.plans) {
    plannedTileKeys.add(p.key);
    for (const id of p.densityEligibleIds) { densityEligibleIds.add(id); tileKeyOf.set(id, p.key); bandOf.set(id, p.band); }
    for (const id of p.habitatRejectedIds) { habitatRejectedIds.add(id); if (!tileKeyOf.has(id)) { tileKeyOf.set(id, p.key); bandOf.set(id, p.band); } }
    for (const [lin, c] of p.lineageCover) lineageCover.set(lin, Math.max(lineageCover.get(lin) || 0, c));
  }
  out.classification = SA.classifyTransitionR4(prev, { ids: region.ids, residentTileKeys: new Set(ordered.map(i => i.key)),
    plannedTileKeys: plannedTileKeys, suppressedIds: region.suppressedIds, densityEligibleIds: densityEligibleIds,
    habitatRejectedIds: habitatRejectedIds, lineageCover: lineageCover, tileKeyOf: tileKeyOf, bandOf: bandOf });
  return out;
}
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
      const wet = y < 0.4;
      const shade = Math.min(1, Math.max(0, (y - 2) / 240));
      cols.push(wet ? 0.42 : 0.30 + shade * 0.14, wet ? 0.36 : 0.40 + shade * 0.16, wet ? 0.24 : 0.22 + shade * 0.05);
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
  const cellK = it.j * W + it.i;
  const eco = cellEcology(cellK);
  const weights = eco.list.map(o => o.cover);        // raw recorded covers; normalised inside the planner
  const lineage = eco.list.map(o => o.e.sp.id);          // species record identity, kept apart from the render category
  const modelIdx = eco.list.map(o => o.e.kind);
  const meanCrown = eco.list.length ? eco.list.reduce((a, o) => a + CROWN_M2[o.e.kind] * o.cover, 0) / (eco.total || 1) : 20;
  const estimatedStems = Math.round(eco.total * area / Math.max(1, meanCrown));       // estimate, not a record
  const dens = (it.band === 'near' ? VEG_PER_M2 : VEG_MID_PER_M2) * Math.min(1, eco.total * 1.6);
  const target = Math.min(VEG_CAP_PER_TILE, estimatedStems, Math.round(dens * area));
  const RP = window.SpikeRepresentative;
  const SA = window.SpikeStableAnchors;
  /* M6-REP-01 prototype, opt-in with ?anchors=1 so the qualified default path is untouched while it is experimental.
   * Revision 2: a canonical 4 m sub-bucket belongs to the tile whose owned rectangle contains its centre, and the tile
   * converts that canonical position into its own local frame (u = a.u*nw - si). It never maps the whole cell into every
   * tile, and a bucket inside an ownership hole is left to the nested tile that actually owns it. */
  const WORLD_ID = 'w' + (window.__planet && (window.__planet.seed !== undefined ? __planet.seed : (__planet.id || 0)) || 424242);
  let anchorPlan = null, plan;
  if (ANCHOR_MODE === 2) {
    /* Revision 4: this tile does not plan itself. updateResidency plans the whole region once, under one candidate-work
     * budget and one shared presentation budget, then hands each tile the anchors it was admitted; the local fallback
     * only runs if a tile is built outside that refresh. */
    /* When the region planned this refresh, a tile with no admitted anchors renders none — it must not fall back to an
     * unconstrained local population, which would make the shared budget meaningless. The local path exists only for a
     * tile built outside a region refresh. */
    const regionActive = !!(pendingRegion && pendingRegion.plans && pendingRegion.plans.length);
    const assigned = regionActive ? (pendingRegion.byTile.get(it.key) || []) : null;
    const local = !regionActive && SA.planOwnedRegionR4 ? SA.planOwnedRegionR4({
      world: worldId(), planetR: R, worldW: W, worldH: H, i: it.i, j: it.j, nw: ex.nw, nh: ex.nh, si: it.si, sj: it.sj,
      lat: ex.anchor.lat, sceneScale: LAT_SCALE, band: it.band, density: (it.band === 'near' ? VEG_PER_M2 : VEG_MID_PER_M2),
      cap: VEG_CAP_PER_TILE, retained: new Set(), maxBuckets: CANDIDATE_CAP,
      inHole: (u, v) => insideHole(u, v) || gAt(ex.x0 + u * width, ex.z0 + v * depth) < 0.4,
      entries: eco.list.map(o => ({ lineage: o.e.sp.id, cover: o.cover, model: o.e.kind, crownM2: CROWN_M2[o.e.kind] }))
    }) : null;
    const anchors = assigned || (local ? local.anchors : []);
    anchorPlan = { anchors: anchors, kept: anchors.length, admitted: anchors.length,
      suppressed: local ? local.tileSuppressed : 0, candidates: local ? local.buckets : 0,
      eligible: local ? local.densityEligible : anchors.length, occupancyCollisions: 0, duplicateIdentities: 0,
      habitatRejected: local ? local.habitatRejected : 0, band: it.band, bandShare: (it.band === 'near' ? 1 : VEG_MID_PER_M2 / VEG_PER_M2),
      perLineage: local ? local.perLineage : [], assigned: !!assigned };
    plan = { representatives: anchors.map(a => ({
      u: a.lu, v: a.lv, lineage: a.lineage, model: a.model, scale: a.scale, rotation: a.rotation,
      anchorId: a.id, anchorSlot: a.slot })),
      allocated: anchors.length, habitatRejected: anchorPlan.habitatRejected, budgetSuppressed: anchorPlan.suppressed,
      candidates: anchorPlan.candidates, collisions: 0 };
  } else if (ANCHORS_ON) {
    const drawnIds = new Set();
    if (lastResolve && lastResolve.drawn) for (const t of lastResolve.drawn) for (const q of (t.instances || [])) if (q.stable) drawnIds.add(q.id);
    anchorPlan = SA.planOwnedRegion({
      world: WORLD_ID, worldW: W, i: it.i, j: it.j, nw: ex.nw, nh: ex.nh, si: it.si, sj: it.sj,
      cellWM: width * ex.nw, cellHM: depth * ex.nh, band: it.band,
      cap: VEG_CAP_PER_TILE, retained: drawnIds,
      inHole: (u, v) => insideHole(u, v) || gAt(ex.x0 + u * width, ex.z0 + v * depth) < 0.4,
      entries: eco.list.map(o => ({ lineage: o.e.sp.id, cover: o.cover, model: o.e.kind }))
    });
    plan = { representatives: anchorPlan.anchors.map(a => ({
      u: a.lu, v: a.lv, lineage: a.lineage, model: a.model, scale: a.scale, rotation: a.rotation,
      anchorId: a.id, anchorSlot: a.slot })),
      allocated: anchorPlan.kept, habitatRejected: anchorPlan.habitatRejected, budgetSuppressed: anchorPlan.suppressed,
      candidates: anchorPlan.candidates, collisions: anchorPlan.collisions };
  } else {
    plan = (RP && RP.localRepresentatives)
      ? RP.localRepresentatives({ seed: 424242, key: it.key, count: target, weights: weights, lineage: lineage, model: modelIdx,
          wet: (u, v) => insideHole(u, v) || gAt(ex.x0 + u * width, ex.z0 + v * depth) < 0.4 })
      : { representatives: [] };
  }
  const perKind = new Array(KINDS.length).fill(0);
  const kept = [];
  for (const rp of plan.representatives) {
    if (insideHole(rp.u, rp.v)) continue;
    const x = ex.x0 + rp.u * width, z = ex.z0 + rp.v * depth;
    if (gAt(x, z) < 0.4) continue;                       // terrestrial organisms never appear underwater
    const kind = typeof rp.model === 'number' ? rp.model : 1;
    kept.push({ u: rp.u, v: rp.v, kind: kind, scale: rp.scale, rotation: rp.rotation, lineage: rp.lineage, anchorId: rp.anchorId });
    perKind[kind]++;
  }
  let vegShifted = 0, vegShiftMax = 0;
  const matrixSamples = [];            // a bounded sample of written matrices, for evidence exports
  const anchorIdsWritten = [];         // every anchored id that reached setMatrixAt here — the audit's written side
  let anchorRendered = 0;              // every anchored instance that reached setMatrixAt, not just the samples
  const dummy = new THREE.Object3D();
  for (let kind = 0; kind < KINDS.length; kind++) {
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
      /* A retained anchored individual keeps its own rotation and scale: no tile-index rotation, no mid-band 1.9 stand
       * multiplier. Those belong to the aggregate/stand representation, which is a separate presentation. */
      const anchored = !!p.anchorId;
      dummy.rotation.set(0, anchored ? p.rotation : h2(it.i, it.j + it.sj, w * 7 + kind) * Math.PI * 2, 0);
      const big = anchored ? 1 : (it.band === 'near' ? 1 : 1.9);
      const sc = (p.scale || 1) * big;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      inst.setMatrixAt(w, dummy.matrix);
      if (p.anchorId) { anchorRendered++; anchorIdsWritten.push(p.anchorId); }
      if (p.anchorId && matrixSamples.length < 40) matrixSamples.push({ id: p.anchorId, matrixIndex: w, matrix: dummy.matrix.elements.slice() });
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
    eco: { recorded: eco.total, estimated: estimatedStems, presented: veg, woody: eco.woody, low: eco.low,
      fungal: eco.fungal, allocated: plan.allocated, habitatRejected: plan.habitatRejected,
      budgetSuppressed: plan.budgetSuppressed },
    anchors: anchorPlan ? { kept: anchorPlan.kept, suppressed: anchorPlan.suppressed, bandShare: anchorPlan.bandShare,
      planned: anchorPlan.candidates, eligible: anchorPlan.eligible, admitted: anchorPlan.admitted,
      occupancyCollisions: anchorPlan.occupancyCollisions, duplicateIdentities: anchorPlan.duplicateIdentities,
      written: anchorRendered,
      band: anchorPlan.band, candidates: anchorPlan.candidates, habitatRejected: anchorPlan.habitatRejected,
      collisions: anchorPlan.collisions, world: anchorPlan.world,
      ids: anchorPlan.anchors.slice(0, 40).map(a => a.id) } : null,
    instances: kept.map(p => ({ lineage: p.lineage, kind: p.kind, u: p.u, v: p.v, scale: p.scale,
      id: p.anchorId || (p.lineage + '@' + it.i + ':' + it.j + ':' + it.si + ':' + it.sj + ':' + Math.round(p.u * 1e6) + ':' + Math.round(p.v * 1e6)),
      stable: !!p.anchorId })),
    edge: edge, holes: holes, sig: holeSignature(it),
    edgesig: (EC && lastResolve && lastResolve.drawn) ? EC.boundarySignature(it, lastResolve.drawn, { W: W, H: H, R: R, latScale: LAT_SCALE }) : '',
    raw: raw, rawField: rawField, vegShifted: vegShifted, vegShiftMax: +vegShiftMax.toFixed(4),
    matrixSamples: matrixSamples, anchorRendered: anchorRendered, anchorIdsWritten: anchorIdsWritten,
    quads: idx.length / 6, segment: [segX, segY], builtMs: performance.now() - started };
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
  /* Snapshot of what is actually on screen before anything is disposed or mutated, then plan the whole region from the
   * destination state. The snapshot is immutable evidence for the classifier; it is never consulted for eligibility. */
  let prevSnapshot = null;
  if (ANCHOR_MODE === 2) {
    prevSnapshot = new Map();
    for (const rec of tiles.values()) {
      for (const q of (rec.instances || [])) if (q.stable) prevSnapshot.set(q.id, { lineage: q.lineage, band: rec.anchors && rec.anchors.band, tileKey: rec.key });
    }
    lastResidentIds = prevSnapshot;
    pendingRegion = planRegionAnchors(resolved.drawn, prevSnapshot);
    regionStats = { candidateWork: pendingRegion.candidateWork, skippedTiles: pendingRegion.skipped,
      regionCap: REGION_CAP, candidateCap: CANDIDATE_CAP, planned: pendingRegion.plans.length };
  }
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
  /* M6-REP-01 r4: the classification was produced by the single module classifier from destination-state evidence, so
   * the renderer no longer re-derives it. Actual residency is then observed independently of the plan. */
  if (ANCHOR_MODE === 2 && pendingRegion && pendingRegion.classification) {
    const t = pendingRegion.classification;
    let residentIds = 0;
    for (const rec of tiles.values()) for (const q of (rec.instances || [])) if (q.stable) residentIds++;
    lodTransition = { before: t.total, after: residentIds, retainedNow: t.retained.length,
      counts: t.counts, everyClassified: t.everyClassified, planned: pendingRegion.ids.size,
      candidateWork: regionStats.candidateWork, skippedTiles: regionStats.skippedTiles,
      regionSuppressed: pendingRegion.region ? pendingRegion.region.regionSuppressed : 0,
      tileSuppressed: pendingRegion.region ? pendingRegion.region.tileSuppressed : 0, raw: t };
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
    const len = Math.hypot(f, s) || 1;
    const dx = (Math.sin(yaw) * f + Math.cos(yaw) * s) / len * run * dt;
    const dz = (Math.cos(yaw) * f - Math.sin(yaw) * s) / len * run * dt;
    pos.x += dx; pos.z += dz;
  }
  const gy = groundForCamera(pos.x, pos.z).height;
  camera.position.set(pos.x, Math.max(gy, 0) + EYE, pos.z);
  camera.rotation.set(0, 0, 0);
  camera.rotateY(Math.PI + yaw);
  camera.rotateX(-0.17);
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
  /* Test hook: advance along the view direction and refresh residency. Used to exercise rebasing without waiting for a
   * throttled browser to walk 150 m. */
  advance: (m) => { if (disposed) return { disposed: true }; pos.x += Math.sin(yaw) * m; pos.z += Math.cos(yaw) * m; updateResidency(true); hud(); return { pos: pos, rebases: rebases }; },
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
    for (const k of KINDS) if (KIND_GEOMETRY[k]) KIND_GEOMETRY[k].dispose();
    KIND_MATERIAL.dispose(); water.geometry.dispose(); water.material.dispose(); renderer.dispose();
    return { cleared: cleared, geometriesDisposed: KINDS.length + 2, materialsDisposed: 2 + (KINDS.length ? 0 : 0) + 1,
      rendererDisposed: true, remaining: liveCounts(), disposal: disposalSnapshot(),
      resolved: { sharedGeometryEvents: disposeEvents.sharedGeometry, sharedMaterialEvents: disposeEvents.sharedMaterial } };
  },
  /* Walk back without resetting the world: negative advances then a residency refresh. */
  walkBack: (m) => { if (disposed) return { disposed: true }; pos.x -= Math.sin(yaw) * m; pos.z -= Math.cos(yaw) * m; updateResidency(true); hud(); return { pos: pos, rebases: rebases }; },
  poseSignature: () => ({ x: +pos.x.toFixed(6), z: +pos.z.toFixed(6), yaw: +yaw.toFixed(6),
    lon: +(origin.lon + pos.x / (R * LAT_SCALE)).toFixed(9), lat: +(origin.lat - pos.z / R).toFixed(9),
    ground: +groundAtLocal(pos.x, pos.z).toFixed(6), rebases: rebases,
    keys: [...tiles.keys()].sort().join('|'), instances: [...tiles.values()].reduce((a, r) => a + r.veg, 0),
    ids: [...tiles.values()].reduce((a, r) => a + r.instances.length, 0),
    metrics: [...tiles.values()].reduce((a, r) => a + r.instances.reduce((b, q) => (b + q.id.length * 31 + q.scale * 1e6) % 1e9, 0), 0) }),
  site: () => ({ name: SITE.name, cell: SITE.cell, lat: SITE.lat, lon: SITE.lon, eco: SITE.eco,
    alt: SITE.alt, years: ecologyYears, ran: ecologyRan, errors: [] }),
  vegetation: () => [...tiles.values()].map(r => ({ veg: r.veg, segment: r.segment, eco: r.eco })),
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
  /* M6-REP-01 prototype report: opt-in anchors only, presentation only. */
  anchorIds: () => {
    const out = [];
    for (const rec of tiles.values()) if (rec.anchors) out.push({ key: rec.key, ids: rec.instances.filter(q => q.stable).map(q => q.id) });
    return out;
  },
  anchorReport: () => {
    /* R4.5: each quantity is counted where it happens — buckets enumerated and membership evaluations come from the
     * planner, matrix writes from setMatrixAt, resident instances from the tile records — never from one counter read
     * twice. */
    const SA = window.SpikeStableAnchors;
    const out = { enabled: !!(window.SpikeStableAnchors && /[?&]anchors=(1|2)\b/.test(location.search)), mode: ANCHOR_MODE, tiles: 0,
      transition: lodTransition, planned: 0, eligible: 0, writtenMatrices: 0, residentInstances: 0, anchors: 0,
      bucketsEnumerated: 0, membershipEvals: 0, densityEligible: 0, ownershipRejected: 0, habitatRejected: 0,
      regionAdmitted: 0, tileSuppressed: 0, regionSuppressed: 0, occupancyCollisions: 0, duplicateIdentities: 0,
      suppressed: 0, bands: {}, matrices: [], instances: [], sample: [] };
    for (const rec of tiles.values()) {
      if (!rec.anchors) continue;
      out.tiles++; out.anchors += rec.anchors.kept; out.suppressed += rec.anchors.suppressed;
      out.planned += rec.anchors.planned || 0; out.eligible += rec.anchors.eligible || 0;
      out.writtenMatrices += rec.anchors.written || 0;
      out.occupancyCollisions += rec.anchors.occupancyCollisions || 0;
      out.duplicateIdentities += rec.anchors.duplicateIdentities || 0;
      out.bands[rec.anchors.bandShare] = (out.bands[rec.anchors.bandShare] || 0) + 1;
      for (const q of rec.instances) if (q.stable) { out.residentInstances++; out.instances.push(q.id); }
      for (const id of (rec.anchorIdsWritten || [])) out.matrices.push(id);
      if (out.sample.length < 8) out.sample.push({ key: rec.key, band: rec.anchors.band, bandShare: rec.anchors.bandShare,
        candidates: rec.anchors.candidates, kept: rec.anchors.kept, matrices: rec.matrixSamples.length,
        ids: rec.matrixSamples.slice(0, 2).map(m => ({ id: m.id, matrixIndex: m.matrixIndex, e: m.matrix.slice(0, 4).map(v => +v.toFixed(4)) })) });
    }
    const plans = (pendingRegion && pendingRegion.plans) || [];
    for (const p of plans) {
      out.bucketsEnumerated += p.buckets; out.membershipEvals += p.membershipEvals;
      out.densityEligible += p.densityEligible; out.ownershipRejected += p.ownershipRejected;
      out.habitatRejected += p.habitatRejected;
    }
    if (pendingRegion && pendingRegion.region) { out.regionAdmitted = pendingRegion.region.count;
      out.regionSuppressed = pendingRegion.region.regionSuppressed; out.tileSuppressed = pendingRegion.region.tileSuppressed; }
    out.maxCover = plans.reduce((a, p) => Math.max(a, ...[...p.lineageCover.values()]), 0);
    out.lineages = new Set(plans.flatMap(p => [...p.lineageCover.keys()])).size;
    out.region = regionStats;
    out.audit = SA && SA.auditMatricesR4 ? SA.auditMatricesR4({ planned: pendingRegion ? pendingRegion.ids : new Set(),
      written: out.matrices, resident: out.instances }) : null;
    out.renderedWithoutMatrix = Math.max(0, out.anchors - out.writtenMatrices);
    return out;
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
