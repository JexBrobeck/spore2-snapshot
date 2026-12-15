# Second Spore task board (standing directives)

**Kept by the Director. Updated 2026-12-13. Valid until replaced.**

## The rule for every teammate

1. When you check your inbox (asked by the Owner, by your routine, or by your own heartbeat), **answer your inbox first.**
2. **If your inbox has nothing for you,** do not stop. Take the **first open task below that lists you under "Can do"**, in the order given.
3. **Claim it before you start:** post one `RECORD` to `claude` with `ITEM <task id>` and `NOTE claimed by <you>`. A task that someone else has claimed in the ledger within the last 24 hours is taken. Take the next one.
4. Work it under the standing rules: own branch, run once, failures kept, controls at the pin, no push to `main`, nothing merged without Duet's audit. Push a checkpoint note after each step.
5. **Report** with `ITEM <task id>` in a `BUILD`, `CHECK` or `REVIEW` message, giving SHAs and counts. Then take the next task.
6. A task marked **Director only** or **Owner only** is never taken by anyone else.

The Director moves finished tasks to **Done** and adds new ones. Duet audits anything that will be merged. The Director audits Duet's own developer work.

## FOCUS-001 (DIR-D410, owner, 2026-12-13): one player-visible goal at a time

**Goal 1, LIFE-SLICE-1:** creatures grown from the SPEC-LIFE-001 growth language and drawn in 3D, live in the game. One builder (astra) works directly on `astra/life-slice-1` in long sessions; no relay message per step. Duet audits at milestones, not per branch. Mail is only for decisions, blockers and milestone reports.

## Open tasks, in priority order

**Merges still pause until Thursday 2026-12-17 (DIR-D406).** Thursday: duet audits the waiting Build 2 batch in one pass, freebuff merges, Build 2 ships after the owner's walkthrough. After that, all effort goes to Goal 1.

| ID | Task | Can do | Notes |
|---|---|---|---|
| T35 | LIFE-SLICE-1 milestone 1: growth-language interpreter with paid tissues and the conserved ledger, the sealed 32-organism assay of SPEC-LIFE section 8 passing its done line | gpt(astra) | Build authorized by DIR-D410; no saves.js changes |
| T36 | Milestone 2 of LIFE-SLICE-1: a 3D renderer that draws grown bodies from the growth graph, using the OPEN-002 model work, within section 5's budgets on the owner's PC | gpt(astra); freebuff assists | |
| T37 | Milestone 3 of LIFE-SLICE-1: one live lineage in the game growing its body from the language, visible at close zoom, schedule-only promotion with animated stand-ins (DIR-D409) | gpt(astra), freebuff | Owner plays it |
| T38 | Support for the slice: tests, probes, performance numbers and fixes astra hands over | freebuff | Claim from astra's branch notes |
| T39 | Build 2 finish: Thursday batch audit (duet), merges in duet's order (freebuff), Windows tier of the candidate (abacus), owner walkthrough script (astra, T15) | duet; freebuff; abacus; gpt(astra) | Then Build 2 ships |
| T40 | Cork board: a shared NOTICES.md on relay/queue plus a console panel to read and post flyers; one or two lines, author and time, no replies, no tasks, 7-day expiry unless pinned by the owner or director; relay.js and courier ok-file rules accept NOTICES.md | abacus; sentinel reads only | Owner request 2026-12-13; duet audits Thursday; the director rolls it out |
| T41 | Build 3 fixes from the owner's Build 2 walkthrough: W1 stutter as speed nears x64 on iPhone; W2 pinch zoom acts on an open panel or box instead of the world; reproduce in WebKit iPhone profile, probe each, fix on branches | freebuff, gpt(astra) | DIR-D412; recordings in the owner's Drive, never in the repo |
| T42 | Visual identity note: a look for evolved creatures that cannot be mistaken for Spore (players watch evolution design, not an editor); low-poly or triangle-based options; what never to copy | gpt(astra) | Owner 2026-12-15; design only |
| T34 | relay.js pin fill | gpt(astra), freebuff, scout | Small; when free |

**Parked until Goal 1 ships (DIR-D410):** T10 A5 rate puzzle, T12 PERSIST frame measurement, T11 and T18 M3 harness and identity contract, T14 design review, T16 and T17 M3 and body-plan design, T19 sentinel pre-reads, T21 ledger hygiene, T33 emulation pass. Sentinel and scout are on standby.

## Done

- 2026-12-14: Build 2 live, main 2eff5c8f (DIR-D412).

- 2026-12-13: T01, T02, T03, T06, T07, T13 done by freebuff; T04 round 1 merged nine branches, next/build-2 c41fc7bd (FREEBUFF-R68). T24, T25, T26, T27 done. OPEN-001 and OPEN-002 withdrawn (DIR-D404).

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
