# DIR-D262 E — VISUAL-005 r2 stays live; r3 strengthened and registered

Branch `candidate/layout-shell-002`. Test-side only (`tests/v_visual005_r3.js`, `tests/run.js`).

VISUAL-005 r2 is **not retired**. Its claims stay bound, now by r3's own readings, and r3 grew from 47 to 57 checks.

## What was added

**R2-F01 — the authoritative bank, and a cancel that spends (plant).** The clean reading takes
`window.__sys().bank` (not `__planet.bank`, which was `undefined` on both sides of the old comparison — a null
equalling a null), requires it finite on both sides, requires the armed tool to go `raise` → `inspect` with the notice
hidden, and requires the world digest (terrain, realms, species census) to be identical. The plant raises a real
`.fr-arm-x` click with a capture listener that makes the authoritative reading drop by 250; the same detector must
report a spend, i.e. the verdict changes.

**R2-F02 — behaviourally.** The editor is opened and its own **Set it down** control is clicked; the design tool must be
armed, the notice must name it (`label` "Set it down", `tool` "design", target "tap the land to set the new species
down"), and cancelling must return to `inspect` with the authoritative bank unchanged.

**R2-F03 — the state of the rail and the notice.** Both pause reasons in **one** reading
(`'by you'` **and** `'while a save is written'` with "World paused"); deep time in the rail equals the number on the
selected speed control; the armed notice names the right tool and the right target.

**R2-F04 — both targeting stages and the limit.** `moveland` reports `twoStage`, says "next tap"; a real map tap leaves
it armed and still two-stage, saying "remaining tap" and "cannot undo a land move"; the cancel label says it stops the
remaining tap; cancelling cannot take back the committed first tap (digest unchanged across the cancel) and cannot
spend again.

**R2-F05 — runtime Escape.** With every tray closed and `quake` armed, Escape puts it down: tool `inspect`, notice
hidden, no dialog, authoritative bank unchanged.

**Strengthened readings.** A leaf child of the top line, the dock or the rail that clips its own text (visually hidden
`.ls-sr` text excluded, and containers excluded because their scrollWidth is not their own clip); and **Enter travels
to a different view** — the test walks the crumbs with real Tab presses until it finds one whose target view is not the
current view, presses Enter, and requires the view to change to that target.

**R2-F06 — registration.** `tests/run.js` now lists `['v_visual005_r3']` and `['v_visual005_r3', D]` in the full page
tier, so the qualified run executes r3 at both widths.

## Runs (bun, developer evidence)

| width | verdict |
| --- | --- |
| 430×932 | **57/57 PASS** |
| 1400×850 | **57/57 PASS** |

Logs: `d262-r3-430.log`, `d262-r3-1400.log`.

Three checks failed on the first pass and were fixed in the checks, not the product: the design tool's player-facing
name is "Set it down" (the label check now accepts it while still requiring the `design` tool id); screen-reader-only
text is clipped by design (excluded by class); and a crumb pointing at another view needs a trail that has one (the
test taps the map for a real trail before walking the crumbs).

## Mapping

`tests/evidence/layout-shell-002/r2-mapping.md` binds every r2 claim. The claims DIR named in AUD-D262 §3 map to
`R2-F01` … `R2-F05` above; nothing in r2 is marked retired.
