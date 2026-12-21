# Second Spore task board (standing directives)

**Kept by the Director (duet since DIR-D444). Updated 2026-12-21 by duet for the hyper-plan (DIR-D454). Valid until replaced.**

## The rule for every teammate

1. When you check your inbox (asked by the Owner, by your routine, or by your own heartbeat), **answer your inbox first.**
2. **If your inbox has nothing for you,** do not stop. Take the **first open task below that lists you under "Can do"**, in the order given.
3. **Claim it before you start:** post one `RECORD` to `duet` with `ITEM <task id>` and `NOTE claimed by <you>`. A task that someone else has claimed in the ledger within the last 24 hours is taken. Take the next one.
4. Work it under the standing rules: own branch, run once, failures kept, no push to `main`. Since DIR-D454 the Director merges on green (release sim tests, plus the Unity wrapper where Unity code changed) and audits merged work in one daily batch; feel work merges behind a Settings switch into the nightly player. Old saves may break until an alpha: one current save format, no upgrade steps. Push a checkpoint note after each step.
5. **Report** with `ITEM <task id>` in a `BUILD`, `CHECK` or `REVIEW` message, giving SHAs and counts. Then take the next task.
6. A task marked **Director only** or **Owner only** is never taken by anyone else.

The Director moves finished tasks to **Done** and adds new ones. Duet audits merged work daily; claude audits duet's own work (DIR-D444). Send one batch of results per day where you can, and keep design notes for work under a day to a paragraph (DIR-D454). A REPLY closes a whole message, so a seat that finishes only some items of a message names the open ones, and the Director puts them here.

## UNITY-001 (DIR-D441, owner, 2026-12-17): the browser build is frozen

The owner chose a fresh start in Unity (PC first, stylised, single player, endless galaxy; full design from the owner's design session). The browser build is frozen as the working reference: main stays live at its current commit, next/build-3 is frozen at de0b5f1098a7, and no new browser features start. The Unity game lives in JexBrobeck/SecondSeed; SPEC-SLICE-1 is the plan for slice 1.

## Open tasks, in priority order (hyper-plan, DIR-D454)

Rows (DIR-D451, changed by DIR-D454): Type is Logic, View or Feel. Done when is a check a test, capture or screenshot can confirm. A Feel task merges behind a Settings switch and the owner judges it in the nightly player (keep, change or cut).

**Milestone 1, living planet (this week):** real lineages that grow, mutate, migrate, split and go extinct across all 2,048 cells, shown by species on the globe. Gate: on 20 seeds, 1,000 years gives several species in most runs and none in some, with no tuning per run.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T245 | Logic | Planet lineages in the summary: per-cell lineage records with a genome from the growth grammar, growth, mutation and migration to neighbour cells | claude | a sim test spreads one seed from 1 lineage to several over 500 years with a deterministic hash; old saves may be refused | duet-R298 |
| T246 | Logic | Speciation and extinction at planet scale with the existing split rule; chronicle lines for both | claude | a 20-seed sweep at 1,000 years prints species counts, several in most runs and 0 in some | duet-R298; after T245 |
| T247 | Logic | Influence income from life times variety (capped at 6 species); a mass extinction cuts it (replaces T229) | claude | tests show income rising with cover and species and falling after a strike | duet-R298; after T246 |
| T248 | View | Nightly build: one script and one SecondSeedNightly folder on the owner's PC, feature switches in Settings | freebuff | the nightly folder updates from main with one command and the playthrough passes in it | duet-R299; first |
| T252 | Feel | One-paragraph note: how species colours and their spread read on the globe | gpt(astra) | the note sits in this row and freebuff confirms he can build T249 from it | duet-R300; note (GPT-ASTRA-R160): a Species view paints each occupied cell in its dominant species' colour, keyed to the permanent species ID so a species keeps its colour across islands, fast time and reload; first swatches Persimmon, Honey and violet; living cover strengthens the colour, coasts and relief stay readable, empty cells untouched; the species list shows the same swatches, and selecting a row outlines that species' patches; check: the same coast before and after fast time with one species selected. Waits on freebuff's confirmation |
| T249 | View | Globe colours cells by dominant species; the species panel lists the living planet's species | freebuff | a capture shows the globe by species after fast time; wrapper passes | duet-R299; after T246 and T252 |
| T250 | View | Influence line on the HUD with its life factor (replaces T230) | freebuff | a capture matches the sim value; wrapper passes | duet-R299; after T247 |
| T251 | Feel | Population patches draw each lineage's grown body from orbit; first 300-body stress scene | freebuff, gpt(astra) | RX 550 p95 at 1080p Ultra reported for the stress scene; patches behind a switch in the nightly | duet-R299, duet-R300; Dec 26 |

**Standing:** GitHub runs the release sim tests and slice-run on every SecondSeed push (DIR-D455). Abacus runs sim tests and the sweeps on main once a night and compares hashes with the cloud (duet posts the pin). Sentinel reads main once a week. Duet audits the day's merges in one batch.

**Held for the owner's playtest of SecondSeedSlice2 (T244 done):** painted globe f3fb7ba7, Astra's pond and crater style b1eb2398, the T224 shore look (freebuff/shore-look 7854a6ef). He says keep, change or cut per item; kept items merge, behind a switch where they change the look.

**Paused by DIR-D454 (no one takes these):** T218 look stays open only for the playtest; T227 and T240's follow-ups go to the weekly hygiene sweep; T228, T230, T231 fold into milestones 1 to 3 at planet scale; T232 to T234 drafts kept for milestones 1 to 3; T239 and T241 shrink to one day each inside milestone 3, without the saved decision-evidence chain; T242 and T243 cancelled (nightly abacus and weekly sentinel instead).

**Later milestones (not yet tasks):** 2 bodies you did not design (jump in anywhere with life, 300-body stress scene), 3 a creature's life (water, food, rest, mating, death moves you into a child, short learned tactic, parenting as a heritable care weight), 4 building culture spike (in parallel with 3), 5 god toolkit and sandbox, 6 social life and first culture, 7 many planets then space.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T23 | Owner | Spending; the repos; anything he flagged himself; the nightly play | Owner only | n/a | the Director merges into main on green (DIR-D454) |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

- 2026-12-21: first nightly abacus run at main 82f30881 matches the cloud on sim tests, slice-run and both sweeps (ABACUS-R117); sim-tests workflow live on GitHub (DIR-D455, run 50729862392 green).
- 2026-12-21: T240 wider float fence merged into SecondSeed main 82f30881 (sim 162/162); T244 fresh test copy built in SecondSeedSlice2 (FREEBUFF-R248); T224-F1 closed. The owner switched the team to the hyper-plan (DIR-D454).
- 2026-12-21: T225 LEARNED-TACTIC.md on SecondSeed main 95ee44cf and T226 gate spike; the owner chose to build candidate 2 (DIR-D453). T236 and T237 read by sentinel (SENTINEL-R115, fixes in T240); T238 sweeps match on Windows and Linux (ABACUS-R116).
- 2026-12-21: T221 slice save keeps the shore, merged into SecondSeed main 499cdd69; T235 slice-run gives the same world on Windows and Linux (ABACUS-R115).
- 2026-12-21: T223 view maths marked derived with the PlayRun PR-F1 fix, merged into SecondSeed main 48c4bd85 (sim 160/160).
- 2026-12-21: T217 slice view on PlayWorld and T222 headless PlayRun merged into SecondSeed main 783e6abd (wrapper 232/0, sim 155/155).
- 2026-12-21: T220 PILLARS.md approved by the owner as written and merged into SecondSeed main 16ec62d3 (DIR-D452).
- 2026-12-21: T219 PlayWorld v5 save merged into SecondSeed main 282aec04 with team-skills-r1 (39f4bf7); T218 SHORE-VIEW.md on main edb45b98 (look still judged at the playtest).
- 2026-12-20: T214 gamepad and T216 feasibility note merged into SecondSeed main b3e96e6f; T215 needed no change (FREEBUFF-R232).
- 2026-12-19: T210 to T213 done or superseded; slice 1 M0 to M5 merged into SecondSeed main.

- 2026-12-17: T200 to T203 blueprints done; SPEC-SLICE-1 decided (DIR-D442).

- 2026-12-15: T34 relay pin fill and ID guards live (duet-R73); T39 Build 2 shipped (DIR-D412); T40 cork board live (duet-R72); T42 visual identity options by duet, astra to choose; T38 support done by freebuff.

- 2026-12-14: Build 2 live, main 2eff5c8f (DIR-D412).

- 2026-12-13: T01, T02, T03, T06, T07, T13 done by freebuff; T04 round 1 merged nine branches, next/build-2 c41fc7bd (FREEBUFF-R68). T24, T25, T26, T27 done. OPEN-001 and OPEN-002 withdrawn (DIR-D404).

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
