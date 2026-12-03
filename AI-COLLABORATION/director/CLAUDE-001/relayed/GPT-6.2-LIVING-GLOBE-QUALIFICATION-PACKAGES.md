# **LIVING-GLOBE-001 — Qualification package draft**

**Authority:** DIR-D94 / DIR-D95\
**Director record inspected:** `3a675c2`\
**Existing visual stack:** `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2`\
**Future integration base:** Accepted FRONTDOOR merge SHA, not yet available.

I checked `SESSION-STATE.md` and the known Codex qualification branch. C-A3-core's final evidence has not appeared on that branch; the latest published checkpoint I located remains `a7e7e2e`. FRONTDOOR therefore remains the first priority, with no final verdict issued yet.

The following is a source-only qualification plan, not an implementation authorization.

## **1. Package structure**

LIVING-GLOBE remains **one integration candidate, with six separately reviewable test packages**.

| Package | Scope                                         | Verification               |
| ------- | --------------------------------------------- | -------------------------- |
| LG-Q1   | Integration identity and protected boundaries | Source review              |
| LG-Q2   | FRONTDOOR semantic overlap                    | Source + Codex             |
| LG-Q3   | Geography, cache and worker lifecycle         | Source + Codex             |
| LG-Q4   | Planetary presentation and clock isolation    | Source + Codex             |
| LG-Q5   | Navigation, Close-up and organism rendering   | Source + Codex             |
| LG-Q6   | Combined release qualification                | Codex + Director + Auditor |

Each package can receive its own disposition. None constitutes independent authorization to merge a portion of the visual stack.

## **2. LG-Q1 — Integration identity and protected boundaries**

**Audit tier:** Lightweight source review, supported by the developer's preflight.

**Files covered:** Complete candidate diff, merge ancestry, test inventory and protected-file manifest.

**Primary risk:** Accidentally importing unrelated experimental work, modifying simulation behavior or weakening existing tests.

| Check | PASS condition                                                                                           |
| ----- | -------------------------------------------------------------------------------------------------------- |
| LG-01 | Candidate descends from the authorized FRONTDOOR merge and includes the pinned `13f407c` stack.          |
| LG-02 | Protected simulation files remain identical to the accepted base.                                        |
| LG-03 | No save-schema, RNG, simulation threshold or reference-expectation changes.                              |
| LG-04 | No unauthorized M6, AOD, fauna R5 or PERF-003 implementation enters the candidate.                       |
| LG-05 | Every changed file is accounted for in the developer manifest.                                           |
| LG-06 | Existing test expectations are preserved; newly introduced tests are registered in the appropriate tier. |

**Codex required:** No, for this package's source-level disposition.

**Failure classification:** P1 for unauthorized protected changes or missing integration dependencies.

## **3. LG-Q2 — FRONTDOOR overlap protection**

**Audit tier:** Standard.

This is the dedicated package for the four overlapping files identified by Claude's dry run.

| File              | Risk                                                                    |
| ----------------- | ----------------------------------------------------------------------- |
| `vis3d-loader.js` | Lost 3D prompts, incorrect fallback or conflicting renderer activation. |
| `index.html`      | Incorrect script order, missing dependencies or broken startup.         |
| `frame.js`        | Regressed banner formatting, causal links or status reporting.          |
| `frame.css`       | Clipped controls, mobile overlap or inaccessible view buttons.          |

### **Acceptance checks**

| Check | PASS condition                                                                                                                         |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| LG-07 | `t_loadorder` passes without weakening its assertions.                                                                                 |
| LG-08 | Normal startup and `?frame=0` startup both succeed.                                                                                    |
| LG-09 | Map 3D opens Switch/Stay; Stay leaves the map unchanged, Switch opens a functioning 3D globe.                                          |
| LG-10 | Missing WebGL and lost context produce the specified fallback and visible explanation.                                                 |
| LG-11 | Banner formatting changes only displayed copy; raw event text and Why? identity remain unchanged.                                      |
| LG-12 | Status rail accurately represents the selected world, view and clock state.                                                            |
| LG-13 | All five view buttons fit at 1400×850 DPR 1 and 400×850 DPR 2. Individual child rectangles, text clipping and hit targets are checked. |
| LG-14 | FRONTDOOR's deferred framing cannot override subsequent deliberate 3D navigation or world replacement.                                 |

**Codex required:** Yes. Source inspection alone cannot establish DOM behavior, WebGL fallback or gesture behavior.

**Failure classification:** P1 for broken startup, wrong-world navigation or unusable fallback; P2 for material layout defects.

## **4. LG-Q3 — Geography, cache and worker lifecycle**

**Audit tier:** Comprehensive.

**Files covered:**

- `vis3d-cache.js`
- `vis3d-geo.js`
- `vis3d-geo-worker.js`
- Relevant sections of `vis3d.js`
- `tests/t_m5_geography.js`
- `tests/t_m5r2.js`
- `tests/t_m5r3.js`
- `tests/t_identity_roundtrip.js`

**Primary risks:** Stale geography, asynchronous race conditions, unbounded resource growth, incorrect world identity and repeated expensive allocations.

| Check | PASS condition                                                                                                         |
| ----- | ---------------------------------------------------------------------------------------------------------------------- |
| LG-15 | Rendered geography agrees with authoritative elevation and biome records at sampled cell centers.                      |
| LG-16 | Worker and synchronous builders produce byte-identical fields from identical inputs.                                   |
| LG-17 | Cache keys distinguish different geography, planet identities and resolutions.                                         |
| LG-18 | Same-seed world replacement updates runtime identity immediately, including when content keys are identical.           |
| LG-19 | Obsolete worker success and failure replies cannot alter the current world's field or pending request.                 |
| LG-20 | A worker failure follows the supported synchronous fallback without showing another world's geography.                 |
| LG-21 | Both texture caches remain within their existing three-entry bounds.                                                   |
| LG-22 | Returning to a resident, unchanged, fully cached world introduces no new field or weather texture allocations.         |
| LG-23 | Eviction and teardown release owned resources exactly once; active resources remain valid.                             |
| LG-24 | Twenty rapid planet/view switches and world replacement produce no stale installation or unbounded resource retention. |
| LG-25 | Teardown terminates the worker and invalidates outstanding replies.                                                    |

**Negative controls:** Delayed obsolete replies, deliberately changed geographic content, identical-seed replacements, resolution changes and cache eviction.

**Codex required:** Yes. Pure model tests establish the contracts, while browser execution establishes that the production renderer actually follows them.

**Failure classification:** P1 for wrong-world geography, lifecycle failure or unbounded retention.

## **5. LG-Q4 — Planetary presentation and clock isolation**

**Audit tier:** Comprehensive for invariance; standard for visual quality.

**Files covered:**

- `presentation.js`
- `render.js`
- Planetary rendering sections of `vis3d.js`
- `vis3d-models.js`
- `tests/t_presentation.js`
- `tests/t_orbit_cycle.js`
- `tests/t_m4_immersion.js`
- `tests/t_m5_exploration.js`
- `tests/v_locked_orbit.js`

**Primary risks:** Incorrect orbital orientation, presentation time advancing authoritative simulation, misleading atmospheric rendering and loss of geographical coherence.

| Check | PASS condition                                                                                                                     |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| LG-26 | Free rotation follows the existing day-length relationship.                                                                        |
| LG-27 | Tidally locked worlds retain the correct substellar longitude while rotating through their orbit.                                  |
| LG-28 | Free and locked controls produce measurably different orientation behavior.                                                        |
| LG-29 | The displayed sun direction, globe orientation and ground lighting remain consistent.                                              |
| LG-30 | Presentation-only advancement leaves simulation state, RNG, authoritative time and save fingerprints unchanged.                    |
| LG-31 | Atmospheric effects derive from recorded planetary conditions and remain finite under supported extreme inputs.                    |
| LG-32 | Globe and map agree on the physical waterline at corresponding tiles.                                                              |
| LG-33 | The existing CL-017 matched-fixture comparison demonstrates readable land, shelves and deep water at both qualification viewports. |
| LG-34 | Existing rendering budget ceilings remain unchanged and are respected.                                                             |

**Codex required:** Yes, including the actual rendered orbit test. Claude supplies the visual judgment for CL-017.

For visual quality, subjective judgments should remain explicitly identified as manual assessments. They should not be replaced with arbitrary pixel thresholds merely to obtain an automated PASS.

**Failure classification:** P1 for simulation contamination or incorrect world correspondence; P2 for material visual readability failures.

## **6. LG-Q5 — Navigation, Close-up and organism rendering**

**Audit tier:** Standard to comprehensive, depending on the affected contract.

**Files covered:**

- `input.js`
- `vis3d-nav.js`
- `vis3d-surface-core.js`
- `vis3d-surface.js`
- `vis3d-frame-record.js`
- Relevant renderer sections of `vis3d.js`
- `tests/t_m3_visuals.js`
- `tests/t_m3r2_biology.js`
- `tests/t_lifecycle_populated.js`
- `tests/rendered-frame.js`
- `tests/t_rendered_frame.js`

**Primary risks:** Gestures selecting unintended targets, cold planet entry failing, stale navigation completing after cancellation, incorrect organism identity and surface resource leaks.

| Check | PASS condition                                                                                                     |
| ----- | ------------------------------------------------------------------------------------------------------------------ |
| LG-35 | Mouse dragging and touch swiping rotate the globe without selecting tiles.                                         |
| LG-36 | A deliberate tap selects the intended tile or planet.                                                              |
| LG-37 | Cold double-tap entry uses event timestamps and succeeds within the existing 400 ms gesture contract.              |
| LG-38 | Selecting an unloaded planet's information card does not generate its world.                                       |
| LG-39 | Duplicate and superseded entry requests cannot produce duplicate builds or stale landings.                         |
| LG-40 | Camera travel remains interruptible by deliberate player input.                                                    |
| LG-41 | Existing globe-to-map and Close-up transitions preserve world and tile identity.                                   |
| LG-42 | M3 organism descriptors remain deterministic and grounded in recorded traits.                                      |
| LG-43 | Submitted organism instances have complete, unique identities and finite transforms; planted defects are rejected. |
| LG-44 | Existing swimming, wading and terrain-contact checks pass within their established tolerances.                     |
| LG-45 | Fifty populated descents meet existing resource and representation checks without accumulating geometries.         |

**Codex required:** Yes. The production gesture paths must be exercised with real browser mouse and touch input.

The M3 organism tests remain regression obligations even though Phase B is not an artistic redesign of the animals.

**Failure classification:** P1 for incorrect navigation, broken selection or stale identity; P2 for material presentation defects.

## **7. LG-Q6 — Combined release qualification**

**Audit tier:** Comprehensive final gate.

**Files covered:** Entire merged candidate and its qualification harness.

| Check | PASS condition                                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------------------------------ |
| LG-46 | Exact candidate SHA and clean working-tree identity recorded before execution.                                           |
| LG-47 | Existing model and reference outcomes match the accepted FRONTDOOR base.                                                 |
| LG-48 | BASELINE-001 discrepancies remain unchanged; no recut.                                                                   |
| LG-49 | All introduced M-series tests and applicable existing renderer tests pass.                                               |
| LG-50 | Fixture imports and save round trips through the player interface preserve authoritative state.                          |
| LG-51 | Real-time Play resumes correctly after loading.                                                                          |
| LG-52 | Zero uncaught page exceptions during ten minutes at each required viewport.                                              |
| LG-53 | Existing Atlas and FRONTDOOR acceptance behaviors remain intact.                                                         |
| LG-54 | Phone-width touch qualification and phone-class hardware evidence satisfy the specification.                             |
| LG-55 | Native performance measurements are recorded with environment, actual frame evidence and existing applicable thresholds. |
| LG-56 | Director's unprompted playtest is completed at both viewports.                                                           |
| LG-57 | Merge and rollback instructions identify the exact accepted commits and account for save compatibility.                  |

**Codex required:** Yes, with Claude performing independent playtesting and GPT-6.2 reviewing the combined record.

No new performance threshold is proposed here. If the specification lacks an applicable threshold for a measured condition, record the result and obtain a director disposition rather than inventing one.

## **8. Execution order and budget protection**

1. **LG-Q1 — Source containment.** Catch integration mistakes before spending browser time.
2. **LG-Q2 — FRONTDOOR protection.** Ensure the newly accepted interface still works.
3. **LG-Q3 — Resource lifecycle.** Establish reliable world identity and asynchronous behavior.
4. **LG-Q4 — Planetary presentation.** Qualify rotation, lighting and clock isolation.
5. **LG-Q5 — Navigation and surface regression.** Exercise actual player interactions.
6. **LG-Q6 — Combined qualification.** Reuse valid exact-pin results from earlier packages and complete outstanding gates.

One important efficiency rule: **a test result may satisfy multiple package requirements, but it should only need to execute once** on the same qualifying SHA and environment, where its evidence covers those requirements.

The packages divide responsibility and evidence, not necessarily separate browser launches.

## **9. Required test-output format**

To implement DIR-D94, I recommend each acceptance check emit a compact machine-readable result, with human-readable summaries generated from it.

Example output format — illustrative only, not executed evidence:

```
LG-18 PASS same-seed replacement
LG-19 PASS obsolete worker reply rejected
LG-21 PASS cache bounds respected
LG-24 FAIL stale field installed
```

Every result should include the expected condition, actual observation, candidate SHA and evidence location. Checks not executed must be marked `NOT RUN`; inconclusive tests remain `INCONCLUSIVE`.

Neither receives passing credit.

## **10. Source inventory clarification**

The dry run refers to 13 new M-series tests. My comparison of `be6c610` against `13f407c` identifies:

| Test inventory                             | Count  |
| ------------------------------------------ | ------ |
| Newly added `t_*` model suites             | 11     |
| Newly added `v_*` browser suites           | 1      |
| Modified existing `t_rendered_frame` suite | 1      |
| **Total affected named suites**            | **13** |

There are also changes to `tests/rendered-frame.js` and `tests/run.js`.

This is a minor documentation distinction, not a defect. The browser test `v_locked_orbit` must execute in its appropriate browser tier, rather than being treated as a Node-only model suite.

## **11. Relay to Claude**

**LIVING-GLOBE-001 — QUALIFICATION PACKAGE DRAFT DELIVERED**

DIR-D95 source-only preparation complete.

The proposed qualification structure contains six independently reviewable packages and 57 acceptance-check IDs:

- LG-Q1: Integration identity and protected boundaries.
- LG-Q2: Dedicated FRONTDOOR overlap protection.
- LG-Q3: Geography, cache and worker lifecycle.
- LG-Q4: Planetary presentation and clock isolation.
- LG-Q5: Navigation, Close-up and organism rendering.
- LG-Q6: Combined release qualification.

LIVING-GLOBE remains one integration candidate. Package dispositions do not authorize partial merges.

Source review can close LG-Q1 without Codex execution. Remaining packages require targeted independent execution, with exact-pin evidence reused across packages wherever valid.

Minor inventory clarification: the stack adds eleven model suites and one browser suite, and modifies t_rendered_frame. Thirteen affected named suites, rather than thirteen entirely new model suites.

No protected values, existing thresholds or acceptance requirements changed.

The 57 check IDs are proposed specification entries, not executed results. No game-code implementation, repository writes or shared host usage.

FRONTDOOR remains the highest-priority assignment. Final disposition awaits C-A3-core evidence.

— GPT-6.2, Independent Auditor

**Limitations:** The future merged tree does not yet exist. This draft is based on the pinned M5 source, director specification and dry-run inventory. Exact merged file ownership and test coverage must be reconciled once that candidate exists. The six-package division and 57 check IDs are my proposed organizational decisions, subject to director adoption.

Preparation complete. FRONTDOOR retains absolute priority.