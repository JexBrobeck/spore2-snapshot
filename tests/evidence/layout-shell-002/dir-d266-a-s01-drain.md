# DIR-D266 item 1 — S-01: the drain bound, and the retry that never ran (S01-R01)

Pin under revision: `ebcc58f`. This item changes the harness only.

## What the audit found

1. **The bound was too small for the queue that exists.** `frame.js` keeps at most three messages
   (`if (queue.length > 2) queue.shift()`) *and* shows one, so up to four banners can be outstanding at any moment.
   The previous bound was `3 × 5200 + 260 + 1500 = 17,160 ms`, which is short by exactly one hold-and-fade.
2. **The retry loop never ran.** The source line carried a **literal backspace byte** where `\b` was intended:
   `/\\.fr-banner<0x08>/` (escaped backslash, any character, then a raw 0x08). No `div.fr-banner` tag could ever match,
   so the "every census read happens while paused, including the retries" clause was dead code.

## What it does now

```js
/* DIR-D262 A, corrected by DIR-D266 S01-R01 */
const QUEUE_CAP = 4, BANNER_HOLD_MS = 5200, BANNER_OUT_MS = 260;
const DRAIN_BOUND_MS = QUEUE_CAP * (BANNER_HOLD_MS + BANNER_OUT_MS) + 1500;   // 4 × 5460 + 1500 = 23,340 ms
```

and the retry condition is a real word-boundary test:

```js
for (let round = 1; round < 4 && chrome.some(v => /\bfr-banner\b/.test(v.tag)); round++) { … }
```

The retry is kept rather than removed: three extra rounds, each bounded by the same derived figure, and every census
read (round 0 and the retries) happens with the game paused. The pause is put back exactly as found and proved.

## Measured

| run | command | result |
| --- | --- | --- |
| clean | `ONLY=S-01 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` | `S-01.censusPause`, `S-01.censusDrain`, `S-01.censusRestore`, `S-01.chrome`, `S-01.grid`, `S-01.armed` all **PASS**; group `S-01 permanent chrome …` **PASS** |
| plant | same, `PLANT=bannerpin` | `S-01.censusDrain` **FAIL** (`drained:false`, `waitedMs 23536`, `boundMs 23340`), `S-01.chrome` **FAIL** (`div.fr-banner.goal "Goal reached: planted banner that never expires"`), group **FAIL** |

Logs: `d266-s01-clean.log`, `d266-s01-bannerpin.log`.

The plant is unchanged from DIR-D260: a banner appended to the product's own `.fr-banners` host and re-appended if
anything removes it — the queue is untouched, the element simply stays, so a drain that reports "drained" would be
wrong and the widened bound must not launder it.
