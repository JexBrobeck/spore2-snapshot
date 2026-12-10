# GENETIC-DIVERSITY-001 — Part B: inheritance architecture, and Part C: population mathematics

**Scope:** independent research proposal. Not implementation authorization, not an R2 deliverable, not a production population engine.
**Source reviewed:** production `4dc39a828d4179ed114985a6391d5a3d6cd37180` (`sim.js`, `persons.js`, `closeup.js`, `lives.js`, `culture.js`). **No training seeds, no held-out seeds, no timing.**
**Companion:** `population_fixtures.py` / `results.json` (Part C).

---

## 0. What production actually does today

Read at `4dc39a8`, not assumed:

- **A lineage has one brain, not one per individual.** `sim.js:2241` — `sp.brain = parent && parent.brain ? Float32Array.from(widenBrain(parent.brain)) : brainTemplate(0.2, this, diet === 'carn')`. `sp` is a *lineage* record. Every individual of that lineage that is ever rendered or evaluated (`persons.js:64` `forward`) uses the same `sp.brain`.
- **Inheritance is a copy plus a widening.** `widenBrain` (`sim.js:697`) pads an 8-sense brain into the 14-sense layout with the new senses unconnected. `sim.js:2242-2250` then seeds any *new hidden cells* from a fresh template plus `gauss(this) * 0.05`. There is no two-parent inheritance anywhere.
- **Mutation is hill-climbing against a fitness proxy, not reproduction.** `sim.js:3630-3675`: per lineage per year, up to `tries` candidate copies are mutated (`R() < 0.3` per weight, per hidden node, over the `nh` active prefix; outputs mutated at `sd * 0.3`), and a candidate replaces the lineage brain only if `v > cur + 0.3`. **A brain is accepted on measured performance, not transmitted to offspring.** This is *selection by an internal trial*, not heritable variation.
- **Architecture is a lineage-level species trait, not a genome.** `sim.js:2196` — `sp.nh = ALINES.find(l => l.id === 'brain').levels[L.brain].nh`, i.e. 3/4/6/8 from the *anatomy* level `L.brain`. `sp.social` likewise comes from the `social` line. Architecture changes when the lineage's anatomy changes, not when its genome recombines.
- **Sensory access is coupled to architecture.** `brainLevel(nh)` and `senseMask(nh, soc)` (`sim.js:431-441`); `traceSpan(nh)` returns 2 or 5. A bigger brain *is* a different sensory animal.
- **Culture is separate and already modelled.** `sp.skills` is inherited by a daughter lineage "as far as its own body and brain still allow" (`sim.js:2252`) — learned, not grown. This is the correct separation and it should be preserved.

**The consequence:** the simulation today has **heritable variation in exactly one quantity — the brain's weights, within a fixed architecture — and no mechanism by which two parents' inheritance combines.** "Cognitive diversity within a population" does not currently exist as a representable object. That is the gap GENETIC-DIVERSITY-001 addresses.

---

## 1. Proposal: five separate objects

The single most important design decision is to **stop conflating the genome with the expressed network**. Production's `sp.brain` is simultaneously genome, phenotype and runtime state. The proposal separates them:

| object | holds | mutated by | copied to offspring |
| --- | --- | --- | --- |
| **G — genotype** | weight loci, architecture loci, regulatory loci | mutation, recombination at reproduction | **yes, wholly** |
| **D — developmental state** | active width, sensory mask, trace span, plasticity predispositions | developmental events during the individual's life | **no** — recomputed from G + environment |
| **P — phenotype** | the expressed `Float32Array` the evaluator runs | *nothing* (frozen after development) | **no** — rebuilt from G + D |
| **R — runtime state** | recurrent `h`, counter `t` | every evaluation | **no** |
| **I — integrity** | lesion mask, impairment, recovery | recorded health events | **no** |

Production today has **P** and **R** fused in `sp.brain`, and no **G** at all. **I** exists only in the research layer (R1a/R1b) and is not inherited — which is correct and must stay correct.

**Non-negotiable rule, inherited from `COGNITION-DESIGN-001` §2:** acquired impairment never crosses into G. A lesion is a fact about an individual's life, not about its lineage.

---

## 2. Multiple interacting inherited characteristics

A genotype must carry more than weights. The proposal distinguishes **four locus classes**, each with its own mutation rate and its own inheritance rule:

1. **Weight loci** — the numeric parameters of the network. Continuous, dense, the only class production has today.
2. **Architecture loci** — an active width (3/4/6/8) and a recurrent block on/off. **Discrete**, and the thing that makes recombination hard.
3. **Regulatory loci** — continuous parameters that shape *how* development reads the weight loci: a sensory responsiveness gain, a trace-persistence multiplier, a plasticity predisposition, a mutation-rate modifier. These are the "processing style" characteristics and they act on D, not on P directly.
4. **Compatibility loci** — the identity markers that decide whether two genomes may interbreed (§7). Not a quality signal; a structural one.

**Interactions are the point.** A regulatory locus that raises trace persistence is only meaningful if the architecture has the trace senses (i.e. `nh ≥ 8` in the current product, or a decoupled mask after A00). The genotype therefore has **epistasis by construction**, and any analysis that treats loci as independent will be wrong. This is not a defect to remove; it is the phenomenon.

---

## 3. Recombination and compatible neural structures

### 3.1 The hard problem, stated exactly

Hidden-unit order is not part of the function. `COGNITION-DESIGN-001` §3 demonstrated it with a constructed counterexample: two parents that compute the same function with hidden units in different slots produce, under positional averaging, a child with **both output weights cancelled** (`naive = 0.0` for all nine probe inputs), while aligned averaging restores the parent function exactly.

That counterexample is a *demonstration*, not a general law — my BATCH-002 finding K-3 stands: it is exact because the two output weights were `(1, −1)`. The general statement is: **positional crossover is safe only if the two parents' hidden units are already homologous.** With independent mutation histories they are not.

### 3.2 Four approaches, compared

| approach | mechanism | preserves function? | cost | verdict |
| --- | --- | --- | --- | --- |
| **A. Mutation-only** | one parent, copy + mutate | yes trivially | cheapest | **baseline — and it is what production does today** |
| **B. Homologous-locus crossover** | stable locus ids; crossover only at homologous loci | yes if homology is correct | medium; needs an id registry | best fidelity, most machinery |
| **C. Module inheritance** | whole hidden nodes (row + bias + both recurrent axes + output columns) inherited as units, no mixing within a node | yes — a node is a functional unit | medium | **best value for this simulation** |
| **D. Regulatory-genome** | inherits parameters that shape development; structure emerges | yes | low at reproduction, higher at development | required in addition to A/B/C, not instead of them |

**Recommendation: C + D, with A as the permanent control.**

The reason is specific to this product's architecture. A hidden node in `brainRun` is a *contiguous functional unit*: its incoming weights (`h*NI …`), its bias, its recurrent row and column, and its two output columns all belong to one cell. **Inheriting whole cells cannot split a function**, because a cell is never half-inherited. That removes the alignment problem entirely without needing NEAT-style historical markings. Crossover at the *cell* level is then a simple set operation over `nh` cells, and the only compatibility question is the architecture width — which is a discrete locus, not a numeric one.

**What C cannot do:** recombine two parents' solutions *within* a cell. Two lineages that each found half of a good cell cannot combine it. That is a real loss of power, and it is the honest reason to consider B later — but B requires a locus-id registry that must survive saves, and `lives.js:38-48` already rounds stored brains to four decimals, which is not a bit-exact persistence contract. **B is a G2-or-later question, not a first step.**

---

## 4. Regulatory characteristics controlling development

A regulatory genome is the mechanism by which **the same weights can develop into different expressed networks** under different conditions. Proposed loci:

| locus | range | what it does to development |
| --- | --- | --- |
| `senseGain` | 0.5–1.5 | scales the incoming sensory vector at expression time (does not change the mask) |
| `traceGain` | 0.5–2.0 | multiplies the trace persistence the individual develops |
| `widthBias` | −1..+1 | shifts the developmental width one step up or down from the inherited architecture locus |
| `plasticity` | 0–1 | how much an individual's runtime may adapt within its life (deferred; no R2 plasticity) |
| `mutRateMod` | 0.5–2.0 | a lineage-level modifier on its own mutation rate |

**`widthBias` is the one that must be handled carefully.** In production, width drives sensory access (`brainLevel`), so a regulatory shift in width silently changes what the animal can sense. That is exactly the coupling A00 is meant to remove. **Until A00 exists, `widthBias` cannot be implemented without confounding the sensory contract.** This is the clearest dependency between this proposal and the cognition work.

---

## 5. Environmental effects during development

Development reads the environment, and the environment must be able to *change* the expressed phenotype without changing the genotype. Proposed: a developmental window at birth in which the individual's **D** is computed from **G** plus the local environment summary (the product already computes one: `homeEnv(sp)` at `sim.js:3651`).

Two rules:

1. **Development is deterministic given (G, environment, named RNG stream).** No hidden randomness; the stream is named per `COGNITION-DESIGN-001` and must not be shifted by the presence of other individuals.
2. **Development must not be a fitness oracle.** A developmental rule that reads the trial score would turn development into selection. `sim.js:3630-3675` already does something close to this for mutation; **it must not be extended to development.**

---

## 6. Learning versus inheritance, and impairment versus variation

**Learning** is `sp.skills` and `sp.learning` today, and the product already separates them from the brain. Keep that. The rule for the proposal: **learning changes R and, through it, nothing that is inherited.** A learned skill is transmitted culturally (§production `sp.skills`), never genetically.

**Impairment** is the integrity mask **I**. Three rules, all inherited from the R1a/R1b contracts and none of them negotiable:

- **I is never inherited.** An injured parent's offspring develop from **G** alone.
- **I is never written into G.** A lesion does not mutate the genome, even transiently.
- **A naturally occurring variation is not an impairment.** A lineage that develops a smaller brain, a slower trace or a different processing style is *different*, not damaged. The vocabulary matters here: `COGNITION-DESIGN-001` §4 is right that no named brain class and no clinical label belongs in this model, and I would extend that to the code — no identifier in the genotype should be named after a deficit.

**One explicit non-goal:** this proposal does not model any human clinical diagnosis as a gene, a locus or a brain class. Cognitive diversity here is variation in *processing characteristics* under a task distribution, and nothing in it licenses a statement about human neurodevelopment.

---

## 7. Individual variation within one lineage, and interbreeding

### 7.1 Within-lineage variation

This is the proposal's biggest departure from production. Today `sp.brain` is one brain for the whole lineage. Under the proposal:

- **G lives at the lineage level** (cheap: one genome per lineage).
- **P and R live per individual** (expensive: one network per represented individual).
- **Individual G variation** arises at reproduction: each offspring's G is the lineage G plus a per-offspring mutation draw from a named stream.

This gives within-lineage variation **without** requiring a genome per individual — a crucial economy (see §8). The cost is that individual G's must be *reproducible from (lineage G, offspring index, named stream)* rather than stored, so a lineage's genetic history is a **generator, not a record**. That is exactly the property `sim.js:3645` already establishes for lineage mutation ("the order lineages are tried in cannot change which variants arise") and it should be extended to offspring.

### 7.2 Interbreeding and reproductive compatibility

Compatibility is decided by the **compatibility loci** (§2), not by fitness:

- Two lineages may interbreed if their architecture loci are compatible (same width class, or a declared valid developmental path between them) and their compatibility markers are within a declared distance.
- **Interbreeding does not require equal fitness.** Any rule that lets the fitter parent contribute more is selection, not compatibility, and must be labelled as such.
- **A child of two architectures of different width** inherits the width locus from one parent and develops the other's weights into its own layout by the widening rule already in production (`widenBrain`, `sim.js:697`). If the widths are not compatible, the pair is refused — never padded silently.

---

## 8. What is economic at population level, and what is not

The product simulates **lineages**, with `pop` as an integer count per lineage (`sim.js:3855`, `sp.pop += sp.cover[k] * cw * [40, 12, 4][sp.L.size]`). Individual organisms exist only in the close-up (`persons.js`) and are explicitly illustrative.

| quantity | economic at population level? | how |
| --- | --- | --- |
| **G per lineage** | **yes** — one genome per lineage | stored |
| **individual G variation** | **yes** — as a generator | derived from (lineage G, index, stream) |
| **P and R per individual** | **no** | only for represented individuals |
| **D per individual** | **yes, as a distribution** | aggregate summary per lineage; exact only when represented |
| **I per individual** | **no** | only represented individuals; lineage-level injury rates as an aggregate |
| **trait distributions** | **yes** | mean and spread per lineage per trait, updated at reproduction |
| **births and deaths** | **yes** | already counted per lineage |
| **a full pedigree** | **no** | bounded ring buffer per lineage; never promised as complete |
| **individual learning** | **no** at population level | cultural skills aggregate at lineage level (`sp.skills`) |

**The line to hold:** anything that requires *identity* (a specific individual's injury, a specific individual's learned skill, a specific individual's genome) requires a represented organism. Anything that requires only a *distribution* can be aggregated. A model that claims individual histories for unrepresented creatures is inventing them, and `COGNITION-DESIGN-001` §2 already forbids that.

---

## Part C — the mathematics

`population_fixtures.py` is standalone (Python stdlib only), independent of the product and of the R2 evaluator. **All controls pass; the planted defect is detected by both controls.**

| case | analytic control | observed | verdict |
| --- | --- | --- | --- |
| **Neutral, N=10** | fixation probability = p₀ = 0.5 | 0.5 (4000 reps) | ✓ |
| **Neutral, N=50** | same; mean time ≈ 2N·2ln2 | within 2× | ✓ |
| **Directional** | diffusion fixation (1−e^(−2sp))/(1−e^(−2s)) | 0.4 replicates vs analytic | ✓ |
| **Environment, mean s = 0** | interior equilibrium at p = 0.5 | **0.5 exactly** | ✓ |
| **Environment, mean s = +0.02** | trajectory, not just the sign | 0.7848681323195607 vs analytic **identical** | ✓ |
| **Migration m = 0.02** | both demes → the mean | converged | ✓ |
| **Migration m = 0.5** | same, in 20 generations | converged | ✓ |
| **Drift N=10** | Var = p(1−p)[1−(1−1/2N)^t] | ratio **1.009** | ✓ |
| **Drift N=100** | same | ratio **1.035** | ✓ |
| **Recombination r = 0.5** | D → (1−r)^t D₀; frequencies **must not move** | D exact, drift < 1e-12 | ✓ |
| **Recombination r = 0.1** | same with slower decay | D exact, drift < 1e-12 | ✓ |
| **Planted defect** | must fit the defective model | **fits defective** (distance 0.006 vs 0.378) | ✓ detected |

### The planted defect, and two honest notes about it

The defect draws **N alleles instead of 2N**, halving the effective population. Two controls were built:

- **Cohort control:** after 20 generations the observed variance sits 0.6 % from the defective model and 37.8 % from the correct one. **Detected.**
- **One-step control:** from p = 0.5, the variance of the sampled frequency is 0.01246 (correct, analytic 0.0125) versus 0.02531 (defective, analytic 0.025). **Detected.**

**Both of my first attempts at these controls were themselves broken, and I record that rather than hide it:**

1. The **environment case** was first graded by a sign test ("A fixes" ⇒ expect p > 0.99). With mean s = +0.02 and a 200-generation horizon the deterministic recurrence reaches only 0.785, so a correct implementation was scored as a failure. **The control was wrong, not the model.** It now compares to the analytic trajectory at the same horizon.
2. The **one-step control** was first written to pass `2N` draws to *both* samplers, which made both arms identical and the control **vacuous** (`0.0` variance in both). It now runs the sampler under test.

A third control — the diffusion approximation for the directional case — passes at an 8 % tolerance; that tolerance is a choice, not a derivation, and is declared as such.

### What is imposed and what is measured

Every case separates the two: **imposed** = the fitness function (additive viability `s`, per-habitat `s`, migration rate `m`, recombination fraction `r`); **measured** = fixation counts, trajectories, variances, convergence. No case imposes a population floor, and **no case manufactures coexistence**: the environment case with mean s = 0 sits at p = 0.5 because the two alleles have exactly equal average fitness, and with mean s = +0.02 allele A is on its way to fixation. Fixation, loss and persistence are reported as they fall out.

---

## Part D — interfaces, and staged gates

| interface | producer → consumer | contract |
| --- | --- | --- |
| **neural genome → phenotype** | G → D → P | development is deterministic given (G, environment, named stream); P is frozen after development |
| **phenotype → individual state** | P → R | R is the R1b state contract (`{h, t}`, `resumable`, stored-vs-start counter rules) |
| **individual → population distribution** | per-individual traits → per-lineage mean/spread | only distributions aggregate; identity never aggregates |
| **population → survival and reproduction** | lineage counts + trait distributions → births/deaths | fitness is **measured** from the simulation, never assigned by architecture label |
| **environment → selection** | `homeEnv` summary → developmental D and to fitness | the same summary must not be both an oracle and a pressure |
| **level of detail** | represented individual ↔ aggregate | promotion/demotion preserves G, I and learned skills; no extra survival or reproduction because a player looks |
| **lineage record** | bounded ring buffer | explicitly incomplete; never presented as a full pedigree |

**The distinction to preserve:** computational efficiency (how cheaply we represent a population) is **not** simulated biological fitness (how well an organism does in its world). A lineage that is cheap to simulate must not thereby survive better, and a lineage that is expensive to render must not thereby do worse.

### Staged gates from R2 to population evolution

- **G0 — mutation-only inheritance, per-lineage G.** Reproduces today's behaviour with the genome made explicit and separable. Control: with recombination off and development trivial, population outcomes must match production to within the drift of the RNG.
- **G1 — module inheritance (approach C).** Control: a whole-cell inheritance of two identical parents reproduces the parent exactly; a whole-cell inheritance of two permuted-but-equivalent parents reproduces the function (the `COGNITION-DESIGN-001` §3 counterexample is the test).
- **G2 — regulatory genome (D).** Control: the same G under two declared environments develops two different D's, deterministically and reproducibly.
- **G3 — homologous-locus crossover (B).** Only after a locus-id registry exists and survives a save round trip bit-exactly. Blocked today by `lives.js:38-48`'s four-decimal rounding.
- **G4 — population experiments.** Actual births and deaths, neutral control, no assigned fitness, no artificial floors. Requires the R2 behavioral tasks to be non-saturated first (BATCH-002 B-2 is still open).

**G0–G2 do not require R2 to be finished.** G3 and G4 do, because they need a fitness measure that discriminates.

---

## Limitations of this work

- **No implementation and no simulation.** Everything in Part B is a design reading of `4dc39a8` plus argument; nothing was built or measured.
- **The Part C mathematics is classical population genetics**, not a model of this product. It establishes that the controls are sound and that a planted defect is detectable; it says nothing about how the Spore 2 genome would behave.
- **`widthBias` cannot be implemented before A00**, because width still drives sensory access in production.
- **Approach C's loss of within-cell recombination** is a real cost that I have not quantified; quantifying it would need a working G1 implementation.
- **`mind.js` temperament was not audited here**; it is the most likely place a "processing style" locus would already exist, and I did not check it.
- **Windows cross-check only**, no qualified runtime claim.
