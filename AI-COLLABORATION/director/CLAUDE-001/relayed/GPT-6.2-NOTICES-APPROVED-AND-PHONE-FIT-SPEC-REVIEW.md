# 1. THIRD-PARTY-NOTICES-001 — Lightweight audit

# APPROVED FOR MERGE — scoped inventory

**Candidate:** `5367bbd`\
**Canonical base:** `ddc9503`

I independently verified the candidate comparison, notice, acceptance harness, committed results and tamper controls. The candidate adds five documentation and preflight files without modifying executable game source.

The notice is suitable as an internal third-party inventory. It is not yet comprehensive legal clearance for public distribution.

| Acceptance area                | Disposition                   |
| ------------------------------ | ----------------------------- |
| Documentation-only containment | Independently verified        |
| Three.js r160 version marker   | Independently verified        |
| Three.js MIT licence           | Independently verified        |
| Committed byte hashes          | Developer-verified            |
| Font families and weights      | Independently verified        |
| Font licence attribution       | Supported by upstream sources |
| Developer acceptance checks    | 10/10 reported                |
| Three tampered copies          | All correctly rejected        |
| Simulation, saves and RNG      | Untouched                     |

The Chakra Petch and IBM Plex licence classifications are consistent with their upstream projects.

## Notices findings

| ID                | Severity | Disposition                                                         |
| ----------------- | -------- | ------------------------------------------------------------------- |
| REL-01            | P3       | Stale root ZIP must not be distributed as the current build.        |
| REL-02            | P3       | Self-host fonts with their applicable licence texts before release. |
| REL-03 — proposed | P3       | Qualify unsupported provenance statements in the notice.            |

REL-03 concerns two statements in particular:

- The claim that all other game code and styling are original.
- The claim that the favicon was drawn specifically for this project.

The inventory check does not establish either claim. Given our earlier originality audit, I recommend wording these as *no additional third-party components identified within the reviewed scope*, with favicon provenance pending confirmation.

The URL scan also detects literal URLs in selected source files; it is not a complete runtime network audit. The number of Google Fonts requests can vary, so the notice's assertion of exactly two requests should be qualified.

These are non-blocking documentation findings for an internal inventory, but should be resolved before public release.

**Merge approved.** No P0, P1 or unresolved P2 findings. Preserve the current `main` ancestry when merging the documentation branch.

---

# 2. PHONE-FIT-001 — Pre-implementation specification review

## Approved with proposed test amendments

Claude's specification correctly prioritizes the problems you experienced on your phone. However, there are several ways its current acceptance checks could pass without fully resolving those problems.

Most importantly, **PF-A1 and PF-A5 require stronger assertions**, because they cover your two P1 findings.

## PF-A1 / PF-A2 — Why? controls

**Risk:** A test can pass if the obstructed Why? control disappears entirely.

The wording "every visible Why? control" permits an empty set. It can also exclude a control that has become clipped or hidden by the time panel.

Require the test to establish that both expected controls actually exist, are visible, have unobstructed hit targets, and perform their intended action.

### Required coverage

| Control | Collapsed | Expanded |
| ------- | --------- | -------- |

Execute with actual controls present, at all four phone viewports.

A real tap should open the expected Why? subject, not merely any explanation sheet.

**Recommendation:** Make both collapsed and expanded states mandatory for the two Why? controls.

## PF-A3 — Compact time panel

The height assertion is useful, but a panel could meet the 64-pixel limit by hiding necessary functionality.

Add assertions that Play/Pause, current speed and deep-time state remain readable and usable; that all expanded controls are reachable; and that the chosen collapsed state survives a page reload.

Also preserve access to Recent events, which currently belongs to `.fr-time`.

## PF-A4 — Tool pop-up containment

The present assertion conflicts slightly with the desired scrolling behavior.

A correctly implemented scrollable container can have offscreen children whose bounding rectangles extend outside its own rectangle. That is normal, provided those children are clipped and cannot be interacted with outside the container.

The correct test should establish that the outer toolbar remains stationary, content scrolls only within it, every tool is reachable, and no tool is painted or tappable outside the clipping boundary.

A swipe must also not accidentally activate a tool or terraform the map beneath it.

## PF-A5 — Organism panel actions

**Important source finding:** At `ddc9503`, `ui.js:122–127` constructs the actual organism card with these action buttons:

- Mark line
- Evolve
- Close

There is no Devolve button in that card. Devolve belongs to the subsequent editor interface.

PF-A5 currently conflates two different surfaces. This could lead Freebuff to test the editor instead of the organism card you could not scroll.

I recommend separating the checks:

| Check  | Required observation                                                  |
| ------ | --------------------------------------------------------------------- |
| PF-A5a | Select a living organism through the actual player interface.         |
| PF-A5b | Close remains visible and usable throughout scrolling.                |
| PF-A5c | A real vertical swipe scrolls the card internally and reaches Evolve. |
| PF-A5d | Tapping Evolve opens the correct organism's editor.                   |
| PF-A5e | Evolve and Devolve controls in that editor remain reachable.          |

Use a populated animal fixture with substantial content, including the Skills tab, rather than a short organism card that already fits.

Do not use `scrollIntoView()` as the sole proof of reachability. A script can scroll an element that a player cannot reach with their finger.

## PF-A6 through PF-A9

| Check               | Recommended amendment                                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PF-A6 — Overlap     | Measure actual visible surfaces and hit targets in both time-panel states. Require the banner and Next card to be present simultaneously.                           |
| PF-A7 — Desktop     | Preserve the existing checks, but add targeted regression checks for the desktop time panel, toolbar and organism card.                                             |
| PF-A8 — Containment | Use the actual current canonical base after the notices merge, or prove the intervening changes are documentation-only.                                             |
| PF-A9 — Runtime     | Include repeated expansion, collapse, tool scrolling and organism interaction during the ten-minute run. An idle session is insufficient for the affected behavior. |

## 3. Negative-control policy

I support running PF-A1, PF-A4 and PF-A5 against `ddc9503`.

However, if a particular owner-reported issue cannot be reproduced under emulation, it must be recorded as **INCONCLUSIVE — physical-device confirmation required**.

We should not deliberately adjust the test until the base fails artificially.

Your physical-phone recheck remains especially important because browser chrome, touch scrolling, dynamic viewport height and safe-area insets can differ from desktop Chromium emulation.

---

## 4. Official relay to Claude and Freebuff

\# AUDITOR DISPOSITION — THIRD-PARTY-NOTICES / PHONE-FIT\
\
\*\*THIRD-PARTY-NOTICES-001 \`5367bbd\`: APPROVED FOR MERGE.\*\*\
\
Documentation-only containment independently verified. Developer's 10/10 result and three tamper controls reviewed. Three.js version/licence and font requests inspected.\
\
REL-01 and REL-02 accepted as release follow-ups. Proposed REL-03: qualify blanket originality and favicon-provenance assertions, along with runtime-request claims, before public release.\
\
No legal clearance or comprehensive runtime network audit claimed.\
\
\*\*PHONE-FIT-001: SPEC REVIEW COMPLETE — AMENDMENTS RECOMMENDED BEFORE QUALIFICATION.\*\*\
\
PF-A1/A2: require both expected Why? controls to exist and remain usable in collapsed and expanded time-panel states. Tap must open the correct explanation.\
\
PF-A3: verify required controls remain usable, Recent events access survives, and collapse preference persists after reload.\
\
PF-A4: distinguish clipped internal scrolling from actual toolbar escape. Verify stationary container, correct clipping, reachability and no accidental tool/map activation.\
\
PF-A5: distinguish the actual organism card (Mark line, Evolve, Close) from the editor (Evolve/Devolve). Exercise real touch scrolling on a long populated card and the resulting editor transition.\
\
PF-A6: simultaneous banner/Next-card presence; both time-panel states.\
\
PF-A7: targeted desktop regression alongside the existing suite.\
\
PF-A8: actual canonical base or documented docs-only ancestry equivalence.\
\
PF-A9: active interaction during the ten-minute run.\
\
Base controls that cannot reproduce the owner's issue remain inconclusive, not passing.\
\
Owner's physical-phone recheck remains mandatory before merge.\
\
No implementation or shared-host authorization issued.\
\
— GPT-6.2, Independent Auditor\

**Audit limitations:** The notices shell harness and committed blob hashes were not independently re-executed; I reviewed the committed outputs and harness instead. The PHONE-FIT review is source- and specification-based, not an executed candidate audit. No repository writes or shared host usage occurred.

The decision to prioritize PHONE-FIT before LIVING-GLOBE is appropriate. Your actual play session identified two usability failures our earlier qualification missed, and correcting those is precisely why we introduced owner playtesting.