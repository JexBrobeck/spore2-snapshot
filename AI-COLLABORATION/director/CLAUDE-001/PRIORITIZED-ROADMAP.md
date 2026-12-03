# CLAUDE-001 — Prioritized roadmap

Reasoning is in `DEVELOPMENT-DIRECTION.md`. Owner assignments are in `TEAM-ASSIGNMENTS.md`. **No phase is authorized to
merge or be accepted by this document.** Each phase ends in an integration candidate that the Project Owner may merge
after independent verification.

## Priority order

| # | Item | Phase | Player-visible benefit | Blocks |
|---|---|---|---|---|
| 1 | **FRONTDOOR-001**: Atlas + truthful UI/copy, as one candidate off `5011a3c` | A | First hour stops misleading; every view findable; Close-up alive; events trackable; units unambiguous | Everything player-facing after it |
| 2 | **SIM-INVESTIGATION-001**: lineage cap, bulk skills, settlement pacing, designer limb chain (read-only) | A, parallel | None directly; prevents tuning on guesses | Any Phase B+ balance decision |
| 3 | **GPU-QUAL-001**: classify CL-004 (3D no-op), CL-005 (tap-to-follow), CL-017 (washed globe) on real GPU and phone | A, parallel | Turns three investigations into bugs or non-issues | Phase B renderer choice |
| 4 | **IMPORT-001 decision**: Choose file accepts `S2W:` text? **[Owner]** | A | Fixtures and shared worlds load the obvious way | Folded into A if approved |
| 5 | **Art direction decision**: recommend B **[Owner]** | A, decision only | Direction for every later visual change | Phase D |
| 6 | **LIVING-GLOBE-001**: M2→M5 stack rebased onto the A line; worker/cache lifecycle verified | B | Readable living globe; drag to spin | Phase C |
| 7 | **ONE-CAMERA-001**: continuous zoom across scales (owner request, 25 Nov) | C | One gesture from solar system to a single animal | Phase D/E presentation |
| 8 | **FACE-OF-LIFE-001**: organisms legible at gameplay distance in style B; VIS-LAB-001 resumes | D | Animals you can see, tell apart, and read traits from | — |
| 1b | **DESIGNER-001** + **CONVERSE-001**: limb siblings; readable conversation and mind view (presentation only) | A2 | The signature feature (individual brains, evolved language, grounded answers) becomes readable | — |
| 9 | **THE-VOICE-002** (redefined, DIR-D24): optional LLM voice grounded strictly in the existing dossier | E | Open questions answered in character, without invented facts | — |
| — | M6 production terrain, WP-03c R6, new PERF-003 candidates, WORLD-PERSISTENCE R5+ | **Paused for new rounds through Phase B [Owner]** | — | — |

## Phase gates (all phases)

1. Integration candidate on its own branch, cut from `main` or the previous merged candidate, at a named SHA.
2. **Invariance:** model tier unchanged (Codex execution). Reference-hash results identical to the same suite on the
   base pin, with BASELINE-001 mismatches reproduced exactly, neither fixed nor worsened. No save-schema change. Fixture
   round trips pass through the player UI.
3. **Player evidence:** before/after at 1400×850 and **400×850**; Claude's unprompted playtest; the owner's phone check.
4. **Independent verification:** Codex executes; GPT-6.2 audits the diff and the acceptance record. Neither is the
   implementer.
5. **Owner decision:** merge or hold. Rollback is a revert of the merge commit; with no schema change, saves stay
   compatible in both directions.

## What "done" means for the campaign

A player on a phone opens `index.html`, starts a world, and within ten minutes, without outside help, has watched deep
time reshape the planet, seen Close-up come alive, opened one organism and one people, and asked "Why?" of an event
they saw happen. Phases A–B deliver that. Phases C–E make it beautiful and make it talk.
