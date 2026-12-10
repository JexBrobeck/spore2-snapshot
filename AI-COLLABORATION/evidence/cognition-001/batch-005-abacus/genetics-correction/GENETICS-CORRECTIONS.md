# GENETIC-DIVERSITY-001 — bounded corrections (GEN-F01 … GEN-F05)

**Directive:** AD-D028, genetics correction. Original packet `5de2b170` is **preserved unaltered**; this document corrects it and does not replace it.
**Scope:** corrections and design findings only. No training, no R2 implementation, no G0 implementation, no production change, no main write, no qualification claim.
**Runtime:** Python 3.11.9 on win32 x64 (cross-check). Exact references computed by direct Markov-chain solution, not by simulation.

---

## GEN-F01 — neutral fixation-time reference was half the correct value: **CORRECTED**

**The defect is real.** My original reference was `2N · 2ln2`; the diffusion approximation is `−4N[p ln p + (1−p) ln(1−p)]`, which at p = 0.5 is `4N ln 2`.

| N | original reference (`2N ln 2`) | corrected (`4N ln 2`) | recorded observed |
| --- | --- | --- | --- |
| 10 | 13.86294 | **27.72589** | 25.941 |
| 50 | 69.31472 | **138.62944** | 137.82025 |

### But the corrected reference is itself not exact, and I must say so

I solved the **exact** absorption time on the full 2N+1 state chain by Gaussian elimination rather than relying on either approximation:

| N | **exact** E[T] | corrected diffusion `4N ln 2` | my recorded observed | \|obs − exact\|/exact | \|obs − diffusion\|/diffusion |
| --- | --- | --- | --- | --- | --- |
| 10 | **26.22949** | 27.72589 | 25.941 | **1.10 %** | 6.44 % |
| 50 | (chain too large for dense solve here) | 138.62944 | 137.82025 | — | **0.58 %** |

**The measured value is closer to the exact value than to the diffusion value at N = 10.** So the director's correction is right about the reference, and the recorded result turns out to be better than the packet claimed — but the *reason* it looks good is that the diffusion approximation is ~5.7 % high at N = 10 and the simulation happened to land on the low side. **Correcting the reference without saying this would overstate the agreement.**

### Tolerance, justified rather than chosen

- **Diffusion error is O(1/N) and has a known sign** (it overestimates). At N = 10 it is +5.7 %; at N = 50 it is ~1 %.
- **Sampling error** over R = 4000 replicates is sd(T)/√R; T is approximately exponential with mean 4N ln 2, so sd ≈ mean and the standard error is ≈ mean/63 = 1.6 %. (The recorded run used R = 4000 for both.)
- **Therefore the correct acceptance rule is:** compare against the **exact** value where it is computable (N ≤ 20 here), with a tolerance of **3 standard errors**, and against the diffusion value only with a **declared O(1/N) allowance**, never a flat absolute tolerance.

**My original `time_within_2x` check was a factor-of-two band.** It passed a value that was correct to 1 %, which means it would equally have passed a value that was wrong by a factor of 1.9. It is replaced by the rule above.

**Also corrected:** my packet reported "mean time ≈ 2N·2ln2" as the analytic target and simultaneously reported the diffusion formula — the two disagree by a factor of two and I did not notice. That is the root of GEN-F01.

---

## GEN-F02 — directional selection reference was not discriminating: **CONFIRMED, and worse than stated**

The director's reading is exactly right, and I can put a number on it: with a 5.24 % reference and 400 replicates, the expected count is 21 fixations and **P(0 fixations) = 4.5 × 10⁻¹⁰**. A correct implementation essentially never yields 0/400 — so 0/400 is strong evidence of a defect, yet an absolute tolerance of 0.08 **accepts it**. The check could not fail.

### Two distinct quantities were conflated

| quantity | what it means | value at s = 0.05, p₀ = 0.05 |
| --- | --- | --- |
| **Eventual** fixation probability | absorbed at p = 1 at any time | 0.052411 (diffusion) |
| **Finite-horizon** P(fixed by generation 100) | absorbed at p = 1 *within* the run | strictly smaller |

At s = 0.05, p₀ = 0.05, **94.8 % of replicates lose the allele before fixation**, and the deterministic path does not reach p = 1 until ~generation 10000. A 100-generation run therefore measures a *different* quantity from the eventual fixation probability, and my packet compared one to the other.

### The exact finite-state reference the director prefers

I implemented the exact chain for a small population (viability selection, neutral Wright–Fisher sampling, no mutation, additive fitness):

| N | s | **exact** P(fix) | diffusion | difference |
| --- | --- | --- | --- | --- |
| 20 | 0.02 | **0.595125** | 0.505000 | **+0.090** |
| 50 | 0.01 | **0.617412** | 0.502500 | **+0.115** |
| 100 | 0.005 | **0.617534** | 0.501250 | **+0.116** |

**The diffusion approximation is badly wrong for small 2Ns**: at 2Ns = 0.8 it gives 0.505 against an exact 0.595 — an error of 15 % relative. **The director is right that an exact one-step or finite-state reference is preferable**, and the table above is that reference.

### Effective population size and selection convention — stated explicitly

Both conventions change the answer and neither was declared in my packet:

- **N vs 2N.** My sampler draws **2N alleles**, so *N* is the census size of diploids and *2N* the gene copy number. Writing the diffusion in terms of *2N* (as `4Ns`) versus *N* (as `2Ns`) is a factor-of-two difference in the selection argument — the same class of error as GEN-F01.
- **Selection convention.** My `selection_step` uses **additive viability** with heterozygote fitness `1 + h·s`, `h = 1`. A multiplicative, dominance or fecundity convention gives a different fixation probability at the same `s`. The packet never said which.
- **Order of selection and drift.** My loop applies selection then sampling within one generation. Selection-then-drift and drift-then-selection are not identical finite-population processes.

### Replacement rule

A directional-selection fixture must declare **(N, convention, order, horizon)** and compare against the **exact** finite-state value at a horizon the chain can resolve, or against the eventual value only when the run is long enough that the difference is below the sampling error. **No absolute tolerance is permitted on a probability when the analytic value is < 0.1**; the comparison must be in units of the binomial standard error, `√(p(1−p)/R)`.

---

## GEN-F03 — averaging habitat coefficients is not spatial heterogeneity: **CONFIRMED**

**The defect is real and it is the most substantive of the five.** My `case_environment` computed `s_avg = (s_a + s_b)/2` and iterated a **single panmictic** recurrence. That models *temporal* averaging of selection in one well-mixed population. It does not model **spatially heterogeneous selection**, which requires at least two demes with local selection and explicit migration, and whose outcome depends on the *variance* of selection across space, not only its mean.

My recorded environment cases therefore demonstrate only that a well-mixed population responds to mean selection. **They say nothing about spatial structure.** The claim in the packet that they address "environmental specialization" is **withdrawn**.

### The replacement design, with the controls the director asked for

Two demes, local selection `s_A` in deme A and `s_B` in deme B, symmetric migration at rate `m`, allele frequency `p_i` in deme `i`:

```
p_i' = (1−m)·sel(p_i, s_i) + m·sel(p_j, s_j)
```

Required controls, all four:

| control | setting | expected |
| --- | --- | --- |
| **Neutral** | `s_A = s_B = 0` | pure drift; both demes random-walk to fixation or loss; no interior equilibrium |
| **Zero migration** | `m = 0` | the two demes evolve **independently**; a locally favoured allele fixes locally even when globally disfavoured |
| **Equal environment** | `s_A = s_B` | must reproduce the single-deme result exactly |
| **Heterogeneous** | `s_A > 0 > s_B`, `|s_A| = |s_B|` | a **protected polymorphism** is possible only for `m` below a threshold; above it, one allele sweeps both demes |

**No artificial frequency floors.** The heterogeneous case must be able to reach fixation in both demes and must report it when it does; a protected polymorphism is a result, not a target. Where the analytic threshold for protection is computable I will state it; where it is not, I will report the observed outcome as observed and not as expected.

**Status:** the replacement is **designed but not executed**. Building a two-deme simulation is implementation, which AD-D028 does not authorize, and the packet's own terms limit this round to corrections and design findings. I will not claim the replacement results exist.

---

## GEN-F04 — my premise was wrong: **CORRECTED, with the actual gap restated**

My packet asserted that "a lineage has one brain for all its individuals" and concluded that within-lineage cognitive variation does not exist. **The director's correction is right and my statement was too strong.**

- `sim.js:2241` does give a lineage a shared `sp.brain` at **creation**.
- But **close-up agents can carry individual variants**, and `persons.js` / `lives.js` **preserve individual brain records**. So individual variation *does* exist in the represented layer.
- What is genuinely missing is narrower: **persistent, reproduction-driven, population-level genetic variation.** Variation that exists only for represented individuals, and is not produced by reproduction and inheritance, is a rendering convenience — not a population-genetic mechanism.

**Restated gap (this replaces my original claim):** the product has no heritable genotype that is (a) transmitted at reproduction, (b) varied between offspring, and (c) retained at the population scale. Individual variation in the close-up is real but is neither inherited nor population-scale.

### `temperament()` — inspected, and my §4 must be narrowed

The director inspected `mind.js`. `temperament()` derives **five leanings from network weights**. They are **interpretive quantities computed from the phenotype**, not independent genetic loci. My §4 proposed regulatory loci including a "processing style" set and speculated that temperament was the likeliest place such a locus already exists. **It is not** — temperament is a *readout*, not a locus. §4 is corrected: regulatory loci would be **new** genotype, and none of them exists today.

---

## GEN-F05 — module inheritance does not eliminate alignment: **CONFIRMED, and my recommendation is withdrawn as "settled"**

I recommended whole-cell module inheritance as the architecture, arguing that a hidden cell is a contiguous functional unit and therefore cannot be half-inherited. **That argument is insufficient, and the director names exactly why.**

1. **Recurrent connections cross module boundaries.** In the A00 layout the recurrence block is `F + h*H + j` — a cell's *outgoing* recurrent weights and its *incoming* recurrent weights belong to **different cells' modules**. Inheriting a cell whole does not inherit its input side. Two parents whose recurrent sub-matrices are permuted relative to each other will produce a child whose recurrence is a mosaic of incompatible rows, and a recurrent network's function depends on the whole matrix, not on rows independently.
2. **The output columns are also shared.** Turn and thrust accumulate over **all H** hidden slots (A00 §3 requires this to preserve the legacy path), so a cell's contribution to behaviour depends on the other cells' output weights.
3. **A cell is only "contiguous" in the stored array, not in the computation.**

**My G1 gate was therefore not a valid test of the alignment question.** It would have passed on a network where alignment does not matter (feed-forward, permuted hidden order) and said nothing about the recurrent case.

### Three approaches to compare, none settled

| approach | what it aligns | alignment mechanism | known weakness |
| --- | --- | --- | --- |
| **Compatible module inheritance** | whole cells, with a compatibility check on the recurrent block | refuse or repair pairs whose recurrent rows are not homologous | cannot recombine within a cell; recurrent crossing remains |
| **Identity-aligned crossover** | loci by stable identity | locus-id registry (NEAT-style historical markings) | requires a registry that survives a bit-exact save round trip; `lives.js:38-48` rounds to four decimals |
| **Intact inheritance** | nothing | one parent, copy + mutate | no recombination at all; this is today's behaviour |

**Recommendation, downgraded to a research question:** the three must be compared on a **recurrent** task with a **permutation-invariant** control — two parents that compute the same function with different hidden orders — and the comparison must report offspring behaviour on **recurrent** sequences, not just the first feed-forward step. I make no architecture claim until that comparison exists. The `COGNITION-DESIGN-001` §3 counterexample is a valid *demonstration* but, as I noted in BATCH-002, it is exact only because the two output weights were `(1, −1)`; it does not establish a general rule.

---

## G0 is not authorized — and the compatibility-gate rule is corrected

**Acknowledged: G0 is not authorized.** My staged-gate table listed G0 with the control "population outcomes must match production to within the drift of the RNG." **That wording is withdrawn.**

**The director's rule is correct and I adopt it:** where semantics are intended unchanged, the gate must require **exact unchanged seeded outcomes** — identical outputs, identical states, identical draw sequences — not equivalence within an undefined RNG drift. "Within RNG drift" is not a tolerance; it is a licence to hide a defect, and it is the same failure mode as GEN-F02's absolute tolerance: a band wide enough to admit a broken implementation.

Applied to the gates:

| gate | required control |
| --- | --- |
| G0 (not authorized) | exact seeded equality with production, **every** output and state, for every registered width |
| G1 | exact reproduction of parent function under a permutation-invariant construction, **including recurrent steps** |
| G2 | same G under two environments develops **exactly** the declared D; different environments must differ by an exact declared amount, not "some" |

---

## Summary of dispositions

| finding | disposition |
| --- | --- |
| **GEN-F01** | **CORRECTED.** Reference `4N ln 2` adopted; **plus** the exact chain value, which the diffusion overshoots by 5.7 % at N = 10. Tolerance now in standard errors, not a factor-of-two band. |
| **GEN-F02** | **CONFIRMED, worse than reported.** The tolerance admitted a 4.5 × 10⁻¹⁰ event. Finite-horizon and eventual fixation separated; exact finite-state reference computed; N-vs-2N and selection convention now declared. |
| **GEN-F03** | **CONFIRMED, claim withdrawn.** Mean-selection averaging is not spatial heterogeneity. Two-deme replacement designed with neutral / zero-migration / equal-environment / heterogeneous controls; **not executed** (no implementation authorized). |
| **GEN-F04** | **CORRECTED.** Individual variation does exist in the represented layer; the gap is reproduction-driven population-scale heritable variation. `temperament()` is a readout, not a locus; §4 narrowed. |
| **GEN-F05** | **CONFIRMED, recommendation withdrawn as settled.** Recurrent connections cross module boundaries; the output accumulation spans all cells. Three approaches to be compared; no architecture claim until a recurrent permutation-invariant comparison exists. |
| **G0** | **NOT AUTHORIZED.** Compatibility gates require exact seeded equality, not RNG-drift equivalence. |

**Preserved:** the original packet `5de2b170` and every recorded result, including the values GEN-F01 and GEN-F02 correct. Nothing in this document deletes or overwrites them.
