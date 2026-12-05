Cloning it now.

Long-path failures on Windows — re-cloning with `core.longpaths`.

HEAD is `051d63b` — the right tree. Now locating the three items.

The DIR- ids live in the director correspondence, not the audit ledger. Looking there.

Found the harness and Bun. Reading the documented deployed-origin command before running it.

Bun is the only runtime here, so I'm building the Playwright rig in temp and, in parallel, verifying Pages really is serving `051d63b`.

Pages is confirmed serving `051d63b` byte-for-byte (modulo CRLF), and Playwright runs under Bun. Starting the two-engine DIR-D161 run in the background while I measure the rail.

Rail is open at 430. Now sweeping widths to find exactly where it moves and clips.

The overhang is the R11 tool-name label (`::after`, `left:44px`, "Inspect"). Checking the same geometry at the other gate width.

Chromium at 400 is green (60/60, 0 page errors). Writing the DIR-D162 cause report while WebKit finishes.




Both runs are done. Writing the DIR-D161 record and committing all three files.




The two DIR items are committed. Before writing up the third, I want to test the listener-ordering claim on the live page rather than assert it from reading.

Committed `90f4afc` on a fresh clone of `JexBrobeck/spore2-snapshot` (HEAD was `051d63b`). It is a local commit — not pushed, since you didn't ask for that.

**Before running anything I verified the origin.** Pages is serving `051d63b`: `index.html`, `frame.css`, `frame.js`, `frontdoor.js`, `ui.js`, `saves.js` fetched from `jexbrobeck.github.io/spore2-snapshot` are byte-identical to the files at `HEAD` once CRLF is normalised (the clone is CRLF, the deployment is LF — raw lengths differ by exactly the line count). So the logs name a commit I actually tested, not "whatever Pages serves".

**DIR-D161 — done, committed.** `ORIGIN=… FONTS=real`, DPR 2, real fonts (26 faces), no page errors.

| engine | viewport | result | exit |
| --- | --- | --- | --- |
| Chromium | 400×850 | **60 passed, 0 failed, 0 inconclusive** | 0 |
| WebKit | 430×932 | 54 passed, **1 failed**, 5 inconclusive | 1 |

The WebKit failure is OW-03, and it is a precondition miss, not a band shift: `hasStory:false`, and its `noLine` and `withLine` lists are identical to the pixel. No prior log in that directory contains `hasStory:false`, and OW-03 passes at 430 in `-940e76f`, `-c831101`, `-fae0239`. The five inconclusives are the synthetic-gesture set the preflight already documents as INCONCLUSIVE-by-design on WebKit. I've recorded it that way rather than as a pass — `checks-deployed-051d63b-400x850.log`, `-430x932.log`, and `DIR-D161-deployed-origin-051d63b.md` are the commit.

**DIR-D162 — recorded, no fix.** `DIR-D162-tool-rail-drift.md`. The green rail is `.fr-tools` (`.fr-tool` background `#2f7a4c`, 15 tools). Two independent causes, both measured live at 430 and 400:

- **Sideways:** the rail is 44 px wide but 102 px scrollable. `overflow-y:auto` (`frame.css:58`) makes `overflow-x` compute to `auto`, and the R11 tool-name label is positioned outside the box — `left: 44px`, ~38.6 px wide (`frontdoor.css:25–30`). Hiding that one tool drops `scrollWidth` from 102 to 42, which isolates it. `rail.scrollLeft = 60` moves the first tool from x 13 to x −47. I could **not** reproduce a shift without a scroll (focus and `scrollIntoView` moved it 0 px, OW-02 drift 0), so the 60 px range is the whole of the distance available.
- **Clip:** `max-height: calc(100% - 440px)` against 724 px of tools. 430×932 → 492 px box, 5 of 15 out, last tool at y 935 (3 px past the viewport). 400×850 → 410 px box, last tool at y 979 (129 px past).
- Also recorded: OW-04 reserves **52 px** for a rail that measures **44 px**, so the opened Next card sits 8 px clear.

**cancelacts — not done, and I won't fake it.** There is no `cancelacts` identifier, no "cancel acts", and no DIR-D171 text anywhere in `051d63b` (the ledger runs AUD-*, and DIR-D151 is the last director item in the tree). What I did do is test the ordering your instruction describes, on the live page, against the kill tool's `[data-danger]`:

- `frontdoor.js:186–197` is a **document-capture** click handler that calls `ev.stopImmediatePropagation()` before asking.
- A listener planted on `document` in capture **after** it fires **0 of 2** times; the same listener on `window` capture fires **2 of 2**. The confirm opens and Cancel closes in all four. The target's own listener never runs either.

So the mechanism is real and I have it pinned: a planted listener on `document` is swallowed by the confirm, and it has to be registered earlier in the capture path (window, or before `frontdoor.js` registers) to observe the click. But "register the plant's listener" is a change to a harness check I cannot locate, and "EARNED against a clean twin" means showing it fails on the unfixed baseline — I need the file. Which check is it: something under `tests/` (`v_save_safety.js` already clicks `svcancel`), or a preflight runner in `AI-COLLABORATION/preflight/`? Point me at it, or paste DIR-D171, and I'll do it and run the twin.

Two housekeeping notes: the machine has no Node 24 despite `.nvmrc`, so both runs used Freebuff's Bun with `playwright@1.65.2`; the clone has an untracked 19 MB `node_modules/` from that, which is safe to delete. The clone sits at `spore2-snapshot/` inside the workspace, and the preview browser is still open on the deployed origin at 400×850.