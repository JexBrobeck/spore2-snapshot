/* vis3d-geo-worker.js — VISUAL-006 M5 R2 (B1): the surface field, built off the main thread.
 *
 * Contract — Owns: nothing. It imports the same pure builder the main thread uses (vis3d-geo.js) and answers one message
 * with one field. Reads: a plain copy of the planet's arrays, the biome palette, a size and a cache key. Writes: nothing
 * outside its own reply. No DOM, no Three.js, no clock: a worker that cannot be created leaves the main thread building
 * the field exactly as it did before.
 *
 * Why this is safe to do asynchronously: the builder is deterministic in its inputs, and a reply carries the key it was
 * requested under. The main thread installs a reply only if that key is still the world it is drawing, so a field can
 * never arrive late and be shown as another planet's geography.
 */
import * as GEO from './vis3d-geo.js';

self.onmessage = ev => {
  const m = ev.data || {};
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  try {
    const built = GEO.buildPixels(m.P, m.biomes, m.width, m.height, { detail: true });
    self.postMessage({
      id: m.id, ok: true, key: m.key,
      width: built.width, height: built.height, summary: built.summary,
      ms: +(performance.now() - t0).toFixed(1),
      pixels: built.pixels.buffer
    }, [built.pixels.buffer]);
  } catch (err) {
    self.postMessage({ id: m.id, ok: false, key: m.key, error: String((err && err.message) || err) });
  }
};
