# External audit utilities — PERF-002 (corrected)

Standalone browser measurement tools for the three questions M1's acceptance still depends on. They are **external
audit utilities**, not part of the game's test suite, and they change nothing in it: they are loaded by the existing
page gate, they read the game only through its own public handles, and they write their results outside the tree.

This revision answers the audit of `7d8a426` and `89619e2` (TOOL-01 … TOOL-06). The corrections and where each one
lives are listed in §8; the important ones are that **M1's frozen criteria have replaced the 50 ms and 2 MiB
substitutes**, that **each mode is profiled separately and restored independently**, and that **a run with missing
data cannot produce a pass**.

| Tool | Question it answers | Answers it does **not** answer |
|---|---|---|
| `preflight.js` | Can a measurement be taken here at all — page contract, WebGL, fixture, tile, surface mount, playback, population? | Any frame time. It measures nothing. |
| `perf-closeup.js` | What is the desktop standing p99 in the close-up, in 3D and in 2D, and where does the time go? | Why the build is slow overall; it profiles two windows, not the whole app. |
| `memory-cycles.js` | Across twenty entry/exit cycles, does the retained heap grow past 10 MB, do geometries return to ±5, does anything accumulate monotonically? | Whether a flat reading proves a leak-free build. It does not. |
| `transitions.js` | What do the frames carrying the descent and the climb-out cost, and which of those windows are actually observed? | The 3D camera's arrival. That cannot be observed, and the tool says so. |

`lib/audit.js`, `lib/page.js` and `lib/profile.js` are shared plumbing: criteria and verdicts, the in-page functions,
and CDP CPU profiling.

**Provenance.** Written at `3b0a8c3`/`cdaac11`, corrected at `89619e2`, under COLLAB-001's narrow tooling exception
(PERF-002), against the M1 baseline `2caed7592d12c417c87a0affb346bd037c8e2f56`. The identity target is now the
accepted successor `2b21e91bb0c05656c61cf00b2b518e388a6a0550`; §1.2 separates the two.

---

## 1. Three layers that must never be confused

The first version of these tools collapsed three different questions into one `verdict`. That is what produced a
50 ms "gate" and a 2 MiB "band" standing where M1's criteria belong. They are now separate blocks in every result.

| Layer | Field | Values | Meaning |
|---|---|---|---|
| **Validity** | `validity` | `valid` / `invalid` | Was a measurement actually obtained, with every artifact it requires? |
| **Reporting** | `reporting` | `within-reporting-gate` / `over-reporting-gate` | Descriptive classification against `tests/v_bench.js`'s 50 ms page gate and this tool's 2 MiB note. **Never acceptance.** |
| **Acceptance** | `acceptance` | `pass` / `fail` / `not-evaluated` | The frozen M1 criteria, each evaluated on its own with its threshold, measurement and source. |

`verdict` is the whole run: `pass`, `fail`, `not-evaluated`, `invalid`, `harness-error` or `browser-error`. A run
whose validity fails has no acceptance verdict at all, whatever its numbers looked like.

### 1.1 The criteria, quoted from the frozen evidence document

From `VISUAL-002-M1-EVIDENCE.md` §5 (M1, `2caed75` — the criteria source, unchanged by the successor retarget):

| id | Requirement | Threshold | Evaluated by |
|---|---|---|---|
| `M1-P99-DESKTOP` | desktop standing p99 ≤ 33 ms | ≤ 33 ms | `perf-closeup.js` (3D, desktop profile only) |
| `M1-DESCENT-MAX` | no frame over 100 ms during the descent | ≤ 100 ms | `transitions.js` |
| `M1-GEOMETRY-RETURN` | geometry returns to baseline ±5 | ±5 geometries | `memory-cycles.js` |
| `M1-HEAP-GROWTH` | heap growth under 10 MB | < 10 MiB | `memory-cycles.js` |
| `M1-NO-MONOTONIC` | no monotonic resource accumulation | false | `memory-cycles.js` |

Every criterion carries `source`, `basis`, `measured`, `threshold`, `comparator` and `status`. `acceptance.milestone`
is **always** `withheld`: no single tool can grant M1, and the block says so rather than implying it.

The **2 MiB** figure survives only as `reporting.bandMiB`, labelled a reporting band in the JSON. The **50 ms** figure
survives only inside `reporting`, labelled `role: "reporting classification only"`. Neither can produce a verdict.

---

### 1.2 Two SHAs, two jobs

| SHA | Role | Where it is enforced |
|---|---|---|
| `2b21e91bb0c05656c61cf00b2b518e388a6a0550` | **identity target** — the accepted successor (BOOT-001) every result must be attributable to | `FROZEN_M1`; `repo.frozenTarget`; `productionMatchesFrozen` |
| `2caed7592d12c417c87a0affb346bd037c8e2f56` | **baseline** — what all earlier evidence was collected against, and the source of the acceptance criteria | `M1_BASELINE`; the criteria's `source` label |

The successor differs from the baseline in exactly two production files — `loop.js`, where the loop counters are
declared before `__sys` can read them, and `index.html`, where the game's parts load on `DOMContentLoaded` — plus
`tests/v_boot_order.js`. It changes no criterion, threshold or tool. Moving `FROZEN_M1` did not move `M1_BASELINE`:
a run is M1 evidence only when `productionMatchesFrozen` is true against the identity target, and no measurement may
be attributed to one SHA while claiming the other.

## 2. Exact execution commands

Run from the repository root, at the SHA you mean to measure. **The acceptance measurement is the unthrottled desktop
one**; the phone figure is supplementary and cannot evaluate the desktop criterion (the tool refuses, see §3).

```bash
# 0. Which SHA is this, and are the shipped files still the frozen implementation?
git rev-parse HEAD
git diff --quiet 2b21e91 -- . ':(exclude)AI-COLLABORATION' && echo "production matches frozen: yes"

# 1. Preflight (~15 s): can a measurement be taken here at all? Names the failing step.
W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/preflight.js

# 2. ACCEPTANCE: desktop standing p99, 3D and 2D, 10 s each, with a CPU profile per mode
W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 3. ACCEPTANCE: twenty-cycle memory lifecycle, post-warm-up baseline, forced GC, renderer counters
W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/memory-cycles.js

# 4. ACCEPTANCE: descent (100 ms) and climb-out (reported, no threshold)
W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/transitions.js

# 5. Supplementary: the same frame timing under phone emulation (never a desktop acceptance run)
W=400 H=850 CPU=4 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 6. Optional: a CDP timeline trace beside each mode's profile (large, slower)
AUDIT_TRACE=1 W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/perf-closeup.js

# 7. The self-test: proves the modules load, run, classify and refuse. No browser, no frame times.
node AI-COLLABORATION/reference/audit-tools/self-test.js
```

Exit codes are `tests/runner-gate.js`'s, unchanged:

| Code | Meaning |
|---|---|
| `0` | A valid acceptance verdict was reached — `pass` **or** `fail`. A build that misses its criterion is `0`. |
| `1` | No verdict: invalid measurement, failed precondition, or a result that could not be written. |
| `2` | No browser could start — infrastructure, not a verdict on the game. |

---

## 3. Desktop versus phone extraction (TOOL-03)

`profileOf()` decides from the page, not from intent: `viewport[0] >= 1000`, `devicePixelRatio <= 2`, and
`CPU === 1`. Anything else is `phone`, and `M1-P99-DESKTOP` is recorded as `not-evaluated` with the reason, so a
throttled run **cannot** be reported as the desktop acceptance measurement. The reason string names the viewport, DPR
and throttle factor actually used.

---

## 4. Experimental equivalence (TOOL-03)

Each mode is prepared **independently**, from scratch: pause → leave the close-up → globe → 3D on/off for that mode →
reload the fixture → open the same tile → mount → speed ×1 → play → settle.

`stateNow()` records, immediately **before and after** every sample:

| Field | Source |
|---|---|
| `population`, `alive` | `window.__patch.agents` |
| `food`, `foodMax` | `window.__patch.food`, `patch.foodMax` |
| `selected` | `window.__patch.selected` (`id`, species id) |
| `playing` | `playing` |
| `speed` | `speed` / `__setSpeed` |
| `patchTime` | `window.__patch.t` |
| `triangles`, `geometries`, `textures` | `window.__vis3d.info()` |

`equivalence[mode]` stores `before`, `after`, per-field `deltas` and `equivalent`. `gpuInfo()` records the WebGL
renderer and vendor (via `WEBGL_debug_renderer_info`), the surface tier (`surfaceDebug().tier`), the viewport and the
DPR. There is no "selected agent" setter in the public API, so the tool records the selection rather than pretending
it controls it — a changed selection is visible in the deltas instead of being invisible.

---

## 5. Profiling (TOOL-02)

Each mode is wrapped in its own CDP CPU profile:

```js
Profiler.enable → Profiler.setSamplingInterval { interval: 100 } → Profiler.start {} → … → Profiler.stop → { profile }
```

The raw profile is written as `.cpuprofile.json` with a unique name and is never deleted. `lib/profile.js` then
attributes **self time** from `samples` + `timeDeltas` (not `hitCount`) into named buckets:

| Bucket | Match |
|---|---|
| `patch.step` | `functionName === 'step'` in `closeup.js` |
| `drawPatch` | `drawPatch` |
| `patchCard` | `patchCard` |
| `reliefKey` | `reliefKey` |
| `render.submit` | three.js render path and GL submission calls (`drawElements`, `drawArrays`, …) |
| `gc`, `idle`, `program`, `other` | the non-script remainder, kept separate so script cost is not inflated |

A bucket that never appears on the stack is reported in `namedMissing`, and the note says the run **cannot attribute
it** — which is not the same as it costing nothing. A profile with no `samples`/`timeDeltas` returns
`{ ok: false, reason }`; the tool then fails validity and produces no verdict.

### 5.1 CDP schemas were checked against the protocol, not the mock

Read from `node_modules/playwright-core/types/protocol.d.ts`:

- `Tracing.start` takes `traceConfig?: TraceConfig` with `includedCategories?: string[]` (and `excludedCategories`).
  The previous version passed a `categories: string[]` array; the legacy `categories` field is a single
  comma-separated **string**, so that call was wrong. It now uses `traceConfig.includedCategories`.
- `Profiler.stop` returns `{ profile }`; `Profile` is `{ nodes, startTime, endTime, samples?, timeDeltas? }`.
- `Performance.getMetrics` returns `{ metrics: Metric[] }` with `Metric = { name, value }`.
- `HeapProfiler.collectGarbage` takes no parameters.

---

## 6. Memory lifecycle (TOOL-04)

```
warm-up cycles (discarded)
→ pause, leave the close-up, settle
→ BASELINE sample in the exited state          ← post-warm-up, before any recorded cycle
→ [enter → settle → sample] → [exit → settle → sample] × 20
```

Every sample records, separately:

- **natural** heap — `Performance.getMetrics` read *before* any collection;
- **retained** heap — `Performance.getMetrics` after `HeapProfiler.collectGarbage`;
- **renderer** — `__vis3d.info()`'s `geometries` and `textures`;
- the page's own `performance.measureUserAgentSpecificMemory()` where exposed (usually only when cross-origin
  isolated; recorded as unavailable, never estimated).

`analysis` compares the **final exit** against the **baseline** for heap growth and geometry return, and separately
computes monotonicity of the heap, geometry and texture series. Every intermediate row is preserved. If any row lacks
a retained reading, or the renderer counters are unreadable at baseline or at the final exit, the run is `invalid` —
the criteria are never evaluated on partial data.

---

## 7. Transitions (TOOL-05)

`setView('close')` assigns `view` **synchronously** (`input.js:81`); the camera eases afterwards. So "the view became
close" is not "the descent arrived", and the previous version's `settleMs` measured the former while claiming the
latter.

Every sampler now returns timestamped frames (`{ t, d }`), and the trigger is recorded **twice**:

- `trigger.rafMs` — relative to the first rAF callback;
- `trigger.nowMs` — relative to `performance.now()` at sampler start;
- `initialRafOffsetMs` — the gap between them, so the alignment is auditable rather than assumed.

Frames are cut by timestamp into `pre` (before the trigger), `transition` (the measured window) and `standing`
(after it). All three are summarized separately.

### 7.1 What completion can be observed

| Transition | Completion | Window |
|---|---|---|
| 2D descent (control) | **Observed** — `camMoving()` false and the dive overlay `trans` cleared (`render.js:86-101`) | trigger → observed arrival |
| Climb-out | **Observed** — same signal | trigger → observed arrival |
| **3D descent** | **Not observable.** The ease is `entering += dt / 1.15` inside `vis3d-surface.js updateCamera`, a closure with no exposed handle | trigger → **1725 ms**, derived from the 1.15 s source constant × 1.5 |

The 3D descent's window is labelled `windowBasis: "source-derived conservative window"`, `completionObserved: false`,
with the reason in the result. A pass on it covers the whole ease as the source defines it, and it is never described
as a verified camera arrival. If the sampling window ends before that conservative window closes, the criterion is
`not-evaluated` rather than passed on a truncated sample.

The **100 ms** requirement is applied to the descent only. The climb-out is measured and reported with
`criterion: null` and a note that no M1 threshold exists for it — none is invented.

---

## 8. Corrections, and where each one lives

| Item | Correction | Location |
|---|---|---|
| TOOL-01 | M1's five criteria replace the 50 ms gate and 2 MiB band; validity / reporting / acceptance separated | `lib/audit.js` (`M1`, `criterion`, `acceptance`, `classify`) |
| TOOL-02 | Separate 2D and 3D CPU profiles, raw artifacts preserved, function attribution incl. `Patch.step`, `drawPatch`, `patchCard`, `reliefKey`, submission; CDP schemas verified | `lib/profile.js`, `perf-closeup.js` §2 |
| TOOL-03 | Independent restore per mode; population/food/selection/playback/speed/patch-time before and after; GPU, tier, viewport, DPR; unthrottled desktop for acceptance | `perf-closeup.js` (`restoreState`, `equivalence`), `lib/page.js` (`stateNow`, `gpuInfo`) |
| TOOL-04 | Post-warm-up exited baseline; natural and retained separately; renderer counts at every entry/exit; final exit vs baseline; partial data ⇒ invalid | `memory-cycles.js` |
| TOOL-05 | Timestamped frames; pre/transition/standing; double-recorded trigger with initial rAF offset; observed vs conservative windows stated; 100 ms on descent only | `transitions.js`, `lib/page.js` (`transitionSampler`) |
| TOOL-06 | No pass for empty samples, thin samples, null population, missing artifacts or failed writes; a failed sample records the advanced patch and restores the fixture before anything else; unique artifact names; tooling SHA + implementation SHA + frozen match | `lib/audit.js` (`validityOf`, `finish`, `repoState`), `perf-closeup.js` (`measurements.recovery`), every tool's `rec.guard(...)` |

Two SHA identities are recorded per result: `repo.toolingHead` (last commit touching this directory) and
`repo.implementationHead` (the commit the game is at), plus `repo.productionMatchesFrozen`, computed as
`git diff --quiet 2b21e91 -- . ':(exclude)AI-COLLABORATION'`. A result whose production files do not match the frozen
implementation is `invalid`, because it would not be M1 evidence.

---

## 9. Results

One result JSON per run plus one `.cpuprofile.json` per profiled mode, all uniquely named (`tool-tag-sha8-timestamp-
random`). `results/` is git-ignored and nothing is ever overwritten.

```jsonc
{
  "schema": "audit-tool/2", "tool": "perf-closeup", "toolVersion": "2.0.0",
  "repo": { "head": "…", "toolingHead": "…", "implementationHead": "…", "dirty": false,
            "frozenTarget": "2b21e91b…", "frozenAncestor": true, "productionMatchesFrozen": true },
  "environment": { "viewport": [1400,850], "cpuThrottle": 1, "…": "…" },
  "preconditions": [ { "id": "page-ready", "ok": true } ],
  "validity": { "status": "valid", "checked": 5, "failed": 0, "reasons": [], "guards": [ … ] },
  "measurements": { "profile": { "name": "desktop", "criterionApplies": true },
                    "modes": { "3d": { "summary": { "p99": 16.9, … }, "intervals": [ … ],
                                       "profile": { "file": "…cpuprofile.json", "attribution": { … } },
                                       "stateBefore": { "population": 14, "food": 30, "selected": {…}, … } },
                               "2d": { … } },
                    "equivalence": { "3d": { "before": {…}, "after": {…}, "deltas": {…} } },
                    "gpu": { "renderer": "…", "tier": "high" } },
  "reporting": { "perMode": { "3d": { "gateMs": 50, "overGate": 0, "role": "reporting classification only" } } },
  "acceptance": { "status": "pass", "criteria": [ { "id": "M1-P99-DESKTOP", "threshold": 33, "measured": 16.9,
                                                    "status": "pass", "source": "VISUAL-002-M1-EVIDENCE.md §5" } ],
                  "notEvaluatedByThisTool": [ … ], "milestone": "withheld — …" },
  "verdict": "pass", "classification": { "kind": "acceptance", "reason": "…" },
  "errors": [], "limits": [ "…" ]
}
```

What to read, in order: `validity` → `acceptance.criteria[]` → `verdict`. `repo.productionMatchesFrozen` must be
`true`; `repo.dirty` must be `false`; every guard must be `ok`.

---

## 10. What was verified, and what was not

**Verified in this environment:**

1. `node --check` on all eight JavaScript files here.
2. `node AI-COLLABORATION/reference/audit-tools/self-test.js` — **72 checks, 0 failures**, exit 0. The mock runs each
   tool's whole control flow: restore, sampling, profiling, analysis, criteria, verdict, write.
3. The failure paths, not just the happy ones: empty frame sample → `invalid`; null population → `invalid`;
   unreadable renderer counters → `invalid`; a profile that never arrives → `invalid`; a climb whose completion cannot
   be observed → reported as unobserved; a phone profile asked for the desktop criterion → `not-evaluated` with
   exit 1; an unwritable result file → `invalid` with `E_WRITE`, executed for real against an ENOTDIR path.
4. The CDP parameter and return shapes were read from `protocol.d.ts` (see §5.1). This found and fixed a real defect:
   `Tracing.start` was being called with an invalid `categories` type.

**Not verified, and not claimed:**

1. **No tool has been run against a browser.** Chromium will not start here (24 missing shared libraries, no root), so
   every frame time, heap number and profile these tools would produce is still unexecuted.
2. The CDP calls have been checked against the protocol definition and exercised against a mock, **not** against a
   live browser.
3. `performance.measureUserAgentSpecificMemory()` is almost certainly unavailable over plain `http://localhost`; it is
   recorded as unavailable, never estimated.
4. Whether the surface mounts under headless software WebGL is untested; if it does not, `surface-mounts` fails and
   the verdict is `harness-error`, which is the correct diagnosis.
5. Timing on this shared, GPU-less container would be meaningless even if the browser ran.

**The first run on a real machine is also the tools' first browser test.** Order: `self-test.js` (must be green) →
`preflight.js` → `perf-closeup.js` on the desktop profile → `memory-cycles.js` → `transitions.js`. Read `validity`
and the individual criteria, not just `verdict`.

---

## 11. Environment variables

| Variable | Default | Used by | Meaning |
|---|---|---|---|
| `AUDIT_SECONDS` | `10` | perf-closeup | Sample window per mode |
| `AUDIT_MIN_FRAMES` | `120` | perf-closeup | Fewer frames than this ⇒ invalid |
| `AUDIT_PROFILE` | on | perf-closeup | `0` disables CPU profiling (and its artifact guard) |
| `AUDIT_CYCLES` | `20` | memory-cycles | Recorded cycles |
| `AUDIT_WARMUP` | `2` | memory-cycles | Discarded warm-up cycles (the baseline follows them) |
| `AUDIT_SETTLE_MS` | `900` | all | Settle after a view or lifecycle change (`0` is honoured) |
| `AUDIT_WINDOW_MS` | `4000` | transitions | Sampling window around the trigger |
| `AUDIT_DELAY_MS` | `400` | transitions | Trigger delay inside the window |
| `AUDIT_2D_DESCENT` | on | transitions | `0` skips the observed 2D control |
| `AUDIT_FIXTURE` | `settled.s2w.txt` | all | Committed world, read from `tests/fixtures/` |
| `AUDIT_TRACE` | off | perf-closeup | `1` captures a CDP timeline trace per mode |
| `W`, `H`, `CPU`, `RAF`, `Q`, `CHROME_ARGS`, `CHROME_PATH` | gate defaults | all | Handled by `tests/serve.js` |

Fixtures are read, never written: they load through the page's own `Saves.open` → `Saves.apply` path.

---

## 12. What these tools must never be used for

- As M1 acceptance on their own. They evaluate criteria; the milestone stays withheld and the visual record is the
  auditor's.
- To substitute a convenient threshold. If a measurement misses 33 ms or 100 ms, that is a finding for review, not a
  reason to move the number.
- To attribute a cause the profile does not show. `namedMissing` means unattributable, not free.
- To claim a descent camera arrival that was never observed.
- To report a throttled phone run as the desktop acceptance measurement.
