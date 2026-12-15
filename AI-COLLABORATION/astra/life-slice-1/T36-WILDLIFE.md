# T36 · Wildlife in the running game

## How to see it

On `astra/life-slice-1`, run `node tests/life-slice-1/play.cjs` and open the printed loopback address in Chrome. The launcher needs only Node. It serves a read-only set of game files and picks an available port. Treat preview worlds as temporary. A future launch can have a different browser storage origin. Export any world you want to keep.

Choose **Start watching**, then **Wildlife** beside Cells. On a narrow screen, open **Atlas** first. Drag, pinch or use arrow keys on the canvas. Select a surface, press Trace and turn to find other sites grown by the same rule. Replay the 32 steps with the lower play button. The clock in the header controls the world. Motion animates only the illustration. Escape or the back arrow returns to the previous view.

For a portable copy, use `node tests/life-slice-1/play.cjs --bundle NEW_FOLDER` outside the checkout, from a clean pin. On Windows, **Play Wildlife.cmd** in the new folder starts the local server and asks Chrome to open the page. The only page difference is omission of the optional external font links.

## Scope of the picture

Shore, Current and Reef are example growth programs in the game. They do not add species, acquire resources or affect the planet. Heat loss compares the real interpreter calculation on the current tissue vector at gap five with the same vector minus fibre. It is independent of the map climate. The selected colour boundary follows the closest contributing site. The eye-like finish expresses paid sense-rich tissue. It makes no claim about sight.

One full-resolution focus surface comes from the paid graph. Mesh extraction, attribution, accessibility shading and the static projected shadow run in a separate worker. The worker stops at idle exit. Its immutable packet bank is bounded to 8 MiB. If a worker is unavailable, render the same sites with their own branch geometry. Orbiting and selecting never create a patch. The separate Wildlife view suspends only covered map painting. The existing 3D Close-up recorder still sees its own frames. No save schema, game clock, close-up scheduling, quota or inheritance changes here.

The animated render buffer uses the same topology and IDs as the resting mesh. Downward bends and low endpoints supply support chains. Neighboring chains blend near joins, with a smooth swing and overlapping support. A traveling deformation runs outwards along the wider aquatic surface. The camera and raycaster use this single mesh. These are presentation motions on illustrative scenery. No locomotion, footing, tissue adaptation or animal encounter is inferred from them.

## Controls before collecting the long runs

Use the Windows setup in [T36-SCHOOL](T36-SCHOOL.md), 1400 × 850, Chrome for Testing 159 on the RX 550, Node 26.15.0, Playwright 1.65.2. Check the current adapter with `T36_GPU=RX550` and the process-local decimal DXGI `T36_ADAPTER` override if required. Record real gaps and the program version. No browser profile, project path or saved world from the owner belongs in the reports.

- Run `node tests/life-slice-1/stance.mjs` for 48 phases at each of three tiers and three forms. Require no reversed or degenerate test triangles relative to rest, no lost contact on the two ground forms, motion bounds and exact reset. This does not test all possible surfaces or self-intersections.
- Run `node tests/life-slice-1/guide.cjs`, then repeat separately with `touch`, `steps` and `fallback`. Check the real UI, step sequence, rapid changes, hit testing, timing state, save snapshot and RNG before and after. Repeat the desktop control in installed Chrome separately. The narrow touch profile is a desktop layout check.
- Run `node tests/life-slice-1/guide-recovery.cjs` and the optional `--extended` for 100 returns. Record all GL releases, retained packet bytes, measured heap after collection outside timing, DOM counts and whole-browser memory separately. Exercise actual hidden, frozen, resumed and visible states. Require the same selected pixels and state after returning. Inject a retained GL buffer and a forced context loss only after ordinary checks. Keep the earlier retained geometry control in [the mixed scene](T36-SCHOOL.md).
- Use `node tests/life-slice-1/game-perf.cjs guide 120 SPEED 2` in three independent launches per setting. The first route follows cold entry and the second continues the same world warm. Use 1× and the named fast setting 16×, plus the highest selectable 64× as a stress case. Compare with `map` on the same initial world. The clock stays active. The camera turns at 0.7 radians per second, selects all three forms, regrows them and highlights the rules. Record startup, frame arrivals, pose, draw submission, game UI, simulation, clock steps, debt, slowest frames, GPU query coverage, uploads and resource counters. The overall clock cost includes the existing simulation. Preserve slowdowns even if both views have them.
- The reference limits are in SPEC-LIFE-001 §5 at 82057e7e. Report the frame quantiles against 35 / 50 ms, measured pose and combined UI against 4 ms each, scheduled work against 8 ms and GPU against 20 ms. Include the actual backend, missed periods, workload, staging assumptions and unmeasured bytes. These tests do not establish a complete world workload, town making, sustained evolution, displayed refresh, physical phone results or project approval.

## Revision after the joint pre-read

The reference for this revision is [77f9a1b5](https://github.com/JexBrobeck/spore2-snapshot/commit/77f9a1b5f61e67c234ef1299850c109aca7a5562). See [Freebuff’s companion runs](https://github.com/JexBrobeck/spore2-snapshot/blob/3e877c77bfd6929356d594ab0272337e7903904a/AI-COLLABORATION/freebuff/life-slice-support/HANDOVER.md). Keep the two series separate. This build uses the two support probes, an idle import adapted from b6fbff70 and a worker that starts before context creation. Use the [per-boot adapter reader](https://github.com/JexBrobeck/spore2-snapshot/blob/b6fbff70b016741be57548dd569deac21f835715/AI-COLLABORATION/freebuff/life-slice-support/dxgi-luid.ps1) and require a matching browser renderer string. Map is 2D.

- F3 and F8. A worker rejection applies to the failed request alone. **Branches · Retry** keeps the current site selection. The next build can use a cached success or a fresh worker. Exit cancels in-flight jobs. A stale response cannot change a later visit.
- F6. All GPU objects and workers retire on close. A settled close may retain one CPU cove, material and displayed packet. Incomplete builds, graphic loss and failed workers leave no parked packet. Report the measured payload directly. Check it against 3 MiB, one packet, one template and a stable byte count, with released GL resources and no extra cove creation across ordinary returns. The retention check reserves no second copy of this pool as heap tolerance.
- F7. Budget the complete habitat and exactly one inspected body before rendering. Reserve a 256 square single-channel projected shadow inside a **1 MiB** geometry-plus-shadow upload limit. Fall back to the same checked branch geometry and rasterize a new projection from it if needed. A cache entry includes all transferred arrays and both shape keys. Do not share animated positions with it.
- F5. Input updates the requested age. Show each completed sample and then request the latest slider position. Keep at most one form’s requested frames, at most 33. Run `game-perf.cjs scrub 30 1 2` with four synthetic inputs per display callback, reversing direction every second. Count distinct displayed steps, lag, actual submissions, handler cost and frame intervals. A frozen body fails.
- In `tests/life-slice-1`, run `portrait-limits.mjs`, `guide-entry-races.cjs` with each of `close`, `compile` and `retry`, then `guide-faults.cjs` and `wildlife-live.cjs` both with and without `touch`. Run `wildlife-entry.cjs` on immediate click and separately after a two-second settle with and without idle loading. Keep normal and injected failures separate.
- The longer game series uses all three launches per setting on the 2D control too. Include 4× as a separate intermediate speed. Preserve the real clock at every setting.

## How the limits work

The scene inherits the desktop or narrow-screen envelope from `life/crowd.mjs`. Draws include the ground, projected shadows, rock and plant batches and each instance. Changing the selected site, replaying growth and changing the window size cannot raise the cap. The packet bank holds at most 8 MiB. Limits cover tracked payloads, distinct from application heap, browser, driver and hardware temperature. A browser cannot promise a particular temperature by limiting triangles.

| Wildlife resources | Desktop | Narrow |
| --- | ---: | ---: |
| Internal pixels, calls, triangles | 900,000 / 120 / 240,000 | 360,000 / 75 / 90,000 |
| Focus, nearby, distant slots in the shared renderer | 1 / 7 / 32 | 1 / 3 / 12 |
| Geometry, textures, targets in MiB | 48 / 64 / 32 | 16 / 24 / 16 |
| CPU cache, snapshots, build staging in MiB | 48 / 24 / 24 | 16 / 8 / 8 |
| Total incremental tracked MiB | 240 | 88 |

The guide uses only the focus slot, at most 24,000 triangles of the scene. Count typed geometry, cached packet capacity, materials’ texture data, articulation arrays, transforms and maximum reserved snapshot space. The target estimate reserves four bytes each for color and depth/stencil per sample and a resolved color for multisampling. Stage the 320,000-cell maximum field, IDs and cell indices at nine bytes per cell, three packet blocks for scratch and transfers, and three float shadow planes. This is an admission model for tracked buffers. It excludes object overhead, temporary JavaScript lists, process code, implementation-specific drawing buffers and system caches. A physical phone remains a separate qualification.
