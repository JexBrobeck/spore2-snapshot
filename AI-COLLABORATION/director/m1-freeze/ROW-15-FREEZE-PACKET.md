# M1 row 15 — freeze packet (Director, 2026-12-12)

**Status:** **FROZEN** on 2026-12-12 at `21abb50`. Duet approved the freeze as temporary auditor (duet-R37 with conditions, duet-R38 closing them) at `6981cb2`, and the Director's freeze record is below (DIR-D400). **Pin:** `21abb50b13cd59fc2c147c20161c0e650763c529`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Frozen SHA | `21abb50b13cd59fc2c147c20161c0e650763c529` | `git ls-remote` main, DIR-D397 |
| Product tree | byte-identical to `6621dcb`; only `tests/v_recovery_stale.js` and evidence differ | duet-R33, ABACUS-R66 |
| Deployment | GitHub Pages deployment 8506993813, files served from 2026-12-13T04:20:33Z at https://jexbrobeck.github.io/spore2-snapshot/ | ABACUS-R66 |
| Deployed identity (12a) | 1029 paths: 1025 match, 0 differ, 0 error, 4 not served (L7-11); `index.html` sha256 `038f4b16…` equals git | ABACUS-R66 |
| Approvals | GPT-R79 (candidate), GPT-R81 (P-M1 r4), duet-R33 (candidate evidence), Owner in session (deployment, DIR-D397), duet-R36 (12c) | relay/queue |

## 2. Rows

All evidence paths are on `director/claude-001-induction` unless another branch is named.

| Row | Requirement (SUCCESSOR-REQUAL-PLAN) | Result | Evidence |
|---|---|---|---|
| 1 SIM-FIX-001A | Carry merge credit; model regressions in the successor tier | Model suites pass in the full tier except `knockouts`, which is pre-existing (L7 §1) | `evidence/tier-6621dcb` @ `90b149c` |
| 2 SAVE-SAFETY | Repeat v_save_safety, v_save_safety_recovery and the F1 fault-path controls | v_save_safety 12 at both widths; v_save_safety_recovery 9 of 9 at both widths; v_resume_faults 39 at `6621dcb` | tier @ `90b149c`; `evidence/ux01-f1-r5-linux` @ `5160cb7` (runs at `6621dcb`); ABACUS-R61 |
| 3 Concurrent saves | Carry the Codex measurement; successor pending-startup and overlapping-write evidence | v_resume_races 8; v_resume_import 7 (control 6 of 7 at `496061f`); Sentinel and Duet reviews of the generation checks | `ux01-f1-r5-linux`; SENTINEL-R74, R76; duet-R26 |
| 4 GATE-RECORD | Repeat the registered model checks on the qualified runtime | t_gate_record 5 of 5 on Linux; Windows EPERM carried (L7-13) | tier @ `90b149c` |
| 5 Watching purity | 5a and 5b under the re-pinned method, controls at both widths | P-M1 r4: 5a 11 of 11 and 5b 18 of 18 at 400 and 1400; both purity plants fail as required; the guard plant rejects a pre-filled store | `evidence/m1-r4-linux` @ `364a1e9` |
| 6 PHONE-FIT | Repeat viewport checks; Owner observations within 12c scope | No suite is registered under the name PHONE-FIT. The phone viewport is covered by the tier's page runs at 400×850, the runner's phone size (`tests/run.js:5`), and every page suite there passes except v_recovery_stale (L7 §1), including v_visual005_r3 at 62 of 62. Open phone findings F3, F4 and UX01B-F1 are carried (L7-04 to L7-06) | tier; CLAUDE-R350 |
| 7 WHY-SUBJECT | Repeat checks; keep F2's fallback visible | The WHY-SUBJECT checks run in `v_ledger`, the suite that carries the WS cases, and `v_story`; both pass at both widths in the tier (v_ledger 9 of 9, v_story 17 of 17), with WS-05 and WS-F03 carried (L7-14). F2 is fixed on the next build only (L7-07) | tier |
| 8 LAYOUT-SHELL | Repeat shell checks at both widths; name F3, F5, F6 and F7 as deferred | ls_journal 18 and ls_authority_scope 13 pass at 400 px, the only width they are registered at; the desktop disposition is L7-19. F3, F5, F6 and F7 are deferred (L7-07) | tier |
| 9 Corrupt rejection, old-to-new load | t_saves_model, v_saves, recovery cases | t_saves_model 16 of 16; v_saves 31 at both widths; recovery 9 of 9; v_recovery_stale 31 of 31 at `21abb50` | tier; `ux01-f1-oracle-21abb50-linux` @ `c7e6e10` |
| 10 Round trips | Both chains, successor as the middle build | Both chains count; all six links land on identity `4a4947045be1d5b3`, year 1542, step 74036, towns 17, matching the control | `m1-r4-linux` |
| 11 Save-leave-return | v_continue on the successor | 19 of 19 at both widths (control 18 of 18); one interrupted run kept (L7-10) | `m1-r4-linux` |
| 12 Deployment | 12a byte identity and the Owner's 12c, zero open P1s | 12a renewed (ABACUS-R66); 12c passed (duet-R36); no open P1 | ABACUS-R66; CLAUDE-R350; duet-R36 |
| 13 UX-01 | Carry the credited Owner session at `9662134` | Credited by GPT-R60; the 12c recheck is labelled separately | GPT-R60; `evidence/ux01-f1-9662134` |
| 14 UX-02 | Tester session | **Deferred, not failed (DIR-D398)** | DIR-D398 |
| 15 Freeze | This packet, LIMITATIONS v7 and the Director's freeze record | Submitted | this folder |

## 3. Hosts and runtimes

- **Qualified Linux host:** Node 24.23.0, google-chrome / Chrome for Testing 158.0.8127.107, `tests/serve.js` at DPR 2. Each tier and row run records its own environment.
- **Windows (supporting evidence only):** Node 26.15.0, Playwright 1.65.2, Chromium 159 (Abacus, Freebuff, Astra).

## 4. Limitations

See `LIMITATIONS-v7.md` in this folder. Every failed or skipped required check is named there and has a disposition.

## 5. Freeze record (to be completed after the audit)

| Field | Value |
|---|---|
| Auditor verdict | AGREE: M1 freezes at `21abb50` on `6981cb2` (duet-R38), after M1-R15-F1, F2 and F3 were closed |
| Director freeze record | M1 frozen at `21abb50b13cd59fc2c147c20161c0e650763c529`, 2026-12-12, DIR-D400. Row 14 deferred under DIR-D398. Limitations as LIMITATIONS v7, L7-01 to L7-19. Later work goes on `next/build-2` and does not change this record |
