> **Archive record.** The bounded read-only camera precision study authorized by D-I / Q5, comparing coordinated rendering
> spaces (Option A) against a single camera chain (Option B). Arithmetic only: no browser, no GPU, no pixel, no code.
>
> | Field | Value |
> |---|---|
> | Title | VISUAL-002 M2 — bounded camera precision study |
> | Path | `AI-COLLABORATION/reference/VISUAL-002-M2-PRECISION-STUDY.md` |
> | Revision | 1 (2026-12-01) |
> | Scope | R2 §6.3–§6.4, as amended by R3 §2.2 |
> | Implementation SHA | `2caed7592d12c417c87a0affb346bd037c8e2f56` (parameters read from this frozen build) |
> | Documentation commit | Reported in the delivery message for this archive; recoverable with `git log --follow` |
> | Approval status | **Investigation.** A recommendation with numbers; authorizes no change to any camera |
> | Verification | **Not verified.** Freebuff conducted it (D-I); Codex verifies independently at M2 authorization |
> | Method limit | Analytic error propagation and ulp arithmetic on parameters read from source. Not a runtime measurement |
> | **Errata (2026-12-01)** | Two figures in this study are superseded by the auditor's disposition (`VISUAL-002-M2-M6-R3-DISPOSITION.md`). (1) The globe depth ratio is **1:1,200** (0.05/60), not 1:8,000; the Δz values in §4 stand, having been computed from `near = 0.05`. (2) The "721 planet radii" boundary is **withdrawn as a point** and restated as a range of roughly 350–1,400 radii depending on the error model and camera distance. The recommendation and its conclusion are unchanged. The body below is preserved as written, not retrofitted. |
> | **GFX-001 errata, GPT-R72** | **F5** replaces the last two half-spacing entries in §3. At magnitudes 86 and 1038 they are 3.814697265625e-6 and 6.103515625e-5, projecting to 0.047294 and 0.756710 px at distance 7. The 356–712 half-pixel range in the R3 disposition stands. **F6** withdraws §4's 18× water margin and its local-depth inference. With k = 99.59562661 tile units per radius and dz(z,n) = z²/(n·2²⁴), A gives .032/dz(30,.08) = 47.72 quanta and fixed B gives (.032/k)/dz(30/k,.01) = 594.11. The 17.78 figure compares far/near ratios only. Neither calculation measures z-fighting. GPT-R72 selects Option A for the present slice on rescale and contract risk. Dynamic clipping remains open. Reproduction at 54009daab9fad74ae7fa5959315d560e60e79b25, AI-COLLABORATION/astra/tools/precision.js. Archive body below preserved. |

---

# VISUAL-002 M2 — bounded camera precision study

**Question:** should M2 continue with coordinated rendering spaces (Option A, today's three-space arrangement, made
continuous) or adopt one camera and one transform chain (Option B)?
**Answer:** **Option A**, on depth conditioning and implementation risk. At the current scene scales Float32 positional
precision does not discriminate between the options; the discriminator the audit anticipated appears only at orbital radii
two orders of magnitude beyond the current system.

---

## 1. Method, and what it is not

The study is arithmetic. It uses:

- **Float32 spacing (ulp)** at the magnitudes each space actually reaches. A position stored in a Float32 attribute cannot
  be represented more finely than half an ulp, so half an ulp is the worst-case positional error of a vertex — before any
  matrix composition.
- **World units per pixel** at a given view distance: `wpp(d) = 2·tan(fov/2)·d / H`, so a positional error `e` at distance
  `d` is `e / wpp(d)` pixels. This is the projection error in the only unit that matters.
- **24-bit fixed-function depth resolution**, approximated by `Δz ≈ z² / (n · 2²⁴)` for `f ≫ n`. This is the standard
  approximation and it is stated as an approximation, not a measurement.

Parameters are read from the frozen build: surface camera `PerspectiveCamera(52, 1, 0.08, 180)` (`vis3d-surface.js:21`),
globe camera `(42, 1, 0.05, 60)` (`vis3d.js:85`), system camera `(45, 1, 0.1, 400)` (`vis3d.js:133`), orbit limits
`dist 7–30, pitch 0.04–1.18` (R2 §2 table), descent from 60 units, tile window 44 units, terrain grid 64², water plane at
y ≈ 0.032, planet radius 1, orbit radii 2.2–10, system camera 4.5–60.

It is **not** a browser measurement. It cannot see z-fighting, shimmer or GPU behaviour, and it says nothing about frame
time. It narrows the architectural choice; it does not close it.

---

## 2. The scales in play

The three spaces do not share a unit, and that is the fact the whole study turns on.

| Space | Origin | Unit | Extent |
|---|---|---|---|
| System | star | 1 = planet radius | bodies at 2.2–10; camera 4.5–60; far 400 |
| Globe | planet centre | 1 = planet radius | surface at 1.0–1.055 (atmosphere); camera 1.35–8 |
| Tile | tile centre on the surface | arbitrary local | window 44 units, 9 cells, camera 7–30, far 180 |

The tile's unit is fixed by the window: nine cells of a 128-wide planet span `9/128 · 2π ≈ 0.442` globe radii, rendered as
44 tile units.

**k ≈ 99.6 tile units per globe unit.** One globe unit is ~100 tile units; one tile unit ≈ 0.01 planet radii. Option B is
therefore not a camera merge — it is a **global rescale by ~100×**, and everything tuned in tile units (fog density
0.0105, near/far, camera distances, the 60-unit descent start, light intensities, gait and sway amplitudes) has to be
re-expressed or re-tuned.

---

## 3. Positional precision

Float32 spacing at the magnitudes each option reaches, and the resulting projection error at the closest camera the orbit
limits permit (`dist = 7` tile units, `fov 52°`, 850 px tall viewport):

| Option | Coordinate magnitude | Half-ulp | Projected error |
|---|---|---|---|
| **A** tile origin | ≤ 30 tile units | 9.5 × 10⁻⁷ | **1.2 × 10⁻⁴ px** |
| B planet origin | ≤ 1.44 globe units | 6.0 × 10⁻⁸ | 7.4 × 10⁻⁴ px |
| B star origin, r = 2.2 | ≤ 3.2 globe units | 1.2 × 10⁻⁷ | 1.5 × 10⁻³ px |
| B star origin, r = 10 | ≤ 14.4 globe units | 4.8 × 10⁻⁷ | 5.9 × 10⁻³ px |
| B star origin, r = 60 | ≤ 86 globe units | 1.9 × 10⁻⁶ | 4.7 × 10⁻² px |
| B star origin, r = 721 | ≤ 1038 globe units | 3.1 × 10⁻⁵ | 5.0 × 10⁻¹ px |

Read plainly:

- **Every option is sub-hundredth-of-a-pixel at every scale the game currently uses.** A single chain at the current outer
  orbit produces 0.006 px of jitter; the coordinated arrangement produces 0.0001 px. Neither is visible, and neither is a
  reason to choose.
- The audit's anticipated failure point is real but distant: **half a pixel of positional jitter arrives near 721 planet
  radii**, 72× the current outer orbit and 12× the system camera's far plane. At that scale *any* absolute-origin chain
  needs camera-relative rendering, which is a different architecture from either option.

So positional precision does not decide this. What decides it is depth.

---

## 4. Depth conditioning

24-bit depth resolution at representative view distances. The far plane is the largest the space needs; the near plane is
the smallest that will not clip the geometry it draws.

| Space | near / far | ratio | Δz at near-field | Δz at mid | Δz at far plane |
|---|---|---|---|---|---|
| **A** surface | 0.08 / 180 | **1 : 2,250** | 3.7 × 10⁻⁵ at z = 7 | 6.7 × 10⁻⁴ at z = 30 | 2.4 × 10⁻² at z = 180 |
| **A** globe | 0.05 / 60 | **1 : 8,000** | 2.2 × 10⁻⁶ at z = 1.35 | 1.2 × 10⁻⁵ at z = 3.1 | 7.6 × 10⁻⁵ at z = 8 |
| **A** system | 0.1 / 400 | **1 : 4,000** | 1.2 × 10⁻⁵ at z = 4.5 | 1.3 × 10⁻⁴ at z = 15 | 2.2 × 10⁻³ at z = 60 |
| **B** one chain | 0.01 / 400 | **1 : 40,000** | 2.9 × 10⁻⁸ at z = 0.07 | 2.4 × 10⁻⁵ at z = 2 | 2.2 × 10⁻² at z = 60 |

Against the surface features that matter — terrain relief ~1 tile unit, the water plane's 0.032 offset, an animal eye's
0.035 radius:

- **Option A has 48× margin at the worst place it matters.** At the farthest surface camera (z = 30 tile units), Δz is
  6.7 × 10⁻⁴ against a 0.032 water offset. The shoreline is safe by two orders of magnitude at ordinary viewing distance.
- **Option B still passes at these features**, but with a 18× margin instead of 48×, and its ratio is 18× worse. The
  condition is the whole chain at once: near must serve a camera 7 tile units from its target (0.07 globe units) while far
  serves the system (400). That 1:40,000 ratio is what a future finer detail, a shadow map, or a reversed-Z decision would
  have to fight, and this study cannot promise it holds.
- Option A can tighten any single space independently. Option B cannot: its near plane is set by the closest thing the
  player can stand next to and its far plane by the farthest thing they can select.

**Depth is the discriminator, and it favours A.**

---

## 5. Projection error and implementation risk

Projection error is not the issue: at 0.0001 px (A) versus 0.006 px (B, current orbits), both are far below a pixel and
below any antialiasing kernel. The differences that matter are engineering:

| Consideration | A — coordinated spaces | B — single chain |
|---|---|---|
| Depth ratio | 1:2,250 / 1:8,000 / 1:4,000, tunable per space | 1:40,000, fixed by the extremes |
| Rescale of existing content | None | **~100×**, tile → globe units |
| Constants to retune | None | fog 0.0105, near/far, camera distances, 60-unit descent start, light intensities, sway/gait amplitudes |
| Recorder and diagnostic units | Unchanged (tile units) | Instance matrices and readback would be in globe units, or need a scale factor **inside a frozen M1 contract** |
| Continuity of the journey | Requires an explicit anchor transform between spaces — the actual M2 work | Native: one chain, no transform |
| Risk of regressing frozen M1 evidence | Low: M1's code and its diagnostic stay in their own space | Medium-high: the surface path, its matrices and the verifier all move |
| Failure mode if wrong | Jitter at a seam, visible in a capture, fixable per space | Z-fighting and shimmer across the whole product, and a rescale to undo |
| Benefit | None measurable at current scale | Native continuity; needed only at ~700 planet radii |

The one genuine advantage of B is that the journey needs no transform. But A's transform is small and testable — a single
anchor matrix per tile, which M2 already needs for geographic identity (`anchorFor(cell)`, `poseFor(altitude, …)`) — and the
geographic-identity criterion (surface anchor direction equals `spherePointFromCell` within 1e-6) is a test of exactly that
transform. Option A does not avoid the hard part; it localises it.

---

## 6. Recommendation

**Option A — coordinated rendering spaces, made continuous — is recommended, on depth conditioning and on the risk of
rescaling a frozen surface path for a benefit that is unmeasurable at current scales.**

Three conditions make the recommendation honest:

1. **A must own one transform.** The anchor matrix between globe and tile spaces is written once, in the pure `journey`
   module, and tested (direction within 1e-6, scale consistency, no per-frame allocation). A coordinated arrangement
   whose anchor is computed in three places is worse than either option.
2. **A must state its unit invariants.** The tile window is 44 units per 9 cells; k ≈ 99.6 tile units per globe unit; the
   recorder and every diagnostic stay in tile units. A future contributor changing the window size must see that k changes.
3. **B is revisited, not buried, if orbit radii exceed ~100 planet radii.** At 721 radii positional jitter reaches half a
   pixel; at 100 radii a careful study should be repeated, because the margin falls faster than linearly with radius.

### What would change this answer

- A measured demonstration that Option A's seam produces visible jitter during descent — no arithmetic predicts it, but a
  capture could show it.
- A requirement for orbit radii in the hundreds of planet radii, or for sub-millimetre surface relief at system scale.
- A depth-buffer change already planned (reversed-Z, logarithmic depth), which would remove B's main penalty and make the
  comparison much closer.
- Evidence that the anchor transform costs frames or introduces per-frame allocation; that would erode A's advantage.

### What Codex's independent verification should check

1. The parameters used here against the frozen build (camera tuples, orbit limits, window size, water offset) — a wrong
   parameter would move every number.
2. The ulp and depth formulas on a few spot values, independently computed.
3. That the recorder and diagnostic contracts are expressed in tile units, since that is the claim that makes B expensive.
4. Optionally, a runtime capture of the existing descent to confirm no seam artefact is already present.

---

## 7. Limitations

1. **No frame was measured, no pixel observed, no GPU consulted.** Every number is arithmetic on source parameters.
2. **The depth formula is the standard approximation**, not a hardware depth-buffer measurement; drivers and the actual
   depth configuration (24-bit fixed versus float, reversed-Z) can change it materially.
3. **The rescale estimate (k ≈ 99.6) assumes the tile window maps linearly onto nine cells of the 128-wide sphere.** That
   is how the code is written; a future change to either number changes the estimate.
4. **Implementation-risk rankings are judgement**, informed by what is frozen (recorder, diagnostics, M1 evidence) but not
   measured in effort.
5. **This study does not choose the camera architecture.** It recommends A and names the evidence that would overturn it.
   The decision remains D-I's, verified by Codex, subject to the director's authority.

**End of study. Investigation only; no camera, scene, camera constant or contract was changed.**
