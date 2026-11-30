# UI-003 — Recently lost lines: implementation record

Implemented 2026-11-30 at `66d513e`, under the director's authorisation of the proposal at `dfac633`, with the requested
correction that the overflow wording derives its number from the display limit rather than hard-coding eight.

## Scope, exactly

| File | Change |
| --- | --- |
| `insight.js` | `lostLines(P, n)` — read-only; header doc line; exported |
| `ui.js` | the "Recently lost lines" block in `lineageList` |
| `tests/t_lost_lines.js` | new suite, 26 checks |
| `tests/run.js` | `t_lost_lines` registered after `t_lineage_fate`, quick and full |

Four files, 144 insertions, 4 deletions. **`index.html` is not in the diff**: the block reuses the existing `.lin-row`
grid and needed no CSS rule, contrary to the proposal's "at most a CSS rule" allowance.

Nothing else changed: no `sim.js`, no `saves.js`, no archive code, no `SAVE_VERSION`, no RNG, no `histShape`, no lens,
no new counter and no new persisted field.

## The reading

`lostLines(P, n)` returns `{ rows, held, lost, total }`:

- `rows` — up to `n` (default 8) retained death records, newest first, each `{ id, kind, name, born, died, parentName,
  years }`; `years` is `null` when no birth year is recorded, so no lifespan is invented;
- `held` — `chain.length`; `lost` — `tomb.len + tombDropped`; `total` — `deathsTotal`;
- a living id is skipped whatever the archive says; rows are new objects, so the chain cannot be written through them.

## Tests — at `66d513e`, clean working tree

```
node tests/run.js --full --only t_lost_lines,t_lineage_fate,t_lineage,t_tomb,t_saves_model,t_loadorder
```

```
Spore 2 tests — full
ok   model t_loadorder                  5 passed  0 failed  0.3 s
ok   model t_saves_model               15 passed  0 failed  1.2 s
ok   model t_lineage                   19 passed  0 failed  0.2 s
ok   model t_lineage_fate              33 passed  0 failed  2.0 s
ok   model t_lost_lines                26 passed  0 failed  0.2 s
ok   model t_tomb                      43 passed  0 failed  22.4 s

ALL GREEN: 6 of 6 tests, 141 checks passed, 0 failed.
```

The new suite covers: no archive, an empty archive and a half-built archive object; newest-first order; `n` limiting rows
without touching the counts; `n = 0`; the default of eight; a living id skipped without disturbing order; a lifespan only
when a birth year exists; kingdom and parent pass-through; `lost` from ring plus dropped; a read leaving the chain
unchanged and unsorted; rows being copies; and a real fixture with twenty recorded deaths read back newest first, every
shown id genuinely dead, `held` equal to the chain, and names taken from the records.

**Environment note, disclosed rather than smoothed over:** the first regression run failed `t_loadorder` on
`acorn … missing` — the workspace does not restore dependencies, and the suite's own fallback path `/tmp/ac` was empty.
`acorn 8.19.0` was installed there (the path the suite already probes), after which the suite passed 5/5. That is a
missing dependency in this environment, not a change in the page or the analysis.

## Browser evidence

Screenshots and per-viewport measurements: `docs/screens/ui-003/` with its README. In short: at 400 × 850 and
1400 × 850 the document width equals the viewport, the panel is 355 px, all eight lost rows render, and no row overflows
its box. The historical-loss footer was exercised by recording 520 deaths through `recordDeath` (the archive holds 256,
discards 276), because natural turnover cannot reach the ring's capacity in a short run; that is disclosed in the README.

**Page gate: not run.** This environment can show the page but has no timing harness; the images are evidence of a state,
never a gate.

## What this deliberately does not do

It does not say why a line died. Animal extinction writes a ledger entry with a cause (`sim.js:3828`); plant and fungus
extinctions only call `recordDeath` (`sim.js:4354`, `4479`, `4652`, `4795`; `4204`, `4310`, `4334`). That asymmetry is
the next proposal, and it is not started.
