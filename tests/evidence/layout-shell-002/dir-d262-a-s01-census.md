# DIR-D262 A — S-01 census: the pause, the drain bound, and the reads inside it

Branch `candidate/layout-shell-002`. Harness only (`AI-COLLABORATION/preflight/layout-shell-001/check-layout-shell.js`).
No product change.

## What was wrong

The census walked the phone shell while the world ran, with a flat 6 s wait (`k < 24` × 250 ms) for the banner queue to
empty, and it retried `.fr-banner` reads **after** resuming play. So:

- nothing asserted that the pause actually took (a click that missed left the census measuring a running world);
- a queue that had not drained was indistinguishable from a clean one — the reads ran anyway;
- the bound was a number with no relation to the queue it was waiting for;
- the "restore" step happened before the retries, so part of the census was read while playing.

## What it does now (`S-01.censusPause`, `S-01.censusDrain`, `S-01.censusRestore`)

- `S01-F01` — the pause is asserted through the real Play control: the control reports pressed before, the click is
  made, and the control must read not-pressed afterwards (`pausedForCensus.nowPaused === true`). A pause that did not
  take fails here rather than silently measuring a live world.
- `S01-F02` — the drain is bounded by the queue that exists: `QUEUE_CAP = 3` (frame.js keeps at most three messages:
  `if (queue.length > 2) queue.shift()`), `BANNER_HOLD_MS = 5200` (the Why? hold), `BANNER_OUT_MS = 260` (the removal
  fade), plus 1500 ms of headroom → 17.16 s. `S-01.censusDrain` fails on a timeout, and `S-01.chrome` now requires
  `drained === true`, so a queue that never drains **invalidates the setup** instead of producing a reading.
- `S01-F03` — every census read happens while paused, including the retries: the retry loop re-reads
  `chromeViolations()` after each drain attempt and only after the drain is proven. The play state is then put back
  exactly as it was found (`S-01.censusRestore`, `playing === (want === 'playing')`), and the census rounds are recorded
  in the assert's evidence.

## Runs (bun, developer evidence; the qualified tier is the Director's)

| run | command | verdict |
| --- | --- | --- |
| clean | `ONLY=S-01 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` | 6/6 PASS — censusPause, censusDrain, censusRestore, chrome, grid, armed |
| plant | same, `PLANT=bannerpin` | `S-01.censusDrain` FAIL (timeout at the derived bound), `S-01.chrome` FAIL, `cause: div.fr-banner.goal "Goal reached: planted banner"` |

Logs: `d262-s01-clean.log`, `d262-s01-bannerpin.log`.

The plant is the point of `S01-F02`: a banner that never expires can no longer be mistaken for a clean census — it now
fails the drain, which invalidates the setup, which fails the chrome reading.
