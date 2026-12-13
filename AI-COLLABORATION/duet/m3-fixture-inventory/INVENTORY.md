# M3 fixture inventory at main 21abb50 (SPEC-M3-FIRST-PEOPLE-001 r4 section 7; CLAUDE-R372, DIR-D399)

- Author: duet, developer round. Read-only: no product file changed. The director audits this work.
- Pin: main `21abb50b13cd59fc2c147c20161c0e650763c529`, clean worktree (env.txt).
- Runtime: Node v24.23.0 (the tier's version), npm package `node`, binary sha256 in env.txt. Host: duet's cloud Linux VM. This is a model run in Node, not a browser run and not a qualified run.
- Method: `m3inv.js`, the method of the director's `evidence/a5-prep-9662134/a5prep.js` (P-A5 r2 Part 1): whole completed steps as `planet.step()` takes them; no flushYear, no teach(), no acceleration, no edited knowledge, no switch changed; cap 300 years (14,400 steps). It keeps going past the first new skill to the first in the spec chain and the first healers advance.
- Reproducibility: two independent processes per fixture, each from a fresh load (`run.sh`). In all three, run 1 and run 2 give the same advances, step counts, initial and final fingerprints and final Saves hash. All exits 0 (exits.txt).
- Agreement with Part 1 on 9662134: the same first advances at the same step counts (settled writing 12,198; realms healers 5,867; mature healers 5,000).

## Summary table

| Field | settled | realms | mature |
|---|---|---|---|
| Fixture sha256 | `ae99642469465…dfa1961` | `43539b9b29969…fd8d65e` | `a2649aaedbe24…af2bd6` |
| Recipe | seed 4242, "seeded people: Gripper" | see fixture json | see fixture json |
| Clock at load (year, step_) | y45, 2180 | y1542, 74036 | y148, 7124 |
| Geological pace (`p.p.geo`), geoYears, yearStep | 0, 0, 1 | 0, 0, 1 | 0, 0, 1 |
| Peoples with skills (lineage id) | Gripper (16) | Woolback (14), Gripper (16) | Gripper (16) |
| Known skills, quality | 9 skills at q 0.8, all recorded y41: tools, shelter, fire, language, cooking, clothing, pottery, farming, herding | same 9 at q 0.8, y41, for both peoples | same 9 at q 0.8, y41 |
| Learning target at load | tools, prog 0.0000877 (tools already known) | both: tools (known), prog 0.0188 / 0.0252 | tools (known), prog 0.00085 |
| First target the model picks after load | wheel, at step 53 (y46) | Woolback writing at step 105; Gripper healers at step 200 (y1546), prog 0.0123 | writing, at step 392 (y156) |
| culture.check, chain | tools, fire, pottery known; healers ok | same, both peoples | same |
| Ledger record of the last advance before load | none: the fixture carries no ledger (n 0) | none: ledger n 53, no `learned` entry | none: no ledger (n 0) |
| Last advance before load (skill record only) | y41, seeded | y41, seeded | y41, seeded |
| Cast alive / cap 14 per lineage | 2 (elder, maker) | Woolback 6; Gripper 14 (at cap) | 5 |
| Kept lives active / cap 4 per planet | 0 / 4, lifeSeq 0 | 0 / 4, lifeSeq 0 | 0 / 4, lifeSeq 0 |
| Settlements, recorded houses (`homes`) | 3 seats: 6, 6, 0 | Woolback 4 seats (7 to 9); Gripper 13 seats (10 to 12) | 9 seats, 11 each |
| Works (levels per seat) | in the run JSON, per seat | in the run JSON, per seat | in the run JSON, per seat |
| First new skill after load | Gripper writing, y299, step 12,198 | Gripper healers, y1664, step 5,867 | Gripper healers, y252, step 5,000 |
| First spec-chain advance (tools, fire, pottery) | none possible: all three known | none possible | none possible |
| First healers advance (after language) | none in 300 years | step 5,867 | step 5,000 |
| Ledger record of that advance | id 902, "The Gripper learned writing", q 0.32 | id 616, "The Gripper learned healers", first worked out by Feihka of the house of Dovoa, q 0.32 | id 247, "The Gripper learned healers", first worked out by Dichihei of the house of Yeigan, q 0.32 |
| Steps per second needed for 1,200 s | 10.2 (not a chain advance) | 4.89 | 4.17 |

Caps are read from the source at the pin: cast 14 per lineage (persons.js:499), kept lives 4 active per planet (lives.js:18), 380 houses per settlement (buildings.js:20), ledger 3,000 entries and 200 years for minor kinds (ledger.js:18).

## Which fixture qualifies

- **No fixture can show the spec chain tools, fire, pottery.** All three are seeded with the three skills known since y41, so no advance in that chain exists to witness. Section 7 says to choose another real advancement.
- **The real alternative chain is healers (after language),** the one M3-READY-01 used. On the model's own rules:
  - **mature:** healers at step 5,000 (y252). Fewest steps, and needs 4.17 completed steps per second over the 20-minute window.
  - **realms:** healers at step 5,867 (y1664). Needs 4.89 per second.
  - **settled:** no healers advance in 300 years; its first advance, writing, is not in a chain and needs 10.2 per second.
- **mature is the candidate.** Whether it qualifies inside the playable window depends on the page's completed steps per second at one permitted speed in both layouts. That is P-A5 r2 Part 2, a qualified page run on the frozen pin, which duet has not run. No page rate is on record yet.

## Observations for the director

1. **The learning target at load is a known skill in every fixture.** Each people's `learning` is tools, which they already know; it stays until the model's ten-year reselection replaces it (steps 53 to 392 above). A knowledge view built per section 5.4 would show "developing: tools" for a known skill until then. Suggest the M3 view reads a target that is already known as "no active target" rather than as developing.
2. **No fixture holds a ledger record for any skill it knows.** The nine seeded skills have only their y41 skill records. A Why? on a seeded skill has no ledger link to resolve to; per section 5.5 it should say the history is not retained, never point at a newer event.
3. **Seat `size` repeats across a lineage.** Every seat of a lineage carries the same `size` at load (settled 74, 74, 0; realms Woolback 349, Gripper 488; mature 420), while households differ. The inventory reports it as recorded; the town view should not read it as a per-seat population without checking SETTLE.

## Files

- `m3inv.js`, `target.js`, `run.sh`: the scripts.
- `settled|realms|mature-run1|run2.json`: one JSON line per run, every field above, plus all advances to the cap and the state at the first spec-chain advance where one exists.
- `*-target.json`: the first reselected learning target per people.
- `env.txt`, `exits.txt`, `EVIDENCE-SHA256SUMS`.

## To rerun on the owner's PC

From a clone at `21abb50`, run `bash run.sh <path to node 24.23.0> <path to the clone> 300` in this folder. The run JSON holds wall times, so compare `firstAdvance`, `advances`, `stepsTaken`, `fpInitial`, `fpFinal` and `hashFinal` rather than file hashes.
