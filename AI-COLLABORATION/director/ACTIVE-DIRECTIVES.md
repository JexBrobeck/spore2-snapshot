# Active directives

> **Superseded (2026-12-19, INSTRUCTION-AUDIT-001 F1).** This file describes the frozen browser build and no longer has any authority. The browser build is frozen (DIR-D441); the game is SecondSeed in Unity (JexBrobeck/SecondSeed). The Director is duet (DIR-D444, DIR-D447). Current authorities: design/OWNER-DESIGN-001.md and design/SPEC-SLICE-1.md on SecondSeed, and CLAUDE-001/DECISION-REGISTER.md on this branch. The text below is kept as history only.


**Live state (who holds the host, what is blocking, what is next) is in [SESSION-STATE.md](SESSION-STATE.md), which was the live state until 2026-12-17.** This file lists assignments and links specs.

**Freebuff: read [FREEBUFF-RELAY-CONSOLIDATED-001](FREEBUFF-RELAY-CONSOLIDATED-001.md) first. It supersedes all earlier queued relays.**

**Read this first.** It's the single index of what each team member is assigned now. Full specs live in the linked
documents. The Director (Claude) keeps this file current, and it lives on the branch `director/claude-001-induction`
until the integration line exists.

**How to use it**
1. Find your row. Work only on the assignment named, from the starting commit named, on an isolated branch.
2. When you deliver, publish on your branch and reply with **ID, branch, SHA, verdicts, limitations**, either through
   the Project Owner or as `AI-COLLABORATION/director/inbox/<ID>-<you>.md` on your own branch. The Director archives
   replies here.
3. The host window holder is the only one running browsers or measurements on the shared host. Release by note.

Last updated: 2026-12-03 13:40 CST.

**FRONTDOOR-001 is in formal qualification on `e2e2405`: Freebuff captures done (`10b3ed6`), H-A2 released to Codex, Director C-A3-visual 30/30 + manual PASS (DIR-D91); waiting on Codex C-A3-core.**

**Project target: independent release (OWN-REL-1). "Spore 2" is a working name.**

| ID | Owner | Status | What | Start from | Spec |
|---|---|---|---|---|---|
| **C-A1** | Codex | **Done** (`7994a98`, H-A1 released) | GPU-QUAL-001: classify CL-004 / CL-005 / CL-017 on real GPU and phone | `5011a3c`, M5 `13f407c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a1--gpu-qual-001-window-h-a1) |
| **F-A1** | Freebuff | **GO: formal captures on `e2e2405` (approved for qualification), then release H-A2.** | FRONTDOOR-001 integration candidate (19 items; [COPY-DECK](CLAUDE-001/FRONTDOOR-001-COPY-DECK.md)) | `67419ab` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#f-a1--frontdoor-001-integration-candidate) |
| **F-A2** | Freebuff | **Done** (`research/branch-map-001` `039e403`) | BRANCH-MAP-001 coverage delta | `52b6fdf` inventory | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#f-a2--branch-map-001-narrowed-from-dir-w0-f1) |
| **G-A1** | GPT-6.2 | **Done** (`audit/sim-investigation-001` `1a5fece`) | SIM-INVESTIGATION-001 (lineage cap, bulk skills, settlement pacing, limb chain) | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a1--sim-investigation-001) |
| **G-A4** | GPT-6.2 | **Done** (`audit/tech-and-growth-pace-001` `806faa3`) | TECH-AND-GROWTH-PACE-001: why technology is frozen and settlements explode (read-only) | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a4--tech-and-growth-pace-001-request-added-2026-12-03-1050-cst) · [CL-A5](CLAUDE-001/CL-A5-LATE-CIVILIZATION.md) |
| **G-A5** | GPT-6.2 | **Done: adopted** (`audit/ref-policy-001` `f69836d`) | REF-POLICY-001 draft: how reference expectations may change after an authorized rule change | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a5--ref-policy-001-draft-request) |
| **G-A8** | GPT-6.2 | **Done** (`audit/originality-audit-001` `64cdcec`); follow-ups DIR-D73…D76 | ORIGINALITY-AUDIT-001: Planetary Life–derived expression, 'Spore' trademark use, third-party licences | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a8--originality-audit-001-request-added-2026-12-03-1200-cst) |
| **G-A9** | GPT-6.2 | **Done** (`audit/powers-review-001` `a245f88`) | POWERS-REVIEW-001: our interventions vs public Planetary Life material | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a9--powers-review-001-request-added-2026-12-03-1210-cst-dir-d74) |
| **G-A10** | GPT-6.2 | **Done** — archived `audit/cell-science-001` `ea08afc`; concept revised to draft 2 (DIR-D85…D90) | CELL-SCIENCE-001: biology rationale for our own cell stage | — | same |
| **G-A6** | GPT-6.2 | **Done** (`audit/voice-research-001` `7946690`) | VOICE-RESEARCH-001: dossier inventory, voice map, sim boundary, THE-VOICE-002 test battery | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#g-a6--voice-research-001-request-added-2026-12-03-1130-cst) |
| **G-A2** | GPT-6.2 | Done on `dc4a540`: withheld ([record](CLAUDE-001/relayed/G-A2-GPT-6.2-FRONTDOOR-AUDIT-dc4a540.md)). G-A2b done on `6290d62`/`bed1499`: withheld ([record](CLAUDE-001/relayed/G-A2b-GPT-6.2-FRONTDOOR-AUDIT-6290d62.md)). G-A2c done. **G-A2d done: `e2e2405` APPROVED FOR QUALIFICATION.** G-A9/G-A10 resume | FRONTDOOR-001 invariance audit | candidate SHA | same |
| **G-A3** | GPT-6.2 | **Done** | D-VIS review: approved with qualifications, design only | `eab9765` | [relayed](CLAUDE-001/relayed/G-A3-GPT-6.2-DISPOSITION.md) |
| **C-A2** | Codex | **Partial** (`a7e7e2e`; 27 suites resume after H-A3) | FRONTDOOR verification kit, base-pin record, real-time continuation check | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a2--frontdoor-verification-kit-and-base-pin-record-added-2026-12-03-1040-cst) |
| **C-A5** | Codex | **Deferred to next budget window** | SIM-EXP-001: run the lineage, TECH-T1, GROW-T1/T2, LOAD-T1 experiments | `5011a3c` | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a5--sim-exp-001-added-2026-12-03-1100-cst-replaces-c-x1c-x2) |
| **C-A6** | Codex | **Deferred to next budget window** | BASELINE-RESOLVE-001: reproduce historical diagnostic, locate first divergence | REF-POLICY-001 §5 pins | [TEAM-ASSIGNMENTS](CLAUDE-001/TEAM-ASSIGNMENTS.md#c-a6--baseline-resolve-001-added-2026-12-03-1150-cst-after-c-a3) |
| **C-A3** | Codex | **Target `e2e2405`. Waiting on H-A2 release. Budget-limited: run C-A3-core only (DIR-D56); spend nothing before it.** Claude runs C-A3-visual | FRONTDOOR-001 independent execution | candidate SHA | same |
| **CL-A1** | Claude | **Done** | Phone-width playtest baseline of canonical | `5011a3c` | [CL-A1-PHONE-BASELINE](CLAUDE-001/CL-A1-PHONE-BASELINE.md) |
| **CL-A3** | Claude | **Done** | Specs: LIVING-GLOBE-001, ONE-CAMERA-001 | — | [Globe](CLAUDE-001/SPEC-LIVING-GLOBE-001.md) · [Camera](CLAUDE-001/SPEC-ONE-CAMERA-001.md) |
| **F-A3** | Freebuff | Queued after FRONTDOOR accepted | DESIGNER-001: Feet/Hooves/Hands as sibling choices (UI only) | FRONTDOOR-001 successor | [SPEC](CLAUDE-001/SPEC-DESIGNER-001.md) |
| **F-A4** | Freebuff | Queued after F-A1 revision 1 | CONVERSE-001 (only `ask()` may change in `speech.js`) | FRONTDOOR-001 successor | [SPEC](CLAUDE-001/SPEC-CONVERSE-001.md) |
| **F-A5** | Freebuff | Queued after FRONTDOOR merge | NEWGAME-001: our own New Game (presentation only) | FRONTDOOR merge SHA | [SPEC](CLAUDE-001/SPEC-NEWGAME-001.md) |
| **F-A6** | Freebuff | Queued (after NEWGAME/DESIGNER) | INTERVENE-001: World Interventions presentation (IDs, costs, effects unchanged) | — | [DECISION-REGISTER DIR-D83](CLAUDE-001/DECISION-REGISTER.md) |
| **F-B0** | Director | **Done** (clean merge onto main and FRONTDOOR; 4 overlap files) | LIVING-GLOBE dry-run | — | [F-B0](CLAUDE-001/F-B0-LIVING-GLOBE-DRYRUN.md) |

**Host:** H-A1 ✓ → H-A1b ✓ (released `a7e7e2e`) → H-A2 Freebuff ✓ (released `10b3ed6`) → **Codex C-A3-core (NOW)**. See SESSION-STATE.md.
**Paused (DIR-D06):** new rounds in M6 production terrain, WP-03c R6, VIS-LAB-001 implementation, new PERF-003 candidates.
**Decisions:** [DECISION-REGISTER](CLAUDE-001/DECISION-REGISTER.md).
