/* UI-001-P2 diagnostic (not a test, not committed): what the record costs and what it would cost.
 *
 *   node tests/cal/record_cost.js ancient.s2w.txt
 *
 * Read-only: opens one fixture through the tests' own save pipeline and measures. No simulation step, no draw, no save,
 * no game file touched. It exists to replace the proposal's storage and cost numbers with measurements from a real world.
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const T = require('../lib.js');

const fx = process.argv[2] || 'ancient.s2w.txt';
const o = T.openFixture(fx);
const P = o.cur;
const N = P.N, kb = b => Math.round(b / 1024);

const lineages = [];
for (const kind of ['plant', 'fungus', 'animal']) {
  const list = kind === 'plant' ? P.species : kind === 'fungus' ? P.fungi : P.animals;
  for (const sp of list || []) lineages.push({ kind, sp });
}

/* --- one shape summary, computed exactly as the proposal describes it: 9 numbers a lineage --- */
/* cells, share, centroid x, centroid y, bbox x0, y0, x1, y1, patch count.
 * Patch count without flood fill: a cell starts a patch when its left and upper neighbours are both empty. */
function summary(P, sp) {
  const W = P.W, H = P.H, c = sp.cover;
  let cells = 0, sx = 0, sy = 0, x0 = W, y0 = H, x1 = -1, y1 = -1, patches = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const v = c[row + x];
      if (v === 0) continue;
      cells++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      const left = x > 0 ? c[row + x - 1] : 0, up = y > 0 ? c[row - W + x] : 0;
      if (left === 0 && up === 0) patches++;
    }
  }
  return [sp.id, cells, Math.round((sp.share || 0) * 1e4) / 1e4, cells ? Math.round(sx / cells) : 0, cells ? Math.round(sy / cells) : 0, cells ? x0 : -1, cells ? y0 : -1, x1, y1, patches];
}

/* --- what a lineage's range costs today, packed the way the save packs it (sim.js packArr) --- */
let nzTotal = 0, nzMin = Infinity, nzMax = 0, packedTotal = 0;
const per = [];
for (const { sp } of lineages) {
  let nz = 0;
  const c = sp.cover || [];
  for (let k = 0; k < N; k++) if (c[k] !== 0) nz++;
  const packed = nz * 6 >= N * 4 ? N * 4 : nz * 6; // packArr: dense stays whole, sparse is (u16 index + f32 value)
  nzTotal += nz; nzMin = Math.min(nzMin, nz); nzMax = Math.max(nzMax, nz);
  packedTotal += packed;
  per.push({ kind: sp.kind || '', name: sp.name, nz, packed });
}
per.sort((a, b) => b.nz - a.nz);

/* --- the yearly record as it is --- */
const H = P.hist || [];
const bytesOf = v => Buffer.byteLength(JSON.stringify(v), 'utf8');
const histBytes = bytesOf(H);
const recLast = H[H.length - 1] || {};
const aKeys = Object.keys(recLast.a || {}).length, pKeys = Object.keys(recLast.pl || {}).length, fKeys = Object.keys(recLast.f || {}).length;
const namesBytes = bytesOf(P.histNames || {});

/* --- the ledger --- */
const L = P.ledger || { e: [], n: 0 };
const ledBytes = bytesOf(L);
const extinct = L.e.filter(e => e.k === 'extinct').length;

/* --- the cost of computing that summary for every lineage, once, in this world --- */
function timeSummary(runs) {
  const t = [];
  let sink = 0;
  for (let r = 0; r < runs; r++) {
    const t0 = process.hrtime.bigint();
    for (const { sp } of lineages) sink += summary(P, sp)[1];
    t.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  return { runs, ms: t.map(v => +v.toFixed(2)), median: +t.slice().sort((a, b) => a - b)[(t.length / 2) | 0].toFixed(2), sink };
}
const timing = timeSummary(15);

/* --- a full mask snapshot: the cost of taking one, packed the save's way (u16 index + u8 value) --- */
function snapshotMask(sp) {
  const c = sp.cover;
  let n = 0;
  for (let k = 0; k < N; k++) if (c[k] !== 0) n++;
  const i = new Uint16Array(n), v = new Uint8Array(n);
  for (let k = 0, j = 0; k < N; k++) if (c[k] !== 0) { i[j] = k; v[j] = Math.max(1, Math.min(255, Math.round(c[k] * 255))); j++; }
  return { n, i, v };
}
let maskMs = [];
for (let r = 0; r < 5; r++) {
  const t0 = process.hrtime.bigint();
  let n = 0;
  for (const { sp } of lineages) n += snapshotMask(sp).n;
  maskMs.push(+(Number(process.hrtime.bigint() - t0) / 1e6).toFixed(2));
}

/* --- storage: the summary ring as typed arrays, and as JSON --- */
const summaryNow = lineages.map(({ sp }) => summary(P, sp));
const sampleRec = summaryNow.slice(0, 12);
const jsonPerLine = bytesOf(sampleRec) / sampleRec.length;
const LINE_NUMS = 9;                                     // 9 numbers after the id
const typedLine = LINE_NUMS * 4;                          // Float32Array
const ringTyped = typedLine * lineages.length * 40;
const ringJson = Math.round(jsonPerLine * lineages.length * 40);

/* --- storage: a full mask, one byte a cell --- */
const maskRaw = N * lineages.length * 40;
const maskPacked = nzTotal * 3 * 40;                      // measured non-zero cells x (2-byte index + 1-byte value)
const maskPackedWorst = N * 3 * lineages.length * 40;      // if every cell were held, packing is 3 bytes a cell: worse than raw

/* --- marginal compressed cost, measured: append the ring to this real save text and gzip both --- */
/* The content is this world's own summaries, walked forward 40 records with a small deterministic drift, so the
 * payload is shaped like the real thing (integers, rounded centroids, mostly-stable bboxes) rather than noise. */
const ring = [];
for (let r = 0; r < 40; r++) {
  const rec = [];
  for (const s of summaryNow) {
    const t = (r - 39) / 39;
    rec.push([s[0], Math.max(0, Math.round(s[1] * (1 + 0.12 * t))), s[2], Math.round(s[3] + 3 * t), Math.round(s[4] - 2 * t), s[5], s[6], s[7], s[8], Math.max(1, Math.round(s[9] * (1 - 0.3 * t)))]);
  }
  ring.push(rec);
}
const rawFile = path.join(__dirname, '..', 'fixtures', fx);
const text = fs.readFileSync(rawFile, 'utf8');
const head = text.slice(0, 4) === 'S2W:' ? Buffer.from(text.slice(4).trim(), 'base64') : Buffer.from(text);
const treeText = head[0] === 0x1f ? zlib.gunzipSync(head).toString() : head.toString();
const plainGz = zlib.gzipSync(Buffer.from(treeText)).length;
const asJsonRing = treeText.replace('"v":2', '"v":2,"histShape":' + JSON.stringify(ring));
const withRingGz = zlib.gzipSync(Buffer.from(asJsonRing)).length;
const asTypedRing = treeText.replace('"v":2', '"v":2,"histShape":{"$ta":"f32","d":"' + Buffer.alloc(typedLine * lineages.length * 40).toString('base64') + '"}');
const withTypedGz = zlib.gzipSync(Buffer.from(asTypedRing)).length;

const out = {
  fixture: fx,
  save: { fileBytes: o.bytes || null, textTreeBytes: treeText.length, gzippedBytes: plainGz },
  world: { name: P.name, year: P.year, geoYears: P.geoYears || 0, W: P.W, H: P.H, N, lineages: lineages.length,
    plants: (P.species || []).length, fungi: (P.fungi || []).length, animals: (P.animals || []).length },
  coverNow: { nonZeroAll: nzTotal, meanPerLineage: Math.round(nzTotal / lineages.length), min: nzMin, max: nzMax,
    nonZeroShareOfMap: +((nzTotal / (lineages.length * N)) * 100).toFixed(1),
    packedBytesAll: packedTotal, packedPercentOfWholeMasks: +((packedTotal / (lineages.length * N * 4)) * 100).toFixed(1),
    densest: per.slice(0, 3), sparsest: per.slice(-2) },
  recordNow: { records: H.length, bytes: histBytes, avgRecordBytes: H.length ? Math.round(histBytes / H.length) : 0,
    lastRecordLineages: { animal: aKeys, plant: pKeys, fungus: fKeys },
    histNames: { keys: Object.keys(P.histNames || {}).length, bytes: namesBytes },
    spanFirstToLast: H.length ? { y0: H[0].y, y1: H[H.length - 1].y, geo0: H[0].geo, geo1: H[H.length - 1].geo } : null },
  ledgerNow: { entries: L.e.length, nextId: L.n, bytes: ledBytes, extinctEntries: extinct, counted: { animal: P.aExtinct || 0, plant: P.extinct || 0, fungus: P.fExtinct || 0 } },
  cost: { summaryAllLineagesMs: timing, maskSnapshotAllLineagesMs: maskMs },
  summaryPlan: { bytesPerLinePerRecordTyped: typedLine, ringTyped, ringTypedKB: kb(ringTyped), ringJson, ringJsonKB: kb(ringJson), jsonBytesPerLine: +jsonPerLine.toFixed(1),
    oneLine: summaryNow[0] },
  maskPlan: { rawBytesPerRecord: N, allLineagesAllRecords: maskRaw, allLineagesAllRecordsMB: +(maskRaw / 1e6).toFixed(2),
    packedAllLineagesAllRecords: maskPacked, packedMB: +(maskPacked / 1e6).toFixed(2), packedWorstCaseBytes: maskPackedWorst },
  marginalSave: { plainGzipBytes: plainGz, withJsonRingGzipBytes: withRingGz, jsonRingDeltaBytes: withRingGz - plainGz,
    withTypedRingGzipBytes: withTypedGz, typedRingDeltaBytes: withTypedGz - plainGz,
    note: 'each ring was appended to this real save text and the whole file gzipped again; the JSON ring carries realistic content, the typed one is zero-filled so its delta is the floor, not the cost' }
};
console.log(JSON.stringify(out, null, 1));
