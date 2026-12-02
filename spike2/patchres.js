/* spike2/patchres.js — VISUAL-008 M6 Spike 2 R2 (Track F): multiple local animal patches, investigated.
 *
 * Today Spike 2 draws one live CloseUp patch anchored on the cell the observer stands in. That is honest — the patch's
 * animals are simulated, not invented — but it means the animals end at the edge of one nine-cell window. Track F asks
 * how several local patches could coexist around the observer *without fabricating persistent individuals or duplicating
 * population*. This module is an isolated architectural prototype; it does not replace the single-patch renderer.
 *
 * The design it demonstrates:
 *
 *   tiling          patches are a fixed grid over the recorded cell grid. With windowCells dividing W and H (9 into
 *                   144 and 72), the windows are disjoint and cover the planet exactly once. A patch's window is owned
 *                   by that patch; no animal can be drawn by two patches.
 *   anchoring       a patch is keyed (pcx, pcy) and anchored on the cell at the centre of its window. The anchor is a
 *                   property of the world grid, not of the observer, so it does not move when the player does.
 *   determinism     CloseUp.Patch already derives its random stream from (seed, cell, date); the same patch key at the
 *                   same moment replays identically. The coordinator adds nothing random.
 *   residency       patches within `radius` (in patches) of the observer exist; others are evicted. Creation and
 *                   stepping are separated: only patches within `stepRadius` are stepped each frame, so N patches cost
 *                   one simulation step, not N.
 *   stepping        a frozen patch is not advanced and is not interpolated; it simply has no new state. This is a
 *                   documented limitation, not a hidden behaviour.
 *   identity        an animal's identity is (patch key, patch-local id). It is stable while its patch is resident. It is
 *                   NOT persistent: eviction and recreation resets the patch, because the underlying simulation is a
 *                   window, not a world. Nothing here claims a persistent individual.
 *   accounting      the sum of resident patch animals is a *rendered patch population*, not the planet's animal
 *                   population: the planet records cover, not individuals. The coordinator reports both, and
 *                   `duplicateWindows` proves the windows are disjoint. It does not add patch counts to cover counts.
 *   CloseUp         the existing single-patch behaviour is unchanged; this coordinator would wrap K patches where the
 *                   renderer now wraps one. Boundary crossing is the open problem: an animal that leaves its window is
 *                   not handed to the neighbour (CloseUp has no migration API), so it is not represented there until the
 *                   neighbour's own simulation produces one. A persistent individual model with a global id and an explicit
 *                   handoff is the migration path; this prototype marks that as future work rather than faking it.
 *
 * Engine-agnostic: the patch factory is supplied. Node-testable with a fake factory; the page passes CloseUp.Patch.
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapI = (i, W) => ((i % W) + W) % W;

  /** The cell index at the centre of a patch's window. Windows tile the grid when windowCells divides W and H. */
  function anchorOf(pcx, pcy, windowCells, W, H) {
    const half = Math.floor(windowCells / 2);
    const j = clamp(pcy * windowCells + half, 0, H - 1);
    const i = wrapI(pcx * windowCells + half, W);
    return { i: i, j: j, k: j * W + i };
  }
  function patchCoordsOf(cell, windowCells) {
    return { pcx: Math.floor(cell.i / windowCells), pcy: Math.floor(cell.j / windowCells) };
  }

  /**
   * createResidency({ P, windowCells, radius, stepRadius, factory, clock })
   *   factory(anchorCell) -> a patch object with `.agents` (alive flags, x, y, sp, id) and `.step(dt)`.
   */
  function createResidency(opts) {
    const o = opts || {};
    const P = o.P;
    if (!P) throw new Error('patch residency needs a planet');
    const windowCells = o.windowCells || 9;
    const radius = o.radius === undefined ? 1 : o.radius;
    const stepRadius = o.stepRadius === undefined ? 1 : o.stepRadius;
    const factory = o.factory;
    if (typeof factory !== 'function') throw new Error('patch residency needs a patch factory');
    if (P.W % windowCells !== 0 || P.H % windowCells !== 0) throw new Error('windowCells must divide the planet grid');
    const patchesX = P.W / windowCells, patchesY = P.H / windowCells;
    const clock = o.clock || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    const resident = new Map();
    const stat = { created: 0, evicted: 0, steps: 0, stepMs: 0, worstStepMs: 0, patches: 0, peakPatches: 0, windows: 0 };
    let startedAt = clock();

    const keyOf = (pcx, pcy) => pcx + ',' + pcy;
    const inWindow = (cell) => {
      for (const p of resident.values()) {
        const half = windowCells / 2;
        let di = cell.i - p.anchor.i; di = Math.min(Math.abs(di), P.W - Math.abs(di));
        const dj = cell.j - p.anchor.j;
        if (di <= half && dj <= half) return p;
      }
      return null;
    };

    /** Which patch keys are wanted around a cell: a square of (2r+1)² patches, wrapping in longitude. */
    function wanted(centreCell) {
      const c = patchCoordsOf(centreCell, windowCells), out = [];
      for (let dy = -radius; dy <= radius; dy++) {
        const pcy = c.pcy + dy;
        if (pcy < 0 || pcy >= patchesY) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const pcx = ((c.pcx + dx) % patchesX + patchesX) % patchesX;
          out.push({ pcx: pcx, pcy: pcy, key: keyOf(pcx, pcy), dist: Math.max(Math.abs(dx), Math.abs(dy)) });
        }
      }
      return out;
    }

    /** Bring residency in line with a cell. Creation is deterministic: same key, same anchor, same factory call. */
    function focus(centreCell) {
      const want = wanted(centreCell);
      const keep = new Set(want.map(w => w.key));
      for (const [k, p] of [...resident]) if (!keep.has(k)) { resident.delete(k); stat.evicted++; }
      let created = 0;
      for (const w of want) {
        if (resident.has(w.key)) continue;
        const anchor = anchorOf(w.pcx, w.pcy, windowCells, P.W, P.H);
        const patch = factory(anchor, w.pcx, w.pcy);
        if (!patch) continue;
        resident.set(w.key, { key: w.key, pcx: w.pcx, pcy: w.pcy, anchor: anchor, patch: patch, dist: w.dist, steps: 0, frozen: false });
        stat.created++; created++;
      }
      stat.patches = resident.size;
      stat.windows = new Set([...resident.values()].map(p => keyOf(p.pcx, p.pcy))).size;
      if (resident.size > stat.peakPatches) stat.peakPatches = resident.size;
      return { created: created, resident: resident.size };
    }

    /** Step the patches inside stepRadius; freeze the rest. Returns the measured cost of this call. */
    function step(dt) {
      const t0 = clock();
      let stepped = 0, frozen = 0;
      for (const p of resident.values()) {
        if (p.dist <= stepRadius) {
          p.frozen = false;
          p.steps++;
          try { p.patch.step(dt); } catch (e) { p.failed = (p.failed || 0) + 1; }
          stepped++;
        } else { p.frozen = true; frozen++; }
      }
      const ms = clock() - t0;
      stat.steps++; stat.stepMs += ms; if (ms > stat.worstStepMs) stat.worstStepMs = ms;
      return { stepped: stepped, frozen: frozen, ms: ms };
    }

    /**
     * Every living animal drawn by the resident patches, with a global identity `pcx,pcy#localId`.
     * The patch's own coordinates are reported; conversion to the sphere is the renderer's job.
     */
    function view() {
      const out = [];
      for (const p of resident.values()) {
        for (const a of p.patch.agents || []) {
          if (!a.alive) continue;
          out.push({
            id: p.key + '#' + a.id, patch: p.key, pcx: p.pcx, pcy: p.pcy, anchor: p.anchor,
            x: a.x, y: a.y, sp: a.sp, localId: a.id
          });
        }
      }
      return out;
    }

    /**
     * Accounting. `alive` is what resident patches currently draw. `cover` is read from the planet's own animals for the
     * same windows and is *not* comparable to `alive`: the planet records fractional cover, not bodies. The point of
     * reporting both is that they must never be added together, and `duplicateWindows` must be zero.
     */
    function counts(centreCell) {
      const v = view();
      const windows = new Set(v.map(a => a.patch));
      const alive = v.length;
      /* Claim every window cell for the patch whose window owns it; a cell claimed twice would be duplicated population. */
      const claimed = new Map();
      let duplicateCells = 0;
      const half = Math.floor(windowCells / 2);
      for (const p of resident.values()) for (let dj = -half; dj <= half; dj++) for (let di = -half; di <= half; di++) {
        const j = p.anchor.j + dj, i = wrapI(p.anchor.i + di, P.W);
        if (j < 0 || j >= P.H) continue;
        const key = j * P.W + i;
        if (claimed.has(key) && claimed.get(key) !== p.key) duplicateCells++; else claimed.set(key, p.key);
      }
      const bySpecies = new Map();
      for (const a of v) bySpecies.set(a.sp && a.sp.id, (bySpecies.get(a.sp && a.sp.id) || 0) + 1);
      let cover = 0, cells = 0;
      for (const p of resident.values()) {
        for (let dj = -half; dj <= half; dj++) {
          const j = p.anchor.j + dj;
          if (j < 0 || j >= P.H) continue;
          for (let di = -half; di <= half; di++) {
            const i = wrapI(p.anchor.i + di, P.W), k = j * P.W + i;
            cells++;
            for (const sp of P.animals || []) if (sp.cover) cover += sp.cover[k] || 0;
          }
        }
      }
      return {
        patches: resident.size, windowsWithAnimals: windows.size, alive: alive,
        species: bySpecies.size, perSpecies: [...bySpecies.values()],
        duplicateWindows: duplicateCells, windowCells: claimed.size,
        planetCover: +cover.toFixed(3), cellsRead: cells,
        note: 'alive is a rendered patch population; planetCover is fractional cover. They are not additive.'
      };
    }

    function report() {
      return Object.assign({}, stat, {
        patches: resident.size, windowCells: windowCells, radius: radius, stepRadius: stepRadius,
        gridPatches: { x: patchesX, y: patchesY, total: patchesX * patchesY },
        residentKeys: [...resident.keys()],
        frozen: [...resident.values()].filter(p => p.frozen).length,
        elapsedMs: clock() - startedAt
      });
    }

    return { focus: focus, step: step, view: view, counts: counts, report: report, wanted: wanted, inWindow: inWindow,
      resident: () => [...resident.values()], patchesX: patchesX, patchesY: patchesY };
  }

  const api = { anchorOf, patchCoordsOf, createResidency };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikePatchResidency = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
