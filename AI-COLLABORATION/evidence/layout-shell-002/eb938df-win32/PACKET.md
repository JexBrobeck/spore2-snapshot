# DIR-D290 / D291 / D292 / D294 / D296 — Windows packet at eb938df

Evidence tree only (DIR-D296 §1). Base: director tip `8b01202`. The subject pin is
**`eb938dfd17b99edc6da414988674847b47b82927`** (`candidate/layout-shell-002`), referenced by SHA
throughout; the harness itself is not in this branch. The prior pin is `547edbc`
(`abacus/ls2-windows-547edbc`).

Machine: win32 x64, Node v24.23.0 (`toolchain/node-v24.23.0-win-x64`), Playwright 1.65.2,
Chromium 159.0.8154.6. Windows is the cross-check; Linux is the qualified tier (DIR-D294 §4). The
runner says so itself on every run: `"qualified":false,"mismatch":"platform win32 ≠ linux"`.

Runs were made in detached worktrees of `eb938df` and `547edbc`; nothing was written into either
pin's tree. Untracked screenshots produced by `v_shape` are not part of this packet.

---

## 0. Product byte identity, 547edbc → eb938df

`git diff --name-status 547edbc eb938df` — five files, all harness:

```
A  AI-COLLABORATION/preflight/layout-shell-001/BASELINE-LINUX.md
A  AI-COLLABORATION/preflight/layout-shell-001/baseline-index.json
A  AI-COLLABORATION/preflight/layout-shell-001/baseline-linux.json
M  AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js
M  AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
```

Zero files outside `AI-COLLABORATION/preflight/layout-shell-001/` changed. Independent of the diff:

- tree hash of every tracked path except that directory — `547edbc` and `eb938df` both
  `176aa73d391155324190a36e8bba53e78c8b717c7d76d536ca4443374f88ab84` (sha256 of `git ls-tree -r`).
- `baseline-main.json` blob — `030622107bc36fcfd6bc99733b14eff5451896d1` at both pins.

**Verdict: harness only; product bytes identical.** (Accepted in DIR-D291 §0.)

---

## 1. Page tier — `node tests/run.js --full --pages --only v_,s1_seam`

Run at `eb938df` from the worktree root. First run, runner's own summary line, verbatim:

```
FAILED: 58 of 61 tests, 894 checks passed, 3 failed, 0 skipped.
```

The three failing rows, verbatim from that run:

```
FAIL page  v_clock                      9 passed  1 failed  56.8 s
       FAIL x16 reaches 64 steps a second or says it is behind — 55.3 steps/s · 123 years a minute
FAIL page  v_shape (desktop)            4 passed  1 failed  11.2 s
       FAIL Town view draws within budget with ruins and a composed work — expected p90 < 40 ms a frame, measured median 17.0 ms, p90 61.7 ms (frame wait)
FAIL page  s1_seam                     24 passed  1 failed  138.8 s
       FAIL S1-09 a refused request (camera locked) is neither a descent nor an activation — no attempt produced the refusal pattern; the pair zoomed every time (dts [601,564,553])
```

Second run at the same pin (DIR-D294 §3), runner's own summary line, verbatim:

```
ALL GREEN: 61 of 61 tests, 897 checks passed, 0 failed, 0 skipped.
```

with `ok page  v_clock  10 passed  0 failed  57.5 s`, `ok page  v_shape (desktop)  5 passed  0 failed  10.9 s`
and `ok page  s1_seam  25 passed  0 failed  133.3 s`. CPU before the re-run: 54.8 %.

Logs: `logs/page-tier/tier-eb938df-first.txt`, `logs/page-tier/tier-eb938df-rerun.txt`.

### v_shape (desktop) in tier position — not reproduced

The first tier run failed `v_shape (desktop)` with **median 17.0 ms, p90 61.7 ms (frame wait)**.
The second tier run passed it. Standalone the same pin passes it six times over (below), with p90
23.5–28.0 ms. Under the DIR-D294/D296 classification rule (AUD-D243/D270) **WIN-VSHAPE-LOAD-001 is
not claimed**: the failure did not reappear under tier load, so there are no two sets of numbers
showing a load-only failure. It is recorded as **a finding — single failure, not reproduced**.
Both sets of numbers are reported here so the director can classify it independently.

---

## 2. check-layout-shell at 430x932 and 1400x850

Runner's own lines (one viewport per invocation, `MATRIX=chromium:<vp>`):

| pin | viewport | runner line |
|---|---|---|
| eb938df | 430x932 | `runner chromium:430x932: 9 passed, 3 failed, 0 inconclusive, 1 n/a — FAILED` |
| eb938df | 1400x850 | `runner chromium:1400x850: 0 passed, 0 failed, 2 inconclusive, 11 n/a — INCOMPLETE` |
| 547edbc | 430x932 | `runner chromium:430x932: 6 passed, 5 failed, 0 inconclusive, 1 n/a — FAILED` |
| 547edbc | 1400x850 | `runner chromium:1400x850: 0 passed, 1 failed, 0 inconclusive, 11 n/a — FAILED` |

**Baseline selection on win32.** `baseline-index.json` at `eb938df` holds two entries:
`win32/chromium/159.0.8154.6 → baseline-main.json` and `linux/chromium/158.0.8127.107 → baseline-linux.json`.
This machine is win32 with Chromium 159.0.8154.6, so the harness selects **`baseline-main.json`** —
confirmed directly by re-running the harness's own selection code against the file on disk (same
platform/build filter, same result), and by the runs themselves: the 430 camera parked at
`54,51,1.8` and the 1400 camera at `57,44,1.3`, both the `baseline-main.json` cameras for those
viewports, with `baseWhy: null` (no refusal) in `S-02.matched`. `baseline-linux.json` was never read.

**430x932 = 9 pass / 3 fail**, group statuses: `S-01 PASS, S-02 PASS, S-03 PASS, S-04 PASS, S-05 FAIL,
S-06 PASS, S-07 PASS, S-08 FAIL, S-09 PASS, S-10 FAIL, S-11 N/A, S-12 PASS, S-13 PASS`.

| group | verdict | tag |
|---|---|---|
| S-05 | FAIL | **KNOWN** — LS-ZOOM-01 (page zoom on `.fr-closeplay`); `S-05.pageZoom` is a NEW id added by DIR-D289 to stop the backlogged defect reading as a pass |
| S-08 | FAIL | **KNOWN** — guidance refresh/clear; FAIL at both pins (SAME) |
| S-10 | FAIL | **KNOWN** — containment / legacy parity / allowlist; FAIL at both pins (SAME); the allowlist row is expected on a win32 cross-check |

No NEW failure. (Accepted in DIR-D291 §2.)

**1400x850** is INCOMPLETE, not FAILED: `S-11.disclosed.viewCells` and `S-11.known.welcomeStep4` are
INCONCLUSIVE by design (disclosed rows, never passes). `S-11`'s measured rows — `clockRowH 106, play,
deep, speeds 4, rate, recentPresent, recentOnScreen` — are PASS and identical to the main baseline.
At `547edbc` the same viewport FAILED on `S-11.required.viewCells`; at `eb938df` that row is GONE and
its replacement `S-11.disclosed.viewCells` is INCONCLUSIVE (see the ledger).

---

## 3. Planted controls at 430x932 — 4/4 EARNED

`CONTROLS=1 PLANTS=wrongfixture,whywrong,whydead,n09 W=430 H=932`

```
clean chromium 430x932: 9 passed, 3 failed, 0 inconclusive, 0 page errors — FAILED
  wrongfixture     S-02.matched       clean PASS         planted FAIL         EARNED
  whywrong         S-04.journal       clean PASS         planted FAIL         EARNED
  whydead          S-04.journal       clean PASS         planted FAIL         EARNED
  n09              S-13.region.status clean PASS         planted FAIL         EARNED

CONTROL SUMMARY: 4 earned, 0 missed, 0 withheld, 0 invalid
```

Each plant installed (`plantInfo.installed: true`), each ran its **own** target row (the DIR-D288
`USER_ONLY` fix), and no page errors voided credit. What each one bit on:

- `wrongfixture` — `S-02.matched` detail: `fixtureHash: "planted-wrong-fixture-0000"` against
  `baseFixtureHash: "c46f594734bbb5e3"`. The live fingerprint is read after the plants install, so
  the row sees it.
- `whywrong` — all three journal rows `same: false`, `shown: {kind: "collapse"}` for every row: every
  Why? opened the same first subject.
- `whydead` — all three rows `cardOpen: false`, `shown: null`: the Why? opened nothing, and the
  previous row's card was not allowed to stand in.
- `n09` — `S-13.region.status` detail `{"top":{"vis":false,"hit":false,...}}` with `S-13.ground.status`
  still PASS: only the return to Region was broken, the zoom-in measured honestly.

Two harness observations, logged for later, not this pin (DIR-D291): PASS detail is not written to the
log when `ONLY` is unset; and `plantInfo` is snapshotted before S-13 runs, so `n09`'s own `armed`/`fired`
counters read `0/false` even though the plant demonstrably fired.

---

## 4. v_shape — direct, x3, phone and desktop

What was run, exactly: `tests/serve.js` serving `tests/v_shape.js` — the same two scripts `run.js`
spawns for a page suite — with the viewport variables `run.js` passes (`W=400 H=850` for phone,
`W=1400 H=850` for desktop), `GAME` set to the worktree root, `TIER=quick`, no CPU throttle
(`CPU` unset), no RAF cap (`RAF` unset). In this mode every check prints its `PASS … measured …` line.

| run | phone median | phone p90 | desktop median | desktop p90 | CPU during (phone) | CPU during (desktop) |
|---|---|---|---|---|---|---|
| 1 | 16.5 ms | **25.6 ms** | 16.3 ms | **23.5 ms** | 63.6 · 61.0 · 64.8 | 89.4 · 52.1 · 57.0 |
| 2 | 16.7 ms | **27.0 ms** | 16.6 ms | **26.1 ms** | 55.9 · 79.4 · 58.4 | 45.7 · 51.7 · 32.2 |
| 3 | 16.1 ms | **25.3 ms** | 16.6 ms | **28.0 ms** | 67.0 · 52.6 · 69.8 | 46.1 · 46.7 · 54.0 |

Budget: p90 < 40 ms a frame. All six inside it. Every run `5 passed, 0 failed`.
CPU before the runs ranged 27–71 % (load 38–57 %) across the six.

Logs: `logs/v_shape/vshape-{phone,desktop}-{1,2,3}.log`.

---

## 5. Push record

`abacus/ls2-windows-eb938df` carries the candidate commit `eb938df` — the ref the DIR-D294 §1 note
describes; it is left untouched. This packet is `abacus/ls2-windows-eb938df-packet`, based on
`8b01202`, evidence only.
