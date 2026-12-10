# A00 — feasibility note: a variable-width research evaluator

**Design only. Not implemented. No production change. No R2 authorization.**
2026-12-10, branch `research/cognition-design-001`, base `dcadbc1`.

The question: what must exist, beyond the accepted R1b contract, before R6
(14-6-2 plus 6x6 recurrence) and F12 (14-12-2) can be evaluated without the
comparison being rigged by the harness?

## 1. Why R1b cannot serve as it stands

R1b is fixed at one width. `lib/dims.js` reads the product brain, asserts
`NI 14 / NH 8 / NO 2 / NW 138` at load, and every evaluator validates a genome of
exactly 138 or 202 weights, a mask of exactly eight entries and an active prefix of
1..8. That is correct for B0 and B1 and it rejects 140 and 206 by design.

So R6 and F12 need a second evaluator, not a patched R1b. Patching R1b would put
R2 pressure on a frozen contract.

## 2. Required interface

    evaluate(params, state, inputs, cfg) -> { outputs, state, ops }

- `params`: length `17H + 2` for feed-forward, `17H + 2 + H*H` for recurrent.
  Layout stays the product order: input block row-major `h*NI + i`, hidden biases at
  `NI*H`, output block at `NI*H + H`, the two output biases last, and the recurrent
  block appended after the inherited block.
- `cfg = { nh, mask }`: `nh` is the active prefix, 1..H; `mask` has H entries in 0..1.
- `state`: `{ h: H floats, t: safe integer }` for recurrent kinds; explicit
  statelessness for B0-style kinds.
- Architecture record: `{ id, H, recurrent }` with the kind stored in the genome
  record. With more than one width in play, a length alone no longer identifies the
  kind, so inference by length must stop.

Summation order must be preserved (hidden cells, then source cells, then outputs).
A reordered sum is still correct arithmetic and no longer bit-comparable to R1b.

## 3. Independent sensory contract

Production `senseMask(nh, soc)` maps a width to a `brainLevel` of 0..3 and switches
senses on by level: calls at level 1 (and only when `soc > 0`), food traces at level
2, remembered ground at level 3. The four levels are 3/4/6/8 cells. There is no
level for 12 cells, and "6 cells" in research is not the product's six-cell level in
any developmental sense.

Therefore the research evaluator needs its own sensory contract, declared as data:

- default: all 14 senses available, with the two call senses zeroed when social
  capability is 0 (this keeps the product's social gate, which is a capability rule
  and not a width rule);
- the contract is a per-architecture record, not a function of `H`;
- a comparison that means to test information availability varies the contract as
  a declared factor, never as a side effect of width;
- record the consequence honestly: F12's four extra hidden cells buy no extra
  senses, so a width comparison is a capacity comparison, not an information
  comparison.

Every paired-history check (E01) must be evaluated against the declared contract
for each architecture, not against the product's level table.

## 4. Trace span

Production `traceSpan(nh)` returns 5 s at eight cells and 2 s below. Reusing it in
R2 would tie memory span to width and confound the E01 delay curve with the
architecture factor; for 12 cells it is undefined by the product.

Research rule: `traceSpan` is a declared scenario constant (default 5 s), applied
identically to every architecture inside a comparison. Varying it is allowed only
as its own declared factor.

## 5. State, counters, serialization

Keep the accepted R1b rules unchanged:

- counters are safe nonnegative integers; a stored successor is always safe;
- resumable recurrent kinds require a valid state; a genome-only record is a
  different, non-resumable kind;
- masks have H entries in 0..1; inactive slots stay legal and inert; partial
  impairment attenuates at emission and is not reapplied to stored state;
- signed zero is declared, not byte-identical;
- the record names kind and width, so a 140-weight genome can never be read as a
  truncated B1.

## 6. Bit-exactness policy

- The only product anchor is the 8-cell B0 oracle. A01 keeps depending on it, and
  this note changes nothing about it.
- R6 and F12 have no product counterpart. Their arithmetic is the same formula in
  double precision, but no equality with the product is claimed or tested.
- Each width gets its own oracle digest, computed from its own source at run time
  and recorded with the results.
- Before any H=6 or H=12 result is accepted, the parameterized evaluator must
  reproduce the frozen R1b B0 and B1 outputs exactly at H=8 on a fixed input
  battery. That is the only proof that parameterization did not change arithmetic.

## 7. Gates

| Gate | Requirement |
|---|---|
| A00-01 | parameterized evaluator reproduces R1b B0 and B1 exactly at H=8 |
| A00-02 | wrong width or wrong mask length rejected with a named code, never coerced |
| A00-03 | inactive-slot no-op and intact-mask exactness hold at every width |
| A00-04 | deterministic continuation, reset isolation, finite state |
| A00-05 | sensory contract declared per architecture and identical across paired histories |
| A00-06 | trace span declared, not derived from width |
| A00-07 | planted defects rejected: wrong-width acceptance, off-by-one mask, recurrence read beyond the active prefix |

## 8. Effort, risks, non-goals

Effort: one module plus a validation layer and a fixture set, roughly the size of
`lib/dims.js` plus `lib/validate.js`. It is not a large build. The risk is not the
code, it is the protocol around it.

Risks:

- **Silent arithmetic drift.** A parameterized loop is not automatically identical
  to the frozen one. A00-01 is the guard.
- **Capacity read as information.** R6 and B0 have close parameter counts, but a
  six-cell brain with all senses is not the product's six-cell animal.
- **Initialization confusion.** R6 and F12 have no natural inherited block from B0.
  Identical seeds do not give identical parameters. Initialization must be
  predeclared per width and verified by initial behavior distributions.
- **Mutation stream shift.** Covered by `MUTATION-STREAMS-R2.md`; without it, a
  width change silently changes which homologous weights get mutated.

Non-goals: implementation, training, new save formats, production files, test
runner changes, CI, and any change to R1, R1a or R1b evidence.
