/* UI-001-P2 diagnostic 2 (not a test, not committed): does the seam bite, what does a year cost, what does an archive weigh.
 *
 *   node tests/cal/record_seam.js ancient.s2w.txt
 *
 * Read-only on disk. It runs one simulated year in memory (the tests do this constantly); it writes no save and changes no file.
 */
'use strict';
const T = require('../lib.js');

const fx = process.argv[2] || 'ancient.s2w.txt';
const o = T.openFixture(fx);
const P = o.cur;
const W = P.W, H = P.H, N = P.N;

/* --- how often a range crosses the date line (x = 0 next to x = W - 1) --- */
const rows = [];
for (const kind of ['plant', 'fungus', 'animal']) {
  const list = kind === 'plant' ? P.species : kind === 'fungus' ? P.fungi : P.animals;
  for (const sp of list || []) {
    let atW0 = 0, atW1 = 0, both = 0, pairs = 0;
    for (let y = 0; y < H; y++) {
      const a = sp.cover[y * W], b = sp.cover[y * W + W - 1];
      if (a !== 0) atW0++;
      if (b !== 0) atW1++;
      if (a !== 0 && b !== 0) both++;
      if (a !== 0 || b !== 0) pairs++;
    }
    /* naive patch count (no wrap) against wrapped patch count, so the difference is measured, not asserted */
    const naive = patches(sp.cover, W, H, false), wrapped = patches(sp.cover, W, H, true);
    if (atW0 || atW1) rows.push({ kind, name: sp.name, edgeRows: { left: atW0, right: atW1, both }, patches: { naive, wrapped } });
  }
}
function patches(c, W, H, wrap) {
  let n = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      if (c[row + x] === 0) continue;
      const left = x > 0 ? c[row + x - 1] : wrap ? c[row + W - 1] : 0;
      const up = y > 0 ? c[row - W + x] : 0;
      const upleft = y > 0 ? (x > 0 ? c[row - W + x - 1] : wrap ? c[row - W + W - 1] : 0) : 0;
      if (left === 0 && up === 0) n++;
      /* a run that continues from the previous row's last cell is one patch, not two */
      if (wrap && x === 0 && left !== 0 && up === 0 && upleft !== 0) n--;
    }
  }
  return n;
}

/* --- the cost of one simulated year, for scale against the summary pass --- */
const y0 = P.year;
const t0 = process.hrtime.bigint();
P.runYears(1);
const yearMs = Number(process.hrtime.bigint() - t0) / 1e6;

/* --- a dead-line archive entry, and 64 of them --- */
const byId = new Map();
for (const kind of ['plant', 'fungus', 'animal']) {
  const list = kind === 'plant' ? P.species : kind === 'fungus' ? P.fungi : P.animals;
  for (const sp of list || []) byId.set(sp.id, { kind, sp });
}
const entryFor = ({ kind, sp }) => ({
  id: sp.id, kind, name: sp.name, colour: (sp.color || [0, 0, 0]).map(Math.round),
  parent: sp.parent || 0, parentName: sp.parentName || '', born: sp.born, died: P.year,
  shape: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
});
const some = [...byId.values()].slice(0, 20).map(entryFor);
const jsonEntry = Buffer.byteLength(JSON.stringify(some), 'utf8') / some.length;

console.log(JSON.stringify({
  fixture: fx, world: { year: y0, lineages: byId.size },
  seam: {
    lineagesTouchingAnEdge: rows.length,
    totalLineages: byId.size,
    bothEdges: rows.filter(r => r.edgeRows.both > 0).length,
    worst: rows.filter(r => r.edgeRows.both > 0).sort((a, b) => b.edgeRows.both - a.edgeRows.both).slice(0, 4),
    patchCountDiffers: rows.filter(r => r.patches.naive !== r.patches.wrapped).length,
    rows: rows.slice(0, 8)
  },
  yearCostMs: +yearMs.toFixed(1),
  archive: { jsonBytesPerEntry: +jsonEntry.toFixed(1), sixtyFourEntries: Math.round(jsonEntry * 64), sixtyFourKB: Math.round(jsonEntry * 64 / 1024) }
}, null, 1));
