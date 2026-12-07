# RECOVERY-STALE-001 and SSA G-03 (Windows) — a goals observation tick inside the measured window

## Finding
`Goals.state()` is part of the save's captured settings (`saves.js:395`: goals, speed, player). About 250 ms after the viewed
planet changes (a world switch, or `__restart`), the goal tracker records an observation of the new planet (`goals.mem.<planet>`),
with the game paused and no player action.

## RECOVERY-STALE-001 reproduced on demand (qualified Linux, main 6e59313, diagnostics live, phone 400×850)
`goals-delay-probe.js`: restart planet (seed 4242) → open the import → wait d ms → Load.

| d (ms) | imported | stale | diagnostics |
|---|---|---|---|
| 0, 50, 120, 200 | yes | no | — |
| 600 | **no** | **yes — "Your world changed during the backup"** | phase `after-readback`; `worldEqual: true`, **`settingsEqual: false`**; paths `["settings.goals.mem"]` |

The world did not change. The capture identity changed because the goal tracker's observation memory updated mid-backup.
This matches the natural signature (phone, a planet restart in setup, `outcome=world-changed`).

## SSA G-03 Windows failure (abacus/ssa-windows@d358907): same mechanism, harness side
`goals-watch.js`: after switching to the other world (as G-03 does just before its baseline), the goals hash changes once ~250 ms
later with nothing else happening. G-03 takes its baseline right after the switch; on a slower host the goal tick lands inside the
refused action's wait, changing the settings half of the save identity while every world, planet identity and pending owner is equal
(Abacus's detail: ids `[[9,10],[9,10]]`, owed `[[2],[2]]`). `g03-detailed-diff-probe.js` (scratch, adds a per-component diff) was
31/31 four times at 1400×850 under 2-core CPU load on Linux — the tick landed before the baseline there.

## Implications (for GPT classification)
- RECOVERY-STALE-001 is an identity that includes a background observation counter: candidate classification **overbroad rejection**
  (AUD-D222 §4) — a player who restarts a planet and imports within a second can be refused with no world change. Any change to the
  identity needs justification and a negative control; nothing is changed here.
- SSA G-03: harness race — the baseline must be taken after the goals observation has settled (bounded wait for a stable goals hash,
  fixture failure on timeout), not by removing settings from the oracle.
