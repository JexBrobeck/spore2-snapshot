# RECOVERY-STALE-001 — diagnosis r3 (DIR-D331)

Hosted run 48393785425 (AUD-D306). Branch for this diagnosis: `freebuff/recovery-stale-001`, base `587391c`.
Tests and diagnostics only. No product fix. The stale-save rejection is not weakened.

## What the run showed

| case | placed on | result |
|---|---|---|
| `v_save_safety_recovery` | phone | failed: `outcome world-changed`, phase `before-replace`, `worldEqual true`, `settingsEqual false`, path `settings.goals.mem`, settings `78dc5b11…` → `c89587cb…`, world `150fde26…` |
| `v_save_safety_recovery` | desktop (candidate) | failed: setup, readback, and corrupt readback; an IndexedDB `import-backup` key beside a record that reads as null |
| the same suites | qualified Linux host, `587391c` | passed, 9/9 phone and 9/9 desktop |

The world was equal and the settings were not. So the import was refused for a change that never touched the world, and the only
field that moved was the goal record's per-planet memory.

## F1. Where `settings.goals.mem` changes between snapshot and the replace check

The capture, at click time, is `saves.js` `captureRecovery()` → `snapshot()` (`saves.js:395`):

    g.settings = { goals: window.Goals ? Goals.state() : null, speed: …, player: … }

`Goals.state()` is a deep copy of the live goal record `G` (`goals.js:113`). The identity that must still hold at
`before-replace` is `hash(g) + ':' + hash({captureSettings: g.settings})` (`saves.js:453`, `saves.js:667-669`). The world hash
skips `settings` (`saves.js:316`, `SKIP_TOP`), which is why `worldEqual` can be true while the settings hash moves.

`G.mem` is written by the game, not by the player, in three ways in `goals.js`:

1. **A new per-planet key.** `check()` does `G.mem[planetKey()] = {}` when the key is absent (`goals.js:76`). `planetKey()` is
   derived from `__sys().system.bodies[cur].name` (`goals.js:62`), so a restart, a new world file, or a switch of the current
   body gives a key that was not there before. `v_save_safety_recovery` calls `__restart(…)` in its `prepare()` (`v_save_safety_recovery.js:36`).
2. **A latched milestone.** The time-spanning milestones write into `m` when their condition holds: `m.dry` (`goals.js:20`),
   `m.snow`, `m.hot`, `m.hit` (`goals.js:39-43`), `m.low`, `m.comet`. A latch is written on the first check **after** the world
   crosses the condition, not on the crossing itself.
3. **An award.** `award()` writes `G.done` and `G.paid` and may fire an autosave (`goals.js:66-72`). That moves
   `settings.goals.done` / `.paid`, not `.mem`, so it is not this occurrence.

`check()` runs on a 2 s interval while the page is visible and no finger is down (`goals.js:112`). The import's backup window is
`captureRecovery()` → queued IndexedDB writes → staging readback → `stillCurrent('before-replace')` (`saves.js:655-674`). That
window is one to three seconds on a desktop host and longer on a loaded hosted phone. So a goal write can land inside it.

**Conclusion.** The settings component of the identity is not stable: it contains a record the game rewrites on its own timer,
so an import that changed nothing can be refused as "your world changed". The refusal is honest about what it compares; what it
compares is too wide. This is the overbroad case in AUD-D222 §4, not a legitimate change and not a product failure of the
backup itself. It is timing-dependent because only the window length and the 2 s timer decide whether a goal write lands inside it.
That also explains the Linux host passing 18 of 18: a faster backup closes the window before the next tick.

### Proposed settled goal baseline before the import (for review; not implemented)

Take the goal baseline **after** the goal record can no longer move, and compare like with like:

1. In `confirmImport`, hold goal checking for the length of the backup window: a module-level `let held = false` in `goals.js`
   whose reader is `check()` (`if (held) return;`), exposed as `Goals.hold(bool)`. The flag is a module variable, never part of
   `G`, so it cannot enter the save or the identity. Set it true before `captureRecovery()` and false in the existing `finally`.
   A delayed check is harmless: `check()` is idempotent and runs again on the next tick, and awards are not time-ordered.
2. Compare the goal record by its **settled parts** rather than by its whole text: `on`, `done`, `paid`, `flags`. Leave `mem`
   out of the identity, because `mem` is check scratch state that never changes the world, never changes the saved bytes' meaning,
   and is preserved inside `capture.text` anyway.
3. Keep `world` and the player's own settings (`speed`, `player`) exactly as they are compared today. The rejection still fires on
   any world step, any restore, any player setting, any award, and any tab that cancels.

**Negative control required with the fix:** the existing `probe.js` `settings` case (`spore2.player` changed mid-backup) must still
be refused as stale, and the `world` and `map` cases must still be refused. A fix that lets any of the three through is rejected.

**Why both parts.** (1) alone fixes this occurrence but leaves `mem` in the identity, so the next latch that lands late refuses an
import again. (2) alone fixes the class but silently drops a field from the identity without the trace having named it first; with
(1) in place we can name the class from evidence and then narrow with a negative control behind us.

## F2. The desktop readback failure and the key that reads as null

`v_save_safety_recovery` reports `idb keys=[…]` when the protected record does not equal the pre-import world
(`v_save_safety_recovery.js:66`). The hosted desktop failure had an `import-backup` key in that list and a null record from
`get('import-backup')`.

What the code allows, in order of likelihood:

1. **A staging key, not the protected key.** `saveRecovery` writes `import-backup-stage-<random>`, verifies it, then promotes and
   deletes the stage in one transaction (`saves.js:498-511`). The `finally` repeats the delete, and the code already admits a
   failed cleanup can leave a stage key behind. A stage key sorts and prints next to `import-backup`, and it is never a record the
   suite reads. This is the cheapest explanation of "key present, record null" and it is a *cleanup* defect, not a data-loss defect.
2. **A transaction that aborted between put and complete.** `idb` resolves on `tx.oncomplete` only (`powers.js:9-10`), so a write
   cannot be observed as committed and then read as absent within one connection. A key with no value therefore points at a value
   written by an older build or an older page session, or at a `put` whose transaction was aborted after the key was reserved.
3. **Two origins, one key list.** The test's own `idb` hook (`v_save_safety_recovery.js:113-120`) returns a corrupt record on stage
   reads. If a hosted run reloads the page between cases, keys survive the reload but the suite assumes a fresh store.

I cannot choose between these from the log text alone, so the pin makes the next occurrence name its own cause instead of
arguing: the key dump now reports, for every key, whether the value is undefined, null, without bytes, or a typed array of N bytes
with its metadata (`v_save_safety_recovery.js`, DIR-D331 block). One hosted run then settles it. My reading of the code says
case 1 is most likely, and if so the fix is to stop printing or counting stage keys as protected records — a test-side or
cleanup-side change, not a product change.

## F3. B47

B47 is `tests/v_b47.js` ("build 47: artifact rings and buttons, add-life strip, docked organism card"). It has no `B47` label
inside it, which is why the earlier search missed it. On a phone it makes Playwright clicks at nine points, the first of them on
the artifact tool in the tool rail (`v_b47.js:6`), and it runs no assertion before that click. A 30 s `page.click` timeout with
zero assertions therefore points at that first click, or at the `openTools(page)` before it.

The pin adds a checkpoint before every one of those clicks, and one at the start of the run:

- the selector, whether the element was found, its box, `hidden`, `disabled`;
- which element is on top at its centre (`elementFromPoint`) and whether that element is the target or inside it;
- the live view, the open trays, the number of visible `.fr-tool` buttons, whether the world is held, whether the welcome overlay is up;
- on a click that throws, the same state again, printed before the error is rethrown.

So the next hosted phone run prints either "found, on top, clickable" (and the fault is elsewhere) or, for example,
"found, covered by `[data-tray]`" or "0 visible `.fr-tool` buttons" — the cause, at the moment of the click.

## What this pin contains

| file | change | kind |
|---|---|---|
| `saves.js` | RST-F05: on a failed check with equal world and unequal settings, the trace records the goal record's parts and per-planet memories | diagnostics, read-only |
| `tests/evidence/recovery-stale-001/probe.js` | new `goals` case: a goal-record write during the backup, with no world change | test |
| `tests/v_save_safety_recovery.js` | the key dump reports each record's shape | test |
| `tests/v_b47.js` | checkpoints before every click, and one at the start | test |

No product behaviour changes. `saves.js` participates because it already owns the trace (RST-F01…F04) and because a wild tier
must record the cause without a probe; if the Director prefers, RST-F05 can be lifted into a test helper and this file left alone.

## How to reproduce

    W=430 H=932 node tests/serve.js tests/evidence/recovery-stale-001/probe.js   # expects goals: refused, world kept, named
    W=1400 H=850 node tests/serve.js tests/v_save_safety_recovery.js             # expects 9/9, unchanged
    W=430 H=932 node tests/serve.js tests/v_b47.js                               # checkpoints on every click

Playwright is not installed in this checkout, so I did not run them. The JS files pass `node --check`. The probe's `goals` case is
the direct reproduction of the phone failure and must be run on a qualified host to count.
