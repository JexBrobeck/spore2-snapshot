# DIR-D266 item 2 — one authority oracle (S12-R01, R2-R01, S12-R03)

Pin under revision: `ebcc58f`. New file: `AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js`.

## What the audit found

DIR-D262 ran **three different** authority readings:

* `S-12.p9` compared `window.__ls.authority()` with the **save hash excluded** — on the stated belief that the hash
  "carries the viewport and the camera";
* the r3 `R2-F01` cancel compared a hand-rolled planet digest (`rs` + a terrain checksum + a census) plus `__sys().bank`;
* the r3 `R2-F05` Escape compared `__sys().bank` only.

The claim that the snapshot carries camera or viewport is **false on this build**, and it was hiding a real weakness:
with the hash excluded, every record the narrow readings never touched — soils, settlements, realms, wars, the ledger,
roaming creatures — could change at a boundary and `p9` would still pass.

## What it does now

One module, `ls-authority.js`, used by the harness **and** by `tests/v_visual005_r3.js`:

* `SNAP` hashes the **whole save picture** (`Saves.hash(snapshotGame())`), so every field the product would save is
  covered. **The hash is kept.**
* Only named fields are normalized, each with its one-line justification in the file header: `when` (a wall-clock stamp
  that changes on every call), and `cam`/`camera`/`vw`/`vh`/`zoom` **if a build ever puts them in the snapshot** — the
  evidence below shows this build does not.
* Beside the digest it carries the readings an authority claim needs: the energy bank, the year, a digest of the
  planet's own RNG stream (`rs`), the seed, the current body, the species census and the settlement census.
* `SNAP({pause:true, leave:true})` pauses through the product's real Play control and leaves it paused; `RESUME(was)`
  puts the play state back. A running world changes year and RNG between two reads, so comparisons are only meaningful
  with the world paused — that is now part of the oracle, not of each check.
* `compare(a,b)` fails on any of `hash, bank, year, rs, rsLen, seed, cur, species, towns, bodies`.

## Measurement that decides the normalization set

`authority-probe.js` (kept as evidence) pauses the world, reads the whole snapshot, reads it again 500 ms later,
resizes 430×932 → 1400×900 and reads it twice more.

```
SNAPSHOT {"hashA":"86dcbce661e911ed","hashA2":"86dcbce661e911ed","hashB":"86dcbce661e911ed","hashB2":"86dcbce661e911ed",
 "planetDiff":[],"bodyDiff":[],"sysDiff":[],"vpA":{"w":430,"h":932},"vpB":{"w":1400,"h":900},
 "camA":{"cx":120.5,"cy":20.795450383712605,"z":1.8},"camB":{"cx":120.5,"cy":20.795450383712605,"z":1.8},
 "suspiciousFields":[]}
PASS a paused snapshot is identical across a 430×932 → 1400×900 resize, and holds no camera or viewport field
```

So: the hash does not move on a resize, the camera does not move either, and no planet field matches
`cam|view|zoom|scr|vw|vh|px`. `hash` is therefore **kept**, and the camera/viewport names are kept in the normalize list
only as a guard for a build that would ever add them.

## Populated fixture first (S12-R03)

Both readings now assert the world is populated **before** anything is compared: `species > 0` and `towns > 0`, in its
own assertion (`S-12.populated`, and `R2 readings rest on a populated world` in r3), and again inside the p9/R2 verdict.
An empty world makes every boundary trivially equal.

* `S-12` loads `tests/fixtures/realms.s2w.txt` after its reload through the product's own `Saves.open` +
  `__save.restoreGame` route (36 species, 17 settlements).
* r3 loads the same fixture before the R2 block (36 species, 18 settlements by the time it is read).

## The plant (S12-R01)

`PLANT=snapsettle`: **one settlement field** (`settlements[0].pop`) is mutated every 400 ms **while `innerWidth ≥ 700`** —
a record the old narrow oracle never sampled, and only while the wide screen is up, so the two phone boundaries stay
clean and the desktop boundary has to catch it.

| run | command | result |
| --- | --- | --- |
| clean | `ONLY=S-12 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` | `S-12.populated … S-12.p9` — 10 assertions **PASS**, group **PASS** |
| plant | same, `PLANT=snapsettle` | `S-12.p9` **FAIL** — `diffs.desktop: ["hash"]`, `diffs.back: ["hash"]`; group **FAIL** |

Logs: `d266-s12-clean.log`, `d266-s12-snapsettle.log`, `d266-authority-probe.log`.

Note on the plant's own bookkeeping: `plantInfo` is read once, before `S-12` reloads the page, so that early read shows
`pending:true, fired:0`. The mutation is nonetheless live — the failure above is its effect, visible in the p9 diff.
