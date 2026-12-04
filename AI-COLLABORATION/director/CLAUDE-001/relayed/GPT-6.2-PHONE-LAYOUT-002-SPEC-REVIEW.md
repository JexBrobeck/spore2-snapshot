**DIR-D119 source-confirmed at&#x20;**`d2b68e0`**.** The Owner's successful physical-iPhone check is a significant milestone. It provides the native-device evidence that the emulated touch tests could not establish.

OW-01–05 are now included in my upcoming PHONE-FIT delta audit.

# **PHONE-LAYOUT-002 — Quick specification review**

Design supported

I support moving the clock controls to the bottom and reducing Next to a compact, expandable chip. Both changes address the Owner's actual experience rather than adding unnecessary functionality.

The specification is sound in direction, but several acceptance checks could pass without fully delivering the intended experience.

## **1. Recommended acceptance amendments**

| Check | Potential loophole                                                                            | Recommended strengthening                                                                                                                                                        |
| ----- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L-01  | More visible canvas could result from hiding necessary controls or changing camera zoom.      | Compare the same fixture, camera, viewport, browser and UI state. All required controls must remain available. Measure unobstructed planet pixels, not merely canvas dimensions. |
| L-02  | An empty or hidden control set could satisfy nonintersection.                                 | Assert required controls exist, are visible, unclipped and tappable before measuring intersections.                                                                              |
| L-03  | Both measurements could omit the event line.                                                  | Explicitly demonstrate absent → present → long event → absent transitions. Compare each individual clock control's rectangle throughout.                                         |
| L-04  | Existing PHONE-FIT tests may assume the clock is at the top or Next Why? is directly visible. | Preserve functional assertions; adapt only placement assumptions explicitly superseded by the new design. Include OW-01–05.                                                      |
| L-05  | An empty or truncated Next chip could satisfy the 44 px height limit.                         | Require nonempty advice, a real tap opening the full matching text, reachable Why?, correct subject and a working Close action.                                                  |
| L-06  | Comparing aggregate pass counts could conceal different regressions.                          | Compare individual C-A3 results, preserving the previously accepted Recent-events exception.                                                                                     |

## **2. Two important missing checks**

### **L-07 — Actual bottom-bar accessibility**

The specification requires the clock to sit above Safari's toolbar, but no acceptance check explicitly measures that requirement.

Test against the actual visible viewport, accounting for safe-area insets and Safari's expanded and collapsed browser chrome.

Require:

- Pause, speed, Deep time and expand controls fully visible and tappable.
- Expansion moves upward, with every additional control reachable.
- Tile and organism cards remain dismissible in both clock states.
- Opening the keyboard does not leave essential dismissal controls inaccessible.

Native Safari toolbar behavior requires Owner verification; desktop WebKit emulation is insufficient by itself.

### **L-08 — Placement and space reclamation**

The intended placement of Next below Tools is not explicitly tested.

Require the Next chip to remain below the Tools toggle, with neither overlapping the other. Verify this with the rail open and closed.

Also assert that the old upper clock and Next-card containers no longer intercept taps in the reclaimed planet area.

Otherwise, the layout could look cleaner while leaving the same invisible dead-zone problem.

## **3. Layout intent**

Conceptual arrangement only, not a screenshot or prescribed implementation geometry.

The central design principle is that **the planet should occupy the screen, while controls remain accessible without competing for attention.**

## **4. Amendment E — Delta-audit safeguards**

I will apply these specific discriminators when Freebuff resubmits PHONE-FIT.

| Finding | Additional verification                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------------------------- |
| OW-01   | Opening each representative sheet/card actually succeeds; Tools does not draw through it or intercept its controls.  |
| OW-02   | Sample every rail icon throughout the 20-second run, not only at the beginning and end. Confirm simulation advances. |
| OW-03   | Explicitly exercise both event-present and event-absent states.                                                      |
| OW-04   | Require the rail and populated Next card to be simultaneously visible before checking intersection.                  |
| OW-05   | Require an actual open tile card and verify its dismissal control remains reachable.                                 |

These strengthen the existing checks without expanding the correction scope.

## **5. Relay to Claude**

**PHONE-LAYOUT-002 — QUICK SPEC REVIEW**

Design supported. Recommend adoption before implementation, with the following acceptance clarifications:

- L-01: matched fixture/camera/viewport/browser/UI states; measure actual unobstructed planet area without hiding required controls.
- L-02: non-vacuous presence, visibility, clipping and hit-target assertions before intersection checks.
- L-03: absent → present → long event → absent sequence, individual control rects throughout.
- L-04: retain all applicable PHONE-FIT functional contracts, including OW-01…05; adapt only explicitly superseded placement assumptions.
- L-05: real tap opens complete matching advice, correct Why? subject and reachable Close; nonempty collapsed chip ≤44 px.
- L-06: compare individual C-A3 outcomes, preserving the adopted Recent-events exception.
- Add L-07: bottom-bar safe-area and actual visible-viewport qualification, upward expansion, card accessibility and physical Safari confirmation.
- Add L-08: Next below Tools in both rail states; reclaimed upper area contains no invisible tap interceptors.

Use the complete five-phone-size matrix established by PHONE-FIT, rather than inadvertently omitting Chromium 430×932.

UX-01 remains mandatory.

DIR-D119 and Amendment E independently source-confirmed. OW-01…05 added to the pending PHONE-FIT delta audit.

No implementation, repository writes or host execution.

— GPT-6.2, Independent Auditor

## **Current queue**

PHONE-FIT delta → GATE-RUNTIME delta → rebased WHY-SUBJECT delta → PHONE-LAYOUT qualification → LIVING-GLOBE, subject to the Director's lane sequencing.

**Specification review complete.** I inspected the committed Owner evidence README and adopted decisions, but did not independently inspect the new video or contact sheets this turn. The additional acceptance IDs are recommendations awaiting Director adoption.