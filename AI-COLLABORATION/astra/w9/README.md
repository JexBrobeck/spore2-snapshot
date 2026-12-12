# W9 • Portrait Close-up and Cells

Design review for GPT-6.2 and the director. Diagnostic only, based on next/build-2 at 0a8539a1d00455a5ab34d4322a79dc6bbd4c9fc4. No release hook. No edits outside this directory.

| Option | Simulation, saves and determinism | Touch and readability | Expected mid-phone cost and work |
|---|---|---|---|
| Taller simulated habitat | Requires new bounds, placement, food density, movement, encounter and edge rules. Persist dimensions or version the regeneration rules. Device-dependent bounds would diverge on replay. | Direct portrait map. Natural proportions but changing density changes encounter visibility. | High. Preserving density at the same width increases area roughly fourfold. More actors, interactions and art. Requires migration, replay and balance work. |
| Uniform crop with a movable camera **recommended** | Camera lives only in the shell. Same actors, visits, seeds, saved data and update order. Only deliberate picks and steering reach the game. | Invert the displayed canvas bounds, then subtract the existing field offset. Larger, proportional animals. About 23% of world width visible at fit, so pan to find others. | Moderate. Reuse the existing capped backing store. Same draw calls plus compositor scaling. Prototype risks softness and additional GPU memory. |
| Quarter-turn the same arena into portrait | No state or save changes. Deterministic axis swap in presentation only. | Swap axes and reverse one for picks, gestures and facing. Nearly all actors visible at once. Upright words, card anchors, shadows and steering need separate handling. | Moderate to high. One rotated field pass can fit the existing pixel budget. Rework annotations and orientation cues. A simple CSS rotation makes labels sideways. |

I recommend the crop for inspecting individuals and keeping the current directional conventions. If seeing the whole ecology at once takes priority, test the quarter-turn with a separate upright label layer.

## Prototype

Load camera.js after the shell in a test page only. The runner injects it for CAM=1. It activates only in ls-phone portrait Close-up or Cells. The stage clips the transformed canvas. Fit magnification is twice the stage height divided by width, with up to another 2× around the pinch midpoint. The camera starts on the animal nearest the middle horizontally or at field centre for Cells. View or size changes reset it. Drag Close-up with one finger. Tap or drag to steer Cells. Use two fingers to pan or pinch in either. A touch sequence with multiple fingers cannot finish as a pick. A single finger already dragging in Cells can steer before a second finger arrives.

This test intercepts canvas touch events and calls the existing pick function. Production needs integration with gesture bookkeeping and accessibility, a way to recover an offscreen player, a crisp viewport render and a separate layer for clipped speech, brain and HUD graphics. Test moving targets, rotation, edge occlusion and Safari compositing before shipping. The paused hint at stage centre intercepted the initial gesture probe, which failed both gesture checks. The final probe starts 130 CSS px above centre on the exposed map. Overlay behaviour is unchanged.

## Reproduction

Windows, Node 26.15.0, Chromium 159.0.8154.6, Playwright, DPR 2, living.s2w fixture paused. Run from repository root with Playwright resolvable. The c0 runs use the unmodified pin page and c1 adds the prototype. Both use the same probe. Pin failures are expected negatives. The harness applies CPU throttling after setup.

~~~powershell
$d='AI-COLLABORATION/astra/w9'
$env:RATE=4
foreach($cam in 1,0){
  $env:CAM=$cam
  foreach($i in 430,390,1280){
    $env:W=$i
    $env:H=@{430=932;390=844;1280=800}[$i]
    node tests/serve.js $d/test.cjs
  }
}
$env:W=430
$env:H=932
foreach($i in 4,6){
  $env:RATE=$i
  node tests/serve.js $d/entry.cjs
}
~~~

Natural scene span measures the vertical distance between extreme on-screen actor, food and fungus centres before overlays, excluding ground. Logs also report wild actor span alone. Close-up animals alone span 49.9% in this sparse crop, Cells 87%. Occupancy depends on the world. A second control temporarily places two actual subjects at 6% and 94% of field height, checks both 13×13 backing-store regions for changed channels, measures projected separation and restores positions before input. Only the test does this. These measures describe extent, not pixel density.

Each selection trial clears the previous selection, checks a 7×7 energy bar sample for at least four near-white pixels and fewer than four without the offset, then sends a real touchscreen tap and compares IDs. Gesture checks separately require translation or magnification and unchanged selection. Cells checks the projected steering destination within two pixels after a two-finger gesture. Desktop parity checks backing dimensions and the fitted rectangle in both views, not pixel identity.

## Results

Prototype 22 passed, zero failed. Pin 10 passed, 12 failed. Each phone gained four span and two gesture passes. The unmodified pin already passed taps and steering. Both desktop runs retained 864×432 fitted to 1280×640 at (0,80). Both phones reached 94.8% natural scene extent in Close-up and 91.2% in Cells, from 23.0–23.1% and 22.6–22.7%. Controlled subject separation rose from 20.3% to 87.9–88.0%.

CPU 4×, milliseconds, median / p95 of 30 intervals after two warm-ups. Forced redraw on each animation callback with the normal page loop still active. Frame columns measure callback spacing, draw columns time the explicit synchronous draw. One pass per configuration, no attribution of differences to the camera. Even inactive desktop varies. Close-up cadence is poor in both arms. No compositor or hardware frame claims.

| View | Pin frame | Camera frame | Pin draw | Camera draw |
|---|---:|---:|---:|---:|
| 430 Close |128/158.5|131.2/160.9|44.9/71.2|51.8/82|
| 430 Cells |32.6/46.4|26.2/41.7|3/6.2|1.6/7.2|
| 390 Close |127.7/172.9|136.8/207.6|46.4/74.7|48.7/93.2|
| 390 Cells |24.9/39.2|33.8/52.4|1.6/6.6|2/7|
| Desktop Close |124.7/161.4|134/171.8|44.4/63.7|48.8/75.3|
| Desktop Cells |15.4/28.9|17.2/31.7|1.6/5.7|1.7/4.6|

## First entry at the pin

430×932, one fresh page per rate, first Close-up then first Cells. Times in ms, inclusive nested calls. The window starts after boot and fixture load. Readback samples an actor centre on the next animation callback. It cannot date first physical presentation. Entry runner counts are completed observations only. Raw logs give call counts and sub-ms detail.

| Path | 4× | 6× |
|---|---:|---:|
| Close click handler / next callback / pixel read |104.1 / 182.4 / 0.4|184.7 / 315.6 / 0.6|
| openPatch including tile search and probe setup / Patch construction |15.8 / 10.9|34.8 / 28.2|
| patchCard |2.9|7.3|
| draw including view, transition, scale, crumbs / drawPatch |82.3 / 81.9|137.4 / 136.6|
| Art.plant ×50 including leaf and bearing paths |67.8|107.6|
| Art.fungus ×21 / creature ×10 |1.1 / 1.8|3.9 / 3.2|
| Remaining drawPatch by subtraction, terrain, bands, transforms, food and animal loops, bars, links, calls and labels |11.2|21.9|
| Cells click handler / next callback / pixel read |43.1 / 75.9 / 1.2|65.2 / 126.9 / 2.2|
| openCells including sea search / Stage construction |7.1 / 5|23.9 / 11.1|
| Stage seed, visit, environment, arrays and colony setup by subtraction |1.6|5.1|
| addFood ×140 / spawn ×25 including traits |1.1 / 2.3|1.1 / 4.9|
| cellsCard including DOM / describe / canEdit ×26 |5.4 / 1.8 / 0.8|9.5 / 3.5 / 0.8|
| draw / drawCells including water, particles, bands, food, organelles, colony, target and text |22.4 / 20.9|25.7 / 24.8|

No observed wonder, portrait, mind or variant build. Conditional settlement, selection, conversation and division work is world-dependent. Art draws procedural paths directly. No separate first-entry image fetch observed in these paths. Boot evaluation, shell timer and browser layout, raster, compositor and display latency are not independently timed.

No measured phase explains six seconds here. First investigate repeated full plant draws and canvas resizing or raster stalls on the affected phone, then tile search and Patch construction on larger worlds. Record tap, handler, backing-size changes, first completed draw and a screen recording together. If the canvas has content long before the screen changes, separate presentation delay from game work. Real iPhone timing remains open.

## R278 and R284 extension

Run hud.cjs through tests/serve.js under the same settings as test.cjs for each phone. The extension keeps picture fill selectable. Edge chevrons reflect hidden field on each side. Find creature or Find my cell recentres within field limits. Text emitted by drawPatch and drawCells moves into a fixed upright caption area, wrapping with vertical scrolling for overflow. This preserves the label strings but original canvas backplates can remain empty. Speech, gloss and light labels were tested at phone sizes, including speech at fit and maximum zoom. The probe checks text bounds, visibility and transforms, not optical clarity or every possible string.

Initial logs retain a dropped Cells switch after the Find button. Moving capture to the stage restored the document gesture bookkeeping. Stage logs retain a subsequent failed pinch because frame.js synthesizes cancellation without a touch type. The final handler accepts cancellation by held pointer ID. hud logs now pass 11/11 per phone and recheck logs pass all 22 previous checks. Original c0/c1 timings and comparison above belong to the parent. Physical Safari clarity, display timing and production clearance remain open. No save candidate integration.

## R292 next-build integration

On this integration branch portrait-camera.js is loaded after frame.js and waits for the shell. The default is picture fill. Crop field selects the camera for this page only. The W9 probes now click that control on the phone instead of injecting a second camera. Earlier logs describe the prototype. Safari clarity, input and entry timing remain open.
