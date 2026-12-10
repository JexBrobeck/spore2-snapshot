# COGNITION-DESIGN-001 — independent fixtures, revision R1

**Research only. No implementation authorization. No production change.**
Prepared 2026-12-10 from the GPT draft package `COGNITION-DESIGN-001`, which is kept
byte for byte in `original/`.

## Pins

| Pin | Meaning |
|---|---|
| `dcadbc122452ccc79820f3e8d61e00b80759b4ea` | base of this branch (`main` at the time of writing) |
| `4dc39a828d4179ed114985a6391d5a3d6cd37180` | production source read for the design claims in the draft |
| `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e` | R1a research evidence |
| `7a91b54` | R1b, frozen for Abacus review; not revised here |

Branch: `research/cognition-design-001`.

## What this revision changes

The GPT draft had three fixture gaps that an independent review named, and this
revision fixes them. It adds controls rather than new claims.

1. An explicit **always-left** controller shows the 50 % ceiling on balanced
   no-information choices. Abstention stays a separate outcome. The zero controller
   remains a negative control.
2. The crossover fixture now uses **two genuinely different parents** whose
   homologous circuit identities are declared data. It compares positional
   averaging, homology-aligned averaging and intact-parent inheritance.
3. A **mid-life injury** fixture pairs an injured branch against a zeroed-source
   reference, and two planted defects must be rejected for declared reasons:
   leakage to a healthy recipient, and resurrection of lost activation on recovery.
4. **Recovery** is checked twice: new activation must appear, and it must equal a
   network with no pre-injury history given the same inputs.
5. Every case declares its expected outcome, and every planted defect declares its
   rejection code. The run fails if a planted defect passes.
6. Python runtime provenance is recorded, and cross-runtime comparison uses a
   tolerance. The separate same-runtime B0 bit-exact contract is not touched.
7. The persistent latch is labelled a **demonstration**. A separate decay control
   shows a trace that fades below the response threshold.

## Files

| File | Contents |
|---|---|
| `known_answer_fixtures.py` | the revised fixtures; standard library only |
| `fixture-results.json` | raw JSON from the run recorded below |
| `EXPECTATIONS.md` | every case, its expected outcome, and its rejection code |
| `A00-FEASIBILITY.md` | design note for the variable-width R6/F12 evaluator (design only) |
| `MUTATION-STREAMS-R2.md` | mutation stream separation for R2, with the R1 defect it removes |
| `original/` | the GPT draft package, unmodified; `SHA256SUMS` holds their hashes |
| `SHA256SUMS` | hashes of every file in this package, for the file inventory |

## Run

    python known_answer_fixtures.py
    python known_answer_fixtures.py --out fixture-results.json

Exit code 0 means every declared expectation held and every planted defect was
rejected. A failure prints `FIXTURE FAILED <code>: <reason>` and exits 1.

Recorded run (see `fixture-results.json`):

- Python 3.11.9, Windows, `platform.platform()` recorded in the file.
- 15 cases, 2 planted defects, 2 caught, status `PASS`.

## Provenance and comparison rules

- `TOL = 1e-12` inside one runtime.
- `CROSS_RUNTIME_TOL = 1e-9` between runtimes. Results from two Python versions are
  compared as numbers, never as bytes.
- Measured example: the earlier draft fixture gave `-0.15329715788361534` on Python
  3.13.5 and `-0.15329715788361525` on 3.11.9 for the same recurrent case. The
  difference is about 9e-17. A byte comparison would reject an unchanged fixture.
- The product B0 oracle remains a **same-runtime, exact** contract in Node. It is a
  different contract, held by the R1b evidence, and this file does not alter it.

## Limitations

- Constructed mathematics only. Nothing here shows that a trained B1 learns a latch,
  that alignment helps evolution, or that any architecture is better.
- The homology map is given as data. This is not a general alignment algorithm and
  does not discover identities between networks.
- The aligned average is required only to sit between its parents on the declared
  inputs. Offspring superiority is neither required nor claimed.
- The injury fixture is a three-cell constructed network. It does not model a real
  trained circuit, and it does not test partial impairment values between 0 and 1.
- The decay control is a hand-set linear trace, not a learned one.
- Only Python 3.11.9 was available on this machine. The 3.13.5 figure above comes from the recorded run of the draft, so the cross-runtime rule is documented but was not re-exercised here.
- No training, no R2 implementation, no production files, no CI dispatch.

## Preservation

`original/` holds the five files of the GPT draft exactly as received. `SHA256SUMS`
records their hashes. Nothing in that directory was edited, and no R1 or R1a
artifact is modified by this branch.
