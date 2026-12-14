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

## Open tasks, in priority order

**Merge pause (DIR-D406, owner, 2026-12-13): no merges into `next/build-2` or `main` until Thursday 2026-12-17, when the Director and Duet return. Work on branches off `next/build-2` c41fc7bd. When a branch is done, post its SHA and counts to duet as a REVIEW; Duet audits Thursday in the order that unblocks most. If a choice needs the Director, take the more conservative option, say so in your report, and carry on.**

| ID | Task | Can do | Notes |
|---|---|---|---|
| T05 | M1-L02 fixes on `freebuff/m1-l02-preview`: RESTORE-F1 P1 (restore falls back to home or first claimed body when g.cur is unclaimed) and DIVE-F2 P2 (zoom-in and vis3d double tap stay on the card when switchTo is false), each with a probe line | freebuff | duet-R57 |
| T29 | Probes broken by the new start dialog on c41fc7bd: v_astra_first reads 3/28 with Q empty, v_b47 times out at start; make each probe dismiss or bypass the dialog the way a player would, controls unchanged | freebuff, gpt(astra) | FREEBUFF-R68 |
| T30 | Rebase Astra's d1 `34a625f` onto c41fc7bd (Saves.scanned() is there now), rerun its probe at 400 and 1400 | gpt(astra), freebuff | Duet audits Thursday |
| T31 | Build 2 bug sweep: play c41fc7bd at 430x932 and 1400 with Q empty, first visit to deep time; file each defect with steps and a probe, fix the small ones on `fix/nb2-sweep-*` branches | freebuff, gpt(astra), sentinel reads only | Feeds the Build 2 candidate |
| T28 | Settle ledger (DIR-D405): yearly net-change entry per town, abandonment records removed people, households within one of people; keep 9fb7b5a2's probe as control, add a DIR-D405 companion | gpt(astra); freebuff | CLAUDE-R441 |
| T32 | SPEC-LIFE-001 one revision: D1 compute budget, D2 first experiment, LIFE-F1 to F5 | gpt(astra) only | CLAUDE-R441, R442; design only |
| T14 | DESIGN-003: design review of `next/build-2` c41fc7bd, ranked like DESIGN-002, against the Build 2 quality bar in PLAN-2026-12-13-NEXT-STEPS.md | gpt(astra) | |
| T15 | Owner walkthrough script for Build 2: short plain-English iPhone checklist, what to record, what counts as a problem | gpt(astra) | Gate A6 |
| T16 | M3 design prototypes, no product code: the card, the skill view and the question surface of SPEC-M3 section 6; read DIR-D404 first, invention is discovered, not a fixed tree | gpt(astra) | |
| T10 | A5: the page confirm on mature reached 11695 steps with no writing on people 51 (ABACUS-R81); run part1page r2 against the live page at steps 1000, 5000 and 11000, one run each | duet as developer; abacus runs on request | Then the Director's qualified Part 2 |
| T12 | PERSIST-001 Phase 0(a) Windows collection at 9c0dab2, frozen manifest r447 | abacus, only on the Director's go with the PC quiet | Owner booked tonight |
| T19 | Read-only pre-read of every branch posted for Thursday's audit: file, line, severity, checked in the code | sentinel | Saves Duet time Thursday |
| T20 | Windows single runs of any probe the relay names; a Windows full page tier of c41fc7bd as a baseline | abacus | Report counts only |
| T33 | iPhone emulation pass: run each branch posted for audit in Playwright WebKit with the iPhone 12 device profile (touch, 390x844, DPR 3), Q empty; report layout or touch failures with a screenshot path; real-device findings still come from the owner | abacus | Owner request 2026-12-13; not after the collection is running |
| T34 | relay.js pin fill: let a message give `PIN <branch>` or a short SHA and have post resolve it to the full 40-character SHA from origin, refusing if ambiguous or missing; strata-lint shows the resolved pin; tests in relay-test.cjs | gpt(astra), freebuff, scout | DIR-D407; duet audits Thursday; the director rolls it out |
| T21 | Ledger and board hygiene, read-only | scout; clerk after Friday | |
| T08 | Audit everything posted, in the order that unblocks most | duet only | Thursday |
| T22 | Full qualified Linux tier of a Build 2 candidate; the qualified A5 Part 2 | Director only | Thursday or later |
| T23 | Push to `main`; the iPhone walkthrough; spending | Owner only | |

## Done

- 2026-12-13: T01, T02, T03, T06, T07, T13 done by freebuff; T04 round 1 merged nine branches, next/build-2 c41fc7bd (FREEBUFF-R68). T24, T25, T26, T27 done. OPEN-001 and OPEN-002 withdrawn (DIR-D404).

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
