# SESSION STATE — the single live operational authority

**If this file disagrees with any other document, this file wins.** Everything else is a spec, evidence or history. In particular, `AI-COLLABORATION/AUDIT-LEDGER.md` (last updated 2026-11-29) and `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md` (pinned `main@5011a3cd`; earlier misnamed here as "`branch-table.md` on main", corrected DIR-D180) are **superseded historical records**, kept for provenance. Rewritten 2026-12-04 14:45 CST (DIR-D130); updated 15:30 (DIR-D135). Status words: *submitted* / *evidence checkpoint* / *approved* / *merged* / *held* / *research only*.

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
| 1 | PHONE-FIT-001 r2 / WHY-SUBJECT r3 | — | merged `051d63b` / `bad45ff` | **merged** | Deployed-origin run and native iPhone check (M1 rows 12–13) |
| 2 | LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 candidate A, frozen) | Freebuff | `bad45ff` | **harness r3 in progress** (LS-H01–H10, focused) | Audit harness r3 → build the shell; pinch-zoom is a hard Owner requirement |
| 3 | SPEC-EXPERIMENT-001 (candidate B: Experiments replace tools) | Director | draft + Amendment A + **A-10 appendix** (DIR-D180) | **complete, awaiting freeze** | GPT-6.2 freeze review; **built first after the M1 pin** (DIR-D183) |
| 3a | DANGER-GUARD-001 (EX-G01, P1) | Director | `bad45ff` → `f51906c` | **submitted** (DIR-D182) | GPT-6.2 audit → merge → full tier |
| 4 | LIVING-GLOBE-001 | Freebuff | `ddc9503` → `bbc8a5b` | held (stale base) | Rebuild on accepted `main` after #2–#3 |
| 5 | CELL-STAGE-001 | Freebuff | — | spec (Amendment A) | After #4 |

## Lane B — authoritative model and measurement
| # | Candidate | Owner | Pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | SAVE-SAFETY / SIM-FIX-001A / WATCH-PURITY F01–F04a | — | merged | **merged** | — |
| 2 | WATCH-PURITY-QUAL-001 (M1 row 5) | Codex | `bad45ff` → `444937a` (pushed) | **submitted** (DIR-D183) | GPT audit; re-run on the final M1 pin |
| 3 | SETTLE-001 | Codex + Director (Linux side) | SPEC-SETTLE-001 frozen; A–C approved | **stage D `99629db`: Linux qualified** (DIR-D181) | GPT-6.2 audit (Windows = Linux, 75/75 hashes, DIR-D183); production activation is a separate decision |
| 4 | EXEC-PARITY-001 | Codex | design approved (DIR-D178) | **stage A `d95da7f`: Linux qualified, hashes = Windows** (DIR-D181) | GPT-6.2 audit, then stage B |
| 5 | CAL-PILOT-001 | Codex | infra `26aa0c2` | research only | Fix HA3-04a–d before readiness |

## Lane C — evidence and documentation (AbacusAI Bot, DIR-D178)
| # | Item | Status | Next |
|---|---|---|---|
| 1 | Legacy action inventory | **delivered** v2.1 `58bdd76` (v1 `87718b4` kept), attached (DIR-D180/D181) | Runtime crawl belongs to E-10 in the build |
| 2 | HA3-01 `sp.pop` addition | in progress | Push on an `abacus/` branch |
| 3 | Superseded-by headers (AUDIT-LEDGER, BRANCH-MAP-001 README, and the others assigned) | in progress | Draft on an `abacus/` branch; Director commits to the records |

## Session plan
`SESSION-PLAN-2026-12-05.md` (DIR-D183): M1 critical path and per-member assignments.

## Auditor queue (GPT-6.2), in M1 priority order
DANGER-GUARD-001 `f51906c` → WATCH-PURITY-QUAL `444937a` → LAYOUT-SHELL harness r3 (when pushed) → SPEC-EXPERIMENT-001 freeze → EXEC-PARITY A `d95da7f` → SETTLE D `99629db`.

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
| 8 | Phone layout = **LAYOUT-SHELL-001 only** (DIR-D183 H-1; EXPERIMENT build moves after the M1 pin) | **harness r3 pending** | r3 → audit → shell build → audit → merge |
| 9 | Corrupt-save rejection; old save → new build | **done (existing)** | `t_saves_model`, `v_saves` (v89 upgrade, refusals) |
| 10 | Save round trips: old → new → old; optional fields | **done for M1 (Director, audited, strengthened)** | Live chains in real pages (old build applies and saves → `602af10` opens, applies, resaves → old build opens): identical complete identity, settings, year and step for `61b09cd` and `3e7be7b` (`evidence/save-roundtrip-001/chain-r2/`, DIR-D153). Generic optional-field tolerance accepted. **Not established: live retention of a game-level `stage`** (`powers.js` snapshot/restore drops unknown top-level fields), a CELL-STAGE requirement (SR-F02) |
| 11 | Save → leave → return continuation | **done on `602af10`; re-run on the final M1 pin** | `v_continue` (complete identity, reload and new-page leaves, first-tap non-replacement, exact 192-step future; planted-town negative control fails) 17/17 at both widths; **registered and merged (`99bb51c`)**. Native Safari return is part of row 13 |
| 12 | Zero open P1s on the deployed Pages origin (HTTPS, real Safari, remote fonts, caching) | **1 open P1 (EX-G01 → DANGER-GUARD-001); `v_ledger`/`v_frame3` page failures to triage (H-2)** | Freebuff's `ORIGIN=` runner plus the Owner's iPhone |
| 13 | UX-01: the Owner's 10-minute iPhone session (video) | **at the end** | — |
| 14 | UX-02: one uncoached first-time tester | **at the end** | kit adopted (DIR-D137) |
| 15 | Frozen M1 pin plus integration packet and listed limitations | **at the end** | — |

## Milestones
`TRAJECTORY-001.md` (frozen, DIR-D134). Current: **M1 Trustworthy planet**.

## Diagnostics and research (not candidates)
Windows/Linux divergence: **closed** (one 2-ULP wage at step 7136, DIR-D137); qualified Linux runtime Node 24.23.0 reinstalled at `/opt/node24230` (Owner-approved, DIR-D142); remaining C-A2 suites `b68e8ec` (497/16, all 16 in knockouts, which predate FRONTDOOR); the Owner brainstorm parking lot.
