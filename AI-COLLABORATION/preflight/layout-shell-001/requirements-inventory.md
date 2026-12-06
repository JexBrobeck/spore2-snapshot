# Requirements inventory (independent) — LAYOUT-SHELL-001 r3

Derived from the frozen spec, the live `PF-*`/`OW-*` assertions in `phone-fit-001/check-phone-fit.js` and the 19
C-A3 desktop records. `sf-mapping.json` was not consulted, so `S-10.mapping` can use this file as an independent check.

## How it was read

```sh
H=$(git ls-tree -r origin/director/claude-001-induction | grep SPEC-PHONE-LAYOUT-003.md | awk '{print $3}')
git cat-file blob $H    # SPEC-PHONE-LAYOUT-003.md, candidate A + Amendment A + freeze notes
```

## Counts

| kind | rows |
| --- | --- |
| desktop-required | 7 |
| desktop-unchanged | 12 |
| functional | 53 |
| geometry | 24 |
| native | 3 |
| **total** | **99** |

Sources: 60 live PF/OW assertions, 20 spec clauses (S-01…S-11, A-1…A-8, native), 19 C-A3 records.

## Rows with no plausible S-successor yet

These are the gaps the harness must close before the mapping can be called complete.

- **PF-A11c** (functional) — must observe: a tap in the old dead zone must be answered by the world (a selection or a camera move), not swallowed
- **PF-A12a** (functional) — must observe: a 700 ms hold on a panel must select no text (window.getSelection() empty and no callout)
- **PF-A12b** (functional) — must observe: a 700 ms hold on the map must select no text
- **PF-A12c** (functional) — must observe: computed user-select:none on chrome and selectable fields: the computed style is the observation
- **PF-A12d** (functional) — must observe: a 700 ms hold on the probe card must select no text
- **PF-A15g** (functional) — must observe: the world advances while the finger is down and the deferred updates land after release
- **PF-A15h** (functional) — must observe: a touch inside the dismissal window keeps the banner and defers its removal
- **PF-A3e** (functional) — must observe: the chosen speed and fold state survive a real reload; the value read back equals the value set
- **PF-A4a** (geometry) — must observe: the toolbar frame does not move through drags in four directions and scrolls inside its clip

## Marked native

- **C-A3.1-05** — "Built a harbour" (or lower-case "built a harbour") survives in the wartorn feed if the fixture produces one
- **C-A3.19-01** — body text contains "°F" in an en-US session; the en-GB counterpart (°C) is a separate manual observation
- **native-iPhone** — real-device touch delivery for the gesture set and the Safari toolbar; not reproducible in Playwright WebKit

## Note on the desktop rows

`kind` separates **desktop-required** (a positive claim: the thing is shown, reachable or works — it must be
*truer than on main*, so a `false = false` comparison can never pass it) from **desktop-unchanged** (a geometry record
that must merely not move). The baseline records `welcomeStep4:false` and `viewCells:false`, so those two rows are
desktop-required and currently fail on main; they must be disclosed as known failures, not equalised into a pass.
