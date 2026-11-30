# UI-003 rendering evidence — Recently lost lines

Taken 2026-11-30 at commit `66d513e`, in the cloud browser against the live page served over the chat's dev-server
preview. This is evidence of what the page showed in two viewport sizes. **It is not a page gate**: this environment has
no timing harness, so the gate is recorded as not run.

| File | Viewport | What it shows |
| --- | --- | --- |
| `lost-lines-desktop-1400x850.png` | 1400 × 850 | the Life panel with "Recently lost lines": eight real deaths across plants, fungi and animals, with year of death and parent |
| `lost-lines-phone-400x850.png` | 400 × 850 | the same block in the phone layout; long rows wrap instead of overflowing |
| `lost-lines-footer-desktop-1400x850.png` | 1400 × 850 | the overflow line and the historical-loss footer |
| `lost-lines-footer-phone-400x850.png` | 400 × 850 | the footer sentence wrapped at 400 px, scrolled into view |

## How the world in the first two images came about

The `realms` fixture was loaded through the page's own save pipeline (`Saves.open` → `Saves.apply`, the same path the
Import world control uses) and grown with `planet.runYears()` until real extinctions occurred. The deaths shown —
`Touskspore` (fungus), `Dracori` and `Xanelon` (animals), `Birwort` (plant), `Branix` and `Sylyarum` (fungi), `Zeloson`
and `Cornorax` (animals) — are records the simulation itself wrote through `recordDeath`; none was constructed.

## What the two footer images required, stated plainly

Natural turnover in a 1,600-year world is far below the archive's 256-record chain, so the footer cannot appear there.
To exercise it, 520 deaths were recorded through the planet's own `recordDeath` from the browser console, which is why
those rows read `Probe 520 … Probe 513`. That is a state the archive reaches in a long-lived world, not a state this
world reached by playing; the footer's numbers (256 held, 276 earlier records discarded) come from the archive's own
counters, not from the page.

## Measurements taken at the same time

| Measure | 400 × 850 | 1400 × 850 |
| --- | --- | --- |
| document width vs viewport | 400 vs 400 | 1400 vs 1400 |
| panel width | 355 px | 355 px |
| lost rows rendered | 8 | 8 |
| rows overflowing their box | 0 | 0 |
| overflow line | "Showing the 8 most recent of 11 death records the archive still holds." | same |
| footer, after 520 deaths | 57 px tall at 329 px wide, no horizontal overflow | two lines, no overflow |

The limit and the counts in those sentences are computed from the reading, not typed into the markup: the "8" is the
number of rows actually rendered, and the archive totals come from `deadLines`.

## What these images do not prove

Nothing about timing, frame rate or interaction cost: no page gate was run. They also say nothing about a world with no
deaths or with no archive, beyond what the model suite checks.
