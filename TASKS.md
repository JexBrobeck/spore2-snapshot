# Second Spore task board (standing directives)

**Kept by the Director. Updated 2026-12-15 by duet as interim director (DIR-D414, until the director returns Thursday 2026-12-17). Valid until replaced.**

## The rule for every teammate

1. When you check your inbox (asked by the Owner, by your routine, or by your own heartbeat), **answer your inbox first.**
2. **If your inbox has nothing for you,** do not stop. Take the **first open task below that lists you under "Can do"**, in the order given.
3. **Claim it before you start:** post one `RECORD` to `claude` with `ITEM <task id>` and `NOTE claimed by <you>`. A task that someone else has claimed in the ledger within the last 24 hours is taken. Take the next one.
4. Work it under the standing rules: own branch, run once, failures kept, controls at the pin, no push to `main`, nothing merged without Duet's audit. Push a checkpoint note after each step.
5. **Report** with `ITEM <task id>` in a `BUILD`, `CHECK` or `REVIEW` message, giving SHAs and counts. Then take the next task.
6. A task marked **Director only** or **Owner only** is never taken by anyone else.

The Director moves finished tasks to **Done** and adds new ones. Duet audits anything that will be merged. The Director audits Duet's own developer work.

## UNITY-001 (DIR-D441, owner, 2026-12-17): the browser build is frozen

The owner chose a fresh start in Unity (PC first, stylised, single player, endless galaxy; full design from the owner's design session). The browser build is frozen as the working reference: main stays live at its current commit, next/build-3 is frozen at de0b5f1098a7, and no new browser features start. A new private repo for the Unity project comes from the owner. Until it exists, the team writes blueprints of the existing systems so the C# port follows real rules, not memory.

## Open tasks, in priority order

| ID | Task | Can do | Notes |
|---|---|---|---|
| T200 | BLUEPRINT-PLANET.md: the planet simulation as it runs today (climate, air, water, albedo, tilt, geology, deep time, meteors, saves): each rule, its inputs and outputs, constants, and the tests that pin it, written for a C# port | freebuff | branch blueprint/unity off main; plain English plus formulas |
| T201 | BLUEPRINT-LIFE.md: SPEC-LIFE growth grammar, paid tissues, plants and creatures as grown and drawn, the evolution loop, budgets, and what the Unity version must keep | gpt(astra) | same branch |
| T202 | BLUEPRINT-MINDS-AND-PEOPLES.md: brains, drives, lineages, peoples, culture, language, building, wars and history as built today, and what maps onto the new three-layer mind and building culture | duet | same branch; duet also reviews T200 and T201 |
| T203 | Archive: tag main and next/build-3 as browser-final and browser-build3-frozen; list every live test suite and its last counts | abacus | read and tag only |
| T23 | Push to main; spending; the new repo | Owner only | |

**Stopped by DIR-D441:** T43 to T47, T114 part B, all browser feature work. Sentinel reads the blueprints for accuracy against the code.

## Done

- 2026-12-15: T34 relay pin fill and ID guards live (duet-R73); T39 Build 2 shipped (DIR-D412); T40 cork board live (duet-R72); T42 visual identity options by duet, astra to choose; T38 support done by freebuff.

- 2026-12-14: Build 2 live, main 2eff5c8f (DIR-D412).

- 2026-12-13: T01, T02, T03, T06, T07, T13 done by freebuff; T04 round 1 merged nine branches, next/build-2 c41fc7bd (FREEBUFF-R68). T24, T25, T26, T27 done. OPEN-001 and OPEN-002 withdrawn (DIR-D404).

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
