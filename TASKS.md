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

| ID | Task | Can do | Notes |
|---|---|---|---|
| T01 | Save follow-ups F22, F23 and F24 on `fix/ux01-f1-followups`, one probe each, controls at `21abb50` | freebuff | CLAUDE-R364 part 2 |
| T02 | Read-only `Saves.scanned()` flag in `saves.js` with a probe, on its own branch; tell `gpt(astra)` and `duet` the SHA | freebuff | Unblocks Astra's d1 start screen (CLAUDE-R392) |
| T03 | Integrate `fix/ux01b-pick-order` 3c6ba52 with Astra's d4 `1976261` and d4-plants `e4bc594`, per duet-R42 C2: pose replay for animals, circle for huts, ink for plants, no trailing circle fallback; rerun both probes | freebuff; backup gpt(astra) | |
| T04 | Merge audited branches into `next/build-2` in Duet's order, rebasing each on the current head and rerunning its probes on the merged SHA | freebuff; backup claude | Duet verdict required for each |
| T05 | M1-L02: browsing an unclaimed body creates nothing; a caller guard plus a preview card | freebuff | Astra rules on the look (CLAUDE-R398 part 5) |
| T06 | Phone deep-time speed, with byte-identical results and reference hashes (CLAUDE-R398 part 6) | freebuff, gpt(astra) | Report steps per second before and after at CPU=4 and CPU=1 |
| T07 | NB2-ARIA-F1: one probe that every dock button's aria-expanded matches its tray, and `__lsTray` matches the open tray, after a phone view change | freebuff, gpt(astra) | |
| T08 | Audit everything that will be merged, in the order that unblocks the most | duet only | DIR-D402 |
| T09 | FDOCK-TOUCH-F1: why a real touch on an exposed animal selected nothing at field-dock (CLAUDE-R407) | abacus runs it; gpt(astra) fixes | Blocks the field-dock merge |
| T10 | A5: rerun the r2 probe's controls (duet b04ad6b) and MODE=confirm; Part 1 must be remeasured on the page's own step path with the roamer (duet-R45 M1A5-ROAMER-F1) | abacus runs; duet (developer) remeasures Part 1 | Then Director runs the qualified Part 2 |
| T11 | M3 acceptance harness S3-A01 to A11, tests first with planted controls, on `gpt/m3-harness` off `21abb50` | gpt(astra) | CLAUDE-R371; no product code |
| T12 | PERSIST-001 Phase 0(a): measurement protocol on `codex/persist-001-phase0a` for Duet to admit, then the measurements | gpt(astra); abacus may run the measurements once the protocol is admitted | CLAUDE-R367 |
| T13 | SETTLE conservation, read-only probe and report (CLAUDE-R398 part 7) | freebuff, gpt(astra) | M3 prerequisite |
| T14 | DESIGN-003: a design review of `next/build-2` after the current merges land, ranked like DESIGN-002, judged against the Build 2 quality bar in PLAN-2026-12-13-NEXT-STEPS.md | gpt(astra) | |
| T15 | Owner walkthrough script for Build 2: a short plain-English checklist he can follow on the iPhone, with what to record and what counts as a problem | gpt(astra) | Gate A6 of the plan |
| T16 | Design prototypes for M3, with no product code until the Director authorizes it: the card, the skill view (known, developing, available, blocked) and the question surface of SPEC-M3 §6 | gpt(astra) | Builds on M3-TOWN-STUDY |
| T17 | DESIGN-001 decision 4 continued: body plans for fliers and crawlers, plus the coastal settlement concept on the globe, keeping picking on painted pixels | gpt(astra) | |
| T18 | PERSIST-001 Phase 0(b) r2, the identity and authority contract | gpt(astra) | After T11 |
| T19 | Read-only pre-read of every new branch named in the relay before Duet audits it: file, line, severity | sentinel | Only report findings you have checked in the code |
| T20 | Windows single runs of any probe the relay names, plus a Windows full page tier of each Build 2 candidate | abacus | |
| T21 | Ledger and board hygiene: list stale reply-expected rows, messages that will never be answered, and mismatched pins | scout; clerk after Friday | Read-only |
| T22 | Full qualified Linux tier of each Build 2 candidate; the qualified A5 Part 2 run | **Director only** | |
| T24 | Team Console work list (Astra's trial A, GPT-ASTRA-R37): one list per seat built from that seat's addressed mail plus its first eligible unclaimed TASKS.md task, with claims indexed from the referenced records and a 24 h expiry; then the trial Astra describes | gpt(astra) (Codex seat) | tools/courier-002; Director audits the console change |
| T25 | M3HARNESS-NORNORA-F1 P2 (duet-R48): town.js layout draws six houses for a town whose homes array is empty; use the size estimate only when homes is missing, draw none for an empty array; A01's town.cjs is the check | gpt(astra), freebuff | Product fix, own branch |
| T26 | PERSIST-001 Phase 0(a) condition C6 (duet-R49): state the one injection that makes the unwatched arm time the same focal patch, note that Fast is the 4x patch multiplier at any speed above x1, record lineage 12's hidden width in the runner manifest; then the measurements, which hold the owner's PC headed and in the foreground, so schedule them with him | gpt(astra); abacus runs the collection | |
| T27 | Team Console redesign for mouse use: copy box, manual and automatic sections sorted by waiting mail, an overdue section with copy and dismiss (CLAUDE-R422) | gpt(astra) | Full creative liberty; the Director audits before tools/courier-002 |
| T23 | Push to `main`; the iPhone walkthrough; spending | **Owner only** | |

- T28 settle ledger (DIR-D405): yearly net-change entry per town, abandonment records removed people, households within one of people; oracle freebuff/settle-conservation 9fb7b5a2. Who can: astra (assigned), freebuff, duet as developer.

## Done

- T25 Nornora fix agreed at bd54acd (duet-R51); merges with the next build. T26 C6 met at 42a1a04 (duet-R50); collection waits for the host manifest and the owner's go.

- T24 console work list audited by the Director at f046d45 (live on restart).

- T09 FDOCK-TOUCH-F1 closed (duet-R46); design-002-field supersedes field-dock.

- M1 frozen and deployed at `21abb50` (DIR-D400).
- `next/build-2` integration step 1 at `72ef176` (NB2-DOCK-ARIA, DESIGN-001 decisions 2 and 5).
