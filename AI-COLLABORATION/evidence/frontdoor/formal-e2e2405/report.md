# FRONTDOOR-001 — formal captures on `e2e2405`

**Candidate (code):** `e2e24055c56942f9c940f5ad69576a94a8386364`, branch `integration/frontdoor-001`.
**Run:** 3 December 2026, installed Chrome (headless, CDP), fresh profile per run, served from a clean checkout at
`http://127.0.0.1:8731` by the repository's own static server.
**Screenshots:** this directory. Names are `d1400-NN` (desktop 1400×850, DPR 1) and `p400-NN` (phone 400×850 CSS,
DPR 2 ⇒ 800×1700 pixels).

| File | What it records | Item |
|---|---|---|
| `d1400-01-welcome.png` | Welcome card over a running world: "WELCOME TO YOUR PLANET", four steps, **Start watching** | 2 |
| `d1400-02-world.png` | The map after `wartorn` loads; the five view buttons in two rows of three, none clipped; Recent events handle with a count | 3, 6 |
| `d1400-03-recent.png` | Recent events open with **32** rows (newest first), Why? handle on each; tray above the Next card | 6 |
| `d1400-04-3d.png` | 3D pressed on the map: "3D isn't available on the map. Switch to Globe?" with **Switch** / **Stay** | 14 |
| `d1400-05-closeup.png` | Close-up live: the local scene runs while the planet clock stays paused; the panel says so | 4 |
| `d1400-06-technology.png` | Peoples › Technology, Gripper selected: **9 of 31** known, known / blocked / "within reach" rows, no percentage on "within reach", "rests on" only where it applies. The shot shows the tree's top; the "Needs X first" rows are below the fold (measured: 15 of 17 blocked) | 8, 9 |
| `d1400-07-danger.png` | Destructive confirm: "This can't be undone. Kill species?" with **Cancel** and the action | 11 |
| `d1400-08-cells.png` | Cells view with the cell stage running on its own clock and the caption "Planet paused: the cell stage runs on its own time"; the same five views stay two rows | 3, 4 |
| `p400-01-welcome.png` | Phone welcome card, four steps, Start watching, no clipping | 2, 10 |
| `p400-02-world.png` | Phone map: compact top bar, fixed-width speed row, five views in **two rows**, Tools toggle clear of the Next card | 3, 16, 17 |
| `p400-03-recent.png` | Phone Recent events with **28** rows as a bottom sheet | 6, 16 |
| `p400-04-closeup.png` | Phone Close-up paused: "Paused — Press Play to watch them live. The planet clock stays paused while you watch." with its Play button; status line names the pause reason | 4, 16 |

## Method, and what is not covered

- The boot start layer was completed the way a player does (Normal → Find a star → Start) before the in-game shots;
  the welcome card was then shown for `*-01`.
- `living`-class fixtures were loaded through the app's own save API (`Saves.open` + `Saves.apply`), not the import
  UI, because this run records appearance, not import. The import path itself is item 13's data-layer evidence in
  `FRONTDOOR-001-IMPLEMENTED.md` and Codex's round-trip check.
- The tray's count and rows come from a world run for six seconds at ×16; no simulation rule was touched.
- Not re-run here (already recorded elsewhere): finder, breadcrumb, keyboard-on-views and history navigation checks
  (Director's 30-check visual run on `44848f8`), the DPR-2 phone clipping pass (same), and the reference/model-tier
  comparison (Codex C-A3-core).
- Desktop captures are DPR 1. The DPR-2 phone capture is the `p400` set.

## One residual seen in the captures (not fixed after approval)

The Recent tray can show **"Hykormar built a storage pits"**. The formatter's rule is written for the capitalised
form the simulation usually emits (`Built a storage pits` → `Built storage pits`); the lowercase `built a …` wording
is not matched. "Hykormar built a harbour" is correctly left alone. This is display wording only, in `frontdoor.js`
`tidy`, and it was found after `e2e2405` was approved, so it is recorded rather than changed: fixing it would move
the candidate SHA and require a fresh audit. It is a one-line, case-insensitive narrowing if the Director wants it
before merge.
