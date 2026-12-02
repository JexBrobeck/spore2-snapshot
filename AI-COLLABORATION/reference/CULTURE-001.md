# CULTURE-001 — The Diversity of Intelligent Life

**Status:** Independent design proposal, revision 1. Not implementation authorization.
**Authoring role:** GPT, independent auditor/advisor. Director approval required for new causal systems, scope and integration.
**Intended path:** `AI-COLLABORATION/reference/CULTURE-001.md`
**Companions:** EMERGENT-COSMOS-001, CIV-001, LIFE-001, MORPH-001, COSMOS-001/002, MYSTERY-001, PLAYER-001, MASTER-001, ART-001, AUDIO-001, EMERGENCE-001, GEO-001 and AGENCY-001.

## 1. Product promise

Intelligence has no mandatory human-shaped destination. A player may discover several independently evolved intelligent lineages on one planet, with different communication, access to resources, ways of building and institutions. A migrating community need not settle permanently to count as a sophisticated society. An aquatic community need not discover combustion underwater. A community that builds little may retain sophisticated oral knowledge. Shared biology does not imply shared politics, and radically different biology does not rule out cooperation.

The goal is not to generate exotic adjectives or randomly assign a civilization an alien architecture set. It is to make differences in material circumstances, capabilities, knowledge and historical choices produce consequences the player can investigate. Familiar functional solutions may emerge independently; convergence is just as valid as divergence. Some worlds never produce intelligence. Some cultures remain stable for long periods; some lose capabilities. None is a failed playthrough by definition.

This document extends CIV-001's capability and identity architecture with a more specific comparative-culture design. It does not supersede MASTER-001 or the active M6/PERF-003 acceptance requirements. All examples below are proposed scenarios, not witnessed simulation outcomes.

## 2. Source grounding and limits

Source inspection: canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`, not the unmerged experimental landscape branch. Existing design companions were inspected for their relevant identity and authority contracts.

| Module | Established source behavior | Boundary for this proposal |
| --- | --- | --- |
| culture.js | Skill prerequisites use graded grasp and other anatomical or environmental capabilities; aquatic sea farming and vent-related skills exist. | Not an unrestricted capability graph; needs audit before new alternatives. |
| tools.js | Hunting, cutting and digging tool designs depend on grip, available materials and skills; tools contribute to work power. | Does not demonstrate arbitrary appendage manipulation, factories or autonomous machine operators. |
| society.js | Harvests, stores, goods, trade, exchange, raids and realms respond to measured conditions; local ways vary with resources. | The settlement-centric model is not an implementation of all possible forms of social organization. |
| buildings.js | Nine architectural design lines and house histories; renovations, vacancy, decay and reuse; some aquatic options. | Not a fully navigable 3D habitat system. |
| language.js | Evolving sound inventories and vocabulary; related peoples inherit and diverge; stream discipline. | The representation is primarily word/sound based, not an anatomical multimodal communication model. |
| tellings.js | Memories become retellings and myths, subject to drift; writing slows change. | Neither a proof of actual event truth nor a model of all religions. |

The source inspection is not an execution audit. Existing cultural pathways, including aquatic ones, must be evaluated against fixtures before claiming a viable independently evolved civilization. Earlier EMERGENCE-001 proposes matched experiments and player-facing verification. No new simulation runs were made here.

## 3. Separate the things we call culture

Extend the identity model in EMERGENT-COSMOS-001 and CIV-001 rather than inventing a competing collection of global species labels.

- Biological lineage: inherited morphology, sensory and cognitive characteristics, reproduction and ecological requirements.
- Individual or aggregate population: people participating in society; distinguish representative render instances, followed observational biographies and authoritative agents as LIFE-001 requires.
- Cultural community: socially transmitted knowledge, practices, languages, affiliations and shared expectations. Membership may change and overlap.
- Institution: a persistent coordination mechanism with members, obligations, resources, rules and effects. An institution need not be a government.
- Polity: political organization and jurisdiction; may contain many communities or lineages. A polity can change without replacing a culture.
- Site and route: places where activity occurs, physical access constraints and movement links. A mobile community is not an empty town.
- Capability: a function a community can actually perform with existing bodies, resources, tools, infrastructure and knowledge.
- Interpretation: a claim, belief or tradition that may differ from what the authoritative history records.

Use world/timeline-scoped stable IDs, typed relationship edges and validity intervals as proposed in the existing design library. Do not attach every community to exactly one species or assign every species exactly one culture. Preserve ancestry, migration, adoption, split and merger as different transitions. Avoid silently migrating old saves into an invented set of cultural histories.

In initial experiments use sparse aggregates, not a population-wide network of named individuals. The authoritative population unit must be audited before any new membership or demographic conservation assertion. Species cover is not interchangeable with headcount. No cultural group should be created by camera movement.

## 4. The capability profile: constraints, not destiny

Represent functional constraints using a bounded, versioned profile derived from supported traits. An unsupported trait is unknown, not absent. Proposed dimensions include locomotion medium, load-bearing, fine manipulation, sustained manipulation, sensory channels, communication range, memory, social learning, food and energy needs, exposure tolerance, reproductive timing, caregiving and practical tool access.

Capabilities are context dependent. A species able to grasp a small object may be unable to hold a heavy beam, but can potentially use a clamp, a cooperative tool or a jig. The graph therefore needs separate predicates for operation, material access, manufacture, maintenance and transmission. A tool that solves one limitation must itself have a feasible production path. Never allow a circular prerequisite graph to create the first device from nothing.

Illustrative function graph:

| Function | Possible implementations | Required evaluation |
| --- | --- | --- |
| Produce and preserve food | Land cultivation, managed aquatic growth, preservation, seasonal collection | Habitat, energy, labor, storage and losses |
| Manipulate material | Hands, beak and brace, trunk, cooperative fixture | Grip, precision, reach, stability, cost |
| Supply usable energy | Combustion in air, mechanical water power, thermal gradient conversion | Medium, source, conversion equipment, maintenance |
| Coordinate movement | Roads, swimmable corridors, current routes, perches and launch sites | Travel cost, anatomy, carrying capacity |
| Store knowledge | Oral apprenticeship, markings, durable objects, later instruments | Communication fidelity, copying cost, access and survival |

These are alternatives to test, not guaranteed unlocks. Some are already represented in simplified form; others require new simulation. Early experiments should exercise existing land and sea alternatives before adding a new energy or manipulation system. No global technology tier can override physical prerequisites. A capability may be known but impractical, deployed but fragile, or lost while its historical record remains.

## 5. Reference cultures — deliberately not templates

Use the following as test hypotheses for possible paths. Do not add selectable species-to-culture presets or deterministic stereotypes. Each hypothesis needs a counterexample within the same biological profile.

### A. Shore and depth communities

An aquatic lineage independently develops managed food growth and uses currents for movement. It may establish sheltered storage, attach construction to stable surfaces and explore heat sources. Surface communities can offer different materials, while aquatic communities can reach resources inaccessible to land dwellers. A shoreline exchange site is an interesting shared interface, not evidence that both parties share a polity.

Depth, salinity, respiration, temperature, light and pressure constraints must be grounded in supported simulation or explicitly experimental inputs. The existing sea-farming and vent pathway is a useful initial test; a pressure-vessel industry, ocean-floor mining and submarine construction are not presumed to exist. Do not guarantee industrial development if adequate materials, energy or reliable manufacturing are unavailable.

### B. Mobile communities

A migratory lineage may benefit from seasonal resource access, lightweight possessions, route knowledge and dispersed stores. It may coordinate meeting places, exchange obligations and temporary shelters rather than accumulate permanent houses. This is a different optimization problem from a stationary farming town.

Model movement, seasonal residence, storage, route rights, transport loss and dependence on other communities before claiming a full nomadic society. Permit sedentary members, mixed livelihoods, voluntary settlement and return to movement. Existing herd and settlement modules need an ownership audit; do not duplicate a population in both a travelling group and its home settlement.

### C. Canopy and aerial communities

A climbing or flying lineage may place shelter in sheltered branches, cliffs or other elevated sites, depending on real access and load limits. Structures can favor platforms, ramps, perches or distributed roosts rather than doors and human-sized stairs.

Flight does not grant unlimited cargo capacity or allow floating stone buildings. Durable settlements require resources and maintenance. Model geometry alone does not authorize a travel edge. A flying lineage may live on the ground when conditions favor that choice. If the simulation cannot represent elevated access, mark this as a future experiment rather than fabricate valid pathfinding.

### D. Cooperative manipulation

A lineage with limited fine grip could coordinate several individuals around a shared work surface. A brace, jig or specialized collaborator may make a previously difficult task practical. Coordination itself has a cost: communication, timing, training, access and vulnerability when one role is missing.

Do not model cooperation as an automatic multiplier that substitutes for all missing anatomy. Demonstrate a particular feasible task. A society with excellent grasp may likewise choose cooperative work because it saves time or material. Social cooperation is not collective consciousness.

### E. Distributed cognition (research only)

A later optional experiment could examine a lineage whose coordination depends on dense reciprocal signals, modular bodies or symbiosis. First distinguish a collection of individuals communicating from a single distributed organism. Then establish boundaries of memory, action, reproduction, injury and death. No new mind architecture is authorized by this proposal.

Use ordinary bounded coordination as the first deliverable. A genuine shared mind is not inferred from high sociality or a common objective. It would require separately approved biology and identity semantics, especially before player embodiment or individual genealogy. It does not depend on MYSTERY-001's optional fictional laws.

## 6. Communication beyond human speech

Retain the existing language inheritance, drift and semantic concepts where appropriate. Separate signal modality from meaning. Candidate channels include sound in a suitable medium, visual gestures, coloration, touch, chemical signals and mediated messages. Each needs an explicit supported sensory/emission capability, range, propagation, persistence, noise and effort model before it has causal consequences.

Do not assume a species that lacks vocal speech lacks language, nor that every signal system expresses abstract grammar. Start with a small shared semantic inventory (presence, threat, food, location, invitation, refusal), then test whether higher concepts are supported by the existing knowledge model. A player-facing translation can show an observed signal, a provisional interpretation, confidence and evidence. Known meaning and player translation must remain separate. Captions and text support sound-independent play; AUDIO-001 cannot create new authoritative communication by playing a sound.

For contact, track directional understanding rather than one mutual binary. A may recognize B's warning while B does not understand A's request. An intermediary can translate imperfectly. New interpretations must not overwrite prior observed signals. Success can be tested with held-out context, not by reading another species' hidden knowledge directly. Culture can diverge within one language and converge across languages.

## 7. Institutions, reproduction and social organization

Do not derive a political system directly from a species' anatomy. Bodies and habitat constrain possible coordination; history and learned practice affect what people choose. A communal nursery, household or solitary caregiver can be appropriate under different reproductive constraints, but none is automatically mandated by sociality or sex. LIFE-001 owns the separation of genetic contributors, caregivers and legal/social relations.

For each proposed institution, define a measured problem, eligible participants, resource and labor costs, adoption and enforcement mechanism, actual benefit, possible failure and replacement. Examples: shared food stores address seasonal shortages; route agreements reduce costly disputes; teaching groups preserve skills; coordinated construction distributes labor; exchange institutions reduce transaction friction. A practice that no longer helps may persist through learning, inertia or power, but cannot be assumed beneficial because it is old.

Political change should allow disagreement, overlapping obligations, exit, reform and breakdown. No mandatory progression toward nation states, monarchy, democracy, empire or universal peace. Avoid mapping a fictional species' biological traits to real human ethnic or religious stereotypes. Culture must remain internally diverse and historically contingent. Do not conflate a majority practice with every individual's beliefs.

## 8. Distinct architecture and material cultures

CIV-001 already describes stable building identities, histories and ruin layers; ART-001 gives a coherent visual direction. Extend those with a capability-derived architecture descriptor, not a set of unrelated city prefabs. Candidate fields: access medium, entrance geometry, body clearance, traversal slope or swimming passage, anchoring, thermal protection, drainage, material supply, construction method, occupancy, communal/private usage and maintenance state.

The first renderer should faithfully depict supported recorded building variants and explain their selection. Future design experiments can test a terrestrial shelter versus a submerged anchored structure with different construction and access constraints. Preserve site identity across rebases, LOD and rendering. If a building is currently inaccessible, mark that limitation instead of letting the player walk through solid rock or unsupported water. Render a plausible abstraction when the record lacks detail, and label it as reconstructed. Do not claim that an invented individual house has a recorded founder.

Material culture extends beyond buildings: tool handles, containers, markers, clothing, art and ritual objects may reflect supported material and anatomical constraints. An object can have multiple uses. A decorative style need not be adaptive to persist. Cultural expression must not require a particular body plan. Never simulate each object globally by default; use aggregate stocks, stable designs and a bounded archive of meaningful objects.

## 9. First contact as an evolving relationship

A shared world is not a shared inventory. Maintain separate populations, habitat claims, resource stocks and access networks. A coastal cell can host land, shoreline and aquatic activity at once; resource ownership must be disjoint or explicitly shared by an accounted agreement. Transfer changes both ends of the transaction and records losses. No duplication through multiple occupation layers.

Contact sequence (not a fixed quest): encounter evidence, interpret signals, repeat or avoid contact, establish expectations, exchange knowledge or goods, renegotiate after changes. These may happen in different orders, stall or reverse. No automatic translation or technological catch-up. A shared technical principle can travel while the receiving culture cannot manufacture the device. Cooperation and competition can coexist across different domains.

Use small, controlled land–sea fixtures first. Track contact evidence, directional understanding, material exchange and outcomes independently. Compare with no-contact control and separate environmental barriers. Do not force encounters merely to make a world dramatic. Persistent-universe catch-up must not retroactively invent a meeting incompatible with committed history. First interplanetary contact belongs to COSMOS-001 and follows validated local contact semantics.

## 10. Player experience — a comparative atlas of societies

Observer: encounter unfamiliar dwellings, follow a route, inspect a tool, ask how it is used, discover what inhabitants call it, and trace the record of its development. A community card should emphasize needs, resources, capabilities and living practices rather than a universal civilization level. Explain uncertainty and missing information. Show the difference between what the people believe, what the player knows and the recorded cause ledger. Never spoil hidden universe laws to answer an ordinary cultural question.

Creator: use existing authorized tools and future separately approved experiments to change constraints, not assign a civilization a preferred outcome. A matched pair of worlds can expose the consequences of different water access or communication opportunities. Interventions are explicit, costed if relevant, and recorded. No observation-driven bonus to learning or reproduction.

Inhabitant: future AGENCY-001 causal embodiment uses the community's actual available actions and language knowledge. No ability to manufacture an unsupported device simply because the player knows how it works. Death returns the player to the universe, not to a mandatory culture-selection screen. This is deferred until LIFE-001 authoritative individual control is validated.

Proposed inspector sections: identity and membership; habitat and access; functional capabilities (known, feasible, deployed, lost, unknown); communication and translation; institutions; material culture; contact and routes; historical evidence. Compare two communities on specific functions, not an overall score. A sample fictional record might show an aquatic community's preserved-food capacity as deployed, land combustion as infeasible in its habitat, thermal conversion as unknown, and a neighboring community's contact signals as partly interpreted. None of those values is a current game result.

## 11. Authority, time and resource constraints

All causal updates run in the authoritative scheduler; no renderer, audio layer or observer query mutates them. New stochastic streams and causal scheduling require separate review. Preserve existing save semantics, RNG consumption and hashes during read-only prototypes. Commit records at defined model boundaries, never from a partially completed annual stage. Different history and geological paces must not conflate cultural elapsed time with local animation.

Use sparse community-level records and bounded contact edges keyed by actual interaction opportunities. Avoid pairwise comparisons among all species or settlements every frame. Keep useful summaries and append-only meaningful events with retention and provenance semantics; no unbounded dialogue or object archives. Distinguish observed records, reconstructed histories and discarded detail. Absent evidence is not evidence of an extinct culture.

Measure work, memory, record growth and model consistency under multiple seeds and time horizons. Preserve valid, invalid and incomplete evidence separately. Do not claim native performance from cloud-browser render captures. No external LLM service, paid asset pipeline or network dependency is required for the initial prototype. Template-based explanations should be grounded in recorded events and accessible without language-model calls.

## 12. Proposed sequence and stop gates

| Gate | Deliverable | Prerequisite / stop condition |
| --- | --- | --- |
| CULTURE-0 | Inventory existing land/sea capabilities, units, identities and cultural tests; baseline matched fixtures | No new causal rules; stop if populations or skill ownership cannot be reconciled. |
| CULTURE-1 | Read-only comparative inspector and capability explanation | PLAYER/CIV observation contracts; no hidden truth leaks or invented capability. |
| CULTURE-2 | Validate existing independent land/sea pathways and need-based architecture | Existing simulation only; report negative results; no forced emergence. |
| CULTURE-3 | Bounded capability alternatives and tool feasibility experiment | Separate authorization for causal change; manufacturing and resource conservation proven. |
| CULTURE-4 | Contact and directional communication prototype | Stable community identity and supported signal semantics; no automatic skill transfer. |
| CULTURE-5 | Mobile and habitat-layered organization experiment | Population accounting, route semantics and history validated. |
| CULTURE-6 | Material culture and explorable settlement representation | Accepted continuous terrain, stable site IDs and appropriate accessibility; no renderer-driven history. |
| CULTURE-7 | Optional unconventional cognition and interplanetary extensions | Separate MORPH/LIFE/COSMOS research approval; no assumed shared minds or mandatory law profiles. |

CULTURE-0 through -2 are the recommended research focus once the Director decides to revisit civilization development. They are not current implementation assignments. CULTURE-3 onward need explicit causal-model authorization and appropriate gates. Early release does not depend on every culture hypothesis working.

## 13. Proposed verification matrix (not executed)

| ID | Scenario | Expected evidence |
| --- | --- | --- |
| CU01 | Inspector opened vs never opened | Identical authoritative fingerprints and RNG state under matched steps; only observation records differ if explicitly allowed. |
| CU02 | Existing sea pathway vs land pathway | Independently record attainable skills, prerequisite failures and actual deployment. No guaranteed progression criterion. |
| CU03 | Same species in different habitats | Test material or environmental constraints under matched seeds; allow null results. |
| CU04 | Different species with equivalent functional capabilities | Demonstrate equivalent tasks when prerequisites are satisfied, without requiring identical anatomy. |
| CU05 | Missing energy or material | Known capability does not imply successful production; accounts remain nonnegative. |
| CU06 | Cooperative fixture | Costed participants and actual operation; missing essential role can reduce output. No free manipulation ability. |
| CU07 | Same body, different community histories | Separate practices and affiliations, no deterministic cultural assignment by species. |
| CU08 | Community split and migration | Stable identities, provenance and reconciled aggregate membership; no duplicate population. |
| CU09 | Mobile seasonal route | Resource costs, actual residence changes, no duplicate home population. |
| CU10 | Land–sea co-location | Compatible habitat claims and independent resource balances. |
| CU11 | Directional understanding | Separate A-to-B/B-to-A confidence, held-out contextual checks, uncertainty preserved. |
| CU12 | Contact vs isolated control | Compare exchange and knowledge effects over matched streams; negative results retained. |
| CU13 | Transmitted knowledge with infeasible operation | Knowledge transfer does not manufacture the technology. |
| CU14 | Institution adoption and removal | Measure predicted benefits, costs and failures; use independent reference calculations where possible. |
| CU15 | Myth differs from recorded history | Distinct provenance and no authoritative rewriting. |
| CU16 | Architecture and navigation | Actual recorded/reconstructed status, geometry suitable for supported bodies, no invalid access edges. |
| CU17 | Save/restore and time slicing | Exact required identities and causal continuation; no duplicate transactions. |
| CU18 | Long horizon and many communities | Bounded record growth and measured workload; archive uncertainty disclosed. |
| CU19 | Independent Claude playtest | Player can identify meaningful cultural differences, investigate evidence and distinguish uncertainty. No mandatory dramatic event. |
| CU20 | Ordinary versus optional-law universe | Ordinary culture operates without extraordinary physics; no spoilers or special-tech bypasses. |

Follow EMERGENCE-001: source presence, observation, controlled effect, robust effect and player-visible consequence are separate evidence levels. Predefine fixture selection, hypotheses and measurement plans before running. Do not optimize for maximum institutional variety, war frequency, number of inventions or cultural divergence. No quantitative thresholds are approved by this document.

## 14. Director choices and non-goals

Recommended decisions: start with comparative observation of existing cultural paths; accept convergence and nonindustrial outcomes; treat communication modalities as capabilities rather than intelligence ranks; defer collective cognition and unrestricted culture creation; require population conservation before mobile community simulation. The Director may prefer to retain simpler presentation-only distinctions for initial release, which is compatible with the master plan.

Questions for later review: Which forms of intelligent life are supported by the approved anatomy model? How much abstract cultural identity can players inspect without destroying discovery? What is the appropriate bounded community count and retention policy? Can existing sea and land technology branches be generalized without destabilizing reference planets? Which capabilities justify new causal state rather than explanatory presentation? These are unresolved research and product decisions, not hidden commitments.

Not authorized: new production code, simulation changes, save-version changes, reference-hash recuts, altered acceptance thresholds, branch merges, full Spike 3, new persistent individual simulation or autonomous interstellar expansion. This design may be published as an exact-byte document on an authorized documentation branch. Use BUILD-PROCESS-001 and AGENTS.md for handoff and evidence practices subject to Director adoption. Preserve the original design and index subsequent amendments rather than silently changing it.

**Success:** a player can discover two communities that solve recognizable problems in genuinely different ways, understand the material and historical reasons for those differences, and observe both communities continue to change without the player's attention deciding their fate.
