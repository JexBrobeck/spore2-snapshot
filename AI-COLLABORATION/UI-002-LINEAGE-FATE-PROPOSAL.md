# UI-002 — proposal: what became of a lineage

For review. **No implementation until this is approved.** The death archive stays frozen at `b7f9236`; nothing here changes
it, the simulation, RNG, save format or `SAVE_VERSION` (still `2`).

---

## 1. The one deviation the specification forces, stated first

`UI-001-P2-SPEC-FINAL.md` §8 derives its states from `histNames`, `nameLost` and `namesDropped`. **Those do not exist in
the code.** `histShape` was never implemented (it is separate, unauthorised work), so the fate feature cannot use them.

What the code does have, and what this proposal uses, is the archive itself:

| Source | In code | Meaning |
| --- | --- | --- |
| `P.species`, `P.fungi`, `P.animals` | yes | the lineage is **alive now** |
| `P.deadLines.chain` | yes (`sim.js`) | its **death record is held** |
| `P.deadLines.tomb` | yes (`sim.js`) | its **death record was discarded** |
| `P.deadLines.tombDropped`, `.dropped` | yes | **something** was lost, but we cannot say what |
| `P.deadLines` absent | yes (older saves) | **no archive at all** in this world |

Consequence, and the reason the director's caveat is built into the design rather than bolted on: for a lineage that is
absent from everything, the ring can support "a record was lost and this may be it" or "no record is kept" — **it can never
support "this lineage never existed."** The archive began when the build that wrote this save ran; a world loaded from an
older save has no record of anything that died before it.

So the fifth state is **`unrecorded`**, and its sentence says so plainly. The name is deliberate: not *never recorded*,
which would be a claim about the lineage, but *unrecorded*, which is a claim about our data.

## 2. The five states, exactly

`fate(P, id)` returns data only — no DOM, no mutation. Order matters; the first match wins.

| # | State | Test | `sentence` (exact) |
| --- | --- | --- | --- |
| 1 | `alive` | `id` is in `species`, `fungi` or `animals` | `"<name> lives now."` |
| 2 | `held` | an entry with this `id` is in `chain` | `"<name> died in year <died>; its death record is held."` |
| 3 | `lost` | `id` appears in `tomb` (and not in `chain`) | `"<name> died, and its death record was discarded when the archive overflowed; what became of it is no longer known."` |
| 4 | `unknown` | absent everywhere, and `tombDropped > 0` (or `dropped > 0`) | `"There is no surviving evidence of what became of <name>."` |
| 5 | `unrecorded` | absent everywhere, no loss recorded, **or** no archive at all | `"No record of <name> is kept. That is not evidence that it never existed."` |

States 4 and 5 are the pair that must never be collapsed: 4 means **we lost a record that existed**, 5 means **we have no
record, and cannot say why**. A world with no `deadLines` at all yields 5 for every absent id, never 4 — there is no loss
evidence to point to.

Returned shape:

```
{ id, kind: 'plant'|'fungus'|'animal'|null, name, state,
  alive: bool, archive: bool,          // is there an archive in this world at all
  chain: { name, kind, born, died, parent, parentName, group } | null,
  tomb: bool, dropped, tombDropped,
  sentence }
```

`name`: from the chain entry when held, else from the living lineage, else the `parentName` a living descendant still
carries (build-108 `Chronicle` already does this), else `"a lineage of this world"`. No name is ever invented.

## 3. Where it appears

The Lineages panel (`index.html:332`, `#lin`) gains one block at its top for **the marked line** — the same `P.markLine`
the Chronicle already follows (`chronicle.js:76`). If no line is marked, the block shows the same five states as a legend
and says how to mark one. It does not add a new panel, a new tab, or a new interaction, and it does not touch the map.

## 4. Tests — `tests/t_lineage_fate.js`

Construction, all on fixture worlds in memory (nothing written):

| Case | How it is built | Asserts |
| --- | --- | --- |
| alive | pick a living id from `species` | state `alive`; `chain` null; sentence exact |
| held | `P.recordDeath(stub, 'plant')`, then `fate` | state `held`; `chain.died` equals the world year; sentence exact |
| lost | record 300 deaths so the chain overflows, then `fate(evicted id)` | state `lost`; id in `tomb`, not in `chain` |
| unknown | one of the above, plus `fate` on an id never seen while `tombDropped > 0` | state `unknown`, **not** `unrecorded` |
| unrecorded (no loss) | fresh fixture, no archive, `fate(999999)` | state `unrecorded`; `archive === false` |
| unrecorded (archive, no loss) | fresh fixture, `deadArchive()` created, `fate(999999)` | state `unrecorded`; `archive === true` |
| living safeguard | after 300 deaths, `fate` on a lineage that is alive | state `alive`, never `lost` or `held` |
| no DOM, no mutation | hash `P.snapshot()` before and after every call | unchanged; the function only reads |
| wording | the five sentences compared literally | exact match with §2 of this proposal |

The last two are the ones that would catch a regression: a fate call that mutates the world, or a sentence that drifts from
what the specification approved.

## 5. Boundaries

**In scope:** `insight.js` (one function), `index.html` (one block in an existing panel), `tests/t_lineage_fate.js`, and
registration in `tests/run.js`.

**Out of scope, explicitly:** the archive (`sim.js` `deadArchive`/`tombWrite`/`recordDeath` untouched), `saves.js`, the
save format, `SAVE_VERSION`, `histShape`, `histNames`/`nameLost`/`namesDropped`, the Evolution lens, the classifier of
specification §8 as a whole, any new counter, any simulation, RNG or identity change.

**Acceptance:** `t_lineage_fate` green; `t_lineage`, `t_tomb`, `t_loadorder`, `t_saves_model` still green; `t_loadorder`
green with the page wiring. **The page gate is not run by this work** and must be recorded as `not run` until someone runs
it in a browser — `GATE-POLICY.md` makes that the recorded state rather than an omission.
