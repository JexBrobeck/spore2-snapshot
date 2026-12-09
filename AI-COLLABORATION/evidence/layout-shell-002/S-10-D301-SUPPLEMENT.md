# S-10 — DIR-D301 containment supplement

Candidate: `eb938df` (frozen). This document is evidence only. No product file and no harness file was changed.

Date: 2026-12-09. Branch: `freebuff/ls2-s10-dispositions`.

## 1. Method

The method is the same as the D298 additions.

- **Build.** The branch worktree is at `84327af`. Its product files are byte-identical to `eb938df` (the successor allowlist shows 0 product files from `547edbc` to `eb938df`; `84327af` adds evidence text only).
- **Device.** Chromium at 430 × 932, touch on, device pixel ratio 2.
- **World.** The fixture `tests/fixtures/realms.s2w.txt`, restored with `restoreGame`.
- **Settled paused start.** Play is shown (`aria-pressed="false"`), `_half` is 0, and the step counter does not move over 1.2 s. After the restore the probe waits 1.6 s before the first read (reason in section 2).
- **Reads.** `ls-authority.js` `SNAP({leave:true})`. It returns the world digest (`Saves.hash` of `Saves.snapshot()`), the settings digest (hash of `{goals, speed, player}`), the RNG digest, bank, year and the Play state. It does not touch the game.
- **Counters.** The step counter wraps `planet.step`. `_half` is the planet's half-step flag.
- **Window.** Read, hold 5 s, read again, close the tray, read a third time.
- **Fixture coverage.** Items 1 to 3 use the same settled start for every run.

The product save picture (`powers.js:12`) writes `when: Date.now()` on each snapshot. `Saves.hash` skips `when` at the top level (`saves.js:316`), so a moved `when` does not move the world digest. Every run below shows `when` as the only top-level difference, and the world digest did not move.

## 2. Start condition: the goals priming window

One run (the Journal item, first attempt) read the settings digest 0.45 s after the restore, and the settings digest moved from `1a89e0c09f5f75ce` to `d711c5ce771eb423` inside the 5 s window. The world digest, RNG, bank and year did not move.

The same pair of values occurs with no tray open, on `main`, at the settled start: the first value is the goals state before it is filled, the second is the same state after it is filled. The move is not caused by a tray or by a control.

Two consequences, both recorded here:

- **D301-F1.** A "settled" start needs a wait of at least 1 s after `restoreGame` before the first read. A shorter wait gives a settings digest that is not yet final. The D298 method used such a wait; this probe now waits 1.6 s and the same Journal window then shows no settings move.
- The step counter, `_half`, bank, year, RNG and world digests were unaffected in every run.

## 3. Item 1 — World tray

**No World dock button exists.** The dock has four buttons: `time`, `journal`, `atlas`, `experiment` (`data-dock`). The World tray is opened by the product's own tray switch: `__lsShell.setTray('world')`. The tray reports `open: "world"` after the call, and `sheet` reads `game` (the Game tab is the default).

| Read | world | settings | RNG | bank | year | steps | `_half` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before | `dd30a4757fd1cc22` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |
| after 5 s open | `dd30a4757fd1cc22` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |
| after close | `dd30a4757fd1cc22` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |

Play stayed shown (`false`) in all three reads.

**Result: no authoritative change.** The window is pure.

## 4. Item 2 — Place after a selection

The tray is opened by one tap on the map at 215, 466 (50 % / 50 % of the canvas). The tap also sets the inspected cell, so the run has four reads.

| Read | world | settings | RNG | bank | year | steps | `_half` | camera | probe |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A before the tap | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 | 49.5, 52, z 1.8 | null |
| B after the tap, Place open | `87ec0f5ade376437` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 | 49.5, 52, z 1.8 | 49, 52 |
| C after 5 s with Place open | `87ec0f5ade376437` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 | 49.5, 52, z 1.8 | 49, 52 |
| D after close | `87ec0f5ade376437` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 | 49.5, 52, z 1.8 | 49, 52 |

What the selecting tap changed (A → B): the world digest moved. The settings digest, RNG, bank, year, step counter, `_half` and the Play state did not move. The camera, the body selection (`sel`), the organisation (`orgId`), the town (`townId`) and the view did not change. The inspected cell (`probe`) went from null to {i 49, j 52}. That field is view state; it is not in the save picture.

What the open tray changed (B → C): nothing. What the close changed (C → D): nothing.

### The tap moved the world digest in 2 of 5 taps

Five taps were made in total. The first two runs moved the world digest. Three later taps, each from a start with the 1.6 s wait, did not.

| Tap | point | world | settings | steps | camera | sel / org / town / view | probe |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 215, 466 | CHANGED `da21bb98ff6b16a4` → `87ec0f5ade376437` | same | 0 | same | same | null → 49, 52 |
| 2 | 215, 130 | CHANGED | same | 0 | same | same | null → set |
| 3 | 50 % / 50 % | same | same | 0 | same | same | null → 65, 20 |
| 4 | 50 % / 14 % | same | same | 0 | same | same | null → 60, 5 |
| 5 | 45 % / 60 % | same | same | 0 | same | same | null → 59, 24 |

In tap 2 the moved record was localised. The top-level change was inside `system`. All six bodies were compared key by key: only the watched body changed, and only in its `planet` and `roamer` records. Every other body was identical. No planet field changed inside that record, and no step ran.

**D301-F2 (finding, reported as observed).** A selecting tap can move the world digest. When it does, the change is in the watched body's saved `planet` and `roamer` records, with no step and no visible planet field difference. In three clean runs the same tap did not move the digest. The open Place tray did not move the digest in any run.

The world digest did not move while Place was open in any of the runs. Section 7 states what this means for S-10.

## 5. Item 3 — Passive browsing

Every control pressed is listed. No speed button, goal control, settings control or intervention control was pressed.

### 5.1 Journal

Controls pressed: `#ls-journal-list .ls-why` (a Why? button, `data-j="e15"` / `"b12"`), then `.st-card .st-close` (the card's own Close). The story overlay closed (`hidden` is true) and the Journal tray stayed open (`open: "journal"`). A scroll of `#ls-journal-list` was attempted: the list has no overflow (scrollHeight 1340 = clientHeight 1340), so it did not move.

| Read | world | settings | RNG | bank | year | steps | `_half` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before | `542516712b764bef` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |
| after 5 s | `542516712b764bef` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |
| after close | `542516712b764bef` | `d711c5ce771eb423` | `-1992221748` | 300 | 1542 | 0 | 0 |

A second run with the same controls gave world `fff6892826ed9297` and the same result: all values unchanged, tray still `journal`.

### 5.2 Atlas

Controls pressed: `.fr-laybtn` (the layer box, `aria-expanded` false → entered), then one layer control `button[data-l="biome"]` ("Biomes", `aria-pressed="true"` → toggled). `data-l` controls choose the shading layer only.

| Read | world | settings | RNG | bank | year | steps | `_half` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after 5 s | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after close | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |

### 5.3 Time

Controls pressed: none. The tray has no passive control. Its buttons are Play, Fast forward, the speed cycle (`×1`) and three speed buttons (`×1`, `×4`, `×16`), all of which the Director excluded. Its body has no overflow (scrollHeight 54 = clientHeight 54), so it does not scroll. The window is the open tray alone.

| Read | world | settings | RNG | bank | year | steps | `_half` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after 5 s | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after close | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |

### 5.4 World

Controls pressed: the `data-tab="peoples"` tab ("Peoples"), then the `data-tab="planet"` tab ("Planet"). The sheet moved from `game` to `planet`.

| Read | world | settings | RNG | bank | year | steps | `_half` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| before | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after 5 s | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |
| after close | `da21bb98ff6b16a4` | `d711c5ce771eb423` | `2142447683` | 300 | 1542 | 0 | 0 |

Play stayed shown (`false`) in every read of section 5.

**Result: no authoritative change in any passive window.**

## 6. Coverage limits of this supplement

- The Journal list and the Time tray do not overflow at 430 × 932, so no scroll can be made in them. A scroll was attempted in both and did not move. A scroll of a long list is therefore not covered by a real scroll; it is covered by the fact that neither container has a scrollable area at this size.
- The World tray has no dock button. It was opened by the product tray switch, not by a button press.
- Place has no passive entry point. It opens only from a map tap, which sets the inspected cell and, in 2 of 5 taps, moved the world digest (D301-F2).

## 7. Conclusion against S-10

- A tray that is open and held for 5 s, then closed, does not change the world digest, the settings digest, the RNG, the bank, the year, the step counter or `_half`. This held for World, Journal, Atlas, Time and Place (the last after its selecting tap), and for the Why? card inside Journal.
- The only authoritative-looking movement seen in these windows is at the selecting tap that opens Place, not while it is open (D301-F2).
- The harness S-10 row demands a purity that Place cannot have, because Place opens only by a tap that changes saved state in some runs. LS-HARN-12 stays open with this evidence added, and the S-10 finding stays a harness defect. No product change is proposed or made.

## 8. Reproduce

```
N=/c/Users/Brendan/AppData/Local/Temp/noderun/node-v22.13.0-win-x64/node.exe
NODE_PATH=C:/Users/Brendan/AppData/Local/Temp/d273/nm \
  "$N" probe.js <worktree-root> cand <worktree-root>/AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js
```

The probe is a throw-away file. It is not committed. It serves this document only.
