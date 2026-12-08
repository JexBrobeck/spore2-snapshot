# DIR-D262 D — Journal attribution, by id (authorised under SPEC-PHONE-LAYOUT-003 A-6)

Branch `candidate/layout-shell-002`. Production change in `frame.js` and `story.js`; new page suite `tests/ls_journal.js`.

## What was wrong

The Journal kept only the words of each entry (`{ id, text, kind, at, year }`) and its Why? control called
`Story.whyForText(text)`, which maps words back to a subject (`subjectForText`). Two different events that happened to
share words therefore opened the same cause, and an entry with nothing recorded behind it quietly fell back to the
yearly record. Rows were also built with `innerHTML`, interpolating entry text into `aria-label` with `esc()`, which
does not escape quotes inside an attribute.

## F01 — the entry keeps its own subject

- Seeded entries keep the recorded event's **stable ledger id**: `{ lid: e.id, sub: { type: 'event', id: e.id } }`, and
  the row carries `data-jlid` as well as `data-j`.
- Banners take their subject **once, when raised**: `subjectForText(window.__planet, text)` at `banner()` time; the
  queue item, the journal entry and the banner's own Why? all carry that structured subject (`{ type, id, … }`, or
  `null`). Nothing re-reads the words later.
- `story.js` gains `whyById(id, lead)`, which resolves the ledger entry with `Ledger.get(P, id)` and shows
  `{ type: 'event', id }`. The journal row and the banner use it; `whyForText` remains for the advice card only and is
  no longer reachable from the journal.
- An entry with no subject calls `showUnrecorded(text)`, whose panel says
  **"cause not recorded: nothing in the cause ledger was written for this when it happened."**
- Rows are built as nodes: `textContent` for the words, `setAttribute('aria-label', …)` for the label, so quotes and
  angle brackets are values, never markup.

## F02 — hostile text

The row's text and its `aria-label` are set through DOM setters, not string interpolation. The control is a banner with
`"`, `<b>`, `<img onerror>` and `&`: the row shows those characters exactly, the label matches exactly, no `b`/`img`
element appears inside the row, `window.__pwned` is undefined, and the row still has exactly two children.

## Controls and plant (`tests/ls_journal.js`, 8 checks)

| check | control |
| --- | --- |
| entries keep the stable ledger id | seeded 901/902, `data-jlid` 902/901 |
| entries keep a structured subject | both `{ type: 'event', id }` |
| identical text, different causes | same words, ids 902 vs 901, different bodies |
| after navigation | ids still 901/902, bodies unchanged |
| after world replacement | new planet object, ids 903/904, still resolved apart |
| unattributable entry | body contains "cause not recorded" |
| hostile text | exact text, exact label, no markup, no execution |
| plant | `Story.show` stubbed to open entry 905 for both rows — the two rows resolve to the same id, so the detector that compares ids fails |

Run: `W=430 H=932 bun tests/serve.js tests/ls_journal.js` → **8/8 PASS**. Log: `d262-journal.log`.

The suite is not registered in `tests/run.js`: DIR asked for F06 registration for `v_visual005_r3` only, and the journal
controls are developer evidence for this item. Test handles added for it: `window.__journal()` (entries as recorded) and
`window.__journalReset()`, in the same style as the build's other `window.__*` test handles.
