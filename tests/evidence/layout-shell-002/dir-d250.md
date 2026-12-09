# DIR-D250 — plants, double-tap diagnosis, Place tray, tier entries

## 1. The three plants, one `CASE=kill` run each

Command: `PLANT=<id> CASE=kill ONLY=S-09 W=430 H=932`.

| plant | red | green |
| --- | --- | --- |
| **n01** hide a retiring control from its phone tray | `reachKeys`, `reachTouch`, `shiftTab`, `activation`, `trap`, `escapePath`, `cancel` | `purity`, `touchPurity` (nothing could be touched, so the world did not change) |
| **n02** block Kill species' confirmation | `activation`, `trap`, `escapePath`, `cancel`, `reachTouch` | `reachKeys` (Tab still reaches the button — only the dialog is blocked), `purity`, `touchPurity` |
| **n03** Escape no longer closes | `escapePath`, `cancel`, `purity` | `activation`, `trap`, `reachKeys`, `reachTouch` |

`purity` going red under n03 is correct: the dialog stays open, so the Cancel test cannot dismiss it and the
world is left changed. Each plant reds the check it targets.

Note on n03: the plant has to listen on `window` in the capture phase. A listener on `document` (capture or
not) loses to the front door's own Escape handler, which was registered at boot, so the plant would not bite.

## 2. S-05.doubletap — diagnosis (input.js untouched)

The product now records every write to `lastTap` when `window.__lsTapLog` is set (off by default; nothing
reads it). One run of `LS_TAPLOG=1 ONLY=S-05` produced exactly **two** `pointerup` rows, both from the
double-tap itself:

```
client (146,391)  px (219,586)  cell {i:49,j:52}  pairs:false  held:null     ← the first tap
client (172,391)  px (258,586)  cell {i:49,j:52}  pairs:true   age:300 ms    ← the second tap
```

**Is (219,586) left over from an earlier tap? No.** It is the first tap of this pair: `held` is null and the
pair age is 1e9 ms (the blank value), so the record was fresh. No `invalidate` row appears between the pair.
The value is canvas pixels: `cv` is 644×1397 in a 430×932 box, so client 146 → 219 and client 391 → 586.

**Where the cells actually come from.** The product answers a tap with `cellFromPx`, which is
`cellAt({clientX, clientY})` — the *canvas raster* cell, not a camera-zoom projection. With the camera at
`z: 12`, `cx: 49.57`, `cy: 52.5`, the point under the centre of the map is cell (49,52), and both taps,
32 canvas px apart, land in that same cell.

**The harness's intended cell is wrong.** `wp()` inverts the camera projection by dividing by `z`:

```js
wp = (sx, sy) => ({ x: c.cx + (sx - r.left - r.width / 2) / c.z, y: c.cy + (sy - r.top - r.height / 2) / c.z });
```

That is a factor-of-12 error against the mapping the product uses, so it asks for (43,46) while the product
answers (49,52) for the very same pixel. The log makes the comparison explicit: `productFirst: {i:49,j:52}`,
`intended: {i:43,j:46}`, `mapDiffers: true`, `descendedTo: false`.

**Verdict: a harness mapping mismatch, not a stale pairing and not a product defect.** The descent itself
worked: `descent {n:1, which:"first", ...}`, view surface → town, `act: 2`, `z` unchanged because a descent
is a view change, not a zoom.

**One more thing the fix must handle.** Both taps fall in the *same* product cell at this geometry, so this
case could never tell the first tap from the second even with a correct mapping. The double-tap case needs a
tap pair that crosses a cell boundary in the product's own raster (a much wider separation, or a zoom level
where one cell is smaller).

Harness fix (not made here — DIR-D250 asked for diagnosis only): take the intended cell from the product's
own mapping — `cellFromPx` on the dispatched canvas pixels, i.e. `cellAt({clientX, clientY})` — and separate
the two taps by at least one cell.

## 3. S-05.pinch INCONCLUSIVE — is a Place dock button intended?

**No Place dock button is intended; the absence is by spec.**

- SPEC-PHONE-LAYOUT-003 (candidate A, frozen), line 18: **"| Bottom dock | Time · Journal · Atlas ·
  Experiment, each icon plus label | 4 targets ≥ 48 × 48 px; dock ≤ 64 px plus `env(safe-area-inset-bottom)` |"**
  — four dock targets, and Place is not one of them.
- Same spec, line 30: **"Place tray: opened by a tap on the map or globe (the existing probe), or by an
  organism."** — Place is opened from the world, not from the dock.

`frame.js` implements exactly that (`['time', 'journal', 'atlas', 'experiment', 'place'].forEach(mkTray…)`
with dock buttons built from `['time', 'journal', 'atlas', 'experiment']`), and the dock comment names the
four.

So the row's `skipped: no dock button` is **not** a spec gap: the pinch matrix (spec line 76, "including the
Atlas, Journal and Place trays open") is right to require Place, and the harness must open it the way the
spec says — select a subject on the map — instead of looking for a dock button. That is a harness fix, and
it is the only thing keeping `S-05.pinch` at INCONCLUSIVE.

## 4. The three failing branch-tier rows (52/55)

From `tier430-page.log` (the same run recorded in `tier430-page.md`):

| row | result |
| --- | --- |
| `v_b48` | INCOMPLETE — `child exit 1`, 0 checks; fixed after that run, 10/10 standalone |
| `v_stepclock` | 6 passed / 4 failed — the completing half of a split step (counter, calendar +0.0208 yr, income, whole-step parity) under a host ~3× slower than its earlier run; 10/10 standalone |
| `s1_seam` | 24 passed / 1 failed — S1-09, a tap pair under the 650 ms camera lock, `dts [656,644,756]` against a 650 ms window |

## 5. Observed while measuring

`S-05.norewrite` FAILed in the tap-log run (`muts: 2`, `times: [1302]`, surfaces 5) and **PASSes** in an
immediately following run of the same command without `LS_TAPLOG`. The only difference is the logging and
the host's load while it was on, so the red is recorded as measurement overhead, not a product result: the
assertion predates and postdates it unchanged, and 0 mutations is what a quiet run reads.

