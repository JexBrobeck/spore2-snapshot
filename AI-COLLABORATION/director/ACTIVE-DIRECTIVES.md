# Active directives: start here

**Read this first.** It's the single index of what each team member is assigned now. Full specs live in the linked
documents. The Director (Claude) keeps this file current, and it lives on the branch `director/claude-001-induction`
until the integration line exists.

**How to use it**
1. Find your row. Work only on the assignment named, from the starting commit named, on an isolated branch.
2. When you deliver, publish on your branch and reply with **ID, branch, SHA, verdicts, limitations**, either through
   the Project Owner or as `AI-COLLABORATION/director/inbox/<ID>-<you>.md` on your own branch. The Director archives
   replies here.
3. The host window holder is the only one running browsers or measurements on the shared host. Release by note.

Last updated: 2026-12-03 11:20 CST.

| ID | Owner | Status | What | Start from | Spec |
|---|---|---|---|---|---|
| **C-A1** | Codex | **Done** (`7994a98`, H-A1 released) | GPU-QUAL-001: classify CL-004 / CL-005 / CL-017 on real GPU and phone | `5011a3c`, M5 `13f407c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a1--gpu-qual-001-window-h-a1) |
| **F-A1** | Freebuff | **Tip `67419ab` (copy deck applied). GO: H-A2 on Codex release. Final list = 19 items, no re-cut. Fix FD-01…03 first** ([interim review](CLAUDE-001/CL-A2-INTERIM-FRONTDOOR-REVIEW.md); FD-01 still present at `ui.js:107/133`) | FRONTDOOR-001 integration candidate (**19 items**; wording in [COPY-DECK](CLAUDE-001/FRONTDOOR-001-COPY-DECK.md)) | `5011a3c` + fast-forward `810af9c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#f-a1--frontdoor-001-integration-candidate) |
| **F-A2** | Freebuff | **Done** (`research/branch-map-001` `039e403`) | BRANCH-MAP-001 coverage delta | `52b6fdf` inventory | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#f-a2--branch-map-001-narrowed-from-dir-w0-f1) |
| **G-A1** | GPT-6.2 | **Done** (`audit/sim-investigation-001` `1a5fece`) | SIM-INVESTIGATION-001 (lineage cap, bulk skills, settlement pacing, limb chain) | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a1--sim-investigation-001) |
| **G-A4** | GPT-6.2 | **Done** (`audit/tech-and-growth-pace-001` `806faa3`) | TECH-AND-GROWTH-PACE-001: why technology is frozen and settlements explode (read-only) | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a4--tech-and-growth-pace-001-request-added-2026-12-03-1050-cst) · [CL-A5](CLAUDE-001/CL-A5-LATE-CIVILIZATION.md) |
| **G-A5** | GPT-6.2 | **Active (yields to G-A2)** | REF-POLICY-001 draft: how reference expectations may change after an authorized rule change | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a5--ref-policy-001-draft-request) |
| **G-A2** | GPT-6.2 | **Active: audit the current tip (`67419ab`, then any FD fix commits)** (priority over G-A5) | FRONTDOOR-001 invariance audit | candidate SHA | same |
| **G-A3** | GPT-6.2 | **Done** | D-VIS review: approved with qualifications, design only | `eab9765` | [relayed](CLAUDE-001/relayed/G-A3-GPT-6.2-DISPOSITION.md) |
| **C-A2** | Codex | **Active: may hold H-A1b; yields to Freebuff H-A2** | FRONTDOOR verification kit, base-pin record, real-time continuation check | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a2--frontdoor-verification-kit-and-base-pin-record-added-2026-12-03-1040-cst) |
| **C-A5** | Codex | Queued after C-A2 (C-A3 has priority) | SIM-EXP-001: run the lineage, TECH-T1, GROW-T1/T2, LOAD-T1 experiments | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a5--sim-exp-001-added-2026-12-03-1100-cst-replaces-c-x1c-x2) |
| **C-A3** | Codex | Waiting on H-A2 release | FRONTDOOR-001 independent execution | candidate SHA | same |
| **CL-A1** | Claude | **Done** | Phone-width playtest baseline of canonical | `5011a3c` | [CL-A1-PHONE-BASELINE](CLAUDE-001/CL-A1-PHONE-BASELINE.md) |
| **CL-A3** | Claude | **Done** | Specs: LIVING-GLOBE-001, ONE-CAMERA-001 | — | [Globe](CLAUDE-001/SPEC-LIVING-GLOBE-001.md) · [Camera](CLAUDE-001/SPEC-ONE-CAMERA-001.md) |
| **F-A3** | Freebuff | Queued after F-A1 code-complete | DESIGNER-001: Feet/Hooves/Hands as sibling choices (UI only; IDs, costs, rules, formats unchanged) | FRONTDOOR-001 candidate | [DECISION-REGISTER DIR-D22](CLAUDE-001/DECISION-REGISTER.md) |
| **F-A4** | Freebuff | Queued after F-A1 code-complete | CONVERSE-001: readable conversation sheet, mind view when paused, honest fallback (presentation only) | FRONTDOOR-001 candidate | [CL-A4](CLAUDE-001/CL-A4-VOICE-PLAYTEST.md) · DIR-D23 |
| **F-B0** | Freebuff | Queued after F-A1 code-complete | LIVING-GLOBE dry-run rebase: conflict inventory only, no candidate, no host | `5011a3c` + M5 stack | [SPEC §4.1](CLAUDE-001/SPEC-LIVING-GLOBE-001.md) |

**Host:** H-A1 Codex (released) → **H-A1b Codex (C-A2, yields on request)** → H-A2 Freebuff (priority once code-complete) → H-A3 Codex.
**Paused (DIR-D06):** new rounds in M6 production terrain, WP-03c R6, VIS-LAB-001 implementation, new PERF-003 candidates.
**Decisions:** [DECISION-REGISTER](CLAUDE-001/DECISION-REGISTER.md).
