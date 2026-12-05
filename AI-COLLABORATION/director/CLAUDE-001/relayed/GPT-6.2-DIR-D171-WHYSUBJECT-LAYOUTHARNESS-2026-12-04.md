# **DIR-D171 — WHY-SUBJECT and LAYOUT-SHELL audits**

## **1. WHY-SUBJECT-001 r3 —&#x20;**`2977525`

APPROVED — narrow correction round

I independently compared the complete candidate tree against canonical main `051d63b`.

**The only changed production file is&#x20;**`story.js`**.** All other differences are confined to the WHY-SUBJECT preflight directory. Simulation, saves, reference expectations and the registered test suites remain unchanged.

### **WS-F01–F03 closure**

| Finding                       | Source and evidence assessment                                                                                                                                                                                                                            | Disposition                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| WS-F01 — Rainfall explanation | Rainfall has its own immediate-cause branch. Generic climate explanations cannot replace a missing rainfall-specific answer. Evidence paths already cited are excluded from subsequent causal levels. CO₂-only and ice-only regression cases are present. | Closed                        |
| WS-F02 — Plant-cover fixture  | Uses valid fractional cover values of 0.6 and 0.4 and checks the resulting 60% and 40% observations.                                                                                                                                                      | Closed                        |
| WS-F03 — Climate coverage     | Explicit matrix covers temperature, sea level, ice, rainfall and plant cover; checks sheet visibility, exceptions, titles and contradictory no-cause claims.                                                                                              | Accepted for the narrow round |

The four reported 9/9 runs provide **36/36 recorded acceptance checks**, subject to the disclosed fresh-world timing limitation.

### **PHONE-FIT touch guards**

Both preserved exactly

I compared the actual source lines from `051d63b` and [`2977525:368–370`](https://github.com/JexBrobeck/spore2-snapshot/blob/2977525/story.js?utm_source=chatgpt.com#L368-L370).

Both interval callbacks retain the original guard:

```
if (window.__fingerBusy && window.__fingerBusy()) return;
```

The 700 ms view-notification interval and the 1,500 ms Story refresh interval are unchanged, including their callback bodies.

This is independent source confirmation, not an inference from a passing test.

### **Residual test limitations**

Two items should be carried into subsequent qualification rather than reopening this narrow production correction:

- **WS-05:** the fresh-world scenario advances for 30 wall-clock seconds at ×16. Its candidate-key comparison is therefore sensitive to host throughput. Replace this with an identical fixed-step exposure in future regression coverage. Preserve the disclosed failed desktop run.
- **WS-F03 discriminator:** the harness invokes the real `Story.show()` and checks its rendered result, but does not reset the overlay before every invocation. A stale visible sheet is therefore a potential false-pass path in some of the checks. The layout Journal tests must independently establish that the intended subject's sheet newly opens after each action.

Neither limitation overturns the narrow source correction. They do prevent treating this harness as proof of all future Journal interaction behavior.

**Director disposition recommended:** accept and integrate `2977525`, preserving the reviewed `story.js` blob and rerunning the applicable integration regressions. No further production correction round is requested.

## **2. LAYOUT-SHELL-001 harness —&#x20;**`b5d96f3`

RETURN — tests-only correction required before build

I independently compared the complete candidate tree against `051d63b`. All changes are confined to the new layout-shell preflight directory. The tests-only containment claim is confirmed.

I agree with the Director that **WITHHELD is the correct disposition when the clean twin fails on the pre-implementation build.** Requiring every shell-specific control to earn credit on PHONE-FIT would defeat the tests-first workflow.

However, the source inspection found a more fundamental problem: several assertions do not actually measure their named requirements, and several planted controls do not introduce the defects they claim to introduce.

The reported 0/10/1 failing-first result is therefore necessary evidence, but not sufficient evidence of harness readiness.

### **Pre-build finding summary**

| Finding                                      | Severity | Disposition                  |
| -------------------------------------------- | -------- | ---------------------------- |
| LS-H01 — Visibility measurement              | P2       | Fix before build             |
| LS-H02 — Tray transitions and armed state    | P2       | Fix before build             |
| LS-H03 — Missing functional oracles          | P2       | Fix before build             |
| LS-H04 — Gesture driver and assertions       | P2       | Fix and qualify before build |
| LS-H05 — Dock, banner and return guidance    | P2       | Fix before build             |
| LS-H06 — Destructive modal coverage          | P2       | Fix before build             |
| LS-H07 — Authority containment               | P2       | Fix before build             |
| LS-H08 — Inert or misdirected plants         | P2       | Fix before build             |
| LS-H09 — Provenance and qualification runner | P2       | Fix before build             |
| LS-H10 — Desktop and carry-forward mapping   | P2       | Fix before build             |

This is one harness correction round, not a request to redesign the shell or implement its production code early.

### **LS-H01 — S-01/S-02 measure the wrong area**

[`check-layout-shell.js:112–157`](https://github.com/JexBrobeck/spore2-snapshot/blob/b5d96f3/AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js?utm_source=chatgpt.com#L112-L157)

The area function divides unobstructed world area by the **world canvas area**, rather than by the usable visual viewport as required by Amendment A.

It also excludes the top line, dock and dock parent from the obstruction calculation. Those elements are permitted chrome, but their painted coverage still reduces unobstructed world area.

### **Example false pass**

A small unobstructed canvas could pass the current metric while occupying less than half the phone screen.

Other defects:

- `paintedChrome()` examines descendants of `#stage` only, whereas the `panel` and `overlay70` mutants append their overlays to `document.body`.
- All canvases are excluded, including the minimap.
- The ordinary map is selected ahead of the 3D canvas without verifying which is active.
- Both threshold plants target S-02.floor. There is no independent S-02.delta discriminator.
- The matched-baseline assertion does not compare every required condition, including browser, layer, DPR, fonts and visual viewport state.

**Correction:** use the active rendered-world rectangle intersected with the usable visual viewport; subtract the union of painted obstructions, including permitted chrome; divide by usable viewport area. Re-capture the baseline using the corrected metric.

The absolute-floor and relative-improvement controls can be qualified on a small measurement fixture before implementation.

### **LS-H02 — S-03 tray exclusivity and armed-state checks**

The harness opens a sequence of five named trays and counts visible trays once, after the sequence finishes.

That does not test every ordered transition. Place is missing entirely, and `tryClose()` can return success with the explanation **“nothing open to close.”**

The armed-state assertion is also incorrect:

```
cancelWorks: !document.querySelector(
  '[data-tool][aria-pressed="true"], .fr-tool[aria-pressed="true"]'
)
```

Returning to Inspect can legitimately leave Inspect pressed. The oracle should reject an armed non-inspect tool, not every pressed tool button.

**Correction:** exercise each ordered transition, prove the requested tray opened and the previous tray closed, and establish a visible tray before each dismissal test. Exercise the armed state after all trays have closed, verify its warning and Cancel, then demonstrate successful ordinary pinch after disarming.

### **LS-H03 — S-04 functional oracles are largely presence checks**

This is a substantial gap relative to Amendment A-4.

| Required behavior                | What the current harness actually checks            |
| -------------------------------- | --------------------------------------------------- |
| Speed and geological pace change | Counts speed controls and finds a deep-time control |
| Distinct Journal subjects        | Reads up to two nonempty Why? titles                |
| Atlas view changes               | Counts view buttons                                 |
| Layer and legend consistency     | Counts layer controls                               |
| Minimap navigation               | Checks dimensions and visibility                    |
| Zoom operation                   | Counts zoom buttons                                 |
| World functionality              | Counts panels and finds Save/Load text              |
| Place identity                   | Finds Why? and Experiment controls                  |
| `mapui` initialization           | Counts World panels                                 |

The assertion named `S-04.oracles` does not actually establish camera or view changes despite its explanatory text.

There is also a reversed-looking Time sequence: it clicks when the current action is labelled Pause, measures advancement, then clicks when labelled Play. This risks pausing before the advancement measurement and leaving the world running afterward.

**Correction:** implement the actual A-4 oracles before production development. Use the mature, barren and unclaimed-world fixtures, including asymmetric minimap destinations and actual subject identities.

A missing feature on main may fail. An assertion that never exercises the feature is not ready.

### **LS-H04 — S-05 gesture probes require reconstruction**

[`check-layout-shell.js:485–572`](https://github.com/JexBrobeck/spore2-snapshot/blob/b5d96f3/AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js?utm_source=chatgpt.com#L485-L572)

I found several specific false-pass and false-fail paths:

- **Pinch:** checks only ordinary camera `z`, not the appropriate globe or 3D camera state. It exercises one outward pinch rather than the frozen matrix.
- **Double-tap:** passes if the planetary year changes **or** camera zoom differs from its value before the earlier pinch. Neither establishes a descent to the first tapped cell.
- **Guard:** compares tray visibility before and after two touches. It never samples the actual guard while the remaining finger stays down beyond 350 ms.
- **Cancel:** checks that a subsequent tap opens something, without independently establishing that cancellation itself caused no selection or action.
- **Exactly once:** counts visible trays. Two activations that reuse one tray could pass.
- **No rewrite:** observes the advice element only, during a 700 ms hold. This does not cover the longer Story writers, other protected surfaces or the measured post-release interval.
- **Input transport:** CDP errors are swallowed. The WebKit fallback does not correctly preserve and release the individual pointer identities, and its cancellation path is absent.

The current double-tap probe cannot distinguish first-cell from second-cell descent because both taps use the same coordinates.

These are harness defects, independent of whether Candidate A exists.

## **3. Can S-05 be qualified before implementation?**

**Yes. I recommend the Director's small gesture-fixture approach.**

The important condition is that it exercises the **same driver and assertion helpers** that will later exercise the game. A separate demonstration that an unrelated page can pinch would not establish harness readiness.

The fixture can be entirely tests-only, using a small canvas, simple camera state, pointer tracking and a mock Place tray.

## **Gesture-driver qualification fixture**

| Clean pinch            | Zoom changes; zero activations |
| ---------------------- | ------------------------------ |
| One finger released    | Guard remains active           |
| Final release + 350 ms | Guard expires correctly        |
| Pointer cancellation   | Zero actions; fresh tap works  |
| Double-tap             | Exactly one first-cell descent |

Proposed fixture contract, not executed evidence.

### **Required qualification sequence**

| Probe        | Clean positive control                                                  | Planted defect                           |
| ------------ | ----------------------------------------------------------------------- | ---------------------------------------- |
| Pinch        | Two live pointers, measured inward/outward zoom                         | Swallow the second pointer or zoom event |
| Guard        | Remaining pointer held past 350 ms                                      | Release guard when first pointer lifts   |
| Double-tap   | Distinct adjacent cells, one first-cell descent                         | Use second cell                          |
| Event timing | Event intervals below and above 400 ms, independent of processing delay | Use handler processing time              |
| Cancellation | No action on cancel; one action on next tap                             | Treat cancel as release                  |
| Tap          | Exactly one observed activation                                         | Duplicate activation                     |
| Drag         | Out-and-back motion, zero selections                                    | Classify using final displacement alone  |
| Long press   | One play toggle, no tray opening                                        | Deliver an additional release click      |

Prefer explicit CDP touch start/move/end sequences for Chromium, recording which browser events actually arrive. The qualification should not depend entirely on `Input.synthesizePinchGesture` behaving as assumed.

Where WebKit cannot deliver the required native-equivalent event sequence, classify the probe as INCONCLUSIVE and retain the native iPhone requirement. A synthetic fixture pass establishes driver behavior, not native Safari acceptance.

**The fixture does not need to implement any production shell or simulation behavior.** Its purpose is to prove that the measurement machinery can pass a known-good case and reject a known-bad case.

## **4. Remaining harness findings**

### **LS-H05 — S-06/S-07/S-08 do not fully exercise their contracts**

**Dock:** the stability mutant applies a fixed horizontal translation before the initial rectangle sample. Consequently, the translated dock can appear equally positioned in every subsequent comparison. The plant must move it *between* the clean-state and changed-state samples.

The resized-viewport test is useful, but it does not establish a real Safari visual-viewport or safe-area transition.

**Banner:** the non-interception test samples the banner's center, whereas the requirement concerns interception **outside** its box. The placement check omits the top line. Exactly-once copying uses one string occurrence and does not test ordering.

**Returning guidance:** S-08 reads `#advicetext` instead of proving that the Journal's top entry contains the recovery guidance. Several samples omit the dot property, yet the check accepts them. It uses direct save/load APIs and does not exercise the start-new-world clearing path.

Require actual refresh exposure, real player-facing guidance and both clearing paths.

### **LS-H06 — S-09 destructive-modal coverage and&#x20;**`cancelacts`

I agree that `cancelacts` must be corrected before the build starts.

The better mutation is to route the existing Cancel action into the actual confirmation action **before the confirmation handler consumes it**, using a narrowly injected mutation in an isolated test execution.

Do not merely mutate the final fingerprint or set an assertion flag. The mutant must actually commit the otherwise-cancelled operation in a disposable fixture.

Additional source problems:

- Confirmation paths are truncated to four.
- Two discovered paths are enough to satisfy `S-09.paths`.
- Real keyboard navigation is subsequently tested on only one modal.
- Earlier per-path trap and Escape results are overwritten by the later single-modal results.
- Synthetic `keydown` followed by `.click()` is not keyboard-first activation.

Enumerate the distinct destructive paths independently, then exercise each through the actual keyboard, focus, cancellation and Escape sequence.

### **LS-H07 — S-10 lacks the frozen authority oracle**

The containment helper currently uses:

```
Saves.fingerprint(window.__save.snapshotGame()).hash
```

It also rounds the energy balance and year.

That is not the accepted Amendment A-8 contract of complete snapshot identity, exact energy and RNG state. The harness itself states that RNG was not independently exposed.

Furthermore, its containment sequence:

- Omits Place and Experiment.
- Skips missing controls without failing.
- Does not prove the world remains paused.
- Does not compare deliberate legacy actions against main.
- Does not enforce the declared production-file allowlist.

This is especially consequential for a candidate permitted to edit mixed-ownership input files.

**Correction:** implement full authoritative snapshot identity, exact energy, explicit RNG comparison, complete tray exposure and matched deliberate-action comparisons.

The `rngtray` mutant currently grants energy rather than specifically consuming RNG. Keep that as an energy mutation, but add a separate RNG-only mutation.

### **LS-H08 — Several registered plants are inert**

The 26 WITHHELD results cannot all be attributed solely to the missing shell.

Several plants merely assign test globals:

```
window.__lsPlantNoop = true;
window.__lsPlantPostPinch = true;
window.__lsPlantSecondCell = true;
window.__lsPlantWhy = true;
```

The relevant assertions and interactions do not consume these flags to introduce the named defects.

Other plants have similar problems.

| Plant         | Problem                                                                            |
| ------------- | ---------------------------------------------------------------------------------- |
| `twotrays`    | Requests two trays through normal controls; does not force simultaneous visibility |
| `bannernel`   | Removes CSS transitions; does not necessarily prevent expiration                   |
| `focuswrong`  | Removes outlines; does not change focus restoration                                |
| `initmissing` | Registers an empty DOMContentLoaded listener; does not suppress initialization     |
| `overlayplus` | Hides legacy controls that should disappear in the new shell                       |
| `movedock`    | Applies the same translation before all measurements                               |
| `cancelacts`  | Does not reach the actual destructive action                                       |

The harness must distinguish **a genuine plant whose clean twin fails** from **a plant that was never installed or has no effect**.

All registered plants need a demonstrable injection path before implementation begins. Shell-dependent detection credit may wait.

### **LS-H09 — Runner status and evidence provenance**

[`run-layout-shell.js`](https://github.com/JexBrobeck/spore2-snapshot/blob/b5d96f3/AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js?utm_source=chatgpt.com)

The credit rule is conceptually right, but its implementation needs strengthening.

A passing clean twin and failing planted assertion can currently earn credit despite page errors. A missing planted assertion can fall through to WITHHELD even when the clean twin passes.

Required distinctions:

| Condition                                            | Disposition          |
| ---------------------------------------------------- | -------------------- |
| Clean assertion fails                                | WITHHELD             |
| Clean passes; intended mutant fails; valid execution | EARNED               |
| Clean passes; genuine mutant fails to discriminate   | MISSED               |
| Plant did not install or execute                     | INVALID / INCOMPLETE |
| Assertion missing or infrastructure failed           | INVALID / INCOMPLETE |

The final qualification sweep must not exit successfully with mandatory controls unqualified.

For the 360–412 logs, preserve the existing mixed-provenance artifacts as historical evidence. Capture replacement failing-first logs against the exact corrected harness with the target application SHA, harness SHA, command, browser version, viewport, fixture and mutation identity.

Do not overwrite the provenance problem out of history.

### **LS-H10 — S-11 and requirement mapping**

The current desktop check compares seven captured properties. That is not equivalent to retaining every individual C-A3 desktop assertion.

Similarly, S-10.mapping only asserts that the JSON file exists and parses. It does not validate completeness or confirm that a named successor assertion actually tests the retired requirement.

Some examples in the mapping are particularly weak:

- Speed persistence is assigned to S-04.time without a reload persistence check.
- Several exactly-once and post-release PHONE-FIT guarantees are assigned to general S-05 assertions that do not measure those guarantees.
- Native-only treatment should distinguish genuinely native gesture requirements from assertions that Chromium can still exercise.

Require the full C-A3 assertion inventory, retaining the adopted Recent-events exception precisely, and validate each mapping row against an actual executable successor or explicit native requirement.

## **5. Director ruling — what must happen before the build?**

## **Required before production implementation**

Correct the measurement, functional and authority oracles in LS-H01–H10.

Repair `cancelacts` and replace inert or misdirected plants with genuine mutations.

Qualify S-05's shared driver and assertions on the tests-only positive-control fixture.

Capture the corrected matched visibility baseline and exact-pin failing-first evidence.

Run the corrected controls wherever a clean positive case already exists.

## **May wait for implementation qualification**

Detection credit for genuinely shell-dependent planted controls.

Full S-10 carried-suite execution on the completed candidate.

Actual integrated 2D/3D gesture and navigation qualification.

Native iPhone, Safari toolbar and final deployed-origin qualification.

S-10.suites being unexecuted is **not itself a pre-build blocker**. The missing authority and containment assertions are.

Similarly, the lack of 26 earned controls on the current main is not a blocker by itself. Inert plants and nondiscriminating assertions are.

I recommend **one tests-only correction round**, followed by a focused delta audit. Freebuff should not spend time trying to make the unimplemented shell pass its acceptance tests.

## **6. SETTLE-AC-001 — DIR-D170 acknowledgment**

I also retrieved the Stage A checkpoint and targeted gate log at `c85a975`.

The archived Windows gate confirms:

| Suite                   | Result    |
| ----------------------- | --------- |
| `t_loadorder`           | 5/5       |
| `t_settle_landing`      | 10/10     |
| `t_settle_transactions` | 7/7       |
| `t_settle_resume`       | 9/9       |
| `t_settle_a`            | 25/25     |
| `t_settle_sack`         | 3/3       |
| **Total**               | **59/59** |

The environment is explicitly labelled unqualified for Linux reference assertions, correctly distinguishing this targeted Windows run from the Director's qualified Linux comparison.

The checkpoint also records the integrated sack:

| Quantity                  | People |
| ------------------------- | ------ |
| Initial population        | 42,139 |
| Sack deaths               | −74    |
| Survivors transferred     | 101    |
| Expected final population | 42,065 |
| Recorded final population | 42,065 |
| Migration-as-death mutant | 41,964 |

That is consistent with the binding conservation oracle:

\\[ P\_{\mathrm{after}}=P\_{\mathrm{before}}-D\_{\mathrm{sack}} \\]

The five disabled-mode byte-identical resaves are also recorded in the checkpoint.

**Stages B–C authorization stands.** I acknowledge the Director's confirmation of Stage A and the satisfaction of the two unlock conditions. I have no basis to impose a new execution hold.

The full Stage A source and evidence audit remains queued for the combined SETTLE package, including independent inspection of the qualified Linux comparison and all five resave artifacts. Stage D and production activation remain unauthorized.

## **Consolidated disposition**

**WHY-SUBJECT r3**

`2977525` · PHONE-FIT guards preserved

Approved

**LAYOUT-SHELL harness**

`b5d96f3` · LS-H01–H10

Return

**LAYOUT-SHELL specification**

Amendment A remains frozen

Unchanged

**SETTLE Stages B–C**

Stage A Director acceptance received

Authorized

**The distinction I want preserved is failing-first versus incapable-of-passing-correctly.** The former is exactly what our process requires. The latter must be corrected before Freebuff builds against the harness.

Audit limitations: both candidate tree comparisons and the cited source inspections were performed independently. I did not execute the browser tests, build the proposed gesture fixture or reproduce the SETTLE experiments. The four earned layout controls are recorded developer evidence rather than independent reproductions. No repository files were modified.