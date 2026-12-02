# PLAYER-001 — The Player Experience

**Status:** design proposal; not an implementation authorization.  
**Author:** independent auditor/designer, GPT.  
**Source baseline:** `JexBrobeck/spore2-snapshot` at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.  
**Companion proposals:** EMERGENT-COSMOS-001, LIFE-001, CIV-001.  
**Dependencies:** M1 performance acceptance, M6 exploration experiments, stable save and identity contracts. These are dependencies for integration, not reasons to stop design work.

## 1. Product promise

Spore 2 is an open-ended evolutionary world simulator in which the player can shape, explore and understand a living universe. The player should be able to descend from a star system to a particular creature, observe its life, return centuries later and discover what happened to its descendants or civilization. The universe should be interesting even if the player never intervenes. Every scale should offer a different kind of agency, rather than requiring the same click-and-wait pattern at larger magnifications.

The experience is not a linear campaign from cell to empire. Evolution has no predetermined destination; intelligence is not guaranteed; extinction, stagnation, peaceful coexistence and unfamiliar forms of civilization are valid outcomes. Normal and Unlimited remain sandbox modes, not difficulty labels for a compulsory campaign. Optional direction is valuable but a player must be able to disable it without affecting the world's trajectory.

The central emotional promise is **continuity with consequence**: the things discovered today can matter when the player returns tomorrow. The central mechanical promise is **discover → investigate → decide → advance → remember**. Every new system should answer which of these activities it improves and how the player perceives its consequences.

## 2. Existing source and limits

This proposal is grounded in the following inspected source at the baseline above. It does not establish that every feature is reliable or satisfying in actual gameplay; that requires independent playtesting.

| Source | Existing foundation | Proposed extension |
|---|---|---|
| `start.js` | Normal/Unlimited, random/custom system, optional goals | First-session guidance and resumable player intentions |
| `goals.js` | Create, Evolve, Civilise, Survive, Experiment, Chaos; milestones read state; energy rewards in Normal; saved reward claims | Meaningful objectives with visible progress, evidence and non-grinding rewards |
| `powers.js` | Energy bank, unlockable powers, claims, designs, save hooks | Explicit intervention consequences and experiment comparison |
| `view.js` | Scale transitions, breadcrumbs and Find | Geographic continuity and a persistent return trail |
| `story.js` | Prioritized events and Why? chains; ledger first, inference labeled | Event discovery, follow-ups and competing story threads |
| `insight.js` | Technology, relations, lineage fate, lost lineages and history | Unified discovery journal and inspectable claims |
| `lives.js` | Follow ordinary lives, remember conversations, continue through a child | Persistent wildlife observation and richer family history (LIFE-001) |
| `AI-COLLABORATION/PLAYTEST-CHARTER.md` | Independent interface-first evaluation | Gameplay-specific scenarios under the existing charter |
| `AI-COLLABORATION/PLAYTEST-SCENARIOS.md` | Reproducible scenario matrix | New player, explorer, observer and returning-player studies |

Current CloseUp is a local representation with its own clock; the planet waits while watching it in the canonical loop. A continuous real-time living surface is a future architecture, not a current capability. Likewise, autonomous extraterrestrial civilizations, persistent individual wildlife and generated mysteries remain proposals. Neither the design nor mockups should imply those systems are implemented.

## 3. Design pillars and anti-goals

1. **Discovery with substance.** New things are meaningful because they reflect the simulation or a disclosed presentation convention, not because they trigger a collectible notification.
2. **Agency without coercion.** Observe freely; intervene deliberately. Do not require intervention to access basic knowledge, camera controls, saves or accessibility features.
3. **Continuity across scales.** A planet, region, lineage, person and historical event have stable references. Moving the camera must not silently replace them with unrelated content.
4. **Consequences that can be understood.** Explain measured causes and label uncertain inferences. Show tradeoffs rather than guaranteed outcomes.
5. **Respect for time.** Waiting for emergent events may be enjoyable when the player chooses it; waiting for menus, transitions, grind or undisclosed simulation debt is not.
6. **Varied outcomes.** Different anatomy, climates and histories lead to different discoveries and opportunities. Do not force all worlds to resemble human history.
7. **Accessible depth.** Core actions are obvious; technical details are expandable. Do not hide the richness of the model, but do not demand expert knowledge before play.

Anti-goals: daily login rewards, artificial scarcity of observation, mandatory tutorial chores, forced combat, obligatory civilization advancement, deceptive rarity odds, monetized time pressure, omniscient NPC dialogue, fake histories, and achievements that require destabilizing a beloved world. No implementation should make the base sandbox less usable in order to sell progression.

## 4. Player roles and session intents

Roles are optional lenses, not permanent classes. Players can move between them at any time without resetting their universe.

| Lens | Typical session | Reward |
|---|---|---|
| Naturalist | Find a new lineage, inspect its diet, observe behavior | Understanding and attachment |
| Creator | Sculpt a world, design a viable organism, test environmental changes | Creative expression and consequences |
| Historian | Follow a settlement, investigate its wars, trace its ruins | A coherent, surprising history |
| Guardian | Protect a vulnerable ecosystem or community with limited intervention | Difficult choices and stewardship |
| Experimentalist | Compare two saved branches with a controlled change | Evidence and discovery |
| Explorer | Descend into terrain, visit landmarks, search for unfamiliar life | Spatial wonder and discovery |
| Cosmic observer | Survey other worlds and, eventually, encounter independent life | Long-horizon curiosity |

The UI should not label the player as morally good or bad. The current Chaos goal path remains a voluntary sandbox option, not a default recommendation. A peaceful observer should not be less successful because they do not use expensive powers.

## 5. The gameplay loop at each scale

| Scale | Discover | Investigate | Decide | Observe consequence |
|---|---|---|---|---|
| System | Worlds, orbital conditions | Climate potential and history | Visit, claim, or leave alone | Climate and habitability change |
| Planet | Biomes, extinctions, migration | Maps, trends, Why? | Change environmental conditions or wait | Ecosystem response |
| Region | Habitat, rivers, settlements | Local food, water, terrain | Visit, mark, restore, or observe | Local changes and continuity |
| Organism | Behavior, traits, ancestry | Inspect, follow, compare | Observe or use a clearly identified intervention | Survival, reproduction, evolution |
| Settlement | Trade, construction, conflict | Institutions, households, recorded grievances | Observe, aid, teach, or withhold intervention | Demography and history |
| Individual | Life, family and memory | Biography, relationships, recorded activity | Follow, communicate where supported, or leave | Later life and descendants |
| Deep time | Major transitions and losses | Long-run records and lineage relationships | Choose next checkpoint or fork a save | Accumulated history |

Cosmic and persistent wildlife examples are future design targets, not claims about current availability. A view should expose actions appropriate to its authority: a representative fern is not an individually editable authoritative organism. A generated landscape landmark is not automatically a recorded historical site.

## 6. First-session design

Target a player who has never seen the simulator. Proposed learning sequence, with no forced completion:

- **Arrival (first minute):** choose Normal or Unlimited; show a simple description of the world and the main camera/time controls. Do not require a name or extensive customization to begin. Start screen may offer a recommended world alongside the existing random/custom choices.
- **Orientation (minutes 1–3):** show where the player is, what is alive, whether time is paused and how to inspect or return. Let the player freely explore before suggesting a task.
- **First discovery (minutes 3–5):** use an existing lineage or a real recorded event if available. Explain one trait or ecological relationship; link to Why? when supported. Do not manufacture a dramatic event if nothing has occurred.
- **First choice (minutes 5–10):** offer two or three optional actions, including simply observing. Explain the cost, target and uncertainty of a world-changing action before it commits.
- **First return:** let the player save and leave with an explicit bookmark or question. On reload, present their last selected thread and what changed in simulated time. No offline advancement unless explicitly chosen in a separately approved feature.

The timings are exploratory design targets, not acceptance thresholds. Test with unfamiliar players rather than tuning to experienced developers. If the starter world has no life, offer a relevant climate or seeding discovery instead of implying a bug. Existing tutorials or help text should not be duplicated in competing overlays.

## 7. Navigation and scale continuity

M6 should ultimately provide a coherent journey from rotating system bodies to globe, regional view and walkable landscape. The experience must retain identity, geographic selection and intent even if the renderer changes representation or physical scale.

Proposed navigation state: system/body ID, geographic position, selected entity reference, view, camera orientation, local scale, return stack and time-control state. These are presentation or player-profile values, not ecological facts. Rebase local render origins without moving the geographic observer. Retain a safe fallback when a target disappears: return to the last known area, explain why the exact entity is unavailable, and do not manufacture a replacement.

Desktop: keyboard/mouse and accessible button alternatives, adjustable sensitivity, invert look, pause and escape. Mobile: thumb-reachable move/look controls, visible cancel/back, no gesture dependency for critical actions, no panel covering all navigation. A single tap should not ambiguously mean both inspect and alter. Support reduced motion and an immediate scale-switch option rather than forcing cinematic transitions.

Transition states must be explicit: requested, loading, usable, failed or cancelled. Do not label the view usable merely because a scene flag changed. First usable terrain, input readiness, geometry completeness and optional high-detail readiness are separate measures. Show prior view or clear loading feedback during preparation; avoid a blank world without explanation. Cancellation and rapid reversal must release temporary resources and avoid stale results.

## 8. Progression without mandatory grinding

Preserve existing Normal and Unlimited semantics unless separately approved. Normal energy constrains interventions; Unlimited gives access to powers and experimentation. Neither mode should restrict core inspection, reading history, basic exploration or saving. Optional goal milestones may reward energy in Normal as they currently do, but cannot be the only way to enjoy play.

Proposal: three distinct kinds of progress.

- **Knowledge:** discoveries, evidence-backed observations, known lineages, historical understanding. Not a currency; never a prerequisite to basic inspection.
- **Capability:** existing power unlocks and intervention energy, with clearly described effects and tradeoffs. No arbitrary new power tier in this document.
- **Personal continuity:** bookmarks, followed lives, named places, journal entries, saved worlds and chosen projects. Emotional rather than numerical progress.

Avoid awarding points for repeated camera visits, redundant scans or spamming time acceleration. Do not reward extinction farming or repeated destructive intervention unless the player deliberately chose an experimental goal and the goal semantics justify it. Repeated milestone payouts must remain idempotent across saves, reloads and imported worlds. A save fork must retain its own claim history and should not silently merge balances.

Propose a balance study of current energy income, claim costs, design costs and goal rewards across different starting worlds. Record time spent waiting solely for currency. Compare optional milestone rewards against ordinary income. Do not choose permanent prices or alter unlock dependencies until measured and approved. Make locked powers explain their prerequisites and cost without hiding what they do.

## 9. Discoveries, journal and curiosity

A discovery is a player-facing reference to something observed, learned or inferred. The journal must not become an alternate source of truth for the model. It should organize existing evidence and clearly distinguish generated annotations.

Proposed discovery record: stable ID, world/body ID, subject kind and ID, observed simulation timestamp, player session timestamp where useful, discovery category, source references, evidence status, optional location, title, user notes and bookmark state. Deduplicate by semantic event identity rather than title. A changed observation creates a new entry linked to the earlier one. Deleting a journal entry must not delete world history.

Evidence statuses: **recorded** (model event or authoritative record), **observed** (actual presentation observation), **inferred** (explanation derived from recorded facts), **hypothetical** (counterfactual or proposed explanation), **unknown/unavailable** (insufficient retained evidence). Generated representative vegetation and reconstructed sub-cell geography must be identifiable when inspected. The journal may show a player-facing discovery about them but must not silently assert a new simulation fact.

Useful entry families: first encounter with a lineage, evolutionary change, habitat shift, followed life event, settlement foundation, invention, conflict and peace, ecological recovery, extinction, significant intervention, rediscovered ruins and future anomalous phenomenon. Discovery rarity should depend on actual model conditions, not an arbitrary rarity color or loot-roll system.

Notifications should be optional and grouped: critical world changes, followed subjects, discoveries and routine summaries. Never auto-pause or steal the camera unless the player enabled that rule. Preserve a history of dismissed notifications if the underlying event is still recorded. A quiet planet is a valid experience; offer meaningful inspectable questions instead of fake alerts.

## 10. The player journal as a return loop

At the end of a session, allow the player to leave a question: Will this species survive? Will these peoples make peace? What will happen to this coast after the climate shifts? Save a bookmark tied to real model identity and the current simulation timestamp. On return, show the last viewpoint, chosen question and a compact timeline of changes since the bookmark, if any. If the player did not advance time, say so rather than creating a fictitious recap.

A journal can contain personal notes, screenshots, a lineage tree, a location collection and experimental comparisons. Export a portable summary only with explicit user action. Avoid hidden telemetry and upload-by-default; retain player-generated screenshots locally unless the player chooses to share. Save files remain the authority for game state. Journal indexing should be bounded and tolerate missing archive entries without corrupting saves.

Suggested player project templates: follow an ecosystem, preserve a lineage, observe a town through a century, trace a family, build a viable world, compare two climates, discover intelligent life. These are optional user-defined intentions. Completion should be determined by actual evidence, and an unexpected extinction or collapse may be a legitimate ending to a project, not a failure screen.

## 11. Interventions and experiment integrity

Interventions are powerful because the world usually operates without them. Group existing and future actions by target and consequence: environmental, biological design, local gifts, cultural communication, planetary claim and destructive changes. Expose target, scope, cost, requirements, reversibility and known uncertainty before action. For destructive or large-scope changes, offer a clear confirmation and an optional save/fork, not a compulsory interruption for every small action.

Proposed action receipt: action ID, parameters, target IDs, model time, energy delta, whether committed, outcome evidence and links to later consequences. Distinguish immediate effect from inferred downstream effect. A changed rainfall pattern followed by a population collapse does not prove the intervention was its sole cause. Use the ledger and Why? with appropriate qualifications. Do not add action receipts to simulation randomness or allow the journal to drive events.

Experiment mode should support a reproducible pair of worlds or saved checkpoints: common baseline, one declared change, same simulation horizon, matched settings, side-by-side outcomes. Use existing Lab copies and file saves where possible. A comparison is not proof of causality if RNG paths diverge, multiple settings changed or only one realization was observed; explain that limitation and offer multiple seeds. Player-created experiments should be distinguished from developer calibration tests. Do not expose debug APIs as normal gameplay commands.

Undo is not a universal promise: a local UI change can be undone, but a committed simulation intervention may require loading a prior save or forking a checkpoint. Never silently roll back years of history. Preserve the original branch when making a comparison.

## 12. Time, pacing and attention

Time is a player instrument, not a background reward machine. Preserve fixed-step scheduling and the canonical distinction between planetary and CloseUp clocks until a new shared-time design is approved. Clearly show active clock domain and whether the planet is waiting. Do not allow visual frame rate to determine authoritative outcomes. Use explicit milestones and stop rules: pause at next recorded extinction, discovery, settlement foundation or selected year if the player enables it. Stop at a completed model step, not halfway through a save-sensitive phase.

Deep-time skips should use model-supported coarse transitions and honestly summarize lost resolution. Do not present invented year-by-year biographies for intervals that were never simulated. Offer a timeline with labeled gaps and uncertainty. A long simulation may need bounded work per frame, pause/resume and cancellation; do not discard scheduled model work to make the UI seem fast. Performance behavior and model semantics remain separately audited.

Three useful session patterns: a five-minute check on a followed subject, a twenty-minute exploration of a region, and a longer deep-time experiment. These are not required durations. Let players interrupt all three safely, save, and return without losing their selected thread. No daily streaks or penalties for taking a break.

## 13. Interface architecture

Use progressive disclosure rather than an all-purpose dashboard.

- **World HUD:** location/scale, time and pause status, selected subject, relevant navigation, optional energy and goals. Keep the world visually central.
- **Context panel:** what is selected, what is known, relevant actions, Why?, follow/bookmark and related subjects. Show unavailable actions with reasons when helpful.
- **Journal/history:** discoveries, followed subjects, chronology, notes and comparisons. This is an optional panel, not a modal that blocks exploration.
- **Maps and overlays:** climate, ecology, populations, culture, territory, trade and events. Legends must state units and meaning; overlapping territorial claims require separate layers when supported.
- **Advanced inspector:** model details, measured quantities, uncertainty and technical history. No default exposure of raw debug fields or developer-only toggles.

Design for a 400×850 mobile viewport and desktop, but do not interpret the existing benchmark viewport as the sole UX target. Measure touch targets, keyboard navigation, scroll behavior, focus restoration, text scaling, contrast and reduced-motion settings. Never rely exclusively on color or sound for important information. Add volume controls and mute before adding persistent environmental audio. Avoid gratuitous full-screen prompts. A player who closes the panel should be able to reopen it without losing selection.

## 14. Long-horizon gameplay and optional mysteries

LIFE-001 supplies potential emotional continuity; CIV-001 supplies collective history; EMERGENT-COSMOS-001 supplies independent intelligence and eventual universe-specific phenomena. PLAYER-001 defines how those systems become discoverable without turning them into required quest chains.

A player could follow a creature, later follow descendants or a related lineage, watch a people emerge, visit its settlements, and discover records of its culture centuries later. Only relationships supported by retained data may be asserted. A missing ancestry chain must stay missing. Some universes may never develop intelligent life; they still offer exploration and ecology.

Future unusual laws should have evidence, uncertainty and consistent constraints. Discovery can occur through observation or civilizations' research, not a mandatory achievement checklist. Do not advertise that a hidden phenomenon exists in every universe. Provide spoiler settings and separate player knowledge from civilization knowledge. A world without exotic phenomena must remain complete and enjoyable. The specific mechanics and fictional nomenclature belong to MYSTERY-001, not this document.

## 15. Evaluation: playability before feature count

Use the existing independent playtest charter. No source edits during playtesting, no privileged debug commands unless separately authorized, no causal claims without evidence. The following are new proposed scenarios, not replacements for the existing scenario matrix. Record commit, seed, settings, environment, initial state, player actions, screenshots and observed outcomes. Preserve failed and confusing sessions. Separate technical gate failures from UX problems.

| Scenario | Task | Evidence and success question |
|---|---|---|
| P01 First launch | Begin an unfamiliar world without instruction | Can player locate pause, inspect and return without external help? |
| P02 Goal-free observer | Disable goals, watch world | Is meaningful discovery available without goal rewards? |
| P03 Normal intervention | Choose a modest action | Does player understand cost, target and uncertainty before commitment? |
| P04 Unlimited sandbox | Design or modify freely | Are restrictions and mode semantics clear? |
| P05 Cross-scale journey | System → globe → region → close-up → return | Is location/selection preserved and cancellation usable? |
| P06 Follow a subject | Bookmark a lineage or supported life | Can player find it later, including death or missing record? |
| P07 Save and return | Save, leave, reload | Is the selected thread recoverable without fake offline events? |
| P08 Quiet world | Observe without major events | Are meaningful questions available without fabricated drama? |
| P09 Loss and uncertainty | Inspect an extinct or unrecorded subject | Does UI distinguish known fate, inference and unknown? |
| P10 Goal claims | Earn milestone, save/reload | No duplicate payout; disabling goals does not mutate world trajectory |
| P11 Experiment | Compare a common checkpoint with one intervention | Are assumptions, differences and conclusions intelligible? |
| P12 Mobile navigation | Move, inspect, dismiss and cancel | No trapped panel or accidental destructive action |
| P13 Accessibility | Keyboard, text scale, reduced motion | Critical tasks usable without a single required gesture or animation |
| P14 Streaming failure | Trigger failed/cancelled transition on test build | Previous state recoverable; no stale scene or hidden model advancement |
| P15 Time domain | Move between planetary and CloseUp clocks | Player can correctly explain what is advancing and what is paused |
| P16 Long session | Follow multiple threads over an extended run | Does the journal support recall without notification overload or unbounded storage? |
| P17 Independent civilization (future) | Discover two separately evolved cultures | Player understands distinct identities and contact history |
| P18 Mystery (future) | Investigate ambiguous evidence | Unknown remains unknown; no forced reveal or false explanation |

Quantitative metrics should supplement qualitative feedback: task completion, time to first meaningful discovery, time to first usable view, transition cancellation latency, misclicks, panel recovery, ability to explain observed consequences, time spent waiting for currency, save/reload continuity and reported desire to revisit a subject. Proposed thresholds must be reviewed before testing; do not retrospectively redefine success to match a result. Small playtest samples are diagnostic, not statistically representative. No unsolicited collection of personal data.

## 16. Implementation roadmap and dependencies

**PLAYER-0 — Gameplay baseline.** Inventory existing actions and their authority. Run interface-first playtests against a stable build. Produce a player journey map, friction register and prioritized issues. Acceptance: accurate inventory, independent evidence, no claims based only on documentation.

**PLAYER-1 — Orientation and context.** Improve first-session guidance, scale breadcrumbs, pause indicators, contextual actions and accessible controls. Reuse existing UI contracts. Acceptance: unfamiliar players can orient, inspect, cancel and save; no simulation change from observing.

**PLAYER-2 — Discovery and journal.** Build a read-only event/reference adapter, bookmarks, followed-subject summaries and bounded journal storage. Acceptance: stable identities, labeled evidence, duplicate prevention, missing-record handling, round-trip save behavior and no RNG leakage.

**PLAYER-3 — Intervention UX and experiments.** Add previews, explicit scope/cost, receipts and save-fork comparison workflow. Acceptance: correct transaction semantics, no duplicate energy debit/reward, unchanged model behavior without intervention, reproducible comparisons.

**PLAYER-4 — Exploration experience.** Integrate only independently accepted M6 terrain and streaming work; ensure usable-view gates, controls, geographic return and cancellation. Acceptance: desktop/mobile movement, actual resource lifecycle, measured transitions, no hidden world changes. Do not merge experimental renderer merely because this milestone is proposed.

**PLAYER-5 — Personal and civilization continuity.** Integrate approved LIFE and CIV features into player-facing discovery and history. Acceptance: stable identity, no duplicate individuals or invented ancestry, appropriate time-domain handling, coherent settlement history.

**PLAYER-6 — Cosmic discovery and replay.** Integrate independently approved autonomous worlds, first contact and optional mystery mechanics. Acceptance: independent histories, spoiler control, evidence-grounded discoveries, ordinary universes remain satisfying.

**PLAYER-7 — Balance, accessibility and release readiness.** Evaluate Normal/Unlimited progression, performance, save stability, accessibility and sustained engagement with independent playtesters. Acceptance requires approved quantitative gates and qualitative review, not number of features shipped.

Suggested ordering: PLAYER-0 can proceed independently as design and later playtesting. PLAYER-1/2 can be scoped to existing stable functionality after approval; PLAYER-4 depends on M6 acceptance. PLAYER-5/6 depend on the corresponding simulation proposals. None of these milestones authorizes current developer scope expansion.

## 17. Technical invariants and evidence policy

- Rendering, discovery, selection and passive observation must not advance authoritative randomness or change the future. Explicit actions must be clearly separated from passive reads.
- Do not introduce a second authoritative population ledger in the UI. Respect existing save, fixed-step and cause-ledger contracts; propose migrations explicitly if needed.
- Stable identity must survive camera transitions, rebase, reload and archive loss where records remain. Unknown is valid.
- Bound caches, journals and histories; document disposal and retention. Do not silently evict protected followed-subject records.
- Every implementation proposal must state authority, dependencies, risk, test plan and rollback. Preserve prior acceptance thresholds and reference hashes unless separately authorized.
- Publish screenshots, raw logs, tests, profiles, traces and failed approaches with implementation SHA, fixture/seed, model time, viewport, device and settings. Keep a repository evidence index. Do not pass chat-only evidence as an auditable delivery.
- Treat M1 and PERF-003 separately from the gameplay design. No performance acceptance follows from this document or a screenshot. No production changes, new implementation branch, or merge are authorized here.

## 18. Open Director decisions

1. Should the default new game foreground creation, observation or free exploration? Recommendation: a flexible default with optional contextual suggestions, not a mandatory path.
2. Should the journal be per world or include an account-local collection? Recommendation: per-world first; cross-world collection later without mixing authoritative state.
3. Should Normal permit automatic pause at selected events? Recommendation: explicit opt-in, initially off.
4. Should walking be an embodied character or an observer camera? Recommendation: observer camera first, so embodiment does not accidentally introduce survival or collision semantics into the god-sandbox.
5. Should the player be able to inhabit an actual creature? Recommendation: future separate mode requiring LIFE identity and intervention contracts; not a default feature of M6.
6. Should off-screen time advance while the application is closed? Recommendation: no by default; explicit bounded advancement only if later approved.
7. How should unexpected loss be presented? Recommendation: truthful record and options to continue, fork or commemorate, never forced reload or artificial resurrection.
8. How much narrative should be authored? Recommendation: generated events and their causal explanations are primary; optional authored scenarios may teach mechanics without scripting the universe.

These recommendations are intentionally reversible. The Director owns final decisions. The strongest risk is building too much simulation depth without enough clear, satisfying player activity; the opposite risk is turning the world into a reward dispenser that undermines emergent causality. The proposed loop, authority boundaries and independent playtests are designed to keep both risks visible.

## 19. Publication and provenance

Intended repository path: `AI-COLLABORATION/reference/PLAYER-001.md`. Publish original file bytes and record SHA-256 in a documentation-only commit or design branch. Index alongside EMERGENT-COSMOS-001, LIFE-001 and CIV-001 as a proposed design. Do not implement or modify production from this specification without Director authorization and independent review.

Source inspection covered the canonical files listed in section 2 and the playtest documents. No browser playtest, simulation experiment, usability study or new code was executed for this specification. Design targets, UI concepts and roadmap are proposals, not independently verified existing features. No permanent reward values, numerical UX thresholds or new clock semantics have been selected.
