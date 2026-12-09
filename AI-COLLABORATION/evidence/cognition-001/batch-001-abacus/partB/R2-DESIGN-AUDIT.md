# BATCH-001-ABACUS / PART B — independent R2 experimental-design audit

**For a future SPEC-COGNITION-R2-001. This is a design review, not implementation authorization.**
**Pin reviewed:** `38e1ac2` (frozen). **No model was trained, no held-out seed consumed, no timing sweep run.**

---

## 0. The one finding that changes the whole design

**The four proposed matched architectures are not matched in what they can sense.**

From `sim.js` `brainLevel`/`senseMask`, the number of senses a brain receives is a step function of `nh`:

| `nh` | brain level | senses visible | senses masked out | trace span |
| --- | --- | --- | --- | --- |
| 3 | 0 | **8 / 14** | traceA, traceR, callA, callR, groundA, groundR | 2 s |
| 4 | 1 | **8 / 14** | same six | 2 s |
| 6 | 2 | **10 / 14** | callA, callR, groundA, groundR | 2 s |
| 8 | 3 | **12 / 14** | callA, callR | **5 s** |

Now place the four proposed architectures against that:

| proposed | `nh` | senses | trace span | FF params | + recurrence |
| --- | --- | --- | --- | --- | --- |
| **B0 14-8-2** | 8 | **12** | **5 s** | 138 | — |
| **Recurrent 14-6-2** | 6 | **10** | **2 s** | 104 | **140** |
| **B1 14-8-2 recurrent** | 8 | **12** | **5 s** | 138 | **202** |
| **Expanded FF 14-12-2** | 12 | 12 (level 3) | 5 s | **206** | — |

**The 140-parameter recurrent arm is not comparable to the 138-parameter B0 arm.** It has 2 fewer hidden nodes, **two fewer senses**, and a trace span of 2 s instead of 5 s. Any measured difference between them confounds recurrence with sensory access, memory horizon and hidden capacity simultaneously. This is the single largest threat to the R2 design and it must be resolved before any run.

**Parameter count is the wrong matching variable.** Matching on `NW` while `nh` differs is matching on the one quantity that does not affect what the network can perceive. Options, in order of preference:

1. **Match the sensory contract, not the parameter count.** Hold `nh = 8` (12 senses, 5 s trace) for every arm and vary only the recurrence and the width of the feed-forward block. Then the arms differ in exactly one designed dimension.
2. **Force the sensory contract explicitly.** Keep the four arms but pass a *fixed* sense mask and trace span to all of them (a `senses` control in the evaluator, which does not exist today), so `nh` no longer gates access. This requires a production-side contract change and therefore belongs to R2, not to an experiment run.
3. **Drop the 14-6-2 arm** and match B0/B1/expanded at `nh = 8` with recurrence on/off and hidden width as the only axes.

I recommend 1 for the first matrix and 2 as the longer-term fix, and I would reject any result from the 140-parameter arm as stated.

---

## 1. What the current tasks actually measure

`tasks.js` defines three fixed worlds: a 240×240 field, speed 30, `dt` 0.1, 160 steps, sight 70, strike 4.

| task | what it really measures | ceiling | floor | can a heuristic solve it? |
| --- | --- | --- | --- | --- |
| **food** | **steering toward a target that is always in sight** — a reactive pursuit controller | **none: unbounded eating per episode** (B0 reached 8.4 of ~16 possible) | 0 | **yes.** "Turn toward the strongest food direction, thrust" is a two-parameter heuristic and is the dominant strategy |
| **danger** | fleeing a pursuer slower than the agent (0.72×) | **hard ceiling 1.000**, reached by both networks | 0 | **yes.** "Run directly away" saturates it. **The task cannot rank anything.** |
| **memory** | pursuit with the food visible 4 steps in 24, plus a remembered-ground sense | **practical ceiling ~4** (B0 1.5, B1 1.25) | 0 | **partially.** The `groundA/groundR` senses leak the goal location to any brain with `nh ≥ 8`, so "memory" is partly supplied externally |

Three consequences:

- **The danger task must be replaced.** Both arms reach 1.000 and the paired difference is exactly 0 with sd 0. It contributes no information and its inclusion inflates the apparent number of comparisons.
- **The food task has no ceiling**, so its scores are unbounded and its comparison is dominated by how long an episode happens to last, not by capability.
- **The memory task supplies the answer through `groundA/groundR`.** In the current `nh = 8` configuration those senses are active; a brain that reads them needs no recurrence. This is precisely the "internal memory versus externally supplied memory" question, and the current task does not separate them.

---

## 2. The seven comparisons

For each: what is measured, the known-answer controllers, whether a shortcut solves it, and the conditions for declaring it inconclusive.

### 2.1 Feed-forward versus recurrent processing

**Measured:** whether integrating past observations improves decisions when the *current* observation is insufficient. It is **not** measured by any task where the current observation determines the correct action.

**Controls (all required):**
- *Positive:* a task where the current observation is ambiguous and only history disambiguates. A hand-built recurrent solution must score near ceiling.
- *Negative:* the same task with the disambiguating history removed — recurrence must then buy nothing, and the two arms must be statistically indistinguishable.
- *Recurrence-disabled control:* B1 with its recurrent block zeroed (C1.3 guarantees this is numerically B0). If B1-with-zero-recurrence differs from B0, the harness is broken.

**Shortcut:** if the correct action is derivable from the current frame, a feed-forward net matches a recurrent one and the comparison measures nothing.

**Inconclusive if:** the feed-forward arm is within its own seed variance of the recurrent arm; or the negative control is not at chance; or B1-with-zero-recurrence ≠ B0.

### 2.2 Internal memory versus externally supplied memory

**Measured:** whether the agent can carry information that is *not* available in the current observation and is *not* provided by a sense.

**This is the most important comparison and the current codebase cannot run it.** The `traceA/traceR` senses and `traceSpan` supply a decayed memory externally; `groundA/groundR` supply a goal location externally. Both are gated by `nh`, so any memory advantage is confounded with brain size (see §0).

**Controls:**
- *Internal-memory arm:* the cue is removed from the observation at decision time and is **not** available through any sense; the only way to act correctly is to have stored it.
- *External-memory arm:* the cue is supplied at decision time through a sense (the product's `trace` senses), with the same underlying task.
- *Neither arm:* the cue is neither stored nor supplied — must be at chance.
- *Recurrence-disabled B1* in the internal arm — must fall to the neither-arm level.

**Shortcut:** if `traceA/traceR` or `groundA/groundR` are active, "internal memory" is not being tested at all. The sensory mask must be fixed across arms (§0 option 2).

**Inconclusive if:** the external arm is not better than the neither arm (the sense is not being used), or the internal arm does not beat the neither arm for the recurrent net (the task does not require memory).

### 2.3 Comparable trainable parameter capacity

**Measured:** nothing, by itself. It is a *condition*, not a comparison.

The product's mutation schedule touches each active weight with probability 0.3 and adds a recurrent weight at 0.1. Under the product's `nh`-prefixed schedule:

| `nh` | expected weights mutated per node | expected mutated per generation |
| --- | --- | --- |
| 6 | 5.70 | **34.2** |
| 8 | 5.90 | **47.2** |
| 12 | 5.10 | **61.2** |

So at equal *evaluation* budget the 12-wide arm performs about 1.8× the genetic change of the 6-wide arm per generation. Equal evaluation budget is not equal search budget. R2 must state which budget it equalises — parameters, mutated weights per generation, total evaluations, or wall-clock — and must not claim more than one of them.

**Inconclusive if:** the budgets are not matched on the axis the claim rests on, or the arms differ in `nh` at all (§0).

### 2.4 Environmental predictability and changing resources

**Measured:** whether a recurrent net exploits temporal structure (a periodic food schedule) that a feed-forward net cannot represent.

**Controls:**
- *Predictable:* food appears on a fixed period; the correct action depends on the phase, which is only observable from history.
- *Unpredictable:* the same statistics with the period randomised; any learned phase model is now a liability.
- *Known-answer positive:* a hand-coded phase tracker must beat both nets on the predictable world.
- *Negative:* a memoryless heuristic must be equal on the unpredictable world.

**Shortcut:** if the period is short enough to be captured by the current observation, feed-forward wins for free. The period must exceed the observation window.

**Inconclusive if:** the unpredictable control does not separate the arms (the task is not actually testing temporal structure).

### 2.5 Attention and distractor interference

**Measured:** robustness of target selection when irrelevant objects are present.

**Controls:** the same task with distractors at 0 %, moderate and heavy density; a known-answer positive that ignores distractors by construction; a check that distractor density does not change the *correct* action.

**Shortcut:** distractors that are visually distinguishable from the target make the task trivial and measure nothing. Distractors must be drawn from the same distribution as the target.

**Inconclusive if:** performance degrades identically in both arms with density (the measure is not attention), or the positive controller does not remain near ceiling.

### 2.6 Functional lesions and redundancy

**Measured:** graceful degradation. **Already partially measured** — R1a's sweep shows 1 improvement of 54, 36 impairments, 17 none.

**Controls:** single-node lesions across all `nh` nodes; paired lesions; a lesion on a node known to be dead (must be a no-op); a lesion on a node known to carry the food instinct (must be catastrophic — this is the positive control that the measure can detect an effect).

**Shortcut:** if the genome has collapsed to one dominant node, every other lesion is a no-op and the measure is vacuous. The dominant-node check must be reported per genome.

**Inconclusive if:** the catastrophic positive control does not degrade performance (the lesion machinery is not working), or lesion effects are within seed variance.

### 2.7 Different inherited processing styles

**Measured:** whether a lineage's evolved temperament (`mind.js` leanings) predicts its lesion robustness or task profile.

**This is correlational and cannot be a controlled comparison** unless style is *assigned*, not evolved. Two designs are defensible: (a) assign the inherited template and measure the divergence; (b) let it evolve and report the correlation with an explicit statement that it is observational.

**Inconclusive if:** the styles are not assigned, or the correlation is reported without a pre-registered direction.

---

## 3. Delayed-cue task — the one that must be built first

Per the directive, the delayed-cue task needs **identical decision-time observations and opposite correct actions**. Concretely:

- Two trials share an identical observation at the decision step.
- In trial A the earlier cue was "left", in trial B "right".
- The correct action is opposite in the two trials.
- A memoryless policy **cannot exceed 50 %** on the pair; this is the chance floor and it is exact, not estimated.
- B0 **with** its legitimate external memory input (the `trace` senses, if the design allows it) should exceed 50 % — this is the legitimate external-memory arm.
- B0 **without** that input must sit at 50 %.
- **Recurrence-disabled B1** must sit at 50 % — this is the control that proves the task needs recurrence and not width.

**Inconclusive if:** any of the three 50 % arms deviates significantly from 0.5 (the task leaks), or the memory-capable arm does not exceed 0.5 (the task does not reward memory).

---

## 4. Fairness conditions R2 must fix in advance

1. **Identical sensory access** across all arms — see §0. This is the precondition for every other comparison.
2. **Independent optimization seeds.** R1 used one hill-climb per cell. My exploratory check (AD-D010) showed the B0/B1 food direction **reverses** under a different training seed set (B0 8.375 → 6.625; B1 7.625 → 7.875). Every R2 cell needs **at least 5 independent optimization seeds**, with the seed as the unit of analysis, and the reported statistic must be a mean over seeds with its spread — not a single lineage.
3. **Train / validation / held-out separation.** R1 had train and held-out but no validation tier. R2 needs three disjoint sets, with selection made on validation only.
4. **Explicit equal-budget statement** on the axis that matters (§2.3), stated before the run.
5. **Pre-registered metrics and stopping rules.** The metric must be named before the run; the number of comparisons must be fixed so that a multiple-comparison correction is possible.
6. **The previously used seeds (1–8, 101–108, 1000) are exploratory/diagnostic only.** Any R2 confirmatory result must use fresh seeds drawn and recorded before the run.

---

## 5. Proposed bounded experiment matrix

Twelve cells is enough to answer the first two questions and cheap enough to replicate. All arms at `nh = 8` (12 senses, 5 s trace) so that the sensory contract is identical.

| # | task | arm | question |
| --- | --- | --- | --- |
| 1 | delayed cue | B0 (no trace senses) | floor: memoryless ≈ 50 % |
| 2 | delayed cue | B1 | does recurrence break the floor? |
| 3 | delayed cue | B1 zero-recurrence | control: must equal cell 1 |
| 4 | delayed cue | B0 + trace senses | legitimate external memory |
| 5 | periodic food, predictable | B0 | can feed-forward exploit phase? |
| 6 | periodic food, predictable | B1 | does recurrence help? |
| 7 | periodic food, unpredictable | B0 | negative control |
| 8 | periodic food, unpredictable | B1 | negative control |
| 9 | distractors, moderate | B0 | interference baseline |
| 10 | distractors, moderate | B1 | interference under recurrence |
| 11 | lesion sweep (all nodes) | B0 | redundancy |
| 12 | lesion sweep (all nodes) | B1 | redundancy |

**Replication:** 5 independent optimization seeds × 12 cells = 60 training runs. With R1's 12 × 30 budget per cell (~25 s per cell on this host) this is roughly 25 minutes of compute per seed set, which is bounded and affordable. **No timing sweep is part of this matrix.**

**Stopping rule:** if the seed-level spread of any cell exceeds the between-arm difference for that cell, the cell is declared inconclusive and is not reported as a direction.

---

## 6. Declaring a result inconclusive — the explicit list

A cell is inconclusive if **any** of the following holds:

- the negative control is not at chance;
- the positive controller is not near ceiling;
- the arms differ in sensory access or trace span (§0);
- the between-arm difference is smaller than the seed-level spread;
- the danger-style ceiling is reached by both arms;
- the task admits a simple heuristic that matches the best arm;
- the number of comparisons was not fixed in advance;
- the seeds are not fresh (any reuse of R1's seeds for a confirmatory claim).

---

## 7. Deviations and unresolved items in this audit

- **I did not build or train anything**, per the directive. Every statement above about task difficulty is derived from reading `tasks.js`, `experiment.js`, `genome.js` and `sim.js`, plus the measured R1/R1a results — not from new runs.
- **The `groundA/groundR` leakage in the memory task is my reading, not a measurement.** It is the most likely explanation for why both arms sit far below the 4-food ceiling, but confirming it requires an ablation that I did not run.
- **`mind.js` temperament leanings were not audited in detail** (§2.7 is the least developed section and should not be treated as a recommendation).
- **The 140-parameter recurrent arm is rejected as designed**; if the Director wants it retained, the sensory contract must first be decoupled from `nh`, which is an R2 production change and outside this batch.
