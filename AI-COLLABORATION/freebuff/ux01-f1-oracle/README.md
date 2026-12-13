# CLAUDE-R299 and CLAUDE-R306: F11 apply case oracle, probe only

Branch `fix/ux01-f1-oracle` from the candidate `6621dcb59f3116d664bad0c4c562d7328162f198`. No product file changes; one probe file changes.

- The apply case accepts the partial-load status by its own words: "the world is back, but its goals or settings could not be restored".
- It still rejects `still open` and `Nothing was changed`.
- It requires `Saves.holding() === true` after the attempt, and no stored record written to any of slot1, slot2, slot3, auto, import-backup or manual within the next 2 s, judged by a record signature before and after (duet-R28, CLAUDE-R306).
- The world on screen must change at the attempt. An exact byte comparison with the file is not available across the opened tree and the live graph, so the probe records the change of world; the exact identity claim stays with the row 10 chain checks.
- A new case makes `restoreGame` throw during the backed apply; it still expects "Could not finish loading the world" and leaves no hold.
- The second check is renamed to state what it now checks.

Counts, Windows, Node v26.15.0, Playwright 1.63.0, one run each:

| Pin | 400x850 | 1400x850 |
|---|---|---|
| branch 515c8a9 + these changes | 31 passed, 0 failed | 31 passed, 0 failed |
| candidate 6621dcb | 31 passed, 0 failed | 31 passed, 0 failed |

The earlier revision of this oracle failed at the pin 9662134 with exactly the two checks (old text, no save hold, the autosave moving), which is the control for the change.
