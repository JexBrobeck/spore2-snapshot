# DESIGN-002 · The first five minutes

**Keep external play on hold.** A new player can see a saved-world warning on a fresh visit, be sent looking for controls that are hidden, then lose sight of the land when opening those controls. Keep the first landmark visible from the first inspection through the first observable change.

This review covers [cc7bf55](https://github.com/JexBrobeck/spore2-snapshot/commit/cc7bf55ffec9d6c42a5fb901e04db645ff39755c) before the R365 candidates or the landscape rail. The ranking reflects player cost. No external testing under DIR-D398.

## Ranked findings

1. **Trust on entry.** [Fresh portrait](design-002/430-start.png) says a world is waiting even in a new browser context. [Landscape](design-002/932-start.png) focuses the name field while the actions are below the fold. Unlimited is selected and described as for experienced players. Distinguish an unresolved scan from a verified entry. Show recovery first during a hold and state the replacement consequence at commitment. Verify cancellation preserves bytes and affirmative replacement works after creation completes. Check failed reads and a full Safari close with Freebuff.
2. **Room to act.** [Experiment](design-002/932-experiment.png) spends most of its width on empty space. [Time](design-002/932-time.png) covers the land while the player is supposed to watch it. [Atlas](design-002/932-atlas.png) prioritizes a second map. Integrate the audited rail. Require 40% map reach and a contiguous pinch area at 932×430. Turn immediately after scrolling and retain the first visible tool within 1 px. Leave Inspect selected when reading.
3. **First action.** [Welcome](design-002/430-first.png) refers to Deep time, zoom buttons and Close-up. The visible labels are Time, Journal, Atlas and Experiment. Start with “Tap a coast to see what lives there.” Then “Open Time and press Play. Watch the year change.” Offer Atlas → Close-up when there is an animal to find. Introduce million-year steps later. Check that the owner can reach Play from visible controls and return to the original coast.
4. **Reading a living field.** [Paused Close-up](design-002/430-close.png) puts Play across the active strip. [Cells](design-002/430-cells.png) shows a marker and Crop field without explaining steering or energy. Put Play at the edge and details in the title bar. Try “Tap the water to swim. Open Cell details to see energy.” Verify selection by animal ID, repeated steering and access to division controls. Include plant overlap and gaps.
5. **Explanation integrity.** [Why](design-002/430-why.png) says no cause was recorded and then claims inference from eleven years without evidence. This is a controlled missing-record case. Integrate the evidence copy and empty-heading fix. Unknown causes stay unknown. Recorded events should return to the exact world and Journal row. Check stale records and world changes.
6. **Desktop reading order.** [Desktop surface](design-002/1400-surface.png) shows advice, a temperature banner and clock simultaneously. The advice Why button crowds the sentence. The HUD says Planet Lab and the breadcrumb names Ixlo. Reserve a column for Why, clarify world versus planet names and emphasize one next action. Retain other messages in Journal. Check enlarged text and keyboard focus.

## Evidence

| Viewport | Surface | Experiment | Time | Journal | Atlas | World | Close-up | Cells |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [430×932](design-002/430-review.json) | 84.1% | 50.8% | 50.8% | 50.8% | 55.9% | 53.8% | 74.2% | 88.4% |
| [932×430](design-002/932-review.json) | 71.5% | 5.4% | 5.4% | 5.4% | 4.1% | 41.9% | 62.5% | 76.7% |
| [1400×850](design-002/1400-review.json) | 82.6% | — | — | — | — | 55.4% | 79.7% | 84.2% |

Map reach is the fraction of a 10 CSS pixel grid whose frontmost element is the map canvas. It includes inactive bands and excludes the minimap. This overstates useful water in Cells. Button counts sample centers only.

[Capture](design-002/capture.cjs) via tests/serve.js on Windows Chromium with Q empty. One fresh run per size, 29 screenshots, twelve setup and view checks passed, zero page errors. [Portrait log](design-002/430.log) · [Landscape log](design-002/932.log) · [Desktop log](design-002/1400.log). The first two screens show actual entry and Start. Later screens use a paused mature fixture, programmatic view changes and a controlled notice. The 932-wide context uses touch with a desktop browser profile. These observations cannot establish physical Safari behavior, save durability or player comprehension.

## Owner walkthrough after audit

Use a disposable world. Identify the recovery choice, cancel replacement and verify the original record. Tap a coast, open Time, watch it change and return. Rotate while browsing tools. Select an animal and read its name without losing the scene. Steer a cell twice and find its energy. End by tracing one recorded change back to the same place. Record the first step that needs an explanation. Keep private recordings local.
