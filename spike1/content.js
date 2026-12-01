/* spike1/content.js — VISUAL-008 M6 Spike 1 R2: incremental biological content with *separate* candidate residency.
 *
 * Spike 0 measured that a chunk's content costs ~10× its terrain, and that content cost scales with cells, not chunks.
 * Spike 1 R1 made the unit of work a cell and kept every cell's full placement records; the audit found the consequence:
 * the individual-instance cap could be read as bounding memory, when the generator itself held every candidate of every
 * resident cell. R2 separates the two residencies explicitly:
 *
 *   candidate residency      full placement records (`plants`, `fungi`) for cells near enough to be drawn individually.
 *                            Bounded independently by `candidateBudget`; a cell that is degraded keeps its summary only.
 *   aggregate residency      one compact record per (cell, kind, species): count, summed x/z, species id. Always held
 *                            for every generated cell, so presentation can draw a distant cell without its records.
 *
 * The generator still:
 *   - generates per cell, interruptibly, nearest first (`step`, `plan`);
 *   - cancels work for content that is no longer wanted (`refocus`), and evicts cells outside the ring so residency is
 *     bounded by the ring and not by the trail the player has walked;
 *   - is deterministic: content is a pure function of (planet, cell, tier), so degrading a cell and regenerating it later
 *     returns the same placements, and an evicted cell returns identical when the ring comes back;
 *   - never writes to the planet.
 *
 * R2 also removes the world-replacement ambiguity the audit named. The generator owns a *source* (`P`, surface, world,
 * tier). `replaceSource(src)` is the one safe way to install a new authoritative world: it clears every built cell, the
 * queue, the counters and the aggregates, bumps the epoch, and refuses to build any cell whose queued entry carries an
 * older epoch. Recreating the generator is equally valid; `worldReplaced()` is kept only as the "drop everything, I will
 * install a source next" operation and is documented as such.
 *
 * Engine-agnostic: no DOM, no THREE.
 */
(function (root) {
  'use strict';

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const wrapI = (i, W) => ((i % W) + W) % W;

  /** Bytes one full placement record is *assumed* to cost. Arithmetic, declared once; not a measurement. */
  const INSTANCE_BYTES = 48;
  /** Bytes one aggregate species group costs: species reference, count, two sums (x, z). Arithmetic. */
  const AGGREGATE_BYTES = 32;

  function cellKey(k) { return k | 0; }
  function speciesId(sp) {
    if (!sp) return 'unknown';
    return sp.id === undefined ? String(sp.name || 'unknown') : sp.id;
  }

  /** Compact per-species aggregate of one cell's placements. The whole point: it survives when the records do not. */
  function aggregateOf(plants, fungi) {
    const one = list => {
      const m = new Map();
      for (const it of list) {
        const sid = speciesId(it.sp);
        let g = m.get(sid);
        if (!g) m.set(sid, g = { sid: sid, sp: it.sp, n: 0, sx: 0, sz: 0 });
        g.n++; g.sx += it.x; g.sz += it.z;
      }
      return [...m.values()];
    };
    return { plant: one(plants), fungi: one(fungi) };
  }

  function createGenerator(opts) {
    const o = opts || {};
    if (!o.P || !o.surface || !o.world) throw new Error('content generator needs P, surface and world');
    let src = { P: o.P, surface: o.surface, world: o.world, tier: o.tier || 'high' };
    const cells = o.cells || 3;
    const budgetMs = o.budgetMs === undefined ? 4 : o.budgetMs;
    const minCells = o.minCells === undefined ? 1 : o.minCells;
    const clock = o.clock || nowMs;
    let candidateBudget = o.candidateBudget === undefined || o.candidateBudget === null || o.candidateBudget < 0 ? Infinity : o.candidateBudget;
    /* Cells farther than this are summarised as soon as they are built: detail is for what can be seen individually. */
    let detailMaxDist = o.detailMaxDist === undefined || o.detailMaxDist === null ? Infinity : o.detailMaxDist;

    const built = new Map();      /* k -> cell record */
    let queue = [];
    const queued = new Set();
    let epoch = 0, lastPlan = null, focus = null;
    const stat = {
      cellsBuilt: 0, cellsQueued: 0, steps: 0, generationMs: 0, overshoot: 0,
      cancelled: 0, abandonedCells: 0, evictedCells: 0, plants: 0, fungi: 0, worlds: 1, tier: src.tier,
      degradedCells: 0, degradedRecords: 0, upgradedCells: 0, revisedCells: 0,
      staleRefused: 0, candidateRecords: 0
    };
    let cookie = 0;                /* bumped by replaceSource; queued entries carry it */

    function cellsOf(cx, cy) {
      const r = src.world.chunkCells(cx, cy, cells, src.P.W, src.P.H), out = [];
      const jEnd = Math.min(src.P.H, r.j0 + cells);
      for (let j = Math.max(0, r.j0); j < jEnd; j++) {
        for (let di = 0; di < cells; di++) out.push(j * src.P.W + wrapI(r.i0 + di, src.P.W));
      }
      return out;
    }

    /** Exact scene distance (cells) from a continuous focus to a cell's centre, longitude wrapped. */
    function distOf(k, f) {
      if (!f) return 0;
      const W = src.P.W, i = k % W, j = (k / W) | 0;
      let dx = Math.abs((i + 0.5) - f.x); dx = Math.min(dx, W - dx);
      const dy = Math.abs((j + 0.5) - f.y);
      return Math.hypot(dx, dy);
    }

    function buildCell(entry) {
      const t0 = clock();
      const P = src.P, S = src.surface, W = P.W;
      const plants = S.placeVegetation(P, entry.k, src.tier) || [];
      const fungi = S.placeFungi(P, entry.k, src.tier) || [];
      const ms = clock() - t0;
      stat.generationMs += ms;
      stat.cellsBuilt++;
      stat.plants += plants.length;
      stat.fungi += fungi.length;
      if (ms > budgetMs) stat.overshoot++;
      const dist = entry.dist === undefined ? distOf(entry.k, focus) : entry.dist;
      const detailed = dist <= detailMaxDist;
      const rec = {
        k: entry.k, dist: dist, epoch: epoch, revision: 0,
        counts: { plant: plants.length, fungi: fungi.length },
        summary: aggregateOf(plants, fungi),
        plants: detailed ? plants : null,
        fungi: detailed ? fungi : null,
        detailed: detailed
      };
      if (detailed) stat.candidateRecords += rec.counts.plant + rec.counts.fungi;
      return rec;
    }

    /** Convert one detailed cell to summary-only, keeping its aggregate and its counts. */
    function degrade(rec) {
      if (!rec || !rec.detailed) return 0;
      const n = (rec.plants ? rec.plants.length : 0) + (rec.fungi ? rec.fungi.length : 0);
      rec.plants = null; rec.fungi = null; rec.detailed = false;
      stat.candidateRecords -= n;
      stat.degradedCells++; stat.degradedRecords += n;
      return n;
    }

    /** Candidate residency is bounded on its own: the farthest detailed cells lose their records first. */
    function enforceCandidateBudget() {
      if (candidateBudget === Infinity) return 0;
      let freed = 0;
      while (stat.candidateRecords > candidateBudget) {
        let far = null;
        for (const rec of built.values()) if (rec.detailed && (!far || rec.dist > far.dist)) far = rec;
        if (!far) break;
        freed += degrade(far);
      }
      return freed;
    }

    /** A summarised cell that is wanted individually again: regenerate its records, deterministically. */
    function upgradeNear() {
      const up = [];
      for (const rec of built.values()) {
        if (!rec.detailed && rec.dist <= detailMaxDist) up.push(rec);
      }
      up.sort((a, b) => (a.dist - b.dist) || (a.k - b.k));
      for (const rec of up) {
        if (candidateBudget !== Infinity && stat.candidateRecords + rec.counts.plant + rec.counts.fungi > candidateBudget) break;
        const P = src.P, S = src.surface;
        rec.plants = S.placeVegetation(P, rec.k, src.tier) || [];
        rec.fungi = S.placeFungi(P, rec.k, src.tier) || [];
        rec.detailed = true;
        stat.candidateRecords += rec.counts.plant + rec.counts.fungi;
        stat.upgradedCells++;
      }
      return up.length;
    }

    /**
     * Replace the authoritative source. Everything derived from the old world is dropped in one operation: no built
     * cell, no aggregate, no pending entry and no counter from the previous incarnation survives, and every queued
     * entry carries a cookie that no longer matches, so a step cannot install old-world content.
     */
    function replaceSource(next) {
      const n = next || {};
      src = {
        P: n.P || src.P,
        surface: n.surface || src.surface,
        world: n.world || src.world,
        tier: n.tier || src.tier
      };
      built.clear(); queue = []; queued.clear();
      cookie++;
      epoch++;
      stat.worlds++;
      stat.cancelled++;
      stat.plants = 0; stat.fungi = 0;
      stat.candidateRecords = 0;
      stat.degradedCells = 0; stat.degradedRecords = 0; stat.upgradedCells = 0;
      lastPlan = null;
      return epoch;
    }

    /** Drop generated state without installing a source: the caller must create a generator (or replace the source). */
    function worldReplaced() {
      built.clear(); queue = []; queued.clear(); cookie++; epoch++;
      stat.worlds++; stat.cancelled++;
      stat.plants = 0; stat.fungi = 0; stat.candidateRecords = 0;
      return epoch;
    }

    function plan(wanted, focusPoint) {
      focus = focusPoint || focus;
      queue = []; queued.clear();
      const list = (wanted || []).slice().sort((a, b) => (a.dist - b.dist) || (a.cy - b.cy) || (a.cx - b.cx));
      /* Distances of cells already built follow the focus, so candidate degradation and presentation levels are exact. */
      for (const rec of built.values()) rec.dist = distOf(rec.k, focus);
      for (const w of list) {
        for (const k of cellsOf(w.cx, w.cy)) {
          if (built.has(k) || queued.has(k)) continue;
          queued.add(k);
          queue.push({ k: k, cx: w.cx, cy: w.cy, cookie: cookie });
        }
      }
      enforceCandidateBudget();
      upgradeNear();
      stat.cellsQueued = queue.length;
      lastPlan = { cells: list.length, pending: queue.length, epoch: epoch };
      return queue.length;
    }

    function step(deadlineMs) {
      const budget = deadlineMs === undefined ? budgetMs : deadlineMs;
      const t0 = clock();
      let done = 0;
      stat.steps++;
      while (queue.length && (done < minCells || clock() - t0 < budget)) {
        const entry = queue.shift();
        queued.delete(entry.k);
        if (entry.cookie !== cookie) { stat.staleRefused++; continue; }   /* old world: never installed */
        built.set(entry.k, buildCell(entry));
        done++;
        if (done >= minCells && clock() - t0 >= budget) break;
      }
      enforceCandidateBudget();
      return done;
    }

    function drain(maxSteps) {
      let n = 0, guard = 0;
      while (queue.length && guard++ < (maxSteps || 100000)) { step(budgetMs); n++; }
      return n;
    }

    function refocus(wanted, focusPoint) {
      focus = focusPoint || focus;
      const keep = new Set();
      for (const w of wanted || []) for (const k of cellsOf(w.cx, w.cy)) keep.add(k);
      const before = queue.length;
      queue = queue.filter(e => keep.has(e.k));
      queued.clear(); for (const e of queue) queued.add(e.k);
      stat.abandonedCells += before - queue.length;
      let evicted = 0;
      for (const k of [...built.keys()]) {
        if (keep.has(k)) continue;
        const rec = built.get(k);
        if (rec.detailed) stat.candidateRecords -= (rec.plants ? rec.plants.length : 0) + (rec.fungi ? rec.fungi.length : 0);
        built.delete(k); evicted++;
      }
      stat.evictedCells += evicted;
      for (const rec of built.values()) rec.dist = distOf(rec.k, focus);
      enforceCandidateBudget();
      upgradeNear();
      if (before !== queue.length || evicted) stat.cancelled++;
      return before - queue.length;
    }

    /**
     * Local invalidation: authoritative vegetation/fungal records changed while these cells are still resident. The
     * cells are regenerated from the current source and keep their distance; untouched cells are not rebuilt.
     */
    function revise(keys) {
      const list = (keys || []).slice();
      let n = 0;
      for (const k of list) {
        const rec = built.get(k);
        if (!rec) continue;
        if (rec.detailed) stat.candidateRecords -= (rec.plants ? rec.plants.length : 0) + (rec.fungi ? rec.fungi.length : 0);
        const P = src.P, S = src.surface;
        const plants = S.placeVegetation(P, k, src.tier) || [];
        const fungi = S.placeFungi(P, k, src.tier) || [];
        rec.counts = { plant: plants.length, fungi: fungi.length };
        rec.summary = aggregateOf(plants, fungi);
        rec.plants = rec.detailed ? plants : null;
        rec.fungi = rec.detailed ? fungi : null;
        if (rec.detailed) stat.candidateRecords += plants.length + fungi.length;
        rec.revision++;
        stat.revisedCells++; n++;
      }
      enforceCandidateBudget();
      return n;
    }

    /** Change the candidate-record bound on a live generator: records are degraded or upgraded, content is unchanged. */
    function setCandidateBudget(n) {
      candidateBudget = n === undefined || n === null || n < 0 ? Infinity : n;
      enforceCandidateBudget();
      upgradeNear();
      return candidateBudget;
    }
    function setDetailMaxDist(d) {
      detailMaxDist = d === undefined || d === null ? Infinity : d;
      for (const rec of built.values()) rec.dist = distOf(rec.k, focus);
      enforceCandidateBudget();
      upgradeNear();
      return detailMaxDist;
    }

    function instances() {
      const keys = [...built.keys()].sort((a, b) => a - b), out = [];
      for (const k of keys) {
        const rec = built.get(k);
        if (!rec.detailed) continue;
        for (const p of rec.plants) out.push({ kind: 'plant', k: k, item: p });
        for (const f of rec.fungi) out.push({ kind: 'fungi', k: k, item: f });
      }
      return out;
    }

    /** Presentation's view: summaries for every cell (detailed or not), in cell order. */
    function cellViews() {
      return [...built.values()].sort((a, b) => a.k - b.k).map(rec => ({
        k: rec.k, dist: rec.dist, counts: rec.counts, summary: rec.summary,
        detailed: rec.detailed, revision: rec.revision,
        plants: rec.plants, fungi: rec.fungi
      }));
    }

    function counts() {
      let plants = 0, fungi = 0, detailedCells = 0, aggregates = 0, detailedCandidates = 0;
      for (const rec of built.values()) {
        plants += rec.counts.plant; fungi += rec.counts.fungi;
        if (rec.detailed) { detailedCells++; detailedCandidates += rec.counts.plant + rec.counts.fungi; }
        aggregates += rec.summary.plant.length + rec.summary.fungi.length;
      }
      return {
        cellsBuilt: built.size, plants: plants, fungi: fungi, total: plants + fungi,
        detailedCells: detailedCells, summaryCells: built.size - detailedCells,
        candidateRecords: detailedCandidates, aggregates: aggregates, epoch: epoch
      };
    }

    return {
      plan: plan, step: step, drain: drain, refocus: refocus, revise: revise,
      replaceSource: replaceSource, worldReplaced: worldReplaced,
      setCandidateBudget: setCandidateBudget, setDetailMaxDist: setDetailMaxDist,
      instances: instances, cells: cellViews, builtCells: cellViews, counts: counts,
      has: k => built.has(k),
      cell: k => built.get(k) || null,
      pending: () => queue.length,
      epoch: () => epoch,
      lastPlan: () => lastPlan,
      source: () => src,
      stats: () => Object.assign({}, stat, {
        pending: queue.length, builtCells: built.size, epoch: epoch,
        candidateRecords: stat.candidateRecords,
        candidateBudget: candidateBudget === Infinity ? null : candidateBudget,
        detailMaxDist: detailMaxDist === Infinity ? null : detailMaxDist,
        aggregates: [...built.values()].reduce((n, r) => n + r.summary.plant.length + r.summary.fungi.length, 0),
        avgCellMs: stat.cellsBuilt ? stat.generationMs / stat.cellsBuilt : 0
      })
    };
  }

  /**
   * The authoritative population, counted from the planet's own records — never from what has been generated. This is
   * the number a diagnostic HUD must show as "simulation records", beside "resident content" and "rendered content".
   */
  function authoritativeCounts(P, cells, world, cx, cy) {
    const W = P.W, H = P.H, r = world.chunkCells(cx, cy, cells, W, H);
    let cover = 0, species = 0, cellsIn = 0;
    for (let j = Math.max(0, r.j0); j < Math.min(H, r.j0 + cells); j++) {
      for (let di = 0; di < cells; di++) {
        const k = j * W + wrapI(r.i0 + di, W);
        cellsIn++;
        for (const sp of P.species || []) {
          const c = sp.cover ? sp.cover[k] : 0;
          if (c > 0) { cover += c; species++; }
        }
      }
    }
    return { cells: cellsIn, cover: cover, speciesCells: species };
  }

  const api = { createGenerator, authoritativeCounts, cellKey, speciesId, aggregateOf, INSTANCE_BYTES, AGGREGATE_BYTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
