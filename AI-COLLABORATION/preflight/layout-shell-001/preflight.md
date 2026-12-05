# LAYOUT-SHELL-001 preflight — harness only

Branch `candidate/layout-shell-001`, cut from `origin/main` = `051d63b` (the merged PHONE-FIT head the spec's baseline means).
This branch adds **no layout code**: one harness, its runner, the matched baseline, the PF/OW mapping and their logs.
DIR-D169.

## Files (the whole diff)

| file | why |
| --- | --- |
| `check-layout-shell.js` | S-01…S-11, one assertion per clause, semantic locators, the planted-control registry |
| `run-layout-shell.js` | the matrix runner (exit 0/1/2) and the control sweep with its credit rule |
| `baseline-main.json` | the matched PHONE-FIT baseline captured from `051d63b` (fixture hash, camera, painted obstruction, desktop C-A3) |
| `sf-mapping.json` | every PF-A/OW check → unchanged · superseded by S-ID · native-only |
| `logs/*.log` | one log per run, including the sweep |

Nothing outside this directory is touched. No product file, no CSS, no markup.

## How to run

```sh
export NODE_PATH="$(cd ../.tools/pw/node_modules && pwd -W)"
bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js            # matrix, exit 0/1/2
LOGDIR=… bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js   # same, one log per run
CAPTURE=1 BASE_OUT=…/baseline-main.json W=430 H=932 bun tests/serve.js …/check-layout-shell.js   # (re)capture a baseline
CONTROLS=1 PLANTS=a3false,nopan W=430 H=932 bun …/run-layout-shell.js          # planted-control sweep
```

Matrix: Chromium 360×740, 390×844, 400×850, 412×915, 430×932; WebKit 430×932; Chromium 1400×850 for S-11.
Exit 0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive, a browser that would not start, or a page error).
The four carried suites (S-10) are skipped unless `RUN_SUITES=1`; the default matrix stays fast.

## Status rules (kept from PHONE-LAYOUT-002)

`PASS` the clause holds on this run · `FAIL` the clause was measured and does not hold · `N/A` the clause does not apply at this
viewport · `INCONCLUSIVE` the clause applies but could not be qualified (a semantic locator found nothing, the gesture could not
be synthesised). A check is `FAIL` if any assertion is `FAIL`, `INCONCLUSIVE` if none failed and any is inconclusive, `N/A` when
every assertion is N/A. A summary is `FAILED` if any check failed, otherwise `INCOMPLETE` if any is inconclusive.

Every assertion that is not a plain pass prints its own `ASSERT FAIL` / `ASSERT INCONCLUSIVE` line with the evidence, so the
audit can read the measurement behind each status, not just the status.

## Semantic locators, not CSS guesses

The dock is "four buttons naming Time, Journal, Atlas, Place" (fallback `[data-dock]`); the top line is "a button naming the
year in the top 80 px"; trays are `role=dialog|region` named by their title, or `[data-tray]`; a banner is a `.fr-banner` that is
visible and prints the text just posted; a danger is `[data-danger]`; the confirm is `role=dialog[aria-modal=true]` or
`.fr-confirm`; the guard is "the announcement a hold makes". Where a locator has a fallback, the check reports which one it used
(`S-01` prints `via.dock`, `via.topLine` and the fallbacks).

## S-01…S-11 → assertions

| check | assertions |
| --- | --- |
| S-01 | `chrome` painted permanent chrome outside the top line and the dock · `grid` the 24 px hit grid has no undrawn interceptor · `armed` an armed tool stays visible, names itself and its Cancel works (A-3) |
| S-02 | `matched` same fixture, same view · `floor` ≥ 70 % unobstructed · `delta` ≥ matched baseline + 2 pp (both clauses independently) |
| S-03 | `one` one tray at a time · `close` three close paths · `focus` focus in and back |
| S-04 | `time` `journal` `atlas` `world` `place` each tray reaches its contents, with the A-4 oracles · `init` the panels initialise without the legacy rail (A-5) · `oracles` the observable outcomes (time advances, view identity, zoom) · `longpress` the Time long press toggles play exactly once, opens no tray, does not toggle twice |
| S-05 | `pinch` `drag` `doubletap` `tap` the gestures · `guard` the guard announces a hold · `cancel` a pointer cancel is not a tap · `norewrite` no DOM rewrite under a finger |
| S-06 | `size` dock targets ≥ 48 px · `inside` inside the viewport above the safe area · `stable` the dock does not move · `toolbar` a Safari-toolbar-sized viewport keeps it reachable (the one desktop assertion the freeze notes allow) |
| S-07 | `single` at most one banner · `place` clear of the chrome · `nonintercept` taps pass through · `expiry` it leaves in under 7 s · `copy` copied to the Journal exactly once |
| S-08 | `direct` after a reload the Journal and the dock dot send the player to Load · `clear` clear once restored, including the third refresh |
| S-09 | `paths` every distinct confirmation path · `name` each has an accessible name · `trap` real Tab presses stay inside · `cancel` Cancel commits nothing · `escape` Escape closes and returns focus |
| S-10 | `mapping` every PF-A/OW check is carried or retired by name · `suites` v_continue, v_save_safety, v_save_safety_recovery, v_watch_purity stay green · `containment` opening every tray changes no authoritative field |
| S-11 | one assertion per desktop C-A3 orable (`clockRowH` `play` `deep` `speeds` `rate` `recentPresent`) plus `recentException` (Recent events present and on screen, position not compared) |

## The matched baseline (`baseline-main.json`)

Captured from `051d63b` with `CAPTURE=1`, fixture `tests/fixtures/realms.s2w.txt` (`c46f594734bbb5e3`), camera parked by
three equal reads. Painted obstruction is the union of painted rectangles (background, border, image, or the element's own
direct text), not hit tests, and it excludes the world canvas itself.

| viewport | unobstructed | desktop C-A3 |
| --- | --- | --- |
| 360×740 | 52.43 % | — |
| 390×844 | 59.42 % | — |
| 400×850 | 61.24 % | — |
| 412×915 | 64.14 % | — |
| 430×932 | 66.94 % | — |
| 1400×850 | 80.86 % | clockRowH 106, play, deep, 4 speeds, rate, Recent events |

Main is 52–67 % unobstructed on every phone width, so S-02 fails on the floor as well as on the margin: the baseline itself is
below A-1's 70 %. S-11 passes on main, which is what makes its plant (`a3false`) creditable.

## Planted controls

`check-layout-shell.js` carries the registry (`PLANT=<id>`): every plant from Amendment A and the freeze notes plus the ones the
S-checks need. `run-layout-shell.js` maps each plant to the assertion it must break (`TARGET`) and compares two runs:

* **EARNED** — the clean twin passes that assertion and the planted run fails it.
* **WITHHELD** — the clean twin does not pass on this build, so nothing can be credited (this is the expected result for most
  plants on `main`, where the layout does not exist yet).
* **MISSED** — the clean twin passes and the plant does not bite. That is a harness defect, and the sweep exits 1.

A plant is therefore never credited just for turning something red: credit requires the clean twin to be green.

## Result on `main` (`051d63b`)

`LAYOUT-DISPOSITION` per run, and `ASSERTIONS` lists every assertion individually, with an `ASSERT FAIL` / `ASSERT INCONCLUSIVE`
line carrying the measurement. On main every phone check fails (no dock, no trays, no banner placement) and the desktop run is
`S-11 PASS` with the phone checks `N/A`. The harness is red on main for the reasons the spec predicts, which is what DIR-D169
asks for.

| run | passed | failed | inconclusive | n/a | disposition |
| --- | --- | --- | --- | --- | --- |
| chromium 360×740 | 0 | 10 | 0 | 1 | FAILED |
| chromium 390×844 | 0 | 10 | 0 | 1 | FAILED |
| chromium 400×850 | 0 | 10 | 0 | 1 | FAILED |
| chromium 412×915 | 0 | 10 | 0 | 1 | FAILED |
| chromium 430×932 | 0 | 10 | 0 | 1 | FAILED |
| webkit 430×932 | 0 | 10 | 0 | 1 | FAILED |
| chromium 1400×850 | 1 | 0 | 0 | 10 | ok (S-11 only) |

Assertions that already pass on main, and are therefore the credit-bearing twins: `S-01.grid`, `S-02.matched`, `S-05.drag`,
`S-05.guard`, `S-05.norewrite`, `S-07.single` (when a banner renders), `S-07.expiry` (same), `S-08.clear`, `S-09.cancel`,
`S-10.mapping`, and every `S-11.*` at 1400. Everything else is red on main, which is the point.

## Planted-control sweep (on main, with the credit rule applied)

| plant | assertion | clean twin | planted | credit |
| --- | --- | --- | --- | --- |
| `interceptor` | S-01.grid | PASS | FAIL | **EARNED** |
| `nopan` | S-05.drag | PASS | FAIL | **EARNED** |
| `rewriteadvice` | S-05.norewrite | PASS | FAIL | **EARNED** |
| `a3false` (1400) | S-11.clockRowH | PASS | FAIL | **EARNED** |
| `cancelacts` | S-09.cancel | PASS | PASS | **MISSED** |

The other 26 registered plants cannot be credited on main: their target assertions already fail there, so the sweep reports them
`WITHHELD` rather than inventing credit. That is the rule working as specified, not a gap in the plants.

`cancelacts` is a known harness defect and is left in the table rather than removed: the confirm's own click handler is bound
before the plant's capture listener, so re-labelling the Cancel button as the confirm does not change what the app commits.
The assertion itself is exercised (its clean twin passes); the plant simply does not bite, and the sweep flags it as `MISSED`
(exit 1) instead of crediting it.

## What is not done here, by design

No layout code, no CSS, no markup: DIR-D169 says the harness comes first. The credit table is a statement about the harness on
main; it becomes a statement about the implementation only when the branch that draws the shell is measured with the same
harness. The owner-visible plane of the harness (how the page looks) is not asserted — that is the Owner's review of the
implementation, not a measurement this harness can make.
