# R2 mutation protocol: separate stochastic streams

**Design note. No training, no implementation, no R2 authorization.**
2026-12-10. R1 results are preserved and are not recomputed here.

## 1. The defect this removes

In the frozen R1 code, `lib/genome.js` `mutate()` (pin `7a91b54`, lines 71-83)
draws every mutation from one stream, in one loop over hidden cells:

    for h in active cells:
        four feed-forward decisions and their values
        if the genome is B1: eight recurrent decisions and their values

The recurrent draws sit inside the same loop, so with the same seed the draw
sequence for the feed-forward block of cell `h+1` is shifted by the recurrent draws
of cell `h`. B0 and B1 therefore do not mutate the same homologous weights in the
same proposal, even though they share an inherited feed-forward block.

That is a real difference, not a preference. It does not invalidate the R1 result,
which compared cells rather than draw-matched proposals, and it must not be used to
revise R1 after the fact. For R2, where width varies across the matrix, it has to go.

A second, related property: because a mutation value is drawn only when its
Bernoulli decision succeeds, the number of draws depends on the outcomes. Two
architectures that make different numbers of decisions cannot stay aligned even
with one stream.

## 2. R2 rule

Each proposal uses two named streams.

| Stream | Covers | Draws per proposal |
|---|---|---|
| `ff` | the homologous feed-forward block: 14xH input weights, H hidden biases, 2xH output weights, 2 output biases, in a fixed locus order | always `5 * 138` draws at H=8 (four normal draws per locus, used or not), so the sequence does not depend on outcomes |
| `arch` | architecture-specific parameters: the HxH recurrent block, or the extra width beyond 8 | `5 * H*H` draws, used or not |

The `ff` stream always walks the same 138 homologous loci in the same order, for
every architecture, whether or not the architecture also has recurrent weights. The
`arch` stream is separate and cannot shift it. At H=8 the `ff` loci are exactly the
frozen B0 block, so an intact inherited block keeps its identity.

Why a fixed draw budget: a stream that consumes draws conditionally is not a
stream. Always drawing, then applying only when the decision succeeds, costs a few
hundred extra random numbers per proposal and makes the sequence independent of the
outcomes.

## 3. Derivation and independence

- Stream seeds are derived, not borrowed: `seed(role, arch, replicate, gen,
  proposal) = hash(protocol_seed || role || arch || replicate || gen || proposal)`
  reduced to 32 bits, with the hash and the reduction recorded in the manifest.
- `role` is `"ff"` or `"arch"`. Different roles never share a seed.
- A collision check runs at manifest creation over all `(role, arch, replicate,
  gen, proposal)` tuples used, and its result is recorded.
- Architecture ids are part of the derivation, so R6's `arch` stream is not a
  prefix of F12's.

## 4. Reporting

- Mutation rate and scale are fixed before final evaluation and recorded.
- The manifest records the expected and actual number of mutated loci, per proposal,
  per architecture, so a width difference is visible rather than inferred.
- One predeclared sensitivity analysis compares proposals with the same expected
  number of mutated weights, where rates make the counts differ.
- The genome record keeps its kind and width after mutation; mutation never changes
  either, and a length change is an error, not a reinterpretation.

## 5. Gates

| Gate | Requirement |
|---|---|
| M-01 | same `(protocol_seed, replicate, gen, proposal)` gives the same `ff` draw sequence at H=6, H=8 and H=12 |
| M-02 | adding or removing the `arch` stream does not change any `ff` draw |
| M-03 | no seed collision between roles or architectures inside a manifest |
| M-04 | mutation preserves kind and width; a wrong length is rejected with a named code |
| M-05 | the number of draws per stream depends on the architecture, never on mutation outcomes |

## 6. Relation to R1

R1's `mutate()` stays as it is. R1's numbers stay as they are. The R1 evidence does
not claim draw-matched proposals across B0 and B1, and this note does not add such a
claim. R2 adopts the two-stream rule before any width comparison, and reports the
R1 difference as a design reason rather than a defect in published results.
