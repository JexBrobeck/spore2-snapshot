# External audit utilities — PERF-002

Standalone browser measurement tools for the three questions M1's acceptance still depends on. They are **external
audit utilities**, not part of the game's test suite, and they change nothing in it: they are loaded by the existing
page gate, they read the game only through its own public handles, and they write their results outside the tree.

| Tool | Question it answers | Answers it does **not** answer |
|---|---|---|
| `perf-closeup.js` | What are the frame intervals in the active close-up, 3D and 2D, over 10 s? | Why. That needs the trace and a profile. |
| `memory-cycles.js` | Across twenty entry/exit cycles with forced GC, does the retained heap grow? | Whether a flat reading proves a leak-free build. It does not. |
| `transitions.js` | What do the frames carrying the descent and climb-out cost? | Whether the easing curve is right; it times frames, not taste. |
| `preflight.js` | Can a measurement be taken here at all — page contract, WebGL, fixture, tile, surface mount, playback, and the population PERF-001 §2 requires? | Any frame time. It times nothing; a green preflight means a run is possible, not that the build is fast. |

Everything here is **measurement**. No acceptance threshold is set, changed or implied. The only frame gate used is
`tests/v_bench.js`'s existing *"no frame over 50 ms in any view"*, cited in every result file. The 2 MiB band in
`memory-cycles.js` is that tool's own **reporting band**, labelled as such in the JSON, and it closes no gate.

**Provenance.** Written at `3b0a8c3`/`cdaac11` under COLLAB-001's narrow tooling exception (PERF-002), against the
frozen M1 candidate `2caed7592d12c417c87a0affb346bd037c8e2f56`. See `VISUAL-002-M1-PERF-001-INVESTIGATION.md` for the
findings they serve (F-01 population and playback, F-02 `reliefKey`, F-13 retention).

---

## 1. Why they are not in `tests/`

`tests/serve.js` loads a page test **by path**:

```js
const t = require(path.resolve(process.argv[2]));
```

So a module anywhere in the repository can be run by the existing gate, with its existing browser launch, viewport
handling, CPU throttling and `tests/runner-gate.js` exit codes. These tools therefore live under
`AI-COLLABORATION/reference/audit-tools/` and `tests/` is not touched at all.

They are CommonJS modules exporting `async (page, log) => ({ passed, failed })` — the same contract every `tests/v_*.js`
uses. No new runner, no new dependency: `playwright` is already the gate's dependency, and nothing else is required.

---

## 2. Requirements

- The repository's usual Node (this delivery was checked on Node **v24.22.1**).
- `playwright` and its Chromium, as `tests/serve.js` already needs.
- **Chromium must be able to start.** In a container that means the platform libraries Playwright wants:

  ```bash
  npx playwright install-deps chromium     # needs root
  CHROME_ARGS="--no-sandbox" node tests/serve.js ...   # or pass the flag
  ```

  This environment **could not run Chromium**: `ldd` reports 24 missing libraries (`libglib-2.0.so.0`, `libnss3.so`,
  `libgbm.so.1`, …) and there is no root to install them. See §6 for exactly what that leaves unverified.

---

## 3. Exact execution commands

Run from the repository root, at the SHA you mean to measure.

```bash
# 0. Which SHA is this, and is it the frozen candidate's descendant?
git rev-parse HEAD
git merge-base --is-ancestor 2caed7592d12c417c87a0affb346bd037c8e2f56 HEAD && echo "frozen ancestor: yes"

# 1. Preflight: can a measurement be taken here at all? (~15 s; names the failing step instead of a timeout)
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/preflight.js

# 1b. Close-up frame timing, 3D then 2D, 10 s each (phone profile, CPU throttled 4x as v_bench does)
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 2. The same on the desktop viewport
W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 3. Twenty-cycle memory lifecycle, forced GC before every sample
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/memory-cycles.js

# 4. Descent and climb-out frame timing
CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/transitions.js

# 5. Frame timing with a CDP trace captured alongside (large; slower)
AUDIT_TRACE=1 AUDIT_SECONDS=10 CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 6. The self-test: proves the modules load, run and emit the schema. No browser, no frame times.
node AI-COLLABORATION/reference/audit-tools/self-test.js
```

Exit codes are `tests/runner-gate.js`'s, unchanged:

| Code | Meaning | Where the detail is |
|---|---|---|
| `0` | A measurement was taken — **whatever its performance verdict** | the result JSON's `verdict` |
| `1` | A harness or precondition error: no usable measurement | the result JSON's `errors[]` |
| `2` | No browser could start (infrastructure, not a verdict on the game) | the runner's message |

**A slow frame is `0`.** That is deliberate: performance must not look like infrastructure, and a broken harness must
not look like a verdict on the game. Read `verdict`, not the exit code, for the performance answer.

---

## 4. Environment variables

| Variable | Default | Used by | Meaning |
|---|---|---|---|
| `AUDIT_SECONDS` | `10` | perf-closeup | Sample window per mode |
| `AUDIT_CYCLES` | `20` | memory-cycles | Recorded cycles |
| `AUDIT_WARMUP` | `2` | memory-cycles | Discarded warm-up cycles |
| `AUDIT_SETTLE_MS` | `900` | all | Settle after a view or lifecycle change |
| `AUDIT_WINDOW_MS` | `4000` | transitions | Sampling window around the trigger |
| `AUDIT_DELAY_MS` | `400` | transitions | Trigger delay inside the window |
| `AUDIT_FIXTURE` | `settled.s2w.txt` | all | Committed world, read from `tests/fixtures/` |
| `AUDIT_TRACE` | off | perf-closeup | `1` captures a CDP trace beside the frame samples |
| `W`, `H`, `CPU`, `RAF`, `Q`, `CHROME_ARGS`, `CHROME_PATH` | gate defaults | all | Handled by `tests/serve.js` itself |

Fixtures are **read, never written**: they are loaded through the page's own import path (`Saves.open` → `Saves.apply`),
the same route the Import world control uses.

---

## 5. Results

Each run writes **one JSON file** to `results/` (git-ignored) and prints a one-line `AUDIT {...}` summary naming it.
The file is the evidence; stdout is only a pointer.

```
results/perf-closeup-<sha8>-<timestamp>.json
results/transitions-<sha8>-<timestamp>.json
results/memory-cycles-<sha8>-<timestamp>.json
results/perf-closeup-3d.trace.json          # only with AUDIT_TRACE=1
```

Schema `audit-tool/1`:

```jsonc
{
  "schema": "audit-tool/1",
  "tool": "perf-closeup", "toolVersion": "1.0.0",
  "startedAt": "...", "endedAt": "...", "durationMs": 41233,
  "repo": { "sha": "...", "branch": "main", "dirty": false, "dirtyPaths": [],
            "frozenAncestor": true, "frozenTarget": "2caed759..." },
  "environment": { "node": "v24.22.1", "viewport": [400,850], "cpuThrottle": 4, "rafCap": null,
                   "query": "?nostart", "chromeArgs": null, "page": { "ua": "...", "dpr": 2, "cores": 8 } },
  "preconditions": [ { "id": "surface-mounts", "ok": true, "detail": "triangles 54000, calls 20" } ],
  "measurements": { "modes": { "3d": { "summary": { ... }, "intervals": [16.7, ...] }, "2d": { ... } },
                    "gate": { "ms": 50, "source": "tests/v_bench.js — ..." } },
  "verdict": "ok",                                  // ok | perf-fail | harness-error | browser-error
  "classification": { "kind": "ok", "reason": "measured, within the cited gate" },
  "errors": [],                                     // { phase, code, message }
  "limits": [ "..." ]
}
```

`checks` of a result worth quoting:

- `repo.sha` and `repo.dirty === false` — a result belongs only to the SHA it names, and a dirty tree is not evidence.
- `preconditions` — every one `ok: true`, or the verdict is `harness-error` and nothing was measured.
- `intervals` — the raw rAF deltas, so the percentiles can be recomputed rather than trusted.
- `verdict` — the performance answer. `perf-fail` means *measured and outside the gate*, not *the tool broke*.

---

## 6. What was verified, and what was not

**Verified in the environment that wrote these files:**

1. `node --check` on every JavaScript file in this directory — no syntax errors, which is the failure this delivery is
   specifically meant to remove.
2. `node AI-COLLABORATION/reference/audit-tools/self-test.js` — every tool's full control flow executed against a mock
   page and mock CDP session: precondition gating, the measurement loop, the analysis, the JSON schema, the four
   verdicts, the exit-code counts, and the result files actually written and read back.
3. The page-side API surface the tools call was read from the frozen source, not guessed: `window.__vis3d`
   (`bench`, `enable`, `disable`, `active`, `info`, `surfaceInfo`, `surfaceDebug`), `window.__sys()`,
   `window.__planet`, and the shared-scope names `setView` / `climbOut` / `probeAt` / `diveExact` / `playing` /
   `view`. The entry order (globe → 3D → close) and the `eval` seam for `setView` are copied from
   `tests/v_3d_surface.js`, which is proven to work against this build.
4. The `#views [data-v=…]` buttons, `#btn3d`, `#play` and `__setSpeed` are the same controls `tests/v_bench.js`
   and `tests/v_3d_surface.js` drive.

**Not verified, and not claimed:**

1. **No tool has ever been run against a real browser.** Chromium will not start here (24 missing shared libraries,
   no root to install them). Every number these tools would produce is therefore unexecuted.
2. The CDP calls (`HeapProfiler.collectGarbage`, `Performance.getMetrics`, `Tracing.*`) were exercised only against
   the mock. They are standard, but standard is not verified.
3. `performance.measureUserAgentSpecificMemory()` is almost certainly unavailable over plain `http://localhost`
   (it needs `crossOriginIsolated`). The tools record that as *unavailable* and rely on the CDP metrics; they never
   estimate the number.
4. Whether the surface mounts in a **headless** browser with software WebGL is untested. If it does not, the tools
   report `harness-error` with `surface-mounts` false — a correct diagnosis, but not a measurement.
5. Timing on this VM would be meaningless even if the browser ran: it is a shared container with no GPU.

**The first run on a real machine is therefore also the tools' first test.** Run `self-test.js` first (it must be
green), then `preflight.js` — which checks the page contract in about fifteen seconds and names the step that failed —
then `perf-closeup.js` on the desktop profile, and read `preconditions` before reading `verdict`.

`preflight.js` also writes down the two variables PERF-001 §2 says no timing can be interpreted without: the live
simulated population (`agents`), the rendered count (`animals`) and the hidden count (`hidden`), read from
`surfaceDebug()`, beside the playback state. If a run is taken without those numbers, it joins the earlier measurement
that could not be attributed.

---

## 7. What these tools must never be used for

- As acceptance evidence for M1 on their own. They measure; acceptance is the auditor's.
- To attribute a cause. `perf-closeup` says a frame took 50 ms; only the trace and a profile say why (PERF-001 §2).
- To close the memory gate. A flat retained heap across twenty cycles is evidence for those twenty cycles, at that
  SHA, on that machine — not proof of a leak-free build.
- To justify changing a threshold. If a measurement misses a gate, that is a finding for review, not a reason to
  move the gate.
