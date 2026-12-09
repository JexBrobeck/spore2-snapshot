# COGNITION-001 R1 — independent verification (GPT, acting auditor)

**Directive:** AD-D002 / AD-D006 / AD-D007
**Pin reviewed:** `research/cognition-001-r1` = `e3e3c0e740fc258e32e3d2388cb1d456e5b41c49`
**Parent of that commit:** `13cbf9a36119e11d3336ac47f6cb1878b3be2750`; research base `4dc39a828d4179ed114985a6391d5a3d6cd37180`
**Runtime:** Node `v24.23.0`, win32 x64 — **cross-check only, not qualified**
**Reviewer worktree:** `C:/Users/Brendan/AppData/Local/Temp/cog-r1` (detached at the pin)
**Date:** 2026-12-09

No implementation file was modified. No threshold, seed set or scoring rule was changed. Every rerun below is
reported with its reason; none was run to obtain a green result. Findings are recorded before receiving the
Auditor's detailed cognition findings (AD-D007).

---

## 1. Arrival and inventory

| check | result |
| --- | --- |
| Remote ref resolves to the stated SHA | **pass** — `git rev-parse origin/research/cognition-001-r1` = `e3e3c0e…` |
| Commit parent | `13cbf9a…` |
| Merge base with `origin/main` | `4dc39a8…` — the frozen research parent, confirmed an ancestor |
| Files added vs `4dc39a8` | **18** — 17 under `research/cognition-001/`, 1 under `AI-COLLABORATION/evidence/cognition-001/` |
| Production files changed vs `4dc39a8` | **0** |
| `sim.js`, `closeup.js`, `persons.js` blobs at `4dc39a8` / `13cbf9a` / `e3e3c0e` | identical (`01fd4203…`, `52cda250…`, `204162e2…`) |

The 18-file count and the zero-production-change claim are **independently confirmed**.

---

## 2. B0 exactness against the production evaluator

**Result: bit-exact, on this runtime.** 500 cases at `nh` 3/4/6/8, `Object.is` on both outputs — 500/500.
Re-run reproduced it exactly (`C1.1` pass).

Production semantics B0 must match, verified in source rather than assumed:

| property | production (`sim.js`) | B0 | verdict |
| --- | --- | --- | --- |
| weights storage | `Float32Array(NW)` (`brainTemplate` :665, `widenBrain` :698) | reads caller's array; `Float32Array` in all paths | match |
| hidden buffer | `Float64Array` `_bh` (:447) | `Float64Array(NH)` | match |
| hidden activation | `Math.tanh` | `Math.tanh` | match |
| out0 activation | `Math.tanh` | `Math.tanh` | match |
| out1 activation | **logistic** `1/(1+exp(-b))` | logistic | match |
| inactive slots `h ≥ nh` | cleared to 0, still summed with their weights | `hidden` is zero-initialised, summed over all `NH` | match |
| accumulation order | bias first, then `i = 0…NI-1`; outputs bias first, then `h = 0…NH-1` | same order | match |
| operation ordering | — | verified line-by-line against `brainRun` | match |

**Three production evaluator paths compared** (`sim.js` `brainRun`, `closeup.js` `think`, `persons.js` `forward`),
each sliced from its own file at run time and given that file's own buffers: **1000/1000 exact on Float32 and
1000/1000 exact on Float64, largest difference 0.** Reproduced. The only divergences among the three are
stylistic (module scratch / caller buffer / fresh array) — no numerical difference exists today.

I also confirmed the three paths agree on the inactive-slot rule: `brainRun` and `think` zero `h ≥ nh`, `forward`
zeroes all `NH` then fills `h < nh`; all three then sum over all `NH`, so the inactive slots contribute exactly 0.

---

## 3. Source-oracle provenance — is it circular?

**Result: not circular.** `lib/oracle.js` reads `sim.js` from disk and slices `brainRun`'s text by brace matching;
`BRAINRUN_SHA256` is computed over that extracted text at load. The check is therefore against the product's own
current source, not against a stored copy.

Perturbation test I ran (scratch copy outside the worktree, product untouched): changing the output-1 activation
in a copied `sim.js` made the oracle's output change with it — the oracle follows the source rather than a cached
expectation. **Provenance verified.**

Residual limits (not defects, but they bound the claim):

- The hash is recorded but **not compared to a pinned constant**. Its stated purpose in `REPORT.md` ("if `sim.js`
  changes, the test fails loudly") is not what the code does: if `sim.js` changes, the oracle changes and the
  comparison silently becomes self-consistent. It would still catch B0 drifting from the product; it would not
  catch the product drifting. A pinned constant plus a separate "expected" value is what would make it fail loudly.
- The slice is textual, not an import: only `brainRun` is taken, and the `BRAIN` object and scratch buffers are
  reconstructed by the harness. That is sound for this function (they are plain data and `Float64Array`s), and I
  verified the reconstruction matches `sim.js`.

---

## 4. Lesions — individual state, not inherited weights

**Result: the design is correct and the isolation holds; one boundary case is real.**

| check | result |
| --- | --- |
| Mask is per individual, outside the genome | pass — `integrity.js` builds a new `Float64Array(NH)` |
| Genome unchanged by a lesion | pass — byte-identical before/after |
| Sibling unchanged | pass — but see **F-3** (the control is weaker than it claims) |
| Caller's mask object not mutated | pass |
| Disabled node emits exactly `+0`, bias excluded | pass, and a `-50` bias with inverted weights changes nothing |
| Partial value 0.5 halves the emission | pass |
| Mask on a node outside `nh` | **silently inert, not rejected** — see **F-5** |

### Recurrent injury boundary (priority 3) — **F-1**

In B1 a disabled node's own slot is zeroed in the step the lesion applies, so it cannot re-speak. But **other
nodes read its previous state on that first post-lesion step**, because the recurrence reads `prev[]` which still
holds the pre-lesion value. Measured: with node 4 fed to `1.0000` and every other node reading node 4 at weight 3,
disabling node 4 produces `[-0.862851, 0.946811]`, against `[-0.953104, 0.822904]` when the state is pre-zeroed.
The disabled node therefore **still exerts influence on the first step after injury**.

This is a defensible design choice ("injury takes effect on the next full step"), but it is not what `REPORT.md`
§4 asserts ("its state slot becomes zero in the same step, so it cannot speak again through the recurrence") and
it is not what control `C2.2` tests — `C2.2` runs the lesion from a state whose damaged slot it then compares, and
scrambles only what the node *reads*, never what others *read from it*. **The control cannot fail on this case.**
Recommendation for R2 evidence, not implementation: either zero the outgoing contribution of a masked node
explicitly, or state the one-step lag as the intended boundary and add a control that measures it.

### Outgoing influence (priority 3) — control C2.2 is partially vacuous — **F-2**

A disabled node emits 0, so its outgoing weights multiply 0 and cannot matter. `C2.2` scrambles the damaged node's
bias, its input weights and its recurrent **row** — all of which are already inert — and asserts the outputs are
unchanged. I confirmed the assertion holds for the wrong reason: scrambling the **column** (what every other node
reads from it) also leaves the outputs unchanged, which shows the test is measuring "a zero emits zero", not
"the lesion is isolated". The claim it is cited for ("no later influence") is not established by it; **F-1** is
the case where later influence does exist.

---

## 5. Negative controls — are the 13 discriminating?

**Result: 13/13 pass, but not all 13 can fail.**

| control | discriminating? | note |
| --- | --- | --- |
| C1.1 B0 = product evaluator, 500 cases | **yes** | perturbation of the oracle proves it can fail |
| C1.2 all-ones mask = no mask | **yes** | |
| C1.3 B1 zero recurrence = B0, 200 cases | **yes** | |
| C1.4 state returned, not written into caller | **yes** | |
| C2.1 disabled node emits zero, bias excluded | **yes** | strong: inverted weights and bias |
| C2.2 recurrent lesion, no later influence | **NO — see F-2** | cannot fail; scrambles only inert parameters |
| C2.3 different lesions give different outcomes | **yes**, but weak | only asserts `!(a===b && b===c)`; 3 of 8 nodes |
| C2.4 lesion leaves genome and sibling untouched | **weak — see F-3** | sibling is a clone, not an independent individual |
| C2.5 same seed and state replay identically | **yes** | |
| C2.6 bad dimensions / non-finite values throw | **yes** | 9 bad-input cases, all nine throw `COG-*` |
| C2.7 genome + state round-trip preserves continuation | **yes** | |
| C2.8 B0 and B1 independently selectable | **yes** | asserts 138/202 parameters |
| C2.9 sensory loss expressible and separable | **yes** | |

**Bad-input counting (priority 4): accurate.** The `bad` array holds exactly 9 entries and the log line reads
"9 cases"; the tenth assertion (`I.fromLesions([8])`) is a separate `assert.throws` outside that count. No
miscount found.

### **F-3 — C2.4's "sibling" is not an independent individual**

`C2.4` clones the genome (`G.clone`), runs the lesion on one copy and checks the other is unchanged. A clone is
the same weights by construction, so this tests array aliasing only — it cannot detect a lesion leaking through
shared state, because there is no shared state in the fixture. Under the corrected directive (lesions act on a
separate individual integrity record, with genome, lineage brain and sibling state unchanged) the control should
use two individuals with *different* genomes, a shared lineage brain reference, and assert all three are
byte-identical afterwards.

---

## 6. Training / held-out separation, and whether evaluation alters state (priority 5)

| check | result |
| --- | --- |
| Train seeds `1–8`, held-out `101–108` | **disjoint, pass** |
| Held-out seeds used only for evaluation | pass |
| Evaluator writes into the caller's state | **never** — C1.4, re-verified |
| Evaluator writes into the genome | **never** |
| `evaluate()` returns fresh `hidden` each call | pass; no module scratch in B0/B1 |
| Lesions applied to the trained genome without weight change | pass |

**F-6 — the comparison is seed-locked, and its margin is smaller than the search's own variance.** The headline
"B1 did not outperform B0" rests on one hill-climb per cell. Repeating the food cell with a *different training
seed set* (11–18 instead of 1–8), leaving the held-out seeds and everything else untouched:

| net | held-out food, train seeds 1–8 | held-out food, train seeds 11–18 |
| --- | --- | --- |
| B0 | 8.375 | **6.625** |
| B1 | 7.625 | **7.875** |

The B0−B1 gap of −0.75 at the committed seeds becomes +1.25 at another equally arbitrary seed set. **The direction
of the food result is not stable across training seeds.** The report's own caveats (one hill-climb, parameter
budget not matched) point the same way, but the report still states the result as a finding ("It did worse on
food"). As a finding it is not supported; as an observation at one seed it is.

---

## 7. Benchmark methodology (priority 7)

| property | finding |
| --- | --- |
| Warm-up | **none declared or performed**; the same process runs the timed loop once after ~25 s of work |
| Operation counts | 284 ops/call for B0, 428 for B1 at `nh = 8` — **reproduced exactly** (counted, not estimated) |
| Parameter accounting | B0 138, B1 202; state 8 floats each — **reproduced exactly** |
| Calls per measurement | 50 000, one process, single thread, no isolation |

**F-4 — the timing is not reproducible and must not be quoted as a result.** Four measurements of the same code
on this host:

| run | B0 ns/call | B1 ns/call | ratio |
| --- | --- | --- | --- |
| committed `experiment.log` | 1157.8 | 1862.3 | 1.61 |
| my run 1 | 967.3 | 2307.0 | 2.39 |
| my run 2 (with warm-up) | 1201.6 | 1467.8 | 1.22 |
| my run 3 (with warm-up) | 1450.5 | 1950.4 | 1.34 |
| my run 4 (with warm-up) | 1986.5 | 2197.1 | 1.11 |

The ratio ranges 1.11–2.39 and **inverts in rank between runs**. The report's stated range ("B1 ≈ 1.3–1.5 × B0")
is one of several equally supportable readings. The absolute numbers vary by more than 2×. The parameter and
operation counts are solid; the timings are noise on this host and belong in the report only as "not measured
meaningfully", which the report does not say.

---

## 8. Lesion outcomes that improve performance (priority 8)

**Result: real and reproducible, not a scoring artifact — but under-reported.**

Scanning all eight single-node lesions plus intact, on a noisy untrained genome (seed 7, noise 0.6), 8 held-out
episodes per cell:

| net | task | intact | lesions that *improve* |
| --- | --- | --- | --- |
| B0 | food | 3.75 | node1 → 5.25, node3 → 5.13, node4 → 4.50, node5 → 4.63, node6 → 4.63, node7 → 3.88 |
| B0 | danger | 0.27 | node5 → 0.28, node7 → 0.27 |
| B0 | memory | 0.63 | none |
| B1 | food | 1.38 | node1 → 5.38, node3 → 5.00, node4 → 1.63, node6 → 2.50 |
| B1 | danger | 0.28 | node4 → 0.28, node5 → 0.36, node7 → 0.29 |
| B1 | memory | 0.00 | node0 → 0.13, node2 → 0.13, node5 → 0.25, node7 → 0.13 |

The improvement is a genuine network effect, not a fixture artifact: the score is read from the same episode
outcome under an unchanged rule, and the effect is large and monotone across seeds (B1 food node1 +4.0). The
cause is that the untrained template is dominated by node 0's food instinct, and removing competing nodes
recovers steering. **The report's lesion table shows only five lesion locations on trained genomes, where this
pattern is largely absent, and does not mention that improvement occurs at all.** A lesion study that only
reports degradation is selecting on direction; the improvement cases are the more informative ones for R2.

**F-7 — the reported lesion table is not reproducible from a fresh run in the same way.** The committed
`experiment-results.json` and my re-run agree on every score, every accepted count and every held-out mean, but
disagree on the recorded `brainRunSha256` (see **F-8**).

---

## 9. Serialization and exact continuation (priority 9)

**Result: continuation is exact; the record is not complete.**

| check | result |
| --- | --- |
| Genome + state JSON round-trip, outputs step-for-step identical | **pass** |
| Mask travels with the record and is validated on load | pass |
| Mask survives a partial lesion (0.4) and still continues identically | pass |
| Version, dimensions and kind checked on load; wrong values throw | pass |
| `nh` preserved | pass for `3` and for `0` |
| **B0 record carries no state** | by design (B0 is stateless) — stated |
| **State `t` is preserved but is not used by either evaluator** | cosmetic |
| **Mask `null` and an all-ones mask are not distinguished in the record** | harmless (they are numerically identical) |

**F-5 — serialization does not round-trip the product's `nh` semantics for a masked record.** The product's
`nh` is "active prefix"; a mask may name nodes at or beyond `nh`, and `deserialize` does not check that the mask
agrees with `nh`. A record with `nh: 4` and a lesion on node 7 loads cleanly and the lesion is silently inert.
This is a validation gap, not a numerical one, but it means a damaged record can be accepted as intact.

---

## 10. Negative B1 result (priority 6)

Reproduced **exactly** and without tuning: food B0 8.375 vs B1 7.625 (B1 wins 0/8), danger 1.000 vs 1.000
(0/8, saturated), memory 1.500 vs 1.250 (0/8). Every cell, accepted count and paired difference matches the
committed log to the last digit.

The result as *measured* stands. Its interpretation does not, per **F-6**: at a different training seed set B1
leads on food. The report's "**B1 did not outperform B0**" is a statement about one seed, not about the networks.

---

## 11. Findings

| id | severity | finding |
| --- | --- | --- |
| **F-1** | **P2** | Recurrent lesion boundary: a disabled node's *retained* state still reaches other nodes on the first post-lesion step, contradicting REPORT §4 and untested by C2.2. |
| **F-2** | **P2** | Control C2.2 is vacuous for its claim: it scrambles only inert parameters. It passes for any input. |
| **F-3** | P2 | Control C2.4 uses a clone, not an independent individual; it cannot detect leakage through shared lineage state. |
| **F-4** | **P2** | Timings are not reproducible (ratio 1.11–2.39, rank inverts); no warm-up; the report's "1.3–1.5×" is one of several readings. |
| **F-5** | P3 | Serialization accepts a mask naming nodes beyond `nh`, which then load silently inert. |
| **F-6** | **P2** | The B0/B1 comparison is single-seed; at another training seed set the food direction reverses. The negative result is an observation, not a finding. |
| **F-7** | P3 | Lesion improvement cases exist and are unreported; the lesion table reports only degradation. |
| **F-8** | **P1** | Every committed result log records `brainRunSha256 = d728c1ac…`, but the oracle at the reviewed pin computes `8e6a5350…`. The logs are from an earlier `sim.js`, and no `sim.js` in the branch history hashes to `d728c1ac`. The evidence bundle's recorded provenance does not match the code at the pin. |

### F-8 detail (provenance of the committed logs)

| artifact | recorded `brainRun` SHA-256 |
| --- | --- |
| `results/tests.log` line 2 | `d728c1ac6df743dd…` |
| `results/compare.log` line 3 | `d728c1ac6df743dd…` |
| `results/experiment-results.json` `meta.brainRunSha256` | `d728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9` |
| `REPORT.md` §3, §3.2; `R1-COGNITION-SPIKE.md` §21, §40 | `d728c1ac…` |
| **oracle at `e3e3c0e`, recomputed** | **`8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41`** |

`sim.js` is byte-identical at `4dc39a8`, `13cbf9a` and `e3e3c0e` (`01fd4203…`), so the committed logs cannot
have come from any commit on this branch. The scientific results are unaffected — my fresh run reproduces every
number — but the logs are not the output of the code at the pin, and every report line quoting `d728c1ac` is
quoting a hash that the pin cannot produce. `compare.log`'s three function hashes are likewise stale
(`a402841b…`/`eac27997…` versus `f0e94cf5…`/`44acea0d…` computed at the pin).

---

## 12. Integration commit `587391c` (AD-D006)

**Result: verified.**

| check | result |
| --- | --- |
| Commit | `587391cc49144aa9df102c31b234e2f700a3eb3f` — "Merge the frozen layout-shell-002 candidate eb938df onto main dcadbc1" |
| Parents | `dcadbc12…` (main, TIER-CI-001) and `eb938df…` (frozen candidate) — **two parents, as stated** |
| Diff vs `eb938df` | **exactly five files added**: `.github/workflows/tier-qualification.yml`, `tests/ci/package-lock.json`, `tests/ci/package.json`, `tests/ci/selftest.sh`, `tests/ci/tier.sh` |
| Product tree hash, `eb938df` vs `587391c` (excluding `.github/`, `tests/ci/`, `AI-COLLABORATION/`) | **identical**: `fc03e0609f9f34cea0ddab788db1074e32f4d2ff` |
| The five CI files retained from `dcadbc1` | **identical blobs** at `587391c` and `dcadbc1` — the merge took them whole, no conflict resolution altered them |
| Product files altered by the merge | **none** |

`freebuff/ls2-s10-dispositions` `b70d3bc9…` adds only six evidence files under
`AI-COLLABORATION/evidence/layout-shell-002/`; product tree hash also `fc03e060…`.

**No knockouts were executed on this runtime.** Windows remains cross-check only.

---

## 13. What this review does not establish

- **Qualified Linux bit-exactness is still owed.** Every number above is Node `v24.23.0` on win32 x64, one
  process. The B0/product identity is established for this engine; a different `Math.tanh` implementation could
  move the last bit on both sides together, and only a run on the qualified host can rule that out.
- The three evaluator paths agree *today*. Nothing here says they will after the next change to any of them.
- No production file, test runner, reference hash, save format or layout-shell file was touched, and none is
  recommended to be.
- This is not a production-readiness judgement, and no R2 implementation was begun.
