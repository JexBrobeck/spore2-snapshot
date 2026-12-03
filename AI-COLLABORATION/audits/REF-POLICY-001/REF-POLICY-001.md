# REF-POLICY-001 — Reference expectation change policy

Status: **DRAFT FOR DIRECTOR DECISION**. Request G-A5; source-only. 2026-12-03.
Canonical anchor: `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Director directives: `e4c6d218ecebc2ffe78a70006acf899c9491fe90`. This is a proposed supplement to GATE-POLICY, not a replacement or an authorization to change code, test expectations, fixtures, schema or acceptance thresholds. G-A2b takes precedence.

## 1. Principle and scope

A reference is an independent constraint, not an output to refresh when a test fails. A legitimate rule change may change an expected trajectory. The resulting new expectation must be attributable to that rule alone, scientifically or logically justified, independently reproduced, and explicitly authorized. A changed hash detects a difference; it does not prove the difference is correct. A green test is not authorization. A matching failure is not a pass.

This policy applies to exact hashes and serialized reference snapshots, physical reference ranges, knockout direction/count criteria, expected numbers, fixture content/recipes, seeds, durations, switches, tolerance, test selectors, measurement definitions, hash exclusions and oracle changes. It also applies to changes that indirectly weaken or bypass a check. Ordinary additional regression tests may be proposed without changing an old expectation. Existing simulation and save-schema protections still apply. UI-only work must preserve authoritative state and reference measurements; a changed expectation is a stop condition, not part of a presentation fix.

## 2. Authority and separation of roles

* Director Claude, under DELEG-001 and subject to the Owner's continuing final authority, issues a written protected decision authorizing the specific rule investigation/implementation and its permitted observable consequences. A decision to investigate is not permission to merge a fix. A rule authorization is not a reference-update authorization.
* Freebuff implements one narrow, isolated candidate; initially **all old expectations remain in force**. No self-approval. A separate proposed expectation delta comes only after causal evidence exists.
* Codex independently executes the exact clean pins with matched inputs and preserves full results, including failures, on isolated evidence branches. No editing expectations to make an execution green.
* GPT-6.2 independently reviews exact diffs, causation, tests, and archived measurements. If the auditor authors the candidate, a different independent reviewer is needed for that work; self-review is not independent acceptance.
* Director issues a second explicit decision for each expectation delta, naming the exact reference IDs, old/new values, evidence SHAs and candidate/expectation-only commits. Owner may reject, constrain or reserve any decision. No approval by silence; no blanket permission to regenerate references. Disagreements are additive, never erased. A final exact integration SHA requires both independent execution and audit and separate merge authorization under current governance.

## 3. Reference classes — do not conflate them

| Class | Example at canonical | Required treatment |
|---|---|---|
| Exact trajectory | `t_herds`, `t_knowhow`, `t_towns` switch-off digest | Exact typed state, RNG and first-divergence attribution; see BASELINE freeze below. |
| Scientific range | `tests/ref_planets.js`, R1–R20 | Maintain independent physical/stress/consistency oracle; never derive range solely from new model output. A range change requires separate scientific rationale and protected decision. |
| Causal/knockout | `tests/knockouts.js` | Preserve switch pairing, seed inventory, duration/tier, sign/count and measurement; any criterion change requires a separate experimental-design decision. |
| Safety and invariant | Save validation, determinism, conservation, load order, renderer lifecycle, page/perf bounds | No loosening to accommodate a simulation fix. A changed contract needs its own decision and direct validation. |
| Fixture / oracle / instrumentation | Save recipe, historical fixture blob, measurement function, hash exclusion, runtime migration | Treat as an independent variable, not as simulation evidence. Version and preserve old inputs and tests. Compare old and new oracles on the same captured state. |

Reference planet code distinguishes physical, stress and consistency cases; its ranges were defined before experiments, and it independently measures maps. Knockouts use matched pairs and report directions across seeds. Their definitions and predeclared acceptance must remain intact even if a new model's numbers differ. No post hoc seed selection, widened tolerance, omitted assertion, shortened run, fixture replacement, digest stripping or selective favorable reporting.

## 4. Staged workflow

### Stage A — Register and predeclare

Create `REF-CHANGE-<id>` under `AI-COLLABORATION/reference/changes/` on an isolated branch. Record the originating issue, protected authorization, exact base SHA, intended rule and exclusions, expected affected fields/paths and direction or explicit uncertainty, test IDs and predicted non-effects. Predeclare seeds/fixtures, switch combinations, time horizons, environment, capture stages and negative controls. List existing failures with exact assertion identities and observed values. Record required model/page/other gates and host assignment. If prerequisite evidence is absent, status is held, not guessed.

### Stage B — Freeze the base and original oracle

Use clean base and candidate checkouts, identical Node/V8/platform/dependencies and identical commands, cwd, GAME, TIER, ONLY/SEEDS/NODE_PATH and every model switch; log resolved fixture path and SHA-256 and Git blob. Record source hashes, test manifest, actual executed inventory, process exits, timeouts and raw output. Preserve original serialized input, typed starting state immediately after restore and switch assignment, pending annual work, full RNG state (all streams, not only `rs`), clock/step and normalized field comparison. Reproduce the base independently at least twice for deterministic exact cases; use fresh processes and identical state. Repetitions for stochastic experiments follow the predeclared seed plan, not selection by outcome.

Preserve unmodified historical expectations and source in Git and in the change record. A fresh observed baseline is evidence, not a new expected value. If base measurements cannot reproduce, investigate the baseline separately before claiming causality. Record unrun/infra separately; no zero-check success.

### Stage C — Rule-only candidate

Commit only the authorized rule and targeted new regression tests. Keep the original oracle and fixtures byte-identical (except explicitly separately authorized test additions). Run old checks on both pins, archive complete results including all changed and unchanged failures. Targeted tests must distinguish the defect from correct behavior; demonstrate a paired clean-base FAIL / candidate PASS for a defect-specific assertion, not merely a process failure. For a new intentional design rule, use explicit old/new behavior assertions. Do not modify expected values in the rule commit. Capture field-level first divergence at the smallest relevant operation, then at annual/step checkpoints, and trace downstream causal effects. Distinguish serialized metadata from trajectory changes. Preserve full world/ledger/RNG states as well as the reference's existing filtered digest.

### Stage D — Causal discriminator

Run matched A (base), B (rule-only candidate), and C (candidate with just the authorized rule reverted or bypassed in an audit-only scratch copy). Record exact scratch patch and source hashes. If revert cannot isolate the effect, obtain a minimal test or factorial discriminator with other variables held fixed; do not call a mixed diff proof. Initial state must match or the first difference must be a specifically authorized migration under its own decision. Require C to reproduce A for the measured claim. Negative controls cover untouched branches and switches-off paths. Run all affected reference families, full model regression and relevant page/save/interaction gates. Preserve all outcomes, including those inconsistent with the hypothesis. If RNG divergence is intended, show the first justified change to stream consumption and downstream consequences; no RNG refactor disguised as a correction. An unexplained first divergence, unrelated assertion change, or changed BASELINE-001 outcome blocks the proposed recut.

### Stage E — Expectation proposal, before editing

For each affected reference, produce old committed expectation, observed base, candidate measured value, control measured value, old/new contract interpretation, first divergent field/year/function, reason the result is desirable or required, source and evidence SHAs, test coverage, and independent review. A new exact digest must be reproduced on the stated qualification environment using the original hash implementation/exclusions. Scientific ranges and causal thresholds need independently justified revised constraints before a confirmation run; do not fit them to measured output. No reference change for an unaffected passing test or a frozen mismatch. If there is no expectation delta, record that and leave constants untouched.

### Stage F — Separate expectation-only commit and qualification

Only after specific Director approval, apply the enumerated expectation changes in a separate commit with a record ID beside each changed reference and links to evidence. No rule, fixture, harness or tolerance changes in that commit unless separately authorized in its own change. Compare the resulting diff against the approved list. Re-run unchanged old and newly authorized tests on the exact final candidate, verify complete suite/identity/exit inventory, and archive the raw old-oracle results beside final results. Historical results and old failures remain unchanged; no rewrite/backfill. Both gates in GATE-POLICY must be recorded; any not-run remains not-run. An inherited failure must still appear in the raw runner and aggregate status; it may be described as exact parity, not green. Production acceptance is a separate decision at an immutable final SHA after independent verification and review; reverting either rule/expectation independently must be assessed, and rollback normally reverts the coherent pair while retaining evidence and any separately required save compatibility procedure.

## 5. BASELINE-001 — explicit freeze, no recut

Three shared reference assertions in `tests/t_herds.js`, `tests/t_knowhow.js`, `tests/t_towns.js` compare the mature fixture after 10 years, leap switches off, with `ledger`, `stageMs`, `cutoff` omitted in the existing test hash. The current committed expectation is `1738def7c7ddf5d5`; historical archive-removed target `ecec09ef88056d09`. Historical recut `2564e8b0b02ec856179e691538dad67934ab1b05` claims an archive-only explanation. Independent evidence contradicts that explanation on the current qualified Windows host.

| Item | Recorded value |
|---|---|
| Committed expectation (all three) | `1738def7c7ddf5d5` |
| Observed on canonical in Codex attribution and C-A2 | `58b00dc47b11db82` |
| Observed without archive | `9f6852e4b03a6e85` |
| Historical archive-removed target | `ecec09ef88056d09` |
| Current diagnostic | `CAUSE NOT CONFIRMED`, exit 1 |
| Mature fixture blob | `d64fbc662872278968007c6ea8f1107a77b6bde0` |
| Mature fixture SHA-256 | `a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6` |

Historical values retained: build 60 `79b388166c103d91`; first recut `1fec1fef0e926567`; second `a29061680e772764`; unrecorded intermediate `14ed1ff2ae9673fc`; third `ecec09ef88056d09`; fourth `1738def7c7ddf5d5`. These are historical claims, not all independently reproduced.

BASELINE-001 stays **OPEN / NO-RECUT**. Every candidate under this draft must preserve these three constants, test scenario, fixture bytes, switches, hash exclusions and diagnostic, and independently reproduce the exact three inherited assertion failures and diagnostic observations on the matched qualification environment. A candidate that changes the measured digest (even if it coincidentally matches the old expected value) is **held**, not silently accepted. Rule-only experiments may run on isolated branches and report changed results, but production acceptance is blocked until the Director separately resolves BASELINE-001 under an evidence-backed decision. No exception by recutting these three assertions, quarantining them, moving them to a different tier, declaring them xfail, excluding additional fields, or folding their mismatch into a new rule's expected delta. This deliberately conservative decision is proposed here for Director ratification. It allows unrelated justified reference changes only if the frozen mismatch remains exactly reproduced.

Separate resolution track: recover original full before/after state or reproduce the historical committed diagnostic on the original environment (reported Node 24.22.1; runtime cause not established). Pin historical `b11e7f9aab349564991d7b01232bc36bfcd81bee` / `b63eb2eae130b9139f1f852a86da28d8110b1612`, record resolved inputs and every RNG stream at open, switches, first annual stages and final state. Compare to preserved 91170885 state trees. Locate earliest field/year divergence and test a causal counterfactual before choosing a remediation. If historical evidence cannot be recovered, explicitly record provenance as unresolved; a prospective new oracle would require a new protected policy decision outside this draft, not retrospective validation. No automatic recut from present-day observations.

## 6. TECH-01 worked decision path (not an implementation authorization)

DIR-D34 requests execution first. C-A5 TECH-T1 should establish active-project progress loss in `teach()` when switching, compare ordinary switching, and exercise previously stored target progress, same-target, empty/no project, invalid target, completion, and autonomous local-consensus call paths. Hold fixtures and streams fixed; use explicit old/new active and stored progress, and distinguish reporting-only counters from actual research progress. Confirm whether this path is reached in matched mature/wartorn continuation and whether the change affects the frozen ten-year reference (do not assume that switching-off need selection disables teaching). If confirmed, ask Director for a narrow rule decision; do not tune learning rate, settlement pacing or idea counters in that candidate. Predeclare non-effects for unrelated skills, species, save schema and RNG where applicable. The causal replay and new targeted tests may establish the fix independently of whether any reference recut is needed. If the frozen digest changes, stop at experimental evidence; BASELINE resolution precedes production merge. No new rule or expected digest is approved by this example.

## 7. Mandatory record and refusal conditions

See `REFERENCE-CHANGE-TEMPLATE.md`. Refuse/hold if missing authorization, dirty or ambiguous pin, changed fixture or oracle without decision, unmatched environment, unexplained first divergence, unrun required test, changed frozen outcome, weakened threshold, changed saved-state contract without approval, insufficient independent reproduction, or a result represented as more than its scope. Keep failures as failures. A partial run can support a partial claim, never a complete gate.

## 8. Sources inspected and limits

* Canonical `AI-COLLABORATION/GATE-POLICY.md`; `tests/run.js`, `tests/lib.js`, `tests/ref_planets.js`, `tests/knockouts.js`, `tests/cal/fate_hash_cause.js`, `tests/t_herds.js`, `tests/t_knowhow.js`, `tests/t_towns.js` at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
* Director `DECISION-REGISTER.md`, DIR-D34/D38 and DELEG-001, `TEAM-ASSIGNMENTS.md` G-A5 at `fe2ebe4fdc5d847f53eba5b68a390954465c8d5d`; active directives at `e4c6d218ecebc2ffe78a70006acf899c9491fe90`.
* `AI-COLLABORATION/renders/collab-001-baseline-001-attribution/CHECKPOINT.md` at `91170885a483f65e630752e467c3bb6316f83b63`; `.../collab-001-codex004-reconciliation/CHECKPOINT.md` at `ba9f80263185792a677cde58853a2456cfb16631`.
* C-A2 evidence `a7e7e2ee58af6b5242ea719acc91a6e1b307e69e`, `AI-COLLABORATION/renders/collab-001-frontdoor-base/` including model inventory, diagnostic log and release note. See companion review.

Mode: source/specification and archived execution-evidence review; no new runtime execution, code edits, recut, threshold, save-schema change or repository write. Proposed stricter freeze behavior, separate approval gates and minimum deterministic repeat count are auditor recommendations requiring Director adoption. Historical discrepancy remains unisolated. No claim of exhaustive verification of every historical reference value.
