# Reference index

Everything in this folder is **reference material**: proposals, investigations and preserved design research. A
document here is evidence of what was argued and decided, not an authorization to build. Authorization lives in the
project director's directives and in the milestone register.

A later document may amend an earlier one. R2 is preserved unchanged and amended by R3; where they disagree on a clause
R3 names, R3 governs. Earlier revisions stay retrievable through Git, never by editing the archived copy.

Archival follows `COLLABORATION-PROTOCOL.md` (COLLAB-001).

## Documents

| Document | Path | Revision | About | Status | Added |
|---|---|---|---|---|---|
| Repository-based communication protocol | `AI-COLLABORATION/reference/COLLABORATION-PROTOCOL.md` | COLLAB-001 | collaboration practice | Standing policy | 2026-12-01 |
| VISUAL-002 M2–M6 prospective proposal | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-PROPOSAL.md` | R2 | M1 `2caed75` (design for M2–M6) | Design direction provisionally accepted; **not** an authorized specification | 2026-12-01 |
| PERF-001 read-only investigation | `AI-COLLABORATION/reference/VISUAL-002-M1-PERF-001-INVESTIGATION.md` | 4 | M1 `2caed75` | Accepted with qualifications; no optimization authorized | 2026-12-01 |
| VISUAL-002 R3 prospective design amendment | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-AMENDMENT.md` | R3 | M1 `2caed75` (amends R2) | Authorized amendment; resolves D-E…D-K, applies SPEC-01…SPEC-14. Authorizes no implementation | 2026-12-01 |
| M2 camera precision study | `AI-COLLABORATION/reference/VISUAL-002-M2-PRECISION-STUDY.md` | 1 | M1 `2caed75` | Accepted as preliminary analysis; recommends coordinated spaces. **Two figures corrected** by the disposition | 2026-12-01 |
| R3 audit disposition and qualifications | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-DISPOSITION.md` | 1 | M1 `2caed75` | Records six qualifications; corrects the globe ratio and the precision boundary; amends R3 §2.2, §3.5, §3.7 | 2026-12-01 |
| External audit utilities (PERF-002) | `AI-COLLABORATION/reference/audit-tools/README.md` | 2.0.0 | M1 `2caed75` | Standalone measurement tools run through `tests/serve.js`; not part of the test suite. Evaluates the frozen M1 criteria, separates validity / reporting / acceptance, profiles both modes, and records observed versus source-derived transition windows. Syntax-checked and mock-verified (72 checks); **not yet run against a browser** | 2026-12-01 |
| REF-VID-001 video reference design disposition | `AI-COLLABORATION/reference/REF-VID-001-DESIGN-DISPOSITION.md` | 1 | M1 `2caed75` (prospective M2–M6) | Nonbinding design research; retains REF-VID-01…REF-VID-06 as prospective presentation candidates. Authorizes no implementation, no R2/R3 revision | 2026-12-01 |
| Legacy concept recovery | `AI-COLLABORATION/reference/LEGACY-CONCEPT-RECOVERY.md` | 1.0 | VISUAL-002 M1–M6 | Nonbinding design archive; no implementation authority | 2026-11-30 |
| C1 artistic assessment | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/ASSESSMENT-INTERIM-DIRECTOR.md` | 1 | M1 C1 sheet | Subjective direction; not acceptance criteria | 2026-11-30 |
| Screenshot-based visual assessment | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/ASSESSMENT-SCREENSHOTS-2026-11-30.md` | 1 | M1 `2caed75` | Recorded observations and the VC-01…VC-10 candidate register | 2026-11-30 |
| Reference images and their manifest | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/` (`README.md`, `INDEX.md`, `MANIFEST.json`, 20 JPEGs) | capture 2026-11-30 | artistic calibration | Inspiration only; never shipped as assets | 2026-11-30 |
| VISUAL-003 M2 Cosmic Exploration preview | `AI-COLLABORATION/reference/VISUAL-003-M2-COSMIC-EXPLORATION-PREVIEW.md` | 2 | branch `visual-003-m2-cosmic-exploration` on `be6c610` | Playable preview handover, revision 2: presentation clock, one coherent orbital phase for position/light/orientation, per-planet texture identity, disposal order, cloud alpha contract, camera continuity, strict budget, visible acceleration disclosure. Browser-verified at 1400×850 and 400×850; organism-rich close-up and independent review still outstanding | 2026-12-01 |
| VISUAL-006 M5 R2 refinement and acceptance preparation | `AI-COLLABORATION/reference/VISUAL-006-M5R2-REFINEMENT.md` | 1 | branch `visual-006-m5-living-planet` at `0b5b950` | Delivery record for R2: worker-built surface field with a fingerprinted cache key, waterline placement for shoreline animals, shoreline vegetation from recorded traits, an entry that begins inside the air, and the narrow-screen control clash fixed by measured rectangles. 49 suites / 946 checks green across two invocations (a runner restart split the run); `knockouts` excluded by name. Page gates still unexecuted | 2026-12-01 |
| VISUAL-006 M5 R3 navigation and resource lifecycle | `AI-COLLABORATION/reference/VISUAL-006-M5R3-NAVIGATION-AND-RESOURCES.md` | 1 | `visual-006-m5-living-planet` at `0b5b950` + `3826240` | Focused correction package: the planet card no longer builds a world (1,461 ms inside the gesture window was why the cold double tap failed), entering is one idempotent cancellable door with an honest loading state, and the field cache is bounded, counted and keyed by world/data/resolution — zero allocations on a warm hit, and a 23-installs-in-4.4 s rebuild storm removed. 52-check suite; 288 checks across ten suites | 2026-12-01 |
| PERF-004 frame-pacing investigation | `AI-COLLABORATION/reference/PERF-004-FRAME-PACING.md` | 1 | `visual-006-m5-living-planet` at `0b5b950` | Six same-session ablations attributing the globe's frame: roughly half to two transparent shells, a quarter to the textured planet, the rest to the tab ceiling. Draw calls, compositing and named JavaScript ruled out by measurement. Diagnostic copy deleted; no hook in the shipped tree. Not a fix; not closed | 2026-12-01 |
| Development roadmap M6–M10 | `AI-COLLABORATION/reference/ROADMAP-M6-M10.md` | 1 | `visual-006-m5-living-planet` at `0b5b950` | Records the Director's continuous-exploration / persistent-civilisation directive, registers M6–M10 as requirements with status **not started**, inventories the systems they would reuse, states dependencies and proposed order. Authorises no implementation | 2026-12-01 |
| VISUAL-007 M6 Spike 0 results and architecture revision | `AI-COLLABORATION/reference/VISUAL-007-M6-SPIKE0-RESULTS.md` | 1 | branch `m6-spike-0` from `5e49002` | The prototype the directive asked for, with its measurements: coordinates identical to the globe's for all 10,368 cells; chunks continuous in height, normal and UV across every edge and the antimeridian; terrain cost ~0.02 ms/cell while content costs ~0.25 ms/cell, so a 49-chunk ring at 3 cells would hold 73,304 plants and the granularity is a content-budget decision, not an approved 3 × 3; LOD re-banding counted (6 rebuilds per chunk step); residency bounded at 49 across traversal and across the seam; shared resources refcounted; local content fingerprints; M7 placement experiment shows 8 of 8 houses moving when one is built (297 px worst, 25 % of layout width) and index identity failing after a loss. 42-check suite in quick and full | 2026-12-01 |
| VISUAL-007 M6 architecture proposal | `AI-COLLABORATION/reference/VISUAL-007-M6-ARCHITECTURE-PROPOSAL.md` | 1 | `visual-006-m5-living-planet` at `0b5b950` | **Submitted for independent audit.** Proposes surface coordinates, 3 × 3-cell chunks inside a 49-chunk ring, world-coordinate content keys, skirted LOD, bounded disposal, wrap and polar behaviour, orbit↔surface conversion, fingerprinted chunk keys, a no-mutation test, and the M7 seam. States the measurements (spike 0) that must precede any code | 2026-12-01 |

## How to retrieve

```
git log --follow -- AI-COLLABORATION/reference/<file>
git show <commit>:AI-COLLABORATION/reference/<file>
```

Each archived document carries an archive record at the top with its revision, the implementation SHA it concerns, its
approval status and its outstanding items. The commit that archived it is named in the delivery message and recoverable
with `git log --follow`.

## Standing distinctions

- A **proposal** is not an authorized specification.
- A **developer-reported** result is not an independent verification.
- **Historical** evidence is never rewritten; superseded documents keep their revisions and gain a pointer to their
  successor.
| M6-EDGE-01 mixed-resolution terrain continuity | `AI-COLLABORATION/reference/M6-EDGE-01-CONTINUITY.md` | 1 | branch `m6-edge-01-continuity` from `b27450c` | Fine boundary vertices constrained to the coarse piecewise-linear edge; 7.0463 m reproduced and reduced to 8.8e-11 m in Node. Normals and vegetation still sample the unconstrained field; no browser verification | 2026-12-02 |
| M6-REP-01 geographically stable representative identity | `AI-COLLABORATION/reference/M6-REP-01-OPEN-FINDING.md` | 1 | finding from `4cf19e8` evidence | Open finding, not implemented: presentation representative ids depend on tile, level and selection order; proposal anchors identity in model cell, lineage and a stable ordinal | 2026-12-02 |
| M6-REP-01 stable geographic anchors, prototype | `AI-COLLABORATION/reference/M6-REP-01-PROTOTYPE.md` | 1 | branch `m6-rep-01-stable-anchors` from `d08d5b1` | Presentation identity anchored in cell, lineage and canonical slot; 43 vs 6 nested anchors, 0 displacement, 33 checks. Opt-in `?anchors=1`; no browser evidence | 2026-12-02 |
