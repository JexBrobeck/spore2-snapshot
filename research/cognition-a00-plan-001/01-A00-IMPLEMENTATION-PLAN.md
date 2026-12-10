# SPEC-COGNITION-A00-001 — implementation plan

**Plan only. A00 is not implemented here. No production change, no R2, no training, no CI, no
Worker migration.** Base pin `e6979ab40eaafd3f9aee947bce54b9ca9004ca59` (R1c, frozen). Received
design package preserved unchanged in `received-design-package/`.

## 1. The ten acceptance gates, as registered here

The received design note lists seven gates (`A00-FEASIBILITY.md:98-106`). The Director instruction
adds the execution-binding and evidence-safety demands that would otherwise have been an R1d. The
register below is therefore explicit: seven gates from the note (A00-01 widened per DES-F04 and the
decision ledger), plus three.

| ID | Gate | Requirement (exact) | Evidence artifact |
|---|---|---|---|
| A00-01 | Legacy equivalence | Parameterized evaluator reproduces the product `brainRun` **and** the frozen R1b B0/B1 outputs exactly at allocated H=8, active prefixes **3, 4, 6 and 8**, with **Float32 and Float64** weights, on a frozen input battery with the production sense mask | `results/a00-01-legacy.json`, one record per (prefix, precision, soc) |
| A00-02 | Rejection, never coercion | Wrong width, wrong mask length, out-of-range mask, unknown architecture, wrong genome length, non-finite value and precision mismatch are each rejected with a named code, before any read of state or input | `results/a00-02-rejections.json` |
| A00-03 | Inactive slots and mask exactness | An inactive slot is inert, not scrubbed; an intact mask is bit-identical to no mask at every width; a partial mask attenuates at emission once and is not reapplied to stored state | `results/a00-03-mask.json` |
| A00-04 | Continuation, isolation, finiteness | Two half-runs equal one full run; two evaluators interleaved share nothing; state and counter stay finite and safe for 10,000 steps | `results/a00-04-continuation.json` |
| A00-05 | Declared sensory contract | Each architecture carries a sensory contract record. The `prod-mask` contract reproduces `senseMask(nh, soc)` for nh 3/4/6/8 and soc 0/1; paired histories use one identical contract | `results/a00-05-sensors.json` |
| A00-06 | Trace span declared | Span is a scenario constant, not a function of width; no evaluator path imports `traceSpan` from `sim.js` | `results/a00-06-span.json`, source check |
| A00-07 | Named-reason plants | Every planted defect fails, and fails with its own named code; a plant that survives, or fails for the wrong reason, fails the gate | `results/a00-07-plants.json` |
| A00-08 | Locus-addressed randomness | Canonical key bytes, SHA-256 and the 52-bit midpoint variate are reproduced in JS **and** Python for at least 12 declared vectors; matched-locus counts hold for all five architectures; order independence holds over 202 B1 loci; the frozen block draws nothing | `results/a00-08-locus.json`, `fixtures/locus-vectors.json` |
| A00-09 | Source-execution binding and numerical assertion | Every executed source file is bound to the declared commit or an explicit content digest; every subprocess keeps its own exit code, signal and raw stdout/stderr; every numerical expectation is asserted in-process, not inferred from an exit status | `results/a00-09-manifest.json` |
| A00-10 | Evidence-directory safety | Unique disposable execution root and output directory, refusal of a root containing `.git`, byte-identical committed evidence before and after, and a containment check after the run | `results/a00-10-safety.json` |

**Gate A00-01 does not mean "a Worker" or "a training run". It means one evaluator and one battery.**

### 1.1 What "exact" means, and where it stops

- **Same runtime, same input, same weights: bit-exact.** Compared with `Object.is` on each output
  and each hidden value, not with a tolerance.
- **Different runtime: not bit-exact.** This was measured for this review. The received Python
  control script, re-run on CPython 3.11.9 / Windows, gives the same verdicts but 46 last-bit float
  differences against the claimed CPython 3.13.5 / Linux results (largest 2.22e-16; see
  `00-INDEPENDENT-REVIEW.md` §3). Any cross-runtime comparison must therefore declare a tolerance
  and must not be called exact. The design's proposed 1e-9 applies to constructed floats only.
- **R1b is a research contract, not a product contract.** The product has no recurrent brain, so
  A00-01's recurrence arm is research-to-research; its product arm is `brainRun` only.

## 2. Module layout (proposed, not created)

All under `research/cognition-a00-001/`. No production file is imported for writing; `sim.js` is
read only, to extract the oracle text at run time, as `lib/oracle.js` already does.

| Module | Exports | Responsibility | Est. lines |
|---|---|---|---|
| `lib/registry.js` | `ARCHS`, `get(id)`, `assertRegistry()` | The five arms only: `B0-8`, `B1-8`, `R6-6`, `F12-12`, `B1Z-8`, each `{ id, H, recurrent, mutableBlock, sensors, traceSpanDefault }`. Rejects any architecture not registered | 90 |
| `lib/layout.js` | `paramCount(arch)`, `indexOf(arch, locus)`, `lociOf(arch)`, `ffLoci(H)` | Physical layout: input row-major `h*NI+i`, hidden bias `NI*H+h`, output block `NI*H+H`, two output biases last, recurrent block appended. Locus to index, and the reverse | 120 |
| `lib/sensors.js` | `prodMask(H, nh, soc)`, `researchContract(arch)`, `CONTRACTS` | Declared sensory contracts as data. `prod-mask` reproduces the product level table; `research-14` enables all senses and zeroes the two call senses when `soc === 0` | 110 |
| `lib/state.js` | `checkState(arch, state, mode)`, `freshState(arch)`, `nextCounter(t)` | H-length state validation, range, signed zero declared, counter start and stored rules, no clamping | 140 |
| `lib/evaluator.js` | `evaluate(arch, params, state, inputs, cfg)` | The one arithmetic path. Bias, inputs, then sources, all inside each hidden cell, then outputs; mask at emission; inactive slots inert; returns `{ outputs, state, ops, cut }` | 180 |
| `lib/locus-rng.js` | `keyBytes()`, `sha256()`, `variate()`, `drawLocus()` | Canonical ASCII JSON key, no floats, no ambient cursor, first 52 bits, midpoint grid, two lanes | 90 |
| `lib/oracle.js` | `productOracle()`, `digestFor(arch)` | Extract `brainRun` text from `sim.js` at run time, record its digest, evaluate it with its own scratch buffers. One digest per width: product for H=8, own module for 6 and 12 | 90 |
| `lib/manifest.js` | `sourceRecord()`, `runRecord()`, `writeManifest()` | Source binding, subprocess accounting, assertion ledger | 160 |
| `lib/runner.js` | `runPlan(steps, outDir)` | Disposable root, unique output dir, raw logs, preserved statuses, containment check | 170 |
| `tests/t_a00_01_legacy.js` … `t_a00_10_safety.js` | — | One file per gate, same `group/plant` style as `tests-r1c.js` | 1,500 total |
| `fixtures/legacy-battery.json` | — | Inputs, weights, masks, and expected outputs per (prefix, precision, soc), frozen from the pin | data |
| `fixtures/locus-vectors.json` | — | 12+ vectors: key, hash, variate, role, lane, arch | data |
| `results/` | — | Written only by runs, in a disposable root, then copied with a manifest | data |

Total: about 2,700 lines of code plus fixtures. Roughly the size of R1b plus R1c.

## 3. Data contracts

Every contract is closed: unknown fields are an error, not ignored.

### 3.1 Architecture record

```json
{ "id": "R6-6", "H": 6, "recurrent": true, "paramCount": 140, "mutableCount": 140,
  "ffCount": 104, "recCount": 36, "frozenRec": false,
  "sensorContract": "prod-mask", "traceSpanDefault": 5 }
```

Rules: `paramCount === 17*H + 2 + (recurrent ? H*H : 0)`; `B1Z-8` has `paramCount 202`,
`mutableCount 138`, `frozenRec true`; nothing may infer the architecture from the length.

### 3.2 Genome record

```json
{ "arch": "F12-12", "H": 12, "len": 206, "precision": "f32",
  "weightsSha256": "<64 hex>", "params": [0.0, "…"] }
```

Rule: `len` and `arch` must agree with the registry; `params` may be a `Float32Array`,
`Float64Array` or array of finite numbers; length alone is never an identity.

### 3.3 State record

```json
{ "h": [0.0, "… H values in -1..1"], "t": 1234 }
```

B0-style arms: `null`. Recurrent arms: required. `t` is a safe nonnegative integer; a step may not
start at `Number.MAX_SAFE_INTEGER`.

### 3.4 Config record

```json
{ "nh": 6, "mask": [1,1,1,1,1,1], "sensorContract": "prod-mask", "soc": 1,
  "traceSpan": 5, "precision": "f32" }
```

Rules: `1 <= nh <= H`; `mask.length === H`; every mask value in `[0,1]`; `traceSpan` is a number and
is the same for both arms of a comparison unless it is the declared factor.

### 3.5 Result record

```json
{ "arch": "B0-8", "nh": 4, "precision": "f32", "sensorContract": "prod-mask", "soc": 1,
  "outputs": [0.0, 0.5], "state": { "h": [], "t": 0 }, "ops": 0,
  "sourceDigest": "<64 hex>", "battery": "<64 hex>", "pass": true }
```

### 3.6 Locus key record

```json
{ "role": "ff-shared", "rep": 0, "gen": 0, "proposal": 0, "locus": ["in", 0, 0],
  "lane": "decision", "arch": null,
  "key": "[\"spore2-locus-rng-v1\",\"constructed-control-v2\",\"ff-shared\",0,0,0,[\"in\",0,0],\"decision\",null]",
  "sha256": "f47012c4…", "variate": 0.9548351029497552 }
```

This exact row was reproduced in Node during this review (see §4 of the review). A00-08 owns the
full vector file; the received package does not contain one.

### 3.7 Run manifest (A00-09)

```json
{ "declaredCommit": "<40 hex>", "declaredDigest": null,
  "root": "/tmp/a00-run-…", "rootUnique": true, "refusedGitRoot": false,
  "sources": [ { "path": "sim.js", "role": "oracle", "bytes": 219000,
                 "worktreeSha256": "<64 hex>", "canonicalTextSha256": "<64 hex>",
                 "pinnedObjectId": "<40 hex>", "pinStatus": "ok" } ],
  "steps": [ { "id": "legacy", "argv": ["node", "tests/t_a00_01_legacy.js"],
               "exitCode": 0, "signal": null, "status": "ok",
               "stdout": "a00/legacy.stdout.log", "stdoutBytes": 1234, "stdoutSha256": "<64 hex>",
               "stderr": "a00/legacy.stderr.log", "stderrBytes": 0, "stderrSha256": "<64 hex>",
               "durationMs": 812 } ],
  "assertions": [ { "id": "A00-01/prefix6/f32/soc1", "expected": "<64 hex>", "observed": "<64 hex>", "pass": true } ],
  "evidenceUnchanged": true, "containment": "clean", "overall": "PASS" }
```

Rules: a missing `exitCode` is `null`, never 0; a step that did not run is `not-run`; the manifest
fails if any required step is not `ok`, if any assertion is false, if any source pin is not `ok`,
or if the evidence directory changed.

## 4. Rejection codes

| Code | Condition |
|---|---|
| `COG-A00-ARCH` | Architecture id not in the five-arm registry |
| `COG-A00-LEN` | Genome length differs from the registry's `paramCount` |
| `COG-A00-NH` | `nh` is not an integer in `1..H` (this is where nh=12 at H=8 must fail) |
| `COG-A00-MASK-LEN` | Mask length differs from `H` |
| `COG-A00-MASK-RANGE` | Any mask value outside `[0,1]` |
| `COG-A00-NUM` | Any weight, input, state or span value is not finite |
| `COG-A00-STATE` | State missing, wrong length, or hidden value outside `[-1,1]` |
| `COG-A00-COUNTER` | Counter not a safe integer, or a step starts at the ceiling |
| `COG-A00-PRECISION` | Declared precision differs from the array type supplied |
| `COG-A00-CONTRACT` | Sensory contract unknown, or two paired arms disagree |
| `COG-A00-FROZEN` | A frozen locus was asked to draw or mutate |
| `COG-A00-SPAN` | Trace span missing, non-finite, or inconsistent within a comparison |

## 5. Test inventory

Subcase counts are the plan's minimum. Every subcase has a name and appears in the results record.

| Gate | Subcases | Content |
|---|---:|---|
| A00-01 | 20 | 4 prefixes × 2 precisions × 2 soc values = 16 exact comparisons against `brainRun`; 4 comparisons against frozen R1b B0/B1 outputs at H=8 with nh 1..8; hidden-state and output-bias order checks |
| A00-02 | 16 | `nh` 0, 9, 12 at H=8; mask length 7 and 9; mask −0.1, 1.1, NaN; len 137, 139, 140 as B1; non-finite weight; unknown arch; precision mismatch; F12 genome offered as B1 |
| A00-03 | 14 | all-zero mask at H=3/4/6/8/12; all-one mask bit-equal to no mask at each width; partial 0.5 twice; masked node's retained state inert but not scrubbed; inactive slots nonzero and inert |
| A00-04 | 10 | 50+50 = 100 steps for B1-8 and F12-12; 10,000 steps finite for all five; counter monotone, safe, terminal refused; two evaluators interleaved |
| A00-05 | 12 | 16 (nh, soc) combinations against `senseMask`; senses-on counts 8/10/12/14; research-14 with soc 0/1; paired mismatch refused |
| A00-06 | 6 | span default 5; span as declared factor; no width derivation; source check that `traceSpan` is not imported; same genome at H=6 and H=12 with equal span is unaffected by width |
| A00-07 | 12 | see §6; each plant executed by the same predicate as its positive case |
| A00-08 | 14 | 12 vectors JS and Python; 5 matched-locus pairs; 202-locus order independence; frozen block draws nothing; lane and role separation; no float in key; key byte length recorded |
| A00-09 | 10 | source pin ok; tampered source caught; exit-code preservation; stdout/stderr raw and hashed; mismatch asserted not logged; missing step `not-run`; manifest fails on a false assertion |
| A00-10 | 8 | root refused when it contains `.git`; two runs get distinct roots and outputs; evidence hashes identical before and after; containment check; committed results not written |
| **Total** | **122** | |

## 6. Negative controls (planted defects)

Each plant must fail, with its own named code. The harness compares the code, not just the failure.

| Plant | Where | Planted defect | Must fail with |
|---|---|---|---|
| PL-01 | evaluator | Width silently clamped to `H` instead of rejected | `COG-A00-NH` |
| PL-02 | evaluator | Architecture inferred from genome length | `COG-A00-LEN` |
| PL-03 | evaluator | Sources summed before inputs (reordered sum) | A00-01 mismatch |
| PL-04 | evaluator | Accumulation in Float32 while weights are Float64 | A00-01 mismatch |
| PL-05 | evaluator | Mask applied again to stored state (double scale) | A00-03 |
| PL-06 | evaluator | Mask applied after the output linear sum | A00-03 |
| PL-07 | state | Inactive slots scrubbed to zero on read | A00-03 inert test |
| PL-08 | state | Counter allowed to start at the ceiling | `COG-A00-COUNTER` |
| PL-09 | sensors | Contract derived from width | A00-05 and A00-06 |
| PL-10 | sensors | `soc` ignored, call senses always on | A00-05 |
| PL-11 | locus RNG | Architecture tag included in shared keys | `SHARED_DRAW_MISMATCH` |
| PL-12 | locus RNG | Sequential PRNG cursor instead of locus keys | `ORDER_DEPENDENT_RANDOMNESS` |
| PL-13 | locus RNG | Frozen recurrent block mutated in B1-Z | `COG-A00-FROZEN` |
| PL-14 | runner | Runner reports "pass" from exit status while a numerical mismatch is logged | A00-09 |
| PL-15 | runner | Executed source differs from the declared digest | A00-09 pin |
| PL-16 | runner | Output written into the committed evidence directory | A00-10 |
| PL-17 | runner | Two runs share one output directory | A00-10 |
| PL-18 | harness | Comparison silent, no assertion emitted | A00-09 |

## 7. Battery and fixtures

`fixtures/legacy-battery.json` is generated once, at the pin, and then frozen with its own SHA-256:

- 8 input vectors of 14 values, deterministic and documented (not random at test time);
- 4 weight sets per precision, from a fixed seed and recorded seed string;
- weights in Float32 (product kind) and Float64;
- masks: intact, one-hidden-disabled, one-partial, all-disabled;
- 4 states for recurrent arms: zeros, saturated, random-in-range, signed zero.

The battery is data. A test that regenerates it at run time is not the same test.

## 8. Execution and evidence rules (A00-09, A00-10)

1. Run in a disposable copy of the tree, outside the repository, in a unique root. Refuse a root
   that contains `.git`.
2. A unique output directory per run; two runs never share one.
3. Every step is a subprocess with its own recorded exit code, signal and raw stdout/stderr files.
   No `| tee`, no `grep` in the status path.
4. Every numerical expectation is asserted in-process with a named code. A log line is not a
   verdict. This is the direct lesson of `compare.js` at the pin: it records `firstDiff` and
   `worst` and has no mismatch-dependent exit, so its exit status cannot stand for equality.
5. Every executed source file is recorded with bytes, worktree SHA-256, canonical text SHA-256 and
   pinned object id, and is bound to either the declared commit or an explicit digest.
6. Committed evidence is hashed before and after; a difference is a failure.
7. After the run, the execution root must be clean and containment must be reported.

## 9. Sequence

| Step | Work | Output |
|---|---|---|
| 1 | Registry, layout, sensors, state, evaluator | modules plus A00-02, A00-03, A00-04 |
| 2 | Frozen battery from the pin; product oracle binding | `legacy-battery.json`, A00-01 |
| 3 | Recurrent arms and frozen-block rule | A00-01 recurrence arm |
| 4 | Locus RNG module and vector file | A00-08 |
| 5 | Runner, manifest, assertion ledger | A00-09, A00-10 |
| 6 | Plants, wrong-reason check, full report | A00-07, exit report |

## 10. Out of scope

R2a tasks, training, held-out seeds, G0, Worker migration, production changes, the save format, R1c
revision, and any change to the received design package.
