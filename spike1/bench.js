/* spike1/bench.js — VISUAL-008 M6 Spike 1 R2 measurements.
 *
 *   A.  LOD hysteresis: the same movement scripts through the same walker, stateless (margin 0) vs margin 1/2, with
 *       the residency and band audit that decide whether the saving cost missing or permanently wrong detail.
 *   A2. Wrapped residency under restricted caps at the antimeridian, the representation cost of keeping a finer band
 *       than the distance needs, and idle settling.
 *   B.  Pipeline stages at the five experimental caps on a dense ring: generation, ranking, membership, grouping,
 *       selection, representation construction, residual construction, eviction/disposal — measured apart, so the total
 *       is not one opaque number.
 *   C.  Residency matrix: presentation cap × candidate-record budget, and cap × environment, with candidate records,
 *       aggregates, retained, residual population, submissions, arithmetic bytes and (when available) measured heap.
 *   D.  Presentation levels and placement stability, plus coverage under pressure (omitted/partial stands, represented
 *       population invariant across caps).
 *   E.  End-to-end work in the scenarios the audit names: cold entry, sustained movement, rapid movement, boundary
 *       oscillation, cap change, world replacement.
 *
 * Usage:  node spike1/bench.js [--json]
 *         node --expose-gc spike1/bench.js --json      (enables the measured-heap column)
 * Method: medians over `REPEATS` where a timing is noisy; single values where the value is deterministic. Every timing
 * is `process.hrtime.bigint()`. Node numbers are CPU on this host — never frame times, never GPU evidence.
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const W6 = require(path.join(ROOT, 'spike0', 'world.js'));
const S = require(path.join(ROOT, 'vis3d-surface-core.js'));
const SIM = require(path.join(ROOT, 'sim.js'));
const LOD = require(path.join(__dirname, 'lod.js'));
const CONTENT = require(path.join(__dirname, 'content.js'));
const BUDGET = require(path.join(__dirname, 'budget.js'));
const PRESENT = require(path.join(__dirname, 'present.js'));

const REPEATS = 5;
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const median = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;
const r3 = v => Math.round(v * 1000) / 1000;
const GC = typeof global.gc === 'function';
function heapMB() {
  if (GC) { global.gc(); global.gc(); }
  return process.memoryUsage().heapUsed / 1048576;
}

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
P.runYears(1);
P.seedAll();
P.runYears(3);
const W = P.W, H = P.H;
const CWC = Math.ceil(W / 3), CHC = Math.ceil(H / 3);

function coverAt(k) {
  let c = 0;
  for (const sp of P.species || []) if (sp.cover) c += sp.cover[k] || 0;
  return c;
}
function findPlaces() {
  let deep = 0, high = 0, forest = 0, forestC = -1;
  const sparseC = [], coastC = [], transitionC = [];
  for (let j = 1; j < H - 1; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, e = P.elev[k], c = coverAt(k);
    if (e < P.elev[deep]) deep = k;
    if (e > P.elev[high]) high = k;
    if (e > 0.5 && c > forestC) { forestC = c; forest = k; }
    if (e > 0.5 && c > 0) sparseC.push(k);
    const nb = [P.elev[j * W + (i + 1) % W], P.elev[j * W + (i - 1 + W) % W]];
    if (e > 0.5 && c > 0 && (nb[0] <= 0 || nb[1] <= 0)) coastC.push(k);
    if (P.biome) {
      const b = P.biome[k];
      if (e > 0.5 && c > 0 && (P.biome[j * W + (i + 1) % W] !== b || P.biome[((j + 1) % H) * W + i] !== b)) transitionC.push(k);
    }
  }
  sparseC.sort((a, b) => coverAt(a) - coverAt(b));
  const pick = (list, fallback) => (list.length ? list[(list.length / 2) | 0] : fallback);
  const sparse = pick(sparseC, high), coast = pick(coastC, pick(sparseC, deep)), transition = pick(transitionC, forest);
  const at = k => ({ k: k, i: k % W, j: (k / W) | 0, elev: r2(P.elev[k]), cover: r3(coverAt(k)), biome: P.biome ? P.biome[k] : null });
  return { forest: at(forest), sparse: at(sparse), coast: at(coast), transition: at(transition), ocean: at(deep) };
}
const places = findPlaces();

function ringWanted(cells, radius, centre) {
  const cwc = Math.ceil(W / cells), chc = Math.ceil(H / cells);
  const focus = W6.chunkOfCell(centre.i, centre.j, cells, W, H);
  const out = [];
  for (let dy = -radius; dy <= radius; dy++) {
    const cy = focus.cy + dy;
    if (cy < 0 || cy >= chc) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = ((focus.cx + dx) % cwc + cwc) % cwc;
      out.push({ cx: cx, cy: cy, dist: Math.max(Math.abs(dx), Math.abs(dy)) });
    }
  }
  return { wanted: out, focus: { x: centre.i + 0.5, y: centre.j + 0.5 }, count: out.length };
}

/** Build a ring once. Returns the generator and its presentation view. */
function loadRing(cells, radius, centre, opts) {
  const o = opts || {};
  const r = ringWanted(cells, radius, centre);
  const gen = CONTENT.createGenerator({
    P: P, surface: S, world: W6, cells: cells, tier: o.tier || 'high', budgetMs: 4,
    candidateBudget: o.candidateBudget === undefined ? Infinity : o.candidateBudget,
    detailMaxDist: o.detailMaxDist === undefined ? Infinity : o.detailMaxDist
  });
  const t0 = hr();
  gen.plan(r.wanted, r.focus);
  gen.drain();
  const genMs = hr() - t0;
  const counts = gen.counts();
  return { gen: gen, cells: gen.cells(), counts: counts, chunks: r.count, genMs: genMs, focus: r.focus, ring: r };
}

/* ============================ A. LOD hysteresis ======================================================= */
const SCRIPTS = ['oneChunk', 'oscillation', 'diagonal', 'reversal', 'antimeridian'];
function runScript(cells, radius, margin, scriptName, start, cap) {
  const runs = [];
  for (let r = 0; r < REPEATS; r++) {
    const walker = LOD.createWalker({
      cells: cells, radius: radius, W: W, H: H, maxResident: cap || 4096,
      margin: margin, hysteresis: margin > 0, cx: start.cx, cy: start.cy
    });
    walker.walk(LOD.SCRIPTS[scriptName](scriptName === 'oneChunk' ? 20 : 40));
    const s = walker.stats(), audit = walker.bandAudit();
    runs.push({
      newChunks: s.newChunks, rebands: s.rebands, builds: s.builds, steps: s.steps,
      newPerStep: r2(s.newChunks / s.steps), rebandsPerStep: r2(s.rebands / s.steps),
      maxResident: s.maxResident, resident: s.resident, refined: s.refined, coarsened: s.coarsened,
      coarser: audit.coarser, maxSlack: audit.maxSlack, tracking: s.tracking
    });
  }
  return runs[(runs.length / 2) | 0];
}
function lodTable() {
  const rows = [];
  for (const cells of [2, 3, 4]) for (const radius of [2, 3]) for (const script of SCRIPTS) {
    const start = { cx: script === 'antimeridian' ? 1 : 24, cy: 12 };
    rows.push({
      cells: cells, radius: radius, script: script,
      before: runScript(cells, radius, 0, script, start),
      margin1: runScript(cells, radius, 1, script, start),
      margin2: runScript(cells, radius, 2, script, start)
    });
  }
  return rows;
}

/* ---- A2. Wrapped residency, band cost, settling ------------------------------------------------------- */
function residencyTable() {
  const rows = [];
  for (const cap of [9, 25, 49]) {
    for (const startCx of [0, 24]) {
      const w = LOD.createWalker({ cells: 3, radius: 3, W: W, H: H, margin: 1, maxResident: cap, cx: startCx, cy: 12 });
      w.step(0, 0);
      const f = w.focus();
      let worst = 0;
      for (const e of w.resident()) {
        const d = Math.abs(e.cx - f.cx), wrapped = Math.min(d, CWC - d);
        worst = Math.max(worst, Math.max(wrapped, Math.abs(e.cy - f.cy)));
      }
      const bc = w.bandCounts();
      rows.push({ cap: cap, at: startCx === 0 ? 'seam' : 'interior', resident: w.stats().resident, worstKept: worst,
        tracking: w.stats().tracking, bands: bc.bands, natural: bc.natural, extraFine: bc.extraFine });
    }
  }
  /* Settling: walk six steps, then idle. */
  const w = LOD.createWalker({ cells: 3, radius: 3, W: W, H: H, margin: 1, cx: 24, cy: 12 });
  w.walk(SCRIPTS[0] ? LOD.SCRIPTS.oneChunk(6) : []);
  const before = w.bandAudit(), bandsBefore = w.bandCounts();
  w.settle();
  const after = w.bandAudit(), bandsAfter = w.bandCounts();
  return { rows: rows, settle: { before: before, after: after, extraFineBefore: bandsBefore.extraFine, extraFineAfter: bandsAfter.extraFine, settles: w.stats().settled } };
}

/* ============================ B. Pipeline stages ====================================================== */
function stageTable() {
  const rows = [];
  const shared = loadRing(3, 3, places.forest);   /* one generation, five caps: generation does not depend on the cap */
  for (const cap of [500, 2000, 5000, 10000, 20000]) {
    const ring = shared;
    const cells = ring.cells;
    const rankRuns = [], buildRuns = [];
    let ranked = null, pres = null;
    for (let r = 0; r < REPEATS; r++) {
      const t0 = hr();
      ranked = BUDGET.rankCells(cells, cap);
      rankRuns.push(hr() - t0);
      const t1 = hr();
      pres = PRESENT.build({ cells: cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
      buildRuns.push(hr() - t1);
    }
    /* Disposal: move the ring one chunk and evict. */
    const w = LOD.createWalker({ cells: 3, radius: 3, W: W, H: H, margin: 1, cx: W6.chunkOfCell(places.forest.i, places.forest.j, 3, W, H).cx, cy: W6.chunkOfCell(places.forest.i, places.forest.j, 3, W, H).cy });
    w.step(0, 0);
    const f = w.focus();
    w.step(1, 0);
    const want = w.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
    const t2 = hr();
    ring.gen.refocus(want, { x: places.forest.i + 1.5, y: places.forest.j + 0.5 });
    const evictMs = hr() - t2;
    rows.push({
      cap: cap,
      candidates: ring.counts.total,
      candidateRecords: ring.counts.candidateRecords,
      aggregates: ring.counts.aggregates,
      generationMs: r1(ring.genMs),
      generationMsPerCell: r3(ring.genMs / Math.max(1, ring.counts.cellsBuilt)),
      rankMs: r3(median(rankRuns)),
      buildMs: r3(median(buildRuns)),
      totalMs: r3(median(rankRuns) + median(buildRuns)),
      evictMs: r3(evictMs),
      retained: ranked.total,
      individuals: pres.counters.individuals,
      stands: pres.counters.stands,
      impostors: pres.counters.impostors,
      residualStands: pres.counters.residualStands,
      submitted: pres.counters.submitted,
      membership: ranked.membership.size,
      starvedByCandidates: ranked.starvedByCandidates
    });
  }
  /* Scaling: the same cap over 1×, 2×, 4× the candidate set, to show ranking is not quadratic. */
  const scale = [];
  for (const cfg of [{ cells: 2, radius: 3 }, { cells: 3, radius: 3 }, { cells: 4, radius: 3 }]) {
    const ring = loadRing(cfg.cells, cfg.radius, places.forest);
    const runs = [];
    for (let r = 0; r < REPEATS; r++) {
      const t0 = hr();
      BUDGET.rankCells(ring.cells, 5000);
      runs.push(hr() - t0);
    }
    scale.push({ cells: cfg.cells, radius: cfg.radius, candidates: ring.counts.total, rankMs: r3(median(runs)), rankUsPerKCandidates: r3(median(runs) * 1000 / Math.max(1, ring.counts.total / 1000)) });
  }
  return { rows: rows, scaling: scale };
}

/* ============================ C. Residency matrix ====================================================== */
function budgetTable() {
  const rows = [];
  for (const placeName of ['forest', 'sparse', 'coast', 'transition']) {
    const ring = loadRing(3, 3, places[placeName]);
    for (const cap of [500, 2000, 5000, 10000, 20000]) {
      const ranked = BUDGET.rankCells(ring.cells, cap);
      const pres = PRESENT.build({ cells: ring.cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
      const est = BUDGET.counters({
        candidates: ring.counts.total, candidateRecords: ring.counts.candidateRecords, aggregates: ring.counts.aggregates,
        retained: ranked.total, submitted: pres.counters.submitted, residualPopulation: pres.counters.residualPopulation
      });
      rows.push({
        place: placeName, cap: cap, chunks: ring.chunks, cellsBuilt: ring.counts.cellsBuilt,
        candidates: ring.counts.total, candidatePlants: ring.counts.plants, candidateFungi: ring.counts.fungi,
        candidateRecords: ring.counts.candidateRecords, aggregates: ring.counts.aggregates,
        detailedCells: ring.counts.detailedCells, summaryCells: ring.counts.summaryCells,
        retained: ranked.total, retainedPlants: ranked.plants, retainedFungi: ranked.fungi,
        individuals: pres.counters.individuals, residualPopulation: pres.counters.residualPopulation,
        stands: pres.counters.stands, impostors: pres.counters.impostors, residualStands: pres.counters.residualStands,
        submitted: pres.counters.submitted,
        omittedStands: pres.counters.omittedStands, partialStands: pres.counters.partialStands,
        starvedByCandidates: ranked.starvedByCandidates,
        generationMs: r2(ring.genMs), estimateMB: est.estimateMB
      });
    }
  }
  /* Candidate residency is its own bound: the presentation cap stays at 5,000 while records are capped. */
  const cand = [];
  for (const cb of [10000, 25000, 50000, Infinity]) {
    const ring = loadRing(3, 3, places.forest, { candidateBudget: cb, detailMaxDist: 18 });
    const ranked = BUDGET.rankCells(ring.cells, 5000);
    const pres = PRESENT.build({ cells: ring.cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    cand.push({
      candidateBudget: cb === Infinity ? null : cb,
      candidateRecords: ring.counts.candidateRecords, detailedCells: ring.counts.detailedCells, summaryCells: ring.counts.summaryCells,
      aggregates: ring.counts.aggregates, retained: ranked.total, starvedByCandidates: ranked.starvedByCandidates,
      residualPopulation: pres.counters.residualPopulation, represented: pres.counters.represented.plant + pres.counters.represented.fungi,
      candidates: ring.counts.total
    });
  }
  return { rows: rows, candidate: cand };
}

/* ============================ D. Levels, stability, coverage =========================================== */
function presentationTable() {
  const rows = [];
  for (const radius of [2, 3]) {
    const ring = loadRing(3, radius, places.forest);
    const at = dist => ring.cells.map(c => Object.assign({}, c, { dist: dist }));
    const cap = 5000;
    const ranked = BUDGET.rankCells(at(3), cap);
    const near = PRESENT.build({ cells: at(3), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    const mid = PRESENT.build({ cells: at(12), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    const far = PRESENT.build({ cells: at(30), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    const half = BUDGET.rankCells(at(12), 2500);
    const midHalf = PRESENT.build({ cells: at(12), retained: half.retained, membership: half.membership, keptByStand: half.keptByStand });
    const index = new Map(mid.intermediate.map(s => [s.standId, s]));
    let moved = 0, checked = 0;
    for (const s of midHalf.intermediate) {
      const was = index.get(s.standId);
      if (!was) continue;
      checked++;
      if (Math.abs(was.x - s.x) > 1e-12 || Math.abs(was.z - s.z) > 1e-12) moved++;
    }
    const zero = PRESENT.build({ cells: at(3), retained: [] });
    rows.push({
      radius: radius, candidates: ring.counts.total,
      near: { individuals: near.counters.individuals, residual: near.counters.residualStands, stands: near.counters.stands, impostors: near.counters.impostors, omitted: near.counters.omittedStands, partial: near.counters.partialStands },
      mid: { individuals: mid.counters.individuals, stands: mid.counters.stands, impostors: mid.counters.impostors },
      far: { individuals: far.counters.individuals, stands: far.counters.stands, impostors: far.counters.impostors },
      zeroCap: { residualStands: zero.counters.residualStands, residualPopulation: zero.counters.residualPopulation, represented: zero.counters.represented.plant + zero.counters.represented.fungi, authoritative: zero.counters.authoritative.plant + zero.counters.authoritative.fungi },
      stability: { standsChecked: checked, moved: moved }
    });
  }
  return rows;
}

/* ============================ E. Scenario costs ======================================================== */
function scenarioTable() {
  const out = [];
  const focusOf = place => W6.chunkOfCell(place.i, place.j, 3, W, H);

  /* Cold entry: an empty generator filling a full ring. */
  {
    const ring = loadRing(3, 7, places.forest);
    const ranked = BUDGET.rankCells(ring.cells, 5000);
    const t0 = hr();
    PRESENT.build({ cells: ring.cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    out.push({ scenario: 'cold entry (225 chunks, radius 7)', chunks: ring.chunks, cells: ring.counts.cellsBuilt,
      candidates: ring.counts.total, generationMs: r1(ring.genMs), rankMs: null, buildMs: r3(hr() - t0), totalMs: r1(ring.genMs + (hr() - t0)) });
  }
  /* Sustained movement: ten chunk steps east, with the ring kept loaded. */
  {
    const f = focusOf(places.forest);
    const w = LOD.createWalker({ cells: 3, radius: 3, W: W, H: H, margin: 1, cx: f.cx, cy: f.cy });
    w.step(0, 0);
    const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 3, tier: 'high', budgetMs: 4, candidateBudget: 50000, detailMaxDist: 18 });
    gen.plan(w.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist })), { x: places.forest.i + 0.5, y: places.forest.j + 0.5 });
    gen.drain();
    /* Walk toward the land: a step east out of a coastal forest would measure an ocean, not a movement cost. */
    const dir = coverAt(((places.forest.j * W) + (places.forest.i + 10) % W)) >= coverAt(((places.forest.j * W) + (places.forest.i - 10 + W) % W)) ? 1 : -1;
    const times = [];
    for (let n = 0; n < 10; n++) {
      w.step(dir, 0);
      const want = w.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
      const fp = { x: places.forest.i + 0.5 + dir * (n + 1), y: places.forest.j + 0.5 };
      const t0 = hr();
      gen.refocus(want, fp);
      gen.plan(want, fp);
      gen.drain();
      const t1 = hr();
      const ranked = BUDGET.rankCells(gen.cells(), 5000);
      const t2 = hr();
      PRESENT.build({ cells: gen.cells(), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
      times.push({ refocusPlanGen: t1 - t0, rank: t2 - t1, build: hr() - t2, total: hr() - t0 });
    }
    const pick = k => r3(median(times.map(t => t[k]))), worst = k => r3(Math.max(...times.map(t => t[k])));
    const seen = gen.counts();
    out.push({ scenario: 'sustained movement (10 steps, radius 3)', chunks: w.stats().resident, cells: seen.cellsBuilt,
      candidates: seen.total, generationMs: pick('refocusPlanGen'), rankMs: pick('rank'), buildMs: pick('build'),
      totalMs: pick('total'), worstTotalMs: worst('total') });
  }
  /* Rapid movement: a boundary oscillation at every step. */
  {
    const f = focusOf(places.forest);
    const w = LOD.createWalker({ cells: 3, radius: 3, W: W, H: H, margin: 1, cx: f.cx, cy: f.cy });
    w.step(0, 0);
    const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 3, tier: 'high', budgetMs: 4, candidateBudget: 50000, detailMaxDist: 18 });
    gen.plan(w.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist })), { x: places.forest.i + 0.5, y: places.forest.j + 0.5 });
    gen.drain();
    const times = [];
    for (let n = 0; n < 20; n++) {
      w.step(n % 2 ? -1 : 1, 0);
      const want = w.resident().map(e => ({ cx: e.cx, cy: e.cy, dist: e.dist }));
      const fp = { x: places.forest.i + 0.5 + (n % 2 ? -1 : 1), y: places.forest.j + 0.5 };
      const t0 = hr();
      gen.refocus(want, fp); gen.plan(want, fp); gen.drain();
      const ranked = BUDGET.rankCells(gen.cells(), 5000);
      PRESENT.build({ cells: gen.cells(), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
      times.push({ total: hr() - t0 });
    }
    const rc = gen.counts();
    out.push({ scenario: 'rapid movement (boundary oscillation ×20)', chunks: w.stats().resident, cells: rc.cellsBuilt,
      candidates: rc.total, generationMs: null, rankMs: null, buildMs: null,
      totalMs: r3(median(times.map(t => t.total))), worstTotalMs: r3(Math.max(...times.map(t => t.total))) });
  }
  /* Cap change on a loaded ring. */
  {
    const ring = loadRing(3, 3, places.forest);
    const times = [];
    for (const cap of [500, 20000, 500, 20000, 500]) {
      const t0 = hr();
      const ranked = BUDGET.rankCells(ring.cells, cap);
      PRESENT.build({ cells: ring.cells, retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
      times.push(hr() - t0);
    }
    out.push({ scenario: 'cap change (500 ↔ 20,000)', chunks: ring.chunks, cells: ring.counts.cellsBuilt,
      candidates: ring.counts.total, generationMs: null, rankMs: null, buildMs: null,
      totalMs: r3(median(times)), worstTotalMs: r3(Math.max(...times)) });
  }
  /* World replacement: drop everything and rebuild from a different seed. */
  {
    const P2 = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 99 }));
    P2.runYears(1); P2.seedAll(); P2.runYears(3);
    const gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: 3, tier: 'high', budgetMs: 4, candidateBudget: 50000, detailMaxDist: 18 });
    const r = ringWanted(3, 3, places.forest);
    gen.plan(r.wanted, r.focus); gen.drain();
    const t0 = hr();
    gen.replaceSource({ P: P2, surface: S, world: W6 });
    const replaceMs = hr() - t0;
    const t1 = hr();
    gen.plan(r.wanted, r.focus); gen.drain();
    const refillMs = hr() - t1;
    const ranked = BUDGET.rankCells(gen.cells(), 5000);
    const t2 = hr();
    PRESENT.build({ cells: gen.cells(), retained: ranked.retained, membership: ranked.membership, keptByStand: ranked.keptByStand });
    const buildMs = hr() - t2, rc = gen.counts();
    out.push({ scenario: 'world replacement (different seed)', chunks: r.count, cells: rc.cellsBuilt,
      candidates: rc.total, generationMs: r1(refillMs), rankMs: r3(t2 - t1), buildMs: r3(buildMs), replaceMs: r3(replaceMs),
      totalMs: r1(replaceMs + refillMs + buildMs) });
  }
  return out;
}

/* ============================ F. Memory: arithmetic vs measured ======================================= */
function memoryTable() {
  /* Measure the two record shapes the model actually holds. The instances are allocated and retained across the
   * measurement, so the delta is the objects (plus the array that holds them), not the allocator's mood. */
  const sp = (P.species || [])[0] || null;
  const measureShape = (n, make) => {
    const base = heapMB();
    const held = [];
    for (let i = 0; i < n; i++) held.push(make(i));
    const after = heapMB();
    const bytes = GC ? ((after - base) * 1048576) / n : null;
    held.length = 0;
    return { n: n, mb: GC ? r3(after - base) : null, bytesPer: GC ? r1(bytes) : null };
  };
  const recordShape = measureShape(100000, i => ({ sp: sp, x: i * 0.01, z: i * 0.02, rot: i * 0.3, scale: 1, phase: i % 7, h: 1 }));
  const aggregateShape = measureShape(50000, i => ({ sid: i % 40, sp: sp, n: (i % 9) + 1, sx: i * 0.1, sz: i * 0.2 }));

  /* The residency table, with the arithmetic layout, the measured layout applied to the same holdings, and the ratio.
   * (A whole-ring heap delta was tried and rejected: after a forced GC it swung between 0.001 and 3.9 MB for the same
   * holdings, so it is an allocator artefact, not a measurement. The record shapes are what can be measured here.) */
  const rows = [];
  const recB = recordShape.bytesPer || CONTENT.INSTANCE_BYTES;
  const aggB = aggregateShape.bytesPer || CONTENT.AGGREGATE_BYTES;
  for (const cb of [10000, 50000, Infinity]) {
    const ring = loadRing(3, 3, places.forest, { candidateBudget: cb, detailMaxDist: 18 });
    const arithmeticMB = (ring.counts.candidateRecords * CONTENT.INSTANCE_BYTES + ring.counts.aggregates * CONTENT.AGGREGATE_BYTES) / 1048576;
    const measuredMB = (ring.counts.candidateRecords * recB + ring.counts.aggregates * aggB) / 1048576;
    rows.push({ candidateBudget: cb === Infinity ? null : cb, candidateRecords: ring.counts.candidateRecords, aggregates: ring.counts.aggregates,
      cellsBuilt: ring.counts.cellsBuilt, arithmeticMB: r3(arithmeticMB), measuredLayoutMB: GC ? r3(measuredMB) : null,
      ratio: GC && arithmeticMB > 0 ? r1(measuredMB / arithmeticMB) : null });
  }
  return { rows: rows, recordShape: recordShape, aggregateShape: aggregateShape, gc: GC };
}

const t0 = hr();
const lod = lodTable();
const residency = residencyTable();
const stages = stageTable();
const budgets = budgetTable();
const presentation = presentationTable();
const scenarios = scenarioTable();
const memory = memoryTable();
const totalMs = hr() - t0;

const result = {
  spike: 'VISUAL-008 M6 Spike 1 R2', seed: P.p.seed, W: W, H: H, node: process.version,
  host: require('os').cpus()[0].model, repeats: REPEATS, places: places, caps: [500, 2000, 5000, 10000, 20000],
  lod: lod, residency: residency, stages: stages, budgets: budgets, presentation: presentation,
  scenarios: scenarios, memory: memory,
  countersNotAvailableInNode: ['GPU draw calls', 'GPU memory', 'frame times', 'texture uploads'],
  unverified: [
    'frame times and GPU frame pacing (CPU only here; the cloud browser is throttled)',
    'GPU memory and draw-call counters (counts and arithmetic layouts only)',
    'measured heap without --expose-gc (the column is null, not zero)',
    'visual quality as a player judges it (captures are evidence, not a verdict)',
    'hardware and mobile behaviour'
  ]
};

console.log('M6 Spike 1 R2 — living landscape streaming (' + W + 'x' + H + ' cells, seed ' + P.p.seed + ')');
console.log('host ' + result.host + ' / node ' + process.version + ' / ' + REPEATS + ' repeats / gc ' + (GC ? 'exposed' : 'not exposed'));
console.log('places: ' + Object.entries(places).map(([n, p]) => n + '(' + p.i + ',' + p.j + ', cover ' + p.cover + ')').join(', '));

console.log('\nA. LOD rebuilds, one script each (before = Spike 0 rule; after = hysteresis margin 1 / 2)');
console.log('cells radius script        before new/step reband/step | m1 new/step reband/step | m2 new/step reband/step | resident  coarser  slack  tracking');
for (const row of lod) {
  const f = x => String(x.newChunks).padStart(6) + '/' + String(x.newPerStep).padEnd(5) + String(x.rebands).padStart(5) + '/' + String(x.rebandsPerStep).padEnd(5);
  console.log(String(row.cells).padStart(5) + String(row.radius).padStart(7) + ' ' + row.script.padEnd(13) + f(row.before) + ' |' + f(row.margin1) + ' |' + f(row.margin2) +
    String(row.margin1.resident).padStart(9) + String(row.margin1.coarser).padStart(9) + String(row.margin1.maxSlack).padStart(7) + String(row.margin1.tracking).padStart(10));
}

console.log('\nA2. Wrapped residency under restricted caps, band cost, and settling');
console.log('cap    at          resident  worst kept  tracking  bands 0/1/2  natural 0/1/2  extra-fine');
for (const r of residency.rows) {
  console.log(String(r.cap).padStart(4) + '  ' + r.at.padEnd(10) + String(r.resident).padStart(9) + String(r.worstKept).padStart(12) +
    String(r.tracking).padStart(10) + ('  ' + r.bands.join('/')).padStart(14) + ('  ' + r.natural.join('/')).padStart(14) + String(r.extraFine).padStart(12));
}
const st = residency.settle;
console.log('settle: slack ' + st.before.maxSlack + ' -> ' + st.after.maxSlack + ', coarser ' + st.before.coarser + ' -> ' + st.after.coarser +
  ', extra-fine bands ' + st.extraFineBefore + ' -> ' + st.extraFineAfter + ', settles ' + st.settles);

console.log('\nB. Pipeline stages, dense ring (forest, 3 cells, radius 3), per rebuild');
console.log('cap    candidates  records  aggr  gen ms  rank ms  build ms  evict ms  total  retained  ind/stand/imp/residual  submitted  starved');
for (const r of stages.rows) {
  console.log(String(r.cap).padStart(5) + String(r.candidates).padStart(12) + String(r.candidateRecords).padStart(9) + String(r.aggregates).padStart(6) +
    String(r.generationMs).padStart(8) + String(r.rankMs).padStart(9) + String(r.buildMs).padStart(10) + String(r.evictMs).padStart(10) +
    String(r.totalMs).padStart(7) + String(r.retained).padStart(10) +
    ('  ' + r.individuals + '/' + r.stands + '/' + r.impostors + '/' + r.residualStands).padStart(24) +
    String(r.submitted).padStart(11) + String(r.starvedByCandidates ? 'yes' : 'no').padStart(9));
}
console.log('scaling (cap 5,000):');
for (const s of stages.scaling) console.log('  ' + s.cells + ' cells/chunk, radius ' + s.radius + ': ' + String(s.candidates).padStart(7) + ' candidates, rank ' + String(s.rankMs).padStart(7) + ' ms (' + s.rankUsPerKCandidates + ' µs per 1k)');

console.log('\nC. Residency matrix (3 cells, radius 3): presentation cap × environment');
console.log('place       cap  candidates  records  aggr  retained  residual  ind  stands  impostors  submitted  omitted  partial  est MB  starved');
for (const r of budgets.rows) {
  console.log(r.place.padEnd(11) + String(r.cap).padStart(6) + String(r.candidates).padStart(12) + String(r.candidateRecords).padStart(9) + String(r.aggregates).padStart(6) +
    String(r.retained).padStart(10) + String(r.residualPopulation).padStart(10) + String(r.individuals).padStart(6) + String(r.stands).padStart(8) +
    String(r.impostors).padStart(11) + String(r.submitted).padStart(11) + String(r.omittedStands).padStart(9) + String(r.partialStands).padStart(9) +
    String(r.estimateMB.total).padStart(8) + String(r.starvedByCandidates ? 'yes' : 'no').padStart(9));
}
console.log('\nC2. Candidate residency is independent of the presentation cap (forest, presentation cap 5,000)');
console.log('candidate budget  records  detailed  aggregate-only  aggregates  retained  residual  starved');
for (const r of budgets.candidate) {
  console.log((r.candidateBudget === null ? 'none' : String(r.candidateBudget)).padStart(16) + String(r.candidateRecords).padStart(9) +
    String(r.detailedCells).padStart(10) + String(r.summaryCells).padStart(16) + String(r.aggregates).padStart(12) + String(r.retained).padStart(10) +
    String(r.residualPopulation).padStart(10) + String(r.starvedByCandidates ? 'yes' : 'no').padStart(9));
}

console.log('\nD. Presentation levels, coverage and placement stability (forest, cap 5,000)');
console.log('radius  near ind/res/stand/imp (omitted, partial)   at d=12   at d=30   zero-cap residual  stands moved');
for (const r of presentation) {
  console.log(String(r.radius).padStart(6) + ('  ' + r.near.individuals + '/' + r.near.residual + '/' + r.near.stands + '/' + r.near.impostors + ' (' + r.near.omitted + ', ' + r.near.partial + ')').padEnd(44) +
    (r.mid.individuals + '/' + r.mid.stands + '/' + r.mid.impostors).padStart(10) +
    (r.far.individuals + '/' + r.far.stands + '/' + r.far.impostors).padStart(10) +
    ('  ' + r.zeroCap.residualStands + ' stands, ' + r.zeroCap.represented + '/' + r.zeroCap.authoritative).padStart(20) +
    ('  ' + r.stability.moved + '/' + r.stability.standsChecked).padStart(14));
}

console.log('\nE. Scenario costs (total synchronous work per rebuild; not frame times)');
console.log('scenario                                        chunks  cells  candidates  gen/refill ms  rank ms  build ms  total ms  worst ms');
for (const r of scenarios) {
  console.log(r.scenario.padEnd(47) + String(r.chunks).padStart(6) + String(r.cells).padStart(7) + String(r.candidates).padStart(12) +
    String(r.generationMs === null ? '–' : r.generationMs).padStart(15) + String(r.rankMs === null ? '–' : r.rankMs).padStart(9) +
    String(r.buildMs === null ? '–' : r.buildMs).padStart(10) + String(r.totalMs).padStart(10) + String(r.worstTotalMs === undefined ? '–' : r.worstTotalMs).padStart(10));
}

console.log('\nF. Memory: arithmetic layouts vs measured heap (' + (GC ? 'GC forced' : 'run with --expose-gc for the measured column') + ')');
const rs = memory.recordShape, as = memory.aggregateShape;
console.log('placement record: arithmetic ' + CONTENT.INSTANCE_BYTES + ' B, measured ' +
  (rs.bytesPer === null ? '– (no --expose-gc)' : rs.bytesPer + ' B over ' + rs.n + ' records') + ' (including the holding array)');
console.log('species aggregate: arithmetic ' + CONTENT.AGGREGATE_BYTES + ' B, measured ' +
  (as.bytesPer === null ? '– (no --expose-gc)' : as.bytesPer + ' B over ' + as.n + ' aggregates') + ' (including the holding array)');
console.log('candidate budget  records  aggregates  arithmetic MB  measured-layout MB  ratio');
for (const r of memory.rows) {
  console.log((r.candidateBudget === null ? 'none' : String(r.candidateBudget)).padStart(16) + String(r.candidateRecords).padStart(9) + String(r.aggregates).padStart(12) +
    String(r.arithmeticMB).padStart(15) + String(r.measuredLayoutMB === null ? '–' : r.measuredLayoutMB).padStart(20) +
    String(r.ratio === null ? '–' : '×' + r.ratio).padStart(8));
}

console.log('\ntotal ' + totalMs.toFixed(0) + ' ms');
if (process.argv.includes('--json')) {
  fs.writeFileSync(path.join(__dirname, 'bench-results.json'), JSON.stringify(result, null, 2) + '\n');
  console.log('wrote spike1/bench-results.json');
}
