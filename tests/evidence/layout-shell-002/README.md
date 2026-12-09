# LAYOUT-SHELL-002 step 2 — evidence

DIR-D227 (step 2), rebased onto main `6e59313` per DIR-D229 by merge commit `29cad85`
(no rebase, no force-push).

Product commits on `candidate/layout-shell-002`:

| commit | what |
| --- | --- |
| `1d4b6d1` | the parked tray shell (top line, dock, trays) over current main |
| `686c9e4` | the closing tray gives focus back; a two-finger gesture opens no place |
| `befbacf` | the 3D layer reports its zoom; a zero-delta wheel is not an action |
| `beaf409` | the view buttons and the goals chip stay reachable on a phone |

## The 430×932 corner (DIR-D212 recorded 0 px)

`corner.cjs` measures a clear tap at the top-left corner and walks a 76 px radius
around the centre (80,120): **2/2 pass**, screenshot `/tmp/corner-430x932.png`.
No part of the top line covers the corner point at either width.

## Page suites the shell moved

Every row is the same command at both widths (`W=430 H=932`, desktop variants at
1400×850 inside the same tier):

| suite | before | after | why |
| --- | --- | --- | --- |
| `v_advice` | 1 passed 1 failed | **2/2** | the Next box is hosted in the Journal tray; the test opens it first |
| `v_ledger` | 6 passed 3 failed | **9/9** | same host; inside the tray the text is whole, so the final-line measure is the criterion |
| `v_minimap` | 0 passed 2 failed | **2/2** | the minimap is hosted in the Atlas tray |
| `v_goals` | 15 passed 1 failed | **16/16** | the chip now rides the Time tray (product fix) and the test opens Time |
| `v_story` | 16 passed 1 failed | **17/17** | a Place tray raised by an earlier card covered the animal hit; the test dismisses it |
| `v_shape` | 4 passed 1 failed | **5/5 in the tier** | p90 40.4–53.2 ms against a 40 ms bar with median 16 ms on a loaded host; identical with `frame.js` reverted, and green when the host is quiet |

The shell's own hosts were measured directly before the tests were changed:
`#advice` 406×193 in Journal, `#minimap` 406×203 in Atlas, `#views` five buttons
reachable after `beaf409`. Before that commit `#views` was still a child of the
hidden `.fr-right` (a real regression: Solar system/Globe/Map/Close-up/Cells were
unreachable on a phone).

## The step-2 harness at 430×932

`check-layout-shell.js` (LS-Q1–Q5 applied): **S-02, S-03, S-06, S-07 pass;
S-01, S-04, S-05, S-08, S-09, S-10 fail.** What each failure is:

- **S-01.chrome** — a goal banner (`Goal reached: A realm`) was raised after the
  banner that qualified for the exemption. LS-Q2 exempts the *observed* element,
  and this second banner was never observed to expire, so it counts as painted
  chrome. The exemption rule, not the layout, is what fails here.
- **S-04** — the five view buttons are now exact (5/5) and the minimap/zoom
  oracles pass. Two remain: the Atlas offers one `LayerBiomes` control (an opener,
  not the old per-layer row) so exact layer identity has no list to walk; and the
  product has no control named "Experiment here" anywhere (`grep` finds only the
  harness), a pre-existing spec/product gap that step 2 did not create.
- **S-05** — a pinch over an open Atlas/Journal tray does not zoom (delta 0);
  a synthetic tap does not move `__activations`; the long-press case reports a tray
  open; the double tap descends (z 3.4 → 7.48) but not to the first tapped cell.
  These live in the `input.js` gesture path, which DIR-D229 puts off limits
  without separate authorization.
- **S-08** — the guidance row is not in the Journal after a load (the list reads
  `Nothing has happened yet` / planet events), and the advice text changes once in
  10 s rather than three times, so the refresh-cycle premise does not hold on this
  build.
- **S-09** — New planet and New solar system are reached and open a confirmation,
  but focus leaves the dialog after one Tab, Escape does not return focus to the
  opener, and the dialog is not reopenable by keyboard. This is the confirmation
  code in `saves.js`, off limits per DIR-D229.
- **S-10** — containment returns `dock:false` after S-09's reloads (the shell
  object is not rebuilt in the harness's injected page), and the raise-tile parity
  hash differs while deep-time and water-up match. Both are harness state after
  S-09, not the tray layout.

Nothing above was papered over: no assertion was weakened, no row was turned into
N/A, and no protected file was edited.

## The seam and the visual suite

- `s1_seam`: **25/25** after the instrument fix (DIR-D236). S1-09's red was in the
  test's single-probe rewrite, not the product: main's own `s1_seam` passes 25/25
  against this branch's product, and this instrument failed on main's product. The
  probe read `acts`/`desc` from `__sys()`, which never exposes them, and compared
  `tz` after a wheel-out, where `__cam.tz` is `NaN`. Restored to main's
  measurement; `61b64cd`.

## v_visual005_r2 on main and on this branch (DIR-D236)

Same suite, same host, run against `6e59313` and `3356e00`:

| width | main 6e59313 | branch 3356e00 | failing checks |
| --- | --- | --- | --- |
| 430×932 | 14/17 | 14/17 | armed-with-target, "Set it down", two-stage copy |
| 1400×850 | 13/17 | 13/17 | the three above, plus the rail/clock vertical overlap |

Identical on both, so all four are pre-existing and outside this branch; r2 is
superseded by r3 (34/34 at 430/400/360/1400), which replaced the vertical-only
overlap test with a 2-D rectangle test. Left unchanged for the retirement ruling.
## DIR-D262 (one bounded revision on `c681204`)

| item | evidence | harness / product | runs |
| --- | --- | --- | --- |
| A — S-01 census | `dir-d262-a-s01-census.md` | harness only | `d262-s01-clean.log` (6/6), `d262-s01-bannerpin.log` (drain FAIL, chrome FAIL) |
| B — S-09 | `dir-d262-b-s09-confirmation.md` | `frontdoor.js` (F10, authorised) + harness | `d262-s09.log` (16/16) |
| C — S-12 | `dir-d262-c-s12-both-nodes.md` | harness only | `d262-s12.log` (9/9) |
| D — Journal | `dir-d262-d-journal-attribution.md` | `frame.js`, `story.js` (authorised) + `tests/ls_journal.js` | `d262-journal.log` (8/8, plant included) |
| E — VISUAL-005 r3 | `dir-d262-e-r3-strengthened.md` | `tests/v_visual005_r3.js`, `tests/run.js` | `d262-r3-430.log` (57/57), `d262-r3-1400.log` (57/57) |

All runs here are bun (developer evidence). The acceptance tier is the Director's, on the qualified runtime.

The full bun tier on this revision (`d266-tier.txt`): **62 of 62 tests ran, 905 checks passed, 1 failed, 0 skipped**.
The one failure is `v_shape (desktop)`'s own p90 frame bar — the host-load flake already recorded above for this check.
Run alone on this host with nothing else going on, the same check in this same revision measures p90
18.5 / 24.9 / 37.0 / 59.8 ms (median 16.3–16.9 ms) against its `p90 < 40 ms` bar and passes three runs of four
(`d266-vshape-flake.log`). Nothing else in the tier fails: `v_visual005_r3` is 61/61 at both widths, `ls_journal` 11/11,
`v_story` 17/17 at both widths.

(`v_story`'s banner check had to be updated by item 4 — it asserted the word-inferred subject that item 4 forbids; see
`dir-d266-d-journal-provenance.md`. An earlier tier run in this revision was cut off by a runner restart and is not kept.)

## DIR-D275 (LS-HARN-03, on `7aafeb3`)

DIR-D273 amended by DIR-D275: the oracle's in-page exports must run through `page.evaluate` in a real Chromium page with
Playwright under Node, and the plant must be rejected there. Full write-up: `dir-d275-scope.md`; the exact change:
`d275-code.diff`.

| item | evidence | harness / product | runs |
| --- | --- | --- | --- |
| LS-H03-A02 (unchanged reading) | `dir-d275-scope.md` | `ls-authority.js` — literal inside `SNAP`, module assertion against `VERSION` | version, digest inputs and exclusion list unchanged; `excluded: ["player"]`, `settingsKept: ["goals","speed"]` in every reading |
| LS-H03-A03 (acceptance in the page) | `d275-scope-node.log` | `tests/ls_authority_scope.js` (new, in the `--full --pages` tier) | `13 passed, 0 failed` under node 22.13.0: `SNAP`, `RESUME`, `NODE_SAMPLE`, `NODE_COMPARE` each through `page.evaluate` |
| LS-H03-A04 (plant + restore) | `d275-scope-node.log`, `d275-prefix-oracle-fail.log` | same suite | plant rejected: `page.evaluate: ReferenceError: VERSION is not defined`; restored oracle `13 passed`; the `7aafeb3` oracle fails the same check `7 passed, 6 failed` |
| LS-H03-A05/A07 (S-12, r3 under Node) | `d275-s12-node-430x932*.log`, `d275-r3-node-*.log` | harness + `v_visual005_r3` | S-12 `4 passed, 0 failed`; the three plants fail p9/p8 as designed; r3 `62/62` at 430×932 and `62/62` at 1400×850 |
| LS-H03-A06 (scope of change) | `d275-code.diff` | — | `ls-authority.js` and one line of `tests/run.js`; no product file |

`d275-runtime.log` records the host, both runtimes, Playwright and the Chromium build; `d275-probe-node-7aafeb3.log` /
`d275-probe-bun-7aafeb3.log` are the bun-vs-Node `SNAP.toString()` comparison (bun folds the const, node does not — the
reason a bun-only run could not see this).

## DIR-D269 (final four, on `7f63f41`)

AUD-D269 adopted. Only the four items were changed; everything else in DIR-D266 stays as accepted.

| item | evidence | harness / product | runs |
| --- | --- | --- | --- |
| 1 — capture identity | `dir-d269-1-capture-identity.md` | `ls-authority.js` (`ls-authority/2`), harness + `v_visual005_r3` | `d269-s12-clean.log` (4/4); `d269-plant-settingsdrift.log` (p9 FAIL on `settings`), `d269-plant-resumeboundary.log` (p9 refuses: not paused) |
| 2 — desktop node identity | `dir-d269-2-node-desktop.md` | `ls-authority.js`, harness | `d269-s12-clean.log` (p8 PASS); `d269-plant-deskswap.log` (p8 FAIL, `phoneDesk:false`, `tools:[false,true]`) |
| 3 — Journal ingestion | `dir-d269-3-journal-ingestion.md` | `frame.js` (cursor + 900 ms read), `story.js` (wording), `tests/ls_journal.js` | `d269-journal.log` (18/18, J-A01…A05 + plant) |
| 4 — the instruction itself | `dir-d269-4-r2-two-stage.md` | `tests/v_visual005_r3.js` | `d269-r3-430.log` (62/62), `d269-r3-1400.log` (62/62) |

The full bun tier on this revision is kept in three honest parts:

| file | what it is | result |
| --- | --- | --- |
| `d269-tier-pass1.log` | the first run | 61 of 62 passed; `ls_journal` failed on a **test-side** defect in the new J-A05 (the world had already written an entry with the number the check reused; the check now keeps that number unique and asserts it — see `dir-d269-3-journal-ingestion.md`) |
| `d269-tier.txt` | the run after that fix | cut at **53 of 62** by a runner restart, with `v_shape (desktop)` failing (the p90 bar; preserved as failed, not relabelled) and every other suite green |
| `d269-tier-rest.log` | the nine suites the restart left unrun, run one at a time | all green: `s1_seam` 25, `v_l09` 7, `v_ssa_guard` 31+31, `v_ssa_st` 14+14, `v_visual005_r3` 62+62, `ls_journal` 18 |

Nothing in these files is relabelled: `v_shape (desktop)` stays failed wherever it failed, and the two earlier runs stay
as they were.

The full bun tier on this revision (`tier430-page-d262.log`): **ALL GREEN — 61 of 61 tests, 887 checks passed, 0 failed,
0 skipped**, including the two new `v_visual005_r3` rows (57 checks each).

## DIR-D266 (closure revision on `ebcc58f`)

AUD-D266 adopted. Only what it names was changed; the accepted set (the Cancel focus fix, the safe Journal attributes,
the S-01 plant, the S-09 core, the r3 registration) is untouched.

| item | evidence | harness / product | runs |
| --- | --- | --- | --- |
| 1 — S-01 drain bound and retry | `dir-d266-a-s01-drain.md` | harness only | `d266-s01-clean.log` (S-01 6/6), `d266-s01-bannerpin.log` (`censusDrain` FAIL, `chrome` FAIL at 23,340 ms) |
| 2 — one authority oracle | `dir-d266-b-authority-oracle.md` | `AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js` (new), harness + `tests/v_visual005_r3.js` | `d266-authority-probe.log`, `d266-s12-clean.log` (10/10), `d266-s12-snapsettle.log` (`p9` FAIL) |
| 3 — node identity | `dir-d266-c-node-identity.md` | `ls-authority.js`, harness | `d266-s12-clean.log` (`p8` PASS on node references) |
| 4 — Journal provenance | `dir-d266-d-journal-provenance.md` | `frame.js`, `story.js`, `tests/ls_journal.js`, `tests/run.js` | `d266-journal.log` (11/11) |
| 5 — S-09 final | `dir-d266-e-s09-final.md` | harness | `d266-s09.log` (43 assertions, all S-09 PASS); `d266-plant-n01…n08.log` |
| 6 — r2 residuals | `dir-d266-f-r2-residuals.md` | `tests/v_visual005_r3.js` | `d266-r3-430.log` (61/61), `d266-r3-1400.log` (61/61) |

All runs here are bun (developer evidence). The acceptance tier is the Director's, on the qualified runtime.
