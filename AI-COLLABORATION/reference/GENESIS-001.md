# GENESIS-001 — Spore 2: Planet Lab | The Origin of Life

**Revision:** 1. **Status:** Independent design proposal; awaiting Director review. No implementation authorization. **Owner:** GPT, independent auditor/designer. **Repository:** `JexBrobeck/spore2-snapshot`. **Intended path:** `AI-COLLABORATION/reference/GENESIS-001.md`.

**Source baseline:** canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. The most recently reviewed M6 experimental revision is `ce1b38597114f6280967fc0f5d6796b0535cc2f3`; this is not a claim about the current head of Freebuff's ongoing work. This proposal does not interrupt Revision 8 or PERF-003, authorize Spike 3, alter acceptance thresholds, or request a merge.

**Companions:** MASTER-001, EVO-001, GEO-001, COSMOS-001, COSMOS-002, EMERGENCE-001, DISCOVERY-001, PLAYER-001, AGENCY-001, MORPH-001, LIFE-001, RELEASE-001, ROADMAP-001 and UX-001. Existing local companion documents were consulted, especially the origin and policy sections of EVO-001 and COSMOS-001 and the relevant ROADMAP-001 packages. Scientific inspiration is distinguished from source-derived behavior below.

## 1. Product promise

The first billion years of a world should be interesting even if no organism with eyes, limbs or intelligence ever appears. The player can create or visit a barren world, examine its atmosphere and oceans, follow changes in geology and environmental suitability, observe the appearance or arrival of primitive life, and investigate how biology changes the planet in return. A sterile world can have a history worth exploring. A microbial planet is not an incomplete animal planet. A marine-only biosphere is not an unsuccessful terrestrial biosphere.

The preferred fantasy is discovery and patient experimentation: notice a productive stretch of ocean, bookmark it, inspect the conditions, compare another basin, and return after a deliberate passage of time. If a biological origin occurs, make the event meaningful and traceable. Do not present guaranteed progress through a series of achievement gates as the same thing as natural history.

Retain the existing quick-start experience as a valid way to play. The new origin model is an optional long-horizon proposal, not a requirement for the first playable release. The player should not be compelled to wait billions of simulated years, perform a compulsory cell tutorial, or purchase the ability to inspect a world. Creation, observation and explicit intervention remain distinct relationships with the same world (AGENCY-001).

## 2. Source inventory and scientific boundaries

The following findings refer to the named canonical source, not to proposed future behavior.

| Source | Existing mechanism | Boundary / investigation |
| --- | --- | --- |
| `sim.js:1257–1267` | `generate` invokes founder construction; default succession then clears plant, fungal and animal lists, disables their immediate seeding flags and initializes `succ` at stage zero. | This is a designed initial ecology, not formation of life from chemistry. Inspect the side effects of discarded founder construction, including ID allocation and RNG, before any policy change. |
| `sim.js:2100–2140` | Land productivity uses lineage cover and traits. Ocean plankton is computed from `life`, temperature, nutrient/upwelling/tide terms and CO2 response; `plank` is a 0–1 field. | The field is not a census, inherited population, microbial genome or complete aquatic food web. Positive productivity can be generated from a life-enabled flag. It is not evidence of spontaneous origin. |
| `sim.js:2436–2478` | Eight succession stages introduce founders in a designed sequence, with time/condition checks. The water-mould step emits a note without introducing a fungal record. | The stage number and narrative do not establish a new authoritative lineage or successful colonization. `_introduce` constructs founders, potentially seeds suitable cells, and advances the stage through its caller; distinguish introduction attempt from establishment. |
| `sim.js:3894–3917` | If no animal lineages remain, an animal origin attempt can depend on ocean productivity, oxygen partial-pressure proxy, mutation rate and deep-time setting. | This is an approximate, separate pathway. Do not assume it is the only origin path; audit its interaction with succession and a sterile policy. |
| `sim.js:4249 onward, 4389 onward` | Fungi and plants can arise through empty-list founder pathways and evolve by daughter proposals. | Inspect all guards and reset paths. Empty lists alone do not distinguish sterility, unrecorded history, extinction and temporary absence. |
| `sim.js:4871–4905` | `seedAll` establishes ready-made founders; `wipePlants` disables life and runs growth updates; `primordial` clears selected lists and enables single-cell ocean productivity. | These are existing interventions/reset-style operations, not a single coherent natural-origin state machine. Inventory all affected dependent records before promising sterilization or historical continuity. |
| `sim.js:5105–5119` | Deep-time carbon update approximates atmospheric CO2 change and oxygen source/sink from productivity, volcanism and time. | Existing clamps, units and scheduling are game approximations. Oxygen is not resolved as a complete geochemical inventory or direct proof of life. |
| `cells.js:1–75` | Local cell sandbox with feeding, division, organelle design and colony-to-founder concept. | A cell is already alive. This is a stylized cell-evolution experience, not a chemical origin model. Inspect the actual entry/exit and commit APIs before changes. |

There is a source-level inconsistency worth investigating rather than silently fixing: staged succession checks oxygen percentage for sea grazers, whereas the empty-animal pathway checks an oxygen/pressure proxy. Founder viability and establishment checks may further constrain actual results. A future audit must identify the intended model contract, not change either threshold merely because it looks inconsistent. Succession advances its state after introduction without an explicit success result from `_introduce`; whether this produces misleading historical claims must be tested. Likewise, a water-mould narrative is not a directly simulated marine fungal population.

Scientific context: NASA Astrobiology describes research into the origin, evolution and distribution of life and notes the lack of confirmed extraterrestrial life. Its educational material discusses unresolved origin hypotheses and the need to interpret potential biosignatures cautiously. Therefore, no empirically established universal abiogenesis probability is assumed here. The proposed mechanics are scientifically inspired abstractions, not a prediction of actual extraterrestrial biology. Alternative metabolic pathways, compartments and heredity are useful concepts; their specific in-game numerical rules would be design choices. No chemical synthesis instructions or claims of experimental realism are needed.

## 3. Different starting experiences, one explicit policy contract

The first decision is whether the world starts with life or must acquire it. Keep this separate from Normal/Unlimited economy, observation permissions, time speed, and any optional hidden-law manifest. Suggested choices, all subject to Director approval:

| Start recipe | Initial state | Purpose |
| --- | --- | --- |
| Familiar living world | Existing approved start/succession semantics | Quick access to current game; backward compatibility. |
| Primordial biosphere | Explicitly introduced simple living populations; provenance identifies the recipe | Early evolution without waiting for origin. Existing `primordial` is a source reference, not proof of the new contract. |
| Natural-origin world | Sterile initially; approved experimental origin policy can create a root under declared conditions | Geological observation and contingent origins. |
| Geological study | Sterile initially, natural origin disabled | Nonliving planetary history and negative-control experiments. |
| Established ecosystem fixture | Authored initial conditions and identified seeded lineages | Tutorial, design comparison, reproducible playtest; no claim of independent origin. |

Start recipes are creation-time choices, not toggles that secretly rewrite prior history. Existing saves retain their old policy unless an explicit separately approved migration or fork says otherwise. A natural-origin world should remain legitimately sterile if conditions never support the model's origin process or if contingent attempts fail. Player introduction is available only when explicitly authorized by the chosen mode and recorded as an intervention. A laboratory experiment is an isolated fork, not an invisible adjustment to the original planet.

Avoid an omniscient percentage meter labeled 'life will appear in 83 million years'. In an observer interface show measured conditions, the model's applicable constraints and uncertainty. In a developer diagnostic, expose the actual policy and random-draw accounting. In a discovery-limited mode, distinguish surveyed evidence from hidden truth; the knowledge policy cannot influence biological events.

## 4. Authority, provenance and identity

Use the shared universe/body/timeline/entity identity model from MASTER, COSMOS and LIFE. A small origin event record should refer to the actual authoritative newly allocated root or cohort. An illustrative record contains: event ID, body and timeline IDs, policy version, model epoch and step interval, habitat/cell ID, source kind, resulting root ID, committed status, measured eligibility factors, and explicit intervention or transfer references where appropriate. This is a proposed data contract, not an approved save schema.

Distinguish origin categories: natural model origin; recipe founder; player-designed or seeded origin; explicit transfer from another biosphere; colony promotion from the cell sandbox; descendant lineage; uncertain legacy origin. A transfer retains biological ancestry across worlds and has a distinct establishment event. Independent origins do not inherit a shared ancestor merely because they use the same renderer template. Legacy ancestry is unknown where unavailable. Avoid calling every newly introduced founder an independent origin of life.

Separate event types: attempt, viability rejection, initial establishment, subsequent growth, spread, loss and successful diversification. A narrative notice is not itself a commit. A rendered microorganism is not an authoritative cell. An unsuccessful proposal must not generate a fictitious origin record or a durable lineage reference. Extinction and storage eviction are separate. Historical evidence should survive within an approved bounded policy; preserve gaps honestly using existing fate/archive principles. Do not change the archive implementation as part of this design.

The model owns origin, reproduction and loss. The player journal owns observations and notes. Presentation owns visual texture, motion and representative geometry. A cell mini-scene may model a bounded practice population, but that population is not automatically the entire ocean. Watching or zooming into a site must never change its probability of acquiring life. Explicit introduction, transfer, or promotion transactions are causal and must be separately authorized and logged.

## 5. Proposed bounded origin model

Begin with a narrow research question: can one deterministic, abstract origin mechanism produce plausible varied histories without increasing model cost beyond an approved envelope or compromising exact save/resume? Do not attempt molecular dynamics, every reaction in an ocean, a full tree of real organisms, or unknown alien biochemistry in the first experiment.

### 5.1 Environment eligibility

Reuse existing recorded temperature, water/land, climate stability and geological fields where their semantics are sufficient. Distinguish continuous exposure from one transient favorable sample. Additional fields (chemical gradients, dissolved substrates, salinity, acidity, radiation or habitat persistence) are future causal additions requiring their own units, ranges, provenance, calibration and resource budget. Do not fabricate these fields from visual colors and report them as chemistry. A missing variable is unknown; it is not automatically ideal.

Start with a declared limited Earth-like model policy. Candidate habitat suitability is a function of recorded environment, model assumptions and actual available resources. Habitat categories might include coastal water, open ocean and geothermal environments if their supporting fields exist. Multiple independent niches are optional later research, not a prerequisite for one tested origin pathway.

### 5.2 Contingent attempts

A hypothetical hazard formulation for an eligible habitat is `p = 1 - exp(-lambda * dt)`, where `lambda` has inverse-time units and represents a *game policy parameter*, not a measured natural rate. Define the integration interval and policy before drawing. Use numerically stable evaluation for small inputs; reject non-finite values and negative intervals or rates. For fixed conditions the no-event probability over consecutive intervals multiplies, which makes the desired time dependence explicit. This equality concerns a probability distribution, not a guarantee that naive draws at different step sizes yield identical seeded trajectories.

A production-worthy model must preserve an exact scheduling contract: choose a fixed authoritative epoch or persist an event threshold/integrated hazard so partitioning the same work does not change when events occur. Changing scientific integration granularity can change approximations; declare the policy and test the expected equivalence instead of promising all time paces are identical. Use bounded candidate aggregation and stable ordering. Do not scan arbitrary cells or draw once per rendered frame. Rates and regional normalization must not accidentally increase the global likelihood when map resolution changes. No numeric hazard or target success frequency is approved by this document.

For the smallest prototype, stop at one bounded origin root per world, with explicit failed establishment and sterile outcomes. Later research may admit multiple independent roots and competing microbial communities. If an origin fails, do not automatically grant the next evolutionary milestone. Keep no-origin trajectories and repeated failures as valuable test results.

### 5.3 Material and energetic constraints

A biological root needs a declared means to obtain usable energy and maintain itself; a model probability alone should not establish an indefinitely viable population. In the minimal model these may be abstract resource/cost terms with explicit units and limitations. They should never be presented as measured molecular energetics. Existing plankton productivity is a useful reference but cannot be assigned new conserved biomass units without validation. Record any seeding mass supplied by a player, fixture or transfer according to the chosen model policy. Test no-input and exhausted-resource cases.

## 6. Microbial ecology and the transition to complex life

Propose a bounded cohort or ecological guild before introducing individually tracked microbial cells at planetary scale. A guild record could distinguish broad energy acquisition, temperature tolerance, substrate demand, environmental byproducts and inherited adaptation. Its count/biomass/coverage convention must be defined, not inferred from the current 0–1 plankton field. A renderer may produce swarms, films and mats without allocating a causal record for every dot.

Three optional research directions: light-powered productivity; chemical-energy-supported populations in suitable recorded habitats; organisms that consume other organisms or their products. These are functional model categories, not an assertion that every alien world develops familiar microbial groups. Introduce competition and environmental feedback only after independent conservation and numerical-stability checks. A microbial ecosystem may persist indefinitely without oxygenating the atmosphere or acquiring multicellularity.

Multicellularity is a possible transition when inherited cooperation, retention of daughter cells, coordinated resource use or other approved capabilities confer advantages. Begin with a bounded transition candidate, not a topology engine. A descendant colony must preserve origin provenance, have an actual viability/admission check, and transfer or allocate resources from the existing population according to a defined contract. Distinguish a successful colony from a stable multicellular lineage and from its later ecological diversification. MORPH-001 governs eventual anatomical representations; EVO-001 governs inherited variation and selection. Do not treat movement, eyes, organs or intelligence as mandatory unlocks.

The current cell sandbox already gives players a way to explore organelle design. Improve explanation and provenance before adding new causal coupling. Three possible relationships: a read-only representative sample; an isolated non-causal experiment; an explicit paid/authorized colony introduction to the parent world. These must have visible labels, different commit behavior, and deterministic save/restore semantics. A cell sandbox loss is not planetary extinction. Its local clock must not silently accelerate the planetary timeline.

## 7. Planet–biosphere feedback and ecological milestones

Use the existing carbon/oxygen machinery as the starting audit target. The intended long-term player experience is to witness biology changing its environment, then see those environmental changes alter biological opportunities. An oxygen rise might favor one cohort and harm another under an approved model. It is not a guaranteed reward or a universal index of habitability. Retain environmental forcing, nonbiological contributions and depletion pathways where modeled. Do not turn a positive oxygen reading into proof of life in a discovery-limited interface.

A milestone is a recorded outcome, not a script that orders events. Examples: first committed origin; first sustained population; first spread to a neighboring habitat; first material atmospheric change attributable to biology under the model; first viable colony; first independently evolved complex lineage; loss of an entire biosphere. Define sustained establishment with an approved measurable window and resource criterion before writing tests; no threshold is set here.

Avoid a hidden universal progression tree from algae to land plants to fungi to grazers to hunters. Existing curated succession remains useful as a separate policy. Natural-history experiments must explicitly audit all founder paths so that older automatic introduction logic does not override the intended origin policy. Changes to succession, mutation bias, caps and climate feedback are independent experimental factors; do not change them all at once and attribute differences to the origin rule.

## 8. Geological observation and the discovery interface

The early-game screen should inherit UX-001's minimal atlas shell. Default view shows the world, location, pause/clock state and contextual observations. Geological layers include only recorded or explicitly derived quantities. Use the existing planet panel and Why? experience rather than introducing a parallel omniscient inspector.

An early-world card might read (fictional example): 'Northern shallows — no living population recorded in the surveyed region; water present; temperature within the model's declared range; nutrient proxy moderate; origin history incomplete.' Offer Locate, Compare, Bookmark and Why? when supported. A sterile world with a complete authoritative inventory may be described as sterile in omniscient mode; absence of survey evidence alone is not proof of sterility. A bookmark never promotes an organism into existence.

An origin-history timeline can distinguish environmental milestones, observed traces, committed origins, introductions and extinction events. The player can revisit an earlier checkpoint only through approved checkpoint/fork semantics; historical graphs do not provide a playable past unless that state actually exists. No generated fossil, chemical signature or ancient organism should be shown as an actual recorded fact without a model-owned evidence record. Reconstructions are labeled. A false lead can be interesting if grounded in actual modeled geological evidence, rather than a scripted mystery presented as science.

Example five-minute session: inspect a barren ocean basin, compare its temperature and nutrient proxy with a second site, create a note asking why conditions differ, advance an approved interval and examine the change. This session is worthwhile even if no origin occurs. Example longer session: observe an explicitly seeded primordial world, study its evolving ecosystem, compare oxygen history, bookmark a colony and revisit it after diversification or loss. There is no required research currency or achievement grind.

## 9. Visual and audio treatment

ART-001's Living Atlas direction governs the scene. Barren worlds should have legible relief, atmosphere, ice, rock, tides and surface water where supported. Do not add fictional volcanic events merely because a planet looks dramatic. Render geological processes from recorded state or label fine-scale details as generated representation. Primitive ecosystems can use bounded surface films, subtle colors, shallow-water patches, and a magnified sample view tied to actual recorded ecological fields. Avoid equating visually saturated water with dense microbial abundance unless that mapping has been defined and calibrated.

The microscopic view should use distinct scale indicators and a clear return path. Do not make the surface terrain stream responsible for simulating biochemical reactions. Keep the main planet experience useful on lower graphics settings and on 2D fallback. Audio remains optional under AUDIO-001: wind, water and geological ambience only where context supports them; no claim of audible microscopic activity in ordinary observation. Any illustrative sonification is identified as such. Reduced motion and accessible labels are part of the eventual interface gate, not new immediate implementation tasks.

## 10. Time, persistence and independent worlds

Inventory `year`, `geoYears`, fixed model steps, succession counters, planet/system chronology, local cell-stage time and presentation/wall time before introducing origins. The current deep-time machinery is not a guarantee that every physical process integrates at its true temporal resolution. Preserve exact legacy replay. A new policy must state its units, event timing, substep/catch-up contract and checkpoint boundaries. A pause or hidden tab cannot change committed outcomes because a machine is fast or slow. If a new origin event is due within a long step, define whether the model subdivides or commits at a declared boundary; do not fake a precision the simulation never computed.

COSMOS-002 owns the future persistent universe manifest. Origin history belongs to an independently evolving world, not to a discovered-camera cache. A world that has not been visited may remain uninstantiated under the current legacy model; do not call that independent natural history. A future exact two-world reference must compare visited-first, visited-second and no-visit schedules at the same committed epoch. A catalogue-only world with deferred history must disclose that status. Offline elapsed time is not automatically geological time.

No silent migration of existing snapshots. If authorized, preserve an original checkpoint, declare the legacy origin provenance and new policy version, and test round-trip and failed-import recovery. Old saves without origin records must not acquire invented natural ancestry. New records should be bounded, validated and independent of presentation state. A disabled origin policy, or diagnostic instrumentation switched off, must preserve the relevant reference behavior and agreed fingerprint contracts. Any proposed save change needs independent approval under BUILD-PROCESS-001.

## 11. Roadmap mapping and work packages

GENESIS-001 refines existing ROADMAP-001 packages rather than adding a competing phase. R3.01 owns the common emergence evidence campaign. R4.01 owns the evolutionary-policy comparison. R6.01 owns independent planetary origins and histories. Current release-oriented inspection and presentation work may use only existing records and existing authorized scope. No new causal work belongs on Freebuff's M6 assignment. The following sub-gates are planning references, not newly authorized roadmap rows.

| Gate | Objective | Evidence / stop condition |
| --- | --- | --- |
| GENESIS-0 | Read-only origin inventory | All founder, introduction, extinction, clock and cell-commit paths mapped; actual source and policy ambiguities recorded. |
| GENESIS-1 | Existing early-world experience | Read-only inspection of the current primordial and seeded policies, provenance and honest limitations; independent interface playtest. |
| GENESIS-2 | Common research harness | Matched frozen initial states, seed/campaign manifest, independent event extraction, no-origin and failure outcomes, no hidden instrumentation effects. Reuse R3.01. |
| GENESIS-3 | Isolated origin-policy prototype | One origin mechanism and bounded population convention; deterministic replay, viability/no-origin controls; no legacy change. R6.01 dependencies and separate authorization apply. |
| GENESIS-4 | Microbial ecosystem feedback | Resource accounting and stability verified; atmospheric response attributable through controlled paired experiments; legacy field units unchanged unless authorized. |
| GENESIS-5 | Colony and lineage transition | Exactly-once commit; no free population creation through inspection; explicit parent/root identity; failed transitions and restored saves. |
| GENESIS-6 | Independent worlds and discovery | Two-world chronology and visit-order tests, distinct origin and transfer provenance, honest undiscovered state, bounded resource costs. |
| GENESIS-7 | Product qualification | Accepted source, model/page/native gates as applicable, accessible interaction and independent early-world playtest; separate Director integration decision. |

Recommended near-term action, when authorized: GENESIS-0/1 and the common evidence harness only. Further implementation should wait until current performance and landscape obligations are resolved and the appropriate roadmap dependencies are accepted. Avoid locking ordinary players out of the established sandbox during this research.

## 12. Proposed verification scenarios

These are acceptance-design cases, not executed tests or ratified numeric thresholds. Each future run identifies source SHA, policy version, fixture, seed, time schedule, raw evidence and independent verdict. Use EMERGENCE-001's evidence ladder and matched comparisons.

| ID | Scenario | Required result |
| --- | --- | --- |
| GNS-01 | Legacy save / current start recipe | Existing agreed fingerprints and continuation semantics preserved; no invented ancestry. |
| GNS-02 | Sterile, origin-disabled control | No natural roots or hidden founder introduction across the declared interval. |
| GNS-03 | Ineligible environment | Zero eligible attempts under the proposed policy; explicit reasons. |
| GNS-04 | Eligible but no origin | No-origin trajectory preserved and reported, not retried until success. |
| GNS-05 | Controlled origin fixture | One actual committed root and corresponding authoritative viable establishment record. |
| GNS-06 | Failed viability | Attempt and rejection distinguished; no phantom successful origin. |
| GNS-07 | Founder-path audit | Succession and empty-list origin paths cannot bypass the chosen experimental policy. |
| GNS-08 | Seeded primordial world | Origin classified as recipe/player seeding, not abiogenesis. |
| GNS-09 | Observe versus ignore | Matched model state and origin history at the same committed time. |
| GNS-10 | Save before/after origin | No duplicate events, missed roots or divergent future RNG; exact contract tested. |
| GNS-11 | Substep/work-slice equivalence | Same authorized integration schedule produces the same committed state despite work slicing. |
| GNS-12 | Time integration comparison | Different declared scientific resolutions compared with stated tolerances or documented non-equivalence. |
| GNS-13 | Non-finite and invalid rates | Reject safely before committing state; preserve original save. |
| GNS-14 | Grid-resolution experiment | Correct declared rate normalization and resource convention; no spurious origin scaling. |
| GNS-15 | Microbial-only history | Valid long-lived population without compulsory complex transition. |
| GNS-16 | Colony sandbox exit/cancel | No model mutation in observation/practice; explicit introduction commits once if authorized. |
| GNS-17 | Atmospheric feedback | Controlled matched comparisons measure recorded source/sink terms and null results. |
| GNS-18 | Complete biosphere loss | Record actual causal loss and distinguish subsequent origins from resurrection. |
| GNS-19 | Independent roots on two worlds | Distinct durable origin identities; visit-order equivalence under approved schedule. |
| GNS-20 | Biological transfer | Preserve source ancestry and arrival provenance; no natural-origin misclassification. |
| GNS-21 | Ambiguous survey evidence | Unknown/possible/recorded distinctions; no hidden-policy spoilers. |
| GNS-22 | Early-world interface playtest | Unfamiliar player can inspect, compare, advance, save and revisit even without an origin. |
| GNS-23 | Bounded load and fallback | Measured model, storage and renderer budgets; no change in origin outcome with graphics quality. |
| GNS-24 | Negative controls | Deliberate duplicate origin, camera-triggered event and unlogged founder fail the relevant actual verifier. |

## 13. Director decisions and explicit exclusions

Open choices: whether natural-origin worlds should be offered in the first persistent-universe expansion or later; whether the default quick start remains curated; whether the optional origin policy is visible or discoverable; what scientific abstractions are appropriate; which region and time units are approved; whether local cell play may commit colonies; and how failure and sterile histories are presented. Recommend retaining the current quick start and introducing a sterile geological experiment only after an independently tested policy exists.

No molecular simulation, real-world abiogenesis probability, guaranteed oxygenation, guaranteed intelligence, arbitrary alien chemistry, full microbial genome engine, new save format, unapproved biological changes or automatic cosmological expansion is authorized. No removal of current cell gameplay. No new release prerequisite. No performance, visual-quality or scientific-accuracy claim follows from this document. All experiments, parameters, scope changes and integrations require separate Director approval and applicable independent review.

## 14. Evidence, references and publication

Use the standing evidence-preservation policy: new revision-specific raw outputs and screenshots, frozen fixture/policy identities, commands and exits, failure/negative-control evidence, and exact source attribution. Do not backfill old gate records or replace an old transcript. A complete playtest is qualitative evidence; a screenshot is not a page gate; a successful simulated origin is not proof of real-world origin likelihood. The current Freebuff implementation and Codex production-performance work remain separate.

Repository source references (pinned):
- `https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/sim.js` — founder generation, productivity, succession, animal/fungal/plant evolution, interventions and carbon/oxygen updates.
- `https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5/cells.js` — cell-stage model and organelle abstraction.

Scientific orientation, not calibration evidence:
- NASA Astrobiology, About Astrobiology: https://astrobiology.nasa.gov/about/
- NASA Astrobiology, Ask an Astrobiologist (origin hypotheses and uncertainty): https://astrobiology.nasa.gov/ask-an-astrobiologist/
- NASA Science, What is a Potential Biosignature?: https://science.nasa.gov/resource/what-is-a-potential-biosignature/

These sources support the conceptual distinction between habitability, life, origin hypotheses and evidence. They do not establish this game's proposed hazard, parameters, milestones or alternative biological outcomes. Source review and design work were performed; no simulation, benchmark, browser test or production modification was executed. Publish the original file bytes as a proposal only after the Director relays it. Record actual measured file identities and keep previous design-library entries unchanged.
