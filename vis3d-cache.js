/* vis3d-cache.js — VISUAL-006 M5 R3: a bounded, explicitly evicting cache for GPU resources.
 *
 * QA-008 found three texture deletions and three allocations per planet identity switch, and a long frame on warm
 * returns: the module disposed the surface, cloud and ocean textures and immediately rebuilt them, so revisiting a
 * world paid the whole cost again. This is the smallest honest fix — keep a few worlds' textures, keyed by the same
 * identity the field already uses (seed, grid, body, tier and the data fingerprint), and dispose exactly what falls
 * out of the window.
 *
 * Properties the caller relies on, all of which the tests check:
 *
 *   - Bounded: at most `max` entries are held; a new entry evicts the least recently used.
 *   - Explicit: every eviction and every clear calls `dispose(value)` exactly once. Nothing is silently dropped and
 *     nothing is disposed twice, because ownership moves to the cache on `set`.
 *   - Identity-first: `get` never invents a miss into a hit; a key is compared by string equality only, so a save
 *     loaded over a world (new fingerprint, new key) cannot be served the old geography.
 *   - Non-destructive: `set` with a key already present replaces the value and disposes the old one, so a worker
 *     refinement can upgrade a surface without leaking the one it replaced.
 *
 * Engine-agnostic and DOM-free: classic script (window.Vis3DCache), required by the tests.
 */
(function (root) {
  'use strict';

  function createCache(opts) {
    const o = opts || {}, max = Math.max(1, (o.max | 0) || 3), dispose = o.dispose || function () {};
    const map = new Map(); // insertion order is recency order: re-set moves an entry to the end
    const stat = { size: 0, hits: 0, misses: 0, sets: 0, evicted: 0, disposed: 0, cleared: 0 };

    function drop(k) {
      const v = map.get(k);
      if (v === undefined) return false;
      map.delete(k);
      try { dispose(v); } catch (e) { /* a disposal that throws must not stop the eviction */ }
      stat.disposed++;
      return true;
    }

    return {
      get(k) {
        if (!map.has(k)) { stat.misses++; return null; }
        const v = map.get(k);
        map.delete(k); map.set(k, v); // touch: most recently used
        stat.hits++;
        return v;
      },
      has(k) { return map.has(k); },
      set(k, v) {
        if (map.has(k)) {
          const old = map.get(k);
          map.delete(k);
          try { dispose(old); } catch (e) { /* see drop */ }
          stat.disposed++;
        }
        map.set(k, v);
        stat.sets++;
        while (map.size > max) drop(map.keys().next().value);
        stat.size = map.size;
        return map.size;
      },
      delete(k) { const ok = drop(k); stat.size = map.size; return ok; },
      clear() {
        for (const k of [...map.keys()]) drop(k);
        stat.cleared++;
        stat.size = 0;
      },
      keys() { return [...map.keys()]; },
      /** Walk the values without disturbing recency: used to mark textures for re-upload after a context restore. */
      each(fn) { for (const v of map.values()) fn(v); },
      stats() { return Object.assign({}, stat, { size: map.size, max }); },
      max: () => max
    };
  }

  const api = { createCache };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Vis3DCache = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
