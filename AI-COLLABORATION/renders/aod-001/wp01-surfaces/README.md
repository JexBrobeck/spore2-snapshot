# AOD-001 WP-01 — surface presentation

Branch `aod-001/surfaces` from `d08d5b1`. Presentation only: no simulation, scheduler, save, ecology, representative or authoritative-terrain change. No dependency added.

## What changed (`spike2/live/main.js`)

- **Terrain palette at build time.** Per-vertex colour now blends dry ground toward living green by that cell's recorded cover, adds wet sediment in the 4 m above the waterline, exposes rock on steep faces (slope from the computed normal, modulated by deterministic hash noise), and whitens ground above 3,400–5,200 m while thinning it on steep faces. Still one pass, one geometry, no extra draw call.
- **Water.** The plane still sits at the authoritative sea level and follows the camera; a single `uT` uniform drives a small local vertical ripple through `onBeforeCompile`, amplitude 0 under `prefers-reduced-motion`. No per-frame geometry work.
- **Atmosphere.** Fog pulled to 230–900 m, key light 2.35 → 2.6, hemisphere 1.15 → 0.85 so slopes read as slopes. `__live.surface()` reports the palette, thresholds and ripple state.

## Measured (cloud browser, 1400×850, forest fixture, same start pose)

| | before | after |
| --- | --- | --- |
| frame (HUD) | 378.1 ms | 382.2 ms |
| tile build cost (last) | 1.20 ms | 0.30 ms |
| triangles | 7,536 | 7,538 |
| draw calls | 137 | 137 |

Frame and build figures are single HUD readings on a shared VM, not a benchmark; ±1 % on frame is noise. Tile counts and instance counts are identical (60 tiles, 3,234 instances), so nothing about streaming or ecology moved.

## Evidence

`before-desktop-forest.png`, `after-desktop-forest.png`, `before-phone-forest.png`, `after-phone-forest.png`, `after-zero.png`, `after-grass.png`, `after-fungus.png`, `t_m6_*.txt` (16 suites, all passing).

## Honest limitation

In the forest fixture the ground is flat and fully vegetated, so the palette change is subtle — a deeper green and softer shading, not a new landscape. The clearer change is the open low-vegetation fixture (`after-zero.png`), which now reads as pale arid ground under haze instead of uniform green. No mountain fixture was captured, so the rock and snow bands are implemented but **not visually verified**; they need a `?lat=&lon=` location with real relief.
