# F0-EXIT-001 — F0 exit and M3 prerequisite matrix (r2)

**Supersedes:** r1 (`5a3b0bdd…6f0d`, director `f19c865`), which stays as history.

**Incorporates:**
- GPT-R37: rulings on F1–F4, findings F5–F8, and the closures of RECOVERY F9/F11/F12.
- SENTINEL-R22: findings F1–F4 (Sentinel's numbering, written S-F1…S-F4 below).
- CODEX-R1.

**Basis:**
- Main: `96621343a88f606a15ce3c67a7aba253ddcc6926`.
- Register: read through **DIR-D367** (this revision's own row). S-F1 fixed.
- Frozen spec: SPEC-M3 r4. Inventory: Codex `373dc88`, re-checked at 9662134 by CODEX-R1 (no anchor or status changed).

**Classes used below:**
- BLOCK: a pre-BUILD blocker.
- ACCEPT: an M3 acceptance-stage requirement.
- EXC: a named exception.
- DEFER: non-gating research.
- DONE: closed.
- GAP: a declared historical gap.

## A. Spec §10 prerequisites

| # | Prerequisite | State | Class | Closes when |
|---|---|---|---|---|
| A1 | M1 pin | Not frozen. The 15 rows are listed individually in §A1 below. | **BLOCK** | All rows meet the conditions in §A1, then the Director freezes the pin and writes the packet |
| A2 | Settlement population (r4 "SETTLE conservation") | **GPT-R37 ruling (b):** reconcile M3 against the **existing production settlement model**. Do not land SETTLE to unlock M3. SETTLE stays a validated experimental model; its production calibration (K) and activation are separately gated. | **BLOCK** | (1) Codex inventories the authoritative settlement-size fields, lineage association, household representation, population-changing paths and count semantics at main. (2) The Director drafts a **dependency clarification appended to r4** (frozen text kept; §3, §9 S3-A04, §10, §15 name the production model; S3-A09's population-neutral Follow unchanged), with the read-only reconciliation oracle and the GPT-R37 controls. (3) GPT reviews and adopts it. |
| A3 | EXEC-PARITY (EP-B-F01/F02 corrected and qualified) | SSA-Q04 credited (DIR-D252), with v_ssa_guard 31/31 and v_ssa_st 14/14 at a tree equal to main (DIR-D364). Stage B (`codex/exec-parity-b-played@956ce15`; see the note after the table) cannot be re-pinned by editing hashes alone. CODEX-R1 says it needs a **tests-only port**: the probe hooks pre-SSA Roamer call sites, and the observers need to be reconciled with RECOVERY-STALE. | **BLOCK (narrow)** | (1) Codex writes a **coverage crosswalk** of the GPT-R37 list against accepted SSA evidence. (2) The Director, then GPT, review it. (3) A tests-only port runs **only the missing M3-relevant cases** on main, qualified on Linux. |
| A4 | Identity and resource contracts | Codex has drafted M3-IDENTITY-CONTRACT.md and M3-CEILINGS.md, **locally only, not pushed** (CODEX-R1). | **BLOCK** | The drafts are pushed and pinned, reviewed by GPT against the GPT-R37 A4 notes (token lifecycle, six resolver outcomes plus foreign-world refusal, migration and hash, cast authority; measurement procedure frozen before the numbers; TRAJECTORY phone limits retrieved and confirmed; no limit raised for visual density), then adopted |
| A5 | Fixture inventory **and playability** | M3-READY-01 (DIR-D253): mature fixture gives healers at y252 after 5,000 completed steps, about 20 minutes at 4 steps/s (inventory F01). **GPT-R37 F6:** a playable-window advance must be established **before** fixture adoption. Healers stays provisional. Tools, fire and pottery are capability demonstrations only. | **BLOCK** | A qualified fixture inventory on the M1 pin for settled, realms and mature, with §7 fields, fixture hash, runtime identity and initial/final fingerprints (M3-RDY-F05). It includes **reproducible completed-step evidence and a credible playable-window feasibility at permitted speed** (M3-RDY-F01 pre-BUILD part). GPT then adopts a fixture. |
| A6 | Spec accepted | r4 is frozen. CODEX-R1: no anchor or status drift at 9662134. The A2 dependency clarification and the A6b wording are its only additions. | **BLOCK (A2, A6b)** | The A2 clarification is adopted |
| A6b | OBS acceptance wording | The criteria adopted under DIR-D277/D278 (AUD-D277/D278) are **not recoverable**. Checked: the repository on every branch, the project docs, the Director's past conversations, and the Owner's GPT history (reaches back only to AUD-D335). | **BLOCK (for the harness)** | GPT approves a **prospective replacement OBS-A01..A12, explicitly labelled new**. It keeps d.skill-only scope, a genuine discovery, the exact retained cause, truthful attribution, and the rediscovery rule. Freebuff's provisional restatements get no historical authority. |
| A6c | Stop in the Line acceptance (S-N1) | AUD-D311 TSL text is lost (DIR-D358). A replacement, labelled new, is due **after M3**. | **DEFER** (not an M3 gate) | Post-M3 demonstrator BUILD admission |
| A7 | Acceptance harness, tests first | Not started | **BLOCK** (after A1–A6b) | Harness qualified with planted controls |
| A8 | Director authorization | — | — | After A1–A7 and the GPT audit of this matrix |

**Note on A3 (S-F3):** the Stage B pin `956ce15` is cited from CODEX-R1 and its CHECKPOINT.md (`tests/evidence/exec-parity-b/CHECKPOINT.md` at 956ce15). The register's last Stage B rows are DIR-D198 and DIR-D206/D207. No later register row exists.

### A1. The M1 checklist, row by row (DIR-D150; SESSION-STATE, last updated 2026-12-07)

| Row | Condition | Original evidence | Final-pin evidence owed | Owner? |
|---|---|---|---|---|
| 1 | SIM-FIX-001A | merged `3e7be7b` | none (credited) | — |
| 2 | SAVE-SAFETY (backup failure, interrupted import, readback rejection) | merged `dda1d64`; v_save_safety and v_save_safety_recovery passed at the db591ca tree | none beyond the tier (credited) | — |
| 3 | Concurrent saves measured | Codex `4d414cf` | none (measured, UX note) | — |
| 4 | GATE-RECORD-001 | merged `dda1d64` | none | — |
| 5 | Watching never changes the world | WP merged `3a27c8e`, BATTLE-WATCH `ad2db99`; EP-B-F01 dependency fixed by SSA `4dc39a8` | **one consolidated run on the M1 pin** (WPQ-N02, BW-N01). At the db591ca tree (= 9662134) the full tier already passed v_watch_purity 6/6 and v_battle_watch 16/16 at both widths, so **only the long-watch run and the BW-N01 whole-save and RNG check are owed** if 9662134 is the pin | — |
| 6 | PHONE-FIT | merged `051d63b` | covered by rows 12–13 | — |
| 7 | WHY-SUBJECT | merged `bad45ff` | none (carried WS-05, WS-F03) | — |
| 8 | Phone layout = LAYOUT-SHELL | LS-2 landed `587391c` (DIR-D313) | none | — |
| 9 | Corrupt-save rejection; old save → new build | t_saves_model, v_saves (passed in the db591ca full tier) | none | — |
| 10 | Save round trips old → new → old | `evidence/save-roundtrip-001/chain-r2/` (DIR-D153) | the chain re-run against the M1 pin (new build = M1 pin) | — |
| 11 | Save → leave → return | v_continue 17/17 at `602af10`; registered | **re-run on the M1 pin.** v_continue is in the full tier and passed at the db591ca tree, which equals 9662134. **If 9662134 is the M1 pin, this is credited** (same tree, same oracle). | — |
| 12 | Zero open P1s on the deployed Pages origin | not run on a final pin | **deployed-origin identity check** (Pages serves the M1 pin's files), Freebuff's `ORIGIN=` runner against Pages, plus the Owner's iPhone | **yes** |
| 13 | UX-01: the Owner's 10-minute iPhone session (video) | DIR-D258 playtest was not on a pinned candidate | **the session on the M1 pin, deployed origin, real iPhone** (no emulation substitute) | **yes** |
| 14 | UX-02: one uncoached first-time tester | replacement sheet approved (DIR-D202) | **one human first-time tester** (no AI substitute) | **yes** (finding the tester) |
| 15 | Frozen M1 pin + integration packet + limitations | — | the Director writes the packet after rows 5, 10, 12–14 | — |

The proposed M1 candidate is **9662134** (GPT-R37: current main preferred). No new feature is added to reach the freeze.

## B. F0 items

| Item | State | Class |
|---|---|---|
| R2a instrument validation | accepted `e1c1c52` (AD-D080, AUD-D335, DIR-D336) | **DONE** |
| RECOVERY-STALE-001 | landed 9662134 (DIR-D365). F9, F11 and F12 closed by GPT-R37 at db591ca. F10 and F16 closed by GPT-R32. F13–F15 dispositioned in GPT-R35. **F9–F16 all dispositioned.** | **DONE** |
| RECOVERY-STALE-001 seam exception (DIR-D228) | superseded by the accepted implementation | **DONE (superseded)** |
| RST-F01..F04 (S-F4, GPT F8) | Closed under DIR-D228. That closure covers **the r2 diagnostic revision only**, and these are not the later F9–F16 build findings. Later null-readback records keep their own dispositions. | **DONE (as scoped)** |
| B47 hosted investigation | **Non-blocking intermittent hosted investigation, still open.** Local passes (v_b47 11/11, DIR-D339, and every full tier since) do not prove the hosted root cause resolved. **Not labelled fixed or superseded.** No hosted-CI dispatch is required for F0. | **DEFER (open)** |
| SENTINEL-R19-F1 (P3, goals.js comment) | open; travels with the next goals.js change | **DEFER** |
| EXEC-PARITY harness re-pin | becomes the A3 tests-only port | see A3 |
| VISUAL-005 r2 | DIR-D262: r2 not retired. v_visual005_r3 is registered in the full tier at main and passed in the db591ca tier. **r2's own disposition is unverified.** | **check only** (Sentinel, no new layout work) |

## C. Readiness findings

| ID | Class | Note |
|---|---|---|
| M3-RDY-F01 | **BLOCK (feasibility part, in A5)**, then **ACCEPT** (phone delivery and uncoached notice) | GPT-R37 F6 |
| M3-RDY-F02 | ACCEPT | lineage-level attribution (DIR-D259) |
| M3-RDY-F03 | ACCEPT | event identity through continuation and reload |
| M3-RDY-F04 | ACCEPT (controls) | classification exists |
| M3-RDY-F04a | ACCEPT (small P3 fix) | — |
| M3-RDY-F05 | **BLOCK** | = A5 |
| M3-UX-OBS-001 (OBS-A01..A12) | implementation **ACCEPT**; wording **BLOCK** | = A6b |
| S3-A01..A12 | ACCEPT (built in M3) | A02, A09 and A11 depend on A4; A04 depends on A2 |

## D. Named exceptions

| Exception | Scope |
|---|---|
| KNOCKOUTS-001 | Bound to the exact 16-name signature. Verified by name at 895aa2a and db591ca. KO-A08 is deferred (DIR-D245). |
| WIN-VSHAPE-LOAD-001 | Windows only. Does not waive the M3 phone ceilings. |

## E. Deferred research (S-F2): each item needs its own approval and none gates M3

- **PERSIST-001** Phase 0(a): accepted negative evidence (GPT-R33, DIR-D363).
  - ABACUS-F8 (P1): Fast Roamer sustained-population failure.
  - ABACUS-F9 (P2): workload-associated frame degradation, bottleneck unisolated.
  - Follow-up 1: the **8-animal feasibility matrix**, with the same controls (GPT-R33).
  - Follow-up 2: **Fast Roamer lifecycle and fixture viability** diagnosis (GPT-R31, GPT-R33).
  - Follow-up 3: a **bottleneck-isolation / timing-attribution method**, including the headed/headless and hardware/software rendering controls from GPT-R34.
- **HONESTY-PACK-001:** specification r3 only. F6 (P1) is the witness gate; the post-M3 re-pin is owed.
- **The Stop in the Line:** A6c.
- **R2b, Workers, Rust and PERSIST production:** unauthorized.

## F. Declared gaps (never reconstructed)

- AUD-D311 TSL-A01..A11 wording.
- The AUD-D277/D278 OBS criterion texts: a prospective replacement is needed (A6b).
- The original UX-02 session sheet (DIR-D137); a replacement is approved.
- The RECOVERY-STALE-001 F9, F11 and F12 closures carry no earlier dates. They are closed as of GPT-R37, at db591ca.

## G. Shortest path to M3 BUILD admission

**Lane 1, Codex (specification and tests only):**
1. Push the A4 drafts.
2. Inventory the settlement model for A2.
3. Write the A3 coverage crosswalk.
4. Port Stage B (tests only), limited to the missing cases.

**Lane 2, Director:**
1. Write the A2 dependency clarification.
2. Prepare the M1 freeze on 9662134: the row-5 consolidated run, the row-10 chain, and a check that Pages serves 9662134 (row 12).
3. Run the A5 fixture inventory with completed-step playability.

**Lane 3, Sentinel:**
1. Check provenance and consistency of each lane's output.
2. Verify VISUAL-005 r2.

**Lane 4, Owner, when the Director asks (after lane 2's machine checks):**
1. The UX-01 iPhone session on the deployed M1 pin.
2. Recruit one first-time tester for UX-02.

**Then:**
1. GPT adopts the A2 clarification, the A4 contracts, the A6b replacement OBS wording, and the A5 fixture.
2. The M1 pin is frozen.
3. The tests-first acceptance harness is qualified.
4. The Director authorizes the build.

**No new prerequisites beyond these** (GPT-R37).
