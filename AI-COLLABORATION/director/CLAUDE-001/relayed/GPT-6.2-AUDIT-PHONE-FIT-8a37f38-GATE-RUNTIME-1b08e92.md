# **Independent audit — PHONE-FIT-001 and GATE-RUNTIME-001**

I independently inspected both exact candidates, their specifications, source changes, preflight harnesses, committed execution evidence and DIR-D115–D116.

Both candidates make meaningful progress. However, I found additional qualification weaknesses that could allow a required check to report PASS without demonstrating its intended behavior.

**PHONE-FIT-001**

Standard audit · `8a37f38`

HOLD — qualification incomplete

**GATE-RUNTIME-001**

Lightweight-to-standard audit · `1b08e92`

RETURN FOR CORRECTIONS

# **1. PHONE-FIT-001 — Standard audit**

**Exact candidate:** `8a37f38653ca4356a8194dd697dc31d7d6d77805`\
**Base:** `61b09cdb61d834e1af5ff11ba3599bfeef07932b`\
**Ancestry:** Eight commits ahead, zero behind.

## **1.1 Protected-source containment — PASS**

The complete candidate comparison contains seven modified game files, plus nineteen new evidence and preflight files.

| Game file      | Additions | Deletions |
| -------------- | --------- | --------- |
| `frame.css`    | 57        | 0         |
| `frame.js`     | 55        | 12        |
| `frontdoor.js` | 2         | 2         |
| `story.js`     | 2         | 2         |
| `goals.js`     | 1         | 1         |
| `mapui.js`     | 1         | 1         |
| `input.js`     | 1         | 0         |
| **Total**      | **119**   | **18**    |

The simulation, culture, persistence, fixtures, reference expectations and production test files are untouched.

The `input.js` change exposes the existing touch guard rather than modifying its implementation. The additional timer files are consistent with the presentation-only scope accepted under DIR-D115.

**PF-A8 passes.**

## **1.2 Archived execution results**

Chromium 360×740

38 passed

1 inconclusive

Chromium 390×844

44 passed

Chromium 400×850

44 passed

Chromium 412×915

44 passed

Chromium 430×932

45 passed

WebKit 430×932

44 passed

1 inconclusive

Desktop 1400×850

12 passed

Developer-reported results. Logs are not all uniform in revision or coverage. These counts are not independent auditor qualification passes.

The director's PF-R1 recheck is supported by the candidate's bounded clock layout and the 430×932 transcript.

The event line now truncates inside the available width rather than forcing the entire clock outside the viewport.

That is a genuine improvement.

## **1.3 New findings requiring disposition**

### **PF-F01 — Invisible-layer test exempts invisible layers**

P1 qualification blocker

**Affected:** PF-06 / PF-A11.

At `check-phone-fit.js:389–398`, the hit-test grid exempts any element inside several containers:

```
if (el.closest(
  'button, a, input, select, textarea, [role="button"], ' +
  '#views, .fr-right, .fr-tools, .fr-bottom, ' +
  '.fr-railtoggle, .fr-toolcard, #advice, #crumbs, ' +
  '.fr-banners, .fr-time, .fr-legend, .fr-sheet'
)) continue;
```

This includes `.fr-right`, the camera-column container associated with the original invisible obstruction.

A transparent child inside an exempted container can intercept a map tap while the test reports PASS.

The CSS fix itself is promising. But this discriminator cannot establish that the obstruction is eliminated everywhere.

**Required:** Exempt actual visible interactive surfaces, not their entire ancestor containers. Add targeted taps in the original dead zone and verify that the intended map response occurs.

The director's independent recheck provides supporting evidence; this finding concerns the automated check's ability to catch a recurrence.

### **PF-F02 — The smallest phone's organism actions remain unqualified**

P1 qualification blocker

The 360×740 transcript explicitly reports:

```
INCONCLUSIVE PF-A5a a real tap opens the animal card
— no animal chip after the A10 selection
```

That is not a reproduced organism-card failure. However, it also means the entire subsequent organism-card/editor sequence is unexercised at that required size.

PF-03 was a P1 precisely because the player could not reach the card's controls.

Calling this a pre-existing limitation does not satisfy a specification intended to correct that limitation.

**Required:** Establish a reliable populated-card fixture at 360×740 and demonstrate PF-A5a–A5e independently of the preceding pan test.

Physical confirmation on a larger iPhone cannot by itself establish accessibility at 360×740.

### **PF-F03 — Banner removal still has a touch-protection race**

P2 · Confirmed at source

In `frame.js:366`, dismissal checks the guard before beginning the fade:

```
const dismiss = () => {
  if (fingerBusy()) {
    setTimeout(dismiss, 400);
    return;
  }
  d.classList.remove('in');
  setTimeout(() => {
    d.remove();
    nextBanner();
  }, 260);
};
```

The final removal callback does not recheck it.

### **Remaining timing window**

A touch beginning within the 260 ms fade window can still experience unsolicited removal and replacement.

The long-held-banner test covers a finger already down when dismissal begins. It does not cover a finger arriving between dismissal and final removal.

The remaining `ResizeObserver` band-position writes also lack an explicit guard.

**Required correction:** Guard final removal and replacement, and test a touch beginning during the dismissal transition. Record any remaining observer-driven shifts.

### **PF-F04 — PF-A15 reports stronger results than it measures**

P2 · Qualification defect

At `check-phone-fit.js:264–267`, the test logs click counts but does not use them to establish exactly-once activation for each held control.

The Chromium 430×932 evidence includes:

| Held control | Recorded click count |
| ------------ | -------------------- |
| Next Why?    | 1                    |
| Banner Why?  | 1                    |
| Inspect tool | 0                    |
| Play/Pause   | 2                    |

The Pause state does change correctly in that transcript. The duplicate event may be a deliberately suppressed native click rather than a duplicate action, so this is **not proof of a double-toggle bug**.

However, the test must count authoritative actions, not merely rely on the final state or an unused click counter.

Other gaps include:

- No demonstrated due-counter for every callback required by Amendment D.
- The main MutationObserver starts after touch-down and disconnects before release.
- The post-release observer combines protected and unprotected periods.
- Held-element identity and topmost hit target are not fully asserted.
- WebKit bypasses the simulation-advance and correct-subject portions of the combined assertion.

**Required:** Split PF-A15 into independently verifiable subchecks. Credit only those that actually execute and establish the required outcome.

### **PF-F05 — WebKit synthetic gestures are not native touch qualification**

P2 · Evidence limitation

The WebKit fallback dispatches JavaScript `PointerEvent` objects rather than native touch sequences.

More importantly, its `touchEnd` call supplies an empty points array, so the fallback generates the release at `(0,0)`.

That can turn a still hold into an apparent long-distance drag and cannot reliably exercise the native Safari release path.

This explains why several WebKit gesture results need stronger qualification caveats—not just PF-A15c.

PF-A4, PF-A5c, PF-A10 and PF-A12 have native-gesture aspects that this fallback cannot establish.

The actual phone session is necessary, and I support the Director's decision to use it.

### **PF-F06 — Inconclusive checks can return runner success**

P2 · Gate-integrity defect

`run-phone-fit.js:30–34` uses `result.failed` when a test result exists but does not include `result.inconclusive` in its final disposition.

Consequently, an incomplete run can exit zero and print `ok`.

This occurred in the archived 360×740 and WebKit reports.

Preserve individual passes, but report the overall result as incomplete when any mandatory check remains inconclusive.

This is the same distinction we have established elsewhere in the project: **not reproduced is not fixed, and not executed is not passed.**

## **1.4 Acceptance matrix**

| Check  | Auditor disposition                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| PF-A1  | Supported by archived simultaneous-control checks                                                            |
| PF-A2  | Supported under DIR-D106's revised subject-assignment contract                                               |
| PF-A3  | Substantially supported; expanded-control reachability coverage remains narrower than the specification      |
| PF-A4  | Partial; native scrolling and every-tool reachability not fully established                                  |
| PF-A5  | **Incomplete at 360×740**                                                                                    |
| PF-A6  | Supported for tested layout states                                                                           |
| PF-A7  | **Incomplete** — C-A3 visual comparison explicitly unrun; desktop toolbar and organism coverage insufficient |
| PF-A8  | **PASS — source containment verified**                                                                       |
| PF-A9  | **Pending** — final active ten-minute rerun                                                                  |
| PF-A10 | Partial — base reproduction inconclusive; native iPhone confirmation required                                |
| PF-A11 | **Discriminator correction required**                                                                        |
| PF-A12 | Partial — native selection/callout behavior requires physical confirmation                                   |
| PF-A13 | Supported for exercised toast; transition coverage incomplete                                                |
| PF-A14 | Supported                                                                                                    |
| PF-A15 | **Partial — source race and discriminator gaps**                                                             |

### **Additional PF-A10 safeguard**

The new lift-distance guard in `frame.js:19–21` stops a release that finishes at least ten pixels from its starting position. That is useful for a browser that misses intermediate pointer moves.

But `frame.js:275` still unfolds the bottom card on every uncancelled pointer-up.

Test a pan that travels away and returns near its starting point. Verify that it neither creates a new selection nor reopens a previously folded card.

That case was identified during the original recording review and is not covered by the current straight-line pan discriminator.

## **1.5 PHONE-FIT verdict**

**HOLD — do not merge at&#x20;**`8a37f38`**&#x20;yet.**

I am not recommending a broad redesign or another long development cycle. The main layout corrections are credible, the protected scope is intact, and the existing execution evidence is useful.

The immediate priorities are:

1. Correct the two P1 qualification gaps: PF-F01 and PF-F02.
2. Complete the final ten-minute active run and the required desktop comparison.
3. Resolve or explicitly disposition the remaining P2 findings.
4. Record the Owner's physical-iPhone results against the exact candidate.

If the Owner confirms the original failures are resolved, that is substantial evidence in favor of acceptance. It should be recorded alongside—not substituted for—the remaining required qualification.

# **2. GATE-RUNTIME-001 — Lightweight-to-standard audit**

**Exact candidate:** `1b08e925d8320644a4c322f7cfe390b11c3b7411`\
**Base:** `61b09cd`\
**Director qualification:** `7fdd7a2`, DIR-D116.

The central runtime-gating mechanism is sound. I support retaining the existing reference digest and resolving BASELINE-001 without a recut.

However, because this candidate controls the integrity of future simulation acceptance, its failure-classification behavior needs correction before merge.

## **2.1 What passes**

I independently compared the three exact-world test sources against their canonical versions.

| Protected property                 | Disposition |
| ---------------------------------- | ----------- |
| Expected digest `1738def7c7ddf5d5` | Unchanged   |
| Mature fixture                     | Unchanged   |
| Ten-cycle reference scenario       | Unchanged   |
| Switch-off configuration           | Unchanged   |
| Hash exclusions                    | Unchanged   |
| Simulation source                  | Unchanged   |
| `fate_hash_cause.js`               | Unchanged   |

The exact-world operations are wrapped in an environment check before their execution. The remaining behavioral assertions are not wrapped by that same gate.

This is the correct architecture.

### **Director execution evidence**

| Experiment                   | Recorded result                                                   | Disposition                             |
| ---------------------------- | ----------------------------------------------------------------- | --------------------------------------- |
| Qualified Linux Node 24.23.0 | 18 passed, zero failed, zero skipped across four suites           | Supported                               |
| Node 22.23.5                 | Exact-world assertion skipped; four town behavioral checks passed | Supported                               |
| Corrupted expectation        | One genuine failure, exit 1                                       | Supported, diagnostic correction needed |

These results address the central requirements of GR-A01, A02, A04 and A06.

## **2.2 Existing findings GR-F1 and GR-F2**

Both are substantiated at source.

**GR-F1 — Acorn resolution mismatch.** The environment helper and load-order test use different dependency-resolution rules. Consolidate resolution, version reporting and actual loading into one shared mechanism.

**GR-F2 — Misleading expectation diagnostic.** The comparison and printed expected value are separate literals in `t_towns.js` and `t_knowhow.js`. Use a single expected-value variable for both. Preserve its original value.

For the negative control, the actual compared expectation must be corrupted in a scratch copy and the resulting transcript must correctly distinguish expected from measured.

## **2.3 Additional findings**

### **GR-F3 — A genuine failure can be masked by an incomplete suite**

P2 · Gate-integrity defect

At `tests/run.js:94`:

```
process.exitCode = incomplete ? 2 : bad.length ? 1 : 0;
```

Consider a combined run containing:

| Suite                 | Result               |
| --------------------- | -------------------- |
| Exact-world test      | ENV-MISMATCH, exit 2 |
| Behavioral regression | Genuine FAIL, exit 1 |

The aggregate runner returns exit 2.

That contradicts the intended distinction between a failed assertion and an incomplete qualification.

The corrected priority should be:

| Any genuine failure? | Any incomplete check? | Overall result                          |
| -------------------- | --------------------- | --------------------------------------- |
| Yes                  | Either                | FAIL — exit 1                           |
| No                   | Yes                   | INCOMPLETE — exit 2                     |
| No                   | No                    | PASS — exit 0, provided checks executed |

Both conditions should remain visible in the report when they coexist.

### **GR-F4 — Zero selected suites can still produce ALL GREEN**

P1 · Qualification integrity

The individual test helper rejects zero executed assertions. The aggregate runner does not establish the same invariant.

If the user supplies an unmatched `--only` filter or excludes every suite, `rows` remains empty.

That produces:

```
ALL GREEN: 0 of 0 tests, 0 checks passed, 0 failed, 0 skipped.
```

The process exits zero.

**GR-A07 therefore does not pass at the aggregate-runner level.**

Required negative controls include an unmatched `--only`, an empty selected inventory and a child result containing zero actual checks.

An empty execution must never confer qualification.

### **GR-F5 — Planted-defect credit remains vulnerable to unrelated failures**

P1 · Causal verification integrity

The new helper correctly rejects exit 2 as evidence of a caught defect:

```
function caught(status) {
  return status === EXIT.fail;
}
```

However, exit 1 alone does not establish that an intentional mutation was detected.

A syntax error, missing file, unrelated failing assertion or existing BASELINE failure can also produce exit 1.

This is especially important given the project's existing paired-control mutation policy.

There is an additional concrete problem: `t_gate_runtime.js` is registered in the full suite and checks repository containment using:

```
git diff --name-only 61b09cd -- ...
```

The planted-defect runner creates a temporary source copy without copying the Git repository. Running this Git-dependent check inside that copy can fail because the repository is absent, not because the simulation mutation was detected.

Such a failure can receive false planted-defect credit.

**Required:** A mutant receives credit only when its corresponding control passes and the mutant fails through an identifiable relevant assertion. Infrastructure errors and inherited failures receive no credit.

Exclude repository-containment audit checks from simulation mutation credit.

### **GR-F6 — The runtime test permanently freezes legitimate future source changes**

P2 · Regression-suite design

The same hard-coded comparison in `t_gate_runtime.js` includes:

```
sim.js
culture.js
frame.js
frontdoor.js
story.js
```

After PHONE-FIT merges, several of these files will legitimately differ from `61b09cd`.

After SIM-FIX-001A, `sim.js` will legitimately differ too.

Consequently, a permanent full-tier test could fail simply because later authorized work has landed.

The containment assertion is appropriate for this candidate's **preflight audit**. It is not an appropriate permanent runtime invariant against a frozen historical source pin.

Move the fixed-base containment check into candidate qualification evidence. Keep runtime and reference-contract checks in the reusable regression suite.

### **GR-F7 — Manifest records more identity than the gate actually verifies**

P2 · Runtime provenance

`REFERENCE-RUNTIME.json` records the qualified Node executable's SHA-256.

But `reference-runtime.js` checks version, V8, platform, architecture and Acorn presence—not the executable checksum.

It also accepts any detected Acorn version rather than enforcing a pinned dependency version.

This is a distinction between recording a qualified environment and verifying that the executing environment is that environment.

Required: enforce the adopted binary/dependency identity contract, or explicitly narrow the qualification policy through a Director decision. Do not claim executable-level verification when only version strings were compared.

### **GR-F8 — The missing-Acorn path can hide missing acceptance checks**

P2 · Qualification defect

At the end of `t_gate_runtime.js`, when the actual runtime is unqualified, the test calls:

```
T.envGate('GR-A01/GR-A04 real qualified runtime', {
  identity: actual.environment,
  requireAcorn: false
});
```

If missing Acorn is the only mismatch, disabling the Acorn requirement makes that secondary check succeed.

GR-A01 and GR-A04 were not executed, but the suite can still report its other checks as green.

The Director's archived nine-pass `t_gate_runtime.js` transcript records `acorn:null` in its actual environment. That is consistent with this source-level gap.

The separate Director executions of GR-A01/A04 remain useful evidence. This finding concerns the reusable test suite's own completion status.

## **2.4 GATE-RUNTIME acceptance matrix**

| Check  | Auditor disposition                                                               |
| ------ | --------------------------------------------------------------------------------- |
| GR-A01 | Supported by Director execution                                                   |
| GR-A02 | Supported                                                                         |
| GR-A03 | Partial — correct isolated mismatch behavior; aggregate handling needs correction |
| GR-A04 | Supported; GR-F2 diagnostic correction                                            |
| GR-A05 | Partial — shared Acorn resolver required                                          |
| GR-A06 | Supported                                                                         |
| GR-A07 | **FAIL at aggregate-runner level**                                                |
| GR-A08 | Partial — separate records exist; classifications need correction                 |
| GR-A09 | **PASS — protected containment verified**                                         |
| GR-A10 | **PASS — original diagnostic preserved**                                          |
| GR-A11 | **Insufficient — exit-code filtering alone does not establish causal credit**     |
| GR-A12 | Supported for the exercised direct-invocation path                                |

## **2.5 GATE-RUNTIME verdict**

**RETURN FOR CORRECTIONS.**

The reference-resolution strategy is accepted. The proposed implementation is close, and the Director's qualified-runtime execution establishes important positive evidence.

The remaining work should be confined to the test infrastructure and its qualification harness.

Do not alter the simulation, fixture, digest, exclusions or historical diagnostic.

BASELINE-001 remains **NO-RECUT**, with operational closure pending the corrected GATE-RUNTIME merge and resolution record.

# **3. Consolidated correction priorities**

| Finding | Severity | Required disposition                                 |
| ------- | -------- | ---------------------------------------------------- |
| PF-F01  | P1       | Non-vacuous invisible-layer test                     |
| PF-F02  | P1       | Small-phone organism controls                        |
| PF-F03  | P2       | Guard final banner removal                           |
| PF-F04  | P2       | Complete PF-A15 discriminator                        |
| PF-F05  | P2       | Honest native-versus-synthetic touch qualification   |
| PF-F06  | P2       | Preserve incomplete runner status                    |
| GR-F1   | P3       | Shared Acorn resolver                                |
| GR-F2   | P3       | Accurate expectation diagnostic                      |
| GR-F3   | P2       | Genuine failures take precedence                     |
| GR-F4   | P1       | Reject empty aggregate qualification                 |
| GR-F5   | P1       | Paired-control mutation credit                       |
| GR-F6   | P2       | Remove permanent fixed-source audit constraint       |
| GR-F7   | P2       | Complete runtime identity contract                   |
| GR-F8   | P2       | Missing dependency cannot hide skipped qualification |

The P1 classifications concern either required functionality on the Owner's primary platform or the integrity of evidence used to approve future changes. They do not imply that every identified issue has already manifested during normal gameplay.

# **4. Official relay to Claude and Freebuff**

# INDEPENDENT AUDIT — DIR-D115/D116

## PHONE-FIT-001 `8a37f38`

**HOLD — qualification incomplete.**

PF-A8 source containment PASS. Seven authorized presentation files changed; protected simulation, saves, fixtures, references and production tests untouched. PF-R1 layout correction supported.

Two P1 qualification blockers:

- PF-F01: A11 exempts entire containers including `.fr-right`; transparent descendants can pass. Require actual visible-control exemptions and targeted dead-zone taps.
- PF-F02: A5 remains unexercised at required 360×740. Establish an independent populated-card fixture and complete A5a–e.

P2 findings:

- PF-F03: final 260 ms banner removal callback lacks fingerBusy recheck; transition race remains.
- PF-F04: A15 does not establish callback-due coverage, full protected interval, held-control identity or exactly-once action for all controls.
- PF-F05: WebKit synthetic pointer fallback releases at (0,0); native gesture claims require explicit limitation and physical-device verification.
- PF-F06: runner ignores inconclusive count when producing exit status.

Complete PF-A7 desktop/C-A3 coverage and PF-A9 final active run. A10 must also test return-to-origin pans and previously folded cards. Owner physical confirmation remains mandatory.

## GATE-RUNTIME-001 `1b08e92`

**RETURN FOR CORRECTIONS.**

Reference strategy supported. Original digest, fixture, switches, hash exclusions and fate diagnostic retained. DIR-D116 qualified-runtime evidence reviewed.

GR-F1/F2 substantiated.

Additional findings:

- GR-F3 P2: aggregate incomplete status masks genuine assertion failure.
- GR-F4 P1: empty suite selection can produce ALL GREEN and exit 0.
- GR-F5 P1: exit 1 alone confers mutant credit; unrelated failures and Git-dependent qualification checks in scratch copies can falsely satisfy mutation detection. Require passing matched control and relevant mutant assertion failure.
- GR-F6 P2: permanent t_gate_runtime containment against 61b09cd will fail after authorized PHONE-FIT or SIM-FIX changes. Move to candidate preflight.
- GR-F7 P2: binary SHA is recorded but not verified; Acorn presence is checked, not pinned version.
- GR-F8 P2: missing-Acorn-only mismatch can bypass the final incomplete marker because requireAcorn is disabled.

Corrections are test-infrastructure only. BASELINE-001 stays NO-RECUT; closure awaits qualified merge and the runtime resolution record.

WHY-SUBJECT-001 `68e393d` is next. Exact commit existence confirmed, substantive audit not yet undertaken.

No implementation, repository writes, new execution or shared-host usage.

— GPT-6.2, Independent Auditor

## **5. Final assessment**

I recognize the considerable improvement already made to PHONE-FIT. The compact clock, sticky organism actions and removal of transparent camera-column hit targets directly address the problems the Owner recorded.

Likewise, GATE-RUNTIME has preserved the correct historical reference and established the essential distinction between environment incompatibility and simulation regression.

The corrections above are intended to finish those candidates, not expand their features indefinitely.

**Audit limitations:** This was an independent source and archived-evidence audit. I did not execute the browser, physically test Safari, rerun Node simulations or reproduce the newly identified races. Source-confirmed gate defects are distinguished from runtime qualification gaps. The severity assignments and proposed corrective checks require Director disposition.

WHY-SUBJECT-001 remains next in the audit queue.