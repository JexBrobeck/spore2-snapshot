/* spike1/budget.js — VISUAL-008 M6 Spike 1 R2: two independent residency bounds and an indexed selection.
 *
 * R1 had one knob (the individual-instance cap) and one selection path that sorted every candidate and then searched the
 * retained list once per candidate (`present.js`'s `retained.some(...)`), which is O(n²) in the retained count. R2 fixes
 * both errors the audit named:
 *
 *   candidate residency      full placement records the generator holds — bounded in content.js, reported here.
 *   presentation residency   representations the presentation is allowed to draw individually — bounded here.
 *
 * The two are independent. A small presentation cap no longer implies a small candidate set, and a candidate budget that
 * is smaller than the presentation budget *starves* it — which is reported (`starvedByCandidates`) instead of silently
 * producing a thin foreground.
 *
 * Selection is O(cells·log cells + budget): cells are ordered once by (distance, cell index), and instances are taken in
 * that order until the budget is reached. Membership is a `Set` of `cell|kind|index`, so presentation construction never
 * searches a list. No per-candidate sort is performed on the main path.
 */
(function (root) {
  'use strict';

  const INSTANCE_BYTES = 48;   /* arithmetic record layout, declared once (full placement record) */
  const AGGREGATE_BYTES = 32;  /* arithmetic record layout (one cell×kind×species aggregate) */

  function membershipKey(k, kind, index) { return k + '|' + kind + '|' + index; }
  function standKey(k, kind, sid) { return k + '|' + kind + '|' + sid; }
  function speciesId(sp) {
    if (!sp) return 'unknown';
    return sp.id === undefined ? String(sp.name || 'unknown') : sp.id;
  }

  /**
   * Rank and select, once per rebuild.
   *   cells      [{ k, dist, counts, summary, detailed, plants, fungi }] from content.cells()
   *   budget     presentation residency (individual representations)
   * Returns the retained instances, an O(1) membership index, per-stand kept counts, and the accounting that shows
   * whether the presentation budget could actually be filled from the candidate residency it was given.
   */
  function rankCells(cells, budget, opts) {
    const o = opts || {};
    const limit = budget === undefined || budget === null || budget < 0 ? Infinity : budget | 0;
    const list = (cells || []).slice().sort((a, b) => (a.dist - b.dist) || (a.k - b.k));
    const retained = [], membership = new Set(), keptByStand = new Map();
    let candidates = 0, detailedCandidates = 0, plants = 0, fungi = 0;
    for (const c of list) {
      candidates += (c.counts ? c.counts.plant + c.counts.fungi : (c.plants ? c.plants.length : 0) + (c.fungi ? c.fungi.length : 0));
      if (c.detailed && c.plants && c.fungi) detailedCandidates += c.plants.length + c.fungi.length;
    }
    let full = false;
    outer:
    for (const c of list) {
      if (!c.detailed || !c.plants || !c.fungi) continue;   /* aggregate-only cells cannot supply individuals */
      for (let i = 0; i < c.plants.length; i++) {
        if (retained.length >= limit) { full = true; break outer; }
        const item = c.plants[i];
        retained.push({ kind: 'plant', k: c.k, index: i, dist: c.dist, item: item });
        membership.add(membershipKey(c.k, 'plant', i));
        const sk = standKey(c.k, 'plant', speciesId(item.sp));
        keptByStand.set(sk, (keptByStand.get(sk) || 0) + 1);
        plants++;
      }
      for (let i = 0; i < c.fungi.length; i++) {
        if (retained.length >= limit) { full = true; break outer; }
        const item = c.fungi[i];
        retained.push({ kind: 'fungi', k: c.k, index: i, dist: c.dist, item: item });
        membership.add(membershipKey(c.k, 'fungi', i));
        const sk = standKey(c.k, 'fungi', speciesId(item.sp));
        keptByStand.set(sk, (keptByStand.get(sk) || 0) + 1);
        fungi++;
      }
    }
    const starvedByCandidates = limit !== Infinity && retained.length < limit && detailedCandidates < limit;
    return {
      retained: retained, membership: membership, keptByStand: keptByStand,
      candidates: candidates, detailedCandidates: detailedCandidates,
      plants: plants, fungi: fungi, total: retained.length,
      starvedByCandidates: starvedByCandidates,
      ms: o.timer ? o.timer() : undefined
    };
  }

  /** Compatibility path for callers that already have an instance list: bucket by distance, then take in rank order. */
  function applyCap(candidates, cap) {
    const list = candidates || [];
    const limit = cap === undefined || cap === null || cap < 0 ? list.length : cap | 0;
    const buckets = new Map();
    for (const e of list) {
      const d = Math.floor(e.dist);
      if (!buckets.has(d)) buckets.set(d, []);
      buckets.get(d).push(e);
    }
    const keys = [...buckets.keys()].sort((a, b) => a - b);
    const retained = [];
    outer:
    for (const d of keys) {
      const bucket = buckets.get(d);
      bucket.sort((a, b) => (a.k - b.k) || (a.index - b.index) || (a.kind === 'plant' ? -1 : 1));
      for (const e of bucket) {
        if (retained.length >= limit) break outer;
        retained.push(e);
      }
    }
    const membership = new Set();
    let plants = 0, fungi = 0;
    for (const e of retained) { membership.add(membershipKey(e.k, e.kind, e.index)); if (e.kind === 'plant') plants++; else fungi++; }
    return { retained: retained, membership: membership, dropped: list.length - retained.length, plants: plants, fungi: fungi, total: retained.length };
  }

  function visibleOf(retained, opts) {
    const o = opts || {};
    const maxDist = o.maxDist === undefined ? Infinity : o.maxDist;
    const out = [];
    for (const e of retained) if (e.dist <= maxDist) out.push(e);
    return out;
  }

  /** The counter block the bench and the HUD share. Bytes are arithmetic, and each residency is named separately. */
  function counters(o) {
    const s = o || {};
    const candidateRecords = s.candidateRecords || 0;
    const aggregates = s.aggregates || 0;
    const retained = s.retained || 0;
    const submission = s.submitted || 0;
    const bytes = {
      candidateRecords: candidateRecords * INSTANCE_BYTES,
      aggregates: aggregates * AGGREGATE_BYTES,
      presentationRecords: retained * INSTANCE_BYTES
    };
    const mb = n => Math.round((n / 1048576) * 1000) / 1000;
    return {
      candidates: s.candidates || 0,
      candidateRecords: candidateRecords,
      aggregates: aggregates,
      retained: retained,
      presentationRecords: retained,
      submitted: submission,
      visible: s.visible === undefined ? retained : s.visible,
      dropped: Math.max(0, (s.candidates || 0) - retained),
      residualPopulation: s.residualPopulation || 0,
      plants: s.plants || 0, fungi: s.fungi || 0,
      generationMs: s.generationMs || 0,
      cellsBuilt: s.cellsBuilt || 0,
      estimateMB: {
        candidateRecords: mb(bytes.candidateRecords),
        aggregates: mb(bytes.aggregates),
        presentationRecords: mb(bytes.presentationRecords),
        total: mb(bytes.candidateRecords + bytes.aggregates + bytes.presentationRecords)
      }
    };
  }

  const api = { INSTANCE_BYTES, AGGREGATE_BYTES, rankCells, applyCap, visibleOf, counters, membershipKey, standKey, speciesId };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeBudget = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
