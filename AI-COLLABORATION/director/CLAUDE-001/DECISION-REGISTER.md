# CLAUDE-001 — Decision register

Fields follow ACCEPTANCE-STATE-001's recommended record. **Authority** is one of: *Director* (within DIRECTOR-001),
*Owner* (Project Owner only), or *Owner-pending* (proposed by the Director, not in force until the owner says so).
Nothing here is an acceptance. Corrections are appended as new rows that name the row they supersede, and old rows
are never edited.

---

## Director decisions in force

| ID | Date | Decision | Scope | Authority | Status |
|---|---|---|---|---|---|
| DIR-W0-F1 | 2026-12-03 | Freebuff: release the shared host; produce BRANCH-MAP-001; hold VIS-LAB-001 implementation. | Docs + host | Director | Host released. BRANCH-MAP-001 **narrowed** by F-A2. VIS-LAB hold continues (DIR-D04). |
| DIR-W0-C1 | 2026-12-03 | Codex: H1 exclusive; CODEX-007 smoke, then living/settled/mature saves, then R5 suites under Node; release note. | Execution | Director | **Complete.** Evidence `codex/codex-007-qualification` `6d99d39`. Smoke 2/2; 82 save + 102 startup checks; R5 9/9, R4 26/26, R3 17/17, lab 12/12. Caveat from ACCEPTANCE-STATE-001 §3: post-load continuation used `__runSteps(2)`, not real-time play. |
| DIR-W0-G1 | 2026-12-03 | Request to GPT-6.2: ACCEPTANCE-STATE-001. | Audit | Director (request) | **Delivered.** Archived unmodified at `audit/acceptance-state-001` `b5c6c63`. |
| D-VIS-01 | 2026-12-03 | *Provisional.* VIS-LAB contact uses a shared anchor (text below). | VIS-LAB-001 design | Director | Provisional; implementation on hold (DIR-D04). |
| D-VIS-02 | 2026-12-03 | *Provisional.* First VIS-LAB run compares three representations; segmented limbs deferred (text below). | VIS-LAB-001 design | Director | Provisional; implementation on hold (DIR-D04). |
| IMPORT-001-C | 2026-12-03 | IMPORT-001 classified as a **documentation defect** (charter Annex A2) plus a **UX question** (importer behaviour) for the owner. | Classification | Director | Doc fix assigned (F-A1 item 12). Behaviour → OWN-04. |
| DIR-D01 | 2026-12-03 | Campaign Phase A is **FRONTDOOR-001** as specified in TEAM-ASSIGNMENTS. | Assignment | Director | In force (isolated branches only). |
| DIR-D02 | 2026-12-03 | Every campaign deliverable is an integration candidate at a named SHA. No branch head is promoted directly. | Process | Director | In force. |
| DIR-D03 | 2026-12-03 | Host windows H-A1 (Codex) → H-A2 (Freebuff) → H-A3 (Codex), each closed by a release note. | Coordination | Director | In force. |
| DIR-D04 | 2026-12-03 | VIS-LAB-001 implementation stays on hold until Phase D. The preparation package `2d3eff3` is preserved as approved research input. | Sequencing | Director | In force. |
| DIR-D05 | 2026-12-03 | No simulation tuning in Phase A. CL-010/011/013 and CL-009b go to read-only investigation (G-A1). | Sequencing | Director | In force. |

### Verbatim text of D-VIS-01 and D-VIS-02 (as relayed 2026-12-03 ~09:50 CST)

> **D-VIS-01 — Contact: shared anchor.** Ground contact comes from one representation-independent anchor derived from
> the rig and pose, never from emitted mesh geometry. Every representation is placed on that anchor. Each one *reports*
> its own measured contact delta (lowest vertex vs anchor, per foot or ventral station) as a diagnostic column. A
> representation never moves the animal to fix its own delta. Reason: presentation must not feed back into placement,
> and a side-by-side comparison only means something if all rows stand on the same ground. Any delta over the tolerance
> you define is a finding against that representation, not grounds to re-anchor.
>
> **D-VIS-02 — First run: three representations.** Run (A) the R5 live-path control, `SphereGeometry(1,6,4)` instanced
> proxies, plus (B) and (C) as specified. Segmented limbs are **not** a fourth row this run. Once the loft passes the
> technical-validity battery (bodyAxis station order, welds, contact deltas, lifecycle and disposal), segmented limbs
> become a scoped follow-up with their own manifest. Reason: one new variable at a time. The bodyAxis and
> serpent-orientation findings already make the loft the risky row.
>
> Also accepted as findings (not to be fixed here): the `capsules × 48` vs 36-triangle charging gap goes in the ledger
> as a measurement defect. Pinning the control to `spike2/live`, not the WP-09 lab, is correct. Implementation stays
> unauthorized until the lab's host window and owner are assigned in TEAM-ASSIGNMENTS.

Context: `research/vis-lab-001-preparation` `2d3eff3263f186a33aee50ba3a2568f1be7a39d0`. Neither decision waives any
held technical criterion (answering the auditor's caution).

---

## Decisions for the Project Owner

| ID | Question | Director recommendation | Why it's the owner's |
|---|---|---|---|
| **OWN-01** | Merge authorization for FRONTDOOR-001 once verified | Decide on evidence after C-A3, G-A2, CL-A2 and your phone check | Production merge |
| **OWN-02** | Pause new implementation rounds in M6 production terrain, WP-03c R6, VIS-LAB-001 and new PERF-003 candidates through Phase B | **Yes.** Research evidence is preserved, nothing is deleted, and lanes resume when the integration line pulls them | Priorities |
| **OWN-03** | Art direction | **Candidate B, coherent low-poly naturalism** (DEVELOPMENT-DIRECTION §4) | Vision |
| **OWN-04** | Should Import › Choose file also accept the `S2W:` text form? | **Yes.** It's the form the game itself shows for copying, and it's what fixtures and shared worlds use. Small, presentation-side, no schema change | Player-facing behaviour |
| **OWN-05** | Designer limb chain: hands, feet and hooves as siblings from legs (your recorded intent) instead of Feet → Hooves → Hands | Await G-A1, then decide | Simulation/design rule (protected) |
| **OWN-06** | Product promise: "Shape a world, watch life find its way, and ask it what happened." | Adopt as the design test for campaign scope | Vision |
| **OWN-07** | Phone as the primary qualification tier for player-facing phases | **Yes.** It's how you play | Priorities |
| **OWN-08** | Roadmap order A → E (`PRIORITIZED-ROADMAP.md`), including the reordering against INTEGRATION-COMPATIBILITY-001 | Approve | Priorities |

---

## Recorded but not decided (open)

- **BASELINE-001** reference provenance remains open. No recut. Phase gates require the existing mismatch to reproduce
  exactly, neither fixed nor worsened.
- **QA-002-SAVE** remains open pending GPT-6.2 verification.
- **AUD-010** (canonical page at exact pin): Claude's session (CL-021) and Codex's smoke are supporting observations.
  Neither is a page gate.
- **ACCEPTANCE-STATE-001's 40 claim errata** are adopted as the reference for status vocabulary. The Director's
  documents use its terms (Accepted / Verified — executed / Verified — source review / Developer-tested / Approved design /
  Conditional / Held / Unrecorded).

---

## Delegation and resolution of owner decisions (appended 2026-12-03 10:14 CST)

**DELEG-001.** The Project Owner, in writing on 2026-12-03 at 10:14 CST: *"I will defer to your judgement. you have
director authority for the remainder of this project."* Claude therefore holds director authority for the rest of the
project, including the items DIRECTOR-001 §1 and §7 had reserved: production merges, protected decisions and milestone
acceptance.

**How Claude will use it (self-imposed limits, binding on Claude):**
1. **No self-verification.** A merge or acceptance happens only after independent execution (Codex) and an
   independent audit (GPT-6.2) of the exact SHA. Claude never accepts its own specification as proof.
2. **Independent findings stay independent.** GPT-6.2's findings are never overridden or concealed. A disagreement is
   recorded beside the finding.
3. **Protected decisions** (D-001 RNG naming, reference hashes, save schema, simulation rules, thresholds) change only
   through a numbered decision record, with evidence and rollback, and never as a side effect of another change.
   **BASELINE-001: no recut** until its cause is demonstrated and independently reviewed.
4. **Irreversible actions** (deleting branches or history, rewriting published evidence, destructive save migrations)
   are not taken. Archive-instead remains the rule.
5. Every exercise of this authority is recorded here with SHA, evidence and rollback.

| ID | Supersedes | Decision | Authority |
|---|---|---|---|
| DIR-D06 | OWN-02 | **Paused:** new implementation rounds in M6 production terrain, WP-03c R6, VIS-LAB-001 and new PERF-003 candidates, through Phase B. All evidence preserved. | Director (DELEG-001) |
| DIR-D07 | OWN-03 | **Art direction: Candidate B, coherent low-poly naturalism.** Phase D qualifies it. Falsifier per DEVELOPMENT-DIRECTION §4. | Director (DELEG-001) |
| DIR-D08 | OWN-04 | **Import › Choose file will accept the `S2W:` text form** as well as gzip. Added to FRONTDOOR-001 as F-A1 item 13: presentation-side reader only, same validation, **no schema change**. Codex must show both forms load the same world fingerprint. | Director (DELEG-001) |
| DIR-D09 | OWN-06 | **Product promise adopted:** "Shape a world, watch life find its way, and ask it what happened." | Director (DELEG-001) |
| DIR-D10 | OWN-07 | **Phone is the primary qualification tier** for player-facing work: 400×850 touch emulation plus a phone-class device where available. | Director (DELEG-001) |
| DIR-D11 | OWN-08 | **Roadmap A → E adopted**, including the reordering against INTEGRATION-COMPATIBILITY-001. | Director (DELEG-001) |
| DIR-D12 | OWN-01 | **FRONTDOOR-001 merge** is decided by the Director after C-A3, G-A2 and CL-A2 all pass. Rollback: revert the merge commit. | Director (DELEG-001), pending evidence |
| DIR-D13 | OWN-05 | **Designer limb chain** is decided by the Director after G-A1 reports. It's a protected simulation/design rule, so it gets its own decision record and tests. | Director (DELEG-001), pending G-A1 |

---

## G-A3 auditor disposition and Director response (appended 2026-12-03 10:18 CST)

GPT-6.2's disposition is archived verbatim at `relayed/G-A3-GPT-6.2-DISPOSITION.md`
(sha256 `df29d4a5ed33389f2686fd4b797f959651f5218c1d37fe82796da19db2b4e89c`), relayed by the Project Owner, unmodified.
Its verdict: **D-VIS-01 and D-VIS-02 are approved with qualifications, design only. DIR-D04 remains in force.**

| ID | Supersedes | Decision | Authority |
|---|---|---|---|
| D-VIS-01a | D-VIS-01 (amends) | Adopts **VIS-A01** (contact judged by habitat and gait: stance feet, ventral stations, water depth and seabed clearance, flight anchor and terrain clearance; swing-phase feet and fliers are not ground failures), **VIS-A02** (report signed delta, max absolute error, penetration and separation separately; 20 mm stays a research target, not a threshold) and **VIS-A03** (hash the full shared anchor, including root, scale, joints, contact fields and motion phase, before and after every representation operation). | Director, auditor-qualified |
| D-VIS-02a | D-VIS-02 (amends) | Adopts **VIS-A05…A09**. On **VIS-A04**: B's tapered sleeves and C's proximal lofts with distal sleeves **remain part of B and C as specified**. They are how those representations treat limbs. What's deferred is only a separate fourth row whose subject is articulated segmented limbs. | Director, auditor-qualified |
| DIR-D14 | — | VIS-A08 is recorded as a measurement-reporting rule. The **existing 48-triangle charging policy is preserved**. Emitted (36 per sphere) and charged counts are always reported side by side, never substituted for each other. | Director |
| ADMIN-001 | TEAM-ASSIGNMENTS @ `eab9765` | F-A1 acceptance corrected to **13 items**. Verification reference corrected to **C-A3**. Item 13 acceptance now names the auditor's condition (same validation path; extension never decides). | Director |

---

## C-A1 dispositions and phone baseline (appended 2026-12-03 10:30 CST)

Evidence: Codex `codex/codex-007-qualification` `7994a980c3d2d4fc575e195443a5e402277d42ee` (Intel UHD 630, 1400×850 and
400×850, no physical phone); Claude `CL-A1-PHONE-BASELINE.md`.

| ID | Decision | Authority |
|---|---|---|
| DIR-D15 | **CL-004 confirmed bug** → F-A1 item 14 (feedback only; toasts never cover controls). | Director |
| DIR-D16 | **CL-005 closed: environment-only.** Codex selected agents with mouse and emulated touch on exposed targets. Claude's misses were headless picking or aim. Codex's obstructed-target and edge-miss runs are kept as evidence. | Director |
| DIR-D17 | **CL-017 confirmed at the zoomed-in globe** (Codex). It's clear at default globe zoom (Claude phone session). Deferred to **Phase B**, where the M5 globe replaces it. No FRONTDOOR fix. | Director |
| DIR-D18 | Phone findings PH-01, PH-03, PH-04, PH-05, PH-07 → F-A1 items 15–19 (presentation only). PH-02 and PH-06 → ONE-CAMERA-001 (Phase C). F-A1 acceptance now covers **19 items**. | Director |

---

## SIM-INVESTIGATION-001 dispositions (appended 2026-12-03 10:45 CST)

Archived unmodified at `audit/sim-investigation-001` `1a5fece` (zip sha256 `6e2764b9…a51e`). Verification mode:
independent source review. Proposed experiments unrun.

| ID | Finding | Decision | Authority |
|---|---|---|---|
| DIR-D19 | **CL-010:** `MAX_ANIMALS = 12` is the ordinary admission/replacement threshold. Design, people-split and succession paths append without it. `animals` mixes biological and cultural records. | **Keep policy. No change in Phases A–B.** Copy stays as it is: the cause text may live in authoritative ledger records, so the FRONTDOOR stop rule applies. Queue GPT-6.2's discriminating experiments as **C-X1** (Codex, after C-A3), especially "can `designAnimalAt` admit a 13th record". A later decision will separate biological capacity, cultural identity and representation budget. | Director |
| DIR-D20 | **CL-011:** the `mature` recipe grants nine starter skills at q=0.8 after 41 years. | **Closed: fixture construction, not a defect.** CL-020 (stale fixed names in fixtures) is noted alongside. Any fixture regeneration is a separate decision because fixtures are reference evidence. | Director |
| DIR-D21 | **CL-013:** same displayed metric; 9→33 towns, about 9.24× population in 28 years. Plausible mechanisms named; no causal reproduction. | **No tuning.** Queue a matched-replay attribution study as **C-X2** after Phase B. Settlement pacing becomes a Phase C+ balance question, noting the owner's earlier wish for later settlement. | Director |
| DIR-D22 = **DIR-D13 resolved** | **CL-009b:** the model treats feet, hooves and hands as categorical alternatives (`sim.js` comment: "Not a ladder"). The editor's ±1 control imposes a ladder. | **Authorize a UI-only correction as its own candidate, DESIGNER-001** (not smuggled into F-A1, per the auditor). Sibling choice for Feet / Hooves / Hands gated by Legs, Plain tips as reset. **Preserve numeric IDs, costs, traits, validator, mutation probabilities and save/library/export format.** Audit every designer entry point first. Acceptance = GPT-6.2's proposed experiment in full (direct sibling selection, no forced hooves, negative cases, byte-compatible library/export/import, no RNG/world change from editing, natural-mutation behaviour unchanged at fixed seeds, reference tests with BASELINE-001 reproduced exactly). Owner Freebuff (F-A3), cut from the FRONTDOOR-001 candidate after F-A1 is code-complete. Codex verifies, GPT-6.2 audits. | Director (DELEG-001), auditor-recommended |

---

## Voice playtest decisions (appended 2026-12-03 10:50 CST)

Evidence: `CL-A4-VOICE-PLAYTEST.md`, `evidence/voice/`.

| ID | Decision | Authority |
|---|---|---|
| DIR-D23 | **CONVERSE-001** authorized as a Phase A2 presentation-only candidate (owner Freebuff, F-A4, after F-A1 code-complete, cut from the FRONTDOOR-001 candidate). Scope: VO-01…VO-06 as specified in CL-A4. Brain, language, dossier generation and all simulation state are untouched. Text-source stop rule applies. Codex verifies; GPT-6.2 audits. | Director (DELEG-001) |
| DIR-D24 | Phase E is redefined as **THE-VOICE-002**: an optional LLM voice through the existing endpoint, grounded strictly in the existing dossier (phrases, never invents), with the built-in voice as default and fallback. It replaces "THE-VOICE-001" in PRIORITIZED-ROADMAP. | Director (DELEG-001) |
| DIR-D25 | F-A1 item 1 (welcome rewrite) gains one closing line pointing to Close-up conversation. It's copy only and stays within the 19 items. | Director |

---

## Auditor review of CL-A4 (appended 2026-12-03 10:40 CST)

Recorded at `relayed/CL-A4-GPT-6.2-REVIEW.md`.

| ID | Decision | Authority |
|---|---|---|
| DIR-D26 | **The auditor's five checks become CONVERSE-001 acceptance criteria:** (1) the paused brain view advances nothing, consumes no RNG and changes no decision (world fingerprint and RNG state identical before and after opening it); (2) usable at 400×850 after a 20-question exchange; (3) provenance reachable when collapsed; (4) unsupported questions answered honestly; (5) fully usable with no external endpoint. | Director |
| DIR-D27 | **The auditor's five test families become THE-VOICE-002 acceptance requirements:** identity, knowledge boundaries, contradictory questions, cross-individual leakage, external-service failure (falls back to the built-in voice). Design principle adopted verbatim: *"The neural network determines behavior. The language model communicates that behavior. Neither should fabricate the other's state."* | Director |
| DIR-D28 | Persistent individuals (returning to the same person decades later) stay **unscheduled**. It's a WORLD-PERSISTENCE-dependent future capability, never implied by CONVERSE or VOICE work. | Director |

---

## Late-civilization playtest decisions (appended 2026-12-03 10:50 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D29 | LG-01, LG-02, LG-05 → **G-A4 TECH-AND-GROWTH-PACE-001** (GPT-6.2, read-only). **No simulation tuning** until attribution is known. When it is, any change is its own decision record with matched before/after evidence. | Director |
| DIR-D30 | LG-04 (battle sides indistinguishable; attacker label occluded) → Phase D battle-readability item. | Director |
| DIR-D31 | LG-03 stays an observation pending G-A4. | Director |

---

## BRANCH-MAP-001 disposition (appended 2026-12-03 10:55 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D32 | **F-A2 complete.** `research/branch-map-001` `039e403b0a4a29dbca8d29692f42d7785c75e93f` (one document, from `5011a3c`). Freebuff delivered a full 69-head map instead of the narrowed delta; that **satisfies and supersedes** the F-A2 acceptance (union with IC-001 covers the live list, with the report's own head documented as excluded). Headline findings recorded as the current fragmentation baseline: only `main` is authoritative simulation; no head modifies root `sim.js`; one spike-local save module (`m6-spike-2`, superseded); 58 clean merges / 8 conflicts / 3 already merged, all 8 conflicts in `.github/workflows/perf-003-attribution.yml`; no product-code conflicts. Mode: developer-measured Git plumbing; not independently verified. | Director |
| DIR-D33 | Archive candidates are **noted, not acted on**. No branch is deleted, renamed or retargeted. A later archival decision will use this map plus ACCEPTANCE-STATE-001, and evidence branches named in acceptance records are never archive candidates. | Director |

---

## TECH-AND-GROWTH-PACE-001 dispositions (appended 2026-12-03 11:00 CST)

Archived unmodified at `audit/tech-and-growth-pace-001` `806faa3` (zip sha256 `e26933b2…d5a0`). Mode: independent
source review; six proposed experiments unrun.

| ID | Decision | Authority |
|---|---|---|
| DIR-D34 | **TECH-01** (`sim.js:3332–3337`: `teach()` sets `learning={id,prog:0}` without stashing the abandoned project or restoring the target's stored progress, unlike natural switching at `2347–2351`) is a **concrete candidate simulation defect**. It gets an execution experiment first (TECH-T1, in SIM-EXP-001). **If confirmed, any fix is a protected simulation-rule change** under its own decision record, and **cannot land until there's a reference-expectation policy** (see DIR-D38), because a fix will change world trajectories and therefore reference results while BASELINE-001 is open. | Director |
| DIR-D35 | **TECH-02** (idea counters measure different things; "their 30th" is a cumulative lineage counter; a local notice can name a different skill from the one advanced) is a **reporting discrepancy**. Wording fix queued for the display layer after FRONTDOOR (stop rule applies; no sim-string edits). | Director |
| DIR-D36 | **Settlement growth:** 25%-of-gap annual approach to food capacity, a radius growing with population, founding enabled by **any** town at ≥85% of target, and **no explicit deduction of founders from the donor town**. Conservation is questionable, not proven. C-X2 is expanded into **GROW-T1** (matched `mature` + `wartorn` replays, settlement and civil stages attributed separately) and **GROW-T2** (synthetic discriminators, including donor loss). No tuning before measurement. | Director |
| DIR-D37 | **LG-05** → **LOAD-T1** (restored snapshot vs serialized state, then paused UI import inspected without steps). | Director |
| DIR-D38 | **New workstream SIM-EXP-001** (Codex, after C-A2, host-free where model-level; UI parts of LOAD-T1 need a window): run in one package the experiments from SIM-INVESTIGATION-001 (CL-010 threshold cases, `designAnimalAt` 13th record, `splitPeoples`) and TECH-AND-GROWTH-PACE-001 (TECH-T1, GROW-T1, GROW-T2, LOAD-T1). Replaces C-X1/C-X2. **Plus a decision this register needs before any sim fix: REF-POLICY-001**, which states how reference expectations may be updated with provenance once a rule change is authorized, separate from BASELINE-001's unexplained mismatch. GPT-6.2 is asked to draft REF-POLICY-001 (G-A5). The Director decides. | Director |
| CL-A6 note | **Cells stage (observed briefly, `5011a3c`):** a lively water scene with varied cells (flagella, cilia, chloroplasts, walls), the player's cell bracketed, and "Planet paused: the cell stage runs on its own time". **No instructions or goal visible.** One tap and arrow keys gave no visible response in a single try (low confidence). Queued for a dedicated Cells playtest later. | Director |

---

## FRONTDOOR-001 candidate received (appended 2026-12-03 11:10 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D39 | F-A1 code-complete at `integration/frontdoor-001` `dc4a540`. H-A2 granted to Freebuff on Codex's H-A1b release. G-A2 starts now (source-only). C-A3 waits for H-A2 release. | Director |
| DIR-D40 | Director's interim review (`CL-A2-INTERIM-FRONTDOOR-REVIEW.md`): **FD-01 (P1 page exception), FD-02, FD-03 must be fixed before C-A3**; FD-04 and FD-05 should be. Fixes are new commits on the same branch; the history isn't rewritten. | Director |
| DIR-D41 | **No re-cut of F-A1: the final list is the 19 items in TEAM-ASSIGNMENTS** (the earlier "now 14" relay meant item 14 was added). Freebuff's five copy-deck adjustments are accepted as listed in `FRONTDOOR-001-IMPLEMENTED.md`. **GO for H-A2 on `67419ab`** as soon as Codex releases H-A1b. FD-01 (still present at `ui.js:107/133` on `67419ab`), FD-02 and FD-03 are fixed first, then captures run against the fixed tip. | Director |

---

## G-A2 audit of `dc4a540` (appended 2026-12-03 11:20 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D42 | G-A2 recorded at `relayed/G-A2-GPT-6.2-FRONTDOOR-AUDIT-dc4a540.md`: containment verified, approval withheld. **All findings accepted.** They're merged with the Director's FD-01…05 into **`FRONTDOOR-001-CORRECTIONS-R1.md`** (R1–R13), with Director choices where reviewers left options (R2 Kill-species arming, R4 largest-landmass definition, R7 unrecorded spans, R9 stricter limit for both). Sequence: corrected successor → G-A2b re-audit → H-A2 captures → C-A3. **H-A2 may still be taken for development rendering**, but the formal capture set runs on the corrected successor. | Director |

---

## Pipeline while Freebuff corrects FRONTDOOR (appended 2026-12-03 11:30 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D43 | **G-A5 (REF-POLICY-001) is unparked** while no FRONTDOOR successor exists. G-A2b keeps priority when one appears. | Director |
| DIR-D44 | **G-A6 VOICE-RESEARCH-001** requested (dossier inventory, voice map, simulation-boundary confirmation, THE-VOICE-002 test battery). | Director |
| DIR-D45 | **SPEC-CONVERSE-001 published.** Hard fence: only `ask()` may change inside `speech.js`; all other exports byte-identical, because `exchange`/`feedback`/`teach`/`voice`/`thoughts`/`leanings`/`understanding` are used by the simulation. VO-04 is re-diagnosed: the honest fallback exists, and the defect is keyword precedence (the `who` rule). | Director |
| DIR-D46 | **THE-VOICE-002 is smaller than assumed:** the contract (`spore2-voice/1`), the grounding prompt ("use only the facts below… say you do not know") and the endpoint hook already exist on canonical. Phase E becomes qualification (G-A6 battery), a safe default endpoint decision, and UX, not new architecture. | Director |

---

## C-A2 release (appended 2026-12-03 11:35 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D47 | C-A2 partially complete at `codex/codex-007-qualification` `a7e7e2e` (release note `director/inbox/C-A2-Codex.md`). The base-pin record on `5011a3c` covers 13 of 40 full-tier suites: 230 passing checks, the 3 known BASELINE-001 failures reproduced, reference planets 62/62. The 19-item kit and before-state matrix are archived. **Real-time Play continuation after pointer import passed in all 6 fixture runs.** This answers ACCEPTANCE-STATE-001 §3's `__runSteps` caveat, pending GPT-6.2 verification (it doesn't close QA-002-SAVE by itself). The remaining 27 suites and incomplete before-states resume after H-A3. | Director |
| DIR-D48 | **H-A1b released → H-A2 belongs to Freebuff now.** Development rendering for CORRECTIONS-R1 may start. Formal captures run on the R1 successor SHA after G-A2b. | Director |

---

## Freebuff H-A2 report on `f9c6f48` (appended 2026-12-03 11:40 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D49 | `f9c6f480` host results (both viewports; item-14 Switch path; live Close-up; tray count; Danger dialog for wipe; item-13 UI import; real-time continuation 149→151 at ×4; `t_loadorder` 5/5; base `5011a3c` before-captures) are **valid evidence for that exact pin**. **It is not the R1 successor:** a source check shows **R1 (`deepYears` scope, `ui.js:107/133`) still open**, and no long-press (R11) or largest-landmass framing (R4) found. R10's welcome line is present. Formal captures and C-A3 wait for one SHA that closes R1–R13, plus G-A2b. | Director |
| DIR-D50 | **Numbering:** the report labels the tray "items 9/10" and Danger "item 6". In the 19-item specification the tray is **item 6**, template grammar is **item 9**, technology wording is **item 8**, and Danger is **item 11**. The R1 implementation record and release note must use the original numbering (auditor's requirement). | Director |

---

## REF-POLICY-001 decision (appended 2026-12-03 11:50 CST)

Archived unmodified at `audit/ref-policy-001` `f69836d` (zip sha256 `6a82234f…70e2`).

| ID | Decision | Authority |
|---|---|---|
| DIR-D51 | **REF-POLICY-001 adopted as written**, including: separate authorization of a rule change and of any expectation change; staged workflow A–F (register → freeze base and oracle → rule-only candidate → causal discriminator with matched base / candidate / reverted-control → expectation proposal → separate expectation-only commit); distinct reference classes (physical ranges, knockout criteria, deterministic hashes, safety invariants, fixture/oracle changes); mandatory refusal conditions; `REFERENCE-CHANGE-TEMPLATE.md` required for every change. | Director (DELEG-001) |
| DIR-D52 | **BASELINE-001 stays OPEN / NO-RECUT.** Any candidate that changes the measured `mature` ten-year digest (`58b00dc47b11db82` observed; `1738def7c7ddf5d5` committed) is **held from production acceptance**, even if it happens to match an old value. Isolated experiments stay permitted. | Director |
| DIR-D53 | **Consequence acknowledged and acted on:** TECH-01, settlement pacing and any simulation fix serving the owner's evolving-technology vision are gated on BASELINE-001. **BASELINE-RESOLVE-001** is therefore opened as a priority workstream, after C-A3 for host use: Codex reproduces the historical diagnostic at the pins REF-POLICY-001 §5 names (`b11e7f9a…`, `b63eb2ea…`), recording resolved inputs, every RNG stream at open, switches, first annual stages and final state, and compares against the preserved `91170885` state trees to locate the earliest divergent field and year. GPT-6.2 then analyses the cause and tests a counterfactual. **If the historical evidence can't be recovered**, provenance is recorded as unresolved and the Director decides a prospective new oracle under a separate protected-policy record, never by quiet recut. | Director |
| DIR-D54 | **C-A2 evidence review adopted.** The real-time Play continuation caveat is **closed within the six reviewed scenarios** (ACCEPTANCE-STATE-001 §3). QA-002-SAVE remains open. 27 suites remain unrun. The primary RNG digest, `?nostart` and browser-cleanup limitations are recorded. **The C-A3 kit must incorporate R1–R13** (CORRECTIONS-R1) as well as the 19 items. | Director |

---

## Codex budget plan (appended 2026-12-03 11:55 CST)

Codex reports about 13% of its 5-hour session budget left.

| ID | Decision | Authority |
|---|---|---|
| DIR-D55 | **Codex spends nothing until C-A3.** C-A5 (SIM-EXP-001), C-A6 (BASELINE-RESOLVE-001) and the remaining C-A2 suites wait for a fresh budget window. | Director |
| DIR-D56 | **C-A3 is split by who must run it.** **C-A3-core (Codex):** only what needs Codex's real-GPU host and independence: (1) model tier + reference suite on the R1 successor vs `5011a3c`, same commands as C-A2, BASELINE-001 reproduced exactly; (2) zero page exceptions over 10 minutes at 1400×850 and 400×850, including the R1 lineage-archive path; (3) `living`/`settled`/`mature` round trip through the UI with real pointer events, both import forms (R9, item 13); (4) the item-14 3D Switch/Stay path on GPU. **C-A3-visual (Claude, own container):** copy, layout and item-completion checks for the other items and R-rows, against the COPY-DECK and CORRECTIONS-R1, at both viewports, with screenshots. Codex's verdict on the core is still required for merge. Claude's visual report never substitutes for it. | Director |
| DIR-D57 | If Codex's budget refreshes before the R1 successor is published, run full C-A3 as originally specified. If C-A3-core can't finish, Codex stops at a clean point, publishes what ran, and resumes in the next window. Partial runs are reported as partial. | Director |

---

## Independent release and our own cell stage (appended 2026-12-03 12:00 CST)

Owner statements, 2026-12-03 11:17 CST: *"I actually want to design our own cell stage. I'm looking more towards
independent release instead of collaboration with others so we should probably take that into consideration."* Plus
answers to four Director questions.

| ID | Decision | Authority |
|---|---|---|
| OWN-REL-1 | **Target is independent release.** This supersedes the earlier goal of giving the work to Planetary Life's developer. | **Owner** |
| OWN-CELL-1 | Cell stage: **one cell you steer, then a colony you guide.** | **Owner** |
| OWN-CELL-2 | **Strong carry-over** of cell-stage chemistry and parts into the lineage's starting body plan and limits. | **Owner** |
| OWN-CELL-3 | **Kingdom emerges from how a cell eats** (photosynthesis / absorption / engulfing), not from a fixed switch. | **Owner** |
| OWN-REL-2 | Start the originality audit now, and plan a new title. | **Owner** |
| DIR-D58 | "Spore 2" is a **working name only**. "Spore" is a third-party trademark. The Director will propose original title candidates for owner choice before any public material. | Director |
| DIR-D59 | `DESIGN-CELL-STAGE-001.md` (concept, draft 1) published for owner review. The current coat-sets-kingdom rule (labelled "as in Planetary Life" in `cells.js`) is **to be retired** by our design. No implementation until the spec is approved. | Director |
| DIR-D60 | **G-A8 ORIGINALITY-AUDIT-001** requested from GPT-6.2 (read-only). Priority: G-A2b > G-A8 > G-A6. The audit maps; a qualified IP lawyer should review before launch. | Director |

---

## VOICE-RESEARCH-001 dispositions (appended 2026-12-03 12:10 CST)

Archived unmodified at `audit/voice-research-001` `7946690` (zip sha256 `264e780b…2c9d`). Mode: source research;
tests unrun.

| ID | Decision | Authority |
|---|---|---|
| DIR-D61 | **CONVERSE-001 amended, narrowly** (auditor's caution respected): C7 transcript keyed by stable individual identity (finding 4); C8 single logical submission (finding 6); C9 the minimum external-endpoint safety needed for its existing acceptance #5 (bounded wait, stale-reply drop, malformed-reply rejection, built-in fallback). The fence widens to **every byte outside `ask()`**, including private helpers and `lost()` (finding 8). Acceptance #1 now defines the **permitted memory delta**: existing `Lives.spoken()` records only (finding 9). | Director |
| DIR-D62 | The full external-voice redesign (findings 5 and 7 beyond C9) stays in **THE-VOICE-002**. Its 38 proposed qualification cases and the 25 matcher regression cases are adopted as the test inventory (matcher cases → CONVERSE C4 acceptance; the 38 → Phase E). | Director |
| DIR-D63 | **Phase E pre-decisions recorded as open**, to be decided before Phase E implementation: (a) identity envelopes for folk, followed lives and named Persons (finding 1); (b) epistemic scope: community records and beliefs aren't personal memory or objective truth (finding 3); local counters aren't biography (finding 2); (c) external-data consent: the player must explicitly agree before a dossier is sent to any endpoint; (d) the observational-memory contract. | Director |
| DIR-D64 | Priority correction for GPT-6.2: **G-A2b now (`6290d62`)**, then G-A8 (originality), then G-A7 when C-A6 evidence exists. | Director |

---

## R1 successor check (appended 2026-12-03 12:20 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D65 | `6290d62` has **one P1 regression (FD-R1-01: Peoples Technology throws `z is not defined` and renders empty)** and **one incomplete row (FD-R1-02: R8 not on the Peoples feed)**. Freebuff fixes both as **revision 1a** on the same branch before formal captures. GPT-6.2's G-A2b may continue on `6290d62` and then review the 1a diff. No other scope changes. | Director |
| DIR-D66 | `TITLE-CANDIDATES-001.md` published: shortlist Tellura (recommended), Tellworld, Why the World, Kindred Sea, Firstlight. Quick web checks only, **not** trademark clearance. The owner chooses. A rename is its own candidate after counsel review. | Director |

---

## G-A2b and codename (appended 2026-12-03 11:35 CST)

| ID | Decision | Authority |
|---|---|---|
| DIR-D67 | G-A2b recorded (`relayed/G-A2b-…-6290d62.md`): containment satisfactory (185 canonical files byte-identical; `insight.js` the only new non-frontdoor source change, display-only), approval withheld. **All findings accepted and merged into revision 1a, final list** (1a-1…1a-6) in `FREEBUFF-RELAY-CONSOLIDATED-001.md`. No parallel register. Next audit is G-A2c on the 1a SHA. | Director |
| DIR-D68 | Owner's "Second Spore" → **internal codename only**. Public title stays undecided (Tellura recommended; joke-preserving alternatives added). | Director (owner idea) |

| DIR-D69 | **SPEC-DESIGNER-001** published (sibling choice for `ends` only; editor-side categorical list; indices, costs, validator, formats unchanged; GPT-6.2's experiment as acceptance). **C-A3-visual** checklist published as a runnable script (`c-a3-visual/run_visual.py`). Dry run on `3d8ad7a`: 30 checks, 4 FAIL (R3 Cells clipped at both widths, now **1a-7**; R8 people prefix and "Built a harbour", already 1a-2), 2 MANUAL. | Director |
| DIR-D70 | Revision 1a final `9237a9d` received (1a-1…1a-6 reported closed; protected files untouched). Director's C-A3-visual run on it, including DPR 2: **1a-7 (Cells clipped) still open; new 1a-8 ("within reach at 100%" wording)**. Both are a small follow-up commit. G-A2c audits `9237a9d` now, then the small diff, so the cycle doesn't restart. The checklist's people-prefix check is narrowed to town lines (deck scope). | Director |


---

## G-A2c and ORIGINALITY-AUDIT-001 (appended 2026-12-03 12:05 CST)

Records: `relayed/G-A2c-and-G-A8-GPT-6.2-summary.md`; audit archived at `audit/originality-audit-001` `64cdcec`
(body sha256 `7dd4269d…2ba3`).

| ID | Decision | Authority |
|---|---|---|
| DIR-D71 | `44848f8` closes 1a-7/1a-8. Director's C-A3-visual dry run: **30/30 pass** (DPR 2 included). G-A2c: containment satisfactory, 1a-1…1a-8 confirmed at source, **two residuals → 1a-9, 1a-10**, as one last small commit. Formal acceptance withheld until then. | Director |
| DIR-D72 | **Originality audit adopted as the release-readiness map.** The simulation stays (ideas and mechanics shared at a general level are not the risk). The work targets **named expressive surfaces**. **Historical source comments that credit Planetary Life are preserved**, never erased (provenance honesty). | Director |
| DIR-D73 | **Originality becomes a requirement inside existing work, not a separate rewrite** (auditor's recommendation): **DESIGNER-001 stays the narrow UI fix**, but a later **DESIGNER-002** redesigns the organism designer's composition, art and interaction as our own (OR-03). The **New Game screen** gets an independent redesign as a FRONTDOOR follow-up, **NEWGAME-001**, after FRONTDOOR merges (OR-02). The **cell stage** redesign (DESIGN-CELL-STAGE-001) already replaces the coat rule and **re-derives the colony threshold from our own design** instead of the attributed 10 (OR-05; any rule change follows REF-POLICY-001). Living Globe and One Camera specs gain an originality note (OR-04). | Director |
| DIR-D74 | **POWERS-REVIEW-001** (later, read-only, GPT-6.2): comparison matrix of our artifacts and powers (names, costs, effects, presentation) against public Planetary Life material (OR-06). Rename and redesign the **expression**. Any value change goes through REF-POLICY-001. | Director |
| DIR-D75 | **THIRD-PARTY-NOTICES-001** (Freebuff, documentation, after FRONTDOOR): a notices register and asset/dependency manifest (three.js version and notice, OFL notices and exact font sources, favicon provenance, every image/audio/model/fixture), with source, licence, modifications and hash (OR-09, OR-10). Persisted identifiers (`spore2` keys, design marker) are **not** blanket-renamed; public strings are renamed later in the title candidate, with save migration preserved (OR-08). | Director |
| DIR-D76 | Before any public release: a formal trademark search (classes 9 and 41) and **counsel review** of the release candidate with this audit as the map. "Second Spore" stays internal (auditor concurs). Human authorship and AI-assistance records are kept for counsel. | Director |
| DIR-D77 | **G-A9 POWERS-REVIEW-001** and **G-A10 CELL-SCIENCE-001** requested (GPT-6.2 idle until the 1a-9/1a-10 diff). **SPEC-NEWGAME-001** (draft 1) published: "opening a new record" flow (Choose a star · Build a star system · How will you shape it?), our own terms (Steward / Unbound; Settled / Restless; Milestones), identical `__newGame` arguments, preview must equal the generated system or fall back to "Surprise me". Implementation after FRONTDOOR merges. | Director |
| DIR-D78 | `e2e2405` (1a-9 framing generation guard, 1a-10 prerequisite reasons) received. 3-file diff, protected files untouched, Director visual pass **30/30** including DPR 2. **Candidate for formal qualification = `e2e2405`**, subject to G-A2d (diff audit). Then formal captures, H-A2 release, C-A3-core + C-A3-visual on `e2e2405`. | Director |

| DIR-D79 | **G-A2d: `e2e2405` approved for formal qualification** (record `relayed/G-A2d-…-APPROVED-FOR-QUALIFICATION.md`; 3 files +20/−5, no protected files). **GO: Freebuff formal captures on `e2e2405` → H-A2 release → C-A3-core (Codex) and C-A3-visual (Claude) on `e2e2405`.** The auditor's extra 1a-9 coverage cases (finder results, breadcrumb travel, keyboard activation of view buttons, history/event navigation must each cancel a pending auto-framing) are **assigned to Claude's C-A3-visual** to preserve Codex budget. Full integration approval waits on the qualification evidence. | Director |
| DIR-D80 | C-A3-visual navigation cases on `e2e2405` (`C-A3-VISUAL-NAV-e2e2405.md`): finder **PASS**, breadcrumb **PASS**, keyboard view-button **PASS**, history/event **INCONCLUSIVE** (no camera-moving event path triggered). The history case moves to C-A3-core as a targeted check if a camera-moving event route exists. Otherwise it's recorded as a known coverage limit at merge. | Director |
| DIR-D81 | **F-B0 completed by the Director** (Git analysis only; `F-B0-LIVING-GLOBE-DRYRUN.md`): the M5 stack `13f407c` merges **cleanly** into both `5011a3c` and `e2e2405`; no protected files in its delta. Four files overlap semantically with FRONTDOOR (`vis3d-loader.js`, `index.html`, `frame.js`, `frame.css`), and their checks are added to LIVING-GLOBE-001 acceptance. Phase B = one merge of `13f407c` onto the FRONTDOOR merge commit. F-B0 removed from Freebuff's queue. | Director |


---

## POWERS-REVIEW-001 dispositions (appended 2026-12-03 13:40 CST)

Archived unmodified at `audit/powers-review-001` `a245f88` (report sha256 `cc021f31…f1aa2`, matching).

| ID | Decision | Authority |
|---|---|---|
| DIR-D82 | **"World Interventions" adopted as our intervention design direction** (working label). Interventions are organized by the causal question the player wants to address (Geology · Atmosphere · Ecology · Evolution · Society · Planetary defense), with map overlay, expected effect and uncertainty, scope, and the **recorded consequences linked to Why? and history**. It fits the product promise (DIR-D09) and is distinctively ours. **Renaming alone is not enough** (auditor). | Director (DELEG-001) |
| DIR-D83 | **INTERVENE-001 (presentation first)** queued after FRONTDOOR, NEWGAME-001 and DESIGNER-001: independent names, icons, copy, layout and effect overlays over the **existing** rules. All 23 unlock IDs and 14 artifact IDs stay as stable keys. Costs, effects, slot counts, RNG and saves unchanged, including the `aid` → `gift` migration. **First renames, by exposure:** Meteor shield, Heater/Cooler, Mutation and Growth boosters/dampers, Energy collector, slot expansions. Acceptance = POWERS-REVIEW-001 §5. | Director |
| DIR-D84 | **The economy redesign is deferred and separate** (passive energy collector and expandable slots vs. a discovery-rewarding or upkeep-based budget; event-based defense instead of a placed global shield). It needs its own design record, then REF-POLICY-001 for any value change. **Distinctively ours, to feature:** omens, dreams, gifts of nature, town-level events and the cause ledger. | Director |

---

## CELL-SCIENCE-001 dispositions (appended 2026-12-03 12:20 CST)

Archived unmodified at `audit/cell-science-001` `ea08afc` (report sha256 `944df07b…24da`, matching the auditor's).

| ID | Decision | Authority |
|---|---|---|
| DIR-D85 | **CELL-SCIENCE-001 adopted as the scientific basis of DESIGN-CELL-STAGE-001.** Concept revised to **draft 2** (draft 1 preserved at `a5ac778`). The owner's pillars OWN-CELL-1…3 are unchanged. Kingdoms are presented as **plant-like / fungus-like / animal-like trajectories** (functional analogues, not taxonomy). | Director (DELEG-001) |
| DIR-D86 | **Commitment rule:** rolling, recency-weighted **assimilated-energy** shares across generations (no meal counts; starvation yields no share), **plus** inherited working machinery, **plus** sustained reproduction; hysteresis against flicker. Commitment before stage exit is a **declared game rule**. Capabilities outside the committed line are **never erased** at hand-off. Ledger records measured values at the moment of commitment. | Director |
| DIR-D87 | **No "earned by use" parts.** Parts arrive as heritable variation via the daughter choice (selection hint, not intent). The main route to light machinery is an **endosymbiosis event** (an engulfed phototroph kept, not digested). Walls hinder engulfing. The eye-spot is never a plant gate. Transporters, not Golgi, absorb. Organelle numbers are labelled game values. | Director |
| DIR-D88 | **Colony = heritable attachment, not a count.** Milestones: connected → viable together → group reproduction → division of labour (measured benefit and cost) → hand-off. Colony shape (compact vs open) affects interior access. **Exit size floor chosen by calibration** among candidates 8/16/32/64 against the milestones. Not borrowed, not chosen to differ from 10. "Two jobs" is a declared game rule. | Director |
| DIR-D89 | **CS-01…CS-12 seed the acceptance tests** of SPEC-CELL-STAGE-001. A **calibration experiment** (Codex, after its higher-priority queue) selects the size floor and commitment window. Any value touching simulation state follows REF-POLICY-001. Job allocations carry over as "starting functional investment", not tissue percentages. No existing save is silently migrated. | Director |
| DIR-D90 | **Scope:** chemosynthesis/vent worlds deferred as a separate future decision. Abiogenesis/prokaryote play is out of scope. Player-facing wording follows CELL-SCIENCE-001 §8 (the fantasy line was rewritten; no consciousness or "first life" claim). G-A10 closed. FRONTDOOR qualification unaffected. | Director |

| ID | Decision | Authority |
|---|---|---|
| DIR-D91 | **Freebuff formal captures accepted** (`10b3ed6`, evidence only, candidate SHA unchanged); **H-A2 released to Codex**. **Director C-A3-visual formal pass on `e2e2405`: 30/30, both manual items PASS** (°F en-US / °C en-GB; harbour preserved). Residual "built a storage pits" = **FD-POST-01**, display-only, pre-existing log wording, **not a blocker**; fixed first after merge. **Merge decision now waits only on Codex C-A3-core** (plus its history/event check) and a GPT-6.2 review of the formal evidence. | Director |
| DIR-D92 | **G-A2e (formal evidence audit) received**, archived unmodified at `relayed/G-A2e-…` (sha256 `cddec55a7fe2322f…`): **no new merge-blocking defect; DIR-D91 and the FD-POST-01 deferral accepted.** Three accounting clarifications applied as a dated correction to `C-A3-VISUAL-FORMAL-e2e2405.md` (28 PASS + 2 MANUAL; recent-events label = ledger total, panel ≤20 rows; navigation evidence on `e2e2405` supersedes `44848f8`). FD-POST-01 acceptance tests = the auditor's 4-row table; raw ledger text untouched; narrow rule, no general plural detection. History/event case: if Codex finds no camera-moving event route, record **not applicable**. Candidate stays frozen; merge waits on C-A3-core and final review. | Director |
| DIR-D93 | **GPT-6.2 project-health audit adopted** (archived unmodified at `relayed/GPT-6.2-PROJECT-HEALTH-AUDIT-2026-12-03.md`). Adopted protocol: (1) one active integration candidate, frozen once approved; (2) the Director publishes acceptance tests and protected boundaries **before** coding; (3) **developer preflight** before any audit (base/candidate SHA, file manifest, protected-file comparison, acceptance checks run, controls where relevant, limitations, explicit audit request); (4) incremental audits for reviewed successors, with full regression per the existing gate policy; (5) Codex reserved for execution, hardware and controlled experiments; host-free source/research/evidence review goes to GPT-6.2 or Claude; (6) **SESSION-STATE.md is the single live authority**, other files are specs/history (stale ACTIVE-DIRECTIVES host line fixed); (7) severity P0 stop / P1 block merge / P2 Director+auditor disposition / P3 track / evidence gap = qualify the claim, never a pass; (8) product tests after each integration milestone (10-minute discovery, 30-minute engagement, return test), **with the Owner as the primary player**; (9) progress measured in merged player-facing improvements. No new research until FRONTDOOR is resolved. **LIVING-GLOBE is protected as the next candidate**; the originality backlog fits around it, not ahead of it. | Director |
| DIR-D94 | **Freebuff process feedback and auditor response adopted.** (1) Freebuff's **Developer Preflight Checklist** (owner-held artifact, 2026-12-03) is the required preflight format from FD-POST-01 on, including the formatter table test and child-rect layout assertion. (2) **Executable acceptance:** each acceptance line in a Director spec must have a check that prints PASS/FAIL; the auditor checks the harness, not re-derived behaviour. (3) **Audit tiers** Lightweight / Standard / Comprehensive, chosen by risk; mandatory gates are not waived. (4) **Candidate shape:** future candidates cover one surface each. **LIVING-GLOBE stays one candidate** (connected M2–M5 architecture is not split by line count, per auditor), but its qualification is divided into independently reviewable **work packages**, each with its own assertions, and the four FRONTDOOR overlap files form their own package. (5) **"Done" = merged.** A P1-free candidate gets a time-boxed disposition, and P2/P3 items move to a follow-up ledger instead of holding the merge. (6) **Owner play session immediately after each merge** with a short note sheet; findings feed the next candidate's scope, not a new standing document. | Director |
| DIR-D95 | **3:30 PM session directives.** Codex: finish C-A3-core on `e2e2405` (checkpoint first). GPT-6.2: final disposition when evidence lands; meanwhile a host-free, Lightweight draft of LIVING-GLOBE qualification work packages (preparation for the next candidate, not new research). Freebuff: commit the preflight checklist as a doc; prepare FD-POST-01 on `candidate/fd-post-01` from `e2e2405` with source edit and a pure-Node formatter table test only (no browser or server while Codex holds the host), held until the merge decision. FRONTDOOR is a fast-forward candidate (18 ahead, 0 behind), so a branch from `e2e2405` stays valid after merge. | Director |
| DIR-D96 | **LIVING-GLOBE qualification packages adopted** as the acceptance structure for Phase B (archived unmodified at `relayed/GPT-6.2-LIVING-GLOBE-QUALIFICATION-PACKAGES.md`): one candidate, six packages LG-Q1…Q6, checks LG-01…LG-57, executed in the auditor's order. Amendments: (a) **run-once rule binding**: one execution on the qualifying SHA may satisfy several check IDs, and Codex plans its runs by execution batch, not by package; (b) **LG-01…06 close by source review plus Freebuff's preflight** before any Codex time is spent; (c) LG-54 phone-class hardware evidence = **the Owner's own phone**, which also serves as the Owner play session (DIR-D94); (d) visual quality judgments (LG-33, LG-56) stay labelled MANUAL, with no invented pixel thresholds; (e) NOT RUN / INCONCLUSIVE never earn credit. Inventory correction accepted: 11 new model suites + 1 browser suite (`v_locked_orbit`, browser tier) + modified `t_rendered_frame`. Rebased on the actual FRONTDOOR merge SHA when it exists. | Director |
| DIR-D97 | **FD-POST-01 prepared and verified at source by the Director**: `candidate/fd-post-01` `44d39ae` (code `59894be`) changes one line of `frontdoor.js` plus docs; 13-check table PASS, with a valid control (fails exactly the lowercase case on `e2e2405`). Held for a **Lightweight** audit after the merge. Single-word plurals ("built a granaries") stay unfixed = **P3, tracked as FD-POST-02**, not in scope. Integration head `afc5fd6` adds only `AI-COLLABORATION/` docs over `e2e2405` (verified), so **the merge target is `afc5fd6`, code-identical to the qualified `e2e2405`**. | Director |
| DIR-D98 | **C-A3-core received** (`codex/codex-007-qualification` `0a90a73` checkpoint, `341ed83` report; host released). **No P0/P1.** Invariance PASS: matched full reference 62/62 on both pins with identical measurements; 8 matched model suites PASS; BASELINE-001 identical on both pins (inherited, open, no recut); 10-minute zero-error runs at both viewports; fixture round trips; GPU Switch/Stay; real-death lineage soak. History case **N/A** (no camera route). **New P3 → FD-POST-03:** desktop editor Devolve shifts 7.5 px when switching plant components (editor.js not changed by FRONTDOOR; check whether pre-existing). **Codex GAPs, qualified per DIR-D93 (no pass credit claimed for Codex):** items 3, 4, 8, 10, 15, 16 have exact-pin evidence from Director C-A3-visual / nav cases and Freebuff's formal captures; remaining unexecuted sub-cases (full-tier suite sweep remainder, long-press, Kill-path confirm, import size boundary, toast overlap matrix, full grammar matrix, Atlas full sign-off) are **evidence gaps on a presentation-only diff with protected files verified identical (G-A2d)** → logged as post-merge verification list FD-VER-01, run in Codex's next window. **Director disposition: MERGE**, conditional on GPT-6.2 final disposition. Method: `--no-ff` merge commit of `integration/frontdoor-001` `afc5fd6` (20 ahead, 0 behind `5011a3c`; code identical to `e2e2405`) into `main`. **Rollback:** `git revert -m 1 <merge>`; no save schema change, so saves remain compatible in both directions. | Director |
| DIR-D99 | **FRONTDOOR-001 MERGED.** G-A2f APPROVED FOR MERGE (archived unmodified). `main` `5011a3c` → **`9c17548`** (`--no-ff` merge of `afc5fd6`; game source verified identical to `e2e2405`). **Rollback:** `git revert -m 1 9c17548`. **Canonical smoke check PASS:** 1400×850 and 400×850 DPR 2, Start → welcome → ×64 for 20 s → Globe/Close-up/Map, zero page errors, world advanced (evidence `smoke-d1400.png`, `smoke-p400.png`). Smoke observation for the Owner session: at phone width the Next card overlaps a green event banner (**FD-POST-04, P3, provenance unclassified**). FD-POST-03 provenance stays unclassified until a matched base comparison (auditor). FD-VER-01 is not passed and runs in Codex's next window. The FRONTDOOR exception sets **no precedent** for LIVING-GLOBE's lifecycle gates. Next: Owner play session on `main`; FD-POST-01 Lightweight audit; LIVING-GLOBE prep. | Director |
| DIR-D100 | **FD-POST-01 MERGED** after a single Lightweight audit (APPROVED, archived unmodified). `main` `9c17548` → **`ddc9503`** (`--no-ff` merge of `44d39ae`; only game file changed: `frontdoor.js`). Rollback `git revert -m 1 ddc9503`. Smoke PASS at both viewports, zero page errors. Preflight prose miscounted the control (11 PASS / 2 FAIL is correct; raw log right), non-blocking. FD-POST-02/03/04 open. First small candidate under DIR-D93/D94 closed in one audit cycle. | Director |
| DIR-D101 | **Owner play session findings → PHONE-FIT-001**, the next candidate, **ahead of LIVING-GLOBE prep** (`SPEC-PHONE-FIT-001.md`): PF-01 time panel blocks Why?/taps (**P1**), PF-02 tool pop-up drifts out of its box (P2), PF-03 organism panel can't reach Close/Evolve (**P1**), PF-04 = FD-POST-04 folded in. Executable checks PF-A1…A9 with a required negative control on `ddc9503`; Standard audit; **Owner re-checks on his phone before merge**. **THIRD-PARTY-NOTICES-001** (`candidate/third-party-notices-001` `5367bbd`, docs only, 10/10 + 3 tamper controls) → GPT-6.2 Lightweight audit. Its findings: stale root `Spore 2 Planet Lab.zip` → removal candidate (REL-01, later, by commit, reversible); runtime Google Fonts → **self-host before public release** (REL-02). | Director |
| DIR-D102 | **THIRD-PARTY-NOTICES-001 MERGED** (Lightweight APPROVED as an internal inventory, not legal clearance; archived unmodified). `main` `ddc9503` → **`61b09cd`**, docs only (no game file changed). Rollback `git revert -m 1 61b09cd`. **REL-03 adopted** (P3, before public release): reword the "all other code original" and favicon-provenance claims as "no additional third-party components identified in the reviewed scope; favicon provenance pending", and qualify the fixed font-request count and the URL scan's scope. **PHONE-FIT-001 spec amended in full per the auditor's review** (Amendment A: both Why? controls required present in both panel states and opening the right subject; real touch scrolling; organism card (Mark line/Evolve/Close, `ui.js:122–127`) tested separately from the editor (Evolve/Devolve); clipping-aware toolbar test with no accidental terraform; active 10-minute run; INCONCLUSIVE rather than tuned controls). | Director |
| DIR-D103 | **Owner screen recording (iPhone, Safari, GitHub Pages) → PHONE-FIT-001 Amendment B.** New findings: **PF-05 P1** (lifting after a pan opens the tile/organism card), **PF-06 P1** (invisible layer makes a dead zone between time panel, Layer/Key and +/−), PF-07 P2 (long press selects UI text, iOS callout), PF-08 P2 (toasts hidden behind Next card/breadcrumb), PF-09 P3 (tool rail covers Tools button). Checks PF-A10…A14 added. **WebKit iPhone profile at 430×932 is required** alongside Chromium. Recording committed at the Owner's request (re-encoded for the 100 MB limit) under `evidence/owner-iphone-2026-12-03/` with contact sheets. GitHub Pages is now live from `main` (Owner enabled), so `main` is publicly playable; Pages goes off before public-title work (REL-04). | Director |
| DIR-D104 | **PHONE-FIT-001 `1f322af` returned** (`PHONE-FIT-DIRECTOR-CHECK-1f322af.md`). Scope is clean and PF-01 is fixed on a fresh load, but **new P1 PF-R1**: once an event line appears, the collapsed clock row grows to about 580 px, pushing Pause off-screen left and the event's Why? off-screen right (430×932, 390×844). The checks ran before any event existed. Resubmission requires event-present checks plus viewport-bounds assertions. P2s: Next card clips its third line and the pill overlaps text; pale strip at the bottom. Owner recheck waits for the fix. **LIVING-GLOBE LG-Q1** (`candidate/living-globe-001` `bbc8a5b`, merge onto `ddc9503`, docs-only distance from `61b09cd`) is **held for audit until PHONE-FIT merges**; it will then be re-merged onto the then-current `main`. Freebuff's `candidate/third-party-notices-001` rebase `07aa458` is **obsolete**: notices already merged as `61b09cd`. The branch stays as a record. | Director |
| DIR-D105 | **PHONE-FIT `ca1d538`: PF-R1 verified fixed; returned once more for PF-R2 (P2)**: the event line's Why? opens a different subject (Rain → "Global mean temperature"). Freebuff establishes provenance on the base with a matched event; fix in this candidate either way (PF-A2), with a check that compares the line's subject to the sheet's subject. P3: Next-card clamp cuts the last line (fade or "more" instead of a half line). **Codex results received** (FD-VER-01, C-A6, C-A5), but **its evidence links are local Windows paths, not pushed**: nothing counts until it's committed. FD-POST-03 = pre-existing scrollbar width change made visible by FRONTDOOR (stays P3). FD-POST-04 worsened on main and is folded into PHONE-FIT PF-08. **Knockouts 30/16 on `9c17548`: provenance open.** The Director's quick tier is identical on `5011a3c` and `9c17548` (4/4 each); the full tier timed out on the Director's 2-core machine (no result, no credit). Codex runs the matched full tier on both pins. C-A6: cause not located, BASELINE-001 OPEN / NO-RECUT → GPT-6.2 G-A7. C-A5 confirms **TECH-01** (idea switch loses progress) and **founding does not deduct donor population** → GPT-6.2 drafts SIM-FIX-001 under REF-POLICY-001 (no implementation yet). | Director |
| DIR-D106 | **PF-R2 provenance settled at source:** `story.js` is identical on base and candidate. Its candidate lines for Plant cover and Rain on land are hard-wired to the temperature subject (pre-existing since `5011a3c`). **Split out as WHY-SUBJECT-001** (`SPEC-WHY-SUBJECT-001.md`, `story.js` only, Lightweight audit), the next small candidate after PHONE-FIT. PHONE-FIT PF-A2 is satisfied when the tap opens the subject Story assigned (`__story.sub` = `__lastWhy.sub`). PHONE-FIT now needs only the Next-card clamp P3 (optional) before the Owner's iPhone test. | Director |
| DIR-D107 | **G-A7 and SIM-FIX-001 draft adopted as direction** (archived unmodified). **BASELINE-001:** the Director adopts the **prospective-reference path** in principle (`REF-CHANGE-BASELINE-001`, closure language as the auditor drafted it; historical provenance stays unresolved; `fate_hash_cause.js` result "CAUSE NOT CONFIRMED" preserved). **Not authorized yet.** Three gates: (1) Codex pushes the C-A6 package; (2) Codex reproduces the digest on current `main` with the unchanged oracle; (3) GPT-6.2 formal G-A7 disposition. Then a separate protected-policy decision under DIR-D53 authorizes an expectation-only commit to the three assertions (`t_herds`, `t_knowhow`, `t_towns`), revertible. **SIM-FIX-001** = two sequential rule candidates, A then B, each with matched base/candidate/reverted control and first-divergence capture, **both after BASELINE resolution**. Decisions: **A applies to all `teach()` callers** (one state contract for autonomous and player-assisted research); no rate, threshold or cap changes; checks SF-A01…A14 adopted. **B:** first settlement unaffected (no fictional donor); insufficient donor → no founding and no mutation; donor = deterministic choice among eligible same-lineage towns (most-full first, lowest id on ties, no new RNG draws); `OFF_TOWNS` path unchanged. **The founding party size is deferred to SPEC-SIM-FIX-001B**, after A merges, and must be justified from the existing model, never tuned to a reference outcome. Checks SF-B01…B16 adopted. Knockout 30/16 provenance stays separate (Codex matched full tier). | Director |
| DIR-D107a | Clarification (from GPT-6.2): "most-full" in SIM-FIX-001B donor selection means the **highest population-to-food-target ratio** (relative fullness, not absolute population); lowest id breaks ties. | Director |
| DIR-D108 | **HYPER-AUDIT-001. BASELINE-001 is a runtime difference: the DIR-D107 prospective recut is withdrawn.** Under Node 24.23.0 on Linux, `t_herds`, `t_knowhow` and `t_towns` reproduce the committed `1738def7c7ddf5d5` on `main` `61b09cd` and on base `5011a3c` (PASS). Node 22 gives `944bcbfc8807cddb`; Codex's Windows/Node 24.22.x gives `58b00dc47b11db82`. **No expectation will change.** New small candidate **GATE-RUNTIME-001** (test infrastructure only): pin the reference Node, print and check the runtime, report a mismatch as ENV-MISMATCH (not run, no pass credit) instead of FAIL; the same for missing tools (acorn). Codex isolates the OS-vs-patch cause. **PF-10 added to PHONE-FIT** (periodic rewrites must skip while `fingerBusy()`, per the project's 2026-11-14 iPhone rule). CALIBRATION-001 (the never-built build 108) is queued after SIM-FIX A/B. The direction rebalance goes to the Owner for confirmation. | Director |
| DIR-D109 | **GPT-6.2 HYPER-AUDIT-001 review adopted** (archived unmodified). **BASELINE-001 evidence completed** (`BASELINE-001-RUNTIME-EVIDENCE.md`): Node 24.23.0 Linux reproduces `1738def7c7ddf5d5` on both pins with a fresh-process repeat, and **Node 24.22.1 Linux passes too** (same V8 as Codex's failing Windows run), so the Windows difference is OS or checkout, not the Node patch. **SPEC-GATE-RUNTIME-001** adopted with GR-A01…A12, exit codes 0/1/2, ENV-MISMATCH decided before execution only, mixed suites keep their behavioural assertions. Queued **after PHONE-FIT, before WHY-SUBJECT-001**. The closure record is written at merge. **PF-A15 strengthened** (Amendment D). **CALIBRATION-001** structure adopted: CAL-01…07 (evolution, ecology, technology, demography, politics/war, historical pace, integrated); target categories (hard invariants / scientific / historical analogue / game-design (Owner-approved) / exploratory); 50-seed batches after an engineering pilot, up to 200 where tails need it; a reserved validation seed set; natural-origin worlds for development times; explicit denominators; censored runs kept. Runs after SIM-FIX A/B. No numbers chosen yet. | Director |
| OWN-DIR-1 | **Owner (2026-12-03 22:20 CST): the Director assesses and chooses the order; the one requirement is no stagnation.** | Owner |
| DIR-D110 | **Anti-stagnation rules.** (1) **Two lanes in parallel:** one player-facing candidate plus one non-overlapping infrastructure or spec candidate (disjoint files, verified by preflight). One active candidate *per lane*, not per project. (2) **Nobody idles:** when a teammate's lane is blocked, the Director assigns the next queued host-free item. (3) **Time-box:** a P1-free candidate gets its disposition within one session; P2/P3 go to the follow-up list. (4) **Goal: at least one merge to `main` per working session**, tracked in SESSION-STATE. **Now:** Freebuff lane A = PHONE-FIT (finishing); lane B = GATE-RUNTIME-001 (`tests/` only, disjoint) may start immediately. GPT-6.2 drafts the CAL-01…07 target ranges now (host-free; Owner approval for game-design targets), audits PHONE-FIT on resubmission. Codex: Windows line-ending experiment plus knockouts. Queue after: WHY-SUBJECT-001 → LIVING-GLOBE (lane A); SIM-FIX-001A → B (lane B, once GATE-RUNTIME merges) → CALIBRATION-001. | Director |
| DIR-D111 | **SPEC-SIM-FIX-001A written** (lane B, after GATE-RUNTIME-001). Source finding: `teach()` has only two production callers, both player-facing (`closeview.js:189` answers, `closeup.js:1173` close-up ideas). **No autonomous path calls it**, so the predicted reference effect is none, and a digest change would be stop-and-explain. **TECH-01 does not explain unwatched-world tech stagnation** (that is CAL-03). **HYPER-AUDIT F-07 (suspected P2):** close-up ideas call `P.teach` while merely watching (talk is on by default), which may violate build 104's "watching is pure"; `v_watch` is too short to catch it. Sent to GPT-6.2 for source confirmation. | Director |
| DIR-D112 | **F-07 confirmed by GPT-6.2 (P2)** and archived; F-07b (watch fingerprint omits research and civilization fields) recorded. **WATCH-PURITY-001** spec written: **Option A**, close-up ideas spread locally and their planetary effect waits for Intervene (consistent with build 104). Lane B order: **GATE-RUNTIME-001 → SIM-FIX-001A → WATCH-PURITY-001 → SIM-FIX-001B → CAL-PILOT-001**. **SIM-FIX-001A approved at spec level** by the auditor. **CALIBRATION-001 Rev 1** archived (the `.md` file is canonical; the chat variant is archived alongside, and its CAL-06/07 differ). | Director |
| DIR-D113 | **CALIBRATION-001 game-design targets: provisionally approved by the Director as working targets** under OWN-DIR-1 (the Owner asked the Director to decide), for use in CAL-PILOT design, as written in Rev 1, including the operational definitions (TE-G03 "substantive advance" ≥ 5 points on one project or a completion; PO-G04 "meaningful diplomatic change"; IN-G05 diversity signature). They become **binding only at target freeze**, after the pilot proves the measures are measurable and before any main-campaign outcomes are seen, and the Owner may override any range at any time. Amendments: (a) **DM-G04** settlement cap stays a hard ceiling, never a target; (b) **IN-G05 (ten-minute session)** is promoted as the single most important experience measure and is run on the Owner's phone at each integration milestone; (c) peaceful, stagnant and extinct worlds remain legitimate (no artificial event generation to meet a band). | Director |
| DIR-D114 | **CALIBRATION-001 Rev 2 ratified** as the single operative register (archived; Rev 1 and the chat variant are kept unmodified as provenance). Ratified: **UX-01** as a separate ID for the Owner's ten-minute phone milestone observation (mandatory at each integration milestone; no statistical band adopted); IN-G05 keeps the endpoint-diversity signature; the 30-year pace is exploratory; DM-G04 is diagnostic only; artificial events are prohibited. Target freeze stays held until CAL-PILOT-001 shows measurement readiness. SHA-256 `0dc3d3fb…5989` verified identical to the auditor's. | Director |
| DIR-D115 | **PHONE-FIT `8a37f38`: Director re-check PASS** (event line present after 20 s at 430/390/360: clock row inside the viewport, Pause at x 13, the Why? topmost, 0 page errors, no transparent tap interceptors). Game diff is small presentation-only: `frame.css/js`, `frontdoor.js`, `story.js`, `goals.js`, `mapui.js`, plus a one-line `input.js` export of `fingerBusy` (no tap-logic change); accepted. Open: the post-Amendment-D 10-minute active run was interrupted, so Freebuff re-runs it, and PF-A15c is INCONCLUSIVE in WebKit (synthetic touch), so the Owner's iPhone decides. **Sent to the Owner for the iPhone check** (`OWNER-PHONE-CHECK-PHONE-FIT-001.md`) **in parallel with the GPT-6.2 Standard audit.** **Codex:** Windows plus an LF clone still gives `58b00…` → OS difference confirmed, cause open. **Knockouts 30/16 on Windows identical on `5011a3c` and `9c17548` across Node patches → they predate FRONTDOOR (closed for FRONTDOOR)**; Linux full-tier parity is still unmeasured. WHY-SUBJECT `68e393d` queued for audit after PHONE-FIT; GATE-RUNTIME `1b08e92` to Codex for GR-A01/A04 on Linux and to GPT-6.2 for audit. | Director |
| DIR-D116 | **GATE-RUNTIME-001 `1b08e92` executed on the qualified runtime by the Director:** GR-A01 PASS (exit 0, all three exact-world checks reproduce `1738def7c7ddf5d5`), GR-A04 planted → exit 1, GR-A02 Node 22 → exit 2 with behavioural checks still run. Two P3 fixes required before merge: GR-F1 (a single acorn resolver) and GR-F2 (the FAIL message prints the actual expectation). Codex is not needed for GR-A01/A04. | Director |
| DIR-D117 | **Audit dispositions (GPT-6.2 on PHONE-FIT `8a37f38` = HOLD, GATE-RUNTIME `1b08e92` = RETURN), all findings accepted, archived unmodified.** **PHONE-FIT, one correction round, then an incremental Lightweight audit of the delta only (time-box, DIR-D110):** fix PF-F01 (exempt only visible interactive surfaces, plus targeted taps in the original dead zone), PF-F02 (independent populated-card fixture at 360×740, A5a–e), PF-F03 (re-check `fingerBusy` at final banner removal/replacement; test a touch starting mid-fade; record ResizeObserver shifts), PF-F04 (split PF-A15 into subchecks; count authoritative actions; credit only executed subchecks), PF-F06 (any mandatory INCONCLUSIVE → overall exit 2), A10 return-to-origin pan and folded-card reopen, PF-A9 active re-run. **PF-F05 accepted as a limitation**: WebKit synthetic gestures are labelled non-native, and the Owner's iPhone is the native evidence. **PF-A7: the Director ran the C-A3 visual suite on `8a37f38`: 27 PASS, 2 MANUAL, 1 FAIL** ("p400 Recent events handle shows a count"). That is the deliberate PF-A3 design: Recent events lives under ⌄ on phones. **Accepted; PF-A7 closed.** **GATE-RUNTIME, one correction round:** GR-F1, F2, F3 (genuine FAIL outranks INCOMPLETE; both shown), F4 (empty or unmatched selection, or zero checks → exit 2, never green), F5 (mutant credit only with a passing matched control plus a failure of the planted assertion; containment/infrastructure checks excluded), F6 (fixed-base containment moves to candidate preflight), F8. **GR-F7 policy narrowed by decision:** the gate verifies Node version, V8, platform, arch and a **pinned acorn version**; the binary SHA-256 is recorded as provenance only, because the V8 build is the semantic determinant and a byte-pinned binary would block legitimate installs. The manifest and docs must say exactly that. | Director |
| DIR-D118 | **WHY-SUBJECT `68e393d`: RETURN, one narrow round (accepted, archived).** Fix WS-F01: the rain branch must not fall through to the generic climate explanation (no CO₂ "immediate cause" next to "no clear cause"; no identical evidence at two causal levels), with the CO₂-only and ice-only histories as regression checks. Fix WS-F02: plant fixture 0.6 → 0.4, asserting 60% → 40%. Fix WS-F03: credit purity only after a sheet actually opens, plus a compact deterministic climate-measure matrix. **Integration:** after PHONE-FIT merges, WHY-SUBJECT is **rebased onto the new `main`** so `story.js` keeps PHONE-FIT's 700 ms and 1,500 ms `fingerBusy` guards; never copy the older file over them. Delta-only Lightweight audit. | Director |
| DIR-D119 | **Owner iPhone check of PHONE-FIT `8a37f38` received** (video committed at his request, re-encoded, with contact sheets and README): **the original P1/P2 findings are resolved on his device.** New on-device defects OW-01…05 (toggle over sheets, rail jitter, Pause re-centring, rail over the Next card, tile card over Tools) **join the current correction round as Amendment E.** The Owner's design asks (smaller Next placed under Tools; clock row at the bottom) become **SPEC-PHONE-LAYOUT-002**, lane A after WHY-SUBJECT, so PHONE-FIT can merge first. **Lane A order: PHONE-FIT (round + delta audit) → merge → WHY-SUBJECT (rebased) → PHONE-LAYOUT-002 → LIVING-GLOBE.** | Director |
| DIR-D120 | **PHONE-LAYOUT-002 spec review adopted in full** (archived): amended L-01…L-06, new L-07 (bottom bar in the real visible viewport and safe area, Safari chrome states, upward expansion) and L-08 (Next under Tools; reclaimed area free of interceptors); full five-size matrix plus WebKit plus desktop plus UX-01. The auditor's Amendment E safeguards for OW-01…05 are noted for the delta audit. | Director |
| DIR-D121 | **Freebuff's relay queue consolidated** into `FREEBUFF-RELAY-CONSOLIDATED-002.md` (supersedes every relay after its 09:36 report). **GATE-RUNTIME corrections (GR-F1…F8) are reassigned to Codex** (test infrastructure only, `tests/`; the Director executes the qualified Linux checks; GPT-6.2 audits), to unload Freebuff and keep lane B moving. Freebuff is now single-lane: PHONE-FIT round → WHY-SUBJECT (rebased) → PHONE-LAYOUT-002 → SIM-FIX-001A. | Director |
| DIR-D122 | **Cell-stage questions decided under OWN-DIR-1** and **SPEC-CELL-STAGE-001** written. Q1 pace about 15 min for a first-time player (UX-01 measures it). Q2 no game over: control passes to the closest relative, and the stage restarts only on whole-lineage extinction (ledgered). Q3 2–4 rivals under the same rules, founding only the kingdoms the planet lacks, ledgered. Q4 skip allowed (`provenance: skipped`). **Playing the stage is an explicit, ledgered player act**; looking changes nothing. **New suspected finding F-08 (P2):** the current `cells.js` `wildSeed()` founds planetary lineages while the Cells view is merely open, which violates observation purity; GPT-6.2 to confirm. **Protected decision:** a new **optional** lineage field `origin` (the hand-off record): old saves load unchanged and nothing is migrated. The only planet touch is through the existing `design*At` calls, and stage RNG is separate from the planet's. Queued in lane A after PHONE-LAYOUT-002 and LIVING-GLOBE; GPT-6.2 reviews the spec first. | Director |
| DIR-D123 | **SIM-FIX-001B (founding debit) withdrawn after source analysis** (`SIM-FIX-001B-ANALYSIS.md`). Town size relaxes 25 %/yr toward a land-and-skill food target that is independent of headcount, so a debit is erased within a few years. The runaway growth comes from the founding rule (each town at ≥ 85 % of target licenses a daughter, and each daughter fills its own target). Replaced by a **design decision**: Option P (settled population bounded by the lineage's real numbers) vs Option K (keep relaxation; pace founding by a sustained surplus plus a founding cost). GPT-6.2 reviews; the Director picks; then **SPEC-SETTLE-001** as a protected rule change measured by CAL-04. DIR-D107a's donor rule carries over if Option P is chosen. | Director |
| DIR-D124 | **GATE-RUNTIME-001 `aee94fe` (Codex corrections GR-F1…F8): Director qualified-runtime execution PASS** on Linux x64, Node 24.23.0, with no `NODE_PATH` (the shared acorn resolver finds `/tmp/ac`): preflight containment exit 0; controls 22/22; `--full --only t_gate_runtime,t_loadorder` ALL GREEN 36 checks; the three exact-world suites ALL GREEN with `1738def7c7ddf5d5`; empty `--only` → exit 2; Node 22 → exit 2 with behavioural checks still run (evidence `evidence/gate-runtime-aee94fe/`). To GPT-6.2 for the delta audit. **F-08 and F-08a confirmed by GPT-6.2 (P2 each)** and **folded into WATCH-PURITY-001**: the Cells view must not found lineages passively, and entering it must not consume planet RNG (seed the stage from planet seed plus Play index). This is a known interim defect until WATCH-PURITY merges. | Director |
| DIR-D125 | **CELL-STAGE-001 review adopted** (archived): Amendment A to the spec. Q1–Q4 kept, with the closest relative defined genealogically, rivals earning success, a separate pacing measurement, and an honest skip. **Protected decision:** a second optional save field `stage` for an in-progress played stage, removed at hand-off when `origin` is written (one transaction); no migration and no defaults on old lineages. Pre-hand-off events stay in a local journal until hand-off. The entry index advances only on Play. Fixed-step deterministic replay. Founder identity by before/after id comparison. At capacity, inherit the existing displacement, ledgered. CE-09…CE-15 adopted. | Director |
| DIR-D126 | **GATE-RUNTIME-001 MERGED** (`main` `61b09cd` → **`c901ab8`**, `--no-ff` of `679d2a1` = GPT-6.2-approved `aee94fe` plus a preflight doc; tests/docs only). Verified on merged `main` under the qualified runtime: ALL GREEN, 18 checks, `1738def7c7ddf5d5`. **BASELINE-001 CLOSED operationally** (`BASELINE-001-RUNTIME-RESOLUTION.md`). Rollback `git revert -m 1 c901ab8`. **SETTLE-001: Option P adopted as direction** (the lineage's cover-weighted `sp.pop` is the demographic budget; food targets become local carrying capacity; first settlement draws from the unsettled population; daughters transfer from a DIR-D107a donor). ST-A01…A26, the seven forced-defect controls and DM-E05…09 (exploratory) adopted. **First step: population-scale reconnaissance** (`sp.pop` vs settled headcount, food targets and catchment overlap in five fixture families at 0/1/5/10/30 years) **assigned to Codex**; no tuning, no scaling to force the inequality. Then SPEC-SETTLE-001 with the open questions (allocation priority, stale `sp.pop` after thinning, splits, cross-lineage refugees, legacy saves). **PHONE-FIT `bf0cd54`:** the two `frame.js` edits (guarded banner `drop()`/`whenFree`; travel tracking for A10) are **approved** as named corrections. The delta audit waits for the Amendment E round now in progress. **SIM-FIX-001A `47be7c0`:** rebase onto `c901ab8`, then SF-A15 runs on the qualified runtime. The Owner's voice brainstorm is parked in `OWNER-BRAINSTORM-2026-12-04.md`. | Director |
| DIR-D127 | **Codex worklist 001** (`CODEX-WORKLIST-001.md`), using its remaining ~80 % budget while the Owner is away: (1) SETTLE population reconnaissance; (2) first-divergence dump for the Windows/Linux digest (the Director runs the Linux side); (3) rebase SIM-FIX-001A onto `c901ab8`; (4) **WATCH-PURITY-001 implementation reassigned from Freebuff to Codex** (Freebuff stays on lane A); (5) CAL-PILOT infrastructure and throughput baseline (no outcomes judged); (6) spare: the remaining C-A2 suites. Checkpoint after each item. | Director |
| DIR-D128 | **PHONE-FIT PF-A15f closed as a harness-contract fix, not an app change** (Freebuff option 2, with GPT-6.2's HA3-03 discriminator). An in-page observer installed before touch-down timestamps the real `pointerup`/`pointercancel` in the same clock as `fingerBusy`. Guard truth is recorded at measured elapsed times below 350 ms and again after the boundary with no intervening input. A sample that misses the protected window is **INCONCLUSIVE**, never pass or fail; WebKit synthetic paths stay labelled non-native. `input.js`'s guard is unchanged (it was correct in isolation). **PF-A13:** place the toast and Next card from the **measured** crumb-row height (the wrapped row at 430), not the 34/40 px constants. The matrix for the delta: 360, 400 (the gate size), 430 Chromium, WebKit 430, desktop. Noted for PHONE-LAYOUT-002 (P3): the PF-05 lift-distance guard re-dispatches a synthetic `pointercancel`; replace it with an explicit flag the map handler reads (the critique archived as `FREEBUFF-SUBAGENT-PROJECT-CRITIQUE-2026-12-04.md`). | Director |
| DIR-D129 | **HYPER-AUDIT-003 (GPT-6.2) and PROJECT-HYPER-AUDIT-001 (Codex, `1356547`) received; all findings accepted** (archived). **HA-01 (P1, reproduced) becomes SAVE-SAFETY-001, top of lane B, Codex:** import never applies a replacement when its backup returned false (unless the player knowingly accepts no backup); the backup goes to a protected slot that the follow-up autosave doesn't overwrite; preview and confirmation carry a request identity so a late read can't swap A for B; concurrent saves to one slot are serialized. Checks per Codex's acceptance paragraph. `saves.js` is protected, so Standard audit. **HA-02:** `tests/gate_emergence.js` is reconnaissance-only, never a gate; any future emergence gate uses `aggregate-gate.js` semantics with controls. **HA-03/HA3-06:** GATE-RECORD-001 (small, Codex, test-infra): result JSON embeds commit SHA, dirty state, gate type, requested/executed suites and comparison coverage. **HA-04/HA3-07:** LIVING-GLOBE is rebuilt on the accepted `main`, never the stale tree; both registries kept; LG-Q1…Q6 on the exact tree plus the integrated device matrix. **HA-05/HA3-03:** DIR-D128. **HA-06:** WATCH-PURITY continues; "watching never changes the world" stays a conditional claim until it merges. **HA-07/HA3-05:** GPT-6.2 classifies the 16 knockout failures (mechanism defect / no exposure / invalid proxy / conditional downstream) host-free; no expectation changes. **HA-08/HA3-01:** SETTLE implementation **held**; **SETTLE-UNITS-001** (GPT-6.2, host-free) proposes what a "person" is in each ledger from first principles (tile area × human-analogue densities for foragers vs farmers vs towns; body-size coefficients), then the Director decides the unit, allocation, reconciliation checkpoints and legacy-save treatment. No scaling to make an inequality pass. **HA-09:** destructive-confirm modal accessibility (name, focus trap, opener restore, Tab/Shift-Tab) added to PHONE-LAYOUT-002 as **L-09**. **HA-10:** release allowlist and stale-zip removal stay release items (REL-01/REL-05), not now. **HA3-02: EXEC-PARITY-001 adopted**: core-model vs played-world scheduler (the browser's autonomous Roamer); GPT-6.2 writes the host-free spec with EP-A01…A07; CAL results are labelled core-model only until bridged; the historical oracle is unchanged. Correction on record: `teach()` **does** have an autonomous browser caller (the Roamer); the narrower SIM-FIX-001A claim (no exact-world reference effect) stands. **HA3-04a–d:** CAL scaffold fixes (extinction semantics, exposure collectors, resume reconstruction, seed semantics) before measurement readiness. **UX:** add an **independent first-time tester** session (a naive person, not the Owner) after the next clean integration: begin a world, find a change, explain it with Why?, find a lineage, intervene or decline, save and return. Qualitative only. **HA3-08:** SESSION-STATE rewritten (DIR-D130). | Director |
| DIR-D130 | SESSION-STATE rewritten in full with per-lane owner, base, pin, status word and next step; `AUDIT-LEDGER.md` and `branch-table.md` declared superseded historical records. **Process response to the critiques:** no new document types. Every merge uses one integration packet (GPT-6.2 §11.2) built from the existing preflight; corrections are time-boxed; the merge quota never outranks a failed required check. | Director |
| DIR-D131 | **SIM-FIX-001A `b6d1da2`: Director qualified-Linux run PASS**: `t_herds`/`t_knowhow`/`t_towns` exact-world unchanged (`1738def7c7ddf5d5`), `t_teach_progress` 12/12, `t_talk` 6/6, ALL GREEN 36 checks (evidence `evidence/sim-fix-001a-b6d1da2/`). SF-A15 is satisfied, as predicted. To GPT-6.2 for the Standard audit. **Divergence localized:** the Linux trace matches Codex's Windows trace for steps 0–10; **the first difference is step 11, towns group only** (no RNG or other field differs). On Linux, towns don't change at step 11. A towns dump script goes to Codex for the Windows side (`evidence/baseline-divergence-linux/`). Diagnostic only; BASELINE-001 stays closed. | Director |
