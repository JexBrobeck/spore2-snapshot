# DIR-D285 — S-09 classified: the page is pinch-zoomed and the tap misses the dock

Diagnosis only. `candidate/layout-shell-002` stays at `547edbc`; no product file changed. All runs are a
detached worktree at `547edbc`, Node 22.13.0, Playwright Chromium 159.0.8154.6 on Windows, dpr 2,
fixture `mature`, `MATRIX=chromium:430x932`, `CASE=kill`. The trace is an observation-only copy of the
D283 harness (no assertion changed). A(3) is untouched: no work until the Owner answers.

---

## 1. Classification: no listener cancels; the page is at 206% zoom

The short answer: **neither (i) nor (ii) as written**. No product listener cancels the click. But a mouse
at the same coordinates on the same page also misses, so "Chromium does not synthesize the click" is not
the failing part either. The tap misses because the **page is pinch-zoomed to 206%**, and the check and the
browser disagree about the coordinate space.

### What the failing tap delivers

The full S run at 430 (the only failing case) records, at the tap on `[data-dock="experiment"]`:

| reading | value |
|---|---|
| page geometry | `visualViewport.scale 2.064`, offset `(194, 462)`, visual size `208×451` for a `430×932` layout |
| point the check computed | `(376, 904)`, the dock's layout centre; `elementFromPoint(376,904)` is the dock |
| point the page received | `clientX 597, clientY 1384`, target `HTML`, outside the dock and outside the visual viewport |
| events | 1 pointerdown, 1 pointerup, 1 touchstart, 1 touchend, **0 click** |
| targets of those events | `HTML` for all four |
| `defaultPrevented` on pointerdown / pointerup / touchstart / touchend | `false / false / false / false` |
| pointer type and touch count | `touch`, one touch at touchstart, zero after touchend |
| page state | one dock, one stage, no welcome, splash, sheet, strip or panel; `fingers 0`, no long press |

The same point and the same page with a **real mouse** path (`page.mouse.click(376,904)`) clicks `HTML`:
one click, target `HTML`, tray still closed. The mouse is not the test of click synthesis that the check
needs, but it rules out the touch-specific cancellation theory: both transports miss because both are
sent in layout pixels while Chromium reads them through the zoomed visual viewport.

### What calls `preventDefault`

Nothing on the tap's path. The product has no `touchstart` or `touchend` listener at all (the only
`touchend` references in the repo are in `sf-mapping.json` and `preflight.md`). Every `preventDefault` in
the product is listed here with its file, line and the state that arms it:

| listener | file:line | arms when | this tap |
|---|---|---|---|
| wheel zoom | `view.js:48` | wheel over `#map` | not a wheel |
| 3D wheel | `vis3d-loader.js:220` | wheel over `#map3d` | not a wheel |
| 3D zoom buttons | `vis3d-loader.js:239` | click on `#zin`/`#zout` inside `#map3d` | target is `HTML` |
| unclaimed planet | `input.js:99` | click inside `#tools, #geoRow, …` when the planet is not owned | target is `HTML` |
| repeat-click drop | `input.js:166-167` | a click while `pendingSkip` is true (set only by a **non-mouse** pointerup on a button) | no click to drop; `pendingSkip` is cleared on every new gesture (`input.js:145`) |
| confirm first tap | `index.html:435-437` | click on `button[data-confirm]` | target is `HTML` |
| legend pointerdown | `powers.js:188-196` | pointerdown on `#legend [data-ask|data-intervene|data-follow|data-gift|data-teach]` | target is `HTML` |
| map pan lift | `frame.js:23` | pointerup with `panStart` for this pointer and travel ≥10 px, gesture started on `#map` | no pan start; the tap is on `HTML` |

The map's lift guard is the only pointer-one that can cancel a lift. It needs a touch that **started on
`#map`** and moved 10 px; this touch started on `HTML` at `(597,1384)` and did not move. Its `panStart` is
also null on a fresh page. `input.js`'s direct-tap path (`pointerup` → `b.click()`) never runs because the
pointerdown and pointerup targets are not inside a button.

### The zoom is a product state, and it is the defect to report

A real player's finger is mapped by the browser through the visual viewport correctly, so the dock is
**reachable for a player** even while the page is zoomed. The product defect is the zoom itself: when
S-09 runs, the page is magnified to 206% and stays there. Section 2 names the gesture: a pinch with a tray
open, which the map never receives. The UI is clipped to a 208×451 window of a
430×932 layout. The viewport meta has no `user-scalable=no` (`index.html:3`), and
`touch-action` is set only on some surfaces (`#map` at `frame.css:7`, the 3D canvas at `index.html:209`,
the tools rail at `frame.css:385`, the tray body at `frame.css:510`). A pinch that starts on a surface
without it — a card, the stage, an open tray body edge — zooms the page.

This is the product finding to carry forward: **a pinch can magnify the whole UI to 206% and it stays
zoomed**. It does not make the dock unreachable, and it does not cancel the click.

### What the harness must change

The S-09 fix is **not** "retry on a new page". The same sequence zooms the page again, and a mouse at the
same coordinates misses as well. Before a touch contract the harness must put the page back at scale 1
(`Emulation.setPageScaleFactor(1)` or an equivalent reset) and must take the tap point from the visual
viewport, not only from `getBoundingClientRect`. It must also assert the **delivered** target
(`elementFromPoint` at the dispatched point after the reset), not only the layout rect. A retry that
ignores the scale would fail the same way, and it would not hide a product cancellation — none exists.

---

## 2. Bisect of the full S sequence

| set run | S-09 | page scale at the tap |
|---|---|---|
| S-09 alone | PASS (control: tap target the dock's `path`, 2 clicks — the direct tap and the browser's dropped repeat — tray opens) | 1 |
| S-03 + S-09 | PASS | 1 |
| S-04 + S-05 + S-09 | PASS | 1 |
| S-05 + S-09, S-06 + S-09, S-07 + S-09, S-08 + S-09 | PASS (D284) | not recorded; S-09 passed |
| **S-01 + S-02 + S-03 + S-04 + S-05 + S-09** | **FAIL** (`ctrl:null`, same trace) | **2.064** |
| full S (S-01…S-12) | **FAIL** | 2.064 |

The smallest failing set I found is **S-01–S-05 + S-09**. Removing any of those groups is not yet
measured except for the pairs above, which pass. The zoom is set by **S-05's pinch with a tray open**:

| S-05 pinch row (p5 run) | map zoom `z` before → after | result |
|---|---|---|
| `atlas` (Atlas tray open) | 5.9973 → 6 | the pinch never reached the map; the **page** zoomed |
| `journal` (Journal tray open) | 6 → 6 | same |
| `place` (Place tray open) | 6 → 6 | same |

In the passing `S-04 + S-05 + S-09` run the same rows reached the map (`atlas` 10.2 → 3.4,
`journal` 5.96 → 2, `place` 5.80 → 2). So the deciding state is the layout left by the earlier groups:
with it, the tray covers the pinch point, the two-finger gesture goes to the browser, and the page is
magnified to 206% for the rest of the run, S-09 included. This is the gesture sequence to report:
**open a tray over the map, pinch on the tray — the page zooms, the map does not, and the page stays
zoomed.**

---

## 3. LS-HARN-06 draft update for DIR-D285

`DRAFT-LS-HARN-06.md` now takes the expected subject for a row **with a ledger id** from the ledger
record, not from the Journal: `window.Ledger.get(window.__planet, lid)` → `{type:'event', id: lid}`,
which is what `Story.whyById` opens (`story.js:359-361`). The Journal's `sub` is kept as `subSeen` and
reported as `subMismatch` when it disagrees with the ledger. Rows without a ledger id still use
`__journal().entries[].sub`. The `whywrong` and `whydead` plants are unchanged. The draft is syntax-checked
only, not run, and not applied.

---

## Limits

- The page scale is measured on this host only; the Linux tier was not available.
- The smallest failing set is S-01–S-05 + S-09; which of S-01–S-04 must precede S-05 is not yet isolated.
- A(3) and B: no new work.
