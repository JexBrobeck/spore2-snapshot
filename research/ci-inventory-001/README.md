# research/ci-inventory-001 — diagnostic probes

Evidence and diagnostic scripts only. No registered test, production file, CI workflow, layout-shell branch or integration branch is modified by anything in this folder.

Pins these probes are written against:

| name | sha |
| --- | --- |
| main | `dcadbc122452ccc79820f3e8d61e00b80759b4ea` |
| candidate | `eb938dfd17b99edc6da414988674847b47b82927` |
| integration | `587391cc49144aa9df102c31b234e2f700a3eb3f` |
| this branch | `d572d61` (inventory), plus the probe commit |

## How the probes run

Both probes are modules with the runner's own signature `(page, log)`, so they run through the registered runner without changing it:

```
# from a candidate worktree (eb938df), node and playwright available
W=400  H=850 node tests/serve.js research/ci-inventory-001/probes/b47-sequence.js
W=1400 H=850 node tests/serve.js research/ci-inventory-001/probes/b47-sequence.js
W=1400 H=850 node tests/serve.js research/ci-inventory-001/probes/recovery-prepare-compare.js
```

`CHROME_PATH` and `CHROME_ARGS=--no-sandbox` apply as they do for the tier. `Q` defaults to `?nostart`, as in the harness.

Both probes return `{ passed: 0, failed: 0 }` and print `STEP`, `OPENTOOLS`, `CLICK`, `TIMELINE`, `ORIGINAL`, `SETTLED` and `SUMMARY` lines. They make no assertion and write no product state. Read them as measurements, not as a verdict.

## CI-B47-001 — what the probe answers

| question | where it shows |
| --- | --- |
| was the tray open at the moment of the click | `STEP after-openTools` → `trays`, `lsTray`, `dock`, `dockBtn` |
| did the tool exist and how many tools were visible | `toolsVisible` of `toolCount` |
| was the tool clipped | `toolsBox` (width, height, top, bottom) and `toolsChain` (per-ancestor display, overflow, rect) |
| was the click intercepted | `matches[].deliveredTo` (`elementFromPoint` at the icon centre) |
| did `openTools` throw, and where | `OPENTOOLS.threw`, `.before`, `.after`, `.dock`, `.btn`, `.toggleDisplay` |
| was the action delivered | `CLICK.result` |

The probe clicks with a 5 s timeout so it can continue collecting; the tier keeps its default 30 s. A `CLICK FAILED` line with `matches` empty or `rects: 0` separates "never opened" from "opened but not reachable". A `deliveredTo` that is not the target separates clipping from interception.

## CI-RECOVERY-001 — what the probe answers

| question | where it shows |
| --- | --- |
| is the game paused before and after the restart | `BEFORE.paused.play` / `.half`, `SETTLED[].pauseReadouts` |
| does the goals record gain a memory key after the restart | `TIMELINE.goalsMemKeyCounts` (30 samples, 100 ms apart) |
| does the settings identity move at all, and how often | `TIMELINE.settingsChanges` |
| is the world identity moving too | `TIMELINE.worldChanges`, `SETTLED[].worldStable` |
| what the original preparation sees | `ORIGINAL[]`: first read at once, second read 600 ms later, `settingsMoved` |
| is a settle actually stable, and how long it took | `SETTLED[]`: `attempts`, `waitedMs`, `stabilised`, `goalsMemKeys` |

A settle is accepted only when two reads more than 2.2 s apart agree. If the goals timer skips a period, the probe reports more attempts; it never assumes one delay is enough.

## Limits

- Nothing here was executed on this workstation: the runtime is Windows and unqualified, and no hosted rerun is authorised. The probes are ready to run on the qualified Linux runtime.
- The probes are read-only. They do not weaken the backup guard, do not exclude `settings.goals.mem`, and do not change any rejection path.
- The recovery probe records what the identity does. It does not decide whether an empty goals memory entry *should* count as a change; that is a separate, explicit decision with its own negative control.
