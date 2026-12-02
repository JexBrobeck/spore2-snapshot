/* UI-001-P2 final validation (not a test, not committed): tombstone state machine, id guarantees,
 * death-source reconciliation, and the packed representation against real records.
 *
 *   NODE_PATH=... node tests/cal/final_validate.js ancient.s2w.txt
 *
 * Read-only on disk. Runs the fixture's planet forward in memory; writes nothing.
 */
'use strict';
const T = require('../lib.js');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const S = T.S, Saves = T.Saves;

const fx = process.argv[2] || 'ancient.s2w.txt';
const o = T.openFixture(fx);
const P = o.cur, W = P.W, H = P.H, N = P.N;
const out = {};
/* read the death counters before anything in this script removes a lineage, or the reading measures the diagnostic */
const countersAtOpen = { plants: P.extinct, fungi: P.fExtinct, animals: P.aExtinct };
const gz = s => zlib.gzipSync(Buffer.from(s)).length;
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
/* A planet reached more than once in the tree is written as {$id, $v}: new fields must go inside $v, or the codec
   decodes the wrapper and silently drops them. Measured the hard way — see the report. */
const planetOf = t => { const pl = t.system.bodies[t.cur].planet; return pl && pl.$v ? pl.$v : pl; };

/* ============ 2. the tombstone state machine, as specified ============ */
const CAP = 256, NAMECAP = 1024, NAMELOST = 512;
function makeLog(cap) {
  const tomb = [], nameLost = new Set();
  let dropped = 0, names = new Map(), namesDropped = 0;
  const states = new Map(); // id -> the strongest claim ever made about it
  function say(id, s) { if (!states.has(id) || rank(s) > rank(states.get(id))) states.set(id, s); }
  const rank = s => ({ never_recorded: 0, unknown: 1, evicted: 2, recorded: 3 }[s]);
  return {
    insert(id, why) { if (tomb.length >= cap) { const gone = tomb.shift(); dropped++; say(gone, 'unknown'); } tomb.push({ id, why }); say(id, 'evicted'); },
    name(id, n) { if (names.has(id)) return; if (names.size >= NAMECAP) { if (nameLost.size < NAMELOST) nameLost.add(id); else namesDropped++; say(id, 'unknown'); return; } names.set(id, n); },
    lookup(id) {
      if (tomb.some(t => t.id === id)) return 'evicted';
      if (names.has(id)) return 'unknown';
      if (nameLost.has(id)) return 'unknown';
      return 'never_recorded';
    },
    get dropped() { return dropped; }, get namesDropped() { return namesDropped; },
    get sizes() { return { tomb: tomb.length, nameLost: nameLost.size, names: names.size }; },
    states
  };
}
{
  const log = makeLog(CAP);
  for (let id = 1; id <= 300; id++) { log.name(id, 'L' + id); log.insert(id, 1); }
  const droppedId = 1, keptId = 300;
  out.tombstone = {
    cap: CAP, inserted: 300, dropped: log.dropped, sizes: log.sizes,
    newestStillEvicted: log.lookup(keptId) === 'evicted',
    oldestAfterOverflow: log.lookup(droppedId),
    neverNamed: log.lookup(9999),
    wronglyNeverRecorded: [...log.states.entries()].filter(([id, s]) => s === 'evicted' && log.lookup(id) === 'never_recorded').length,
    statesSeen: [...new Set(log.states.values())]
  };
}

/* ============ 3. id guarantees ============ */
{
  const all = [...P.species, ...P.fungi, ...P.animals];
  const ids = all.map(x => x.id);
  const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
  /* a real multi-lineage removal: find a cell whose dominant lineage has descendants, so the wipe has a subtree */
  const children = new Map();
  for (const sp of P.species) if (sp.parent) children.set(sp.parent, (children.get(sp.parent) || 0) + 1);
  let bestK = -1;
  for (let k = 0; k < N && bestK < 0; k++) {
    let top = null;
    for (const sp of P.species) { if (!sp.cover[k]) continue; if (!top || sp.cover[k] > top.cover[k]) top = sp; }
    if (top && children.get(top.id) && top.cover[k] > 0.02) bestK = k;
  }
  if (bestK < 0) for (let k = 0; k < N; k++) if (P.species.some(sp => sp.cover[k] > 0.02)) { bestK = k; break; }
  const before = P.species.map(sp => sp.id);
  const killed = P.killLineageAt(bestK);
  const after = P.species.map(sp => sp.id);
  const removed = before.filter(id => !after.includes(id));
  /* five save/load cycles */
  let q = P, cyclesOk = true, idsOk = true;
  for (let i = 0; i < 5; i++) {
    const prevIds = [...q.species, ...q.fungi, ...q.animals].map(x => x.id).sort((a, b) => a - b);
    q = T.roundTrip(q);
    const nowIds = [...q.species, ...q.fungi, ...q.animals].map(x => x.id).sort((a, b) => a - b);
    if (prevIds.length !== nowIds.length || prevIds.some((v, j) => v !== nowIds[j])) idsOk = false;
    if (!(q._spId >= Math.max(0, ...nowIds))) cyclesOk = false;
  }
  const maxAfter = Math.max(0, ...[...q.species, ...q.fungi, ...q.animals].map(x => x.id));
  const fresh = q.makeSpecies({ tOpt: 20, tW: 12 }, {}, 'broad', null);
  out.ids = {
    lineages: ids.length, duplicates: dup.length,
    multiRemoval: { names: killed.length, idsRemoved: removed.length, allDistinct: new Set(removed).size === removed.length, counterUnchanged: P._spId >= Math.max(...ids) },
    fiveCycles: { idsPreserved: idsOk, counterNotBehind: cyclesOk, maxId: maxAfter },
    freshAfterLoads: { id: fresh.id, aboveMax: fresh.id > maxAfter }
  };
}

/* ============ 4. death sources, reconciled ============ */
{
  const L = P.ledger || { n: 0, e: [] };
  const extinctEntries = L.e.filter(e => e.k === 'extinct');
  const namedAnimalIds = Object.keys(P.histNames || {}).filter(k => k[0] === 'a').map(k => +k.slice(1));
  const alive = new Set((P.animals || []).map(a => a.id));
  const dead = namedAnimalIds.filter(id => !alive.has(id));
  const entryIds = new Set(extinctEntries.map(e => e.p));
  out.deaths = {
    counters: { plants: countersAtOpen.plants, fungi: countersAtOpen.fungi, animals: countersAtOpen.animals, total: countersAtOpen.plants + countersAtOpen.fungi + countersAtOpen.animals },
    countersAfterDiagnosticKill: { plants: P.extinct, fungi: P.fExtinct, animals: P.aExtinct },
    deadAnimalIds: dead.length,
    extinctEntries: extinctEntries.length,
    entryYears: extinctEntries.map(e => e.y).sort((a, b) => a - b),
    unrecordedAnimalIds: dead.filter(id => !entryIds.has(id)),
    allDeadAnimalsNamed: dead.every(id => P.histNames['a' + id]),
    ledgerEverAdded: L.n, ledgerHeld: L.e.length, ledgerGap: L.n - L.e.length,
    plantAndFungusEntries: extinctEntries.filter(e => e.pn && (P.histNames['p' + e.p] === e.pn || P.histNames['f' + e.p] === e.pn)).length
  };
}

/* ============ 6. the packed representation, on real records ============ */
const OCC = 0.001, REC = 40;
function patches(c, conn) {
  const idx = new Map(), cells = [];
  for (let k = 0; k < N; k++) if (c[k] >= OCC && c[k] > 0) { idx.set(k, cells.length); cells.push(k); }
  const par = cells.map((_, i) => i);
  const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const uni = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) par[ra] = rb; };
  const at = (x, y) => { if (y < 0 || y >= H) return -1; const xx = ((x % W) + W) % W; return idx.has(y * W + xx) ? idx.get(y * W + xx) : -1; };
  for (const k of cells) {
    const me = idx.get(k), x = k % W, y = (k / W) | 0;
    const dirs = conn === 8 ? [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]] : [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx, dy] of dirs) { const j = at(x + dx, y + dy); if (j >= 0) uni(me, j); }
  }
  return { n: new Set(cells.map((_, i) => find(i))).size, cells: cells.length };
}
function shapeOf(cover, habCells) {
  let cells = 0, mass = 0, wsum = 0, cw = 0, sw = 0, latw = 0, latMin = 90, latMax = -90;
  for (let k = 0; k < N; k++) {
    const v = cover[k]; if (!(v > 0)) continue;
    mass += v;
    if (v >= OCC) cells++;
    const x = k % W, y = (k / W) | 0;
    const lon = ((x + 0.5) / W * 2 - 1) * Math.PI, lat = ((y + 0.5) / H - 0.5) * Math.PI;
    const w = v * Math.cos(lat);
    cw += w * Math.cos(lon) * 10000; sw += w * Math.sin(lon) * 10000; latw += w * lat; wsum += w;
    const deg = lat * 180 / Math.PI;
    if (deg < latMin) latMin = deg; if (deg > latMax) latMax = deg;
  }
  const cx = wsum ? cw / wsum / 10000 : 0, sx = wsum ? sw / wsum / 10000 : 0;
  const R = Math.min(1, Math.sqrt(cx * cx + sx * sx));
  return {
    cells, shareBp: Math.round(mass / habCells * 10000),
    cos: Math.round(cx * 10000), sin: Math.round(sx * 10000),
    lat: wsum ? Math.round((latw / wsum) * 180 / Math.PI * 100) : 0,
    latMin: wsum ? Math.round(latMin * 100) : 0, latMax: wsum ? Math.round(latMax * 100) : 0,
    lonSpread: Math.round(Math.min(360, Math.sqrt(-2 * Math.log(Math.max(R, 1e-12))) * 180 / Math.PI) * 10),
    patches: Math.min(255, patches(cover, 4).n), habCells
  };
}
const cols = {};
for (let r = 0; r < REC; r++) {
  P.runYears(1);
  const land = P.landTiles || N;
  for (const sp of [...P.species, ...P.fungi]) {
    if (!sp.cover) continue;
    const key = 'x' + sp.id;
    (cols[key] || (cols[key] = [])).push(shapeOf(sp.cover, P.fungi.includes(sp) ? N : land));
  }
}
const FIELDS16 = ['cells', 'shareBp', 'habCells', 'cos', 'sin', 'lat', 'latMin', 'latMax', 'lonSpread'];
function packList(list) {
  const o = {};
  for (const f of FIELDS16) o[f] = { $ta: f === 'cos' || f === 'sin' || f === 'lat' || f === 'latMin' || f === 'latMax' ? 'i16' : 'u16', d: b64(Int16Array.from(list.map(s => s[f]))) };
  o.patches = { $ta: 'u8', d: b64(Uint8Array.from(list.map(s => s.patches))) };
  return o;
}
function f32List(list) {
  const o = {};
  for (const f of FIELDS16.concat(['patches'])) o[f] = { $ta: 'f32', d: b64(Float32Array.from(list.map(s => s[f]))) };
  return o;
}
const fp = path.join(__dirname, '..', 'fixtures', fx);
let buf = fs.readFileSync(fp);
if (buf.slice(0, 4).toString() === 'S2W:') buf = Buffer.from(buf.toString().slice(4).trim(), 'base64');
const treeText = buf[0] === 0x1f ? zlib.gunzipSync(buf).toString() : buf.toString();
const base = gz(treeText);
const build = enc => {
  const t = JSON.parse(treeText), p = planetOf(t);
  const c = {}; for (const [k, v] of Object.entries(cols)) c[k] = enc(v);
  p.histShape = { v: 1, firstYear: P.year, firstGeo: P.geoYears || 0, cols: c };
  return { text: JSON.stringify(t), tree: t };
};
const packed = build(packList), f32 = build(f32List);
const gzPacked = gz(packed.text), gzF32 = gz(f32.text);

/* boundaries, saturation, round trip, malformed */
let rows = 0;
const bounds = { cellsOver: 0, shareOver: 0, latOut: 0, spreadOut: 0, neg: 0, saturating: 0 };
for (const list of Object.values(cols)) for (const s of list) {
  rows++;
  if (s.cells > N) bounds.cellsOver++;
  if (s.shareBp > 10000) bounds.shareOver++;
  if (Math.abs(s.latMin) > 9000 || Math.abs(s.latMax) > 9000) bounds.latOut++;
  if (s.lonSpread > 3600) bounds.spreadOut++;
  if (s.cells < 0 || s.shareBp < 0) bounds.neg++;
  if (s.patches === 255) bounds.saturating++;
}
/* saturation: 300 isolated cells must give 255 */
function satTest(n) {
  const c = new Float32Array(N);
  for (let k = 0; k < n; k++) c[k * 2] = 1; /* every other cell: n isolated patches, nothing touching */
  let occ = 0;
  for (let k = 0; k < N; k++) if (c[k] > 0) occ++;
  const raw = patches(c, 4).n;
  return { occupied: occ, patchesRaw: raw, stored: Math.min(255, raw) };
}
/* round trip through the save code */
const restored = (() => {
  const t = packed.tree, back = Saves.fromTree(JSON.parse(JSON.stringify(t)), []);
  const p = back.system.bodies[back.cur].planet;
  let same = 0, tested = 0, present = 0, rowsChecked = 0;
  if (p.histShape && p.histShape.cols) present = 1;
  for (const [k, v] of Object.entries(p.histShape ? p.histShape.cols : {})) for (const f of Object.keys(v)) {
    tested++;
    const got = v[f], want = cols[k].map(s => s[f]);
    if (got && got.length === want.length && want.every((x, i) => got[i] === x)) { same++; rowsChecked += got.length; }
  }
  return { entryPresent: present, arrays: tested, identical: same, rowsChecked };
})();
/* malformed: a truncated payload and an unknown type name */
const malformed = {};
try {
  const t = JSON.parse(JSON.stringify(packed.tree));
  const one = Object.values(planetOf(t).histShape.cols)[0];
  one.cells.d = one.cells.d.slice(0, 6);
  Saves.fromTree(t, []);
  malformed.truncated = 'accepted (BAD)';
} catch (e) { malformed.truncated = e.message; }
try {
  const t = JSON.parse(JSON.stringify(packed.tree));
  const one = Object.values(planetOf(t).histShape.cols)[0];
  one.cells.$ta = 'u24';
  Saves.fromTree(t, []);
  malformed.badType = 'accepted (BAD)';
} catch (e) { malformed.badType = e.message; }

out.packed = {
  records: REC, rows, rawBytes: rows * 19,
  gzip: { base, packed: gzPacked, packedDelta: gzPacked - base, f32Delta: gzF32 - base, sameRecords: true },
  maxByField: Object.fromEntries([...FIELDS16, 'patches'].map(f => [f, Math.max(...Object.values(cols).flat().map(s => s[f]))])),
  minByField: Object.fromEntries([...FIELDS16, 'patches'].map(f => [f, Math.min(...Object.values(cols).flat().map(s => s[f]))])),
  bounds, saturation: { at255: satTest(255), at300: satTest(300) }, roundTrip: restored, malformed
};

/* worst-case storage of the archive under the specified caps */
{
  const worst = {
    tomb: { entries: 256, bytesPer: 7, total: 256 * 7 },
    nameLost: { entries: 512, bytesPer: 4, total: 512 * 4 },
    names: { entries: 1024, bytesPer: 16, total: 1024 * 16 },
    counters: { entries: 10, bytesPer: 8, total: 80 }
  };
  worst.total = Object.values(worst).reduce((s, x) => s + x.total, 0);
  const t = JSON.parse(treeText), p = planetOf(t);
  p.deadLines = {
    tomb: { id: Array.from({ length: 256 }, (_, i) => i), why: Array.from({ length: 256 }, () => 1), seq: Array.from({ length: 256 }, (_, i) => i) },
    nameLost: Array.from({ length: 512 }, (_, i) => i),
    dropped: 0, droppedProtected: 0, deathsTotal: 0, deathsRecorded: 0, deathsRetained: 0, deathsEvicted: 0, tombDropped: 0
  };
  worst.gzipDeltaMax = gz(JSON.stringify(t)) - base;
  out.archiveWorstCase = worst;
}

console.log(JSON.stringify(out, null, 2));
