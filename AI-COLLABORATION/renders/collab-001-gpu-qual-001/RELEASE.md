# GPU-QUAL-001 C-A1 release note

H-A1 is released to the scheduler. All Codex browser, capture and test runs have exited. F-A1 retains item 13, and D-VIS-01/02 review remains with GPT-6.2 at eab9765. No game code changed.

## Pinned scope

Canonical 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5. M5 13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2 for CL-017 only. Chrome 158.0.8127.89 headless, Windows, Node 24.22.3, Playwright 1.65.1. Intel UHD Graphics 630 ANGLE D3D11, driver 31.0.101.2141, with hardware compositing verified. 1400×850 DPR 1 used coordinate mouse clicks. 400×850 DPR 2 used coordinate touchscreen taps. Playwright emitted browser input events without forced element clicks for the tested controls. Fresh contexts and loopback servers. No physical phone was tested.

## Verdicts

| Finding | Desktop | Phone-emulated |
| --- | --- | --- |
| CL-004 visible Map no-op | **Reproduced**, paused and playing | **Reproduced**, paused and playing after target exposure |
| CL-005 tap-to-follow miss | **Not reproduced** on tested canvas targets, paused and playing | **Not reproduced** on exposed targets, paused and playing. Initial obstructed run incomplete with one edge-target miss. |
| CL-017 canonical washed globe vs M5 | **Reproduced** | **Reproduced** |

CL-004 is a visible/silent result, not loader inactivity. An unobstructed 3D button press set aria-pressed=true and loader active=true, but the Map stayed flat with using3d=false, zero triangles and no new 3D warning or fallback message. Source handles() in canonical vis3d-loader.js excludes surface, so this behavior is consistent with arming the renderer for the Globe, System and Close-up views. A transient event banner separately intercepted the center of the phone 3D button in the first pass. The original timeout and target evidence are preserved.

CL-005 selected the intended agent IDs in each exposed paused and playing capture. Desktop 3/3 attempts matched in each mode, with two distinct changes and one already-selected target in the playing sequence. Phone 3/3 distinct targets matched in each mode after dismissing Welcome, and patch time advanced in playing runs. Target coordinates came from read-only agent state projected to the canvas, so this qualifies selection at known target points rather than discoverability or unaided tap accuracy. The initial phone run had no exposed candidate in the paused sample and one edge-target miss while playing with the welcome card present. Its cause remains undetermined.

CL-017 matched unmodified mature Ixlo fixture, tile (22,42), Biomes layer, paused year 148 step 7124, authoritative orbital time 1.3333333333333328, and nominal globe longitude/latitude (0,0). Both rendered actual 3D. The visually inspected clear-* globe screenshots show the canonical gray veil and faint geography while M5 has distinct land, water and shading. The revisions use different presentation cameras and lighting, so this is a qualitative comparison under matched world state, not pixel-equivalence or causal shader attribution. Desktop and phone-emulated pairs are archived.

The only logged error-class console entries were the intentionally blocked font requests. No uncaught page exceptions or renderer warnings. Setup drove isolated fixture, view and initial camera through existing application APIs. The two adapter revisions, every capture, console log, and exit code remain available. Run node gpu-qual.cjs or gpu-qual-clear.cjs with target worktree, exact SHA, viewport width, height and scope (canonical or m5), plus GPU_FIXTURE, CHROME_PATH and NODE_PATH. No performance or milestone verdict.
