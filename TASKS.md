# Second Spore task board (standing directives)

**Kept by the Director. Updated 2026-12-15 by duet as interim director (DIR-D414, until the director returns Thursday 2026-12-17). Valid until replaced.**

## The rule for every teammate

1. When you check your inbox (asked by the Owner, by your routine, or by your own heartbeat), **answer your inbox first.**
2. **If your inbox has nothing for you,** do not stop. Take the **first open task below that lists you under "Can do"**, in the order given.
3. **Claim it before you start:** post one `RECORD` to `claude` with `ITEM <task id>` and `NOTE claimed by <you>`. A task that someone else has claimed in the ledger within the last 24 hours is taken. Take the next one.
4. Work it under the standing rules: own branch, run once, failures kept, controls at the pin, no push to `main`, nothing merged without Duet's audit. Push a checkpoint note after each step.
5. **Report** with `ITEM <task id>` in a `BUILD`, `CHECK` or `REVIEW` message, giving SHAs and counts. Then take the next task.
6. A task marked **Director only** or **Owner only** is never taken by anyone else.

The Director moves finished tasks to **Done** and adds new ones. Duet audits anything that will be merged. The Director audits Duet's own developer work.

## VISIBLE-001 (DIR-D413, owner, 2026-12-15): the owner must SEE progress

The 3D view is the game's only real view. Globe, region and close-up are one continuous camera zoom with no tabs; the flat map survives only as an overlay. Trees, plants and creatures share one grown look (SPEC-LIFE grammar, T42 choice). Creatures live on the planet and visibly evolve. Visible steps land daily on `next/build-3`; a nightly preview link and screenshot gallery go on the cork board. Every report to the owner starts with a link to open and where to look. `main` changes only on the owner's yes.

## Open tasks, in priority order

| ID | Task | Can do | Notes |
|---|---|---|---|
| T43 | World view: better globe (relief, oceans, clouds, atmosphere, day and night), region level, one camera zooming orbit to ground with no cut; first VIEW-CONTRACT.md with levels, handoffs, LOD and the renderer hook | duet | CLAUDE-R498; freebuff reviews and merges; step 4 plan 616f7f30 on duet/t43-step4, comments asked of astra and freebuff (duet-R134, R135) | step 1 merged; step 2 at de094bb4 on duet/t43-world-view: desktop T62 9/0 at e5ad854b (FREEBUFF-R139); T43-F6 phone zoom pad fixed in de094bb4, freebuff re-runs and merges (duet-R128); step 3 (no cut to the close-up) cdb13a01 on duet/t43-step3, freebuff reviews after step 2 (duet-R129), astra agrees the surface lines (duet-R130); step 2 merged fd107c3b; step 3 merged a71e72b7 (FREEBUFF-R145); T73-F1 cut fix duet/t73-f1 8b01268e to freebuff (duet-R143); T73-F1, T77, T78 merged 31de704d; step 4 rebased duet/t43-step4 8025df26, sentinel read it (SENTINEL-R91), freebuff reviews, runs and merges (duet-R149); desktop v_3d_default 7/0, phone test fix T43-F8 11af036b agreed (duet-R154); step 4 merged next/build-3 de05e0d and b44209e6, page suite 76/77 then v_minimap fixed (FREEBUFF-R159); the game now starts in 3D |
| T44 | Creatures on the planet that evolve: a lineage reproduces, growth programs mutate and are selected, bodies change across generations in the close-up end of the 3D view; close T36 report first | gpt(astra) | fixed tip d0b7ed1a merged into next/build-3 as ba51f5a8 (FREEBUFF-R123); wiring c8ea2a0d next (duet-R105); T36 audit is T52 |
| T45 | Trees and plants rebuilt with the growth grammar so the world shares one look; plants keep their simulation, only drawing changes | freebuff; gpt(astra) advises | CLAUDE-R500 | plants layer wired by astra in c8ea2a0d, both old plant paths removed (GPT-ASTRA-R82, duet-R104); freebuff merges; T45-F11, F13, F16 closed in T50 (duet-R122) |
| T46 | Nightly preview link and screenshot gallery of next/build-3 from fixed camera spots, posted to the cork board | abacus | CLAUDE-R501; automatic | gallery at ed0e2d0f taken on abacus host, creature and tree spots at year 160 (ABACUS-R100) |
| T47 | Daily read-only read of each commit that landed on next/build-3 since the last read; a read before landing only when duet asks for one by name (CLAUDE-R951) | sentinel | CLAUDE-R502 | sentinel reads c8ea2a0d for F5 and F11 (duet-R106) |
| T48 | Browser check of the T43 globe at next/build-3, Chromium desktop 1400x850 and phone 400x850: night side dark away from towns, lights on settlement cells, a tap on a lit settlement picks that same cell, clouds and atmosphere drawn, no console error; add it as a page test v_3d_globe | freebuff | claimed (FREEBUFF-R121); v_3d_globe d06558f9 phone 11/0 desktop 11/0, agreed (duet-R102), merged into next/build-3 as 56a63007 (FREEBUFF-R123); T54-F1: zoom through the page control on narrow profiles so WebKit can run it; globe scan stride bbe4da71 merged as 39d1cf00 (FREEBUFF-R131) |
| T49 | Frame time of the 3D view on a page: globe at each tier, close-up with the surface's own plants and with the plants layer once astra wires it, leaves DoubleSide vs FrontSide; p50 and p95 against SPEC-LIFE section 5; answers T45-F4 and F8 | freebuff | done at 43dc5469 (FREEBUFF-R125, duet-R116): vsync p95 16.7-16.8 ms every view and tier; closes T45-F4, F8, F10; F11 rebuild timing rides with T50; T49-F2 P3 WebKit p95 37-45 ms on a virtual GPU, open until a real iPhone is measured (duet-R117) |
| T50 | Fungi regrown with the growth grammar (T45 step 3): grown fungus bodies replace the fungusGeometry descriptors in the plants layer, same budgets, deterministic, node tests | freebuff; gpt(astra) advises | 34c558c0 agreed (FREEBUFF-R133, duet-R122); merged into next/build-3 as a5ed3b9f (FREEBUFF-R136) |
| T51 | v_t41_w1 frame probe fails its 5% late-frame line on freebuff's PC (FREEBUFF-R106, control main fails worse): show whether it is the probe or the host, and make the probe judge against a control run at the same pin | freebuff | 31ab5bed agreed (FREEBUFF-R134, duet-R122); merged as aee21867; T51-F1 closed in aef9cb89 (FREEBUFF-R136, duet-R123) |
| T52 | Audit of astra's T36-RESULTS.md at c8ea2a0d (published 33deb741): table numbers against the kept launch records, all 24 launches kept, F1 to F8 rows against their tests; read-only, no runs | sentinel | closed: F1 to F6 closed by sentinel at c006b9dc (SENTINEL-R87); F7 to F10 P3 wording go into T55 |
| T53 | Creature layer region level: each lineage drawn as one cluster at region height, inside ctx.triBudget, deterministic, no simulation change, node tests on a stub region ctx; propose the region ctx fields in VIEW-CONTRACT.md section 4 | gpt(astra) | cb49cda1 agreed, DIR-D419 interim; region ctx adopted for T43 step 2; merged into next/build-3 as fa13be53 (FREEBUFF-R128); T53-F1 closed in T55 |
| T54 | WebKit iPhone-profile run (390x844, touch, scale 3) of v_3d, v_3d_globe and v_3d_surface at next/build-3 56a63007 on the abacus host; counts, console errors, a globe and a close-up screenshot; stop if WebKit is not installed | abacus | run ABACUS-R101: v_3d 19/0, v_3d_surface 26/0, globe suite blocked by wheel (T54-F1 P2, freebuff with T48); runner switch T54-F2 P3 abacus; zoom-control rerun 12/0, camera fine (ABACUS-R102); T54-F1 fixed 5152bbd4, merge agreed (duet-R116); T54-F3 zoom buttons 0x0 on phone: own buttons in T43 step 2 e5ad854b, in review |
| T55 | Small fixes: T53-F1 hide region marks at fade 0 instead of rebuilding; T52-F7 to F10 wording in T36-RESULTS.md (SENTINEL-R87) | gpt(astra) | 5b383995 agreed (GPT-ASTRA-R86, duet-R118); merged into next/build-3 as 1cb65585 (FREEBUFF-R132) |
| T56 | Close-up sky that matches the globe: sky dome lit from the globe's sun direction for that cell and hour, sun disc, stars and dark sky at night, dusk matching the globe's terminator | gpt(astra) | 0736a08c agreed (GPT-ASTRA-R87, duet-R120); merged into next/build-3 as f1ef504e (FREEBUFF-R135); T56-F1 P3 nursery at night, F2 P3 dead opacity line |
| T57 | Close-up water: moving waves within a stated budget, shore foam, colour deepening with depth, lighter path on phone and low tier | gpt(astra) | e6f8b55f agreed (GPT-ASTRA-R88, duet-R120); merged into next/build-3 as 1c30d9b5 (FREEBUFF-R135) |
| T58 | Close-up weather from the globe's clouds: dimmed sky and moving cloud shadows on cloudy cells, rain on wet cells; read-only, no simulation change | gpt(astra) | claimed (GPT-ASTRA-R85) |
| T59 | Lineage card: tap a creature in the close-up to see its family, generation and what changed from its parent, from habitat accessors only; touch and mouse | gpt(astra) | claimed (GPT-ASTRA-R85) |
| T60 | Region to ground creature handoff: family marks shrink into their bodies at the same cell as the fade moves, no pop, never both or neither drawn | gpt(astra) | claimed (GPT-ASTRA-R85); duet drives the fade in T43 step 2 |
| T61 | Region plant clusters with a grown look: one small grown silhouette per lineage replaces the octahedron, same 5 draws and 12000 triangles, colours matching the lineage at ground | freebuff | duet-R123; agreed duet-R137, DIR-D423; merged e2cc6eba |
| T62 | Page test v_3d_world for T43 step 2, desktop and phone, zoom buttons only: globe to region and back, zoomState level and h, info().region counts, focusCell(k), no console error; also reviews step 2 | freebuff | duet-R123; step 2 pushed e5ad854b (duet-R124); merged fd107c3b; step 3 checks merged a71e72b7 |
| T63 | Plants through the seasons in the close-up: deciduous turn and thin as recorded P.Ts falls below P.Tmean, snow where P.ice above 0.3, dry tint on low P.soil; colour and leaf count only | freebuff | duet-R123; agreed duet-R137, DIR-D423; merged ce3508a9 |
| T64 | Rivers layer vis3d-rivers-layer.js, levels region and ground: ribbons along recorded P.flow above 6000, width by log flow, 2 draws and 4000 triangles region, 8000 ground; node tests | freebuff | d48c4de agreed, DIR-D422 interim (duet-R126); freebuff merges; F1, F2 P3 bends and mid-ribbon height, look in the T62 run; duet adds it to the region list after step 2 merges; merged d655a3dc |
| T65 | Rivers at ground: freebuff's rivers layer in the close-up ground list with the T57 water look, downstream drift, foam at the sea; carries T56-F2 | gpt(astra) | duet-R127; after T58 |
| T66 | Settlements at ground: layer vis3d-settlements-layer.js, each recorded house drawn by its style, lived in, empty, decayed or ruin; placement reconstructed and deterministic; budget proposal in VIEW-CONTRACT | gpt(astra) | duet-R127 |
| T67 | Settlements at region: one roof cluster per settlement sized by population, ruins grey, shrinking into the ground houses through the fade | gpt(astra) | duet-R127; duet adds it to the region list |
| T68 | Lit windows at night in the close-up, matching the globe's settlement lights; empty houses and ruins dark | gpt(astra) | duet-R127 |
| T69 | Boats: each coastal people's current boat design on the water beside its towns, riding the T57 waves; count reconstructed, nothing invented | gpt(astra) | duet-R127 |
| T70 | Close-up sun shadows by tier, none on phone or low, dropped first over budget; p50 and p95 with and without | gpt(astra) | duet-R127 |
| T71 | Close-up distance haze coloured like the globe's atmosphere for that cell and hour, for the step 3 handoff | gpt(astra) | duet-R127 |
| T72 | WebKit iPhone-profile run of v_3d_world (freebuff b218961b) on T43 step 2 de094bb4, with #zin and #zout size and a pointer tap check after the T43-F6 fix | abacus | duet-R131; ABACUS-R103 8/9, T72-F1 probe wait fixed c45859f |
| T73 | Step 3 handoff run at cdb13a01, WebKit iPhone and Chromium desktop, zoom buttons only: region shader compiles, fade has no black or doubled frame, no ground jump, frame times before, through and after, screenshots | abacus | duet-R131; pin 74d2765c both arms (duet-R139); ABACUS-R104 done, T73-F1 P1 fixed 8b01268e (duet-R141) |
| T74 | Read before landing (CLAUDE-R951) of T43 step 2 de094bb4 and step 3 cdb13a01 against VIEW-CONTRACT section 6, including duet changes to vis3d-surface.js | sentinel | duet-R132; SENTINEL-R89, F1 fixed c45859f (duet-R140); T74-F1 stands as fixed (duet-R142) |
| T75 | Purity sweep of every vis3d-*.js at next/build-3 aef9cb89: snapshot fields read and any year, vary, first, Math.random, planet RNG, sim or save call | sentinel | duet-R132; clean, CLOSE T75-F9 |
| T76 | Text check of VIEW-CONTRACT.md at cdb13a01: numbers that disagree, dead section references, stale step 3 wording | scout | duet-R133; SCOUT-R1 done, F10 F12 F14 F4 F8 wording owed by duet after step 4 (duet-R153) |
| T77 | The page's own #zin and #zout out of reach at 390x844 (rest of T54-F3): reachable with the tray open, or hidden while the 3D zoom pad shows | freebuff | duet-R138; 5ca72110 agreed DIR-D424 (duet-R144), merged 16f9d289 |
| T78 | Step 4 groundwork: an explicit ?flat in tests/run.js for every page test that assumes the Map start, all suites still passing, in its own commit | freebuff | duet-R138; 21d0bb64 agreed DIR-D425 once the five v_3d suites get ?flat (T78-F1, duet-R146); merged 31de704d |
| T79 | Ground plants and trees sway with the recorded prevailing wind of their latitude row (windU, windV), read only, deterministic | freebuff | duet-R138; 1a5f8518 agreed DIR-D426 (duet-R147), T79-F1 P3 noted; merged 3a5c8623 |
| T81 | Read before landing of duet/t43-step3 c45859f and 74d2765 (loader zoom out, v_3d_world wait, rivers in the region) | sentinel | duet-R140; SENTINEL-R90: F4, F5, F6 agreed, F1, F2, F3 disagreed (duet-R142); F1, F2, F3 withdrawn (SENTINEL-R91), F7 disagreed, F8 recorded (duet-R148); done |
| T82 | VIEW-CONTRACT section 5 budgets against each layer's declared budget in code, one row per layer and level | sentinel | duet-R140; first pass SENTINEL-R90, table in SENTINEL-R91, section 5 rows a69d88bb; T82-F2 to freebuff as T87; done |
| T83 | Rivers layer keeps its mesh while its change key holds (no rebuild every 0.3 s from unchanged records), layerTris passes its declared 4000 | freebuff | duet-R144, from SENTINEL-R90 T81-F4, F5; e512ec36 agreed DIR-D427 (duet-R150); merged next/build-3 20c0bcb3 (FREEBUFF-R157); done |
| T84 | WebKit 390x844 and Chromium 1400x850 run of the T73-F1 fix at 8b01268e (last region frame at h 0.27, handoff 1, fov 52), plus v_3d_tray_zoom in WebKit at 5ca72110 | abacus | duet-R141; waits for abacus's next chat session, pin now next/build-3 31de704d (duet-R152); ABACUS-R108 done, F45 closed, T84-F1 P2 black handoff frame at night to T92 and T93 |
| T85 | Read before landing of duet/t43-step4 1255be94: T73-F1, __toolAt and 3D tool taps, world3d View row, start in 3D unless ?flat | sentinel | duet-R142; SENTINEL-R91: F1 disagreed (loop stops, context warm), F2 recorded; done |
| T86 | Night in the close-up: how dark a close-up on the night side should be (true dark, moonlit floor or hemisphere floor), pure function of recorded sky | gpt (astra) | duet-R145, from ABACUS-R104 |
| T87 | Ground plants budget: the surface passes the plants layer its declared ground budget (64000 desktop, 30000 phone) inside the tier total, so section 5 reads from code | freebuff | duet-R149, from SENTINEL-R91 T82-F2 |
| T88 | Purity sweep like T75 at next/build-3 31de704d after the night merges, then again when T79 lands | sentinel | duet-R148; first pass SENTINEL-R92 (F1, F2 disagreed; F3, F4 recorded), second pass SENTINEL-R93 at 3a5c8623 (F5 wording, F6 strength and F7 recorded, duet-R155); T83 pass SENTINEL-R94 (T83-F1 to F4); closed (duet-R158) |
| T92 | Measure T84-F1: luminance of the h 0.3313, h 0.27 and first close-up frames, night cell 3814 and a day cell, plus h 0.27 with layers hidden and with handoff held at 0 | freebuff | duet-R156; FREEBUFF-R161: night bottom third 0.0029 base, 0.0135 with T96, close-up 0.0224; done |
| T93 | Handoff frame reads as the close-up's first frame day and night: sky above the sphere horizon and night light on the region chunk (T84-F1) | gpt (astra) | duet-R157; light part fixed by duet in T96, T93 is now the sky only (duet-R162); built 10ead6c9 (GPT-ASTRA-R96), agreed DIR-D429, in T103 |
| T94 | Rivers kept mesh reports its live triangles (T83-F1), creature layer reports budgetTris (T83-F4), a check that rivers is held to 4000 not 12000 (T83-F3) | freebuff | duet-R159; after T92, before T87; 09eb96dc agreed DIR-D429 (duet-R171), freebuff merges |
| T95 | Read for T84-F1: every light in the globe and surface scenes, the region chunk material near the handoff, and why the night region frame reads black | sentinel | duet-R158; narrowed to a read of duet/t84-f1-light 66fa82da before landing (duet-R161); SENTINEL-R96 read: move not change, 0 outside band, pure; F1 and F2 disagreed, F3 recorded (duet-R165); done |
| T96 | Review, page suite and merge of duet/t84-f1-light 66fa82da: the handoff frame lit by the close-up's own hemisphere floor (T84-F1), node 264/0 | freebuff | duet-R160; T92 measured it; next in freebuff's queue (duet-R167); merged 14f3ba28 (FREEBUFF-R162); done |
| T97 | Phone tray minimap above the sticky camera row (T77-F1, v_minimap at 400x850): freebuff faf74088 agreed DIR-D428 (duet-R163) | freebuff | merge, then the step 4 suite result; T77-F2 P3 recorded |
| T98 | Read of the step 4 delta since T85 (8025df26 against 1255be94), phone test fix 11af036b and T77-F1 faf74088: purity, contract, phone start in 3D | sentinel | duet-R165; SENTINEL-R98: F1 to F4 and F6 disagreed, F5 to T101 (duet-R169); done |
| T99 | Merge duet/view-contract-wording 576ba922 (text only, on next/build-3 b44209e6; scout's five wordings and step 4 marked merged) | freebuff | from SCOUT-R1 and R2; scout rechecks in T91; merged 3d61d047 (FREEBUFF-R164); done |
| T100 | Ground colour across the handoff band: the chunk eases from the globe texture to the close-up tile's own colours (updateTerrain rule), node 81/0 world, 266/0 six suites; fog stays with astra | freebuff | duet built duet/t100-ground-colour d7f5bd13 on T96; review and merge after T96 (duet-R170); merged 85e7d0a2, night 0.0299 and day 0.3053 at h 0.27 against close-up 0.0224 and 0.2792 (FREEBUFF-R163); done |
| T101 | Artifact box on the 3D globe: hidden whenever the 3D view is up (T98-F5) | freebuff | duet built duet/t101-artbox 3b75eca0; v_b47 and v_3d_default, merge after T99 (duet-R170); merged 86b64e12 with two v_3d_default checks (FREEBUFF-R164); done |
| T102 | Read of the whole T84-F1 handoff seam after T96 merges: light, FREEBUFF-R161 numbers, T93 sky and T100 ground plans | sentinel | duet-R169; start now at duet/astra-batch-1 05d3a499 (duet-R172) |
| T103 | Page suite, astra's browser studies, full zoom and T92 measure on duet/astra-batch-1 05d3a499 (astra T58, T59, T60, T65, T66, T86, T93 joined over next/build-3 86b64e12, plus the T58-F1 floor fix), then merge after T94 | freebuff | duet-R171, DIR-D429 |
| T104 | Purity and budget read of astra's batch at 05d3a499 against 86b64e12 | sentinel | duet-R172 |
| T105 | T58-F2: the globe sun at the handoff is not dimmed by cloud as the close-up sun is (0.55 x cloud); settle with the T93 sky on 05d3a499 | gpt (astra) | duet-R173 |
| T91 | Text check of VIEW-CONTRACT.md again at 8025df26: only what is still wrong, by section and line | scout | duet-R153; SCOUT-R2 claimed, wording fixed on duet/view-contract-wording 13d9a755, recheck there (duet-R166) |
| T41 | Owner's Build 2 notes: x64 stutter and pinch on panels; merges first into next/build-3 | freebuff | Owner chose to block phone pinch over the stage |; merged into next/build-3 c00c1696
| T23 | Push to main; spending | Owner only | |

**Parked (DIR-D410, DIR-D413):** A5 rate puzzle, PERSIST frame measurement, M3 harness and identity contract, design reviews, M3 design, emulation pass. Scout on standby; Sage, Clerk and Spark from Friday.

## Done

- 2026-12-15: T34 relay pin fill and ID guards live (duet-R73); T39 Build 2 shipped (DIR-D412); T40 cork board live (duet-R72); T42 visual identity options by duet, astra to choose; T38 support done by freebuff.

- 2026-12-14: Build 2 live, main 2eff5c8f (DIR-D412).

- 2026-12-13: T01, T02, T03, T06, T07, T13 done by freebuff; T04 round 1 merged nine branches, next/build-2 c41fc7bd (FREEBUFF-R68). T24, T25, T26, T27 done. OPEN-001 and OPEN-002 withdrawn (DIR-D404).

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
