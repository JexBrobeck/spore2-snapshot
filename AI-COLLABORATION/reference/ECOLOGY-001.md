# ECOLOGY-001 — The Interconnected Web of Life

**Status:** Independent design and research proposal; not implementation authorization. **Date:** 1 December 2026 (project local date). **Repository:** JexBrobeck/spore2-snapshot. **Intended publication:** `AI-COLLABORATION/reference/ECOLOGY-001.md`. **Source baseline:** canonical `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; roadmap reference `83f70222c70d2fa7322fdd477159acbd48836426`. Current experimental landscape handoff is a separate active assignment. This document must not change its requirements or divert its developer.

## 1. Product intent

The world is not a display cabinet of independent organisms. Its inhabitants create conditions for one another, compete for finite opportunities, occupy overlapping niches, and can destabilize the communities that sustain them. The player should be able to stand in a forest, recognize the living community, investigate what supports it, and later discover how and why the community has changed. The same story should be accessible from a planetary map, an organism inspection, and a saved observation. The forest's visible organisms are representatives unless individual authority has been established under LIFE-001; the existence of a rendered mushroom does not prove a particular fungal individual.

An interesting ecosystem need not be maximally diverse, green, stable, or intelligent. Sparse deserts, productive oceans, seasonal grasslands, microbial worlds, long-lived simple communities and disrupted habitats all belong in the game. Extinction, unsuccessful colonization and recovery without a new species are valid outcomes. Ecological stability is conditional on environment and disturbance, not a measure of moral goodness or an implicit victory condition. Avoid a universal balance meter that turns complex tradeoffs into a single optimized number.

The first release should communicate the existing causal ecology better, not depend on replacing it with a scientifically exhaustive food web. Future research should be driven by a demonstrated player-facing improvement or a reproducible failure in the model. Preserve legacy behavior unless a causal change receives explicit authorization. Nothing here changes lineage caps, save schemas, mutation rates, biological rules, geographic assumptions, performance thresholds, or accepted reference fingerprints.

## 2. Source inventory and limits

The following statements are based on inspected source, not observed outcomes from a new simulation campaign. Line references belong to the canonical SHA above. They can change in later commits.

| Mechanism | Source and current behavior | Important limitation |
| --- | --- | --- |
| Resource fields | `sim.js` 977–1006: plantTot, aGraze, aPred, animTot, fRot, fMyco, fPara, npp, biomass, plank | Different fields have different meanings; cover is not an organism count or a consumption flux. |
| Competition and mutualism | 2020–2053: suitability and remaining space constrain plant growth; root partners increase establishment capacity and growth; shade consumes space | This is a ranked aggregate allocation, not explicit competition between every pair of individuals. |
| Pollination and damage | 2034–2042: flowers receive an animal-cover-dependent growth bonus; fungi, grazers and overgrazing thin plants | Grazing abundance is a proxy, not evidence of specific pollinator visits, compatible flowers or pollen transfer. |
| Plant productivity | 2100–2140: land productivity and standing biomass derived from cover and traits; fRot increases productivity; ocean productivity computed separately | The decomposer bonus is not a fully conserved stock of litter, nutrient availability or decomposition products. |
| Animal suitability | 3679–3725: temperature, oxygen partial pressure, habitat, plant productivity/plankton and prey cover; sensory, defense, brain and upkeep terms; hunter cover reduces non-carnivore suitability | Diet classes and aggregate prey cover do not establish which lineage consumed which individual or how many kilograms were eaten. |
| Animal competition and dispersal | 3732–3846: non-carnivores and carnivores grouped; ranked allocation; neighbor spread, occasional colonization; overshoot and delayed decline | Not a continuous model of seasonal routes, encounter probability or a complete trophic network. |
| Fungal specialization | 4113–4220: rot, root partner and parasite modes use different food proxies, with separate space allocations, climate constraints and neighbor dispersal | Summed mode cover can exceed one without implying illegal single-layer occupancy; fruiting bodies are not the whole organism. |
| Atmospheric feedback | 5105–5120: productivity contributes to oxygen source, volcanism/rock to sink, geological time controls integration | A coarse game approximation, not a complete carbon/oxygen mass balance or validated planetary forecast. |
| Early succession | 2436–2490: ordered conditional introductions; 4871–4907: seeded and primordial starts | Founder introductions and player actions must not be described as independent natural origins; see GENESIS-001. |

The existing knockout framework, documented in `tests/README.md` and implemented in `tests/knockouts.js`, already compares model variants using matched fixtures and multiple random streams. Reuse it through EMERGENCE-001/R3.01. `story.js`, `ledger.js`, and `insight.js` are the explanation foundation; do not add a parallel authoritative history. Distinguish actual ledger evidence, source-derived possible effects, current measurements, inferred explanation and missing evidence.

## 3. Ecological quantities and authority

Before adding mechanics, inventory each field's units, spatial denominator, update interval, owner, clamp, precision, and meaning during a partially completed model year. For each reported measurement, include the world identity, region or cell, time (model step/year and geological time where relevant), policy version, source field and coverage. A read-only inspector must not invoke random draws, change suitability, advance the clock, seed a lineage, or allocate a causal individual.

| Quantity | Required interpretation |
| --- | --- |
| Per-lineage cover | A recorded aggregate fraction/occupancy proxy in the model's documented habitat layer. |
| Layer cover | Either explicit capped union proxy or sum of recorded component covers, labelled accordingly; do not call a sum greater than one 100+% of mutually exclusive ground area. |
| Area-weighted regional mean | Sum of each cell's quantity times its geographic area divided by the included area. State whether denominator is land, water, occupied habitat or all region. |
| Standing biomass | Existing modeled stock, with its source units and model assumptions; do not silently substitute population. |
| NPP | Modeled productivity (source field annotated yearly growth, kg carbon/m²); distinguish rate/interval, local density and aggregate. Verify actual conversions before reporting totals. |
| Animal population | Use the existing model's derived population definition only after auditing it; not inferred from how many meshes fit a tile. |
| Estimated abundance | A transparent derivation with assumptions and uncertainty, never authoritative abundance by default. |
| Presented representatives | Bounded visual sample; count is renderer output, not ecological population. |
| Actual consumption/transfer | Only a flow if measured by the causal mechanism. Existing suitability terms are influences, not a mass-conserving transaction ledger. |

Do not silently merge plant, fungal and animal cover into an exclusive habitat fraction. Different strata coexist, and fungi may occupy roots or substrates rather than separate visible surface patches. Model regional means using the approved geographic cell area contract, not the stylized globe radius or experimental home-latitude projection. Uncertainty in radius or area should remain explicit. Use existing area-weighted shares where they match the question; never average overlapping resident renderer tiles as if they are independent model cells. A coarse model cell may contain multiple visual environments but those appearances do not prove sub-cell ecological dynamics.

## 4. The player-facing ecological atlas

Implement as a future extension of the existing Why?, Life, Layers and Discovery Atlas interface, not an unrelated simulation or mandatory tutorial. Default overview is a quiet map and a concise explanation of the selected habitat. A player can opt into advanced ecological views: productivity, plant cover, grazing pressure, predator presence, fungal feeding modes, climate suitability, recent change. Use units and consistent legends; if a quantity is not recorded, do not invent a heatmap. Reconstructed relief or flora density must remain explicitly separate from recorded geography and ecology.

A region inspector should show: geographic context; observation date; recorded plant, animal and fungal composition; dominant environmental constraints; recent changes; available causal evidence; and links to relevant lineages and history. Selecting a relationship opens its supporting evidence, not a fabricated individual feeding event. Where a global cover relationship is known from model structure but its local realized contribution is not measured, label it 'modeled influence, local effect not measured'. Unknown relationships are not absent relationships.

### 4.1 Example: the changing woodland (fictional fixture)

At year 120, the player saves a wooded basin as a bookmark. The inspector shows substantial woody cover, moderate grazing and a root-partner fungal community. At year 170, woody cover has fallen and herbivore cover has risen. The player compares the two snapshots. The interface can state the measured changes, explain that the model includes grazing damage and root-partner growth, and show any recorded causes of events. It cannot say 'the loss of fungus caused the decline' merely because fungal cover also fell. A controlled experiment or recorded causal evidence is needed. At year 220, vegetation may recover, shift composition, or remain sparse; none is predetermined by the quest. These numbers are illustrative, not benchmark outputs or expected simulation results.

### 4.2 Food-web view

Begin with a small functional network: producers, non-carnivorous animals, carnivores, decomposers, root partners, parasites and environmental fields. Edges have direction and relation types (food support, consumption pressure, competition, growth support, damage, environmental change). A positive/negative influence is not necessarily a quantified flux. The current aggregate model can support functional-group edges; specific lineage-to-lineage predation or host-specific symbiosis requires source evidence not currently established. Avoid implying that all herbivores pollinate, that every fungal mode depends on the same resources, or that a predator eats every animal present. Edge widths should be categorical until actual comparable interaction strengths exist. Allow hiding edge classes, selecting a node and tracing a short causal chain, and providing a text alternative for small screens or assistive technology.

## 5. Selective causal research, not a wholesale ecosystem rewrite

The following are separate optional experiments. Each must compare against the existing policy, establish cost and identifiable behavior, and have a rollback or migration plan. Start with aggregate bounded state rather than per-organism interactions across the planet. A successful mechanism experiment is not permission to integrate it.

### 5.1 Resources and decomposition

First test whether the current decomposition proxy produces understandable recovery behavior after a disturbance. If it does not, prototype one bounded detritus stock in an isolated model variant. Define input from measured plant/animal losses, transfer into detritus, decay and export, and an appropriate nutrient availability representation. Do not add carbon and nitrogen as if they have the same units or allow decomposers to create either without a source. Use a named transfer schedule; any stock subtraction must be clamped by what is available. At a conservation boundary, the initial stock plus explicit inputs minus outputs must equal final stock within a tolerance approved before experiments. If a complete budget is too expensive, retain a labeled productivity proxy and narrow the claim. Negative controls should include an empty substrate, no decomposer, an input pulse and a no-loss closed accounting case. Climate changes can affect decay rates without becoming a new stock source. Audit deep-time scaling so a larger step cannot repeatedly spend the same detritus.

### 5.2 Trophic specificity and prey refuges

Compare existing aggregate prey suitability with a sparse compatibility matrix for a small set of lineages in one experimental region. Eligibility should depend on documented traits and habitat: plausible size, feeding apparatus, accessible environment and defensive traits. Do not derive actual compatibility solely from a rendered mesh or an invented species name. First demonstrate that an incompatible or inaccessible prey contributes zero to the new interaction term, that accessible prey supports a viable hunter only when its costs are paid, and that alternative prey can alter the outcome. If using consumption flows, apportion and debit prey availability exactly once; if using pressures, label them as proxies. A sparse bounded edge representation is preferable to a dense all-pairs population matrix. Seasonal refuges or patch connectivity may change encounters later; they must not be equated with a camera entering or leaving a patch. Compare functional outcomes (diet breadth, coexistence, prey decline, recovery, extinction causes) across seeds. Do not require cycles or guarantee that removing hunters causes a particular direction in every environment.

### 5.3 Pollination and seed dispersal

Current flowering bonus uses aGraze. Test its consequences separately from grazing damage. A proposed bounded pollination experiment could distinguish self-compatible plants, abiotic dispersal and animal-dependent reproduction, with traits derived from biological state and habitat. A visiting animal may help one plant and damage another. Track a measurable encounter/compatibility proxy rather than conjuring an individual insect per flower. Reproduction cannot exceed available production merely because the same pollinator is viewed repeatedly. If pollen movement is approximated as cell-to-cell influence, make that resolution explicit. Fruit/seed visuals may communicate a recorded trait but not imply actual fruit consumption. Compare isolated populations, compatible vs incompatible partners, and removal/reintroduction controls. Preserve the value of nonflowering and nonanimal-dependent life.

### 5.4 Mutualism and parasitism

Keep the existing rot, myco and para model modes. Test root partners under nutrient-limited and resource-rich conditions to find where the present benefit is consequential. A later reciprocal mechanism should define what each partner contributes, costs and receives. A partnership can be beneficial in one environment and costly in another; do not make an evolved trait a universal free upgrade. Host-specific parasitism can be explored only after defining susceptibility, transmission/colonization and cost; do not reuse society disease as if it models fungal plant infection without auditing its contract. Track separate partner populations and failure modes; a partnership ending need not kill both lineages. Use explicit controls for partner absent, unsuitable habitat, redundant alternative partner and resource-replete conditions. Avoid automatic creation of a new joint species or distributed consciousness from co-occurrence.

### 5.5 Movement and connectivity

Existing neighbor spread and occasional long-distance colonization are useful population-level abstractions. Seasonal migration, seed transport, current-driven dispersal and range fragmentation are distinct mechanisms. A later connectivity experiment should use a small approved network of cells with barriers, corridors and directional costs. Transfers debit the source and credit the destination in compatible units at the same committed boundary; failed arrival must be accounted for. A region's changing suitability is not itself evidence that tracked individuals migrated. Global claims about migration require coverage of the relevant routes and times. Respect GEO's physical sea datum and coastline rules and LIFE's causal cohort contract. Rendering density may vary with view but must never supply or remove population. Never create a roaming cohort on camera entry to satisfy a migration demonstration.

### 5.6 Habitat engineering and cascades

An approved future experiment may examine how organisms alter a local environment: vegetation changes substrate stability, persistent living structures create shelters, decomposers affect availability, or a modeled population changes a resource field. Select one effect with explicit inputs, saturation, persistence, costs and decay. Do not infer ecological engineering solely from a visual dam, burrow, canopy or reef. Causal erosion, sediment and hydrology remain GEO/R9.02 scope and require a separate reviewed conservation contract. Civilization activities use CIV resource accounting and must distinguish land use, harvest, habitat alteration and pollution rather than a universal penalty for intelligence. An intervention must be logged as intervention. Show delayed and indirect effects without attributing all downstream change to a single event.

## 6. Evidence and experimentation

Use EMERGENCE-001 and ROADMAP R3.01 as the single campaign framework. A campaign manifest must pin the exact model/policy SHA, fixture save/recipe identity, seed streams, model settings, switch states, horizon, sampling interval, checkpoint identity, expected direction or null, endpoints, missing-data rules and hardware/environment. Include failures and held-out seeds. Choose ecological endpoints before observing results. Matched seeds help comparisons but changed logic may consume RNG differently; use independent namespaces only under separately approved model work and disclose unmatched draws. Do not retrospectively recut reference fingerprints to make an experiment green.

A useful experiment has a mechanism test (does an interaction respond to controlled input?), a matched-world comparison (does this change outcomes in context?), a robustness check (different seeds and habitats, including nulls), and a player-observation check (can someone understand the effect through the interface?). The four kinds of evidence are not interchangeable. Existing knockout removal of all fungi or predators tests a broad linked mechanism; it does not isolate every fungal mode or trophic effect. Use small factor experiments if isolation is needed, and report any causal changes introduced by the switch itself.

Proposed endpoint families: area-weighted occupancy, richness per kingdom, functional-role occupancy, recorded productivity and biomass, disturbance duration, recovery time with censored nonrecoveries, regional spatial persistence, cap-displacement versus other extinction causes, and measured causal event coverage. Distinguish realized ecological state from suitability and renderer presentation. Do not collapse all endpoints to one score. Recovery can mean return to a prior range, establishment of a different stable composition, or neither; preregister the question. Historical missing data is not zero, and retention loss is not absence of events. A mechanism's failure to improve richness may be scientifically and artistically valuable.

## 7. Time, storage and performance

Audit existing annual update order and partially completed work before adding any coupling. Plant, fungal and animal stages read some fields from different points in the update cycle; explain any time lag rather than inadvertently changing it. A new flux must have a single owner and commit exactly once. Define whether it reads previous committed state or a staged intermediate. Existing save/resume exactness, protected random order, model/page gates and D-series decisions remain in force. A diagnostic running in a browser must not consume model work or change the simulation by repeatedly inspecting it.

Bound costs by occupied cells, sparse active relationships, approved cohorts and fixed diagnostic retention. Illustrative arithmetic only: a Float32 scalar on a 144×72 grid is 41,472 bytes of element payload; six such fields are 248,832 bytes before object/storage overhead, per world. A naive per-cell matrix of 36 lineages squared would be 53,747,712 bytes of Float32 payload before overhead. This is not measured memory, nor a proposed allocation. Measure actual CPU, memory, save size, checkpoint/replay cost and renderer cost separately. Keep topology sparse and avoid retaining every year or pair. No numerical performance target is changed by this proposal. Do not assume a faster presentation renderer means the causal model has spare CPU budget.

## 8. Release boundary and integrated roadmap

This document does not add new numbered work packages. It elaborates existing ownership. Read-only communication of current ecology may be considered under the existing release program after authorized engineering work; causal improvements remain post-release research. The Director must approve any changed scope, including moving research ahead of the release path.

| Proposed checkpoint | Existing roadmap ownership | Exit evidence |
| --- | --- | --- |
| ECOLOGY-0 — audit quantities, update order and causal paths | R3.01, R1.05 where relevant | Source inventory, unit table, known approximation list, no new rules. |
| ECOLOGY-1 — read-only habitat/food-web inspector | R1.10, R1.06 where appearance is relevant | Record-grounded views, units, no false specificity, accessibility and pure observation tests. Only approved subset for first release. |
| ECOLOGY-2 — controlled relationship experiments | R3.01 | Matched campaign, independent endpoint extraction, nulls, frozen baseline and reproducible raw evidence. |
| ECOLOGY-3 — one resource or trophic mechanism | R4.07 | Director-approved isolated prototype, conservation or declared proxy, costs, negative controls, replay and baseline comparison. |
| ECOLOGY-4 — reciprocal ecology and dispersal | R4.07, R4.04 when causal individuals required | Compatibility, bounded movement, tradeoffs, multiple habitats, lineage persistence and no camera effects. |
| ECOLOGY-5 — disruption and recovery | R4.08 | Disturbance/cap separation, historical coverage, observed recovery/no recovery, same model time. |
| ECOLOGY-6 — planetary coupling and engineering | R6.01, R9.02 where applicable | Explicit geological/biological authority, units, source/sink contracts, no fictitious recorded sub-cell effects. |
| ECOLOGY-7 — qualification and playtest | R4.09 or approved integration gate | Independent model, page, native performance and gameplay evidence; no self-acceptance. |

EVO-001 owns evolutionary policy and inheritance experiments; GENESIS-001 owns origin policy; LIFE-001 owns causal individual allocation; GEO-001 owns geography; MORPH-001 owns visual biological descriptors; CIV-001 and CULTURE-001 own societal resource/institution semantics; DISCOVERY-001 and UX-001 own observation presentation and journal interaction; EMERGENCE-001 owns evidence methodology. Use these boundaries instead of duplicating systems. No new saved schema or causal implementation follows from the table.

## 9. Verification scenarios

These are proposed scenario definitions, not executed results or new acceptance thresholds. Each requires frozen input, measurable expected outcome where applicable, provenance and explicit non-execution status. Numeric tolerances are to be justified and approved before running candidate comparisons.

| ID | Scenario | Evidence expected |
| --- | --- | --- |
| E01 | Read-only region inspection | Authoritative fingerprint and RNG unchanged at matched committed state. |
| E02 | Unequal cell areas | Regional mean agrees with independent area-weighted calculation; denominator explicit. |
| E03 | Overlapping fungal modes | Display correctly distinguishes sums and capped union proxies. |
| E04 | Zero-cover habitat | No invented biological abundance or observed interaction. |
| E05 | Change presentation quality | Same authoritative cover, population, events and future trajectory; differing instance counts allowed. |
| E06 | Producer limitation | Controlled temperature/resource changes affect existing suitability as specified, with null controls. |
| E07 | Predator knockout | Paired outcomes including null/opposite effects, no predetermined universal cascade. |
| E08 | Grazing overshoot | Compare cover and suitability through lagged plant response at matched steps. |
| E09 | Root partner absent/present | Separate root-partner effect from decomposer and parasite terms. |
| E10 | Flower bonus control | Compare compatible model assumptions and damage; no claims of actual visits. |
| E11 | Empty detritus prototype | No negative stock or unaccounted resource creation. |
| E12 | Closed resource accounting | Independently sum stock/flows at declared boundary including partial-step save. |
| E13 | Inaccessible prey | Excluded by approved compatibility rules, no free benefit. |
| E14 | Alternative prey | Track actual causal proxy/flow without double spending or guaranteeing persistence. |
| E15 | Partner cost | Demonstrate resource cost, absent partner null, and environment-dependent net effect. |
| E16 | Habitat barrier | Transfer cannot cross forbidden route; account for source, destination and losses. |
| E17 | Disturbance then recovery | Record observed community trajectory, including censored nonrecovery. |
| E18 | Cap-displacement death | Separate computational capacity cause from biological collapse. |
| E19 | Extinct lineage/evicted record | Unknown/lost/unrecorded displayed honestly; no invented causal chain. |
| E20 | Multi-direction time and save comparison | Same committed model state and resumed trajectory under approved policy. |
| E21 | Deep-time coupling | No double application of transfer, invalid time units or skipped committed event. |
| E22 | Historical observation comparison | Same region and compatible units; missing evidence explicit. |
| E23 | Mobile/desktop food web | Accessible text alternative, readable edges, no accidentally armed intervention. |
| E24 | Unfamiliar player study | Player can identify and explain one supported relationship, distinguish hypothesis from record and revisit a place. Qualitative independent evidence. |

## 10. Risks and decisions for Director review

Do not mistake visual ecosystem complexity for causal fidelity. Do not mistake model detail for engagement. The highest-value near-term improvement is likely an intelligible ecological inspector with honest provenance, supported by existing model behavior. The strongest longer-term research opportunity is probably a narrow reciprocal interaction or resource-stock experiment; its value must be demonstrated, not assumed. The lowest-value immediate action is implementing a global individual food web, all trophic levels and complete nutrient chemistry simultaneously. It would compound costs and make causal failures difficult to isolate.

Open decisions include whether to expose the functional network by default or in advanced inspection, which quantities are sufficiently audited for display, whether to pursue proxy refinement versus conservation-based stock accounting, which relationship deserves the first causal experiment, and what product benefit justifies its computational cost. No decision here changes the current release scope or accepted thresholds. If an experimental ecosystem is less diverse but more understandable and better grounded, it may be worthwhile; if the new mechanism provides no discernible benefit, preserve the evidence and reject it rather than forcing integration.

## 11. Source and verification disclosure

Source inspection in this design session included canonical `sim.js` sections 977–1006, 2020–2076, 2100–2140, 2436–2490, 3679–3846, 4113–4220, 4871–4907 and 5105–5120 (some origin and atmospheric sections were established in the immediately preceding GENESIS-001 review), and the published ROADMAP-001 package and ownership entries at `83f70222...`. The reference SHA and exact current assignments must be rechecked at implementation authorization. No runtime experiment, performance benchmark, screenshot assessment, literature review, or repository modification was conducted for this document. All illustrative cases and potential mechanisms are proposals; the document is not scientific validation of the simulation. Preserve it byte-identically if the Director relays it, and index it as a proposal only.
