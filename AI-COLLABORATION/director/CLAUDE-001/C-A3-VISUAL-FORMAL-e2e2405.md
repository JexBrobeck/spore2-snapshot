# C-A3-visual — formal pass on `e2e2405` (Director)

**Candidate:** `e2e24055c56942f9c940f5ad69576a94a8386364` (unchanged by Freebuff's evidence commit `10b3ed6`, which adds files under `AI-COLLABORATION/` only — verified by `git diff --name-only`).
**Date:** 2026-12-03 ~12:35 CST. **Method:** headless Chrome 158 via Playwright, clean worktree served by `python3 -m http.server` on loopback; pointer input and screenshots only (no console, no `window.__*`, no Lab).

## Result

| Part | Result |
|---|---|
| `run_visual.py` 30 checks, 1400×850 and 400×850 DPR 2 + wartorn fixture | **30/30, 0 FAIL**, 2 MANUAL (below) |
| MANUAL item 19 — temperature unit by locale | **PASS.** en-US shows °F (e.g. "41.5 °F", "72 °F"); en-GB shows °C ("3.0 °C", "14 °C"), read from tile inspection after Start. Script `manual_temperature.py`. |
| MANUAL 1a-2 — "Built a harbour" preserved | **PASS** (fixture check passed; Freebuff's formal tray capture independently shows "built a harbour" untouched). |
| Navigation cases (DIR-D80) | Finder, breadcrumb, keyboard PASS on this SHA; history/event INCONCLUSIVE → C-A3-core targeted check. |

## Freebuff's residual — disposition

"Hykormar built a storage pits" in the tray. The article/plural mismatch originates in the simulation's log wording (`sim.js` strings are protected; DIR copy-deck note) and the formatter only rewrites the capitalised form. It is **display-only and not a regression introduced by FRONTDOOR**. **Not a merge blocker.** Recorded as **FD-POST-01** (formatter handles lowercase "built a <plural>"), first item after merge, so the approved SHA does not move.

## Limits

Swiftshader rendering only; no physical phone. Fixtures for the visual checks loaded via paste import; Freebuff loaded via `Saves.open/apply` for captures (disclosed in its report). Evidence: `evidence/c-a3-visual-formal-e2e2405/`.

## Correction (2026-12-03 12:30 CST, after G-A2e)

- **Count wording corrected:** the automated run is **28 PASS, 2 MANUAL, 0 FAIL** (`report.json`). Both MANUAL items were then resolved PASS by separate manual evidence. "30/30" above means 28 automated + 2 manual, not 30 automated passes.
- **Recent-events numbers:** at `e2e2405` `frontdoor.js` the button label is `'Recent events (' + ledger().length + ')'` (ledger **total**), while the panel renders `all.slice(-20)`, so **at most 20 rows**. Freebuff's "32 desktop / 28 phone" are ledger totals shown in the label, not rendered rows. No defect.
- **Navigation provenance:** finder/breadcrumb/keyboard were run on `e2e2405` (`C-A3-VISUAL-NAV-e2e2405.md`); this supersedes the `44848f8` reference in Freebuff's release note.
