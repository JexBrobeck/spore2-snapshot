# SESSION STATE — the single live operational authority

**If this file disagrees with any other document, this file wins.** Everything else is a spec, evidence or history. In particular, `AI-COLLABORATION/AUDIT-LEDGER.md` (last updated 2026-11-29) and `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md` (pinned `main@5011a3cd`; earlier misnamed here as "`branch-table.md` on main", corrected DIR-D180) are **superseded historical records**, kept for provenance. Rewritten 2026-12-04 14:45 CST (DIR-D130); updated 15:30 (DIR-D135). Status words: *submitted* / *evidence checkpoint* / *approved* / *merged* / *held* / *research only*.

## Canonical
| Field | Value |
|---|---|
| `main` | **`7f959b3`** (REF-VID-002 source note, DIR-D197) on **`f3bdbc1`** (REF-VID-002 r2 `b00f14a`, documentation only, DIR-D195) on top of **`ad2db99`** (BATTLE-WATCH-PURITY-001 / AB-18, DIR-D191) on top of `2fa2022` (DANGER-GUARD-001 / EX-G01, DIR-D185) on top of `bad45ff`. Code and tests identical to `ad2db99` (no test run needed for `f3bdbc1`). Full page tier on `2fa2022`: 44/51, the seven non-passing suites identical on `bad45ff` (stale tests, triage `808bbe4`); dry run `ad2db99`+triage: **53/53** |
| Holds | DIR-D06 holds. BASELINE-001 **closed** (runtime resolution) |
| Merges | 12-03: 3 · 12-04: 2 · 12-05: 3 (goal ≥ 1 per session) |
| Owner decisions open | Public title only (cell-stage questions were decided under delegation, DIR-D122/D125) |

## Lane A — player-facing (one source-changing candidate at a time)
| # | Candidate | Owner | Base → pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | PHONE-FIT-001 r2 / WHY-SUBJECT r3 | — | merged `051d63b` / `bad45ff` | **merged** | Deployed-origin run and native iPhone check (M1 rows 12–13) |
| 2 | LAYOUT-SHELL-001 (SPEC-PHONE-LAYOUT-003 candidate A, frozen) | Freebuff | harness r4 **`5ad72f7`** (the cleared blob; the r4 branch head `6c556d2` also carries triage commits, superseded by `89bb7a6`) → build from main | **released; build not started** (Freebuff, 14:2x: declined to half-build) | Build in Freebuff's order (DIR-D201): seam + pointer-counted finger state + 400 ms event-time double-tap → top line, dock, trays → S-01…S-11 at 430×932 and the matrix → S-09 over all eight controls → requalify `ALLOW_MODE=prod`. The read-only seam is in production scope |
| 3 | SPEC-EXPERIMENT-001 (candidate B) | Director | spec (director `e0b58d2`) + appendix **`abacus/inventory-v4@7d47073`** | **FROZEN** (DIR-D199, re-pinned DIR-D201: counts, annotations and digest only; all 73 rows unchanged) | Implementation in **M4** (DIR-D193) |
| 3a | DANGER-GUARD-001 / BATTLE-WATCH-PURITY-001 | Director | `f51906c` / `a13933d` | **merged** `2fa2022` / `ad2db99` | — (BW-N01…N03 carried into the final M1 run) |
| 3b | TRIAGE campaign-phone-001 (seven stale page tests) | Freebuff | `2fa2022` → **`89bb7a6`** | **CT-F01…F04 corrected** (Freebuff `6c556d2`, cherry-picked by the Director onto `808bbe4`; tests and triage notes only). Director check on `89bb7a6`: v_ledger 9/9, v_editor 12/12, v_stepclock 10/10, v_ground 7/7 at 400×850 and 1400×850 | GPT audit → merge → full tiers at both widths |
| 4 | LIVING-GLOBE-001 | Freebuff | `ddc9503` → `bbc8a5b` | held (stale base) | **Moved to M4** (DIR-D193) |
| 5 | CELL-STAGE-001 | Freebuff | — | spec (Amendment A) | After #4 |

## Lane B — authoritative model and measurement
| # | Candidate | Owner | Pin | Status | Next required step |
|---|---|---|---|---|---|
| 1 | SAVE-SAFETY / SIM-FIX-001A / WATCH-PURITY F01–F04a | — | merged | **merged** | — |
| 2 | WATCH-PURITY-QUAL-001 (M1 row 5) | Codex | `bad45ff` → `e659684` | **evidence accepted** (WPQ-N01, N03 closed) | Consolidated run on the final M1 pin: purity suites + long-watch + `v_battle_watch` (WPQ-N02, BW-N01) |
| 3 | SETTLE-001 | Codex + Director (Linux side) | SPEC-SETTLE-001 frozen; A–C approved | **stage D approved with notes** (DIR-D184; Windows = Linux 75/75) | Codex: SD-N06 uninstrumented enabled arm, SD-N01 settled-outlier decomposition; production **held**, parameters frozen |
| 4 | EXEC-PARITY-001 | Codex | stage B harness `9eeaec8` | **stage B design approved**, tests-only harness pushed | Played-world matrix and held-save/pending-reload cases (EP-B-N01…N05). Scope after M1: only the contracts the M3 slice needs (DIR-D193) |
| 5 | CAL-PILOT-001 | Codex | infra `26aa0c2` | research only | Fix HA3-04a–d before readiness |

## Lane C — evidence and documentation (AbacusAI Bot, DIR-D178)
| # | Item | Status | Next |
|---|---|---|---|
| 1 | Legacy action inventory | appendix `abacus/inventory-v4@7d47073` (freeze pin, DIR-D201) | **frozen**; INV-N06…N08 done (migrate 16; non-effect recount) | — |
| 2 | HA3-01 `sp.pop` addition | **pushed** `5cbac1e` | Director review |
| 3 | Superseded-by headers | **pushed** `5cbac1e` | Director applies to the records |
| 4 | Session duties (DIR-D183 §4): state check first every cycle; M1 limitations list; UX-02 kit (skeletons marked AB-16 until the pin) | ongoing | `c1bfb57` hyper-audit not pushed (auth failure): retry |

## Session plan
`SESSION-PLAN-2026-12-05.md` (DIR-D183): M1 critical path and per-member assignments.

## Auditor queue (GPT-6.2), in M1 priority order
Awaiting deliveries: triage successor to `808bbe4` (CT-F01…F04) → LAYOUT-SHELL production build + LS-R4-01…05 → EXEC-PARITY B evidence (EP-B-F01/F02, DIR-D198) → `--changed` (`candidate/test-changed-001`, CHG-01…06) → M3 slice spec → final M1 acceptance. **Done (DIR-D200):** TRAJECTORY amendment, R4 development clearance, EXPERIMENT errata verified (INV-N06…N08 P3), UX-02 replacement sheet (UX2-N01…N03), M1 limitations skeleton (LIM-N01…N05).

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
| 8 | Phone layout = **LAYOUT-SHELL-001 only** (DIR-D183 H-1; EXPERIMENT build moves to M4) | **shell build released** (DIR-D195) | Freebuff builds; LS-R4-01…05 before integration approval → GPT → merge → full tiers |
| 9 | Corrupt-save rejection; old save → new build | **done (existing)** | `t_saves_model`, `v_saves` (v89 upgrade, refusals) |
| 10 | Save round trips: old → new → old; optional fields | **done for M1 (Director, audited, strengthened)** | Live chains in real pages (old build applies and saves → `602af10` opens, applies, resaves → old build opens): identical complete identity, settings, year and step for `61b09cd` and `3e7be7b` (`evidence/save-roundtrip-001/chain-r2/`, DIR-D153). Generic optional-field tolerance accepted. **Not established: live retention of a game-level `stage`** (`powers.js` snapshot/restore drops unknown top-level fields), a CELL-STAGE requirement (SR-F02) |
| 11 | Save → leave → return continuation | **done on `602af10`; re-run on the final M1 pin** | `v_continue` (complete identity, reload and new-page leaves, first-tap non-replacement, exact 192-step future; planted-town negative control fails) 17/17 at both widths; **registered and merged (`99bb51c`)**. Native Safari return is part of row 13 |
| 12 | Zero open P1s on the deployed Pages origin (HTTPS, real Safari, remote fonts, caching) | **EX-G01 closed** (DANGER-GUARD merged `2fa2022`); triage `808bbe4` returned for CT-F01…F04, unmerged | Triage merge + full tiers; then Freebuff's `ORIGIN=` runner plus the Owner's iPhone on the candidate pin |
| 13 | UX-01: the Owner's 10-minute iPhone session (video) | **at the end** | — |
| 14 | UX-02: one uncoached first-time tester | **at the end** | Instrument: `abacus/UX-02-REPLACEMENT-SHEET.md` (replacement, DIR-D194), **GPT-reviewed** with UX2-N01…N03 to apply before the first session (DIR-D200) |
| 15 | Frozen M1 pin plus integration packet and listed limitations | **at the end** | — |

## Milestones
`TRAJECTORY-001.md` (frozen, DIR-D134). Current: **M1 Trustworthy planet**.

## Diagnostics and research (not candidates)
Windows/Linux divergence: **closed** (one 2-ULP wage at step 7136, DIR-D137); qualified Linux runtime Node 24.23.0 reinstalled at `/opt/node24230` (Owner-approved, DIR-D142); remaining C-A2 suites `b68e8ec` (497/16, all 16 in knockouts, which predate FRONTDOOR); the Owner brainstorm parking lot.
