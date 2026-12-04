# **1. UX-02 — First-time player tester kit**

The frozen TRAJECTORY-001 protocol is source-confirmed. The following is designed as a single printable sheet that you can use with a friend or family member, without requiring screen-recording software, analytics or development tools.

# UX-02 — First-time player session

**Spore 2 | 20 minutes | One sheet per tester**

Tester code: \_\_\_\_\_\_ Date: \_\_\_\_\_\_ Build/SHA: \_\_\_\_\_\_\
Device/browser: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ World/seed: \_\_\_\_\_\_\_\_\_\_

**SETUP**

- Choose someone who has never seen or played the game.
- Use the accepted, deployed build for the milestone. Record its version before starting.
- Start at the normal welcome screen with a fresh world and no inherited progress. Protect the Owner's existing saves; use a separate browser profile or device.
- Have a clock and this sheet ready. Do not demonstrate the game beforehand.

**SAY EXACTLY**

“I'm testing a game, not testing you. You have twenty minutes to play with it however you like. You can tell me what you're thinking, but you don't have to. You can stop whenever you want. I'm interested in what you actually experience, so I won't explain how to play.”

If asked how something works, say: “What would you try?”

**DO NOT SAY**

“Try Why?”, “Look at that creature”, “Speed up time”, “You can evolve things”, “You're supposed to save”, or anything revealing a goal, control, discovery or intended outcome. Do not praise particular choices or take over the controls.

**OBSERVATION — record what happens, not what you hoped would happen**

| Behaviour                              | Yes / No / ? | Time / brief evidence |
| -------------------------------------- | ------------ | --------------------- |
| Opened Why? unprompted                 | <br>         | <br>                  |
| Made a deliberate intervention         | <br>         | <br>                  |
| Investigated another event voluntarily | <br>         | <br>                  |
| Named something that changed           | <br>         | <br>                  |
| Chose to continue after 20 min         | <br>         | <br>                  |
| Next-day recall                        | <br>         | <br>                  |
| Returned voluntarily by next day       | <br>         | <br>                  |

Confusion, defects or requests for help: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

Memorable spontaneous comment: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

**AT 20 MINUTES**

“That's the twenty minutes. You're welcome to stop or keep playing.”

Let the tester decide. Record their choice before asking:

“What, if anything, did you enjoy?”\
“What was confusing or frustrating?”\
“Was there anything you wanted to see happen next?”

**NEXT DAY — ask before showing the game again**

“What do you remember about the game?”\
“Did you go back to it since we played yesterday?”\
“What made you want to return, or not return?”

Record answers in their own words. Do not invite a return before measuring voluntary return.

**RESULT:** Enjoyment: \_\_\_\_\_\_\_\_\_\_ Core-loop completion: \_\_\_\_\_\_\_\_\_\_\
Continued or returned voluntarily: Yes / No / Unknown

One tester at M1; five unique testers by M3. Three of five continuing or returning voluntarily is an encouraging preliminary signal, not proof. Count each tester once. Record unknowns, assistance and interruptions; never turn them into successes.

**A practical note for you as the observer:** silence is valuable here. If someone spends several minutes doing something you never expected, that is useful evidence about what the game naturally invites them to do.

The tester may stop early. Technical failures and requests for assistance should be recorded rather than concealed. The 20-minute session is an observation period, not a challenge they must complete.

# **2. LIVING-GLOBE-001 — Rebuild plan**

**Authority:** DIR-D94, D96, D129, D134, D136\
**Integration type:** One connected candidate, six qualification packages\
**Status:** Source reconciliation and planning only

## **2.1 Exact source identity**

| Source                     | Pin       | Role                                   |
| -------------------------- | --------- | -------------------------------------- |
| Common historical ancestor | `be6c610` | Three-way comparison baseline          |
| M5 visual stack            | `13f407c` | Visual implementation donor            |
| Canonical main             | `3e7be7b` | Current authoritative integration base |
| PHONE-FIT                  | `4755c61` | Provisional mobile-interface contract  |

The repository comparison establishes that the globe stack is 25 commits ahead and 39 behind current `main` relative to its common ancestor.

The previous clean merge into FRONTDOOR is useful historical evidence, but **does not establish that the new integration is clean**.

PHONE-FIT adds another semantic overlap in `input.js`, while `tests/run.js` now requires substantially more careful reconciliation because of GATE-RUNTIME and SIM-FIX.

### **Rebuild principle**

**Accepted main at M3 entry**

Preserves all completed M1 and M2 work

**Integrate the complete pinned M2–M5 visual stack**

`13f407c` · retain companion dependencies

**Reconcile interface, navigation and test registry**

Accepted main owns behavior; M5 supplies rendering

**LG-Q1 → Q6**

One qualification pin · one merge decision

Do not cut the production candidate from `3e7be7b` today and leave it accumulating integration debt until M3 begins.

Use these comparisons as preparation. At implementation time, freeze the actual accepted `main`, including the completed PHONE-LAYOUT, SAVE-SAFETY, WATCH-PURITY, WHY-SUBJECT and applicable M2 changes.

`4755c61` is a comparison input, not an instruction to overwrite the eventual accepted PHONE-FIT implementation.

# **3. The four known overlap files**

## **3.1&#x20;**`vis3d-loader.js`

**Ownership:** Canonical FRONTDOOR interaction contract; M5 rendering and lifecycle implementation.

The original overlap remains significant.

| Preserve from accepted main     | Incorporate from M5                              |
| ------------------------------- | ------------------------------------------------ |
| Explicit Map 3D behavior        | Presentation-time sun direction                  |
| FRONTDOOR Switch/Stay prompt    | Correct BIOMES binding                           |
| Functional flat-map fallback    | Renderer lifecycle and diagnostic reasons        |
| Existing 3D activation controls | Organism observation synchronization             |
| Existing navigation authority   | Timestamp-based gestures and camera interruption |

FRONTDOOR's capture-phase handler in `frontdoor.js:171–181` owns the Map-to-Globe confirmation.

The loader's own button handler must not bypass that confirmation, initiate duplicate activation or turn Stay into Switch.

### **Reconciliation requirements**

The merged loader must have one authoritative activation path. It must preserve the actual flat canvas, cancel obsolete asynchronous work and provide visible fallback explanations.

The M5 observation chip adds another issue: `observeSync()` runs on rendering frames and can invoke DOM updates while a finger is held on a control.

Its updates must respect the accepted PHONE-FIT touch-protection contract.

**LG checks fed:** LG-07–10, LG-14, LG-18–20, LG-24–25, LG-29–30, LG-35–41, LG-53–54.

## **3.2&#x20;**`index.html`

**Ownership:** Accepted main's DOM and startup contract, with M5 dependencies added deliberately.

M5 adds:

```
<script src="presentation.js"></script>
<script src="vis3d-nav.js"></script>
<script src="vis3d-cache.js"></script>
```

It also makes `#map3d` keyboard-focusable.

Retain the accepted FRONTDOOR welcome screen, stylesheet, dangerous-action controls, Atlas structure and all subsequent interface changes.

The intended dependency arrangement is:

Simulation and supporting classic scripts

clock.js → presentation.js

Accepted frame, frontdoor, panels, saves and story scripts

vis3d-nav.js · vis3d-cache.js · vis3d-surface-core.js · loader

DOMContentLoaded → ordered BOOT game scripts

The BOOT-001 ordering guarantee matters because `input.js` initializes its entry gate using `window.Nav3D`.

If the dependency arrives too late, the fallback gate can silently remove the cancellation behavior the M5 tests are intended to establish.

Qualify both ordinary startup and `?frame=0`. The latter must not depend on functions created only by the Atlas frame.

The pinned M5 HTML also contains duplicated closing document tags. Do not reintroduce those when transferring the script additions.

**LG checks fed:** LG-05–08, LG-09–10, LG-14, LG-37–39, LG-49, LG-53.

## **3.3&#x20;**`frame.js`

**Ownership:** Accepted PHONE-FIT/PHONE-LAYOUT layout and mutation scheduling; M5 adds only its required presentation affordances.

This is now the most delicate interface overlap.

M5 adds:

- Activity identification.
- Measured breadcrumb positioning.
- Organism observation chip.
- Keyboard focus and Escape behavior.
- Activity-dependent control presentation.

The newer canonical line adds Atlas status, save-state reporting, display-only banner formatting and additional control protections.

PHONE-FIT further adds the collapsed/expanded clock, guarded banner lifecycle, guarded timers and deferred nested button actions.

### **Do not merge both layout systems independently**

M5's `placeCrumbs()` calculates the breadcrumb position from top controls, visible banners and advice.

PHONE-FIT instead derives the vertical bands through its newer layout relationships.

Both are attempting to solve the same geometric problem. Installing both independently could produce competing measurements or circular layout dependencies.

Use the accepted main's layout authority. Incorporate any necessary M5 information into that authority instead of introducing a second independent observer system.

### **Preserve these behaviors**

| Contract         | Required reconciliation                                                  |
| ---------------- | ------------------------------------------------------------------------ |
| Banner text      | Format display copy only; preserve raw Why? subject identity             |
| Clock            | Retain actual Pause, speed and geological pace state                     |
| Touch            | Guard periodic rewrites, observer-triggered movement and delayed removal |
| Advice           | Keep the accepted Next/Why? behavior in applicable views                 |
| Observation chip | Follow organism identity; clear correctly on exit or disappearance       |
| Focus            | Keep keyboard navigation and restore focus appropriately                 |
| Status           | Correct planet, view, save activity and clock state                      |
| Deferred framing | Never override newer navigation decisions                                |

The M5 observation state must not disable or make inaccessible the accepted Pause and essential dismissal controls.

**LG checks fed:** LG-11–14, LG-30, LG-35–36, LG-41–43, LG-50–54, LG-56.

## **3.4&#x20;**`frame.css`

**Ownership:** Accepted main's responsive layout; M5 contributes visual styles and necessary observation/system affordances.

Do not replace this file with the old M5 stylesheet.

The historical M5 CSS contains fixed top-band offsets, its own breadcrumb placement variable, advice visibility rules and activity-dependent layouts.

The PHONE-FIT branch has substantially newer rules for:

| Surface        | Contract to retain                                       |
| -------------- | -------------------------------------------------------- |
| Clock          | Collapsed/expanded accessibility and event-line behavior |
| Tools          | Stationary, reachable and internally scrollable rail     |
| Next           | No overlap with Tools or event banners                   |
| Organism cards | Reachable Close, Evolve and Mark actions                 |
| Sheets         | Tools do not render through or intercept open sheets     |
| Bottom cards   | No clipping or overlap with required controls            |
| Breadcrumbs    | Accessible navigation without unexpected movement        |
| Map            | No invisible full-region hit interceptors                |

By M3, PHONE-LAYOUT-002's bottom-clock geometry and compact Next chip should supersede their older positions.

M5's `data-activity` selectors and observation styles need an explicit compatibility pass against those newer rules.

Use actual painted rectangles and hit targets. Merely showing that five view-button elements exist is insufficient.

**LG checks fed:** LG-09, LG-12–13, LG-33, LG-35–36, LG-41–43, LG-53–56.

# **4. Additional overlap:&#x20;**`input.js`

M5 introduces an `enterPlanet()` gate and changes the solar-system card's Go action to use it.

PHONE-FIT exports the existing touch guard:

```
window.__fingerBusy = fingerBusy;
```

These changes are textually small but establish separate authority contracts.

| Contract                                              | Source authority               |
| ----------------------------------------------------- | ------------------------------ |
| World entry token and duplicate suppression           | M5                             |
| Selection versus actual planet generation             | M5                             |
| Event-timestamp double tap                            | M5                             |
| Existing destructive-action confirmation              | Accepted main                  |
| Touch-held and post-release protection                | Accepted PHONE-FIT             |
| Explicit direct click and duplicate-click suppression | Accepted main/PHONE-FIT        |
| Save-related mutation isolation                       | Eventual accepted SAVE-SAFETY  |
| Observation versus authoritative changes              | Eventual accepted WATCH-PURITY |

### **Entry cancellation requires broader coverage**

The pinned M5 entry gate is indexed by body number. Its cancellation controls include switching the selected body and certain claim actions.

However, a newly generated or restored solar system may contain the same body index as the previous system.

Therefore, the rebuild must bind entry requests to **system identity as well as body identity**. A stale request for body 2 from the old system must never land on body 2 of a replacement system.

Invalidate pending navigation when the player deliberately leaves, loads a save, starts another system or chooses a superseding destination.

Any necessary adjustment outside the existing visual scope must be declared in LG-Q1, rather than silently modifying protected save or simulation behavior.

**LG checks fed:** LG-14, LG-18–19, LG-24, LG-35–41, LG-50–53.

# **5. A newly identified defect in the pinned donor**

LG-RB-01 · P2 source defect

I found a concrete error in `13f407c` that should not be carried unchanged into the rebuild.

Inside `vis3d-loader.js`, the gesture handler `lift()` defines:

```
const at = e && typeof e.timeStamp === 'number'
  ? e.timeStamp
  : performance.now();
```

The first-cell-tap branch later assigns:

```
lastTap = now;
lastCell = hit.cell;
```

There is no local `now` declaration in that path.

The intended timestamp is `at`.

This is particularly relevant because QA-007 specifically corrected the use of handler-completion time instead of event time.

**Proposed rebuild correction:** Store the actual event timestamp consistently for both body and cell gestures.

Add a real browser first-tap and double-tap control; the first tap must select the intended tile without an exception, and the second must descend to that originally selected tile.

The pure navigation-helper tests alone cannot establish that the production caller supplies the correct timestamp.

This is a source-confirmed defect in the donor, not a fresh browser reproduction. It should be closed under LG-36, LG-37 and LG-52 before integration approval.

# **6. Complete production-file reconciliation manifest**

The following accounts for every production file in the pinned visual-stack delta relative to `be6c610`.

| File                    | Rebuild disposition                                            | Principal package |
| ----------------------- | -------------------------------------------------------------- | ----------------- |
| `index.html`            | Semantic reconciliation                                        | Q1, Q2            |
| `frame.js`              | Preserve accepted chrome; adapt M5 affordances                 | Q2, Q5            |
| `frame.css`             | Preserve accepted geometry; adapt visual styles                | Q2, Q5            |
| `input.js`              | Integrate entry gate without losing touch/authority contracts  | Q5                |
| `render.js`             | Incorporate presentation orbit and non-generating planet cards | Q4, Q5            |
| `presentation.js`       | Add independent presentation-time module                       | Q4                |
| `vis3d-loader.js`       | Reconcile activation, lifecycle, gestures and fallback         | Q2–Q5             |
| `vis3d-cache.js`        | Add bounded visual resource caches                             | Q3                |
| `vis3d-geo.js`          | Add geographic field construction                              | Q3                |
| `vis3d-geo-worker.js`   | Add worker counterpart and lifecycle contract                  | Q3                |
| `vis3d-nav.js`          | Add tested navigation primitives                               | Q5                |
| `vis3d.js`              | Integrate M5 renderer as a connected implementation            | Q3–Q5             |
| `vis3d-models.js`       | Incorporate M-series planetary/organism models                 | Q4, Q5            |
| `vis3d-frame-record.js` | Retain recorded-state presentation seam                        | Q4, Q5            |
| `vis3d-surface-core.js` | Retain M3–M5 surface descriptors and placement                 | Q5                |
| `vis3d-surface.js`      | Retain connected surface renderer and resource handling        | Q5                |

That is **16 production files**.

The complete donor delta also contains test changes and historical documentation/evidence. Those are accounted for separately below.

### `render.js`**&#x20;deserves particular attention**

At canonical `3e7be7b`, `sysCard()` still calls `ensurePlanet(b)` while constructing the selected planet's card.

The M5 version deliberately removes that behavior. A card should not generate a cold world merely to display information.

Retain this M5 correction and qualify it against the newer FRONTDOOR information surfaces.

This is LG-38, not permission to alter the planetary generation algorithm.

### **Protected canonical files**

The donor must not replace newer versions of:

- `sim.js`
- `saves.js`
- `clock.js`
- `loop.js`
- `powers.js`
- `closeup.js`
- `cells.js`
- `closeview.js`
- `story.js`
- `frontdoor.js`
- `frontdoor.css`
- `ui.js`
- `view.js`
- `units.js`
- `goals.js`
- `mapui.js`

These remain under accepted-main ownership unless the Director explicitly approves a narrowly identified integration seam.

The new renderer must adapt to the accepted simulation and observation contracts, not restore the older contracts against which it was originally developed.

# **7. Test registry reconciliation**

## **7.1&#x20;**`tests/run.js`**&#x20;must be based on accepted main**

Never take the older M5 runner wholesale.

The old runner predates GATE-RUNTIME's corrected incomplete/failure semantics, matched mutation controls and qualification checks.

It also predates SIM-FIX-001A's research-progress suite.

### **Required registry union**

| Suite group                                    | Tier                                            |
| ---------------------------------------------- | ----------------------------------------------- |
| Existing accepted model inventory              | Preserve every existing tier                    |
| `t_gate_runtime`                               | Full                                            |
| `t_gate_runtime_controls`                      | Full                                            |
| `t_teach_progress`                             | Quick and full                                  |
| Eleven M-series model suites                   | Quick and full                                  |
| `t_rendered_frame`                             | Existing quick/full registration, enhanced test |
| `v_locked_orbit`                               | Full browser                                    |
| Existing stress suites                         | Unchanged                                       |
| Subsequently accepted save/purity/other suites | Retain their adopted registrations              |

At the current `3e7be7b` registry, the planned union would produce 50 quick and 54 full model suites, before any further accepted M1/M2 registrations.

These are planned inventory counts, not executed results.

## **7.2 All eleven new model suites**

| Suite                   | Primary responsibility                        |
| ----------------------- | --------------------------------------------- |
| `t_presentation`        | Presentation clock, activity, rotation        |
| `t_orbit_cycle`         | Shared orbital phase and orientation          |
| `t_identity_roundtrip`  | Identity across transitions and restoration   |
| `t_lifecycle_populated` | Populated surface lifecycle and residency     |
| `t_m3_visuals`          | Biological representation                     |
| `t_m3r2_biology`        | Descriptor fidelity and organism identities   |
| `t_m4_immersion`        | Atmospheric and planetary presentation        |
| `t_m5_geography`        | Geography and worker-field agreement          |
| `t_m5_exploration`      | Globe exploration and transitions             |
| `t_m5r2`                | Visual refinements and associated regressions |
| `t_m5r3`                | Cache, navigation and resource contracts      |

Add these without removing accepted tests or changing historical expected values.

## **7.3 Modified existing renderer tests**

`tests/rendered-frame.js` and `tests/t_rendered_frame.js` must be incorporated together.

Their purpose is to maintain the relationship between authoritative source records and what is actually submitted for rendering.

Preserve the existing assertions, merge the M5 additions and inspect whether the accepted WATCH-PURITY or later representation contracts require narrowly justified fixture adaptation.

A failed assertion must be explained before editing it.

## **7.4 Browser suite:&#x20;**`v_locked_orbit`

The donor contains a real rendered-orbit qualification covering:

- A locked-world fixture.
- A complete orbital cycle.
- Fresh presented frames at each sample.
- Constant substellar longitude.
- Actual mesh rotation rather than a frozen image.
- Consistent displayed illumination.
- An unlocked positive control.
- Restoration of the original authoritative state.

Register it in the full browser tier.

Run both target viewport profiles where the browser gate requires them. Adding a desktop variant would be an explicit qualification extension, not a silently inherited donor registration.

## **7.5 Preserve GATE-RUNTIME and GATE-RECORD**

The eventual runner must retain:

| Contract         | Required behavior                                            |
| ---------------- | ------------------------------------------------------------ |
| Runtime identity | Qualified runtime required for reference assertions          |
| Empty selections | INCOMPLETE, exit 2                                           |
| Mixed failures   | Genuine assertion failure cannot be hidden by incompleteness |
| Mutation credit  | Matched passing control and relevant failed assertion        |
| Provenance       | Exact commit and dirty-tree identity                         |
| Artifact history | No silent overwrite                                          |
| Comparison       | Full variant identity and bidirectional coverage             |

GATE-RECORD's final contract depends on its pending correction round.

Do not resurrect the older runner by resolving a registry conflict in favor of the visual branch.

**Registry qualification:** LG-06, LG-07, LG-46–49.

# **8. Input and clock contracts that must survive**

## **8.1 Input discriminators**

The integration needs production-path gesture evidence, not just calls to `Nav3D.isDoubleTap()`.

| Interaction              | Required result                                    |
| ------------------------ | -------------------------------------------------- |
| Mouse drag               | Orbit without tile selection                       |
| Touch swipe              | Orbit without selection or unexpected card opening |
| Drag returning to origin | Remains a drag, not a tap                          |
| Deliberate tap           | Selects exactly the intended target                |
| Cold body double tap     | Uses event timestamps; one world build             |
| Globe double tap         | Descends to the first selected tile                |
| Pinch                    | Zoom only; no extra selection on release           |
| Pointer cancellation     | No unintended activation                           |
| New touch during travel  | Cancels obsolete camera movement                   |
| System replacement       | Invalidates old entry and worker tokens            |

Preserve the 400 ms M5 double-tap contract and the accepted PHONE-FIT pan/tap discriminator. Do not widen the gesture window merely to compensate for slow rendering.

Any new observation-chip control must respect the existing 350 ms post-release touch protection and exactly-once button-action behavior.

## **8.2 Separate the clocks**

**Authoritative clock**

Clock · loop · planet · system

Changes planetary state

Advances annual work

Advances autonomous Roamers

Persists through saves

**Presentation clock**

Presentation · renderer

Rotates the globe

Displays orbital motion

Animates camera travel

Does not change world state

Presentation time may advance while the authoritative world is paused. Neither renderer nor camera movement may spend a planetary simulation step.

M5's presentation module discloses an accelerated displayed orbit of one year per minute, with a 24-hour planet turning approximately once in 90 seconds.

The displayed position, orientation and sun direction must derive from the same presentation phase.

The authoritative clock continues to follow the accepted fixed-step scheduler, including pending annual work, pause behavior, save holds, autonomous authority and the eventual EXEC-PARITY decisions.

### **Qualification boundaries**

- Presentation advancement cannot change authoritative RNG.
- No catch-up simulation caused by returning from a hidden tab.
- Paused viewing cannot initialize new planetary research or language.
- Camera descent cannot implicitly release cells or apply pending interventions.
- Automatic geological pace changes remain an authoritative scheduler decision.
- Visual activity labels cannot misrepresent the actual paused/running state.

These feed LG-26–30, LG-50–52 and the adopted WATCH-PURITY/EXEC-PARITY regressions.

# **9. Qualification execution plan**

The six existing LG-Q packages and all 57 acceptance IDs remain binding. The rebuild does not create a replacement acceptance system.

Q1

**LG-01–06 — Source containment**

Exact final base, whole-stack ancestry, manifest, protected bytes, complete registry. Close before allocating Codex execution time.

Q2

**LG-07–14 — Interface protection**

Startup, frame-free mode, Switch/Stay, fallback, banners, Atlas, phone hit targets and deferred navigation.

Q3

**LG-15–25 — Geography and resources**

Worker equivalence, same-seed replacement, stale replies, three-entry cache bounds, warm allocations, disposal and twenty rapid switches.

Q4

**LG-26–34 — Presentation**

Complete rendered orbit, locked/unlocked controls, physical waterline, atmosphere, budget ceilings and CL-017 manual assessment.

Q5

**LG-35–45 — Navigation and life**

Actual gestures, cold entry, cancellation, identity, finite transforms, contact and fifty populated descents.

Q6

**LG-46–57 — Combined qualification**

Exact-pin regressions, qualified references, saves, real Play, native hardware, playtesting and rollback.

### **Adopted amendments that supersede older wording**

LG-48 must now use the resolved BASELINE-001 policy, rather than requiring the old environment mismatch to remain a test failure.

The qualified reference runtime must pass with unchanged expectations. Unqualified runtime results remain appropriately labelled.

Similarly, the old LG-55 performance language is now strengthened by frozen TRAJECTORY-001.

| M3 Owner iPhone measurement   | Adopted ceiling                   |
| ----------------------------- | --------------------------------- |
| Frame time p95                | 50 ms                             |
| Frame time p99                | 100 ms                            |
| First interactive globe, cold | 8 seconds                         |
| First interactive globe, warm | 3 seconds                         |
| Repeated descents             | No memory growth over ten minutes |

These apply on the deployed Pages origin under the adopted conditions.

The previous PERF-003 measurements remain useful investigative evidence, but cannot substitute for this final integrated qualification.

Use the five-phone-size layout matrix for the retained PHONE-FIT contract, and the physical iPhone for the adopted hardware and native-touch evidence.

### **Run-once rule**

Organize execution by shared fixture and environment rather than launching a separate expensive run for every LG identifier.

One exact-pin browser session can provide navigation, layout, resource and clock evidence simultaneously, provided each assertion is actually exercised and independently reported.

# **10. Historical evidence and rollback**

The donor includes numerous screenshots, reports and earlier visual qualification records.

Preserve them as historical evidence of the original stack, not as evidence that the future rebuild passes.

In particular:

- Do not import M6 proposals as active implementation instructions.
- Do not treat PERF-004 or other historical performance documents as proof of M3 compliance.
- Reconcile `AI-COLLABORATION/reference/INDEX.md` without overwriting newer canonical entries.
- Preserve the Director's single live SESSION-STATE authority.
- Use the existing preflight and integration-packet formats; no additional standing document hierarchy.

When the future candidate is approved, the merge record must identify the accepted base, donor, qualifying candidate and merge commit.

The rollback must remove the visual integration without reverting accepted M1/M2 simulation, persistence or gate improvements.

Save compatibility is a required tested outcome, not merely a prediction based on the absence of an intentional schema change.

# **11. Baseline divergence — DIR-D136 review**

I source-confirmed the Director's updated README and inspected `wages_trace.js`.

The new Linux result supports the existing numerical localization:

| State           | Linux town 9 wages bits |
| --------------- | ----------------------- |
| Through step 11 | `4020a5dfee48af3f`      |
| Step 12         | `4038f8cfe56d06e0`      |

The important distinction is that the script wraps **exported** `Works.pay`.

Internal calls in `works.js` resolve the lexical function directly and bypass that wrapper.

Consequently, zero recorded exported calls is consistent with the observed wages change.

Under the existing switch manifest, this narrows the likely source to internal military, relief or construction payments, rather than externally invoked wonder payments.

### **Remaining diagnostic limitation**

The new lossless walker is materially better than canonical JSON. It retains undefined values, signed zero, typed-array names and object alias references.

However, I would not yet describe it as fully equivalent to the production hash:

| Representation  | Remaining distinction                                                  |
| --------------- | ---------------------------------------------------------------------- |
| Map and Set     | No dedicated entry-preserving branch in the diagnostic walker          |
| Object classes  | Constructor identity is not explicitly recorded                        |
| Typed arrays    | Converted values are recorded rather than original raw bytes           |
| Alias traversal | Follows insertion order, whereas the production hash sorts object keys |

These are caveats, not reasons to discard the experiment.

The actual town records may contain none of the problematic types. Establish that from the resulting dump.

The next Windows run should compare the structural values separately from the explicit key-order arrays. Otherwise, an irrelevant property-order difference could again obscure the real step-11 discriminator.

### **Recommended disposition**

Codex should first execute the exact existing script on Windows, as the Director ordered.

If the step-11 cause becomes clear, record it. If the step-12 wages attribution remains unresolved, the next narrow experiment must instrument the lexical `pay()` implementation itself and the actual cost-producing call site.

`Math.pow(households(st), 0.75)` remains a leading suspect, not a proven cause.

I located the committed Linux summary and trace source, but did not locate the raw JSON output under the filename I attempted. The reported Linux bits are therefore corroborated from the committed summary rather than independently rederived from that output file.

BASELINE-001 remains operationally closed. No production rounding or hash exclusion is proposed.

# **12. Relay to the Director**

**DIR-D136 — HOST-FREE DELIVERABLES**

**UX-02:** One-page Owner tester kit delivered. Exact neutral opening script, prohibited coaching examples, seven observation fields, voluntary continuation, enjoyment separated from task completion, and next-day recall/return questions. One tester at M1; five by M3; 3/5 preliminary signal, not proof.

**LIVING-GLOBE:** Source reconciliation complete for all 16 production files changed by `13f407c`, against `3e7be7b` plus provisional PHONE-FIT `4755c61`. Four original overlaps retained as LG-Q2; input.js and tests/run.js require deliberate additional reconciliation.

Accepted main owns chrome, save/clock authority and simulation. M5 supplies the connected visual implementation. Preserve FRONTDOOR Switch/Stay, BOOT ordering, measured mobile layout, touch guards, raw Why? subjects, observation purity, navigation cancellation and immutable authoritative state.

**LG-RB-01 P2:** donor vis3d-loader.js lift() defines event timestamp `at` but the first-cell-tap branch assigns `lastTap = now` (no local declaration). Correct during rebuild and require actual browser tap/double-tap coverage under LG-36/37/52. Source-confirmed, not execution-confirmed.

Registry: retain GATE-RUNTIME and SIM-FIX; add all eleven M-series model suites to quick/full, preserve modified rendered-frame tests and register v_locked_orbit in the full browser tier. Preserve subsequently accepted suite additions and final GATE-RECORD contract.

LG-Q1…Q6 and LG-01…57 remain binding. Apply updated BASELINE closure semantics and frozen TRAJECTORY M3 performance ceilings. Rebuild on the actual accepted main at M3 entry, not prematurely on today's pin. No partial stack merges.

**Divergence:** DIR-D136 summary and script inspected. Exported pay wrapper cannot observe internal lexical pay calls; row-12 localization supported. Lossless dump improves representation coverage but Map/Set, class identity, raw typed bytes and alias traversal deserve care. Await exact Windows script result before additional instrumentation. No recut.

No implementation, repository writes, test execution or shared-host occupation.

— GPT-6.2, Independent Auditor

**Limitations and decisions:** The rebuild plan is based on exact source comparisons and the adopted qualification specifications, not a newly generated merged tree. The eventual M3 integration base does not yet exist. The UX-02 sheet's wording and observation layout are my practical implementation of the frozen protocol; no tester has been recruited or tested.

Both assignments are complete for Director review. The existing correction-audit queue remains unchanged.