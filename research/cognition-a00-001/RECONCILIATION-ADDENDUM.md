# Reconciliation addendum — AD-D030 / AD-D033

Narrow successor to `research/cognition-a00-plan-001` at
`da9fccc53e66551274ce5a682985390ec5199432`. That delivery is left unchanged. This document records
only what changed when the full package and the binding rulings arrived.

## 1. Gate reconciliation

The binding register is A00-01…A00-10 of `SPEC-COGNITION-A00-001.md`. My earlier ten-item register
was a reconstruction from the seven-gate feasibility note plus the Director instruction. It is
withdrawn. The mapping used by the implementation:

| Canonical gate | What it now covers | Where |
|---|---|---|
| A00-01 | Three production forward paths, prefixes 3/4/6/8, F32/F64, `Object.is`, 250 cases per cell | `tests/t_a00_01_legacy.js` |
| A00-02 | Information contract, production sensory-adapter parity, call gating | `tests/t_a00_02_information.js` |
| A00-03 | Layout, offsets, basis probes, width-aware state and refusal of bad vectors | `tests/t_a00_03_layout.js` |
| A00-04 | Paired-history replay, sequence hashes, rejection before scoring | `tests/t_a00_04_replay.js` |
| A00-05 | A = 8→3→6→4→8 with actual evaluations, fresh versus reused, ownership | `tests/t_a00_05_reuse.js` |
| A00-06 | Numerical plants that execute altered implementations | `tests/t_a00_06_controls.js` |
| A00-07 | Original RNG vectors, matched loci, order independence, frozen block, budgets | `tests/t_a00_07_rng.js` |
| A00-08 | Persistence, counters, non-resumable records, rejection families | `tests/t_a00_08_persistence.js` |
| A00-09 | Injury, healthy memory, quiet release, inactive versus disabled leakage | `tests/t_a00_09_injury.js` |
| A00-10 | Source binding, step accounting, unique output, runtime claims | `tests/t_a00_10_evidence.js` |

Two of my earlier inventions were wrong and are dropped: "A00-02 rejects malformed inputs" (that is
A00-03 and A00-08 work) and "A00-09 is the persistence gate" (it is A00-08).

## 2. Binding rulings applied

| Ruling | Implementation |
|---|---|
| **G1** — reject restoration of previously inactive history | After a shrink evaluation the next state writes +0 into every inactive slot, so later growth reads zero history for those nodes. New activation is allowed; continuously active history survives. Test: `A00-05` width transitions and the stale-history plant. No previous-width metadata, no dormant memory |
| **G2** — Float64 is a control condition | `A00-01` runs an F32 cell and an F64 cell per prefix and reports them separately; the F64 cell is labelled a numerical-control condition on the same extracted source, never production parity |
| **G3** — exact count, first difference, maximum absolute difference | `a00-01-cells.json` records, per cell and per function, the exact count, the first difference and the maximum absolute difference. A signed-zero discrimination subcase shows a mismatch with zero absolute difference |
| **G4** — signed zero stays in persistence | `toJSON` canonicalises −0 to +0 and `A00-08` asserts the canonical result. Evaluator exactness still uses `Object.is`. Signed-zero cases were not excluded |
| **G5** — explicit active width | `A00` rejects a missing, zero, non-integer or out-of-range `A` with `COG-A00-A`. The oracle always passes an explicit `nh`; `think()`'s `nh<=0` fallback is not reachable |

Also applied: realized mutation counts are reported separately from their expectation (`A00-07`
budgets); B1-Z recurrent parameters are required to be zero and frozen (`A00-08`, `COG-A00-FROZEN`);
fresh and reused instances are compared from the same prescribed state (`A00-05`); persisted records
carry the complete developmental contract (`contractId`, version, `allowedSensors`, span, social)
needed for exact continuation (`A00-08`); inactive-source leakage and fully disabled-source leakage
are separate subcases (`A00-09`); precision mismatch and Float32 overflow are separate codes
(`COG-A00-PRECISION`, `COG-A00-F32-OVERFLOW`).

## 3. Original RNG vectors preserved

`fixtures/rng-test-vectors.json` is a byte-for-byte copy of the received artifact, SHA-256
`1aa979afcea44a10c507b72ee06966c47f91bcaa60a492050ef2d8a10edc761c`, equal to the attachment id.
`A00-07` validates all 12 vectors against the implementation; `A00-10` asserts the file hash. No
self-generated expectation replaces a received vector.

## 4. Worker dispositions — corrections

**W-F02 (`_half` implies `_jd`).** Do not assume it. Source at `e6979ab`: `_half` is set only at
`sim.js:1387`, after `_jobStep()`; `_jobStep` dereferences `_jd` at `sim.js:1817`; `_jd` is created
with `_job` at `sim.js:1751` and cleared at `1830`/`1836` before `_job` empties; `snapshot()` copies
`_jd` (`2909`) and `_half` is an ordinary saved field. So the implication holds on the normal path,
but no guard enforces it: `saves.js:266` validates `_jd` only when it is present. Corrected rule:
a save must **refuse** when `_half` is set and `_jd` is missing, and the test must construct that
state rather than trust the path.

**Close-up authority.** `Patch.feedBack()` (`closeup.js:699`) computes a lineage ratio and applies a
factor directly to `sp.cover[k]` on the planet. Under a boundary it must be split: `feedBack`
**proposes** a change; an explicit intervention **applies** it. Today the code applies it inside the
observation path, which is exactly the mixing the contract must remove. `Roamer` remains a separate
autonomous stepper (`loop.js:33`), not part of the close-up view.

## 5. Coverage

Delivered: 147 subcases in ten gates, 24 plant subcases. These are inventory figures, not targets;
no test was duplicated to reach a count, and no gate is weakened to make a number. Every plant fails
with its own named code, and a plant that survives, or fails for the wrong reason, fails the gate.
