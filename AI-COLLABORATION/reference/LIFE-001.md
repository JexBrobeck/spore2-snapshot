# LIFE-001 — The Living Individual

**Status:** independent design proposal for Director review; no implementation authorization.  
**Baseline:** `JexBrobeck/spore2-snapshot`, canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.  
**Proposed repository path:** `AI-COLLABORATION/reference/LIFE-001.md`.  
**Related:** EMERGENT-COSMOS-001; M6 world streaming; existing observation invariants, death archive and fixed-step scheduler.  
**Scope:** design only; no changes to production, save schemas, reference hashes or existing experimental branches.

## 1. The experience we want

A player lands beside a river and finds an animal feeding its offspring. They observe its habits, bookmark it, return after a seasonal change and discover that the family has moved upstream. Years later, an offspring survives a drought that killed many of its kind. The player follows a descendant into another habitat. The family becomes a window into evolution, not a magical lineage guaranteed to produce intelligence.

On a settled world the same interface follows a craftsperson, their household, friends and rivals. Their children may migrate, inherit a craft, abandon a tradition or participate in a discovery. Their lives make large historical events comprehensible at a personal scale. A distant civilization does not need to contain millions of continuously simulated named agents for the player to encounter meaningful lives there.

The primary reward is understanding and attachment, not accumulating levels. Birth, learning, exploration, death and uncertainty all matter. Ordinary lives are valuable even if they never become famous. A family can end; a species can disappear; an archive can be incomplete. The game must never protect a favourite individual from an ecological outcome merely because the player is watching.

## 2. Source inventory and limits

These observations come from source inspection, not execution of the game. The baseline is pinned above; later experimental branches are not assumed integrated.

| Existing source | What it provides | What LIFE-001 must address |
|---|---|---|
| `closeup.js`, `Patch` constructor (149 onward), life loop (1100 onward) | Tile/date-seeded patch, local agents, food, sensing, neural behavior, age, births, deaths; local offspring and candidate brains | Patch-local IDs and time are not a global individual history; births currently use a single parent; candidate adoption is intervention, not automatic observation-driven evolution |
| `folk.js`, `person` | Deterministically generated ordinary townsfolk from household lines, town/year/crowd position | Year-dependent samples are not durable identities |
| `lives.js`, `follow`, `followChild`, `year`, `family` | Saved followed lives, private year streams, spouse and child records, occupations, remembered speech, death; four simultaneous living lives | Explicitly reconstructed prior histories; simplified single-descendant display, not a full pedigree; no stable shared spouse entity; inherited child brain currently supplied from followed parent |
| `persons.js` | Named historical figures, varied evolved brains, memories, goals, relationships and bounded causal influence on institutions | Distinguish influential agents from observational lives; unify references, not necessarily update algorithms |
| `mind.js` | Interprets neural weights as temperament | Show behavioral measurements without treating them as objective consciousness or moral character |
| `memory.js` | People's collective experiences and their effects | Keep personal memory, shared culture and historical evidence separate |
| `sim.js`, `growCulture`, `_splitOff` | Independent lineage learning; cultural splits clone lineage records and assign new IDs | Biological ancestry and cultural affiliation cannot be the same identity |
| `loop.js`, `stepAll`, `tick` | Fixed planet steps; claimed worlds and unwatched roamers progress; visible close-up pauses planetary time and uses local elapsed time | Establish a single causal chronology for any future authoritative individual; never conflate patch seconds with world years |
| `saves.js` | Version 2 tagged tree, shared-object references, typed arrays, validation, Patch/Roamer restoration | Any persistent new store requires explicit schema/limits/migration review |

Important existing behaviors: `lives.js` preserves birth while capping event logs at 60, keeps 12 speech records, reconstructs up to 120 prior years, caps catch-up at 150 years, suspends ordinary followed-life updates in deep time and shows at most 30 generations along one followed branch. Its age, marriage and fertility rules are human-like constants. These are useful prototype conventions, not general alien biological laws. The `closeup.js` patch can portray named people using the same local agent machinery used for animals; this does not prove that a patch death is the death of the durable person. Verify that distinction before any migration. Existing source comments can lag behavior; the current candidate-brain path explicitly leaves adoption to player intervention.

## 3. Design invariants

1. Observation must not change authoritative climate, populations, genetics, politics or future random draws. Pinning may store a separate observational record but cannot alter survival odds, opportunities or population accounting.
2. A durable individual has one identity, one owner, one lifecycle and at most one active authoritative representation. Rendering is a projection, never a second life.
3. A generated visual representative is not automatically an authoritative organism. A historical reconstruction is not a recorded event.
4. No global individual simulation of all microbes, plants, fungi, animals or people. Use bounded detail and a measured population contract.
5. Death is final in the authoritative timeline. A save fork may create an alternative timeline; it must not be presented as the same history.
6. Biological ancestry, learned behavior, culture, political citizenship and social kinship are distinct relations. No mandatory humanoid anatomy, two-parent reproduction or human lifespan.
7. Simulation advances at committed model boundaries, not render frequency or camera proximity. Every causal write has one authorized owner.
8. Failures and missing information must be visible. Never invent an exact biography, ancestor, cause of death or location to cover an expired record.

## 4. Two modes of individuality — choose explicitly

The existing game provides a strong observer-only feature. Do not turn it into a causal agent system simply by adding more fields.

| Mode | Meaning | What it can do |
|---|---|---|
| Representative | Disposable deterministic view of an aggregate | Show species and habitat; no asserted persistent birth or death |
| Observational life | Saved narrative sample conditioned on actual population and history | Follow, bookmark, remember interactions, show labelled reconstructed events; no feedback into ecology |
| Authoritative individual | Entity allocated by a separately authorized causal simulation | Consume resources, reproduce, die, move and participate in bounded population transitions |
| Historical person | Existing socially influential agent with durable identity | Affect institutions within existing bounded influence; may eventually use shared individual IDs |

The first delivery should improve observational lives. A later authoritative cohort experiment may be considered only after conservation, scheduling and observation-independence tests. Promotion from representative to observational life is not proof that it existed before; adoption of a causal individual from a cohort requires a model-owned allocation independent of the act of viewing. No click-to-create hidden extra population. Existing `persons.js` remains causal under its own contract until migration is approved.

## 5. Identity and lifecycle

Proposed composite identity: `(universeId, systemId, planetId, timelineId, entityKind, localId)`. Use a durable sequence or collision-checked deterministic allocation, not a name, render slot, current tile or floating-point coordinate. A fork preserves shared ancestral references while new events acquire fork identity. Entity identity must not depend on the current origin-rebased rendering coordinate. Use distinct namespaces for observational and causal records.

A record minimally contains ID, lineage reference, birth time or range, evidence provenance, lifecycle state, location or location uncertainty, life-stage descriptor, and last committed update. Optional bounded components include genotype, phenotype snapshot/version, neural state, health, energy, social edges, learned skills, memories and historical roles. References are IDs, not unrestricted object graphs. A biological lineage can change name or split; an individual can change cultural affiliation without becoming a new organism.

Lifecycle: allocated → juvenile/developing → mature → senescent (if applicable) → dead. Dormancy, metamorphosis, hibernation, spore stages and colony fission are species-dependent. Residency is a separate state: aggregate-only, materialized, dormant record, archived. Eviction is not death. Missing information is not death. A record may be lost under retention limits without proving its subject died.

Read-only query returns `alive-recorded`, `dead-recorded`, `observational-current`, `unlocated`, `archive-lost`, `unrecorded`, or `unknown` with reason and last evidence. Avoid collisions with existing lineage fate vocabulary: individual fate is a separate query. Never infer a named individual's death merely from a representative disappearing; extinction of its lineage may constrain fate but chronology and evidence must be explicit.

## 6. Multiscale population architecture

The planetary grid is coarse and its recorded abundance is not a calibrated human-scale density. M6 is investigating that problem; LIFE must not solve it by multiplying authoritative organisms. A sparse hierarchical world is necessary.

- **Planetary layer:** existing abundance/cover, food, climate, species, settlement and historical state. This remains authoritative until a model migration is approved.
- **Cohort layer (future):** groups by species, habitat, life stage and optional genetic summary; counts or explicitly declared abundance units; no fictitious unique IDs for unmaterialized members.
- **Individual layer:** bounded active agents and persistent important records, allocated from cohorts only in a causal experiment. Unmaterialized members remain represented by cohorts.
- **Presentation layer:** scalable geometry, animation and aggregate visual stands. A geometry instance can reference a causal ID, observational ID, or a representative token; these types cannot be interchanged.

For a future integer-count cohort, define `total = aggregateOnly + explicitlyAllocatedLive` at a committed boundary. Birth, death and migration operate on both sides through one transaction ledger. Do not add this equation to today's fractional cover fields as if cover were individual counts. First identify units, conversion rules and rounding residuals. Where the simulation exposes an index rather than a count, keep representation weights explicitly separate.

Example experimental cohort of 1,000 members: 980 aggregate-only and 20 allocated agents. Materializing a mesh for 12 of those agents changes no counts. Transferring one allocated agent into a neighbouring cohort subtracts one from the source total and adds one to the destination; the same ID travels. Death reduces the source total by one exactly once. Returning an agent to aggregate-only is permitted only if its persistence contract allows it; a retained named record is still accounted for, not silently replicated. All this is a proposed experiment, not current implementation.

Avoid an active simulation region that follows the player and therefore changes which births occur. Causal detail allocation should be determined by model-owned bounded criteria, independent of viewing. Alternative approaches: deterministic representative sampling from a fixed cohort trajectory, or a fixed sparse causal roster assigned by model needs. Compare against a no-view control, not just two runs looking at the same place.

## 7. Genetics, development and reproduction

Begin with existing lineage traits and neural network variation. Do not introduce a massive genome before inheritance is testable. Use versioned trait descriptors with inherited values, environmental expression, developmental stage and provenance. Genotype is inherited information; phenotype is expressed anatomy/physiology. Somatic learning and injuries do not automatically become inherited genetic changes.

Reproductive modes should be capability-driven: asexual division/budding, sexual reproduction with compatible contributors, spores/seeds, colony reproduction. A parent edge has a role (genetic contributor, gestational/hosting, caregiver, colony progenitor, unknown). Recombination only where the reproduction strategy supports it. Asexual descendants may retain one parent; social parents need not be genetic parents. Allow mating compatibility, season, resource costs, maturation and offspring survival to differ by species. Never force human marriage/fertility assumptions onto animals or alien organisms.

Separate mutation streams from learning streams. A proposed child genome draws from a deterministic reproduction event ID, not camera frame order. Mutation bounds and trait compatibility must be checked. Neural network topology/version changes require an explicit migration, and learned weights should not be copied as genetic inheritance without a documented model. The existing brain candidate process remains separate until audited.

Plant and fungus individuality needs special treatment: distinguish genet (genetic organism), ramet (clonal module), fungal mycelium and fruiting body. A mushroom mesh does not imply a separate fungal individual. Forest and fungal representative geometry must not produce spurious family records. Start animal-focused, add modular organisms only when ownership semantics are settled.

## 8. Needs, cognition and behavior

Keep the evolved neural policy as a foundation. Introduce a limited sensor/decision contract rather than a replacement general intelligence engine. Signals might include hunger, threat, fatigue, temperature, social cues, offspring proximity and remembered food. Actions include movement, feeding, resting, avoidance, signaling, caregiving, mating attempts and exploration, constrained by body capabilities.

Separate instantaneous action selection from long-term learning. Track innate tendencies, bounded acquired associations and socially transmitted knowledge as separate components. Reward signals must correspond to actual outcomes; an observed successful action does not justify a universal genetic change. A history of threat may change behavior without inventing a clinical diagnosis. Display temperament as a tendency inferred from observed behavior and network response, with confidence or observation count.

Behavior scheduling uses model ticks. Local high-frequency motion can be interpolated without changing authoritative decisions. Use spatial neighbourhood indexing, capped sensing and explicit work budgets. If budget is exhausted, defer only at deterministic scheduler boundaries or use a documented model approximation; do not skip causal work based on wall-clock load.

## 9. Relationships, kinship and culture

A sparse directed relationship graph stores type, strength, evidence, last interaction and decay policy. Initial types: genetic ancestry, caregiver/dependent, pair bond (where applicable), familiarity, cooperation, rivalry and learned trust. Social edges are not all symmetric; pedigree edges are reciprocal in query but stored once. A clan, household or polity is not a biological family by default.

Genetic ancestry is a DAG with chronological validation, not a single followed-child chain. The player can browse parents, siblings, offspring and selected descendants. Unknown parent links stay unknown. Do not manufacture both parents from the followed person's spouse name. Existing followed children without complete identity get observational links with provenance. Historical-person integration must detect duplicate roles/records without merging unrelated people who happen to share a name.

Cultural learning has a distinct lineage: who demonstrated a skill, who adopted it, and whether the teaching event is recorded or inferred. A craft can spread across unrelated species. A tradition can survive a family extinction; a genetic lineage can survive while abandoning its traditions. EMERGENT-COSMOS-001's distinction among species, people and polity must be respected.

## 10. Memory and communication

Use a bounded event memory for each followed life, with semantic summaries and explicit timestamps. Separate actual events (ledger reference), personal observation, interpreted beliefs and reconstructed narrative. Forgetting should reflect both age and salience; forgetting a detail does not erase the underlying archive. Preserve birth, death and parent edges separately from expendable conversation details.

The player can ask what happened, what the individual knows and why it behaved a certain way. Responses draw on that individual's limited knowledge, not the universe's hidden truth. Existing deterministic speech templates are sufficient for the initial milestone; no paid external language model is required. Any optional future language generation must be grounded in verified state, cannot invent causal events and must never act as the authoritative model.

Communication modality depends on anatomy and cognition. Animals may signal alarms or affiliation without language. Intelligent species can develop nonhuman signaling systems. Understanding a signal is not automatically speaking the same language. Preserve existing language and speech contracts until a later design review.

## 11. Time, absence and death

Current CloseUp local time and planetary years are distinct. The first milestone must label local illustrative time versus canonical world time rather than quietly reconciling them by multiplication. For future causal agents, choose a model-owned schedule with explicit tick conversion and saved continuation. A paused planetary clock cannot accumulate hidden authoritative births in a viewer-only patch.

At ordinary history pace, update tracked lives using bounded deterministic event processing. During long jumps use a declared cohort transition or event-based lifespan calculation; do not keep a named living subject unchanged for millions of years. For observational lives whose interval cannot be reconstructed, show a last-known date and uncertainty rather than inventing exact death. A future causal model must define aggregate transitions for skipped intervals and preserve birth/death accounting. Chunking of the same authorized time schedule should be equivalent; intentionally different model paces may require approximation contracts and should not be asserted equivalent without tests.

Death records contain ID, last location, time or range, cause evidence and surviving relationships. Exact cause only when an authoritative event exists. Keep extinct species ancestry distinct from individual genealogies. A descendant thousands of generations later is usually a lineage-level ancestry claim, not an exact named pedigree: the UI must disclose the difference. No promise that every observed animal has a traceable descendant millions of years later.

## 12. Persistence, retention and storage

Prototype data outside production saves first. Estimate and measure real memory, not just typed-array arithmetic. Proposed experimental budgets (not approved thresholds): 32 followed observational lives per planet, 128 active causal agents per trial region, 64 recent events per life, 32 retained ordinary social edges per active life, 512 archived individual summaries per experimental world. Vary these in benchmarks rather than canonize them. Preserve parent references via tombstones or explicit lost-edge markers. Protect bookmarked lives only from record eviction, never from death.

A budget policy should distinguish active records, archived summaries, compact ancestry edges, reconstructable representatives and ephemeral meshes. If the budget is exhausted, refuse new bookmarks or ask the user which archival detail to release; no silent overwrite of protected identity. Bound graph traversals, validate counts and ID ranges, reject cycles, duplicate living owners, malformed timestamps and references that lack a declared missing-record state. Keep history append operations atomic with model state transitions.

Any eventual save migration requires Director authorization. Preserve existing followed-life records and their keys; map them into observational identities without converting fictional prior biographies into actual past events. Preserve `persons.js` causal records and patch references without assuming all IDs share a namespace. Old saves lacking complete pedigree data retain unknown edges. Version RNG algorithms and time units. Test load midway through yearly work, save/load continuation, corrupted archives, capacity overflow, stale renderer references and rollback on invalid import. No reference-hash recut merely to hide unintended model changes.

## 13. Player interface and gameplay loops

Offer a small Observe/Follow action on an organism card. The card explains whether the entity is a representative, observational life or causal individual. A representative can be inspected without implying permanent identity. The player can follow eligible lives, rename a bookmark without changing the creature's cultural name, and revisit the last recorded habitat. A location marker can be approximate or stale.

A living journal shows age/stage, lineage, present activity, needs, recognizable traits, relationships, recent recorded experiences, and the evidence level for each item. Family view supports branching ancestry, with uncertain edges visibly distinct. Timeline shows important milestones alongside the world's larger events. A death card explains cause only when known, offers surviving relatives and habitat history, and allows the player to retain the memorial.

Three interconnected loops: (1) discover and observe an unfamiliar organism, (2) return across seasons and generations to see what changed, (3) connect a life to ecological and civilizational events. Optional goals reward learning and documented discoveries, not forcing a creature into a predetermined evolutionary path. Interventions remain explicit and separate from observation, with consequences and ledger entries; no automatic reward or stat advantage merely for pinning an individual.

Mobile design: one compact card at a time, collapsible family and event sections, no continuous heavyweight graph overlay. Use stable semantic text, accessible controls, and distinguish unknown from zero. Do not rely on color alone for evidence status. A bookmark remains accessible after leaving CloseUp or switching planets.

## 14. Implementation roadmap (proposal only)

### LIFE-0 — Identity and provenance audit

Inventory all individual IDs, patch ownership, roamer persistence, named historical people, followed lives, death paths, clocks, and save references. Establish how patch deaths interact with durable lives. Record exact units for abundance/cover. Produce a compatibility map and reference fixtures. Exit: no implementation assumptions left undocumented; no production change.

### LIFE-1 — Observational life continuity

Extend existing follow feature experimentally: typed evidence provenance, explicit local/world time labels, stable bookmark identity, branching observational family references and bounded archive policy. Prototype read-only adapters over legacy records first. Add tests for re-entry, death, sibling/child navigation and known/unknown states. Exit: observation leaves canonical fingerprint and random streams unchanged; legacy lives remain readable.

### LIFE-2 — Biological life profiles

Define species-specific development, reproduction and lifespan descriptors using existing traits. Prototype inheritance and memory separation in an engine-agnostic module. Include asexual and multi-contributor cases, metamorphosis/dormancy where useful. Exit: deterministic inheritance, valid chronology, no impossible body combinations, no effects on canonical model.

### LIFE-3 — Bounded causal cohort experiment

Only after population units and ownership contracts are approved. Prototype model-owned allocation, migration, resource and demographic accounting, deterministic scheduling, and evictions. Compare to aggregate baseline with documented statistical envelopes. Exit: exact integer conservation where applicable, no camera-dependent outcomes, no duplicate owner, bounded work and state.

### LIFE-4 — Continuous world connection

After M6 scale/streaming is accepted, bind model IDs to local representations, handle seamless handoff and resource disposal, verify world position and time continuity. Separate population, simulation residency and renderer residency budgets. Exit: walk away, rebase origin, return, save/load and inspect the same eligible individual without duplication or frozen aging.

### LIFE-5 — Society and genealogy

Bridge historical persons, households and individual profiles while keeping influence bounds. Add social/cultural links and multiple species compatibility. Exit: household moves, splits, migration, political changes and cross-cultural teaching preserve identities and causal event references.

### LIFE-6 — Extended playtesting

Independent player tests of discovery, attachment, usability, grief/memorial and long-term return. Test whether the system is enjoyable without a tutorial explaining its internals. Measure native performance and mobile usability. Exit: Director accepts gameplay and auditor accepts technical evidence independently.

## 15. Verification and evidence matrix

| ID | Scenario | Required evidence |
|---|---|---|
| L-T01 | Observe vs never observe, same seed and commands | Canonical fingerprints, RNG state and event outcomes identical; only observational store differs |
| L-T02 | Open/close patch, walk away, rebase, return | Stable eligible IDs, no duplicate owner, no resurrection, no extra population |
| L-T03 | Birth, transfer, death under capacity pressure | Independent accounting reducer checks every transaction and counts lost/retained records |
| L-T04 | Asexual, sexual, unknown-parent and caregiver cases | Valid typed edges, chronological DAG, no invented second parent |
| L-T05 | Same reproduction event with different render schedules | Identical inherited values and random-stream consumption |
| L-T06 | Learned trait vs inherited trait | Learning never changes genotype without an explicit modeled mechanism |
| L-T07 | Deep-time jump and slow stepping | Defined end states and known/unknown dates; no immortal paused record masquerading as alive |
| L-T08 | Save mid-step, reload and continue | Deterministic continuation, identity stability, rejected malformed imports leave running state unchanged |
| L-T09 | Archive overflow and protected bookmarks | Bounded memory, explicit loss state, ancestry references not silently redirected |
| L-T10 | Lineage split, migration, polity change | Biological identity retained; cultural and political references change independently |
| L-T11 | Representative tree/fungus/animal selection | UI identifies provenance and does not fabricate authoritative offspring |
| L-T12 | Conversation and reconstructed biography | Grounded in permitted evidence; no invented canonical events or hidden universal facts |
| L-T13 | Repeated native traversals with max active roster | CPU time, memory, frame intervals, active and evicted records, disposal measured; no unsupported GPU claim |
| L-T14 | Desktop and mobile end-to-end playtest | Real interactions, normal HUD screenshots, failed paths and player feedback |

Before implementing any milestone, record the relevant baseline, unchanged regression suites, proposed tolerances and evidence directory. Keep independent reference checks, avoid tests that use the implementation itself as their oracle. Publish failed experiments, raw results, exact commit IDs, environment and reproduction commands. Native environment comparisons must not be represented as production improvements when hardware/configuration differs. No milestone self-acceptance or automatic integration.

## 16. Risks and Director decisions

| Risk | Response |
|---|---|
| Player observation becomes a hidden causal switch | Start with observational records; model-owned allocation only in later isolated trials |
| A full individual simulation overwhelms browser memory | Sparse cohorts, explicit caps, measured representation cost and archive loss states |
| Personal narrative implies a false history | Provenance tags, distinguish actual events from conditioned reconstruction |
| Visual abundance becomes biological population | Keep M6 representative density separate from LIFE demographic units |
| Human assumptions limit alien evolution | Species-specific lifespan, reproduction, developmental and social strategies |
| Deep-time destroys personal continuity | Explicit historical summaries and uncertainty, separate individual and lineage ancestry |
| New identities break legacy saves | Read-only migration mapping first; versioned validation and Director approval |
| Named individuals dominate all social outcomes | Preserve existing bounded influence and aggregate institutions |

Decisions for later Director review: whether to keep an observer-only mode forever alongside causal mode; what kinds of intervention are enjoyable; how much exact individual memory to preserve; which reproductive modes to prioritize; whether player-controlled embodiment is desired; how uncertainty should appear in the family interface. No design choice here implies permission to change current behavior.

## 17. Recommended first deliverable and governance

After current visual and performance work reaches a suitable boundary, authorize only LIFE-0 and a read-only LIFE-1 prototype. Do not immediately implement global causal agents, universal genetic models or a new save format. The early success should be a player who can understand and revisit one life, then follow a meaningful family history, with honest evidence and unchanged planetary outcomes.

This proposal is ready for publication unchanged on a documentation branch. Record authorship as independent auditor/design work. No code has been modified or tested for this specification. Source review did not exhaustively audit every call site, complete save validation or numerical calibration. Budget values and lifecycle designs are proposals, not measured capabilities. No external research was used; biology-inspired mechanisms here are design hypotheses and require later validation. M6 and PERF-003 continue independently.
