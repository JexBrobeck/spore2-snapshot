# GFX-001 W3 | Instrumented method r2, submitted for admission

Source base 96621343a88f606a15ce3c67a7aba253ddcc6926. This supplements r1
(ebdbf4c668af0249785997f61f97e4a5471db2d6) under GPT-R72. No collection before
independent admission. The diff from base contains only the method and isolated
harness. w3/instrument.cjs defines every in-memory surface edit with single-match
assertions. w3/manifest.json locks all served sources, both variants, runner and
analysis by SHA-256 of LF text. The branch pin also freezes the page wrapper and tests.

## Inputs and scope

- World tests/fixtures/mature.s2w.txt a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6
- A8.json 50fb9d4b61337af9fabe6b54593f59cf6398bbe3419ce051f5a5df99ebc17a87
- A16.json 0b75bea583ce7755a14616d4f7a6ecf45587272be6d0c4206dc3d61cbe46a240

freeze.cjs is provenance only. Use committed inputs, never regenerate for collection.
Same patch stream after 16 spawns on tile 7682, lineage 13, first eight agents identical.
Controlled movement uses CloseUp.setTreatment after brain evaluation, turn .85 and thrust
.13. No food or immigration from other lineages. A clamp in the experiment cannot be
generalized to arbitrary live patches. Each foreground RAF advances four production
Patch.step calls of 1.5/240 s, initial feedback then production 60 s condition,
the extracted loader snapshot and vis3d.js frame at 1/60 presentation seconds.
The page drives them serially. UI, other view loops, adaptive scheduling, input and
autosave are excluded. This isolates the close path and cannot reproduce whole-game
frame timing. Renderer high, 960x540 DPR 1. No product or save edits.

## Execution contract

Use a clean checkout with Node, Playwright and installed Chromium. Freeze the same
browser build across hosts before admission. Linux requires a display and SwiftShader,
Windows a visible UHD Graphics 630 context. Record actual OS, version, renderer, driver,
power, display, refresh rate and thermals (explicit unavailable allowed). Disable other
workloads. Set W3_HOST_INFO to a JSON object with driver, refreshHz, power, thermals
and display. From AI-COLLABORATION/astra/w3 run node check.cjs --imports for fixture
and source checks. Only after approval, node run.cjs --admitted linux OUT PIN or the
windows equivalent. OUT must be new and outside the checkout. PIN must equal the
reviewed commit. The SHA check cannot itself grant admission.

First run ten fresh verification pages, five arms per count. Check every ordinal
1..780 against frame inputs, independently regenerate descriptor ordinals and category
slots, alias box to foot, require complete matched submissions. Compare Saves.hash over
agent state, stream, steps, feedback time, slot counts and local/world Float32 bytes
between arms within host and count. Timed pages verify final identity only, avoiding
a per-frame deep copy. Retain replay hashes. A mismatch, visibility loss, page error,
overflow, wrong backend or incomplete block invalidates collection. Stop, preserve
the files and report INCONCLUSIVE. No reruns on that pin.

Ten blocks alternate count order and rotate arm order, reversing the last five blocks.
Each page warms 180 frames then records 600 consecutive intervals, including the final
closing timestamp. Arm 1 original renderer plus fixture and RAF ring. Arm 2 patched
renderer with probes disabled. Arm 3 CPU spans and GL wrappers. Arm 4 adds asynchronous
GPU queries where available. Arm 5 adds a 5 ms busy wait once after the first submitted
animal in updateAnimals, inside poseFill but outside child spans. No wait during warmup.

## Frozen schema and oracle

environment.json holds host metadata and manifest. Files block_count_arm.json carry
block (-1 replay), n, arm, replay, renderer, quantum (minimum observed positive timer
increment in ms), steps, feedback, final, errors, hashes, rows and trace. Row position
is the measured ordinal, zero based. raf is callback timestamp and delta the next
timestamp difference. All durations are ms. CPU columns in arms 1 and 2 are inactive
placeholders, never zero-cost measurements. Frame includes snapshot and render.
Simulation and feedback are separate. Subtract poseFill, flora and render from frame
for preparation. Pose, descriptor, matrix, record and wait are nested diagnostics of
poseFill. Record covers agent and submit calls only. Upload and draw are exclusive GL
API time within render. The remaining render time includes JS traversal and probe
bookkeeping. Never add nested columns or treat driver blocking as DMA time.

trace.operations indexes the flat event array, nine numbers per event in call order:
row, operation, GL target or primitive, bound buffer id, write ordinal, source offset,
destination offset, submitted bytes and elapsed ms. Byte offsets apply to buffers.
Non-buffer fields use zero and bytes -1. Numeric storage reservation submits zero.
Rows also hold bytes, calls, triangles, uploadCalls, gpu and gpuStatus. Queries use
a 32-slot ring, no blocking, no replacement on exhaustion. A disjoint period invalidates
outstanding measurements. Missing, late or invalid results remain null. Only complete
GPU series enter contrasts. No GPU estimates. No RAF-to-presentation token is available
in this harness. Compositor, dropped presentations, GC linkage and trace clock mapping
are UNAVAILABLE. No attribution of end-to-end cause is possible in r2.

report.json contains SHA-256 per input log, summaries by count/block/arm, paired raw
2-1, 3-2 and 4-3 p50/p95 deltas in block order, planted differences and full A16-A8
p95 contrasts. report.cjs uses r1 nearest ranks, median paired difference, percentile
95% intervals over 10000 paired block draws (LCG 1664525,1013904223 mod 2^32, seed
1003 reset per contrast). Overhead limit is max(1 ms, 5% of median reference quantile).
Record every missed wait below 5 and stall above 5.5. A miss, median pose shift outside
4.5..5.5, lower bound <=0, another exclusive CPU lane increase >=2.5 or failed overhead
control invalidates that count. Keep all raw stalls. Report lane differences descriptively.
Even 9/10 positive blocks and a lower bound above 1 ms cannot replace r1 linkage.
Critical path stays INCONCLUSIVE. No qualified result or renderer change follows.
