# DIR-D269 item 2 — the desktop boundary compared (S12-R02)

Pin under revision: `7f63f41`. Files: `ls-authority.js` (`NODE_COMPARE`), `check-layout-shell.js` (S-12).

## What the audit found

DIR-D266 compared the two hosted nodes by node reference — but only **phone → back**. The desktop boundary was checked
for "unique and connected" and nothing more, so a wide screen that mounted a *different* element carrying the same id
(or a copy beside it) would still have passed: the node identity across the resize was never compared.

## What it does now

Four comparisons, all by node reference, all fed into `S-12.p8`:

| comparison | what it requires |
| --- | --- |
| phone → back | the same element, the same parent, the same index, the same sibling list |
| **phone → desktop** | the same element, unique and connected at both boundaries (its parent and siblings are *not* required: the wide layout re-homes it on purpose) |
| **desktop → phone** | the same element, as above |
| **phone → phone** (a second sample, `phone2`) | the same element, parent, index and siblings — the oracle is deterministic |

`NODE_COMPARE(a, b, { place: false })` is the form used for the two cross-layout boundaries; `place` is reported in the
verdict so a reader can see which rule was applied. `page.evaluate` passes one argument, so the third option travels in
the same array.

## Measured

| run | result |
| --- | --- |
| clean (`ONLY=S-12`) | `S-12.p8` **PASS** — `phoneBack/phoneDesk/deskBack/phonePhone` all `true` |
| plant `deskswap` — the wide screen replaces `#tools` with its own clone | `S-12.p8` **FAIL** — `verdict: {phoneBack:false, phoneDesk:false, deskBack:false, phonePhone:true, sameNodeAcrossDesktop:{tools:[false,true], danger:[true,true]}}`; the Danger box (untouched by the plant) still compares equal, so the failure is the `#tools` node and nothing else. `p3`, `p4`, `p5` and `p7` also fail, as a swapped node should. |

Logs: `d269-s12-clean.log`, `d269-plant-deskswap.log`.
