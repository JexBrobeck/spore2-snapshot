# CODEX-003 independent verification ledger

- Canonical main after fetch: `be6c61002f4231f6db05c97392319f75af8c4c7c`.
- Detached verification worktree: `C:\Projects\codex-m5-verification` at `965bcaf81f0713acadce40ea2425b73f48b77764`.
- Verified direct ancestry: main → M2 `982d5c8e8ea6a8ec21b3486eb259b872524c324e` → M3 `f20f36f8a0132b0aefb69665e06b51bb28b2a927` → M4 `188a49640f0fa012e392afed986a2ebaeac051ec` → M5. Each preceding SHA is the pairwise merge base.
- Node 24.22.3: `node tests/t_m5_geography.js` 18/18 and `node tests/t_m5_exploration.js` 17/17.
- Page batch: `node tests/run.js --full --pages --only v_smoke,v_saves,v_3d,v_3d_loss,v_3d_surface,v_boot_order`. Process-local NODE_PATH used the existing audit package directory and CHROME_PATH used installed Chrome, with `--enable-webgl --use-angle=d3d11`. Runner does not register v_boot_order in this batch; invoke it directly if needed.
- Browser batch session 35054. Initial smoke and save entries hit EPERM writing hard-coded paths `C:\tmp\smoke.png` and `C:\tmp\b53-export.txt`. Preserve these as infrastructure findings. Poll the existing session before any retry. Run only affected gates with approved access to their output paths.
- Keep benchmarks separate from browser batches and knockouts. Pending: rest of browser gate inventory, isolated knockouts, M1 disposition gaps, PERF-004 measurements, gameplay and cache checks, and reviewed M5 R2 when delivered. PERF-003 workflow dispatch remains held.

## CODEX-005 — QA-001

Original batch exited 1. Each of the eight runs aborted at artifact output with EPERM, and the runner recorded 0 completed assertions per run.

| Gate | Seconds | Failing output under C:\tmp |
| --- | ---: | --- |
| Smoke | 9.3 | smoke.png |
| Saves phone | 31.7 | b53-export.txt |
| Saves desktop | 34.2 | b53-export.txt |
| 3D phone | 14.1 | 3d-globe.png |
| Context loss | 17.6 | 3d-after-loss.png |
| 3D desktop | 14.8 | 3d-globe.png |
| Surface phone | 17.2 | 3d-surface-tile.png |
| Surface desktop | 17.7 | 3d-surface-tile.png |

QA branch: `codex/qa-001-browser-artifacts`, based on the exact M5 delivery above. Browser artifact paths now use a unique per-process directory under the system temp directory or an existing writable directory named by `BROWSER_ARTIFACT_DIR`. Browser evidence is retained. The legacy explicit `P` prefix on v_frame2 still works.

Run `node tests/t_browser_artifacts.js` to check directory isolation, paths containing spaces, file writes and rejection of traversal. Passed on Windows. Linux browser execution remains unverified.

Browser rerun session 52388. Run `node tests/run.js --full --pages --only v_smoke,v_saves,v_3d,v_3d_loss,v_3d_surface` with the browser environment above. Remaining non-page paths include the configurable knockout output (`KO_RAW`), fixture generation (`OUT`), fixture wrapping (`IN`) and optional legacy Acorn lookup fallback. For knockouts select a writable `KO_RAW` path and avoid overlap with timed rendering samples.
## CODEX-006 — Publication checkpoint

Browser batch 52388 completed with exit 0 and 164/164 checks across eight runs. See [runner output](QA-001-BROWSER-RUN.md). Check remote and working tree before selecting Publish branch in GitHub Desktop. Archive raw output and update this ledger at every meaningful checkpoint. Next independent assignment: run the excluded knockouts suite with an isolated writable KO_RAW destination.
## CODEX-007 — Portability registration and expanded page verification

- Published checkpoint `79318026cd4a4b4050636c1dc91c06bcd6c2decc` was approved for Windows verification use. Cross-platform and M5 acceptance remain pending.
- Tooling checkpoint `df56e1dfe86cc324a669303618ad80bc9df5c075`. `node tests/run.js --only t_browser_artifacts` exited 0 with 12/12 checks in 1.0 s. Linux execution pending. `wsl -l -q` reported WSL is not installed.
- Remaining registered browser gates running in session 80410 with `node tests/run.js --full --pages --only v_ --skip v_smoke,v_saves,v_3d,v_3d_loss,v_3d_surface`. Same Chrome and Playwright settings as above. Configured evidence folder basename `spore2-qa007-5bb2063e-3e97-4fe3-84d3-61c30a846a8f` under that process's sandbox temp directory. Poll and recover the raw logs and browser files before restarting any gate.
- Full-tier knockouts session 46239 remains active. Output folder basename `spore2-knockouts-5b03de3d-2171-45f0-bca2-b4a47aaf1153`. Collect raw.json and report.json if emitted. Defer timed performance work until the active workloads finish.
## CODEX-008 — Incremental verification

- Published R2 checkpoint `d88ff8b7a4c0c18e5285d2e134f28654795a34a5` approved for Windows use. Linux execution remains pending.
- Browser session 80410 still active. Five raw child logs archived under `renders/collab-001-qa007-df56e1d`. Clock 10/10, watch 2/2, and edio 22/22 passed. Site-data gate 1/2: slot-empty assertion failed, but export/import world hash matched. The test treats IndexedDB onblocked/onerror as completed deletion, so the cause remains unverified. Editor gate threw reading undefined cover at v_editor.js:33 after eleven logged PASS lines. Runner exit 1 with no completed assertion tally. Investigate placement and fixture state before classifying either as a production regression.
- M1 records reviewed. Functional/browser gates already accepted within scope. Successor PERF-002 memory lifecycle passed, standing p99 failed at 33.4 ms versus 33 ms, and an interval of 550.6 ms exceeded the 100 ms budget in the source-estimated descent window. Later visual disposition closed the screenshot campaign with partial D4, outstanding authentic D7, partial rendered-pixel foot anatomy, and an unverified physical-mobile gate. The three historical model hash mismatches remain separate. Preserve this disposition when comparing newer milestones.
- Continue polling 80410 and 46239. Archive complete raw logs, review screenshots before including them, and preserve earlier artifacts when recoverable. PERF-004 timed measurements await an idle machine.
## CODEX-009 — Persistent verification queue

| Assignment | Status | Evidence or next action |
| --- | --- | --- |
| Expanded registered page gates | In progress | 80410. Preserve raw logs and PNGs from the folder recorded below. Ground gate failed 4 assertions. |
| Full knockouts | In progress | 46239. Preserve raw.json and report.json when available. |
| QA-002 site-data clear | In progress | Original failure preserved. Instrumented M5 and main each passed 2/2 with successful IndexedDB deletion, four empty slots, and matching export/import hashes. Reopened localStorage contained only pl-welcomed. The original deletion outcome is unknown. |
| QA-003 editor cover read | In progress | M5 reproduced after eleven logged passes. The planet existed and its animals array was empty, so animals[0] was undefined. The old test assumes an animal without installing a fixture. Compare identical gate source on main and M4 before correcting setup. |
| Main/M4 baseline probes | In progress | 49338. M4 detached at 188a49640f0fa012e392afed986a2ebaeac051ec. Main at be6c61002f4231f6db05c97392319f75af8c4c7c. |
| Boot-order and integrated gameplay | Pending | Run boot-order directly on M5. Exercise representative desktop and phone workflows. |
| M1 gap register | In progress | Preserve prior evidence dispositions below. Verify applicability by revision and finish criteria mapping. |
| PERF-004 M4/M5 comparison | Blocked | Wait for competing workloads to finish before collecting timed samples. |
| Linux QA-001 | Awaiting external dependency | WSL is absent. No Linux runner was available locally. |
| Successor delivery and integration rehearsal | Pending | Refresh refs periodically. Rehearse only after dependencies and supported revisions are established. |

Reproduce probes with `$env:QA_GATE='v_gate53'` or `'v_editor'` and `node tests/serve.js <absolute-path-to-probe-page-gates.js>` in the revision under test. Use the Windows Chrome settings recorded below. The evidence probe observes deletion events and records planet state. For baseline editor runs it captures legacy hard-coded screenshots in memory to bypass the artifact path failure without editing the baseline test.
## Ground, story and editor baseline update

- M4 reproduced the same four ground failures (3/7) and the story animal tap miss (16/17) as M5. Main comparison continues in 97348. Neither failure was introduced by M5. Story recorded a successful plant tap while the animal tap produced no ground hit. Exact cause still under investigation.
- QA-003 reproduced on canonical main, M4 and M5 with no animals in the initialized starting world. The Codex test now imports the existing settled fixture immediately before the organism-card portion and requires an animal with positive tile coverage. On M5 `node tests/serve.js tests/v_editor.js` exited 0, 12/12, no page errors, and opened the editor for Krill from the organism card.
- QA-002 M4 probe passed 2/2, deletion event success, identical round-trip hash, and only pl-welcomed in localStorage. Original failure remains intermittent and unclassified.
- M5 direct boot session 76367: phone 17/17, no page errors, 3424 ms readiness. Desktop still running at this checkpoint. 80410 and 46239 still active. Archive completed logs after collecting remaining output.
## QA-004 and QA-005 root cause checkpoint

- Session 80410 finished with exit 1, 30/35 runs green, 330 passing and 6 failing assertions. Editor and stepclock threw without completed tallies. Stepclock timed out clicking hidden `#creative` at v_stepclock.js:14. All four requested screenshots were moved into the evidence archive after completion. The sandbox temp root disappeared after process exit. Some raw logs and screenshots could not be recovered. Use a durable workspace artifact location for subsequent runs.
- QA-004 and QA-005 both reproduced on main and M4. QA-004 phone diagnostics found zero forest tiles and selected tile -1. `Ground.draw` returns without a count for a negative tile. Loading the existing mature fixture selected land tile 4323, biome 8, with 486 candidate forest tiles. Navigation entered close and ground, drew 25 items, and passed 7/7 on M5 with no page errors.
- QA-005 phone diagnostics showed all six planned animal clicks outside the viewport (x 459 or x -61 to -52 at width 400). The plant click targeted the map and opened its lineage. The Codex test now checks visibility and current hit data, then requires matching hit kind and card identity. M5 phone passed 17/17, including animal 16 and plant 6. Desktop rerun 74943 pending.
- M5 boot-order completed 17/17 at each viewport, exit 0 and zero page errors. Readiness observations were 3424 ms phone and 2945 ms desktop. QA-002 stays open as intermittent. QA-003 correction approved independently.
- Poll 74943 and 46239 next. Knockouts still competes for CPU. Once complete, secure its evidence and run the M4/M5 benchmark on exact pinned worktrees with a durable result directory. Stepclock investigation and integrated playtesting remain queued.
## Consolidated verification update

- QA-005 corrected desktop also passed 17/17, exit 0, zero page errors, with the same animal 16 and plant 6 card results as the phone run.
- Full knockouts 46239 completed approximately 1753 s, exit 1. Console captured assertion failures and the platform truncated the output. The final sandbox directory vanished on exit. Preserved the available console excerpt and raw rows for seeds 1, 2, 4, and 5. Do not infer total passing or failing counts from the excerpt.
- Stepclock setup now dismisses the welcome overlay and opens Powers before toggling Creative through its normal control. Full assertions ran, 7/8, exit 1, no page errors. The half-step leaves calendar/bank untouched assertion remains open; completion and 24-step comparison passed. Do not classify this as the original hidden-button timeout.
- PERF-004 standing comparison running in session 69190, sequential M4 then M5 on an otherwise idle test machine. Probe uses the same paused settled fixture and 1400x850 Chrome profile, 2.5 s warm-up and three 5 s samples per scene. Raw logs write to the evidence folder; continue with dynamic navigation and texture/GPU attribution after verifying the standing data.
## PERF-004 standing results

Session 69190 completed both revisions, 12 samples each, and wrote durable logs. Report and raw samples are under `renders/collab-001-qa007-df56e1d`. The paused 5 FPS cloud result did not reproduce. Next: dynamic measurements and integrated gameplay on the pinned revisions, along with stepclock half-step diagnosis and QA-002 investigation.
## CODEX-010 checkpoint

Story coverage and clock gate corrections verified, canonical K2 reproduced, and paired dynamic runs finished. See `renders/collab-001-qa007-df56e1d/CODEX-010-FINDINGS.md` and adjacent raw artifacts. Keep QA-002 and MODEL-001 open. Next work: attribute cold-system and descent stalls, choose an authentic multi-planet fixture, exercise actual controls and organism observation, and target additional knockout expectations before considering any full rerun.
## Spending, cold profiling and multi-planet follow-up

Spending diagnostic corrected with 5/5 focused checks and original malformed evidence retained. Canonical K5 reproduced all three failures with durable five-seed evidence. Profiled M5 identified the geography pixel-generation CPU subtree, and observed normal breadcrumb/card switching plus home 3D reentry passed 7/7 at both viewports. See `renders/collab-001-qa007-df56e1d/QA-FOLLOWUP.md`. Continue targeted knockout reproduction, timeline-level cold-stall attribution and 3D switching with cache identity/resource lifecycle. QA-002 remains intermittent.
## Active 3D and texture verification

Cold canvas double-tap reproduced an input failure on both viewport sizes. Desktop instrumentation measured synchronous initialization retry delay. Warm switching passed 6/6 each viewport, and the controlled texture probe passed 6/6 with stable counters. Canonical K3 reproduced the M5 failure. See `renders/collab-001-qa007-df56e1d/ACTIVE-3D-SWITCH-FINDINGS.md`. Continue descent attribution and organism observation gameplay with actual inputs. Keep cold and warm results separate, and retain QA-002 as intermittent.
