# AOD-002 / WP-05 — ground-level camera and terrain material functions

Isolated modules, no imports, no DOM, no three.js types. They run unchanged in Node and in the renderer.

| File | Exports |
| --- | --- |
| `spike2/procedural/camera.js` | `createRig`, `step`, `stepWalk`, `stepFly`, `setLook`, `lookBy`, `basis`, `viewMatrix`, `projectionMatrix`, `projectPoint`, `rebase`, `localOf`, `localForGPU`, `serialise`, `damp`, `makeStepper`, `wrapAngle`, `DEFAULTS` |
| `spike2/procedural/materials.js` | `terrainAlbedo`, `waterAlbedo`, `snowLine`, `fogDensity`, `skyGradient`, `lightTransmission`, `applyAerialPerspective`, `smoothstep`, `PALETTE` |
| `tests/t_aod_camera.js` | 19 checks, `node:assert` only |

## Method

The camera keeps the authoritative eye position in **world metres as doubles**. The rebased local position is derived
(`world - origin`) and only becomes Float32 when `localForGPU` is called. Rebase recentres the origin on the current
world point, so no rounded delta is ever added to the running position.

The material module is pure band maths: slope, altitude, moisture, cover and latitude in; albedo triple and weights
out. Snow line is latitude-dependent, the shoreline ramp is ~19 m wide so it survives metre sampling, and wetness is
applied last so wet snow still reads as snow.

## Measured (`node tests/t_aod_camera.js`)

```
19 passed, 0 failed
  float32 drift over 11 km: 0.815 m; double accumulation error: 0 m
  slope sweep max albedo delta: 0.00037
  snow line at 0/45/75 deg: 4200 / 2563 / 1246 m
```

- **Walk:** 11,000 m in 60,000 fixed steps with a 25 m rebase distance → **437 rebases**, world z −10,999.66 m
  **bit-identical** to the same walk with rebasing disabled (`near(a,b,0)`). Reconstructing the world point from
  `Float32 local + double origin` is within **1e-4 m**.
- **Control:** integrating the same 11 km in Float32 accumulates **0.815 m** of drift, so the test would catch a
  return to per-frame Float32 accumulation.
- **Ground:** a 0.4 m step is crossed without the eye ever going below the surface; the minimum clearance stayed above
  0.4 m and the eye settled at step + 1.7 m within 5 cm. A 3 m rise is refused at x < 3.5 m rather than climbed.
- **Collision:** walking at a 1 m collider for 10 s never enters it (axis-slide keeps the camera outside) and stops
  short of its centre.
- **Damping:** 6 × 1/60 s and 12 × 1/120 s settle to the same height within **1 %**; the fixed-timestep stepper returns
  5–6 steps per 0.1 s and caps a 10 s stall at 8 steps instead of spiralling.
- **Projection:** a point on the forward axis projects to NDC (0, 0) to 1e-9; a point right and forward projects right
  of centre; the view matrix is column-major with `m[11] = -1` perspective layout.
- **Materials:** slope sweep (2,000 samples) max albedo step **0.00037**; snow-line sweeps at 0/30/55/75° over 0–4,500 m
  at 0.5 m sampling stay under 0.01; 1,681-point parameter sweep stays in gamut; wet ground is darker; fog falls
  monotonically and transmission is monotone in distance (0.0021 m⁻¹ at sea level, humidity 0.6 → visibility ≈ 480 m,
  consistent with the WP-01 230–900 m haze); sky gradient max step **0.00078** over −1.5…1.5 rad.

## Not verified

- **Nothing in a browser.** No renderer integration exists: `main.js` was deliberately not touched, so the walker,
  fog, sky and albedo banding have **not** been drawn. Browser verification is pending and belongs in the AOD-002
  browser queue.
- No collision or height sampler from the real terrain: tests use analytic surfaces. The stream/terrain sampler still
  has to be wired to `heightAt`/`occupied`.
- No performance measurement of `projectPoint`/`viewMatrix` per frame, and no test of the fly camera beyond syntax.
- Materials are sRGB-ish triples without colour-space conversion or lighting; the renderer must decide conversion,
  and albedo continuity in *rendered* pixels is untested.
- Snow-line and fog constants are plausible presentation choices, not derived from the planet's reference climate.
