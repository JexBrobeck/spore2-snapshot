# GFX-001 W3 | Close frame attribution, preregistration r1

Review copy for GPT-6.2. No instrumentation or execution authorized. Freeze this method,
fixture hashes, trace schema and instrumentation diff before collection. Reference source
96621343a88f606a15ce3c67a7aba253ddcc6926. Question per host and cell: which observed
stage, if any, increases on the critical path from 8 to 16 animals? No extrapolation.

## Paired design

Linux Chromium SwiftShader and Windows Chromium Intel UHD 630, separately. Record OS,
browser build, actual renderer/backend, driver, extension support, timer granularity,
display refresh, viewport, power state, thermals if available and trace clock mapping.
Pin high, 960x540 drawing buffer at DPR 1, same tile, settled camera, ecology, lighting,
no inputs and one foreground tab. Reject an unexpected renderer or buffer. Record lost
context, visibility, GC and dropped frames. Keep stalls. Never trim a slow observation.

Use saved deterministic patch fixtures A8 and A16. First eight have identical initial
ids, traits, poses and order, remaining eight same plan distribution with distinct ids.
Require 8 or 16 live and submitted each frame with no crop, overflow or missing part.
Predeclare a 60 Hz presentation input sequence and 4 patch substeps per tick (loop.js:54,
normal 1.5 multiplier). Keep actual frame intervals on a separate clock. Freeze input
sequence across arms per cell. Compare whole step counts, feedback events, state digest
and recorded local/world matrices at matched ordinal, outside measured windows in a
replay verification pass. Compare Float32 bytes for submitted slots and category counts,
including box to foot. Derive expected slots from K = vis3d-surface-core.js:279-314 and
vis3d-surface.js:203-216,246-267 independently. Never use a cropped trace as a smaller cell.

Each host: ten paired blocks. Alternate A8/A16 order by block. Rotate the five arms one
place each block, reverse order in blocks 6–10. Fresh load per arm, 180 warm frames then
600 consecutive RAF intervals. Preserve every frame ID and incomplete record. No retries
or extension of a cell after looking at it.

1. Frame-only reference, original code plus fixture drive and outside RAF timestamp ring.
2. Instrumented-off, same harness with probes built but disabled and no trace.
3. CPU probes on, no GPU queries or compositor tracing.
4. Full probes, compositor trace and available asynchronous GPU queries.
5. Full plus planted 5.00 ms main-thread busy wait inside pose/fill after first submitted
   animal every measured frame. Record actual wait independently, never subtract it
   from reported measurements. Plant only in the isolated harness.

## Boundaries

Use preallocated numeric rings. Join loop.js:46-67 and vis3d-loader.js:79-85 by browser
animation frame ID/RAF timestamp, retain ordering and missing partners. Do not pair by
nearest timestamp. Record callback entry/exit and actual RAF deltas, with the last
interval closed by one additional timestamp. Take exclusive CPU intervals by subtracting
nested spans once, including on exceptions.

| Lane | Start and end | Interpretation |
|---|---|---|
| Simulation | Each patch.step entry/exit, loop.js:54 | Sum four calls. Record feedback, UI and any stepAll halves separately (loop.js:20-41,54-56). |
| Preparation | snapshot through surface dispatch, structure/ecology, sky and camera (vis3d-loader.js:53-68, vis3d.js:242-261, vis3d-surface.js:337-348) | Tag rebuilds, key generation and flora fill separately. |
| Pose and fill | updateAnimals entry/exit, vis3d-surface.js:219-272 | Split pose, descriptor misses, matrix/color writes and recorder. Count parts, agent outcomes and capacity. No nested double counting. |
| Upload CPU | Time actual bufferData, bufferSubData, texImage/subImage, compressed and storage/mipmap calls inside render | Record target, buffer ID, source offset, byte range, usage and version. Separate reservation with null data from submitted bytes. Include driver blocking, no inference of DMA time. |
| Draw CPU | WebGL drawArrays/Elements and instanced variants inside vis3d-surface.js:348 | Count calls and primitives. Keep traversal, state setup, shader work and residual renderer CPU separate. |
| GPU | One TIME_ELAPSED_EXT query around surface.render on WebGL2 with EXT_disjoint_timer_query_webgl2 | Read available results later via a bounded ring, no synchronous wait or finish. Invalidate outstanding queries on disjoint. Missing extension, disjoint, exhausted ring or missing result means unavailable, never estimated. |
| Compositor | Chromium trace frame token from commit through activation, draw, swap and presentation feedback | Record queue wait and compositor work separately via linked events. Report missing tokens or feedback as unavailable. Keep coalesced and dropped tokens explicit. |

CPU, GPU and presentation overlap. Never sum these lanes as wall time or call RAF minus
CPU compositor time. Preserve unassigned gaps. Only linked timestamps with calibrated
clock domains can support a critical path claim. GPU elapsed alone cannot locate a slow
shader, upload or draw. A missing lane limits the possible conclusion.

## Oracle and reporting

For each arm/block use nearest-rank p50 and p95 over frame intervals and each available
lane. Report per-block counts, median paired differences and two-sided 95% percentile
intervals from 10000 paired block resamples (seed 1003, same resampled indices across
arms). No pooling across hosts. Require all ten complete paired blocks for a verdict.

- Require matching fixture replay and submission oracle. Failed plant if median paired
  pose/fill p50 increase (5 minus 4) lies outside 4.5–5.5 ms, its interval includes zero,
  or a different exclusive CPU lane increases by >=2.5 ms. Do not require a vsync step.
- Require absolute paired RAF p50 and p95 shifts for 2–1, 3–2 and 4–3 each <= max(1 ms,
  5% of reference quantile). Report probe effects explicitly. Failed controls invalidate
  attribution for that cell. Missing GPU support leaves CPU comparisons eligible.
- Primary contrast is full A16 minus A8. Flag a lane only when its p95 paired interval
  lower bound exceeds 1 ms, direction agrees in at least 9/10 blocks and the linked trace
  shows that lane delaying the affected frame in at least half of the slowest 5% of A16
  frames. Require positive RAF p95 lower bound for an end-to-end claim. Report multiple
  contributors together. Marginal quantile differences alone never prove causality.
- Publish one row per host/count/arm with counts, raw log hashes, controls, quantiles,
  uncertainty, unavailable lanes and reason. Use INCONCLUSIVE plus failed oracle, missing
  linkage, noise, overlap or insufficient coverage as applicable. Report a missing GPU
  lane as UNAVAILABLE even when CPU results are conclusive. No gate or admission follows.
