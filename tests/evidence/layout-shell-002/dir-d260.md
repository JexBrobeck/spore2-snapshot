# DIR-D260 — S-01 census, the nine r2 homes, and the step-2 submission

## S-01.chrome — the census is taken at a moment the check controls

Tests only; `frame.js` and the banner queue are untouched.

- The game is paused through the **real Play control** (`#play`), and the pause is confirmed by the control's own
  `aria-pressed` before the census is read.
- The banner queue is then **drained**: the check waits (bounded, 6 s) until no painted `.fr-banner` is up.
- The census is read in that state; the previous play state is restored immediately afterwards, before S-02.

`ONLY=S-01`: `S-01.chrome` **PASS**, `S-01.grid` PASS, `S-01.armed` PASS.

### The planted never-expiring banner

`PLANT=bannerpin` (env-gated, never in a tier) appends a `.fr-banner.goal.in` to the product's own banner host and
re-appends it if anything removes it — the queue is untouched, the element simply stays. With it installed:

```
S-01.chrome FAIL — violations include div.fr-banner.goal "Goal reached: planted banner that never expires"
```

So the pause-and-drain cannot hide a banner that never expires, which is the guarantee the exemption exists for.

## r2 homes — all nine

`v_visual005_r3` is **47/47 at 430×932** and **47/47 at 1400×850**, including the four breadcrumb homes from
DIR-D252 and the nine added here:

| claim | measured |
| --- | --- |
| The atlas rail states the world is running | `World running`, `paused:false` |
| Manual pause is attributed to the player | `World paused — by you`, reason `by you` |
| A save hold is reported alongside the manual pause | reasons `["by you","while a save is written"]` |
| Deep time is named in the rail | meta `deep time 10 yr a step`, `deepTime:10` |
| An armed tool is announced with its target | `Raise land is armed: the next tap changes the world.` |
| Cancelling spends nothing | bank identical before and after Cancel; notice hidden; tool back to `inspect` |
| A tool outside #tools (Set it down) is detected | 15 `[data-tool]` controls outside `#tools`, including `#dgo:design` |
| A two-stage tool describes both taps | `… the next tap changes the world. Cancelling now stops the remaining tap; it cannot undo a land move already made.` |
| The panel is named by its own title | sheet `aria-labelledby` → title element → `Tools` |

Two of these (armed-with-target, tool outside `#tools`) were red when the mapping was first written; on this branch
the shell's notice names the tool and the designer's Set it down carries `data-tool`, so they are green rather than
excused. `r2-mapping.md` now records every r2 claim as bound or superseded: r2 can retire.

## Runtime

This machine has **no Node at all** and the reference runtime is `linux-x64, node 24.23.0, V8
13.6.233.17-node.66, acorn` (`tests/REFERENCE-RUNTIME.json`). The acceptance tier therefore cannot be run here. The
tier recorded for this branch (59/59 rows, 773 checks) ran under bun and is developer evidence only, as DIR-D260
states. The Director's run on the qualified runtime is required for acceptance.
