# **AOD-002 independent audit — Part 3: Camera, materials and interface**

**Reviewed candidate:** [`fd3deb75`](https://github.com/JexBrobeck/spore2-snapshot/commit/fd3deb75bab3c028383d26e2addcf6f3b5860ce4?utm_source=chatgpt.com)

There is already encouraging news. Freebuff has published another substantial revision while we have been working.

The new commit includes improvements to foliage diversity, hierarchical animal articulation, fungal representation, settlement identity, terrain streaming integration, lighting, and renderer diagnostics.

| Test suite              | Developer-reported passes |
| ----------------------- | ------------------------- |
| Hierarchical rig        | 30                        |
| Fauna                   | 29                        |
| Fungi                   | 29                        |
| Settlement              | 67                        |
| Streaming               | 23                        |
| Flora                   | 32                        |
| Camera and materials    | 19                        |
| Harness export contract | 12                        |
| **Total**               | **241**                   |

These are developer-reported results, not yet independently reproduced. Some of our earlier findings may already be addressed, so I do not want the team duplicating corrective work unnecessarily.

## **1. Camera architecture**

The underlying decision to maintain double-precision world coordinates independently of the rebased rendering origin is sound. We should preserve it.

However, I identified several additional requirements before this camera can safely become our primary planetary exploration controller.

| ID     | Finding                                                                                     | Priority            |
| ------ | ------------------------------------------------------------------------------------------- | ------------------- |
| CAM-01 | Collision checks examine destinations rather than the entire movement path                  | High                |
| CAM-02 | Missing or invalid terrain elevation silently becomes zero                                  | High                |
| CAM-03 | Local vertical rebasing is not enforced during walking                                      | Medium              |
| CAM-04 | Projected points beyond the far clipping plane can still be reported in front of the camera | Medium              |
| CAM-05 | The fixed-step helper discards elapsed time during stalls without reporting it              | Medium              |
| CAM-06 | Compass heading requires an explicit conversion from camera yaw                             | High for navigation |

### **CAM-01 — Movement can pass through narrow obstacles**

Conceptual endpoint-only collision defect.

The existing controller checks whether the destination is occupied. That works against sufficiently large objects at sufficiently small movement intervals, but does not establish continuous collision protection.

This will matter when the player can walk through villages, forests, narrow paths, and around buildings.

### **CAM-02 — Unloaded terrain must not become sea-level ground**

The camera's height-sampling helper returns zero if its terrain provider is absent or returns a nonfinite elevation.

In a streaming world, that is potentially dangerous to geographical continuity. A tile that has not loaded yet should be treated as unavailable, not as a flat surface at zero metres.

The controller should preserve its last valid ground reference or prevent movement into unavailable terrain until the relevant geometry is ready.

## **2. Terrain materials and atmospheric presentation**

Freebuff's recent color-space correction is a useful improvement. Uploading sRGB palette values as though they were already linear colors can substantially distort the rendered appearance.

There are, however, additional integration concerns.

| ID     | Finding                                                                                            | Priority           |
| ------ | -------------------------------------------------------------------------------------------------- | ------------------ |
| MAT-01 | Ground, rock, and snow blend weights are not consistently normalized                               | Medium             |
| MAT-02 | Snow appearance is driven by latitude and elevation rather than authoritative climate              | High               |
| MAT-03 | Mathematical fog transmission differs from the laboratory's actual renderer fog equation           | Medium             |
| MAT-04 | Invalid environmental inputs can propagate nonfinite color values                                  | Medium             |
| MAT-05 | The atmosphere does not yet respond to authoritative planetary composition or stellar illumination | Future integration |

### **Climate must determine the appearance of a planet**

This is particularly important for Spore2 because we are not simply rendering different regions of Earth. We are simulating potentially very different planetary environments.

[Screenshot of ESOcast 83 | ESO Italia](https://images.openai.com/static-rsc-4/MwZUoQi1bA-4qF3rVghs6QOfkiGe0HZo1k6SDw8imCerPPOoKBj7vR3A04dgu99age2PJmxdRbJb9IF70sUEkw30RCNc74ACNV0BYKAci-A6AvVy83UJ81HLvccQ41S6-ZVOB0doWHsWtMoTBNuSYTJ40q6XdP9Ys2i5S95urQA?purpose=inline)

**Frozen planet**

Ice can occur even at equatorial latitudes.

[Space landscape](https://images.openai.com/static-rsc-4/_nlMhxq5WFDWPdjzP8AkbC5kqPAG72n6peaI7DBoe-lQLh-Qlwpd7BVwe8uaApqwFphd6ocRT5Wk4B1MgImBumgwC1KK0SOQVYorpV-1Q5PVgdc3PxUdoYhfto7TFzlJLFjerpbTbWm8WnNtRTMUsZZ1rojNLxFF7Sr8mNAu6ZIeHenWTdQkxXOB_VPGUfU9?purpose=inline)

**Hothouse planet**

High latitudes need not imply snow.

[25 weird and wild solar system facts | Space](https://images.openai.com/static-rsc-4/N2nEgbJmM-uictAd9oVvt5L4hCMk9g6sBkoG47uPwG8AS8mbfKyADWRrYaa3aDbLqTzLhU8xg4NEloJRCtQQ3k5ndXEPAVdviJ5ilHi9M_Tcx7CwZT9U5InNdQP2B2ksFWTHca6A8t6Itb6_td2hJa7_lHnUF_A4Gvqv3MoDl1Q?purpose=inline)

**Dense atmosphere**

Visibility and illumination depend on atmospheric conditions.

[Scientists May Have Found A Way To Turn Moon Dust Into Rocket Fuel And Oxygen](https://images.openai.com/static-rsc-4/Z5wUanF3_lihYG-ERlmRUn_vhCr5DjqpRmfB2_aec2rERvI-RNogRyM0vrdyLrqoBmCWBzaIfRd-Mizvijbtt4LN8d3StLQKbkLPqAX4US9eUhsf4mx56BVQqRiXZngIdvVvoX4UXw8ne9woYeedLX9_uE2-TyJUiQpeBVrZY4E?purpose=inline)

**Airless world**

Earth-like blue skies and atmospheric fog would be inappropriate.

These are artistic references, not current game renders.

The material module should ultimately receive the existing simulation's environmental information rather than apply an Earth-like appearance to every world.

The latitude-based snowline is acceptable as a laboratory approximation. It should not become an independent authority over planetary climate.

## **3. Contextual HUD audit**

The pure-data HUD reducer is a good architectural choice. It allows interface behavior to be tested without requiring a browser.

I identified seven areas requiring further consideration.

| ID     | Finding                                                                     | Priority                     |
| ------ | --------------------------------------------------------------------------- | ---------------------------- |
| HUD-01 | Fungi are not supported as selectable focus targets                         | High                         |
| HUD-02 | Initial notices can use an incorrect creation tick                          | Medium                       |
| HUD-03 | Notice storage has no explicit maximum capacity                             | Medium                       |
| HUD-04 | Loading an older world requires explicit handling of the HUD clock          | High                         |
| HUD-05 | Duplicate prompt identifiers are not prevented                              | Medium                       |
| HUD-06 | Focus information lacks explicit world and representation identity          | High                         |
| HUD-07 | Laboratory notices advance with rendered frames rather than simulated ticks | High before live integration |

HUD-01 is particularly straightforward. The current focus validator permits:

```
['terrain', 'plant', 'animal', 'settlement']
```

But we are actively developing fungal organisms. They must be independently inspectable rather than treated as plants or excluded from the interface.

### **Proposed exploration interface**

Planet → Surface → Temperate forest

[Lost Planets :: Behance](https://images.openai.com/static-rsc-4/PJFUONOrAzT66gYNPLlhXfACnuRtL4XbwhhHEvEiT9eNyvUhVifnjzfCBzCUGqNXTuotjdpUJRmRoE_PgLkhJ6CuG7TnDe-gHQRjs8I-8rVUl3jeMDaah3aWDpjGuCXE4CZ-5eAmv5hS7NrWQ83-9QY6A-BX5NK00f2mwsY2m_U?purpose=inline)

[behance.net](https://www.behance.net/gallery/193812597/Lost-Planets?utm_source=chatgpt.com)

NE · 045°

Elevation +214 m

[Unedged mushrooms growing on a tree trunk](https://images.openai.com/static-rsc-4/i5BdWoQSglRYFC8KdWkmJnWNNVFWN3ht4U3f2AneHl6Db4FHBIPXqIFrpqL-iQgOhoL6SVjjUT2MblS6lSZj0bvUv8E2x3j0DMn0YIgINEFXl9eRTZ7u39aSVD5wQFs1wfUBhhqsRVITvijCGTxy28ExPGaY8VWIlW1C5q769E1IX-boL7OjCR9hIOavMsGm?purpose=inline)

**Selected fungal lineage**

Representative organism

Morphology: Bracket

Ecological role: Decomposer

Illustrative reconstructed appearance

Inspect

Lineage

Why?

Conceptual interface layout. Illustrative data and reference imagery, not implemented game functionality.

The longer-term objective is to let players investigate what they see without overwhelming the visual experience with permanent information panels.

# **4. Important progress in Freebuff's latest revision**

I also reviewed the new terrain-streaming integration notes.

Freebuff has already recognized a major issue identified in our first audit: the procedural streaming planner should not compete with the existing M6 terrain-residency authority.

The revised architecture explicitly preserves `SpikeStream` as the owner.

| Responsibility               | Authoritative system |
| ---------------------------- | -------------------- |
| Terrain ownership            | SpikeStream          |
| Tile residency               | SpikeStream          |
| Ownership holes              | SpikeStream          |
| Candidate ranking            | Procedural planner   |
| Advisory releases            | Procedural planner   |
| Actual resource construction | Renderer             |

This is the architectural direction I wanted.

The developer also reports considerable improvements to candidate enumeration near the poles.

Previous enumeration

Revised enumeration

05K10K15K20K0°60°80°89.5°89.9°89.99°

Developer-reported candidate counts from the new integration notes. Not independently reproduced performance measurements.

At 89.9° latitude, candidate enumeration has reportedly decreased by approximately **76.5%**.

However, the proposal layer is not yet connected to live renderer admission. We should not confuse improved planner behavior with completed terrain-streaming integration.

# **5. Consolidated relay**

Given the earlier attachment difficulties, this audit can be relayed directly as text.

# AOD-002-AUDIT-03 — Camera, Materials and Contextual HUD

Independent source audit.

Reviewed candidate: `fd3deb75bab3c028383d26e2addcf6f3b5860ce4`.

Status: correction requirements and integration recommendations. No production acceptance.

The auditor acknowledges the substantial new procedural revision and its 241 developer-reported passing checks.

Reconcile all previous audit findings against the latest implementation before assigning corrections. Do not duplicate work that has already been completed.

## Camera

CAM-01: Endpoint-only collision checks do not establish continuous collision protection. Add swept collision or bounded movement subdivision, including narrow obstacles and diagonal movement.

CAM-02: Missing or nonfinite terrain samples silently become zero elevation. Introduce an explicit unavailable-terrain result and prevent unsupported movement into unloaded terrain.

CAM-03: Walking rebases only against horizontal distance. Establish a bounded three-dimensional local-coordinate envelope, including vertical movement.

CAM-04: projectPoint reports points beyond the far clipping plane as inFront. Distinguish front-facing, inside the depth range, inside the viewport and actually visible.

CAM-05: makeStepper silently discards accumulated time after reaching its eight-step cap. Preserve the bounded workload but expose discarded time and remaining accumulator semantics.

CAM-06: Camera yaw and compass heading use different directional conventions. Establish an explicit conversion and verify north, east, south and west against canonical geography.

## Materials

MAT-01: Terrain blend diagnostics do not represent normalized ground, rock and snow contributions. Separate actual material weights from shoreline and other environmental factors.

MAT-02: Latitude-based snowlines are laboratory approximations. Live planetary appearance must consume authoritative climate information where available. Test frozen, temperate and hothouse fixtures.

MAT-03: lightTransmission uses exponential Beer-Lambert attenuation while the laboratory uses FogExp2. Establish one explicit presentation contract or document their distinct purposes. Test actual renderer behavior rather than mathematical continuity alone.

MAT-04: Validate nonfinite environmental inputs and report unavailable information rather than emitting invalid colors.

MAT-05: Preserve a future atmospheric adapter for actual planetary composition, pressure, illumination and stellar conditions. Do not implement new atmospheric simulation solely to satisfy this proposal.

## HUD

HUD-01: Add explicit fungal focus support.

HUD-02: Initial notices must normalize against the current HUD tick rather than an unrelated zero default.

HUD-03: Establish bounded notice storage and explicit overflow behavior. Historical evidence remains separate from transient notices.

HUD-04: Introduce a world/session reset contract for save loading, world replacement and restored chronology.

HUD-05: Prevent duplicate prompt identities and ambiguous action routing.

HUD-06: Focus identity must distinguish world, lineage, authoritative individual, representative organism and reconstructed structures.

HUD-07: The laboratory currently advances HUD ticks with rendered frames. Live notice expiry must use its declared clock contract and distinguish simulation notices from real-time interface feedback.

## Verification

Add targeted regression coverage for:

- Narrow-obstacle tunneling.
- Missing and nonfinite ground samples.
- Vertical rebasing.
- Near/far clipping and off-screen projection.
- Fixed-step backlog reporting.
- Cardinal heading conversion.
- Material-weight accounting.
- Authoritative climate differentiation.
- Fungal selection.
- Notice initialization, overflow and expiration.
- Save/load and world replacement.
- Duplicate prompt identifiers.
- Independent simulation and presentation clocks.

## Existing progress

The revised tile planner's proposal-only relationship with SpikeStream is accepted as an architectural direction.

Actual ownership, residency and resource construction must remain under the existing authoritative systems.

The developer-reported polar enumeration improvements require independent verification. Live integration remains pending.

## Execution order

These findings should enter the normal development queue.

Do not interrupt unrelated flora, fauna, fungi or settlement development. Prioritize CAM-01, CAM-02, HUD-01 and HUD-04 when their respective live integrations begin.

No save-schema change, simulation-rule change, acceptance-threshold change or canonical merge is authorized.

Archive this audit under AI-COLLABORATION/reference/AOD-002-AUDIT-PART-3.md and preserve the reviewed SHA.

End of audit.

## **6. What I consider most valuable next**

The initial source-audit campaign has now covered all ten original procedural modules. Continuing to produce more specifications before the developers have time to implement the existing ones would have diminishing returns.

My priority should shift toward **integration convergence**.

**Initial procedural source audits**

Complete

**Reconcile findings against newer revisions**

Next priority

**Review independent regression results**

Awaiting Codex deliveries

**Inspect combined living-world renderer**

Awaiting integrated candidate

**Establish LP-01 technical disposition**

Pending integration evidence

**Independent playable review**

Pending playable candidate

**Audit limitations:** I inspected the actual latest published camera, material and HUD sources, their existing tests, laboratory excerpts and terrain-streaming integration notes. I did not independently execute the modules, inspect the latest rendered screenshots, or complete a full re-audit of every change in `fd3deb75`. The reported 241 checks and enumeration improvements remain developer evidence. No repository changes were made by me.

I would now favor closing existing findings and integrating our accumulated work over opening additional research tracks. We have enough technology in development to make a substantial improvement to the playable game.