/* spike1/lod.js — VISUAL-008 M6 Spike 1: stateful level-of-detail hysteresis, and a traversal stepper that can count
 * exactly what a movement costs.
 *
 * Spike 0 chose a chunk's LOD from its ring distance alone (`lodAt`), so every boundary crossing re-banded every chunk
 * whose distance changed: at radius 2 a one-chunk step was measured as 5 new chunks plus 6 re-bands. Six of those
 * rebuilds were the *same* geometry at a different resolution, discarded because the distance arithmetic changed — the
 * classic LOD flapping problem.
 *
 * The policy here keeps a state per chunk:
 *   - a chunk that becomes *closer* than its current band allows is refined immediately (correctness first: the ground
 *     the player is walking on must be at full detail this instant);
 *   - a chunk that drifts *outward* keeps the band it already has until it is beyond that band's distance range by a
 *     margin, and only then coarsens (laziness: the picture is already correct, only more detailed than necessary);
 *   - a chunk that comes back inside the margin before coarsening changes nothing at all.
 *
 * The error this can leave is bounded by the margin in ring distance and is always in the *more detailed* direction, so
 * it can cost triangles but can never show coarse terrain where fine terrain is required. `/tests/t_m6_spike1.js`
 * checks the bound, and checks that no chunk is ever left permanently at a band outside it.
 *
 * Engine-agnostic: no DOM, no THREE. `require` in Node, `window.SpikeLod` in the page.
 */
(function (root) {
  'use strict';

  /** The LOD band a distance implies when nothing is remembered: 0 nearest, 1 mid, 2 far. */
  function naturalBand(dist, radius) {
    return dist <= 1 ? 0 : dist <= radius - 1 ? 1 : 2;
  }
  /** The largest ring distance at which a band is still the natural choice. */
  function bandHigh(band, radius) {
    return band === 0 ? 1 : band === 1 ? radius - 1 : Infinity;
  }

  /**
   * Hysteresis policy. `margin` is in chunks: 0 reproduces Spike 0's stateless rule exactly, which is what makes the
   * before/after comparison honest instead of a comparison against a straw man.
   */
  function createPolicy(opts) {
    const o = opts || {};
    const radius = o.radius === undefined ? 3 : o.radius;
    const margin = o.margin === undefined ? 1 : Math.max(0, o.margin);
    const enabled = o.hysteresis !== false && margin > 0;
    const bands = new Map(); /* "cx,cy" -> band */
    const stat = { decided: 0, kept: 0, refined: 0, coarsened: 0, fresh: 0, worstOutward: 0 };
    function decide(cx, cy, dist) {
      const nat = naturalBand(dist, radius);
      const key = cx + ',' + cy;
      const cur = bands.has(key) ? bands.get(key) : undefined;
      let out = nat;
      if (cur !== undefined && enabled) {
        if (nat < cur) out = nat;                                  /* closer than allowed: refine now */
        else if (dist > bandHigh(cur, radius) + margin) out = nat; /* beyond the margin: coarsen */
        else out = cur;                                            /* keep what is already drawn */
      }
      stat.decided++;
      if (cur === undefined) stat.fresh++;
      else if (out === cur) stat.kept++;
      else if (out < cur) stat.refined++;
      else stat.coarsened++;
      bands.set(key, out);
      /* How far outside its natural band a kept band is, in ring distance. The margin bounds it; this records it. */
      const err = Math.max(0, bandHigh(nat, radius) - dist);
      if (err > stat.worstOutward) stat.worstOutward = err;
      return out;
    }
    return {
      radius: radius, margin: margin, enabled: enabled,
      decide: decide,
      bandOf(cx, cy) { return bands.has(cx + ',' + cy) ? bands.get(cx + ',' + cy) : undefined; },
      /** How far a resident chunk's current band is from the natural one, in band steps (0 is exact). */
      errorOf(cx, cy, dist) {
        const cur = bands.get(cx + ',' + cy);
        return cur === undefined ? 0 : Math.abs(cur - naturalBand(dist, radius));
      },
      seed(cx, cy, dist) { bands.set(cx + ',' + cy, naturalBand(dist, radius)); },
      reset() { bands.clear(); },
      forget(cx, cy) { bands.delete(cx + ',' + cy); },
      stats() { return Object.assign({}, stat, { tracking: bands.size }); }
    };
  }

  /* ============================================================================================
   * Traversal — the before/after number, computed the same way for both policies
   * ========================================================================================== */

  /**
   * One step of a walking traversal over a chunk grid, with the residency rules Spike 0 uses (a Chebyshev ring,
   * latitude clamped because it does not wrap, longitude wrapped, the farthest chunk evicted beyond the cap).
   *
   * Returns the bookkeeping a rebuild count needs: how many chunks were built because they were missing, how many were
   * rebuilt only because their LOD band changed, and the residency high-water mark.
   */
  function createWalker(opts) {
    const o = opts || {};
    const cells = o.cells || 3, radius = o.radius === undefined ? 3 : o.radius;
    const W = o.W || 144, H = o.H || 72, cap = o.maxResident || 1000;
    const cwc = Math.ceil(W / cells), chc = Math.ceil(H / cells);
    const policy = o.policy || createPolicy({ radius: radius, margin: o.margin, hysteresis: o.hysteresis });
    const resident = new Map(); /* "cx,cy" -> { cx, cy, band, dist } */
    const stat = {
      steps: 0, newChunks: 0, rebands: 0, builds: 0, evicted: 0, maxResident: 0,
      moved: 0, refined: 0, coarsened: 0
    };
    let focus = { cx: o.cx === undefined ? 0 : o.cx, cy: o.cy === undefined ? 0 : o.cy };

    function wrapCx(cx) { return ((cx % cwc) + cwc) % cwc; }
    function stepWanted(f) {
      const out = [];
      for (let dy = -radius; dy <= radius; dy++) {
        const cy = f.cy + dy;
        if (cy < 0 || cy >= chc) continue; /* latitude does not wrap */
        for (let dx = -radius; dx <= radius; dx++) {
          let ddx = dx;
          if (ddx > cwc / 2) ddx -= cwc;
          if (ddx < -cwc / 2) ddx += cwc;
          const cx = wrapCx(f.cx + dx);
          out.push({ cx: cx, cy: cy, dist: Math.max(Math.abs(ddx), Math.abs(dy)) });
        }
      }
      out.sort((a, b) => (a.dist - b.dist) || (a.cy - b.cy) || (a.cx - b.cx));
      return out;
    }

    function step(dx, dy) {
      stat.steps++;
      if (dx || dy) stat.moved++;
      focus = { cx: wrapCx(focus.cx + (dx || 0)), cy: Math.max(0, Math.min(chc - 1, focus.cy + (dy || 0))) };
      const want = stepWanted(focus);
      const wantSet = new Set(want.map(w => w.cx + ',' + w.cy));
      for (const w of want) {
        const key = w.cx + ',' + w.cy;
        const band = policy.decide(w.cx, w.cy, w.dist);
        const have = resident.get(key);
        if (!have) { resident.set(key, { cx: w.cx, cy: w.cy, band: band, dist: w.dist }); stat.newChunks++; stat.builds++; continue; }
        if (have.band !== band) {
          if (band < have.band) stat.refined++; else stat.coarsened++;
          have.band = band; have.dist = w.dist;
          stat.rebands++; stat.builds++;
        } else have.dist = w.dist;
      }
      for (const key of [...resident.keys()]) {
        if (!wantSet.has(key)) { resident.delete(key); stat.evicted++; policy.forget(...key.split(',').map(Number)); }
      }
      /* A restricted residency cap evicts by *wrapped* longitude distance: at the antimeridian, cx 47 is next door to
       * cx 0, and an unwrapped measure would evict the nearest chunk as if it were the farthest. */
      while (resident.size > cap) {
        let farKey = null, farD = -1;
        for (const [key, e] of resident) {
          const dx = Math.abs(e.cx - focus.cx), dy = Math.abs(e.cy - focus.cy);
          const d = Math.max(Math.min(dx, cwc - dx), dy);
          if (d > farD) { farD = d; farKey = key; }
        }
        if (!farKey) break;
        resident.delete(farKey); stat.evicted++;
        policy.forget(...farKey.split(',').map(Number));
      }
      if (resident.size > stat.maxResident) stat.maxResident = resident.size;
      return stat.builds;
    }

    return {
      step: step,
      walk(script) { for (const s of script) step(s[0], s[1]); return this; },
      focus() { return { cx: focus.cx, cy: focus.cy }; },
      resident: () => [...resident.values()],
      stats: () => Object.assign({}, stat, { resident: resident.size, cells: cells, radius: radius, cwc: cwc, chc: chc,
        hysteresis: policy.enabled, margin: policy.margin, tracking: policy.stats().tracking, settled: stat.settled || 0 }),
      /**
       * The two properties that decide whether hysteresis is safe, measured over the *resident* set:
       *   coarser — chunks drawn less finely than the ring distance requires. Must be 0: refinement is immediate, so a
       *             chunk can only ever be drawn at its natural detail or finer.
       *   maxSlack — how far beyond its band's own distance range a kept chunk sits, in chunks. Bounded by the margin.
       */
      bandAudit() {
        let coarser = 0, maxSlack = 0;
        for (const [, e] of resident) {
          const nat = naturalBand(e.dist, policy.radius);
          if (e.band > nat) coarser++;
          const slack = e.dist - bandHigh(e.band, policy.radius);
          if (slack > maxSlack) maxSlack = slack;
        }
        return { coarser: coarser, maxSlack: maxSlack };
      },
      /**
       * Settle: the player has stopped. Lazily kept bands converge to the natural band for the distance they are now at
       * — this is the idle-time correction that makes "no permanent incorrect LOD" true by construction rather than by
       * assumption. It costs a rebuild only for chunks that were still coarser or finer than necessary.
       */
      settle() {
        let changed = 0;
        for (const key of [...resident.keys()]) {
          const e = resident.get(key), parts = key.split(',').map(Number);
          const nat = naturalBand(e.dist, policy.radius);
          if (nat !== e.band) {
            if (nat < e.band) stat.refined++; else stat.coarsened++;
            e.band = nat;
            policy.seed(parts[0], parts[1], e.dist);
            stat.rebands++; stat.builds++;
            changed++;
          }
        }
        stat.settled = (stat.settled || 0) + 1;
        stat.lastSettleChanges = changed;
        return this;
      },
      /** Per-band representation records: the additional cost of keeping a finer band than the distance needs. */
      bandCounts() {
        const c = [0, 0, 0];
        for (const [, e] of resident) c[e.band]++;
        const natural = [0, 0, 0];
        for (const [, e] of resident) natural[naturalBand(e.dist, policy.radius)]++;
        return { bands: c, natural: natural, extraFine: c[0] + c[1] - (natural[0] + natural[1]) };
      }
    };
  }

  /* The movement scripts the directive names, written once so the bench and the tests measure the same thing. */
  const SCRIPTS = {
    oneChunk: n => Array.from({ length: n === undefined ? 20 : n }, () => [1, 0]),
    oscillation: n => { const a = []; for (let i = 0; i < (n === undefined ? 40 : n); i++) a.push([i % 2 ? -1 : 1, 0]); return a; },
    diagonal: n => Array.from({ length: n === undefined ? 20 : n }, () => [1, 1]),
    reversal: n => { const a = []; for (let i = 0; i < (n === undefined ? 40 : n); i++) a.push(i % 4 < 2 ? [1, 0] : [-1, 0]); return a; },
    antimeridian: n => { const a = []; for (let i = 0; i < (n === undefined ? 12 : n); i++) a.push([-1, 0]); return a; },
    circumnavigate: n => Array.from({ length: n === undefined ? 16 : n }, () => [-1, 0])
  };

  const api = { naturalBand, bandHigh, createPolicy, createWalker, SCRIPTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeLod = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
