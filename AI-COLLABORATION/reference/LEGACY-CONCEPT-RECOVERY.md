# Spore 2 Planet Lab — Legacy Concept Recovery

**Document ID:** REF-LEGACY-001  
**Revision:** 1.0 | 30 November 2026  
**Classification:** Nonbinding design reference / historical research  
**Prepared by:** Independent Auditor and Technical Advisor  
**Audience:** Project owner, Director, Freebuff, Codex and future contributors  
**Related milestone:** VISUAL-002 M1–M6  
**Implementation authority:** None

> **Read this as a design archive, not an implementation specification.** This document preserves worthwhile ideas from the earlier WorldSimulation and Minecraft-like simulation projects. It does not alter the current roadmap, acceptance criteria, model contracts, save format, or development authorization. The current M1 implementation remains frozen at `2caed7592d12c417c87a0affb346bd037c8e2f56` pending independent execution and visual verification. M2–M6 remain held under the existing governance process. Any later change to those statuses must come from the authoritative project register, not this dated reference.

## 1. Purpose and provenance

The 2025 WorldSimulation conversations explored a self-developing world populated by autonomous inhabitants, with genetics, cognition, relationships, invention, settlements, political change, historical continuity and player participation. The later Minecraft-like concept combined a playable environment with autonomous NPC agents, procedural towns and castles, trade, war, genealogy and emergent history. Spore 2 now provides a distinct, browser-based simulation foundation on which some of those ambitions could eventually be realized.

Recovery means preserving concepts, design questions and lessons, not importing old source code or treating a historical roadmap as an active backlog. The earlier Python, C#, Unity, database and LLM implementations are not the canonical Spore 2 architecture.

This reference is a curated synthesis of available archived conversation summaries and retrieved excerpts, supplemented by known current project context. It is not a complete transcript audit, code audit, or proof that any historical feature was successfully implemented. Attribution is deliberately broad where the archive does not support a precise chat-level claim. Current-system mappings are conceptual unless an independently verified implementation is specifically identified.

### 1.1 Source register

| ID | Historical source | Recoverable material |
|---|---|---|
| S01 | Minecraft-like Simulation Concept (May 2025) | Autonomous NPCs, construction, towns and castles, jobs, breeding, genetics, war, world history, genealogies and player participation. |
| S02 | WorldSimulation master itinerary and C# 3D Simulation Roadmap conversations (May 2025) | Seeded genetics, neural behavior, individual beliefs, social relationships, ideology, faction formation, culture, persistence and timeline variants. |
| S03 | Market Viability Analysis and subsequent expanded roadmap work (May 2025) | Broad simulation/product ambitions, historical synthesis, social systems, branching and long-term architecture. |
| S04 | Simulation Progress Overview and WorldSimulation restart/planning conversations (May 2025) | CanonKeeper, modular responsibilities, snapshots, timeline continuity, causal records and orderly development. |
| S05 | GPT Module Patching Policy, Code Logic Critique, Error Fix Plan, SaveManager work (May 2025) | Governance lessons, persistence concerns, integration and regression risks; implementation details are historical only. |
| S06 | Spore 2 Hyperanalysis and Critique / Build Verification Options (November 2026) | Current-project audit context and emphasis on reproducible verification; not evidence of a specific legacy feature. |
| S07 | Spore_2_Civilization_Leap_Master_Design_Provisional.md (27 November 2026) | More recent provisional civilization design: emergent rather than scripted progression, costly cognition, cultural transmission, persistent places, cooperation, storage and exchange. A contemporary cross-reference, not a 2025 source or new authorization. |
| S08 | Current Spore 2 project handover and VISUAL-002 M1 evidence (November 2026) | Current scope, visual priority, known systems, implementation freeze and independent gate requirements. |

The source IDs are local to this reference. They identify conversations or documents by title/topic; they are not invented repository paths, transcript line numbers or commit identifiers. Where future contributors can locate the original materials, they should add precise references without rewriting historical intent.

## 2. Recovered design thesis

A living universe should develop without needing the player to advance it through a predetermined sequence. The player should be able to observe, understand, influence and potentially experience its development at different scales. Biology, intelligence, culture and civilization should be continuous possibilities of the same underlying world, not guaranteed milestones.

This is a synthesis of historical ambitions and the more recent provisional civilization design. It is a candidate long-term identity, not a claim about finished gameplay.

The principal distinction is between **simulated causes** and **player-facing interpretations**. A population does not form a kingdom because a UI label says it has reached a kingdom stage; observable political organization may warrant such a label after the underlying processes occur. Failure, extinction, stagnation, fragmentation and divergence must remain valid outcomes.

### 2.1 Principles worth preserving

- **Autonomy:** the world can develop without repeated player intervention.
- **Continuity:** ecological, biological, social and historical changes should retain meaningful relationships rather than reset at arbitrary stage boundaries.
- **Causality:** significant events should have inspectable causes and consequences when the underlying evidence supports them. Unknown causes remain unknown.
- **Variation:** multiple evolutionary and social outcomes are valid; intelligent life and civilization are not inevitable.
- **Costs and constraints:** cognition, reproduction, learning, migration, cooperation and construction should not be free magic.
- **Visible consequences:** prioritize ways players can see and experience change, rather than producing more invisible statistics alone.
- **Bounded simulation:** represent processes at an appropriate scale; full-detail individual simulation across every planet is not a prerequisite.
- **Accessibility:** preserve a practical, low-cost development and play experience; the earlier project explicitly required free development software. Avoid mandatory paid runtime services absent a separately approved product decision.

## 3. Recovery register

**Status vocabulary:** INTEGRATED = a related foundation exists (not necessarily feature parity); CANDIDATE = worthwhile for future evaluation; DEFERRED = meaningful but premature; REJECTED = historical approach not recommended for reuse as-is. No entry is authorized for implementation by this document.

**Priority vocabulary:** P1 = strong potential to improve future player-facing design; P2 = valuable supporting system; P3 = specialized or late-stage concept. These are qualitative advisory rankings, not development order, cost estimates or scheduled milestones.

| ID | Concept | Origin | Relationship to Spore 2 | Status / priority |
|---|---|---|---|---|
| LC-01 | Heredity and evolutionary ancestry | S01–S02 | Existing evolutionary lineages and species traits offer a conceptual foundation | INTEGRATED foundation; extensions P2 |
| LC-02 | Autonomous individual behavior | S01–S02 | Existing close-up agent observation and behavior offer a starting point; exact feature parity not established | INTEGRATED foundation; extensions P1 |
| LC-03 | Emergent civilization and specialization | S01–S03, S07 | Existing civilization-related simulation concepts should be inventoried before adding anything | CANDIDATE P1 |
| LC-04 | Persistent settlement geography and construction | S01–S02, S07 | Planet and patch views could express actual persistent places | CANDIDATE P1 |
| LC-05 | Player embodiment and exploration | S01 | Close-up views and intervention are adjacent, not equivalent to direct creature control | CANDIDATE P1 |
| LC-06 | Historical canon and causal explanation | S02–S04 | Chronicle, Story, Why? and death archive form related foundations | INTEGRATED foundation; extensions P2 |
| LC-07 | Historical observation and timeline branching | S02–S04 | Saves provide a foundation, not historical reconstruction or branch management | CANDIDATE P2 |
| LC-08 | Relationships, kinship and mentorship | S01–S02 | Species lineage is not an individual family tree | DEFERRED P2 |
| LC-09 | Learning, cultural memory and transmission | S02–S03, S07 | Existing learning/knowhow systems may overlap; audit first | CANDIDATE P2 |
| LC-10 | Beliefs, ideology and factions | S02–S04 | Social complexity must rest on simulated interaction, not labels | DEFERRED P3 |
| LC-11 | Exchange, migration and conflict | S01–S03, S07 | Existing town, war, movement and economy-related systems may overlap; verify before extending | CANDIDATE P1 |
| LC-12 | Narrative synthesis and historical interpretation | S02–S04 | Existing Story and Why? systems offer a related foundation | DEFERRED P3 |
| LC-13 | Modding, education, export and multiplayer concepts | S02–S04 | Product extensions, not core visual milestones | DEFERRED P3 |
| LC-14 | Modular architecture and verification | S05–S06, S08 | Current bounded Git changes, deterministic tests and independent audits supersede legacy patch policy | INTEGRATED principle |

### 3.1 LC-01 — Heredity and ancestry

**Historical intent:** individuals and populations carry inherited characteristics; genetics, breeding, variation and ancestry contribute to the history of a world. The Minecraft-like concept proposed pedigrees reminiscent of Crusader Kings.

**Potential extension:** make biological inheritance visually legible through related body plans, coloration and traits. Later, evaluate bounded individual genealogy for focal populations or intelligent societies. Distinguish species-level evolutionary lineage, individual parentage and culturally recognized family relationships; these are different kinds of identity.

**Guardrails:** no replacement of the existing lineage system, no speculative archive expansion, no new authoritative genetics fields during VISUAL-002, and no retroactive invention of missing ancestry. Any future genealogy requires identity, retention, save migration and performance decisions.

### 3.2 LC-02 — Autonomous individuals

**Historical intent:** agents possess needs, goals, motivation, behavioral state, neural or adaptive decision mechanisms and the ability to interact with their environment.

**Potential extension:** render meaningful differences in actual behavior (resting, moving, feeding, fleeing, interacting) where the simulation already provides the relevant state. Evaluate deeper individual cognition only after understanding existing systems and scale limits.

**Guardrails:** visual animation does not create simulation events. Do not run expensive inference for every organism or introduce new cognition purely to justify an animation. A renderer is a consumer of authoritative state.

### 3.3 LC-03 / LC-04 / LC-11 — Civilization as a visible, situated process

**Historical intent:** autonomous inhabitants build, specialize, trade, establish settlements, migrate, form groups and wage conflicts; the earlier concept included recognizable rooms, buildings, towns, castles and evolving societies.

**Contemporary constraint:** the provisional civilization design favors emergence through cognition, cooperation, construction, specialization, storage, exchange and cultural transmission, not scripted unlocks. Multi-species contact, collapse and stagnation are valid.

**Potential extension:** map actual settlement locations, structures, movement corridors and changes in land use to visible representations. A town should increasingly resemble a place with an observable history, not simply a number on a planet panel. Where the underlying model has sufficient evidence, distinguish trade, migration and conflict visually.

**Guardrails:** do not duplicate existing town/war/knowhow mechanics. Do not invent roads, buildings, institutional state or trade flows and present them as simulated facts. Cosmetic embellishment must be distinguishable from authoritative state. No universal tech tree or predetermined medieval-to-modern sequence is implied.

### 3.4 LC-05 — Player embodiment and exploration

**Historical intent:** the player may enter a world already shaped by autonomous NPCs, interact with it and participate in its ongoing history.

**Potential extension (new synthesis):** consider three complementary modes in a later design study: observation, mediated intervention and bounded embodiment of a focal organism. These are candidate interaction modes, not promised gameplay or named stages. Camera and input interfaces should ideally remain adaptable enough to support a future study without prematurely building a character controller.

**Guardrails:** embodiment must not suspend the wider world by default or grant an arbitrary override of ecological constraints. Existing close-up intervention should not be misrepresented as embodiment. No first-person/third-person mode, movement controller or new input scheme is authorized here.

### 3.5 LC-06 / LC-07 — Historical canon, continuity and alternate histories

**Historical intent:** CanonKeeper preserved meaningful events and agent/faction histories; snapshot, timeline, fork, replay and variant-analysis concepts supported alternate world histories. Some earlier plans included `soul_tag`, `fate_chain`, ideological fractures and branch reconciliation.

**Current relationship:** Chronicle, Story, Why?, lineage information, death archive and save/load address parts of this problem. None should be replaced merely to recover the old name.

**Potential extension:** allow players to interpret significant eras, trace consequences, and eventually fork an explicitly identified checkpoint into an independent future. Replay, historical inspection and branching have distinct requirements. A save is a checkpoint, not necessarily a recording of all preceding state. Historical reconstruction must distinguish recorded fact, inference and unavailable information.

**Guardrails:** never fabricate lost history; do not reintroduce legacy identity fields automatically. Branches would need independent identities, deterministic continuation rules, save isolation and bounded retention. Do not implement timelines, new archive fields or hash changes during the visual leap. Earlier metaphysical or ideological fracture mechanics are optional historical ideas, not requirements.

### 3.6 LC-08 / LC-09 / LC-10 — Social inheritance, culture and ideology

**Historical intent:** relationships, mentorship, parent-child bonds, personality, belief drift, faction formation, doctrinal reformation and cultural memory could create social histories.

**Potential extension:** study bounded models of learning and cultural transmission before attempting individual belief systems. Knowledge can spread, change or disappear. Persistent social relationships could become relevant for focal intelligent populations if the model supports them. Institutions and factions should be interpretations of actual persistent cooperation, disagreement and organization.

**Guardrails:** avoid premature personification of nonhuman organisms, free or unlimited cognition, automatic religions/ideologies, universal human-like societies, and planet-wide individual relationship matrices. Human-style dynasties and institutions are possible outcomes, not prerequisites for intelligence.

### 3.7 LC-12 / LC-13 — Storytelling and product extensions

**Historical intent:** GPT-driven conversations, dialogue memory, narrative summaries, long-form histories, replay, educational artifacts, export, modding and possible multiplayer.

**Potential extension:** prioritize grounded player-readable chronicles and causal explanations. Optional narrative synthesis may someday interpret verified facts, provided it cannot mutate simulation state or silently invent canon. Other product extensions require separate viability and architecture review.

**Guardrails:** no mandatory external LLM, no pay-per-agent inference loop, no generated dialogue as historical fact, no multiplayer architecture or API expansion solely for anticipated requirements. Keep the game playable without these systems.

## 4. What not to recover as-is

| Legacy approach | Disposition | Reason |
|---|---|---|
| Old Unity/C# or Python simulation modules | REJECTED as a direct port | Different engine, state and architectural contracts; preserve design intent instead. |
| Mandatory SQLite/SQL runtime authority | REJECTED as a default requirement | Existing save and simulation ownership must be respected; database adoption requires evidence of need. |
| Global GPT dialogue/inference for every agent | REJECTED as a default architecture | Cost, latency, reproducibility, availability and scaling risks. |
| Full individual-detail simulation everywhere | REJECTED as a default | Prefer aggregation and bounded focal detail where appropriate; exact scaling model requires design. |
| Full-file replacement mandates and character-count gates | REJECTED as acceptance criteria | Bounded diffs, behavior tests, contracts and independent review are more meaningful than line or character growth. |
| Huge sequential roadmaps treated as implementation mandates | REJECTED | Maintain a design library, but authorize small verifiable milestones. |
| Scripted or guaranteed universal social progression | REJECTED as a general rule | Undermines emergent civilization and the possibility of failure or divergence. |
| Unconditional history fabrication or retrospective inference presented as fact | REJECTED | Contradicts causal and archival integrity. |

Rejected here means an advisory recommendation not to reuse the historical approach as-is, not an irrevocable ban imposed by this reference. A later explicit decision may reassess any approach.

## 5. Relevance to the current visual initiative

The active objective remains a more compelling player experience: improved 3D biological models, readable populated surfaces, planetary rotation, visible solar-system motion, scale transitions, camera navigation and improved UI. The existing M1–M6 specifications and approvals remain authoritative.

Legacy ideas may provide **design lenses** for future authorized visual work. They do not add acceptance criteria or tasks to the current milestones.

| Lens | Question for future authorized work | Boundary |
|---|---|---|
| Biological identity | Can a player distinguish related body plans and biological variation? | Existing authoritative species/trait data only unless separately authorized. |
| Observable behavior | Can a player recognize motion, posture and activity? | Animation is presentation, not an ecological rule. |
| Persistent places | Can a player understand how a local scene relates to the planet? | Do not add settlements or infrastructure without model evidence. |
| Future embodiment | Are observation and camera boundaries understandable and maintainable? | No speculative controller or camera refactor. |
| Historical continuity | Does the presentation make change over time understandable? | No new chronology, replay or archive implementation. |
| Cosmic continuity | Can players understand the relationship of a surface, planet and system? | Respect the existing clock, scale semantics and approved milestone design. |

A visual system can use cosmetic animation and representational abstraction where explicitly appropriate. It must not be mistaken for evidence of real simulation changes. Do not conflate camera orbit with physical planetary rotation, or visual orbital motion with authoritative physics, without the approved design specifying the distinction.

## 6. Candidate sequencing after the visual leap

This is an advisory dependency order, not an expansion of M1–M6 or a new numbered roadmap. Review after the current visual milestones and independent playtesting. Reorder based on actual player experience, technical constraints and the Director's decision.

1. **Player experience review:** assess navigation, observation, creation, intervention, comprehension and enjoyment. Identify the largest demonstrated experience gap.
2. **Focal exploration/embodiment feasibility:** assess controls, simulation continuity, camera and input contracts, and whether embodiment improves gameplay enough to justify it.
3. **Visible civilization geography:** inventory existing settlement, knowhow, war, exchange and movement state before proposing physical representations or new simulation processes.
4. **History and genealogy feasibility:** evaluate the value and cost of historical inspection, bounded individual ancestry, and checkpoint branching separately.
5. **Cultural and social depth:** examine learning/transmission first, then relationships, institutions, beliefs and factions only when warranted by the model and player goals.
6. **Optional narrative/product extensions:** assess grounded synthesis, export, modding, education and multiplayer on their own merits.

No feature in this sequence is a prerequisite for declaring the current visual leap successful unless already specified in its authoritative acceptance criteria.

## 7. Governance for activating a recovered concept

Before any LC entry becomes implementation work, require a separate proposal containing:

- Concept ID and actual player-facing problem or opportunity.
- Evidence of existing equivalent/partial functionality and a duplication check.
- Explicit scope, exclusions, authoritative state ownership and integration boundaries.
- Impact on RNG, clock, determinism, saves/migrations, reference fixtures and performance.
- Scale and resource budget, including mobile where applicable.
- Observable acceptance criteria, negative tests and the relevant model/page/visual gates.
- A bounded implementation plan, rollback path, and explicit authorization from the applicable project authority.

Development, audit and independent verification remain separate responsibilities. A historical idea, an archived roadmap, a suggestion from an AI, or an entry in this reference does not grant implementation authority. Preserve the existing approval and independent verification process.

## 8. Archival and maintenance instructions

Freebuff should place this file unchanged in the repository's established reference folder, following its existing naming convention if needed. If the reference folder has an index, the index may receive a short documentation-only entry identifying this as a nonbinding historical concept register. Do not create a competing reference hierarchy merely to accommodate this file.

Record any future refinement with revision/date, provenance, reason and disposition. When an idea is explicitly activated, link its authoritative proposal or milestone from the register; do not silently rewrite this historical document into a task list. Do not label a feature INTEGRATED without establishing what actually exists; distinguish a related foundation from full implementation.

The initial placement is a documentation-only operation. It must not interfere with Codex's frozen-SHA checkout. Do not move the verification target to a later documentation commit, alter tests or production files, or change the authorization register. If repository governance requires approval before even documentation-only changes during the freeze, obtain that approval or hold the file outside the repository until placement is permitted.

## 9. Final disposition

Retain the strongest ambitions of the earlier projects: autonomous life, evolutionary continuity, visible societies, meaningful history and a player who can experience the results. Preserve them as design knowledge, not as inherited technical obligations.

The immediate development focus stays on delivering and independently verifying the current visual experience. The archive exists to keep future possibilities available without allowing them to interrupt current work.

**End of REF-LEGACY-001 — reference only; no implementation authorization.**
