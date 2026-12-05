# LAYOUT-SHELL-001 preflight — harness only (correction round r2)

Branch `candidate/layout-shell-001-r2`, cut from `b5d96f3` (the harness GPT-6.2 reviewed). The application tree is
`051d63b`, the merged PHONE-FIT head the spec's baseline means; the only diff is inside this directory (`S-10.allowlist`
checks it on every run, and it is green).
Still **no layout code**: one harness, its runner, a tests-only gesture fixture with its own qualification runner, the
matched baseline, the C-A3 inventory, the PF/OW mapping, and their logs. DIR-D169, corrected under DIR-D172 / LS-H01–H10.

## What r2 changed, finding by finding

| finding | what the harness now does |
| --- | --- |
| LS-H01 | `S-02` divides by the **usable visual viewport** (`visualViewport` offset/width/height, area), subtracts the **union of painted obstruction** computed over `document.body *` (background, border, image, own text — *including* permitted chrome, which used to be excused), clips that to the world ∩ viewport, and verifies the active world by hit test at its centre instead of assuming `#map`. `S-02.delta` has its own plant (`deltashort`) that raises the area without reaching the margin, so the two clauses fail independently. |
| LS-H02 | `S-03` walks the **ordered** transitions Time → Journal → Atlas → World → Place → Experiment and back, proving each requested tray actually opened and the previous one closed (not "some tray is visible"); `S-03.close` first establishes a visible tray before testing ✕ / Escape / dock; `S-03.armed` is exercised **after every tray is closed**; `S-03.postdisarm` then performs a real two-finger pinch through the driver. |
| LS-H03 | `S-04` is outcome-based on all three A-4 worlds (`mature`=realms, `barren`=frozen, `unclaimed`=young): Time measures years-per-minute at two speeds and at deep time, Journal resolves two **distinct Why subjects** through `Story.subjectForText`, Atlas proves view identity, layer identity, zoom changing the camera, and **asymmetric minimap targets across the seam**, World drives a real feature, Place proves identity; `S-04.init` counts the panels that initialise without the legacy rail. The Time sequence pauses the world before it measures advance. |
| LS-H04 | `S-05` runs the shared driver in `ls-gestures.js` (explicit CDP touch sequences, event-time stamps, cancel, held second finger) — the same driver and assertion helpers are first **qualified against `gesture-fixture.html`** by `run-gesture-fixture.js`: the pinch matrix in both renderers, a held second finger past 350 ms, cancel, exactly-once by activation count, adjacent cells for first-cell descent, event time vs handler time. WebKit is `INCONCLUSIVE` wherever it cannot deliver the events. |
| LS-H05 | the dock plant moves the dock **between samples** (`__lsTickDock`, tick 2), banner interception is probed **outside the banner's box** on all four sides, and `S-08` reads the real Journal top entry and the dock dot across three **real reloads**, then both clearing paths (restore, new world). |
| LS-H06 | `cancelacts` is registered on **window capture**, so it runs before `frontdoor.js`'s document-capture confirm handler; every `[data-danger]` path is enumerated and driven by **real keyboard** (Enter to open, real Tab/Shift+Tab cycle, real Escape, real Enter on Cancel). A later probe can no longer overwrite a failure an earlier one found. |
| LS-H07 | `S-10.containment` uses `Saves.hash(Saves.snapshot())` **plus exact energy** (`__sys().bank`) **plus the planet's RNG stream** (`__planet.rs`) **plus view/year**, opens every tray including Place and Experiment, proves the world stayed paused, compares matched legacy actions against the recorded main state, and enforces the production-file allowlist. `rngtray` is RNG-only (one draw, no energy). |
| LS-H08 | every plant is a real DOM/behaviour mutation and reports `installed`; a plant is **re-installed after every real reload** (a page-lifetime plant silently vanished in the old S-08), and `S-08.clear` can no longer pass vacuously when there is no Journal to clear — it is `INCONCLUSIVE` until the guidance it clears was established. |
| LS-H09 | the runner carries **EARNED / MISSED / WITHHELD / INVALID**, page errors void credit in both directions, every log carries provenance (application sha, harness sha, request-shape sha, command, browser+version, viewport, fixture, mutation, timestamp), and the r2 logs sit **beside** the b5d96f3 logs, never instead of them. |
| LS-H10 | `S-11` carries the 19 C-A3 rows from `c-a3-inventory.json` one assertion per row, keeps the clock row as its own group, and `S-10.mapping` validates that every PF/OW row and every C-A3 row names a successor that actually exists in this run. |

Two harness defects the round found in its own work, and fixed:

* **A page-lifetime plant did not survive S-08's reloads.** `cancelacts` was therefore inert on the planted run for a
  second, independent reason after the listener-order bug: it was installed, then destroyed by `page.reload()`. It is now
  reinstalled after each reload, and the assertion merges every Cancel path instead of letting the keyboard probe
  overwrite an earlier failure.
* **`S-08.clear` passed vacuously on main.** With no Journal, no dot and no guidance, "cleared" was trivially true.
  It now requires `S-08.direct`'s pre-condition (guidance established on every sample) before it can pass.

## Files (the whole diff)

| file | why |
| --- | --- |
| `check-layout-shell.js` | S-01…S-11, one assertion per clause, semantic locators, the planted-control registry |
| `run-layout-shell.js` | the matrix runner (exit 0/1/2) and the control sweep with EARNED/MISSED/WITHHELD/INVALID |
| `ls-gestures.js` | the shared gesture driver (explicit CDP touch sequences, event timestamps, cancel, hold) |
| `gesture-fixture.html`, `gesture-fixture-check.js`, `run-gesture-fixture.js` | the tests-only fixture that qualifies that driver, and its own planted defects |
| `c-a3-inventory.json`, `c-a3-inventory.md` | every desktop C-A3 row, its authority, and which S-11 assertion carries it |
| `baseline-main.json` | the matched main baseline, **per browser**, re-captured with the LS-H01 metric |
| `sf-mapping.json` | every PF-A/OW check → unchanged · superseded by S-ID · native-only; each row names its S-assertion |
| `run-r2-batch.sh` | capture → matrix → sweeps, in one reproducible command |
| `logs/*.log` | the b5d96f3 logs (untouched) and the `r2-*` logs of this round |

## How to run

```sh
sh AI-COLLABORATION/preflight/layout-shell-001/run-r2-batch.sh                 # capture, matrix, both sweeps
bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js         # driver qualification (Chromium + WebKit)
LOGDIR=… CONTROLS=1 bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js
CONTROLS=1 W=430 H=932 PLANTS=cancelacts bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
CAPTURE=1 MATRIX=chromium:430x932 bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
```

Matrix: Chromium 360×740, 390×844, 400×850, 412×915, 430×932; WebKit 430×932; Chromium 1400×850 for S-11.
Exit 0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive, a browser that would not
start, or a page error). The four carried suites (S-10) are skipped unless `RUN_SUITES=1`.

## Status rules

Assertion level: `PASS` the clause holds · `FAIL` measured and does not hold · `N/A` does not apply at this viewport ·
`INCONCLUSIVE` applies but could not be qualified. A check is `FAIL` if any assertion fails, `INCONCLUSIVE` if none failed
and any is inconclusive, `N/A` when every assertion is N/A. Every non-passing assertion prints its own measurement.

Control level (LS-H09): `EARNED` the clean twin passes the target and the planted run fails it, in a valid run ·
`MISSED` the clean twin passes and the plant does not bite (a harness defect, exit 1) · `WITHHELD` the clean twin does not
pass that assertion on this build, so nothing can be credited · `INVALID` the assertion ids do not line up, the plant
never installed on a green twin, or a page error voided the run (exit 1). A plant is never credited for turning something
red on a build where the assertion was already red.

## Semantic locators, not CSS guesses

The dock is "four buttons naming Time, Journal, Atlas, Place" (fallback `[data-dock]`); the top line is "a button naming
the year in the top 80 px"; trays are `role=dialog|region` named by their title, or `[data-tray]`; a banner is a
`[role=status]` that carries the text just posted; a danger is `[data-danger]`; the confirm is `role=dialog[aria-modal]`
or `.fr-confirm`. `S-01` prints `via.dock`, `via.topLine` and which fallback it used.

On `051d63b` **none of those exist**: the shell is still the legacy `frame.js` layout (`.fr-tools` rail, no dock, no
trays, no Journal), so every phone check fails or is inconclusive for the reasons the spec predicts. That is the state the
harness is meant to be red in.

## The matched baseline (`baseline-main.json`)

Re-captured from this tree with `CAPTURE=1`, fixture `tests/fixtures/realms.s2w.txt` (`c46f594734bbb5e3`), camera parked by
three equal reads, keyed **per browser and viewport** (`chromium:430x932`, `webkit:430x932`, …) so a WebKit run can never
be compared against a Chromium baseline.

| viewport | unobstructed (usable viewport) | was (v1 metric) |
| --- | --- | --- |
| chromium 360×740 | 49.61 % | 52.43 % |
| chromium 390×844 | 57.20 % | 59.42 % |
| chromium 400×850 | 60.82 % | 61.24 % |
| chromium 412×915 | 62.87 % | 64.14 % |
| chromium 430×932 | 65.07 % | 66.94 % |
| webkit 430×932 | 64.47 % | 66.94 % (Chromium's) |
| chromium 1400×850 | 80.14 % | 80.86 % |

Main is 49–65 % unobstructed on every phone width, so `S-02.floor` fails by 5–20 pp and `S-02.delta` by construction:
the baseline itself is below A-1's 70 %.

## Planted controls

`PLANT=<id>` registers a real mutation; `run-layout-shell.js` maps each to the assertion it must break and compares two
runs. Creditable on `051d63b` (their target assertion genuinely passes here):

| plant | assertion | clean twin | planted | credit |
| --- | --- | --- | --- | --- |
| `interceptor` | S-01.grid | PASS | FAIL | **EARNED** |
| `nopan` | S-05.drag | PASS | FAIL | **EARNED** |
| `rewriteadvice` | S-05.norewrite | PASS | FAIL | **EARNED** |
| `cancelacts` | S-09.cancel | PASS | FAIL | **EARNED** |
| `bannernel` | S-07.expiry | PASS | FAIL | **EARNED** |
| `a3false` (1400×850) | S-11.clockRowH | PASS | FAIL | **EARNED** |
| `staleadvice` | S-08.clear | INCONCLUSIVE | INCONCLUSIVE | **WITHHELD** |

`staleadvice` is withheld rather than credited: `S-08.clear` can no longer pass vacuously, and a build with no Journal
has nothing to clear, so the assertion is inconclusive and the plant cannot be measured against it. Every other registered
plant targets an assertion that is red on `051d63b` (no dock, no trays, no banner placement, no containment surface), so
the sweep reports it `WITHHELD` — the rule working as specified, not a gap in the plants.

The gesture driver's own fixture is fully qualified in both directions: the clean Chromium run passes every probe and
**8 of 8 plants are EARNED** (`swallow2` pinch, `guardearly` guard, `secondcell` double tap, `handlertime` event time,
`canceltap` cancel, `dupact` tap, `finaldrag` drag, `longpressdbl` long press); WebKit reports INCONCLUSIVE where it
cannot deliver the events.

## Result on `051d63b`

`LOGDIR=…` writes one `r2-*` log per run with its provenance header; the b5d96f3 logs are still in `logs/` beside them.
Check-level disposition per run:

| run | passed | failed | inconclusive | n/a | disposition |
| --- | --- | --- | --- | --- | --- |
| chromium 360×740 | 0 | 10 | 0 | 1 | FAILED |
| chromium 390×844 | 0 | 10 | 0 | 1 | FAILED |
| chromium 400×850 | 0 | 10 | 0 | 1 | FAILED |
| chromium 412×915 | 0 | 10 | 0 | 1 | FAILED |
| chromium 430×932 | 0 | 10 | 0 | 1 | FAILED |
| webkit 430×932 | 0 | 9 | 1 | 1 | FAILED |
| chromium 1400×850 | 1 | 0 | 0 | 10 | ok (S-11 only) |

Assertion-level on chromium 430×932: **green** `S-01.grid`, `S-02.matched`, `S-05.drag`, `S-05.doubletap`, `S-05.tap`,
`S-05.guard`, `S-05.norewrite`, `S-07.single`, `S-07.place`, `S-07.nonintercept`, `S-07.expiry`, `S-09.paths`,
`S-09.cancel`, `S-10.mapping`, `S-10.legacy`, `S-10.allowlist`; **inconclusive** `S-01.armed`, `S-04.longpress`,
`S-08.clear`, `S-10.suites`; **red** everything the shell owns (chrome, the 70 % floor and its margin, trays, A-4 oracles,
dock targets, banner copy, Journal guidance, focus/name/trap/Escape, containment). WebKit is identical except that it
delivers no touch sequences through CDP, so S-05 reports `INCONCLUSIVE` there instead of a measured red — the native
iPhone remains the evidence for those, as `sf-mapping.json`'s native-only rows already say.

At 1400×850 all 19 `S-11` rows pass individually against the re-captured baseline: the six clock-row keys, the eleven
C-A3 rows the harness measures, and `recentException` (present and on screen, position not compared).

So the harness is red on main for exactly the reasons the spec predicts, and green only where main already satisfies the
contract — which is what makes the six EARNED controls above meaningful.

## What is not done here, by design

No layout code, no CSS, no markup. The harness is red on `051d63b` because the shell it specifies does not exist yet;
the control sweep is a statement about the harness, and it becomes a statement about an implementation only when the
branch that draws the shell is measured with the same harness. The owner-visible plane (how the page looks) is not
asserted: that is the Owner's review, not a measurement this harness can make.
