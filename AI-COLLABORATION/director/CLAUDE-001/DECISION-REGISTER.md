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
