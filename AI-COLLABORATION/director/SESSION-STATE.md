# SESSION STATE — the single live operational authority

**If this file disagrees with any other document, this file wins.** Everything else is a spec, evidence or history. In particular, `AI-COLLABORATION/AUDIT-LEDGER.md` (last updated 2026-11-29) and `branch-table.md` on `main` are **superseded historical records**, kept for provenance. Rewritten in full 2026-12-04 14:45 CST (DIR-D130). Status words: *submitted* / *evidence checkpoint* / *approved* / *merged* / *held* / *research only*.

## Canonical
| Field | Value |
|---|---|
| `main` | **`c901ab8`**: FRONTDOOR, FD-POST-01, notices, GATE-RUNTIME. Each merge is revertible with `git revert -m 1` |
| Holds | DIR-D06 holds. BASELINE-001 **closed** (runtime resolution) |
| Merges | 12-03: 3 · 12-04: 1 (goal ≥ 1 per session) |
| Owner decisions open | Public title only (cell-stage questions were decided under delegation, DIR-D122/D125) |

## Lane A — player-facing (one source-changing candidate at a time)
| # | Candidate | Owner | Base → pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | PHONE-FIT-001 | Freebuff | `61b09cd` → `29c340b` (code `4755c61`) | evidence checkpoint, **not green** | PF-A15f harness discriminator (DIR-D128) plus the PF-A13 crumb fix, then the delta audit |
| 2 | WHY-SUBJECT-001 | Freebuff | `61b09cd` → `68e393d` | returned | Rebase onto `main` after PHONE-FIT merges, narrow round, then delta audit |
| 3 | PHONE-LAYOUT-002 | Freebuff | — | spec (with Amendment A, plus L-09) | Starts after WHY-SUBJECT |
| 4 | LIVING-GLOBE-001 | Freebuff | `ddc9503` → `bbc8a5b` | held (stale base) | **Rebuild on the accepted `main`** after #3; both test registries kept; LG-Q1…Q6 on the exact tree |
| 5 | CELL-STAGE-001 | Freebuff | — | spec (Amendment A) | After #4 |

## Lane B — authoritative model and measurement
| # | Candidate | Owner | Pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | SAVE-SAFETY-001 (Codex HA-01, P1) | Codex | — | spec in DIR-D129 | **Top of lane B**: import must not replace the world when its backup fails, plus the race fixes |
| 2 | SIM-FIX-001A | Codex (rebase) | `b6d1da2` (code `234fe62`) | submitted; **SF-A15 PASS** on qualified Linux (DIR-D131) | GPT-6.2 Standard audit |
| 3 | WATCH-PURITY-001 (+F-08/F-08a) | Codex | `b55c06d` (on #2) | submitted (evidence) | GPT-6.2 Standard audit after #2 is accepted |
| 4 | SETTLE units decision | GPT-6.2 (research), Director (decision) | recon `ecc9795` | research | SETTLE-UNITS-001 (DIR-D129); no SETTLE implementation until units are decided |
| 5 | EXEC-PARITY-001 | GPT-6.2 spec, Codex later | — | adopted (DIR-D129) | Host-free spec first; CAL results are labelled *core-model only* until bridged |
| 6 | CAL-PILOT-001 | Codex | infra `26aa0c2` | research only | Fix HA3-04a–d before readiness; after #2–#5 |

## Auditor queue (GPT-6.2)
1. PHONE-FIT delta (when resubmitted). 2. SIM-FIX-001A (after the Director's SF-A15). 3. WATCH-PURITY Standard. 4. WHY-SUBJECT delta. Host-free in between: SETTLE-UNITS-001, the EXEC-PARITY-001 spec, the knockout four-way classification (HA3-05).

## Diagnostics and research (not candidates)
Windows/Linux divergence trace `75e9b8c` (the Director runs the Linux side); remaining C-A2 suites `b68e8ec` (497/16, all 16 in knockouts, which predate FRONTDOOR); the Owner brainstorm parking lot.
