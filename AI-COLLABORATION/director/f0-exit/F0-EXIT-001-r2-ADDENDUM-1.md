# F0-EXIT-001 r2, addendum 1 (administrative corrections)

This addendum applies to r2 (`00551f4d…1061`, director `a8024a4`). It records the two narrow corrections from GPT-R38 and the two P3 notes from SENTINEL-R23. It adds no new prerequisite.

## 1. Section G sequencing (GPT-R38)

- Preparatory fixture-inventory work (A5) may proceed in parallel with the M1 lanes.
- **Final qualified fixture evidence and fixture adoption bind to the frozen M1 pin.** The order is therefore:
  1. M1 freeze;
  2. the qualified A5 run on that pin;
  3. fixture adoption.
- The other G steps are unchanged.

## 2. Recovery and investigation identifiers, each with its own disposition (GPT-R38, F8)

| Identifier | Scope | Disposition | Register |
|---|---|---|---|
| SS-F01…F03 (SAVE-SAFETY) | atomic replacement, readback rejection, interrupted import | merged with controls `dda1d64` | DIR-D135, DIR-D150 row 2 |
| Windows recovery flake (POST-MERGE-TESTFIX-001) | `v_save_safety_recovery` timing on Windows | "Strongly supported timing diagnosis", not a reproduced cause. The DIR-D144 diagnosis was **withdrawn as wrong** in DIR-D155 (identical wrong value `150fde26…` reproduced) | DIR-D146, DIR-D155 |
| RECOVERY-TESTFIX-002 | recovery test correction | merged in integration `051d63b`; the test is byte-identical to `31fb9b0` | DIR-D161, DIR-D163 |
| RECOVERY-STALE-001 signature-bound seam exception | v_save_safety_recovery phone 6/9 `world-changed` | **superseded** by the landed implementation (9662134); 9/9 at both widths in the db591ca tier | DIR-D228, DIR-D365 |
| RST-F01…F04 | RECOVERY-STALE-001 r2 diagnostic revision | **closed** (that revision only) | DIR-D228 |
| RST-R3-F01, RST-R3-F03 | settled-transaction architecture, synthetic mechanism | **closed** at `4cb273b` | GPT-R2 row |
| RST-R3-F02 (P0, "not yet implemented") and the GPT-R2 "F2, F3" | settled transaction implementation | Implemented and accepted in the landed build: contract r4 `e78e032` (DIR-D348), F9–F16 dispositioned, landed 9662134. **No explicit CLOSE row exists for these three IDs. GPT to issue or confirm their closure.** | GPT-R2, DIR-D348, DIR-D365 |
| RECOVERY-STALE-001-F4…F8 (contract) | contract revision findings | **closed**: "all five contract findings closed" | DIR-D346 (F5, F6), DIR-D348 (F7, all five) |
| RECOVERY-STALE-001-F9…F16 (build) | build findings | **all dispositioned**: F10 and F16 closed (GPT-R32); F9, F11 and F12 closed (GPT-R37); F13–F15 (GPT-R35) | DIR-D364–D367 |
| RST-F05 | removed from the build | absent at the landed tree (SENTINEL-R14, R19) | DIR-D351, DIR-D352 |
| SENTINEL-R12-F1, F2 | guard test row; release-order comment | closed by Sentinel (R14) | DIR-D355 |
| SENTINEL-R19-F1 (P3) | goals.js comment | **open, non-gating**, travels with the next goals.js change | DIR-D364 |
| B47 hosted investigation | hosted-CI intermittent | **open, non-blocking**; not fixed and not superseded | DIR-D313, DIR-D367 |

## 3. SENTINEL-R23 P3 notes

- **F1 (VISUAL-005):** the r2 row should read: "on record as **not retired** (DIR-D262); no later row changes that; its eventual disposition is unrecorded. v_visual005_r3 is registered at main (tests/run.js line 28, both widths)."
- **F2 (Stage B citation):** A3's evidence is `tests/evidence/exec-parity-b/CHECKPOINT.md` at `956ce15`. The branch name is a locator, not evidence.

## 4. Status of the lanes as of this addendum

| Lane | Status |
|---|---|
| A2 | Codex inventory `b8a810f`. Director DC1 draft at `AI-COLLABORATION/director/m3/SPEC-M3-r4-DC1-SETTLEMENT.md`, sent to GPT. |
| A3 | Codex crosswalk `47b374d`, sent to GPT. Tests-only port held. |
| A4 | Codex contracts `6b9a6f6`, sent to GPT. |
| A6b | M3-UX-OBS-001-NEW-r1 (GPT-R38) **registered** at `AI-COLLABORATION/director/m3/M3-UX-OBS-001-NEW-r1.md`. F7 closes on this registration. |
| A1, A5 | Director lanes, next. |
