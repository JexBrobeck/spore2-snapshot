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
| VISUAL-005 Living Atlas interface, revision 1 | `AI-COLLABORATION/reference/VISUAL-005-LIVING-ATLAS-INTERFACE.md` | 1 | branch `visual-005-living-atlas-interface` from main `5011a3c` | Status rail for time and authority, breadcrumbs that separate selection from travel, dialog panel with Escape and focus return, armed-tool notice with Cancel. Browser-checked at three widths; no merge, no acceptance | 2026-12-02 |
| VISUAL-005 Living Atlas interface, revision 2 | `AI-COLLABORATION/reference/VISUAL-005-R2-INTERFACE-CORRECTNESS.md` | 2 | branch `visual-005-living-atlas-interface` at `69dac7e`, after `78d8930` | Full pause-reason listing including save hold, responsive rail without ellipsis, keyboard travel crumbs, armed-state detection across all tools, titled dialog panel. 19-check regression. **Superseded by revision 3 at `810af9c3`**, and its page test `tests/v_visual005_r2.js` was **never executed** (GPT-R52, DIR-D387) | 2026-12-02 |
| VISUAL-005 Living Atlas interface, revision 3 | `AI-COLLABORATION/renders/visual-005/r3/README.md` (evidence record; no separate reference document) | 3 | branch `visual-005-living-atlas-interface` at `810af9c3`, based on `a9146b4` | Real rectangle intersection for rail, crumbs and clock, with a positive control and a negative control; two-stage armed Move land notice with the Cancel name stated; a 260 ms save hold reported during the hold. Page test `tests/v_visual005_r3.js`; evidence in `AI-COLLABORATION/renders/visual-005/r3/`. **Known limitation:** a save hold shorter than the 200 ms watch can pass unannounced, because the watch is a presentation fix only. No merge: the branch merges only after M1 row 15 and GPT approval | 2026-12-12 |
| REF-VID-002 Owner phone footage | `AI-COLLABORATION/reference/REF-VID-002-OWNER-PHONE-FOOTAGE.md` | 1 | none (main `ad2db99`) | 32 stills from four Owner phone clips of the planet-simulation reference (Sim Terminal `djCPgQ0mjd4`, confirmed by the Owner; clips not kept in the repo), observations and RV2-01…RV2-08 brainstorm candidates. Evidence in `renders/ref-vid-002-owner-phone-2026-12-05/`. Nonbinding; no implementation authority | 2026-12-05 |
| GOD-GAME-RESEARCH-001 (GPT-6.2) | `AI-COLLABORATION/research/GOD-GAME-RESEARCH-001.md` (+ PDF) | 1 | none (research for the M3 spec) | Comparative desk research on Godus and eight companion games (WorldBox, The Universim, Planetary Life, From Dust, Black & White, Dwarf Fortress, Clanfolk, RimWorld); source register preserved. Research input only; Director disposition DIR-D204 | 2026-12-05 |
