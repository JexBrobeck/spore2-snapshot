# Git source inventory

Pinned from refreshed local Git objects on 2026-12-02. Scope is the stated comparison base, which can diverge from the target. Source paths are changed from its merge base. These inventories measure file overlap, not API compatibility.

## Canonical

Target `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Immediate parents `be6c61002f4231f6db05c97392319f75af8c4c7c e440d68100ebfb1e0fc261e2c9c391b18e471808`. Comparison base `be6c61002f4231f6db05c97392319f75af8c4c7c`. Merge base `be6c61002f4231f6db05c97392319f75af8c4c7c`.

Gate (1) `.github/workflows/perf-003-attribution.yml`.

## BOOT-001

Target `860d341fd8652eb2624597f12927386c6b363777`. Immediate parents `fa36209846e03dff3b0516dd4d3d938a73d75b14`. Comparison base `58f351bc97bb03850b090d2465193522b98e5d15`. Merge base `58f351bc97bb03850b090d2465193522b98e5d15`.

Source (2) `index.html`, `loop.js`.

Gate (1) `tests/v_boot_order.js`.

Archive files 1.

## VISUAL-001 renderer

Target `6d6bc3e837ba9b53eb7eaa59c3dde7f6e15ea2b4`. Immediate parents `b925ab5467686f14d3790be8036196411cfb97c7`. Comparison base `c065332a3d7a9239096b6bbb88c66a3c1ce701ae`. Merge base `c065332a3d7a9239096b6bbb88c66a3c1ce701ae`.

Source (7) `closeview.js`, `index.html`, `input.js`, `vendor/three/three.module.min.js`, `vis3d-core.js`, `vis3d-loader.js`, `vis3d.js`.

Gate (4) `tests/run.js`, `tests/t_vis3d.js`, `tests/v_3d.js`, `tests/v_3d_loss.js`.

Archive files 1.

Other files 1.

## VISUAL-001 final gate

Target `2e77342d009d7fbc151662ba6df380f97c47cb07`. Immediate parents `24ce280903d707cf2a9ac5d199bcb5673865bac0`. Comparison base `24ce280903d707cf2a9ac5d199bcb5673865bac0`. Merge base `24ce280903d707cf2a9ac5d199bcb5673865bac0`.

Source (1) `frame.css`.

Gate (1) `tests/v_3d.js`.

## VISUAL-002 M1

Target `2caed7592d12c417c87a0affb346bd037c8e2f56`. Immediate parents `9f2b300fec046f6f6c82b83140e1c96d08c262cf`. Comparison base `6d6bc3e837ba9b53eb7eaa59c3dde7f6e15ea2b4`. Merge base `6d6bc3e837ba9b53eb7eaa59c3dde7f6e15ea2b4`.

Source (9) `frame.css`, `index.html`, `surface-sheet.html`, `vis3d-frame-record.js`, `vis3d-loader.js`, `vis3d-models.js`, `vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (11) `tests/rendered-frame.js`, `tests/run.js`, `tests/runner-gate.js`, `tests/serve.js`, `tests/t_rendered_frame.js`, `tests/t_runner_gate.js`, `tests/t_vis3d_surface.js`, `tests/t_vis3d_surface_render.js`, `tests/v_3d.js`, `tests/v_3d_loss.js`, `tests/v_3d_surface.js`.

Archive files 28.

## M1 + BOOT successor

Target `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Immediate parents `a081acd97a6fdb97b3968f7c0831141622c1d9c3 860d341fd8652eb2624597f12927386c6b363777`. Comparison base `2caed7592d12c417c87a0affb346bd037c8e2f56`. Merge base `2caed7592d12c417c87a0affb346bd037c8e2f56`.

Source (2) `index.html`, `loop.js`.

Gate (1) `tests/v_boot_order.js`.

Archive files 72.

## VISUAL-003 M2

Target `982d5c8e8ea6a8ec21b3486eb259b872524c324e`. Immediate parents `e27d659d3b418e7bc1af09fb98aa5141d51b4112`. Comparison base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Merge base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`.

Source (7) `frame.css`, `frame.js`, `index.html`, `presentation.js`, `render.js`, `vis3d-loader.js`, `vis3d.js`.

Gate (6) `tests/run.js`, `tests/t_identity_roundtrip.js`, `tests/t_lifecycle_populated.js`, `tests/t_orbit_cycle.js`, `tests/t_presentation.js`, `tests/v_locked_orbit.js`.

Archive files 41.

## VISUAL-004 M3

Target `f20f36f8a0132b0aefb69665e06b51bb28b2a927`. Immediate parents `457afd671e8d44aad956acf15b0fc28b42256a12`. Comparison base `982d5c8e8ea6a8ec21b3486eb259b872524c324e`. Merge base `982d5c8e8ea6a8ec21b3486eb259b872524c324e`.

Source (7) `frame.css`, `frame.js`, `vis3d-frame-record.js`, `vis3d-loader.js`, `vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (3) `tests/run.js`, `tests/t_m3_visuals.js`, `tests/t_m3r2_biology.js`.

Archive files 9.

## VISUAL-005 M4

Target `188a49640f0fa012e392afed986a2ebaeac051ec`. Immediate parents `1c980b4d486c1e70a06de35756646829c0639580`. Comparison base `f20f36f8a0132b0aefb69665e06b51bb28b2a927`. Merge base `f20f36f8a0132b0aefb69665e06b51bb28b2a927`.

Source (5) `frame.css`, `frame.js`, `presentation.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (2) `tests/run.js`, `tests/t_m4_immersion.js`.

Archive files 11.

## VISUAL-006 M5

Target `13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2`. Immediate parents `1c70c8a993bc367e615ec8515c72dbc06253ef68`. Comparison base `188a49640f0fa012e392afed986a2ebaeac051ec`. Merge base `188a49640f0fa012e392afed986a2ebaeac051ec`.

Source (15) `frame.css`, `frame.js`, `index.html`, `input.js`, `presentation.js`, `render.js`, `vis3d-cache.js`, `vis3d-geo-worker.js`, `vis3d-geo.js`, `vis3d-loader.js`, `vis3d-models.js`, `vis3d-nav.js`, `vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (7) `tests/rendered-frame.js`, `tests/run.js`, `tests/t_m5_exploration.js`, `tests/t_m5_geography.js`, `tests/t_m5r2.js`, `tests/t_m5r3.js`, `tests/t_rendered_frame.js`.

Archive files 30.

## Living Atlas R3

Target `810af9c3d999968911fcbd886d040f8771bbeb72`. Immediate parents `a9146b42ea51b878fccf88e8eaf04deba62fa248`. Comparison base `a9146b42ea51b878fccf88e8eaf04deba62fa248`. Merge base `a9146b42ea51b878fccf88e8eaf04deba62fa248`.

Source (3) `frame.css`, `frame.js`, `view.js`.

Gate (2) `tests/t_visual005_r2.js`, `tests/v_visual005_r3.js`.

Archive files 6.

## M6 spike 0

Target `0e58607da5ad399f8e8692099e3d1074bc7ee3ed`. Immediate parents `a5a0ad6ea47c539c2092d6c227048f148e623558 13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `be6c61002f4231f6db05c97392319f75af8c4c7c`.

Source (21) `frame.css`, `frame.js`, `index.html`, `input.js`, `presentation.js`, `render.js`, `spike0/bench.js`, `spike0/index.html`, `spike0/residency.js`, `spike0/town-audit.js`, `spike0/world.js`, `vis3d-cache.js`, `vis3d-frame-record.js`, `vis3d-geo-worker.js`, `vis3d-geo.js`, `vis3d-loader.js`, `vis3d-models.js`, `vis3d-nav.js`, `vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (16) `tests/rendered-frame.js`, `tests/run.js`, `tests/t_identity_roundtrip.js`, `tests/t_lifecycle_populated.js`, `tests/t_m3_visuals.js`, `tests/t_m3r2_biology.js`, `tests/t_m4_immersion.js`, `tests/t_m5_exploration.js`, `tests/t_m5_geography.js`, `tests/t_m5r2.js`, `tests/t_m5r3.js`, `tests/t_m6_spike0.js`, `tests/t_orbit_cycle.js`, `tests/t_presentation.js`, `tests/t_rendered_frame.js`, `tests/v_locked_orbit.js`.

Archive files 71.

Other files 1.

## M6 spike 1

Target `ee3d925c02778514c01f4d7f5513443b5d585ba0`. Immediate parents `0e90218a2175430b85eed11298b9af3cc43d5c53`. Comparison base `0e58607da5ad399f8e8692099e3d1074bc7ee3ed`. Merge base `0e58607da5ad399f8e8692099e3d1074bc7ee3ed`.

Source (6) `spike1/bench.js`, `spike1/budget.js`, `spike1/content.js`, `spike1/index.html`, `spike1/lod.js`, `spike1/present.js`.

Gate (1) `tests/t_m6_spike1.js`.

Archive files 3.

Other files 11.

## M6 spike 2

Target `82c33dd828efb957d33e2e9e399a434f36539a12`. Immediate parents `18a4256a5754fbd09f671aeead7b07f5e1485ba2`. Comparison base `ee3d925c02778514c01f4d7f5513443b5d585ba0`. Merge base `ee3d925c02778514c01f4d7f5513443b5d585ba0`.

Source (11) `spike1/present.js`, `spike2/collide.js`, `spike2/crownplan.js`, `spike2/crowns.js`, `spike2/index.html`, `spike2/patchres.js`, `spike2/planet.js`, `spike2/pop3d.js`, `spike2/scene.js`, `spike2/storage.js`, `spike2/terrain.js`.

Gate (3) `tests/bench_spike2_r2.js`, `tests/t_m6_spike2.js`, `tests/t_m6_spike2_r3.js`.

Archive files 4.

Other files 55.

## M6 scale

Target `2358ab31d3f272845286ccb60cb6a85f4cf4d496`. Immediate parents `45691fe7c7158863aee9dbb77e6224d312b81257`. Comparison base `82c33dd828efb957d33e2e9e399a434f36539a12`. Merge base `82c33dd828efb957d33e2e9e399a434f36539a12`.

Source (13) `spike2/distribute.js`, `spike2/fidelity-report.js`, `spike2/fixtures.js`, `spike2/live/index.html`, `spike2/live/main.js`, `spike2/ownership-report.js`, `spike2/planet.js`, `spike2/radius-study.js`, `spike2/representative.js`, `spike2/sampling-report.js`, `spike2/sampling.js`, `spike2/scale.js`, `spike2/stream.js`.

Gate (9) `tests/t_m6_spike2_5_distribute.js`, `tests/t_m6_spike2_5_fixtures.js`, `tests/t_m6_spike2_5_habitat.js`, `tests/t_m6_spike2_5_ownership.js`, `tests/t_m6_spike2_5_representative.js`, `tests/t_m6_spike2_5_representative_r4.js`, `tests/t_m6_spike2_5_sampling.js`, `tests/t_m6_spike2_5_scale.js`, `tests/t_m6_spike2_5_stream.js`.

Archive files 192.

Other files 7.

## M6 frozen verifier

Target `b27450c9613821fc864092cb756d354a7c83bf27`. Immediate parents `7de921b0ad34583686d985f836f1c535528e0f65`. Comparison base `2358ab31d3f272845286ccb60cb6a85f4cf4d496`. Merge base `b27450c9613821fc864092cb756d354a7c83bf27`.

## M6 R3.1

Target `d08d5b1df2672049b90375ad86343599c57ffa41`. Immediate parents `6aeace783e5c818912520c4eab08af07221e3805`. Comparison base `b27450c9613821fc864092cb756d354a7c83bf27`. Merge base `b27450c9613821fc864092cb756d354a7c83bf27`.

Source (3) `spike2/edge-continuity.js`, `spike2/live/index.html`, `spike2/live/main.js`.

Gate (3) `tests/t_m6_edge01_continuity.js`, `tests/t_m6_edge01_continuity_r2.js`, `tests/t_m6_edge01_continuity_r3.js`.

Archive files 22.

## M6-REP-01

Target `c3dabc9172a9cb0662c2fded9e6e669fe8f93c98`. Immediate parents `6053228522c769992a4e4902888c6adcc9fa1c01`. Comparison base `d08d5b1df2672049b90375ad86343599c57ffa41`. Merge base `d08d5b1df2672049b90375ad86343599c57ffa41`.

Source (3) `spike2/live/index.html`, `spike2/live/main.js`, `spike2/stable-anchors.js`.

Gate (4) `tests/t_m6_rep01_anchors.js`, `tests/t_m6_rep01_anchors_r2.js`, `tests/t_m6_rep01_anchors_r3.js`, `tests/t_m6_rep01_anchors_r4.js`.

Archive files 38.

## AOD-002 delivery

Target `d14fe9545d6a9e8422b0e58719be487a642eeb71`. Immediate parents `eefd5fe3fb4f6012eadf85dde744641482562ca0`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `be6c61002f4231f6db05c97392319f75af8c4c7c`.

Source (62) `frame.css`, `frame.js`, `index.html`, `input.js`, `presentation.js`, `render.js`, `spike0/bench.js`, `spike0/index.html`, `spike0/residency.js`, `spike0/town-audit.js`, `spike0/world.js`, `spike1/bench.js`, `spike1/budget.js`, `spike1/content.js`, `spike1/index.html`, `spike1/lod.js`, `spike1/present.js`, `spike2/collide.js`, `spike2/crownplan.js`, `spike2/crowns.js`, `spike2/distribute.js`, `spike2/edge-continuity.js`, `spike2/fidelity-report.js`, `spike2/fixtures.js`, `spike2/index.html`, `spike2/live/index.html`, `spike2/live/main.js`, `spike2/ownership-report.js`, `spike2/patchres.js`, `spike2/planet.js`, `spike2/pop3d.js`, `spike2/procedural/animation.js`, `spike2/procedural/budget.js`, `spike2/procedural/camera.js`, `spike2/procedural/fauna.js`, `spike2/procedural/flora.js`, `spike2/procedural/fungi.js`, `spike2/procedural/hud.js`, `spike2/procedural/index.html`, `spike2/procedural/lab.js`, `spike2/procedural/materials.js`, `spike2/procedural/settlement.js`, `spike2/procedural/tilestream.js`, `spike2/radius-study.js`, `spike2/representative.js`, `spike2/sampling-report.js`, `spike2/sampling.js`, `spike2/scale.js`, `spike2/scene.js`, `spike2/storage.js`, `spike2/stream.js`, `spike2/terrain.js`, `vis3d-cache.js`, `vis3d-frame-record.js`, `vis3d-geo-worker.js`, `vis3d-geo.js`, `vis3d-loader.js`, `vis3d-models.js`, `vis3d-nav.js`, `vis3d-surface-core.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (39) `spike2/procedural/lab-exports.test.mjs`, `tests/bench_spike2_r2.js`, `tests/rendered-frame.js`, `tests/run.js`, `tests/t_aod_camera.js`, `tests/t_aod_fauna.js`, `tests/t_aod_flora.js`, `tests/t_aod_fungi.js`, `tests/t_aod_settlement.js`, `tests/t_aod_tilestream.js`, `tests/t_identity_roundtrip.js`, `tests/t_lifecycle_populated.js`, `tests/t_m3_visuals.js`, `tests/t_m3r2_biology.js`, `tests/t_m4_immersion.js`, `tests/t_m5_exploration.js`, `tests/t_m5_geography.js`, `tests/t_m5r2.js`, `tests/t_m5r3.js`, `tests/t_m6_edge01_continuity.js`, `tests/t_m6_edge01_continuity_r2.js`, `tests/t_m6_edge01_continuity_r3.js`, `tests/t_m6_spike0.js`, `tests/t_m6_spike1.js`, `tests/t_m6_spike2.js`, `tests/t_m6_spike2_5_distribute.js`, `tests/t_m6_spike2_5_fixtures.js`, `tests/t_m6_spike2_5_habitat.js`, `tests/t_m6_spike2_5_ownership.js`, `tests/t_m6_spike2_5_representative.js`, `tests/t_m6_spike2_5_representative_r4.js`, `tests/t_m6_spike2_5_sampling.js`, `tests/t_m6_spike2_5_scale.js`, `tests/t_m6_spike2_5_stream.js`, `tests/t_m6_spike2_r3.js`, `tests/t_orbit_cycle.js`, `tests/t_presentation.js`, `tests/t_rendered_frame.js`, `tests/v_locked_orbit.js`.

Archive files 258.

Other files 74.

## AOD-002 drawable

Target `fd3deb75bab3c028383d26e2addcf6f3b5860ce4`. Immediate parents `d14fe9545d6a9e8422b0e58719be487a642eeb71`. Comparison base `d14fe9545d6a9e8422b0e58719be487a642eeb71`. Merge base `d14fe9545d6a9e8422b0e58719be487a642eeb71`.

Source (8) `spike2/procedural/animation.js`, `spike2/procedural/flora.js`, `spike2/procedural/fungi.js`, `spike2/procedural/index.html`, `spike2/procedural/lab.js`, `spike2/procedural/rig.js`, `spike2/procedural/settlement.js`, `spike2/procedural/tilestream.js`.

Gate (5) `tests/t_aod_flora.js`, `tests/t_aod_fungi.js`, `tests/t_aod_rig.js`, `tests/t_aod_settlement.js`, `tests/t_aod_tilestream.js`.

Other files 1.

## AOD-001/surfaces plus WP-03c R2

Target `15906d9d6eabf4a82be04e2616980b7f793bd9ab`. Immediate parents `1e8abe8f3c8467dd4f1386da0ab44b205e76d0f1`. Comparison base `d08d5b1df2672049b90375ad86343599c57ffa41`. Merge base `d08d5b1df2672049b90375ad86343599c57ffa41`.

Source (16) `spike2/live/main.js`, `spike2/procedural/animation.js`, `spike2/procedural/budget.js`, `spike2/procedural/camera.js`, `spike2/procedural/fauna-body.js`, `spike2/procedural/fauna-record.js`, `spike2/procedural/fauna.js`, `spike2/procedural/flora.js`, `spike2/procedural/fungi.js`, `spike2/procedural/hud.js`, `spike2/procedural/index.html`, `spike2/procedural/lab.js`, `spike2/procedural/materials.js`, `spike2/procedural/rig.js`, `spike2/procedural/settlement.js`, `spike2/procedural/tilestream.js`.

Gate (12) `spike2/procedural/lab-exports.test.mjs`, `tests/t_aod_camera.js`, `tests/t_aod_fauna.js`, `tests/t_aod_fauna_live.js`, `tests/t_aod_flora.js`, `tests/t_aod_flora_budget.js`, `tests/t_aod_fungi.js`, `tests/t_aod_rig.js`, `tests/t_aod_settlement.js`, `tests/t_aod_tilestream.js`, `tests/t_aod_winding.js`, `tests/t_wp03b_fungi.js`.

Archive files 34.

Other files 1.

## WP-03c R3

Target `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060`. Immediate parents `5ba581b50c8db810eac9078694a12aaa48c8c68d`. Comparison base `15906d9d6eabf4a82be04e2616980b7f793bd9ab`. Merge base `15906d9d6eabf4a82be04e2616980b7f793bd9ab`.

Source (3) `spike2/live/main.js`, `spike2/procedural/fauna-body.js`, `spike2/procedural/fauna-record.js`.

Gate (2) `spike2/procedural/wp03c-r3.test.mjs`, `tests/t_aod_fauna_live.js`.

Archive files 28.

## WP-03c R4

Target `8e5c3897be54ff372627a2713055876926bcd64a`. Immediate parents `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060`. Comparison base `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060`. Merge base `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060`.

Source (7) `spike2/live/main.js`, `spike2/procedural/fauna-budget.js`, `spike2/procedural/fauna-habitat.js`, `spike2/procedural/fauna-inspect.js`, `spike2/procedural/fauna-record.js`, `tools/fauna-evidence/capture.mjs`, `tools/fauna-evidence/hash-evidence.mjs`.

Gate (1) `spike2/procedural/wp03c-r4.test.mjs`.

Archive files 2.

## WP-03c R5

Target `18b5653d98a795f42f05fce1af07d10721cec16f`. Immediate parents `0124dd5454468ad6098e8aa77cae3c484e9a8903`. Comparison base `8e5c3897be54ff372627a2713055876926bcd64a`. Merge base `8e5c3897be54ff372627a2713055876926bcd64a`.

Source (6) `spike2/live/main.js`, `spike2/procedural/fauna-body.js`, `spike2/procedural/fauna-habitat.js`, `spike2/procedural/fauna-inspect.js`, `spike2/procedural/fauna-record.js`, `spike2/procedural/fauna.js`.

Gate (1) `spike2/procedural/wp03c-r5.test.mjs`.

Archive files 17.

Other files 1.

## PERF terrain-identity line

Target `a9d75b924e6602fe9e5c09b7ac4ebace2fd5674b`. Immediate parents `b4b2a01822efa300b3c4b61203f8ced77a97c62f`. Comparison base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Merge base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`.

Source (1) `vis3d-surface.js`.

Gate (2) `tests/run.js`, `tests/t_terrain_identity.js`.

Archive files 24.

## PERF Candidate 1

Target `f8f443652e3b893576cba68ce5b07a4062549b4f`. Immediate parents `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Comparison base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Merge base `2b21e91bb0c05656c61cf00b2b518e388a6a0550`.

Source (3) `vis3d-loader.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (1) `tests/t_closeup_geometry_reuse.mjs`.

## PERF Candidate 2 corrected

Target `857332b23fdb8a6b0d64a71ff5006e55fa115dd0`. Immediate parents `a3337ea66bc3cc9daebe86e10d4ca470ed2b99c9`. Comparison base `f8f443652e3b893576cba68ce5b07a4062549b4f`. Merge base `f8f443652e3b893576cba68ce5b07a4062549b4f`.

Source (2) `vis3d-surface.js`, `vis3d.js`.

Gate (1) `tests/t_closeup_geometry_reuse.mjs`.

Archive files 28.

## PERF Candidate 3 diagnostic

Target `b7795f2f70c61cc01f31134c22690dde701fa5e6`. Immediate parents `318e524a8afec0f6492b125a8e114973981197b8`. Comparison base `857332b23fdb8a6b0d64a71ff5006e55fa115dd0`. Merge base `857332b23fdb8a6b0d64a71ff5006e55fa115dd0`.

Archive files 197.

## PERF Candidate 4

Target `9a2bdc8eb153923cdee5e6c81774c8058256353f`. Immediate parents `318e524a8afec0f6492b125a8e114973981197b8`. Comparison base `857332b23fdb8a6b0d64a71ff5006e55fa115dd0`. Merge base `857332b23fdb8a6b0d64a71ff5006e55fa115dd0`.

Source (3) `vis3d-shader-readiness.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (2) `tests/t_closeup_geometry_reuse.mjs`, `tests/t_closeup_shader_readiness.mjs`.

Archive files 93.

## PERF Candidate 5

Target `dac73bb7f279e900d7db841d4ed2dd69589c78ef`. Immediate parents `bc569549883e598402ba7677f054d4bab542e863`. Comparison base `9a2bdc8eb153923cdee5e6c81774c8058256353f`. Merge base `9a2bdc8eb153923cdee5e6c81774c8058256353f`.

Source (3) `vis3d-models.js`, `vis3d-surface.js`, `vis3d.js`.

Gate (2) `tests/t_closeup_construction.mjs`, `tests/t_closeup_geometry_reuse.mjs`.

Archive files 143.

## PERF Candidate 6 checkpoint

Target `bdee60ff5016fcdbda4f1fb33051a7af7f27db60`. Immediate parents `dac73bb7f279e900d7db841d4ed2dd69589c78ef`. Comparison base `dac73bb7f279e900d7db841d4ed2dd69589c78ef`. Merge base `dac73bb7f279e900d7db841d4ed2dd69589c78ef`.

Source (2) `vis3d-loader.js`, `vis3d-shader-readiness.js`.

Gate (1) `tests/t_closeup_shader_readiness.mjs`.

Archive files 6.

## ENV-001

Target `4427a6b22d1a9976ce71955764d0af7ac42e8f71`. Immediate parents `ba9f80263185792a677cde58853a2456cfb16631`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

Gate (9) `tests/page-environment.js`, `tests/planted-verdict.js`, `tests/run.js`, `tests/serve.js`, `tests/static-page-handler.js`, `tests/t_aggregate_integrity.node.cjs`, `tests/t_page_environment.js`, `tests/t_planted_verdict.node.cjs`, `tests/t_static_page_handler.node.cjs`.

Archive files 13.

## Persistence R1

Target `9fc50d027d0d5551da096514e1291275f915f4d1`. Immediate parents `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

Archive files 7.

## Persistence R2

Target `48e0e7250ff97effac6657ec0fda0ec53c810173`. Immediate parents `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

Archive files 10.

## Persistence R3

Target `2f4ec70babde8c58ddf6e5a6dac229b9e84b82cc`. Immediate parents `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

Archive files 18.

## Persistence R4

Target `ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f`. Immediate parents `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Comparison base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Merge base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

Archive files 13.
