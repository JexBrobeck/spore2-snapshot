/* measures the real gzip cost of (a) widening the packed cells field and (b) keeping or dropping seq
 *   NODE_PATH=... node tests/cal/seq032.js realms.s2w.txt */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const TEST = path.join(__dirname, '..');
const Saves = require(path.join(TEST, '..', 'saves.js'));
const gz = s => zlib.gzipSync(Buffer.from(s)).length;
const gzObj = o => gz(JSON.stringify(o));
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

const S = require(path.join(TEST, 'lib.js'));
const want = process.argv[2] || 'realms.s2w.txt';
const P = S.openFixture(want).cur;

const OCC = 0.001, REC = 40, N = P.N, W = P.W, H = P.H;
function shapeOf(cover, habCells) {
  let cells = 0, mass = 0, wsum = 0, cw = 0, sw = 0, latw = 0, latMin = 90, latMax = -90;
  for (let k = 0; k < N; k++) {
    const v = cover[k]; if (!(v > 0)) continue;
    mass += v; if (v >= OCC) cells++;
    const x = k % W, y = (k / W) | 0;
    const lon = ((x + 0.5) / W * 2 - 1) * Math.PI, lat = ((y + 0.5) / H - 0.5) * Math.PI;
    const w = v * Math.cos(lat);
    cw += w * Math.cos(lon) * 10000; sw += w * Math.sin(lon) * 10000; latw += w * lat; wsum += w;
    const deg = lat * 180 / Math.PI;
    if (deg < latMin) latMin = deg; if (deg > latMax) latMax = deg;
  }
  const cx = wsum ? cw / wsum / 10000 : 0, sx = wsum ? sw / wsum / 10000 : 0;
  const R = Math.min(1, Math.sqrt(cx * cx + sx * sx));
  return { cells, shareBp: Math.round(mass / habCells * 10000), cos: Math.round(cx * 10000), sin: Math.round(sx * 10000),
    lat: wsum ? Math.round((latw / wsum) * 180 / Math.PI * 100) : 0,
    latMin: wsum ? Math.round(latMin * 100) : 0, latMax: wsum ? Math.round(latMax * 100) : 0,
    lonSpread: Math.round(Math.min(360, Math.sqrt(-2 * Math.log(Math.max(R, 1e-12))) * 180 / Math.PI) * 10),
    patches: 7, habCells };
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
const F16 = ['cells', 'shareBp', 'habCells', 'cos', 'sin', 'lat', 'latMin', 'latMax', 'lonSpread'];
const SIGNED = new Set(['cos', 'sin', 'lat', 'latMin', 'latMax']);
const enc = (list, u32) => {
  const o = {};
  for (const f of F16) o[f] = u32 && f === 'cells'
    ? { $ta: 'u32', d: b64(Uint32Array.from(list.map(s => s[f]))) }
    : { $ta: SIGNED.has(f) ? 'i16' : 'u16', d: b64((SIGNED.has(f) ? Int16Array : Uint16Array).from(list.map(s => s[f]))) };
  o.patches = { $ta: 'u8', d: b64(Uint8Array.from(list.map(s => s.patches))) };
  return o;
};
const fp = path.join(TEST, 'fixtures', want);
let buf = fs.readFileSync(fp);
if (buf.slice(0, 4).toString() === 'S2W:') buf = Buffer.from(buf.toString().slice(4).trim(), 'base64');
const text = buf[0] === 0x1f ? zlib.gunzipSync(buf).toString() : buf.toString();
const base = gz(text);
const clone = () => JSON.parse(text);
function build(u32) {
  const t = clone();
  const p = t.planets ? t.planets[t.cur || 0] : t;
  const c = {}; for (const [k, v] of Object.entries(cols)) if (v.length) c[k] = enc(v, u32);
  p.histShape = { v: 1, firstYear: P.year, firstGeo: P.geoYears || 0, cols: c };
  return t;
}
const t16 = build(false), t32 = build(true);
const s16 = JSON.stringify(t16), s32 = JSON.stringify(t32);
/* the ring block alone, at both widths and with/without seq */
const ring = u32 => ({ n: 40, cols: Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, enc(v, u32)])) });
const tombs = (withSeq) => {
  const o = { id: { $ta: 'u32', d: b64(Uint32Array.from({ length: 256 }, (_, i) => i % 97)) },
    why: { $ta: 'u8', d: b64(Uint8Array.from({ length: 256 }, (_, i) => (i % 3 ? 2 : 1))) } };
  if (withSeq) o.seq = { $ta: 'u16', d: b64(Uint16Array.from({ length: 256 }, (_, i) => i)) };
  return o;
};
let rows = 0; for (const l of Object.values(cols)) rows += l.length;
const out = {
  fixture: want, rows, lineages: Object.keys(cols).length, map: `${W}x${H}`,
  save: { base, u16cells: gz(s16), u32cells: gz(s32), deltaAbs: gz(s32) - gz(s16), deltaPctOfBase: +((gz(s32) - gz(s16)) / base * 100).toFixed(4),
          rawCharsDelta: s32.length - s16.length },
  ringBlockAlone: { u16: gzObj(ring(false)), u32: gzObj(ring(true)), delta: gzObj(ring(true)) - gzObj(ring(false)) },
  tombBlockAlone: { withSeq: gzObj(tombs(true)), withoutSeq: gzObj(tombs(false)), delta: gzObj(tombs(false)) - gzObj(tombs(true)),
                    rawRowBytes: 7, rawRowBytesNoSeq: 5 },
  cellsMax: Math.max(...Object.values(cols).flat().map(s => s.cells))
};
console.log(JSON.stringify(out, null, 2));
