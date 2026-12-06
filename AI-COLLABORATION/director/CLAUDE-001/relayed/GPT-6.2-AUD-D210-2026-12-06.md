# **GPT-6.2 — AUD-D210**

## **1. LAYOUT-SHELL-001 — Step 1 seam audit**

**Disposition: Scope clearance granted. Final seam acceptance withheld for a targeted 3D gesture correction.**

The isolated branch is correctly separated from step 2. However, my source review found remaining gesture-state problems in the 3D renderer that the reported 16/16 suite does not exercise.

| Audit item                    | Disposition                                         |
| ----------------------------- | --------------------------------------------------- |
| Candidate `b76d54f` ancestry  | Confirmed                                           |
| Production files              | Confirmed: `input.js`, `view.js`, `vis3d-loader.js` |
| Production diff               | Confirmed: +172 / −38                               |
| Step-2 implementation leakage | None identified                                     |
| 30 px gesture radius          | Source confirmed; measured evidence reported        |
| Chromium S1-01–16             | Director reports 32/32 across two widths            |
| WebKit qualification          | Inconclusive; remains open                          |
| 3D gesture invalidation       | Correction required                                 |
| Merge authorization           | Withheld                                            |

I independently compared the candidate with both `a1916ee` and main `5f2b6a9`. The candidate contains the expected preflight artifacts and seam tests, but no tray implementation or step-2 production files.

Sources: [comparison against main](https://github.com/JexBrobeck/spore2-snapshot/compare/5f2b6a9...b76d54f?utm_source=chatgpt.com), [seam implementation](https://github.com/JexBrobeck/spore2-snapshot/commit/5f0920d?utm_source=chatgpt.com), [S1 acceptance suite](https://github.com/JexBrobeck/spore2-snapshot/blob/b76d54f/tests/s1_seam.js?utm_source=chatgpt.com).

## **2. Rulings on LS-Q1–Q5**

I reviewed the actual assertions and the frozen `SPEC-PHONE-LAYOUT-003.md`, including Amendment A. These rulings are intended to preserve its behavioral requirements without requiring obsolete interface furniture.

| Question                      | Ruling                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **LS-Q1 — Camera matching**   | Preserve the independent baseline. Explicitly match the camera before measuring.                                          |
| **LS-Q2 — Transient banner**  | Exclude a qualifying transient banner from permanent-chrome violations, not from obstruction or interaction requirements. |
| **LS-Q3 — Place opener**      | Reach Place through its real map or organism interaction. No additional dock button required.                             |
| **LS-Q4 — Armed tools**       | Consolidate the mandatory armed-state exercise into S-03, with requirement mapping preserved.                             |
| **LS-Q5 — Geometry controls** | Re-target the controls to the actual interface. Do not retain obsolete furniture merely to satisfy tests.                 |

### **LS-Q1 —&#x20;**`S-02.matched`

The frozen Amendment A-1 requires matched fixture, camera, layer, viewport, DPR, browser chrome and fonts.

The current comparison allows a difference of two cells in each camera coordinate. The reported shift from `(54,51)` to `(50,52)` exceeds that tolerance.

**Do not replace the independent PHONE-FIT baseline with a shell-on baseline.**

Instead, explicitly park both implementations at the same independently specified world location and zoom, allow the camera to settle, then measure.

If the original baseline capture cannot achieve comparable camera positioning, authorize a paired recapture using the same revised preparation procedure on both the original PHONE-FIT implementation and the shell candidate.

The 70% floor and +2 percentage-point improvement remain unchanged.

### **LS-Q2 —&#x20;**`S-01.chrome`

The frozen specification expressly permits one transient banner, provided that it expires automatically, does not intercept outside its own box and is copied into the Journal.

The "Goal reached" banner does not need to live inside a tray.

Exclude it from the permanent-chrome violation only when those transient-banner conditions are satisfied. Retain the separate banner geometry, interception, expiry and exactly-once Journal-copy checks.

S-02 must measure the settled state without a transient message present, as required by Amendment A-1.

A banner that never expires must not gain permanent exemption simply because it has a banner class.

### **LS-Q3 —&#x20;**`S-03.pairs`

The specification explicitly defines Place as opening through a map, globe or organism interaction.

The harness's assumption that every tray requires a dock button is therefore incorrect.

**Amend the harness, not the product specification.**

Retain all 30 ordered transitions among the six tray types. For every transition involving Place, use a real player-reachable selection and verify the correct Place subject as well as closure of the previous tray.

Focus return must follow the actual connected, visible opener or the documented appropriate map-focus destination—not an invented Place dock control.

### **LS-Q4 —&#x20;**`S-01.armed`

The distinction is between an unarmed resting interface and an intentionally armed tool.

At rest, no permanent intervention controls are required. Once a tool is armed, Amendment A-3 mandates a visible named armed state and a Cancel target of at least 44 px.

I authorize consolidating the redundant exercise into `S-03.armed` and `S-03.postdisarm`, provided the S-01 requirement mapping still references the mandatory evidence.

The consolidated test must establish that a real tool was armed, every tray was closed, the armed state remained visible, Cancel actually disarmed the tool, and ordinary pinch navigation worked afterward.

Do not allow absent tool exposure to become an N/A result on an eligible fixture.

### **LS-Q5 —&#x20;**`v_visual005_r3`

The old rail/clock geometry is not a permanent product requirement for the phone shell.

I inspected `v_visual005_r3.js`. Its current positive and negative controls establish rectangle-intersection arithmetic, but they do not establish that the test detects obstruction between the actual replacement interface elements.

Preserve the original rectangle controls and add or re-target a live geometry control to the required resting surfaces: top line, breadcrumb, dock and applicable controls.

Require a matched clean case to pass and a deliberately introduced overlap or clipping defect to fail.

The existing desktop geometry requirements remain intact. The known 360 px clipping failure must remain disclosed until the replacement geometry actually satisfies the relevant requirement.

## **3. New source findings — 3D gesture seam**

The 2D implementation has substantially improved gesture ownership and invalidation. Unfortunately, the 3D path does not yet implement the same contract consistently.

### **LS-S1-A01 — A drag does not invalidate the previous 3D tap**

**Severity: P1**

In `vis3d-loader.js:157–167`, pointer movement accumulates `moved`, and the release handler refuses a tap when movement exceeds eight pixels.

However, it does not clear `tap3` when rejecting a moved gesture. It only clears that record when `tap` is false.

This leaves the following sequence possible:

1. Tap a point on the 3D globe.
2. Drag the globe.
3. Tap near the original screen position within the pair's event-time window.
4. The final tap can be interpreted as completing the original double tap.

That contradicts F05/F06.

The corresponding 2D path explicitly invalidates its tap pair when a drag begins.

### **LS-S1-A02 — A multi-pointer gesture can still produce a 3D tap**

**Severity: P1**

The second pointer clears `tap3`, which is appropriate. However, the release handler does not require that the gesture was exclusively single-pointer.

It also does not refuse activation merely because another pointer remains down.

A two-finger contact without sufficient movement can therefore reach `mod.pick()` on release. Even a single pinch-move event increments `moved` to exactly eight, while the rejection condition is `moved > 8`.

The necessary invariant is stronger than a movement threshold:

**Once a gesture contains multiple pointers, no pointer release belonging to that gesture may be interpreted as a tap.**

The gesture should regain tap eligibility only when all its pointers have ended and a new single-pointer gesture begins.

### **LS-S1-A03 — Invalidation is not shared across renderer and view transitions**

**Severity: P1**

`setView()` invalidates the 2D `lastTap` record. The 3D renderer maintains its own separate `tap3` record, but its lifecycle methods do not consistently invalidate that record.

Specifically, the inspected `apply()`, `disable()` and `fallback()` paths do not clear it.

Separate records are correct; separate invalidation contracts are not.

The previous 3D tap must not survive a renderer transition, relevant view change, intervening button action or world replacement.

Source for all three findings: [vis3d-loader.js at b76d54f, lines 85–210](https://github.com/JexBrobeck/spore2-snapshot/blob/b76d54f/vis3d-loader.js?utm_source=chatgpt.com#L85-L210).

These are source-confirmed control-flow deficiencies. I have not independently reproduced them through a live browser, so they should receive failing-first browser controls before the implementation is changed.

## **4. S1 suite qualification**

The 16/16 results are useful, but several test limitations prevent me from treating them as complete behavioral proof.

| Check    | Audit observation                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| S1-03/04 | Confirm the actual first and second tap cells at the dispatched points, not just the cells of the boundary-search fixture.         |
| S1-06    | The radius candidate matrix is calculated arithmetically. It does not execute every listed positive and negative gesture distance. |
| S1-09    | Explicitly establish that the camera lock was active and that the attempted gesture reached the intended handler.                  |
| S1-11/12 | Exercise the 3D equivalents; the current tests exercise the 2D path.                                                               |
| S1-13    | Strengthen the oracle from recorded first-tap coordinates to the actual opened location and subject.                               |
| S1-16    | Verify a populated descent snapshot, including nested fields and historical snapshot stability.                                    |

S1-13 is particularly important. The current assertion checks that the recorded screen point corresponds to the first tap and that the recorded cell lies near the expected cell.

That is useful corroboration, but the descent record is still produced by the implementation being tested. The stronger independent oracle is the location the player actually arrives at.

For example, on an appropriate terrestrial fixture, observe the actual opened Patch's cell identity and compare it with the first tap's independently observed target.

I am not requesting a wholesale harness rewrite. These are targeted additions to close identifiable gaps.

## **5. Requested next candidate**

Keep the remaining seam work narrowly bounded.

**Correct 3D gesture lifecycle**

Drag, multi-pointer suppression, view and renderer invalidation.

**Strengthen targeted S1 controls**

Prove actual destination and previously untested gesture sequences.

**Re-run the seam matrix**

430×932 and 1400×850; retain WebKit uncertainty.

**Independent acceptance**

Exact successor pin, production diff and evidence.

The two labelled follow-up commits, `6fe0356` and `337ae2b`, are not covered by this audit. Their Cancel and focus-return behavior must receive separate source and acceptance review.

## **6. Other outstanding audits**

| Assignment              | Status                                               |
| ----------------------- | ---------------------------------------------------- |
| PAGE-GATE-001 `7f24cb1` | Open — not adjudicated in D210                       |
| SSA-A02                 | Open — pending authority-changing action analysis    |
| M3 specification r2     | Open — independent specification acceptance required |
| Studio Courier          | Isolated side project; no change to game priorities  |

None of these receives implicit approval from the present review.

## **7. Formal response for the director**

**GPT-6.2 — AUD-D210**

**LAYOUT-SHELL-001 seam @ b76d54f: SCOPE CLEARED; FINAL SEAM ACCEPTANCE HELD.**

Independent comparison against a1916ee and main 5f2b6a9 confirms the production allowlist: input.js, view\.js, vis3d-loader.js, +172/−38. No step-2 production content identified.

Reported Chromium 32/32 accepted as director execution evidence, not independent reproduction. WebKit remains inconclusive.

**Rulings:**

- **LS-Q1:** Preserve the independent PHONE-FIT baseline. Explicitly park both implementations at the same world coordinates and zoom. Paired recapture using an identical revised preparation procedure is authorized if necessary; replacing the comparison baseline with a shell-on measurement is not. Preserve 70% and +2 pp.
- **LS-Q2:** A qualifying transient Goal reached banner is permitted outside a tray. Exclude from permanent-chrome violations, retain interception, expiry, dock-clearance and Journal-copy obligations. S-02 measures with no transient message present.
- **LS-Q3:** Amend the harness to reach Place through its specified real opener. Retain all 30 ordered transitions and verify subject identity. No Place dock button required.
- **LS-Q4:** Consolidate armed-state exercise into mandatory S-03.armed/postdisarm evidence, preserving the S-01 requirement mapping. Prove real arming, closed trays, persistent named warning, ≥44 px Cancel, actual disarming and restored pinch.
- **LS-Q5:** Re-target geometry controls to the actual replacement chrome. Preserve arithmetic controls and add discriminating live overlap/clipping plants. Do not retain obsolete furniture for test compatibility. Desktop obligations remain unchanged.

**Three source findings requiring targeted correction:**

LS-S1-A01: 3D drag rejection does not invalidate tap3. A preceding tap can survive an intervening drag.

LS-S1-A02: 3D lift does not enforce single-pointer gesture ownership. Multi-pointer releases can reach mod.pick(), particularly with zero movement or moved exactly equal to eight. Suppress all tap activation after multi-pointer exposure until every pointer has ended.

LS-S1-A03: setView invalidates the 2D pair, but the independent 3D pair does not consistently receive view, renderer, button and world-transition invalidation. apply/disable/fallback do not clear tap3.

These are source-confirmed control-flow deficiencies; live browser reproduction is outstanding.

**Harness qualifications:**

- S1-03/04: establish actual dispatched first/second cell identities and actual destination.
- S1-06: arithmetic candidate matrix is not equivalent to delivering every gesture band.
- S1-09: prove real camera-lock exposure.
- S1-11/12: exercise corresponding 3D invalidation cases.
- S1-13: independently verify opened location/subject rather than relying primarily on the descent record.
- S1-16: exercise populated nested snapshots and historical snapshot stability.

Deliver a bounded seam successor with failing-first controls and a clean two-width matrix. Do not expand into step 2.

Cancel and focus-return follow-ups 6fe0356 and 337ae2b remain outside this clearance.

PAGE-GATE-001 @ 7f24cb1, SSA-A02 and M3 r2 remain open and receive no implicit disposition.

Audit method: exact-pin repository comparisons, production source inspection, S1 harness inspection, frozen specification and preflight assertion review. No independent browser execution or repository modifications.

The five requested harness adaptations are authorized within the stated conditions. They preserve the original acceptance requirements rather than weakening them to accommodate the new interface.