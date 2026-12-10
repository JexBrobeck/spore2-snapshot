# AD-D063 — R2a INDEPENDENT ANALYTICAL CONTROLS

Analytical and experimental acceptance controls for the R2a delayed forced-choice instrument, prepared
**before** reviewing Freebuff's implementation. Independent evidence only.

| | |
|---|---|
| directive | AD-D063 / R2a independent analytical controls |
| authorization | AD-D062 (Freebuff develops the R2a instrument; this packet sets the controls first) |
| base | `efa3c2bd90bf1a2233c9c4772d23145112b722d5` — `abacus/cognition-001-a00-plant-closure-review` |
| protocol recovered | `research/cognition-design-001` @ `bc3868e9c648cc5d13698f1663632260741652fb` |
| A00 information contract | `research/cognition-a00-001` @ `8383fd1a41aae9d354e421257f4a9643837f1e46` |
| execution identity | Node **v24.23.0**, win32 x64; A00 modules hashed below |
| **status** | **PASS** — 7 scoring known-answers, 2 negative controls caught, 6 contract rejections, 3 acceptances |

**Scope held.** No competing neural evaluator, no task engine, no R2b, no training, no G0, no production
change, no CI dispatch, no main write. The accepted A00 evaluator, layout, locus-rng and observation
modules are imported **read-only** as external analytic references. Nothing was written into the
repository by the probe.

**Source identity of what was executed** (sha256, measured):

| Module | sha256 |
|---|---|
| `lib/evaluator.js` | `5e3cce00a9410d2d6a0d9fd4e1c1d992fd32213c34456ccc560ccb08c5ebadcb` |
| `lib/layout.js` | `b8de6b58ea6aacaed710845b62b6df48e6fbd78cc112e5a05634dec890958cdf` |
| `lib/locus-rng.js` | `e57cabb67139920e761637f8c2a8f57ee889d86f34c01989284fccfef09e53d9` |
| `lib/observation.js` | `38f420c336d9cb21cf3b091ea5701af4192fcf664a56441e34fa5fdc691eb29b` |
| `lib/registry.js` | `635e1dd2b532a9813bd9d7d5f4f51319395b258e993fac49c13d5f3728a99f40` |

The `evaluator.js` digest is the same one AD-D054 recorded at `de7ba31e`, so the analytical reference is
the accepted one and not a later variant.

---

# 1. Known-answer scoring fixtures

The scoring rule is written here **from the protocol text**, not from any implementation: correct choice
is the sign of turn; zero is abstention, counted separately and **not** correct. Abstention, timeout and
invalid action are three distinct outcomes and none of them is an error.

| ID | Actions vs truths | Expected | Measured |
|---|---|---|---|
| **S1** all-correct | `left,right` vs `0,1` | 2 correct, accuracy 1 | ✅ |
| **S2** all-incorrect | `right,left` vs `0,1` | 0 correct, accuracy 0 | ✅ |
| **S3** abstain is not an error | `abstain,abstain` vs `0,1` | 0 correct, 0 incorrect, 2 abstain, `accuracyOfAttempted: null` | ✅ |
| **S4** timeout is not an error | `timeout,left` vs `0,0` | 1 timeout, 1 correct, accuracyOfAttempted 1, accuracyOfAll 0.5 | ✅ |
| **S5** invalid is not an error | `up,left` vs `0,0` | 1 invalid, 1 correct, accuracyOfAttempted 1 | ✅ |
| **S6** mixed | `left,right,abstain,timeout,sideways` vs `0,1,0,1,0` | 2 correct, 1 abstain, 1 timeout, 1 invalid, accuracyOfAttempted 1, accuracyOfAll 0.4 | ✅ |
| **S7** empty | `[]` | all zero, both accuracies `null` | ✅ |

**Two negative controls that must be caught** — a fixture that cannot fail is not evidence:

| ID | Wrong rule | True accuracy | Wrong-rule accuracy | Caught |
|---|---|---|---|---|
| **S-neg1** abstention scored as correct | `(correct+abstain)/n` on `abstain,left` vs `0,0` | 0.5 | 1.0 | ✅ |
| **S-neg2** timeout scored as an error | `correct/n` on `timeout,left` vs `0,0` | 1.0 | 0.5 | ✅ |

**The rule this fixes.** `accuracyOfAttempted` is `null` when nothing was attempted; a reported accuracy
of `0` for a controller that abstained everywhere is a **scoring error**, not a measurement of
performance, and it is the single most likely way an R2a table misleads. Both denominators
(`accuracyOfAttempted`, `accuracyOfAll`) are reported so that neither can be quoted as if it were the
other.

---

# 2. Analytical expectations for balanced forced-choice

1000 pairs, truths alternating (500 left, 500 right).

| Policy | Correct | Abstain | accuracyOfAttempted | accuracyOfAll |
|---|---|---|---|---|
| **P1** always-left | 500 | 0 | **0.5** | 0.5 |
| **P2** always-right | 500 | 0 | **0.5** | 0.5 |
| **P3** zero controller | 0 | 1000 | **null** | 0 |
| **P4** independent random choice | 500 | 0 | **0.5** | 0.5 |

The random policy is a deterministic coin keyed to the pair index, and the truth is the index parity, so
the two are uncorrelated: measured **agreement with truth 0.5** and **498 lefts of 1000**. The analytic
statement is `P(correct) = q/2` for a coin over two actions, independent of the truth balance.

**Perfect retained information** — the cue is answered exactly at every delay: 1000 correct of 1000,
accuracy **1**.

**No informative history** — two distinct ceilings, and they are not interchangeable:

- if the controller always acts, its action cannot depend on the truth, so on balanced pairs it scores
  exactly **1/2**;
- if it never acts, it abstains on every pair, `accuracyOfAttempted` is **null** and the 1/2 ceiling is
  **not earned**.

**Informative initial observation, ambiguous decision frame** — the E01 no-trace cell:

| Condition | Ceiling |
|---|---|
| the initial information is still present at the decision | **1** |
| the initial information is lost | **1/2** |
| information leaks from elsewhere (order, episode id, delay, stream, trace) | **undefined — the cell is invalid and must be audited before scoring** |

---

# 3. When the 50 % ceiling holds — the two conditions, kept apart

This is the distinction AD-D063 asks for, and the accepted evaluator makes it measurable.

## 3a. Identical **complete** histories → bit-identical choice output

Same genome, same two-frame history, run twice: `Object.is` on turn **true**, on thrust **true**.
There is no channel through which anything but the history can move the output.

## 3b. Identical **current** observation, different complete history → output does not move

Measured on the accepted evaluator, cue wired to `h0` and `h0` wired to turn:

| History | `h0` after the cue | turn at the ambiguous decision frame | thrust |
|---|---|---|---|
| cue `+1` | **`0.7615941559557649`** | `0` | `0.5` |
| cue `−1` | **`−0.7615941559557649`** | `0` | `0.5` |

`stateDiffers: true`, `currentObservationIdentical: true`, **`historyIsReadable: false`**.

**This is the arithmetic reason a no-trace cell can sit at 1/2, and it is not a defect.** With the
bias-only decision frame, no input reaches `h0` at the decision step, so `h0` evaluates to `0` and the
turn is `0` — an **abstention** — whatever the history held. The information is in the recurrent state
and is not in the output.

**Consequence for R2a, stated as a control and not a hypothesis:** the ceiling is

- **1/2 as a score** whenever the controller's action at the decision frame is not a function of the
  retained cue — whether because the cue was lost, or because it is unreachable from the output at the
  decision step;
- **exactly 1/2** for a fixed or coin policy on balanced pairs;
- **undefined** if two histories with identical complete observations produce different outputs, which
  is a leak, not an outcome.

The identity that must be reported is therefore the **complete history hash**, not the current-observation
hash. Measured: identical complete histories hash identically (`true`), differing ones hash differently
(`true`), and a pair with an **identical current observation and different histories** has
`sameCurrentDifferentHash: true`. A verifier that hashes only the decision frame cannot see the
difference and would accept a leak.

## 3c. A latch that actually holds, and one that does not

| Control | `h0` after cue | turn at delay 64 | `tanh⁻¹(turn)` at delay 64 | held |
|---|---|---|---|---|
| self-recurrence 2.0, **cue path disconnected** | `0` | `0` | — | **false** |
| self-recurrence 2.0, cue path connected | `0.7616` | `0.74316` | **`0.9575`** | **true** |
| self-recurrence 0.9, cue path connected | `0.7616` | `0.00055` | `0.00055` | false (faded) |

**Own error, retained.** My first probe asserted holding on the raw turn with threshold 0.9 and reported
`held: false` for a correct latch. The fixed point is `rec·h0/(1+rec)`, so `rec = 2` gives
`tanh⁻¹ = 0.9575` and `tanh = 0.7432`; the threshold must be applied to the **pre-activation**, where
`rec ≥ 1` means no decay. Corrected and re-run; the revision-1 output is kept in the transcript.

**Also a finding, not a defect:** a latch genome that does not connect the cue to the recurrent cell
latches nothing (`afterCueH0: 0`). A known-answer latch fixture must wire cue → `h0` **and** `h0` → turn,
or it silently tests an all-zero network.

## 3d. Zero is the abstention value, and signed zero cannot encode a choice

`tanh(-0) = +0`: `negZeroOutputIsMinusZero: false`, `posZeroOutputIsPlusZero: true`,
`Math.sign(-0)` and `Math.sign(+0)` both `0`. The smallest non-zero turn (`−1e−12`) has sign `−1`.
So the choice is **three-valued** — `−1`, `0`, `+1` — and the sign of the output is a sufficient,
unambiguous decision statistic. A tolerance comparator cannot see the difference between `−0` and `+0`,
which is exactly why the abstention test must use `Object.is`/sign and not a tolerance.

## 3e. The sensor contract is width-dependent and the evaluator does not apply it

Measured `prod-mask` masks:

| A | level | mask |
|---|---|---|
| 3 | 0 | `11111111000000` |
| 4 | 1 | `11111111001100` |
| 6 | 2 | `11111111111100` |
| 8 | 3 | `11111111111111` |

With `foodA` (level 0) and `traceA` (level 2) both wired into `h0`:

| A | `traceA` after masking | turn (masked observation) | turn (raw observation) |
|---|---|---|---|
| 4 | **0** | `0.64201499201199974` | `0.74606799844559957` |
| 6 | **1** | `0.74606799844559957` | `0.74606799844559957` |

`maskedContractSeparatesWidths: true`, **`evaluatorIgnoresTheContract: true`**. The same raw observation
carries different information at different widths, and the evaluator applies **no** sensor contract
itself. **A cell that passes raw observations instead of masked ones silently leaks the wider
architecture's channels into the narrower arm** — this is a concrete leakage channel, not a style point.

---

# 4. Controls for accidental truth leakage

| Channel | Control | Measured |
|---|---|---|
| **Task order** | truth sequence must be balanced and its hash recorded; a verifier that reads only the decision frame cannot detect order | contract `C6` refuses differing sequences; sequence hash is over the **complete** history |
| **Episode identifiers** | the observation rows are the only input to the hash; an id must not appear in any row | `checkHistory` refuses non-finite or wrong-width rows (`C7`) |
| **Delay lengths** | all arms of a pair must have equal history length | `C5` refuses ragged histories: `arm histories have different lengths` |
| **Random streams** | a locus draw is a pure function of `(kind, proposal, locus)` — no cursor | `sameKeySameDraw: true`; 202 loci per proposal; **0** decision values shared across proposals; the proposal is in the key |
| **Architecture scoping** | a shared feed-forward locus is tagged identically across architectures; an architecture-specific one carries its kind | B0-8 **138** loci, B1-8 **202**, **138 common keys**; B1-Z eligible **138** (202 − 64 frozen recurrent) |
| **Mutation keys** | no two loci or proposals share a decision key | p=0.5: 202 decisions / **202 unique keys**; p=0.02 × 2 proposals: 404 / **404 unique** |
| **Sensor masks** | masking must be applied by the caller, per arm, at a fixed A | §3e — `evaluatorIgnoresTheContract: true` |
| **External traces** | the trace channels must be identical for every architecture in a cell, and absent in the no-trace ablation | `assertContract` refuses a contract that varies with allocated width (`C9` passes, `C8` refuses an unknown contract) |

**AOO contract rejections exercised (6):** `C3.unbalanced-control`, `C4.matched-opposite-truths`,
`C5.ragged-histories`, `C6.differing-sequences`, `C7.bad-row-width` — all `COG-A00-REPLAY` — and
`C8.unknown-contract` (`COG-A00-CONTRACT`). **Acceptances (3):** `C1.matched-identical`,
`C2.no-information-balanced`, `C9.contract-width-independent`.

The two accepted purposes are deliberately different: a **matched** comparison needs equal observations
**and equal truths**; a **no-information control** needs equal observations and **opposite, balanced**
truths. A cell that marks itself as one and behaves as the other is refused before any score is computed.

---

# 5. Sampling and statistical guidance

**Independent experimental unit = one optimization start.** Not an episode, not a lesion row, not a
scenario. Everything inside a start is a repeated observation of that unit.

| Quantity | Statement |
|---|---|
| SE of a paired mean difference | `s / sqrt(n independent units)` |
| n = 8 / 16 / 32, s = 1 | 0.354 / 0.250 / 0.177 |
| n = 8 / 16 / 32, s = 2 | 0.707 / 0.500 / 0.354 |
| 32 episodes from one brain, rho = 0 | design effect 1, 32 effective units |
| same, rho = 0.05 | design effect 2.55, **12.5 effective units** |
| same, rho = 0.1 | design effect 4.1, **7.8 effective units** |
| same, rho = 0.2 | design effect 7.2, **4.4 effective units** |

`1 + (m−1)·rho` is the design effect for `m` correlated observations per cluster. Treating 32 episodes
from one trained brain as 32 independent samples overstates the sample size by up to **7×** at
`rho = 0.2`, which is the single most likely way an R2b table becomes wrong.

**Report, per start:** the paired delta, then the distribution across starts. With 8 starts, report all
8 values and a cluster/paired bootstrap; do not report a p-value computed over episodes.

**The illustrative SD of 0.1 in the probe output is labelled ILLUSTRATIVE and is not a measured pilot
value.** No pilot has been run. Any sample-size decision must come from the development pilot's measured
variability, not from this table.

---

# 6. R2a acceptance checklist

An R2a delivery is admissible only if every row holds. Each row names the fixture that decides it and
the negative control that proves the fixture can fail.

| # | Requirement | Fixture | Distinguishing negative control |
|---|---|---|---|
| **A1** | Scoring rule distinguishes correct / incorrect / abstain / timeout / invalid | **S1–S7** | `S-neg1` abstention-as-correct, `S-neg2` timeout-as-error — both caught |
| **A2** | Accuracy is `null` when nothing was attempted | **S3, S7** | reporting `0` for an all-abstain controller must be refused |
| **A3** | Always-left and always-right score exactly 1/2 on balanced pairs | **P1, P2** | an unbalanced pair set must be refused (`C3`) |
| **A4** | A zero controller abstains on every pair and earns no accuracy | **P3**, measured on the accepted evaluator: 1000 abstain of 1000 | crediting it 0.5 would be a defect |
| **A5** | Independent random choice scores 1/2 | **P4**, agreement with truth 0.5 | a coin correlated with truth (e.g. the truth itself) must not be called random |
| **A6** | Perfect retained information scores 1 | **PERFECT** | a policy that loses the cue must fall to 1/2 |
| **A7** | A latch with cue→cell→output holds at delay 64, measured on the pre-activation | **3c** | a disconnected latch must not hold; a decay 0.9 must fade below 0.01 |
| **A8** | Identical complete histories give a bit-identical choice | **3a** | any difference is a leak |
| **A9** | Identical current observation with different history is a **valid** pair, and its output identity is reported, not assumed | **3b** | a verifier hashing only the decision frame must be refused |
| **A10** | Paired arms have equal history length, equal observation sequences, equal truths (matched) or balanced opposite truths (control) | **C1–C6** | each rejection is its own control |
| **A11** | The sensor contract is applied per arm and does not vary with allocated width | **C9**, **3e** | passing raw observations to a narrow arm leaks the wide channels |
| **A12** | No cursor in the locus stream; no shared decision key | **L-1, mutation keys** | a sequential cursor makes a draw depend on how many came before |
| **A13** | The abstention value is a three-valued sign, not a tolerance | **3d** | a tolerance comparator cannot distinguish `−0` from `+0` |
| **A14** | Replicates are optimizer starts; episodes are nested | **§5** | 32 episodes reported as 32 units must be refused |
| **A15** | Every fixture reports `PASS`/`FAIL` and a failed fixture is not silently dropped | this packet's `status` field | a fixture that cannot fail is not evidence |

---

# 7. Theoretical, measured, hypothetical — kept apart

| Kind | What it is | Where |
|---|---|---|
| **Theoretical** | `P(correct) = 1/2` for a fixed or coin policy on balanced pairs; `P(correct) = 1` with perfect retention; the design effect `1+(m−1)rho`; `SE = s/√n` | §2, §5 |
| **Measured** | the accepted evaluator's behaviour on constructed genomes: the abstention on a disconnected history, the latch fixed point, the width-masked turn values, the locus stream's purity, the contract rejections | §3, §4 — every number carries `measured` |
| **Hypothetical (not tested here)** | that a trained B1 learns a latch; that recurrence helps in E01; that any architecture wins any cell; that `rho` is 0.2 rather than 0.05 | **not claimed** |

Nothing in this packet establishes that any trained network retains anything. It establishes the
arithmetic a result must satisfy before such a claim could be read from it.

---

# 8. Limitations

| # | Limit |
|---|---|
| **L-1** | Constructed mathematics on hand-set genomes. No training, no learned latch, no trained circuit. |
| **L-2** | `historyIsReadable: false` is a property of the **constructed** cue genome at the ambiguous frame; it shows the mechanism, not that a trained controller behaves the same way. |
| **L-3** | The sampling table's SD of 0.1 is illustrative; `rho` values are illustrative. No pilot exists. |
| **L-4** | The locus-stream controls verify purity and scoping, not statistical quality of the hash-derived variates. |
| **L-5** | Only Node v24.23.0 on win32 was available. The controls are runtime-independent arithmetic; nothing here is a Linux qualification claim. |
| **L-6** | Freebuff's R2a implementation was not reviewed, by design. This packet is the reference it will be measured against. |
| **L-7** | The evaluator's `A` argument gates nothing on inputs: `A` is the **active hidden width**, and the sensor contract is a separate caller responsibility. A cell that conflates the two is invalid, and this packet does not decide whether R2a should enforce it or only record it — that is an acceptance question for the review of the implementation. |

---

# 9. Own errors, retained

1. **The "random" policy was not random.** Revision 1 used `i*7919 % 2`, which reproduces the truth
   parity exactly and scored **1.0**. It was caught by the fixture, not by inspection. Corrected to a
   coin keyed to a different period; measured agreement with truth 0.5.
2. **The latch threshold was applied to the wrong quantity.** Revision 1 asserted `|turn| > 0.9` and
   reported `held: false` for a correct latch; the correct assertion is on `tanh⁻¹(turn)`, where
   `rec = 2` gives 0.9575. Corrected.
3. **The width probe never masked.** Revision 1 passed the raw observation to both arms and used a
   channel active at every level, so it measured nothing; the corrected probe applies `observation.apply`
   and uses `traceA`, which separates A=4 from A=6.
4. **Two malformed one-liners** (a `Map` sliced as an array, a heredoc quoting failure) were discarded
   and rewritten; they produced no measurement.

---

# Appendix — artifacts

| File | Contents |
|---|---|
| `AD063-R2A-ANALYTICAL-CONTROLS.md` | this packet |
| `ad063-manifest.json` | identity, verdicts, every measured value |
| `ad063-probes.json` | raw probe output |
| `ad063-probes.json.log` | runtime, checkout, module hashes, summary |
| `probes/ad063-probes.js` | probe source (revision 2) |
| `probes/repro-ad063.sh` | reproduction driver |

---

**Published.** Branch `abacus/cognition-001-r2a-analytical-controls` = `7ee3aca8d3e8b9fc168405265b538e89fb664f38`, parent `efa3c2bd90bf1a2233c9c4772d23145112b722d5`, 6 files, 0 non-evidence paths, verified by `git ls-remote` and by fetching the object back (`FETCH_HEAD` = `7ee3aca8d3e8b9fc168405265b538e89fb664f38`, `FETCH_HEAD^` = `efa3c2bd90bf1a2233c9c4772d23145112b722d5`). `main` untouched at `dcadbc122452ccc79820f3e8d61e00b80759b4ea`. All twelve prior evidence branches still resolve to their original SHAs.
