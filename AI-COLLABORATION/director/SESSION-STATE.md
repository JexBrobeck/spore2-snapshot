# SESSION STATE — the single live operational authority

**If this file disagrees with any other document, this file wins.** Everything else is a spec, evidence or history. In particular, `AI-COLLABORATION/AUDIT-LEDGER.md` (last updated 2026-11-29) and `branch-table.md` on `main` are **superseded historical records**, kept for provenance. Rewritten 2026-12-04 14:45 CST (DIR-D130); updated 15:30 (DIR-D135). Status words: *submitted* / *evidence checkpoint* / *approved* / *merged* / *held* / *research only*.

## Canonical
| Field | Value |
|---|---|
| `main` | **`602af10`** (POST-MERGE-TESTFIX-001, DIR-D146; WP-F04/F04a DIR-D144) on top of `dda1d64`: FRONTDOOR, FD-POST-01, notices, GATE-RUNTIME, SIM-FIX-001A, SAVE-SAFETY, WATCH-PURITY (WP-F01–F03), GATE-RECORD (DIR-D142). Each merge is revertible with `git revert -m 1` |
| Holds | DIR-D06 holds. BASELINE-001 **closed** (runtime resolution) |
| Merges | 12-03: 3 · 12-04: 2 (goal ≥ 1 per session) |
| Owner decisions open | Public title only (cell-stage questions were decided under delegation, DIR-D122/D125) |

## Lane A — player-facing (one source-changing candidate at a time)
| # | Candidate | Owner | Base → pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | PHONE-FIT-001 | Freebuff | `61b09cd` → `29c340b` (code `4755c61`) | evidence checkpoint, **not green** | PF-A15f harness discriminator (DIR-D128) plus the PF-A13 crumb fix, then the delta audit |
| 2 | WHY-SUBJECT-001 | Freebuff | `68e393d` → r2 (stacked on PHONE-FIT r2) | **narrow round in progress** (WS-F01–F03, DIR-D149) | Audit after PHONE-FIT merges; rebase onto that main first |
| 3 | PHONE-LAYOUT-002 | Freebuff | — | spec (with Amendment A, plus L-09) | Starts after WHY-SUBJECT |
| 4 | LIVING-GLOBE-001 | Freebuff | `ddc9503` → `bbc8a5b` | held (stale base) | **Rebuild on the accepted `main`** after #3; both test registries kept; LG-Q1…Q6 on the exact tree |
| 5 | CELL-STAGE-001 | Freebuff | — | spec (Amendment A) | After #4 |

## Lane B — authoritative model and measurement
| # | Candidate | Owner | Pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | SAVE-SAFETY-001 (Codex HA-01, P1) | — | merged `dda1d64` | **merged** | Native iPhone latency, large worlds, cross-tab: Codex measurements |
| 2 | SIM-FIX-001A | — | merged `3e7be7b` | **merged** | — |
| 3 | WATCH-PURITY-001 (+F-08/F-08a) | — | merged `dda1d64` + `3a27c8e` | **WP-F01–F04a merged** | Identified paths closed; broader M1 observation-purity qualification separate |
| 4 | SETTLE-001 | Director (design) | SU `23f9da4` accepted; design draft 1 `c5331f0` | **design returned** (DIR-D142) | Draft 2 (initial P, guests, sequencing, mutation inventory), then SPEC-SETTLE-001 |
| 5 | EXEC-PARITY-001 | Codex (after WATCH-PURITY) | spec adopted | — | Characterization A–G; CAL labelled core-model only until bridged |
| 6 | CAL-PILOT-001 | Codex | infra `26aa0c2` | research only | Fix HA3-04a–d before readiness; after #2–#5 |

## Auditor queue (GPT-6.2)
Deltas as they arrive: **PHONE-FIT r2 `6ac13a1`** (rebased onto `602af10`), SETTLE design draft 2, WHY-SUBJECT.

## Milestones
`TRAJECTORY-001.md` (frozen, DIR-D134). Current: **M1 Trustworthy planet**.

## Diagnostics and research (not candidates)
Windows/Linux divergence: **closed** (one 2-ULP wage at step 7136, DIR-D137); qualified Linux runtime Node 24.23.0 reinstalled at `/opt/node24230` (Owner-approved, DIR-D142); remaining C-A2 suites `b68e8ec` (497/16, all 16 in knockouts, which predate FRONTDOOR); the Owner brainstorm parking lot.
