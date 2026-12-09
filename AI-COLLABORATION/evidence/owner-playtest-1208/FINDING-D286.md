# DIR-D286 — S-09 tap design, LS-ZOOM-01, S-11 at 1400, and the 1400 dispositions

Diagnosis only. `candidate/layout-shell-002` stays at `547edbc`; no product file changed, no fix applied.
Runs: Node 22.13.0, Playwright Chromium 159.0.8154.6 on Windows, fixture `mature`. A(3) is untouched.

---

## 1. S-09: the tap point, measured on a zoomed page

The design the DIR set: take the point from `visualViewport`, assert the delivered target, reset nothing,
record the scale, and report a dock that is not visible at that scale.

### Calibration (547edbc, 430×932, page zoomed by a real pinch to 1.9265)

| reading | value |
|---|---|
| `visualViewport` | `scale 1.9265`, `offsetLeft 76`, `offsetTop 155`, `width 223.2`, `height 483.8` |
| dock centre (`getBoundingClientRect`) | `(376.25, 904)` |
| tap sent at the layout point `(376, 904)` | page received `clientX 452, clientY 1059` → `sent + offset` |
| tap sent at `(578, 1443)` | page received `(654, 1598)` → again `sent + offset` |
| tap sent at `(235, 550)` | page received `(311, 705)` on the start card's text |

So for a synthetic touch on a zoomed page the browser maps the sent point to the page as
`client = sent + offset`; the scale did not enter the mapping in either trial. The harness sends a
**layout** point and the page receives it **shifted by the offset**, which is why the S-09 tap at
`(376,904)` arrived at `(597,1384)` on `HTML` at scale 2.064 and offset `(221,480)`-ish.

### The design to put on the pin (also in `DRAFT-LS-HARN-06.md`, appendix)

```js
const vv = await rq(() => ({ s: visualViewport.scale, ox: visualViewport.offsetLeft, oy: visualViewport.offsetTop,
  w: visualViewport.width, h: visualViewport.height }));
/* the dock is visible only inside the visual viewport's layout window */
const vis = dock.x >= vv.ox && dock.x <= vv.ox + vv.w && dock.y >= vv.oy && dock.y <= vv.oy + vv.h;
if (!vis) return finding('dock outside visual viewport at scale ' + vv.s);
const sent = [dock.x - vv.ox, dock.y - vv.oy];      /* measured mapping; no reset, scale only recorded */
await page.touchscreen.tap(Math.round(sent[0]), Math.round(sent[1]));
const delivered = await rq(() => window.__lastTapTarget);   /* the recorder names the element that got the tap */
assert(delivered === 'dock');
```

- At scale 2.064 the dock centre `(376,904)` is inside the window `[194,402] × [462,913]` by 26 px
  horizontally and 9 px vertically, so the found S-09 case is a **wrong point**, not a hidden dock; the
  point `(376-194, 904-462) = (182,442)` is the one to send.
- The visibility test is therefore **inside** at the S-09 tap (2.064). The S-09 failure is the missing
  offset, not a dock outside the screen; the outside case is a state to report (measured above at 1.9265),
  not the one S-09 is in.
- At scale 1.9265 the dock `(376,904)` is **outside** the window `[76,299.2] × [155,638.8]`, so this state
  must report **"dock outside visual viewport at scale 1.9265"** and not tap. That is the DIR's finding
  path, and it is a real product-visible state: the player cannot see the dock at that zoom.
- No `Emulation.setPageScaleFactor`, no retry on a new page. The delivered-target assertion is the proof;
  a tap that lands elsewhere is reported with the point it landed on.

The visibility result at the S-09 tap is **inside** (2.064): the dock is at the bottom-right edge of the
visible window, and the correct point is `(182,442)`.

---

## 2. LS-ZOOM-01 — the element under each pinch finger (and where the zoom really starts)

S-05's tray rows, 547edbc, 430×932, with the Atlas, Journal and Place tray open (the probe reads the
elements **after** the gesture, so the pinch timing is unchanged; the tray is still open). This table is
the DIR's question, but it is not where the zoom starts — see below:

| row | finger points | element under each | its computed `touch-action` | parent chain | map `z` | page scale |
|---|---|---|---|---|---|---|
| `atlas` | `(125,466)`, `(305,466)` | `canvas#map` | **none** | `.mapwrap [auto]` → `#stage.ls-phone [auto]` → `main [auto]` → `body.framed [auto]` → `html [auto]` | 5.9973 → 6 | **2.064** |
| `journal` | same | `canvas#map` | **none** | same | 6 → 6 | **2.064** |
| `place` | same | `canvas#map` | **none** | same | 6 → 6 | **2.064** |

The tray body's `pan-y` (`frame.css:510`) never covers these fingers: the tray is open at 36 % height
(`frame.css:500-501`), its top is below `y=466`, and the pinch is on the map above it. What the `pan-y`
does not cover is the rest of the tray: `.ls-tray` itself (`frame.css:500-503`) and `.ls-trayhead`
(`frame.css:505`) have no `touch-action`, and the map's own container `.mapwrap` (`frame.css:6`) is `auto`.
The spec also requires this pinch to reach the map: `SPEC-PHONE-LAYOUT-003` **line 33** — "Pinch zooms …
Opening a tray never blocks gestures on the visible planet above it." The candidate does not meet that line
in these rows.

### Where the page zoom actually starts: the paused close-up card

In the same run the page scale is **1** after the `out` and `in` rows and **2.064** after `boundary-hi`.
That row pushes the camera to its upper limit first (`__zoomStep(1.6)` ×12, so the view is `close`) and
then pinches outward:

| reading | `boundary-hi` |
|---|---|
| element under both fingers | `span` inside `div.fr-closeplay` |
| computed `touch-action` | **auto** (`frontdoor.css:34-39`, no `touch-action`) |
| map `z` | 11.7827 → 11.7965 (the stop) |
| page scale | **1 → 2.064** |

So the zoom comes from a pinch on the **paused close-up card** ("Paused — Press Play to watch them
live"), not from a tray. The tray rows then run with the page already at 2.064; their map `z` does not
change because the gesture's coordinates are shifted by the zoom, not because the tray blocks the map.
The tray body's `pan-y` was never under the fingers at all.

### Main 4dc39a8 — the same gesture over a panel

The main worktree at 430×932, the start card shown (`.fr-startcard`, the panel over the map), an outward
pinch at its centre (`fromGap 40 → 180`):

| reading | main 4dc39a8 |
|---|---|
| element under both fingers | `p.fr-explain` |
| computed `touch-action` | **auto** (chain `div → .fr-startcard → .fr-start → #stage → main → body.framed` all `auto`) |
| events | 6 pointermoves then **pointercancel on both fingers**: the browser took the gesture |
| page scale | 1 → **1.9265** |
| map camera `z` | 1.8 → 1.8 |

So a pinch over a panel zooms the page on **main** too. The behavior is **pre-existing**, not
candidate-only, and it is not tied to the new trays: `.fr-closeplay` exists in both builds
(`frontdoor.css:34`), and `.fr-startcard` too (`frame.css:196`). Main has no tray; its start card is the
same class of `auto` surface as the candidate's paused close-up card.

### Fix proposal (not applied; files and lines)

Two parts, and they stay separate from the harness change:

1. **Close the `touch-action` gaps on the floating cards — the measured cause.**
   - `frontdoor.css:34-39` (`.fr-closeplay`, the paused close-up card): add `touch-action: pan-y;`. It is
     the surface this round measured: `auto` today, so a pinch on it is the browser's page zoom.
   - `frame.css:195-196` (`.fr-start` / `.fr-startcard`): add `touch-action: pan-y;` (the card scrolls
     vertically). This is the surface main measured.
   - `frame.css:500-503` (`.ls-tray`) and `frame.css:505` (`.ls-trayhead`): add `touch-action: pan-y;` so
     the shell's own card does not repeat the same gap beside its scrolling body (`:510`).
   - `frame.css:6` (`.mapwrap`): add `touch-action: none;` so the map's container cannot dilute the
     canvas's `none`.
2. **The map pinch itself already works while the page is at scale 1** (`out` 1.8→5.4, `in` 5.4→1.8). It
   cannot work after the page is zoomed, because the touch coordinates shift; fixing (1) keeps the page at
   1 and keeps the spec line 33 promise ("Opening a tray never blocks gestures on the visible planet above
   it") true. No gesture-handler change is needed on the evidence this round.

Page zoom stays available for accessibility: the viewport meta (`index.html:3`) keeps no
`user-scalable=no` and no `maximum-scale`, and the browser's own zoom menu and the OS magnifier still
work. Only the app's own surfaces stop forwarding a pinch to the browser.

**Ruling:** LS-ZOOM-01 **is a real product defect**, and it is **pre-existing on main**, not a step-2
regression. The trigger is a pinch on a card whose `touch-action` is `auto` — `#fr-closeplay` on the
candidate (`.fr-closeplay`) and the start card on both builds — which by CSS definition is the browser's own page zoom. A
real player can hit it (pinch on the paused close-up card). The tray is not involved; the S-05 tray rows
fail because the page is already zoomed. The DIR's premise ("a pinch with a tray open") is corrected by
the data: the tray was open in those rows, but the zoom predates them.

---

## 3. S-11 at 1400×850 on Windows

### (a) `clockRowH` passes here

| build | `S-11.baseline.clockRowH` | now / base |
|---|---|---|
| 547edbc | **PASS** | 106 / 106 |
| 4dc39a8 (main) | **PASS** | 106 / 106 |

So the Linux `clockRowH` failure is a Linux font-metric difference, not a candidate defect. The S-02
Linux recapture (already accepted) covers it: with the baseline captured on the Linux tier at 1400×850,
the comparison is within one tier.

### (b) `viewCells`

What it requires (`check-layout-shell.js:2258-2267`): a **button** whose accessible name is exactly
`Cells` (`view('Cells')`, `L.btn()`), **visible and unclipped**: width and height > 8 px and all four
edges inside the viewport (`unclipped`). The required list is at `:2273`, the row at `:2274`.

On main it is **false**: `baseline-main.json` 1400×850 records `"viewCells": false` (line 142 and the
other captured desktop sizes), and a fresh main run this round returns `now:false, base:false`. The
harness discloses it as `S-11.known.viewCells` INCONCLUSIVE (`:2276-2277`) beside the failing
`S-11.required.viewCells`.

Does the step-2 spec require the candidate to deliver it? **No.** `SPEC-PHONE-LAYOUT-003.md`:

- **line 36 (A4, Desktop)**: "The same structure is allowed but not required. The C-A3 desktop checks
  must still pass individually (Recent-events exception kept). No desktop regression." (the heading is
  line 35).
- **line 28 (A2, Atlas)**: "views (Solar system, Globe, Map, Close-up, **Cells**, …)" — Cells is a view
  **inside the Atlas tray** on a phone. There is no desktop button in that line.
- **line 51 (S-11)**: "Desktop: individual C-A3 assertions unchanged (Recent-events exception)".

So step 2 requires the desktop **not to regress** and the C-A3 checks to pass; it does **not** ask for a
new desktop `Cells` button, and adding one would be a desktop change. `viewCells` is a main-side C-A3 gap,
not a candidate deliverable. The harness's classification also conflicts with its own inventory:
`requirements-inventory.json:147` marks `C-A3.3-05` (`viewCells`) as **`desktop-unchanged`**, while
`check-layout-shell.js:2273` lists it as **required**. Proposed harness change (separate from any product
work): move `viewCells` out of `required` into the disclosed set, matching the inventory, unless GPT rules
otherwise.

---

## 4. 1400×850 dispositions, group by group

At 1400 `phone=false`. The status loop (`check-layout-shell.js:2298`) sets every group except S-11 to
`N/A` **after** the run. Some assertion lines still print, because they are computed with
`phone ? … : null`. They are listed here with their line.

| group | disposition in `statuses` | lines that still print, and why | file:line |
|---|---|---|---|
| S-01 | N/A | `S-01.censusPause`, `censusDrain`, `censusRestore`, `chrome`, `grid`, `armed` — INCONCLUSIVE from `phone ? … : null` | 710, 712, 715, 727, 728, 930 |
| S-02 | N/A | `S-02.matched`, `floor`, `delta` and the group `check` — INCONCLUSIVE from `phone ? … : null`; `notApplicable` follows | 747, 750, 751, 752; N/A 753-754 |
| S-03 | N/A | `notApplicable` only | 757 |
| S-04 | N/A | `notApplicable` only | 936 |
| S-05 | N/A | `notApplicable` only | 1171 |
| S-06 | N/A | `notApplicable` only | 1466 |
| S-07 | N/A | `notApplicable` only | 1504 |
| S-08 | N/A | `notApplicable` only | 1568 |
| S-09 | N/A | `notApplicable` only | 1641 |
| S-10 | **N/A by the status loop, but its assertions run and print INCONCLUSIVE** | `containment` (`!dock && !phone ? null`), `legacy`, `allowlist`, `mapping` (`phone ? … : null`), `suites` (`!phone ? null`) | 2163, 2185, 2219, 2243, 2245; status loop 2298 |
| S-11 | FAIL (one row) | `required.viewCells` FAIL; `known.welcomeStep4` and `known.viewCells` INCONCLUSIVE by design; the rest PASS | 2256-2281 |
| S-12 | N/A | `notApplicable` only | 1932 |

The S-10 case is the one to fix: it is measured at 1400 and then labelled N/A by the status loop. Either
the three phone-only `S-10` rows should not be computed at a desktop width, or S-10 should keep its own
status at 1400 (the log's `S-10.*` lines appear with no group to read them).

The run counts: candidate 0 passed / 1 failed / 3 inconclusive / 11 n/a; main 0 / 1 / 3 / 10
(main's older harness has no S-12 group). "Passed 0" is the single S-11 `check`; the individual rows are
in the log's `ASSERTIONS` line.

---

## 5. Open items

- LS-ZOOM-01: the element data, the trigger (`fr-closeplay`, `auto`) and the main comparison are in
  section 2. Ruled: a real defect, pre-existing, caused by floating cards with `touch-action: auto`.
- The 1400 groups: S-10's assertions run at a desktop width but the status loop then labels the group N/A;
  that is the one inconsistency to fix in the harness before the next pin.
- No successor is staged; the candidate is untouched at `547edbc`.
