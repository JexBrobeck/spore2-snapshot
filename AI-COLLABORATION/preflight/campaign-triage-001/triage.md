# Campaign triage — seven page tests at phone width (400×850)

DIR-D185 §2, on branch `triage/campaign-phone-001` cut from **`2fa2022`** (main, DANGER-GUARD merged).
Tests only: no product file changed. Bun + Playwright Chromium (`node` is not installed on this machine), at
`W=400 H=850` unless a row says otherwise. Every failure was reproduced on `2fa2022` **before** any edit, and each
row below gives the measured cause, not a guess.

| test | symptom before | cause (measured) | fix | after |
| --- | --- | --- | --- | --- |
| `v_frame3` | `click .fr-tool[data-ftool="raise"]` times out (30 s), "element is not visible" | PH-03 (`frontdoor.css`): at ≤520 px `#stage:not(.rail-open) .fr-tools { display: none }` — the tool column is folded behind `.fr-railtoggle`; the test tapped a control that was not on screen | new `tests/toolrail.js` `openTools(page)` opens the rail the way a player does (a no-op when the column is visible); called before each tool tap | 25/25 at 400×850 and at 1400×850 |
| `v_editor` | `click .fr-add` times out | same folded rail (`.fr-add` is a `.fr-tool`) | same helper | 12/12 (the animal card is a real case now — CT-F02) |
| `v_b47` | `click .fr-tool[data-ftool="artifact"]` times out | same folded rail; `play.click()` in the test's first line folds it again (R4) | same helper before each tool tap; and "tapping elsewhere" was aimed under the tool card at phone width, so the tap never reached the map — it now picks a point the map itself answers at | 11/11 |
| `v_b48` | first check fails, then `fill #stname` times out | the first-run welcome overlay sits above the start screen and swallows its taps; `v_b48` runs with `Q=` (start screen) and never dismissed it | dismiss the welcome first, as every other page test does, then test the start screen it was hiding | 10/10 |
| `v_stepclock` | `click #creative` times out **at 1400×850 too** | not the phone layout: `#creative` is in the Powers panel, which starts closed — and once opened, the welcome overlay still covered it | dismiss the welcome, open Powers the way a player does, click, close | 10/10 |
| `v_ledger` | "the Next box opens taller than it was closed — expected > 125px, measured 125px" | not a regression: phone CSS caps the Next card at 127 px by design (PHONE-FIT PF-A13, `frame.css:416–420`) and the opened card scrolls inside its band (measured 125 px of 705 px, `overflow-y:auto`, scrolled 40 px). The check demanded growth, which the phone layout is built not to do | the check now measures the requirement — the whole advice readable, either taller or scrollable inside the capped band on a phone, and the **last line** inside the card once scrolled to the end — and still requires growth on a wide screen | 9/9 at 400×850 and 9/9 at 1400×850 |
| `v_ground` | 4 of 7 fail: never reaches close-up, then ground; canvas 864×432; "0 things drawn" | the test picked biome 8/12 (temperate/tropical forest) and this world has none; `find` returned −1, `__camFly(−1)` parked the camera at the map corner in open sea, and the dive landed in the **cells** view. Separately, at year 0 the world holds one species and no animals, and its liveliest land tile draws 0 things | let 20 years pass (measured: 7 species, 16 things on the best tile), stand in the liveliest land tile, and zoom at **that tile's own pixel** — on a portrait screen `camFit` cannot centre an edge tile, so a blind centre dive leaves the map | 7/7 |

## Two more failures the clicks had been hiding

Once the timeouts were gone these two surfaced, so they are part of the same triage:

* **`v_editor` — no animal on the load world.** The last check read `__planet.animals[0].cover` for the "Evolve on an
  organism card" path; the world opens with `animals: []` (the test never sets one down), so the check could never
  run. It now loads `tests/fixtures/living.s2w.txt`, opens a real animal through the page's own `__openOrg(id)`, clicks
  that card's Evolve and requires the editor to come up **from that animal** (`__designer.state().parent === id`) —
  measured `parent 11 of 10 animals`, 12/12.
* **`v_stepclock` — a half step needs waiting work.** `step()` returns `false` only when `_job` is non-empty, and
  `endYear()` publishes `_job` for the new year. Mid-year `_job` is `null`, so every call is a whole step (measured:
  12 calls, `_job` null in all of them) — the test assumed a half step was always available. It now drives to the
  next year boundary first (measured: 30 steps, 15 waiting stages, then `false` → `true`). Second, `stepAll()` sets the
  watched planet's `splitSteps` itself, so `p.splitSteps = false` cannot make a step whole while work waits: the whole-step
  measurement now drains the waiting work first, and the 24-step block is labelled a **repeated-run total check** rather
  than a whole-vs-split comparison, because the mode it asks for is not the mode it gets. Both new preconditions are
  asserted, not assumed.

## CT-F01…F04 — the triage carried onto `candidate/layout-shell-001-r4`

The seven rows above were first measured on `triage/campaign-phone-001` at `2fa2022`. The shell branch's product is
`bad45ff`, so the four corrections were re-applied against it and rerun there (`bfc5e84`, the triage commit
cherry-picked onto the r4 branch — the local `4c35cd3` was never pushed). Bun 1.4.2 + Playwright Chromium.

| item | change | measured |
| --- | --- | --- |
| **CT-F01** (`v_ledger`) | the Next card is measured **while open**: the ≤127 px band, `overflow-y:auto`, a scroll, and — new — the **last line** of the advice inside the card after scrolling to the end. Growth is required only on a wide screen. The comment cites `frame.css:416–420`, the two rules that pin the opened card to the same 127 px band. | 9/9 at 400×850 (`125 px of 705 px`, `atEnd:true`) and 9/9 at 1400×850 (`154 px of 154 px`, it grows) |
| **CT-F02** (`v_editor`) | the 12th case loads `living.s2w.txt`, opens a real animal with `__openOrg(id)`, clicks that card's Evolve and requires the editor to come up **from that animal** (`__designer.state().parent === id`) | 12/12, `parent 11 of 10 animals` |
| **CT-F03** (`v_stepclock`) | the 24-step block is relabelled a repeated-run total check, because `stepAll` owns `splitSteps`; the one-step-at-a-time half/whole claims are unchanged and still measured | 10/10 |
| **CT-F04** (`v_ground`) | the twenty years now run through `__runSteps` (whole steps, which the hand loop was emulating) and the check is renamed to the tile it measures | 7/7, `17 things drawn` |

One failure found on the way: `v_editor` blocked at `#edgrid [data-line="size"]`, which is **disabled** on this
branch's `bad45ff` product (the `2fa2022` run saw it enabled). The over-budget loop now picks each part inside the
page, skips a part the product refuses, and stops as soon as the warning is showing — the warning is what the check
measures, not which parts got there. The assertion itself is unchanged, and it passes.

## Why these are test corrections, not product regressions

Each cause is a deliberate product behaviour that the check predated:

* the folded rail is PH-03/FRONTDOOR-001 and the phone's own "Tools" toggle (the control exists, the test did not use it);
* the capped, scrolling Next card is PHONE-FIT PF-A13 (it must stay inside its band on a phone);
* the welcome overlay above the start screen, the absent forest biomes, the empty year-0 world, the absence of waiting
  work mid-year, and `stepAll` owning `splitSteps` are all years-old behaviour on `2fa2022`, unchanged by this triage.

No assertion was weakened to make a number go green: every changed check measures the same requirement on the layout it
runs in, and the two new step-clock preconditions are asserted.

## Run lines

```sh
W=400 H=850 bun tests/serve.js tests/v_frame3.js
W=400 H=850 bun tests/serve.js tests/v_editor.js
W=400 H=850 bun tests/serve.js tests/v_b47.js
Q= W=400 H=850 bun tests/serve.js tests/v_b48.js
W=400 H=850 bun tests/serve.js tests/v_stepclock.js
W=400 H=850 bun tests/serve.js tests/v_ledger.js
W=400 H=850 bun tests/serve.js tests/v_ground.js
W=1400 H=850 bun tests/serve.js tests/v_frame3.js      # the desktop leg of the same file
W=1400 H=850 bun tests/serve.js tests/v_ledger.js
```

Measured on `candidate/layout-shell-001-r4` at `bfc5e84`: every line above, with 25/25 `v_frame3` at both widths,
12/12 `v_editor`, 11/11 `v_b47`, 10/10 `v_b48`, 10/10 `v_stepclock`, 9/9 `v_ledger` at both widths and 7/7
`v_ground`.

## Files

| file | why |
| --- | --- |
| `tests/toolrail.js` | opens the folded phone tool rail (new, shared by four tests) |
| `tests/v_frame3.js`, `v_editor.js`, `v_b47.js` | open the rail before a tool tap; `v_b47` also finds a map point clear of the tool card |
| `tests/v_b48.js` | dismiss the welcome overlay before the start screen |
| `tests/v_stepclock.js` | dismiss the welcome, open Powers, reach a year boundary, drain before the whole-step measurement |
| `tests/v_ledger.js` | phone-aware Next-card requirement; pin the advice while measuring; the last line read while open |
| `tests/v_ground.js` | grow the world before choosing a tile, choose a living land tile, zoom at its pixel |

Not touched: the vacuous `check('Desert, sea and ice tiles draw without error', true)` in `v_ground` (it asserts
nothing today); it is left as found so this branch stays a triage, not a rewrite.
