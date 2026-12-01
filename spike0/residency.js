/* spike0/residency.js — VISUAL-007 M6 Spike 0: which chunks are alive, in what order they are built, and who owns the
 * resources they share.
 *
 * The audit's requirements this file answers, in the prototype's own terms:
 *   - bounded residency with a focus that follows the camera (not a fixed region);
 *   - a stated build order (nearest first, then what the camera is looking at, then the direction of travel);
 *   - an honest budget: work is admitted per tick, and a build that overruns the box is *counted*, never hidden;
 *   - explicit ownership: a shared texture outlives a chunk eviction while another chunk still references it;
 *   - work belonging to a superseded world incarnation is abandoned rather than installed.
 *
 * Engine-agnostic: the caller supplies `build(entry)` and `electricity` (a clock). No DOM, no THREE.
 */
(function (root) {
  'use strict';

  /**
   * Refcounted pool for resources shared between chunks (terrain textures, materials, the water plane).
   * `dispose` is called exactly once, only when nothing references the entry and it falls out of the unused window.
   */
  function createPool(opts) {
    const o = opts || {}, keep = Math.max(0, o.keep | 0 || 0), dispose = o.dispose || function () {};
    const entries = new Map(); /* key -> { value, refs, used } */
    const stat = { made: 0, reused: 0, acquired: 0, released: 0, disposed: 0, refused: 0, live: 0, unused: 0 };
    function trim() {
      const unused = [...entries.entries()].filter(([, e]) => e.refs <= 0).sort((a, b) => a[1].used - b[1].used);
      while (unused.length > keep) {
        const [k, e] = unused.shift();
        entries.delete(k);
        try { dispose(e.value, k); } catch (err) { /* a throwing dispose must not corrupt the pool */ }
        stat.disposed++;
      }
      stat.live = entries.size;
      stat.unused = [...entries.values()].filter(e => e.refs <= 0).length;
    }
    return {
      acquire(key, make) {
        stat.acquired++;
        let e = entries.get(key);
        if (e) { e.refs++; e.used = Date.now(); stat.reused++; trim(); return e.value; }
        const value = make ? make(key) : null;
        if (value === null || value === undefined) return null;
        entries.set(key, { value, refs: 1, used: Date.now() });
        stat.made++;
        trim();
        return value;
      },
      release(key) {
        const e = entries.get(key);
        if (!e) return false;
        e.refs = Math.max(0, e.refs - 1);
        e.used = Date.now();
        stat.released++;
        trim();
        return true;
      },
      /** Dispose only if unreferenced; refusing is the correct behaviour while another chunk still draws it. */
      dispose(key) {
        const e = entries.get(key);
        if (!e) return 'missing';
        if (e.refs > 0) { stat.refused++; return 'referenced'; }
        entries.delete(key);
        try { dispose(e.value, key); } catch (err) { /* see trim */ }
        stat.disposed++;
        trim();
        return 'disposed';
      },
      refs(key) { const e = entries.get(key); return e ? e.refs : 0; },
      has(key) { return entries.has(key); },
      entries: () => [...entries.keys()],
      stats() { trim(); return Object.assign({}, stat); }
    };
  }

  /**
   * Residency controller.
   *   cells         cells per chunk side
   *   radius        Chebyshev radius of the resident ring, in chunks
   *   maxResident   hard cap; beyond it the farthest chunk is evicted
   *   budgetMs      per-tick build budget (advisory: a single build may overrun it, and that is counted)
   *   build(entry)  the caller's chunk builder; returns anything the caller wants to keep
   *   drop(entry)   called when a chunk is evicted
   *   revision(cx,cy) the chunk's local content fingerprint (see world.js chunkFingerprint)
   *   quality       the graphics tier; part of the identity, so a tier change is a different chunk
   */
  function createResidency(opts) {
    const o = opts || {};
    const cells = o.cells || 3, radius = o.radius === undefined ? 3 : o.radius;
    const maxResident = o.maxResident || 64, budgetMs = o.budgetMs === undefined ? 6 : o.budgetMs;
    const build = o.build || (() => null), drop = o.drop || (() => {});
    const revision = o.revision || (() => '0');
    const quality = o.quality || 'high';
    const W = o.W || 144, H = o.H || 72, cwc = Math.ceil(W / cells), chc = Math.ceil(H / cells);
    const now = o.clock || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));

    const world = o.worldId || 'world';
    const live = new Map(); /* key -> { key, cx, cy, dist, lod, rev, builtAt, data, used } */
    let focus = { cx: 0, cy: 0 };
    let epoch = 0, lastFocusAt = 0;
    const stat = { built: 0, evicted: 0, refused: 0, aborted: 0, overshoot: 0, ticks: 0, buildMs: 0, worstMs: 0, resident: 0, wanted: 0 };

    function chunkKey(cx, cy, lod) {
      return [world, cells, quality, cx, cy, lod || 0, revision(cx, cy)].join('|');
    }
    /** Level of detail by ring: 0 nearest, 1 mid, 2 far. */
    function lodAt(dist) { return dist <= 1 ? 0 : dist <= radius - 1 ? 1 : 2; }
    function desired(f) {
      const out = [];
      const fx = f ? f.cx : focus.cx, fy = f ? f.cy : focus.cy;
      for (let dy = -radius; dy <= radius; dy++) {
        const cy = fy + dy;
        if (cy < 0 || cy >= chc) continue; /* latitude does not wrap: the polar edge is a hard boundary */
        for (let dx = -radius; dx <= radius; dx++) {
          let ddx = dx; if (ddx > cwc / 2) ddx -= cwc; if (ddx < -cwc / 2) ddx += cwc;
          const cx = ((fx + dx) % cwc + cwc) % cwc;
          const dist = Math.max(Math.abs(ddx), Math.abs(dy));
          out.push({ cx: cx, cy: cy, dist: dist, lod: lodAt(dist) });
        }
      }
      /* nearest first; within a ring, prefer where the camera looks and where it is going */
      const view = o.viewDirection || null, vel = o.velocity || null;
      out.sort((a, b) => {
        if (a.dist !== b.dist) return a.dist - b.dist;
        const sa = facing(a, fx, fy, view, vel), sb = facing(b, fx, fy, view, vel);
        return sb - sa;
      });
      return out;
    }
    function facing(c, fx, fy, view, vel) {
      let s = 0;
      const dx = c.cx - fx, dy = c.cy - fy;
      if (view) s += (dx * view.x + dy * view.y) * 0.5;
      if (vel) s += (dx * vel.x + dy * vel.y) * 1.0;
      return s;
    }
    return {
      /** Move the focus. Returns true when the focus chunk changed (the camera crossed a boundary). */
      focusChunk(c) {
        const same = c && c.cx === focus.cx && c.cy === focus.cy;
        if (c) focus = { cx: c.cx, cy: c.cy };
        if (!same) lastFocusAt = now();
        stat.resident = live.size;
        return !same;
      },
      focus() { return { cx: focus.cx, cy: focus.cy }; },
      /** What the controller would like resident, nearest first. */
      wanted(f) { const w = desired(f); stat.wanted = w.length; return w; },
      /** Everything currently resident, for rendering. */
      resident() { return [...live.values()]; },
      has(cx, cy) { return live.has(chunkKey(cx, cy, 0)) || [...live.values()].some(e => e.cx === cx && e.cy === cy); },
      /**
       * One tick: build what is missing, nearest first, until the budget is spent; then evict whatever is outside the
       * ring or beyond the cap, farthest first. Returns the number of chunks built.
       */
      tick(f) {
        stat.ticks++;
        const t0 = now();
        const want = desired(f);
        const wantSet = new Set(want.map(w => w.cx + ',' + w.cy));
        let built = 0;
        for (const w of want) {
          if (now() - t0 >= budgetMs) break;
          const key = chunkKey(w.cx, w.cy, w.lod);
          const existing = live.get(key);
          if (existing) { existing.used = stat.ticks; continue; }
          /* an older LOD of the same chunk is replaced, not kept */
          for (const [k, e] of live) if (e.cx === w.cx && e.cy === w.cy && k !== key) { live.delete(k); stat.evicted++; try { drop(e); } catch (err) {} }
          const bt = now();
          let data = null;
          try { data = build({ cx: w.cx, cy: w.cy, lod: w.lod, cells: cells, key: key }); } catch (err) { data = null; }
          const ms = now() - bt;
          stat.buildMs += ms; if (ms > stat.worstMs) stat.worstMs = ms;
          if (ms > budgetMs) stat.overshoot++; /* a single operation that cannot be interrupted is counted, not hidden */
          if (data === null || data === undefined) { stat.refused++; continue; }
          if (data.epoch !== undefined && data.epoch !== epoch) { stat.aborted++; continue; }
          live.set(key, { key: key, cx: w.cx, cy: w.cy, lod: w.lod, data: data, used: stat.ticks });
          stat.built++; built++;
        }
        /* evict: outside the ring, or over the cap (farthest first) */
        for (const [k, e] of [...live]) {
          if (!wantSet.has(e.cx + ',' + e.cy)) { live.delete(k); stat.evicted++; try { drop(e); } catch (err) {} }
        }
        while (live.size > maxResident) {
          let far = null, farD = -1;
          for (const e of live.values()) {
            const d = Math.max(Math.abs(e.cx - focus.cx), Math.abs(e.cy - focus.cy));
            if (d > farD) { farD = d; far = e; }
          }
          if (!far) break;
          live.delete(far.key); stat.evicted++; try { drop(far); } catch (err) {}
        }
        stat.resident = live.size;
        return built;
      },
      /** A new world incarnation: every chunk and every in-flight request of the old one is abandoned. */
      newIncarnation() { epoch++; for (const [, e] of live) { try { drop(e); } catch (err) {} } live.clear(); stat.resident = 0; return epoch; },
      epoch: () => epoch,
      stats() { return Object.assign({}, stat, { resident: live.size, cells: cells, radius: radius, maxResident: maxResident }); }
    };
  }

  const api = { createPool, createResidency };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeResidency = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
