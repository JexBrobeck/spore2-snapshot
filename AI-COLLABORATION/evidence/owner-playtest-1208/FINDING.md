# DIR-D282 — what moves on the paused map: (b) misleading presentation

**Verdict: (b).** The authoritative world does not change while paused — not one bit, over 20 s.
The motion on the map is the trade-route *load dots* (`closeview.js`), whose position is computed from
`performance.now()`, the wall clock, and from nothing in the model. With one refinement:

> The dots do not move continuously while paused. While paused the main canvas is not redrawn at all,
> so an untouched paused map is perfectly still. The dots jump forward **on the next repaint** —
> a pan, a zoom, a layer change, a panel, a resize — because that repaint re-samples the wall clock.
> The Owner was panning and zooming while paused, which is exactly the case that shows it.

So: no state changes, but the screen shows goods travelling as if time were passing — misleading
presentation, not decoration and not mutation. This answers DIR-D281 step 3 and replaces its
"clip 3, 4:00" targeting, which pointed at a running clip (see §1).

---

## 1. Which clip, and when it is actually paused

Three files, **all with the identical name** `ScreenRecording_12-08-2026 10-35-07_1.mp4`, so the
name cannot order them. All 1290×2796 HEVC, ~60 fps.

| uploaded | bytes | duration | content (from frames) |
|---|---|---|---|
| 17:21 | 488,949,099 | 262.09 s | **10:45 → 10:49** — Year 1071 at the start, then the long pause |
| 17:23 | 499,168,584 | — | not downloaded; the 10:36 → 10:40 gap |
| 17:25 | 624,111,950 | 299.56 s | **10:40 → 10:45** — Year 105 (cells) → Year 1071 |

Order was established by matching the first/last frame of each file (clock, year, view), not by
upload order. Consequences for DIR-D281's targets:

- **The 10:40 clip at 4:00 is not paused.** At 238–250 s the header reads Year 987 → 1005, the
  button reads **Pause** (i.e. playing) and the status line reads "asked ×64, reaching ×20".
  It is a *running* map with dashed trade routes — good for A(1), useless for A(2).
- **The paused map is in the 10:45 clip**, at t ≈ 210–245 s (10:48–10:49): Year 1142,
  **"World paused — by you"**, ×64, LAYER **Peoples**, Region ×2.6 → town → **Ground ×10.0** →
  Region ×2.3 — all while the button reads **Play**. This is the window the Owner described, and
  the Owner is panning and zooming throughout it.

The paused clip's year reads 1142 at 215 s and still 1142 at 240 s: time really was stopped.

## 2. Source: where the dots come from

`closeview.js` (main `4dc39a8`), lines 312–318, the `peoples` / `realms` layers:

```js
// trade routes: faint dashes for a quiet road; a road that carried goods this year is thicker,
// coloured by its main good, with loads moving the way they went (build 88)
const FL = window.Society && Society.flows ? Society.flows(planet) : { list: [] },
      fm = new Map(...), now = performance.now() / 1000;
...
const t = (now * 0.25 + i / n + (dir < 0 ? 0.5 / n : 0)) % 1,
      x = p0.x + (p1.x - p0.x) * t, y = p0.y + (p1.y - p0.y) * t;
```

- The dot's fraction `t` is wall-clock only. It reads `planet.year` nowhere.
- The dot has **no stored position in the model**. Its underlying objects are the route
  (`planet.routes[i].a/.b`, two cell ids) and the flow (`Society.flows` → `a, b, vol, ab, ba`).
  Both are unchanged while paused (§3).
- `loop.js:55` — `else if (playing) { … draw(); … }`: while paused the tick draws nothing, and
  `Clock.idle()` is called at `loop.js:48`. Motion therefore appears only when some *other* caller
  draws: `camGo()` easing after a pan/zoom (`render.js:91`), a layer change (`input.js:57`),
  a view change, a resize (`frame.js`, `fit()`).
- Neighbouring layers do the same thing with the same clock: `closeview.js:330, 358, 363, 373`
  (disease rings, war lines, etc.). The pattern is not unique to the routes.

## 3. Browser reproduction — main `4dc39a8`, Chromium, 430×932

World: `tests/fixtures/realms.s2w.txt` (Ixlo, year 1542, 17 towns) advanced ~100 steps to year 1544
so that the routes carry goods (23 routes, **10 flows**, volume 5.368524). Layer `peoples`,
map view, Region ×2.6, then **paused**. Full log: `probe-pause.log`, script: `probe-pause.js`.

| step | what was done | Saves.hash(snapshot) | year / step_ | canvas pixels changed | dots moved |
|---|---|---|---|---|---|
| pause | — | `288ef0c71de8791c` | 1544 / 74144 | — | — |
| control | two `__draw()` with **no** wait | unchanged | unchanged | 27 px (bbox 81,24–148,177) | sub-pixel antialiasing only |
| A | **10 s paused, untouched** | `288ef0c71de8791c` | 1544 / 74144 | **27 px — same as the control** | none (no repaint) |
| B | 10 s paused, **one repaint** | `288ef0c71de8791c` | 1544 / 74144 | 28 px | up to **346 px** along the routes |
| C | another 10 s, one repaint | `288ef0c71de8791c` | 1544 / 74144 | 32 px | moved again |
| D | **pan while paused** | `288ef0c71de8791c` | 1544 / 74144 | **91.11 %** (whole frame) | camera |
| E | resume ×1 for 3 s | `7b922dea82223530` | 1544 / **74156** | — | — |

Also identical across all paused rows: `hashPlanet`, the 23 route cell-pairs, the 10 flow records
(`a, b, vol, ab, ba`), 21 settlements and their cells. So:

- **(c) is excluded**: `Saves.hash`, `__planet.year` and `__planet.step_` are bit-identical across
  20 s paused, and the pause is real — on resume the step counter advances 74144 → 74156 in 3 s at
  ×1, exactly the clock's 4 steps/s.
- **(a) is excluded**: this is not camera easing or decoration. The dots depict goods moving, which
  is how the sim looks when years pass; only a repaint reveals it.
- **(b) holds**: authoritative state unchanged, presentation says otherwise.

The A/control equality is the sharp part: an untouched paused map changes *nothing*; the 27 px in
both is the control's own two draws a few ms apart. The change in B/C is caused by elapsed wall-clock
time alone, and only becomes visible when something repaints the canvas.

## 4. What this means for the Owner's report

Their description is accurate on every count: it was paused, and the little marks travelled along
the routes. It was not the simulation running. It is the route-load animation, and it moved because
they were dragging and zooming the map while paused.

## 5. Limits

- One build (`4dc39a8`), one fixture, one seed, one device; the Owner's world and build on device are
  not recoverable from the recording.
- Dot travel is measured from the product's own formula re-applied to the live world, plus canvas
  pixel diffs at 160×347 — not by tracking individual dots in the video.
- Video decoded with ffmpeg 9.1 (the Playwright ffmpeg cannot decode HEVC); timestamps are
  `-ss` seeks, ±1 frame.
- The recording's own 5 s-per-frame sampling cannot show sub-second dot motion; the classification
  rests on the browser reproduction.

## 6. Not done (stopped with DIR-D281)

A(1) (map key vs dashed lines), A(3) (zoom breaks the game), B (rapid clicking in the first 60 s) and
the build-identity comparison are **not** covered here — DIR-D281 was stopped before they ran. Clip 2
(10:36–10:40) was not downloaded. Nothing from the recording is committed: no video, no frames.
