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
| fix twotrays, secondcell, dupact, minimapwrong, rngtray; deltashort on a small controlled measurement fixture | at the delivered blobs, `secondcell`, `dupact`, `minimapwrong`, `rngtray` and `deltashort` all report `installed:true`; `twotrays` reports `installed:false` with `note:"no dock button to open a first tray"` — main has no dock matching the shell contract, so there is nothing to clone beside, and by the DIR-D175 rule a plant that cannot expose its defect reports that instead of taking credit. `deltashort` paints a controlled 2 px band and does not move the metric on main (measured `64.77 → 64.77` this round, `62.91 → 62.91` on a second run); that is recorded as an open plant defect, not as credit. |
| desktop rows must separate mandatory functionality from unchanged baseline | `S-11.required.*` are **positive** claims (true is required, whatever the baseline said), `S-11.baseline.*` are unchanged-geometry comparisons, and any row whose main baseline is `false` is emitted as a known-failure row (`INCONCLUSIVE`, disclosed) — so `false = false` can no longer pass. At 1400×850 on main `S-11.required.viewCells` is **FAIL** and the known row is disclosed beside it. |
| mapping checked against an independent inventory | `S-10.mapping` reads `requirements-inventory.json` (99 rows, built by a second author from the spec, not from the harness) and requires every non-native, non-TBD row's `carriedBy` to resolve to a live assertion in this run — plus every `sf-mapping.json` successor — and reports inventory rows with no carrier. |
| rerun at the exact delivered blobs | matrix, gesture fixture, the two credit-bearing control pairs and the install audit were rerun at the blobs listed at the end; every log carries application sha, harness sha, browser version, viewport, fixture, mutation and timestamp. What was **not** rerun at the final blob is stated at the end, with the reason. |

Three harness defects this round found in its own work, and fixed:

* **`merge` could not express "first sample true".** Both `S-08` and `S-09` merged with `prev === true && ok === true`,
  so the first successful path of a multi-path assertion produced `null` and the assertion could never pass. They now
  keep the state list (`false` wins, then `null`, else `true`).
* **`deep-time` parity was not deterministic** because deep time is UI state, not save state, so the capture and the run
  started from different points in its cycle. `legacyProbe` now returns it to off before every action.
* **`INSTALL_AUDIT` read the wrong result field.** The runner read `r.plant`, but `runOne` exposes the install record as
  `r.plantInfo`, so the audit printed `NOT INSTALLED` for every plant and exited 1 even when the per-plant `INSTALL`
  lines said installed. Found by rerunning the audit at the delivered blob; fixed (runner blob `e902ff9…`), and the
  audit now reports `5/6 installed` for the DIR-D175 plants instead of `0/35`.

## r4 — LS-R3-01, LS-R3-02, LS-R3-05 (DIR-D185 §1) and LS-R3-03, LS-R3-04, LS-R3-06 (DIR-D189)

Three findings, three changes; nothing else in the harness was rewritten and the product files are still byte-identical
to `bad45ff` (`S-10.allowlist` proves it on this branch). Measured at 430×932, Chromium, after the change:

| finding | what was wrong (measured) | what changed | measured after |
| --- | --- | --- | --- |
| **01 — pinch aggregation** | `pinchAt()` returned its verdict but never stored it on the matrix row, so `S-05.pinch` read `r.ok` on rows that carried no `ok`; the assertion could only ever be `null`, whatever the rows did | each row carries its own three-state verdict, and the matrix aggregates **those** verdicts: one `false` fails it, any unobservable / undelivered / skipped row leaves it INCONCLUSIVE. "A pinch must not select" is read from the selection digest across the gesture, not from an absolute "nothing is selected" (which a pre-existing selection would fail for ever) and not from the activation proxy | `S-05.pinch` now reports four delivered rows with verdicts and three tray rows `skipped: no dock button`; `boundary-lo` is `ok:false` because the selection digest changed across it — a real main defect the old null hid |
| **02 — activation-count proxy marked unobservable** | `collect()` published `st.act` — a count of *changes of the selection signature* — as `activations.count`. A re-render, a probe refresh or a tray closing produces one, so it is not an activation, and `exactlyOnce` / `activationDelta` built on it claimed a measurement the page does not make | the contract field is `null`, `missing` carries `activations`, and the proxy is reported beside it as `activationsProxy` with what it really counts. The S-05 rows that combine it use a three-state AND | `S-05.guard` INCONCLUSIVE (its guard lifetime is still measured and true), `S-05.cancel` INCONCLUSIVE, `S-05.tap` INCONCLUSIVE. The gesture fixture keeps its own real counter and its predicates are unchanged |
| **05 — executable production allowlist** | the row shelled out to `git diff bad45ff..HEAD` in both modes, and `prod` allowed all of `AI-COLLABORATION/preflight/` — the same set as tests mode, so the mode proved nothing about production | it resolves the base commit, requires it to be an ancestor of HEAD, reads the real diff, fails on any path outside this preflight directory or any non-`AI-COLLABORATION/` path, refuses an empty diff, and in `prod` mode additionally requires the base to be the production commit (`bad45ff`). A check that cannot run (no git, unknown mode, bad ref) is `ok:null` | tests mode `ok:true`; `ALLOW_MODE=prod` `ok:true`, `isProdBase:true`, `productionFiles:[]` (`r4-checks-430x932-chromium-only-S+10-allow-prod.log`) |

Two smaller consequences of the same work, both necessary for those verdicts to be honest: `and3()` (three-state AND) so a
claim built on an unobservable term is INCONCLUSIVE rather than a failure it cannot justify, and — found while running it —
a `rev-parse` that used `^{commit}`, which a Windows shell ate ("fatal: Needed a single revision"); it now resolves the
plain ref. The runner's log names also carry the `ONLY` scope and the allowlist mode, because a scoped or prod-mode run
overwrote the full tests-mode log of the same viewport and lost the S-05 evidence.

Only 430×932 was rerun in this round. The other viewports' r3 numbers below stand as r3 evidence; by construction the
verdicts of `S-05.guard`, `S-05.cancel` and `S-05.tap` become INCONCLUSIVE at every viewport, because the field they read is
now `null` everywhere.

### The second round: LS-R3-03, LS-R3-04, LS-R3-06 (DIR-D189, from DIR-D184 §3)

The Director supplied the text of the three findings that were not in this repository. They are small corrections to the
rows named below, not a rewrite, and the product files are still byte-identical to `bad45ff`.

| finding | what was wrong | what changed | measured after |
| --- | --- | --- | --- |
| **03 — double-tap, guard, drag** | the double-tap row proved only "closer to the first tap than the second, and a changed zoom": it never called the shared `descendedTo()`, and it wrote `firstCell: true` as a constant. The guard read `guardLasted()` on the accumulated transition log, so an interval from an earlier gesture could answer for this one. The drag required a changed FINAL camera position, which rejects a valid drag that comes back to where it started | the intended first cell is computed from the first tap's world point **before** dispatch; the row reports `descendedTo()`'s verdict against that cell and the descent the page actually recorded, with camera distance kept as detail. The guard is scoped to transitions at or after a page-clock stamp taken before dispatch, and its lifetime is measured from **this** gesture's final release (the driver now returns the page clock either side of each `touchend`), with the 350 ms mark reported separately from the 300 ms pass bar. The drag takes a `collect()` at the far end of the gesture | `S-05.drag`: `midMoved:true, camMoved:false` — exactly the case the old test could not pass — and still FAIL on `noSel:false`, because this build's drag does select. `S-05.doubletap`: `descentObservable:false`, `descendedTo:null`, `z` unchanged, so FAIL on the zoom term rather than a pass on a proxy. `S-05.guard`: raised and cleared inside this gesture, but its activation term is `null`, so INCONCLUSIVE |
| **04 — legacy parity and containment** | a restored no-op could compare equal to a candidate no-op: `changed` was not required, the initial authority was never compared, and an action counted as run because its events were dispatched. Containment recorded `paused.pinned` without requiring it, fell back to *any* open tray, pressed its first three buttons whatever they were, and assumed a Place dock button existed | each legacy action carries its own quantity (speed pressed state, elevation sum, sea level + ocean), so `ran` means the action had its expected effect; parity requires `ran && effect && changed && beforeSame && same`, and the run now uses the **same** probe function as the baseline capture instead of a second copy. Containment requires `paused.pinned`, the tray it asked for (`trayOf(n)`, no fallback), at least one passive control (no `data-danger`, no `data-confirm`) pressed, a successful close, and reaches Place by selecting a subject on the map | `S-10.legacy` PASS with `beforeSame:true, effect:true, changed:true` for all three actions; the baseline was re-captured with the `before` field at all six phone viewports. `S-10.containment` remains FAIL with `dock:false` — there is no dock in this build, so the stronger conditions have nothing to measure yet |
| **06 — frozen destructive inventory** | the S-09 inventory was derived only from the build's current `[data-danger]` elements, so deleting a marker deleted its own test case | a frozen list taken from main `2fa2022`: the four `data-danger` paths (Kill species, Wipe out all life, New planet, New solar system — the last two are DANGER-GUARD's repeat-ask) and the four retained `data-confirm` paths (Earth-like plants, First cells only, Reset to Earth-like, New barren planet). A required control present without its marker FAILS; one this build does not have at all is INCONCLUSIVE | `S-09.inventory` PASS — all eight present, each with the marker its kind requires |

Both logs in this round (`r4-checks-430x932-chromium.log`, `r4-checks-430x932-chromium-only-S+10-allow-prod.log`)
record `harness ac1afb1ace4f`, which is the delivered checker blob above — the logs were produced by this code, not by an
earlier one. The baseline was re-captured after the change, so `S-10.legacy` compares two runs of the same probe; the
re-capture script is `capture-baseline.sh`. What remains INCONCLUSIVE is unchanged and named in the rows above.

## Runs at the delivered blobs (application `bad45ff`)

Matrix, Chromium (`r3-checks-*.log`, full per-assertion detail in each log; counts are assertions, not sections):

| viewport | passed | failed | inconclusive | disposition |
| --- | --- | --- | --- | --- |
| 430×932 | 18 | 32 | 3 | FAILED |
| 412×915 | 19 | 31 | 3 | FAILED |
| 390×844 | 17 | 33 | 3 | FAILED |
| 360×800 | 14 | 36 | 3 | FAILED |
| 1400×850 | 17 | 1 | 13 | FAILED |
| 768×1024 | 10 | 1 | 19 | FAILED |
| 844×390 | 6 | 5 | 19 | FAILED |

Red on main is the expected state for a harness written against a shell that main does not have. What stays green is
what the harness refuses to claim: at 430×932 `S-10.allowlist` PASS, `S-10.mapping` PASS and `S-10.legacy` PASS;
at 1400×850 all seven `S-11.baseline.*` rows PASS, ten of eleven `S-11.required.*` rows PASS and
`S-11.required.viewCells` FAILs because main really cannot reach that view — the row the old baseline comparison used
to hide.

Desktop detail (only 1400×850 has a captured geometry baseline, so only there do the `S-11.baseline.*` rows compare):

* `S-11.baseline.clockRowH/play/deep/speeds/rate/recentPresent/recentException` PASS.
* `S-11.required.welcomeTitle/welcomeNext/startWatching/viewSolar/viewGlobe/viewMap/viewCloseup/copyStoragePits/copyTownPrefix/techWithinReach` PASS; `viewCells` FAIL.
* Known-failure rows disclosed as `INCONCLUSIVE`: `welcomeStep4` and `viewCells`.

The other two desktop viewports are reported honestly rather than folded into that row: at 768×1024 the baseline rows
are `INCONCLUSIVE` (no captured baseline at that size), the ten required rows PASS and `viewCells` FAILs
(10 / 1 / 19). At 844×390 (landscape, 390 px tall) four view rows fail as well — `viewSolar`, `viewGlobe`, `viewMap`,
`viewCloseup` and `viewCells` — giving 6 / 5 / 19. That is a real main-build limitation at that height, not a harness
artefact.

Control sweep (`cont=−` clean twin; credit rules: page errors void, a plant that never installed is INVALID, a clean
twin that is not green is WITHHELD):

| plant | assertion | clean | planted | credit |
| --- | --- | --- | --- | --- |
| `interceptor` | `S-01.grid` | PASS | FAIL | **EARNED** |
| `a3false` (1400×850) | `S-11.baseline.clockRowH` | PASS | FAIL | **EARNED** |
| `panel`, `overlay70`, `overlayplus`, `focuswrong`, `noop`, `whywrong` | S-01/S-02 | FAIL | FAIL | WITHHELD |
| `toolbarclip`, `banneroverdock`, `initmissing`, `cancelacts`, `twotrays` | S-06/S-07/S-04/S-09/S-03 | FAIL or NOT INSTALLED | — | WITHHELD / INVALID (reported per row) |

The two EARNED rows were rerun at the delivered blob this round. The remaining sweep rows are the ones already on this
branch from the immediately preceding revision of the runner (the sweep code itself did not change in the final edit),
and on main their clean twins are red, so none of them can earn credit here either way. They are credited in the round
that lands the shell.

Install audit (`INSTALL_AUDIT=1`, no assertion suite, only "does the defect install on this build"):

| plant | installed | note |
| --- | --- | --- |
| `secondcell` | yes | the descent redirected one cell to the right |
| `dupact` | yes | every tap replayed once at the same point, a second genuine activation |
| `minimapwrong` | yes | the minimap always flying to the centre, on pointerdown and click |
| `rngtray` | yes | a tray open inside the measured window that consumes one RNG draw |
| `deltashort` | yes | a 2 px painted band; measured `64.77 → 64.77` on main, so it does not move the metric here |
| `twotrays` | **no** | no dock button to open a first tray (main has no dock matching the shell contract) — reported, not credited |

The full 35-plant audit at the same viewport put every other plant's `INSTALL` line at `installed:true` except
`initmissing` ("no mapui host") and `capmissing` ("no capability-gated control"), which main cannot host.

Gesture-fixture qualification at the same blobs: Chromium clean 14/14 PASS, and 7 of the 8 planted defects EARNED
(`swallow2`, `guardearly`, `secondcell`, `handlertime`, `dupact`, `finaldrag`, `longpressdbl`); `canceltap` is
**MISSED** (installed, `FX.cancel` still PASS) and is recorded as an open plant defect below. WebKit clean is
13 INCONCLUSIVE + `FX.tap` PASS, because Playwright WebKit cannot deliver genuine multi-touch or a synthetic
`pointercancel` (the capability probe records why, rather than simulating transport page-side).

## Open items this round leaves on the table

1. **`banneroverdock` does not bite** on main (`MISSED`: installed, target still PASS). Its interception has to be moved
   to a point where the banner really covers the dock on the shell build; recorded, not hidden.
2. **`deltashort` does not move the area** on main (`64.77 → 64.77`). The band is painted and counted because the
   measurement point it targets is the shell's chrome, which main does not have.
3. **`twotrays` cannot install** on main for the same reason (no dock).
4. **`canceltap` (fixture) does not bite** at these blobs: the planted cancel path still shows `FX.cancel` PASS. It needs
   the same treatment as `banneroverdock` — install where the cancel path is actually reached — and until then it earns
   nothing.
5. **Both-renderer coverage of the app-level pinch matrix** is limited to the renderer main boots with; the fixture
   covers both, and each `S-05.pinch` row records the renderer it ran in rather than claiming both.
6. **The remaining plant sweeps were not rerun** at the final runner blob: they are the branch's earlier sweep logs, and
   on main their clean twins are red, so their credit is WITHHELD regardless. Their logs state which harness blob
   produced them.
7. **WebKit app-level runs** (the whole `check-layout-shell.js`) were not repeated in this round; the WebKit evidence is
   the gesture fixture (above) plus the WebKit legs in `../phone-fit-001/logs/`.

## Files (the whole diff)

| file | why |
| --- | --- |
| `ls-oracles.js` | the behavioural oracle module shared by the fixture and the app harness |
| `check-layout-shell.js` | S-01…S-11 rewritten on those oracles, the reworked plant registry, `ONLY` scoping for planted runs, `INSTALL_AUDIT` |
| `run-layout-shell.js` | matrix runner, control sweep (EARNED/MISSED/WITHHELD/INVALID), install audit (including the `plantInfo` fix), `r3-` logs |
| `gesture-fixture.html`, `gesture-fixture-check.js`, `run-gesture-fixture.js` | fixture over the same oracles, its own planted defects |
| `requirements-inventory.json`, `requirements-inventory.md` | the independent 99-row inventory the mapping is checked against |
| `baseline-main.json` | main baseline re-captured at `bad45ff`, per viewport, including the `legacy` actions |
| `c-a3-inventory.json`, `c-a3-inventory.md`, `sf-mapping.json` | desktop C-A3 rows and the PF-A/OW mapping the assertions carry |
| `logs/*.log` | r2 logs untouched; `r3-*` logs of this round, `r3-install-audit-430x932.log` the targeted audit |

## How to run

```sh
CAPTURE=1 MATRIX=chromium:430x932 bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
MATRIX=chromium:360x800,chromium:390x844,chromium:412x915,chromium:430x932,chromium:844x390,chromium:768x1024,chromium:1400x850 \
  LOGDIR=AI-COLLABORATION/preflight/layout-shell-001/logs bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
CONTROLS=1 W=430 H=932 PLANTS=interceptor bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
INSTALL_AUDIT=1 W=430 H=932 PLANTS=secondcell,dupact,minimapwrong,rngtray,deltashort,twotrays bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js
CONTROLS=1 bun AI-COLLABORATION/preflight/layout-shell-001/run-gesture-fixture.js
ALLOW_MODE=prod bun AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
```

Exit 0 every applicable assertion passed · 1 something failed · 2 not green (inconclusive, a browser that would not
start, or a page error). A planted run is scoped to its own section (`ONLY`) so a sweep stays affordable; the clean
twin always runs the whole suite, so credit is still judged against a complete, green twin.

## Delivered blobs

r4 (this branch, the six findings above):

```
check-layout-shell.js        ac1afb1ace4fcf4c399428f0ea7de9ad88f4ae3f  (1601 lines)
ls-oracles.js                3ed59cb6631b569aca14298e0fb8b9196db09b1f  (276 lines)
ls-gestures.js               9232b8284bd026c145fe78af2fd79d703e9cc7b3  (270 lines)
run-layout-shell.js          89f0d9fe2eef3ba05a33fd360db1305617bf0135  (209 lines, unchanged)
requirements-inventory.json  6c7d61880e3f5b5ce164e557051a0855955fe9ea  (99 rows, unchanged)
baseline-main.json           030622107bc36fcfd6bc99733b14eff5451896d1  (re-captured: legacy rows now carry `before` and per-action effect markers)
```

r3 (kept for the record):

```
check-layout-shell.js        400e9f726812deda540306ac92cd501a75b861b9
ls-oracles.js                1e34f505d056f15f7c7476ac2543cbe868f36197  (255 lines)
run-layout-shell.js          e902ff9bc96b255df6f7c8d526f66ed2a980e4ce
```

The matrix and control logs were produced by `run-layout-shell.js` at `e0d63bf…`; `e902ff9…` differs from it only in the
install-audit field read (`r.plant` → `r.plantInfo`) and produced `r3-install-audit-430x932.log`. The gesture logs were
produced by `run-gesture-fixture.js` and record their own tuple (`check 4fe16cb1ff79`, `driver 844f5c217154`,
`oracles 76670cf219b5`, `fixture fbe30aa69ce9`). The
`application_sha` recorded in those logs is the branch head `e0ca84b`, whose product files are byte-identical to
`bad45ff` — `S-10.allowlist` PASS on main proves the diff is confined to this preflight directory.
