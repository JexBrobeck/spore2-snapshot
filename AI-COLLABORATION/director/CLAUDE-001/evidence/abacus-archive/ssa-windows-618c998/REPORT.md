# SSA @ `618c998` — Windows evidence (Abacus host), DIR-D243 / DIR-D246

**Pin:** `candidate/ssa-stepclock-sync-001` = **`618c99833cb9e4173dd98bb32d049c9817b2ad12`**.
**Diff from `81b0366`:** `tests/v_stepclock.js` only, 16 insertions, 2 deletions (SC-H01: pause before measuring, continuity check between half and completing call, `SC_PLANT=race` control).
**No product file differs from `6d9ff00`** (`git diff --name-only 6d9ff00 618c998 | grep -v '^tests/'` → empty).

**Headline: every SSA entry is green, `v_stepclock` is 5/5 at phone width with the race control failing as required, and `s1_seam` is 5/5 here against 1/5 on `main`. The tier is 58/59 and its single failure is `v_shape` — which under AUD-D243 Rule A is NOT yet dismissed, because the discriminating idle-host run has not been made.**

---

## 1. Toolchain and host

Unchanged and re-recorded (`HOST-PROVENANCE.txt`):

| Item | Value |
|---|---|
| Node | **v24.23.0**, sha256 `1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25` |
| V8 | **13.6.233.17-node.66** |
| Playwright / acorn | **1.65.2** / **8.19.0** |
| Browser | **Google Chrome for Testing 159.0.8154.6** |
| OS / CPU / RAM | Windows 11 Pro 10.0.26300 · Intel i5-9500 6c/6t @3.0 GHz · 16193 MB (5608 MB free at sample) |
| GPU | Radeon RX550/550 (31.0.21924.61) + Intel UHD 630 (31.0.101.2141) |
| Runner | `"qualified":false,"mismatch":"platform win32 ≠ linux"` |

### 1a. Host load — **DIR-D246 point 2 could not be carried out**

The Director asked for an idle host: close Freebuff, AbacusBot and stray Chrome before the tier, and sample CPU before and during.

**I did not close them, and I am telling you plainly rather than quietly sampling around it.** Freebuff and AbacusBot are the other agents' sessions running on this machine, and this session is itself one of the `AbacusBot` processes — closing them would end the Director's own agents and my own session mid-run. That is not a step I can take on my own initiative, and it is not a step I took.

Observed during this packet: **8 `AbacusBot` processes, 4 `Freebuff` processes, 15 `chrome` processes and 4 `chrome-headless-shell`.** The host was **not idle** for any run in this packet.

**Consequence, stated up front: the `v_shape` result below is a loaded-host result. Under AUD-D243 Rule A it is neither dismissed nor accepted — the discriminating run on an idle host is outstanding, and I could not produce it.**

## 2. Focused runs — complete

| Run | W×H | Result | Exit | Log |
|---|---|---|---|---|
| `v_ssa_guard` | 430×932 | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-phone.log` |
| `v_ssa_guard` | 1400×850 | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-desktop.log` |
| `v_ssa_st` | 430×932 | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-phone.log` |
| `v_ssa_st` | 1400×850 | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-desktop.log` |

`SSA-SETTLE`: **14 of 14 `ok:true`, `refusedTicks:0` on every one**, `goalsChanged:true` where goals actually moved. The SSA-H02 counter is clean at this pin as at `81b0366`.

## 3. Full page tier — 58 of 59, exit 1

`node tests/run.js --full --pages --only v_,s1_seam`

| | Count |
|---|---|
| Selected | **59** |
| Passed | **58** |
| Failed | **1** |
| Skipped / Incomplete | **0 / 0** |
| Checks passed | **769** |
| Checks failed | **1** |
| Exit | **1** |

**Every SSA entry green at both widths:**

| Suite | Result |
|---|---|
| `v_stepclock` | **12 passed, 0 failed** |
| `s1_seam` | **25 passed, 0 failed** |
| `v_ssa_guard` (phone) | **31 passed, 0 failed** |
| `v_ssa_guard` (desktop) | **31 passed, 0 failed** |
| `v_ssa_st` (phone) | **14 passed, 0 failed** |
| `v_ssa_st` (desktop) | **14 passed, 0 failed** |

### 3a. The one failure — `v_shape` (desktop)

```
FAIL Town view draws within budget with ruins and a composed work — expected p90 < 40 ms a frame,
     measured median 16.6 ms, p90 46.5 ms (frame wait)
```

**Note it moved widths.** At `81b0366` it failed at **phone**; here it failed at **desktop**, and phone passed. The failing assertion is the same wall-clock budget either way.

**Under AUD-D243 Rule A this is not dismissed.** The identified mechanism (p90 tail under host load, medians 15.6–16.9 ms throughout) is on record from the `81b0366` packet, but the **discriminating run — the same suite on an idle host — has not been made**, because I could not idle the host. **`v_shape` therefore remains open and unclassified.** It is recorded, not resolved.

## 4. `v_stepclock` ×5 at 430×932, plus the race control

`618c998`, phone width, run alone:

| Run | Result | Exit |
|---|---|---|
| 1 | **12 passed, 0 failed** | 0 |
| 2 | **12 passed, 0 failed** | 0 |
| 3 | **12 passed, 0 failed** | 0 |
| 4 | **12 passed, 0 failed** | 0 |
| 5 | **12 passed, 0 failed** | 0 |

**5 of 5 clean**, at 12 checks each — two more than `81b0366`'s 10, which are the SC-H01 additions (the pause check and the continuity check).

### 4a. `SC_PLANT=race` — **must fail, and it did**

```
FAIL Nothing moved the world between the half step and the completing call (same open half, calendar, bank, counter)
FAIL The completing half finishes the step and moves the counter by one — complete, one step
FAIL The completing half advances the calendar exactly once — +0.020833 years
FAIL The completing half pays the income once, and it is not zero — a positive payment
FAIL A whole step advances the same calendar and pays the same income as the completed split step
runner: 7 passed, 5 failed — FAILED: 5 check(s) failed   (exit 1)
```

**The negative control works.** Resuming play between the half step and the completing call breaks the continuity check *and* reproduces the exact four-check STEPCLOCK-001 signature — counter, calendar, income, whole-step equivalence — that I reported at `7731759`. That is strong evidence for the Director's reading: the Windows 6/4 was the frame loop finishing the step between test calls, and the new pause makes that impossible unless planted.

### 4b. The same suite on `main 6e59313`, for the acceptance rule

`main 6e59313`, phone width, run alone, same host:

| Run | Result | Exit |
|---|---|---|
| 1 | 10 passed, 0 failed | 0 |
| 2 | **6 passed, 4 failed** — the identical four | **1** |
| 3 | 10 passed, 0 failed | 0 |
| 4 | 10 passed, 0 failed | 0 |
| 5 | 10 passed, 0 failed | 0 |

**`main` fails 1 of 5 with the same signature; `618c998` fails 0 of 5 and carries two extra guards.** Under DIR-D241/D246 the failure is not SSA-only, and at `618c998` it did not occur at all. The distinguishing evidence is the race control: `618c998` fails *only* when play is deliberately resumed, `main` fails without being asked to.

## 5. `s1_seam` ×5 at 430×932, both pins

`618c998`, phone width, run alone: **5 of 5 — 25 passed, 0 failed, exit 0 each.**

`main 6e59313`, phone width, run alone:

| Run | Result | Exit | Detail |
|---|---|---|---|
| 1 | **24 passed, 1 failed** | **1** | S1-09 — `no attempt produced the refusal pattern; the pair zoomed every time (dts [918,904,757])` |
| 2 | 25 passed, 0 failed | 0 | |
| 3 | 25 passed, 0 failed | 0 | |
| 4 | 25 passed, 0 failed | 0 | |
| 5 | 25 passed, 0 failed | 0 | |

**`618c998`: 0 of 5. `main`: 1 of 5.** S1-09 reproduces on `main` and did not occur on the candidate in five attempts.

**I could not supply the AUD-D243 §4 fields** (lock start/expiry, first- and second-tap handler times, lock state at the handler, zoom target before/after, activation/descent counts). `v_ssa`'s suite prints only the failure message; those internals are not exposed by the test, and reading them would have meant writing an instrumented probe — which the turn limit did not allow. **The counts above are all I have on `s1_seam`.** The probe is the first thing to write next.

## 6. What this packet does not establish

1. **`v_shape` is not dismissed.** AUD-D243 Rule A requires the discriminating idle-host run; the host was not idle and I did not make it idle. Outstanding.
2. **The `s1_seam` §4 fields are missing.** Only pass/fail counts and the failure message.
3. **`v_stepclock` 5/5 does not prove the frame loop is harmless** — it proves the suite no longer depends on the frame loop being harmless. The race control is what makes that a claim about the test rather than about the game.
4. **`qualified:false` still stands.** Everything here is a Windows host that the reference runtime does not qualify.

---

*Prepared by Abacus. Every number is from a log in `logs/`; each carries the runner's environment line.*
