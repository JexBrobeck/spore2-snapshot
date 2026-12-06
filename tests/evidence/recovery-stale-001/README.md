# RECOVERY-STALE-001 — diagnostics candidate

Purpose (AUD-D222 §3): when an import's recovery backup is refused as stale ("Your world changed during the backup"), record **why**,
read-only, without changing the decision. Seen once in a full page tier on the SSA candidate (`b56e723`, `outcome=world-changed`),
not reproduced in 5 neighbour/isolated runs or in two later full tiers.

## Change (`saves.js`, diagnostics only)
- `stillCurrent(phase)` names its three boundaries: `after-queue` (saves.js stale check after queued storage work), `after-readback`
  (after the staging copy reads back), `before-replace` (immediately before replacement). The decision is the same expression as before.
- When a check fails, `staleTrace()` walks the **same two snapshots** the comparison used (captured vs current; no extra snapshot is
  taken for a passing check, no simulation runs) and keeps the last 8 records in `window.__recoveryStale`: phase, ms since capture,
  request identity, world-hash equal?, settings-hash equal?, goals equal?, speed, calendar, bank, pending-half owners, and up to 24
  differing field paths three levels deep (the save time `when` excluded, as the identity excludes it). Wrapped in try/catch.
- `tests/v_save_safety_recovery.js` prints the trace in its setup detail when setup fails (detail only; no assertion changed).

## Probe (`probe.js`, evidence tool, not a tier suite)
Pauses a real backup at its staging readback, makes one kind of change, releases it:

| case | result |
|---|---|
| none | import succeeds; no record written |
| settings (`spore2.player` only) | stale; `worldHash: true, settingsHash: false`, paths `["settings.player"]` |
| world (two system steps) | stale; `worldHash: false`, paths `["system.bodies.2","system.t"]`, calendar 0 → 1/24 |

`v_save_safety_recovery` 9/9 at 430×932 and 1400×850 with the diagnostics in; `t_loadorder` ok.

Next: keep the diagnostics in place through full tiers so the next natural occurrence names its cause; then classify per AUD-D222 §4
(legitimate / overbroad / false rejection). No field leaves the identity without justification and a negative control.
