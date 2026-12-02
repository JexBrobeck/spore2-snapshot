/* bench_spike2_r2.js — VISUAL-008 M6 Spike 2 R2: Node-measurable cost, with the browser-only numbers left to the page.
 *
 * What this measures (and what it does not):
 *   STORAGE   retained heap for object, packed and hybrid candidate records, measured with --expose-gc; construction,
 *             ranking, deterministic re-build, eviction and repeated replacement. Records are the real presentation
 *             instances of a 17x17-cell window, not a synthetic array.
 *   TERRAIN   50 fresh disc builds along a path (not three), plus 200 continuous re-anchors, so the cost distribution is
 *             visible rather than a single warm number.
 *   TRAVERSAL 1,000 walking steps with turning, measuring wall time per step and the geodesic distance actually covered.
 *   WORLD     12 full world replacements (planet re-simulation + content re-generation + terrain rebuild), with heap and
 *             time per replacement, to show replacement does not accumulate.
 *
 * It does NOT measure GPU time, render submission, frame intervals, draw calls or overdraw: those need the browser and
 * are measured by `__spike2.bench()` / the overdraw button in `spike2/index.html`. No number here is a claim about a
 * player's frame rate.
 *
 *   node --expose-gc tests/bench_spike2_r2.js
 */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');

const ROOT = path.resolve(__dirname, '..');
const W6 = require(path.join(ROOT, 'spike0', 'world.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const PL = require(path.join(ROOT, 'spike2', 'planet.js'));
const T = require(path.join(ROOT, 'spike2', 'terrain.js'));
const P3 = require(path.join(ROOT, 'spike2', 'pop3d.js'));
const STORE = require(path.join(ROOT, 'spike2', 'storage.js'));
const CONTENT = require(path.join(ROOT, 'spike1', 'content.js'));
const BUDGET = require(path.join(ROOT, 'spike1', 'budget.js'));
const PRESENT = require(path.join(ROOT, 'spike1', 'present.js'));
const LOD = require(path.join(ROOT, 'spike1', 'lod.js'));

if (typeof globalThis.gc !== 'function') {
  console.error('run with --expose-gc: retained heap is the point of the storage comparison');
  process.exit(1);
}

const now = () => Number(process.hrtime.bigint()) / 1e6;
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
const r3 = v => Math.round(v * 1000) / 1000;

function makePlanet(seed) {
  const p = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: seed }));
  p.runYears(1); p.seedAll(); p.runYears(3);
  return p;
}

/** The same 17x17 cell window the Spike 2 scene generates around the forest cell. */
function buildContent(P, cx, cy) {
  const lod = LOD.createWalker({ cells: 1, radius: 8, W: P.W, H: P.H, margin: 1, cx: cx, cy: cy });
  lod.step(0, 0);
  const wanted = lod.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
  const gen = CONTENT.createGenerator({
    P: P, surface: S, world: W6, cells: 1, tier: 'high', budgetMs: 8,
    candidateBudget: 12000, detailMaxDist: 12
  });
  gen.plan(wanted, { x: cx + 0.5, y: cy + 0.5 });
  gen.drain(4000);
  return gen.cells();
}

function itemsFor(P, cells) {
  const ranked = BUDGET.rankCells(cells, 100000);
  const pres = PRESENT.build({
    cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand,
    previous: null, nearMax: 2.5, midMax: 5.5
  });
  const items = [];
  for (const e of ranked.retained) items.push({ kind: e.kind, k: e.k, item: e.item });
  for (const s of pres.residual) items.push({ kind: s.kind, k: s.k, item: { x: s.x, z: s.z, rot: 0, scale: 1, phase: 0, h: 0, sp: s.species } });
  items.sort((a, b) => (a.k - b.k) || (a.kind === b.kind ? 0 : a.kind === 'plant' ? -1 : 1));
  return { items: items, retained: ranked.retained.length, residual: pres.residual.length, near: pres.near.length };
}

const out = {
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version, platform: process.platform, arch: process.arch,
    cpu: (os.cpus()[0] || {}).model, cores: os.cpus().length, exposeGc: typeof globalThis.gc === 'function'
  }
};

/* -------------------------------------------------- storage ------------------------------------------------ */
const P = makePlanet(424242);
const cells = buildContent(P, 62, 23);
const made = itemsFor(P, cells);
const items = made.items;
const focus = { x: 62.5, y: 23.5 };
out.storage = { records: items.length, retained: made.retained, residual: made.residual, near: made.near };

/* A single store's heap delta is lost in V8's own allocation and GC noise (samples swing by tens of KiB, sometimes
 * negative). Retaining K stores at once and dividing the settled delta makes the marginal cost of one store measurable. */
/* Typed-array backing stores are counted in `arrayBuffers`, not in `heapUsed`: a packed store looks almost free if only
 * heapUsed is read. Both are included, and they are reported separately so the difference is visible. */
const retainedMemory = () => { const m = process.memoryUsage(); return m.heapUsed + m.arrayBuffers; };
function heapPerStore(make, K) {
  const k = K || 8;
  globalThis.gc();
  const h0 = process.memoryUsage().heapUsed, b0 = process.memoryUsage().arrayBuffers;
  const keep = [];
  for (let i = 0; i < k; i++) keep.push(make());
  globalThis.gc();
  const h1 = process.memoryUsage().heapUsed, b1 = process.memoryUsage().arrayBuffers;
  const bytes = ((h1 - h0) + (b1 - b0)) / k;
  if (keep.length !== k) throw new Error('unreachable');
  return { bytes: bytes, heapBytes: (h1 - h0) / k, bufferBytes: (b1 - b0) / k, total: (h1 - h0) + (b1 - b0), k: k };
}
const layouts = {
  object: { make: () => STORE.objectStore(items), bytes: s => STORE.objectBytes(s) },
  packed: { make: () => STORE.packedStore(items), bytes: s => STORE.packedBytes(s) },
  hybrid: { make: () => STORE.hybridStore(items), bytes: s => STORE.hybridBytes(s) }
};
out.storage.layouts = {};
for (const name of Object.keys(layouts)) {
  const L = layouts[name];
  const heaps = [], builds = [], ranks = [];
  let store = null;
  for (let i = 0; i < 5; i++) {
    const t0 = now(); store = L.make(); builds.push(now() - t0);
    const t1 = now(); STORE.rank(store, focus, 500, P.W); ranks.push(now() - t1);
  }
  const hm = heapPerStore(L.make, 8);
  heaps.push(hm.bytes);
  var heapOnly = hm.heapBytes, bufferOnly = hm.bufferBytes;
  const bytes = L.bytes(store);
  const det = (() => {
    const a = L.make(), b = L.make();
    const ra = STORE.verify(a, items), rb = STORE.verify(b, items);
    return ra.identical && rb.identical;
  })();
  out.storage.layouts[name] = {
    retainedKiB: r3(median(heaps) / 1024),
    retainedBytesPerRecord: r3(median(heaps) / items.length),
    heapKiB: r3(heapOnly / 1024),
    arrayBufferKiB: r3(bufferOnly / 1024),
    heapMethod: '8 stores retained, settled (heapUsed + arrayBuffers) delta / 8',
    constructionMs: r3(median(builds)),
    rankingMs: r3(median(ranks)),
    arithmeticKiB: r3(bytes.total / 1024),
    arithmeticBytesPerRecord: r3(bytes.perRecord === undefined ? bytes.total / items.length : bytes.perRecord),
    deterministicReadBack: det,
    rankRetained: STORE.rank(L.make(), focus, 500, P.W).retained
  };
}

/* Eviction and replacement: the heap must return to baseline when a store is dropped and rebuilt. */
{
  const base = heapPerStore(() => STORE.packedStore(items), 8).bytes;
  const cycleHeap = [], cycleMs = [];
  let live = STORE.packedStore(items);
  for (let i = 0; i < 20; i++) {
    const t0 = now();
    const ev = STORE.evictHalf(live, focus, P.W);
    live = STORE.packedStore(items); /* replace the whole store, as a world replacement does */
    cycleMs.push(now() - t0);
    if (ev.remaining <= 0) throw new Error('eviction removed everything');
    globalThis.gc();
    cycleHeap.push(retainedMemory());
  }
  /* Absolute heap after each cycle, with only one store alive; the trend, not the absolute baseline, is the claim. */
  const first = cycleHeap[0], last = cycleHeap[cycleHeap.length - 1];
  out.storage.replacement = {
    cycles: cycleHeap.length,
    packedStoreKiB: r3(base / 1024),
    heapTrendKiB: r3((last - first) / 1024),
    heapMaxMinusFirstKiB: r3((Math.max.apply(null, cycleHeap) - first) / 1024),
    cycleMs: r3(median(cycleMs))
  };
  /* Extended eviction/replacement behaviour on one store: 10 evict/refill rounds. */
  const s = STORE.packedStore(items);
  const rounds = [];
  for (let i = 0; i < 10; i++) {
    const ev = STORE.evictHalf(s, focus, P.W);
    rounds.push({ removed: ev.removed, remaining: ev.remaining, rankable: STORE.rank(s, focus, 500, P.W).retained > 0 });
  }
  out.storage.evictionRounds = rounds;
}

/* -------------------------------------------------- terrain ------------------------------------------------- */
{
  const builds = [], anchors = [];
  const F = { i: 62.5, j: 23.5 };
  let rec = null;
  for (let i = 0; i < 50; i++) {
    const f = { i: F.i + Math.cos(i * 0.7) * i * 0.05, j: F.j + Math.sin(i * 0.7) * i * 0.03 };
    const t0 = now(); rec = T.buildDisc({ P: P, S: S, focus: f }); builds.push(now() - t0);
    if (i > 0) { const r2 = T.updateDisc(rec, { P: P, S: S, focus: f, colours: true }); anchors.push(r2.ms); }
  }
  out.terrain = {
    rebuilds: builds.length,
    rebuildMs: { mean: r3(builds.reduce((a, b) => a + b, 0) / builds.length), median: r3(median(builds)), p95: r3(pct(builds, 0.95)), max: r3(Math.max.apply(null, builds)) },
    vertices: rec.verts, triangles: rec.tris, rings: rec.rings.length, segments: rec.segments,
    anchors: anchors.length, anchorMs: { median: r3(median(anchors)), p95: r3(pct(anchors, 0.95)), max: r3(Math.max.apply(null, anchors)) },
    geometryKiB: r3((rec.pos.byteLength + rec.nor.byteLength + rec.col.byteLength + rec.idx.byteLength + rec.h.byteLength) / 1024)
  };
  const mi = T.meshIntegrity(rec);
  out.terrain.integrity = { degenerate: mi.degenerate, wrongWinding: mi.wrongWinding, overlaps: mi.overlaps, offLattice: mi.offLattice, minArea: mi.minArea };
}

/* -------------------------------------------------- traversal ---------------------------------------------- */
{
  const w = PL.createWalker({ lon: 0.2, lat: 0.35, heading: 0.6, alt: PL.EYE_GROUND });
  let dist = 0, prev = { lon: w.lon, lat: w.lat }, worst = 0, cellsSeen = new Set();
  const stepMs = [];
  for (let i = 0; i < 1000; i++) {
    /* Turn gently, and sprint for part of the walk, so the heading transport and the run multiplier are both exercised. */
    w.heading += Math.sin(i * 0.05) * 0.02;
    const run = (i % 200) < 60;
    const t0 = now();
    PL.walk(S, P, w, run ? 1 : 0.55, Math.sin(i * 0.03) * 0.1, run ? 2.4 : 1.1);
    stepMs.push(now() - t0);
    dist += PL.distance(prev.lon, prev.lat, w.lon, w.lat);
    worst = Math.max(worst, stepMs[stepMs.length - 1]);
    const c = PL.cellOfWalker(w, P.W, P.H);
    cellsSeen.add(Math.floor(c.j) * P.W + (((Math.floor(c.i) % P.W) + P.W) % P.W));
    prev = { lon: w.lon, lat: w.lat };
  }
  out.traversal = {
    steps: stepMs.length,
    surfaceDistanceUnits: r3(dist),
    circumferenceFraction: r3(dist / (2 * Math.PI * PL.R_PLANET)),
    distinctCells: cellsSeen.size,
    totalMs: r3(stepMs.reduce((a, b) => a + b, 0)),
    stepMs: { median: r3(median(stepMs)), p95: r3(pct(stepMs, 0.95)), max: r3(worst) },
    finalLon: w.lon, finalLat: w.lat, finite: Number.isFinite(w.lon) && Number.isFinite(w.lat)
  };
}

/* -------------------------------------------------- world replacement --------------------------------------- */
{
  const replacements = [];
  const heaps = [];
  for (let i = 0; i < 12; i++) {
    const seed = 424242 + i;
    const t0 = now();
    const p = makePlanet(seed);
    const tSim = now() - t0;
    const t1 = now();
    const cs = buildContent(p, 62, 23);
    const tContent = now() - t1;
    const t2 = now();
    const rec = T.buildDisc({ P: p, S: S, focus: { i: 62.5, j: 23.5 } });
    const tTerrain = now() - t2;
    replacements.push({ seed: seed, cells: cs.length, simMs: r3(tSim), contentMs: r3(tContent), terrainMs: r3(tTerrain), totalMs: r3(tSim + tContent + tTerrain), tris: rec.tris });
    /* Only the newest world is retained; the previous one is dropped before the heap reading. */
    globalThis.gc();
    heaps.push(retainedMemory());
  }
  out.worldReplacement = {
    count: replacements.length,
    totalMs: { median: r3(median(replacements.map(r => r.totalMs))), max: r3(Math.max.apply(null, replacements.map(r => r.totalMs))) },
    heapMiB: { first: r3(heaps[0] / 1048576), last: r3(heaps[heaps.length - 1] / 1048576), growthMiB: r3((heaps[heaps.length - 1] - heaps[0]) / 1048576) },
    samples: replacements
  };
}

out.notes = [
  'Heap numbers are V8 heapUsed deltas after gc(); they include the store object graph and its arrays, not external GPU memory.',
  'Storage layouts are compared, never adopted: packed and hybrid remain experimental.',
  'Terrain rebuilds are 50 fresh discs, each measured separately; re-anchors include the every-32 colour refresh.',
  'Browser bench (`__spike2.bench()`) measures draw submission and frame intervals separately; GPU timing depends on the extension probe.'
];

fs.writeFileSync(path.join(ROOT, 'spike2', 'bench-node.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
