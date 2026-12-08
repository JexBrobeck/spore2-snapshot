# DIR-D269 item 3 — the Journal keeps reading the ledger (JOURNAL-R05)

Pin under revision: `7f63f41`. Product: `frame.js`, `story.js` (wording only). No model or save-schema change, and no
inference anywhere in the path.

## What the audit found

After DIR-D266 the Journal was correct but **static**: it seeded once from `Ledger.entries(P)` and then only showed what
a banner pushed at it. Every record written afterwards — a famine, a war, a town founded — never appeared. The dock's
dot lit for banners only.

## What it does now

* A **presentation-local cursor**: `jSeen`, a set of world-qualified ids (`jWorld + ':' + e.id`), with `jWorld` the
  world token the Journal seeded from. Nothing is written to the ledger or the save; the read is `Ledger.entries(P)`.
* `jIngest()` walks the ledger from the newest entry backwards and stops at the first id the cursor already holds, so it
  costs one Set lookup per new record. It runs on a 900 ms beat whether the Journal is **open or closed**.
* A new record is added **exactly once**: the cursor is updated in the same breath as the row is created. If the tray is
  closed, the dock's `data-dot` is set to `1`; if it is open, the list is repainted.
* **World replacement**: the product's own watcher (`frame.js`, the `__planet` observer) clears `jLog`, `jSeeded`,
  `jSeen` and `jWorld` with the banner queue, so the new world starts from an empty cursor and re-seeds from its own
  ledger. `jIngest` refuses to run for a world that has no seed yet, so nothing is ingested against a stale token.
* First paint still seeds the last 12 records, and marks **every** entry already in the ledger as seen — the read after
  the seed adds only what is written later.
* **Wording**: an unattributed notice now says
  `cause not recorded for this notice: nothing in the cause ledger was written for it when it happened.`
  It says that no cause is recorded **for this notice**; it no longer suggests that none exists.

## The suite (`tests/ls_journal.js`, 18/18)

| check | what it proves |
| --- | --- |
| **J-A01** | the Journal is open; a real `Ledger.add()` record appears once, with its own words |
| **J-A01 plant** | the same predicate, run against a Journal whose row was withheld, is **rejected** (the ingestion did happen — `seen:true` — and the verdict is still `false`) |
| **J-A02** | close and reopen: still exactly once (`rows:1`, `entries:1`) |
| **J-A03** | two later records with identical text get distinct ids and their own explanations, each without the other's cause |
| **J-A04** | a record written while the Journal is closed lights the dock dot (`0 → 1`) and is shown, once, on opening |
| **J-A05** | after a **real** world replacement the cursor is empty: the new world is given the old world's number (903) and the record is ingested and explained by the **new** world's cause |
| R05 wording | an unattributed notice reads "no cause is recorded for this notice" and never "no cause exists" |

Every record in these checks is written through the product's own `Ledger.add()` (the route `sim.js`, `society.js`,
`memory.js`, `wonders.js` and `disease.js` use). No id is pushed into `P.events` or into the Journal by hand.

```
W=430 H=932 bun tests/serve.js tests/ls_journal.js   →   18 passed, 0 failed
```

Log: `d269-journal.log`.

One correction found by the tier itself (`d269-tier-pass1.log`): the first J-A05 forced the new world's ledger back to the old
number with `P.ledger.n = reuse - 1` and did not check that the number was **unique in that world** — the running world had
already written an entry with it, so the Journal legitimately held two rows for one number and the check failed. The test
now keeps exactly one entry with that number (`L.e = L.e.filter(x => x.id < reuse)`) and asserts `inLedger === 1` as part
of the check. That is a test defect, not a product one: the only writer of the ledger is `Ledger.add`, which increments
`n`, so duplicate ids cannot arise in the product — only a test forcing `n` backwards can make them.

Two notes from building it:

* `setTray()` toggles, so the suite names the state it needs (`openName() !== 'journal'`) instead of assuming the
  previous step left the tray open — an early version closed the tray it meant to open, and the check failed honestly.
* a banner raised while the Journal is already open waits for the next repaint (unchanged product behaviour, out of scope
  here); the wording check closes and reopens the tray, the way a reader would.
