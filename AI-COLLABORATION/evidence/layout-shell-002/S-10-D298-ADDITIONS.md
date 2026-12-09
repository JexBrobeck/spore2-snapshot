# S-10 at `eb938df` — DIR-D298 additions

Diagnosis only. No product file and no harness file changed. The candidate stays at
`eb938dfd17b99edc6da414988674847b47b82927`.

This part answers DIR-D297 items 1–3 under the refinements in DIR-D298, and **supersedes section 3
of `S-10-DISPOSITIONS-D294.md`** (containment): the Journal question is now settled by measurement.

## Method

A probe of its own (Playwright, Chromium `159.0.8154.6`, 430×932, dpr 2, the mature fixture) ran on
`eb938df` and on `4dc39a8`. It uses the preflight's own oracle, `ls-authority` `SNAP`
(`ls-authority/2`), so every reading carries the world hash, the settings hash, the energy bank, the
year, the RNG digest and the play state. It also records the unfinished-step state (`_half`,
`_job`), a count of the planet's own `step()` calls, and every control it presses.

## 1. The settled start (both builds)

`eb938df`: Play shown (`aria-pressed=false`, so paused), `_half` 0, `_job` holds the prepared next
step (no unfinished step), 0 `step()` calls in 1.2 s, year 1,542 in both reads, world
`78f742ca69dc4108` in both, settings `d711c5ce771eb423` in both, RNG `-1992221748` in both, play
state unchanged.

`4dc39a8`: the same world, RNG and year. Its first settings sample read `1a89e0c09f5f75ce` and the
second read `d711c5ce771eb423`; the goals state primes during the first second after a restore and is
stable after that. Every reading below is taken after that settle.

## 2. Observation purity, with the world settled and paused

Control, 5 s, nothing opened, `eb938df`: world, settings, RNG, bank, year and play state all
identical; 0 `step()` calls; `_half` 0. The same on `4dc39a8`.

Each tray was held open for 5 s on a freshly settled, paused world. The only control pressed is
named. No speed, goal or other settings control was pressed in any window, and the settings digest
`d711c5ce771eb423` stayed the same throughout.

| tray | control pressed | world | settings | RNG | bank | year | steps | `_half` | after close |
|---|---|---|---|---|---|---|---|---|---|
| Time | dock button `time` | same | same | same | same | same | 0 | 0 | same |
| Journal | dock button `journal` | same | same | same | same | same | 0 | 0 | same |
| Atlas | dock button `atlas` | same | same | same | same | same | 0 | 0 | same |
| Experiment | dock button `experiment` | same | same | same | same | same | 0 | 0 | same |
| Place | map tap at 215,466 | **CHANGED** `30d8f6dfe61c2649` → `95fc2a59d14783d0` | same | same | same | same | 0 | 0 | changed |

The Journal does **not** write. Opening it for 5 s, with several 900 ms ingest beats inside the
window, changes nothing in the authority. The story overlay, the other read-only panel, was held
open for 5 s on `eb938df` (its card was present) and nothing changed. On `4dc39a8` the same call
produced no card, so that window is a second control: nothing changed there either.

The Place tray is the one outlier, and the change is not the tray. It has no dock button and is
opened by a tap on the map, and that tap changes the saved camera and selection. The world hash
moves; the settings hash, RNG, bank and year do not. A tray that can only be opened by an
intervention cannot be measured as observation.

**Why the harness saw a change.** With Play pressed for 5 s on `eb938df`: 42 `step()` calls, world
hash changed, RNG digest changed, settings hash the same, year still 1,542, `_half` 0 at the read.
That is the exact signature of the containment row's Journal diff (hash and RNG moved, year still):
the world was running.

The containment row's paused proof is inverted. `check-layout-shell.js:2313` requires
`getAttribute('aria-pressed') === 'true'` for `paused.pinned`. In this product `true` means playing:
`index.html:239` ships `<button id="play" aria-pressed="true">Pause</button>`, and `frontdoor.js:117`
reads `const paused = $('play').getAttribute('aria-pressed') !== 'true'`. The row can only report
"paused" while the world is running.

## 3. raise-tile, step by step (both builds)

Every run starts from the same settled, paused world on both builds: world `30d8f6dfe61c2649`,
settings `d711c5ce771eb423`, RNG `2142447683`, year 1,542, bank 300, seed 5151, `_half` 0, 0 steps.
Tool `raise` (pressed true), no cost (bank 300 before and after), settings unchanged. The tile is
read first with a normal tap of the `inspect` tool at the same point; then one normal tap of `raise`
follows.

| build | run | camera `cx, cy` | tile from the tap | cells changed | ΣΔ elevation | Δ digest | world after |
|---|---|---|---|---|---|---|---|
| `4dc39a8` | screen 45 % / 55 % | 53.66, 50.76 | (52, 52) | 2,649 | −7,066.50 | 1962536617 | `708ab59d3d019371` |
| `eb938df` | screen 45 % / 55 % | 49.5, 52 | (48, 54) | 2,673 | −6,190.71 | −1084176158 | `cd09612071e33fd6` |
| `4dc39a8` | map centre | 53.66, 50.76 | (53, 50) | 2,648 | −5,982.26 | −1357170418 | `86a123c228504c8c` |
| `eb938df` | map centre | 49.5, 52 | (49, 52) | 2,668 | −6,157.09 | 1172694424 | `81ea5f6d163e49b8` |
| `4dc39a8` | camera on tile (20, 20), centre tap | 20.5, 20 | (20, 20) | **2,760** | **2,514.74** | **1588838104** | **`061d80f050d3e977`** |
| `eb938df` | camera on tile (20, 20), centre tap | 20.5, 20 | (20, 20) | **2,760** | **2,514.74** | **1588838104** | **`061d80f050d3e977`** |

- **Same tile and same camera: identical.** The last row is byte-identical on both builds: same
  tile, same 2,760 cells, same ΣΔ, same Δ digest, same world hash after, same RNG, bank and year.
  The action, its strength, its cost and its effect are equivalent.
- **Same screen point: a different tile.** After a fixture restore the retained camera differs:
  `cx, cy` = `49.5, 52` on `eb938df` and `53.66, 50.76` on `4dc39a8`. So the same relative point
  resolves to (48, 54) against (52, 52), and the brush lands elsewhere.
- **The first differing field is the camera** (`cx, cy`) after the restore; the first differing
  consequence is the tile. Everything before the tap is equal: world, settings, RNG, bank, tool,
  seed, steps, and one intervention only. This is presentation-caused: the layout fits the map
  differently, so a relative screen point is not the same world location.
- Main's recorded baseline row is reproduced exactly by main's own replay (−7,066.50), and the
  candidate's row is reproduced by the candidate's replay (−6,190.70). Neither is a flaky reading.
  The legacy `raise-tile` row fails for a real reason: the same gesture reaches a different place.

## 4. Deep time, from an independently settled start

Each build gets its own fresh restore, then pause, then deep time off, then deep time on. Both
builds give the same start (`4a4947045be1d5b3`), the same end (`cd0d470497aa44e2`) and no RNG draw,
and both match main's recorded baseline row exactly. `water-up` likewise gives
`3ec05d64566af298` on both, matching the baseline. So two of the three legacy rows are equal on both
builds from an equal start; only `raise-tile` differs, and only because of the camera.

## 5. Allowlist: two contracts, both recorded

They are different questions and neither replaces the other.

**Contract A — cumulative `4dc39a8` → `eb938df`.** Nine product files changed: `frame.css`,
`frame.js`, `frontdoor.js`, `mapui.js`, `story.js`, `view.js`, `vis3d.js`, `vis3d-loader.js`,
`vis3d-surface.js`. Seven are in `DECLARED_PROD`. `story.js` and `view.js` are not, and A-8 line 103
asks for a line-by-line justification: it is attached as `A-8-LINE-BY-LINE-D298.md`.

**Contract B — successor `547edbc` → `eb938df`.** Zero product files. The diff holds only files under
`AI-COLLABORATION/preflight/layout-shell-001/`. The pin changed no product file.

A third, stale view also exists: `S-10.allowlist` diffs against `6e59313`, which lists 11 production
files by adding `input.js` and `loop.js`. Both are byte-identical to main `4dc39a8`, so that view
reports main-line work as a candidate breach.

## 6. Timing instability, observed

A repeat of the full matrix at `eb938df` on the logging-modified harness (`17df8bc3f5a7`; its only
change was that each assert also wrote its full detail to a file) returned 8 pass / 4 fail, with
`S-13.ground.status/tray/play` and `S-13.region.status/clock/tray` failing. Two runs of the
unmodified harness at the same SHA returned 9 pass / 3 fail. Recorded as observed timing
instability, not investigated.

## 7. Harness log

- LS-HARN-07 (from DIR-D294): `S-10.allowlist` `prodBase` resolves `baseSha` again, so `isProdBase`
  is always true (`:2353`, `:2361`).
- LS-HARN-08: `S-10.containment` caches the dock through `inject()` before the welcome is dismissed
  (`:2085`), so the row can report `{dock:false}` and measure nothing.
- LS-HARN-09: the legacy probe runs at capture time (`:428`) and at assert time (`:2319`) in
  different page states.
- LS-HARN-10 (new): `S-10.containment`'s paused proof requires `aria-pressed === 'true'`, which means
  playing (`:2313`, against `index.html:239` and `frontdoor.js:117`). The row proves the opposite of
  what it claims.
- LS-HARN-11 (new): the containment probe presses up to three passive buttons per tray inside a
  purity window; in the Time tray those are speed controls, and `speed` is part of the settings hash
  (`:2283-2289`, `saves.js:394-395`). An intervention sits inside the observation.
- LS-HARN-12 (new): the Place tray cannot be opened without a map tap, and that tap changes the saved
  camera and selection, so the Place window always starts from a different world hash.
- DEP-CACHE-PURITY-001, registered under LS-HARN-12 by AD-D003 (pre-existing research question, not a
  layout-shell blocker): the fill of `_depC[k]` is not the whole question. `depositsAtNow` reads mutable
  environmental inputs, and `depositsAt` is also called by simulation resource processing (`sim.js:3087`,
  `sim.js:4759`, `society.js:942`, `society.js:2161`), so the 25-year / deep-time `_depKey` does not by
  itself prove that the cache is observation-independent. No production change is proposed.

## What this changes for acceptance

`S-10.containment` is not evidence of a product escape: the trays are pure on a settled, paused
world, and the row's own paused proof is inverted. `S-10.legacy` keeps one real difference: the same
screen point reaches a different tile because the retained camera differs after a restore. That is
presentation-caused and it is worth a decision on its own, because it changes what a player's tap
hits even though the action itself is equivalent.
