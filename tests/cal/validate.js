/* UI-001-P2 validation (not a test, not committed): ledger retention, the four unaccounted animal deaths,
 * the id allocator across save/load, and the cost of a real 40-record ring.
 *
 *   NODE_PATH=... node tests/cal/validate.js ancient.s2w.txt
 *
 * Read-only on disk. It runs the fixture's planet forward in memory (the tests do this constantly) and writes nothing.
 */
'use strict';
const T = require('../lib.js');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const Saves = T.Saves;

const fx = process.argv[2] || 'ancient.s2w.txt';
const o = T.openFixture(fx);
const P = o.cur, W = P.W, H = P.H, N = P.N;
const out = { fixture: fx, map: `${W}x${H}` };

/* ---------- 1. ledger retention: what the ledger holds against what it ever held ---------- */
const L = P.ledger || { n: 0, e: [] };
const kinds = {};
for (const e of L.e) kinds[e.k] = (kinds[e.k] || 0) + 1;
const years = L.e.map(e => e.y);
out.ledger = {
  everAdded: L.n, held: L.e.length, gap: L.n - L.e.length,
  extinctHeld: kinds.extinct || 0,
  yearRange: years.length ? [Math.min(...years), Math.max(...years)] : null,
  planetYear: P.year, keepYears: 200, cap: 3000,
  trimmedByCap: L.n > L.e.length && (Math.min(...years) > P.year - 200)
};

/* ---------- 2. the animal deaths the ledger does not name ---------- */
const extinct = new Map();
for (const e of L.e) if (e.k === 'extinct' && e.p !== undefined) extinct.set(e.p, e);
/* an animal that is named in histNames but is not alive now is dead, whether or not it is in the 40-record ring */
const lastSeen = new Map();
for (const row of P.hist || []) for (const id in row.a) lastSeen.set(+id, row.y);
const aliveNow = new Set((P.animals || []).map(a => a.id));
const everNamed = Object.keys(P.histNames || {}).filter(k => k[0] === 'a').map(k => +k.slice(1));
const deadNamed = everNamed.filter(id => !aliveNow.has(id));
const recorded = deadNamed.filter(id => extinct.has(id));
const unrecorded = deadNamed.filter(id => !extinct.has(id));
out.animalDeaths = {
  everNamed, aliveNow: aliveNow.size, deadNamed: deadNamed.length,
  aExtinctCounter: P.aExtinct, extinctEntriesHeld: extinct.size,
  recorded: recorded.length, unrecorded: unrecorded.length,
  extinctEntryYears: [...extinct.values()].map(e => e.y).sort((a, b) => a - b),
  unrecordedDetail: unrecorded.map(id => ({
    id, name: P.histNames['a' + id], lastSeenInWindow: lastSeen.has(id) ? lastSeen.get(id) : null
  })),
  ledgerTrimmed: L.n > L.e.length
};

/* ---------- 3. the allocator: one id space, and it survives save/load ---------- */
const all = [...P.species, ...P.fungi, ...P.animals];
const ids = all.map(x => x.id);
const maxId = Math.max(0, ...ids);
const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
const q = T.roundTrip(P);
const qAll = [...q.species, ...q.fungi, ...q.animals];
const qMax = Math.max(0, ...qAll.map(x => x.id));
const qCounterOnLoad = q._spId; /* read BEFORE creating anything, or the reading measures our own call */
const fresh = q.makeSpecies({ tOpt: 20, tW: 12 }, {}, 'broad', null);
out.allocator = {
  lineages: ids.length, maxId, counter: P._spId, duplicates: dup.length,
  counterAboveMax: P._spId >= maxId,
  afterLoad: { counterOnLoad: qCounterOnLoad, maxId: qMax, sameCounter: qCounterOnLoad === P._spId, idsPreserved: qAll.length === all.length },
  freshIdAfterLoad: fresh.id, freshAboveMax: fresh.id > qMax, freshIsNext: fresh.id === qMax + 1
};

/* ---------- 4. a real 40-record ring, packed exactly as specified, and what it costs ---------- */
function patches(c, occ, conn) {
  const idx = new Map(), cells = [];
  for (let k = 0; k < N; k++) if (c[k] >= occ && c[k] > 0) { idx.set(k, cells.length); cells.push(k); }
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

const OCC = 0.001;
function shapeOf(cover, habCells) {
  let cells = 0, mass = 0, wsum = 0, cw = 0, sw = 0, latw = 0, latMin = 90, latMax = -90;
  for (let k = 0; k < N; k++) {
    const v = cover[k]; if (!(v > 0)) continue;
    mass += v;
    if (v >= OCC) cells++;
    const x = k % W, y = (k / W) | 0;
    const lon = ((x + 0.5) / W * 2 - 1) * Math.PI, lat = ((y + 0.5) / H - 0.5) * Math.PI;
    const w = v * Math.cos(lat);
    cw += w * Math.cos(lon) * 10000; sw += w * Math.sin(lon) * 10000; latw += w * lat;
    wsum += w;
    const deg = lat * 180 / Math.PI;
    if (deg < latMin) latMin = deg; if (deg > latMax) latMax = deg;
  }
  const cx = wsum ? cw / wsum / 10000 : 0, sx = wsum ? sw / wsum / 10000 : 0;
  const R = Math.min(1, Math.sqrt(cx * cx + sx * sx));
  const spread = wsum ? Math.min(360, Math.sqrt(-2 * Math.log(Math.max(R, 1e-12))) * 180 / Math.PI) : 0;
  const pt = patches(cover, OCC, 4);
  return {
    cells, shareBp: Math.round(mass / habCells * 10000),
    cos: Math.round(cx * 10000), sin: Math.round(sx * 10000),
    lat: wsum ? Math.round((latw / wsum) * 180 / Math.PI * 100) : 0,
    latMin: wsum ? Math.round(latMin * 100) : 0, latMax: wsum ? Math.round(latMax * 100) : 0,
    lonSpread: Math.round(spread * 10), patches: Math.min(255, pt.n), habCells
  };
}

const REC = 40, cols = {};
let rowsWritten = 0;
for (let r = 0; r < REC; r++) {
  P.runYears(1);
  const hab = P.landTiles || N;
  for (const sp of [...P.species, ...P.fungi]) {
    if (!sp.cover) continue;
    const s = shapeOf(sp.cover, sp === sp && P.fungi.includes(sp) ? N : hab);
    const key = 'x' + sp.id;
    if (!cols[key]) cols[key] = [];
    cols[key].push(s);
    rowsWritten++;
  }
}
const gz = b => zlib.gzipSync(Buffer.from(b)).length;
const fp = path.join(__dirname, '..', 'fixtures', fx);
let buf = fs.readFileSync(fp);
if (buf.slice(0, 4).toString() === 'S2W:') buf = Buffer.from(buf.toString().slice(4).trim(), 'base64');
const treeText = buf[0] === 0x1f ? zlib.gunzipSync(buf).toString() : buf.toString();

const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const pack = list => ({
  cells: { $ta: 'u16', d: b64(Uint16Array.from(list.map(s => s.cells))) },
  shareBp: { $ta: 'u16', d: b64(Uint16Array.from(list.map(s => s.shareBp))) },
  habCells: { $ta: 'u16', d: b64(Uint16Array.from(list.map(s => s.habCells))) },
  cos: { $ta: 'i16', d: b64(Int16Array.from(list.map(s => s.cos))) },
  sin: { $ta: 'i16', d: b64(Int16Array.from(list.map(s => s.sin))) },
  lat: { $ta: 'i16', d: b64(Int16Array.from(list.map(s => s.lat))) },
  latMin: { $ta: 'i16', d: b64(Int16Array.from(list.map(s => s.latMin))) },
  latMax: { $ta: 'i16', d: b64(Int16Array.from(list.map(s => s.latMax))) },
  lonSpread: { $ta: 'u16', d: b64(Uint16Array.from(list.map(s => s.lonSpread))) },
  patches: { $ta: 'u8', d: b64(Uint8Array.from(list.map(s => s.patches))) }
});
const base = gz(treeText);
const t2 = JSON.parse(treeText), planet = t2.system.bodies[t2.cur].planet;
const packedCols = {}; for (const [k, v] of Object.entries(cols)) packedCols[k] = pack(v);
planet.histShape = { v: 1, firstYear: P.year, firstGeo: P.geoYears || 0, cols: packedCols };
const withRing = gz(JSON.stringify(t2));

const bounds = { cellsOver: 0, shareOver: 0, patchesCapped: 0, latOut: 0, spreadOut: 0, neg: 0 };
for (const list of Object.values(cols)) for (const s of list) {
  if (s.cells > N) bounds.cellsOver++;
  if (s.shareBp > 10000) bounds.shareOver++;
  if (s.patches >= 255) bounds.patchesCapped++;
  if (Math.abs(s.latMin) > 9000 || Math.abs(s.latMax) > 9000) bounds.latOut++;
  if (s.lonSpread > 3600) bounds.spreadOut++;
  if (s.cells < 0 || s.shareBp < 0) bounds.neg++;
}
out.ring = {
  records: REC, lineages: Object.keys(cols).length, rowsWritten,
  bytesPerRow: 19, rawBytes: rowsWritten * 19,
  gzipBase: base, gzipWithRing: withRing, delta: withRing - base,
  boundaries: bounds
};

console.log(JSON.stringify(out, null, 2));
