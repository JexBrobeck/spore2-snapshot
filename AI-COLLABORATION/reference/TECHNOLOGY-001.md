# TECHNOLOGY-001 — From Instinct to the Stars

**Project:** Spore 2: Planet Lab | **Author role:** independent design and audit | **Status:** proposed design, not implemented or authorized

**Reference:** canonical source `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`; design library MASTER-001, CULTURE-001, CIV-001, EMERGENT-COSMOS-001, COSMOS-001/002, MYSTERY-001, DISCOVERY-001, EMERGENCE-001, RELEASE-001 and ROADMAP-001. This document elaborates R5.05 rather than establishing a rival research system. It makes no change to current Freebuff VISUAL-005 or Codex M6/PERF-003 assignments. All examples, proposed schemas, experiments and acceptance conditions below are design proposals unless explicitly described as existing source behavior.

## 1. Product promise

Create a planet, let its inhabitants develop their own ways of solving problems, and explore what they actually built. The player should recognize a civilization through the technology its inhabitants use: the shape of their implements, the architecture of their workshops, the way they transport goods, communicate, supply energy and preserve knowledge. Their inventions are part of their history rather than items on a universal unlock ladder.

The game should support an intelligent aquatic species alongside a terrestrial species, neither descended from the other's culture merely because they share a planet. An isolated community may discover principles already known elsewhere, develop another implementation of a familiar capability, specialize in a narrow craft, stop developing a technology that is no longer useful, or lose its ability to operate an invention after a disruption. No civilization is promised spaceflight. No society is deficient simply because its survival does not depend on an advanced industrial system.

Three experience levels: the observer notices a tool or practice and learns its purpose; the investigator compares constraints and historical evidence; the creator changes an approved environmental or social constraint and watches the consequences. A future inhabitant may participate in production through AGENCY-001 once causal ownership is accepted. Player knowledge is not an automatic civilization skill. Progress is understanding and continuity, not accumulating mandatory research points.

The first release retains the existing culture system and makes its capabilities intelligible. Full industrial production, advanced technologies, interplanetary missions and unusual-law devices are expansion research. The release boundary remains RELEASE-001.

## 2. Existing implementation: source audit

The following statements describe inspected source, not independently executed experiments. Line references refer to the canonical SHA above. No current branch or test baseline was changed.

| Owner | Observed mechanism | Limitation / question |
| --- | --- | --- |
| `culture.js:9–43` NEEDS | Holding, grasping thresholds, intelligence, habitat, oxygen, diet, sociality and walking determine eligibility or quality. | A scalar grasp score is not a full manipulation task analysis. The air predicate has a default when air is undefined; audit where this value originates before interpreting it as a physical threshold. |
| `culture.js:46–390` SKILLS | Prerequisite graph, nominal research years, capability effects; alternative prerequisites can be arrays. Fire, vent craft, sea farming, currents and deep heat engines already differ. | Much of the structure is inspired by human history; nominal duration is not an observed time-to-discovery. |
| `culture.js:396–467` check/outlook/learnedQuality/effects | Eligibility explanation, reachability closure, weakest prerequisite quality and quality-scaled food/cold/attack benefits. | Reachable is not acquired, acquired is not deployed. Some known skills immediately affect aggregate quantities. |
| `sim.js:2327–2430` growCulture | Per-lineage learning, need-based choice, saved partial progress, local contacts, language, writing, population share, illness, individual makers and prior loss affect progress. New crafts start at a fraction of their attainable quality. | Choice/pace are model rules, not evidence that a technology physically works. Source comments and implemented coefficients must be checked separately. |
| `sim.js` learned ledger path within growCulture | Records skill ID, quality, prior learned-event links where retained, teaching, rediscovery and wits/social factors. | Some provenance is words or inferred contributor selection, not a verified experimental record of invention. Missing prior events are possible. |
| `tools.js:22–80` | Up to three uses; material, length, haft, edge and barb vary within allowed designs. Fitness trades off effectiveness and cost; workPower is bounded. | Design cost in fitness is not a manufacturing stock transaction. A tool card is not an inventory of individually fabricated tools. |
| `society.js:64–148` | Mineral extraction factors, material availability, recipes, supply and selection of settlement equipment. | Some production is already constrained; do not duplicate it. Audit all resource deductions and their actual units before extending the accounting. |
| `buildings.js` | Nine evolving architecture lines, resource/environment-based options, settlement house records and decay. | A rendered structure is not automatically an operational machine or a measured workshop. Reuse site history and material records. |
| `insight.js` (existing design baseline) | Skill status, prerequisite explanations, spread, history and why. | One existing inspector can support a richer capability adapter; no second technology database in the UI. |

Source-derived audit priorities: the comment near vent craft says no sea people reaches Industry, while a distinct `ventpower` skill has tier Industrial and an explicit food/attack effect. This is an example of why tiers, particular skill IDs and implemented capabilities must not be conflated. The `science` node requires philosophy and writing; terrestrial `industry` requires science, iron and wheel; `ventpower` instead requires science, currents and teeth. `clean` requires industry. Those are actual graph constraints, not an argument that these are the only possible technologies. Some comments describe 25% knowledge acceleration, while the inspected growCulture expression uses `1 + 0.1 * known.size`; record the implementation rather than silently reconciling it. No coefficient changes are requested.

Before new research, map existing direct effects, production systems, quality changes, learning eligibility, work eligibility (`canWork`), loss, transfer and ledgers. Trace actual call sites and save ownership. Source-only findings above are hypotheses for the baseline audit, not instructions to patch canonical code now.

## 3. A capability graph instead of an obligatory ladder

Extend the existing graph through an explicit adapter and eventual separately approved model-policy experiment. A technology family is a function to accomplish, not a compulsory set of milestones. Alternate implementations can serve the same function with different costs, operating environments and limitations. Do not use the total number of skills as a measure of intelligence, welfare or success.

Separate the following states:

- **Principle:** a modeled relationship or observation, whether or not anyone understands it.
- **Knowledge:** a community's retained understanding, its quality, supporting evidence and provenance.
- **Design:** a proposed or validated implementation, including task-specific requirements and tradeoffs.
- **Fabrication feasibility:** whether materials, energy, labor, equipment, permissions and suitable environmental conditions are available here and now.
- **Deployment:** actual completed and maintained assets, or a bounded aggregate service capacity derived from them.
- **Operation:** delivery of a useful function under current constraints, with measured availability and resource costs.
- **History:** discovery, transfer, improvement, loss, replacement, decommissioning and rediscovery, with coverage and uncertainty.

A group can know a principle without possessing a validated design; have a design without the equipment to make it; own equipment without the power or trained operators to use it; operate a service without being able to repair it locally. Knowledge and deployed assets may survive differently after isolation or disaster. These distinctions are fundamental to the gameplay, not decorative labels.

Represent alternatives as OR groups of requirement sets, with AND within one valid route. Include prerequisite evidence, task capability, resource access, tools/infrastructure, skill quality, labor, environmental context and supported law profile. All require explicit units or clearly dimensionless quantities. Use a tri-state result for unknown, failed and satisfied requirements. Never turn missing legacy data into a claim of capability or impossibility. No circular dependencies bootstrapping a first machine from itself; detect unreachable strongly connected components or provide a separately validated seed route. An imported tool can be operated or inspected where compatible without implying its manufacturing chain is known.

## 4. Anatomy, environment and alternative implementations

Use CULTURE-001's capability profile, not fixed species templates. Task predicates describe precision, force, reach, stabilization, repetitive work, sensing, communication, environmental tolerance, load-bearing and sustained cooperation. Each can be supported by a body, an already feasible fixture, a partner or a genuine tool. Unknown morphology fields stay unknown. A model can distinguish grasping a food item from manipulating a fragile component without making hands the sole route to technology.

| Function | Candidate implementations (not implemented guarantees) | Important constraints |
| --- | --- | --- |
| Cutting and shaping | Held stone/shell edge, stabilized tool, cooperative fixture | Grip, material, force, wear and replacement |
| Food preservation | Drying, temperature-controlled storage, suitable aquatic preservation | Food type, habitat, energy, storage losses |
| Transport | Roads and carriers, aquatic routes and currents, aerial carriers | Carrying capacity, terrain/medium, maintenance |
| Communication | Visual signals, sound, durable marks, relays | Range, medium, language, fidelity and access |
| Mechanical energy | Water/wind-driven work, heat conversion, current or gradient conversion | Available power source, equipment, conversion loss, duty cycle |
| Precision fabrication | Supported jigs, specialized workshops, coordinated manipulators | Tolerances, materials, skill, reliable equipment |
| Environmental protection | Shelter, pressure-compatible habitats, insulation | Exposure, maintenance, supply chain |

The listed routes are speculative gameplay hypotheses, not technical recipes or claims that any particular alien technology is feasible in reality. A model must show the resource and task feasibility before a route is accepted. A terrestrial people is not guaranteed combustion or metals; an aquatic people is not guaranteed access to suitable vents or fabrication; an aerial people is not guaranteed cheap heavy transport. Habitat and capability constraints can change over history, including environmental deterioration and changes in population composition.

Start with the existing land and sea paths. Do not add a new technology for every body part or all combinations. First demonstrate that alternative constraints produce understandable different outcomes in an isolated, matched test. Add one alternative implementation family only if the current model lacks a consequential path and the research proposal is separately approved.

## 5. Knowledge creation, learning and transmission

Reuse existing learning priorities, progress and culture effects as the compatibility baseline. In a later capability experiment, a research activity consumes bounded community attention, time and any explicitly modeled resources. The model selects among eligible activities based on actual needs, opportunity, existing understanding, competing demands and approved stochastic variation. A blocked or low-value project may stall. Switching projects preserves progress only under a declared memory/retention rule. Do not award discoveries merely because the player watches the laboratory or repeatedly opens an inspector.

Evidence can be an actual measured outcome, an observed design improvement, a retained event, a transmitted account or a hypothesis. The design should not imply the simulation tracks experiments that it does not represent. A model-defined research progress variable is not a laboratory notebook. Where the game only has a known skill, display that exactly; do not reconstruct fictional research workers as historical fact.

Transmission has a sender, recipient, source, opportunity, direction, fidelity and time. Language comprehension and access may limit transfer. A transmitted observation need not carry a complete design. Transfer of a physical asset is a separate accounted transaction. Independent discoveries should retain distinct provenance even if they reference the same principle ID. Partial knowledge, conflicting explanations and local adaptations can coexist. A shared principle can enable an alternative local implementation without copying a foreign art style or culture.

Knowledge decay should be tied to the particular modeled mechanism: loss of practitioners, records, sustained practice or institutional support. Recovering a remembered skill differs from developing it anew. A power outage interrupts operation, not necessarily knowledge. A surviving manual does not automatically repair a destroyed workshop. The existing memory, tellings and ledger systems supply historical context; MYSTERY-001 provides separate belief and truth rules. Never let a popular myth make a physical process work.

## 6. Production, supply, maintenance and useful services

CIV-001 owns the economy and resource units. Use its existing stocks/flows before proposing new units. Do not silently equate food-years, model cover, normalized goods, tonnes, energy units or time. A production process must state input quantities, output quantities, energy and work budget, conversion or loss, equipment and capacity, processing interval and owner. A process that uses resources in one settlement and produces in another needs the approved transfer contract. A recipe cannot consume the same unit twice because multiple settlements or habitat layers claim it.

One proposed experimental service contract: an operator allocates labor, an available power service and materials to maintain a bounded stock of equipment. Available service is the minimum of installed capacity, usable input flow, operator capacity and environmental uptime, with conversion losses declared. Installed assets may wear or be destroyed; work and parts restore them. Compare service output with model need, not a global tier. New output cannot create free energy or unaccounted material. Existing direct aggregate effects must be isolated in compatibility comparisons; do not grant both an old food multiplier and a replacement service benefit for the same mechanism without an explicit reviewed policy.

Illustrative accounting fixture, arbitrary game resource units (not a physical engineering model): a workshop starts with 12 units of one approved input; a batch reserves 5 and commits 4 into usable output plus 1 documented waste. Stock ends at 7; output increases by 4; waste increases by 1. If it cancels before any consumption, all 5 reservations are released. If interrupted after a partial commit, the consumed amount and products remain recorded; only unused reservations are released. A replayed completion ID cannot consume or deliver a second batch. Real resource categories and dimensions are deferred to R5.03. This example exercises transaction conservation, not the feasibility of a particular invention.

At planetary scale, aggregate facility capacities and production batches are enough. A visible machine, carrier or worker represents existing service state, not an additional source of output. Use actual site/structure identities from CIV-001. At local detail, label inferred appearances as reconstructions if no recorded design exists. Avoid per-component simulation of every object. If a device becomes individually causal, establish its asset ID, ownership, lifecycle and contribution to aggregate capacity before players can operate, destroy or transfer it.

## 7. Three hypothetical technological histories

These are fictional design fixtures for evaluating different routes, not scripted default species or predicted simulation outcomes.

**The Thalen — sheltered river settlements.** A terrestrial lineage uses a trunk-like manipulator and stable fixtures. Flooding motivates raised storage and better transport. A reliable water-driven service could become more valuable than a combustion process where fuel is scarce. Flood damage can interrupt the workshop even while its craft knowledge remains. A community adapts its structures rather than acquiring a higher civilization rank. The tests must establish that the source and site exist, the fixture can be manufactured, and the service consumes its inputs.

**The Neryth — deep and shoreline communities.** An independently evolved aquatic lineage develops food cultivation and communication through the existing sea paths. One future research branch studies conversion of available environmental gradients; another explores contact with a surface community to access incompatible operating conditions. They might know the same general energy-conversion principle as their neighbors yet operate different equipment. A disrupted trade route may make imported parts unavailable. A locally maintainable alternative can be valuable even with lower peak performance. Do not create a vent automatically or presume successful translation.

**The Sere — mobile aerial communities.** A hypothetical flying lineage transports lightweight goods between accessible sites. Distributed knowledge storage could be advantageous, while heavy construction and sustained precision tasks might require specialized ground facilities, cooperative fixtures or trading partners. Their mobility creates constraints as well as opportunities. The current simulation does not establish this full society; CULTURE-5/R5.07 must first establish habitat and mobility authority. This scenario is a later test of the same capability predicates, not a reason to build a separate civilization engine.

A fourth outcome must always remain possible: stable low-complexity communities, stalled research, or extinction before any of these paths. These are legitimate histories. Do not tune seeds to ensure every scenario succeeds or add unrecorded rescue mechanisms.

## 8. Technology across worlds and unusual laws

COSMOS-001 owns mission and travel chronology; COSMOS-002 owns persistent universe identity and committed history. A technology graph can make a mission feasible, but it cannot create one. Independent societies must decide to allocate resources, build and maintain payloads, launch when feasible and pay operating costs. Mission failure, abort, delayed arrival and successful delivery follow the approved transaction lifecycle. Remote observation and an actual physical visit are distinct. A civilization may develop astronomy without reaching orbit, orbit without establishing colonies, and probes without supporting biological passengers. No observer camera movement is a society's spacecraft journey.

A possible capability sequence is sensing and prediction, navigation, energy conversion, fabrication, environmental protection, communications and sustained transport. These are task dependencies and potential alternative routes, not a required calendar. Ordinary physics remains a complete game. Any advanced or speculative mechanism is separately justified by explicit model assumptions and costs. No faster-than-light promise, no actual vehicle design and no compulsory interstellar race.

MYSTERY-001 owns immutable universe-law profiles and the optional fictional Lattice. In an ordinary universe, the phenomenon is absent. In a passive profile, instruments or biological traits may detect a supported signal without granting free power. A later active profile requires explicit authority, energy/coupling limits and approved experiments. A society's belief is not a law manifest. Research UI cannot reveal hidden truth by listing locked exotic recipes. Use knowledge-gated disclosures and record uncertainty, failed predictions and null results.

Possible original visual technology families include luminous survey instruments, precision industrial field tools and ceremonial or defensive implements with luminous edges, if the applicable fictional law or ordinary alternative has a valid in-game design and deployment path. Their appearance should derive from the culture's recorded materials and functions, not imitate an existing franchise. No real construction recipe, real weapon optimization, or mandatory combat system is proposed. A rare device is not proof of a secret law unless the simulation has recorded valid evidence. Loss of maintenance or energy can stop a device even where its principle is known. None of this is authorized as part of first release.

## 9. Player-facing technology atlas

Use UX-001's contextual panels and the shared Discovery Atlas; extend existing `insight.tech` and `spread` adapters rather than introduce a competing history store. Start with the actual current fields: known, learning, reachable, blocked, quality, explanation and retained history. Present a compact function card, with expandable technical detail and source links to the Chronicle. Distinguish unavailable evidence from an actual blocked prerequisite. Never show a deployment checkmark simply because a skill exists.

Proposed future card for one fictional coastal community:

- Function: supply dependable mechanical work.
- Known: recorded conversion principle; quality shown only if modeled.
- Candidate designs: two routes with distinct requirements.
- Local operation: one workshop supplies a limited service; another design is not buildable with current supplies.
- Current constraint: imported replacement material unavailable (only if the transaction record establishes it).
- History: discovery record, original source, later adaptation and recorded interruption.
- Next observation: inspect the actual facility or compare with a neighboring community.

This card is illustrative, not a report about a game fixture. In the first release, fields without supporting state should be omitted or explicitly marked not modeled. Make graph navigation keyboard-accessible, allow search by function and community, and retain selected context across panels. No mandatory technology map as the primary HUD. Comparison presents relevant constraints and actual services side by side, not a ranking of peoples.

A player can bookmark a tool design, follow a learned-event reference, visit an associated site and compare recorded history. A model-owned asset may have changed, disappeared or become inaccessible when revisited. Do not recreate the old design as an actual current asset just to satisfy a bookmark. Historical reconstructions and surviving assets have separate labels. Use CHRONICLE-001 retention rules for gaps in invention history. The observer cannot spend culture resources or accelerate research by opening the card. Existing interventions remain governed by AGENCY-001 and recorded as such.

## 10. Authority, scheduling and persistence

Establish explicit lineage, people, polity, settlement, design, facility, production transaction and knowledge reference scopes under MASTER-001 and R5.01. People and species cannot share one identifier just because the legacy code uses lineage skill records. Map existing IDs through a read-only adapter before an approved migration. Do not split a culture simply because its design changes. Cultural splits and biological splits remain different events. Knowledge ownership and operational custody are separate; a traded object can survive a former owner.

Use approved model epochs and transaction barriers, never rendering frames or wall time. For deep time, declare how batch approximation handles input scarcity, completion timing, wear, interruptions, transfer and changing constraints. Compare against bounded exact stepping on test fixtures. If approximation would consume nonexistent inputs or duplicate output, stop the transition and report unresolved debt. Calendar year, deep-time coordinate and actual completion step are separate fields. No invented fine-grained timestamps for coarse intervals. A device must not be used before its modeled completion time.

Deterministic selection uses approved model RNG; presentation variation uses private streams. Opening a card, filtering the graph, scrolling history, zooming into a workshop and repeating a query cannot change the authoritative world. Preserve exact save/resume, mid-step progress and committed transactions through the accepted save protocol. Do not alter SAVE_VERSION or reference hashes without separately approved implementation and migration review. Legacy unknowns remain unknown. An archived invention record may outlive actual equipment without resurrecting the device.

Bound graph size, active designs per function, facility aggregates, queue sizes, retained evidence and UI caches. Establish budgets through measured prototypes before ratifying numeric caps. Keep only meaningful changes and approved summaries; ledger links may be missing. A derived cache can be discarded; an authoritative transaction cannot. Benchmark isolated feature costs and integrated costs separately on native hardware. Never use a cloud screenshot as a performance result.

## 11. Development checkpoints and existing roadmap mapping

Every checkpoint is a proposed gated increment within the integrated roadmap, not a new parallel track or authorization. Current priority remains completing independently accepted rendering, performance and first-session work.

| Checkpoint | Existing package | Deliverable and stop rule |
| --- | --- | --- |
| TECH-0 | R1.08 / R3.01 | Inventory skill effects, eligibility, resource constraints, source identity, time, provenance, known gaps. Stop if authority or units cannot be mapped. |
| TECH-1 | R5.02 (existing inspector foundations R1.10) | Read-only compare actual land/sea knowledge and constraints; no inferred assets. Stop on state mutation or misleading status. |
| TECH-2 | R3.01 / R5.02 | Matched baseline research using existing skill/need/transfer switches and logged outcomes. Separate independent origins, contact, seeds and intervention. Keep null results. |
| TECH-3 | R5.03 / R5.05 | One alternative production/service capability with explicit costs, bounded graph and transactions. Isolated compatibility experiment only. Stop on conservation, duplicate benefits or replay failure. |
| TECH-4 | R5.04 / R5.05 | Directional knowledge transfer, loss, repair and rediscovery in controlled communities. Stop on unearned knowledge or unexplained asset creation. |
| TECH-5 | R5.06 / R5.09 | Represent actual supported designs and facilities; inspect recorded history, evaluate independent playtest and integrated gates. No unsupported causal machines. |
| TECH-6 | R6.02 / R6.03 | One bounded autonomous mission capability and supply chain; separate mission authority and approved chronology. Stop on free arrivals or duplicate cargo. |
| TECH-7 | R7.02 / R7.04 / R7.05 / R7.06 | Optional fictional-law instruments and separately approved active coupling, ordinary-world controls and no spoilers. Stop on unsupported energy, truth leakage or forced discoveries. |

Recommended research order: baseline comparison first, one alternative family second, contact and supply disruption third. Do not try to model all industry, electricity, transport, scientific research and advanced devices at once. A useful negative result can close a research question without justifying a new feature. No implementation assignment is made by this publication.

## 12. Proposed verification matrix (not executed)

Register exact source SHA, scenario seed, policy, controls, epoch, environment, resource units, endpoint definitions, approved tolerances, raw records and separate verdicts before tests. Use EMERGENCE-001's evidence ladder; matched controls and independent endpoint extraction; preserve failures. Proposed scenarios below are not ratified numerical acceptance thresholds.

| ID | Scenario | Required observation / invariant |
| --- | --- | --- |
| T01 | Legacy known skill, no asset record | Inspector says known, deployment unknown/not modeled; never fabricates facility. |
| T02 | Compare original land/sea reachability | Reports real prerequisites and quality; distinguishes Industrial tier from `industry` ID. |
| T03 | Missing capability field | Unknown not silently zero or satisfied. |
| T04 | Alternative prerequisite route | Eligible only if complete AND set satisfied; inactive route adds no benefit. |
| T05 | Circular tool requirements | Unreachable without valid seed; no free bootstrap. |
| T06 | Equal need, differing anatomy | Record actual eligibility differences; no universal successful invention expectation. |
| T07 | Isolated same principle discoveries | Distinct provenance, no inferred contact. |
| T08 | Need and research reprioritization | Progress and switch policy match source/approved model; no observation bonus. |
| T09 | Low-quality craft | Benefits and requirements follow approved quality rule, not maximum tier. |
| T10 | Known design, absent supplies | Fabrication blocked; no new asset or output. |
| T11 | Reservation, commit and waste | Explicit balanced quantities; no negative stock. |
| T12 | Cancellation and duplicate completion | Release only unused reservations; completion idempotent. |
| T13 | Supply disruption | Service declines if relevant inputs absent; knowledge not automatically erased. |
| T14 | Imported equipment | Operation and manufacture evaluated separately; no free knowledge. |
| T15 | No-contact control | No knowledge transfer without supported evidence/opportunity. |
| T16 | Asymmetric translation/access | Directional transfer and limitations, no automatic parity. |
| T17 | Knowledge loss, surviving asset | Asset may persist; maintenance ability checked separately. |
| T18 | Rediscovery after historical loss | Prior knowledge/provenance retained or honestly unknown; no fabricated link. |
| T19 | Deep-time vs exact stepping | Declared approximation error and conservation; no use before completion. |
| T20 | Save mid-production and resume | Same approved authoritative outcome and no duplicate transaction. |
| T21 | Read-only inspector and rendered facility | Authoritative fingerprint/RNG unchanged; reconstructed appearance not production. |
| T22 | Orbital mission capability and failure | No automatic launch, reserve/account resources, preserve valid chronology. |
| T23 | Ordinary, passive and approved active law controls | No absent-law effect, passive free power or unauthorized coupling; no spoiler leakage. |
| T24 | Long-horizon varied seeds and player evaluation | Record stalls, loss, alternatives and nulls; players understand why functions are available, blocked or unknown; separate native cost and UX verdicts. |

## 13. Director decisions, risks and non-goals

Recommended choices: preserve the existing skill graph for the first release; treat it as a compatibility baseline rather than an unquestionable scientific theory. Make R5.05 the owner of the new capability experiment. Use one ordinary energy or production service first, with a genuinely different land/sea implementation where feasible. Keep unusual-law technology gated to MYSTERY and independent mission development gated to COSMOS. No universal technological score, compulsory advancement, scripted species-specific destiny or guaranteed spaceflight. Avoid manufacturing simulators that require the player to micromanage every supply chain. Keep original visual identity and naming.

Risks: graph explosion, mutually circular prerequisites, direct-effect double counting, unknown units, conflated biological/cultural identity, unrealistic physics claims, retroactive invented invention histories, technology-driven homogenization, hidden-law spoilers, save growth and CPU cost. Mitigate with a narrow experiment, explicit ownership, fixed compatibility policy, bounded service representation and separate verification. If the intended player benefit is not observable after an accepted implementation, prefer improving explanation or presentation over adding another model subsystem.

No scientific literature review, real-world engineering design, runtime test, benchmark, game code change, repository modification, threshold re-cut, save migration or integration was performed for this specification. Sources inspected: canonical culture.js, sim.js growCulture, tools.js, buildings.js and society.js; local design library sections cited in the reference header (CULTURE, CIV, EC, COSMOS, MYSTERY, MASTER and ROADMAP sections reopened). Read-only source findings are not independently executed defects. The design assumes a future approved resource accounting contract and independent societies; these are dependencies, not delivered capabilities. Any route involving unusual physical laws is explicitly fictional. Publication only preserves the proposal. Director approval, implementation, independent evidence review and integration authorization remain distinct.
