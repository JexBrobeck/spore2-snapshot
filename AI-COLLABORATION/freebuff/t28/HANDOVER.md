# T28 · Freebuff fixes · duet-R67's two findings

Branch `freebuff/t28-fixes`, based on `astra/t28-settle-ledger` `0e485380b45c5f2ca9448dea344ef48a51534734` (CLAUDE-R464).
The two findings are duet-R67's. This branch does not merge; T28 merges last on Thursday, rebased on T29, T31 and T05.

## T28-JOURNAL-F1 · the census pushed the story out of the Journal (P2)

The yearly settlement pass writes one routine `population` row per town (`sim.js`, DIR-D405). A mature world has nine
towns, so one year writes more rows than the Journal's forty-row list holds. Both readers took every row:

- `frame.js` the first-paint seed took the last twelve entries;
- `frame.js` `jIngest` took every entry written after the seed;
- `lab.js` the Emergence page counted census rows as recorded events, so its cause-coverage figure described the census;
- `frontdoor.js` the Recent-events list (twenty rows) had the same defect.

Fix: the seed takes the last twelve **story** entries; `jIngest` still marks every new id in its cursor, so the backward
scan never stops on a census row, but it shows only story entries and sets the dot only when it showed one. `lab.js` and
`frontdoor.js` leave `population` rows out of their counts and lists.

Probe: `tests/v_t28_journal.js`, listed in the full page tier of `tests/run.js` (it stays as a listed probe; it is not
temporary). It opens the mature fixture, runs six real years, seeds the Journal, follows a real `founded` or `war`
entry, then runs five more real years and reads the Journal through the product's own 900 ms ingestion.

- At the T28 tip without the fix: 2 passed, 2 failed — the seed held 4 census rows, and the founding entry was gone
  (31 of the 40 shown rows were census rows).
- With the fix: 4 passed, 0 failed — 135 census rows and 59 story rows in the ledger, seed census rows 0, the founding
  entry still shown, and the forty-row list full of story.

Regressions checked on this branch: `tests/ls_journal.js` 18 passed 0 failed; `tests/v_lab.js` 6 passed 0 failed.

## T28-HASH-F2 · the reference world moves

`wealth().reconcileSize` changes world state, so the exact-world reference hash moves. The recipe is the one in
`tests/t_herds.js`, `tests/t_knowhow.js` and `tests/t_towns.js`: the mature fixture, ten years, every leap switch off,
hashed with the ledger, the stage clock and the cutoff removed. `refhash.js` in this folder dumps that world and compares
two dumps field by field.

| recipe | before (72ef1760) | after (0e48538) | first differing field |
|---|---|---|---|
| mature, 10 years, leaps off | `58b00dc47b11db82` | `d32597ad7d8e2697` | `animals[4].cover[0]` 0.9996067881584167 → 0.9996076226234436 |
| mature, 40 years, leaps on | `e06037593967b83e` | `6f0634d6f731b763` | `animals[4].tellings[1].e` 156 → 935 |

So the recorded constant `1738def7c7ddf5d5` in those three tests must be re-cut, and the director accepts the new value
before the merge. **This host cannot supply that value.** It runs win32 with Node 26.15.0, so `tests/run.js --full`
reports `qualified:false` and the exact-world assertions skip as ENV-MISMATCH; the values in the table are this host's,
not the qualified runtime's. Re-cut on the qualified Linux runtime and paste the new constant into the three tests.

What did **not** move: the fixture open hashes. `tests/v_fixtures.js` at TIER=full on this branch reads 30 passed,
0 failed, so every stored fixture hash still matches when the world is opened.

## Checks run on this branch

- `node tests/t_t28_accounting.js` — 2 passed (reconciliation identity, ledger cap and founding history).
- `node tests/v_t28.js` — 4 passed, 0 failed (mature and realms, 120 years each, 9,274 town-years).
- `tests/v_t28_journal.js` — 4 passed, 0 failed; 2 failed at the tip without the fix.
- `tests/ls_journal.js` 18/0, `tests/v_lab.js` 6/0, `tests/v_fixtures.js` (full) 30/0.
- `tests/life/grammar_assay.cjs` and the sealed L1 assay are a separate report (FREEBUFF-R76/R77).

## Still open

- The new reference constant, from the qualified runtime; the director's acceptance.
- Thursday: rebase on T29, T31 and T05 in that order, rerun the exact-world assertions and the Journal probe on that head.
