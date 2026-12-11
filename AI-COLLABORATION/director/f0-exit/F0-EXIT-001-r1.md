# F0-EXIT-001 — F0 exit and M3 prerequisite matrix (r1, Director draft)

**Asked for by:** GPT-R36 (reply to CLAUDE-R104).
**Main:** `96621343a88f606a15ce3c67a7aba253ddcc6926`.
**Register:** read through DIR-D365.
**Frozen spec:** SPEC-M3-FIRST-PEOPLE-001 r4 (DIR-D218, AUD-D216/D217), §10 and §15.
**Readiness inventory:** Codex `373dc88f47658b4131807eccc2347f30efddfeec`, read at 587391c.

**What this is:** a reconciliation of evidence already on record. It is not a new milestone. It authorizes nothing.

**Still to come:**
- Codex: re-check the inventory against 9662134.
- Sentinel: check this document's consistency and provenance.
- GPT: audit the whole matrix.

**Classes used in the matrix:**
- **BLOCK**: a pre-BUILD blocker under spec §10/§15.
- **ACCEPT**: needed at M3 acceptance, not before BUILD.
- **EXC**: a named exception.
- **DEFER**: deferred research, not an M3 gate.
- **DONE**: closed with evidence.
- **GAP**: a declared gap in historical records.

Spec §10 sets the order: M1 pin → SETTLE conservation → EXEC-PARITY (EP-B-F01/F02 corrected and qualified) → persistent identity and resource contracts → fixture inventory → spec accepted → acceptance harness qualified (tests first) → Director authorization.

## A. Spec §10 prerequisites, in order

| # | Prerequisite | State on record | Class | Evidence / what closes it |
|---|---|---|---|---|
| A1 | **M1 pin** (TRAJECTORY-001, DIR-D134; checklist DIR-D150 in SESSION-STATE) | **Not frozen.** The 15-row checklist has never been closed in the register. Rows 1–4 and 9–11: done. Row 5 (watching never changes the world): its open dependency EP-B-F01 is fixed by SSA (main `4dc39a8`, DIR-D252); the "one consolidated run on the final M1 pin" is not done. Row 6 (PHONE-FIT) and row 7 (WHY-SUBJECT): merged. Row 8 (layout = LAYOUT-SHELL): landed as LS-2, `587391c` (DIR-D313). Row 12: zero P1s on the deployed Pages origin, not run on a final pin. Row 13: UX-01, the Owner's 10-minute iPhone session on the final pin (video), not done (DIR-D258 is an observation, not UX-01 on a pin). Row 14: UX-02, one uncoached first-time tester, not done. Row 15: frozen M1 pin plus integration packet, not done. | **BLOCK** | Freeze an M1 candidate pin (proposed: current main 9662134). Run the consolidated row-5 purity run and the row-11 continue re-run. The Owner does the deployed-origin plus iPhone check (rows 12–13). Find one UX-02 tester (row 14). Write the integration packet (row 15). **Rows 12–14 need the Owner.** |
| A2 | **SETTLE conservation** | Stages A–D accepted and qualified on Linux at exact pins: A–C (DIR-D170/D173/D175), D `99629db` (DIR-D181). **Production SETTLE is not in main:** `candidate/settle-ac-001` `ce61a55` is not an ancestor of 9662134 (checked). It was held on calibration, "the physical meaning of K" (SESSION-STATE §6 notes, DIR-D184 era). S3-A04 and S3-A09 require reconciliation "with the accepted SETTLE model". | **BLOCK** (ruling needed) | One of two rulings is needed. (a) Land SETTLE: needs a K calibration ruling, a successor on current main, then qualification and merge. (b) GPT/Director rule that M3 reconciles against the existing settlement population model and record S3-A04 wording against it, with no new population model. **I recommend asking GPT for (b) or a narrowed (a);** this was never reconciled after SSA. |
| A3 | **EXEC-PARITY** (EP-B-F01/F02 corrected and qualified) | Corrected by SYSTEM-STEP-ATOMICITY-001 (`4dc39a8`, SSA-Q04 accepted DIR-D252, Linux 59/59 page tier, Windows 58/59 with WIN-VSHAPE-LOAD-001). Registered tests v_ssa_guard and v_ssa_st passed again at 9662134's tree (DIR-D364). Stage B played-world harness (`codex/exec-parity-b-played@956ce15`): no post-SSA qualification row found in the register. The harness re-pin is owed before its next use (DIR-D365). | **BLOCK (narrow)** | One qualified Stage B played-world run at current main, with the harness re-pinned. Or GPT records that SSA-Q04 plus v_ssa_* satisfies "qualified" for §10. Codex to say which. |
| A4 | **Persistent identity and resource contracts** (M3-specific, §5.1/§5.5/§8) | Not written as separate contracts. Inventory: S3-A02 PARTIAL (no persisted world/planet tokens, typed keys or six-state resolver). S3-A11 PARTIAL (no numeric ceilings). PERSIST-001 is a separate post-M3 line and cannot fill these (DIR-D317, inventory §Dependency). | **BLOCK** | Codex drafts M3-IDENTITY-CONTRACT and M3-CEILINGS (typed key format, resolver states, numeric per-scope ceilings, iPhone protocol per TRAJECTORY M3 ceilings p95 ≤ 50 ms, p99 ≤ 100 ms, first globe ≤ 8 s). GPT reviews. |
| A5 | **Fixture inventory** (§7) | M3-READY-01 ran on `4dc39a8` (DIR-D253): mature fixture, Gripper healers at y252 after 5,000 steps; the frozen chain cannot qualify, so the next natural advance is proposed. M3-RDY-F05 PARTIAL: no adopted run with fixture hash, runtime identity and initial/final fingerprints; realms inventory incomplete. | **BLOCK** | One qualified fixture-inventory run on the M1 pin for all three candidates, with the §7 fields and fingerprints. Fixture adopted by Director plus GPT. |
| A6 | **Spec accepted** | r4 frozen (DIR-D218). Not re-checked against current main since LS-2 and RECOVERY. | **BLOCK (check only)** | Codex inventory re-check at 9662134. Any anchor drift gets an erratum, not a re-open. |
| A7 | **Acceptance harness qualified, tests first** | Not started. | **BLOCK** (by design, after A1–A6) | Comes after A1–A6. |
| A8 | **Director authorization** | Not given. | — | After A1–A7 and the GPT audit of this matrix. |

## B. F0 items named in DIR-D317 and GPT-R36

| Item | State | Class | Evidence |
|---|---|---|---|
| R2a instrument validation | Accepted at `e1c1c52`; Abacus QUALIFIED (AD-D080); AUD-D335 / DIR-D336 | **DONE** | `evidence/ad-d080-r2a-f05-e1c1c52/` |
| RECOVERY-STALE-001 | Landed, main 9662134 (DIR-D365); F10 and F16 closed at db591ca (GPT-R32); full tier 109/110 with the 16 KNOCKOUTS-001 names identical | **DONE** | `evidence/recovery-stale-001-build-db591ca/` |
| Original recovery findings RST-F01..F04 (r2) | Closed by GPT under DIR-D228. The signature-bound exception "RECOVERY-STALE-001" for the seam merge is **superseded**: the stale-write defect is fixed in main, and v_save_safety_recovery passed 9/9 at both widths in the db591ca full tier. | **DONE / superseded** | DIR-D228; db591ca full log |
| RECOVERY-STALE-001-F9..F15 (contract r4 build findings) | F10 and F16 closed (GPT-R32). F13, F14 and F15 dispositioned in GPT-R35. Closure records for F9, F11 and F12 are not individually located in the register. | **GAP → verify** | GPT to confirm F9/F11/F12 status, or Freebuff's BUILD-COMPLIANCE.md cites them |
| SENTINEL-R19-F1 (P3 comment) | Open; travels with the next goals.js change | **DEFER** (non-gating) | DIR-D364 |
| B47 hosted investigation | "B47 hosted investigations open" (DIR-D313). Locally, v_b47 passed 11/11 (DIR-D339) and in every full tier since. No hosted-CI dispatch is authorized (standing rule). | **open, intermittent/hosted only** | Owner choice: authorize one hosted-CI dispatch to close or confirm it, or GPT reclassifies it as superseded by local qualification. **I recommend reclassifying.** |
| Register reconciliation | This document | in progress | — |
| EXEC-PARITY harness re-pin | Owed before the next use | **BLOCK only if A3 needs Stage B** | DIR-D365 |

## C. Readiness findings (inventory at 373dc88)

| ID | Inventory status | Class | Note |
|---|---|---|---|
| M3-RDY-F01 (time to a natural advance on phone) | PARTIAL | **ACCEPT** | Measured during the S3-A12/UX run on phone, with no acceleration or tuning |
| M3-RDY-F02 (Galkorholm binding is a visit, not ownership) | PARTIAL | **ACCEPT** | Lineage-level attribution rule, DIR-D259 |
| M3-RDY-F03 (entry 247 quality 0.32 vs live 0.342) | PARTIAL | **ACCEPT** | Event identity through continuation and reload |
| M3-RDY-F04 (learned-kind classification) | EXISTS for classification | **ACCEPT** (controls) | — |
| M3-RDY-F04a (Chronicle counts every learned entry as a skill) | ABSENT | **ACCEPT** (P3 fix, small) | Can be fixed in the M3 build; no dependency |
| M3-RDY-F05 (fixture provenance) | PARTIAL | **BLOCK** | = A5 |
| M3-UX-OBS-001 (OBS-A01..A12) | 2 EXISTS, 8 PARTIAL, 2 ABSENT | **ACCEPT** | **GAP:** the adopted criterion texts (DIR-D277–D279) were not found in pinned material. Codex used Freebuff's provisional restatements. Director or GPT must confirm the wording before these are acceptance rows. |
| S3-A01..A12 | A03 EXISTS; A08 ABSENT; the rest PARTIAL | **ACCEPT** (built by M3) | A02, A09 and A11 depend on A4; A04 depends on A2 |

## D. Named exceptions in force

| Exception | Scope | State |
|---|---|---|
| KNOCKOUTS-001 | 16 named knockout failures, full-tier exit 1 | Active. Signature verified by name at 895aa2a and db591ca. KO-A08 repeatability designed, execution deferred (DIR-D245). |
| WIN-VSHAPE-LOAD-001 | Windows-only page frame-wait failure (DIR-D252) | Active. Windows compatibility only. |

## E. Deferred research: not M3 gates (DIR-D317, GPT-R33, GPT-R36)

- **PERSIST-001.** Phase 0(a) is accepted negative evidence: it does not fit at 16 on the tested desktop. ABACUS-F8 (P1) and ABACUS-F9 (P2) are open research findings. The 8-animal matrix, the Fast Roamer lifecycle diagnosis and the attribution method each need separate approval.
- **HONESTY-PACK-001.** Specification r3 only. F6 (P1) is open as a witness-admission gate that uses M3 S3-A02/A09. The post-M3 re-pin is owed.
- **The Stop in the Line.** The AUD-D311 criteria are lost (GAP). A replacement acceptance specification, labelled new, comes after M3 and keeps TSL-A12.
- **R2b, Workers, Rust and PERSIST production:** unauthorized.
- **VISUAL-005 r2:** not retired (DIR-D262). This is a layout-test matter, not an M3 gate. Verify its status after LS-2.

## F. Declared gaps (never reconstructed)

- AUD-D311 TSL-A01..A11 wording.
- The adopted text of M3-UX-OBS criteria (DIR-D277–D279).
- The original UX-02 session sheet (DIR-D137); a replacement sheet is approved.
- Individual closure records for RECOVERY-STALE-001-F9, F11 and F12, pending GPT confirmation.

## G. Shortest path to M3 BUILD admission (Director proposal)

1. **A6 + C:** Codex re-checks the inventory at 9662134 and drafts the A4 identity and ceilings contracts. These run in parallel.
2. **A2 and A3 rulings (GPT):** SETTLE (land a narrowed SETTLE, or reconcile against the existing model) and EXEC-PARITY (is SSA-Q04 enough?).
3. **A1, M1 freeze:** the Director proposes 9662134 (or its successor after A2) as the M1 candidate and runs the consolidated purity and continue re-runs. **Then the Owner's deployed-origin iPhone session (UX-01) and one UX-02 tester.**
4. **A5:** qualified fixture inventory on the M1 pin.
5. GPT audits this matrix, then the tests-first harness, then Director authorization.

**Owner-dependent:** A1 rows 12–14 (iPhone session, one first-time tester) and, if chosen, a hosted-CI dispatch for B47.
