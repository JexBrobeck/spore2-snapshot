# SPEC-COGNITION-A00-001 — Common research evaluator

**Status:** consolidated Acting Director design, revision 1, 2026-12-09 (Chicago). Review required; not implementation or execution authorization.  
**Production oracle:** `4dc39a828d4179ed114985a6391d5a3d6cd37180`.  
**R1c candidate:** `e6979ab40eaafd3f9aee947bce54b9ca9004ca59`; independent closure and qualified execution remain owed. Do not infer acceptance from the existence of this draft.  
**Related design evidence:** `21cd7eb5c8ba82286702a934b3bb80cbfa44e50d`, disposition addendum `bc3868e9c648cc5d13698f1663632260741652fb`; Abacus R1b review `4b5172eb40c2ca77e64b69501ea524692e80e49d` (reported pin); original COGNITION-DESIGN-001 package. This document supersedes conflicting A00 proposals, not the historical evidence or production behavior.

## 1. Objective and containment

A00 establishes one rigorously specified experimental evaluator and persistence format for width-controlled comparisons. It does not establish a better brain, population-scale viability, biological truth, or a new game feature. Keep the original three production paths and R1 evaluator frozen. The research evaluator is a separate module on a dedicated branch from an independently accepted R1 successor. No changes to production modules, registered game gates, game saves, model training, official qualification environment, main, or layout-shell integration. A00 must be accepted before R2a; qualified Linux evidence required separately from Windows cross-check. Keep M3 and other production work on their existing trajectory.

## 2. Authority and descriptors

Three descriptors plus an observation contract; these are plain data with explicit version numbers. Names below are proposed wire/API names, not existing APIs.

| Record | Required properties | Authority |
|---|---|---|
| Architecture | layoutVersion, kindId, NI=14, allocatedHidden H, NO=2, recurrence flag, parameterPrecision, parameterCount | immutable for a trial; evaluator and serializer use one registry/descriptor |
| Development | activeHidden A, allowedSensors[14], externalMemoryMode, traceSpanSeconds, social capability | declared per experimental condition; no derivation from H in matched research conditions |
| Genome | architecture identifier + descriptor version, parameter array | immutable during evaluation; explicit clone/mutation only in future training |
| Individual | genome reference, h[H] for recurrent models, integrity[H], t, state kind/version | unique owner; no shared mutable state; optional terminal flag derived from t, not an independent source of truth |
| Observation | schema version, time index, ordered 14 numeric values, sensor/memory condition ID | environment adapter creates; evaluator consumes exactly what it receives; no hidden world reads |

Architecture IDs are explicit own keys, never inferred from array length. v1 registry closed to B0-8, B1-8, R6, F12, B1-Z (B1 layout with recurrence frozen at +0). Optional research configurations for arithmetic validation must be explicitly named and rejected from trained comparisons unless registered. Production developmental prefixes A=3,4,6,8 within H=8; widths 1–8 are mathematical checks, not new biological stages. R6 H=6 and F12 H=12 are research-only. Active prefix A integer 1..H; research trial default A=H. No silent clamping. Parameter precision Float32 for inherited production comparisons, Float64 accumulation; separate Float64 input test cases allowed, labeled. State Float64; finite [-1,1]; stored inactive values may be valid but inert. No online learning fields until a separately versioned plasticity study. No new production serializer.

## 3. Parameter layout and arithmetic

For I=14, O=2, H allocated hidden width, the inherited feed-forward block is `F=I*H+H+O*H+O=17H+2`. Recurrent block appended after F, length H². Offsets zero-based, inclusive start/exclusive end:

| Section | Index | H=6 | H=8 | H=12 |
|---|---|---|---|---|
| Input-to-hidden | h*14+i | 0..83 | 0..111 | 0..167 |
| Hidden bias | 14H+h | 84..89 | 112..119 | 168..179 |
| Turn weights | 15H+h | 90..95 | 120..127 | 180..191 |
| Thrust weights | 16H+h | 96..101 | 128..135 | 192..203 |
| Output biases | 17H+o | 102..103 | 136..137 | 204..205 |
| Recurrence (if enabled) | F+h*H+j | 104..139 | 138..201 | 206..349 (not a registered F12 arm) |

Counts: B0 138; B1 202; R6 140; F12 206; B1-Z 202 stored/138 mutable at full width. F12 has no recurrent block. Active connected parameter count before sensor/integrity exclusions is 17A+2 (+ A² recurrence). Report stored, structurally active, sensor-enabled and mutable counts separately; do not confuse zero-valued weights with frozen weights. B1-Z uses the recurrent evaluator with the block permanently zero: distinguish arithmetic identity with ordinary B0 from behavioral equivalence on the chosen input domain (signed-zero or addition-order edge cases may matter).

Evaluation order must follow source, not merely algebraic equivalence. For active h increasing, start from bias, then add each w[h,i]*x[i] for i=0..13 in increasing order, then recurrence j=0..A-1 in increasing order when enabled. Source retained p=0 for inactive or fully disabled nodes; otherwise previous stored activation unchanged. Compute tanh; if integrity=0 emit +0, otherwise scale once by integrity. Keep inactive outputs +0. For turn and thrust start at respective output biases, accumulate across **all H** hidden slots in increasing order (including zero inactive slots) to preserve the legacy accumulation path. Turn=tanh, thrust=1/(1+exp(-s)). Use JS Math.tanh/Math.exp on the same runtime, not a substitute approximation. For B0 intact equivalence use exactly the original operation ordering and no extra recurrence adds. Full precision of input/history, no rounding or hidden mutation. Reproduce existing B1 accumulation for H=8. No in-place recurrence: all reads from previous state, all writes to fresh next state. Return independent output/state arrays or prove ownership isolation if using pooling.

Source basis: `sim.js:450–465` brainRun, `closeup.js:113–131` think, `persons.js:64–82` forward at production pin; `research/cognition-001/lib/brain-b1.js` at R1c candidate. These are extracted functions in the comparison harness, not proof of equivalent application-level cognition. A00 must retain the actual source and exact executed wrapper identities.

## 4. Sensor and environmental contract

Ordered inputs: foodA, foodR, threatA, threatR, energy, kinA, kinR, bias, traceA, traceR, callA, callR, groundA, groundR. Preserve original semantics and document unit/range and normalization at adapter boundary. Do not label `energy` as a physiological hunger measure without specifying its actual task meaning. Bias fixed +1 in normal task streams; synthetic oracle batteries may vary it. No new hidden channels.

Production `senseMask(nh,soc)` uses anatomical stages and gates calls; `traceSpan(nh)` returns 2 or 5 (also returns 5 for unsupported nh=12). Research adapter fixes accessible inputs and trace duration independent of H/A. Baseline matched solitary contract: all non-call channels enabled, calls zero; trace presence and span explicitly declared (none/5s starting proposal). If ground/kin have no source in a task, output zero and mark inactive environmental capability. Do not silently give any model a more capable observation system. No-trace condition zeros both trace channels and any other cue-bearing channel. Sensor mask is not a neural integrity mask. Prescribed replay sequences must be byte-equal across arms for matched information conditions. Closed-loop trajectories can diverge due to legitimate actions; exogenous schedules remain matched, not observations forced equal after divergent behavior. Record raw and masked observation hashes for replay, and environmental event schedule hashes for closed-loop trials.

## 5. Persistence, invariants, and failure semantics

Use explicit record version, kind, precision, dimensions, numeric params, integrity, active prefix, developmental contract ID/version, resumable flag, state. Required fields checked before conversion; numeric finiteness/dimensions/range checked before typed-array conversion; reject Float32 overflow. Document Float32 rounding at boundary; never infer kind from coercion. B1-Z recurrence block must be zero and frozen, reject mismatched record or mutation. B1 recurrent state required for resumable record; genome-only record explicitly non-resumable and state null. Starting a new individual from that genome requires a separate fresh-state operation, not silent continuation. B0 state explicitly absent/stateless in new contract; legacy adapter may accept legacy valid shared-interface scratch but must not make it authoritative. No silent migration from R1 version; explicit importer or no importer, as declared before implementation. Persist signed zero numerically canonicalized by JSON; Object.is same-runtime evaluator oracle remains strict. Store t in [0,MAX_SAFE_INTEGER]; start t < MAX_SAFE_INTEGER; step from MAX_SAFE_INTEGER-1 returns terminal state; store/load terminal allowed; further step fails before mutation. No genome, inputs, config or previous-state changes on success or failure.

R1 lesion semantics: zeroed source contributes nothing on first affected evaluation; healthy retained history survives; partial mask is applied only on emission, not re-applied when reading stored activation; inactive slots never contribute; fully disabled/inactive next state zero; recovery allows new activation, does not restore old activation. If development/injury changes without an evaluation, this spec defines behavior at the next evaluation boundary; do not promise unobserved intermediate storage clearing. Keep individual identity separate from genome identity and ensure read-only observation cannot advance state or affect survival. The constructed controls in this package are analytic references, not an implementation replacement.

## 6. Acceptance gates (mandatory; no numeric threshold weakening without recorded approval)

| Gate | Evidence required | Discriminating plant / failure condition |
|---|---|---|
| A00-01 Legacy numerical oracle | Per-prefix 3/4/6/8 x F32/F64, at least 250 deterministic synthetic cases per cell; exact output pairs using Object.is against each extracted production function. Include constructed extreme/cancellation/signed-zero cases and reused buffers. Separate H=8 B1 state/output sequences against frozen R1c. Report all counts, first diff, max difference, hashes. | Change scale, bias, sum order; require at least one deliberately constructed detectable mismatch for each plant; mismatches force nonzero exit, not just a log. |
| A00-02 Information contract | all 14 named channels, explicit trace/sensor configuration, independent of H; exact raw/masked stream per condition, explicit call gating | width-dependent mask, cue leak in no-trace replay, swapped input indices |
| A00-03 Layout | exact offsets/counts for every registered kind, basis-weight probes including last F12 node, width-aware state and mask | wrong stride, short/extra vectors, silent F12 truncation, inherited object-key kind |
| A00-04 Observation replay | two paired histories, same decision input when no trace, opposite truth; fixed sequence hashes across arms and duplicate runs | mutate one observation or leak cue via bias/time/ground; oracle rejects prior to scoring |
| A00-05 Reused instance | A=8→3→6→4→8; fresh versus reused; inactive state scramble; two independently owned state records | stale inactive influence, alias, wrong active-width default |
| A00-06 Numerical controls | named plants with expected rejection reason; execute actual altered implementation, independent expected values where possible | unmodified plant must fail the plant-test; do not count a different hash or unrelated exception as numeric discrimination |
| A00-07 Randomness and budgets | locus-addressed shared/architecture-specific streams, test vectors, seed/scenario manifest, stored/active/mutable and expected/actual mutation counts, equal evaluation primary | include architecture ID in shared key, reverse enumeration, extra unrelated recurrent draw, attempt to mutate frozen B1-Z |
| A00-08 Persistence | versioned record validation, roundtrip at all registered widths, safe counter storage/start split, continuation at every step, explicit non-resumable record | unsafe counter, missing state, mismatched dims, terminal advance, false precision/declaration |
| A00-09 Injury and isolation | independently computed recipient history, quiet release then stimulation, partial transitions, healthy memory, shared immutable genome with independent states | source-only leak, excessive clear, restore snapshot, double scaling, inactive leak; compare same-input state/output every step |
| A00-10 Execution/evidence | exact full execution commit (or tree hash + dirty diff if prepublication, not called a commit run), pin and object IDs, canonical/raw/executed wrapper hashes, runtime, original exits, unique output path, immutable historical artifacts; qualified Linux x64 Node24.23.0 Acorn8.19.0 per current protocol | false-green runner, lost/deleted/overwritten artifacts, unqualified substitution, output-only report lacking raw rows |

A00-01 test battery size is a design minimum, not a statistical confidence claim. Source `compare.js` at R1c reports mismatches but does not itself return a nonzero exit when its exactness counts differ; therefore do not use its process exit alone as acceptance. Retain original evidence, add a discriminating explicit predicate in the future A00 harness. R1c closure remains the separate assigned audit. All ten gates need actual execution on exact accepted candidate and independent review; the Python control results here do not close any A00 gate.

## 7. Deliverable and hold points

After Owner/Director approval: implementation candidate, registry and descriptor docs, evaluator + independent oracle adapter, state serializer, replay adapter, named controls, runner manifest, raw outputs and review. Before training, require A00 exactness + R2a task control acceptance. Before confirmatory execution, register frozen scenarios, budgets, metrics, seeds, failure rules; steward holds evaluation seeds. No automatic transition from A00 to R2b/R2c or production. If source pin drift, missing evidence, failed plant, nonfinite state, ambiguous record or saturation occurs, preserve and report, do not weaken the gate. This research remains compatible with later simulation Worker and level-of-detail contracts but does not implement them.
