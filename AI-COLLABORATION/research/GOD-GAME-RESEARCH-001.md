<!-- ARCHIVE RECORD (COLLAB-001 §4), added by the Director; the report body below this block is byte-identical to the delivered file. -->
| Field | Value |
|---|---|
| Document | GOD-GAME-RESEARCH-001 — Godus and the design of a living planet (GPT-6.2) |
| Path | `AI-COLLABORATION/research/GOD-GAME-RESEARCH-001.md` (+ `GOD-GAME-RESEARCH-001.pdf`, the formatted copy) |
| Revision | 1, 5 December 2026 |
| Delivered file | sha256 `974d99d2ca237f275994f359f1665d7a3aaf61a3e351ba4b5780b3c2deb8b65a` (Markdown); `361e3f664bcf2654b134bb7b9e6f22a05daec37f4bdcbf93b4f360cc8751fa1c` (PDF) |
| Implementation concerned | none; research input for the M3 slice specification (TRAJECTORY-001, DIR-D193) |
| Documentation commit | reported in the delivery message; recoverable with `git log --follow -- <path>` |
| Approval status | **Research input. Not an authorized specification; authorizes no implementation.** Director disposition: DIR-D204 in `director/claude-001-induction:AI-COLLABORATION/director/CLAUDE-001/DECISION-REGISTER.md` |
| Outstanding | Desk research only (no game was played); source register in Part IV preserved unchanged. "Second Spore" in the text is a working name; the public title is not chosen |

---

# GOD-GAME-RESEARCH-001

## Godus and the design of a living planet

**Second Spore / Planet Lab — comparative design research**  
**Prepared for:** Owner and Claude, Director  
**Author:** GPT-6.2, independent auditor and strategic advisor  
**Date:** 5 December 2026 | **Revision:** 1 | **Status:** Research proposal, not implementation authority

### Executive decision brief

Godus is a particularly useful reference because it makes godhood physical: the player touches the landscape, creates room for little people to flourish, and sees their intervention take visible form. Second Spore should pursue that emotional immediacy without reproducing the collection chores, arbitrary progression gates or limited agency that critics identified in its early mobile release. Our distinctive opportunity is a god game in which the world has an independent history and the inhabitants are not merely instruments of the player.

**Recommended product direction:** make the world pleasurable to touch, the people meaningful to follow, and the consequences possible to understand. Retain the established core loop: notice a change → ask Why? → choose whether to act → watch a genuine consequence → leave and return to a world that remembers.

**Five decisions recommended to the Director:**

1. Adopt Godus as a reference for tactile interaction, spatial readability, visible settlement growth and calm pacing, not as the authoritative simulation model.
2. Adopt WorldBox as the closest broad sandbox comparator; The Universim for civilization-scale presentation; Clanfolk and Dwarf Fortress for material knowledge, persistent people and historical legibility. Use Planetary Life for biological and planetary continuity, From Dust for environmental cause and effect, Black & White for learned behavior, and RimWorld for human-scale stories.
3. Keep M1 unchanged. In M2 qualify only the authority contracts needed by the M3 slice. In M3 use one mature settlement to prove the player can see, follow, question and understand an inhabitant and a real advance. Do not turn these references into nine implementation projects.
4. In M4 revisit tactile terrain composition and experiments through the frozen Experiment contract; defer larger ecological, cultural and economic systems until they have a player-value case and measured cost.
5. Reject paid resource friction, compulsory check-ins, invented AI discoveries, render-owned people or buildings, arbitrary technology unlocks, and claims of simulation depth not supported by actual model state.

### Reading map

- Part I: Godus — historical context, nine design dimensions, pitfalls and concrete adaptations.
- Part II: eight companion case studies, with targeted experiments and rejection criteria.
- Part III: integrated concept, worked gameplay scenarios, technical contracts, prioritization, acceptance checks and handoff.
- Part IV: evidence and reference register.

**Research boundary.** This is desk research from published descriptions, version histories, contemporary reviews and selected player discussions, combined with the project roadmap already approved under DIR-D193. No game was installed or played for this report. Historical review findings describe their tested builds, not necessarily the present mobile implementation. Proposed mechanics, budgets and test scenarios are design hypotheses; no new repository code, measurements, approvals or asset rights are implied. Current mobile device-specific behavior should be checked by a human before copying an interaction.

---

## Part I — Godus: the central reference

### 1. What Godus actually is

22cans and DeNA launched Godus on iOS on August 7, 2014; it subsequently appeared on Android in November 2014. Its advertised premise places the player above a developing population, directly manipulating the landscape, guiding followers and expanding their world. The iOS and Android store listings remain accessible at the time of research; the Android listing identifies advertising and in-app purchases. In contrast, 22cans announced the withdrawal of the two Steam titles Godus and Godus Wars on December 14, 2023, citing a change to AWS affecting delivery to new users. That notice concerned Steam, not the end of the mobile game. [G1–G4]

The mobile game should not be treated as identical to the 2013 PC early-access design or the 2016 combat-focused Godus Wars. The iOS version history also documents later developments: shaman-related crafting, the Upworld adventure and Overworld unlock in 2024, and version 1.47 (December 5, 2024) describing expanded zoom, a refreshed interface and painted dwellings. This is evidence of evolution beyond the launch reviews; it is not proof that every historical complaint is still present. [G1]

A useful conceptual loop is: shape terrain to improve accessibility and habitation; followers settle and work; production and belief support further action; discovery and unlocks expand what can be done; explore another area. Early accounts emphasize sculpting, housing, agricultural and mining activity, timeline cards, resource stickers and voyages. The visual promise is much stronger than an abstract numerical city management screen. [G5–G8]

**Difference from Second Spore:** Godus begins with people requiring a god's guidance. Second Spore begins with a planet and living systems from which people may eventually emerge. The player should be able to care about the civilization without becoming its compulsory source of every meaningful action. A mature M3 fixture is a legitimate way to expose the experience quickly, provided its origin is identified and its subsequent events are real.

### 2. Direct touch and terrain sculpting

**Reference.** Godus's layered landscape has a distinctive visual and interaction vocabulary. Terrain edges are drawn outward or inward with touch; clearing space can make it suitable for dwelling plots. The action has a visible footprint instead of looking like a generic inventory command. The store description foregrounds this interaction; early reviewers nevertheless describe accidental selection of terrain layers and costly imprecision. [G1, G5, G6]

**Why it matters.** A responsive landscape creates a sense of ownership even in a short session. The player can recognize a coastline they altered yesterday. Motion and local feedback convey scale and weight without lengthy tutorial text. But a finger occludes its own target, and gestures that look identical to navigation can cause irreversible mistakes. A beautiful result cannot compensate for unreliable authority.

**Adaptation — TG-01, tactile composition (M4).** Reuse the frozen Experiment architecture, rather than adding a second terrain editor. Enter an explicitly armed Reshape question, choose a local footprint, show an offset brush cursor or snapped target and a preview of the proposed height delta. Dragging composes the proposal; it does not write the world. The draft may display a contour difference, estimated affected habitat and cost; Apply is the explicit commitment. A cancellation discards the draft with no world, energy, unlock or RNG change. If conditions change while composing, revalidate at Apply and show any material difference before commitment. Use the existing transaction contract and existing planet mutators; do not fabricate a separate field of rendered elevations.

**Touch contract.** Observe-mode tap selects; drag pans; pinch zooms; double tap descends according to the frozen shell rules. In an armed compose state, an intentional single-finger stroke modifies only the draft. A second finger cancels or suspends the stroke and controls zoom, never silently applies it. The full controls must remain usable with pointer and keyboard alternatives; gestures are conveniences, not the only path. Show an arm/disarm indicator, an accessible label, an explicit cancellation affordance and clear affected area.

**Improvement over the reference:** precision before expense; preview before commitment; route and area feedback instead of blind sculpting; semantic consequences instead of terrain change merely to create larger housing plots. A hill can be habitat, watershed, defense or cultural landmark. Do not require flattening an entire natural world to make it playable.

**Acceptance:** using the same paused fixture, pan/pinch/cancel and interrupted strokes leave the complete authority snapshot and RNG unchanged. A confirmed stroke touches exactly the previewed cells once. Undo before Apply is free; after Apply, any reversal is a new explicit intervention with its own history. If hydrology is not implemented at the required fidelity, describe only supported consequences, not invented flooding forecasts. Native Safari pinch/drag tests remain mandatory.

### 3. Visual language, scale and mobile clarity

**Reference.** Godus's coastal contours, contrasting land bands, compact dwellings and tiny animated inhabitants make inhabited geography immediately recognizable. Its later zoom and color updates reinforce the importance of navigating between overview and detail. Early reviews praised the presentation even when criticizing the mechanics. [G1, G5, G6]

**Transfer the principle, not the appearance.** Second Spore should establish its own visual identity: a living natural-history atlas that becomes a place to inhabit. Globe colors communicate climate and biomes; a settlement overview communicates geography and function; descent reveals identifiable structures, people and organisms. Do not reproduce Godus's exact contour style, iconography, character design, interface composition, audio, or assets.

**TG-02, scale-dependent legibility (M3 settlement; M4 globe).** At a distant view draw settlement footprints and important roads or routes where those exist. At the middle view show building groups and representative activity. At near view show individually recognizable structures and a bounded set of people. Use the same world coordinates and stable identities at all scales. Role animation should answer a question: a gatherer walking to a source, a builder working at a site, an idle or sleeping person genuinely resting. Do not show fabricated work cycles on every building irrespective of state. Decorative motion may exist but must be visually distinguishable from modeled tasks.

**Phone composition.** Reserve the world as the main surface; use the accepted shell's trays and compact notifications. A selected person's summary needs a name, a current action and one reason for it, not a permanent wall of meters. Secondary statistics belong behind inspection. Use a small set of consistent visual channels: silhouette for body plan, material and shape for building function, icon/text for actionable state, color as reinforcement rather than the only identifier. Consider gentle ambience, terrain feedback and a restrained event chime later, with mute and reduced-motion controls; no imitation of Godus's sound assets.

**Acceptance:** place a known building and person in a mature fixture; find each in overview and near view; leave, reload, and find the same IDs and expected state. A view-only transition must not add authoritative buildings or people. Compare matched screenshots on the Owner's iPhone and desktop, including the narrowest supported viewport. Measure frame-time tails and memory under repeated descent. Use the existing M3 slice budget when defined; the old globe ceilings travel with the globe work, not silently into unrelated thresholds.

### 4. Followers, settlement growth and a reason to care

**Reference.** Godus encourages expansion by making terrain usable and allowing followers to populate housing; later economic roles include building, agriculture and mining. The player sees a group become a settlement rather than only watching a population number. Historical wiki material describes settlements and role-specific mechanics, but implementation and unlock details may have changed. [G5, G7, G9]

**Strength:** visible construction creates a causal reward. A recognizable homestead becomes a place the player wants to revisit. **Weakness to avoid:** treating inhabitants as renewable tokens, summoned only when the player needs them or dependent on repeated input to do ordinary work.

**TG-03, autonomous settlement growth (M2 contract; M3 presentation).** Define a model-owned settlement and person record. A village has residents, supplies, known methods, building records and local environmental conditions. People have bounded needs and capabilities; the existing model owns demographic change and economic accounting. A building is not a decoration emitted by the renderer: it has a persistent ID, owner, location, function and construction state. A new structure must correspond to resources and model work or an explicitly declared abstract construction rule. If an existing settlement model lacks these details, bridge the gap transparently rather than claiming a building is simulated when it is only representative.

**Progression example:** a small group discovers a reliable food source; surplus justifies storage; a competent worker invests time and resources; a storehouse is constructed; loss from spoilage or shortage decreases only if the implemented rules support it. The player can inspect a build record, the contributing individuals, material cost and reason. They may watch without influencing the decision. In later milestones, a hint or approved directive could prioritize storage without granting knowledge or labor.

**Personal connection.** Let the player pin one or two named individuals, track an individual across visits and see their home, current activity, known skills and a short chronology. A death should end that person's story without silently replacing them with a visually identical agent bearing the same ID. Retain the archive's honest distinction between known fate, unavailable record and unknown fate. Population-level aggregates should not imply every distant person has a fully materialized mind.

**Acceptance:** demonstrate one building completed autonomously from a non-complete starting record, with a matching ledger delta. Run the fixture with no camera or inspection, then with repeated observation; at matched simulation steps the authoritative outcomes must agree. If an inhabitant dies, the follow card reports the real fate or the documented absence of a record. No extra headcount on descent or reload.

### 5. Belief, energy and pacing

**Reference.** Godus uses belief produced by its people as a resource for landscape manipulation and other powers. Early reviews observed a slow early loop in which resource gathering, spending and waiting dominated; some described tension between limited belief and monetized replenishment. The wiki describes differing production intervals for dwellings. Community posts from 2024–2026 describe both optimization strategies and frustration with harvesting, sculpting and ads, but are self-selected anecdotes, not representative measurements. [G5–G7, G10, G15–G17]

**Design lesson:** an action budget can make intervention meaningful, but using scarcity to prevent the player from doing the enjoyable thing is counterproductive. The scarcity should represent an interesting tradeoff, not a payment or attendance schedule.

**TG-04, preserve a fair intervention economy (M4).** Second Spore already has energy, claim and unlock semantics plus creative-mode distinctions. Do not add a parallel Belief currency simply because Godus has one. Keep the existing economy until the Director evaluates whether a change is needed. Any new intervention budget should accrue under explicit simulation-time rules and display its reason and cost. Avoid collection icons on every building. Production summaries may be inspected, but the bookkeeping happens automatically. Free observation, explanation, time controls and safe save/export should not require payment or energy. Maintain a clearly marked unrestricted creative mode if the existing rules allow it; do not silently switch into it to avoid a cost.

**Pacing.** Separate real-world elapsed time from authoritative simulation steps. Existing pause/speed controls are core tools. Provide meaningful activity quickly in the M3 fixture, then allow observation at the player's chosen pace. Long construction or migration can take world time; the player can accelerate, investigate elsewhere, or return to a saved world. If an offline progression policy is introduced later, it must be opt-in, bounded, transparent and replayable; default safe resume must not secretly advance a world while away.

**Business caution.** Ads in the middle of inspection, pay-to-skip research, resource timers designed around frustration, loot boxes for knowledge and loss for missing a daily visit are poor fits for a scientific sandbox. A future premium product or clearly optional expansion can be evaluated separately. This report makes no revenue forecast or pricing recommendation.

**Acceptance:** a player can discover something meaningful without spending energy or paying. Run a paused save/leave/return; time, world and resources are unchanged. At equal completed steps, accelerated and normal runs agree on authority wherever the scheduler contract requires equality. The first tester is not forced to wait for an arbitrary real-time unlock.

### 6. Cards, timeline and technology

**Reference.** Historical Godus builds use progression cards, with collectible stickers used to activate them. Contemporary reviews describe excavation for stickers and slow unlocks; the 2014 beta announcement described a card timeline. The good idea is a visible map of possibilities, not random collectibles as the source of knowledge. [G5, G7, G8]

**TG-05, knowledge atlas (M3).** Build the already-planned skill-tree view as a read-only projection of real requirements. A node can be unknown, developing, known or blocked; if knowledge can be lost, represent that as a separate historical state rather than relabeling it never-known. Show the applicable unit of knowledge (individual, lineage, settlement or culture), body constraints, environmental prerequisites, required materials and prior skills. Requirements must be obtained from the authoritative rule or a shared rule description used by it. Do not create a second hand-maintained list that diverges from the simulation.

**Example node: controlled fire.** Display the actual implemented requirements; an illustrative future rule could depend on dexterity or a suitable tool substitute, access to fuel, a usable ignition method and a surviving learned practice. Do not hard-code human hands as the only way to manipulate an object. A creature with a prehensile appendage, beak or other evolved mechanism may satisfy a capability requirement if the simulation recognizes it. The node does not become known because the player clicked it, reached a population threshold alone, found a decorative collectible, or received an eloquent AI answer.

**Better than a static tech tree:** show alternative prerequisite paths, evidence of progress, a last advance and a reason for a block. If the model uses a probability of discovery, expose the relevant inputs and uncertainty; do not show a fake exact countdown. A journal link should reveal the first verified discovery, who or what population made it, and how it spread if that information is recorded. Keep player knowledge distinct from inhabitant knowledge.

**Acceptance:** a known method in the authoritative state appears known; a missing requirement appears blocked with the correct reason; a crafted fixture with alternative anatomy produces the rule's actual eligibility. Let a real discovery occur with the view closed, then open it and verify the status and event. Merely browsing the tree cannot consume RNG or unlock a skill. A blocked node's explanation must agree with Why? and the settlement record.

### 7. Voyages, discovery and meaningful objectives

**Reference.** Godus offers exploration beyond the initial home region, including voyages that challenge followers to reach destinations across reshaped landscapes. Historical reviews describe these as time-limited puzzles and report that pathfinding can frustrate otherwise interesting solutions. [G1, G5, G7]

**TG-06, expedition stories (M4/M5+).** Use the same idea of a clear, spatial objective, but generate it from the world. A settlement might investigate a nearby coast, follow a migration route, seek a missing resource or establish a contact with another society. The route preview identifies known hazards and unknowns rather than pretending to see all future conditions. An expedition can be autonomous; optional player influence sets a goal or changes terrain through authorized mechanisms. Discoveries become map and history records, not unrelated currency drops.

**M3-sized predecessor:** one local follow journey is enough. Observe a worker moving from shelter to a food source, selecting an alternate route if the model's traversal supports it, and returning. The event is an actual task, not a cutscene. No ocean expedition engine, fog system or quest campaign is needed to prove this.

**Objective policy.** Suggested questions should be opt-in. For example, Why did the river settlement grow faster? Can a highland group find food through winter? Will the same trait help on two climates? A suggestion draws attention to existing state; it must not create an event just to satisfy itself. Optional challenges can use fixed seeds or explicitly authored research worlds, separated from the main chronology. Avoid a reward that makes bypassing the actual question the optimal strategy.

**Acceptance:** an agent selects a real reachable target and completes or explains failure; route and outcome remain consistent when watched or unwatched. Invalid or unreachable destinations produce a truthful reason. An optional objective can be ignored without weakening observation, progress or saves.

### 8. Rival societies, happiness and migration

**Reference.** The Astari are a contrasting population; historical wiki entries describe festivals and transfers of followers associated with relative happiness. This is an intriguing early attempt to make a player's people respond to alternatives rather than simply obey. Player discussions and store reviews raise concerns over maintaining happiness and time-dependent losses. Treat those reports as examples of friction, not a verified current algorithm. [G11, G12, G15–G17]

**TG-07, independent societies (M5+).** Replace a single global happiness comparison with model-grounded reasons for an individual or household to stay, migrate or exchange knowledge. Potential factors include food security, safety, kin, work opportunity, trust, travel cost and local attachment. Whether cultural affiliation or religion is relevant depends on the implemented world. Do not introduce religion as a required universe rule; keep any fantasy-specific mechanics optional and separate from scientific baseline fixtures.

**Gameplay:** two intelligent populations arise independently and develop distinct practices. One is coastal, the other upland. A period of resource scarcity leads some residents to consider moving, but not all. The player sees why each actually moved, why others stayed, and whether material exchanges or learning followed. Contacts can be cooperative, competitive or neutral. Do not make every encounter a war or a morality score. Historical ties and different species' capabilities can produce varied paths without assigning intrinsic moral value to a species.

**Avoid punitive retention.** Absence from the app is not a modeled cause for people to defect. If the simulation advances because the player explicitly chooses to run it, normal consequences can occur. The explanation should name world factors and uncertainty, not blame a player for being away. Never make paid happiness the most reliable answer to a crisis.

**Acceptance:** conserve people across a migration; preserve individual/household IDs where modeled; account for births and deaths separately. Use matched cases where one factor changes and verify that migration conditions and Why? reflect the real decision. A society that is not watched continues under the same authoritative rules.

### 9. Shaman, history, discovery and environmental personality

**Reference.** Mobile Godus's later updates include shamanic crafting and expansion across additional worlds; its original marketing highlighted buried artifacts and follower history. The design insight is that a landscape can have mystery and personal significance beyond settlement throughput. [G1, G2]

**TG-08, a world that remembers (M3 journal; M4 lineage journey).** Rather than scattering collectible lore that may not relate to the simulated past, present discoverable evidence that refers to actual events. A ruin corresponds to an earlier structure; a fossil or preserved trace refers to a real lineage when such records exist; a tool tradition links to a learned method. An authored mystery may exist, but label its origin and do not claim it emerged from simulation. Unknown or evicted history must remain unknown.

**Role of special individuals:** a knowledgeable elder, teacher, explorer or skilled craftsperson can be a focus of attention without being granted supernatural omniscience. A later scenario might explore cultural rituals or traditions that arise through society. In a fantasy universe, magic can follow its own consistent causal rules, but the baseline cannot assume it. Shaman-like presentation is inspiration for roles, not a demand to recreate the character or crafting system.

**TG-09, calm and meaningful feedback (M3/M4).** Visible life, quiet ambient movement, measured pacing and occasional salient events are more valuable than constant flashing rewards. A collapsed notification should let the player revisit a meaningful event, not disappear forever. Track a few meaningful world changes in the existing journal and Why? surfaces. Allow the player to pause at a decision, and return to the map without losing the selected subject.

**Acceptance:** a history card links to recorded evidence or explicitly reports missing data; no event record is fabricated when a player opens the journal. An event seen in the map and journal has the same identity and outcome. A calm idle view remains free of unsolicited destructive prompts and monetization interruptions.

### 10. Where Godus is a cautionary case

| Risk observed or suggested by sources | Second Spore response | Measure or stop rule |
|---|---|---|
| Accidental sculpting consumes scarce resources [G5–G7] | Explicit draft, precise targeting, no charge until valid Apply | Cancel/pinch leaves all authority unchanged |
| Slow progression narrows early play [G5–G7] | Mature civilization fixture; meaningful optional observation | A first tester encounters real change in-session |
| Collecting many resource bubbles [G10, G15] | Automatic accounting, read-only summaries | No repetitive taps required to collect ordinary output |
| Pathfinding undermines intention [G5–G7] | Reachability check, bounded route search, failure reason | No teleporting or disappearance as an unreported fallback |
| Arbitrary collectibles unlock skills [G5, G8] | Material, anatomy, practice and social requirements | Clicking a node cannot unlock it |
| Attendance and ad friction reported by players [G1, G15–G17] | Safe resume; no forced attention loops | Absence never itself causes a penalty |
| Promises outrun delivered mechanics [G3, G6] | Evidence-class labels; narrow playable slices; stable saves | No milestone credit for promotional or fixture-only behavior |

**Bottom line:** Godus's appeal and the criticisms are compatible. It can be satisfying to shape a world while still being frustrating to play. We should test tactile joy separately from task completion and technical correctness, not infer it from a beautiful screenshot or a passing harness.

---

## Part II — Eight complementary case studies

The cases below are selected for non-overlapping design lessons rather than popularity rankings. They are not claims that Second Spore can match their content, performance, or architecture immediately. Each has one primary adaptation and a stop boundary.

### 11. WorldBox — the autonomous sandbox comparator

**What is documented:** WorldBox is a PC and mobile god sandbox. Its official site emphasizes populating a world with creatures, observing interacting civilizations and optionally using destructive powers. Official announcements describe higher-level entities such as kingdoms, towns, cultures, languages, religions, families and subspecies. These make it a particularly close comparison for the player's ability to watch self-directed societies. [W1–W3]

**Why players may return:** a small initial setup can lead to many possible outcomes without a linear campaign. Geography, populations and conflicting groups become an emergent story. A map gives a player a quick grasp of which societies are expanding or struggling. These are design interpretations, not measured retention data.

**What Second Spore should take:** let a single world support many histories. Provide species, lineage and settlement selection from a readable map, then link to the authoritative subject and its historical record. An overview mode could highlight territories or migrations when the model owns them. Keep observation enjoyable in its own right and keep extraordinary interventions optional.

**Where to improve:** make the biological bridge to civilization part of the story, rather than merely choosing from a set of fantasy populations. Preserve capability differences from evolved anatomy, actual resource flows and lineage histories. A power should have a declared footprint and causal outcome, not simply an animation. Separate generated events from player interventions and record them honestly.

**Smallest probe — WB-01:** use an existing fixture with two settlements. Observe changes without actions, inspect one event in Why?, and verify both territory/population views use the same subject identifiers and model state. In a later branch, perturb a single environmental variable and compare against a matched control. No new kingdom editor, genealogy UI or arbitrary species-spawn system is required for M3.

**Failure to avoid:** trying to reproduce the breadth of a mature sandbox through hundreds of superficial powers. Deepen a few mechanisms before expanding their number. **Priority:** high strategic comparator; M3 observation, M4 experiment presentation, M5 social breadth.

### 12. The Universim — settlement-to-planet scale

**What is documented:** Crytivo's game describes guiding Nuggets from early technology to space travel, managing resources and planetary environmental effects, with god powers, many research advances and multiple generated worlds. It is a desktop city-builder/god-game reference, not evidence of feasibility on a mobile browser. [U1]

**What works conceptually:** the same civilization is visible at multiple scales. A village develops technology, infrastructure and environmental impact; the planet is a setting with constraints rather than a blank background. Different planets offer different challenges.

**Adaptation — UN-01:** make one planet's inhabited settlement feel like a physical location. Reuse the globe/map/close-up identity chain, then demonstrate that a persistent structure and resident can be reached through each applicable view. In M3 the skill tree reflects the existing real advancement rules. Later, an infrastructure change should influence environmental variables only where corresponding model rules exist. Interstellar colonization is M5+ and needs a separate transport, identity and resource contract.

**Improvement:** a creature's evolution should affect what tools, buildings and transport it can use. Do not assume every intelligent species follows an identical human technology ladder. Preserve prior ancestry and environmental adaptation across stages; use optional alternate technologies for different habitats where rules justify them.

**Failure to avoid:** the large tech catalogue becomes a content target rather than a simulation design. Desktop system requirements also warn against assuming that a game of this scope will run acceptably in Safari. Do not import a 200-node roadmap or a new renderer because the reference has them.

**Probe:** at a matched mature fixture, enter, identify a building, follow a resident, observe one real advance, save and reload, and revisit at later world time. Measure resident identity, building ID, resource delta and frame time. **Priority:** M3 high; planetary expansion deferred.

### 13. Planetary Life — planet and biology continuity

**What is documented:** the developer's Steam page presents control of planetary conditions, organisms from cells toward intelligence, environmental processes and first-person exploration. Its Early Access disclosure explicitly states that civilization gameplay is planned and not yet present in that description. A demo is listed. Do not describe the planned civilization stage as delivered. [P1]

**Lesson:** the player needs to connect atmospheric or geological changes to observable ecology. Cellular, organism and planetary scales should feel like different lenses onto one world. The project is a useful reference alongside the Owner's existing video research, but this report does not authenticate any particular submitted clip or narration.

**Adaptation — PL-01:** use the existing reference planets and deterministic fixtures to demonstrate cause and effect before adding new controls. For instance, show the same lineage across contrasting habitat cells, with its known trait differences and supported explanation of suitability. Tie globe data to descent data through stable planet identity and coordinates. In M4, the cell-to-organism-to-people journey should preserve lineage identity and distinguish played origin from a generated skip.

**Improvement:** add explanatory feedback where planetary tools are used. If a change in atmospheric input changes classification rather than modeling full atmospheric fluid dynamics, state that limitation. Compare matched control runs rather than calling every visual difference causal. A view at a smaller scale must not evolve organisms on its own.

**Probe:** choose a deterministic fixture; inspect habitat and lineage; apply one authorized setting change in a separate branch; advance the same number of steps in control and treatment; compare relevant state and explain the result. This is research, not a mandatory calibration campaign. **Priority:** M4 strong; M2 only existing slice dependencies.

### 14. From Dust — environmental action with consequences

**What is documented:** the 2011 game lets players move earth, water and lava to protect or guide tribes toward settlement objectives. Reviews describe dynamic terrain and hazards, as well as occasional route-finding frustrations. [F1, F2]

**Why it matters:** a simple ability becomes interesting when the world responds through understandable rules. A barrier is useful not because an icon says +10 protection but because it alters a physical process. This is the conceptual model for meaningful interventions.

**Adaptation — FD-01:** in M4 use the existing Reshape footprint to connect action, environmental result and inhabitants' response. Prefer one well-supported effect such as a change in viable habitat or access over a full fluid simulation. Show the baseline conditions, expected direct delta, and which downstream outcomes are uncertain. A preview must not promise precise flood behavior unless hydrology genuinely supports it.

**Improvement:** define what is conserved. If an operation is described as moving earth from A to B, track source removal and destination addition in the same atomic transaction; if it is a supernatural creation operation, identify it as such rather than claiming mass conservation. Preserve original and changed state in history within the existing budget. Avoid a single correct puzzle solution: an adaptation, relocation or decision not to act may be legitimate.

**Probe:** apply a bounded terrain edit in a disposable world. Test cancellation, insufficient resources, changed footprint, invalid destination and a valid Apply. Verify only the declared authority changes and all touched cells are reclassified as needed. Compare control and treatment for the relevant subsequent world event. **Priority:** M4 after Experiment implementation; no production physics rewrite authorized.

### 15. Black & White — learning, teaching and player influence

**What is documented:** contemporary accounts of Lionhead's 2001 god game describe a creature that learns from the player's behavior and can be trained, while godhood is expressed through direct interaction and villages. The reference is useful for the experience of recognizable learned behavior, not proof of any specific neural-network implementation. [B1, B2]

**Adaptation — BW-01:** allow an inhabitant to answer questions about its own current task, experiences and known skills in M3. The first version can use a bounded deterministic answer composer. If an optional language model is later employed, it receives structured evidence and may paraphrase it, but it cannot write authoritative state or invent knowledge. It is neither a hidden omniscient narrator nor an uncontrolled autonomous developer of game rules.

**Future teaching:** an inhabitant may observe another or the consequences of its own action, store a bounded memory and change a learned preference or skill through real simulation rules. Teaching becomes an explicit action or autonomous modeled interaction; mere observation by the player does not teach. Avoid punishment/reward spam as the main way to control society. A social system with diverse individuals should learn imperfectly and differ according to actual experience.

**Improvement:** preserve causal traces. If a person adopts a practice after watching a competent peer, link the learning event to the peer, action and eligible knowledge rather than making it a random story. A learned trait and an inherited trait are distinct; learned knowledge does not automatically change genetics. A later inherited predisposition can be part of the model if qualified separately.

**Probe:** ask the same individual a known and unknown question; verify the answer distinguishes evidence and uncertainty. Show the same individual after actual learning, then save/reload. Compare paused fingerprints and RNG before and after questions, including malicious or nonsensical free text if a language model is used. **Priority:** high M3 question interface; richer learning M5+.

### 16. Dwarf Fortress — persistent people and historical evidence

**What is documented:** the Steam game description emphasizes generated worlds and simulated personalities. Developer notes from March 30, 2022 show character-sheet work for relationships, health, knowledge and memories, including a chronology of experience. Other developer updates describe generated-world history and Legends navigation. [D1, D2]

**Lesson:** depth becomes emotionally meaningful when an individual has a past and relationships that can be inspected. A person with a remembered injury, changing role or connection can make a small settlement compelling. But showing everything at once can make the game difficult to approach.

**Adaptation — DF-01:** provide progressive disclosure: the visible card shows a name, current task, key need, home and short reason; a second surface shows a bounded chronology, recorded relationships and known skills. Reuse existing event IDs and lineage/fate records where available. Distinguish an individual's remembered belief from objective world history. An inhabitant may be wrong or unaware, while the authoritative Why? view should state what the evidence supports.

**Improvement:** put causality in reach of a mobile player. A compact explanation should link to the relevant event, subject or resource rather than making the player search an encyclopedic history. Important old events may be summarized or archived, but absent evidence cannot be reconstructed as exact history. Protect important records under a declared memory policy.

**Probe:** identify one individual with a real recorded task or event, inspect it, advance time, and verify chronology order and the same identity after reload. Exercise a death and an unavailable historical reference; neither may masquerade as a living person or an invented event. **Priority:** M2 identity contract and M3 person card; expansive historical simulation M5+.

### 17. Clanfolk — materially grounded technology and generations

**What is documented:** Clanfolk's developer description connects seasonal survival, family succession, individual skills and learning with work on materials. It gives examples of new crafts becoming available through obtaining and working with clay, iron-bearing resources and animal products. [C1]

**Lesson:** the next technology can be an intelligible consequence of what inhabitants have encountered and learned, rather than an abstract meter that fills because enough time passed. A family can transmit practical knowledge through participation, and the environment makes the same settlement's choices matter at different times.

**Adaptation — CF-01:** use one small dependency chain for the M3 skill atlas. A candidate example is storage: material availability plus a suitable manipulation ability and an existing construction method create eligibility for a new practice. A worker's effort and modeled discovery produce the advance; subsequent work benefits from it. Choose the actual chain from existing simulation rules. Do not import Clanfolk's entire crafting catalogue or add a new seasonal scheduler just for this demo.

**Improvement:** generalize from human hands and Earth materials. Define capabilities rather than fixed humanoid body parts, and choose environmental prerequisites that make sense for each evolved species. A water-dwelling or non-handed culture might solve an analogous storage problem by a different route, if the model supports it. Family inheritance, apprenticeship and material culture can later separate genetic inheritance from transmitted practices.

**Probe:** run eligible and ineligible versions of the same fixture, changing one prerequisite. Check the skill atlas, actual discovery condition and event together. An individual who has never learned the skill should not answer as an expert merely because another culture knows it. **Priority:** M3 high; extended crafting, agriculture and generational economy M5+.

### 18. RimWorld — stories through ordinary needs and exceptional events

**What is documented:** Ludeon's game presents colonists with differing backgrounds and capabilities, survival challenges and an AI storyteller that controls incident pacing. Its official description frames gameplay as collaborative story generation. [R1]

**Lesson:** players remember individuals and consequential episodes rather than raw production throughput. Small events can become stories when they relate to a person the player already knows. But an incident director is a different kind of system from a scientific simulation.

**Adaptation — RW-01:** use a non-mutating story curator. It ranks already-existing events by relevance to followed people, nearby settlements or important changes; it suggests what to inspect but cannot generate a drought, raid or discovery. Use current Chronicle/Why? sources and avoid duplicating their authority. A player can choose to dismiss suggestions and return later. A later optional narrative scenario mode could authorize explicitly generated incidents, but never conflate it with baseline scientific mode.

**Improvement:** build the emotional story from actual causality. The same event may look different to two inhabitants; their knowledge and opinions are not identical to global truth. A helpful interface can provide an objective explanation and an optional subjective answer separately. Avoid designing misery as the only interesting event; successful harvests, migration, friendships and discoveries can be memorable too.

**Probe:** run a paused fixture with known events; exercise the story curator and compare authority fingerprints before and after. For events that are displayed, verify a resolvable source ID and no duplicated chronology. Ask testers which change they remember without telling them which event was important. **Priority:** M3 read-only story surfaces; mutating narrative director not recommended for baseline.

---

## Part III — Combined design for Second Spore

### 19. Comparative recommendation matrix

| Reference | Primary design asset | Adaptation priority | Boundary |
|---|---|---|---|
| Godus | Tactile landscape; readable progression and towns | M3 feel, M4 composition | No collection chores or second tool system |
| WorldBox | Independent civilizations and sandbox observation | M3–M5 | No feature-count arms race |
| The Universim | Continuous civilization and planet-scale view | M3 / M4 | No early space-age expansion |
| Planetary Life | Biological and planetary continuity | M4 | Do not copy planned features as delivered evidence |
| From Dust | Physical consequences of simple tools | M4 | No unqualified fluid simulation |
| Black & White | Learning through experience | M3 / M5+ | No knowledge by conversation alone |
| Dwarf Fortress | Identity, memories and history | M2 / M3 | No encyclopedic UI prerequisite |
| Clanfolk | Material and skill prerequisites | M3 | No huge crafting system |
| RimWorld | Salient individual stories | M3 | Read-only curator, not incident generation |

### 20. Suggested M3 first-playable-people scenario

**Scenario: The storehouse and the learner.** This is a proposed test fixture narrative, not a claim that the current build already has a storehouse simulation or persistent individual brains.

1. Start from a clearly labeled mature world containing one settlement, a stable local food source, existing housing and a bounded group of named residents. A storage method or structure is eligible for progress but not already completed. Verify the world fixture and seed before starting.
2. The player reaches the settlement from the map and recognizes its main geography and buildings. A resident is visible working or resting according to the authoritative state. No tooltips are needed to know that the place is inhabited.
3. Select and follow an individual. The card says what it is doing and why. Open its skill view: the existing known practice and the blocked/developing practice display the real requirements. The player asks a question about the task. An answer is grounded in known evidence; an unknown question returns uncertainty.
4. Let world time advance at a chosen speed. A real activity or discovery produces a visible consequence, such as a completed construction or advancement. The model must independently satisfy all requirements. If no advance occurs during the chosen window, the test reports that rather than injecting one.
5. Inspect Why? and its journal link. Verify that the resource changes, agent or settlement action and final status agree. Optionally observe a second event; no intervention is required in this test.
6. Save, leave and reload the same planet and settlement. The person's ID and buildings are stable; any changes are accounted for by completed simulation steps and actual history. Reenter after additional world time and see continuity, not a newly generated decorative village.

**Player promise:** in 20 minutes, a newcomer has a chance to feel that a little society exists without them, see an intelligible change, and care enough to ask what happens next. This is an exploratory hypothesis, not a new mandatory time threshold beyond the frozen UX-02 protocol.

**Minimum scope:** one settlement, a few persistent individuals, one authentic knowledge or construction chain, one question interface, a coherent camera and safe resume. No multi-settlement diplomacy, unrestricted natural language agent loop, full building economy, cell stage, new terrain editor or custom global AI is necessary to prove this.

### 21. Worked M4 scenario — a coastline intervention

Imagine two nearby populations occupying a coastline. One depends on the shore; another uses higher ground. The player wonders whether raising a small causeway will improve movement. This is the equivalent of Godus's satisfying sculpt action with From Dust-style causal interest.

- Observe: select a shoreline tile and inspect supported local conditions and historical events. The game distinguishes an observed obstruction from a guessed future outcome.
- Compose: enter the frozen Experiment flow, draw a route or select a footprint, and inspect a proposal. Costs and directly affected areas are shown before Apply. No changes occur during composition.
- Apply: validate world identity, subject existence, resource and footprint against current state. Commit exactly once. If a race or stale target invalidates the request, leave authority untouched and explain the rejection.
- Observe consequence: movement or habitat classification changes only through existing modeled processes. A settlement may use the route, ignore it, or suffer an unintended effect. Do not promise success merely because a preview looked green.
- Remember: the intervention and related consequences remain in the journal under distinct IDs. The user can compare a control branch made from a safe saved copy, not silently roll the canonical timeline back.

**Rejection criterion:** if the model cannot represent the claimed route or habitat effect, reduce the feature to a supported height/classification operation and label the limitations. This is not authority to expand the frozen Experiment implementation now.

### 22. Technical authority contracts (proposals for the existing M2/M3 spec)

The source of truth is the simulation and its save format. Presentation, questions, history views and camera transitions are read-only unless an explicitly authorized model action is taken. The following conceptual data contract is not a mandated field-name scheme; Codex and the Director should choose the smallest compatible implementation.

| Record | Minimum semantic contents | Invariant |
|---|---|---|
| Planet/settlement | Stable IDs, location, authoritative demographic/resource state | No creation because a camera visits an existing place; creation of a new planet is a distinct declared action |
| Person | ID, lineage/population membership, home, life status, bounded needs/skills, task | ID unique, persistent, not recycled while a history reference exists |
| Building | ID, owning settlement, position/footprint, function, build state | Same identity across LOD and save/reload; state changes from model actions |
| Knowledge | Subject scope, skill ID, state, rule requirements, supporting event | Real knowledge changes via the simulation, never by rendering or questions |
| Event | Stable reference, world step, actor/subject, type, relevant evidence | Observation never creates a historical fact; archived/unknown explicit |
| View cache | Render IDs mapped to model IDs, LOD and residency metadata | Disposable; cannot be authoritative for people, buildings or skills |
| Question response | Subject, snapshot context, answer/evidence, uncertainty | No authority writes, RNG draws or hidden teachings |

**Population accounting:** ensure settlement counts and species counts describe the same people at the scope in which the persistent-agent contract is active. Define whether detailed individuals are the entire local population or a sampled subset, and how they map onto aggregate counts. A promoted representative must not create a birth or add to the population; a demoted person must not become an unrecorded death. Avoid converting a name or renderer slot into a permanent identity. Record a transfer once at its ownership boundary. If resources are abstracted at distant scale, establish an explicit aggregation and conservation policy before changing the resolution.

**Scheduling:** model steps, not draw callbacks, drive needs, task progress, learning and construction. A paused world does not change authoritative state from browsing, dialogue, replay or descent. Legitimate autonomous changes while running are not observation effects; compare matched completed steps and qualified runtime when testing. Keep render sampling, local navigation and UI timers separate from simulation RNG and authority. Retain the existing scheduler parity design and avoid altering speed modes for this research.

**Persistence:** verify cold and warm entry, save/export/import/reload, ID continuity, extinct/dead handling and version compatibility. A save contains whatever authoritative information is needed for the same modeled future. Unknown optional fields and old schema behavior require the existing migration rules; do not assume the known game-level `stage` retention gap is closed. Avoid storing all render meshes, generated labels or every conversation word as core state.

### 23. Question AI: the smallest credible design

Use two distinct channels: (A) the player asks an inhabitant about its state; (B) an inhabitant generates its own question and may investigate. A is part of the approved M3 roadmap. B is a proposed later expansion unless the Director explicitly authorizes a tightly bounded portion. Do not collapse the two.

**A: M3 read-only question interface.** Start with a small set of intents that the model can support: What are you doing? Why? What do you know? What prevents you from doing something? What changed here? Fetch the selected person's record and relevant existing events, applying the subject's knowledge boundary. Compose a short answer from that evidence. If the answer is uncertain, say so. A deterministic template/rule system is sufficient for initial usefulness. If an optional LLM is used in later work, keep it outside the authority loop, provide only necessary structured facts, validate references and fall back to a truthful deterministic response on failure. Never permit it to execute arbitrary game commands or invent a missing memory.

**B: later curiosity system.** A modeled observation produces a bounded candidate question. A policy selects an eligible investigation with an actual action cost and time. Evidence is collected through real action and environment. The authoritative learning rule determines whether knowledge changes. Learning is recorded and may spread through existing or later qualified teaching mechanisms. Unsuccessful exploration is meaningful; not every question needs to produce an invention. If there is no supported investigation mechanism, show interest as presentation only and label it so.

**Example responses (illustrative, not actual model output):**

- Player: Why are you gathering here? Inhabitant: The nearby patch has food and my shelter is close. (Requires those facts to be in its observation/task record.)
- Player: How do you forge iron? Inhabitant: I do not know how. (Appropriate when it lacks that knowledge.)
- Player: Will the settlement survive next winter? Inhabitant: I do not know; we have less stored food than we need now. (Only mention storage or winter if those fields and thresholds exist.)
- Player: Why did your population decline? Global Why?: The recorded loss was associated with the specified model cause; the individual may not know the cause. (Keep global evidence separate from subjective answers.)

**Guard against manufactured progress.** No question may silently call `teach`, grant energy, set an unlock, alter RNG, generate an authoritative memory or make an existing agent complete a task. If a future player suggestion causes an action, use a separate explicit authorized action, validate its target and show the distinction between asking and directing. The experimental design remains frozen for now.

**Resource ceiling:** propose a first slice with only a small fixed number of inspectable persistent agents, with the actual count, memory and CPU budget chosen by the Director and qualified by Codex. Limit answer history, data retrieval and per-step work. No per-frame LLM calls, no API required to run the model, and no unbounded agent context. Preserve an offline-capable deterministic fallback. Measure before increasing population detail.

### 24. Visual implementation guidance

The reference games suggest a three-level scene language, not a need to discard the current renderer. M3 must use the simplest production-integrable scene that can represent the persistent records. Existing experimental visual branches are research unless their contracts and integration are separately accepted.

- World scale: clear biome/terrain signal and settlement location; select actual world identities. Do not require the deferred living globe to complete the M3 slice.
- Settlement scale: readable structure shapes, routes, resource locations and small moving inhabitants. Architecture can vary by environment and culture over time, but do not implement a large procedural architecture system to prove persistence.
- Individual scale: distinctive silhouette, action and name, optional inspection. Reuse existing biological descriptors and renderer work if compatible; never promote a proxy into a fictional persistent individual.
- State cues: construction is visibly unfinished until model completion, sleeping/resting reflects need, and working reflects a task. Neutral idle animation is fine if it makes no factual claim. Important cues get text labels and can survive low-quality graphics.
- Performance: bounded residency and streaming, instanced or batched common geometry where compatible, stable anchors, disposal accounting and low-graphics fallback. Separate a stable model record from evictable visual resources. Test cold entry and repeated descent on the real target phone, not only desktop screenshots.

**Art direction:** natural-history illustration at overview; warm, legible settlements at close range; recognizable but biologically plausible organisms. Use one visual language across stages. Original silhouettes, textures, icons, names and sound must be created or appropriately licensed with provenance. Inspiration is a study of abstract principles, not permission to copy a game's expression.

### 25. Milestone and ownership map

This table is a recommendation for planning after the current approved assignments, not a directive to interrupt them. Director retains milestone scope and implementation authority. No new research lane is required.

| Milestone | Minimal research transfer | Owner / team responsibility | Explicit exclusion |
|---|---|---|---|
| M1 — Trustworthy planet | Use tactile and clarity lessons only to interpret existing shell and UX evidence | Freebuff existing shell; GPT audit; Director integration; Owner native test | No new mechanic, currency, agent, renderer or experiment work |
| M2 — Minimum foundation | Population conservation, exact played/headless contracts where needed, persistent subject records and resource ceiling | Codex qualifies; Director defines boundaries; GPT audits | No broad CAL campaigns as gate, full neural civilization or general economic rewrite |
| M3 — First playable people | One settlement, real skill requirements, named autonomous people, question UI, source-linked Why? | Director slice/exit tests; Freebuff presentation; Codex contracts; Abacus evidence; Owner playtest | No complete Godus feature list, full crafting or space progression |
| M4 — Continuous lineage | Frozen Experiments; meaningful tactile composition, lineage continuity, connected scales, living globe | Director authorizes candidates under existing lane rules | No new parallel authority path; no undocumented physics promises |
| M5+ — Depth and scale | Independent cultures, generational teaching, trade, migration, curiosity investigations, richer ecology | Future decisions only; measured costs and player benefit | No unbounded autonomous LLM system or arbitrary tech catalogue |

**Recommendation to Claude:** when writing the M3 slice specification, incorporate the smallest testable contracts from TG-02, TG-03, TG-05, BW-01, DF-01, CF-01 and RW-01. These are facets of one slice, not seven separate deliverables. Do not add a new scope gate to the shell or triage because of this report. Keep TG-01 and the other intervention enhancements deferred under DIR-D193.

### 26. Proposed acceptance checklist for the M3 specification

The Director must approve thresholds and exact fixture paths. The following proposed checks are discriminating examples, not a replacement for the frozen M1 gates or required qualification.

| ID | Test | Required evidence / negative control |
|---|---|---|
| S3-A01 | Enter a real settlement | Resolve the chosen settlement ID and display actual buildings/people; missing fixture fails |
| S3-A02 | Stable identity | Same individual/building after view changes, save/reload and matched elapsed steps; swapped ID fails |
| S3-A03 | Autonomous action | Real task state advances without input; disabled worker or missing resource does not complete it |
| S3-A04 | Population conservation | Totals agree at the defined scope; duplicated promotion/transfer fails |
| S3-A05 | Real skill prerequisites | Known/blocked/developing UI matches rule evaluation; remove a prerequisite and verify the result |
| S3-A06 | Genuine discovery | Evidence of a real advance with the tree closed; fabricated display-only unlock fails |
| S3-A07 | Grounded question | Known answer cites supported facts; unknown answer admits ignorance; wrong subject fails |
| S3-A08 | Question/inspection purity | Paused before/after authority, RNG and continuation agree; hidden teach or event write fails |
| S3-A09 | Visible consequence | Real completed construction or knowledge change appears correctly; phantom progress fails |
| S3-A10 | History and fate | Correct event identity, death/unknown handling, no invented missing record |
| S3-A11 | Resource ceiling | Target device, actual agent counts, frame tails, cold/warm entry and repeated visits reported; unbounded cache or timeout fails agreed limit |
| S3-A12 | UX-02 | Frozen neutral 20-minute protocol, separate enjoyment, recall and voluntary return; no manufactured completion score |

**Evidence hygiene:** an assertion passing on a fixture proves the assertion can run there, not that the production surface implements the feature. Use at least one negative control on critical contracts; exact candidate and fixture hashes; actual platform; actual actions; explicit skipped/inconclusive rows. Preserve known limitations. Never weaken a test merely because the reference game is more permissive.

### 27. Optional research exercises after M1 (ranked by information value)

**First — mobile Godus play observation, no implementation:** a human on the reference device plays a fresh and, if available, a developed world. Record version, device and input modes. Capture time until first consequential action; attempted versus successful strokes; accidental changes; navigation/compose confusion; first visible housing change; collection actions; idle time; and what the player chooses to do without prompts. Observe whether later updates address historical criticisms. Do not make purchases to test monetization unless explicitly authorized. This is optional research, not a release gate.

**Second — comparison slice:** compare WorldBox's autonomous observation with The Universim's settlement presentation and Clanfolk's material progression. Use short, equivalent scenarios (one place, one task, one change); compare clarity, not feature counts. Dwarf Fortress and RimWorld inform the individual-card evidence fields; they need not be fully playtested to sketch the first slice, but a hands-on validation would strengthen later decisions.

**Third — matched UX prototype:** after M1, choose one proposed person-card or skill-tree interaction and compare two variants on the same fixture. Keep game state and available actions identical. Record whether the tester correctly identifies a person's task and the missing prerequisite, whether they independently inspect a second subject, and whether they enjoyed it. Avoid coaching; do not make the frozen UX-02 session into a benchmark tutorial. A prototype is not evidence of production implementation.

**Stopping rule:** if a research exercise yields no decision that changes the slice or a deferred design, stop. No indefinite comparison campaign, no new audit artifacts beyond the normal relay and integration packet. If the director selects a proposal, define its scope, fixture, negative control and ceiling before implementation.

### 28. Risks and decisions requested

| Risk | Mitigation / requested decision |
|---|---|
| Reference-driven scope creep | Ratify only the M3 minimum; keep the remainder a parking lot |
| Scientific simulation versus fantasy godhood | Preserve baseline authority; optional rule sets and creative powers clearly labeled |
| Shallow agents masquerade as independent minds | Start with truthful bounded records and observable decisions; disclose abstraction |
| Beautiful scenes manufacture world state | Model owns all persistent identities; rendering is disposable |
| Player inquiry causes hidden learning | Read-only response; explicit future action path and negative controls |
| Too many metrics make play feel like testing | Optional inspection, short summaries, separate uncoached fun signal |
| Performance costs overwhelm mobile | Bound agent and visual residency; qualify on native hardware |
| Overpromising or copied expression | Distinguish delivered from planned; original art and terminology; evidence-first release |

**Requested Director disposition:** accept this report as research input for the post-M1 slice spec; preserve M1 exactly; choose one existing authentic advancement chain and one mature settlement fixture for M3; settle identity/knowledge contracts before presentation; defer tactile terrain composition to the existing Experiment package. No implementation or merge is authorized by this document.

### 29. Conclusion

Godus provides the tactile, intimate feeling Second Spore should aspire to: a world that responds visibly and a small settlement the player wants to nurture. WorldBox provides the freedom to observe independent outcomes; The Universim offers the civilization-to-planet perspective; Planetary Life and From Dust connect life to physical environment; Black & White suggests the fascination of learning; Dwarf Fortress and Clanfolk show how individual histories and grounded skills can make a small community compelling; RimWorld demonstrates the design value of readable personal stories.

Our opportunity is not to combine every mechanic. It is to connect a few of them through one consistent, persistent simulation. The first great success is not a hundred powers, a huge technology tree or a beautiful globe in isolation. It is a player entering a settlement, meeting someone who is doing something for a reason, watching a genuine discovery or consequence, and returning because that place now matters to them.

---

## Part IV — Sources and provenance

Source register: public material consulted on December 5, 2026. Publisher descriptions establish advertised features, not independently measured behavior. Reviews are identified by date; community reports are anecdotal. All adaptations and acceptance checks are original proposals. The report paraphrases source material rather than reproducing reviews or promotional copy.

### Godus sources

- **G1 — Primary:** Apple App Store, *Godus*, 22cans, US listing and version history; also selected dated user reviews, separately identified as anecdotal. https://apps.apple.com/us/app/godus/id815181808
- **G2 — Primary:** DeNA, launch announcement, August 7, 2014. https://dena.com/intl/news/001379/
- **G3 — Primary:** 22cans, Steam announcement, December 14, 2023, *Godus and Godus Wars to be withdrawn from Steam Store*. https://steamcommunity.com/app/232810/announcements/
- **G4 — Primary / historical reporting:** Google Play listing https://play.google.com/store/apps/details?id=com.mobage.ww.a1912.Godus_Android ; Pocket Gamer, Android release, November 28, 2014. https://www.pocketgamer.com/godus/peter-molyneuxs-f2p-god-game-godus-has-touched-down-on-android/
- **G5 — Contemporary review:** Matt Thrower, Pocket Gamer, August 11, 2014. https://www.pocketgamer.com/godus/review/
- **G6 — Contemporary review:** Stuart Dredge, The Guardian, August 18, 2014 (updated April 16, 2020). https://www.theguardian.com/technology/2014/aug/18/godus-review-peter-molyneux-mobile-game
- **G7 — Contemporary impressions:** WIRED, August 8, 2014. https://www.wired.com/2014/08/godus-impressions/
- **G8 — Historical primary:** Godus beta v2.0 news archive, 2014, card timeline and stickers. https://store.steampowered.com/news/posts/?appids=232810&enddate=1396291676
- **G9 — Historical community documentation:** Godus Wiki, Settlement. https://godus.fandom.com/wiki/Settlement
- **G10 — Historical community documentation:** Godus Wiki, Belief. https://godus.fandom.com/wiki/Belief
- **G11 — Historical community documentation:** Godus Wiki, Happiness. https://godus.fandom.com/wiki/Happiness
- **G12 — Historical community documentation:** Godus Wiki, Astari Festival. https://godus.fandom.com/wiki/Astari_Festival
- **G13 — Contemporary design interview / preview:** Kyle Orland, Ars Technica, August 2013. https://arstechnica.com/gaming/2013/08/godus-preview-ambitious-expansive-and-absolutely-crazy/
- **G14 — Contemporary review:** GameSpot, March 24, 2014 (PC early access, not the final mobile version). https://www.gamespot.com/articles/godus-early-access-review/1100-6418467/
- **G15 — Anecdotal:** Reddit r/GODUS, January 29, 2025, sculpting and belief collection discussion. https://www.reddit.com/r/GODUS/comments/1id2mnw
- **G16 — Anecdotal:** Reddit r/GODUS, October 26, 2024, retrospective player advice and mobile sculpting. https://www.reddit.com/r/GODUS/comments/1gcii6h
- **G17 — Anecdotal:** Reddit r/GODUS, May 28, 2025, returning player discussion. https://www.reddit.com/r/GODUS/comments/1kx1ryf

### Companion sources

- **W1 — Primary:** WorldBox official website. https://www.superworldbox.com/
- **W2 — Primary:** WorldBox official changelog. https://www.superworldbox.com/changelog
- **W3 — Primary:** WorldBox official Steam announcements, including meta-entity development update, September 12, 2025. https://steamcommunity.com/app/1206560/announcements/
- **U1 — Primary:** Crytivo, *The Universim*, Steam description and requirements. https://store.steampowered.com/app/352720/
- **P1 — Primary:** *Planetary Life*, Steam description and Early Access disclosure, including explicit distinction between current and planned stages. https://store.steampowered.com/app/2471970/Planetary_Life/
- **F1 — Review:** GameSpot, *From Dust*, 2011. https://www.gamespot.com/reviews/from-dust-review/1900-6325105/
- **F2 — Review:** PC Gamer, *From Dust*, 2011. https://www.pcgamer.com/from-dust-review/
- **B1 — Review:** Greg Kasavin, GameSpot, *Black & White*, March 30, 2001. https://www.gamespot.com/reviews/black-and-white-review/1900-2702884/
- **B2 — Review:** Ars Technica, *Black & White*, August 2001. https://archive.arstechnica.com/reviews/01q3/bw/bw-1.html
- **D1 — Primary:** Bay 12 Games, *Dwarf Fortress*, Steam store. https://store.steampowered.com/app/975370/
- **D2 — Primary:** Bay 12 Games developer update, *Dwarf Character Sheets*, March 30, 2022; Steam news archive. https://store.steampowered.com/news/posts/?appids=975370&enddate=1658933582&feed=steam_community_announcements
- **C1 — Primary:** *Clanfolk*, Steam developer description. https://store.steampowered.com/app/1700870/Clanfolk/Clanfolk?l=english
- **R1 — Primary:** Ludeon Studios, *RimWorld* official site. https://rimworldgame.com/?lang=en

### Internal project context

- **I1:** TRAJECTORY-001 amended under DIR-D193, director/claude-001-induction at `1694d50`: https://github.com/JexBrobeck/spore2-snapshot/commit/1694d504dea82d3cd256d0c955497b9687a4ea0e
- **I2:** Layout-shell R4 reviewed pin `5ad72f7`; development clearance distinct from final production acceptance. https://github.com/JexBrobeck/spore2-snapshot/commit/5ad72f7
- **I3:** DIR-D201 triage acceptance at `89bb7a6`; Experiment freeze at `7d47073`; M1 remains first. These decisions are context, not fresh requalification by this report. https://github.com/JexBrobeck/spore2-snapshot/commit/89bb7a6 ; https://github.com/JexBrobeck/spore2-snapshot/commit/7d47073

**End of report.** Suggested archival location: `AI-COLLABORATION/research/GOD-GAME-RESEARCH-001.md` (proposal only; no repository write performed).
