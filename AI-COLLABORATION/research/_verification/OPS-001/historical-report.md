# Project evidence register — JexBrobeck/spore2-snapshot
Observed: 2026-12-02T18:44:45.357974+00:00

Offline register evaluation; evidence origin and human decisions are not authenticated by this tool. No automatic approval.

## Gates
| Gate | Revision | State | Blockers |
|---|---|---|---|
| terrain-scoped — Scoped continuity qualification | d08d5b1df267 | approved | none |
| atlas-technical — Technical interface gate | 810af9c3d999 | approved | none |
| anchor-qualification — Stable representation | c3dabc9172a9 | blocked | source-review: fail; live-identity: missing; R4-open |
| flora-qualification — Live flora qualification | 967de4fa03f3 | blocked | tile-budget: missing; scene-accounting: missing; FL-03; flora-live-coverage; anchor-qualification |
| perf-resolution — PERF-003 resolution | 9a2bdc8eb153 | blocked | functional: missing; cold-descent: missing; perf-cold |

## Candidate revisions
| Candidate | Revision | Branch head differs |
|---|---|---|
| terrain | d08d5b1df2672049b90375ad86343599c57ffa41 | no |
| atlas | 810af9c3d999968911fcbd886d040f8771bbeb72 | no |
| anchor | c3dabc9172a9cb0662c2fded9e6e669fe8f93c98 | no |
| flora | 967de4fa03f3b166de30d1189f30ddeaa4f5056c | no |
| perf | 9a2bdc8eb153923cdee5e6c81774c8058256353f | yes (not a reachability claim) |

## Evidence
| ID | Kind | Revision | Status | Level | Scope |
|---|---|---|---|---|---|
| terrain-retest | qualified-terrain | d08d5b1df267 | pass | independently-executed | Earlier reviewed continuity scope; historic control 5/6, separate local/domain controls; not formal M6 acceptance. |
| atlas-retest | technical-ui | 810af9c3d999 | pass | independently-executed | 14 technical gate assertions, not player enjoyment. |
| anchor-review | source-review | c3dabc9172a9 | fail | source-reviewed | Earlier source audit: eligibility, destination classification, candidate work, identity accounting. |
| flora-probe-history | historical-module-probes | fd3deb75bab3 | fail (stale) | independently-executed | Part 2 historical independent probes; not a current revision rerun. |
| flora-new-budget | tile-budget | 967de4fa03f3 | pass | reported | Developer reports forest cap 12000, 2000 and zero controls; not independently reviewed in this pre-audit snapshot. |
| perf-new-focus | functional | 9a2bdc8eb153 | pass | reported | Codex reports 22 focused checks; source review pending in this snapshot. |
| perf-new-cold | cold-descent | 9a2bdc8eb153 | fail | reported | Reported parallel readiness median 266.9 ms, worst 283.6 ms, above 100 ms. |

## Findings
| ID | Severity | State | Summary |
|---|---|---|---|
| R4-open | high | open | Independent source findings remain open. |
| FL-03 | high | open | Per-tree emitted budget remains unenforced per developer report. |
| flora-live-coverage | high | open | Mixed/zero cover, saturation, traversal and actual scene accounting missing. |
| perf-cold | high | open | Cold descent remains above criterion per reported evidence. |

