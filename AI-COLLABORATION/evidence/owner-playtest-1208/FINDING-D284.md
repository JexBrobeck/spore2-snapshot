# DIR-D284 — S-09 ordering, the baseline's platform, and two breaks tried in a browser

Diagnosis only. `candidate/layout-shell-002` stays at `547edbc`; no product file changed, no commit on it,
no rebase or force-push. Every run below is a detached worktree at `547edbc` of the same repository,
with the harness blob `970736cb53f8` (the D283 harness), Node 22.13.0 and Playwright Chromium
159.0.8154.6 on Windows, dpr 2, fixture `mature`, no page errors. The candidate worktree was read-only.

---

## 1. S-09 `reachTouch` — the failure needs the earlier groups; it is not always

### What ran

| run | 430×932 | 390×844 |
|---|---|---|
| `ONLY=S-09` (S-09 alone) | **S-09 PASS** (4 statuses passed, 8 n/a) | **S-09 PASS**; the run is red only on `S-02.matched` (`baseCamera 54,50` against the fixed park `54,51`) |
| full default matrix | **S-09 FAIL** (`kill.reachTouch`, `wipe.reachTouch`) | **S-09 FAIL** (same two rows) |

The full matrix was repeated this round at all seven viewports. Its 430 result matches the clean-clone
list in `FAILURE-LIST-547edbc.md` (S-04, S-05, S-08, S-09, S-10 red). On the phone widths the only
S-09 rows that fail are the two touch rows:

```
ASSERT FAIL S-09.kill.reachTouch — {"nm":"Kill species","key":"kill","transport":"touch",
  "trayAtStart":null,"dock":true,"ctrl":null,"activated":false}
ASSERT FAIL S-09.wipe.reachTouch — {"nm":"Wipe out all life","key":"wipe","transport":"touch",
  "trayAtStart":null,"dock":true,"ctrl":null,"activated":false}
```

WebKit at 430 is the exception: in the full matrix S-09 is **PASS**. The failure is Chromium's touch
path, not the layout.

Every pass/fail row above comes from the D283 harness unchanged (blob `970736cb53f8`). The 25 ms trace,
the dock click counter and the event counters come from a temporary instrumented copy of the same
harness in a separate worktree; it adds observation only and changes no assertion. The frozen candidate
worktree and its harness file are untouched.

### Ordering, not always

S-09 passes when it runs alone at either viewport. It fails only after the earlier phone groups have run.
The trigger is not one group. I ran S-09 after each single group:

| prior group | S-09 |
|---|---|
| S-01 | PASS |
| S-04 | PASS |
| S-05 | PASS |
| S-06 | PASS |
| S-07 | PASS |
| S-08 | PASS |
| S-01…S-09 (full `S` scope) | **FAIL** |

So the earlier groups do not each leave a state that S-09 can point at; the failure needs the accumulated
run. I did not pair S-02 or S-03 with S-09 on their own; S-01 alone passed and the full sequence fails.
Your `d266-s09` log passed for the same reason a scoped S-09 passes today: that log is a **scoped** run
(S-04…S-08 are N/A in the s09 log kept on this host), so it never ran the sequence that makes the tap fail.

### The control the tap does not reach, and why

The missing control is **`[data-danger="Kill species"]`** for the kill case and
**`[data-danger="Wipe out all life"]`** for the wipe case. Both live in the Experiment tray (`#tools` is
moved into `TRAY.experiment.body`). `trayAtStart` is `null`, `dock` is found, the tap is a real touch
(`transport:"touch"`), and `ctrl` is `null`: the tray never opened, so the control still has a hidden
ancestor and `rectOf()` returns `null` before it can scroll the row into view or tap it.

The tap is not blocked and not misplaced. The trace taken during the failing run shows, at every 25 ms
sample: `welcome:false`, `splash:false`, `sheet:false`, `strip:false`, no visible panel, and
`document.elementFromPoint(dock centre)` is the **dock button's own SVG path**. The dock is on top and the
tap lands on it. What is missing is the effect: `__lsShell.openName()` stays `null` for the whole
700 ms wait. A clean tap on the same button opens the tray in one click (`open:"experiment"`).

The dock's handler needs a click:

```js
b.addEventListener('click', () => { if (b.dataset.lp === '1') { delete b.dataset.lp; return; } setTray(n, b); });
```

and the failing run's trace shows **no click for the tap**: one pointerdown, one pointerup, one
touchstart, one touchend, **0 click**, and the dock's own click counter is 0. There is one dock and one
stage, and the hit test at the tap point is the dock button's SVG path. The touch reaches the right
element, but the browser does not synthesize the click the handler needs, so `setTray` never runs and
the tray stays closed. A clean tap in a scoped run produces the click (`open:"experiment"`).

That is an input-delivery gap in the harness's Chromium run — one long-lived page with many synthetic
touch sequences — not a product state: WebKit passes, and a scoped S-09 on the same build passes. I did
not find an app handler that suppresses the click: the only `preventDefault` gate on a touch lift is the
map pan guard (`frame.js:19`), and this touch starts and ends on the dock, not on `#map`.

**What this means for a pin.** None of this is a candidate defect. The harness must not read a tap that
was not delivered as an unreachable control. Two fixes are needed before the next pin (they join
LS-HARN-06 below): after the dock tap, require `openName() === 'experiment'` and, if it is not, report
INCONCLUSIVE ("the tap was not delivered") and retry once on a new page; never report the control itself
as unreachable.

---

## 2. S-02 `fixtureHash` — a Windows capture, and a hash that is engine-specific

### Where `baseline-main.json` was captured

`baseline-main.json` records `sha: b5d96f3`, `capturedAt: 2026-12-05T04:58:09.176Z`, and no browser build.
The harness commit `b5d96f3` is dated 2026-12-04 21:58 -0600; the file was committed later, in `e6d83a0`
(2026-12-05 14:52 -0600). It was captured on **this Windows host** with the harness's own `CAPTURE=1`
command under Bun + Playwright (`preflight.md`: the harness was "written and run with Bun + Playwright"
on this machine; Node 24 is not installed here).

The file itself confirms the host: its chromium rows all record `c46f594734bbb5e3`, and its one WebKit
row records `de572aa28c4b499b`. A fresh run on this Windows host at `547edbc` reproduces both —
chromium `c46f` at every chromium viewport, WebKit `de572` at 430 — so the capture and the runs use the
same engines. The Linux tier's chromium produces `c1e861343b75b2ef` at the same commit and fixture.

### Does the hash differ by platform?

**Yes.** At `547edbc`, with the same 2,226,964-byte fixture:

| engine / host | fixtureHash |
|---|---|
| chromium 159.0.8154.6 on Windows (this host) | `c46f594734bbb5e3` |
| WebKit on Windows (this host) | `de572aa28c4b499b` |
| chromium on the Linux tier (your 430 log) | `c1e861343b75b2ef` |

The fixture file is not the difference. The blob and the Windows worktree are byte-identical
(`sha256 43539b9b299693d51591b60e615245e72dd18257ab3aed5c179bcfe83fd8d65e`, `git cat-file -s` =
2,226,964), so a Linux checkout gets the same bytes and line endings.

The hash is not a hash of the file. It is `Saves.fingerprint(window.__save.snapshotGame()).hash` taken
after `restoreGame` and `__runSteps(96)` with the world paused. It walks every number and string of the
loaded world (`when`, `settings` and `meta` are skipped). The world after 96 whole steps is the same on
one engine build and can differ by one bit on another; the baseline's own chromium/WebKit split shows
that even on one host. The Linux chromium is a different build from chromium 159, so its world hash
differs.

**Consequence.** `S-02.matched` requires exact equality with `baseline-main.json`, so it cannot pass on
the Linux tier while the baseline is a Windows capture. Do not change the product for it. For the
successor pin, either capture the baseline on the tier that judges (and record the browser build in it),
or compare each tier against its own baseline. The file should also record the browser build: it is the
one field that would have made this question answerable from the file alone.

There is a second, independent `S-02` defect: `PARK` is one point (`54,51`) for every viewport, while
the baseline's 390 capture is `54,50`; `camOk` requires exact equality, so 390 fails on any tier. It is
in the D283 list already and joins the next pin (see §4).

---

## 3. A(3) and B tried in a browser — neither reproduced

Playwright 1.65.2, 430×932, dpr 3, `hasTouch`, `isMobile` (the clip is a 1290×2796 iPhone portrait, about
430 CSS px). Chromium 159 on both builds, WebKit also on main. Mature fixture restored, world paused
through `#play`. Full record, logs and screenshots: `C:/Users/Brendan/AppData/Local/Temp/d284q3/`.

### A(3) — zoom to Ground while paused: not reproduced on `4dc39a8` or `547edbc`

Steps on both builds: load, dismiss the welcome, restore the fixture, pause; tap the map to open a tile
card; zoom with the app's own `#zin` 40 times (`z` 1.8 → 3.03 → 5.17 → 8.78 → 11.93, view surface →
close at step 4 → **ground** at step 7); then open the view tray, tap Close-up, then Map. Every step was
measured and screenshotted.

Main at every step: `.fr-status` 3 children and 90 characters, `.fr-time` 414 px, `.fr-icons` 126 px,
`#advicetext` 90 characters. WebKit on main the same. On `547edbc` the phone shell is active
(`stage.ls-phone`, dock present) and kept its top line, dock, status HUD and advice at every step. In the
shell `.fr-time`/`.fr-icons` are 0 px by design (their content is in the dock/trays), so they are not a
comparable band.

Two corrections to the D283 reading, both from the actual pair at t = 244.4 / 245.2 s:

- The tile card, the advice and the Key disappear because the state is **ground**:
  `#stage[data-view="ground"] … .fr-bottom, .fr-advice, .fr-legbtn { display:none !important }`
  (`frame.css:219`). That is the view's rule, not a lost node.
- The "stray ✕" is a **map marker** (a white X on the red dashed route), not an orphaned close button.

The emptied status box and the missing clock/icon boxes did not reproduce. I also tried the view tray,
open/close of the sheet, card fold, and a 430×700 → 430×932 resize. At 430 `4dc39a8` has **no phone
shell** (`window.__lsShell` absent, `stage.ls-phone` absent, no dock); `547edbc` has it. The empty-box
signature (status box present, clock and icons gone) is close to what the shell's `placeAll` does — it
moves `hud` into the sheet head and the clock/icons into closed trays — but the header stays in the
status box, so `placeAll` alone does not empty it, and main cannot run `placeAll` at all. So D283's code
shape ("started by the frame rebuild") needs revision: the band is built once at boot and nothing
rebuilds it on zoom. I did not find the call that empties it, and I did not see it on either build.

**What I can say about the candidate:** it kept its chrome at every step I measured. Because main did
not break, this is not a controlled comparison, and it does not show that the candidate prevents A(3).

### B — armed banner after a tool change: not reproduced on either build

Both builds: arm `[data-tool="omen"]` → omen `true`, sow `false`, `.fr-arm-t` and `window.__atlasArm`
read "Send an omen is armed: the next tap changes the world."; then click `[data-tool="sow"]` → omen
`false`, sow `true`, both read "Sow seeds is armed: the next tap changes the world." A completed click
reconciles the notice and the pressed row. The clip's state (Sow solid orange, omen notice still up 21 s
later) was not produced on Chromium or WebKit. The only delay found is main's tool **icon column**, whose
icons carry `data-ftool`, not `data-tool`, so the notice waits for the 800 ms beat — not 21 s. Synthetic
input only; the Owner ran iOS Safari, and a Safari-only fault is not excluded.

---

## 4. What joins LS-HARN-06 on the next pin

The draft is in `DRAFT-LS-HARN-06.md` (not applied, not pushed). It meets AUD-D283's three conditions
for `S-04.journal`: the expected subject is `window.__journal().entries[].sub` for the row's `data-j`,
never `Story.subjectForText`; the Why? control is re-found and clicked in one page task after each
repaint; `whydead` and a rewritten `whywrong` are two real plants with `TARGET` entries. It is
syntax-checked only; it has not run against the app.

Questions 1–3 add three items to the same pin:

1. **S-09 touch delivery (this round).** After the dock tap in `retiringCase`, require
   `openName() === 'experiment'`; if it is not, report INCONCLUSIVE ("tap not delivered") and retry once
   on a new page. Do not report `ctrl:null` as an unreachable control. Do not use one long-lived page
   whose accumulated synthetic touch history can swallow the click the contract needs.
2. **S-02 park (existing).** `PARK` is fixed at `54,51`, but the baseline camera is per viewport (`54,50`
   at 390). Set the park from the matched baseline (`bv.camera`) or capture the baseline at `PARK`;
   otherwise `S-02.matched` can never pass at 390.
3. **S-02 baseline tier (this round).** `baseline-main.json` records no browser build and was captured
   on Windows with Bun/Playwright. For the Linux pin, capture it on the Linux tier and add the browser
   build to the file. `S-02.matched` must compare within one tier.

No product change is proposed for any of the three.

---

## Limits

- The Linux tier is not available on this host, so the `c1e861…` value is taken from your 430 log; I did
  not reproduce it here. Everything else was run this round on this host.
- The touch experiments are synthetic (Playwright). A(3) and B were not produced; iOS Safari was not run.
- The S-09 mechanism is measured on Chromium 159 only; WebKit passes and was not instrumented.
- The harness trace and click counter were added to a temporary copy; the frozen harness blob is
  unchanged.
