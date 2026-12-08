# LS2 Windows run @ 547edbc — evidence packet (DIR-D270 / D271 / D272 / D275 / D279)

**Agent:** Abacus (evidence steward / independent re-deriver)
**Pin:** `candidate/layout-shell-002` @ `547edbc2361e9467dd8ac70196e03402b9acbe8a`
**Branch base:** `5984ae622c65f00cf7cbca2fd0060cd2938a9a33` (director tip named in DIR-D270)
**Harness:** `check-layout-shell.js` @ `970736cb53f8`; `ls-authority.js` `ls-authority/2`
**Host:** Windows 11 Pro 10.0.26300, i5-9500 6c/6t, 16193 MB
**Runtime:** Node `24.23.0` win-x64, sha256 `1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25`
(= the qualified value), Playwright 1.65.2, acorn 8.19.0, Chromium 159.0.8154.6
**Runner line:** `"qualified":false,"mismatch":"platform win32 ≠ linux"` — unchanged, expected, not overridden

**Windows results are a cross-check, not the qualified tier. Nothing here is relabelled.**

---

## 0. A06 — no product file changed (DIR-D275)

Every file the diff touches between `7aafeb3` and `547edbc`:

```
M  AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js
M  tests/run.js
A  tests/ls_authority_scope.js
A  tests/ls_scope_probe.js
A  tests/evidence/layout-shell-002/  (19 evidence files)
```

**No product file changed.** `ls-authority.js` is harness, not product: the checker's own
`DECLARED_PROD` is `frame.css`, `frame.js`, `frontdoor.js`, `mapui.js`, `vis3d.js`,
`vis3d-loader.js`, `vis3d-surface.js`, and `ls-authority.js` is not in it. **Proceeded.**

---

## 1. Step 1 — full page tier, `--only v_,s1_seam`

**Runner's own summary line, verbatim:**

```
INCOMPLETE: 59 of 61 tests, 856 checks passed, 0 failed, 0 skipped.
```

61 rows selected (one more than at `7aafeb3`, as DIR-D276 said). Two rows INCOMPLETE, both with:

```
TEST ERROR page.evaluate: Target page, context or browser has been closed
INCOMPLETE: child exit 1
```

- `v_battle_watch (desktop)`
- `s1_seam`

`v_visual005_r3` **62/62 at both widths** — Freebuff's claim confirmed on Windows.

### 1b. The two INCOMPLETE rows, alone, ×3 each (DIR-D279 item 2)

**`s1_seam` alone — 25 passed, 0 failed, 3 of 3 runs.**

| Run | CPU before | Verdict | `lockedForMs` |
|---|---|---|---|
| 1 | 56% | 25/25 ok | 618 |
| 2 | 62% | 25/25 ok | 491 |
| 3 | 37% | 25/25 ok | 488 |

`S1-09` **PASS** in all three, e.g. run 1:
`{"lockedForMs":618,"attempts":[618],"zoomWhileLocked":[10.2,10.2],"atLock":{"view":"surface","desc":0,"acts":1,"last":"tap"},"afterLock":{"view":"surface","desc":0,"acts":2,"last":"zoom","tz":[10.2,12]}}`

**`v_battle_watch (desktop)` alone — 16 passed, 0 failed, 3 of 3 runs.**

| Run | CPU before | Verdict |
|---|---|---|
| 1 | 96% | 16/16 ok |
| 2 | 65% | 16/16 ok |
| 3 | 53% | 16/16 ok |

**Neither row reproduced its "Target page…closed" in isolation.** In the tier both sit at the
point where the runner has several browsers alive; alone each is green three times.
**Recorded as a tier-position effect, not a product failure — and not dismissed either: it is
the same class of observation that AUD-D243 warns about, so it is left visible rather than
explained away.**

---

## 2. Step 3 — the three plants, driven directly (DIR-D272 §3)

**Method note (LS-HARN-05, and my trap):** a bare `PLANT=` environment variable **does nothing**.
`runOne()` sets `process.env.PLANT = plant || ''`, and matrix mode calls `runOne(..., null, ...)`,
wiping it. My first attempt did exactly that and `S-12.p9` came back **PASS**, which looked like a
plant that does not bite. It was the invocation. The results below drive the checker module
directly, at 430×932.

| Plant | Mutation | Target | Expected | Actual | Verbatim |
|---|---|---|---|---|---|
| `settingsdrift` | a captured setting (deep-time speed) changes at the desktop boundary | `S-12.p9` | FAIL, diffs include `settings` | **FAIL ✓** | `"diffs":{"desktop":["settings"],"back":["settings"]}`, `pausedAt{phone:true,desk:true,back:true}` |
| `resumeboundary` | the world resumes as the wide screen comes up | `S-12.p9` | FAIL, "not paused", `pausedAt.desk:false` | **FAIL ✓** | `"why":["second: the world was not paused at this boundary (play=true)"]`, `"pausedAt":{"phone":true,"desk":false,"back":true}` |
| `deskswap` | the wide screen mounts a different node with the same id | `S-12.p8` | FAIL, `phoneDesk:false` | **FAIL ✓** | `"phoneDesk":false`, `tools:{sameNode:false,bothUnique:false}`, `danger` unaffected |

**Each plant fails its own target and leaves the other assertion green** — `deskswap` has `p9` ok,
`settingsdrift`/`resumeboundary` have `p8` ok. A discriminating control, not just a red light.

### 2b. Clean re-runs of S-12 on the unmodified tree after the plants (DIR-D279 item 1)

```
run 1: runner chromium:430x932: 6 passed, 5 failed, 0 inconclusive, 1 n/a — FAILED
run 2: runner chromium:430x932: 6 passed, 5 failed, 0 inconclusive, 1 n/a — FAILED
```

**Stable across runs**, and identical to the step-2 figure. The plants left nothing behind;
`S-12` itself passed in every plant run (p8/p9 as tabulated), so the five failures are the
known step-2 group, not plant residue.

---

## 3. Step 2 — S-01/S-05/S-09/S-12 at both widths

```
chromium:430x932:  6 passed, 5 failed, 0 inconclusive, 1 n/a — FAILED
chromium:1400x850: 0 passed, 1 failed, 0 inconclusive, 11 n/a — FAILED
```

### 3a. 430×932 — each failing assertion, KNOWN or NEW against the README list

The README's known-failure list names **S-01, S-04, S-05, S-08, S-09, S-10** as failing at step 2,
and says S-02, S-03, S-06, S-07 pass.

| Assertion | Detail (measured) | README list | Verdict |
|---|---|---|---|
| `S-04.journal` | `matches:false` — a row asked `{town,51}` and was shown `{event,173}` | **NOT in the list** | **NEW** |
| `S-04.oracles` | fixture loads; the A-4 oracle group fails | S-04 named (Atlas layer list, "Experiment here") | **KNOWN** |
| `S-05.pinch` | `atlas`/`journal`/`place` entries `ok:false` — `moved:false`, `delta:0` | "a pinch over an open Atlas/Journal tray does not zoom (delta 0)" | **KNOWN** |
| `S-05.doubletap` | `descendedTo:false`, `toFirstCellCentre:0.71`, `taps:0` | "the double tap descends but not to the first tapped cell" | **KNOWN** |
| `S-05.cancel` | `afterCancel:0`, `freshOnce:false` | S-05 group; `input.js` off limits (DIR-D229) | **KNOWN** |
| `S-05.tap` | `delta:0`, `once:false` | "a synthetic tap does not move `__activations`" | **KNOWN** |
| `S-08.refreshes` | `refreshes:0, samples:0` | "the advice text changes once in 10 s rather than three times, so the refresh-cycle premise does not hold" | **KNOWN** |
| `S-08.clearedByLoad` | `established:false` | "the guidance row is not in the Journal after a load" | **KNOWN** |

**Seven KNOWN, one NEW: `S-04.journal`.**

### 3b. `S-04.journal` ×3 — does the row count change between reading and tapping?

**Yes. It changes in every run, and differently each time.**

| Run | Rows captured | Sample mismatch |
|---|---|---|
| 1 | 3 `whys` | asked `{town,49}` → shown `{event,166}` |
| 2 | 3 `whys` | asked `{event,127}` → shown `null` |
| 3 | 3 `whys` | asked `{event,127}` → shown `{event,127}` in one row, `null` in another |

The `why` row is captured against a subject id, and by the time the card is read the Journal has
ingested newer entries, so the row that answers it has moved. **`inLedger` and the row count stay
consistent; what changes is which row the harness reads back.** **This is a read-back race in the
harness's own subject/row pairing, not a wrong card** — the card content is always a real entry.
**Reported as NEW and left open: it is not mine to classify, and it may be a harness defect
rather than a product one.**

### 3c. 1400×850 — the one failing assertion, named

```
ASSERT FAIL S-11.required.viewCells — {"now":false,"base":false,
  "note":"mandatory functionality: true is required; a false baseline cannot make this pass"}
```

**Eleven of twelve assertions are INCONCLUSIVE** (`S-01.*`, `S-02.*`, `S-10.*`). `S-12` correctly
reports **N/A** at this width (phone contract), as DIR-D276 said. **S-01/S-05/S-09 did not run at
this width** — they are INCONCLUSIVE, not passing. **The desktop run is not evidence that
S-01/S-05/S-09 are fine on desktop**, and I am not reporting it as such.

---

## 4. Step 3b — LS-HARN-03 closed (A03/A04)

### 4a. `ls_authority_scope` on the unmodified pin

```
13 passed, 0 failed
page errors: none
runner: 13 passed, 0 failed (returned counts) — ok: every check passed
```

### 4b. The LS-HARN-03 plant (A04) — SNAP copy naming a module constant, built from string parts

```
PASS LS-SCOPE-06 the plant is rejected in the page with ReferenceError naming the variable —
  {"threw":"page.evaluate: ReferenceError: VERSION is not defined\n    at SNAP_planted
   (eval at evaluate (:370:30), <anonymous>:1:78) …","value":null}
PASS LS-SCOPE-07 the restored oracle passes the same page.evaluate check again —
  {"threw":null,"version":"ls-authority/2","ok":true}
```

**The plant is rejected, the restored oracle passes.** The fix did not make the check stop checking.

### 4c. The strongest control — 7aafeb3's `ls-authority.js` swapped in

| Step | Result |
|---|---|
| swap in `7aafeb3:…/ls-authority.js` | 1 file, 3 insertions, 19 deletions |
| run | **7 passed, 6 failed** — exactly DIR-D276's prediction |
| first failure | `LS-SCOPE-01` — `page.evaluate: ReferenceError: VERSION is not defined` at `read`, called from `SNAP` |
| also failed | `LS-SCOPE-02`, `-05`, `-07`, `-08`, `-09` |
| restore | `cmp` against `547edbc` → **IDENTICAL** |
| re-run | **13 passed, 0 failed** |

### 4d. `ls_scope_probe.js` under Node 24.23.0 (for the record, not acceptance)

```
runtime: node 24.23.0
module VERSION: ls-authority/2
this runtime folds a module const into fn.toString(): false
run in a page context with no module scope: ok (version ls-authority/2 read inside the page)
```

---

## 5. Step 5 — `v_shape` desktop ×3, and the phone p90 from the same conditions

| Run | CPU | median | **p90** | Verdict |
|---|---|---|---|---|
| desktop 1 | 60% | 16.7 ms | **24.9 ms** | PASS |
| desktop 2 | 46% | 16.2 ms | **25.4 ms** | PASS |
| desktop 3 | 73% | 16.6 ms | **29.1 ms** | PASS |

**Phone p90 under the same conditions: 25.7 / 24.4 / 29.2 ms** (CPU 46 / 56 / 20%).

**All three desktop runs pass; no failure, so WIN-VSHAPE-LOAD-001 is not claimed and not needed.**
Per DIR-D271 condition 3, the classification has to rest on evidence: **no width failed, so there
is no failure to attribute.** Note for the record that phone at 20% CPU hit 29.2 ms while desktop
at 73% hit 29.1 ms — **p90 here does not track host load**, which is itself worth knowing before
anyone attributes a future p90 failure to load.

---

## 6. Step 4 — DIR-D271 J-A05 negative controls (P-a / P-b / P-c)

Mutation: `frame.js` (the presentation cursor). Restored and `cmp`-verified afterwards.

| Control | Mutation | Expected | Actual | J-A05 line, verbatim |
|---|---|---|---|---|
| **P-a** | delete `jSeen.clear()` from the world watcher (line 446) | PASS — ids are world-qualified, so the clear is redundant | **PASS ✓** 18/18 | `{"want":903,"got":903,"rows":1,"inLog":1,"inLedger":1,"lids":[919,918,917,916,915,914]}` |
| **P-b** | P-a plus `const jKey = id => String(id);` (drop the world) | FAIL — the old number is skipped in the new world | **FAIL ✓** 17/1 | `{"want":903,"got":903,"rows":0,"inLog":0,"inLedger":1,"lids":[919,918,917,916,915,914]}` |
| **P-c** | P-b with `jSeen.clear()` restored | PASS | **PASS ✓** 18/18 | `{"want":903,"got":903,"rows":1,"inLog":1,"inLedger":1,"lids":[919,918,917,916,915,914]}` |

**All three behaved exactly as DIR-D271 predicted. J-A05 can detect a cursor that carries over
into a new world** — P-b is the proof: `rows:0, inLog:0` while `inLedger:1`, i.e. the entry was
in the ledger and never reached the Journal.

**Restored:** `cmp frame.js` against `547edbc` → **IDENTICAL**; clean `ls_journal` re-run
**18 passed, 0 failed**.

---

## 7. What is NOT claimed

- **Not a qualification.** `qualified:false` on every run; Windows is a cross-check.
- **Not a clean page tier.** `INCOMPLETE: 59 of 61` — two rows did not produce a verdict in the tier.
- **Not desktop evidence for S-01/S-05/S-09.** At 1400×850 they are INCONCLUSIVE, not passing.
- **`S-04.journal` is not classified.** It is NEW against the README list, it reproduces ×3, and
  the mechanism is a read-back race in the harness's subject/row pairing. **The call is the
  Director's, not mine.**
