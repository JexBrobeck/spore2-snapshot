# COGNITION-001 R1a — evidence note

Branch: `research/cognition-001-r1`. Parent (frozen R1 delivery): `e3e3c0e740fc258e32e3d2388cb1d456e5b41c49`.
This note records the facts a reviewer needs; the full account is `research/cognition-001/REPORT-R1A.md`.

Research only. No production file, save format, qualification harness or layout-shell file changed. R1's logs and R1's results JSON are untouched; R1a writes its own files beside them.

## Publication (AD-D011)

`0a67d05` fast-forwarded from `e3e3c0e` onto `research/cognition-001-r1`; `git ls-remote` showed `e3e3c0e` before and `0a67d05` after. `main` `dcadbc1` and `candidate/layout-shell-002` `eb938df` unchanged. Accepted for independent review, not final qualification.

Addendum facts (see `REPORT-R1A.md` section 11): the 25-file cumulative figure is against `e3e3c0e`; against `4dc39a8` it is 38 files, 5552 insertions, 0 deletions, all under the research and evidence folders. Operation count 428 → 420 is an accounting correction (a duplicate charge of the eight recurrent reads), not a computational change, and counts work R1a adds without charging. The R1a lesion sweep uses this experiment's trained genomes and cannot be compared with Abacus's exploratory measurement. Partial impairment scales the node's own output once at production; recovery re-grows through the recurrence and never restores lost activation. Signed zero is numerical canonicalization, not bitwise state identity.

## Commands and results

```
node research/cognition-001/lib/tests-r1a.js      # 13 retained + 6 new groups, 70 subcases, 21 rejections, exit 0
bash research/cognition-001/run.sh                # all of it, plus the production-diff check
```

## R1A-01 — recurrent injury boundary

The R1 recurrence read `prev[j]` for every node, so a node disabled at this evaluation still spoke to healthy nodes at the first post-injury step. Now a source node contributes only when `j < nh` and its current mask is not zero; a partly impaired node's stored value is read unchanged (no double scaling).

The control builds a non-zero edge from a damaged source to a healthy recipient with a prior activation of 0.9 and compares against a zeroed-state reference. The corrected B1 equals the reference exactly, at the first step and after; the frozen R1 evaluator (`lib/brain-b1-r1.js`) differs and is recorded as a rejection. Incoming rows and outgoing columns are separated and both are cut for a disabled node.

The R1 experiment's lesion rows are unchanged (0 of 30): those lesions start at birth with a zero state, so nothing was retained to leak.

## R1A-02 — runtime state

B1 requires `{h, t}` with eight finite values in [-1, 1] and an integer counter >= 0; B0 is stateless but validates a state if one is supplied. Fourteen subcases, all rejected with `COG-STATE`. Nothing is clamped.

## R1A-03 — provenance

| path | line endings | canonical (LF) SHA-256 |
| --- | --- | --- |
| `sim.js` `brainRun` | CRLF | `8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41` |
| `closeup.js` `think` | CRLF | `f0e94cf5647735b298692af9bbf9c221e5434721961c83a8b03d74ed1a202e72` |
| `persons.js` `forward` | CRLF | `44acea0d4d8812dc5b2998f3574b52e6f1a692632bab44eff13c6071fd842259` |

Abacus F-8 confirmed: the CRLF fingerprint of `brainRun` here is `d728c1ac…` and the canonical LF fingerprint is `8e6a5350…`. Raw fingerprint, git blob id, execution fingerprint and runtime are recorded separately in `results/provenance.log`. A tampered source fails the pin; the three sources have three different fingerprints.

## R1A-04 — serialization

Record version 2 with an explicit architecture identifier; every field validated before use; nineteen malformed records rejected. Signed zero is not preserved by JSON and is defined as harmless (tested). A full eight-entry mask with inactive slots is legal and those slots are inert; a state holding values above `nh` cannot influence evaluation.

## R1A-05 — isolation

Two individuals share one genome object with independent state and mask. Lesioning one leaves the other's outputs and state exactly equal to a control run, its mask intact and the shared weights byte-for-byte unchanged.

## R1A-06 — accounting

| count | value |
| --- | --- |
| R1 controls retained and passing | 13 groups |
| new groups | 6 |
| new subcases | 70 |
| planted defects rejected | 21 (the R1 leak, a tampered source, 19 malformed records) |

Lesion deltas over all eight single nodes: 1 improvement of 54 (B1 memory, node 3 off: 1.25 → 1.50), 36 impairments, 17 with no measurable effect.

## R1A-07 — timing

Counted operations per call: B0 284, B1 420. Whole call: 1298.8 ns vs 1720.2 ns; validation 459.6 vs 516.8 ns; hidden allocation 58.3 vs 47.9 ns. One training generation: 258.7 ms vs 303.4 ms. Repeated runs of the same code spanned 994–1775 ns, so the machine's spread exceeds any difference between the nets. **The protocol is not agreed with Abacus; nothing here is a comparison claim.**

## Residual limitations

Same-runtime bit-exactness only (Node 22.13.0, Windows x64); the qualified Linux runtime is still owed. No new seeds were spent; the R1 held-out seeds are shown for diagnosis and are not reserved for R2. Tasks remain bounded imitations. One hill-climb, no budget matching. B1's R1 underperformance stands only for its training configuration; an alternate training-seed run reverses the food comparison, and neither architecture is generally superior.
