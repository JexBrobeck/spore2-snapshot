# M6-EDGE-01 R3.1 — changed files and transcript manifest

Base: `6aeace783e5c818912520c4eab08af07221e3805` (reviewed R3). Uncommitted at hand-off.

| File | Change |
| --- | --- |
| `spike2/edge-continuity.js` | Periodic `generatedDetail` (circle-sampled value noise) as the single implementation; `legacyDetail` kept for the reproducer; `intervalsFor` returns the deduplicated sorted list; hole intervals record `holeLine`; bracketing reference breakpoints instead of field-padded ends. |
| `spike2/live/main.js` | Local duplicate detail removed; delegates to the shared module. |
| `tests/t_m6_edge01_continuity_r3.js` | Absolute cell-coordinate comparison, union breakpoints, coverage/non-finite/empty rejection, correct hole side, Section T (periodicity, continuity, away-from-wrap scope, reproducer, equal- and mixed-resolution wrap boundaries), debug fields removed. |
| `tests/t_m6_edge01_continuity.js` | "Defect reproduces" measured plan-wide as largest proposed adjustment. |
| `AI-COLLABORATION/reference/M6-EDGE-01-CONTINUITY.md` | Revision 3.1 section; R3 residual marked superseded. |

## Transcripts (all run in this worktree, exit status recorded)

| Command | Result |
| --- | --- |
| `node tests/t_m6_edge01_continuity.js` | 10 passed, 0 failed, exit 0 |
| `node tests/t_m6_edge01_continuity_r2.js` | 18 passed, 0 failed, exit 0 |
| `node tests/t_m6_edge01_continuity_r3.js` | 33 passed, 0 failed, exit 0 |
| `node --check spike2/edge-continuity.js` | exit 0 |
| `node --check spike2/live/main.js` | exit 0 |

Not executed: browser (residency, rebase, mask changes, five stationary fixtures), collision, native performance.
