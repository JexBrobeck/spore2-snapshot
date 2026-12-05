# EXEC-PARITY Stage B checkpoint · DIR-D198

Production pin `ad2db99f818259b809c398c1a9f2f6ed434d07a4`. The branch adds test harness code and evidence. The Windows runs used Node 24.23.0 and Chrome 158.0.8127.89. Case provenance records capture the actual runtime, input hashes and source hashes where the harness emitted them.

## Findings awaiting GPT classification

| ID | Observation | Evidence |
| --- | --- | --- |
| EP-B-F01 | After the scheduler returned false for an unfinished step, selecting the other body allowed the newly selected body to advance twice in the same external transaction. All 16 switch arms reproduced the overcount across both directions, both body orders, both widths, and uninterrupted and reloaded worlds. | [MR phone](pending-final-MR-400/run.log), [MR desktop](pending-final-MR-1400/run.log), [RM phone](pending-final-RM-400/run.log), [RM desktop](pending-final-RM-1400/run.log) |
| EP-B-F02 | With no Roamer on M, an ordinary step created one and advanced local Patch time. The matched split step advanced the physical counter and paid once but made zero Roamer calls. With a pre-existing Roamer, both paths advanced the Patch. | [Phone trace](first-visit-recheck-400/M-U-400-absent-split.json), [desktop trace](first-visit-clean-1400/M-U-1400-absent-split.json) |

In the MR phone M→R reload case, R moved from step 74036 to 74037 before the false return and reached 74038 after reload within the same `prepare-0` transaction. The system paid 0.70 once. [Reload trace](pending-final-MR-400/MR-400-M-switch-reload.json)

The initial M phone pair is invalid as deterministic evidence. State hashes matched at 0, 48, and 480 steps, but the native sea-level timer requested and committed an autosave in both arms, at different transaction positions. This preflight also began with a 600 bank after goals primed during load. The later controlled pairs initialized goals disabled and the bank at 300. They used a single browser event turn while keeping the production scheduler and its timing source. [Raw twin A](repeat-first/M-400-a.json), [raw twin B](repeat-first/M-400-b.json), [runner log](repeat-first/run.log)

## Commands and exit codes

Run the following from the Stage B worktree in PowerShell. Set `NODE_PATH` to the local Playwright dependency directory if needed, and set `CHROME_PATH` to the Chrome executable used for comparison. Use a fresh output directory for each arm.

```powershell
node tests/t_exec_parity_b_harness.js
$env:EP_STAGE_B_CASE = 'pending'
$env:EP_STAGE_B_RECIPE = 'MR'
$env:EP_STAGE_B_OUT = '<new evidence directory>'
New-Item -ItemType Directory $env:EP_STAGE_B_OUT
$env:W = '400'
$env:H = '850'
node tests/serve.js tests/v_exec_parity_b_played.js
$LASTEXITCODE
```

Repeat the browser command with the case, recipe, and width from each row. The height is 850 in every case.

| Case | Recipe and widths | Exit | Result |
| --- | --- | --- | --- |
| Harness controls | Node command above | 0 | Oracle, selection, reload identity, income, frame hold and source-anchor controls passed. |
| `repeat` | M, MR, RM × 400 and 1400 | 0 in all six pairs | State, RNG and attributed manual attempts matched at 0, 48, and 480 completed steps. [M phone](repeat-clean-400/run.log), [M desktop](repeat-clean-1400/run.log), [MR phone](repeat-final-MR-400/run.log), [MR desktop](repeat-final-MR-1400/run.log), [RM phone](repeat-final-RM-400/run.log), [RM desktop](repeat-final-RM-1400/run.log) |
| `pending` | MR, RM × 400 and 1400 | 1 in all four runs | All 16 switch arms hit EP-B-F01. The MR phone aggregate also includes one harness-only reload failure described below. |
| `first-visit` | M-U × 400 and 1400 | 1 each | Five checks passed and EP-B-F02 failed in each run. [Phone](first-visit-recheck-400/run.log), [desktop](first-visit-clean-1400/run.log) |
| `hold` | M × 400 and 1400 | 0 each | Real frame completions bracketed 10 and 11 held frames. Authority stayed fixed across each held frame. [Phone](hold-clean-400/run.log), [desktop](hold-clean-1400/run.log) |
| Interleaved pilot `repeat` | M × 400 | 1 per runner failure summary | The original launch retained its runner log and raw pair without a separate exit-code file. |

## Remaining qualification

The reversed-order RM arms and focused save/reload switch arms finished after the earlier handoff. Their raw traces and exit codes are included. MR phone R-held reload needs a clean live rerun for an aggregate green control. The older harness rejected two disabled-goal timer diagnostics, while replay of its raw document-1 false return and document-2 completion passed continuity and the transaction oracle. [Original reload trace](pending-final-MR-400/MR-400-R-hold-reload.json)

The 480-step unprobed terminal controls and the broader wall-time authority cases in the [Stage B protocol](../../../AI-COLLABORATION/director/inbox/EXEC-PARITY-B-PLAN.md) remain open. The checkout records observations for GPT classification.

## DIR-D204 closeout

The MR phone R-held save/reload live rerun passed with one observed false return in the first browser document and one physical completion under the same transaction ID in the replacement document. Run the pending case above with $env:EP_STAGE_B_PENDING_ARM = 'R-hold-reload'. Exit 0. [Raw trace](reload-recheck-MR-400/MR-400-R-hold-reload.json) · [Runner log](reload-recheck-MR-400/run.log)

Both RM repeatability pairs and both eight-case RM pending suites had already finished. At each width the four hold cases passed and the four switch cases reproduced EP-B-F01, including reload. [RM phone](pending-final-RM-400/run.log) · [RM desktop](pending-final-RM-1400/run.log)
