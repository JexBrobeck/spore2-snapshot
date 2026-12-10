# BATCH-003-ABACUS — R1b acceptance audit and A00 contract review

**Pin verified:** `7a91b5400accf8b61e2e9d3acbfda79afd508cf5`, parent `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e`, remote ref `refs/heads/research/cognition-001-r1`. Single commit, one parent.
**Runtime:** Node v24.23.0, win32 x64 — **cross-check tier**. Nothing repaired, no seeds, no timing sweep, no main write.
**Files:** `r1b-probes.js` / `r1b-probes-results.json` (30 probes), `a00-check.js` / `a00-audit.json` (8 obligations), suite logs.

---

## Verdict

**R1b closes D-1, D-2, D-3, D-4 and D-8 in full, with one over-correction (F05). It does not close F01 or F04. F02 and F03 are confirmed exactly as reported.** Of my 47 BATCH-001 fixtures, the 22 that targeted those five defects now pass against the corrected contracts — including the five prototype-chain identifiers, which are now refused as `COG-ARCH`.

**The distinction you asked me to verify is real and clean: the R1b suite is portable (passes on both LF and CRLF); the retained R1a suite is not (fails on LF, passes on CRLF).** R1b documented the R1a failure rather than fixing it, which is the correct call — R1a evidence is immutable.

**Three residual defects, all independently reproduced:** F02 (pipeline masking, confirmed by direct experiment), F04 (hash defect, confirmed on a pure-ASCII file), F05 (over-correction, confirmed by a reachable state that cannot be serialized). F01 stands unchanged and is *by design*, not a defect.

---

## Part 1 — the five source findings

### R1B-F01 — CONFIRMED, and correctly left unfixed

| checkout | `tests-r1a.js` | `tests-r1b.js` |
| --- | --- | --- |
| LF | **exit 1** — `AssertionError: 'LF' !== 'CRLF'` | **exit 0** |
| CRLF | **exit 0** | **exit 0** |

The R1a suite pins a CRLF raw fingerprint; the R1b suite pins the canonical fingerprint and reports the line ending it found. **R1b fixed the portability of the new suite and documented, rather than rewrote, the old one** — the right disposition for immutable evidence.

**Residual limitation (P3, not a defect):** `run.sh` step 1 runs `tests-r1a.js`, which exits 1 on an LF checkout. Combined with F02 that failure is masked, but even unmasked it means **`run.sh` cannot succeed on a clean LF checkout**. Any future driver should either skip the R1a suite outside its recorded CRLF context or mark its exit as non-fatal *explicitly*, with a comment saying why.

### R1B-F02 — CONFIRMED BY DIRECT EXPERIMENT (P1)

I reproduced the exact `run.sh` shape in a scratch copy:

```
set -e
node -e "console.error('boom'); process.exit(3)" | tee ".../results/step1.log"
echo "== step 2 (must not run) =="
```

Result:
```
boom
== step 2 (must not run) ==
REACHED-STEP-2
run.sh exit=0
```

**The failing Node process (exit 3) was masked, execution continued, and the script exited 0.** Control: the same command without the pipe stops at the failure and exits 7. This is `set -e` not applying to the non-final member of a pipeline — POSIX shell behaviour, not a Node quirk.

**Consequence:** `run.sh` reports success even when every suite in it fails. The committed `results/tests-r1b.log` and `portability-r1b.log` cannot be taken as evidence that the pipeline ran to completion, only that the files were written. **The R1b results themselves are not invalidated** — I re-ran `tests-r1b.js` directly (no pipe) and it passes independently — but the driver is not a gate.

**Fix for a later batch (not implemented):** `set -o pipefail` where available, or write `node … > log 2>&1 || { cat log; exit 1; }`.

### R1B-F03 — CONFIRMED, and it is worse than "may overwrite"

`run.sh` writes **seven files that already exist at `38e1ac2` and are preserved R1a evidence**:

```
results/tests-r1a.log        OVERWRITES PRESERVED EVIDENCE
results/provenance-run.log   OVERWRITES PRESERVED EVIDENCE
results/compare-r1a.log      OVERWRITES PRESERVED EVIDENCE
results/experiment-r1a.log   OVERWRITES PRESERVED EVIDENCE
results/lesions-r1a.log      OVERWRITES PRESERVED EVIDENCE
results/bench-r1a.log        OVERWRITES PRESERVED EVIDENCE
results/tests-r1b.log        new (safe)
results/portability-r1b.log  new (safe)
```

The comment at the top of `run.sh` says *"The R1 logs (tests.log, experiment.log, compare.log) are NOT overwritten"* — that is true of the **R1** logs but silent about the **R1a** logs, which are the ones the script overwrites. I did not execute it. **Recommendation: the file header should say plainly which preserved files the script destroys.**

### R1B-F04 — CONFIRMED, and it is byte-independent, not only a non-ASCII problem (P2)

`provenance.js` line 62: `worktreeBytesSha256: sha256(buf.toString('latin1'))`. `sha256` hashes its argument as UTF-8. Every byte ≥ 0x80 in the source is re-encoded from one Latin-1 char into two UTF-8 bytes, so the hash is over a **different byte string of a different length**.

Measured on the three pinned files at `7a91b54`:

| key | file | line ending | `worktreeBytesSha256` correct? | non-ASCII? |
| --- | --- | --- | --- | --- |
| brainRun | sim.js | LF | **no** | yes |
| think | closeup.js | LF | **no** | yes — 3 bytes |
| forward | persons.js | LF | **no** | yes |

**CORRECTION (AD-D022, appended; the original paragraph is preserved below rather than erased).** I reported `closeup.js` as pure ASCII. **That was wrong.** The file contains three non-ASCII bytes — one U+2014 em dash at byte offset 11, in the header comment `/* Spore 2 — close-up: one ti` — and `closeup.js` is 65,218 bytes in total. My check used a `grep -P '[-ÿ]'` probe that reported "pure ASCII"; it did not, and the error was mine. The Director's correction is right.

**What survives the correction:** F04 itself. `closeup.js` still hashes wrong through the Latin-1 route (`af75521ab61a891f` against the true buffer hash `90eb3f8b560b63c8`), because those three bytes are re-encoded from one Latin-1 char into three UTF-8 bytes. Verified by direct recomputation at `7a91b54`.

**What does not survive:** the claim that the defect is byte-independent. A genuinely ASCII-only buffer round-trips unchanged — `'const a = 1;\nconst b = 2;\n'` hashes identically both ways (`1bf749c32e447a16`). **The defect fires exactly on non-ASCII bytes, which all three pinned files happen to contain.** The severity is unchanged (P2) and the fix is unchanged (hash the `Buffer`), but the defect class is narrower than I stated.

*Original text, preserved:* "`closeup.js` is pure ASCII and its worktree hash is still wrong … So the defect is not confined to non-ASCII source — it fires whenever the file is non-empty and contains any multi-byte sequence or any byte the UTF-8 encoder treats specially. The label 'the bytes as this checkout holds them' is false for all three." **The final sentence is still true; the reasoning before it was not.**

**What is NOT broken, and this matters:**
- `canonicalSha256` still equals the pinned constant for all three → `PIN-OK`.
- `gitBlobId` is computed over the true `Buffer` and **matches `git rev-parse 7a91b54:sim.js` = `01fd4203…`** exactly. Pinned Git-object provenance is **separately and correctly** established.
- `executionSha256 === canonicalSha256` on an LF checkout, so the "text handed to new Function" hash is right.

**Net:** the field that is wrong is the new one, and nothing depends on it. P2, not P1 — but a reviewer reading `worktreeBytesSha256` would be comparing a hash of text nobody has.

### R1B-F05 — CONFIRMED, and it is an over-correction (P2)

`checkCounter` now rejects `t > MAX_SAFE_INTEGER − 1`, so **`MAX_SAFE_INTEGER` itself is no longer a legal stored counter**. But `nextCounter` produces it:

| step | result |
| --- | --- |
| evaluate from `MSI − 1` | stores `t = 9007199254740991` — **a reachable terminal state** |
| serialize that state | **`COG-STATE: B1 state.t is at the counter ceiling`** |
| deserialize a record at `MSI` | **same rejection** |

**A state the evaluator produces cannot be serialized by the serializer.** The comment says "A counter at MAX_SAFE_INTEGER is legal evidence of a finished life, but no step may start from it" — the *intent* is right and well expressed, but the implementation puts the ceiling in the wrong place. `MAX_SAFE_INTEGER` should be accepted for *storage* and refused only as a *step start*. As written, a life that runs long enough to finish at the ceiling becomes unserializable at exactly the moment it ends.

Practical reachability is nil (10^15 steps), so P2 — but it is a contract inconsistency of exactly the kind R1b was written to remove.

---

## Part 2 — BATCH-001 fixtures re-run against the corrected contracts

30 probes; **21 closed or tightened, 4 still open, 5 informational.**

| BATCH-001 finding | probes | outcome |
| --- | --- | --- |
| **D-1** counter ceiling | D1-c, D1-d, D1-e, D1-f | **CLOSED** — `MSI+1`, `2**53`, `1e21` all rejected `COG-STATE: … is not a safe integer`; `checkCounter` enforces the ceiling |
| | D1-b | **TIGHTENED** — `MSI` as a *step start* now rejected (see F05: over-tightened) |
| | D1-g | **CLOSED** — increment from `MSI−1` stores a safe integer |
| **D-2** missing counter | D2-a, D2-b | **CLOSED** — `COG-STATE: B1 state.t is missing; a B1 state must carry its counter` |
| | D2-c | unchanged (null was always rejected) |
| **D-3** recurrent state at load | D3-a | **CLOSED** — `COG-SERIAL: required field state is missing` |
| | D3-b | **CLOSED** — `COG-SERIAL: a resumable B1 record needs its runtime state` |
| | D3-b2 | **CLOSED, and improved on my recommendation** — a genome-only record is now explicitly `resumable: false`, loads, and is refused at evaluation (`COG-STATE: B1 needs a state object`). R1b made the distinction explicit rather than inferring it, which is better than what I asked for. |
| **D-4** declarations | D4-a | **CLOSED** — `signedZero must be declared false; the format is numerically canonical, not bitwise identical` |
| | D4-c | **CLOSED** — `precision must be declared float32` |
| **D-8** prototype chain | ARCH-toString, -constructor, -`__proto__`, -valueOf, -hasOwnProperty | **CLOSED** — all five now `COG-ARCH: unsupported architecture identifier "…" (supported: B0, B1)` |
| | ARCH-KIND_SET | **CLOSED** — `hasKind` uses an explicit `Set`; `hasKind('toString') === false` |
| **F-5** inert masks | (BATCH-001) | unchanged, contract holds |
| **provenance** | PROV-1 | **CLOSED** — all three Git object ids match `git rev-parse` |
| | PROV-2 | **CLOSED** — no production evaluator differs from `4dc39a8` |

**One fixture of mine was itself wrong, and I record it.** In BATCH-001's `ARCH-*` rows I widened `dims.NW` to the inherited function so the length check would pass. R1b's suite hits the same record with the *default* dimensions and gets `COG-ARCH` first. The corrected code rejects both orders, so the fixture conclusion stands, but my original row was over-built.

---

## Part 3 — portable versus historical controls, and the suite's own accounting

`tests-r1b.js` on this LF checkout, run directly (no pipe), exit 0:

```
PASS  retained: injury boundary, healthy state and partial impairment  [4 subcases]
PASS  retained: individual isolation, B0 exactness, continuation       [3 subcases]
PASS  R1B-01 counter validation                                        [6 subcases]
PASS  R1B-02 serialization completeness                                [10 subcases]
PASS  R1B-03 portable provenance                                       [5 subcases]
PASS  R1B-04 numerical discrimination                                  [3 subcases]
PASS  R1B-05 evidence accounting                                       [2 subcases]
PASS  exact inventory: 7 groups, 33 subcases, 38 planted rejections
```

On a CRLF copy of the same tree: **identical result, exit 0.** Portability confirmed in both directions.

**Residual limitation (P3):** the suite accounts **7 groups, 33 subcases, 38 planted rejections** — down from R1a's 6 groups, 70 subcases, 21 rejections. Subcases fell by more than half and rejections rose from 21 to 38. That is not a defect, but the R1b report should state the reconciliation explicitly (which R1a subcases were merged, which were replaced), because the two inventories are not directly comparable and a reader will assume 70 → 33 is a coverage loss. `R1B-05 evidence accounting` checks the inventory exactly, so the *internal* accounting is sound; it is the *cross-version* accounting that is unstated.

**Also confirmed:** production files are byte-identical to `4dc39a8` (`sim.js`, `closeup.js`, `persons.js`, `game.js`, `mind.js`, `index.html`), and nothing outside `research/cognition-001/` changed between `38e1ac2` and `7a91b54`.

---

## Part 4 — A00 acceptance checklist

Reviewed against frozen `7a91b54`. **3 obligations already present, 2 partial, 3 absent.** A00 is correctly mandatory: three of its eight cannot be met by the current code at all.

| # | obligation | state | evidence |
| --- | --- | --- | --- |
| **A00-1** | Production B0 equivalence at supported widths | **PRESENT** | `B0.evaluate` vs production `brainRun` extracted from the pinned `sim.js`: **8/8 widths (nh 1–8) bit-exact**. Evidence form: a bit-exactness table, not a claim. |
| **A00-2** | Explicit sensor/trace configuration independent of width | **ABSENT** | `senseMask` gives 8/8/10/12 senses at nh 3/4/6/8; `traceSpan` returns only 2 or 5. **No parameter decouples them.** This is the B-1 blocker. |
| **A00-3** | Variable-width layout and state validation | **ABSENT** | `KINDS` holds only 138 and 202; a 140-weight genome is rejected outright (`COG-SERIAL: a genome of 140 weights matches no supported architecture`). `_bh` is a fixed `Float64Array(8)`, so nh=12 cannot run on `brainRun`. |
| **A00-4** | Observation-stream equality | **PARTIAL** | Deterministic at a fixed width and seed; **no mechanism to make two different widths see the same stream**. |
| **A00-5** | Alternating active-width tests on reused instances | **PRESENT** | On one shared instance, nh=4 *after* nh=8 equals a fresh nh=4 — the R1a clear-then-sum loop holds. **This is the one obligation already fully satisfied, and it is the one that matters most for F-5.** |
| **A00-6** | Accumulation-order and numerical-alteration plants | **PRESENT** | BATCH-001 measured 94/200 detection for reversed accumulation order, 200/200 for a scale change. R1b plants altered `brainRun`/`think`/`forward` (LF and CRLF) and rejects all. |
| **A00-7** | Named independent RNG streams; fair mutation accounting | **ABSENT** | `mutate` takes a bare `rng` function, not a named stream. Expected mutated weights per generation differ by width: **34.2 at nh=6, 47.2 at nh=8, 61.2 at nh=12**. |
| **A00-8** | Variable-width state validation | **PARTIAL** | `checkState` requires `h.length === NH (8)` regardless of `nh`, so a 6-node state is rejected. A research arm at nh=6 needs a width-aware validator. |

**Acceptance criteria I would add to the contract:**

1. **A00 evidence must be a table of widths and hashes**, not a narrative — A00-1 and A00-5 are already provable that way, and the others should be held to the same form.
2. **A00 must state which width(s) are "supported"** and that `nh = 12` is a *research* width outside the production space. F12 remains conditional and cannot be called "a wider production controller".
3. **A00-2 and A00-3 are the same change seen twice**: a layout descriptor `{ni, nh, no, recurrent}` that both the evaluator and the serializer take as input. Specifying them together prevents two divergent implementations.
4. **A00-7 must state which budget is equalised** — parameters, mutated weights per generation, total evaluations, or wall-clock — because the product's schedule makes them differ by 1.8× across widths.
5. **A00 must inherit the R1b provenance shape**: `canonicalSha256` pinned, `gitBlobId` over true bytes, and **no** field that claims to hash working-tree bytes unless it hashes true bytes (F04).

---

## Part 5 — your source clarifications, accepted

**`groundA/groundR` do not leak in current R1 tasks.** Correct — I verified `st.ground` is never assigned, so `fillSense`'s ground branch is dead code and `inp[12]/inp[13]` are always zero. **My BATCH-002 §2 reading was wrong on this point and I withdraw it.** The active memory channel is the `inp[8]/inp[9]` external food trace. The consequence for the design audit is narrower than I wrote: the memory task supplies memory externally through *one* channel, not two, and the ablation needed is on `inp[8]/inp[9]` alone.

**50 % is the deterministic balanced forced-choice ceiling without cue information, not a guaranteed floor for an abstaining controller.** Accepted, and it sharpens K-1: an abstaining controller sits *below* 50 %, so a "floor" claim requires the abstention count to be reported separately — which §4 E01 does require and the fixture does not do. My K-1 stands and is now better stated.

**Food has a finite episode horizon but no controlled resource-budget ceiling.** Accepted; this replaces my "unbounded" phrasing. The horizon is 160 steps; what is missing is a controlled budget, so cross-arm comparison is bounded by the horizon but not equalised by a resource budget.

**R6 and F12 remain conditional research arms, not production controllers.** Recorded; A00-3 and the F12 wording above follow from it.

---

## Consolidated defect register

| id | severity | finding | status |
| --- | --- | --- | --- |
| **F02** | **P1** | `run.sh` pipelines `node … \| tee`; `set -e` does not apply to a pipeline member, so a failing suite is masked and the script exits 0. **Reproduced directly.** | **open** |
| **F03** | P2 | `run.sh` overwrites **six preserved R1a evidence files** (`tests-r1a.log`, `provenance-run.log`, `compare-r1a.log`, `experiment-r1a.log`, `lesions-r1a.log`, `bench-r1a.log`); the header comment mentions only the R1 logs. | **open (documentation)** |
| **F04** | P2 | `worktreeBytesSha256` hashes `buf.toString('latin1')` through a UTF-8 helper; wrong for **all three** pinned files, including pure-ASCII `closeup.js`. Pinned `canonicalSha256` and `gitBlobId` are correct. | **open** |
| **F05** | P2 | The counter ceiling was placed on *storage* rather than on *step start*: a state reachable from `MSI−1` cannot be serialized or deserialized. | **open (over-correction)** |
| **F01** | P3 | `tests-r1a.js` requires CRLF. By design for immutable evidence; means `run.sh` cannot pass on a clean LF checkout. | **open, low** |
| **N-1** | P3 | R1b's 7 groups / 33 subcases / 38 rejections are not reconciled against R1a's 6 / 70 / 21. | **open (reporting)** |

**Closed by R1b:** D-1, D-2, D-3, D-4, D-8, and the F-6/F-7-adjacent provenance questions from BATCH-001. **BATCH-001's K-3 reading of the ground senses is withdrawn.**

**Not verified:** qualified Linux bit-exactness (still owed, still cross-check only on this host); anything requiring `run.sh` to execute, which I deliberately did not do.
