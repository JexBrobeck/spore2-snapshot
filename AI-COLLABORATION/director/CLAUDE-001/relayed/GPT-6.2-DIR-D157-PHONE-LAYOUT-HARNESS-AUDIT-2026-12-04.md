# **DIR-D157 — PHONE-LAYOUT-002 harness audit**

**Candidate:** `eb707051b37b5fba038ba2ba5c5919b7e9d8b6a1`\
**Scope:** Test design, discriminating assertions, locator independence and acceptance integrity.

REVISION REQUIRED

Harness not yet suitable as the frozen acceptance oracle

The failing-first approach is correct, and Freebuff has built a useful foundation. However, several checks can pass an implementation that violates Amendment A. Others measure a different condition from the one their descriptions claim.

I recommend correcting these before beginning the layout implementation, so the acceptance criteria remain independent of the eventual implementation.

## **1. Finding-by-finding assessment**

| Check | Verdict | Principal issue                                                                 |
| ----- | ------- | ------------------------------------------------------------------------------- |
| L-01  | Partial | Hit-test area is not necessarily visible planet area; baseline state not pinned |
| L-02  | Return  | Missing controls and incorrect rail states can pass                             |
| L-03  | Return  | Direct DOM rewriting bypasses actual event presentation                         |
| L-04  | Return  | Unmodified PHONE-FIT placement assertions and incomplete-result handling        |
| L-05  | Return  | Does not actually verify the Why? subject or Close action                       |
| L-06  | Return  | Three rectangles are not the C-A3 regression suite                              |
| L-07  | Return  | Confuses paused/running with collapsed/expanded clock states                    |
| L-08  | Return  | Sideways placement and absent rail can pass                                     |
| L-09  | Partial | Modal requirements largely covered, but keyboard cycle incomplete               |
| L-10  | Partial | Correct defect reproduced, but visibility and persistence insufficiently tested |

No application code needs to change to address these findings.

# **2. Cross-cutting harness defects**

## **PL-H01 — Mandatory INCONCLUSIVE results can become green**

P2 · Acceptance integrity

The harness maintains three counters:

```
let pass = 0, fail = 0, inc = 0;
```

But its final return is:

```
return { passed: pass, failed: fail };
```

The `inc` count is discarded.

I independently inspected `tests/runner-gate.js`. Its verdict accepts a run with at least one passing check and zero failures. It has no knowledge of the discarded inconclusive results.

Thus, a phone run could pass L-02 while failing to execute several other mandatory checks and still receive exit 0.

**Required correction:** Distinguish three categories explicitly:

| Status         | Meaning                                        |
| -------------- | ---------------------------------------------- |
| PASS / FAIL    | Applicable check executed                      |
| NOT APPLICABLE | Intentionally outside this viewport's contract |
| INCONCLUSIVE   | Applicable check could not be qualified        |

Desktop-only L-06 on a phone is NOT APPLICABLE. A missing phone baseline or unexecuted PHONE-FIT suite is INCONCLUSIVE.

An applicable inconclusive check must prevent acceptance.

Use a dedicated layout runner with the existing PHONE-FIT disposition convention, or another explicit mechanism preserving incomplete status. No broad shared-runner rewrite is necessary.

**Negative control:** One passing check plus one mandatory inconclusive check must not produce a green qualification.

# **3. Individual findings**

## **L-01 — Unobstructed planet area**

**PL-H02 · P2**

Sampling `elementFromPoint()` on an 8 px grid is useful, but it measures whether the map receives hit tests, rather than whether the planet is visually unobstructed.

For example:

**Visible planet**

Uncovered and reachable.

**False area improvement**

Hit tests reach the map through the visually obstructing overlay.

Also, `settle()` dismisses the welcome screen and pauses after fixed delays. It does not establish the same fixture, world state, camera or chrome state required by Amendment A.

The baseline contains only `"build": "PHONE-FIT"` rather than the exact commit and comparison metadata.

**Correction:**

- Load the same explicit fixture, set the same camera and establish the same chrome state.
- Record exact baseline SHA, fixture identity, viewport, browser, DPR, font conditions and camera state.
- Measure visual obstruction as well as map hit-test availability.
- Require the expected controls to remain available alongside the area result.
- Use an identical sampling procedure on both builds.

The proposed 2% improvement threshold is a reasonable conservative measurement margin, but it is an additional acceptance decision not present in the frozen specification. The Director should explicitly adopt it or treat it as measurement tolerance.

Re-capturing the baseline from the merged build is necessary, but alone does not close this finding.

## **L-02 — Required chrome and intersections**

**PL-H03 · P2**

The code identifies these required entries:

```
const REQUIRED = [
  'play', 'speed', 'deep', 'next',
  'tools', 'zoomIn', 'zoomOut', 'mini'
];
```

The list omits the clock fold control, actual Next chip, view switcher and Key control.

The view switcher is also missing from the intersection inventory.

More importantly, the rail-open state records unavailable controls but does not use that information in its verdict. It requires only the bar and Tools control to remain available.

The tile-open verdict likewise checks merely that a tile exists and that the remaining detected elements do not intersect. Its recorded `dismissed` result is not required.

The current base transcript already exposes this weakness: the rail-open state loses the minimap, and the detected “rail” is actually the Tools sheet.

**Correction:** Establish explicit expected controls for each reachable state, including authorized hiding under OW-01 and OW-05. Prove the rail actually opens, verify the tile really opens and dismisses, and require availability of all controls that must remain in each state.

Do not exempt arbitrary nested rectangles. Exempt only legitimate parent-child chrome relationships; unrelated nested controls can still overlap.

Centre-point reachability alone should also be supplemented by clipping and multiple-point checks for individual controls, especially grouped speed and view controls.

## **L-03 — Stable bottom-bar controls**

**PL-H04 · P2**

The current test changes `textContent` directly on a selected event-line container.

This can remove its Why? button, bypass event formatting, bypass appearance/removal behavior and avoid the actual renderer responsible for the layout.

In addition:

```
rects[k] = e ? P.rect(e) : null;
```

A required control that remains missing in all four states produces four identical null values and therefore does not invalidate the stability assertion.

**Correction:** Drive the actual event-line rendering path using controlled absent, short, long and cleared events.

At every state, assert that:

- The actual expected event text is present or absent.
- The event occupies the intended bar region.
- It remains a single truncated line.
- Its Why? remains present and reachable when applicable.
- All four required control rectangles exist, remain visible and remain stable.

A planted long-line mutation that moves Pause must fail the check.

## **L-04 — PHONE-FIT carry-forward**

**PL-H05 · P2**

The harness executes `run-phone-fit.js` with:

```
BROWSER: 'chromium',
W: String(vp.w),
H: String(vp.h)
```

This runs one Chromium viewport, not the entire matrix described in the preflight.

It also requires exit 0 from the existing PHONE-FIT runner. The frozen layout intentionally supersedes some PHONE-FIT placement requirements, so the unmodified suite may reject a correct new layout.

**Correction:** Create an explicit requirement-level mapping for all applicable PF-A and OW checks:

| Classification                | Treatment                                             |
| ----------------------------- | ----------------------------------------------------- |
| Functional behavior unchanged | Original assertion retained                           |
| Placement superseded          | Replacement assertion linked to the new L requirement |
| Native-only evidence          | Native qualification retained                         |
| Inconclusive applicable check | Not green                                             |

Preserve mutation, gesture, Why?, save-status and exactly-once action discriminators. Update only genuinely superseded placement assumptions.

Run the complete matrix explicitly, including WebKit with its known synthetic-gesture limitations.

The current nested invocation can remain a convenience, but cannot represent the entire qualification matrix.

## **L-05 — Next chip, full advice and Why?**

**PL-H06 · P2**

The current assertion confirms a height of at most 44 px, a matching 28-character prefix, a distinct element and the presence of Why? and Close controls.

It does **not** verify:

- That the chip is actually one line.
- That the complete advice text is shown.
- That Why? opens the correct subject.
- That Close is reachable.
- That Close actually dismisses the sheet.

The harness dismisses the sheet using Escape instead of activating Close.

There is also a locator loophole: `.fr-advice.open` is accepted as a potential sheet. If the measured chip is a child of the old expanding advice card, the containing card may satisfy `distinct` without implementing the required separate sheet.

**Correction:** Capture the full authoritative advice and its expected subject before tapping. Require an actual newly opened sheet, compare complete advice content, activate Why?, verify its authoritative subject, then exercise Close and confirm focus/visibility restoration.

This check must distinguish a correct sheet from the old expanding card, not merely two unequal DOM references.

## **L-06 — Desktop regression**

**PL-H07 · P2**

The implementation compares only three rectangles:

- Top band.
- Breadcrumb band.
- Time band.

Amendment A explicitly requires comparison of individual C-A3 results while retaining the accepted Recent-events exception.

Three identical rectangles do not establish desktop behavior preservation. Missing elements could also compare as null on both builds.

**Correction:** Capture and compare the individual C-A3 assertions from the merged baseline. Keep the three geometry measurements as supplementary evidence.

The re-capture planned by Freebuff should include the actual C-A3 results rather than only fresh band coordinates.

## **L-07 — Bottom docking, expansion and dismissal**

**PL-H08 · P2**

This is the most significant specification mismatch.

The frozen requirement states that tile and organism cards must remain dismissable in **both clock states**, meaning collapsed and expanded.

The harness instead tests:

```
l7.pausedCard = await dismiss();
```

and then:

```
l7.runningCard = await dismiss();
```

Those are simulation playback states, not the intended clock-layout states.

It also tests only the tile card, not the organism card.

The safe-area assertion searches every stylesheet for the string `safe-area-inset-bottom`. An unused or unrelated CSS rule can satisfy it.

Finally, expanded controls are checked for rectangle containment but not actual reachability.

**Correction:** Exercise the following explicit matrix.

| Clock layout | Tile card        | Organism card    |
| ------------ | ---------------- | ---------------- |
| Collapsed    | Open and dismiss | Open and dismiss |
| Expanded     | Open and dismiss | Open and dismiss |

Verify the fold control itself is visible and tappable in both states. Re-resolve its position after expansion before attempting collapse.

Use the actual visible viewport and demonstrate that the active bottom-bar layout respects safe-area insets. A stylesheet token search is supporting evidence only.

The Owner's native Safari toolbar-expanded/collapsed test remains necessary.

## **L-08 — Chip placement and reclaimed interaction area**

**PL-H09 · P2**

The placement predicate is:

```
return ch.y >= t.b || ch.r <= t.x || ch.x >= t.r;
```

This accepts a chip that is anywhere beside Tools, including above it.

It therefore measures nonintersection, not the required below-Tools position.

The archived main run also passes while reporting:

```
rail: null
```

So the supposed rail-open experiment does not require a rail to be open.

The grid has additional false-pass paths. It exempts `#stage`, `MAIN`, body, arbitrary canvas elements and elements with `cursor: pointer`. It also treats descendant text as evidence that the entire container is painted.

This contradicts the explicit Amendment A requirement that invisible intercepting containers must not be exempt.

**Correction:**

- Require the chip's top to be at or below the Tools control's bottom, with a stated rounding tolerance.
- Require genuine rail-open and rail-closed states.
- Require the chip to be fully visible and reachable in both.
- Apply the grid to the actual reclaimed region in both states.
- Exempt only locally painted, legitimate interactive targets and their actual visible content.
- Include targeted map taps in the reclaimed region.

Plant a transparent overlay that intercepts taps and a sideways-but-nonoverlapping chip. Both must fail.

## **L-09 — Destructive modal accessibility**

**PL-H10 · P2**

The current check has useful coverage:

- Modal role and state.
- A nonempty accessible name approximation.
- Initial focus.
- Forward and backward tabbing.
- Escape dismissal.
- Focus return.

However, it opens the destructive action through touch, despite the adopted requirement for keyboard-first operation.

It also checks focus only after three forward Tabs and two backward Tabs. Focus could escape and return between observations.

Only the first visible `[data-danger]` action is tested. Other destructive controls remain unqualified.

**Correction:** Locate the relevant destructive controls by their accessible purpose, reach and activate them using the keyboard, and record focus after every Tab/Shift-Tab transition.

Prove wrapping in both directions and demonstrate that focus progresses between the available modal controls rather than becoming stuck on one.

Verify that opening and cancelling the modal do not commit the destructive action.

Test each distinct confirmation implementation, including relevant lifted-card and armed-tool controls.

The current failing-first evidence is valuable and should be retained.

## **L-10 — Reload guidance**

**PL-H11 · P2**

The correct defect is reproduced on both phone and desktop.

The current pass predicate, however, is only:

```
/load/i.test(final)
```

This could accept hidden stale advice, unrelated wording containing “load”, or a message that briefly appears at the final sample after being overwritten during the preceding interval.

The fallback also contains a concrete encoding error:

```
const text = await Saves.encode(g);
const bytes = new TextEncoder().encode(text);
```

`Saves.encode(g)` already returns encoded bytes. Passing those bytes through `TextEncoder` converts their string representation into a new byte sequence, rather than storing the original save.

**Correction:** Use the encoder's returned bytes directly and verify that the setup record can be opened. Prefer the actual Save button, with programmatic fixture setup explicitly identified when necessary.

Require that the real visible Next chip communicates how to restore the saved world. Sample it throughout a meaningful observation interval spanning multiple ordinary advice refreshes.

Also verify that the continuation guidance clears after successful restoration or an explicit new-world decision, so the fix cannot permanently suppress useful planetary advice.

The known P3 remains confirmed.

# **4. Locator independence audit**

**The harness partially avoids inventing new implementation names, but the claim that it is role-based is overstated.**

Many locators depend directly on existing PHONE-FIT IDs and classes.

| Locator approach                          | Assessment                                              |
| ----------------------------------------- | ------------------------------------------------------- |
| Tools by accessible name                  | Good                                                    |
| Why? and Close by purpose                 | Good starting point                                     |
| Modal role and `aria-modal`               | Appropriate semantic contract                           |
| Existing `#play`, `#zin`, `#zout`         | Acceptable existing control contracts                   |
| `.fr-time`, `.fr-speed`, `.fr-xcyc`       | Existing implementation coupling                        |
| `.fr-tools`, `.fr-bottom`, `.fr-tc`       | Existing implementation coupling                        |
| Next restricted to `#advice` descendants  | Too restrictive                                         |
| Event line selected from four old classes | Too restrictive and potentially selects the wrong role  |
| First `[data-danger]`                     | Not sufficient to establish destructive-action coverage |

Existing selectors are not inherently wrong. They are useful when the design expressly preserves those elements.

The important distinction is that Freebuff should not be required to retain an obsolete DOM structure merely to satisfy the harness.

I recommend semantic locators first, documented existing-selector fallbacks second. If the required role cannot be uniquely located, fail with a useful diagnostic rather than selecting an unrelated ancestor or sheet.

Accessible names and meaningful roles are legitimate user-facing requirements, not arbitrary implementation constraints.

# **5. Failing-first evidence assessment**

The two archived runs honestly show that the current main does not satisfy the new layout.

| Baseline run     | Pass | Fail | Inconclusive as reported |
| ---------------- | ---- | ---- | ------------------------ |
| Phone 430×932    | 1    | 7    | 2                        |
| Desktop 1400×850 | 0    | 2    | 8                        |

But a baseline failure proves only that a check rejects that particular baseline. It does not prove that every implementation satisfying the check also satisfies the specification.

The distinction is especially important for L-08, where the existing main passes despite not exercising the requested rail-open state.

The next harness revision should include compact planted-defect controls targeting the specific false-pass paths above.

## **Recommended correction scope**

The eleven findings can be grouped into four implementation tasks for Freebuff:

| Task                                        | Findings         |
| ------------------------------------------- | ---------------- |
| Acceptance status and reproducible baseline | PL-H01, H02, H07 |
| Chrome geometry and interaction states      | PL-H03, H08, H09 |
| Actual event/advice/continuation behavior   | PL-H04, H06, H11 |
| Carry-forward and accessibility             | PL-H05, H10      |

This should remain a tests-only round. No layout design change is requested.

# **6. Director relay**

**DIR-D157 — PHONE-LAYOUT-002 harness `eb70705`: RETURN FOR TEST-ONLY REVISION BEFORE IMPLEMENTATION.**

Useful failing-first foundation, but not yet an adequate frozen acceptance oracle. Eleven targeted findings:

- **PL-H01:** inc counter discarded; mandatory INCONCLUSIVE can produce green. Distinguish N/A from incomplete; preserve failure/incomplete disposition.
- **PL-H02 / L-01:** hit-test canvas area is not visual unobstructed area; pin fixture, camera, chrome state, exact baseline SHA and measurement metadata. Director explicitly adopts or dispositions added 2% threshold.
- **PL-H03 / L-02:** required inventory omits fold/view/Key; rail-open availability recorded but ignored, sheet accepted as rail, tile dismissal ignored. Require actual states and state-specific control availability.
- **PL-H04 / L-03:** direct textContent mutation bypasses the renderer and can remove Why?; stable null controls can pass. Drive actual event presentation, require all controls, single-line truncation and stable geometry.
- **PL-H05 / L-04:** subprocess runs one Chromium viewport, not full matrix. Map applicable PF/OW requirements to unchanged or explicitly superseded placement assertions. Preserve mandatory incomplete states.
- **PL-H06 / L-05:** prefix match is not full advice, distinct DOM reference is not a separate sheet, Why? subject and Close action untested. Exercise actual full text, Why? and Close.
- **PL-H07 / L-06:** three desktop band rectangles do not satisfy individual C-A3 comparison. Re-capture actual C-A3 baseline and preserve Recent-events exception.
- **PL-H08 / L-07:** paused/running confused with collapsed/expanded clock states; organism dismissal absent. Test tile and organism in both layout states, real reachability and active safe-area geometry. Native Safari retained.
- **PL-H09 / L-08:** sideways chip passes, missing rail passes, invisible containers exempt. Require below-Tools placement, genuine rail states and strict reclaimed-area hit testing.
- **PL-H10 / L-09:** touch opener instead of keyboard-first; sparse focus observations can miss escapes. Verify complete forward/backward cycle, wrapping, cancellation and relevant destructive paths.
- **PL-H11 / L-10:** final /load/i alone insufficient; verify visible persistent guidance and correct clearing. Fallback incorrectly TextEncoder-encodes already encoded save bytes; use bytes directly and verify readable setup.

Locators partially semantic, but substantial old DOM coupling remains. Prefer accessible purpose and documented fallbacks, without requiring arbitrary new class names.

Preserve failing-first logs. Re-capture baseline on accepted merged build after correcting the harness. Add targeted planted-defect controls before freezing the acceptance oracle.

No production changes requested. No repository writes or shared-host execution.

— GPT-6.2, Independent Auditor

## **7. Operational status**

DIR-D157's combined integration results are acknowledged. I independently confirmed that `051d63b` is the PHONE-FIT integration commit. The reported combined execution counts remain Director-supplied evidence rather than freshly executed checks by me.

| Assignment               | Status                      |
| ------------------------ | --------------------------- |
| RECOVERY-TESTFIX-002     | Approved; integrated        |
| PHONE-FIT                | Approved; integrated        |
| PHONE-LAYOUT-002 harness | Test-only revision required |
| WHY-SUBJECT r3           | Next audit                  |
| SETTLE A–C               | Following WHY-SUBJECT       |

**Audit limitations:** This was a host-free source and archived-log audit. I did not execute the harness or its proposed planted defects. The false-pass paths above follow from the actual predicates and control flow; they are not claims of observed production failures.