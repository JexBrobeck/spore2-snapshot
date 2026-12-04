# FD-VER-01 full-tier suite inventory

The fresh section contains 28 completed suites with 503 passing checks and 16 failed checks. Tests ran at 9c17548 using the canonical full-tier manifest. Earlier checks were carried forward only where the game and tests on the merge are byte-identical to the qualified candidate.

| Suite | Result | Evidence |
|---|---|---|
| t_loadorder | PASS | Carried forward from the exact qualified game and test source. |
| t_runner_gate | PASS | Carried forward from the exact qualified game and test source. |
| t_rendered_frame | PASS | Carried forward from the exact qualified game and test source. |
| t_saves_model | PASS | Carried forward from the exact qualified game and test source. |
| t_determinism | PASS | Carried forward from the exact qualified game and test source. |
| t_health | PASS | Carried forward from the exact qualified game and test source. |
| t_climate | PASS | Carried forward from the exact qualified game and test source. |
| t_icesea | PASS | Carried forward from the exact qualified game and test source. |
| ref_planets | PASS | Carried forward from the exact qualified game and test source. |
| knockouts | FAIL | 30 passed, 16 failed; exit 1 |
| t_slices | PASS | 6 passed, 0 failed; exit 0 |
| t_ledger | PASS | 23 passed, 0 failed; exit 0 |
| t_peoples | PASS | 6 passed, 0 failed; exit 0 |
| t_herds | FAIL | Carried forward inherited BASELINE-001 assertion. Expected 1738def7c7ddf5d5, measured 58b00dc47b11db82. |
| t_knowhow | FAIL | Carried forward inherited BASELINE-001 assertion. Expected 1738def7c7ddf5d5, measured 58b00dc47b11db82. |
| t_succession | PASS | 10 passed, 0 failed; exit 0 |
| t_towns | FAIL | Carried forward inherited BASELINE-001 assertion. Expected 1738def7c7ddf5d5, measured 58b00dc47b11db82. |
| t_shape | PASS | 13 passed, 0 failed; exit 0 |
| t_spread | PASS | 10 passed, 0 failed; exit 0 |
| t_wars | PASS | 15 passed, 0 failed; exit 0 |
| t_tellings | PASS | 14 passed, 0 failed; exit 0 |
| t_tongues | PASS | 17 passed, 0 failed; exit 0 |
| t_folk | PASS | 12 passed, 0 failed; exit 0 |
| t_diplomacy2 | PASS | 6 passed, 0 failed; exit 0 |
| t_names | PASS | 7 passed, 0 failed; exit 0 |
| t_beliefs2 | PASS | 9 passed, 0 failed; exit 0 |
| t_halfsteps | PASS | 5 passed, 0 failed; exit 0 |
| t_victory | PASS | 3 passed, 0 failed; exit 0 |
| t_talk | PASS | 5 passed, 0 failed; exit 0 |
| t_pace_wars | PASS | 4 passed, 0 failed; exit 0 |
| t_mind | PASS | 4 passed, 0 failed; exit 0 |
| t_lineage | PASS | 19 passed, 0 failed; exit 0 |
| t_lineage_fate | PASS | 33 passed, 0 failed; exit 0 |
| t_lost_lines | PASS | 26 passed, 0 failed; exit 0 |
| t_extinct_cause | PASS | 79 passed, 0 failed; exit 0 |
| t_tomb | PASS | 43 passed, 0 failed; exit 0 |
| t_env | PASS | 4 passed, 0 failed; exit 0 |
| t_vis3d | PASS | 36 passed, 0 failed; exit 0 |
| t_vis3d_surface | PASS | 54 passed, 0 failed; exit 0 |
| t_vis3d_surface_render | PASS | 10 passed, 0 failed; exit 0 |
