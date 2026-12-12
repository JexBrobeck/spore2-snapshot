# CLAUDE-R299: F11 apply case oracle, probe only

Branch `fix/ux01-f1-oracle` from the pin `6621dcb59f3116d664bad0c4c562d7328162f198`. No product file changes.

- The apply case accepts the partial-load status (`only in part`), and still rejects `still open` and `Nothing was changed`.
- It additionally requires `Saves.holding() === true` after the attempt and no autosave change within the next 2 s.
- The second check is renamed to state what it now checks.
- The status is read at the attempt; a later refused autosave may speak over it, and that is reported in the detail string, not asserted here.

Counts, Windows, Node v26.15.0, Playwright 1.63.0, one run each:

- branch, 400x850: 31 passed, 0 failed
- branch, 1400x850: 31 passed, 0 failed
- pin 9662134, 400x850: 29 passed, 2 failed (the two F11 apply checks, expected: the old text, no save hold, the autosave record moves)
- pin 9662134, 1400x850: 29 passed, 2 failed (the same two)

Evidence in `evidence/`.
