# SESSION PLAN 2026-12-05 — hyper-audit and recalibration (DIR-D183)

Written 09:10 CST from the remote heads at the time (main `bad45ff`, director `b3e65fe`). SESSION-STATE stays the live authority; this is the session's plan and the audit behind it.

## 1. Where we are against TRAJECTORY-001

**M1 Trustworthy planet** (6 of 15 exit rows still open):

| Row | State | Gap |
|---|---|---|
| 1–4, 6, 7, 9–11 | done | — |
| 5 Watching never changes the world | **evidence pushed** `codex/watch-purity-qual@444937a` | GPT audit; re-run on the final pin |
| 8 Phone layout | **harness r2 audited; r3 not pushed yet** | the largest remaining build (LAYOUT-SHELL) |
| 12 Zero P1s on the deployed origin | **one live P1 found** (EX-G01: second New planet tap wipes the world) | DANGER-GUARD-001 `f51906c` awaiting audit |
| 13–15 Owner UX-01, UX-02, frozen pin | at the end | — |

**M2** (SETTLE, EXEC-PARITY) is running ahead in lane B: SETTLE stage D and EXEC-PARITY stage A are Linux-qualified, with Windows and Linux identical.

## 2. Audit findings — where we strayed

| # | Finding | Severity | Correction |
|---|---|---|---|
| H-1 | **M1 scope creep.** TRAJECTORY's M1 layout item was PHONE-LAYOUT-002 (declutter). It has grown into PHONE-LAYOUT-003: the shell (A) **plus** SPEC-EXPERIMENT-001 (B), which retires and migrates 38 legacy actions. B is a new interaction system and belongs to M4 "clearer interventions", not to "trustworthy". | High | **M1 = LAYOUT-SHELL only.** The shell's Experiment tray hosts the existing tools unchanged (minus the retired extinction actions). SPEC-EXPERIMENT-001 is **frozen now** and **built first after the M1 pin**. |
| H-2 | **Browser regressions slipped past every integration.** Integration runs used `--only` page subsets; the full page tier was never run after a merge. `v_ledger` has failed since main `051d63b` (PHONE-FIT r2 merge; Next box no longer grows), and `v_frame3` has failed since `dda1d64` or earlier. M1 "no blocking defect" was claimed on partial evidence. | High | **Rule:** post-merge = full model tier **and** full page tier at both widths, with known failures listed by name (extends DIR-D146). Triage both tests before the M1 pin. |
| H-3 | **The Director's time drifted to M2.** Last night's Linux runs (SETTLE D, EXEC-PARITY A) were M2 work while M1 rows sat open. | Medium | Director time today goes to M1 first; M2 runs only while waiting on agents. |
| H-4 | **Process overhead.** 182 decisions in about 3 days; every relay is archived and registered. Zero merges yet today; the goal is ≥ 1 per session. | Medium | Combine relays; one register line per batch; no new document types (DIR-D130 holds). Abacus takes the bookkeeping (§4). |
| H-5 | **SESSION-STATE went stale.** Lanes still showed pre-merge states until DIR-D180. | Medium | Abacus checks SESSION-STATE against `git ls-remote` every cycle and reports mismatches. |
| H-6 | **Distance from the product vision** (tribal and civilization stages, skill tree, agent AI). These are M5+; the code already has society, culture, language and skill-tree systems, but no milestone advances them before M4. | Info for the Owner | Not a drift (trust first was chosen deliberately), but the Owner should know M1 to M4 come first. |
| H-7 | **Not drift: evidence quality is good.** Both cross-platform qualifications are bit-identical (EXEC-PARITY 9/9 hashes; SETTLE 75/75 save and tree hashes, checked this morning against `codex/settle-stage-d-windows-out@9252fd0`). | — | — |

## 3. M1 critical path (in order)

1. GPT audits DANGER-GUARD-001 → Director merges it → full model and page tiers.
2. GPT audits WATCH-PURITY-QUAL → row 5 closed (re-run on the final pin).
3. Freebuff triages `v_ledger` (since `051d63b`) and `v_frame3`: either a real regression to fix or a stale test to correct, with a reason.
4. Freebuff pushes LAYOUT-SHELL harness r3 → GPT audits it → Freebuff builds the shell (pinch-to-zoom is a hard requirement).
5. GPT audits the shell → Director merges it → full tiers → candidate M1 pin.
6. Deployed-origin run (Freebuff's `ORIGIN=` runner) → Owner UX-01 on iPhone → UX-02 tester → freeze the M1 pin with the integration packet.

## 4. Who does what this session

| Member | In order |
|---|---|
| **Director (Claude)** | Merge DANGER-GUARD on approval; post-merge full tiers; record WP-QUAL and the windows-out comparison; audit-check harness r3 and the shell; adopt Abacus's headers; keep SESSION-STATE true; M1 pin and integration packet. |
| **Freebuff (lane A)** | (1) `v_ledger`/`v_frame3` triage (small, on its own branch); (2) LAYOUT-SHELL harness r3; (3) the shell build from the latest main; (4) the deployed-origin run on the candidate pin. |
| **Codex (lane B)** | (1) Windows full page tier on `bad45ff` and on `f51906c`, to show whether `v_frame3` depends on the host; (2) EXEC-PARITY stage B plan; (3) CAL-PILOT HA3-04a–d (research only). M1 re-run of WP-QUAL on the final pin when called. |
| **GPT-6.2 (audit)** | In M1 priority order: DANGER-GUARD → WP-QUAL → harness r3 → SPEC-EXPERIMENT freeze → EXEC-PARITY A → SETTLE D → the shell. |
| **AbacusAI Bot (evidence)** | (1) SESSION-STATE consistency check against the remote heads every cycle; (2) draft the M1 integration packet's limitations list; (3) prepare the UX-02 tester kit packet for the Owner; (4) keep the EXPERIMENT inventory current. |
| **Owner** | Relays; UX-01 when the candidate pin is on Pages; confirm or override H-1. |

## 5. What would stop us

- A failed full tier after a merge stops the next merge until it is explained (DIR-D130).
- Any P1 found on the deployed origin re-opens row 12.
- If the shell build runs past the session, M1 closes at the next session. Nothing else is added to M1.

## 6. Update 09:50 (DIR-D184), after the team's responses and GPT's audit

- GPT: EXEC-PARITY A **approved**; SETTLE D **approved with notes** (production held); EXPERIMENT **returned for the appendix only**.
- Freebuff's audit response came from a stale workspace (2 Dec documents). Its code lane is current: harness r3 `e0ca84b` is pushed and goes to GPT now. It is reoriented in its relay.
- Codex's M1 task is unchanged (Windows full page tier on `bad45ff` and `f51906c`). After that: SD-N06, then SD-N01. Stage B stays at design review.
- Abacus: inventory v4 (EX-I01/I02 + the slider ruling) takes priority over the packet skeletons.
