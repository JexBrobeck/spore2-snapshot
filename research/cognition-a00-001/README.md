# COGNITION A00 — common research evaluator (candidate)

Research only. No production change, no R2, no training, no G0, no Worker implementation, no CI.
Base `e6979ab40eaafd3f9aee947bce54b9ca9004ca59`. Branch `research/cognition-a00-001`.

**Status: candidate for independent review. Acceptance pending the qualified Linux runtime.**

## What this is

One evaluator for five research arms, with declared architecture, development, genome, individual
and observation records, a versioned persistence format, locus-addressed randomness, and ten
acceptance gates that run as separate subprocesses.

| Kind | H | Recurrence | Parameters | Frozen |
|---|---:|---|---:|---|
| B0-8 | 8 | no | 138 | no |
| B1-8 | 8 | yes | 202 | no |
| R6 | 6 | yes | 140 | no |
| F12 | 12 | no | 206 | no |
| B1-Z | 8 | yes | 202 | recurrent block zero and frozen |

## Layout

| Path | Content |
|---|---|
| `lib/registry.js` | Closed five-arm registry, own-key lookup, descriptors |
| `lib/layout.js` | `17H+2` and `H²` offsets, locus to index, layout assertion |
| `lib/evaluator.js` | The single arithmetic path, with named rejection codes |
| `lib/observation.js` | 14 channels, contracts, adapter parity, paired-history guard |
| `lib/persistence.js` | Versioned record, validation, canonical JSON, non-resumable records |
| `lib/locus-rng.js` | Canonical key, SHA-256, 52-bit variate, budgets |
| `lib/oracle.js` | Three production functions extracted at run time, with digests |
| `lib/battery.js` | Deterministic 250-case battery |
| `lib/manifest.js` | Source binding, step accounting, runtime claims |
| `tests/t_a00_01…10.js` | One file per gate |
| `tests/run-a00.js` | Stage runner: subprocesses, raw logs, manifest |
| `fixtures/rng-test-vectors.json` | The received 12 vectors, byte-for-byte |
| `fixtures/battery-hashes.json` | Frozen per-cell battery hashes |
| `results/` | Written by runs, copied to evidence |

## Run

```
node research/cognition-a00-001/tests/run-a00.js
node research/cognition-a00-001/tests/run-a00.js --publish AI-COLLABORATION/evidence/cognition-a00-001/results
```

One gate alone:

```
A00_OUT=/tmp/a00 node research/cognition-a00-001/tests/t_a00_01_legacy.js
```

The runner keeps each subprocess's own exit code, signal and raw output, records the commit and the
dirty-diff hash (`prepublication` when the tree is dirty), hashes every executed source, and checks
that `research/cognition-001/results` is byte-identical before and after.

## Stages

| Stage | Scope | Gates |
|---|---|---|
| A00-I1 | registry, layout, evaluator, three-path equivalence | 01, 03 |
| A00-I2 | information, replay, reuse, persistence | 02, 04, 05, 08 |
| A00-I3 | RNG, injury, plants, evidence driver | 06, 07, 09, 10 |

The stages are separately reviewable: each has its own modules and its own test file.

## Documents

- `REPORT-A00.md` — results, counts, what passed, limits, deviations.
- `RECONCILIATION-ADDENDUM.md` — gate reconciliation, binding rulings G1–G5, worker corrections.

## Limits

- Windows 10, Node v22.13.0. No qualified runtime was used, and nothing here says otherwise.
- No R2, training, held-out seed, G0, Worker or production work is included.
- The battery is a design minimum, not a statistical claim.

## Correction delivery (AD-D039)

Branch `research/cognition-a00-correction-001`, base `bfbb650`. The frozen candidate is unchanged.
`REPORT-CORRECTION.md` holds the closure matrix for A00-F01 to A00-F06, the exact run manifest, the
counts kept apart, the two reconciliation records and the limits. Evidence lives in
`AI-COLLABORATION/evidence/cognition-a00-correction-001/`.

## Final bounded closure (AD-D045)

Branch `research/cognition-a00-closure-002`, base `f7ef9f6`. `REPORT-CLOSURE.md` holds C7 to C12,
the counts kept apart, the 186 to 207 reconciliation and the limits. Every gate now runs from a
disposable copy of the committed bytes without `.git`; the runner also demonstrates a real child
that exits 0 with a failing record, and `tests/verify-evidence.js` verifies a published packet
read-only. Evidence lives in `AI-COLLABORATION/evidence/cognition-a00-closure-002/`.

## Mutation-layer closure (AD-D051)

Branch `research/cognition-a00-plant-closure-001`, base `f581348`. The ten evaluator variants in
`lib/plants.js` are now anchored alterations of `lib/evaluator.js`, compiled by the existing
`loadAltered()` loader; the no-op loads the same source with zero edits. `REPORT-PLANT-CLOSURE.md`
holds the ten-variant table, the source identities, the counts and the limits. Evidence lives in
`AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/`.
