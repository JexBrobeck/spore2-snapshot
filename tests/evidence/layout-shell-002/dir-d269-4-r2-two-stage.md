# DIR-D269 item 4 — the two-stage instruction itself (R2)

Pin under revision: `7f63f41`. File: `tests/v_visual005_r3.js` (now 62 checks, was 61).

## What the audit found

`R2-F04` asserted that the first-stage notice contained the words "next tap" and that the second stage contained
"remaining tap". Both are true of a notice that states **any** instruction at all, so the claim "a two-stage tool
describes both taps" was bound to two phrases rather than to the instruction the user is given.

## What it does now

* The first stage asserts the product's own target string, exactly:
  **`pick a tile, then tap where it goes`** (`window.__atlasArm.target`)
  and the notice's own sentence, `Move land is armed: the next tap changes the world.`
* After the real touchscreen tap, the same target must still be the instruction, with the remaining-stage text —
  `Cancelling now stops the remaining tap; it cannot undo a land move already made.` — and the Cancel control's own
  label, `Cancel Move land: stops the remaining tap (Escape)`.
* The **first-stage commit proof is kept**: the save picture before the tap and after it must differ, and the diff must
  include `world` (the hash) — a two-stage tool that did not commit fails here.
* The cancel is still judged by the shared oracle against the picture the first stage left.
* The stage-one reading is now **one predicate** (`stageOne`) used by the real check, by the plant and by the restore.

## The plant

The live notice's words are replaced for one reading — `target: 'tap the map'`,
`text: 'Move land is armed: tap the map.'` — read immediately, and put back. The same predicate must reject the planted
reading and accept the real one.

```
PASS R2-F04 plant: the same predicate rejects a notice that states another instruction
     — planted {target:"tap the map", text:"Move land is armed: tap the map."} / real {target:"pick a tile, then tap where it goes"}
PASS R2-F04 a two-stage tool keeps both stages and states that the first cannot be undone
```

## Measured

```
W=430 H=932  bun tests/serve.js tests/v_visual005_r3.js   →  62 passed, 0 failed
W=1400 H=850 bun tests/serve.js tests/v_visual005_r3.js   →  62 passed, 0 failed
```

Logs: `d269-r3-430.log`, `d269-r3-1400.log`. The play-state check is now the oracle's own verdict (`resumed.ok`), which
item 1 made a verdict rather than a report.
