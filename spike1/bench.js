/* spike1/bench.js — VISUAL-008 M6 Spike 1 measurements.
 *
 * Three tables, each answering a question the directive asks:
 *
 *   A. LOD hysteresis — the same movement scripts, run through the *same* walker, with the Spike 0 stateless rule
 *      (margin 0) and with hysteresis (margin 1 and 2). Rebuild counts before and after, plus the residency and band
 *      audit that decide whether the saving was paid for with missing or permanently wrong detail.
 *   C. Content budgets — experimental resident caps of 500 … 20,000 over real planets, at several chunk granularities
 *      and ring radii, at a dense forest, a sparse environment, a coastline and a biome transition. Candidates,
 *      retained/visible/submitted, measured CPU generation cost, and bytes (labelled as the arithmetic they are).
 *   D. Presentation levels — what each level submits at each distance, and whether identity and placement survive
 *      revisiting and a cap change.
 *
 * Usage:  node spike1/bench.js [--json]
 * Method: medians over `REPEATS` runs where a timing is noisy; single values where the value is deterministic (counts,
 * candidate totals). Every timing is `process.hrtime.bigint()`. Node numbers are CPU on this host, never frame times,
 * and never hardware GPU evidence.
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

const P = new SIM.Planet(Object.assign({}, SIM.DEFAULTS, { seed: 424242 }));
P.runYears(1);
P.seedAll();
P.runYears(3);
const W = P.W, H = P.H;

/* ---- representative places, found from the data rather than chosen by hand --------------------------------------- */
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
    if (e > 0.5 && c > 0) sparseC.push(k);                 /* vegetated but poor: a sparse stand, not bare rock */
    const nb = [P.elev[j * W + (i + 1) % W], P.elev[j * W + (i - 1 + W) % W]];
    if (e > 0.5 && c > 0 && (nb[0] <= 0 || nb[1] <= 0)) coastC.push(k);   /* a vegetated shoreline */
    if (P.biome) {
      const b = P.biome[k];
      const bRight = P.biome[j * W + (i + 1) % W], bDown = P.biome[((j + 1) % H) * W + i];
      if (e > 0.5 && c > 0 && (bRight !== b || bDown !== b)) transitionC.push(k); /* a vegetated biome edge */
    }
  }
  sparseC.sort((a, b) => coverAt(a) - coverAt(b));
  const pick = (list, fallback) => (list.length ? list[(list.length / 2) | 0] : fallback);
  const sparse = pick(sparseC, high), coast = pick(coastC, pick(sparseC, deep)), transition = pick(transitionC, forest);
  const at = k => ({ k: k, i: k % W, j: (k / W) | 0, elev: r2(P.elev[k]), cover: r3(coverAt(k)), biome: P.biome ? P.biome[k] : null });
  return { forest: at(forest), sparse: at(sparse), coast: at(coast), transition: at(transition), ocean: at(deep) };
}
const places = findPlaces();

/* ---- A. LOD hysteresis, before and after --------------------------------------------------------------- */
const SCRIPTS = ['oneChunk', 'oscillation', 'diagonal', 'reversal', 'antimeridian'];
function runScript(cells, radius, margin, scriptName, start) {
  const runs = [];
  for (let r = 0; r < REPEATS; r++) {
    const walker = LOD.createWalker({
      cells: cells, radius: radius, W: W, H: H, maxResident: 4096,
      margin: margin, hysteresis: margin > 0, cx: start.cx, cy: start.cy
    });
    walker.walk(LOD.SCRIPTS[scriptName](scriptName === 'oneChunk' ? 20 : 40));
    const s = walker.stats(), audit = walker.bandAudit();
    runs.push({
      newChunks: s.newChunks, rebands: s.rebands, builds: s.builds, steps: s.steps,
      newPerStep: r2(s.newChunks / s.steps), rebandsPerStep: r2(s.rebands / s.steps),
      maxResident: s.maxResident, resident: s.resident, refined: s.refined, coarsened: s.coarsened,
      coarser: audit.coarser, maxSlack: audit.maxSlack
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

/* ---- C. Content budgets ------------------------------------------------------------------------------ */
function generateRing(cells, radius, centre, tier) {
  const cwc = Math.ceil(W / cells), chc = Math.ceil(H / cells);
  const focus = W6.chunkOfCell(centre.i, centre.j, cells, W, H);
  const wanted = [];
  for (let dy = -radius; dy <= radius; dy++) {
    const cy = focus.cy + dy;
    if (cy < 0 || cy >= chc) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = ((focus.cx + dx) % cwc + cwc) % cwc;
      wanted.push({ cx: cx, cy: cy, dist: Math.max(Math.abs(dx), Math.abs(dy)) });
    }
  }
  const ms = [];
  let gen = null;
  for (let r = 0; r < 3; r++) {
    gen = CONTENT.createGenerator({ P: P, surface: S, world: W6, cells: cells, tier: tier || 'high', budgetMs: 4 });
    gen.plan(wanted);
    const t0 = hr();
    while (gen.pending()) gen.step(1e9);
    ms.push(hr() - t0);
  }
  /* Distance in scene units (one cell = one unit, Spike 0's prototype scale), because the presentation thresholds are
   * distances on the ground, not ring steps. A ring distance of 3 at 3 cells per chunk is 9 units, which is the
   * intermediate band — the units mistake would have drawn the whole ring as "near" and made the levels untestable. */
  const cellDist = k => {
    const c = W6.chunkOfCell(k % W, (k / W) | 0, cells, W, H);
    const ddx = Math.min(Math.abs(c.cx - focus.cx), cwc - Math.abs(c.cx - focus.cx));
    return Math.max(ddx, Math.abs(c.cy - focus.cy)) * cells;
  };
  const cellViews = gen.builtCells().map(c => ({ k: c.k, plants: c.plants, fungi: c.fungi, dist: cellDist(c.k) }));
  const candidates = [];
  for (const c of gen.builtCells()) {
    const d = cellDist(c.k);
    for (let i = 0; i < c.plants.length; i++) candidates.push({ kind: 'plant', k: c.k, index: i, dist: d, item: c.plants[i] });
    for (let i = 0; i < c.fungi.length; i++) candidates.push({ kind: 'fungi', k: c.k, index: i, dist: d, item: c.fungi[i] });
  }
  return { gen: gen, ms: median(ms), cellsBuilt: gen.counts().cellsBuilt, plants: gen.counts().plants,
    fungi: gen.counts().fungi, chunks: wanted.length, candidates: candidates, cellViews: cellViews, focus: focus, cwc: cwc };
}

const CAPS = [500, 2000, 5000, 10000, 20000];
function budgetTable() {
  const out = [];
  for (const cells of [2, 3, 4]) for (const radius of [2, 3]) {
    for (const placeName of ['forest', 'sparse', 'coast', 'transition']) {
      const ring = generateRing(cells, radius, places[placeName], 'high');
      for (const cap of CAPS) {
        const capped = BUDGET.applyCap(ring.candidates, cap);
        const pres = PRESENT.build({ cells: ring.cellViews, retained: capped.retained });
        const visible = BUDGET.visibleOf(capped.retained, { maxDist: 2 }); /* the ring's inner two rings: "on screen" */
        out.push({
          cells: cells, radius: radius, place: placeName, cap: cap,
          chunks: ring.chunks, cellsBuilt: ring.cellsBuilt,
          candidates: ring.candidates.length, candidatePlants: ring.plants, candidateFungi: ring.fungi,
          retained: capped.total, retainedPlants: capped.plants, retainedFungi: capped.fungi,
          dropped: capped.dropped, visible: visible.length, submitted: pres.counters.submitted,
          individuals: pres.counters.individuals, stands: pres.counters.stands, impostors: pres.counters.impostors,
          species: pres.counters.distinctSpecies,
          generationMs: r2(ring.ms),
          recordBytes: capped.total * BUDGET.INSTANCE_BYTES,
          recordMB: r3((capped.total * BUDGET.INSTANCE_BYTES) / 1048576),
          instanceBufferMB: r3((capped.total * 64) / 1048576),
          capBinding: ring.candidates.length > cap
        });
      }
    }
  }
  return out;
}

/* ---- D. Presentation levels: counts and stability ------------------------------------------------------ */
function presentationTable() {
  const rows = [];
  for (const radius of [2, 3]) {
    const ring = generateRing(3, radius, places.forest, 'high');
    const capped = BUDGET.applyCap(ring.candidates, 5000);
    const at = dist => ring.cellViews.map(c => ({ k: c.k, plants: c.plants, fungi: c.fungi, dist: dist }));
    const near = PRESENT.build({ cells: at(3), retained: capped.retained });
    const mid = PRESENT.build({ cells: at(12), retained: capped.retained });
    const far = PRESENT.build({ cells: at(30), retained: capped.retained });
    /* Placement stability is measured at the intermediate level, where stands are the unit: a stand present in both the
     * full-cap and half-cap builds must keep its centre and species exactly. */
    const mid2 = PRESENT.build({ cells: at(12), retained: BUDGET.applyCap(ring.candidates, 5000).retained });
    const midHalf = PRESENT.build({ cells: at(12), retained: BUDGET.applyCap(ring.candidates, 2500).retained });
    const index = new Map();
    for (const s of mid2.intermediate) index.set(s.standId, s);
    let moved = 0, checked = 0;
    for (const s of midHalf.intermediate) {
      const was = index.get(s.standId);
      if (!was) continue;
      checked++;
      if (Math.abs(was.x - s.x) > 1e-12 || Math.abs(was.z - s.z) > 1e-12) moved++;
    }
    rows.push({
      radius: radius, cap: 5000, candidates: ring.candidates.length,
      near: { individuals: near.counters.individuals, stands: near.counters.stands, impostors: near.counters.impostors },
      mid: { individuals: mid.counters.individuals, stands: mid.counters.stands, impostors: mid.counters.impostors },
      far: { individuals: far.counters.individuals, stands: far.counters.stands, impostors: far.counters.impostors },
      halfCap: { retained: 2500, individuals: midHalf.counters.individuals, stands: midHalf.counters.stands },
      stability: { standsChecked: checked, moved: moved }
    });
  }
  return rows;
}

const t0 = hr();
const result = {
  spike: 'VISUAL-008 M6 Spike 1', seed: P.p.seed, W: W, H: H, node: process.version,
  host: require('os').cpus()[0].model, repeats: REPEATS, places: places, caps: CAPS,
  lod: lodTable(), budgets: budgetTable(), presentation: presentationTable(),
  countersNotAvailableInNode: ['GPU draw calls', 'GPU memory', 'frame times'],
  unverified: [
    'frame times and GPU frame pacing (CPU only here; the cloud browser is throttled)',
    'GPU memory and draw-call counters (estimated from counts and record layout)',
    'visual quality as a player judges it (screenshots are evidence, not a verdict)',
    'hardware and mobile behaviour'
  ]
};
const totalMs = hr() - t0;

/* ---- print --------------------------------------------------------------------------------------------- */
console.log('M6 Spike 1 — living landscape streaming (' + W + 'x' + H + ' cells, seed ' + P.p.seed + ')');
console.log('host ' + result.host + ' / node ' + process.version + ' / ' + REPEATS + ' repeats');
console.log('places: ' + Object.entries(places).map(([n, p]) => n + '(' + p.i + ',' + p.j + ', cover ' + p.cover + ')').join(', '));

console.log('\nA. LOD rebuilds, one script each (before = Spike 0 rule; after = hysteresis margin 1 / 2)');
console.log('cells radius script        before new/step reband/step | m1 new/step reband/step | m2 new/step reband/step | resident  coarser  slack');
for (const row of result.lod) {
  const f = x => String(x.newChunks).padStart(6) + '/' + String(x.newPerStep).padEnd(5) + String(x.rebands).padStart(5) + '/' + String(x.rebandsPerStep).padEnd(5);
  console.log(String(row.cells).padStart(5) + String(row.radius).padStart(7) + ' ' + row.script.padEnd(13) + f(row.before) + ' |' + f(row.margin1) + ' |' + f(row.margin2) +
    String(row.margin1.resident).padStart(9) + String(row.margin1.coarser).padStart(9) + String(row.margin1.maxSlack).padStart(7));
}

console.log('\nC. Content budgets — forest and coast at cells 3, radius 3 (candidate counts are deterministic)');
console.log('place    cap   chunks cells   cand  retained (plant/fungi)  visible submitted  gen ms  record MB');
for (const r of result.budgets.filter(x => x.cells === 3 && x.radius === 3 && (x.place === 'forest' || x.place === 'coast'))) {
  console.log(r.place.padEnd(9) + String(r.cap).padStart(6) + String(r.chunks).padStart(8) + String(r.cellsBuilt).padStart(6) +
    String(r.candidates).padStart(7) + (String(r.retained) + ' (' + r.retainedPlants + '/' + r.retainedFungi + ')').padStart(20) +
    String(r.visible).padStart(9) + String(r.submitted).padStart(10) + String(r.generationMs).padStart(8) + String(r.recordMB).padStart(11));
}
const peak = result.budgets.reduce((a, b) => (b.candidates > a.candidates ? b : a), result.budgets[0]);
console.log('most candidates in any measured configuration: ' + peak.candidates + ' (' + peak.place + ', cells ' + peak.cells + ', radius ' + peak.radius + ')');

console.log('\nC2. Granularity and ring radius at cap 5,000 (content cost scales with cells, not chunks)');
console.log('place      cells  radius  chunks   cells      cand  retained  gen ms  record MB  individuals/stands/impostors');
for (const r of result.budgets.filter(x => x.cap === 5000 && (x.place === 'forest' || x.place === 'sparse' || x.place === 'transition'))) {
  console.log(r.place.padEnd(11) + String(r.cells).padStart(5) + String(r.radius).padStart(7) + String(r.chunks).padStart(8) +
    String(r.cellsBuilt).padStart(8) + String(r.candidates).padStart(10) + String(r.retained).padStart(10) +
    String(r.generationMs).padStart(8) + String(r.recordMB).padStart(11) +
    ('  ' + r.individuals + '/' + r.stands + '/' + r.impostors).padStart(12));
}

console.log('\nD. Presentation levels (forest, cap 5,000) and placement stability');
console.log('radius  near/stands/impostors at d=3   at d=12   at d=30   half-cap stands  moved/checked');
for (const r of result.presentation) {
  console.log(String(r.radius).padStart(6) +
    (r.near.individuals + '/' + r.near.stands + '/' + r.near.impostors).padStart(30) +
    (r.mid.individuals + '/' + r.mid.stands + '/' + r.mid.impostors).padStart(10) +
    (r.far.individuals + '/' + r.far.stands + '/' + r.far.impostors).padStart(10) +
    String(r.halfCap.stands).padStart(17) + ('  ' + r.stability.moved + '/' + r.stability.standsChecked).padStart(15));
}

console.log('\ntotal ' + totalMs.toFixed(0) + ' ms');
if (process.argv.includes('--json')) {
  fs.writeFileSync(path.join(__dirname, 'bench-results.json'), JSON.stringify(result, null, 2) + '\n');
  console.log('wrote spike1/bench-results.json');
}
