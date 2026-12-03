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

  /**
   * Which job the frame owes the field texture, given the world it is looking at now and the one it built last.
   *
   *   'none'    — the installed texture is the right one (or a refresh is not yet due)
   *   'world'   — a different world: build it now, never show another world's geography late
   *   'refresh' — the same world whose recorded data has moved: build it off the main thread, under the floor
   *
   * Why a function and not an inline condition: Codex's M5 R2 verification found that replacing a world with another
   * world of the same seed and grid changed the geographic fingerprint but left the installed texture and the build
   * count untouched. The old inline test called "a different world" a difference of seed, grid, view target and tier —
   * and a same-seed replacement differs in none of them, so a *replacement* took the deferred-refresh path (or, if the
   * floor had not passed, no path at all) and kept drawing the old geography. A world is now also identified by the
   * planet object and by its save generation (`_stId`): either changing means a different world, not a newer year of
   * this one. Those two are runtime identities — they decide *when* to rebuild — and neither is ever part of a content
   * key, so a permanent identity is still what a save stores.
   */
  function fieldJob(o) {
    const s = o || {}, floor = s.refreshFloorMs === undefined ? 20000 : s.refreshFloorMs;
    /* Identity is decided **first**, before any key is compared. Two worlds of one seed start from the same geography,
     * so a replacement can arrive with field keys identical to the ones on screen; while the key comparison ran first
     * that case returned 'none', and the live texture kept belonging to the world that had been replaced — the bookkeeping
     * (`lastPlanet`, the save generation, the world key) silently stayed on the old incarnation until some later drift
     * made the keys differ. A different incarnation is a world job whatever its first field looks like; the cost is a
     * cache hit when the picture really is the same, not a rebuild. */
    const otherWorld = !s.hasTexture || s.worldKey !== s.lastWorldKey
      || s.planet !== s.lastPlanet || (s.stId | 0) !== (s.lastStId | 0);
    if (otherWorld) return 'world';
    const stale = s.fieldKey !== s.lastFieldKey || s.tier !== s.lastTier;
    if (!stale) return 'none';
    return s.nowMs - (s.lastBuildAt || 0) > floor ? 'refresh' : 'none';
  }

  /**
   * What to do with a worker's reply: 'stale', 'failed' or 'accept'.
   *
   * Identity comes first, and that order is the whole point. The handler used to test `!m.ok` before `m.id/m.key`, so an
   * *obsolete* request's failure — a build for a world the player already left — disabled the worker, cleared the pending
   * key and reported an error for a request nobody was waiting for. A reply is this request's news only when it carries
   * this request's id and key; if it does not, it is stale whether it succeeded or failed.
   */
  function geoReply(reply, seq, pendingKey) {
    const m = reply || {};
    if (m.id !== seq || m.key !== pendingKey) return 'stale';
    return m.ok ? 'accept' : 'failed';
  }

  const api = { createCache, fieldJob, geoReply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Vis3DCache = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
