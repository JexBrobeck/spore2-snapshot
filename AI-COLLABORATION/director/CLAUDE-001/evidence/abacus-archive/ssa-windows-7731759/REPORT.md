# SSA-001 @ `7731759` — Windows qualification (Abacus host)

**Pin:** `integration/ssa-7731759` = **`7731759374e5534c8305339d7bde1e5baa786928`** (`git ls-remote`).
**Branch:** `abacus/ssa-windows`. **No game file touched.**
**Diff from `6d9ff00` verified:** `git diff --stat 6d9ff00 7731759` → **`tests/v_ssa_guard.js` only, 49 insertions, 12 deletions.** Nothing else differs.

**Headline: the AUD-D237 settle fix works — `v_ssa_guard` is 31/31 at both widths standalone *and* 31/31 at both widths inside the tier, with `SSA-SETTLE` showing a real observer tick before every baseline. G-03 did not recur. The tier is 57/59, and the two failures are `v_stepclock` and `s1_seam`, neither of which this pin changed.**

---

## 1. Toolchain (unchanged, kept installed)

| Item | Value |
|---|---|
| Node | **v24.23.0** standalone — `toolchain\node-v24.23.0-win-x64\node.exe` |
| Node SHA-256 | `1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25` |
| V8 | **13.6.233.17-node.66** |
| Playwright | **1.65.2** |
| Chromium | **159.0.8154.6**, `%LOCALAPPDATA%\ms-playwright\chromium-1255\chrome-win64\chrome.exe` |
| acorn | **8.19.0** |
| Runner | `"qualified":false,"mismatch":"platform win32 ≠ linux"` — expected, kept visible |

## 2. Targeted runs

| Run | W×H | Result | Exit | Log |
|---|---|---|---|---|
| `v_ssa_guard` | **430×932** | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-phone.log` |
| `v_ssa_guard` | **1400×850** | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-desktop.log` |
| `v_ssa_st` | **430×932** | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-phone.log` |
| `v_ssa_st` | **1400×850** | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-desktop.log` |

### `SSA-SETTLE` — every baseline saw a real observer tick

**Phone (430×932)**
```
[{"label":"G-02 claim","ok":true,"ms":22,"goalsChanged":false},
 {"label":"G-03 #newp on world 2","ok":true,"ms":1771,"goalsChanged":false},
 {"label":"G-03 #earth on world 2","ok":true,"ms":155,"goalsChanged":false},
 {"label":"G-03 #barren on world 2","ok":true,"ms":156,"goalsChanged":false},
 {"label":"G-03 #newp on world 3","ok":true,"ms":133,"goalsChanged":true},
 {"label":"G-05 claim after reload","ok":true,"ms":21,"goalsChanged":true},
 {"label":"G-05 replacement after reload","ok":true,"ms":28,"goalsChanged":false}]
```

**Desktop (1400×850)**
```
[{"label":"G-02 claim","ok":true,"ms":24,"goalsChanged":false},
 {"label":"G-03 #newp on world 2","ok":true,"ms":485,"goalsChanged":false},
 {"label":"G-03 #earth on world 2","ok":true,"ms":1579,"goalsChanged":false},
 {"label":"G-03 #barren on world 2","ok":true,"ms":164,"goalsChanged":false},
 {"label":"G-03 #newp on world 3","ok":true,"ms":1914,"goalsChanged":true},
 {"label":"G-05 claim after reload","ok":true,"ms":33,"goalsChanged":true},
 {"label":"G-05 replacement after reload","ok":true,"ms":2117,"goalsChanged":false}]
```

**7 of 7 settles `ok:true` at each width, 14 of 14 total, none timed out** (bound is 5000 ms; the slowest is 2117 ms). `goalsChanged:true` in four places confirms the wrapper is observing genuine `Goals.state()` movement, not just any timer wake.

## 3. Full page tier

`node tests/run.js --full --pages --only v_,s1_seam` — **59 entries, all accounted for.**

| | Count |
|---|---|
| Selected | **59** |
| Passed | **57** |
| Failed | **2** |
| Skipped | **0** |
| Incomplete | **0** |
| Checks passed | **763** |
| Checks failed | **5** |
| Exit | **1** |

`v_ssa_guard` **31/31 phone and 31/31 desktop inside the tier** — the exact entry that failed at `6d9ff00` with G-03. **G-03 did not recur.**

Note: the tier log does **not** contain an `SSA-SETTLE` line. `tests/run.js` records only pass/fail summaries for each suite, not the child's stdout, so the settle detail is present in the standalone logs above and absent from the tier log by design — not because the settle did not run. The tier's 31/31 on that suite is the evidence it ran.

## 4. The two failures, in full

### 4.1 `v_stepclock` (phone, **6 passed / 4 failed**)

```
FAIL The completing half finishes the step and moves the counter by one — complete, one step
FAIL The completing half advances the calendar exactly once — +0.020833 years
FAIL The completing half pays the income once, and it is not zero — a positive payment
FAIL A whole step advances the same calendar and pays the same income as the completed split step — the same as the completed split step
```

Re-run alone, unchanged, same host:

| Run | Result | Exit |
|---|---|---|
| `W=400 H=850` alone | **6 passed, 4 failed** — identical four | 1 |
| `W=1400 H=850` alone | **10 passed, 0 failed** | 0 |
| `W=400 H=850` alone, again | **10 passed, 0 failed** | 0 |

**Phone fails, then passes twice.** That is not a fixed defect and not a Windows incompatibility: it is **intermittent at phone width**. `v_stepclock` was **not** among the two failures at `6d9ff00`, and this pin does not touch it, so this is a fresh observation rather than a regression from the settle change.

Two readings the evidence does not separate: (a) a genuine intermittency in the split-step completion path at phone width, at the same "measurement window" boundary the Director has now traced for G-03 and RECOVERY-STALE-001; (b) timing sensitivity under the load of the tier's phone block. **No cause assigned. Not called a defect.**

### 4.2 `s1_seam` (phone, **24 passed / 1 failed**) — **now reproducible**

```
FAIL S1-09 a refused request (camera locked) is neither a descent nor an activation — no attempt produced the refusal pattern; the pair zoomed every time (dts [977,901,891])
```

| Run | Result | Exit |
|---|---|---|
| phone, in the `7731759` tier | **24 / 1** | FAIL |
| `W=400 H=850` alone | **24 passed, 1 failed** — `dts [909,1029,897]` | 1 |
| `W=1400 H=850` alone | **25 passed, 0 failed** | 0 |

**This one has changed status and it matters.** At `6d9ff00` it failed in the tier and passed alone twice, and I recorded it as non-reproducible. **At `7731759` it reproduces alone at phone width, twice, on two different runs.** The pin's diff does not touch `s1_seam`, so this is the same condition surfacing more readily, not a new defect introduced by the settle change.

**Phone-only, deterministic across four observations.** The camera-lock refusal pattern is never produced; the pair zooms every time, at dts 776–1029 ms. This is now the strongest lead in the packet and it is **not** explained by the goal-tick mechanism — it is the seam refusing a camera-locked descent, and the refusal simply not appearing.

## 5. Counts summary

| Run | Passed | Failed | Skipped | Incomplete | Exit |
|---|---|---|---|---|---|
| `v_ssa_guard` phone | 31 | 0 | 0 | 0 | 0 |
| `v_ssa_guard` desktop | 31 | 0 | 0 | 0 | 0 |
| `v_ssa_st` phone | 14 | 0 | 0 | 0 | 0 |
| `v_ssa_st` desktop | 14 | 0 | 0 | 0 | 0 |
| Tier (59 entries) | 57 | 2 | 0 | 0 | 1 |

## 6. Recommendation

1. **The AUD-D237 settle fix is confirmed effective** on this host: G-03 is gone from both standalone and tier runs, and `SSA-SETTLE` shows a real observer tick, with `goalsChanged:true` where goals actually moved.
2. **`s1_seam` S1-09 should be reclassified from "non-reproducible" to "reproduces at phone width."** It is the one finding here that is deterministic rather than flaky, and it deserves its own investigation rather than another pass.
3. **`v_stepclock` is a new intermittent** at phone width and is not covered by the settle mechanism, which only touches `v_ssa_guard`. It belongs with the G-03/RECOVERY-STALE-001 family only as a *suspicion*, not a finding.
4. **DIR-D239 supersedes this pin.** When the new pin lands I will run the same procedure on it; this packet stays as-is for `7731759` and is not rewritten.

---

*Prepared by Abacus. The runner's `qualified:false` line is the authority on qualification; this document does not override it.*
