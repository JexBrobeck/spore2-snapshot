/* UI-001-P2 calibration (not a test, not committed): the two choices the audit asked to be made on evidence,
 * not on convenience — the occupancy threshold, and 4- versus 8-connected patches — plus the marginal compressed
 * cost of the packed shape ring in the real save encoder.
 *
 *   NODE_PATH=... node tests/cal/calib.js ancient.s2w.txt
 *
 * Read-only on disk: it opens a fixture, reads the live planets' cover arrays, and measures. It writes nothing.
 */
'use strict';
const T = require('../lib.js');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const Saves = T.Saves;

const fx = process.argv[2] || 'ancient.s2w.txt';
const o = T.openFixture(fx);
const P = o.cur, W = P.W, H = P.H, N = P.N;
const OCCS = [0, 1e-3, 1e-2];

/* ---------- connected components on a longitude-wrapped grid, union-find ---------- */
function patches(c, W, H, occ, conn) {
  const idx = new Map();
  const cells = [];
  for (let k = 0; k < W * H; k++) if (c[k] >= occ && c[k] > 0) { idx.set(k, cells.length); cells.push(k); }
  const parent = cells.map((_, i) => i);
  const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  const at = (x, y) => {
    if (y < 0 || y >= H) return -1;
    const xx = ((x % W) + W) % W;
    return idx.has(y * W + xx) ? idx.get(y * W + xx) : -1;
  };
  for (const k of cells) {
    const me = idx.get(k), x = k % W, y = (k / W) | 0;
    const dirs = conn === 8
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) { const j = at(x + dx, y + dy); if (j >= 0) union(me, j); }
  }
  const roots = new Set(cells.map((_, i) => find(i)));
  return { patches: roots.size, cells: cells.length };
}

/* ---------- the living lineages, measured at each threshold and connectivity ---------- */
const rows = [];
for (const [kind, list] of [['plant', P.species], ['fungus', P.fungi]]) {
  for (const sp of list || []) {
    if (!sp.cover) continue;
    let mass = 0;
    for (let k = 0; k < N; k++) mass += sp.cover[k] || 0;
    const hab = kind === 'fungus' ? P.W * P.H : P.landTiles || N;
    const r = { kind, name: sp.name, id: sp.id, shareBp: Math.round(mass / hab * 10000) };
    for (const occ of OCCS) {
      const p4 = patches(sp.cover, W, H, occ, 4), p8 = patches(sp.cover, W, H, occ, 8);
      r['occ' + occ] = { cells: p4.cells, p4: p4.patches, p8: p8.patches };
    }
    rows.push(r);
  }
}

const agg = (occ) => {
  const n = rows.length;
  const cells0 = rows.reduce((s, r) => s + r['occ0'].cells, 0);
  const cellsT = rows.reduce((s, r) => s + r['occ' + occ].cells, 0);
  const shrunk = rows.filter(r => r['occ0'].cells && r['occ' + occ].cells < r['occ0'].cells * 0.9).length;
  const diff48 = rows.reduce((s, r) => s + Math.abs(r['occ' + occ].p4 - r['occ' + occ].p8), 0);
  const changed48 = rows.filter(r => r['occ' + occ].p4 !== r['occ' + occ].p8).length;
  return { occ, lineages: n, cellsAt0: cells0, cellsHere: cellsT, dropPct: cells0 ? +((1 - cellsT / cells0) * 100).toFixed(2) : 0, lineagesLosing10pct: shrunk, patchDiffTotal: diff48, lineagesWithDifferentPatchCount: changed48 };
};

/* ---------- marginal compressed cost of the ring, in the real encoder ---------- */
const fp = path.join(__dirname, '..', 'fixtures', fx);
let buf = fs.readFileSync(fp);
if (buf.slice(0, 4).toString() === 'S2W:') buf = Buffer.from(buf.toString().slice(4).trim(), 'base64');
const treeText = buf[0] === 0x1f ? zlib.gunzipSync(buf).toString() : buf.toString();
const tree = JSON.parse(treeText);

const b64 = u8 => Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('base64');
const ta = (name, arr) => ({ $ta: name, d: b64(arr) });

/* A synthetic 40-record series per living lineage: real magnitudes from the fixture, a deterministic walk for time.
   The point is the encoding cost of the ring, not its values. */
function ringData(l16) {
  const live = rows.map(r => r.id);
  const REC = 40;
  const n = live.length;
  const cols = {};
  for (const r of rows) {
    const c = {
      cells: new Uint16Array(REC), shareBp: new Uint16Array(REC), habCells: new Uint16Array(REC),
      cos: new Int16Array(REC), sin: new Int16Array(REC), lat: new Int16Array(REC),
      latMin: new Int16Array(REC), latMax: new Int16Array(REC), lonSpread: new Uint16Array(REC), patches: new Uint8Array(REC)
    };
    let cells = r['occ0.001'].cells, share = r.shareBp;
    let ph = r.id * 0.7;
    for (let i = 0; i < REC; i++) {
      ph += 0.21;
      cells = Math.max(0, Math.min(10368, Math.round(cells * (1 + 0.05 * Math.sin(ph)))));
      share = Math.max(0, Math.min(10000, Math.round(share * (1 + 0.07 * Math.cos(ph * 1.3)))));
      c.cells[i] = cells; c.shareBp[i] = share; c.habCells[i] = r.kind === 'fungus' ? W * H : (P.landTiles || N);
      const cs = Math.round(9000 * Math.cos(ph * 0.4)), sn = Math.round(9000 * Math.sin(ph * 0.4));
      c.cos[i] = cs; c.sin[i] = sn;
      c.lat[i] = Math.round(3000 * Math.sin(ph * 0.2));
      c.latMin[i] = c.lat[i] - 800; c.latMax[i] = c.lat[i] + 800;
      c.lonSpread[i] = Math.round(600 + 300 * Math.sin(ph));
      c.patches[i] = Math.max(1, Math.round(r['occ0.001'].p8 * (1 + 0.2 * Math.cos(ph))));
    }
    cols['p' + r.id] = c;
  }
  const out = {};
  for (const [id, c] of Object.entries(cols)) {
    if (l16) {
      out[id] = {
        cells: ta('u16', c.cells), shareBp: ta('u16', c.shareBp), habCells: ta('u16', c.habCells),
        cos: ta('i16', c.cos), sin: ta('i16', c.sin), lat: ta('i16', c.lat),
        latMin: ta('i16', c.latMin), latMax: ta('i16', c.latMax), lonSpread: ta('u16', c.lonSpread),
        patches: ta('u8', c.patches)
      };
    } else {
      const f = k => ta('f32', Float32Array.from(c[k]));
      out[id] = { cells: f('cells'), share: f('shareBp'), habCells: f('habCells'), cos: f('cos'), sin: f('sin'), lat: f('lat'), latMin: f('latMin'), latMax: f('latMax'), lonSpread: f('lonSpread'), patches: f('patches') };
    }
  }
  return out;
}

const gz = s => zlib.gzipSync(Buffer.from(s)).length;
const base = gz(treeText);

function withRing(l16) {
  const t2 = JSON.parse(treeText);
  const planet = t2.system.bodies[t2.cur].planet;
  planet.histShape = { v: 1, firstYear: planet.year, firstGeo: planet.geoYears || 0, cols: ringData(l16) };
  return gz(JSON.stringify(t2));
}

const packed = withRing(true), f32 = withRing(false);
const lineages = rows.length, REC = 40;

console.log(JSON.stringify({
  fixture: fx, map: `${W}x${H}`, lineages, records: REC,
  threshold: OCCS.map(o => agg(o)),
  ring: {
    rowsStored: lineages * REC,
    packedBytes: lineages * REC * 19, f32Bytes: lineages * REC * 36,
    gzBase: base, gzPacked: packed, gzF32: f32,
    packedDelta: packed - base, f32Delta: f32 - base
  }
}, null, 2));
