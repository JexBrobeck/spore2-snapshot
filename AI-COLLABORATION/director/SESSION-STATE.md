# SESSION STATE — the single live operational authority

**If this file disagrees with any other document, this file wins.** Everything else is a spec, evidence or history. In particular, `AI-COLLABORATION/AUDIT-LEDGER.md` (last updated 2026-11-29) and `branch-table.md` on `main` are **superseded historical records**, kept for provenance. Rewritten 2026-12-04 14:45 CST (DIR-D130); updated 15:30 (DIR-D135). Status words: *submitted* / *evidence checkpoint* / *approved* / *merged* / *held* / *research only*.

## Canonical
| Field | Value |
|---|---|
| `main` | **`bad45ff`** (WHY-SUBJECT r3, DIR-D174) on top of **`051d63b`** (PHONE-FIT r2 + RECOVERY-TESTFIX-002, DIR-D161; CONTINUE-001 DIR-D155; TESTFIX DIR-D146; WP-F04/F04a DIR-D144) on top of `dda1d64`: FRONTDOOR, FD-POST-01, notices, GATE-RUNTIME, SIM-FIX-001A, SAVE-SAFETY, WATCH-PURITY (WP-F01–F03), GATE-RECORD (DIR-D142). Each merge is revertible with `git revert -m 1` |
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
Deltas as they arrive: **LAYOUT-SHELL-001 harness r2**, **SETTLE supplemental `ce61a55`**, EXEC-PARITY plan `1a973c5`, SETTLE design draft 2, WHY-SUBJECT.

## M1 exit checklist (TRAJECTORY-001 + frozen amendments; DIR-D150)
| # | Exit condition | State | Evidence or next step |
|---|---|---|---|
| 1 | SIM-FIX-001A | **done** | merged `3e7be7b` |
| 2 | SAVE-SAFETY (backup failure, interrupted import, readback rejection) | **done** | merged `dda1d64`; SS-F01–F03 controls; TESTFIX `602af10` |
| 3 | SAVE-SAFETY concurrent saves | **measured** | Codex `4d414cf`: two tabs, B's manual slot survives, the single shared autosave is last-writer-wins (UX note, not a loss of a manual save) |
| 4 | GATE-RECORD-001 | **done** | merged `dda1d64` |
| 5 | Watching never changes the world (passive vs Roamer) | **identified paths closed** | WP-F01–F04a merged `3a27c8e`. Still needed: one consolidated qualification run on the final M1 pin (whole-world fingerprint and RNG unchanged across a long passive watch; Roamer still effective) |
| 6 | PHONE-FIT | **merged `051d63b`** | DIR-D161; deployed-origin run and native iPhone check are next (rows 12–13) |
| 7 | WHY-SUBJECT (Why? never contradicts itself) | **merged `bad45ff`** | r3 `2977525`, GPT-approved; carried limitations WS-05 and the WS-F03 overlay reset (DIR-D174) |
| 8 | PHONE-LAYOUT-002 (incl. L-09) | **not started** | harness draft first, then the build, after WHY-SUBJECT |
| 9 | Corrupt-save rejection; old save → new build | **done (existing)** | `t_saves_model`, `v_saves` (v89 upgrade, refusals) |
| 10 | Save round trips: old → new → old; optional fields | **done for M1 (Director, audited, strengthened)** | Live chains in real pages (old build applies and saves → `602af10` opens, applies, resaves → old build opens): identical complete identity, settings, year and step for `61b09cd` and `3e7be7b` (`evidence/save-roundtrip-001/chain-r2/`, DIR-D153). Generic optional-field tolerance accepted. **Not established: live retention of a game-level `stage`** (`powers.js` snapshot/restore drops unknown top-level fields), a CELL-STAGE requirement (SR-F02) |
| 11 | Save → leave → return continuation | **done on `602af10`; re-run on the final M1 pin** | `v_continue` (complete identity, reload and new-page leaves, first-tap non-replacement, exact 192-step future; planted-town negative control fails) 17/17 at both widths; **registered and merged (`99bb51c`)**. Native Safari return is part of row 13 |
| 12 | Zero open P1s on the deployed Pages origin (HTTPS, real Safari, remote fonts, caching) | **after merges** | Freebuff's `ORIGIN=` runner plus the Owner's iPhone |
| 13 | UX-01: the Owner's 10-minute iPhone session (video) | **at the end** | — |
| 14 | UX-02: one uncoached first-time tester | **at the end** | kit adopted (DIR-D137) |
| 15 | Frozen M1 pin plus integration packet and listed limitations | **at the end** | — |

## Milestones
`TRAJECTORY-001.md` (frozen, DIR-D134). Current: **M1 Trustworthy planet**.

## Diagnostics and research (not candidates)
Windows/Linux divergence: **closed** (one 2-ULP wage at step 7136, DIR-D137); qualified Linux runtime Node 24.23.0 reinstalled at `/opt/node24230` (Owner-approved, DIR-D142); remaining C-A2 suites `b68e8ec` (497/16, all 16 in knockouts, which predate FRONTDOOR); the Owner brainstorm parking lot.
