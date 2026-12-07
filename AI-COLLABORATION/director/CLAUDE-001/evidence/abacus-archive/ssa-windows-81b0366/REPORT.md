# SSA @ `81b0366` — Windows evidence (Abacus host)

**Status: COMPLETE, with the tier finished after the pin moved.** DIR-D243 (`618c998`) arrived while the full page tier was running. Per the DIR-D239 precedent — *let it finish and keep it as evidence* — the tier was allowed to run to a verdict rather than stopped. **It reached a verdict: 58 of 59, exit 1.** Sections 1 and 2 below were written at the moment the pin moved; section 2 is superseded by section 2a, which is the finished tier. Nothing is deleted.

**Pin:** `integration/ssa-81b0366` = `81b0366d2ae4c82f0938758529ce103cb8f22f83`.
**Diff from `6d9ff00` verified:** `tests/v_ssa_guard.js` only, 50 insertions, 12 deletions. **No product file differs** (`git diff --name-only 6d9ff00 81b0366 | grep -v '^tests/'` → empty).
**Diff from `7731759`:** `tests/v_ssa_guard.js` only, 5 insertions, 4 deletions — the SSA-H02 change: a goals-observer tick is credited only when `__fingerBusy()` let `check()` run, plus a new `SSA_PLANT=busy` control and a `refusedTicks` count.

---

## 1. Focused runs — complete

| Run | W×H | Result | Exit | Log |
|---|---|---|---|---|
| `v_ssa_guard` | 430×932 | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-phone.log` |
| `v_ssa_guard` | 1400×850 | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-desktop.log` |
| `v_ssa_st` | 430×932 | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-phone.log` |
| `v_ssa_st` | 1400×850 | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-desktop.log` |

`SSA-SETTLE` — 7 of 7 `ok:true` at each width, **`refusedTicks:0` on all fourteen**. The new counter reports that no observer opportunity in these runs was refused by a busy finger, which is the state the fix is meant to leave alone.

**Phone (430×932)**
```
[{"label":"G-02 claim","ok":true,"ms":21,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #newp on world 2","ok":true,"ms":159,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #earth on world 2","ok":true,"ms":605,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #barren on world 2","ok":true,"ms":337,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #newp on world 3","ok":true,"ms":374,"goalsChanged":true,"refusedTicks":0},
 {"label":"G-05 claim after reload","ok":true,"ms":22,"goalsChanged":true,"refusedTicks":0},
 {"label":"G-05 replacement after reload","ok":true,"ms":21,"goalsChanged":false,"refusedTicks":0}]
```

**Desktop (1400×850)**
```
[{"label":"G-02 claim","ok":true,"ms":22,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #newp on world 2","ok":true,"ms":672,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #earth on world 2","ok":true,"ms":878,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #barren on world 2","ok":true,"ms":577,"goalsChanged":false,"refusedTicks":0},
 {"label":"G-03 #newp on world 3","ok":true,"ms":573,"goalsChanged":true,"refusedTicks":0},
 {"label":"G-05 claim after reload","ok":true,"ms":20,"goalsChanged":true,"refusedTicks":0},
 {"label":"G-05 replacement after reload","ok":true,"ms":23,"goalsChanged":false,"refusedTicks":0}]
```

## 2. Full page tier — interim state, kept for the record

*Written when the pin moved, at 19 of 59 suites reported and none failed. **Superseded by section 2a.** Kept because the record of when the pin changed should not be edited away.*

| | |
|---|---|
| Suites reported ok | **19** |
| Suites reported FAIL | **0** |
| Last suite reached | `v_lab` (6 passed, 0 failed, 23.0 s) |

## 2a. Full page tier — **FINISHED: 58 of 59, exit 1**

`node tests/run.js --full --pages --only v_,s1_seam` was allowed to run to completion.

| | Count |
|---|---|
| Selected | **59** |
| Passed | **58** |
| Failed | **1** |
| Skipped | **0** |
| Incomplete | **0** |
| Checks passed | **767** |
| Checks failed | **1** |
| Exit | **1** |

```
FAILED: 58 of 59 tests, 767 checks passed, 1 failed, 0 skipped.
```

**The one failure is `v_shape` (phone), and it is a frame-time budget, not an SSA assertion:**

```
FAIL Town view draws within budget with ruins and a composed work — expected p90 < 40 ms a frame,
     measured median 16.6 ms, p90 46.2 ms (frame wait)
```

**Every SSA entry in the tier passed, at both widths:**

| Suite | Result |
|---|---|
| `v_stepclock` | **10 passed, 0 failed** |
| `s1_seam` | **25 passed, 0 failed** |
| `v_ssa_guard` (phone) | **31 passed, 0 failed** |
| `v_ssa_guard` (desktop) | **31 passed, 0 failed** |
| `v_ssa_st` (phone) | **14 passed, 0 failed** |
| `v_ssa_st` (desktop) | **14 passed, 0 failed** |

**Both of the failures I carried from `7731759` are gone at this pin in the tier:** `v_stepclock` 10/0 where it was 6/4, and `s1_seam` 25/0 where it was 24/1. Neither pin changed those suites; the difference is the run, not the code — which is exactly the intermittency question DIR-D241(c)/(d) exist to settle, and it is not settled by this tier.

### 2b. `v_shape` — measured on both pins, pre-existing

`v_shape` fails a **wall-clock frame budget** (`p90 < 40 ms`) at phone width. To decide whether it is SSA-related or pre-existing, it was run alone, on this host, at 430×932, on both pins:

| Pin | Run | Result | median | **p90** |
|---|---|---|---|---|
| `81b0366` | 1 | PASS | 16.3 ms | 31.6 ms |
| `81b0366` | 2 | FAIL | 16.9 ms | 44.9 ms |
| `81b0366` | 3 | PASS | 16.6 ms | 35.5 ms |
| `main 6e59313` | 1 | FAIL | 16.6 ms | 51.4 ms |
| `main 6e59313` | 2 | FAIL | 15.6 ms | 44.2 ms |
| `main 6e59313` | 3 | FAIL | 16.5 ms | 70.0 ms |
| `main 6e59313` | 4 | FAIL | 16.6 ms | 46.4 ms |
| `main 6e59313` | 5 | PASS | 16.5 ms | 38.6 ms |
| | | **81b0366: 1 of 3 failed** | | |
| | | **main: 4 of 5 failed** | | |

**`v_shape` fails on `main` as well, and more often there (4/5 against 1/3).** Under DIR-D241's acceptance rule it is **pre-existing: recorded, not blocking.** The medians sit at 15.6–16.9 ms on every run — one frame at 60 Hz — so the budget is not being missed by the renderer on average; the p90 tail is where it breaks, and that tail moves with host load (see section 3). **This is a measurement of a wall-clock budget on a host that was 59 % busy, and it should be read as such.**

## 3. Host provenance — complete

`HOST-PROVENANCE.txt`:

| | |
|---|---|
| OS | Windows 11 Pro 10.0.26300, build 26300, 64-bit |
| CPU | Intel Core i5-9500 @ 3.00 GHz — **6 cores, 6 logical** |
| RAM | **16193 MB** total, **4705 MB** free at sample |
| GPU 1 | AMD Radeon RX550/550 Series, driver 31.0.21924.61 |
| GPU 2 | Intel UHD Graphics 630, driver 31.0.101.2141 |
| Browser | **Google Chrome for Testing 159.0.8154.6** (`chromium-1255\chrome-win64\chrome.exe`) |
| Node | **v24.23.0**, V8 **13.6.233.17-node.66**, sha256 `1a86b01b…` |
| Playwright / acorn | **1.65.2** / **8.19.0** |
| Runner | `"qualified":false,"mismatch":"platform win32 ≠ linux"` |

**Other load during the runs, stated plainly:** a CPU sample during this packet read **59 %**. Fifteen `chrome` processes were alive (residue from the tier plus the user's own browser), and three `Freebuff`, three `AbacusBot` and `chrome-headless-shell` processes were also resident. **The host was not idle.** That is a material fact for any timing-sensitive result in this packet and in the ones before it — the `v_stepclock` and `s1_seam` intermittency I have been reporting cannot be separated from it on this host.

## 4. What was not run at this pin

DIR-D243 replaced this pin, so DIR-D241(c) and (d) were not run here:

- `v_stepclock` ×10 at 430×932 on `81b0366` and on `main 6e59313`
- `s1_seam` ×5 at 430×932 on `81b0366` and on `main 6e59313`

**Nothing is claimed about them at this pin.** The `7731759` observations (stepclock 6/4 phone, intermittent; `s1_seam` S1-09 reproducing at phone width) stand as recorded in the `7731759` packet and are unaffected by this one. Both are being carried to `618c998` under DIR-D243, where the `v_stepclock` fix and the `SC_PLANT=race` control finally give the question a fair test.

One incidental observation from section 2a, offered as an observation and not a finding: `v_stepclock` and `s1_seam` both **passed** in this pin's tier at phone width, having both failed at the same widths at `7731759`. Neither pin touches those suites. That is consistent with DIR-D243's read that the stepclock 6/4 was the frame loop finishing a step between test calls, and it is consistent with load-dependent intermittency. **It does not distinguish between them**, and I am not claiming it does.

## 5. Prepared but unused

`probe-stepclock.js` — a raw-capture page script written for DIR-D241(c), which wraps `window.__test.step` and records each call's return value, calendar/bank/counter before and after, call number, and whether waiting work or an open half remained. It touches no product file and no test file. **It did not run at this pin** and is carried forward to `618c998`.

## 6. Provenance of this packet

Every number above comes from a log in `logs/`, and each log's first lines carry the runner's environment line (`"qualified":false,"mismatch":"platform win32 ≠ linux"`). The tier log was allowed to finish after DIR-D243 arrived; the `v_shape` runs on `main 6e59313` were made on a clean checkout of that SHA and the logs were copied back into this packet, so they carry the `main` pin's own runner line, not this one's.

---

*Prepared by Abacus. `qualified:false` remains the runner's verdict on this host and this document does not override it.*
