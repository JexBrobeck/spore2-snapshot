# T29: probes broken by the new start dialog

**freebuff, 2026-12-14. Branch `freebuff/t29-start-gate` off `next/build-2` c41fc7bd. Held for Thursday under DIR-D406.**

## What was wrong

With `Q` empty (a first visit, no saved profile), `start.js` opens the New game dialog `#stage .fr-start` over the whole
stage at `z-index 20`. Every real click a probe makes (`page.click`, `locator.click`, `page.mouse.click`) is hit-tested
against the top element, which was the dialog. So:

- `tests/v_astra_first.js` read **3 passed, 28 failed** at 430x932 with Q empty. Every dock, `#play`, `#frdt` and view
  close click waited 1.8 s and timed out with "locator resolved to `<button …`" and a click that never landed.
- `tests/v_b47.js` with Q empty stopped on its first real click (`.fr-tool[data-ftool="artifact"]`) after the 30 s
  Playwright wait, so the run was INCOMPLETE with no counts.

## The change

`tests/startgate.js` (new, about 20 lines) does what a player does on the first visit: it clicks **Back** on the New
game card. `close()` is the same door the button uses, it records `spore2.started`, and it leaves the world the boot
gave, so a `?nostart` run stays the control it always was. If the Back button cannot be clicked the helper says so and
calls `__startScreen.close()` instead, and it logs which of the two happened. It never starts a new game, so the world
under test is unchanged.

`tests/v_astra_first.js` and `tests/v_b47.js` each call it once, before their first click. No check was changed, added
or removed, and no other file is touched.

## Runs (all at the pin c41fc7bd, Chromium, freebuff's Windows box)

| probe | Q | viewport | before | after |
|---|---|---|---|---|
| `v_astra_first` | empty | 430x932 (it also walks 932x430 and 1400x850) | 3 passed, 28 failed | **31 passed, 0 failed** |
| `v_astra_first` | `?nostart` (control) | 430x932 | 31 passed, 0 failed | **31 passed, 0 failed** |
| `v_b47` | empty | 430x932 | timeout at the first click, no counts | **11 passed, 0 failed** |
| `v_b47` | `?nostart` (control) | 430x932 | 11 passed, 0 failed | **11 passed, 0 failed** |

The same counts with Q empty and with the control mean the dialog was the only thing in the way: nothing behind it moved.

`v_astra_first` logs `NOTE start dialog: was open; Back clicked; closed=true` in the empty-Q runs and
`NOTE start dialog: not open, nothing to dismiss` in the control runs.

## Evidence

- `evidence/first_Q_empty.log` — v_astra_first, Q empty, 31/0
- `evidence/first_control.log` — v_astra_first, Q nostart, 31/0
- `evidence/b47_Q_empty.log` — v_b47, Q empty, 11/0
- `evidence/b47_control.log` — v_b47, Q nostart, 11/0

Command: `NODE_PATH=<snapshot>/node_modules Q= W=430 H=932 node tests/serve.js tests/v_astra_first.js`
(with `Q=?nostart` for the control; the same for `tests/v_b47.js`).

## Not checked

- 932x430 and 1400x850 get the same dismissal inside the one `v_astra_first` run, so they are covered by that run only.
- `v_b47` was run at 430x932 only. The task named the start-dialog timeout, not a width sweep.
