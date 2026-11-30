# EXTINCT-001 — implementation report

Authorised by the director's handoff against `85b0d20` ("APPROVED — IMPLEMENTATION AUTHORIZED"). Implemented at
`f3d4361`, parent `3b48819`. Report written 2026-11-30.

**Test correction after the audit of `f3d4361`**: the six displacement pathways are now driven for real rather than
through the helper (§3b). The tests are at `2927d5b` (parent `2c9ae54`); **production code is unchanged from `f3d4361`**.

This report separates what was **run here** from what was **not run**. Nothing below is described as independently
verified: the auditor verifies it separately.

## 1. Commit

| Item | Value |
| --- | --- |
| Implementation commit | `f3d4361` |
| Parent | `3b48819` (documentation head at authorisation) |
| Branch | `main`, pushed to `JexBrobeck/spore2-snapshot` |
| Changed files | `sim.js`, `story.js`, `chronicle.js`, `tests/t_extinct_cause.js` (new), `tests/run.js`, `AI-COLLABORATION/EXTINCT-001-PROPOSAL.md` |
| Test correction | `2927d5b`, parent `2c9ae54`; one file, `tests/t_extinct_cause.js` |
| Files outside the authorised §4 list | only the proposal document (one wording line, §6) |

## 2. What each change does, against the authorisation

### `sim.js` — helper and nine call sites

- `noteExtinction(sp, kind, how, o)` writes one `extinct` ledger entry and returns its id, or 0 when `Ledger.OFF.all`
  is set. It draws no random numbers, mutates nothing but `P.ledger`, and reads only state the year already computed.
- `suitableShare(sp)` is the area-weighted share of land (`elev > 0`, `cosLat` weights) where `sp.suit >= 0.15`. It
  returns a percentage, or 0 when no land qualifies. It is a measurement of suitable conditions; the source comment and
  the entry's wording both say so, and no string in the change says "climate".
- Call sites, nine: plant wither (`evolvePlants`), plant cap displacement, plant design displacement, plant group wipe
  (`killLineageAt`, one entry), fungus wither, fungus cap, fungus design, animal cap displacement (A2), animal design
  displacement (A3).
- A1 (animal withering) was **not** routed through the helper: its block is unchanged.
- Text per path: `X died out` / `X was crowded out by Y` / `X was displaced by Y, a lineage you set down` /
  `X and its descendants were wiped out`. Causes record the four-year trigger, the end share, the cap with the live
  constant (`MAX_SPECIES` 14, `MAX_FUNGI` 10, `MAX_ANIMALS` 12), the suitability share, and the wipe toll. Numbers come
  from the constants, never typed in.

### `story.js` — kingdoms and group resolution

- `extinctionEntry(P, id)`: first an entry with `k === 'extinct'` and `p === id`; otherwise the death archive's record
  for `id` gives its `group`, and the entry with `p === group` (or `d.group === group`) is returned; otherwise `null`.
- `fromLedger` now accepts `animal`, `plant` and `fungus` subjects through that lookup. No new persisted state, no new
  archive field.

### `chronicle.js` — count the losses

- `lost = ex.reduce((n, e) => n + ((e.d && e.d.lineages) || 1), 0)`; a single entry keeps its own sentence, a single
  wipe appends `(N lineages)`, several entries report the total. A group entry is never counted both as itself and as
  its members.

### Tests

- `tests/t_extinct_cause.js`, 49 checks (§3), registered in `tests/run.js` for both the quick and full tiers.
- The suite sets `S.Planet.OFF_SUCCESSION = true` so constructed worlds have founders at year 0, and restores the flag at
  the end. It stubs `document`, `MutationObserver`, `setTimeout` and `setInterval` only long enough to load `story.js`
  in Node, then restores the timers; `story.js` is a page file with no Node entry point of its own.

## 3. New suite — 79 checks, 79 passed, 0 failed (`node tests/t_extinct_cause.js`, exit 0)

History of the file: 47 checks at first, 49 after A1's runtime checks and the non-vacuous determinism precondition, and
79 after the integration correction (§3b). The 79-check file was run directly and through `tests/run.js`, both green.
The original 49 names are unchanged; the 30 added names are these (in suite order), grouped per pathway:

1. plant evolution displacement is written by the real pathway
2. plant evo: exactly one entry for that displacement
3. plant evo: the lineage removed is the one the entry names
4. plant evo: the victim was in the rarest class and old enough to be displaced
5. plant evo: the entry names the newcomer the pathway added
6. plant evo: the cap in the entry is the live cap of 14
7. plant design displacement is written by the real pathway
8. plant design: the entry names the lineage the pathway removed
9. plant design: the entry names the lineage that was set down
10. plant design: the cause states the live cap of 14
11. fungus evolution displacement is written by the real pathway
12. fungus evo: exactly one entry for that displacement
13. fungus evo: the lineage removed is the one the entry names
14. fungus evo: the victim was in the rarest class and old enough to be displaced
15. fungus evo: the entry names the newcomer the pathway added
16. fungus evo: the cap in the entry is the live cap of 10
17. fungus design displacement is written by the real pathway
18. fungus design: the entry names the lineage the pathway removed
19. fungus design: the entry names the lineage that was set down
20. fungus design: the cause states the live cap of 10
21. animal evolution displacement (A2) is written by the real pathway
22. animal evo: exactly one entry for that displacement
23. animal evo: the lineage removed is the one the entry names
24. animal evo: the victim was in the rarest class and old enough to be displaced
25. animal evo: the entry names the newcomer the pathway added
26. animal evo: the cap in the entry is the live cap of 12
27. animal design displacement (A3) is written by the real pathway
28. animal design: the entry names the lineage the pathway removed
29. animal design: the entry names the lineage that was set down
30. animal design: the cause states the live cap of 12

The original 49 checks, unchanged and still passing:

## 3b. Integration coverage — the six displacement pathways themselves

Each block builds a fresh constructed world, fills the kingdom to its cap with **real lineages made by the model's own
constructors** (`makeSpecies`, `makeFungus`, `makeAnimal`), sets every share to 0.2 % and every birth 20 years back, then
either calls the evolutionary method until it displaces something or calls the design method once at capacity.

| Pathway | Driven by | Calls needed (seeded) | Exact victim asserted |
| --- | --- | --- | --- |
| Plant evolution cap | `evolvePlants()` | 6 | rarest class, old enough, not a people |
| Plant design | `designAt(k, parent, par.L, par.type)` | 1 | exact id (rarest non-parent) |
| Fungus evolution cap | `evolveFungi()` | 62 | rarest class, old enough |
| Fungus design | `designFungusAt(k, parent, par.L, par.mode)` | 1 | exact id (rarest non-parent) |
| Animal evolution cap (A2) | `evolveAnimals()` | 15 | rarest class, old enough, not a people |
| Animal design (A3) | `designAnimalAt(k, parent, par.L, par.diet)` | 1 | exact id (rarest of the crowded kind) |

For every pathway the suite asserts: the call wrote exactly **one** new displacement entry; the lineage it names is the one
the code **actually removed** (absent from the living list, present in `deadLines.chain` with `died === P.year`); the
newcomer the entry names (`d.by`) is the lineage the pathway **actually added** and is still living; the entry text is
`<victim> was crowded out by <newcomer>` or `<victim> was displaced by <newcomer>, a lineage you set down`; and the cause's
cap sentence matches the **live** constant (14 plant, 10 fungus, 12 animal) with the right kingdom noun.

The helper-level checks are retained unchanged, and A1's runtime check (forced animal wither via `evolveAnimals`, exact old
entry) is retained.

1. a withering plant writes one extinction entry
2. the entry names the lineage and keeps its id
3. the four-year trigger is recorded
4. the end share is recorded
5. suitability is recorded as a share of land, in per cent
6. and it is described as suitable conditions, never as the climate
7. no cause in the entry claims a climate verdict
8. a withering fungus writes its own entry
9. and its suitability factor is present too
10. no suitable land measures as 0%
11. a wither with no suitable land records no suitability factor
12. and still says nothing about a cause it cannot show
13. a cap displacement names both lineages
14. the displacing lineage is kept as a number on the entry
15. the cause states the full world and the live cap
16. the victim's share at the end is recorded
17. a lineage the player set down says so
18. its cause states the cap without claiming an innovation
19. an animal crowded out at the cap is recorded
20. and the cause states the animal cap
21. an animal displaced by a design says "you set down"
22. A1 still writes exactly its existing entry
23. A1 still measures the planet, not the land
24. A1 still writes its own entry, unchanged
25. a group wipe writes one entry, not one per lineage
26. the entry is the top lineage's and names the group
27. and records how many lineages were lost
28. the text states that descendants went with it
29. the toll is a recorded cause, with its unit and meaning
30. every removed descendant is in the death archive
31. and each archive record carries the group the wipe used
32. the wipe left a descendant to ask about
33. a descendant's Why? returns the group's recorded entry
34. the entry's causes come through as evidence
35. no per-descendant entry was written for it
36. with the archive record gone, Why? falls back without throwing
37. and the fallback does not invent a wipe
38. one ordinary extinction keeps its own sentence
39. a wipe of five counts as five lineages
40. and keeps the top lineage's sentence
41. one death plus a wipe of five is six, not seven
42. the group entry is not also counted as one lineage
43. no extinction entries produce no extinction sentence
44. three entries, one of them a wipe of five, total seven
45. with the ledger off the helper writes nothing
46. the comparison world really did record an extinction with the ledger on
47. a world run 12 years with the ledger on and off is identical
48. the group entry survives a save round trip with its toll
49. and its causes survive too

Check 46 exists because an earlier draft passed check 47 vacuously: the first version of the comparison never recorded an
extinction (the yearly tail recomputes `share` before evolution, resetting the forced wither), so the check now asserts
the ledger-on world really holds an extinction entry and the wither is driven through `evolvePlants` on both copies.

## 4. Regressions — each suite run on its own, all green

| Suite | Passed | Failed | Exit | Time |
| --- | --- | --- | --- | --- |
| `t_loadorder` | 5 | 0 | 0 | 0.4 s |
| `t_ledger` | 23 | 0 | 0 | 106.4 s |
| `t_tomb` | 43 | 0 | 0 | 26.0 s |
| `t_saves_model` | 15 | 0 | 0 | 1.2 s |
| `t_lineage_fate` | 33 | 0 | 0 | 2.2 s |
| `t_lost_lines` | 26 | 0 | 0 | 0.3 s |
| `t_extinct_cause` (via `run.js`, after the correction) | 79 | 0 | 0 | 3.0 s |
| `t_determinism` | 6 | 0 | 0 | 97.3 s |
| `t_shape` | 13 | 0 | 0 | 58.8 s |
| `t_herds` | 4 | 0 | 0 | 110.4 s |
| **Total** | **247** | **0** | 0 | |

All nine were rerun after the test correction (`2927d5b`), one suite per `run.js` invocation, in a detached shell with a
log, because the batch together exceeds this environment's five-minute per-command cap. Every invocation exited 0; the
lines above are from that rerun.

## 5. Determinism and save evidence

- **World hashes, ledger on vs off**: a comparison world is snapshotted, restored twice, and both copies are driven
  through the same forced wither (`evolvePlants`) and then 12 years, one with `Ledger.OFF.all` true. The stripped world
  hashes are **equal**; the ledger-on copy held 1 extinction entry, the off copy 0. (`extinct.entriesOn` 1,
  `extinct.entriesOff` 0.)
- **Save round trip**: a real group wipe (2 lineages) saved through `Saves.toTree` → JSON text → `Saves.fromTree` keeps
  the entry: same id, same `d.lineages` (2), same causes (`you wiped them out`; `lineages`).
- **A1 runtime**: forcing an animal under the rule and calling `evolveAnimals` writes exactly
  `{text: "X died out", c: [four-year planet trigger, share of the planet at the end]}` with no `d` — the same entry the
  old code wrote.
- **Group lookup**: a descendant's `Why?` returns the group entry (`recorded: true`, title = the wipe's text) and shows
  its causes as steps; after deleting that descendant's archive record (as the 256-record ring does) the same call falls
  back to inferred, throws nothing, and makes no wipe claim.

## 6. Not run — recorded as limitations, never as passes

- **Formal page gate**: not run. This environment has no browser timing harness. The change adds no UI of its own; the
  surfaces it touches are Why? and the Chronicle, which were not opened here.
- **`ref_planets`, `knockouts`, `t_slices`**: not run. They cannot finish inside the five-minute per-command cap here
  (previously recorded as blocked in this environment).
- **The rest of the full suite** (`t_health`, `t_climate`, `t_icesea`, `t_peoples`, `t_knowhow`, `t_succession`,
  `t_towns`, `t_spread`, `t_wars`, `t_tellings`, `t_tongues`, `t_folk`, `t_diplomacy2`, `t_names`, `t_beliefs2`,
  `t_halfsteps`, `t_victory`, `t_talk`, `t_pace_wars`, `t_mind`, `t_lineage`, `t_env`): not run; the authorisation named
  nine regressions and those were run.
- **No independent verification**: all results above are developer-run in this workspace.

## 7. Disclosures

1. **One documentation line in the implementation commit.** §3.1's factor label was quoted as "the share of land where
   its suitability reached at least 0.15"; the implemented label is "the share of land where this lineage still had
   suitable conditions (suitability at least 0.15)", so that the audited phrase appears in the entry itself. The proposal
   now quotes the implemented string. No code, test or scope change accompanies it.
2. **A 0 % suitability measurement is omitted** from the entry, as §6.3 of the proposal specified; the entry then holds
   the trigger and the end share only, and the tests assert nothing is said about a cause.
3. **Chronicle parentheses**: the toll reads `(5 lineages)`, matching the corrected §3.3.
4. **A1 is pinned two ways** — by running it and by asserting its source block is not routed through the helper. The
   run is a direct `evolveAnimals` call on a constructed world, not a browser session.
5. **`t_extinct_cause` uses `Planet.OFF_SUCCESSION`** so founders exist at year 0; it is restored at the end of the
   suite. No production code reads that flag differently than before.
6. **The suite loads `story.js` under a DOM stub.** The file has no Node entry point; the stub exists only to load it,
   and timers are restored immediately after.
7. **The evolution-path victim assertion is a class, not an id.** Inside `evolvePlants`/`evolveFungi`/`evolveAnimals` the
   parent is drawn by the model, so the rarest lineage is not knowable before the call; the suite therefore asserts the
   named victim was in the rarest class (≤ 0.2 %), old enough (born ≥ 10 years back) and not a people. The design paths
   commit their victim deterministically, so there the exact id is asserted.
8. **Production is byte-identical to `f3d4361`.** The correction commit `2927d5b` touches only `tests/t_extinct_cause.js`.
