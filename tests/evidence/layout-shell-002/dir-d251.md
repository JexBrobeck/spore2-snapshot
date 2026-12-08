# DIR-D251 — the authorised fixes

## 1. FD-A11Y-001 — the confirmation names itself

`frontdoor.js`: the dialog gets `aria-labelledby="fr-confirm-q"` and its existing message paragraph gets that id.
No copy, behaviour, focus or handler change; the message text was already there and is now the name.

`ONLY=S-09` (both controls), 16 of 16 PASS:

```
inventory PASS   kill.activation/name/trap/cancel/purity PASS   wipe.activation/name/trap/cancel/purity PASS
paths PASS   name/trap/escape/cancel (dialog sweep) PASS
```

`S-09.kill.name` and `S-09.wipe.name` moved from FAIL to PASS; every other S-09 result is unchanged.

## 2. n05 — a plant that really lets focus out

The plant installs a capture-phase `keydown` listener on `window` that swallows Tab while the dialog is open.
The dialog's own trap is a bubble listener on the dialog, so it never sees the key, the browser's default Tab
runs, and focus leaves. Result, `PLANT=n05 CASE=kill ONLY=S-09`:

```
reachKeys PASS  shiftTab PASS  activation PASS  name PASS  trap FAIL  escapePath PASS
cancel PASS  purity PASS  reachTouch PASS  touchPurity PASS
```

Only `trap` turns red, which is what n05 targets.

## 3. S-05.doubletap — the harness now asks the product's question

- **Intended cell** comes from the product's own mapping: `cellFromPx(px, py)` (falling back to `cellAt`) on the
  pixels the harness dispatches, not from `wp()`'s camera projection.
- **The pair crosses a boundary.** The case scans the map row for a 24 px step whose two ends the *product*
  maps to different cells; 24 px is inside `TAP_PAIR_PX = 30`, so it is still a pair.
- **One descent, to the first cell**: `intended {i:48,j:52}`, `descent {which:"first", cell:{i:48,j:52},
  second:{i:49,j:52}}`, `descendedTo:true`, `cellsDiffer:true`. The two cells are different, so the case can now
  tell the first tap from the second and would fail if the dive used the second.
- **Term fixed:** the old third term demanded `camera.z` change. A descent is a change of *view* (surface →
  town), and `z` belongs to the surface camera, so the case could never pass. It now requires the view to have
  actually changed.
- **Starting point set:** the product dives from a double-tap only at the top of the surface zoom range, and
  earlier rows leave the camera at a limit. The case now asks for one computed zoom step to 11.9 — one step,
  because a *loop* of `zoomStep` past the limit itself dives and lands in town before the taps are dispatched.

`S-05.doubletap` PASS.

## 4. S-05.pinch — the Place tray opens from the world

Spec line 18 names four dock buttons (Time · Journal · Atlas · Experiment); spec line 30 opens Place from a tap
on the map or globe, or from an organism. The matrix now taps the map to raise Place (walking a few points
until one raises the tray and leaves the page on the surface — a tap on a settlement opens the close-up).

Two measurement problems had to be fixed for the row to be measurable at all:

- **`selSame` read the clock.** The selection digest embeds the subject's text, and a Place subject reads
  "Now 83.5 °F. Year 1,544", so it changed on every tick with the selection unchanged. Numbers are normalised
  out of the digest before comparing.
- **The camera was at a limit.** Earlier rows leave the surface zoom at 1 or 12, where a pinch in one direction
  has nowhere to go, and the row would read "swallowed" for a reason that has nothing to do with the tray.
  Each tray row now puts the camera mid-range first, then pinches inward.

`ONLY=S-05` — every S-05 assert PASS: `pinch, pinchIn, pinchBoundary, surfaceSetup, drag, doubletap, guard,
cancel, tap, norewrite, longpress`. The Place row reads `trays:["Place"], moved:true, selSame:true, ok:true`.

## Observed, not ours

`S-01.chrome` fails in these runs with a **goal banner** ("Goal reached: A realm") counted as unpermitted chrome.
It failed the same way in the two S-05 runs before this change, so it is not caused by the dialog or the
gesture fixes; it is the banner arriving mid-run.

## Deferred

FD-ESC-001 stays recorded and unchanged. `v_stepclock`, `S1-09` and `v_b48` wait on the SSA-merged main
reconciliation.
