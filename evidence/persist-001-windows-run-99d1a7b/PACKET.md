# PERSIST-001 Phase 0(a) — Windows execution packet, pin 99d1a7b

The single admitted Windows execution, its evidence, and attempt one's failed preflight.

- Admitted harness pin: `99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5`
- Engine pin: `587391cc49144aa9df102c31b234e2f700a3eb3f`
- Branch: `abacus/persist-001-windows-run-99d1a7b`, cut from `main` at `587391cc49144aa9df102c31b234e2f700a3eb3f`
- Commit: `8bd304439ba961a14f82a70e081ae72a6c8f9f86`
- Run: `2026-12-11T07:47:01Z` to `09:29:51Z`, 6167 s, exit 0

## Two process invocations, one measurement execution

| | Attempt 1 | Attempt 2 |
|---|---|---|
| Started | `2026-12-11T07:46:44Z` (01:46:44 CST) | `2026-12-11T07:47:01Z` (01:47:01 CST) |
| Ended | `2026-12-11T07:46:52Z` | `2026-12-11T09:29:51Z` |
| Exit | **1** | **0** |
| Duration | 8 s | 6167 s |
| Evidence written | none | 2403 files |
| Cause | `EEXIST` at `run.js:580`: I created the output directory to hold a dispatch log, and `run.js` calls `mkdirSync` without `recursive` | — |

Attempt 1 never reached a trial. No measurement was performed, no evidence file was created, and
neither the host nor the harness changed. Its two files are preserved unchanged in
`attempt-1-failed-preflight/`. Attempt 2 is the one measurement execution.

The exact command, both invocations:

```
node research/persist-001/run.js execute-after-review \
  <spore2-review>/persist001/host-windows-config.json \
  <spore2-review>/persist001/HOST-WINDOWS-FROZEN.json \
  <spore2-review>/persist001/windows-run
```

## What is here

| Path | What it is |
|---|---|
| `run/` | the 2403 files the execution wrote |
| `run-SHA256SUMS` | sha256 of all 2403, sha256 `2c442af092953377390953b7caee6bb1829ec7b3b870de961ef87cbfbf4c2b18` |
| `run.log` | stdout and stderr of the execution |
| `dispatch.txt` | both attempts, their timestamps, exit codes, pin, config and manifest digests |
| `attempt-1-failed-preflight/` | attempt 1's `dispatch.txt` and `run.log`, unchanged |
| `HOST-WINDOWS-FROZEN.json` | the frozen manifest the run was held to, sha256 `fea021de9bc959ae81b4d611283141e8f08a68af073b3da904609c4fa46c7e29` |
| `host-windows-config.json` | the config input, sha256 `9d1486020a72ff246536a582fd44ce03e423d441da91c3e9acd82ecd0f92e7ee` |
| `HOST-WINDOWS-FIELD-MAPPING.md` | the field-to-receipt mapping for that manifest |

## Verdicts, from `run/desktop-verdicts.json`

| Path | Speed | medianP95 | worstP95 | Verdict |
|---|---|---|---|---|
| close | 1 | 33.5 ms | 33.5 ms | 16 misses the budget |
| close | 16 | 33.5 ms | 33.5 ms | 16 misses the budget |
| roamer | 1 | 17 ms | 17 ms | inconclusive |
| roamer | 16 | 17 ms | 17 ms | inconclusive |

Rate comparisons: 72 pairs, 36 comparable, all 36 comparable pairs faster at Fast, ratio 2.60 to 3.12.

Trial integrity: 0 failed entries across 144 summaries. 36 invalidations, all with their reason
(`Passive focal population below target per patch step`) and all retained. No trial was replaced.

## Two things a reader should not conclude

**The roamer Fast arm is unqualified, not passing.** All 36 roamer Fast records report eligible 0 of
about 1152 steps. The focal live count falls during the sample at Fast (15→1, 24→3, 51→1, 121→3) and
holds exactly at normal (16→16, 32→32, 64→64, 128→128) in every record. Close Fast is 100 percent
eligible at every count and seed. The loss is specific to the roamer path at ×16 and is not a host
problem. The protocol anticipated a rotation limit near 6.25 wall seconds and set a 5 s window to stay
under it; either the rotation arrives earlier than assumed or the population loss has another cause.
That is undiagnosed, and the verdict files say inconclusive rather than passing it. (ABACUS-F8.)

**The close-path miss is a compute-cost miss, not a frame-pacing one.** Close 16 has median p50
33.3 ms in all 18 runs, two 60 Hz intervals, slowShare 42–52 percent. The frame-only baseline without
the observer is also 33.3, so the observer is not the cause. Roamer, the unwatched path, reports p50
16.7 in every supported record on the same host, browser and viewport, so the display is at 60 Hz and
the close path alone drops to 30. Frame cost is linear in population: 33.3 ms at 16, 50.1 at 32,
116.8 at 64, 233.5 at 128, which is 1.79 ms per animal plus about 4.7 ms fixed. The miss is real and
recurs across all three seeds and both speeds; what this says is what kind of miss it is. (ABACUS-F9.)

## Integrity

`run-SHA256SUMS` was taken from the source directory and verifies 2403 of 2403 inside this packet.
The packet was copied, not regenerated: no evidence file was rewritten, re-encoded or reordered.

The run directory is 2.6 GB in 2403 files, the largest 1.8 MB. Nothing needed splitting: no file
approaches the 100 MB per-file limit, and the branch is an ordinary branch rather than an orphan.
