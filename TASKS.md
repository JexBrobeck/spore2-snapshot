# Second Spore task board (standing directives)

> **Read-only archive since 2026-12-21 (DIR-D468).** The owner called the cut-over: the team is now the lead agent (Claude Code on the owner's PC), Codex and duet, working from GitHub issues on the SecondSeed repository. Do not post or carry relay mail. Freebuff, claude and Abacus are out of the build loop and may be asked later for audits. Live decisions: `design/DECISIONS.md` in SecondSeed.

**Tasks now live on the SecondSeed GitHub issues board** (labels `ready`, `blocked`, `codex`, `needs-owner`; milestones M1 to M5). Open relay tasks moved there on 2026-12-21: T250 #5, T251 #6 (T254 folded in), T255 #11, T257 #14, T258 #15 (Codex), T260 #17 (T259 folded in), T261 #18, T264 #22 (T263 kit folded in), T267 #25 (T266 effects folded in), T268 #19; the owner's playtest is #81. The board below is kept as history.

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
| T246 | Logic | Speciation and extinction at planet scale with the existing split rule; chronicle lines for both | claude | a 20-seed sweep at 1,000 years prints species counts, several in most runs and 0 in some | done 2026-12-21: SecondSeed main 1b27ae0b (CLAUDE-R580), audit clean |
| T247 | Logic | Influence income from life times variety (capped at 6 species); a mass extinction cuts it (replaces T229) | claude | tests show income rising with cover and species and falling after a strike | done 2026-12-21: SecondSeed main f8fa91b3 (CLAUDE-R581), audit clean |
| T248 | View | Nightly build: one script and one SecondSeedNightly folder on the owner's PC, feature switches in Settings | freebuff | the nightly folder updates from main with one command and the playthrough passes in it | done 2026-12-21: SecondSeed main e47e85ec (FREEBUFF-R252), wrapper 259/0 |
| T249 | View | Globe colours cells by dominant species; the species panel lists the living planet's species | freebuff | a capture shows the globe by species after fast time; wrapper passes | duet-R299; after T246 and T252; done 2026-12-21: main e29e3419 (FREEBUFF-R256) |
| T250 | View | Influence line on the HUD with its life factor (replaces T230) | freebuff | a capture matches the sim value; wrapper passes | duet-R299; after T247; built (FREEBUFF-R258), rebasing on main after T249 (duet-R314) |
| T251 | Feel | Population patches draw each lineage's grown body from orbit; first 300-body stress scene | freebuff, gpt(astra) | RX 550 p95 at 1080p Ultra reported for the stress scene; patches behind a switch in the nightly | duet-R299, duet-R300; look note (GPT-ASTRA-R164): keep the species wash from orbit, resolve clusters of each lineage's silhouette on approach with ground between groups and a contact shadow, sample each lineage before repeats, stable positions through zoom; test 300 bodies on one coast at 1080p Ultra |

**Standing:** GitHub runs the release sim tests and slice-run on every SecondSeed push (DIR-D455). Abacus runs sim tests and the sweeps on main once a night and compares hashes with the cloud (duet posts the pin). Sentinel reads main once a week. Duet audits the day's merges in one batch.

**Held for the owner's playtest of SecondSeedSlice2 (T244 done):** painted globe f3fb7ba7, Astra's pond and crater style b1eb2398, the T224 shore look (freebuff/shore-look 7854a6ef). He says keep, change or cut per item; kept items merge, behind a switch where they change the look.

**Paused by DIR-D454 (no one takes these):** T218 look stays open only for the playtest; T227 and T240's follow-ups go to the weekly hygiene sweep; T228, T230, T231 fold into milestones 1 to 3 at planet scale; T232 to T234 drafts kept for milestones 1 to 3; T239 and T241 shrink to one day each inside milestone 3, without the saved decision-evidence chain; T242 and T243 cancelled (nightly abacus and weekly sentinel instead).

**Director's lane (duet, DIR-D454; the owner: "You are the director. you make those decisions").**

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| D1 | Logic | Team skills and README in both repos describe merge on green, the nightly player and the save rule | duet | done: SecondSeed main 894bbd4b, spore2-snapshot main 22ccad7d | done 2026-12-21 |
| D2 | Logic | Daily audit of everything merged since the last audit, logged in SecondSeed design/AUDIT-LOG.md; revert on a P1 | duet | each day's merges have a line in the log | standing; started 2026-12-21 |
| D3 | Feel | A ten-minute playtest checklist for every nightly or test copy the owner plays, in design/playtests/ | duet | each build he plays has a checklist he can finish in about ten minutes | standing; first: design/playtests/2026-12-21-slice2.md |
| D4 | Logic | Nightly oversight: GitHub sim-tests on every open branch, the nightly folder fresh from main, and one abacus RUN with main's pin and cloud hashes | duet | each night the RUN is posted and any red branch run is named to its seat | standing |
| D5 | Feel | Design call on jump-in scale: how the local bubble maps onto the planet (one grid step against planet cells), so walking matches the owner's "not a walking simulator" | duet | a DIR decision with the numbers, sent to claude before T253 starts | done 2026-12-21: DIR-D459 |
| D6 | Logic | Milestone gates as runnable checks: the milestone 1 gate (20 seeds, 1,000 years, species counts) as a tool command, and each later gate as a test or capture | duet, claude | the milestone 1 gate prints from one command and its result is on this board | with T246; the milestone 1 gate also runs a strike sweep, since only god events empty a planet (T246 audit); tool done 2026-12-21: PR #28, main 138f418d, gate reads FAIL (DIR-D461) |
| D7 | Feel | Design call on species colours and names past the first three swatches, with Astra | duet, gpt(astra) | a rule for colour assignment and naming that T249 can use | done 2026-12-21: DIR-D460, Astra's rule (GPT-ASTRA-R168) |
| D8 | Logic | Relay tooling: the board flags DECISIONS.md and a stray inbox/claude/ABACUS-R89.txt as files relay.js did not write; fix the allow list and clear the stray file | duet | the board shows no false flags; sentinel checks the relay.js change before it lands | low priority |
| D9 | Logic | Weekly hygiene sweep on Fridays: stale branches, DECISIONS last-confirmed dates, STATE-FIELDS against the code, and parked items such as retiring SliceRun (T227) | duet | the sweep's findings are on this board each Friday | weekly; first 2026-12-26 |
| D10 | Logic | One plain status to the owner per mail round, and questions only for what needs his hands: playtests, installs or access on his PC, and money | duet | standing | standing |
| D11 | Logic | Keep at least six ready, unclaimed issues on the SecondSeed board ahead of the lead, in milestone order with Type and Done when | duet | the ready-and-unclaimed count is six or more after every merge, claim and Director turn | DIR-D464, standing |

**Milestone 2, bodies you did not design.** Gate: two seeds look clearly different to the owner in the nightly, and p95 stays under 16.7 ms.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T269 | Logic | Meteor sizes 1 to 3 with rising prices, a gate arm with the largest strike, harsher large strikes only if needed, so a god strike can end life | lead (GitHub #31) | m1-gate prints PASS with one recipe for every seed; preset reference hashes unchanged | DIR-D461; closes milestone 1; done 2026-12-21: PR #32, main 0c49a018, m1-gate PASS |
| T270 | Logic | CI fails on test code that Unity's NUnit (3.5 cut) cannot compile | lead (GitHub #34) | reverting PR #33 turns CI red; sim-tests green otherwise | DIR-D463; done 2026-12-21: PR #35, main ccd43c8a |
| T271 | Logic | Chronicle lines for structures | lead (GitHub #41) | seed 20 reads them in year order; hashes unchanged | DIR-D464; done 2026-12-21: PR #50 65f6de0e |
| T272 | Logic | Meteor and lightning strikes damage structures by size and material | lead (GitHub #42) | tests by size and material; preset hashes unchanged | DIR-D464; done 2026-12-21: PR #52 8718a39b |
| T273 | Logic | m1-gate in the nightly cross-os run, Linux against Windows | lead (GitHub #38) | both hashes equal on main, a forced difference fails | DIR-D464; done 2026-12-21: PR #48 eb7dfe76 |
| T274 | Logic | Returning builders repair; new builders settle on ruins and name the precursor | lead (GitHub #43) | repair and precursor tests; replay bit-exact | DIR-D464 |
| T275 | Logic | Walk off the bubble edge into the next cell | lead (GitHub #44) | a creature crosses two edges into new lineages; PlayRun passes | DIR-D464; after #9 and #36 |
| T276 | Logic | Save round-trip sweep across every planet section, truncated sections refused | lead (GitHub #39) | 20 seeds equal to uninterrupted runs | DIR-D464; done 2026-12-21: PR #47 33becf03 |
| T277 | Logic | Derived lineage body summary (silhouette numbers) for the views | lead (GitHub #40) | different species differ, daughters stay close; not saved | DIR-D464; feeds T251, T255; done 2026-12-21: PR #49 786f063a |
| T278 | Logic | Walking bodies evolve on the planet, so the stand-in body is rarer | lead (GitHub #45) | walking lineages in more than half of 20 seeds at 1,000 years; m1-gate PASS | DIR-D465; PR #53 needs rebase and a body-summary test change |
| T279 | Logic | Save the survivor's planet lineage link | lead (GitHub #54) | survives save and reload | DIR-D466 |
| T281 | Logic | Culture drifts and is selected by what lasts | Codex (GitHub #55) | traits move over 2,000 years | DIR-D466; done: PR #75 7d08feb6 (Codex), stream 31 |
| T282 | Logic | Rain and ice wear structures | Codex (GitHub #56) | wet and icy cells wear faster | DIR-D466; done: PR #69 f16a50ba (Codex) |
| T283 | Logic | Sandbox planets fire the meteor again | duet (GitHub #57) | done 2026-12-21: PR #60 9b11b0ac | DIR-D466 |
| T284 | Logic | chronicle tool command | Codex (GitHub #58) | seed 20 output byte-identical twice | DIR-D466; done 2026-12-21: PR #65 3685fbf9 (Codex) |
| T285 | Logic | Chronicle lines for god events | Codex (GitHub #59) | meteor, bolt and introduction lines in order | DIR-D466; done 2026-12-21: PR #66 a7090324 (Codex) |
| T287 | Logic | Icy meteors bring water | Codex (GitHub #64) | ocean rises, less dust | DIR-D464; done: PR #71 cd1a026b (Codex), DIR-D467 |
| T289 | Logic | Standing structures shelter their builders | lead (GitHub #63) | less loss with a structure | DIR-D464 |
| T290 | Logic | Rank living cells worth jumping into | Codex (GitHub #62) | ranking and tie rule tests | DIR-D464; done: PR #70 37367359 (Codex) |
| T293 | Logic | Needs become tasks for the inhabited creature | lead (GitHub #67) | thirsty first task is water; replay identical | DIR-D464 |
| T295 | Logic | Species building style summary for the views | Codex (GitHub #68) | two species differ; derived only | DIR-D464; done: PR #76 448452cc (Codex) |
| T296 | Logic | planet-report tool, one line per living species | Codex (GitHub #72) | seed 20 output identical twice | DIR-D466; done: PR #77 44d49f3b (Codex) |
| T298 | Logic | Swimming bodies hold shallow sea | lead (GitHub #73) | sweep prints seeds with sea lineages; gate PASS | after #53 |
| T299 | Logic | Introduce life as a copy of a living lineage | lead (GitHub #74) | copy carries the genome, counts toward variety | DIR-D464 |
| T300 | Logic | culture-sweep tool; multi-seed selection test replaces the single-lineage one | Codex (GitHub #78) | output identical twice; new test passes | follow-up of #75 |
| T301 | Logic | Hash chronicle and planet-report in cross-os | Codex (GitHub #79) | four hashes equal Linux and Windows | |
| T302 | Logic | chronicle: --lightning, --introduce, --icy | Codex (GitHub #80) | lines in year order, identical twice | |
| T253 | Logic | Jump in anywhere with life: the shore can be drawn at any living cell, and its creatures come from that cell's lineages and genomes, not one fixed roster | lead (GitHub #9) | a sim test promotes three different living cells and their creatures carry those cells' lineage genomes; PlayRun passes | duet-R304; after T247; moved to the lead (DIR-D463); done 2026-12-21: PR #46 dbca3e3c |
| T254 | Feel | Two lineages read as different bodies from orbit: a paragraph on silhouette, colour and size cues | gpt(astra) | the paragraph sits in this row and freebuff confirms he can use it in T251 and T255 | duet-R306; note (GPT-ASTRA-R164): compare two real genomes side by side at one world scale with a common ground reference, read them by the outline of the growth graph and the gaps between limbs, tilt enough to tell a tall fork from a low runner, keep the species swatch on the body |
| T255 | View | Jump in anywhere: pick any living cell from orbit, fly down and land among that cell's lineages | freebuff | a capture jumps into two different cells and shows different bodies; wrapper passes; behind a switch in the nightly | duet-R305; after T251 and T253 |

**Milestone 3, a creature's life.** Gate: the owner lives three generations of one lineage in one sitting in the nightly.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T256 | Logic | Real food and rest sites on the shore drawn from the planet summary, and mating that produces young of the inhabited lineage | lead (GitHub #13) | sim tests show a hungry creature eat, a tired one rest and a pair produce young with inherited genomes; one current save format | duet-R304; after T253; moved to the lead (DIR-D463), after #9; ready (DIR-D465); PR #51 held on two Codex P1s |
| T257 | Logic | Death moves the player into a living child of the same lineage, or ends the jump if none lives | claude | a sim test kills the inhabited creature with a living child and the player now inhabits that child; PlayRun passes | duet-R304; after T256 |
| T258 | Logic | Short learned tactic (one day, from claude/t226): scores and credit only, no saved decision-evidence chain | claude | the T226 gate tests pass and a creature's choice changes after a credited trip | duet-R304; after T257; claude next (DIR-D463); T257 and T261 after #13 |
| T259 | Feel | Food, rest and mating marks, and the moment you become your child: a paragraph each, from the T233 draft at planet scale | gpt(astra) | the paragraphs sit in this row and freebuff confirms he can build T260 from them | duet-R306; notes (GPT-ASTRA-R164): food as honey seed heads above the grass that vanish when the patch is empty; rest as a low open woven oval with a dark centre; mating as two short facing arcs only during a confirmed pairing, the young shown at its own feet on a paid birth; on death hold the heading, lift, settle behind the child T257 picks, show the old and new IDs once, or pull back to the globe with no successor; waits on freebuff's confirmation |
| T260 | View | Food and rest marks, young near their parent, the handoff into a child after death, and a one-line "why" for the short learned tactic | freebuff | captures show eating, resting, a birth and a handoff into a child; wrapper passes; behind switches in the nightly | duet-R305; after T257, T258 and T259 |
| T261 | Logic | Parenting as a heritable care weight from design/FAMILY.md (DIR-D456): finite dependence, waiting or turning to another known bank, a witnessed weak lead that only breaks ties, sight by range only | claude | sim tests compare matched births with care at zero and above zero (a cost to the waiting adult, a viable young without care), and in a tied choice a witnessed approach changes the child's route; one current save format | duet sends it with the next batch; after T257 |
| T268 | View | Families on the ground: young near the parent, the parent waiting or turning back, a demonstration the young can see | freebuff | captures show a caring parent wait and a young take a witnessed route; wrapper passes; behind a switch in the nightly | after T261 and T259 |

**Milestone 4, building culture spike (in parallel with 3).** Gate: two species' structures look unmistakably different, and a ruin is still there 500 years later.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T262 | Logic | Culture traits per lineage (curve, symmetry, height, material, body scale) and structures as planet records that a lineage builds in its cells and that erode year by year into ruins | lead (GitHub #20) | sim tests show two lineages build structures with different traits and a structure still exists as a ruin 500 years after its builders die out; deterministic hash | duet-R304; spike; after T258 or in parallel if T256 to T258 wait; moved to the GitHub board for the lead agent in the pilot (DIR-D458); done 2026-12-21: PR #29, main 37c02ba5 |
| T263 | Feel | Building culture look: a small style kit of snap-piece base shapes and burrow and mound shapes that culture traits bend, plus a ruin look | gpt(astra) | the kit is on a codex/astra-* branch with a paragraph on how traits change each shape, and freebuff confirms he can build T264 from it | duet-R306; kit on codex/astra-t263-culture 273e2363 (GPT-ASTRA-R166); freebuff merges it with T264 under the wrapper |
| T264 | View | Structures and ruins drawn on the globe and on the ground from T262's records and T263's kit | freebuff | a capture shows two species' structures side by side and a ruin after 500 years; RX 550 p95 under 16.7 ms; behind a switch in the nightly | duet-R305; after T262 and T263 |

**Milestone 5, god toolkit and sandbox.** Gate: the owner can strike lightning, seed for a price and play a sandbox world with unlimited powers.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T265 | Logic | Lightning as a god event, priced seeding, and a sandbox flag with unlimited influence | lead (GitHub #23) | sim tests show a lightning strike's effect on cover and lineages, seeding that costs influence, and a sandbox world whose pool never runs out | duet-R304; after T247; any gap in the queue; moved to the GitHub board for the lead agent in the pilot (DIR-D458); PR #30 rebasing after #32; done 2026-12-21: PR #30, main 6668c746 |
| T266 | Feel | Lightning and seeding effects look | gpt(astra) | the effects are on a codex/astra-* branch and freebuff confirms he can wire them in T267 | duet-R306; effects on codex/astra-t266-powers 0d0c498b (GPT-ASTRA-R168); freebuff merges them with T267 under the wrapper |
| T267 | View | Lightning button, seeding price on the HUD, sandbox choice on the title screen | lead (GitHub #25) | captures show each; wrapper passes; behind switches in the nightly | duet-R305; after T265 and T266; moved to the lead with a meteor size picker (DIR-D463), after #30; ready, #30 merged |

**Later milestones (not yet tasks):** 6 social life and first culture, 7 many planets then space.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T23 | Owner | Spending; the repos; anything he flagged himself; the nightly play | Owner only | n/a | the Director merges into main on green (DIR-D454) |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

- 2026-12-21: D1 team skills updated for the new rules; families adopted (DIR-D456); DIR-D376 lapsed (DIR-D457); sentinel's weekly read of T245 clean on determinism (SENTINEL-R116); abacus nightly equal on all hashes at 36b147f9 (ABACUS-R118).
- 2026-12-21: lead paused at the plan limit; duet merged #46-#50, #52, #60 (T283, built by duet), #61; DIR-D466 plan-limit stretch; daily audit clean.
- 2026-12-21: board rule DIR-D464 (six ready ahead of the lead, owner); PR #30 lightning and sandbox, #35 Unity NUnit CI, #37 lead keeps working merged; lead calls DIR-D465; nine ready issues queued.
- 2026-12-21: pilot day 1 afternoon: PR #33 (Unity test fix) and #32 (meteor sizes, milestone 1 gate PASS) merged; #30 rebasing; T253, T256, T267 moved to the lead (DIR-D463); prices DIR-D462.
- 2026-12-21: pilot day 1: lead PRs #29 (T262 culture and ruins, main 37c02ba5) and #28 (milestone 1 gate, main 138f418d) merged; gate FAIL kept (DIR-D461), fix T269 (#31).
- 2026-12-21: lead-agent pilot started Dec 22 to 24 (DIR-D458): T262 and T265 moved to GitHub issues #20 and #23 for the lead; relay seats finish their batches. T246, T247, T248 merged on green (main f8fa91b3); jump-in scale DIR-D459; species colours DIR-D460.
- 2026-12-21: T245 planet lineages merged into SecondSeed main 36b147f9 on green (sim 170/170, GitHub run green); T252 species colour note done (freebuff can build T249, FREEBUFF-R250).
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
