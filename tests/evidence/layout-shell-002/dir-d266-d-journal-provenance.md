# DIR-D266 item 4 — Journal provenance (JOURNAL-R01…R04)

Pin under revision: `ebcc58f`. Product files touched: `frame.js`, `story.js`. No sim or save-schema change.

## What the audit found

DIR-D262 removed `whyForText` from the row handler but left two word-matching paths in place:

* `frame.js` `banner()` still called `Story.subjectForText(window.__planet, text)` to *guess* what a banner was about;
* `frame.js` `journalSub()` did the same for every Journal entry.

and the journal **seeded itself from `P.events`**, whose items carry no id at all (`{year, geo, text}`), so a recorded
event entered the Journal with no ledger id and could only ever be attributed by its words.

## What it does now

**No `Story.subjectForText` anywhere in the Journal or banner path.** `Story.subjectForText` remains for the advice card
(`whyForText`), which is outside this item.

* `banner(text, kind, sub)` — the subject is the **caller's**, or none. The typed inferences carry their own:
  the temperature banner passes `{type:'climate', what:'T', w: worldOf(P)}`. The feed-driven event banners pass `null`
  (a feed event has no ledger id, so the honest answer is "cause not recorded"). The new-species count, the goal
  banners, the info banners: `null`.
* `jPush(text, kind, sub)` stores that subject; `lid` is set only from a real `event` subject.
* `paintJournal()` seeds from **`Ledger.entries(P)`** — the recorded events, carrying the ids they were written with —
  never from `P.events`. Nothing is matched by words.
* Rows are built as nodes and the row handler opens `Story.show(e.sub, e.text)`; a row with no subject says
  **"cause not recorded"**.
* **World replacement** (`frame.js`, the existing `window.__planet` watcher): the history (`jLog`), the seeded flag and
  the **queued banner subjects** are cleared, the dock dot is reset, and an open Journal is repainted from the new
  world. There is **no test reset handle**: `window.__journalReset` is gone; the test never resets anything.
* `story.js` gives every subject the **world that produced it** (`Story.worldOf(P)`, a non-enumerable token so it never
  reaches a save). `fromLedger`, `explainSubject` and `whyById` refuse a subject whose world is not the current one and
  report it as not recorded — so the same numeric id in a new world never resolves against the new world's entry.

## The suite (`tests/ls_journal.js`, now registered in `tests/run.js`)

| check | what it proves |
| --- | --- |
| R01 ids | entries carry the ledger id the event was written with, and `Ledger.get(P, lid)` is the same text |
| R01 subjects | each entry keeps a structured subject (`{type:'event', id, w}`), not just words |
| R01 identical text | two events with identical words, ingested through the **ledger** (not by injecting ids into `P.events`), resolve to their **own** causes — through the one acceptance predicate |
| R01 after navigation | the same ids still resolve correctly after a real view change |
| R01 plant | a `Story.show` that always opens entry 901 is **rejected by the same predicate** |
| R02 typed inference | the climate banner's entry carries `{type:'climate', what:'T'}` from its producer |
| R03 unattributable | an entry nothing was recorded for says "cause not recorded" |
| F02 hostile text | a banner's words are set as text and as an attribute, never parsed (no `b`/`img`, `__pwned` unset, exactly 2 children) |
| R04 replacement | after a **real** world load (`Saves.open` + `restoreGame`), the Journal holds no old row, and the **same numeric ids** in the new world resolve to the **new** causes |
| R04 cross-world | a subject kept from the old world, opened after the replacement, says "cause not recorded" and never shows the new world's cause for that number |

```
W=430 H=932 bun tests/serve.js tests/ls_journal.js   →   11 passed, 0 failed
```

Log: `d266-journal.log`.

Note on ordering: a freshly loaded world raises a burst of goal banners, which are Journal rows too. The suite therefore
selects rows **by the id they carry** (`li[data-jlid="902"]`), never by position.

## The one existing assertion this changes (`tests/v_story.js`)

`v_story`'s banner check asserted the **old** behaviour: it raised a banner with `__banner('Krill died out', 'loss')`
and required its Why? to open an explanation with `sub.type === 'animal'` — a subject reconstructed from the words, which
is precisely what item 4 forbids. It now asserts the honest reading instead: the button exists, the sheet opens, there is
**no** subject, and the sheet says *"cause not recorded: nothing in the cause ledger was written for this when it
happened"* with the banner's own words still at the top.

That is the only assertion changed outside the six items, and it is a direct consequence of item 4 (a banner raised with
no producer subject must not invent one). `tests/v_story.js` is 17/17 after the change. Everything else in the suite —
`whyForText` on the advice card, the readouts, the organism and town cards, the ground taps — is untouched and still
green.
