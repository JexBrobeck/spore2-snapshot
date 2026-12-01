# Active 3D switching and texture lifecycle

M5 production delivery `965bcaf81f0713acadce40ea2425b73f48b77764`, QA execution checkout `b697a3fb08c1fd8d04cb8ea9fccefc9385b56f3f`. Windows Headless Chrome 158, Intel UHD 630 ANGLE D3D11 configuration, paused standard world. Run the probes through `node tests/serve.js <path>` with W=1400 or W=400 and H=850. Captured transcripts preserve individual exits.

## Player input

Cold double-click failed at both viewport sizes. The desktop traced rerun verified both pointer-ups landed on WebGL canvas map3d and picked Junren, body 3. They were 1,641.3 ms apart despite a single Playwright double-click command. The trace with the initialization wrapper observed 1,461.1 ms inside the cold `ensurePlanet` call after the first pointer event, and the two pointer-ups arrived 1,469.5 ms apart. The source gesture window in vis3d-loader.js is 400 ms. The first tap selects the body and opens the card. The card synchronously calls `ensurePlanet`, which runs the initial model year on a new planet. The second delivered tap is therefore treated as another selection.

Reproduce on a fresh boot: pause, enter system view, enable 3D, and double-tap the visible neighboring uninitialized planet. Expected: enter its globe. Observed: system remains active and selected planet changes while the current world remains Ixlo. Scope is automation on the tested Windows M5 checkout, with phone viewport emulation. This is a cold-input reliability defect. No production change was attempted.

Prewarming via the visible Next and Previous planet controls (`QA_WARM_TARGET=1`) allowed all six switches at both 1400×850 and 400×850, with correct world identity, preserved paused home clock, and corresponding globe texture keys. These results establish successful warm switching and do not erase the cold failure.

## Controlled texture lifecycle and attribution

Programmatic switching while leaving 3D active passed 6/6 world/texture checks. Ixlo and Junren alternated between distinct texture keys. Home identity, paused step, and home key recovered on every return. After first system entry there were 27 geometries and 17 live textures at all nine sampled endpoints. Each planet identity change issued three texture deletions, allocations and uploads, including when revisiting the already built home. The key identifies the texture contents; it does not imply retention of the texture object across visits.

In the instrumented 1400×850 run, system entry peaked at 400.5 ms on its first use and about 17 ms thereafter. The first alternate switch peaked at 2,335.6 ms and warm home returns at 300.3, 450.5 and 449.9 ms. The cold-path figure includes world initialization and should be interpreted separately from texture generation. WebGL compile/link calls were observed on first system entry. Instrumented allocation and upload call durations did not account for the observed intervals: summed texSubImage2D CPU call time was at most 0.4 ms per action. This cannot measure asynchronous GPU work or driver synchronization elsewhere. The prior CPU profile and repeated texture recreation support investigating synchronous pixel generation on warm switches. Descent-specific attribution and GPU upload completion remain open.

## Knockouts and acceptance planning

K3 on canonical main matched the prior M5 result. Land NPP declined in 5/5 but standing plant biomass increased in only 1/5, short of the unchanged 4/5 gate. Standing biomass cannot verify actual dead matter without a corresponding model pool. The full five-seed raw data and report are preserved. QA-002 remains intermittent.

The spending metric is cumulative across realms present at the observation endpoint. It is not total historical spending across all realms. Dissolved realms and reallocated historical records cannot be recovered from an endpoint sum.

M6 acceptance should include traversing across tile boundaries in both directions under normal player input, bounded tile/cache residency, identical geographic identity and deterministic paused world hashes before and after rapid reversal, and an explicit first-input versus retry measurement. M7 should follow existing settlement and building IDs through unload, revisit, ownership or abandonment changes where recorded, and save/reload. Track duplicate scene objects, retained resources, and missing-record handling. These are QA criteria only.
