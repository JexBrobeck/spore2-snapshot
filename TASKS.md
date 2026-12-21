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
| T218 | Feel | design/SHORE-VIEW.md: how the PlayWorld shore reads on and under the painted globe, for T217 | gpt(astra) | design/SHORE-VIEW.md follows design/TEMPLATE.md and freebuff confirms it can build T217's look from it; the look is judged at the owner's playtest | duet-R267; doc with look answers on main 783e6abd; built as T224 |
| T221 | View | Slice save keeps the PlayWorld shore: stop clearing _play on load, save and restore the shore through PlayWorld v5 | freebuff | a save taken mid-shore reloads to the same shore hash in a wrapper test, and the player shows the same survivors after Load | duet-R277, duet-R281; branch freebuff/t221-shore-save, rebase on main 783e6abd |
| T224 | Feel | Shore look from design/SHORE-VIEW.md: main's plant batches, pond resources only from codex/astra-m5-style b1eb2398, pond edges inside 8 m, plants at touchdown | freebuff | seam captures (descent, approach, retreat) in design/evidence, wrapper passes, RX 550 p95 under 16.7 ms at 1080p Ultra; merges after the owner's playtest | duet-R281; after T221 |
| T225 | Feel | design/LEARNED-TACTIC.md: what the player sees of Slice 2 candidate 2 (Why this way? line, last known bank marker, chronicle line) so the owner can decide on it | gpt(astra) | follows design/TEMPLATE.md, names an approved pillar, uses only facts candidate 2 allows, and claude confirms the sim can feed every line | duet-R282, duet-R285; draft codex/astra-learned-tactic d7c892f0; folding claude's LT-F1 to F5 (CLAUDE-R575), then the owner decides |
| T226 | Logic | Slice 2 candidate 2 gate test (spike): two bounded scores per resident, one forked decision where only the scores change, with the decision record (decidedBy) | claude | the choice flips on scores alone, a pool known dry stays excluded, zero scores keep today's hashes, exploration off in the fixture; stays on its branch until the owner decides on candidate 2 | duet-R284 |
| T23 | Owner | Spending; the new repo; anything he flagged himself | Owner only | n/a | the Director merges into main (DIR-D450) |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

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
