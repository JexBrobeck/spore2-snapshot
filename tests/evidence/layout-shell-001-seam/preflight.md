# LAYOUT-SHELL-001 seam — F01 negative control (never-settling camera)

Evidence tool for AUD-D220-F01 (`018bb28`). It answers one question: if the map camera never reports that it has
arrived, can `tests/s1_seam.js` still report a pass?

It cannot. Both sizes fail S1-03 and S1-04 at their setup and the runner exits 1; the same control against the pre-fix
suite passes 25/25, which is the behaviour the fix removed.

## How the control works

`never-settles.cjs` is a page-runner module, not a second suite. The camera's completion signal is `const camMoving` in
`render.js`; the control serves `render.js` back through a Playwright route with that one line replaced by
`const camMoving = () => true;`, reloads, and then runs the real `tests/s1_seam.js` against that page. No file on disk,
no worktree file and no shipped file is modified — only this page load sees the patched signal.

Before it runs anything it proves the signal is in effect: the camera is at rest (`z === tz`, `cx === tcx`, `cy === tcy`)
and `camMoving()` still answers `true`. If that check fails it throws, so a control that quietly did nothing cannot
pass for evidence.

## Commands and results (Git Bash, from the repo root)

| Run | Command | Result |
|---|---|---|
| Forced signal, 430×932 | `W=430 H=932 "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs` | 23 passed, **2 failed** (S1-03, S1-04 setup), exit 1 — `never-settles-430.log` |
| Forced signal, 1400×850 | `W=1400 H=850 "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs` | 23 passed, **2 failed** (S1-03, S1-04 setup), exit 1 — `never-settles-1400.log` |
| Same control, pre-F01 suite | `git show 4ca9c8b:tests/s1_seam.js > /tmp/s1_pre_f01.js`, then `W=430 H=932 SUITE=/tmp/s1_pre_f01.js "$FREEBUFF_BUN" tests/serve.js tests/evidence/layout-shell-001-seam/never-settles.cjs` | **25 passed, 0 failed**, exit 0 — S1-03/04 PASS under the never-settling signal — `pre-fix-430.log` |

The failure text is the same at both sizes: `setup: the camera had still not settled after 4000 ms, so no cell was read
from an arrived camera`, preceded by `S1 note: the camera was still moving after 4000 ms; …`. The control's own summary
line reads `the suite cannot report a pass` when it fails, and `THE SUITE PASSED, the settle wait is not enforced` when it
passes — so the pre-fix run states its own defect rather than being read as a green.

## Notes

- Green baselines for the same suite: 25/25, exit 0 at both sizes with no `S1 note:` line (reported with `018bb28`).
- `SUITE` exists only to point the control at another copy of the suite; it defaults to the worktree's `tests/s1_seam.js`.
  `ROOT` defaults to three levels above this file.
- This folder is evidence, not a tier member: the control fails by design against the shipped suite, so it is not
  registered in `tests/run.js` and must not be added to a gate.
