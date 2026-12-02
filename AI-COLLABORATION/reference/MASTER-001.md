# MASTER-001 — Spore 2: Planet Lab | Master Game Design Bible

**Revision:** 1, 1 December 2026 (project local date). **Status:** consolidated independent design proposal, awaiting Director review; not a development authorization. **Author:** independent auditor/designer, GPT; persistent-universe concept originated with the Director. **Repository:** JexBrobeck/spore2-snapshot. **Intended path:** `AI-COLLABORATION/reference/MASTER-001.md`.

**Baseline for source-derived capabilities:** canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. **Latest independently reviewed exploration delivery:** experimental `b1a16c46f0ea8b544c138ebd666c66d4803cbfc8`. **Latest reviewed performance candidate:** implementation `f8f443652e3b893576cba68ce5b07a4062549b4f`, evidence `868bce86b0a54b06dd9e376c750cd1332aedaad4`. These are reference points, not assertions about the current worktrees or future acceptance. The current Freebuff assignment is already underway; this document does not replace it.

## 1. Product vision

Create, explore and understand a living universe that develops a history of its own. Begin with a planet, shape its conditions, discover life, follow evolution, watch individuals and societies live, and return to find the consequences of elapsed time. The player can be a naturalist, creator, historian, guardian, experimentalist, explorer or cosmic observer, and change approach at will. The game should remain rewarding without intervention, intelligent life, extraordinary physics or a spacefaring civilization.

The distinctive promise is **continuity with consequence**. A forest is not only a beautiful landscape: it belongs to a recorded ecology. A city is not only a mesh: its buildings and institutions reflect history. An animal is not merely a collectible: its anatomy reflects biology and a followed life has a limited, honest record. An old creation is not necessarily a discarded save: it may become a destination in the player's personal universe. These ambitions are connected, but not all are required for a first playable release.

The core loop is **discover → investigate → decide (including doing nothing) → advance → remember**. Each system earns its complexity by improving at least one of these activities and making its effects intelligible. A satisfying five-minute observation and a meaningful return after fifty hours should use the same underlying causal world, not unrelated modes that reset continuity.

### 1.1 Positioning and boundaries

This is an evolutionary sandbox, not a predetermined campaign from cell to empire. The player is initially an observer/optional interventionist, not a required embodied survival character. No obligatory conquest, daily retention pressure, online service or grind for basic inspection. Normal and Unlimited are existing sandbox modes; their future balance is an open design question. Avoid imitating a licensed fictional setting: the provisional Lattice and its applications are original concepts. "Infinite" means open-ended exploration ambition with bounded actual resources, not literally infinite simulation or storage. No promise of a ship date, device capability, scientific accuracy, universal intelligence or commercial success.

## 2. The design library and precedence

The eight source specifications remain intact. MASTER-001 coordinates them; it does not silently overwrite their individual contracts. Their exact file identities are recorded in Appendix A. Each module proposal retains its own milestone names, tests and decisions. The integrated gates below identify dependencies across modules rather than replacing those tests.

| Specification | Primary ownership of design questions | Essential connection |
| --- | --- | --- |
| EMERGENT-COSMOS-001 (EC) | Independent intelligence, lineage/people/polity separation, capabilities and cross-habitat contact | CIV, LIFE, COSMOS, MYSTERY |
| LIFE-001 | Persistent observation, individual identity, genetics, development, family and bounded causal individuals | MORPH, CIV, PLAYER |
| CIV-001 | Institutions, production, politics, culture, settlements and ruins | EC, LIFE, MORPH, PLAYER |
| PLAYER-001 | Onboarding, discovery, journal, interventions, progression, UX and playtesting | All modules |
| COSMOS-001 | Catalogue, autonomy, chronology, distant representations, missions and contact | EC, CIV, PLAYER, COSMOS-002 |
| MYSTERY-001 | Optional creation-time fictional laws, biological sensitivity, scientific evidence and technologies | EC, MORPH, LIFE, CIV, COSMOS |
| COSMOS-002 (PERSIST) | Personal persistent universe, worlds versus checkpoints, branches, storage and sharing | COSMOS-001, PLAYER, MYSTERY |
| MORPH-001 | Biological descriptors, procedural anatomy, plants/fungi, rigs, growth and future heritable structure | M6, LIFE, EC, CIV, MYSTERY |

Precedence: Director decisions and explicitly accepted implementation contracts govern actual work. Existing canonical behavior is the regression baseline, not proof that its design is final. A proposal cannot override an accepted contract without an amendment and review. Where companion proposals overlap, use the reconciliation in section 5 as a recommended resolution; unresolved choices remain open. A later document does not automatically trump an earlier one. Maintain a decision log with affected specification sections, rationale, authorizing Director decision and implementation evidence.

## 3. What exists versus what is proposed

| Area | Canonical foundation (source-derived) | Gap / current constraint |
| --- | --- | --- |
| Planetary ecology | Climate grid, lineages, traits, population cover, neural policies and evolutionary machinery | Model approximations; not a physically calibrated universe or a full individual ecology |
| Individuals | Local CloseUp agents, unseen roaming patches, procedural folk, followed lives and influential persons | Distinct identity/time semantics; followed lives are limited observational accounts, not a unified pedigree |
| Civilization | Settlements, trade, economy, inheritance, beliefs, knowledge, institutions, warfare, structures and ruins | Existing representations link people and lineages; city layouts partly reconstructed; interspecies history and persistence need explicit contracts |
| Player | Start modes, optional goals, powers, energy, Why?, story and history views | Coherent onboarding, durable journal, bookmark navigation and independently demonstrated return loop needed |
| Cosmos | One system, moons, lazy bodies, shared step scheduling for claimed planets | Unclaimed bodies generally barren, no accepted autonomous multi-system history architecture |
| Visual presentation | Orbital math, descriptors, instancing and CloseUp models; experimental live metre-scale landscape on a separate branch | Production performance unresolved; live experiment has resource, ownership, polar and ecological integration defects; no accepted production streaming integration |
| Saves | Versioned world snapshots, slots, exports, validation and restoration | No persistent multi-system universe manifest or approved new migration |
| Research and belief | Skills, design selection, thought, tellings and causal ledger | No implemented Lattice, secret universe law system or advanced space capability graph |

Current engineering priority is to finish the authorized PERF-003 and M6 work with independent review, preserve evidence, and establish a usable vertical slice. The geometry reuse candidate is provisionally approved for comparative testing; correctness results reported by the developer are not proof of measured speedup. The first live landscape is acknowledged as a prototype, not an accepted milestone. M1 remains withheld at the reviewed checkpoint; Spike 2.5 remains unaccepted; Spike 3 remains unauthorized. Verify actual heads and gates at every subsequent handoff. No master-plan feature is an instruction to interrupt the current developers.

## 4. Shared authority architecture

Separate six kinds of state. Module names are illustrative and should be mapped to actual owners before implementation.

| Layer | Owns | Must not own |
| --- | --- | --- |
| Universe authority | Stable IDs, creation-time law manifest, committed chronology, catalogue, model policy, transactions | Camera, rendering quality or UI selection |
| Planet authority | Recorded climate, terrain, lineage traits, populations, ecology, approved individuals, settlements, events | Geometry caches, inferred anatomy or presentation density |
| Historical/evidence records | Actual events, observations, recorded causes, provenance, retention and coverage | Unrecorded causes masquerading as facts |
| Knowledge and player record | Beliefs, hypotheses, verified knowledge, journal, bookmarks, explicit goals/rewards | Hidden physical truth changed by discovery |
| Presentation adapters | Read-only descriptors, reconstructed geometry, poses, world projections, visual density | Authoritative population, lineage mutation, birth/death or hidden RNG advancement |
| Resource/scheduling infrastructure | Queues, work budgets, ownership, caches, storage and atomic checkpoints | Changes to causal semantics based on machine speed or camera position |

A read-only operation must be pure with respect to the authoritative model. Recording a bookmark may change player state; following an observational life may change its private record; an explicit purchase or intervention can alter authorized state. Those are different effects and must be tested separately. The existing roaming/candidate feedback and privileged intervention paths require inventory: do not assume every legacy CloseUp path already satisfies a stronger future observation invariant. Write a dependency map before introducing new event or identity systems.

### 4.1 Identity and references

Use explicit scoped identity, not display name, position or procedural seed. Universe / branch / system / body identify a historical context; entity kind and durable local identifier identify a subject. The implementation may use a compact allocator instead of storing full composite strings on every record. Distinguish biological lineage, individual, people, polity, household, settlement, structure, mission, design, observation and historical event. A visual representative is not necessarily an individual. A cloned world has a new identity and origin reference, even if it uses the same seed. Alternate histories are isolated. Missing records are not proof of death or extinction. Define stable foreign-key behavior for tombstones, unknown legacy ancestry and archive eviction.

### 4.2 Time and causality

Inventory system time, model step, planet years, deep-time integration, individual patch time, presentation interpolation and wall time. Never convert between them by assumption. Commit cross-world events at declared barriers with stable ordering, resource reservations and idempotent IDs. Model work may be sliced; completion and energy/event accounting occur exactly once. A slower device can take longer but must not silently skip authoritative events. A closed game advances no time by default (recommended). No mandatory offline consequences. Explicitly approved alternative modes must define bounded catch-up, clock anomalies and visible model transitions. Preserve pause semantics until separately approved.

### 4.3 Truth, inference and representation

Every exposed claim is recorded, deterministically derived with provenance, a presentation reconstruction, a belief/hypothesis, or unknown. Distinguish these consistently in Why?, journal, scientific inspector and accessibility text. The renderer can create visual richness with a labeled representative density, but does not thereby create organisms. A ritual or myth can affect behavior and institutions without rewriting physical truth. A seeded reconstruction is not a recorded event. Histories need coverage and retention metadata, not guaranteed complete ancestry.

## 5. Reconciliation of overlapping designs

| Issue | Recommended integrated rule |
| --- | --- |
| COSMOS-001 vs COSMOS-002 save semantics | A universe is the causal container; a world is a destination; a checkpoint is a restore point. New World preserves the current universe if chosen; New Universe creates a different law/history context. Never convert every autosave into a new planet. Legacy import is explicit, with fork/museum options where chronology cannot be reconciled. |
| Persistent history vs lazy generation | Begin exact with two bounded worlds. Later choose a declared coarse authoritative schedule or bounded exact replay; visibility cannot determine the committed past. Catalogue-only bodies have no claimed detailed history. Pending debt is not completed simulation. |
| LIFE observation vs authoritative individuals | Begin with observational records and honest reconstructed pasts. A causal individual must be allocated from a model-owned cohort, with exactly-once accounting and criteria independent of viewing. Promotion cannot create population or grant survival. |
| MORPH vs LIFE genetics | Presentation descriptors precede new heritable traits. A rig, inferred age shape or visual variant does not establish new biology. Genetic contributions, social kinship, learning and development have distinct provenance. Fungal fruiting bodies and plant ramets need modular identity rules. |
| EC vs CIV identity and technology | Establish separate people/polity/lineage identities before interspecies governance. A knowledge capability is not production; actual outputs require inputs, infrastructure and labor. Aquatic and other species may take alternative routes. |
| CIV settlements vs M6 streaming | Persistent settlement/site records determine where structures belong. Terrain and representation LOD may change, but do not move history or alter population. Start with a small verified historical settlement after accepted landscape contracts. |
| MYSTERY vs COSMOS-002 | Law manifest is creation-time universe authority. Copying/importing worlds with incompatible laws requires explicit compatibility/fork semantics, not silent conversion. Ordinary physics is a full game. |
| PLAYER journal vs model history | A player journal may reference or preserve a bounded summary of evidence; it is not a replacement authoritative ledger. Rewards and costs are idempotent. Followed records cannot be silently resurrected or lost through rendering eviction. |
| Physical scale vs current stylized globe | Retain the distinction between displayed orbital distances and local physical convention. Experimental 2,500 km radius is not a ratified universal parameter. No new physical claims until unit mapping and geographical coverage are reviewed. |
| Exploration vs embodiment | Start with observer movement and accessible controls, without promising character survival, physics or possession. Visual-only collision/grounding is not an authoritative biological interaction. Later embodiment is a distinct design decision. |

## 6. Prioritized product scope

The following are recommended release horizons, not committed dates or a promise that all features ship. A release decision requires actual playtests, supported-device measurements, distribution and maintenance review.

### 6.1 Foundation demonstrator (near-term)

A stable existing sandbox with clear pause/time, reliable saves, navigation, intelligible ecology/history and one accepted live landscape vertical slice on a reviewable path to integration. Compare production and experimental views explicitly. Fix resource lifecycle, terrain ownership and geography, establish ecology fidelity, verify transitions and return. Improve existing species silhouettes and motion without new genetic semantics. The demonstrator should show observable beauty and meaningful behavior instead of only reports. A forest with honest representative vegetation is preferable to six disconnected biomes with broken geometry.

### 6.2 Candidate first playable release

Recommended narrow target: single-player, local, one bounded system; accessible creation and observation tools; Normal/Unlimited, optional existing goals, save/load/export; navigable planet/globe/system and accepted local exploration; readable recorded history; species inspection and modest follow/bookmark/journal continuity. Existing civilization capabilities should be understandable through the UI rather than require wholesale replacement. Include a small persistent local universe experiment if validated; if not, preserve existing saves and release it later. No new save schema or production integration follows from this scope recommendation.

An unfamiliar player should be able to create a world, understand what is happening, inspect a living subject, deliberately advance time, identify a consequence, save, resume and find the subject again without developer tools. On repeated visits, they should have meaningful reasons to continue. Extinction is a valid outcome; the user can continue, commemorate, experiment or fork rather than being forced to reset.

### 6.3 Expansion after the core is proven

Expand persistent local creations (the Director's old-world idea), independent histories, LIFE pedigrees, EC identity and alternative intelligence, CIV institutions and physically explorable historical settlements, and MORPH connected biology. Add a bounded second autonomous planet before a galactic catalogue. Consider advanced knowledge, missions and first contact only after identity, chronology and resource accounting are valid. Introduce the optional MYSTERY research prototype only after ordinary-world play is satisfying. New anatomical topology, full genetic ecology, very large catalogues, always-on simulation, public sharing and multiplayer remain independent long-horizon projects. Do not let them block a useful local game.

## 7. Integrated dependency gates and work packages

The numbering below is a proposed program structure, not a replacement for M1–M6 or the existing acceptance register. Each gate needs Director authorization, implementation evidence and independent review. Read-only design and existing-interface playtest work may run in parallel where safe.

| Gate | Work package and source milestones | Exit evidence / blocking dependencies |
| --- | --- | --- |
| G0 | Protect baseline: finish already authorized performance and visual work; inventory existing model/page/playtest contracts | Immutable build IDs, no unauthorized merge; published evidence; performance and live exploration assessed separately |
| G1 | Existing experience: PLAYER-0/1, MORPH-0/1 audits, source-based orientation and discovery design | Independent interface-first baseline; stable IDs, read/write boundaries, accessibility; no new simulation behavior |
| G2 | Landscape vertical slice: accepted M6 corrections, MORPH-1/2/3 presentation work where approved, PLAYER-4 | Correct geometry/seams/grounding, actual ecology, bounded resources, deterministic return, desktop/mobile controls, native evidence and separate integration decision |
| G3 | Personal continuity: PLAYER-2/3, LIFE-0/1, PERSIST-0/1 | Read-only journal and observational life contract; checkpoint/fork distinction; atomic persistence, stable references, no observation-induced model change |
| G4 | Autonomous local universe: COSMOS-0/1/2, PERSIST-2 and bounded evolution experiment | Two-world exact reference, visit-order and save/restore tests, explicit chronology, bounded work, meaningful revisit story |
| G5 | Biology and society depth: EC-0/1/2, CIV-0/1/2/3, LIFE-2/3, MORPH-4/5/6 as approved | Separate identities, demographic/resource conservation, independently emerging intelligence, inheritance/behavior gates; no presentation-driven fitness |
| G6 | Historical places and applied knowledge: CIV-4/5/6, EC-3, PLAYER-5, LIFE-4/5 | Persistent site and building identity, material/knowledge constraints, history explanation, navigable settlement and personal continuity |
| G7 | Cosmic histories and missions: COSMOS-3/4/5/6/7, EC-5, PERSIST later stages | Validated natural origin model, explicit coarse policy if used, resource-accounted mission arrivals, evidence-grounded contact, stable universe navigation |
| G8 | Optional mystery and expanded morphology: MYSTERY staged gates, EC-4, MORPH-7 | Null and present profiles, bounded costs, no spoilers or ordinary-world regression; new topology and sensor models explicitly tested |
| G9 | Release and ongoing quality: PLAYER-7 and domain verification endpoints | Independent playtesting, approved device/storage/performance budgets, regression, migration, accessibility, distribution/legal review |

G9 is a recurring quality gate, not something to postpone until G8. First release may stop before G4 or include a validated subset; G5–G8 are not release prerequisites. G1–G3 can overlap in design and isolated prototypes; actual integration follows accepted dependencies. The recommended first new simulation expansion is G4's two-world persistence, not unlimited galaxies. Future functional anatomy and optional mysteries may be investigated independently after their specific prerequisites; no requirement to finish all of G7 first. Where gate names differ from companion document numbering, the companion definitions remain the detailed work breakdown.

## 8. Cross-system vertical slices

These are proposed end-to-end evaluation stories, not scripted content to force into the simulator.

1. **First forest:** a novice creates or opens a seeded living world, finds a suitable landscape, descends, moves through it, inspects a species and returns to orbit. Compare geographic focus, habitat, model/renderer fingerprints and input cancellation; assess beauty, clarity and time to usable view.
2. **A life with consequences:** follow an existing observational subject, advance time, inspect its record and surviving references, then save and reopen. Include a death or missing-record fixture and no-view control. No promise that a randomly selected individual survives.
3. **A world left behind:** create A, make an explicit intervention, create B in the same opt-in universe, advance a bounded interval, revisit A. Compare exact two-world reference and visit-order variants, recover after interrupted checkpoint, confirm old-world history and local storage limits.
4. **A city with a past:** inspect recorded famine/store/works relationships in a seeded settled fixture; descend into an accepted settlement representation; identify a building and its recorded or reconstructed provenance. Revisit after authorized time advance. No fabricated construction history.
5. **Two intelligent origins:** separate species develop knowledge independently under approved capability and demographic rules; test peaceful isolation, contact, knowledge loss and habitat-layered coexistence. No guaranteed war, trade or intelligence.
6. **The unexplained ridge:** only after optional law experiment authorization, compare absent and present law controls. Record observations, competing hypotheses and testable predictions; reveal no truth through normal search or UI before evidence permits it. A null result remains useful.
7. **A voyage that might fail:** reserve mission resources, launch or cancel, save before arrival, restore and apply results exactly once. Failure, delayed signals and extinct senders do not create unearned knowledge or duplicate cargo.

Each story has a model-level contract, page-level usability contract, and a player-facing purpose. Deliberately broken controls verify test sensitivity. Independent playtesters use only the permitted interface; developers provide reproducible fixtures, not coaching through the intended answer.

## 9. Production and resource policy

The major cost is not generating vast numbers of seeds but preserving coherent causal detail, rendering it and testing it across environments. Prioritize reusable immutable recipes, bounded renderer ownership, deterministic scheduling and recoverable storage. Separate CPU frame work, model time, render submission, GPU time when actually measured, JS heap, decoded model memory, geometry counts and serialized bytes. Counts are not GPU memory bytes. Cloud frame intervals are environment evidence, not physical device smoothness.

Every new cache declares owner, key inputs, invalidation, maximum residency, cancellation and disposal. Every scheduler declares work unit, committed barrier, backlog and overload policy. Every storage change defines version, compatibility, size checks, quota behavior, rollback and atomic publication. Every generated visual region declares scale, habitat inputs, ownership and provenance. No permanent numerical performance, population, galaxy-size or storage limits are set by this document. Gather distributions and approve thresholds before formal acceptance; do not move a threshold to make a failure pass. Measure ordinary traversal, cold/warm transitions, repeated reentry, rapid reversal, resource pressure and context loss separately. The qualified native PERF-003 environment is a reference for controlled diagnostics, not a substitute for supported-device evaluation.

## 10. Evaluation and release readiness

Use the existing independent playtest charter and scenario matrix, supplementing them only when approved. Model gates verify causality, determinism, conservation, invariants, persistence and approved statistical/calibration results. Page gates verify actual rendered output, navigation, resource ownership, responsiveness and recovery. Gameplay gates evaluate orientation, agency, comprehension, discoveries, aesthetic quality and desire to return. Keep all three verdicts separate. Passing a model test does not prove playability; a compelling screenshot does not prove correctness; a valid diagnostic does not pass formal performance acceptance.

Recommended release scorecard (criteria, not passed results):

| Dimension | Evidence needed |
| --- | --- |
| Stability and recovery | Reproducible save/export/load, interruption and invalid input recovery, no known critical data-loss defect |
| Simulation integrity | Approved reference/knockout results, deterministic controls, accurate causal records and explicit known gaps |
| Visual integrity | Actual terrain ownership, biological fidelity, motion and navigation at supported tiers; no unintentional duplicated geometry |
| Performance | Native matched raw evidence, declared device envelope, bounded queues/resources and agreed acceptance thresholds |
| Usability | Novice can orient, inspect, act, pause, save and return; independent desktop/mobile evaluation |
| Accessibility | Readable HUD and focus, keyboard/touch controls, reduced-motion option where appropriate, alternatives to color-only meaning |
| Content and trust | Ordinary worlds fully playable, no hidden fabricated history, clear presentation/authority distinctions |
| Distribution | Original assets and terminology, dependency license inventory, documented supported platform, privacy/storage expectations and support plan |

Release gates and legal/distribution decisions require their own review. This document does not select a storefront, pricing model, engine migration, monetization, online account or launch date. A small satisfying release with durable saves is a stronger target than a huge catalogue of unverified features.

## 11. Risk register and stop rules

| Risk | Response / stop condition |
| --- | --- |
| Endless architecture without playable output | Each authorized slice must show actual player-facing value. Stop expanding planner scope if the minimum live slice remains broken. |
| Renderer resource leaks or stale data | Block integration on ownership/invalidation defects, missing actual disposal evidence, or repeatable visual corruption. |
| Observation alters history | Stop on view-order/RNG/causal divergence unless a deliberately authorized intervention explains it. |
| Coarse history rewrites the past | Keep exact bounded worlds until an explicit model can preserve commitments; no fabricated completed catch-up. |
| Identity and save migration failure | Block destructive migration; preserve original bytes and rollback checkpoint. |
| Feature coupling stalls release | Separate optional mysteries, full body topology, galaxy scale and online features from the initial product. |
| Overly human biology/culture | Test alternative anatomies and habitat capabilities; do not treat one technology ladder or political taxonomy as universal. |
| Attractive but dishonest representation | Distinguish recorded abundance from visual density, inferred forms from traits and observed evidence from truth. |
| Work lost across agents/environments | Publish commits and raw evidence promptly; if credentials fail, preserve durable recovery bundle/archive and halt unsafe continuation. |
| Unvalidated retention or commercial assumptions | Gather independent playtest evidence; no daily rewards, mandatory grind or unsupported market claims. |

## 12. Director decision queue

These are proposed defaults, not decisions already made. Decide at the point a choice becomes load-bearing; do not block unrelated read-only work.

| Decision | Recommended starting position | Required before |
| --- | --- | --- |
| Product scope and platform envelope | Local single-player first; existing browser platform until evidence justifies change | Release plan / integration budgets |
| Default new-world flow | Offer persistent personal universe explicitly; keep genuine New Universe and independent checkpoint forks | PERSIST UI and migration |
| Offline time | Off by default; optional bounded catch-up only after review | Any offline progression |
| Player embodiment | Observer camera first; optional possession/survival as distinct later feature | Authoritative local interaction |
| History resolution and archive policy | Exact bounded two-world reference; explicitly labeled coarse modes later; preserve protected records | Autonomous worlds / archive evolution |
| Physical units and radius | Experimental scale remains labeled; define physical contract before meaningful size/physics claims | New authoritative dimensions / missions |
| Individual authority | Observational continuity first; model-owned roster/cohorts later | Population-accounting changes |
| Biological designer | Existing trait-faithful appearance first; distinguish aesthetic editing and heritable design | MORPH genetic experiments |
| Civilizational identity and coexistence | Separate lineage/people/polity; capability-driven technology, alternative habitats | EC/CIV migration |
| Mystery tone and rarity | Ordinary complete; optional Unknown; Lattice provisional, no final probabilities | Law manifest creation and research implementation |
| Space travel rules | Resource-accounted missions before FTL; no mandatory space stage | Mission and contact modeling |
| Sharing and multiplayer | Portable voluntary copies only after local persistence succeeds; no always-on service commitment | Network architecture / policy |
| Progression and pricing | Basic observation never gated by grind; reward values, business model and price deferred | Balance and commercial release |

## 13. Collaboration and governance

Director owns vision, scope and merge authorization. Freebuff develops assigned visual/game work; Codex develops assigned engineering/measurement work; GPT supplies independent audit and design; Claude is the planned independent playtester. These are current roles, not irreversible assignments. Preserve separate branches and explicit base commits. No self-acceptance. A source review, correctness approval, diagnostic authorization, model gate, page gate and final acceptance are distinct decisions. Do not integrate isolated experiments merely because this document connects their future roles.

Future implementation assignments should name the approved scope, baseline, owners, unchanged contracts, expected artifact list, negative controls, reproduction commands, risk and rollback. Permanent evidence policy applies: raw logs and screenshots (including rejected ones), motion sequences where needed, fixtures, native measurement provenance, checksums, exact implementation SHA, environment and test membership. Use indexed repository evidence paths; large artifacts must remain retrievable. Report blockers and unexecuted gates explicitly. The currently authorized Freebuff revision remains the immediate task, and Codex's next assignment awaits usage and Director relay. No canonical merges, reference recuts, save migrations, production changes or milestone acceptance are authorized here.

## 14. Definition of success

The first sign of success is not the number of implemented systems. It is a player seeing a world, becoming curious about a living thing or a place, understanding an event, deciding what to do, and later returning to discover an honest consequence. The long-term vision extends that experience across many worlds and histories, but it must retain the same coherence at every scale.

## Appendix A — Original source document manifest

The local originals were opened for this synthesis. The following hashes identify their exact bytes. Publication status is separately tracked in the audit register; inclusion here does not certify the remote copy or authorize publication/implementation.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `EMERGENT-COSMOS-001.md` | 21,337 | `673cb1199cec429e7e77b9027c8024c0c983523b1066fb8f26f96caf685a6474` |
| `LIFE-001.md` | 31,190 | `a2cfb2cbb44cec25da39570ab908fe1a623e63598a0411c931203ca95f3e827d` |
| `CIV-001.md` | 32,789 | `4172c7cf6d859a37b3bfd3eb446962f3bb893251229b5db971f7e41f661d3ad2` |
| `PLAYER-001.md` | 32,760 | `afd27ccf0397f21a248d91ac0a8b8cacca50258f6222521e6c6380e6d6ce36a1` |
| `COSMOS-001.md` | 32,471 | `3dca767635c76936e271592fb7d5568055d32ff3e550d90c06dfa0e9514a6495` |
| `MYSTERY-001.md` | 35,303 | `0cbf0f3c1e22a225dfbd41df9bb3306aea3dff52017a61c6a3b8bb01b2a29f6a` |
| `COSMOS-002.md` | 21,495 | `ce7c35925ac67c65eb6125aa3692f33af8d9dcad813e5ed930ecfa173ca6da14` |
| `MORPH-001.md` | 38,369 | `12efdd7fff18d9a65c9261df05f4ecdb5111f87cefee6216da9a6ae90ff8a0fe` |

**Synthesis limitation:** this revision is based on the eight original design files and previously inspected canonical/experimental source and audit evidence, not a new full source audit or runtime test. The integrated gate ordering, first-release scope and recommended defaults are new auditor proposals; they are not approved decisions. No repository write, simulation execution or production modification was performed. Preserve this file alongside the original proposals; append explicit amendments when the Director approves or changes design choices.
