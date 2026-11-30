# UI-003 — Recently lost lines: proposal

Written 2026-11-30 against `b6d29dd`. **This is a proposal, not an implementation.** Nothing was modified to produce it.
Director authorisation is requested in §9 before any code changes.

## 1. What the player cannot see now

The Lineages panel (`index.html:332`, drawn by `ui.js` `lineageList`) shows the living: every plant, fungus and animal
lineage with its share or population, its genome line and its portrait. Since UI-002 the panel also answers *what became
of the one line the player marked* (`insight.js` `fate`, `#linfate`).

What it still cannot show is the world's turnover as a thing in itself. A plant line that died three years ago is simply
absent from the list, and nothing says it existed. The archive already holds the record — `recordDeath` pushes
`{id, kind, name, parent, parentName, born, died, group}` (`sim.js:3241–3242`), in death order, up to 256 entries — but
the only way to read it today is to already know an id to mark.

That is the gap: **the archive is a history of the living world, and the panel exposes one record at a time.**

## 2. Why this is the right next step

- It covers plants, fungi and animals at once, which is exactly the observability the director asked for.
- It needs no simulation change: `deadLines.chain` is already written, frozen and tested (`t_tomb`, 43 checks).
- It makes turnover readable — a player can see a forest's lines dying out and others replacing them — and it gives us
  the observation surface from which model improvements can be argued instead of guessed.
- It is the same shape of step as UI-002: one read-only function, one panel block, one test file, no new state.

## 3. The one hard constraint

A discarded record cannot be listed by name. The tombstone ring stores `id` and `why` only (`sim.js:3211–3221`), so once
a chain entry is evicted its name is gone from the save; no amount of UI can recover it. Therefore:

- the list shows **retained records only** — every row has a real name;
- losses are reported as a **count**, never as named rows;
- the count is an aggregate statement about the archive and is **never** attached to a named lineage. This is the frozen
  UI-002 rule: a global counter cannot explain an individual.

## 4. Scope — what would change

| File | Change |
| --- | --- |
| `insight.js` | One new function, `lostLines(P, n)`. Data only, no DOM. |
| `ui.js` | A "Recently lost lines" block inside `lineageList`, between the marked-line block and the living lists. |
| `index.html` | Nothing beyond a CSS rule for the block's rows if the existing `.lin-row` styling does not fit. |
| `tests/t_lost_lines.js` | New suite: the reading, its order, its wording, its limits. |
| `tests/run.js` | Register `t_lost_lines` after `t_lineage_fate` in the quick and full lists. |

Nothing else. No `sim.js`, no `saves.js`, no archive code, no `SAVE_VERSION`, no RNG, no `histShape`, no lens, no new
counter, no new persisted field.

## 5. The reading — `Insight.lostLines(P, n)`

Returns `{ rows, held, lost, total }`:

- `rows` — at most `n` (default 8) of the most recent chain records, **newest first**: `{ id, kind, name, born, died,
  parentName, years }`. `years` is `died - born` only when `born > 0`; when a record has no birth year the field is
  `null` and no lifespan is claimed.
- `held` — `chain.length`, how many death records the archive retains.
- `lost` — `tomb.len + tombDropped`, how many death records have been discarded (their names with them). Reported as a
  number only.
- `total` — `deadLines.deathsTotal`, how many deaths the world has recorded.

Two rules carried over from `fate`:

1. **The living lists win.** A row whose id is alive now is skipped, whatever the archive says — a spliced or restored
   save must not show a living line as lost.
2. **A copy, not the archive.** Rows are new objects; the function never returns a live chain entry and never sorts the
   chain in place (`chain.slice()` then reverse).

When there is no archive, or no deaths, it returns `{ rows: [], held: 0, lost: 0, total: 0 }` and the panel says so.

## 6. The wording

| Element | Text |
| --- | --- |
| Heading | **Recently lost lines** |
| Row | `Moss` — *plant* — died in year 42 — child of `Fern` |
| Row, no parent name | `Moss` — *plant* — died in year 42 |
| Empty state, archive present | "No line has died yet. When one does, its record is kept here." |
| Empty state, no archive | "No death has been recorded in this world." |
| Footer, `lost > 0` | "N earlier death records are no longer held: their names were discarded when the archive filled. The count does not say which lines they were." |
| Footer, `lost = 0` | nothing |
| Overflow, `held > rows.length` | "showing the 8 most recent of N held records" |

Sentences are built in `ui.js` from the returned fields, as `#linfate` already is; the function itself returns data and
one `kind` label, not prose, so the test can assert both the numbers and the wording separately.

## 7. Refresh and layout

- No new refresh logic: `linSig` already includes `chain.length`, `tomb.len`, `dropped` and `tombDropped` (`ui.js:80–83`),
  so a death, an eviction or a tombstone drop already repaints the panel.
- The block sits above the living lists and below the marked line, so a player sees losses in the same place they see
  what is alive.
- Long names are the known risk (the UI-002 screenshot already wraps a long marked name at 400 px); rows wrap, `.lin-row`
  is reused, and the render check below is where that is judged.

## 8. Tests — `tests/t_lost_lines.js`

Constructed worlds, plus one real one:

1. No archive, and an archive with no deaths: empty rows, zero counts, no throw.
2. Order is newest first; the most recent death is row 0.
3. `n` limits rows without truncating the counts.
4. A living lineage present in the chain is skipped (the UI-002 rule), and the skip does not corrupt order.
5. `born > 0` gives a lifespan; `born = 0` gives `null` and no year range is invented.
6. Parent name passes through; absent parent name renders without "child of".
7. `lost` equals `tomb.len + tombDropped` and the footer is present only when it is non-zero.
8. The chain is not reordered or mutated by the call (compare a snapshot of the array before and after).
9. Rows are copies: mutating a returned row leaves the archive unchanged.
10. Real fixture (`mature.s2w.txt`, grown until deaths exist): rows match the tail of the chain, every named row's id is
    absent from the living lists, and `held` equals `chain.length`.

Roughly 14 checks. Registered in both tiers; adds one suite to the run record (33 → 34).

## 9. Acceptance, and what it does not claim

Accepted when:

- `t_lost_lines` is green, and `t_lineage_fate`, `t_lineage`, `t_tomb`, `t_saves_model`, `t_loadorder` are still green;
- no file outside §4 changed (`git diff --stat` shows only those five);
- the page gate is attempted by whoever has a browser, and its result is recorded as run or not run — this environment
  can check rendering in the cloud browser but has no timing harness, so it can supply a screenshot and a wrap check,
  not a page gate.

It does **not** claim: why a line died (no cause is recorded for plant or fungus extinctions — see §10), the names of
discarded records, longevity, or that the list is complete for the world's history.

## 10. What this deliberately leaves for next

The observed asymmetry stands: animal extinction writes a ledger entry with a cause and a reading (`sim.js:3828–3833`),
while plant extinctions call `recordDeath` and increment a counter with no ledger entry (`sim.js:4354`, `4479`, `4652`,
`4795` — `4652` is the player's wipe-out of a lineage and its descendants) and fungus extinctions do the same
(`sim.js:4204`, `4310`, `4334`). Once this panel exists, a player can see *that* a plant line vanished; the answer to
*why* needs a model-side record, authorised separately.

## 11. Decisions requested

1. **Approve the scope in §4**, or narrow it (for example, a single `held`-records list with no footer).
2. **Row count**: 8 by default, or 5 to keep the panel short on a phone.
3. **Whether the "lost" footer belongs in this step at all** — it is honest, but it is also the only place the UI would
   admit a gap in its own record; the alternative is to show retained records and say nothing about the rest.

No implementation will begin before the director answers. If approved as written, the estimate is one function, one panel
block, one test file and one line of registration; the model suites and the simulation are untouched.
