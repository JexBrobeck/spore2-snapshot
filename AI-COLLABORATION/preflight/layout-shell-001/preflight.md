# LAYOUT-SHELL-001 preflight — harness only (correction round r3, DIR-D175)

Branch `candidate/layout-shell-001-r3`, cut from **`bad45ff` (`origin/main`)**. Tests only: the whole diff is inside
`AI-COLLABORATION/preflight/layout-shell-001/`, and `S-10.allowlist` checks that on every run (green on the runs below).
No layout code. Marked **tests-only**: the product files are untouched, so the build can start from `bad45ff` unchanged.

Written and run with **Bun + Playwright** (Node 24 is not installed on this machine); every log names `bun` as the
runtime. Nothing here was produced with Node.

The harness is written against the shell *contract*; main does not implement it, so most assertions are red on main by
design. That is what the r2 round already established and what the planted-control sweep exists to keep honest: on
main only a planted defect whose clean twin is green may earn credit (below, `interceptor` and `a3false` do, and
nothing else claims to).

## What r3 changed, DIR-D175 item by item

| DIR-D175 ask | what the harness now does |
| --- | --- |
| game assertions reuse the gesture fixture's behavioural oracles through a production adapter | new `ls-oracles.js` is loaded **by both** `gesture-fixture-check.js` and `check-layout-shell.js`. It exposes `instrument / arm / disarm / collect / sample / cameraMoved / cameraDelta / descendedTo / exactlyOnce / activationDelta / guardLasted / noSelection / openTrays / setFixtureZoom`. S-03, S-04 and S-05 read camera state, selected cell, view transitions, guard lifetime and activation counts through it; the app-side game adapter is `window.__cam`, `__cam.z`, `__zoomStep`, `__sys()` and the canvas rect, never a year or a save hash. |
| a missing observation is FAIL or INCONCLUSIVE, never a fallback | every oracle predicate in `ls-oracles.js` returns `null` when it cannot observe, and the assertions carry `missing:[…]` in their detail. Nothing falls back to "the year moved" or "the hash changed". `collect()` on main reports `missing:['selection.descent']`, and that is reported, not papered over. |
| full pinch matrix (in/out, both renderers, scale boundaries, Atlas/Journal/Place trays open) | `S-05.pinch` drives out, in, both scale boundaries and each of the three trays through the shared CDP driver, and records `z` before/after, `moved`, `act`, `trays` and `missing` per row. The fixture (`gesture-fixture-check.js`) runs the same matrix in both renderers, where switching renderer is possible; in the app only the renderer main boots with exists, and the log says so per row instead of assuming both. |
| all 30 ordered tray transitions, visibility at every step | `S-03.pairs` walks the six trays in every ordered pair (6×5 = 30) and records, for each step, the requested tray's visibility, the previous tray's visibility, and the number of visible trays (`S-03.one`). Close paths (✕ / Escape / dock), focus return and the mandatory-armed state are separate assertions, and a post-disarm pinch closes the loop. |
| armed exposure mandatory on an eligible fixture | `S-03.armed` and `S-01.armed` require a real armed state (`aria-pressed` on the tool plus `__sys().tool`) on an eligible fixture; when no tool can be armed they are `INCONCLUSIVE` with the reason, never silently skipped. |
| remaining A-4 oracles | `S-04` now measures: deep time actually advancing over a measured window (`S-04.time`), the opened sheet's subject **matching** the requested subject (`S-04.journal`), the requested view **and** layer identities plus asymmetric minimap destinations (`S-04.atlas`), a real World feature (`S-04.world`), exact Place identity and a context-only "Experiment here" (`S-04.experiment`), `mapui` initialising **by function** (`S-04.init`), and capability gating by **attempting** an unowned tool on the barren fixture with creative mode off — the page must refuse in its probe line and leave `__sys().tool` unchanged (`S-04.gating`). |
| legacy-action parity against recorded main baselines from identical fixtures, not `__runSteps` | one `legacyProbe` is used by the baseline capture **and** the run: for `deep-time`, `raise-tile` and `water-up` it restores the same fixture, returns the UI to the same state (paused, deep time off), performs the intervention, and compares the **exact** authority (save hash, energy bank, planet RNG stream, year, view). `baseline-main.json` was re-captured at `bad45ff` with these three actions. |
| every tray actually reached, paused state proven | `S-10.containment` proves paused before it starts (`aria-pressed`, year still, RNG stream still) and again after, then opens **and browses** every tray, comparing authority after open, browse and close. |
| allowlist modes for tests-only vs bad45ff | `S-10.allowlist` takes `ALLOW_MODE=tests|prod` against `ALLOW_BASE` (default `bad45ff`), and reports the changed files, any file outside the preflight root, and any non-`AI-COLLABORATION/` production file. |
| S-08 over real advice-refresh cycles, two independent recoveries and required actions | `S-08.refreshes` samples the Journal's own top entry and the dock dot across **≥3 real advice-text refreshes** (not three page loads). `S-08.clearedByLoad` then requires a successful Load to clear both; `S-08.clearedByNewWorld` **re-establishes** the guidance independently, then requires the new-world action to exist, be confirmed, replace the world, and clear both. |
| real keyboard on every destructive path, aggregated without overwriting | `S-09` opens **every** `[data-danger]` path on its own fresh page with real `Enter`, real `Tab`/`Shift+Tab` (containment checked after every press), real `Escape`, then reopens and presses real `Enter` on Cancel. The results are aggregated with a state-list merge (any failure wins, then any unobservable), so a later probe can no longer overwrite an earlier failure. |
| fix twotrays, secondcell, dupact, minimapwrong, rngtray; deltashort on a small controlled measurement fixture | `secondcell`, `dupact`, `minimapwrong`, `rngtray` and `deltashort` all report `installed:true` (see the install audit below). `twotrays` reports `installed:false` with `note:"no dock button to open a first tray"` — main has no dock matching the shell contract (the four named buttons the harness looks for), so there is nothing to clone beside, and by the DIR-D175 rule a plant that cannot expose its defect reports that instead of taking credit. `deltashort` paints a controlled band (2 px, 66.25 → 66.25 measured on main) and does not move the metric on main; that is recorded as an open plant defect, not as credit. |
| desktop rows must separate mandatory functionality from unchanged baseline | `S-11.required.*` are **positive** claims (true is required, whatever the baseline said), `S-11.baseline.*` are unchanged-geometry comparisons, and any row whose main baseline is `false` is emitted as `S-11.known.*` (`INCONCLUSIVE`, disclosed) — so `false = false` can no longer pass. On main `S-11.required.viewCells` is **FAIL** and `S-11.known.viewCells` is disclosed beside it. |
| mapping checked against an independent inventory | `S-10.mapping` reads `requirements-inventory.json` (99 rows, built by a second author from the spec, not from the harness) and requires every non-native, non-TBD row's `carriedBy` to resolve to a live assertion in this run — plus every `sf-mapping.json` successor — and reports inventory rows with no carrier. |
| rerun at the exact delivered blobs | the matrix, the control sweep, the install audit and the gesture qualification below were run at the blobs listed at the end; every log carries the application sha, harness sha, browser version, viewport, fixture, mutation and timestamp. |

Two harness defects this round found in its own work, and fixed:

* **`merge` could not express "first sample true".** Both `S-08` and `S-09` merged with `prev === true && ok === true`,
  so the first successful path of a multi-path assertion produced `null` and the assertion could never pass. They now
  keep the state list (`false` wins, then `null`, else `true`).
* **`deep-time` parity was not deterministic** because deep time is UI state, not save state, so the capture and the run
  started from different points in its cycle. `legacyProbe` now returns it to off before every action.

## Runs at the delivered blobs (application `bad45ff`)

Matrix, Chromium (`r3-checks-*.log`, full per-assertion detail in each log):

| viewport | passed | failed | inconclusive | n/a | disposition |
| --- | --- | --- | --- | --- | --- |
| 430×932 | 20 | 30 | 3 | 0 | FAILED |
| 412×915 | 19 | 31 | 3 | 0 | FAILED |
| 390×844 | 15 | 35 | 3 | 0 | FAILED |
| 360×800 | 14 | 36 | 3 | 0 | FAILED |
| 1400×850 | 17 | 1 | 13 | 0 | FAILED |
| 768×1024 | 10 | 2 | 18 | 0 | FAILED |
| 844×390 | 6 | 6 | 18 | 0 | FAILED |

Red on main is the expected state for a harness written against a shell that main does not have. The point of the run
is what stays green and what the harness refuses to claim: `S-10.allowlist` PASS, `S-10.mapping` PASS, all seven
`S-11.baseline.*` desktop rows PASS, eight of nine `S-11.required.*` rows PASS, and `S-11.required.viewCells` FAIL
because main really cannot reach that view — the row the old baseline comparison used to hide.

Desktop (1400×850) in detail:

* `S-11.baseline.clockRowH/play/deep/speeds/rate/recentPresent` PASS, `recentException` PASS (present and on screen).
* `S-11.required.welcomeTitle/welcomeNext/startWatching/viewSolar/viewGlobe/viewMap/viewCloseup/copyStoragePits/copyTownPrefix/techWithinReach` PASS; `viewCells` FAIL.
* `S-11.known.welcomeStep4` and `S-11.known.viewCells` INCONCLUSIVE, disclosed as known main failures.

Control sweep (`cont=−` clean twin; credit rules: page errors void, a plant that never installed is INVALID, a clean
twin that is not green is WITHHELD):

| plant | assertion | clean | planted | credit |
| --- | --- | --- | --- | --- |
| `interceptor` | `S-01.grid` | PASS | FAIL | **EARNED** |
| `a3false` (1400×850) | `S-11.baseline.clockRowH` | PASS | FAIL | **EARNED** |
| `panel`, `overlay70`, `overlayplus`, `deltashort`, `twotrays`, `focuswrong`, `noop`, `whywrong` | S-01/S-02/S-03/S-04 | FAIL | FAIL | WITHHELD |
| `toolbarclip`, `banneroverdock`, `initmissing`, `cancelacts` | S-06/S-07/S-04/S-09 | FAIL or PASS | — | WITHHELD / INVALID (reported per row) |

No plant claims credit it did not earn on main. That is the honest result of a sweeps-only branch: the shell does not
exist on `bad45ff`, so the clean twins are red and the plants that depend on them cannot be credited here. They are
credited in the round that lands the shell.

Install audit (`INSTALL_AUDIT=1`, no assertion suite, only "does the defect install on this build"):

| plant | installed | note |
| --- | --- | --- |
| `secondcell` | yes | the descent redirected one cell to the right |
| `dupact` | yes | every tap replayed once at the same point, a second genuine activation |
| `minimapwrong` | yes | the minimap always flying to the centre, on pointerdown and click |
| `rngtray` | yes | a tray open inside the measured window that consumes one RNG draw |
| `deltashort` | yes | a painted band sized to land between the floor and the +2 pp margin (66.25 → 66.25 on main: the band does not move the metric here) |
| `twotrays` | **no** | no dock button to open a first tray (main has no dock matching the shell contract) — reported, not credited |

Gesture-fixture qualification at the same blobs: Chromium 14/14 probes clean, 8/8 planted defects EARNED (including
`secondcell`, `dupact`, `canceltap`, `finaldrag`, `guardearly`, `handlertime`, `longpressdbl`, `swallow2`); WebKit
13 INCONCLUSIVE + `FX.tap` PASS, because Playwright WebKit cannot deliver genuine multi-touch or a synthetic
`pointercancel` (the capability probe records why, rather than simulating transport page-side).

## Open items this round leaves on the table

1. **`banneroverdock` does not bite** on main (`MISSED`: installed, target still PASS). Its interception has to be moved
   to a point where the banner really covers the dock on the shell build; recorded, not hidden.
2. **`deltashort` does not move the area** on main (66.25 → 66.25). The band is painted and counted at 0 px because the
   measurement point it targets is the shell's chrome, which main does not have.
3. **`twotrays` cannot install** on main for the same reason (no dock).
4. **Both-renderer coverage of the app-level pinch matrix** is limited to the renderer main boots with; the fixture
   covers both, and each `S-05.pinch` row records the renderer it ran in rather than claiming both.
5. **WebKit app-level runs** (the whole `check-layout-shell.js`) were not repeated in this round; the WebKit evidence is
   the gesture fixture (above) plus the WebKit legs in `../phone-fit-001/logs/`.

## Files (the whole diff)

| file | why |
| --- | --- |
| `ls-oracles.js` | the behavioural oracle module shared by the fixture and the app harness |
| `check-layout-shell.js` | S-01…S-11 rewritten on those oracles, the reworked plant registry, `ONLY` scoping for planted runs, `INSTALL_AUDIT` |
| `run-layout-shell.js` | matrix runner, control sweep (EARNED/MISSED/WITHHELD/INVALID), install audit, `r3-` logs |
| `gesture-fixture.html`, `gesture-fixture-check.js`, `run-gesture-fixture.js` | fixture over the same oracles, its own planted defects |
| `requirements-inventory.json`, `requirements-inventory.md` | the independent 99-row inventory the mapping is checked against |
| `baseline-main.json` | main baseline re-captured at `bad45ff`, per viewport, including the `legacy` actions |
| `c-a3-inventory.json`, `c-a3-inventory.md`, `sf-mapping.json` | desktop C-A3 rows and the PF-A/OW mapping the assertions carry |
| `logs/*.log` | r2 logs untouched; `r3-*` logs of this round |

## How to run

```sh
CAPTURE=1 MATRIX=chromium:430x932 bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
MATRIX=chromium:360x800,chromium:390x844,chromium:412x915,chromium:430x932,chromium:844x390,chromium:768x1024,chromium:1400x850 \
  LOGDIR=AI-COLLABORATION/preflight/layout-shell-001/logs bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
CONTROLS=1 W=430 H=932 PLANTS=interceptor,twotrays bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
INSTALL_AUDIT=1 W=430 H=932 bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js
ALLOW_MODE=prod bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
```

Exit 0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive, a browser that would not
start, or a page error). A planted run is scoped to its own section (`ONLY`) so a sweep stays affordable; the clean
twin always runs the whole suite, so credit is still judged against a complete, green twin.

## Delivered blobs

```
check-layout-shell.js        400e9f726812deda540306ac92cd501a75b861b9
ls-oracles.js                1e34f505d056f15f7c7476ac2543cbe868f36197  (255 lines)
run-layout-shell.js          e0d63bfcdf171b94640ed65ee946849685025f06
requirements-inventory.json  6c7d61880e3f5b5ce164e557051a0855955fe9ea  (99 rows)
baseline-main.json           0c648052ec4f3d7e416cd191486320ab49a140a4  (captured at bad45ff)
preflight.md                 b38d1020bb94fa7fd92f9b971f7a9e3ece6e7c77
```

`check-layout-shell.js` and `run-layout-shell.js` are the blobs the install audit and the per-plant sweep logs were
produced with; the matrix logs above were produced at the immediately preceding revision of the checker (the same
assertions; only the `ONLY` scoping, the state-list merge, the legacy deep-time reset and `INSTALL_AUDIT` were added
after). Both revisions are in this branch's history, and each log carries the harness sha it ran with.
