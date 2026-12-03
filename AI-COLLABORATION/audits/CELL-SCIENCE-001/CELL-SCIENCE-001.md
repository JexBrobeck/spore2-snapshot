# CELL-SCIENCE-001 — Biological foundations for an independent cell stage

**Assignment:** G-A10 | **Author:** GPT-6.2, Independent Auditor | **Date:** 2026-12-03

**Scope:** Research brief for DESIGN-CELL-STAGE-001; no design decision, implementation, host use, reference re-cut, or protected state change. Canonical implementation inspected at `5011a3c`; director concept and directives at `a5ac778` (full SHA `a5ac77827ab38646ca54d12b9e854f3b1c50c9de`).

## 1. Executive findings

1. Nutrition provides selection pressures, not a universal taxonomic decision rule. A lineage's inherited machinery, sustained ecology, ancestry and developmental organization matter. The three game categories should be described as functional Earth-inspired analogues, not actual phylogenetic kingdoms of every alien biosphere.
2. There is no universal cell count at which a colony becomes an organism. Persistent cohesion, coordinated function, reliable group reproduction and resource transport are biologically meaningful transitions. Specialization is a distinct later milestone, not a prerequisite for every multicellular organism.
3. Cell parts should have independently defensible functions and tradeoffs. Remove the scientific implication that wall colour or an eyespot determines kingdom; distinguish extracellular digestion from nutrient transport and phototaxis from photosynthetic machinery.
4. The director's one-cell-to-colony progression can be supported by evidence from volvocine algae, choanoflagellates, social amoebae and experimental yeast. These are examples of distinct routes, not a historical ladder or direct ancestors of one another.
5. All proposed thresholds are calibration hypotheses. No numerical commitment or exit rule is authorized by this document.

## 2. What our current game actually does

Source: [cells.js at 5011a3c](https://github.com/JexBrobeck/spore2-snapshot/blob/5011a3c/cells.js).

| Location | Existing behavior | Scientific disposition |
|---|---|---|
| 24–131 | Organelle list, point costs, upkeep, maxima | Functional abstraction generally useful; individual claims need correction below. |
| 136 | `COLONY_GOAL = 10`, explicitly attributed to Planetary Life | No biological justification established; replace via an authorized independent calibration, not an arbitrary substitute. Preserve provenance comment in historical record. |
| 140–164 | Energy, oxygen, locomotion, ingestion and adhesion traits | Useful framework, but several binary and numerical rules are gameplay approximations. |
| 167–190 | ECM => animal; wall + chloroplast + eyespot => plant; wall without chloroplast => fungus | Retire as classification logic. Nutritional strategy, inherited traits and developmental behavior should be assessed separately. |

The director concept is in [DESIGN-CELL-STAGE-001](https://github.com/JexBrobeck/spore2-snapshot/blob/a5ac778/AI-COLLABORATION/director/CLAUDE-001/DESIGN-CELL-STAGE-001.md). Its owner-approved pillars are one cell then colony; strong carry-over; kingdom emerging from feeding. The following research clarifies these pillars without overriding them.

## 3. Energy acquisition and trophic identity

| Strategy | Biology | Defensible game representation | Misleading inference to avoid |
|---|---|---|---|
| Phototrophy | Light supplies energy; oxygenic photosynthesis typically fixes inorganic carbon into organic compounds. | Light field, photochemical capacity, carbon/nutrient availability, damage or maintenance tradeoffs. | Sunlight is a meal, or supplies all nutrients; every photosynthetic lineage is a plant. |
| Osmotrophy | Uptake of dissolved compounds across a membrane; extracellular enzymes may first digest complex material (saprotrophy). | Dissolved organic resource field, transport capacity, optional secretion/digestion, local depletion. | Golgi itself absorbs food; every absorber is a fungus; absorption of mineral nutrients is an alternative to photosynthesis. |
| Phagotrophy | Ingestion of particulate food or prey followed by digestion; widespread among protists. | Encounter, capture and digestive throughput; costs and prey-size limits. | Every engulfing cell is an animal; only wall-less cells can feed in any possible manner. |
| Mixotrophy | Organisms combine nutritional modes, sometimes acquiring photosynthetic organelles or symbionts from prey. | Multiple functional capabilities simultaneously active, with resource-dependent advantages and costs. | Mixed nutrition is a failed or transitional kingdom; dominance must inevitably resolve. |
| Chemolithoautotrophy (additional distinction) | Energy from chemical reactions can support carbon fixation without light. Vent bacteria and archaea are important examples. | If separately authorized, microbial resource production or symbiotic support in dark chemical-rich habitats. | Heat itself is food; every vent-fed cell is a fungus. |

Sources: [S1], [S2], [S3], [S4]. Phototrophy is an energy category; autotrophy concerns carbon source. For a simplified meter, define categories explicitly as contributions to assimilated usable energy from modeled processes, not counts of meals or all molecules transported. Do not count mineral uptake as energy. Sunlight still requires nutrients and suitable chemistry. Some phototrophs use light for energy and obtain organic carbon elsewhere; an Earth-like model need not implement all possibilities to label its simplification honestly.

### 3.1 Commitment without teleology

Natural selection acts across generations on heritable variation; cells do not choose a kingdom because they have repeatedly eaten one kind of food. Photosynthetic plastids were acquired through endosymbiosis, involving integration over evolutionary time [S4]. Fungi are a phylogenetic group, usually osmotrophic with chitin-containing walls, not all organisms that absorb nutrients [S5]. Animals and fungi share closer ancestry with each other than with land plants; choanoflagellates are living relatives of animals, not living animal ancestors [S6], [S7].

The concept's proposed feeding-history readout can describe realized ecology. A separate heritable capability profile describes what descendants can do. A sustained strategy, heritable machinery and stable lineage history could together justify a game-specific commitment event. This is an analogy to specialization, not a claim that ecological dominance alone causes speciation or taxonomic membership. A reversible mixed feeding state is scientifically defensible. If the director requires commitment before stage exit, disclose that as a gameplay constraint.

### 3.2 Candidate measurements, not adopted rules

For each source j, accumulate actual net assimilated usable energy A_j over a documented window or across generations. Define share s_j=A_j/sum(A). No share if the denominator is zero; starvation is not a diet. Specify how costs are allocated or use gross assimilated energy and track maintenance separately. A lifetime total alone may trap a lineage in its initial strategy; a rolling or exponentially weighted history plus minimum observation count can respond to environmental change. Do not allow a single large meal or brief light exposure to permanently classify a lineage. Candidate designs can compare energy shares to inherited capability and persistent reproduction under the relevant environment. Hysteresis or a dwell window is a plausible way to prevent oscillatory UI labels, but its values are not a biological constant.

Example explanatory language: “This lineage obtained most of its usable energy from light over several generations and inherited functioning photosynthetic machinery.” The ledger should record actual measured values, exposure interval, traits and transition time, not invented numbers or retrospective rationalization. Avoid “7 in 10 meals were sunlight.”

## 4. Multicellularity: comparative evidence

| Model | Group formation | Development / specialization | What it supports | What it does not establish |
|---|---|---|---|---|
| Volvocine green algae | Clonal colonies, ordered cells in shared matrix | Small undifferentiated colonies; some larger forms partition motility and reproduction | Size, motility and transport can create advantages for division of labor | A universal 10-, 32- or 64-cell transition |
| Salpingoeca rosetta (choanoflagellate) | Daughter cells stay associated; extracellular matrix organizes rosettes; bacterial chemical cues influence development | Reproducible colony geometry | Cohesion, development, environmental signaling | All colonies already have animal tissues or require identical adhesion molecules |
| Dictyostelium discoideum (social amoeba) | Starving amoebae aggregate rather than simply remain after division | Coordinated slug, spore/stalk differentiation, dispersal | Collective survival strategy and costly group-benefiting roles | Slime moulds are fungi, or aggregation is identical to clonal growth |
| Snowflake yeast (Saccharomyces cerevisiae experiments) | Incomplete separation after division generates clonal branches | Group reproduction by fracture; mechanical packing and nutrient access constrain size | Reproduction of multicellular groups, selection on geometry and viability | Laboratory selection replicates the origin of fungi or establishes a general oxygen threshold |

Evidence: [S8]–[S15]. Modern examples are comparative analogues. Multicellularity evolved repeatedly and can be facultative, simple, complex or lost again [S6], [S16]. Clonal development can reduce conflicts between unrelated cells; aggregation is another genuine route and has different conflict-control needs [S17].

### 4.1 Why size alone fails

Volvocine examples include four-cell groups, eight-cell Gonium, undifferentiated 32-cell Eudorina, and differentiated forms with much larger or varying sizes [S8], [S9]. A mathematical analysis found a typical 32–64-cell minimum for irreversible somatic differentiation under its modeled assumptions [S10]; this is not a biological law and does not apply to simple multicellularity or every lineage. The range is an empirical/theoretical anchor for experiment design only.

Snowflake yeast experiments found that altered cell shape and entangled branches permitted much larger clusters under selection [S14]. The relevant limits were mechanical and metabolic rather than an invariant number. Resource limitation depends on architecture and environment. For a compact roughly spherical cluster of similar cells, surface area scales approximately as N^(2/3) and volume as N. Exposed surface per cell therefore scales as N^(-1/3). Open, hollow, filamentous and branched groups differ from this assumption. Diffusion time scales roughly as distance squared divided by diffusivity; this is a physical rationale for measuring interior access, not a mandate to implement a full diffusion solver.

### 4.2 Distinct milestones for director evaluation

| Milestone | Observable evidence | Scientific interpretation |
|---|---|---|
| Colony formation | Daughter cells remain connected after division; connected group persists | Simple multicellular association. No minimum beyond a plurality of connected cells for this label. |
| Collective viability | Group maintains energy and nutrient balance, survives environmental stress, functions coherently | Integration rather than mere visual clustering. |
| Group reproduction | Viable offspring group or propagule can regenerate its form; lineage continuity retained | Reproduction at the group level. |
| Functional differentiation | Persistent distinct roles produce measurable benefit or tradeoff; not merely two coloured cells | Division of labor, which may be reversible or irreversible. |
| Stage hand-off | Colony is sufficiently stable and represented by downstream engine | Game-specific transition, not proof of taxonomic identity or complex tissue. |

A calibration candidate may compare several cell-number checkpoints (e.g. 8, 16, 32, 64) with the functional milestones above. These are illustrative powers-of-two checkpoints from clonal division, NOT chosen release thresholds. A director could instead use an adaptive functional gate with a modest count floor for usability. Test both open and compact colony geometry and each nutritional trajectory; compare median and tail time to exit, failure modes, diversity, meaningful choices and gameplay readability. Do not select a number merely to differ from 10. If requiring two roles at exit, label that as a deliberate game progression rule rather than the definition of multicellularity.

## 5. Parts audit and scientifically plausible tradeoffs

| Current part / potential capability | Defensible function | Qualification / correction |
|---|---|---|
| Chloroplast / light-harvesting system | Capture light and drive photosynthetic metabolism; inherited plastid | Plastids have endosymbiotic origin; not acquired simply by dwelling in sunlight. Light, carbon and nutrients matter. [S4] |
| Eyespot | Directional light sensing with photoreceptors and motility coupling | Not required for photosynthesis or plant identity; can avoid excessive light as well as seek it. [S18] |
| Flagellum | Eukaryotic motility, fluid flow and sensing in some lineages | ATP and maintenance costs; bacterial flagella are evolutionarily distinct. No animal-only association. [S18] |
| Cilia | Swimming and generating feeding currents | Energy cost, local flow and coordination; cilia and eukaryotic flagella are related structures. [S18] |
| Cell wall | Shape, mechanical protection and resistance to osmotic stress | Composition varies: cellulose in many plants/algae, chitin in many fungi. Not intrinsically green; rigid walls can constrain engulfment, not a universal kingdom switch. [S5] |
| ECM | Secreted extracellular material providing scaffold and organization | Not a skin-coloured organelle; not exclusive to animals; compatible with varied cell surfaces. [S11], [S12] |
| Adhesion / retained division | Connect cells, allow clonal group formation | Not universally dependent on a pre-existing wall or ECM; retention can result from incomplete separation; cohesion is not sufficient for differentiation. [S12], [S13] |
| Extrusomes | Discharge structures for defense, prey capture or other functions | Trichocysts and toxicysts are different; not every discharge is a toxin. Model a limited, energetic secretion/discharge function. [S19] |
| Mitochondria | Cellular respiration and metabolism in eukaryotes | Oxygen response depends on conditions and lineage; 1% atmospheric O2 and +60% per organelle are game values. Eukaryogenesis is not origin of all life. [S20] |
| Vacuoles | Storage, digestion or osmotic regulation depending on type | Avoid treating all vacuoles as generic energy tanks; distinguish function where useful. |
| Lysosomes / food vacuoles | Intracellular digestion | Engulfment requires membrane/cytoskeletal machinery, not lysosomes alone. |
| Golgi / secretion and uptake | Processing and trafficking secreted molecules | Membrane transporters perform uptake; extracellular enzymes break down material. Distinguish secretion from absorption. [S2] |
| Centrioles / cytoskeleton | Organize microtubules in many eukaryotes; assist division and motility | Many eukaryotes divide without canonical centrioles. A fixed 25% division discount is balance, not an observed universal effect. |

The last four basic organelle entries are conceptual cell-biology guardrails; this brief is not a comprehensive comparative organelle review. Parts can be compressed into understandable abilities so long as the UI does not claim literal evolutionary or quantitative accuracy. The current game already assumes a complex eukaryote-like cell. If the director wants true abiogenesis or early prokaryotic gameplay, that is a separate scope decision. [S20]

## 6. Carry-over: scientific and audit requirements

The director's strong carry-over pillar is well supported as a design analogy to inherited structures and developmental constraints. The following are candidate mapping principles, not a schema specification.

| Evidence at hand-off | Candidate downstream meaning | Guardrail |
|---|---|---|
| Photosynthetic, digestive and absorptive capabilities | Initial energy acquisition and maintenance traits | Preserve mixed capability where downstream schema allows; do not silently erase an earned trait. |
| Surface and secreted structures | Structural support/protection and exchange costs | Not a taxonomic switch. |
| Locomotion and light/chemical sensing | Movement, sensory capacities, habitat response | Not instant eyes, legs or brains. |
| Role allocations and inherited developmental program | Starting functional investment in a simple multicellular body | Cell job ratios are not literally differentiated organ tissue percentages. |
| Habitat exposure and viability | Initial preferences, tolerance ranges | Occupied environment is not proof of an inherited optimum; distinguish measured exposure from evolved tolerance. |
| Colony cohesion and reproduction | Persistent lineage and group-level developmental competence | No duplicate founder or orphan ancestry. |
| Transition cause | Ledger explanation with measured values, traits and time | Record at transition; do not reconstruct after the fact. |

If the existing plant/fungus/animal schema cannot preserve a mixed lineage, the director must explicitly choose a compatibility strategy. No migration or default may silently alter existing saved worlds. World-generated rival lineages should obey the same rule as the player if their founding is in scope. Stage death, skip behavior and pacing remain owner decisions.

## 7. Suggested qualification questions for a later authorized spec

These are research-derived tests, not work authorization or a chosen tuning policy.

| ID | Claim to test |
|---|---|
| CS-01 | Phototroph with functioning light-harvesting machinery but no eyespot can sustain photosynthetic growth when resources permit. |
| CS-02 | Photosynthesis cannot produce biomass indefinitely with missing required nutrients; dark conditions reduce light-derived gain. |
| CS-03 | Dissolved nutrient uptake and extracellular digestion are distinct; mineral uptake is not counted as trophic energy. |
| CS-04 | Mixed strategy can persist; fluctuating resources do not create rapid classification oscillation; starvation cannot cause false commitment. |
| CS-05 | A single feeding event, cosmetic coat or eyespot change is insufficient to determine lineage identity. |
| CS-06 | Colony cohesion depends on retained connections, not merely cell count or closeness; disconnected groups cannot be counted as one. |
| CS-07 | Viable differentiated roles must have a measured effect and tradeoff; an assigned label alone is insufficient. |
| CS-08 | Compact and open geometries have different resource-access constraints; thresholds remain meaningful for each feeding strategy. |
| CS-09 | Same seed, initial state and actions yield identical commitment and transition record; observation and cosmetic RNG cannot influence results. |
| CS-10 | Save/reload across commitment or hand-off preserves traits, provenance, developmental state, RNG and future trajectory; no duplicate founder. |
| CS-11 | Carry-over explanation agrees with the actual resulting lineage, and failure/skip paths are explicit. |
| CS-12 | No reference expectation changes outside REF-POLICY-001; candidate numerical rules are separately approved and calibrated. |

Suggested independent experiment dimensions: feeding strategies and fluctuating habitats; light/dark and dissolved resource availability; oxygen conditions; connected versus fragmented clusters; compact versus open geometry; several candidate size checkpoints; stable versus transient specialization. Record actual step counts, simulated time, player input counts, success rate, failure cause, energy budget, lineage survival and determinism. No target values are selected here.

## 8. Scientific wording cautions for the concept

- “First thing on this world that wants anything” is evocative fiction, not a biological claim about consciousness or the first organism. The existing stage represents a complex cell, not first life.
- “Parts are earned” can be a mutation/selection gameplay abstraction. Do not imply that nutritional use creates a targeted inherited mutation or that a cell intentionally evolves a plastid.
- “Kingdom commitment” can be a stable game classification, not a statement that actual taxonomic lineages are defined solely by recent diet.
- “Two jobs” can be a meaningful downstream gameplay requirement, but simple multicellularity exists without differentiated jobs.
- “Plant-like” should not require an eyespot; “fungus-like” should not require a green wall; “animal-like” should not require exclusive engulfing.
- The terms and visual expression should be independently authored; the existing historical attribution remains intact.

## 9. Sources

All references below are public scientific or institutional material. Primary studies, scholarly reviews and a textbook chapter are used for different claims; model-specific conclusions are not generalized beyond their evidence.

- **S1** — Mitra et al. (2016), *Defining Planktonic Protist Functional Groups on Mechanisms for Energy and Nutrient Acquisition: Incorporation of Diverse Mixotrophic Strategies*. [PubMed 26927496](https://pubmed.ncbi.nlm.nih.gov/26927496/).
- **S2** — *Not a Lost Art: A Practical Guide to Key Techniques and Recent Innovations in Protist Culturing*. [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC13768787/). Nutrition definitions, osmotrophy versus saprotrophy.
- **S3** — NOAA Ocean Exploration, *What is the difference between photosynthesis and chemosynthesis?* [Institutional source](https://oceanexplorer.noaa.gov/ocean-fact/photochemo/).
- **S4** — Reyes-Prieto et al. (2007), *The Origin and Establishment of the Plastid in Algae and Plants*. [DOI](https://doi.org/10.1146/annurev.genet.41.110306.130134); *Genomics-Informed Insights into Endosymbiotic Organelle Evolution in Photosynthetic Eukaryotes* (2018), [PubMed](https://pubmed.ncbi.nlm.nih.gov/29489396/).
- **S5** — *Fungal evolution: major ecological adaptations and evolutionary transitions* (2019), [PubMed 31021528](https://pubmed.ncbi.nlm.nih.gov/31021528/); *Fungal evolution: diversity, taxonomy and phylogeny of the Fungi*, [DOI](https://doi.org/10.1111/brv.12550).
- **S6** — Knoll (2011), *The Multiple Origins of Complex Multicellularity*. [DOI](https://doi.org/10.1146/annurev.earth.031208.100209).
- **S7** — *A molecular timescale of eukaryote evolution and the rise of complex multicellular life* (2004), [PubMed 15005799](https://pubmed.ncbi.nlm.nih.gov/15005799/). Used for relationships, not dates.
- **S8** — Solari et al. (2006), *Multicellularity and the functional interdependence of motility and molecular transport*. [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC1360517/).
- **S9** — *The Genetics of Fitness Reorganization during the Transition to Multicellularity: The Volvocine regA-like Family as a Model* (2023). [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC10137558/).
- **S10** — *Evolution of irreversible somatic differentiation* (2021). [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC8514237/).
- **S11** — Alegado/King research group, *Bacterial lipids activate, synergize, and inhibit a developmental switch in choanoflagellates* (2016). [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC4948368/).
- **S12** — *Biophysical principles of choanoflagellate self-organization* (2020), [PubMed](https://pubmed.ncbi.nlm.nih.gov/31896587/); *The rosetteless gene controls development in the choanoflagellate S. rosetta* (2014), [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC4381721/).
- **S13** — Ratcliff et al. (2012), *Experimental evolution of multicellularity*, [PubMed](https://pubmed.ncbi.nlm.nih.gov/22307617/); *Origins of multicellular evolvability in snowflake yeast*, [PubMed](https://pubmed.ncbi.nlm.nih.gov/25600558/).
- **S14** — *De novo evolution of macroscopic multicellularity* (2023), [Nature](https://www.nature.com/articles/s41586-023-06052-1); *Cellular packing, mechanical stress and the evolution of multicellularity*, [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC6853058/).
- **S15** — *An evolutionarily significant unicellular strategy in response to starvation stress in Dictyostelium social amoebae* (2014), [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC4184345/); *Developmental Commitment in Dictyostelium discoideum* (2007), [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC2168402/).
- **S16** — *The many roads to and from multicellularity* (2020), [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC7289717/).
- **S17** — *Group formation, relatedness, and the evolution of multicellularity* (2013), [PubMed](https://pubmed.ncbi.nlm.nih.gov/23746639/).
- **S18** — *Chlamydomonas as a model system to study cilia and flagella using genetics, biochemistry, and microscopy* (2024), [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC11169674/); *Photoreception in Phytoplankton*, [Full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC5895077/).
- **S19** — *Protrichocysts: a hybrid defense extrusive organelle bridging mechanical projection and chemical secretion in ciliates*, [Article](https://www.sciencedirect.com/science/article/pii/S2666517425001981).
- **S20** — *The emerging view on the origin and early evolution of eukaryotic cells* (2024), [Nature](https://www.nature.com/articles/s41586-024-07677-6).

## 10. Disposition and limitations

Research delivered. No universal numeric threshold or kingdom-commitment threshold established by biology. The candidate measurement and acceptance ideas are recommendations only; they are not a director specification. This is a targeted literature brief, not a systematic review or a new empirical biological study. Some sources were reviewed at abstract/search-excerpt level. No simulations, cell-stage playtests, benchmarks, repository writes or host use occurred. Neither source code nor reference policy was changed. The existing cell-stage behavior was examined selectively, not exhaustively audited for implementation defects. The biology of alien life remains speculative; Earth analogues motivate abstractions without predicting all possible biospheres.

Next authority: director evaluates concept, obtains outstanding owner decisions, defines explicit numerical calibration and save/lineage hand-off requirements, and separately authorizes a spec. FRONTDOOR qualification is unaffected.
