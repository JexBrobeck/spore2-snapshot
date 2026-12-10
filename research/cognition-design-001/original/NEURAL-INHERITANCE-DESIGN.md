# COGNITION-DESIGN-001 — Inheritance, development and continuity
**Draft / research only — 2026-12-09.** No new production requirements or implementation authorization.

## 1. Current source anchors and risk
- `sim.js:2241–2251`: lineage brain derives from a parent or template; `3630–3675`: local fitness trials select changed lineage weights. Existing fixed-topology weights are not a general two-parent developmental genotype.
- `closeup.js:278` creates a brain from a parent/lineage source, while `:800–802` and `:1197–1205` contain paths for locally successful variants to influence lineage weights. This does not prove that every invocation is authoritative; current observation-purity gates must remain in force.
- `persons.js:64–115` uses forward evaluation of individual and lineage brains for decisions; `lives.js:38–48` stores followed-life brains rounded to four decimals. The latter is not a bit-exact neural persistence contract for future stateful minds.
- Production anatomy couples brain level and sensory availability (`sim.js:329–442`); `culture.js` uses `wits` gates. Architectural change cannot silently redefine skill eligibility or replace saved lineage identity. No new save format proposed in this batch.

[Source: production pin 4dc39a8](https://github.com/JexBrobeck/spore2-snapshot/tree/4dc39a8). These are inspected source anchors, not newly executed behavior tests.

## 2. Separate objects and their authority
| Object | Contents | Mutation boundary |
|---|---|---|
| Inherited genome | Stable ancestry/circuit identifiers, weights, development parameters, plasticity predispositions | Birth/reproduction and explicit evolutionary transition only |
| Developed phenotype | Architecture/active topology, sensory and effector mappings | Recorded developmental events; not viewport changes |
| Runtime neural state | Recurrent activations, attention state, evaluation counter | Authoritative fixed-step cognitive transaction |
| Acquired individual knowledge | Observed facts, associations, skills, learned parameters/deltas | Experience or teaching, with source/time provenance |
| Neural integrity | Injury, illness, impairment/recovery state | Recorded health events; never accidental hereditary rewrite |
| Cultural record | Transmitted knowledge, traditions, communication conventions | Actual transmission/retention events |

A render/inspection adapter consumes a snapshot. It must not mutate authoritative neural state or advance a world RNG. Existing illustrative close-up brains must not be mistaken for persistent individuals. Explicit follow/roleplay may be declared actions under existing contracts, never covert evolutionary selection. Promotion/demotion at simulation LOD preserves identity, knowledge and recorded injury; no extra survival, learning or reproduction chances because a player looks. Aggregated populations may require bounded statistical approximations; do not promise exact individual trajectories for unrepresented creatures. Prove observable outcomes and fidelity within separately specified tolerances. Never invent a specific historical individual retroactively from a population aggregate and claim continuous memory.

## 3. Recombination counterexample and candidate strategies
Neural hidden-unit order is not itself a function. Two equivalent parents can encode the same computation in different array slots. In `known_answer_fixtures.py`, swapping two hidden units and their output weights preserves behavior. Direct positional averaging cancels both output weights; aligned averaging restores the original function. A second fixture permutes three recurrent units across both matrix axes, state and masks; equivalent behavior persists through lesion transitions to numerical tolerance. These are constructed counterexamples, not evidence that any crossover scheme improves evolved fitness.

NEAT's historical markings provide an established example of tracking structural ancestry for crossover. Do not adopt all of NEAT or call its computational "speciation" biological speciation. Source: Stanley & Miikkulainen, 2002, [Evolving Neural Networks through Augmenting Topologies](https://pubmed.ncbi.nlm.nih.gov/12180173/).

Proposed sequence (later R4, no implementation authorization):
- G0 mutation-only inheritance; preserve current baseline and separate runtime health from inherited information.
- G1 architecture-compatible module inheritance. Stable IDs identify homologous circuit roles/ancestral loci; complete modules inherit with compatible input/output contracts and explicit dependencies. Test no aliasing. An ID establishes ancestry, not guaranteed functional equivalence.
- G2 recombine compatible loci/weights within same architecture; compare to G0 and positional mixing as diagnostic. Do not align by fitness on held-out environments. Cross-parent state, learned deltas and injury do not cross into offspring unless a separately declared transmission mechanism applies.
- G3 developmental regulatory variants (continuous sensitivity, persistence, plasticity) and architecture capability flags. An offspring's architecture results from heritable development, not instant environmental assignment. Use bounded topology changes and explicit compatibility checks. If parents' structures are incompatible, choose a documented valid inheritance path; do not pad or average unrelated matrices. Compare whole-module inheritance, bounded homologous recombination, and mutation-only with viability and diversity metrics.
- G4 population experiments: selection arises through actual modeled survival and reproduction. Add neutral drift, migration, habitat mosaics, frequency-dependent interactions and environmental changes one mechanism at a time. Permit extinction, fixation and coexistence; no hidden floor or forced balance. Record reproductive opportunity and sampling processes. Do not call genetic drift evidence of adaptation.

## 4. Cognitive diversity without a hierarchy
Architecture, sensory responsiveness, attention persistence/switching, memory decay, plasticity and social responsiveness may vary continuously and interact. These are engineering abstractions, not human diagnostic categories. No autism/ADHD genotype, named brain class or fixed behavioral deficit; no inference about actual human neurodevelopment from a simulation. Acquired injury is a separate functional layer. Trade-offs should emerge from tasks and environment, not a claim that one phenotype is superior or that all differences must be adaptive. Evolution may retain characteristics through many mechanisms, including drift and linkage; persistence alone is not proof of selection.

## 5. Future gates
G-A01 equivalent parent permutations yield equivalent controls; both recurrent axes and masks aligned. G-A02 offspring genome is independent of parents; no inherited temporary damage/state. G-A03 same seed/parents/environment gives same inheritance and initialization. G-A04 malformed/incompatible topology rejected, never silently coerced. G-A05 recombination baseline includes mutation-only and copy controls. G-A06 multiple habitats and seeds; actual births/deaths, not designer-assigned preferred architecture. G-A07 observation and LOD do not create privileged survival. G-A08 bounded memory/time and validated migration, plus backwards compatibility with current saves only at integration gate. G-A09 distinguish population-level statistical continuity from explicitly persisted individual histories.

## 6. Later exploratory population model design
Start with a small closed population and explicitly modeled births/deaths, no intervention. Neutral control equal expected reproductive success, multiple seeds, finite population drift. Positive known-answer single-locus selection fixture: if genotypes have assigned reproductive weights solely for oracle testing, expected frequency after selection is p*wA/(p*wA+(1-p)*wB); sampling noise accounted for separately. This is a mathematical control, not emergent fitness. Then replace assigned weights with measured outcomes from interacting agents, use multiple initial compositions and fitness costs, and compare with neutral drift. Frequency-dependent effects must be measured at different frequencies; a single initial ratio cannot establish stable coexistence. Habitat/migration conditions compare equal aggregate resources and controlled migration. Genetic interbreeding is a separately tested mechanism, not automatic evidence that complex human traits have an evolutionary explanation.
