# AOD-002-AUDIT-03 — Camera, materials and contextual HUD

**Archive record:** Revision 1, 2026-12-02. Independent auditor, delivered as text. Reviewed candidate
`fd3deb75bab3c028383d26e2addcf6f3b5860ce4` (`aod-001/surfaces`). Status: correction requirements and integration
recommendations; no production acceptance, no save-schema change, no simulation-rule change, no acceptance-threshold
change and no canonical merge authorized.

The auditor acknowledges the revision under review — foliage diversity, hierarchical animal articulation, fungal
representation, settlement identity, terrain-streaming integration, lighting and renderer diagnostics — and the 241
developer-reported passing checks across eight suites. Those counts are developer evidence; this audit did not execute
the suites. The auditor inspected the camera, material and HUD sources, their existing tests, laboratory excerpts and the
terrain-streaming integration notes, but did not run the modules, inspect the latest renders, or re-audit every change in
`fd3deb75`.

Illustrative reference images in the original message (frozen planet, hothouse, airless world, exploration-interface
mock-ups, fungal inspection panel) are artistic references, not game renders, and are not reproduced here.

## 1. Camera architecture

The decision to keep double-precision world coordinates independent of the rebased rendering origin is sound and should
be preserved.

| ID | Finding | Priority |
|---|---|---|
| CAM-01 | Collision checks examine destinations rather than the entire movement path | High |
| CAM-02 | Missing or invalid terrain elevation silently becomes zero | High |
| CAM-03 | Local vertical rebasing is not enforced during walking | Medium |
| CAM-04 | Projected points beyond the far clipping plane can still be reported in front of the camera | Medium |
| CAM-05 | The fixed-step helper discards elapsed time during stalls without reporting it | Medium |
| CAM-06 | Compass heading requires an explicit conversion from camera yaw | High for navigation |

- **CAM-01.** Endpoint-only collision works against sufficiently large objects at sufficiently small movement
  intervals, but does not establish continuous collision protection. It will matter when the player can walk through
  villages, forests, narrow paths and around buildings. Add swept collision or bounded movement subdivision, including
  narrow obstacles and diagonal movement.
- **CAM-02.** The height-sampling helper returns zero when its terrain provider is absent or returns a non-finite
  elevation. In a streaming world a tile that has not loaded must be treated as unavailable, not as a flat surface at
  zero metres. Preserve the last valid ground reference, or prevent movement into unavailable terrain until the geometry
  is ready. Introduce an explicit unavailable-terrain result.
- **CAM-03.** Walking rebases only against horizontal distance. Establish a bounded three-dimensional local-coordinate
  envelope, including vertical movement.
- **CAM-04.** `projectPoint` reports points beyond the far clipping plane as `inFront`. Distinguish front-facing, inside
  the depth range, inside the viewport, and actually visible.
- **CAM-05.** `makeStepper` silently discards accumulated time after reaching its eight-step cap. Keep the bounded
  workload but expose the discarded time and the remaining-accumulator semantics.
- **CAM-06.** Camera yaw and compass heading use different directional conventions. Establish an explicit conversion and
  verify north, east, south and west against canonical geography.

## 2. Terrain materials and atmospheric presentation

The recent colour-space correction is a useful improvement: uploading sRGB palette values as though they were already
linear substantially distorts rendered appearance.

| ID | Finding | Priority |
|---|---|---|
| MAT-01 | Ground, rock and snow blend weights are not consistently normalized | Medium |
| MAT-02 | Snow appearance is driven by latitude and elevation rather than authoritative climate | High |
| MAT-03 | Mathematical fog transmission differs from the laboratory's actual renderer fog equation | Medium |
| MAT-04 | Invalid environmental inputs can propagate non-finite colour values | Medium |
| MAT-05 | The atmosphere does not yet respond to authoritative planetary composition or stellar illumination | Future integration |

Climate, not latitude, must determine the appearance of a planet. Ice can occur at equatorial latitudes on a frozen
world, high latitudes need not imply snow on a hothouse world, visibility and illumination depend on atmospheric
conditions, and an airless world should not inherit Earth-like blue sky or fog.

- **MAT-01.** Terrain blend diagnostics do not represent normalised ground, rock and snow contributions. Separate actual
  material weights from shoreline and other environmental factors.
- **MAT-02.** Latitude-based snowlines are laboratory approximations. Live planetary appearance must consume authoritative
  climate information where available; test frozen, temperate and hothouse fixtures. It must not become an independent
  authority over planetary climate.
- **MAT-03.** `lightTransmission` uses exponential Beer–Lambert attenuation while the laboratory uses `FogExp2`.
  Establish one explicit presentation contract or document their distinct purposes, and test actual renderer behaviour
  rather than mathematical continuity alone.
- **MAT-04.** Validate non-finite environmental inputs and report unavailable information rather than emitting invalid
  colours.
- **MAT-05.** Preserve a future atmospheric adapter for planetary composition, pressure, illumination and stellar
  conditions. Do not implement new atmospheric simulation solely to satisfy this proposal.

## 3. Contextual HUD

The pure-data HUD reducer is a good architectural choice: interface behaviour is testable without a browser.

| ID | Finding | Priority |
|---|---|---|
| HUD-01 | Fungi are not supported as selectable focus targets | High |
| HUD-02 | Initial notices can use an incorrect creation tick | Medium |
| HUD-03 | Notice storage has no explicit maximum capacity | Medium |
| HUD-04 | Loading an older world requires explicit handling of the HUD clock | High |
| HUD-05 | Duplicate prompt identifiers are not prevented | Medium |
| HUD-06 | Focus information lacks explicit world and representation identity | High |
| HUD-07 | Laboratory notices advance with rendered frames rather than simulated ticks | High before live integration |

- **HUD-01.** The focus validator permits `['terrain', 'plant', 'animal', 'settlement']`. Fungal organisms are under
  active development and must be independently inspectable, not treated as plants or excluded. Add explicit fungal focus
  support.
- **HUD-02.** Initial notices must normalise against the current HUD tick rather than an unrelated zero default.
- **HUD-03.** Establish bounded notice storage and explicit overflow behaviour; historical evidence stays separate from
  transient notices.
- **HUD-04.** Introduce a world/session reset contract for save loading, world replacement and restored chronology.
- **HUD-05.** Prevent duplicate prompt identities and ambiguous action routing.
- **HUD-06.** Focus identity must distinguish world, lineage, authoritative individual, representative organism and
  reconstructed structures.
- **HUD-07.** The laboratory advances HUD ticks with rendered frames. Live notice expiry must use its declared clock
  contract and distinguish simulation notices from real-time interface feedback.

The longer-term interface objective is investigation without permanent information panels: select an organism, see a
representative organism, its morphology and ecological role, and explicitly labelled reconstructed appearance, with
"inspect" and "why" available rather than always-on text.

## 4. Streamed-terrain architecture (accepted direction)

The revised planner's proposal-only relationship with the existing terrain-residency authority is accepted as an
architectural direction, and matches the finding of the first audit:

| Responsibility | Authoritative system |
|---|---|
| Terrain ownership | `SpikeStream` |
| Tile residency | `SpikeStream` |
| Ownership holes | `SpikeStream` |
| Candidate ranking | Procedural planner |
| Advisory releases | Procedural planner |
| Actual resource construction | Renderer |

Actual ownership, residency and resource construction must remain with the existing authoritative systems. The
developer-reported polar enumeration improvement (approximately 76.5% fewer candidates at 89.9° latitude) requires
independent verification. The proposal layer is not yet connected to live renderer admission, and improved planner
behaviour must not be read as completed terrain-streaming integration.

## 5. Verification requested

Targeted regression coverage for: narrow-obstacle tunnelling; missing and non-finite ground samples; vertical rebasing;
near/far clipping and off-screen projection; fixed-step backlog reporting; cardinal heading conversion; material-weight
accounting; authoritative climate differentiation; fungal selection; notice initialisation, overflow and expiration;
save/load and world replacement; duplicate prompt identifiers; and independent simulation and presentation clocks.

## 6. Execution order and disposition

These findings enter the normal development queue. Do not interrupt unrelated flora, fauna, fungi or settlement
development. Prioritise CAM-01, CAM-02, HUD-01 and HUD-04 when their respective live integrations begin. No save-schema
change, simulation-rule change, acceptance-threshold change or canonical merge is authorized.

The auditor's own conclusion on campaign sequencing:

| Track | State |
|---|---|
| Initial procedural source audits | Complete |
| Reconcile findings against newer revisions | Next priority |
| Review independent regression results | Awaiting Codex deliveries |
| Inspect combined living-world renderer | Awaiting integrated candidate |
| Establish LP-01 technical disposition | Pending integration evidence |
| Independent playable review | Pending playable candidate |

Producing further specifications before the existing ones are implemented would have diminishing returns; closing
existing findings and integrating accumulated work now takes priority over opening new research tracks.
