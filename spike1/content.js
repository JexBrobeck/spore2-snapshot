/* spike1/content.js — VISUAL-008 M6 Spike 1: incremental biological content over authoritative planet records.
 *
 * Spike 0 measured the cost of a chunk's content but built it in one go, per chunk, on whatever thread asked. Spike 1
 * makes the unit of work a *cell of content*, exactly as the road map requires, so that:
 *
 *   - generation is interruptible between cells — `step(deadlineMs)` returns when its time is spent, and the queue keeps
 *     its place (a cell is atomic; a cell is ~0.25 ms measured in Spike 0, so the granularity is the whole reason this
 *     is possible);
 *   - nearby cells and visible cells come first, so the ground under the player is dressed before the horizon;
 *   - work for a world incarnation that no longer exists is cancelled rather than installed;
 *   - placement is deterministic: every cell's content comes from the surface's own `placeVegetation`/`placeFungi` with
 *     the planet's own seed, so unloading, reloading, walking back, or rebuilding after a tier change at the same tier
 *     produce the same plants in the same places, whatever order they were generated in.
 *
 * What this file does NOT do: it never writes to the planet. `P.species`, cover arrays, elev/ice and every other
 * authoritative field are read-only inputs here. Presentation sampling (`sample`) is a *view* of the generated content
 * and has no path back into the simulation.
 *
 * Engine-agnostic: no DOM, no THREE.
 */
(function (root) {
  'use strict';

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const wrapI = (i, W) => ((i % W) + W) % W;

  /** A stable identity for one cell's content: used to compare, cache and prove determinism. */
  function cellKey(k) { return k | 0; }

  /** Everything the presentation needs about one generated cell, without holding the generator's internals. */
  function summarizeCell(k, plants, fungi) {
    return { k: k, plants: plants, fungi: fungi, count: plants.length + fungi.length };
  }

  /**
   * The generator.
   *   P, surface       the authoritative planet and the surface's own placement functions
   *   world            spike0/world.js, for `chunkCells` — chunk arithmetic is not re-derived here
   *   cells, tier      chunk size and the presentation tier (tier is part of identity: a different tier is different
   *                    instances, which is correct, because the tier changes how many a cell carries)
   *   budgetMs         advisory per-step budget; a cell may overrun it and that is counted like Spike 0 counts it
   *   minCells         always finish at least this many cells per step, so a tiny budget cannot stall progress
   */
  function createGenerator(opts) {
    const o = opts || {};
    const P = o.P, S = o.surface, world = o.world;
    if (!P || !S || !world) throw new Error('content generator needs P, surface and world');
    const cells = o.cells || 3, tier = o.tier || 'high', W = P.W, H = P.H;
    const budgetMs = o.budgetMs === undefined ? 4 : o.budgetMs;
    const minCells = o.minCells === undefined ? 1 : o.minCells;
    const clock = o.clock || nowMs;

    const built = new Map();      /* k -> { k, plants, fungi } */
    let queue = [];               /* [{ k, cx, cy, dist }] */
    const queued = new Set();
    let epoch = 0, lastPlan = null;
    const stat = {
      cellsBuilt: 0, cellsQueued: 0, steps: 0, generationMs: 0, overshoot: 0,
      cancelled: 0, abandonedCells: 0, evictedCells: 0, plants: 0, fungi: 0, worlds: 1, tier: tier
    };

    /** Cells of one chunk, in a deterministic order (row-major from the chunk's own origin, wrapping in longitude). */
    function cellsOf(cx, cy) {
      const r = world.chunkCells(cx, cy, cells, W, H), out = [];
      const jEnd = Math.min(H, r.j0 + cells);
      for (let j = Math.max(0, r.j0); j < jEnd; j++) {
        for (let di = 0; di < cells; di++) {
          const i = wrapI(r.i0 + di, W);
          out.push(j * W + i);
        }
      }
      return out;
    }

    /** Replace the pending work with the cells of `wanted` (nearest first), keeping everything already built. */
    function plan(wanted) {
      queue = []; queued.clear();
      const list = (wanted || []).slice().sort((a, b) => (a.dist - b.dist) || (a.cy - b.cy) || (a.cx - b.cx));
      for (const w of list) {
        for (const k of cellsOf(w.cx, w.cy)) {
          if (built.has(k) || queued.has(k)) continue;
          queued.add(k);
          queue.push({ k: k, cx: w.cx, cy: w.cy, dist: w.dist });
        }
      }
      stat.cellsQueued = queue.length;
      lastPlan = { cells: list.length, pending: queue.length };
      return queue.length;
    }

    function buildCell(entry) {
      const t0 = clock();
      const plants = S.placeVegetation(P, entry.k, tier) || [];
      const fungi = S.placeFungi(P, entry.k, tier) || [];
      const rec = summarizeCell(entry.k, plants, fungi);
      const ms = clock() - t0;
      stat.generationMs += ms;
      stat.cellsBuilt++;
      stat.plants += plants.length;
      stat.fungi += fungi.length;
      if (ms > budgetMs) stat.overshoot++;
      return rec;
    }

    /**
     * Process queued cells until the deadline. Cells are atomic on purpose: a cell is the granularity at which
     * generation can be stopped without leaving half a stand of trees behind, and it is small enough that the overshoot
     * is one cell (~0.25 ms measured), not one chunk.
     */
    function step(deadlineMs) {
      const budget = deadlineMs === undefined ? budgetMs : deadlineMs;
      const t0 = clock();
      let done = 0;
      stat.steps++;
      while (queue.length && (done < minCells || clock() - t0 < budget)) {
        const entry = queue.shift();
        queued.delete(entry.k);
        built.set(entry.k, buildCell(entry));
        done++;
        if (done >= minCells && clock() - t0 >= budget) break;
      }
      return done;
    }

    /** Run to completion with a generous budget: used by measurement, never by a frame. */
    function drain(maxSteps) {
      let n = 0, guard = 0;
      while (queue.length && guard++ < (maxSteps || 100000)) { step(budgetMs); n++; }
      return n;
    }

    /**
     * The focus moved: work that is no longer wanted is dropped. Pending cells are simply abandoned; built cells outside
     * the ring are evicted, because residency is bounded by the ring and not by the trail the player has walked — a
     * generator that kept every cell it ever built would grow without limit on a circumnavigation. Content is
     * deterministic, so an evicted cell returns identical when it is generated again, which is why evicting is safe.
     */
    function refocus(wanted) {
      const keep = new Set();
      for (const w of wanted || []) for (const k of cellsOf(w.cx, w.cy)) keep.add(k);
      const before = queue.length;
      queue = queue.filter(e => keep.has(e.k));
      queued.clear(); for (const e of queue) queued.add(e.k);
      stat.abandonedCells += before - queue.length;
      let evicted = 0;
      for (const k of [...built.keys()]) if (!keep.has(k)) { built.delete(k); evicted++; stat.plants -= 0; }
      stat.evictedCells = (stat.evictedCells || 0) + evicted;
      if (before !== queue.length || evicted) stat.cancelled++;
      return before - queue.length;
    }

    /** A different world incarnation: nothing generated for the old one may be shown or counted. */
    function worldReplaced() {
      epoch++;
      queue = []; queued.clear(); built.clear();
      stat.cancelled++;
      stat.worlds++;
      return epoch;
    }

    function instances() {
      const keys = [...built.keys()].sort((a, b) => a - b), out = [];
      for (const k of keys) {
        const rec = built.get(k);
        for (const p of rec.plants) out.push({ kind: 'plant', k: k, item: p });
        for (const f of rec.fungi) out.push({ kind: 'fungi', k: k, item: f });
      }
      return out;
    }

    /** Counts only: the authoritative population is P's own species model, and this never feeds back into it. */
    function counts() {
      let plants = 0, fungi = 0, cellsBuilt = 0;
      for (const rec of built.values()) { plants += rec.plants.length; fungi += rec.fungi.length; cellsBuilt++; }
      return { cellsBuilt: cellsBuilt, plants: plants, fungi: fungi, total: plants + fungi };
    }

    return {
      plan: plan, step: step, drain: drain, refocus: refocus, worldReplaced: worldReplaced,
      instances: instances, counts: counts,
      builtCells: () => [...built.values()].sort((a, b) => a.k - b.k),
      has: k => built.has(k),
      cell: k => built.get(k) || null,
      pending: () => queue.length,
      epoch: () => epoch,
      lastPlan: () => lastPlan,
      stats: () => Object.assign({}, stat, {
        pending: queue.length, builtCells: built.size, epoch: epoch,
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

  const api = { createGenerator, authoritativeCounts, cellKey, summarizeCell };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
