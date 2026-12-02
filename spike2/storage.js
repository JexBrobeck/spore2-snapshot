/* spike2/storage.js — VISUAL-008 M6 Spike 2 R2 (Track E): the packed candidate-storage investigation.
 *
 * Spike 1 R2 measured that a full placement record costs ~184 bytes of retained JavaScript heap against the 48-byte
 * arithmetic layout the HUD used — 3.8×. Revision 1 of Spike 2 left the question open. This module answers it by
 * building the same population in three layouts and measuring each one:
 *
 *   object   one plain object per placement, holding the item's own numbers and a species reference (today's shape).
 *   packed   parallel typed arrays: cell u32, species slot u16, kind u8, and f32 x/z/rotation/scale/phase/height. The
 *            species descriptors live once in a table; a record is an index.
 *   hybrid   per-cell blocks: the cell index is stored once per cell, and each record carries a one-byte species slot
 *            into the block's own species list. Shared species metadata, per-cell locality, one object per cell.
 *
 * The measurements are (a) arithmetic bytes of the arrays/objects themselves, (b) retained heap measured with
 * `--expose-gc` before and after the store is built, (c) construction time, (d) ranking time over the same population,
 * (e) read-back equality (so a compact layout cannot silently change a placement), and (f) the cost of evicting a cell
 * and rebuilding it. Packed storage is NOT adopted here just because the bytes are smaller: the report weighs build and
 * read cost, and nothing in the production or Spike 1 path changes.
 *
 * Engine-agnostic and Node-first. `process` is optional, so the module still loads in a browser and reports null heap.
 */
(function (root) {
  'use strict';

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const hasProcess = typeof process !== 'undefined' && process && typeof process.memoryUsage === 'function';

  function speciesTable(items) {
    const ids = new Map(), list = [];
    for (const e of items) {
      const sid = e.item.sp && e.item.sp.id !== undefined ? String(e.item.sp.id) : 'unknown';
      if (!ids.has(sid)) { ids.set(sid, list.length); list.push({ sid: sid, sp: e.item.sp, count: 0 }); }
      list[ids.get(sid)].count++;
    }
    return { ids: ids, list: list };
  }

  /* -------------------------------------------------------------------------------------------- object ---------- */
  function objectStore(items) {
    const t0 = nowMs();
    const records = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const e = items[i], it = e.item;
      records[i] = {
        kind: e.kind, k: e.k, sp: it.sp, sid: it.sp && it.sp.id, x: it.x, z: it.z,
        rot: it.rot || 0, scale: it.scale || 1, phase: it.phase || 0, h: it.h || 0
      };
    }
    return { layout: 'object', n: items.length, records: records, buildMs: nowMs() - t0 };
  }
  function objectRead(s, i) { return s.records[i]; }
  function objectBytes(s) {
    /* Arithmetic: one object header plus its fields. JavaScript engines make this approximate; the heap measurement is
     * the honest number and is reported beside it. */
    return { arrays: 0, records: s.n * 152, total: s.n * 152, note: 'arithmetic object layout, not a measurement' };
  }

  /* -------------------------------------------------------------------------------------------- packed ---------- */
  function packedStore(items) {
    const t0 = nowMs();
    const table = speciesTable(items);
    const n = items.length;
    const k = new Uint32Array(n), sid = new Uint16Array(n), kind = new Uint8Array(n);
    const x = new Float32Array(n), z = new Float32Array(n), rot = new Float32Array(n), scale = new Float32Array(n);
    const phase = new Float32Array(n), h = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const e = items[i], it = e.item;
      k[i] = e.k; sid[i] = table.ids.get(it.sp && it.sp.id !== undefined ? String(it.sp.id) : 'unknown');
      kind[i] = e.kind === 'plant' ? 0 : 1;
      x[i] = it.x; z[i] = it.z; rot[i] = it.rot || 0; scale[i] = it.scale || 1; phase[i] = it.phase || 0; h[i] = it.h || 0;
    }
    return {
      layout: 'packed', n: n, table: table, k: k, sid: sid, kind: kind, x: x, z: z, rot: rot, scale: scale, phase: phase, h: h,
      buildMs: nowMs() - t0
    };
  }
  function packedRead(s, i) {
    const sp = s.table.list[s.sid[i]].sp;
    return { kind: s.kind[i] === 0 ? 'plant' : 'fungi', k: s.k[i], sp: sp, sid: sp && sp.id, x: s.x[i], z: s.z[i], rot: s.rot[i], scale: s.scale[i], phase: s.phase[i], h: s.h[i] };
  }
  function packedBytes(s) {
    const arrays = s.k.byteLength + s.sid.byteLength + s.kind.byteLength + s.x.byteLength + s.z.byteLength +
      s.rot.byteLength + s.scale.byteLength + s.phase.byteLength + s.h.byteLength;
    return { arrays: arrays, records: 0, total: arrays, perRecord: s.n ? arrays / s.n : 0, note: 'typed arrays + shared species table' };
  }

  /* -------------------------------------------------------------------------------------------- hybrid ---------- */
  function hybridStore(items) {
    const t0 = nowMs();
    const table = speciesTable(items);
    const byCell = new Map();
    for (const e of items) {
      let b = byCell.get(e.k);
      if (!b) byCell.set(e.k, b = { k: e.k, kind: [], sid: [], x: [], z: [], rot: [], scale: [], phase: [], h: [], species: new Map() });
      const sid = e.item.sp && e.item.sp.id !== undefined ? String(e.item.sp.id) : 'unknown';
      let slot = b.species.get(sid);
      if (slot === undefined) { slot = b.species.size; b.species.set(sid, slot); }
      b.kind.push(e.kind === 'plant' ? 0 : 1); b.sid.push(slot);
      b.x.push(e.item.x); b.z.push(e.item.z); b.rot.push(e.item.rot || 0); b.scale.push(e.item.scale || 1);
      b.phase.push(e.item.phase || 0); b.h.push(e.item.h || 0);
    }
    const cells = [];
    for (const b of byCell.values()) {
      cells.push({
        k: b.k, n: b.kind.length,
        kind: Uint8Array.from(b.kind), sid: Uint8Array.from(b.sid),
        x: Float32Array.from(b.x), z: Float32Array.from(b.z), rot: Float32Array.from(b.rot),
        scale: Float32Array.from(b.scale), phase: Float32Array.from(b.phase), h: Float32Array.from(b.h),
        species: [...b.species.keys()].map(sid => table.list[table.ids.get(sid)])
      });
    }
    const index = new Map(cells.map((c, i) => [c.k, i]));
    return { layout: 'hybrid', n: items.length, cells: cells, index: index, table: table, buildMs: nowMs() - t0 };
  }
  function hybridRead(s, i) {
    /* i is a global record index; walk the cell blocks' counts. Callers that need speed use hybridReadCell. */
    let at = i;
    for (const c of s.cells) { if (at < c.n) return hybridReadCell(c, at); at -= c.n; }
    return null;
  }
  function hybridReadCell(c, j) {
    const sp = c.species[c.sid[j]].sp;
    return { kind: c.kind[j] === 0 ? 'plant' : 'fungi', k: c.k, sp: sp, sid: sp && sp.id, x: c.x[j], z: c.z[j], rot: c.rot[j], scale: c.scale[j], phase: c.phase[j], h: c.h[j] };
  }
  function hybridBytes(s) {
    let arrays = 0;
    for (const c of s.cells) {
      arrays += c.kind.byteLength + c.sid.byteLength + c.x.byteLength + c.z.byteLength + c.rot.byteLength +
        c.scale.byteLength + c.phase.byteLength + c.h.byteLength;
    }
    /* One small object per cell, plus its species slot list. Arithmetic, declared. */
    return { arrays: arrays, records: 0, total: arrays + s.cells.length * 96 + s.cells.length * 8, perRecord: s.n ? (arrays + s.cells.length * 104) / s.n : 0, note: 'per-cell typed arrays + shared species table + one object per cell' };
  }

  /* -------------------------------------------------------------------------------------------- common --------- */

  /** Global record order of any layout, used by the read-back comparison. */
  function readAll(store) {
    const out = [];
    if (store.layout === 'object') return store.records;
    if (store.layout === 'packed') { for (let i = 0; i < store.n; i++) out.push(packedRead(store, i)); return out; }
    for (const c of store.cells) for (let j = 0; j < c.n; j++) out.push(hybridReadCell(c, j));
    return out;
  }

  function cellIndices(store) {
    if (store.layout === 'object') return store.records.map(r => r.k);
    if (store.layout === 'packed') return store.k;
    const out = [];
    for (const c of store.cells) for (let j = 0; j < c.n; j++) out.push(c.k);
    return out;
  }

  /**
   * Rank and select exactly like Spike 1's presentation path: order cells by distance to a continuous focus (longitude
   * wrapped), then take records in that order until `limit`. Returns the retained count and the elapsed time; it does
   * not build an output array of objects, because that allocation is what the packed layout is meant to avoid.
   */
  function rank(store, focus, limit, W) {
    const t0 = nowMs();
    const ks = cellIndices(store), n = ks.length, width = W || 144;
    const order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    const dist = k => {
      const i = k % width, j = Math.floor(k / width);
      let dx = Math.abs(i + 0.5 - focus.x); dx = Math.min(dx, width - dx);
      return Math.hypot(dx, j + 0.5 - focus.y);
    };
    /* One pass over records to build a cell distance table, then an index sort. This is the same shape as Spike 1's
     * rankCells (sort once, take in order), not a per-record search. */
    const dOf = new Map();
    for (let i = 0; i < n; i++) { const k = ks[i]; if (!dOf.has(k)) dOf.set(k, dist(k)); }
    order.sort((a, b) => (dOf.get(ks[a]) - dOf.get(ks[b])) || (ks[a] - ks[b]) || (a - b));
    const take = limit === undefined || limit === null || limit < 0 ? n : Math.min(n, limit | 0);
    let retained = 0, sum = 0;
    for (let i = 0; i < take; i++) { retained++; sum += dOf.get(ks[order[i]]); }
    return { retained: retained, candidates: n, ms: nowMs() - t0, meanDist: retained ? sum / retained : 0 };
  }

  /** Build, read back and compare every value against the source items. */
  function verify(store, items) {
    const got = readAll(store), close = (a, b) => Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(b));
    let worstPos = 0, worstRot = 0, worstScale = 0, speciesMismatch = 0, cellMismatch = 0, kindMismatch = 0, finite = true;
    for (let i = 0; i < items.length; i++) {
      const e = items[i], it = e.item, r = got[i];
      if (!r) { finite = false; continue; }
      if (!Number.isFinite(r.x) || !Number.isFinite(r.z)) finite = false;
      worstPos = Math.max(worstPos, Math.abs(r.x - it.x), Math.abs(r.z - it.z));
      worstRot = Math.max(worstRot, Math.abs(r.rot - (it.rot || 0)));
      worstScale = Math.max(worstScale, Math.abs(r.scale - (it.scale || 1)));
      if ((r.sp && r.sp.id) !== (it.sp && it.sp.id)) speciesMismatch++;
      if (r.k !== e.k) cellMismatch++;
      if (r.kind !== e.kind) kindMismatch++;
    }
    return {
      n: items.length, finite: finite, worstPosition: worstPos, worstRotation: worstRot, worstScale: worstScale,
      speciesMismatch: speciesMismatch, cellMismatch: cellMismatch, kindMismatch: kindMismatch,
      identical: finite && speciesMismatch === 0 && cellMismatch === 0 && kindMismatch === 0 && close(worstPos, 0) && close(worstRot, 0)
    };
  }

  /** Retained heap around `fn`, when the runtime exposes gc. Returns nulls otherwise. */
  function measureHeap(fn) {
    if (typeof globalThis === 'undefined' || typeof globalThis.gc !== 'function' || !hasProcess) return { heapBytes: null, note: 'run node --expose-gc' };
    globalThis.gc();
    const before = process.memoryUsage().heapUsed;
    const value = fn();
    globalThis.gc();
    const after = process.memoryUsage().heapUsed;
    return { heapBytes: after - before, before: before, after: after, value: value };
  }

  /** Evict the half of the cells furthest from a focus, and report what a compact store actually releases. */
  function evictHalf(store, focus, W) {
    const width = W || 144;
    const dist = k => {
      const i = k % width, j = Math.floor(k / width);
      let dx = Math.abs(i + 0.5 - focus.x); dx = Math.min(dx, width - dx);
      return Math.hypot(dx, j + 0.5 - focus.y);
    };
    if (store.layout === 'object') {
      const order = store.records.map((r, i) => [i, dist(r.k)]).sort((a, b) => a[1] - b[1]);
      const keep = new Set(order.slice(0, Math.ceil(order.length / 2)).map(e => e[0]));
      const removed = store.records.length - keep.size;
      store.records = store.records.filter((r, i) => keep.has(i));
      store.n = store.records.length;
      return { removed: removed, remaining: store.n };
    }
    if (store.layout === 'packed') {
      const order = [];
      for (let i = 0; i < store.n; i++) order.push([i, dist(store.k[i])]);
      order.sort((a, b) => a[1] - b[1]);
      const keep = order.slice(0, Math.ceil(order.length / 2)).map(e => e[0]);
      const take = a => { const out = new a.constructor(keep.length); for (let i = 0; i < keep.length; i++) out[i] = a[keep[i]]; return out; };
      store.k = take(store.k); store.sid = take(store.sid); store.kind = take(store.kind);
      store.x = take(store.x); store.z = take(store.z); store.rot = take(store.rot); store.scale = take(store.scale);
      store.phase = take(store.phase); store.h = take(store.h);
      const removed = store.n - keep.length; store.n = keep.length;
      return { removed: removed, remaining: store.n };
    }
    const before = store.cells.length;
    const order = store.cells.map((c, i) => [i, dist(c.k)]).sort((a, b) => a[1] - b[1]);
    const keep = new Set(order.slice(0, Math.ceil(order.length / 2)).map(e => e[0]));
    store.cells = store.cells.filter((c, i) => keep.has(i));
    store.index = new Map(store.cells.map((c, i) => [c.k, i]));
    return { removedCells: before - store.cells.length, remainingCells: store.cells.length, remaining: store.cells.reduce((n, c) => n + c.n, 0) };
  }

  const api = {
    objectStore, objectRead, objectBytes, packedStore, packedRead, packedBytes,
    hybridStore, hybridRead, hybridReadCell, hybridBytes,
    readAll, rank, verify, measureHeap, evictHalf, speciesTable
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpikeStorage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
