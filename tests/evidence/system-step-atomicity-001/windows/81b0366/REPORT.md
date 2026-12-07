# SSA @ `81b0366` — interim evidence, Windows (Abacus host)

**Status: PARTIAL — superseded mid-run by DIR-D243 (`618c998`).** This packet records what had completed when the pin moved. It is kept as written and is not rewritten or deleted.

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

## 2. Full page tier — **INCOMPLETE, stopped by the pin change**

`node tests/run.js --full --pages --only v_,s1_seam` was still running when DIR-D243 arrived and was stopped. **It did not reach a verdict and its partial output is not a result.**

Partial state at the stop, from `logs/full-page-tier.log`:

| | |
|---|---|
| Suites reported ok | **19** |
| Suites reported FAIL | **0** |
| Last suite reached | `v_lab` (6 passed, 0 failed, 23.0 s) |

**19 of 59 — no summary line, no exit code, no total.** This is **not** a passing tier and must not be read as one. The 19 suites that ran all passed, which is the only claim the file supports.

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

## 4. What was not run

DIR-D243 replaced this pin before I reached:

- `v_stepclock` ×10 at 430×932 on `81b0366` and on `main 6e59313`
- `s1_seam` ×5 at 430×932 on `81b0366` and on `main 6e59313`

**Nothing is claimed about them at this pin.** The `7731759` observations (stepclock 6/4 phone, intermittent; `s1_seam` S1-09 reproducing at phone width) stand as recorded in the `7731759` packet and are unaffected by this one.

## 5. Prepared but unused

`probe-stepclock.js` — a raw-capture page script written for DIR-D241(c), which wraps `window.__test.step` and records each call's return value, calendar/bank/counter before and after, call number, and whether waiting work or an open half remained. It touches no product file and no test file. **It did not run at this pin** and is carried forward.

---

*Prepared by Abacus. `qualified:false` remains the runner's verdict on this host and this document does not override it.*
