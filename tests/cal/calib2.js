/* UI-001-P2 calibration 2 (not a test, not committed): the threshold and connectivity across every fixture,
 * plus the synthetic cases that separate 4- from 8-connectivity without ambiguity.
 *
 *   NODE_PATH=... node tests/cal/calib2.js
 */
'use strict';
const T = require('../lib.js');

function patches(c, W, H, occ, conn) {
  const idx = new Map(), cells = [];
  for (let k = 0; k < W * H; k++) if (c[k] >= occ && c[k] > 0) { idx.set(k, cells.length); cells.push(k); }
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

/* ---------- every fixture ---------- */
const fixtures = [];
for (const name of T.fixtures()) {
  let o;
  try { o = T.openFixture(name); } catch (e) { fixtures.push({ name, error: e.message }); continue; }
  const P = o.cur, W = P.W, H = P.H, N = P.N;
  const rows = [];
  for (const [kind, list] of [['plant', P.species], ['fungus', P.fungi]]) {
    for (const sp of list || []) {
      if (!sp.cover) continue;
      const r = { kind, id: sp.id };
      for (const occ of [0, 0.001, 0.01]) { const x = patches(sp.cover, W, H, occ, 4); r['occ' + occ] = { cells: x.cells, p4: x.n, p8: patches(sp.cover, W, H, occ, 8).n }; }
      rows.push(r);
    }
  }
  const sum = occ => ({
    occ,
    cells: rows.reduce((s, r) => s + r['occ' + occ].cells, 0),
    lineagesLosing10pct: rows.filter(r => r['occ0'].cells && r['occ' + occ].cells < r['occ0'].cells * 0.9).length,
    patchDiff48: rows.reduce((s, r) => s + Math.abs(r['occ' + occ].p4 - r['occ' + occ].p8), 0),
    lineagesDiffering48: rows.filter(r => r['occ' + occ].p4 !== r['occ' + occ].p8).length
  });
  fixtures.push({ name, map: `${W}x${H}`, lineages: rows.length, thresholds: [sum(0), sum(0.001), sum(0.01)] });
}

/* ---------- synthetic cases: one answer each, no ambiguity ---------- */
function grid(f) { const W = 12, H = 6, c = new Float32Array(W * H); f(c, W, H); return { c, W, H }; }
const cases = {
  'single cell': grid((c, W, H) => { c[2 * W + 3] = 1; }),
  '5x5 blob': grid((c, W, H) => { for (let y = 1; y < 6; y++) for (let x = 2; x < 7; x++) c[y * W + x] = 1; }),
  'diagonal-only pair': grid((c, W, H) => { c[2 * W + 3] = 1; c[3 * W + 4] = 1; }),
  'seam pair (x=0 and x=W-1)': grid((c, W, H) => { c[2 * W + 0] = 1; c[2 * W + W - 1] = 1; }),
  'full-latitude band': grid((c, W, H) => { for (let x = 0; x < W; x++) c[3 * W + x] = 1; }),
  'two blobs, two cells apart': grid((c, W, H) => { c[2 * W + 1] = 1; c[2 * W + 2] = 1; c[2 * W + 5] = 1; c[2 * W + 6] = 1; }),
  'below-threshold strays': grid((c, W, H) => { c[2 * W + 3] = 1; c[2 * W + 4] = 0.0005; c[4 * W + 9] = 0.0008; })
};
const synthetics = {};
for (const [name, { c, W, H }] of Object.entries(cases)) {
  synthetics[name] = {
    occ0: patches(c, W, H, 0, 4),
    occ0001_p4: patches(c, W, H, 0.001, 4),
    occ0001_p8: patches(c, W, H, 0.001, 8)
  };
}

console.log(JSON.stringify({ fixtures, synthetics }, null, 2));
