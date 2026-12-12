# UX01-F1 cold-return probe at 9662134

One run, kept as run (no rerun). Production page (`Q=` empty, start screen closed by its own close()), 430x932 touch viewport, qualified Linux host: Node 24.23.0, Chrome for Testing 158.0.8127.107, Playwright 1.63.0. A cold return is `page.reload()` in the same browser context, so IndexedDB and localStorage persist exactly as after a full Safari close.

Result (run1.log): 3 passed, 1 failed.
- Session 1 autosave written: Ixlo, year 2.
- After the return the world reads year 1 and is running (Play pressed true) with no player input.
- The autosave was still the session-1 record immediately after return.
- After 130 s with no input the only autosave holds the fresh world, year 10; no other slot holds the session-1 world. **Overwrite with no player choice demonstrated.**
- The one FAIL is a probe defect, not a game result: it compared `__planet.seed`/`name`, which are not fields (both read null). The year reset 2 → 1 shows the fresh world instead.
- Exposure on return: the Game panel status line reads "Found no saves and an autosave. Newest: Ixlo from just now. Tap Load to carry on."; the advice line shows ordinary play advice.

Mechanism (source at the pin): `game.js:61` starts with `playing = true`; `powers.js:23` autosaves every 120 s while playing and `powers.js:24` on every hidden tab; `saves.js` keeps one `auto` record; `goals.js:74` also autosaves after a goal.
