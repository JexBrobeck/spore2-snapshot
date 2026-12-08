# DIR-D279 Q1 — the current known-failure list at `547edbc`

Candidate `candidate/layout-shell-002` = `547edbc2361e9467dd8ac70196e03402b9acbe8a`, frozen. Run from a
**clean clone** at that commit (not from the frozen worktree, which was not touched):

```
git clone --no-hardlinks <common .git> …/d283/q1repo
git -C q1repo checkout --detach 547edbc
cd q1repo && LOGDIR=…/d283/logs node AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
# node C:/Users/Brendan/AppData/Local/Temp/noderun/node-v22.13.0-win-x64/node.exe
# NODE_PATH='C:/Users/Brendan/AppData/Local/Temp/d273/nm'   (Playwright 1.65.2)
```

Every log carries `app 547edbc · harness 970736cb53f8 · fixture mature (tests/fixtures/realms.s2w.txt)`
and `page errors: none`. One run per viewport.

## 1. Matrix (the runner's own `LAYOUT-DISPOSITION` per log)

| viewport | passed | failed | inconclusive | n/a | requirements failing |
|---|---|---|---|---|---|
| chromium 360×740 | 6 | 5 | 0 | 1 | S-02 S-04 S-05 S-08 S-10 |
| chromium 390×844 | 5 | 6 | 0 | 1 | S-02 S-04 S-05 S-08 **S-09** S-10 |
| chromium 400×850 | 5 | 6 | 0 | 1 | S-02 S-04 S-05 S-08 **S-09** S-10 |
| chromium 412×915 | 6 | 5 | 0 | 1 | S-04 S-05 S-08 **S-09** S-10 (S-02 passes) |
| chromium 430×932 | 6 | 5 | 0 | 1 | S-04 S-05 S-08 **S-09** S-10 (S-02 passes) |
| webkit 430×932 | 5 | 4 | **2** | 1 | S-02 S-04 S-08 S-10; **S-03, S-05 INCONCLUSIVE** |
| chromium 1400×850 | 0 | 1 | 0 | 11 | **S-11** |

Green at every Chromium width: S-01, S-03, S-06, S-07, S-12. `MATRIX FAILED (exit 1)`.

## 2. The eleven rows, with their reasons

**S-02 — camera mismatch.** FAIL at 360/390/400 and webkit:430; PASS at 412/430. `S-02.matched`
only: the parked camera is `{cx:54, cy:51, z:1.8}` on every run, against a main baseline of
`{55,50}` at 360 and `{54,50}` at 390/400/webkit; 412/430 baseline `{54,51}`. Fixture hashes match
(`c46f594734bbb5e3`; webkit `de572aa28c4b499b`). `floor`/`delta` pass everywhere.

**S-04 — the Journal names the wrong event.** FAIL at all six phone widths. `S-04.journal`
`matches:false`: three “Why?” opens — the first answers for its subject (animal id 14 → 14), the
second and third ask town 51 / town 50 and the Journal shows **event 173 / event 172**
(“Sylhya built a storage pits”, “Arlum built a storage pits”). `S-04.oracles` fails as a consequence.

**S-05 — pinch, double-tap, cancel, tap.** FAIL at every Chromium width; INCONCLUSIVE on webkit
(`transport.multitouch:false`, Playwright WebKit cannot deliver genuine multi-touch).
- `S-05.pinch` at 360/390/400/412/430: the `atlas` row is `ok:false` with the Atlas tray open
  (delivered, z 5.9755 → 6, `trays:["Atlas"]`); out/in/boundary-hi/boundary-lo are `ok` with
  `selSame:true`.
- Added at 390/400/412/430 (pass at 360): `S-05.doubletap` intends cell `{i:34,j:32}` and the
  product descended to `{i:35,j:33}`; `S-05.cancel` `afterCancel:0, freshOnce:false`;
  `S-05.tap` `delta:0, once:false` (no activation counted for the tap).

**S-08 — guidance never established.** FAIL at all six phone widths. `S-08.refreshes` reports
`refreshes:0–1, samples:0–1, timeline:[{top:null,dot:false}]`, so `clearedByLoad` /
`clearedByNewWorld` fail on `established:false` even though load (`ok:true`) and the new-world action
(`offered/confirmed/replaced:true`) both work. The “load” guidance is absent in this build/fixture —
that is not a clearing defect, and it should be looked at before anyone “fixes” the clearing paths.

**S-09 — destructive controls not touch-reachable.** FAIL at 390/400/412/430; PASS at 360.
`S-09.kill.reachTouch` and `S-09.wipe.reachTouch`: `dock:true, trayAtStart:null, ctrl:null,
activated:false`. Every keyboard, trap, escape, cancel and purity row passes.

**S-10 — containment, parity, allowlist.** FAIL at all six phone widths.
- `S-10.containment` `{dock:false}` — no dock matching the shell contract, so no tray can be reached
  or browsed for the authority comparison.
- `S-10.legacy` differs from main for `deep-time` (`beforeSame:false`, hash `7b1289285ea7992b` vs
  `cd0d470497aa44e2`), `raise-tile` (`same:false`, marker `-20040702.98 → -20046893.68`) and
  `water-up`; the effects ran.
- `S-10.allowlist` `ok:false`: 376 files changed against base `6e59313`; the production files changed
  are `frame.css frame.js frontdoor.js input.js loop.js mapui.js story.js view.js vis3d-loader.js
  vis3d-surface.js vis3d.js`, of which **`input.js`, `loop.js`, `story.js`, `view.js` are not in
  `DECLARED_PROD`** (`check-layout-shell.js:60–63`).
- `S-10.suites` is INCONCLUSIVE everywhere: the four carried suites are `skipped` unless
  `RUN_SUITES=1`.

**S-03 (webkit only)** — INCONCLUSIVE, not runnable: the WebKit capability probe records that it
cannot deliver the gesture set.

## 3. S-11 at 1400×850 (`check-layout-shell.js:2249–2281`)

`baseline.*` — **all seven PASS**: `clockRowH 106, play true, deep true, speeds 4, rate true,
recentPresent true, recentException true`, equal to `baseline-main.json`.

`required.*` — **ten PASS, one FAIL**.

| row | now | base | verdict |
|---|---|---|---|
| welcomeTitle / welcomeNext / startWatching | true | true | PASS |
| viewSolar / viewGlobe / viewMap / viewCloseup | true | true | PASS |
| **viewCells** | **false** | **false** | **FAIL** |
| copyStoragePits / copyTownPrefix / techWithinReach | true | true | PASS |

`S-11.required.viewCells` is `assert('S-11.required.'+k, c3[k] === true, …)` at `:2274`, and
`c3.viewCells` is `unclipped(view('Cells'))` at `:2272` — **false**, because that build has no Cells
button at 1400×850. The row therefore reads **FAIL**, not “known/accepted”: the `false`/`false` pair
(Abacus's “now false, base false”) is the *input* to the pair of rows, not a disposition. Beside it
`:2277` emits `S-11.known.viewCells` as INCONCLUSIVE by construction
(`assert(…, null, …)`) — disclosure, refused credit — and `S-11.known.welcomeStep4` likewise.
The whole S-11 check fails: 0 passed, 1 failed at 1400×850.

## 4. Why S-01 / S-05 / S-09 read the way they do at 1400

At this revision **S-05 and S-09 are not INCONCLUSIVE at 1400 — they are not run at all.**

- `S-05` is gated at `check-layout-shell.js:1171` (`if (!phone) notApplicable('S-05','phone contract')`)
  and `S-09` at `:1641` the same way. At 1400 the block is never entered: no `S-05.*` or `S-09.*` key
  exists in that run's `ASSERTIONS`, and the log mentions them only on the `NOT APPLICABLE` lines and
  in `statuses: N/A`.
- `S-01` is different: its probes still run and measure at 1400, but every assertion's verdict is
  hard-coded `null` for the desktop — `phone ? <expr> : null` at `:710`, `:712`, `:715`, `:727`,
  `:728`, `:930`. So the log carries six `ASSERT INCONCLUSIVE S-01.*` lines *and*
  `NOT APPLICABLE S-01 — S-01 is the phone contract (≤ 520 px)` (`:753`) *and* `statuses.S-01: N/A`
  from the disposition loop (`:2284`). S-02 (`:747–751`) and S-10 (whose `check()` is unconditional)
  do the same.
- That is why one run can be reported two ways: the 1400 log says `inconclusive: 3` (S-01, S-02, S-10
  each resolving `null` at the requirement level) while its disposition says 11 `n/a` and the runner
  prints `0 passed / 1 failed / 0 inconclusive / 11 n/a`. A consumer that maps an absent key to
  INCONCLUSIVE, or reads the assertion lines instead of `statuses`, will report S-05/S-09 as
  INCONCLUSIVE at 1400 when this revision cannot.

## 5. Caveats

- One run per viewport; no width was repeated, so the 360-vs-390 differences (S-02, S-09,
  `S-05.cancel/doubletap/tap`) are real observations but not yet shown to be stable across runs.
- The 1400 run's own counters disagree with its disposition for the reason in §4; both are quoted.
- webkit S-02 fails on the same camera mismatch; its S-03/S-05 INCONCLUSIVE verdicts are capability
  limits, not failures.
- Logs are in `…/Temp/d283/logs/` (`r4-checks-<viewport>-<browser>.log`), runner summary in
  `…/Temp/d283/matrix3.out`. Nothing was written into any repository by this run.
