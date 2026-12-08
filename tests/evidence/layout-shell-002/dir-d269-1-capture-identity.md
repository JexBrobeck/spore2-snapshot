# DIR-D269 item 1 — the capture identity, and prerequisites instead of reports (AUTH-R01)

Pin under revision: `7f63f41`. File: `AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js` (now `ls-authority/2`).

## What the audit found

The DIR-D266 oracle-hashed the world but called the result `hash` and folded the energy bank, the year and the RNG digest
into a flat list of "keys to compare". Three things were therefore only reported, never required:

* the **settings** were not part of the identity at all — a captured setting could change at a boundary and nothing
  compared it;
* a reading with **no finite bank**, **no RNG stream** or **no valid hash** still compared equal to another equally empty
  reading;
* the **pause** was taken but never required, and the **play-state restore** was checked in a separate, unrelated
  assertion.

## What it does now

The identity is the product's own (the one `saves.js captureIdentity` uses for its recoverable-save decision):

```js
const g = Saves.snapshot();
const world = Saves.hash(g);                                   // the whole save picture
const settings = Saves.hash({ captureSettings: g.settings });  // the captured settings, compared separately
```

* Both are compared, as `world` and `settings`, alongside bank, year, RNG digest, seed, body, species, towns and bodies
  — 11 keys, reported as `diffs`.
* **Only named presentation settings are excluded**, each with its one-line justification in the file:
  `player` — "the local viewer's name, read from this browser's localStorage: whose eyes these are, not a fact about the
  world". `speed` and `goals` are **not** excluded: they are saved state, and a change in either is a real change.
* `compare()` now **decides the verdict on its prerequisites first**, and returns `why` when it refuses:
  valid world hash, valid settings hash, finite bank, a live RNG stream, and `paused === true` for **both** readings.
  A refusal is not a diff: `ok:false, diffs:[], why:[…]`.
* `RESUME(was)` returns its own verdict, `ok = (playing === wanted)`, and the harness folds it into `S-12.p9` and r3
  folds it into its play-state check — so "nothing changed" cannot be claimed over a world that was left running.

## Measured

| run | command | result |
| --- | --- | --- |
| clean | `ONLY=S-12 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` | `S-12.populated`, `p1…p9` **PASS** (`passed:4, failed:0`); `p9.verdict` = `{diffs:{desktop:[],back:[]}, why:{desktop:[],back:[]}, pausedAt:{phone:true,desk:true,back:true}, resumed:{ok:true}, ok:[true,true]}` |
| plant `settingsdrift` | same, with the deep-time speed changed as the wide screen comes up | `S-12.p9` **FAIL** — `diffs: {desktop:["settings"], back:["settings"]}`, `why: []`, `pausedAt` all true: the settings hash is what caught it |
| plant `resumeboundary` | same, with the world resumed as the wide screen comes up | `S-12.p9` **FAIL** — `why: {desktop:["second: the world was not paused at this boundary (play=true)"]}`, `pausedAt.desk:false`: the pause is a prerequisite, not a note |
| plant `snapsettle` (from DIR-D266) | one settlement field mutated while the wide screen is up | already fails `p9` on `world` — unchanged, still bites |

Logs: `d269-s12-clean.log`, `d269-plant-settingsdrift.log`, `d269-plant-resumeboundary.log`.

One measured note the plant produced: `Clock.setSpeed` accepts only its own `SPEEDS` list, so `2` is silently ignored and
a plant that used it proves nothing. The plant uses `4`, and was re-measured until it bit.
