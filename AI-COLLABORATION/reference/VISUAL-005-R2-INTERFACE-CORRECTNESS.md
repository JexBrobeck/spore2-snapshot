# VISUAL-005 Revision 2 — interface correctness

**Branch:** `visual-005-living-atlas-interface`, Revision 1 `78d8930`, Revision 2 `69dac7e`. Evidence: `AI-COLLABORATION/renders/visual-005/r2/`. Not merged, not accepted.

| Correction | Result |
| --- | --- |
| 1 Time authority | The rail lists every real suspension reason at once — manual pause, close-up, cell stage, battle, or a save hold — plus deep time and the behind-speed line. Clock and scheduler untouched; `__atlasState` exposes the reading. |
| 2 Responsive | The rail wraps instead of ellipsising and the below-380 px hiding rule is gone; phone crumbs scroll as one line so the current scale survives. Checked down to 320 px with a panel open and a tool armed. |
| 3 Keyboard | Travel crumbs are real buttons named "Travel to …", `#crumbs` is navigation, `aria-current` marks the current scale; Enter travelled to the system view with focus retained. Selection-versus-travel kept. |
| 4 Intervention | Armed state is read from every `[data-tool]`, including the designer's "Set it down"; per-tool text distinguishes one-tap from two-stage tools; Escape disarms before closing; the year is unchanged after cancel. |
| 5 Panel | `role=dialog`, `aria-modal=false`, named by its own title, focus in on open and back to the opener on close, switching panels does not steal focus. |
| 6 Demonstration | Start/load, location and time, scale travel, location and organism inspection, intervention cancel, return and save/resume were exercised except save/resume, which was not walked through. |

## Verification

`tests/t_visual005_r2.js` — 19 passed, exit 0. Model suites `t_loadorder`, `t_rendered_frame`, `t_saves_model` each exit 0. `tests/run.js` still exceeds the command limit and is not claimed as a pass. Two defects were found and fixed during verification: a document-wide observer that saturated the page, and an armed notice covering the tile card on a phone.

## Not verified

`tests/v_visual005_r2.js` was written for the page harness but **not executed** — no Playwright here and the browser endpoint refused connections. Only a 320×899 viewport was available for Revision 2, so 1400 and 400 rest on Revision 1's screenshots. No screen reader, no full Tab walk, no performance numbers. Energy spend on cancel is inconclusive under creative mode; the unchanged year is the evidence.
