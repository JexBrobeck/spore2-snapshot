/* spike1/present.js — VISUAL-008 M6 Spike 1 R2: three levels, a residual representation under budget pressure, and an
 * indexed build.
 *
 * R1 decided levels per *stand* and built them by walking every placement record, then asking `retained.some(...)` for
 * each candidate — O(n²) — and it left a near stand with no retained individuals drawing nothing at all. The audit named
 * both. R2:
 *
 *   - decides the level per **cell**, from the camera's distance (kept per cell, sticky across rebuilds);
 *   - builds from the generator's **aggregates** (cell × kind × species: count, summed x/z), so a cell whose full
 *     records were degraded is still presented with its authoritative population;
 *   - looks retention up in a `Set` (`membership`) and per-stand counts in a `Map` — no searches;
 *   - draws a **residual stand** for the part of a near stand the presentation budget excluded, so a forest under a small
 *     cap thins toward clusters instead of turning barren. Whole stands that lost every individual are counted
 *     (`omittedStands`), partial losses are counted (`partialStands`), and the population is partitioned exactly once:
 *
 *         authoritative(count) = individuals + residual            (near)
 *                              = stand count                          (intermediate)
 *                              = impostor count                       (distant)
 *
 *     so nothing is double-counted and nothing silently disappears. `counters.doubleCounted` is the check (always 0).
 *
 * Levels still do not pop (a coarsened level is kept until `POP_MARGIN` past its threshold), and placement still does not
 * depend on the level or the budget: a stand's centre is the mean of its authoritative placements, not of the retained
 * subset.
 */
(function (root) {
  'use strict';

  const NEAR_MAX = 6;
  const MID_MAX = 18;
  const POP_MARGIN = 0.25;

  function naturalLevel(dist, nearMax, midMax) {
    const near = nearMax === undefined ? NEAR_MAX : nearMax, mid = midMax === undefined ? MID_MAX : midMax;
    return dist <= near ? 0 : dist <= mid ? 1 : 2;
  }
  /**
   * Sticky level: refine immediately, coarsen only beyond the margin.
   *
   * Spike 2 (VISUAL-008 M6) passes its own band edges: Spike 1's 6/18-cell bands were tuned for a top-down map where
   * the whole ring was on screen, while a 3D observer has a horizon, so the bands are stated in cells of *that* view.
   * The defaults are unchanged, so every Spike 1 rule and check still reads exactly as delivered.
   */
  function levelFor(dist, previous, nearMax, midMax) {
    const near = nearMax === undefined ? NEAR_MAX : nearMax, mid = midMax === undefined ? MID_MAX : midMax;
    const nat = naturalLevel(dist, near, mid);
    if (previous === undefined || previous === null) return nat;
    if (nat < previous) return nat;
    const keepUntil = previous === 0 ? near * (1 + POP_MARGIN) : previous === 1 ? mid * (1 + POP_MARGIN) : Infinity;
    return dist > keepUntil ? nat : previous;
  }
  function speciesId(sp) {
    if (!sp) return 'unknown';
    return sp.id === undefined ? String(sp.name || 'unknown') : sp.id;
  }
  const standKey = (k, kind, sid) => k + '|' + kind + '|' + sid;

  /** Fill in membership / keptByStand for callers that only pass a retained list (the compatibility path). */
  function indexRetained(retained) {
    const membership = new Set(), keptByStand = new Map();
    for (const e of retained) {
      membership.add(e.k + '|' + e.kind + '|' + e.index);
      const sk = standKey(e.k, e.kind, speciesId(e.item.sp));
      keptByStand.set(sk, (keptByStand.get(sk) || 0) + 1);
    }
    return { membership: membership, keptByStand: keptByStand };
  }

  /** Cells without a summary (older callers pass arrays): group them here, once. */
  function summaryOf(cell) {
    if (cell.summary) return cell.summary;
    const one = list => {
      const m = new Map();
      for (const it of list || []) {
        const sid = speciesId(it.sp);
        let g = m.get(sid);
        if (!g) m.set(sid, g = { sid: sid, sp: it.sp, n: 0, sx: 0, sz: 0 });
        g.n++; g.sx += it.x; g.sz += it.z;
      }
      return [...m.values()];
    };
    return { plant: one(cell.plants), fungi: one(cell.fungi) };
  }

  function build(opts) {
    const o = opts || {};
    const cells = o.cells || [];
    const retained = o.retained || [];
    const previous = o.previous || null;
    const nearMax = o.nearMax === undefined ? NEAR_MAX : o.nearMax;
    const midMax = o.midMax === undefined ? MID_MAX : o.midMax;
    const idx = o.membership ? { membership: o.membership, keptByStand: o.keptByStand || new Map() } : indexRetained(retained);
    const membership = idx.membership, keptByStand = idx.keptByStand;

    const byCell = new Map();   /* k -> retained entries, for the near level */
    if (!o.membership) {
      for (const e of retained) {
        if (!byCell.has(e.k)) byCell.set(e.k, []);
        byCell.get(e.k).push(e);
      }
    } else {
      for (const e of retained) {
        if (!byCell.has(e.k)) byCell.set(e.k, []);
        byCell.get(e.k).push(e);
      }
    }

    const nextLevels = new Map();
    const near = [], residual = [], intermediate = [], distant = [];
    const byKind = {
      plant: { authoritative: 0, individual: 0, residual: 0, stand: 0, impostor: 0 },
      fungi: { authoritative: 0, individual: 0, residual: 0, stand: 0, impostor: 0 }
    };
    let omittedStands = 0, partialStands = 0;
    const farAcc = new Map();   /* k|kind -> { k, kind, count, bySpecies: Map, sp } */

    for (const cell of cells) {
      const dist = cell.dist === undefined ? 0 : cell.dist;
      const key = 'c' + cell.k;
      const prev = previous ? previous.get(key) : undefined;
      const level = levelFor(dist, prev, nearMax, midMax);
      nextLevels.set(key, level);
      const summary = summaryOf(cell);
      for (const kind of ['plant', 'fungi']) {
        const groups = summary[kind] || [];
        for (const g of groups) {
          const n = g.n === undefined ? 0 : g.n;
          const cx = n ? g.sx / n : 0, cz = n ? g.sz / n : 0;
          byKind[kind].authoritative += n;
          const sk = standKey(cell.k, kind, g.sid);
          if (level === 0) {
            let kept = 0;
            for (const e of byCell.get(cell.k) || []) {
              if (e.kind !== kind || speciesId(e.item.sp) !== g.sid) continue;
              if (!membership.has(e.k + '|' + e.kind + '|' + e.index)) continue;
              near.push({
                standId: sk, k: cell.k, kind: kind, speciesId: g.sid, species: g.sp,
                x: e.item.x, z: e.item.z, rot: e.item.rot, scale: e.item.scale, phase: e.item.phase, h: e.item.h, level: 0
              });
              kept++;
            }
            byKind[kind].individual += kept;
            const lost = n - kept;
            if (lost > 0) {
              /* The fallback: the excluded part of a near stand stays visible as a stand at the same centre. */
              residual.push({
                standId: sk + '|residual', k: cell.k, kind: kind, speciesId: g.sid, species: g.sp,
                x: cx, z: cz, count: lost, kept: kept, total: n, distance: dist, level: 0, residual: true
              });
              byKind[kind].residual += lost;
            }
            if (n > 0 && kept === 0) omittedStands++;
            else if (kept > 0 && kept < n) partialStands++;
          } else if (level === 1) {
            const kept = o.membership ? (keptByStand.get(sk) || 0) : 0;
            intermediate.push({
              standId: sk, k: cell.k, kind: kind, speciesId: g.sid, species: g.sp,
              x: cx, z: cz, count: n, kept: kept, distance: dist, level: 1
            });
            byKind[kind].stand += n;
          } else {
            const fk = cell.k + '|' + kind;
            let f = farAcc.get(fk);
            if (!f) farAcc.set(fk, f = { k: cell.k, kind: kind, count: 0, bySpecies: new Map(), sp: g.sp, sx: 0, sz: 0 });
            f.count += n; f.sx += g.sx; f.sz += g.sz;
            f.bySpecies.set(g.sid, (f.bySpecies.get(g.sid) || 0) + n);
            if (!f.sp) f.sp = g.sp;
          }
        }
      }
    }

    for (const f of farAcc.values()) {
      let top = null, topN = -1;
      for (const [sid, n] of f.bySpecies) if (n > topN) { topN = n; top = sid; }
      let sp = f.sp;
      for (const cell of cells) {
        if (cell.k !== f.k) continue;
        const groups = summaryOf(cell)[f.kind] || [];
        for (const g of groups) if (g.sid === top) sp = g.sp;
        break;
      }
      distant.push({
        standId: f.k + '|' + f.kind, cellStandIds: [...f.bySpecies.keys()].map(sid => standKey(f.k, f.kind, sid)),
        k: f.k, kind: f.kind, speciesId: top, species: sp,
        x: f.count ? f.sx / f.count : 0, z: f.count ? f.sz / f.count : 0,
        count: f.count, level: 2, impostor: true
      });
      byKind[f.kind].impostor += f.count;
    }

    const represented = {
      plant: byKind.plant.individual + byKind.plant.residual + byKind.plant.stand + byKind.plant.impostor,
      fungi: byKind.fungi.individual + byKind.fungi.residual + byKind.fungi.stand + byKind.fungi.impostor
    };
    const authoritative = { plant: byKind.plant.authoritative, fungi: byKind.fungi.authoritative };
    const doubleCounted = (represented.plant - authoritative.plant) + (represented.fungi - authoritative.fungi);
    const residualPopulation = byKind.plant.residual + byKind.fungi.residual;

    return {
      near: near, residual: residual, intermediate: intermediate, distant: distant, levels: nextLevels,
      byKind: byKind, nearMax: nearMax, midMax: midMax,
      counters: {
        individuals: near.length,
        residualStands: residual.length,
        stands: intermediate.length,
        impostors: distant.length,
        submitted: near.length + residual.length + intermediate.length + distant.length,
        retained: retained.length,
        candidates: authoritative.plant + authoritative.fungi,
        residualPopulation: residualPopulation,
        droppedByBudget: residualPopulation,
        omittedStands: omittedStands,
        partialStands: partialStands,
        doubleCounted: doubleCounted,
        represented: represented,
        authoritative: authoritative,
        distinctSpecies: new Set([...cells].flatMap(c => {
          const s = summaryOf(c);
          return (s.plant || []).map(g => g.sid).concat((s.fungi || []).map(g => g.sid));
        })).size
      }
    };
  }

  const api = { NEAR_MAX, MID_MAX, POP_MARGIN, naturalLevel, levelFor, build, indexRetained };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePresent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
