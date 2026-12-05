# C-A3 desktop inventory — what S-11 must retain individually (LS-H10)

**Source:** `AI-COLLABORATION/director/CLAUDE-001/c-a3-visual/run_visual.py`, on
`origin/director/claude-001-induction` (blob `390980b5`). Accounting from
`AI-COLLABORATION/director/CLAUDE-001/C-A3-VISUAL-FORMAL-e2e2405.md` (blob `720e574e`), "Correction
(2026-12-03 12:30 CST, after G-A2e)": *the automated run is 28 PASS, 2 MANUAL, 0 FAIL*.
**Data:** `c-a3-inventory.json`. **Status:** research only; no harness file was edited.

There is no prose, numbered C-A3 list anywhere in the repository. The executable checklist is the
authority: DIR-D69 records it as "published as a runnable script (`c-a3-visual/run_visual.py`)", and
DIR-D91/D92 record its formal pass. I inventoried the script's own `rec(...)` calls rather than
inventing assertion ids.

## How the 30 checks break down

| block | viewport | records on a green run |
| --- | --- | --- |
| `run(1400, 850, False, "d1400")` | desktop | 12 |
| `run(400, 850, True, "p400")` | phone | 12 |
| `run_fixture_checks()` | 1440×900, `wartorn.s2w.txt` | 6 |

12 + 12 + 6 = **30**, of which **28 automated + 2 manual**, matching the formal record. `Start
watching` is recorded only when it *fails*, so a green desktop session emits 12 records but 13 rows —
that conditional row is listed here as `C-A3.1-04` so S-11 can assert it positively.

**S-11's subject is the 18 desktop records** (the 12 at 1400×850 plus the 6 at 1440×900). The 12 at
400×850 repeat the same requirements at a phone width and are not S-11's.

## The inventory

| id | requirement | carried today | proposed S-11 id |
| --- | --- | --- | --- |
| C-A3.1-01 | welcome title "Welcome to your planet" | no | `S-11.welcomeTitle` |
| C-A3.1-02 | welcome step 4 (DIR-D25) | no | `S-11.welcomeStep4` |
| C-A3.1-03 | welcome/Next agree on "1 million" | no | `S-11.welcomeNext` |
| C-A3.3-01 | view button **Solar system** visible and unclipped (R3) | no | `S-11.viewSolar` |
| C-A3.3-02 | view button **Globe** visible and unclipped (R3) | no | `S-11.viewGlobe` |
| C-A3.3-03 | view button **Map** visible and unclipped (R3) | no | `S-11.viewMap` |
| C-A3.3-04 | view button **Close-up** visible and unclipped (R3) | no | `S-11.viewCloseup` |
| C-A3.3-05 | view button **Cells** visible and unclipped (R3) | no | `S-11.viewCells` |
| C-A3.1-04 | "Start watching" clickable (recorded only on failure) | no | `S-11.startWatching` |
| C-A3.19-01 | item 19: °F under en-US | **manual** | — |
| C-A3.14-01 | item 14: 3D on the map prompts Switch/Stay | no | `S-11.prompt3d` |
| C-A3.6-01 | item 6: Recent events handle shows a count | **excepted** | `S-11.recentException` |
| C-A3.ALL-01 | no page exceptions (visual session) | **yes, via the runner gate** | — |
| C-A3.9-01 | R8: no "Built a storage pits" | no | `S-11.copyStoragePits` |
| C-A3.9-02 | COPY-DECK §8: no people prefix on town lines | no | `S-11.copyTownPrefix` |
| C-A3.1-05 | 1a-2: "Built a harbour" preserved | **manual** | — |
| C-A3.8-01 | FD-R1-01: Technology lists skills | no | `S-11.techSkills` |
| C-A3.8-02 | COPY-DECK §7: "Within reach at 100%" retired | no | `S-11.techWithinReach` |
| C-A3.ALL-02 | no page exceptions (fixture session) | **yes, via the runner gate** | — |

Counts: **19 desktop rows**, of which 2 manual, 2 carried by the runner's page-error gate, 1 excepted
and **14 that need a real S-11 assertion**; plus 2 that the harness must keep out of automated credit.

## The gap LS-H10 names

**S-11 carries 1 of 19** (the Recent-events exception). The 16 rows listed in
`notCarriedByCurrentS11` have no assertion behind them at all.

Worse, and the specific thing to fix: **none of the 6 keys S-11 compares today is an assertion in
`run_visual.py`.** `clockRowH`, `deep`, `speeds`, `rate` and `recentPresent` do not occur in the
script at all, and `play` occurs only inside the word "Playwright". They are a bespoke snapshot of
the desktop clock row, not C-A3 assertions. So the present S-11 is not a
partial C-A3 comparison; it is a different comparison that happens to sit at 1400 px. The corrected
S-11 must carry the C-A3 rows **and** keep the clock-row snapshot as its own named group, otherwise
the PHONE-FIT desktop regression it does test would be lost.

## Preserved exactly

- **Recent events.** The adopted exception is "present and on screen, position not compared"
  (DIR-D92, DIR-D117). It is carried as `C-A3.6-01` / `status: excepted`; presence and on-screen stay
  asserted, position stays uncompared, and the count text is **not** asserted. The 400 px FAIL of the
  count is the deliberate PF-A3 design and is not imported into the desktop row.
- **Both manual items.** °F by locale and the harbour line stay manual and are not turned into
  automated credit. DIR-D91 resolved both PASS by hand.

## What I could not establish

- No numbered, prose C-A3 specification exists; the count "30" is the script's record count, and the
  Director's own correction note shows the informal "30/30" phrase meant 28 automated + 2 manual.
- `run_visual.py` targets `e2e2405` and drives the *pre-shell* UI (start screen, `#btn3d`, Peoples
  panel by pixel coordinate at `mouse.click(1319, 35)`). The shell moves that chrome, so the
  successor assertions must be written against the shell's semantic locators, not these coordinates;
  the requirement text is what carries over, not the mechanism.
- The fixture-session rows need `tests/fixtures/wartorn.s2w.txt` plus a paste-import path; I did not
  verify that the shell candidate still renders a Peoples feed in a location S-11 can read.
