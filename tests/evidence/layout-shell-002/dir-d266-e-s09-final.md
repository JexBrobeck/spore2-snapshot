# DIR-D266 item 5 — S-09 final (intermediate tool, touch dismissal)

Pin under revision: `ebcc58f`. Harness only.

## What the audit found

Two gaps left in the retiring-control harness:

1. `S-09.<case>.activation` required that **no** `[data-danger]` was armed and that no armed notice was up — but said
   nothing about the **tool**. A build that armed `raise` (or left `kill`) while the confirmation opened would pass,
   because the check only asked whether *this action* was armed.
2. The touch path pressed Escape and then measured purity, but nothing asserted that the confirmation the real tap
   opened had actually **closed**: a dialog left open behind the reading would not fail anything.

## What it does now

* `S-09.<case>.activation` additionally requires `keyArm.tool === base.tool` — the armed tool must be exactly the
  unarmed baseline the run started from (`inspect`), not merely "not this danger". The detail prints
  `toolSame` and `baselineTool`.
* New assertion `S-09.<case>.touchDismiss`: after the real tap's confirmation is dismissed (Escape), the reading must be
  `modal:false`, and it is required in the umbrella check with the rest.

Both were added to **both** cases (`kill`, `wipe`), and the umbrella list now names them.

## Measured

```
ONLY=S-09 W=430 H=932 bun tests/serve.js …/check-layout-shell.js   →   4 groups passed, 0 failed
43 assertions; every S-09 assertion PASS, including:
  S-09.kill.activation / S-09.wipe.activation      (with toolSame)
  S-09.kill.touchDismiss / S-09.wipe.touchDismiss  (new)
```

Log: `d266-s09.log`.

## The N01–N08 controls are kept, and still bite

The negative controls stay in the harness, and the two changed assertions were re-proved against them
(`CASE=kill ONLY=S-09 PLANT=n0X`):

| plant | command | what it breaks | the checks it makes FAIL |
| --- | --- | --- | --- |
| `n01` | `CASE=kill` | the retiring control hidden from its phone tray | `reachKeys`, `shiftTab`, `activation`, `name`, `trap`, `escapePath`, `cancel`, `reachTouch` |
| `n02` | `CASE=kill` | Kill species' confirmation blocked from opening | `activation`, `name`, `trap`, `escapePath`, `cancel`, `reachTouch` |
| `n03` | `CASE=kill` | Escape no longer closes the confirmation | `escapePath`, `cancel`, `purity`, **`touchDismiss`** (the new one), `S-09.escape` |
| `n04` | `CASE=wipe` | Wipe out all life's confirmation suppressed | `wipe.activation`, `wipe.name`, `wipe.trap`, `wipe.escapePath`, `wipe.cancel`, `wipe.reachTouch` |
| `n05` | `CASE=kill` | Tab taken out of the modal | `kill.trap`, `S-09.trap` |
| `n06` | `CASE=kill` | authoritative state mutated during navigation | `kill.touchPurity` |
| `n07` | `ONLY=S-12` | wide-screen restoration skipped (`#tools` removed above 700 px) | `S-12.p3`, `S-12.p4`, `S-12.p5`, **`S-12.p8`** (the node oracle finds no unique node) |
| `n08` | `CASE=kill` | Kill species arms directly, with no confirmation | `activation`, `name`, `trap`, `escapePath`, `cancel`, `reachTouch` |

Logs: `d266-plant-n01.log` … `d266-plant-n08.log` (`n04` at `CASE=wipe` is in `d266-plant-n04-wipe.log`). Every plant
still makes its own checks fail; nothing was removed or weakened, and the earlier DIRs' results remain in `dir-d250.md` /
`dir-d251.md`.

(One bookkeeping note: `n04` first ran at `CASE=kill`, where the Wipe case is not measured at all, so it exited 0; that run
was discarded — only the `CASE=wipe` run above is evidence.)
