# Independent review — COGNITION-DESIGN-002 package (A00 preparation)

Review only. Nothing in the received package is changed; it is preserved byte-for-byte in
`received-design-package/` with a SHA-256 manifest. Base pin `e6979ab` for source readings.

## 1. What was reviewed and how

| Received file | Read as |
|---|---|
| `DESIGN-DISPOSITIONS.md` | Dispositions DES-F01–F04, K-1, K-3, K-4, K-5, EDU; decision ledger |
| `control-results.json` | Claimed results: CPython 3.13.5, Linux 6.18, 9 positive cases, 7 plants |
| `independent_controls.py` | The constructed control program, re-executed here |
| `LOCUS-RNG-DESIGN.md` | Locus identity, canonical key, variate, budget rules, future gate |
| `R2-EXPERIMENT-PROTOCOL.md` | Stages, workloads, seed isolation, analysis, failure rules |
| `SPEC-COGNITION-A00-001.md` | **Received later, in the full package.** The consolidated ten-gate spec; now the authoritative register (see §7) |

Method: read the five files; read `research/cognition-001/lib/*` and `sim.js` at the pin; then run
three independent checks — the received Python program on a different runtime, a new Node program
for the locus key, variates and layout counts, and a source reading of production prefix behaviour.
Raw outputs are in `AI-COLLABORATION/evidence/cognition-a00-plan-001/`.

Tools used: CPython 3.11.9 (Windows 10), Node v22.13.0 (Windows). **Neither is the qualified game
runtime.** No A00 module, no R2 run and no training was performed.

## 2. Verification results

| ID | Check | Result |
|---|---|---|
| V1 | Re-execute `independent_controls.py` unchanged | **PASS**, 9 positive / 7 plants, all 16 row ids present, same verdict per row |
| V2 | Compare my results numerically with the claimed CPython 3.13.5 results | 46 numeric differences, largest **2.22e-16**, all far inside the declared 1e-12; four string `observed` rows differ only in the last digit of an embedded float (the other two text differences are the runtime fields) |
| V3 | Canonical key and 52-bit variate, independent Node implementation | Exact: `arch-specific` `["rec",0,0]` decision lane gives **0.4939034123419014** (B1) and **0.2264143939972071** (R6), equal to the package values |
| V4 | Canonical key bytes for the design's example | `["spore2-locus-rng-v1","constructed-control-v2","ff-shared",0,0,0,["in",0,0],"decision",null]`, SHA-256 `f47012c43df3240f27995c711d7dd6e6304b5bc1f2f028cad68ea97e9e60bfa4` |
| V5 | Layout counts and `17H+2` formula | 138 / 202 / 140 / 206 / 202 for B0-8, B1-8, R6-6, F12-12, B1Z-8; shared feed-forward 138 (B0/B1), 104 (B0/R6), 138 (B0/F12); formula holds at H = 3, 4, 6, 8, 12 |
| V6 | Production prefix behaviour | Senses enabled **8 / 10 / 12 / 14** at nh 3/4/6/8; with `soc = 0` they are 8 / 8 / 10 / 12; `traceSpan` is **2 / 2 / 2 / 5** |
| V7 | Production `brainRun` with nh = 12 | **No rejection.** It returns a finite result `[0, 0.5]` for a zero 206-weight array: out-of-range hidden writes are dropped by the typed array and input weights are read from the wrong block |
| V8 | `compare.js` exit status | Confirmed: it logs `firstDiff` and `worst`, has no mismatch-dependent exit and no assertion. The disposition's observation is correct |
| V9 | `brainRun` text digest in the CRLF checkout | `d728c1ac6df743dd995dee0dc973bf9aebf66c5d9ddcfda7a8b5951f1c4ab2e9`, equal to the R1a/R1c recorded CRLF fingerprint |
| V10 | A00-01 harness shape against **all three** production functions | 8 cells × 250 cases × 3 functions = **6,000 comparisons, all exact**, max difference 0; digests `d728c1ac` (`brainRun`), `a402841b` (`think`), `eac27997` (`forward`) equal the R1 values |
| V11 | `think()` with `nh <= 0` | Silently uses `nh = NH` (`closeup.js:114`). A silent width default that A00 must not inherit |

V1–V5 confirm the mathematical core: the locus key is portable, the variate mapping is exact,
the layout counts are right and the architecture registry is arithmetic rather than assertion.
V6–V8 are the findings that change the A00 plan.

## 3. Findings

### F1 — High — the gate register is not ten

`A00-FEASIBILITY.md:98-106` lists seven gates. The Director instruction requires ten, and the extra
three are real work: locus RNG reproduction in both languages, source-execution binding with
numerical assertion, and evidence-directory safety. A plan that "inspects the ten" without
registering them would leave three unscoped.

Action taken: `01-A00-IMPLEMENTATION-PLAN.md` §1 registers A00-01…A00-10 explicitly, names the
evidence artifact for each, and records which three came from the instruction rather than the note.

### F2 — High — A00-01 is still written too narrowly in the note

The note says "reproduces R1b B0 and B1 exactly at H=8". DES-F04 and the decision ledger widen this
to allocated H=8 with active prefixes 3/4/6/8 and both precisions. The note was not amended, so the
widened form exists only in the disposition.

Action: A00-01 in the plan is the widened form, and it names the oracle per width. The product has
no recurrent brain, so the "product" arm is `brainRun` only; the B1 arm is R1b-to-R1b. Both must be
in the report as different anchors.

### F3 — High — two sensory contracts collide

The design's default contract is "all 14 senses, call senses zeroed when `soc = 0`"
(`A00-FEASIBILITY.md:46-52`). The production mask is level-based: **8 / 10 / 12 / 14** senses at
prefixes 3/4/6/8, and 8 / 8 / 10 / 12 when `soc = 0` (V6). With the declared default, a prefix-3
legacy comparison cannot match production, and a prefix-6 comparison differs by the two trace
senses.

Measured consequence: with one fixed input vector and one fixed weight vector, the production output
changes between `soc = 1` and `soc = 0` at prefixes 4, 6 and 8 (`node-verify.json`). So the choice of
contract is observable, not cosmetic.

Action: two named contracts, `prod-mask` and `research-14`, both carried in the config record. Legacy
equivalence runs `prod-mask`; R6/F12 arms run the declared contract; A00-05 asserts each and refuses
a paired history whose contract differs (`COG-A00-CONTRACT`).

### F4 — High — production does not refuse nh = 12, so the plan must

V7: `brainRun` with `nh = 12` completes and returns a finite number. Inside it, `_bh` is length 8, so
writes to indices 8–11 are silently discarded, and `w[h*NI + i]` for h ≥ 8 reads the hidden-bias and
output blocks as if they were input weights. With real weights the answer is wrong but plausible.

This is the concrete case for A00-02 (`COG-A00-NH` before any read) and for A00-06. It also means the
sentence "traceSpan(12) returns 5 but is not supported" is arithmetically true and behaviourally
misleading: there is no supported path at 12, and the formula's value at 12 is an extrapolation.

Action: A00-02 includes nh = 9 and 12 at H = 8 as explicit rejections. A00-06 forbids deriving span
from width. The plan records `traceSpan(12)` only as a formula observation, never as a production
value.

### F5 — Medium-High — "exact" does not survive a runtime change

V2: the same script, unchanged, on CPython 3.11.9/Windows versus 3.13.5/Linux, gives 46 float
differences up to 2.22e-16. Verdicts are unchanged, and the package's 1e-12 tolerance absorbs them.
But it proves that transcendental functions (`tanh`, `exp`) are not bit-stable across runtimes and
platforms.

Consequence: "exact" in A00 means same runtime, same input, same weights — compared with `Object.is`.
Any cross-runtime comparison must declare a tolerance and must not be called exact. The package's
"proposed cross-runtime tolerance 1e-9 for constructed floats" is a reasonable number for that
purpose and must not be reused as an equivalence criterion for legacy arms.

### F6 — Medium — "recovery" is an anti-resurrection test

In `independent_controls.py`, `recovery()` masks node 0 for four steps, then releases it. The
analytic reference sets the retained value to zero while masked, so the first released output is
`0.0`, and the code asserts exactly that (`QUIET_RELEASE_NOT_ZERO`). The test is coherent and the
plant is now discriminating. But it demonstrates that a masked-out node does **not** recover its
pre-injury history; the disposition's phrase "correct same-input recovery" reads as the opposite.

Action: rename in A00 reporting to what is tested: `release-without-resurrection`, with the
retention rule stated ("a disabled node contributes no retained activation; on release it starts
from zero and needs new input"). No change to the received file.

### F7 — Medium — the promised vector file is absent

`DESIGN-DISPOSITIONS.md` says "12 key/hash/float vectors independently encoded by Node", and
`LOCUS-RNG-DESIGN.md` refers to a "separate test vector file". No such file is in the received
package. V3–V4 show the method reproduces exactly, so the gap is a missing artifact, not a broken
method.

Action: A00-08 owns `fixtures/locus-vectors.json`, at least 12 vectors across roles, lanes,
architectures and the null tag, with key bytes, hash and variate, checked in both languages.

### F8 — Medium — the frozen block is not in the evaluator contract

`B1Z-8` stores 202 weights and may mutate only 138 (`control-results.json` C05). In the control
program the skip lives in the RNG (`draws()`), not in an evaluator rule. The design's
`cfg = { nh, mask }` has no field for a frozen block, so nothing in the evaluator can refuse a
mutation or a read in the frozen recurrent region.

Action: the architecture record carries `frozenRec`, the evaluator refuses a config that asks the
frozen block to contribute (`COG-A00-FROZEN`), and A00-08's plant PL-13 mutates the frozen block and
must be refused.

### F9 — Medium — architecture identity is not carried by the stored records

The note bans inference from length, but the proposed genome and result records do not require the
`arch` + `H` pair. A 140-weight genome can still be read as a truncated B1 by a caller that only
looks at length.

Action: `arch` and `H` are required fields in the genome, state and result records; the registry is
the only source of truth; a length alone is `COG-A00-LEN`.

### F10 — Low-Medium — the independent controls' own scope traps

Three limits are declared in the package and hold: P02 checks only the healthy node, P05 is a
constructed one-step formula, and C09 tests functional immutability, not JS ownership isolation. They
are honest, but they are not sufficient plants for A00. A00 needs 18 plants (plan §6), each with its
own named code and its own positive counterpart.

### F11 — Low — the legacy battery is evaluator-only

The declared default span of 5 s differs from the production span of 2 s at prefixes 3/4/6. This does
not affect `brainRun` equivalence, because the span is used by `brainTrial`, not by `brainRun`. If a
later plan compares trials, the span changes the behaviour and must be a declared factor.

Action: A00-01 is stated as evaluator equivalence only. Trial-level equivalence is out of scope.

### F12 — Low — the matched-locus headline is narrower than it sounds

C06's 9,952 records are shared **feed-forward** loci only. No recurrence locus is matched between
R6 and B1, which is consistent with the design's "matched recurrence is a separate declared
treatment". The report must say "shared feed-forward loci" every time, or the number will be read as
all parameters.

### F13 — Dependency — A00 is Stage 0 for R2 and cannot be skipped

`R2-EXPERIMENT-PROTOCOL.md` §3 makes A00-01…10 plus a qualified same-runtime oracle the prerequisite
for Stage 1, and no seed namespace exists yet. That ordering is correct and unchanged. A00 does not
authorize any R2 work.

### F14 — Confirmed — `compare.js` cannot fail

V8 confirms the disposition's source observation: the comparator has no assertion and no
mismatch-dependent exit. It is a report, not a gate. This is exactly why A00-09 asserts numbers
in-process. No corrective work on R1c is implied or authorized.

## 4. Unsupported assumptions and open questions

| ID | Item | Status |
|---|---|---|
| U1 | "Approximate parameter match" B0/R6 and B1/F12 | The protocol says "approximate" and "conditional on A00". It must never be reported as a match. No proof exists yet |
| U2 | 250 cases per prefix/precision cell | Declared a design decision, not a power analysis. A00 should use the frozen battery size it can defend, not this number |
| U3 | Cross-language "no float" in the key | Holds: the key is integers and strings only (V3–V4). It does not extend to evaluator outputs (F5) |
| U4 | Matched mutation counts | Expected counts are `sum p_l`; R6 and B1 have different locus counts (140 vs 202), so equal counts require declared per-architecture probabilities. Not an A00 gate |
| U5 | Qualified runtime | Still owed. Windows results in this review are cross-checks only, as the package itself states |
| U6 | H=12 as an "architecture" | It is a research arm only. Production has no 12-wide path, and `brainRun` at 12 is silently wrong (V7) |

## 5. Implementation dependencies

1. **Frozen R1c is not touched.** A00 lives in a new research folder; `research/cognition-001/**` is
   read-only input.
2. **Product oracle extraction.** `lib/oracle.js` reads `brainRun` text from `sim.js` at run time and
   pins its digest. A00 must keep that pattern and record the digest per run.
3. **Fixture gap.** No frozen battery for R6/F12 exists. A00 creates it and freezes it before any
   result is accepted.
4. **Qualified runtime.** A00 can be developed on Windows, but acceptance needs the qualified
   Linux runtime; a Windows-only PASS must be labelled a cross-check.
5. **Registry closure.** The five arms are closed. A new arm needs a decision, not a code change.
6. **Evidence baseline.** The committed evidence directory must be byte-identical before and after
   every run, as R1c established.

## 6. Summary judgement

The package's mathematics holds on independent re-execution: the locus key is portable and exact,
the layout counts are right, the plants now fail for their named reasons, and the claim that the
electrode-style "shared seed" problem is solved by locus-addressed draws is supported for shared
feed-forward loci.

Three things would have caused an implementation defect if the plan had followed the design note
literally: the missing gate register (F1), the sense-contract collision (F3), and the absence of a
refusal for `nh > H` (F4). All three are fixed in the plan.


## 7. Revision 2 — reconciliation with the full spec

The first version of this review was written before `SPEC-COGNITION-A00-001.md` arrived. That spec
supplies the real ten gates, and several findings are now answered by it. The plan
(`01-A00-IMPLEMENTATION-PLAN.md`) is rewritten against the spec's register, not my reconstruction.

| Finding | Status against the full spec |
|---|---|
| F1 gate register not ten | **Resolved.** The spec enumerates A00-01…A00-10. My reconstruction is withdrawn |
| F2 A00-01 too narrow | **Resolved.** The spec requires prefixes 3/4/6/8, F32 and F64, and each extracted production function |
| F3 sense-contract collision | **Resolved.** §4 names the baseline `matched-solitary` contract: all non-call channels, calls zero, span declared. It is neither my `prod-mask` nor the design note's all-14 default |
| F4 `nh = 12` not refused in production | **Retained.** §4 correctly calls `traceSpan(12)` unsupported. V7 still shows production returns a finite wrong answer, so the new evaluator must refuse `A > H` |
| F5 exactness across runtimes | **Retained and now larger.** A00-01 spans two precisions; the same-runtime rule must be stated per cell |
| F6 "recovery" wording | **Resolved by the spec.** §5 says recovery allows new activation and does not restore old activation. That is what C02 tests |
| F7 missing vector file | **Retained.** A00-07 requires test vectors; the package still does not contain one |
| F8 frozen block not in a contract | **Partly resolved.** §5 requires the B1-Z block to be zero and frozen and rejects mutation. The plan adds `frozenRec` as data and a `COG-A00-FROZEN` refusal |
| F9 identity from length | **Resolved.** §2 requires explicit own keys, never length |
| F10 controls are not sufficient plants | **Retained.** A00-06 requires executing altered implementations; the plan lists 33 plants |
| F11 span derived from width | **Resolved.** §4 fixes the span independent of H and A |
| F12 matched-locus wording | **Retained.** A00-07's report must say "shared feed-forward loci" |
| F13 Stage 0 dependency | **Retained.** §1 keeps A00 before R2a and requires qualified Linux evidence |
| F14 `compare.js` cannot fail | **Confirmed by the spec.** §6 says so explicitly and forbids relying on its exit |

## 8. New findings against the spec

### G1 — High — grow semantics are undefined

A00-05 uses A = 8→3→6→4→8. §2 says stored inactive values "may be valid but inert" and §3 says
inactive outputs stay zero. So when A grows from 3 to 6, the three newly active slots may hold values
written when they were active earlier (in the 8 arm). The spec does not say whether growth reads
those values, zeroes them, or resets. A00-05's "inactive state scramble" plant assumes one answer.
Without a ruling the gate cannot pass or fail for a stated reason.

Proposed answer (plan §8): growth reads the stored value unchanged; it is not a reset. Add both
fixtures, so a later reversal is a visible change, not a silent one.

### G2 — High — the Float64 cell cannot be a production-equivalence claim

§2 says parameter precision is Float32 for inherited production comparisons. §6 requires an F64 cell
per prefix. Both can hold, but only if the F64 cell is labelled a numerical-control cell on the same
extracted source. Otherwise a reader will treat it as production parity, which the product never
had.

### G3 — Medium — "max difference" has no meaning under `Object.is`

A00-01 asks for exact pairs and also for a max difference. Inside a cell the value is 0 by
construction. It is only informative across functions or across precisions. Define it.

### G4 — Medium — signed-zero cases cannot be persisted

§5 canonicalizes signed zero through JSON; A00-01 requires signed-zero cases compared with
`Object.is`. A signed-zero case therefore cannot round-trip an A00-08 record bit-exactly. Keep such
cases evaluator-only and say so in A00-08, or the gate fails for a declared reason.

### G5 — Medium — production `think()` has a silent width default

`closeup.js:114`: `if (!(nh > 0)) nh = NH;`. §2 forbids silent clamping. If the A00 oracle wrapper
copies `think` as-is, the evaluator can inherit the default. The battery must call it with an
explicit `nh`, and the A00 evaluator must reject `A < 1`.

### G6 — Medium — an inherited object key is a real hazard

A00-03's "inherited object-key kind" plant is right. If the registry is a plain object, `kindId =
"constructor"` resolves through the prototype. The registry needs `Object.create(null)` or an
own-key check, and a named code.

### G7 — Low — two precision fields are missing

§2's architecture record has `parameterPrecision`. §3 requires Float64 accumulation and Float64
state. A record cannot state what it did without `accumulationPrecision` and `statePrecision`. Add
both; otherwise "precision" is ambiguous in every result row.

### G8 — Low — F12 must reject recurrence

The layout table shows a hypothetical F12 recurrent range (206..349) and marks it "not a registered
F12 arm". A registry that accepts `recurrence: true` for F12 would silently create an unregistered
kind. Reject it with `COG-A00-KIND`.

### G9 — Low — "Acorn 8.19.0" has no stated role

A00-10 lists it as part of the qualified runtime. Record it as runtime metadata. Do not make A00
depend on a parser it does not use.

### G10 — Info — three production functions, not one

A00-01 says "each extracted production function". This review confirms all three agree exactly at
the pin on the harness battery (V10). The plan's oracle module must extract all three and keep three
digests, as R1 did.

## 9. Summary after reconciliation

The spec closes the three highest-risk gaps I found in the design note: the ten-gate register, the
sensory contract, and the trace span. Two items still need a decision before implementation can be
judged: grow semantics (G1) and the status of the Float64 cell (G2). Both are cheap to settle now and
expensive to settle after the battery is frozen.
