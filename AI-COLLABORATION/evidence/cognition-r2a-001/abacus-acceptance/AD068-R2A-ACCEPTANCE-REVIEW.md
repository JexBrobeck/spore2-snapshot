# AD-D068 — R2a INDEPENDENT ACCEPTANCE REVIEW

Independent acceptance review and executable harness of the submitted R2a instrument, derived from
the fifteen-row checklist of AD-D063 as corrected by AD-D068.

| | |
|---|---|
| directive | AD-D068 / R2a independent acceptance review |
| implementation reviewed | `c10076ad5b00058a7738ad0ef351fd56aa6e8d70` — *cognition R2a: validate the delayed-choice instrument, controls and leakage audits* |
| publication reviewed | `9bd6b2bd5fbe0d358fca6ab532dce6bfed3874fb` — *cognition R2a: publish the validated instrument packet*, parent `c10076ad` |
| branch | `research/cognition-r2a-001` |
| implementation base | `de7ba31e` (accepted A00 plant closure), 21 files added, **zero** changes outside `research/cognition-r2a-001/` |
| publication delta | 15 files added, all under `AI-COLLABORATION/evidence/cognition-r2a-001/`, **zero** source or test changes |
| prior evidence | AD-D063 packet `bf43949a0c1e81d324304b0b7b2a25c422968c38` verified as six evidence-only additions |
| execution identity | Node **v24.23.0**, win32 x64, V8 `13.6.233.17-node.66` — Windows cross-check only |
| **verdict** | **READY** — 15 of 15 checklist rows pass; 2 P3 findings, 1 P2 finding, 0 blocking |

**Scope held.** No implementation repair, no training, no R2b, no G0, no production change, no CI
dispatch, no main write. Nothing was written into the tree under review: the runner executed from its
own disposable copy, and the review artifacts live on a separate evidence branch.

---

# 1. What was executed, and by what

The submitted runner was executed **unmodified** from a clean checkout at `c10076ad`.

| Run | Command | Result |
|---|---|---|
| gate run 1 | `node research/cognition-r2a-001/tests/run-r2a.js` | exit **0**, `overall PASS`, `runKind commit`, 4 gates, **66 subcases**, `copyVerifiedAfter true`, `runtimeQualified false` |
| gate run 2 | `R2A_KEEP_EXEC=1 …` | exit **0**, identical, per-gate metrics captured |
| publish | `--publish <fresh dir>` | exit **0**, `published 13 files` |
| verify | `node …/tests/verify-evidence.js <dir>` | exit **0**, `ok true`, declared 13 / actual 13, **0** changed, missing, unexpected, `lineEndingsNormalised []`, manifestProblems 0 |
| acceptance probe | independent 15-row probe (this packet) | exit **0**, **15 PASS / 0 FAIL** |

Per-gate identity from the kept copy:

| Gate | Status | Subcases | Metrics |
|---|---|---|---|
| R2A-01 | PASS | 16 | `episodes 3072`, `noInformationTwinPairs 16`, `matchedComparisons 96`, `noInformationControls 4` |
| R2A-02 | PASS | 27 | `ceilingChecks 16`, `decisionsScored 4096`, `informedLatchChecks 4`, `perfectMemory 1`, `externalTrace 1`, `misleading 1`, `timeout 1` |
| R2A-03 | PASS | 12 | `auditCells 12`, `detectorRuns 60`, `implementationPlants 5`, `plantDetections 5`, `noopControls 1`, `noopControlsDetected 0` |
| R2A-04 | PASS | 11 | `acceptedBasePin 1`, `dependenciesPinned 6`, `containmentChecks 1`, `sourcesPinned 24`, `changedPaths 21`, `gatesDeclared 4` |

**Execution identity of the submission itself.** The committed packet records
`runtime.node v22.13.0`, `v8 12.4.254.21-node.22`, `openssl 3.0.15+quic`, `glibc null`,
`runtimeQualified false` with reasons *platform is win32, not linux · node is v22.13.0, not v24.23.0 ·
glibc identity is not available*. My re-execution used Node v24.23.0. The four stdout/stderr logs are
**byte-identical** between the committed packet and mine; the gate JSONs differ only in
`startedAt`/`finishedAt`, in `manifest.branch` (`research/cognition-r2a-001` vs `HEAD`), and in the
runtime block of `r2a-04.json`. **The result does not depend on the Node version within this range**,
which is what a cross-check is for — but it is not a qualification claim, and the submission does not
make one either.

---

# 2. The fifteen checklist verdicts

| # | Requirement | Verdict | The decisive measurement |
|---|---|---|---|
| **R1** | Truth balance in every declared cell and paired comparison | **PASS** | 12 cells, each exactly **128 left / 128 right**; paired-set balance is **not** satisfied and the note below says why |
| **R2** | Full-history identity for matched and no-information controls | **PASS** | 1024/1024 `cue-absent` twin pairs hash **identically**; 64/64 informative twins differ on **exactly one cell** (`step 0, foodA`); the accepted A00 validator accepts all four controls |
| **R3** | Actual information delivered, including applied masks | **PASS** | delivered rows equal `raw × declared mask` in every condition; `cue-internal` and `cue-absent` carry the **same** mask (`11111111000011`) |
| **R4** | Cue presence, delay indexing, decision boundary | **PASS** | cue at step **0 only**; `rows = delay + 1`; `decisionStep = delay`, `deadline = delay + 1`; at-deadline → `correct`, +1 → `timeout`, `null` → `abstention`, `2`/`0.5`/`−1` → `invalid`; a correct-but-late answer is a **timeout** |
| **R5** | No hidden truth access (ids, callbacks, metadata, timing, order, streams) | **PASS** | each of the five plants trips **its own named code in all 12 cells**; real env and zero-edit no-op pass everywhere; the probe surface exposes **no** `truth`; a decision-time arm reading step 0 gets `COG-R2A-VIEW` |
| **R6** | Policy reset and independent episode state | **PASS** | 32/32 single-trial runs reproduce the full-run decision; forward and reversed trial orders agree; two runs identical |
| **R7** | Five mutually exclusive terminal outcomes | **PASS** | 144 arm × condition × delay tallies each sum to their trial count; each category exercised by a named arm (`absent` abstention, `late` timeout, `invalid` invalid) |
| **R8** | Attempted and overall accuracy denominators | **PASS** | all-abstain → `accuracy null`, `coverage 0`, overall `0`; all-timeout → `accuracy null`, overall `0`; mixed 5-trial set → `accuracy 0.5`, overall `0.2`, `coverage 0.4` |
| **R9** | Random-control assumptions and the 0.4063–0.5938 band | **PASS** | band = `0.5 ± 3√(0.25/256)` = `0.5 ± 0.09375` = **[0.40625, 0.59375]**, n = 256; random arm's draw is a hash of arm/condition/delay/id, **never** the truth (16/16 twin draws identical); all 12 realised cells inside the band, range `0.4453–0.5469` |
| **R10** | Hand-set recurrent latch and external-trace controls | **PASS** | latch accuracy **1** at delays 1/4/16/64 on `cue-internal`; with no cue it abstains 256/256 and accuracy is `null`; external trace **1**, inverted trace **0**; zero-parameter implementation abstains 256/256 |
| **R11** | Plant source origin, unchanged predicates, zero-edit no-op | **PASS** | all six loads resolve to `lib/env.js`; every `originalSha256` equals the real source digest; five plants **1 edit** each, all changed; `noop` **0 edits**, source unchanged |
| **R12** | Actual executable detection of each named defect | **PASS** | `timing` `TIMING`, `channel` `CHANNEL`, `order` `ORDER`, `identifiers` `ID` — each in **12/12** cells and first in declared order; `stream` trips `STREAM`+`CHANNEL` in 12/12 with `STREAM` first; no-op 12/12 clean |
| **R13** | Accepted A00 source preservation | **PASS** | the six A00 files and `sim.js`, `closeup.js`, `persons.js` are **object-identical** to `de7ba31e` |
| **R14** | Four-gate disposable execution and packet verification | **PASS** | exit 0, `runKind commit`, 4 gates, 66 subcases, `copyVerifiedAfter true`, `gitPresent false`; read-side verify `ok true` with **empty** `lineEndingsNormalised` |
| **R15** | Every fixture reports PASS/FAIL; a failed fixture is not dropped | **PASS** | 3 negative readings refused: a two-sigma band would admit outside values; a latch without a cue does not reach 1; an all-abstain set does not report accuracy 0 |

---

# 3. Substantive findings

## F-1 (P3, informational) — the delivered order is not a paired design, and nothing claims it is

Each cell's labels are exactly balanced (128/128), and `env.twins` constructs a genuine pair — same
index, same stream, opposite truths. But the delivered order is an **independent seeded shuffle**, so
consecutive positions are *not* a pair: measured opposite-truth consecutive pairs per delay are
**50 / 76 / 62 / 68 of 128**. Any consumer that treats adjacent rows as a matched pair would be
reading a design the instrument does not deliver.

This is **not** a defect. No module claims a paired design: `score.js` exports no paired summariser,
`controllers.js` consumes trials one at a time, and `CONDITIONS` has no `paired` flag. The twin device
is used exactly where it belongs — as an audit device in `leakage.js` and the gates. **Recorded so
that no later reader invents a pairing the submission never made.** If R2b wants paired inference, the
pairing must be added explicitly and its balance asserted; it is not R2a acceptance business.

## F-2 (P3, informational) — the no-information control is a *validator* control, not a *construction* control

The accepted A00 `assertComparison` **accepts** all four `cue-absent` twin pairs as
`no-information-control` (`ACCEPTED` at delays 1, 4, 16, 64) because the arms carry identical complete
histories and opposite truths — which is the A00 definition. The module's own gate (`R2A-01`) checks
the same property directly with `sequenceHash` and does not route through the A00 validator.

Both checks are correct and neither is circular; the observation is only that R2a does not use the
accepted validator as its external reference. **Recommendation (non-blocking):** calling
`assertComparison` once per control would bind the R2a control to the accepted contract by the same
instrument that will judge R2b.

## F-3 (P2) — "overall accuracy" is derivable but not reported

AD-D068 correction 6 requires two denominators. The module reports `accuracy` (attempted, `null` when
nothing was decided) and `coverage` `(correct+incorrect)/trials`, plus a signed `score`
`(correct−incorrect)/trials`. It reports **no field that is literally overall accuracy**
`correct/trials`. The value is exactly derivable (`accuracy × coverage`, or `correct/trials` directly)
and my R8 recomputation confirms it is 0 for a nonempty all-abstain and an all-timeout set — so the
requirement is *satisfied in substance*. But a consumer reading only `accuracy` from an all-abstain
cell sees `null` and has no adjacent number to fall back on.

**This is the one finding that touches a stated acceptance requirement, so it is recorded at P2.**
Recommended correction in a future revision: emit `overallAccuracy` alongside `accuracy`, so the two
denominators cannot be confused and no consumer has to reconstruct one from the other. It is a
one-field addition, not a redesign, and **it does not block acceptance**: nothing in the current
packet misstates a denominator.

## F-4 (P3, informational) — the reported band is an expectation band, and every realised cell is inside it

`ceilingBand(256)` returns `0.5 ± 3·√(0.25/256)` = `0.5 ± 0.09375`, i.e. **[0.40625, 0.59375]** with
σ = 0.03125. The band is applied to the **attempted** accuracy over 256 trials. Measured random-arm
accuracies over the 12 cells: **0.4453 – 0.5469**, all inside. Per AD-D068 correction 1, the 0.5 is an
**expected** accuracy, not an equality: the realised finite-sample value is not required to equal 0.5,
and it does not. The instrument's `assertCeiling` refuses to apply the band to an informed arm
(`cue-internal` and `cue-external` return `ceilingApplies: false`) — the mistake the R2 design names is
refused in code, not only in prose.

## F-5 (P3, informational) — the latch is a mechanism control and is reported as one

Hand-set parameters: `foodA→h0 = 4`, `h0→turn = 1.5`, `h0→h0 = 2`, `bias→h0 = 0`. Measured turn
magnitude at the decision frame is **0.8929** at every delay and every trial, signs all correct,
accuracy **1**. Per AD-D068 correction 4 the classification is by **sign**, so a fading magnitude that
kept its sign would still score 1 — verified independently: a synthetic pair with unit sign and
negligible magnitude scores 1. The instrument does **not** equate magnitude with accuracy anywhere, and
the module's own header calls the latch "a known-answer mechanism control … not a trained network and
nothing here is evidence that learning finds such a latch". The corrected fixed-point reading
(`h = tanh(w·h)`, whose stable solution here is `tanh(2·0.8929) = 0.8929`) reproduces the measurement.

## F-6 (P3, my own error, retained) — the plant module returns a record, not an environment

My first detection probe passed `plants.load(name)` straight into `leak.auditMatrix`, which received
`{exports, file, edits, …}` and found no `twins`/`makeTrials`. Every detector then "fired" with
`UNCAUGHT :: env.twins is not a function` — **five plants, sixty fabricated detections, and the no-op
"failing" too**. The tell was that the no-op also failed. Corrected by passing `record.exports`;
re-measured, each plant trips its own named code and the no-op is clean in all 12 cells.

This is recorded because it is exactly the failure mode the checklist exists to prevent: a detection
count that looks green and is an artefact of the harness. **A detector that fires with `UNCAUGHT` is
not a detection**, and the submitted `harness.js` gets this right — it requires the planted defect to
fail *with its declared code*, never merely with any exception.

---

# 4. Where the AD-D068 corrections landed

| Correction | Where it is satisfied | Evidence |
|---|---|---|
| **1** random choice has *expected* 0.5; deterministic and stochastic claims are distinct | `alwaysLeft`/`alwaysRight` are the deterministic paired controls (exactly 0.5 on 128/128); `random` is the stochastic arm and is reported as realised values inside a band, never as an equality | R9: band derivation, 12 realised cells 0.4453–0.5469 |
| **2** identical complete observations imply identical outputs only when genome, state, config, randomness and schedule also match | `sequenceHash` over the complete delivered history is the identity witness; the no-op loader keeps source and config fixed | R2: 1024/1024 identical pairs; R11: no-op 0 edits |
| **3** identical current observations may legitimately differ through recurrent state | the latch arm carries `h0` across the delay and is scored at the decision frame only | R10: latch 1 at every delay, no-cue abstention 256/256 |
| **4** fixed point `h = tanh(w·h)`; sign, not magnitude, classifies | `signChoice(turn)`; magnitude measured at 0.8929 and never used as accuracy | F-5 |
| **5** R2a must **enforce** its masks before evaluation | `deliver.history` applies `observation.apply(row, contract)` for every arm before the probe sees it, and `cue-absent` masks identically to `cue-internal` | R3: delivered = raw × mask, all conditions |
| **6** attempted accuracy `null` when nothing attempted; overall accuracy 0 for a nonempty all-abstain set | `summarise` returns `accuracy: null`, `coverage: 0`, `score: 0` | R8; **gap recorded as F-3** |

---

# 5. What is not an R2a blocker

Per the directive, the following are **not** treated as acceptance defects and are recorded only as
open downstream questions:

- the 256-trial-per-cell size, the four delays and the three conditions are **declared design choices**;
  their adequacy is an R2b inference question;
- no comparison matrix, optimizer budget or sample-size rule is declared — correctly, since none is
  needed to accept the instrument;
- `runtimeQualified: false` on Windows is **expected and correctly reported**; the submission makes no
  qualification claim, and neither do I.

---

# 6. Limitations

| # | Limit |
|---|---|
| **L-1** | Windows cross-check only (Node v24.23.0, win32 x64). No Linux execution, no qualification claim. |
| **L-2** | The acceptance probe re-derives the fifteen rows from the submitted modules; it does not independently re-implement the task engine, per the directive. |
| **L-3** | The committed packet was produced on Node v22.13.0; my re-execution on v24.23.0 reproduces the four logs byte-for-byte and the gate records modulo timestamps, branch and the runtime block. A third runtime was not tested. |
| **L-4** | `leakage.js` twin audits use 16 fixed indices; the gates use 5 (`R2A-01`) and the full 256 (`order`, `identifiers`). The twin sample is a declared choice, not an exhaustive sweep. |
| **L-5** | F-3 is a reporting gap, not a wrong number: I recomputed the overall denominator and it is correct. It is recorded at P2 because it touches a stated requirement. |
| **L-6** | No empirical claim of any kind. Nothing here says a trained network retains anything. |

---

# 7. Own errors, retained

1. **F-6** — passed the plant record instead of `record.exports`; produced 60 fabricated `UNCAUGHT`
   "detections" and a "failing" no-op. Caught by the no-op control, corrected, re-measured.
2. **A one-liner `require` of a `.json` written by a shell redirect** silently returned the *previous*
   run's file for one comparison; re-read from the committed packet tree instead of a stale path.
3. **A path assumption** (`spore2/AI-COLLABORATION/…`) pointed at the wrong checkout; the committed
   packet was read from a worktree at `9bd6b2bd`.

---

# 8. Recommendation

**READY.**

Fifteen of fifteen checklist rows pass against the exact submitted implementation `c10076ad` and its
publication `9bd6b2bd`. The four gates run green from a disposable copy of a clean commit, the packet
verifies on the read side with an empty `lineEndingsNormalised`, the accepted A00 sources are
object-identical to `de7ba31e`, the five leakage plants are one-edit alterations of the real
environment loaded through the accepted loader with a zero-edit no-op that earns no credit, and each
plant is detected in all twelve cells by its own named code.

Two P3 observations (F-1, F-2) and one P3 correction of my own error (F-6) are informational. **F-3 is
the only finding against a stated requirement** — overall accuracy is derivable and correct but not
reported — and it is a one-field addition that blocks nothing.

This review establishes that the instrument measures what it declares. It establishes **nothing** about
what any trained controller retains; that is R2b's question and remains open.

---

# Appendix — artifacts

| File | Contents |
|---|---|
| `AD068-R2A-ACCEPTANCE-REVIEW.md` | this packet |
| `ad068-manifest.json` | identity, verdicts, every measured value |
| `ad068-probes.json` | raw independent acceptance probe output (15 rows) |
| `ad068-repro.log` | runtime, checkout, module hashes, gate runs, verify, probe summary |
| `probes/ad068-probes.js` | the independent acceptance probe |
| `probes/repro-ad068.sh` | reproduction driver |
