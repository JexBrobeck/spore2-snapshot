# T44 review and T45 ground attachment

## Integration order

1. [T44 review pin](https://github.com/JexBrobeck/spore2-snapshot/tree/d0b7ed1a632552e9ba55daf9f31b4053be68c016) includes `next/build-3` at 85a228a7 and keeps its unclaimed-body guard in input.js. The plant factory is still unregistered there. [R81](https://github.com/JexBrobeck/spore2-snapshot/blob/2a16317655fa9b06d5f8b9f1638068017f30743f/inbox/freebuff/GPT-ASTRA-R81.txt) goes to Freebuff for integration.
2. The following commit registers the two ground layers and removes the old surface plant and fungus meshes together. Apply it intact after the T44 pin. See [the Director's call](https://github.com/JexBrobeck/spore2-snapshot/blob/72a9f078c01f49f1341bd66e413dc024aad4240a/inbox/sentinel/duet-R100.txt). No change to the T45 factory, simulation, saves or camera controls.

## T44-F1 and F2

At the former full-maintenance limit all three founders pay in full. At one unit above it they reach age 64 with reduced performance. One has sustained damage. At 255 all three die before age 64. The revised inheritance suite checks all three cases.

Run `node tests/run.js --only life-slice-1` for the quick shoreline checks. The full selection below includes all ten life suites. One completed module counts as one check regardless of its internal assertion count. The habitat module is a shared fixture, so habitat-check constructs four scenes and checks geometry accounting, shadow capacity, reset and disposal. A separate temporary runner copy gave exit 1 for an assertion, 2 for a crash, 2 for an early successful process exit without a result and 0 for a completed passing suite.

`node tests/run.js --full --only life-slice-1,t_runner_gate,t_gate_record,t_vis3d,t_t45_plant_growth,t_t45_plants_layer,t_t41_clock,t_watch_purity`

At the T44 review pin the quick selection passed 3/3, the full selection passed 20/20 with 263 checks, and all four shore-game runs passed in Chrome on the RX 550, including the installed desktop browser and two emulated phone sizes.

## T45-F5

The renderer passes an array of layer instances to createSurface via `opts.layers`. A focus change or new terrain structure detaches the old set and builds the ground layers against the new tile. Ecology changes replace the plants alone. The shared content group supplies the same relief, lighting and fog. A failing layer is disabled across surface visits for that renderer. Region registration and the continuous camera remain with Duet. The current camera shortcut still awaits focusCell.

Run `node tests/run.js --only t_vis3d,t_t45_plant_growth,t_t45_plants_layer,t_t41_clock`. All seven suites passed with 203 checks. The surface render test counts actual instanced meshes and checks ownership through entry, animation, changed cover, changed relief, portrait resize, focus change, exit and re-entry with a failing layer. It verifies release of the previous vegetation and uninterrupted frames for a separate probe.

Run `node tests/serve.js tests/v_3d_surface.js` with W and H as below. Chrome for Testing on Windows passed 27/27 checks in each run with zero page errors. The page opens the settled fixture, selects a populated tile and later checks an empty world.

| Viewport | Plants | Fungi | Layer draws | Layer triangles | Instances omitted |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1400 × 850 | 254 | 60 | 8 | 37,596 | 6 |
| 400 × 820 | 204 | 0 | 4 | 30,000 | 116 |

The factory allocates plants first. On this narrow viewport the budget was exhausted before any fungi could draw. Fungi remain in the simulation. Review the allocation with Freebuff. These counts describe one tile, with no physical phone or frame-time claim. T36 acceptance remains with the performance audit.
