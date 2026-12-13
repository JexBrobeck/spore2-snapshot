# CLAUDE-R364 part 3: production-page mode for the UX01 probes, and the desktop registrations

## Production page (Q empty)

`tests/serve.js` takes the query string in `Q`: unset means `?nostart`, empty means the plain page, which is the
production page, and any other value is appended as a path. Each UX01 probe was run once with `Q` empty at 430x932 on
`21de97c5` (the head after part 1), failures kept.

| Probe | Q empty, 430x932 |
|---|---|
| `tests/v_ux01_f3_viewfill.js` | 19 passed, 0 failed |
| `tests/v_ux01_f5_short_stage.js` | 15 passed, 0 failed |
| `tests/v_ux01_f6_f7.js` | 8 passed, 0 failed |
| `tests/v_ux01_short_stage_integration.js` | 13 passed, 0 failed |
| `tests/v_ux01b_f1_plant_pick.js` (first run) | 25 passed, 2 failed (log: `evidence/f1-Qempty.log` is the rerun) |

The two failures were in the probe, not the game: the second-tap case asked the trunk, which sits on the edge where the
plant in front overlaps the tree, for "the frontmost plant" and compared that with the pick. Both pictures sway, so a
point on that edge changes hands between the frame that measured it and the frame that was tapped. The case now asks the
crown centre, deeper inside the tree's own paint, and requires the same plant: `tests/v_ux01b_f1_plant_pick.js`
**27 passed, 0 failed, 0 skipped** at `Q` empty, 430x932, and the same 27 at the earlier pin form. The edge itself is still
covered by the overlap case, which passes.

Library and production pages both answer all 27 checks now.

## Desktop registrations

`tests/run.js` registers `ls_journal` and `ls_authority_scope` at the desktop size (`D`, 1400x850) beside the phone runs,
so LIMITATIONS v7 L7-19 can close. Each was run once at 1400x850 on `21de97c5`: `ls_journal` **18 passed, 0 failed**,
`ls_authority_scope` **13 passed, 0 failed**, no page errors.
