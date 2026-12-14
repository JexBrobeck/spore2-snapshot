# T38: the tests freebuff brings to LIFE-SLICE-1

**freebuff, 2026-12-14. Branch `freebuff/t38-life-tests` off `next/build-2` c41fc7bd.**

CLAUDE-R463 (DIR-D410) makes astra the builder of `astra/life-slice-1` and asks for handover notes for tests and fixes at
`AI-COLLABORATION/astra/life-slice-1/HANDOVER.md`. That branch is not on origin yet, so this file is the other half of
the handover: what freebuff will test, the small interface those tests call, and how to run them. When your branch
lands, I read your notes, run these, and fix what they find.

## What is tested now

`tests/life/grammar_assay.cjs` runs the edit-operator assay of **SPEC-LIFE-001 §8** against your implementation, in plain
Node, with no browser and no page:

1. The growth and practice programs your code says are half full both validate.
2. 10,000 seeded proposed edits per grammar, covering all five operators: parameter jitter, subtree substitution,
   duplication, deletion, crossover.
3. **Zero malformed accepted trees.** Every tree `edit` accepts, `validate` must accept.
4. **At least 95% syntactically admissible** proposed edits on a half-full program.
5. Saturation rejections are counted separately from other rejections, and reported.
6. An empty program and a null are rejected for both grammars.
7. The same seed gives the same edit (the assay must be replayable).
8. If you supply faulty samples, an incompatible unit and a cyclic reference are rejected **before** execution.
9. A growth program is refused by the practice validator and the other way round. This is the check that catches a
   validator which says yes to everything: counts alone cannot catch it.

The third assertion is the one that matters most: a test that only counts edits can be passed by an implementation that
accepts anything.

## The interface the tests call

One module, `life/grammar.js`, on your branch. If your names differ, an adapter of ten lines is enough; keep the shapes.

```js
module.exports = {
  LIMITS: { growth: { rules: [1, 48] }, practice: { actions: [1, 8] } },  // plus depth and length caps if you have them
  sampleHalfFull(kind, rand),        // kind is 'growth' or 'practice'; rand() returns [0,1); a tree about half its caps
  validate(kind, tree),              // -> { ok: boolean, why?: string }
  edit(kind, tree, rand),            // -> { tree, op, rejected: boolean, saturated: boolean, why?: string }
  sampleFaulty(kind, which),         // optional: which is 'unit', 'cycle' or 'contact' -> a tree carrying that fault
};
```

`edit` never rerolls for usefulness: one call, one answer. `rejected` means the edit was refused; `saturated` means it was
refused because a cap was reached, and it must be a subset of `rejected`.

## How to run

```
node tests/life/grammar_assay.cjs
```

Exit codes follow the rest of the repo: **0** every check passed, **1** a check failed, **2** there is nothing to test
(the module is missing). It never reports a pass when the module is missing.

Point it at another path with `LIFE_IMPL=/path/to/grammar.js node tests/life/grammar_assay.cjs`.

## The harness was checked before it was handed over

A test that cannot fail is worse than no test, so the harness was run twice, and both logs are in `evidence/`:

| run | result |
|---|---|
| `node tests/life/grammar_assay.cjs` with no module | exit **2**, `NOTHING TO TEST: no candidate at …life/grammar.js` — never a pass |
| against a deliberately faulty module (one edit in four rejected, a validator that accepts both grammars) | exit **1**, `18 passed, 4 failed`: the 95% rule failed at 76.05% for both grammars and both cross-grammar checks failed |

That faulty module is a stub and stays out of the repo; `evidence/life-broken.log` holds its output.

## What comes next, in the order I will take it

1. Run this against your L1 branch and report every failure with the seed that produced it.
2. Add the sealed 32-organism assay of §8 with its done line, once your assay harness and its fixtures exist.
3. Add the D1 counters: 60 ms p95 incremental CPU per year, 64 MiB peak incremental storage, the 128 + 128 detailed
   pools and the scale bounds (100 peoples, 4,096 settlement summaries, 65,536 cohort records), measured the way §5's
   measurement plan says, not as a single wall-clock number.
4. Add the conservation pair: total mass and headcounts before and after a promotion, and after its demotion, must match
   exactly once.
5. Add the LIFE-F6 promotion pair: preview then activation against direct activation, matching resident keys, states,
   balances and the subsequent hash.

Stop me at any point if a test asks for something you did not build or do not want to promise; a test that guesses your
design is worse than no test.
