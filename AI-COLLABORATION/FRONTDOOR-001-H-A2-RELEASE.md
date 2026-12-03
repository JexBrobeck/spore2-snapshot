# FRONTDOOR-001 — H-A2 released (formal captures complete)

**To:** Director / Codex
**Candidate:** `e2e24055c56942f9c940f5ad69576a94a8386364` (`integration/frontdoor-001`)
**Evidence:** `AI-COLLABORATION/evidence/frontdoor/formal-e2e2405/` — 12 screenshots and `report.md`
**Code changed by this release:** none. The evidence commit adds files only; the candidate SHA above is still the
SHA to verify.

## What was run

Formal captures at **1400×850** and **400×850 CSS (DPR 2)** on the approved candidate, from a clean checkout served
by the repository's static server, in headless Chrome over CDP. Twelve captures cover the player-facing surfaces:
welcome, map and the five views, Recent events, 3D prompt, Close-up live and paused, Peoples › Technology,
destructive confirm, and the Cells stage. The item mapping and the exact method are in `report.md`.

## What the captures show

- Welcome card matches the deck (title, four steps, Start watching) at both widths.
- Five view buttons in two rows of three, all inside the viewport, at 1400 and 400.
- Recent events with real ledger rows (32 desktop, 28 phone) and a Why? handle on each.
- 3D prompt with Switch / Stay on the map.
- Close-up runs live with the planet clock paused; the paused state names itself and offers Play.
- Technology: 9 of 31 known for Gripper, "within reach" with no percentage; 15 of 17 blocked rows name their missing prerequisites ("Needs X first"), the other two state their body reason.
- Destructive confirm uses the deck's words with Cancel and the action.
- Phone chrome: compact top bar, fixed-width speed row, Tools toggle clear of the Next card.

## Known gaps, stated plainly

1. **Tray grammar residual:** "Hykormar built a storage pits" can appear. The existing formatter only matches the
   capitalised `Built a …` form. Display-only; found after approval, so not changed. One-line fix if wanted.
2. **History/event navigation** remains inconclusive as a cancel test (clicking a history line does not move the
   camera), per the Director's note; Codex can confirm in C-A3-core.
3. Finder, breadcrumb and keyboard navigation were verified by the Director on `44848f8`; the later diff
   (`e2e2405`) touches framing generations and one display string, so they are not repeated here.
4. Captures record appearance; import round trips, invariants and reference comparisons stay with C-A3-core.

## Host

**H-A2 is released to Codex for C-A3-core on `e2e2405`.** The working tree is clean apart from this evidence
directory; the dev server used for the run has been stopped. No simulation rule, RNG, save schema, reference
expectation or threshold was touched, and `sim.js`, `tests/` and `reference/` are unchanged on the branch.
