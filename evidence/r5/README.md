# WP-03c R5 — correction evidence and visual qualification

**Branch:** `wp-03c-r5`, isolated successor to `wp-03c-r4` (`8e5c3897`).
**Date:** 2026-12-03.
**Nature:** diagnostic fixtures only. Nothing here changes a simulation record, a save schema, an admission
threshold or the accepted R4 branch.

## What R5 corrects

| Defect in R4 | R5 change | Test |
|---|---|---|
| A non-finite habitat point produced `valid:true, samples:0` | `validateSweep` refuses non-finite points and any zero-sample result | `R5 habitat: a non-finite point …` |
| Footprint tested on four axes only | Nine probes: centre, axes **and four diagonals** | `R5 habitat: diagonal footprint probes …` |
| Water required only `ground < 0` | Optional real `minDepth`; aquatic fixtures request 0.35 m | `R5 habitat: water contact can require a real depth …` |
| Air without `flightY` silently skipped clearance | `no-flight-level` refusal | `R5 habitat: airborne contact without a flight level …` |
| Land margin was a buried `0.4` | Parameterised `landMargin` | `R5 habitat: land margin is a parameter …` |
| Inspector tested the body centre only | Projected-area coverage gate over the subject disc, `MIN_COVERAGE = 0.55`; new `subject-partially-obscured` state | `R5 inspection: area coverage is a gate …` |
| A serpent built a trunk **and** a second chain from the head | One tapered axial chain, head as root | production anatomy test |
| Fixtures inherited the quadruped shape from limb count | Plan-aware `shapeFor` for biped/hexapod; declared fixture anatomy (torso, girth, stance, head, neck, limb radius) | `R5 anatomy …` |
| Aquatic fixture placement sampled one random point | Deterministic tile scan for the deepest water ≥ 0.35 m | fish/worm captures |
| Fixture could be admitted in a coarse tile the inspector cannot see | Fixture tiles build at full near-band detail | fish/worm captures |

**Tests:** `node --test spike2/procedural/wp03c-r5.test.mjs` = 10/10; the R4 suite remains 26/26.
No R4 simulation record was edited.

## Coastal reproduction (R4, before any R5 change)

`?lat=17.5&lon=-167.5&fauna=1&flora=1&fungi=1`

`coastal-r4.json` records **76 representatives: 12 fish / 42 flyers / 22 quadrupeds**, 824 matrices
(728 capsule + 96 membrane), 0 console/page errors. This reproduces the register at
`2358ab31…:AI-COLLABORATION/reference/AOD-002-DEVELOPMENT-REGISTER.md:749` exactly. The earlier
“no reachable water” conclusion was wrong: the Set A fixtures had been placed at terrestrial sites.

## Visual qualification — personally inspected

Every capture below was opened and inspected. `qualified-unobstructed` is the **page's gate result**, not
the auditor's verdict. Coverage is the projected-area fraction.

| Fixture | Query | Gate | Coverage | Auditor verdict |
|---|---|---|---|---|
| quadruped | `?faunaFixture=quadruped&site=zero` | qualified | 1.0 | **Legible as a quadruped** (four legs, neck, head, tail). Crude low-poly, not accepted. |
| worm | `?faunaFixture=worm&lat=17.5&lon=-167.5` | qualified | 1.0 | **Legible as a limbless tapered worm**, correctly aquatic. No eyes because the record declares none. |
| fish | `?faunaFixture=fish&lat=17.5&lon=-167.5` | qualified | 1.0 | **Partly legible**: continuous tapered body, snout and tail fin. Still a dark slab with a rectangular tail; not accepted as a living fish. |
| biped | `?faunaFixture=biped&site=zero` | qualified | 1.0 | **Failed**: upright stack of torso capsules, tiny head, no readable arms/neck. |
| hexapod | `?faunaFixture=hexapod&site=zero` | qualified | 1.0 | **Failed**: six legs are visible, but the body is a small segmented lump and framing is too distant. |
| flyer | `?faunaFixture=flyer&site=zero` | qualified | 1.0 | **Failed**: one wing reads as a flat sheet and the other as a stick; not a flying animal. |

The area gate was verified as discriminating, not decorative: on `site=grass` the same land fixtures
return `subject-partially-obscured` with coverage 0, which is the auditor's foreground-vegetation finding
reproduced by measurement. `site=zero` is used for anatomy review because it removes that cover.

## Locomotion and workload (`r5-runtime.json`)

`?fauna=1&site=grass`, 24 representatives sampled twice 2 s apart:

- **23 moved, 1 stationary; max horizontal displacement 2.93 m.** Animation is real, not a static pose.
- Contact report: land quadrupeds have 0.01–0.02 m foot error and 0 penetration; flyers hold 1.2 m
  terrain clearance.
- Cache under diagnostic pressure: capacity 24, 24 cached objects, **4 resident anatomy objects, 4
  evictions, 4 resident objects absent from the cache**. Producing variants can evict a live resident
  anatomy; the object stays alive but is rebuilt if requested again. This is a residency/workload
  limitation, not a pass.
- Animation budget: 24 animated, 702 matrix writes, 199 deferred, `organism-budget`, 0 starved over 60.

## Limitations

- The HUD is part of every frame; these are diagnostic inspections, not gameplay captures.
- `site=zero` is an empty-cover fixture for anatomy review, not a landscape claim. Landscape observation
  remains the grass result above, which is partially obscured by design.
- No fish or worm was captured while swimming along a verified path at the coast; both are stationary
  diagnostics in water ≥ 0.35 m deep.
- No save, reference hash or simulation threshold was changed.
