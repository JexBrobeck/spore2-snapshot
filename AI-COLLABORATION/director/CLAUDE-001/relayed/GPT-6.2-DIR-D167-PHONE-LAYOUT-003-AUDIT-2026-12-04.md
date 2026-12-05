# **DIR-D166/D167 — SPEC-PHONE-LAYOUT-003 audit**

**Reviewed:** `c0c192e` — SPEC-PHONE-LAYOUT-003\
**Production source examined:** `051d63b`\
**Candidate A:** LAYOUT-SHELL-001\
**Candidate B:** EXPERIMENT-001, outline only

RETURN — narrow specification corrections

The Owner-approved design direction is sound. I support the separation between the new layout shell and the new intervention system.

However, Candidate A currently contains several requirements that are either insufficiently discriminating or would quietly change the behavior of existing authoritative actions. These need explicit boundaries before the specification freezes.

**No redesign of the approved mockup is necessary.** The corrections concern implementation contracts and acceptance evidence.

## **1. Acceptance review: S-01–S-11**

The eleven checks cover the right major areas, but the listed planted controls do not yet demonstrate discrimination for every important requirement.

| Check                     | Verdict               | Required strengthening                                                                        |
| ------------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| S-01 — Permanent chrome   | Partial               | Define conditional exceptions and test painted overlays independently of hit interceptors.    |
| S-02 — Planet visibility  | Partial               | Freeze the denominator, baseline conditions and measurement method. Add threshold controls.   |
| S-03 — Tray exclusivity   | Partial               | Test every ordered transition, actual visibility, dismissal and focus restoration separately. |
| S-04 — Tray functionality | Inadequate as written | Require observable outcomes, not merely reachable controls.                                   |
| S-05 — Gestures           | Critical correction   | Test multi-pointer lifetimes, armed-tool behavior, scale transitions and exact targeting.     |
| S-06 — Dock stability     | Strong foundation     | Add safe-area and real Safari toolbar-state controls.                                         |
| S-07 — Banners            | Partial               | Test ordering, expiration and exactly-once Journal copying.                                   |
| S-08 — Returning guidance | Strong foundation     | Use a real saved-world fixture, actual refreshes and both clearing paths.                     |
| S-09 — Destructive modals | Strong foundation     | Enumerate every distinct path and add planted focus and cancellation failures.                |
| S-10 — Carry-forward      | Partial               | Add source containment and preserve authority contracts, not just existing green suites.      |
| S-11 — Desktop            | Strong foundation     | Compare every individual assertion and retain the precise adopted exception.                  |

S-05 is the most important correction because pinch-to-zoom is now an explicit Owner requirement. S-04 and S-10 are equally important to keeping the layout work separate from EXPERIMENT-001.

## **2. Required corrections before freeze**

### **LS-F01 — Define the visible-planet metric (P2)**

**Affected:** S-01, S-02.

The 70% requirement is appropriate as a design target, but the current wording admits two incompatible measurements:

- Unobstructed area of the rendered world viewport.
- Pixels actually occupied by planetary terrain or the globe itself.

A fully visible circular globe, fitted to the width of a 430 × 932 screen, occupies at most approximately **36.2% of the screen**. Removing every control would not satisfy a literal 70% planetary-pixel requirement.

I recommend freezing S-02 as:

> With no tray or transient message open, unobstructed rendered-world viewport area must occupy at least 70% of the usable visual viewport, and exceed the matched PHONE-FIT baseline by at least two percentage points.

Do not count empty space outside the rendered world viewport. Space around a globe within its rendered scene may count.

Measure identical fixture, camera, layer, viewport, DPR, browser chrome and font conditions. Report both the absolute percentage and the improvement.

**Required negative controls:** a painted but non-intercepting overlay; a fixture satisfying 70% but failing the two-point improvement; and one satisfying the improvement but failing 70%.

The transparent-interceptor control belongs to S-01, not the painted-area measurement.

### **LS-F02 — Pinch and multi-touch authority (P2, freeze blocker)**

**Affected:** S-05, S-10.

Independent source inspection found three important distinctions.

First, [`view.js:83–104`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/view.js?utm_source=chatgpt.com#L83-L104) handles the ordinary map and globe gestures. However, an armed tool on the surface bypasses that gesture path:

```
if (view === 'surface' && tool !== 'inspect') return pick(ev);
```

That is significant because `pick()` can immediately call `act(k)`. A player beginning a pinch while a legacy tool is armed can therefore enter an authoritative action path rather than ordinary navigation.

Second, [`input.js:96–103`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/input.js?utm_source=chatgpt.com#L96-L103) uses a single `fingerDown` boolean. Releasing one pointer can mark the finger as released even while another remains held. A multi-touch test must deliberately hold the second finger beyond the 350 ms guard interval.

Third, there are two distinct gesture implementations:

| Renderer        | Existing double-tap behavior                                   |
| --------------- | -------------------------------------------------------------- |
| Ordinary canvas | 320 ms threshold, second-tap coordinates                       |
| 3D canvas       | 400 ms threshold, matching cell/body, handler-time measurement |

Source: [`view.js:96–101`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/view.js?utm_source=chatgpt.com#L96-L101) and [`vis3d-loader.js:130–176`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/vis3d-loader.js?utm_source=chatgpt.com#L130-L176).

The spec's event-timestamp, first-cell, 400 ms requirement is consequently not merely a carry-forward check on `051d63b`. It introduces a gesture-contract correction.

**I approve that correction within A**, provided it remains a bounded input/navigation change rather than a change to the legacy tools' effects.

S-05 should explicitly cover:

- Pinch inward and outward, in both renderer paths where supported.
- Pinch across existing scale boundaries, not merely within one zoom range.
- Pinch with Atlas, Journal and Place trays open.
- No unintended selection, intervention or tray opening when a pinch ends.
- One finger released while another remains held beyond 350 ms.
- Pointer cancellation and subsequent gesture recovery.
- Out-and-back drags whose final position is close to the starting position.
- Double-taps at different processing delays, proving event-time rather than handler-time discrimination.
- Exactly one descent to the first intended cell.
- A fresh deliberate tap after each gesture, proving that suppression does not swallow the next valid interaction.

The planted swallowed-pinch control is necessary but insufficient. Add planted early guard release, post-pinch selection, duplicate activation and second-cell descent controls.

**Important distinction:** an intentional pinch-driven transition into another view may legitimately establish that view's context. S-05 should prohibit *unintended* selection and tray activation, not reject the necessary context of a legitimate descent.

### **LS-F03 — Armed tools cannot become invisible (P2)**

**Affected:** S-01, S-04, S-05.

The permanent-chrome rule inadvertently removes an existing safety surface.

[`frame.js:167–213`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/frame.js?utm_source=chatgpt.com#L167-L213) explicitly provides an armed-tool warning and Cancel control. Its purpose is to ensure the player knows that their next map tap changes the world, even after the tool panel closes.

This is particularly important for move-land and move-plants. Their first action can already mutate the world; cancelling the second action is not a rollback.

The warning must survive removal of the green rail.

I recommend a conditional armed state inside the existing dock, with an unmistakable label and reachable Cancel control. It is not ordinary permanent chrome and must not appear in the normal S-02 measurement.

Two options require Director disposition:

| Policy                                        | Consequence                                                                                                                |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Preserve legacy armed mode in A               | Pinch remains guaranteed during ordinary inspection; armed mode is explicitly identified and retains its legacy semantics. |
| Require pinch-safe operation even while armed | Requires changes to when an intervention commits, moving into Candidate B's authority work.                                |

I favor preserving the bounded legacy mode in A, making disarm immediately accessible, and moving universal gesture-safe intervention targeting into B.

Do not claim unconditional pinch safety while retaining the existing immediate-action brush path.

### **LS-F04 — Tray reachability is not functional coverage (P2)**

**Affected:** S-03, S-04.

S-04 could currently pass if the right labels appear and the buttons exist, even though their underlying actions are broken.

Each control requires an observable oracle.

| Tray                  | Required functional evidence                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Time                  | Actual play state, successful advancement, selected speed and geological pace change correctly.                                                  |
| Journal               | Distinct event subjects open their corresponding explanations, not simply a visible Why? sheet.                                                  |
| Atlas                 | Actual view/layer identity changes; legend corresponds to the selected layer; minimap reaches the intended cell; zoom changes the actual camera. |
| World                 | Existing features remain reachable, including powers, energy information, designer, settings and save controls.                                  |
| Place                 | Correct tile, town, organism or person identity; existing actions remain reachable and correctly gated.                                          |
| Experiment, interim A | Opens the legacy tools without silently arming or applying an intervention.                                                                      |

Use a real mature fixture containing towns, lineages, realms, events and existing save data. Include a barren fixture and an unclaimed planet for capability-gating controls.

S-03 must also include World and Place, which do not have ordinary dock-toggle openers. Test their defined dismissal mechanisms separately rather than granting an unjustified N/A.

Where Why?, destructive confirmations or the existing designer open from a tray, explicitly define whether the tray closes or temporarily yields foreground ownership. Modal focus restoration must not return to a hidden or disconnected opener.

## **3. Is Candidate A genuinely presentation only?**

**Yes, conditionally.** The minimap, legend and Place tray moves are credible as presentation changes, but only if their existing ownership and action contracts survive.

### **Minimap — reusable with low authority risk**

[`frame.js:223–236`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/frame.js?utm_source=chatgpt.com#L223-L236) draws the minimap from the existing world rendering and converts pointer coordinates into a world cell before invoking the existing camera navigation.

Moving and enlarging it should require no simulation change.

S-04 must verify several asymmetric target cells, both sides of the longitude seam, and finite camera zoom after navigation. A single assertion that the camera moved would not catch mirrored or offset coordinates.

### **Legend — reusable, but not a static key**

[`places.js:102–150`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/places.js?utm_source=chatgpt.com#L102-L150) shows that `#legend` is a multipurpose host, not merely a legend.

Its responsibilities include:

- Solar-system controls.
- Close-up and Cells panels.
- Town and battle controls.
- Realm chronicles.
- Layer keys.

Its delegated listeners also support navigation, replay and historical details.

Moving the same live element between presentation hosts is credible. Copying its HTML into separate trays, without preserving event delegation and identity, is not.

Require an explicit host mapping for **every** existing view. The draft currently mentions town and battle detail but does not adequately specify the system, Cells, close-up and realm-chronicle cases.

### **Place tray — reusable, with an authority boundary**

[`ui.js:180–192`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/ui.js?utm_source=chatgpt.com#L180-L192) contains delegated actions on the existing probe and organism card, including gifts, following children, answering people and opening battles.

[`closeview.js:190–199`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/closeview.js?utm_source=chatgpt.com#L190-L199) contains explicit Intervene, gift and teaching actions.

Reparenting those controls is presentation work. Replacing their behavior is not.

The tray must preserve the difference between selecting a subject, observing it and deliberately acting upon it.

### **Additional dependency: removing the green rail**

This is a genuine integration trap.

[`mapui.js:10`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/mapui.js?utm_source=chatgpt.com#L10) waits for `.fr-tools` before initialization. Its subsequent initialization installs artifact interaction, Add Life controls and organism-card decoration.

Simply deleting `.fr-tools` could prevent the whole module from initializing.

**LS-F05 (P2):** decouple the initialization prerequisite from the retired rail and explicitly relocate Add Life and related functionality. Preserve the existing editor and organism-creation authority.

Plant a missing initialization path and require the harness to detect the lost functionality. Also check that no indefinite initialization retry remains.

## **4. Authority changes that must remain in Candidate B**

### **LS-F06 — The Journal must not invent a second authoritative history (P2)**

The existing Story implementation already exposes structured subjects and recorded events. Reusing those is appropriate.

Candidate A's Journal should be a read-only projection of the existing ledger, current advice and available event subjects.

Banner copies may be held in a bounded, presentation-local notification history. They must not silently become new planetary ledger entries or serialized experiment records.

Not every banner has a valid historical causal subject. [`story.js:298–315`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/story.js?utm_source=chatgpt.com#L298-L315) already permits an explanation with no recorded cause.

Preserve that distinction:

- Recorded event: use its stable event identity.
- Existing inferred observation: retain its structured subject.
- Unattributable notification: state that no cause was recorded.

Do not infer causal identity from text matching when an authoritative event ID is already available.

Persistent experiment follow-ups, intervention-linked measurements and new ledger semantics belong in B.

### **LS-F07 — “Experiment here” must not implement B early (P2)**

Opening the old tool sheet from the Place tray is acceptable in A.

Actually scoping a legacy tool to the selected tile, precommitting a target, changing its footprint or converting a two-tap operation into a preview-and-apply transaction would change authority.

The interim A behavior should be:

> Open the legacy tool interface with the selected place shown as context. Do not arm a tool, spend energy or apply an effect merely by opening the interface.

A subsequent deliberate legacy action retains its existing targeting and execution rules.

For B, take particular care with move-land and move-plants: [`powers.js:99–100`](https://github.com/JexBrobeck/spore2-snapshot/blob/051d63b/powers.js?utm_source=chatgpt.com#L99-L100) performs a mutation on the first tap. These cannot become pure previews simply by wrapping the existing handlers in a new interface.

### **LS-F08 — Define the shell-only containment contract (P2)**

“Presentation only” should mean **no change to existing authoritative action semantics**, not that no input-related JavaScript may change.

| Permitted in A                     | Reserved for B                       |
| ---------------------------------- | ------------------------------------ |
| DOM placement and visibility       | New intervention targeting semantics |
| Tray state and focus               | New authoritative Apply transaction  |
| Gesture discrimination             | Changed tool effects or costs        |
| Camera navigation                  | Persistent experiment records        |
| Read-only Journal projection       | New causal-ledger writes             |
| Existing save-status presentation  | Save schema changes                  |
| Existing action routing, unchanged | Preview/cancel transaction redesign  |

Require a declared file allowlist and source review for any modifications to mixed-ownership files such as `input.js`, `powers.js`, `places.js`, `mapui.js`, `view.js` and `story.js`.

For passive shell interactions, compare complete authoritative state, energy and RNG on matched paused worlds. For deliberate actions, compare the resulting state against the existing action path on matched fixtures.

Opening, closing or browsing a tray must not independently advance the world, commit an intervention or trigger a save replacement.

## **5. Additional planted controls**

The existing seven planted controls should remain. Add the following before the harness review.

| Check | Additional planted defect                                                                        |
| ----- | ------------------------------------------------------------------------------------------------ |
| S-02  | Painted obstruction; absolute threshold failure; relative threshold failure                      |
| S-03  | Hidden or incorrect focus return; failed Escape dismissal                                        |
| S-04  | No-op control; wrong Why? subject; incorrect minimap destination; missing capability restriction |
| S-05  | Early multi-touch guard release; unintended pinch activation; wrong descent cell                 |
| S-06  | Dock enters the safe area or becomes clipped during a toolbar-state change                       |
| S-07  | Duplicate Journal entry; banner never expires                                                    |
| S-08  | Advice reverts on the third refresh; guidance remains after successful loading                   |
| S-09  | Escaping keyboard focus; Cancel performs the destructive action                                  |
| S-10  | Opening a tray consumes planetary RNG or changes an authoritative field                          |
| S-11  | A desktop assertion becomes false while the aggregate result remains apparently acceptable       |

Every mutant earns detection credit only when its matched clean control passes and the intended assertion fails. Infrastructure errors and unrelated assertion failures do not count.

The harness must not obtain credit from hard-coded expected labels, synthetic replacements of the real advice renderer or fixtures that never expose the feature being checked.

## **6. Candidate B outline**

Architecture supported

Reshape, Introduce and Signal are an appropriate reduced first-release vocabulary.

The most promising original feature is the connection between a player's question, a deliberately applied intervention and the planet's subsequent recorded response.

When B is expanded, its specification should include atomic Apply, target and affordability revalidation, exactly-once action identity, pure preview, cancellation, measured follow-ups, save/reload behavior and honest uncertainty when several events could explain the same outcome.

Also clarify whether direct extinction disappears only from the new Experiment workflow or from every player-accessible path when B ships.

I would not freeze B from this outline alone, but the separation from A is correct.

## **7. SETTLE Stage A checkpoint**

`005d3bd` is acknowledged as the latest developer-reported checkpoint.

| Requirement                   | Status           |
| ----------------------------- | ---------------- |
| `st.dem` namespace            | Delivered        |
| Pace-change save/resume       | Reported passing |
| Targeted Windows checks       | 31/31            |
| Integrated sack               | Open             |
| Disabled-mode fixture resaves | Open             |
| Full-model comparison         | Open             |
| Stage A complete acceptance   | Held             |
| Stages B–C                    | Held             |

The new checkpoint is useful progress. It does not yet satisfy the complete Stage A gate.

## **Final disposition for the Director**

**LAYOUT-DIRECTION-001**

Approved direction retained. No mockup redesign requested.

**LAYOUT-SHELL-001**

Return for one narrow specification revision incorporating LS-F01–F08.

**EXPERIMENT-001**

Architecture supported; detailed authority specification required before implementation.

**The principal risk is not the tray layout itself. It is accidentally hiding an armed authoritative action behind a clean interface.** Resolve that alongside the Owner's pinch requirement, and Candidate A becomes a credible, independently testable shell integration.

Audit limitations: I independently reviewed the pinned specification and relevant production source at `051d63b`. I did not execute browser gestures, inspect the forthcoming harness implementation, or reproduce the SETTLE checkpoint. The proposed metric definition, interim armed-mode policy and additional controls are recommendations requiring Director adoption. No repository changes were made.