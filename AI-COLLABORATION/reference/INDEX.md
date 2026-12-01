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
| PERF-003-B descent stall investigation | `AI-COLLABORATION/reference/PERF-003-B-DESCENT-STALL-INVESTIGATION.md` | 2 | M1 `2b21e91` | Read-only investigation, accepted with corrections B-01…B-04 applied in revision 2: frame stamps do not bound the trigger callback, the mount may be deferred or repeated, patch stepping runs, the 2D patch is not repainted under 3D, and program preparation is not necessarily paid at compile/link. Attributes no cause; authorizes no implementation | 2026-12-01 |
| Descent attribution module (PERF-003-B) | `AI-COLLABORATION/reference/audit-tools/descent-attribution.js` (+ `descent-attribution-selftest.js`) | 2 | M1 `2b21e91` | Ready-to-execute attribution instrument, revision 2: callbacks grouped by shared rAF timestamp with intervals cut between distinct stamps and work outside callbacks reported separately; production identity guard with the frozen-successor precondition; GL wrappers resolved to their owning prototype and restored with their markers; per-descent and session totals kept apart; fixture re-applied and playback compared per window; fresh-page run taken with the session page stopped; prerequisites guarded in both cases. 43 mock checks; **not yet run against a browser**, and it refuses to run where production is not the frozen successor | 2026-12-01 |
| PERF-003-A candidate verification plan | `AI-COLLABORATION/reference/PERF-003-A-CANDIDATE-VERIFICATION-PLAN.md` | 1 | candidate `b4b2a01` on `2b21e91` | Submitted for approval: isolated verification worktree, evidence-side identity assertion, unchanged tools and unchanged frozen guard. Authorizes nothing and implements nothing | 2026-12-01 |
| VISUAL-002 R3 prospective design amendment | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-AMENDMENT.md` | R3 | M1 `2caed75` (amends R2) | Authorized amendment; resolves D-E…D-K, applies SPEC-01…SPEC-14. Authorizes no implementation | 2026-12-01 |
| M2 camera precision study | `AI-COLLABORATION/reference/VISUAL-002-M2-PRECISION-STUDY.md` | 1 | M1 `2caed75` | Accepted as preliminary analysis; recommends coordinated spaces. **Two figures corrected** by the disposition | 2026-12-01 |
| R3 audit disposition and qualifications | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-DISPOSITION.md` | 1 | M1 `2caed75` | Records six qualifications; corrects the globe ratio and the precision boundary; amends R3 §2.2, §3.5, §3.7 | 2026-12-01 |
| External audit utilities (PERF-002) | `AI-COLLABORATION/reference/audit-tools/README.md` | 2.0.0 | M1 `2caed75` | Standalone measurement tools run through `tests/serve.js`; not part of the test suite. Evaluates the frozen M1 criteria, separates validity / reporting / acceptance, profiles both modes, and records observed versus source-derived transition windows. Syntax-checked and mock-verified (72 checks); **not yet run against a browser** | 2026-12-01 |
| REF-VID-001 video reference design disposition | `AI-COLLABORATION/reference/REF-VID-001-DESIGN-DISPOSITION.md` | 1 | M1 `2caed75` (prospective M2–M6) | Nonbinding design research; retains REF-VID-01…REF-VID-06 as prospective presentation candidates. Authorizes no implementation, no R2/R3 revision | 2026-12-01 |
| Legacy concept recovery | `AI-COLLABORATION/reference/LEGACY-CONCEPT-RECOVERY.md` | 1.0 | VISUAL-002 M1–M6 | Nonbinding design archive; no implementation authority | 2026-11-30 |
| C1 artistic assessment | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/ASSESSMENT-INTERIM-DIRECTOR.md` | 1 | M1 C1 sheet | Subjective direction; not acceptance criteria | 2026-11-30 |
| Screenshot-based visual assessment | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/ASSESSMENT-SCREENSHOTS-2026-11-30.md` | 1 | M1 `2caed75` | Recorded observations and the VC-01…VC-10 candidate register | 2026-11-30 |
| Reference images and their manifest | `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/` (`README.md`, `INDEX.md`, `MANIFEST.json`, 20 JPEGs) | capture 2026-11-30 | artistic calibration | Inspiration only; never shipped as assets | 2026-11-30 |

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
