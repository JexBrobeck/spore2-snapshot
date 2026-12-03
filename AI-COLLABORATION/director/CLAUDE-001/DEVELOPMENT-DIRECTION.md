# CLAUDE-001 — Development direction

My independent assessment after induction, as DIRECTOR-001 §5 asks. Where I challenge an earlier decision I say so.
Nothing here overrides a protected decision or an independent finding. Items needing the Project Owner are marked
**[Owner]** and listed in `DECISION-REGISTER.md`.

---

## 1. Identity and potential

**Spore 2 is a planet that remembers why.** Its distinguishing quality isn't graphics or scale. It's that every change
in the world has a recorded cause a player can ask about: a lineage crowded out, a price rule after a bad harvest, a
mound raised because a ruler wanted it. Planetary Life gives you a living planet. Spore 2 can give you a living planet
**with a history you can interrogate**, and (with the AI voice) inhabitants you can question.

Potential: high. The hard parts of that promise (deterministic simulation, cause ledger, lineage archive, emergent
institutions, body-gated technology) are built and working. What's unbuilt is how a player meets them.

**Product promise I propose we design against [Owner]:**
> *Shape a world, watch life find its way, and ask it what happened.*

## 2. Most compelling existing systems

1. **The cause ledger and "Why?"**: honest, recorded causation, the project's signature.
2. **Deep-time geology and biosphere**: drift, greening, impacts and extinctions in seconds.
3. **Civilization history**: councils, economy, monuments and their recorded reasons.
4. **The body-gated skill tree**: the original brief, implemented.
5. **Close-up**: the only view that already feels like a place, with individual animals living out countable lives.
6. **"Your AI voice"**: the plumbing for the project's end goal.

## 3. Quality of the player experience

**Deep but closed.** The first minute misleads (CL-001). Half the game sits behind a settings gear (CL-002). The best
view opens looking broken (CL-003). Information is honest but lives in text panels, not on the world. Once found, the
experience rewards curiosity strongly. **Retention risk is at the door, not in the depth.**

## 4. Artistic direction

The project has two looks: a **pixel-tile flat map** with clinical UI, and a **faceted low-poly 3D** (canonical Close-up,
M5 globe, terrain lab). The low-poly 3D already reads as coherent and charming. The flat map reads as a debug view.

PLAYER-002 offers three candidates. **My recommendation is Candidate B, coherent low-poly naturalism [Owner].**

- It's the look the strongest existing scenes already have, so we converge instead of starting over.
- It's the cheapest at runtime, which matters because **the owner's primary device is a phone**.
- It's the most tolerant of procedural variety and LOD, which this project depends on.
- It pairs with the ledger's plain, factual voice: sculptural, legible and honest rather than photoreal.

What would falsify it: if, at phone width and gameplay distance, faceted organisms can't express the trait
differences the simulation records (grip, size, diet, limbs), we revisit. VIS-LAB-001 is where that test lives later.

**Challenge:** an art direction shouldn't wait for a comparison lab when the evidence already points one way. The lab
should *qualify* the chosen direction, not choose it.

## 5. Interface and discoverability

Primary fixes, all presentation-only:
- the welcome card rewritten to match the UI, with one next action at a time;
- a **visible view switcher** (Map / Globe / Close-up / System / Cells) beside the zoom controls, not under settings;
- **labels** on rail tools (tooltip on desktop, long-press on phone), as Atlas started;
- Close-up opens **playing**, or shows an unmistakable "Paused, press Play" state;
- a **recent-events tray** on the map, reading the existing ledger, so "Why?" survives speed;
- **one clock grammar**: calendar years and geological time never share a number without a unit;
- dangerous actions (Wipe out all life, terraform tools) visually separated and confirmed.

Later: the owner's **continuous wheel/pinch zoom** across scales (25 Nov request) replacing Jump-to as the main
navigation.

## 6. Biological and civilization simulation

**Biology:** coherent and causal. Two design questions need investigation before anyone tunes anything:
- the apparent **12-animal-lineage cap** (CL-010): intended? If so, the player should see it as ecology ("niches
  full"), not a quiet ceiling;
- the **designer's Feet → Hooves → Hands chain** (CL-009b) contradicts the owner's recorded intent that hands, feet and
  hooves are sibling paths. **[Owner]** decides; a rule change is protected.

**Civilization:** the strongest system, with suspect pacing. The owner has said before that settlements came too
early. The `mature` fixture went 9 → 33 towns in 28 years (CL-013), and eight skills appear bulk-learned in one year
(CL-011). These go to independent investigation (GPT-6.2), not to tuning. **No simulation rule changes in this
campaign.**

## 7. Architectural fragmentation

**The repository had 67 remote heads on 2026-12-03 before this branch was pushed** (`git ls-remote --heads origin`). Canonical `main` carries the optional 3D. A linear experimental stack
(M2 → M3 → M4 → M5 → M6 spikes → AOD-002 → WP-03c R5) descends from the M1+BOOT successor, a sibling of main's later
merges. Atlas, ENV-001 and WORLD-PERSISTENCE R1–R4 hang off canonical. PERF-003 holds about 19 evidence and candidate
branches. INTEGRATION-COMPATIBILITY-001 and ACCEPTANCE-STATE-001 together now say what each branch *contains* and what
has actually been *proven*.

**Diagnosis.** The fragmentation isn't mainly a Git problem. It's a **production** problem: research lanes have been
allowed to advance without a player-facing integration target pulling them together. Each lane is individually
careful, but the sum is a game the player can't reach.

**Direction.**
1. **One integration line.** Every campaign deliverable lands as a named integration candidate cut from `main` (or
   from the previous accepted candidate), with exact SHAs. Branch heads are never promoted directly (agreeing with
   ACCEPTANCE-STATE-001 §5).
2. **Pull, not push.** An experimental lane resumes when the integration line needs it, not before.
3. **Freeze new rounds [Owner]** in M6 production terrain, WP-03c R6, VIS-LAB-001 implementation and new PERF-003
   candidates for campaign phases A–B. Existing evidence stays as it is. Research documentation may continue only
   where a director assignment names it. (I'm taking the auditor's caution: this pauses new implementation rounds; it
   doesn't erase or demote research.)
4. **Archive, don't delete.** BRANCH-MAP-001 marks archive candidates; nothing is renamed or deleted without the owner.

## 8. Integration roadmap: where I differ from INTEGRATION-COMPATIBILITY-001

IC-001 proposes: induction → QA docs → host/early-visual audit → Atlas → M2–M5 chain → landscape → content → performance.

I keep its gates and its "slice at a time" principle, and change the order:

| IC-001 stage | My placement | Why |
|---|---|---|
| 1. QA/runner docs | **Parallel**, Codex-owned | No player benefit; not a blocker for UI work |
| 2. Host/early visual audit | **Folded into B**, only what M5 needs | Auditing canonical's early-visual ancestry has no player payoff unless M5 integration needs it |
| 3. Atlas | **First (Phase A)**, bundled with copy and UI fixes | Off canonical, presentation-only, independently verified within scope, cheapest player win |
| 4. M2→M5 chain | **Phase B**, rebased onto Phase A's result | The globe is worth it, but its worker and cache lifecycle need contract review |
| 5. Landscape | **Phase D or later** | Walkable terrain is the dessert, not the meal |
| 6. Content / fauna | **Phase D**, after the art-direction decision | Representation should follow the chosen style |
| 7. Performance | **Attached to each phase**, measuring candidates only | Measure what we're about to ship, at phone tier |

## 9. Highest-value next milestone

### FRONTDOOR-001: "The first hour tells the truth"

A single integration candidate off `main` `5011a3c` containing:
- Living Atlas `810af9c` (already a descendant of canonical);
- the presentation fixes in §5 except continuous zoom;
- the charter Annex A2 correction for IMPORT-001.

**Player-visible benefit:** a new player, on a phone, can start a world, understand what to do, find every view,
watch Close-up come alive, keep track of events at speed, and read numbers without unit confusion, with **no change
to how the world behaves**.

**Why this and not M5 first:** it touches no simulation, save, worker or renderer lifecycle contract. It's cheap,
independently verifiable, and it removes the failures that cost the most players. It also gives every later
milestone (globe, zoom, organisms, voice) a front door worth walking through.

**Exit test:** an unprompted first-10-minute session (Claude at 400×850 and 1400×850, then the owner on his phone)
reaches deep time, Close-up playing, one organism card and one "Why?" without needing outside instructions.

## 10. Beyond the milestone

| Phase | Name | Core | Owner gate |
|---|---|---|---|
| A | FRONTDOOR-001 | Atlas + truthful UI/copy | Merge authorization |
| B | LIVING-GLOBE-001 | M5 globe integrated on the A line, worker/cache lifecycle verified | Merge authorization |
| C | ONE-CAMERA-001 | Continuous wheel/pinch zoom across System → Globe → Map → Close-up | Spec approval |
| D | FACE-OF-LIFE-001 | Art direction B qualified; organisms legible at gameplay distance; VIS-LAB-001 resumes here | Art direction |
| E | THE-VOICE-001 | Optional questions to individuals and peoples through the AI voice, grounded in ledger and brain state | Spec approval |

Persistence (WORLD-PERSISTENCE) and production terrain (M6) are deliberately unscheduled: valuable, but neither is
on the shortest path to the promise in §1.
