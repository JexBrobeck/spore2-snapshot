# AGENCY-001 — Creator, Observer and Inhabitant

**Project:** Spore 2: Planet Lab  
**Revision:** 1 · 2026-12-01  
**Author:** Independent auditor / design collaborator  
**Status:** Design proposal; no implementation authorization.  
**Intended path:** `AI-COLLABORATION/reference/AGENCY-001.md`  
**Source reference:** canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; local original design documents PLAYER-001, LIFE-001, COSMOS-002 and MASTER-001, inspected for overlapping contracts. Documentation commit to be reported on publication.

## 1. Product promise

The player chooses their relationship with a living universe. They may create and shape worlds, observe histories without interfering, or eventually participate as an organism within those histories. These are modes of agency, not three separate games, character classes or compulsory evolutionary stages. The universe remains interesting without player intervention. The player never has to inhabit a creature to gain access to observation, save/resume, accessibility or planetary exploration.

A hypothetical session: create a world, introduce a producer lineage, watch descendants adapt, leave to explore another creation, return to a society that developed independently, follow a citizen, and eventually choose to live a limited chapter of that citizen's life. Their choices matter locally, but their world does not revolve around them. Returning to observer mode does not undo those choices. If the citizen dies, their society continues. A world may be barren, peaceful, hostile or technologically advanced; none is required to supply a protagonist or a quest.

The release recommendation is unchanged: first make observation and explicit intervention compelling, then consider embodiment. A game with convincing exploration and no possession is a complete product candidate. Do not make M6 or the initial release depend on an authoritative individual survival simulation.

## 2. Existing implementation and boundaries

| Source at canonical SHA above | Existing behavior | Implication |
| --- | --- | --- |
| `input.js:81–91` | View switching invokes patch feedback and creates or discards local views; some tools require a claimed planet | View is not a grant of causal authority. Audit every mutation path, not just button visibility. |
| `closeup.js:730–770` | Local patch calculates proposed changes; `intervene(chosen)` can change lineage cover, person memories and lineage brains, and records a player intervention | Existing explicit bridge is not general possession. Do not implicitly commit proposals when entering or leaving a view. Audit its precise accounting and side effects before reuse. |
| `closeview.js:161–182` | Presents an Intervene action and invokes the patch bridge on selection | A useful starting point for explicit confirmation and receipts, not proof of an atomic command protocol. |
| `loop.js:36–46` | Planet clock idles in CloseUp, Cells, battle, pause and save hold; local patches advance with clamped wall-time deltas while playing | Existing local time is not planetary time. It cannot silently become authoritative embodied time. |
| `loop.js:18–31` | Advances instantiated claimed planets; completes steps before calendar and energy accounting | Future cross-world participation must preserve complete-step accounting. |
| `lives.js:39–60` | Followed life is a saved narrative sample, with a bounded reconstructed prior history and cap on active lives | Following is not an authoritative birth, ownership transfer or permission to control a causal citizen. |
| `powers.js` | Existing powers, energy, save hooks and cell-steering UI | Audit Normal/Unlimited and existing intervention costs; do not impose a new currency or reinterpret steering as universal character control. |

These are source observations, not runtime validation. No tests were run for this document. The current close-up agents, roamers, named historical persons and followed lives have different contracts. Before adding authority, inventory their ownership, identities, effects and time domains; follow LIFE-0 and the protected decisions. Some existing paths may require correction rather than reuse. This proposal does not declare them defective merely because a proposed future contract is stricter.

## 3. Three agency modes

| Mode | Player capabilities | Model writes | Intended experience |
| --- | --- | --- | --- |
| Creator | Existing permitted powers, world configuration, experimental interventions | Explicit authorized commands | Shape, compare, learn, preserve or deliberately disrupt |
| Observer | Move, inspect, track, bookmark, read history, adjust presentation and approved time controls | None from observation; time progression and deliberately selected interventions are separate | Curiosity, discovery, natural history and exploration |
| Inhabitant (future) | Move and act as a bounded authoritative organism with species-appropriate abilities | Validated actions of that organism, under the same rules as others | Participate in ecology and society, with finite knowledge and lifespan |

Normal/Unlimited remains an independent sandbox setting. The three agency modes are not power unlocks; ordinary exploration is not energy-gated. Claim, ownership, intervention and personal embodiment are distinct permissions. A Creator can still inspect without changing history. An Observer can advance time without committing an intervention. A player may opt out of inhabitant mode entirely. A local chapter can end without ending the universe.

### 3.1 A perspective is not a permission

First-person camera, third-person follow camera, orbit view, scientific overlay and map are presentation choices. A first-person observer is not necessarily a body. Walking an observer camera may need terrain grounding and visual collision, but those constraints do not create a biological organism, consume food, push objects or trigger predators. Follow-camera selection is not mind control. Inhabitant is an explicit authority change, not a consequence of zoom level, selecting a name, stepping into a settlement or loading a bookmark.

## 4. Creator: explicit interventions and experimentation

Preserve current powers and costs unless separately approved. Improve clarity before extending the power set. Show target, geographic scope, requirements, expected immediate effect, uncertainty, cost and irreversibility. A destructive action offers a clear confirmation and a checkpoint/fork where supported. Cancellation is read-only. A committed action is not silently undone when changing modes.

Proposed transaction envelope: action ID, issuer kind (player-as-creator or player-as-inhabitant), universe/system/world/timeline IDs, target and version, parameters, requested step, committed step, permission result, resource delta, outcome, provenance and optional causal ledger references. An action receipt is not itself proof of all downstream effects. Resolve once at a declared model boundary; duplicate input, retry, reload or touch events cannot apply the same transaction twice. Stale targets fail clearly. Previews do not draw from model RNG. Existing action paths must be inventoried before migrating them; no assumption that every current power is transactional.

Experiment comparison uses two checkpoints of the same baseline with a declared difference and equal committed horizon. Disclose seed, divergence, non-matched inputs and incomplete evidence. Preserve the ordinary history; experimental copies are separate branches, not new worlds inserted into the same timeline. Do not build a reward loop around repeated destruction, arbitrary event counts or grinding camera visits.

## 5. Observer: make observation a full game

Naturalist, historian, explorer and investigator are player intentions, not restrictive professions. Observers can walk a forest, watch a herd, compare species traits, read a town chronicle, track an ice sheet or revisit a remembered coastline. Discovery and journal state may change the player's private profile without changing authoritative biology or politics. Labels distinguish recorded, derived, reconstructed and unknown information. An observer may follow an observational life and care about its story without being told that the individual necessarily caused events in the underlying world.

Navigation from orbit to ground and back retains geographic context. A follow camera may lose visual residency while the subject continues; missing record, unlocated and death are not interchangeable. Provide clear selection state, return to last viewpoint, lineage links, accessible camera controls and a compact clock display. Respect PLAYER-001 and GEO-001's proposed distinction between recorded and generated geography. Do not make a simulated terrain reconstruction proof of exact historical topography.

Read-only tests compare observation paths at equal completed steps, not equal wall time. Different frame rates, pauses, diagnostics, camera routes, graphics tiers, audio settings or journal usage must not change the authoritative outcome of matched histories. Existing private followed-life records may differ because the player followed different lives; compare authoritative state separately and state which fields are excluded and why. Never remove unexplained differences from a fingerprint simply to pass.

## 6. Inhabitant: participate without becoming the center of the universe

Inhabitant mode is optional and gated on a separately accepted LIFE causal experiment. Its first purpose is to experience a small, living ecosystem through a bounded individual, not to recreate Minecraft, an open-world RPG or a city builder in one release. It must not make all visible animals causal. No camera-triggered causal spawning, automatic population addition, invulnerability, teleported migration or selection-dependent allocation.

Candidate entry paths, subject to Director decision:

- **Take control of an eligible existing causal individual.** The entity already exists in model-owned allocation, with a durable identity, living status and bounded active domain. Taking control is an explicit recorded intervention that changes its controller, not its biology or past.
- **Create a new organism explicitly.** A Creator action with actual ecological accounting, supported costs and identity allocation. This is not an observation operation, and requires independent design approval; defer it for the first experiment.
- **Practice in a separate non-causal local vignette.** Clearly labelled sandbox using copied records; can teach controls without altering the real universe. Exit discards the vignette unless exported as an independent experiment. It cannot silently donate food, skills, offspring or a victorious history to the original world.

Reject the shortcut of possessing a generated tree, animal mesh or followed narrative sample and declaring it a persistent causal organism. If no eligible individual exists, explain why and offer observation or a separate practice vignette. Do not instantiate a causal roster just because the player arrived. If named historical persons are considered later, their institutional effects, memories and duties require their own authority audit.

### 6.1 Minimal embodied actions

Start with one existing supported terrestrial animal body plan, a small fixed model-owned domain and a limited action vocabulary: locomotion intent, approach or withdraw, consume an available resource, rest, and release control. Every action must be something the individual could plausibly do under its actual phenotype. A command supplies intent; the model determines feasibility, resource use, movement and outcomes. Do not write raw positions or hunger directly from keyboard or render callbacks. No flight, unrestricted building, combat progression, crafting tree or reproduction management in the first trial. If feeding or rest cannot be accounted for coherently under the current aggregate model, defer the action and prove locomotion first.

Later supported body plans may permit swimming, crawling, climbing, flight, grasping, signaling or tool use. MORPH-001 anatomy and movement capabilities provide constraints, not decorative unlocks. Use appropriate controls for non-humanoid beings. Plants and fungi may merit distinct life perspectives someday; their modular growth and reproduction do not map to animal movement. Do not promise playable every organism until that design exists.

### 6.2 Ordinary lives, ordinary limits

The inhabitant is subject to its needs, age, injuries, environment, social standing, local access and finite knowledge. It does not see hidden physical truths, precise distant populations, other minds or the contents of sealed institutions solely because the same player previously used Creator mode. Knowledge acquired by the human may inform their choices, but the character's interfaces show its own accessible information. Optional scientific overlay belongs to a clearly separate observer lens; it grants no causal power. Do not require a player to forget what they know or police metagaming in a single-player sandbox.

No obligation to make every ordinary life heroic. Rest, seasonal movement, feeding, raising offspring and social contact may be interesting only if the underlying ecology and pacing support them. Local actions can fail. The individual can die. Release control returns agency to its normal model-owned AI without resetting health, memory, location, age or relationships. Its history remains valid. Do not grant survival protection merely because a player is following or controlling it.

## 7. Mode transition and authority protocol

A proposed mode state has `mode`, `worldRef`, `timelineRef`, `controllerTarget` (only for Inhabitant), `authorityEpoch`, `pendingCommandIds`, `returnView`, `clockDomain` and a private presentation state. Model-owned controller state is distinct from UI preference. A single causal writer owns each entity at every committed boundary. Camera residency does not own the controller.

| Transition | Required behavior |
| --- | --- |
| Creator ↔ Observer | Preserve history; do not execute previewed or pending uncommitted interventions merely on switching. Show any committed action still awaiting resolution. |
| Observer → Inhabitant | Validate eligible identity, same world/timeline, current life and available causal domain; explain participation and time change; commit takeover explicitly; reject stale or dead target. |
| Inhabitant → Observer | Release control at a declared boundary; stop further input; keep recorded consequences; return organism to normal AI; preserve viewpoint if practical. |
| Inhabitant → Creator | Release first; explicit confirmation for subsequent Creator action; never apply god powers through ordinary creature controls. |
| Load, world switch or fork | Validate controller identity and timeline; choose supported resume or release behavior; discard stale commands with receipt; no duplicate entity or cross-world effects. |
| Death or lost authority | Stop accepting commands, record cause if known, offer observation of aftermath; no silent resurrection, replacement identity or automatic transfer to offspring. |

Pause, focus loss, pointer cancellation, device disconnect and save hold must not leave a stuck movement command. If input is unavailable, use a declared safe policy: pause or relinquish at a boundary; no automatic wall-time advancement. One controller per entity and one inhabited target per local player for the first experiment. Controller transfer must not alter allocation solely because the camera moved. Do not conflate UI state with durable biological ownership.

## 8. Time, conservation and the causal bridge

The current local patch advances while planetary years wait. This is a useful observational feature, not a calibrated authoritative life clock. Inhabitant mode cannot simply promote each local frame to permanent history. Establish a model-owned fixed tick and declared conversion to planetary time, respecting the current completed-step scheduler and COSMOS-002 universe chronology. Use a bounded interval with a fixed active domain before attempting continuous embodiment while other worlds evolve. If no valid shared-time mapping has been accepted, use a non-causal vignette or defer causal participation. Do not invent elapsed years from patch seconds.

A proposed causal experiment has a fixed cohort roster allocated independently of player observation. Where integer population accounting is valid, enforce total = aggregate-only + live explicitly allocated; consume resources and account birth/death/migration exactly once. Cover fractions are not counts. A control switch changes only the controller; it must not add a member, move it to a new habitat or duplicate its consumption. Model step order and random streams are stable. A no-input control interval has a declared behavior; no input does not necessarily mean the same AI choices, so compare matched controller command streams and explicitly distinguish causal takeover from passive observation. Render at different cadences with identical tick-indexed input and compare outcomes.

Deep-time acceleration and a living character have incompatible attention scales. Recommend ordinary local pace while inhabiting, with explicit pause, release or summarized interval only after validated model semantics. No automatic millions of years passing while a player eats or explores. Never allow rapid time changes to bypass costs, vulnerability or resource accounting. If the world advances while the character is unobserved, it remains part of its cohort's normal causal history. Leaving the game stops time by default per COSMOS-002 recommendation.

## 9. Society and civilization: participation before management

CIV-001 envisages distinct biological lineages, peoples, polities, households and institutions. A person inhabits a social position, not the entire polity. Later, local activities might include labor, trade, travel, learning, conversation or community decisions, but only as the model supports them. A trader needs actual goods, a teacher needs accessible knowledge and recipients, a worker needs a recognized task, and an office needs a legitimate succession or appointment. A player's request does not invent an institution or compel an NPC to agree. Use existing speech, culture, society and persons mechanisms only after auditing whether their actions are truly recorded or observational.

Avoid importing an entire RPG quest engine. A living town can provide opportunities from existing state: food shortages, market demand, migration, repair, discovery or a personal relationship. Present such opportunities as observations or offers, not guaranteed story outcomes. If the player does nothing, the society still acts. Start with a small verified settlement and one reversible ordinary economic activity only after a bounded causal animal experiment succeeds. Preserve population, inventory, labor, knowledge and ownership accounting. No build-anywhere system or universal human-like occupations implied by this proposal.

A player can return to the Creator lens, but their former inhabitant's society does not become a puppet state. If they decide to intervene, label the action as external intervention and keep its history distinct from actions of the citizen. No hidden equivalence between omniscient journal knowledge and a citizen's own memory.

## 10. Death, succession, persistence and return

A deceased inhabitant leaves a record, not a game-over universe. Offer: return to observer, inspect the recorded consequences, follow an eligible relative or another existing individual if desired, or load/fork an explicitly earlier checkpoint. A lineage or family name does not prove relatedness; follow LIFE provenance. Descendant control is a new takeover with eligibility checks, not a transfer of knowledge or inventory without a model-supported inheritance event. Death does not erase the player's private journal. Missing records or visual eviction are not death. No teleportation of active bodies between worlds merely because the player visits another planet.

Persist world and timeline identity, authority state and last committed command boundary under a separately reviewed save contract. Existing save compatibility is a protected gate; no save-version change is authorized here. Determine whether resume-in-control is worth supporting before implementing it; a safer first experiment can require release to AI before a checkpoint is exported, explicitly informing the player. Test interruption after validation but before commit, after commit but before receipt, and after release. Recover without duplicated actions, resources or identities. Branch references remain distinct from universe destinations. No automatic advancement after application close or hidden-tab wake.

## 11. Interface, accessibility and feedback

The Living Atlas direction in ART-001 suggests a restrained HUD with explicit authority labels. A proposed view shows the selected mode, active clock domain and context breadcrumb. Creator displays costs and target scope only when relevant. Observer shows inspection and journal tools, not hunger or health for a fictional body. Inhabitant shows species-appropriate needs, accessible knowledge, local intentions and a clear release control. If a player toggles a scientific overlay, label the lens. On mobile, mode changes and destructive actions must be distinct from camera gestures. Large text, remappable controls, reduced motion, sound captions and non-audio feedback are meaningful at all scales. Input affordances must not require fine motor precision merely to leave control.

Illustrative scenario (not implemented): a player follows an unfamiliar grazer in observer mode. The card shows lineage, habitat and whether it is a visual representative or authoritative individual. On an eligible causal subject only, an Inhabit button explains the local time and controller change. While participating, the player can move toward recorded available food, rest or release control. An outcome receipt describes a successful resource transfer or a refusal. If the player releases control, the organism continues normally. The journal can preserve the encounter and the actual intervention without fabricating its biography.

## 12. Proposed development gates and dependencies

| Gate | Deliverable | Prerequisite / stop condition |
| --- | --- | --- |
| AGENCY-0 | Audit every observation, intervention, input and controller path; map clocks, saves and permission boundaries | Documentation first; no new gameplay changes |
| AGENCY-1 | Improved read-only exploration and explicit mode language | Existing performance and page gates; no need for causal bodies |
| AGENCY-2 | Explicit intervention previews, receipts and transaction validation on a small existing power subset | PLAYER-3 and authorization for touched behavior; prove idempotency and unchanged observation outcome |
| AGENCY-3 | Optional non-causal practice vignette for one body plan | Accepted M6 geography/input foundation; no commit bridge to original world |
| AGENCY-4 | Fixed bounded causal cohort control experiment, movement first | LIFE-3, validated scheduler, population ownership and model-owned allocation; stop if conservation or replay fails |
| AGENCY-5 | Release, death, supported needs, recovery and save/resume integration | Separate persistence review; no full game rollout on partial gates |
| AGENCY-6 | One grounded social participation activity | CIV identity, economy and institutional ownership contracts; meaningful independent playtest |
| AGENCY-7 | Optional wider embodiment and cross-world integration | COSMOS-002 validated chronology, MORPH capability contract, native performance and UX evidence; defer broader roles until justified |

These gates are dependency proposals, not a new mandatory production milestone sequence. Preserve active VISUAL/PERF acceptance criteria. AGENCY-1 and AGENCY-2 can improve the creator/observer game without committing to later inhabitant implementation. Scope remains isolated until explicitly authorized; the first release may omit AGENCY-3 onward.

## 13. Verification matrix (proposed; none executed)

| ID | Scenario | Evidence sought |
| --- | --- | --- |
| A01 | Observe multiple routes versus no-view control, same model steps | Authoritative fingerprint equality; document private state exclusions |
| A02 | Camera follows and evicts a representative | No causal ID allocated, no population or resource change |
| A03 | Follow observational life, attempt inhabit | Clear refusal; no promotion, duplicate or retroactive biography |
| A04 | Take eligible causal organism from fixed roster | One controller change, same individual and population totals |
| A05 | Attempt takeover of dead/stale/other-timeline entity | Deterministic rejection, unchanged state |
| A06 | Release after local movement | Normal AI resumes; health, identity and location preserved |
| A07 | Duplicate touch/action retry | Exactly one commit and resource effect |
| A08 | Cancel preview or switch lens | No uncommitted intervention applied |
| A09 | Same tick-indexed commands at different frame rates | Equal authoritative outcomes at matched boundary |
| A10 | Pause/hidden tab/focus loss during input | No stuck movement or silent step debt |
| A11 | Consume limited food, if enabled | Validated transfer; no negative or duplicate stock |
| A12 | Death during control | Authority revoked once, durable record, universe continues |
| A13 | Save interruption before/after command commit | Recovery distinguishes pending, committed and rejected |
| A14 | Load checkpoint or explicit fork | Correct timeline; no duplicate active body or cross-fork effects |
| A15 | Leave inhabited world then return | Supported release/resume semantics; no free teleport or repeated reward |
| A16 | Compare ordinary and extraordinary species capabilities | No actions granted merely by visual morphology or hidden law knowledge |
| A17 | Inhabitant attempts to use Creator powers | Separate explicit transition and permission checks |
| A18 | Settlement activity, if authorized | Actual resource/labor accounting, autonomous NPC outcomes |
| A19 | Run with and without vignette participation | Original universe state equal at matched model boundary |
| A20 | Independent novice playtest at phone and desktop | Player understands current authority, time, effects and release; page gates separate from subjective evaluation |

For each case, record commit, fixture and save digest, seed, world/timeline ID, model steps, input sequence, exact commands, observed values, expectation and result. Preserve failures and inconclusive runs. Use independent oracles where possible, not assertions reading the same derived counter. Record timing/CPU environment and separate presentation measurements from simulation integrity. Claude's existing charter governs player-facing evaluation; no debug tools unless explicitly authorized. Do not count a screenshot as a page gate or a model pass as gameplay quality evidence.

## 14. Feasibility, risks and Director choices

The highest risk is not camera control; it is reconciling local causal agents with coarse planetary populations and time. A polished character controller may disguise a fundamentally inconsistent model. A full survival/crafting RPG, continuous individual simulation, city management and multiplayer are each large independent undertakings. Combining them now would compete with the unfinished performance and geography work. Prefer a small demonstration that proves a real consequence over an expansive apparent sandbox with fabricated histories.

Open decisions: (1) whether inhabitant mode is desired for the product at all, versus a permanent observer-only game; (2) whether to permit explicit takeover of ordinary existing agents, a separately created organism, or both; (3) whether ordinary character abilities are the exclusive controls during embodiment; recommended yes; (4) what pace and domain the first causal trial uses; (5) whether the first trial requires release before save; (6) whether a non-causal practice vignette is worthwhile; (7) whether eventual character death allows a deliberate descendant choice or only return to observation; (8) whether any later survival, construction or combat content is worth its cost. No decision is implied by publication.

## 15. Governance and success

This companion resolves a design question explicitly left open in PLAYER-001 §18 and MASTER-001 §§5,12; it does not override their observer-first recommendation or LIFE-001 authority and conservation rules. The Director retains final design authority. All implementation requires separately scoped authorization, isolated branch, appropriate model/page/native gates, permanent evidence and independent review under the collaboration protocol. No source, tests, save schema, performance thresholds, reference hashes or current milestone disposition changed while authoring this proposal. Do not integrate it into canonical main as a gameplay change. Preserve original Markdown bytes in a separate documentation commit; record measured SHA-256, Git blob, published commit and proposal status in the index. No publication directive is issued while the active Freebuff revision is in progress.

Success is not that the player can do everything. Success is that they can watch a world without changing it, shape it deliberately when they choose, and — only if the causal architecture is proven — experience a life whose actions become part of a history that continues without them.
