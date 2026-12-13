# CLAUDE-R316: the three UX01 probes press Start on the production page

Branch `next/build-2`, from `f4f7ca6a5767ad9d1ead4d5deef3e0cff4d2f091`. Probe files only; no product file changes.

ABACUS-R64 ran the three probes with `Q` empty and got 4, 2 and 1 failures, because `Q` empty loads the production page and the start screen covers the map, and none of the probes pressed Start. At the runner default (`?nostart`) they passed.

Each of the three probes now has a `startWorld` step: it presses Start only when the start screen is shown, then waits for the world and dismisses the welcome card. Each header states both queries it was written for. The step runs before the first wait for the world in all three.

Counts, Windows, Node v26.15.0, Playwright 1.63.0, one run each, no rerun of a pass:

| Probe | viewport | Q empty | Q unset |
|---|---|---|---|
| v_ux01_f3_viewfill | 430x932 | 19 passed, 0 failed | 19 passed, 0 failed |
| v_ux01_f5_short_stage | 932x430 | 15 passed, 0 failed | 15 passed, 0 failed |
| v_ux01_short_stage_integration | 932x430 | 13 passed, 0 failed | 13 passed, 0 failed |

The failing run ABACUS-R64 reported at this SHA is the control: the same probe files without this step fail with `Q` empty at the same page.

The fourth UX01 probe, `v_ux01_f6_f7`, already handled the start screen and now states both queries in its header: 8 passed, 0 failed at 430x932 with `Q` empty and with `Q` unset. All four UX01 probes now run under one query.
