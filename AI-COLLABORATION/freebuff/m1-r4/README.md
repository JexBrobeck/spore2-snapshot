# freebuff M1 r4 evidence: rows 5a, 5b and 10 at two pins, and the UX01 probes on the rebuilt next/build-2

**Question this folder answers:** CLAUDE-R275 part 2 and part 3.
**Pins:** successor `6621dcb59f3116d664bad0c4c562d7328162f198`; control main `96621343a88f606a15ce3c67a7aba253ddcc6926`; rebuilt branch `next/build-2` at `2dabc2e20faba9c4a5ac118f15ff50c35803c15f`.

## Host and method

- Host: Windows, Git Bash (MINGW64), Node `v26.15.0` (`C:/Program Files/nodejs/node.exe`), Playwright 1.63.0 from `%TEMP%/pw/node_modules`.
- Runner: the repository's `tests/serve.js`. It starts a fresh browser and a fresh browser context for each probe, so every run begins with an empty store.
- Viewports: 400x850 and 1400x850. `serve.js` fixes `deviceScaleFactor: 2`; r3 used scale 1 at 1400, so the width and height match r3 and the scale does not.
- One run each. No rerun. A failure would be kept; there was none.
- The worktree at `6621dcb` was clean (`dirty=0`). The worktree at `9662134` had no tracked change (`git diff` empty) and 8 untracked probe files from an earlier session; no product byte differs from the pin.

## What changed in the probes (and what did not)

The successor opens the newest save on every page load. Each probe applies its own fixture with `Saves.apply`, so each copy waits for that boot scan to settle before the apply:

```js
await page.waitForFunction(() => !window.Saves || !window.Saves.holding || window.Saves.holding() === false, ...)
```

and each fixture apply is now checked (`apply` must not return `false`). At `9662134` `Saves.holding` does not exist, so the wait resolves at once. No oracle, fixture, identity, step count or pass condition changed. The guard adds one PASS line per probe run.

In these three probes no reload and no new page happens inside a run, so the auto-load has nothing to open: the store is empty at page load. The guard makes that order explicit and keeps it true if a context is reused.

## Counts

| Row | Probe | 6621dcb | 96621343 |
|---|---|---|---|
| 5a | `probes/v_m1_longwatch_r4.js`, 400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5a | `probes/v_m1_longwatch_r4.js`, 1400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5b | `probes/v_m1_bwsave_r4.js`, 400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 5b | `probes/v_m1_bwsave_r4.js`, 1400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 10 | `probes/v_xchain_r4.js`, chain `61b09cd -> pin -> 61b09cd` | 3 links, 2/2 each | 3 links, 2/2 each |
| 10 | `probes/v_xchain_r4.js`, chain `3e7be7b -> pin -> 3e7be7b` | 3 links, 2/2 each | 3 links, 2/2 each |

r3 baselines on the Linux host: 5a 10/10, 5b 17/17 per width. The r4 copies pass the same checks plus the one guard.

Row 10 identities, both pins, both chains, all three links:

- `inHash b682bfbd05a7684a`
- `liveHash 4a4947045be1d5b3`
- year 1542, step 74036

Live identity, opened identity and settings are identical inside every chain, and the same at both middle builds.

## next/build-2 at 2dabc2e

Merge of `6621dcb` into `0a8539a1`, no conflict. UX01 probes, one run each:

| Probe | Viewport | Result |
|---|---|---|
| `v_ux01_f3_viewfill` | 430x932 | 19 passed, 0 failed |
| `v_ux01_f6_f7` | 430x932 | 8 passed, 0 failed |
| `v_ux01_f5_short_stage` | 932x430 | 15 passed, 0 failed |
| `v_ux01_short_stage_integration` | 932x430 | 13 passed, 0 failed |
| `v_continue` | 430x932 | 19 passed, 0 failed |

## Files

- `probes/` the adapted probes and the two runners used.
- `evidence/r5-6621dcb/`, `evidence/pin-96621343/` the logs, `env.txt`, `exits.txt` and each link's `.id.json`.
- The 2.2 MB resaved worlds from row 10 are not committed; their identity records are.
- `P-M1-r4-PROPOSAL.md` the exact r4 text changes.
