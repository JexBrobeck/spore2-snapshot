# AOD-002 WP-03 — procedural animal anatomy and creature animation

Experimental, renderer-free. Two new modules and one Node suite; nothing imported by the live page, no production file
touched, nothing committed by the implementing agent.

Files:

- `spike2/procedural/fauna.js` — body-plan anatomy: bones, limbs, wing chain, allometry, coarse inertia, mesh budget.
- `spike2/procedural/animation.js` — gaits, footfall schedule, pose blending, analytic two-bone IK.
- `tests/t_aod_fauna.js` — 29 checks, plain `node:assert`.

## What was run

```
node --check spike2/procedural/fauna.js      # clean
node --check spike2/procedural/animation.js  # clean
node tests/t_aod_fauna.js                    # 29 passed, 0 failed
```

## Measured output (real, from this run)

Bones and budget at each plan's reference mass:

| plan | mass (kg) | body length (m) | bones | capsules | triangles (est.) | vertices (est.) |
|---|---|---|---|---|---|---|
| quadruped | 60 | 1.10 | 20 | 20 | 640 | 360 |
| biped | 70 | 0.62 | 15 | 15 | 480 | 270 |
| hexapod | 8 | 0.55 | 24 | 24 | 768 | 432 |
| serpent | 12 | 2.20 | 17 (12-segment spine chain) | 17 | 544 | 306 |
| flyer | 1.2 | 0.34 | 18 (3-bone wing per side) | 18 | 576 | 324 |

Allometry, quadruped hind-limb upper radius across a mass sweep of 1 / 10 / 100 / 1000 kg:
`0.011069, 0.025030, 0.059366, 0.139813 m` — monotonic, and `r / m^0.37` stays within 6% of its mean
(the suite asserts that tolerance). Body length follows `m^(1/3)`: 0.28098 / 0.605353 / 1.304194 / 2.809801 m.

Gait duty totals (sum of per-leg stance fractions, at phase 0.4):
walk 2.48 over 4 legs, trot 1.80, canter 1.52, graze 3.20, flee 1.20.

Seam continuity: the pose at phase 0 and phase 1 is byte-identical (`deepEqual` passes for all five gaits), and the
largest joint rotation change from phase 0 to phase 0.9999 is `3.90e-4 rad`.

IK, hip `[0,1,0]`, target `[0.4,0.2,0.3]`, bones 0.5/0.5: knee `(0.1764, 0.6472, 0.3072)`, hip angle 0.3381 rad,
knee angle 0.6761 rad, residual `0`. An unreachable target `[2,1,0]` with 0.4/0.4 bones returns `reachable:false`,
`clamped:true`, residual 1.2, and no NaN. A target inside the minimum reach (0.5/0.3 bones, distance 0.05) is also
flagged rather than folded silently.

## What the checks cover

Determinism per (seed, plan, mass); unknown plans rejected; parents always precede children; unique bone names;
positive finite radii and lengths; bilateral limbs share lengths and radii and mirror on x; per-plan limb counts;
serpent spine chain; flyer wing chain; allometric monotonicity and exponent; budget/geometry agreement; inertia
ordering; gait determinism; exact loop seam; near-seam continuity; duty factors and `duty + swing = 1`; trot diagonal
pairing; walk always having at least two feet down; blend endpoints exact, stationary blend drift-free over 25 repeated
blends, interpolated values inside their endpoints, mismatched joint sets rejected; IK reachable lengths and residual,
pole side, unreachable/too-close flagging, non-positive lengths rejected.

## Not verified / limits

- **No browser, no renderer.** Nothing has been drawn. The modules are not imported by `spike2/live/main.js`, so there
  is no visual or integration evidence; a mesh built from `skeletonGeometry()` may still reveal axis or scale errors.
- IK is analytic and static: no joint limits, no collision, no foot-lock against the ground, and the stance-phase foot
  slides slightly because the hip angle is a sinusoid rather than a stance line (stated in the module header). This is
  presentation maths, not a locomotion model.
- Inertia is a uniform-ellipsoid estimate, explicitly labelled `coarse`; it is not derived from the actual bone layout.
- Triangle/vertex counts are estimates from a declared 32-triangle capsule; no GPU measurement was made.
- The flyer and serpent have anatomy but no gait tuning; `gait()` accepts them but the offsets are the quadruped table.
