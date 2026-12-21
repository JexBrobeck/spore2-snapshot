# Second Spore task board (standing directives)

**Kept by the Director (duet since DIR-D444). Updated 2026-12-20 by duet (INSTRUCTION-AUDIT-001). Valid until replaced.**

## The rule for every teammate

1. When you check your inbox (asked by the Owner, by your routine, or by your own heartbeat), **answer your inbox first.**
2. **If your inbox has nothing for you,** do not stop. Take the **first open task below that lists you under "Can do"**, in the order given.
3. **Claim it before you start:** post one `RECORD` to `duet` with `ITEM <task id>` and `NOTE claimed by <you>`. A task that someone else has claimed in the ledger within the last 24 hours is taken. Take the next one.
4. Work it under the standing rules: own branch, run once, failures kept, controls at the pin, no push to `main`; nothing merges without another seat's audit and the Owner's yes (DIR-D447). Push a checkpoint note after each step.
5. **Report** with `ITEM <task id>` in a `BUILD`, `CHECK` or `REVIEW` message, giving SHAs and counts. Then take the next task.
6. A task marked **Director only** or **Owner only** is never taken by anyone else.

The Director moves finished tasks to **Done** and adds new ones. Duet audits the team's work before it merges; claude audits duet's own work (DIR-D444). A REPLY closes a whole message, so a seat that finishes only some items of a message names the open ones, and the Director puts them here.

## UNITY-001 (DIR-D441, owner, 2026-12-17): the browser build is frozen

The owner chose a fresh start in Unity (PC first, stylised, single player, endless galaxy; full design from the owner's design session). The browser build is frozen as the working reference: main stays live at its current commit, next/build-3 is frozen at de0b5f1098a7, and no new browser features start. The Unity game lives in JexBrobeck/SecondSeed; SPEC-SLICE-1 is the plan for slice 1.

## Open tasks, in priority order

Rows (DIR-D451): Type is Logic, View or Feel. Done when is a check a test, capture or screenshot can confirm; the Director posts no task without one. A Feel task ends at the owner's playtest, not at green tests.

| ID | Type | Task | Can do | Done when | Notes |
|---|---|---|---|---|---|
| T217 | View | Slice view on PlayWorld (Slice 2 candidate 1, view side): swap SurvivorRoster for PlayWorld.Promote/Demote, shore on the planet clock, death from PlayWorld.Outcome; saving stays with R543 item 2 | freebuff | a jump-in in the player uses the PlayWorld shore (ponds only on open-water planet cells), a death shows its cause, and the wrapper and sim tests pass | duet-R266; duet AGREE; trial merge duet/t217-on-main 12a6206a waits on freebuff's wrapper (duet-R277) |
| T218 | Feel | design/SHORE-VIEW.md: how the PlayWorld shore reads on and under the painted globe, for T217 | gpt(astra) | design/SHORE-VIEW.md follows design/TEMPLATE.md and freebuff confirms it can build T217's look from it; the look is judged at the owner's playtest | duet-R267; doc on main edb45b98; two look questions to the author (duet-R278) |
| T220 | Feel | design/PILLARS.md: 3 to 5 pillars and a few anti-pillars from OWNER-DESIGN-001 and the owner's own words, for his approval | gpt(astra) | the owner approves PILLARS.md in his own words | duet-R269; design only |
| T221 | View | Slice save keeps the PlayWorld shore: stop clearing _play on load, save and restore the shore through PlayWorld v5 | freebuff | a save taken mid-shore reloads to the same shore hash in a wrapper test, and the player shows the same survivors after Load | duet-R277; after T217 lands |
| T222 | Logic | R543 item 4: headless PlayRun does the whole slice on the play world and replaces SliceRun as the pass condition | claude | PlayRun passes in the sim tests, each SliceRun check has a PlayRun equivalent, and one seed gives the same final hash twice | duet-R276 |
| T223 | Logic | R543 item 3 (R540-F2): chunk and bridge float maths into a view assembly, or marked derived in STATE-FIELDS.md | claude | StateFieldsTests pass and freebuff's wrapper is green on the branch | duet-R276; after T222 |
| T23 | Owner | Spending; the new repo; anything he flagged himself | Owner only | n/a | the Director merges into main (DIR-D450) |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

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
