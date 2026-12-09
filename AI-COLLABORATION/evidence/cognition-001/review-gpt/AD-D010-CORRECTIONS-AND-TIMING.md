# AD-D010 — R1 independent review: corrections, timing investigation and F-2 evidence

**Appends to:** `COGNITION-001-R1-INDEPENDENT-REVIEW.md` (same folder). The original eight findings are preserved
unchanged; nothing below erases them.
**Pin:** `e3e3c0e740fc258e32e3d2388cb1d456e5b41c49`. **Runtime:** Node `v24.23.0`, win32 x64 — cross-check only.

---

## 1. F-8 — CORRECTED (original finding preserved)

**Original finding, as reported:** the committed logs record `brainRunSha256 = d728c1ac…` while the oracle at the
pin computes `8e6a5350…`; no `sim.js` on the branch hashes to `d728c1ac`, so the logs were recorded as not being
the output of the code at the pin.

**That conclusion was wrong. The cause is line endings, and I confirm the Director's explanation.**

| representation of the extracted `brainRun` text | SHA-256 |
| --- | --- |
| LF | `8e6a53505e25f3551b95c916eb9bc64fbcb66b2cefbb8d87fd2d793350b2ac41` |
| **CRLF** | **`d728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9`** |

Confirmed independently, on all three evaluators named in `REPORT.md` §3.2:

| function | LF | CRLF | recorded in the report |
| --- | --- | --- | --- |
| `sim.js` `brainRun` | `8e6a5350…` | `d728c1ac…` | `d728c1ac…` — matches CRLF |
| `closeup.js` `think` | `f0e94cf5…` | `a402841b…` | `a402841b…` — matches CRLF |
| `persons.js` `forward` | `44acea0d…` | `eac27997…` | `eac27997…` — matches CRLF |

**Checkout representations, as far as this host shows.** The git blob for `sim.js` at `e3e3c0e` contains LF only
(the extracted text has no CR), and `core.autocrlf` is unset here — so the worktree is LF and my hashes are LF.
The logged fingerprints are the CRLF form, which is what a Windows checkout with `core.autocrlf=true` would read.
That is consistent with the report's own statement that it ran on "MINGW64 (Windows)".

**What this does and does not change:**

- **Changed:** the logs are not evidence of a different evaluator. They are evidence of the same evaluator text
  read with CRLF line endings. There is no provenance defect, and the review's implication of one is withdrawn.
- **Unchanged, and still a real (minor) observation:** the recorded hash is a function of the working tree's line
  endings, not of the committed content. The same commit therefore yields two different "provenance" hashes
  depending on how it was checked out, and a comparison against a pinned constant would fail on a legitimate
  checkout. This is a robustness remark about the oracle's guard, not a finding against the research.
- Every other number in the review stands: all scores, accepted counts, means and paired differences reproduce
  exactly, as reported.

---

## 2. F-2 — clarified: inability to detect, versus leakage being absent

The original wording risked conflating two things. They are separated here.

**The measured fact (unchanged).** In B1 a disabled node's own slot is zeroed in the step the lesion applies, so
its **outgoing weights multiply zero** and cannot matter. Scrambling those weights can never change an output,
whatever the input, state or genome. `C2.2` scrambles only parameters of that kind — the node's bias, its input
weights and its recurrent **row** — so it is structurally incapable of failing.

**The distinguishing case (new evidence).** The leakage in **F-1** is not through the outgoing weights; it is
through the *retained value in `prev[]`*, which other nodes read. So a constructed **nonzero retained state** is
what discriminates — not a constructed edge. Exact construction:

| item | value |
| --- | --- |
| genome | `G.initB1(21, {})`, then `w[NW + 4*8 + j] = 2` for all `j` (node 4 reads everyone) and `w[NW + h*8 + 4] = 3` for all `h` (everyone reads node 4) |
| input | `Float64Array(14)`, `inp[7] = 1`, `inp[0] = 0.5`, all other entries 0 |
| state before lesion | one intact step from `freshState()`; `state.h = [-0.266989, -0.167099, 0.777680, 0.067646, **0.180721**, -0.010620, -0.256014, -0.075540]`, `t = 1` |
| mask | `I.fromLesions([4])` |
| changed indices | `142, 150, 158, 166, 174, 182, 190, 198` (`NW + h*8 + 4`, `h = 0…7`) |

| case | output `[turn, thrust]` |
| --- | --- |
| A — masked, outgoing column intact | `[-0.15362970606808368, 0.890816569113433]` |
| B — masked, outgoing column set to `-9` | `[0.8372368762028299, 0.17128085591633072]` |
| C — same scramble, but from an **all-zero** state | **identical outputs** (scramble changes nothing) |

**Reading.** A and B differ, so the disabled node's influence is real and it travels through the retained
`prev[4] = 0.180721` that the other seven nodes read. C shows the influence disappears when there is no retained
value — which is why the original probe from `freshState()` found nothing and why `C2.2` cannot see it.

**Conclusion, stated precisely:** the outgoing-column perturbation discriminates **only when the state is
nonzero**; the test's inability to detect leakage is a fixture limitation (it starts from a state that does not
exercise the path), **not** evidence that leakage is absent. Leakage is present, and A/B measure it.

---

## 3. Bounded timing investigation

**Protocol executed as directed.** Frozen `e3e3c0e`; scratch files outside the repository
(`raw/timing.js`, `raw/drive.sh`, `raw/raw.jsonl`). Same host, runtime, genomes (`G.initB0(1000)`, `G.initB1(1000)`),
input sequence (64 fixed vectors, identical in every process) and evaluation count (50 000 per architecture per
process). Explicit warm-up of 20 000 calls **per architecture**. Twelve independent process executions. Order
alternated 01 / 10 by process parity, not by the previous result. Every timing recorded in `raw/raw.jsonl`.
Outputs consumed: a checksum of every output is accumulated and returned, and it is **identical in all twelve
processes** for all four measurement cells — the timed work was actually performed, and was identical work.

Two measurement cells, separated as directed:

- **validated** — the evaluator as shipped: input/genome/mask validation, plus a fresh hidden buffer and state
  object allocated per call.
- **kernel** — the same arithmetic with no validation and reused scratch. **Diagnostic only**; it is not the
  shipped path and no claim is made about it beyond this.

### Results (ns per call)

| cell | n | median | min | max | p10 | p90 | spread |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B0 validated | 12 | **1458.3** | 1215.4 | 1545.2 | 1334.1 | 1542.5 | 1.27× |
| B1 validated | 12 | **1608.3** | 1375.2 | 3890.1 | 1513.6 | 3716.3 | 2.83× |
| B0 kernel | 12 | **785.9** | 666.5 | 908.1 | 700.2 | 862.6 | 1.36× |
| B1 kernel | 12 | **760.5** | 621.7 | 1862.5 | 653.3 | 796.7 | 3.00× |

### Paired ratios (B1 ÷ B0, same process)

| cell | median | min | max | B1 slower in |
| --- | --- | --- | --- | --- |
| validated | **1.134** | 0.892 | 2.670 | 11 / 12 |
| kernel | **0.986** | 0.685 | 2.159 | 5 / 12 |

### Per-process record

| # | order | B0 val | B1 val | ratio | B0 kern | B1 kern | ratio |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 01 | 1542 | 1375 | 0.89 | 908 | 622 | 0.68 |
| 1 | 10 | 1539 | 1743 | 1.13 | 803 | 797 | 0.99 |
| 2 | 01 | 1413 | 2222 | 1.57 | 729 | 760 | 1.04 |
| 3 | 10 | 1545 | 1611 | 1.04 | 808 | 773 | 0.96 |
| 4 | 01 | 1215 | 1555 | 1.28 | 700 | 741 | 1.06 |
| 5 | 10 | 1334 | 1514 | 1.13 | 716 | 653 | 0.91 |
| 6 | 01 | 1343 | 1677 | 1.25 | 806 | 791 | 0.98 |
| 7 | 10 | 1460 | 1606 | 1.10 | 667 | 756 | 1.13 |
| 8 | 01 | 1400 | 1558 | 1.11 | 769 | 719 | 0.94 |
| 9 | 10 | 1464 | 3716 | 2.54 | 741 | 761 | 1.03 |
| 10 | 01 | 1457 | 3890 | 2.67 | 863 | 1863 | 2.16 |
| 11 | 10 | 1521 | 1542 | 1.01 | 860 | 771 | 0.90 |

### What this supports

1. **The shipped evaluator has a small, consistent cost difference that is not the arithmetic.** B1 is slower in
   11 of 12 processes at the shipped path, median ratio **1.13**, while the bare kernel is at parity (median
   0.986, 5 of 12). B1 is not doing ~1.5× the arithmetic in the timed loop: it does 202 weights of which 64 are
   recurrent and read a state array, against B0's 138 — the difference is real but modest, and most of the
   validated gap is per-call allocation and validation, which B1 does not do more of. The likely cause is the
   extra allocation of the returned state object and its `Float64Array`, and the extra branch on `state.h`.
2. **The host cannot produce stable measurements at the tail.** Two processes (9 and 10) show B1 validated at
   3716 and 3890 ns against a median of 1608 — 2.4× — and in process 10 the *kernel* moves too (1863 vs 760).
   That is a host/OS scheduling artifact, not a property of either evaluator. Spread is 2.8–3.0× on the B1 cells
   against 1.3× on B0, so the instability is one-sided and lands on the second architecture measured in those
   processes. **Instability is an acceptable finding and it is reported as one**: the medians above are the only
   figures worth quoting, and only as an order-of-magnitude statement.
3. **The earlier committed figure is not reproducible and the review's F-4 stands.** The committed
   `experiment.log` reported 1157.8 and 1862.3 ns/call (ratio 1.61) with no warm-up and one process. Under this
   protocol B0 validates at a median 1458 ns — higher, not lower — and the ratio is 1.13, not 1.61. Neither the
   absolute numbers nor the ratio from the report should be quoted.

**No production performance threshold is proposed or implied. No claim of qualified Linux timing is made.**
Every figure here is Node `v24.23.0` on win32 x64, cross-check only.

---

## 4. Exploratory results retained, not extended

Per AD-D010, the two exploratory items stand as exploratory and were **not** developed further. No optimization
sweep was run, and no seed was selected:

- **F-6 / alternative training seeds.** Held-out food under training seeds 11–18 instead of 1–8: B0 6.625, B1
  7.875, against B0 8.375 / B1 7.625 at the committed seeds. Recorded as one observation showing the direction is
  not stable; it is not a claim that B1 is better.
- **F-7 / lesion improvement.** Single-node lesions that raise score above intact, on a noisy untrained genome
  (seed 7, noise 0.6), 8 held-out episodes: B0 food node1 3.75→5.25, node3 →5.13; B1 food node1 1.38→5.38,
  node3 →5.00, and similar smaller effects on danger and memory. Recorded as a real network effect that the
  report's lesion table does not show.

Both remain as they were. Neither was re-run to strengthen it.

---

## 5. Status of the eight findings

| id | status after this note |
| --- | --- |
| **F-1** recurrent injury boundary | **stands** — one-step influence through retained state; now measured with exact inputs (above) |
| **F-2** C2.2 vacuous for its claim | **stands, clarified** — the control cannot detect leakage (structural); leakage is present, shown by A/B |
| **F-3** C2.4 uses a clone | **stands** |
| **F-4** timings not reproducible | **stands** — confirmed under a proper protocol; the host tail is unstable |
| **F-5** mask beyond `nh` loads inert | **stands** |
| **F-6** single-seed comparison | **stands** as exploratory |
| **F-7** improvement cases unreported | **stands** as exploratory |
| **F-8** stale-hash provenance | **corrected** — line endings, not a different evaluator; original finding preserved above |

---

## 6. Scope

No research implementation was changed. No production file, test runner, reference hash or save format was
touched. No canonical register edit, no main write. Qualified Linux bit-exactness remains owed, and this note
makes no production-readiness judgement.
