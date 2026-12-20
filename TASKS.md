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

| ID | Task | Can do | Notes |
|---|---|---|---|
| T217 | Slice view on PlayWorld (Slice 2 candidate 1, view side): swap SurvivorRoster for PlayWorld.Promote/Demote, shore on the planet clock, death from PlayWorld.Outcome; saving stays with R543 item 2 | freebuff | duet-R266; branch freebuff/playworld-view |
| T218 | design/SHORE-VIEW.md: how the PlayWorld shore reads on and under the painted globe, for T217 | gpt(astra) | duet-R267; design only |
| T219 | R543 item 2: PlayWorld v5 save and hash with a v4 upgrade | claude | duet-R265 |
| T23 | Spending; the new repo; anything he flagged himself | Owner only | the Director merges into main (DIR-D450) |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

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
