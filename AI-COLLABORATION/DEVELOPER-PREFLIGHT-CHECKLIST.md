# Developer Preflight Checklist

**Status:** adopted as **DIR-D94**; the required submission format from **FD-POST-01** onward.
**Author:** Freebuff. **Applies to:** every candidate handed to independent audit.

**Purpose:** every candidate submission carries this completed section, so an auditor verifies claims instead of
discovering them. One page. If a line cannot be filled, the candidate is not ready.

| # | Field | What "complete" looks like |
|---|---|---|
| 1 | **Identity** | Base SHA, candidate SHA, branch, clean working tree, and the exact command that serves/opens the build. |
| 2 | **Change manifest** | Every changed file with added/removed lines, tagged code / test / doc / evidence. A one-line reason per file. |
| 3 | **Protected files** | Explicit comparison against the protected set (`sim.js`, `culture.js`, RNG use, save schema, `tests/`, `reference/`, thresholds). "Unchanged" is a claim: show the diff or the empty result. |
| 4 | **Acceptance checks executed** | Each acceptance criterion from the assignment, the command or action used, and its literal result. "Passed" without the command is not a check. |
| 5 | **Negative controls** | At least one case the fix must *not* change: "Built a harbour" preserved; a seam-interior landmass still chosen; a real row still opens its story; a lowercase/uppercase pair. |
| 6 | **Targeted regression** | The subsystems the diff touches, plus one existing check that covers the nearest neighbour. Not the whole suite. |
| 7 | **Evidence** | Files saved, named, and located; viewport and DPR stated; what each one is meant to prove. |
| 8 | **Not checked** | An explicit list. A blank here is a red flag, not a pass. |
| 9 | **Known limitations** | Environment gaps (DPR, hardware, locale), paths not exercised, assumptions made without evidence. |
| 10 | **Findings** | Anything found during preflight, with severity P0–P3 or "evidence gap", and its disposition. A P0/P1 stops submission. |
| 11 | **Audit request** | The exact question for the auditor, the diff range to read, the claims to verify, and what is explicitly out of scope. |

## Rules that make the list work

- **Run it, don't write it.** Prefer a script whose output *is* field 4. A candidate's acceptance list should execute
  in one command and print PASS/FAIL per line.
- **Two viewports for any UI claim**, and say which DPR you actually observed.
- **P3 after approval is recorded, not fixed.** Moving an approved SHA costs a re-audit; log it, get disposition,
  fix in the next candidate (FD-POST-01 is the model).
- **Evidence gaps are not failures and not passes.** Name the claim they leave unsupported.
- **Freeze on submission.** Once preflight is filed, only P0/P1 fixes enter the candidate; anything else becomes a
  follow-up.

## Suggested reusable shape

```
preflight/
  <candidate-sha>/
    preflight.md      this checklist, completed
    checks.log        output of the single acceptance command
    manifest.txt      git diff --stat plus per-file reason
    evidence/         screenshots and measurements, named by item
```

## Two checks that would have caught this cycle's late findings

- **Formatter table test:** a list of `input → expected` strings for every display rule (capital and lowercase
  forms, "harbour" exemption, town prefix, duplicated place names). Runs in milliseconds; catches wording slips
  without a browser.
- **Layout assertion:** for any control claimed "on screen", assert every child's rect is inside the container and
  the viewport at both widths, not just the container's rect. That was the Cells-button miss.
