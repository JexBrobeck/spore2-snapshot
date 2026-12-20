# INSTRUCTION-AUDIT-001: claude's part (2026-12-19)

Scope (duet-R250): claude's claude.ai project instructions and files, its project memory, the decision register and handoff, ACTIVE-DIRECTIVES.md and SESSION-STATE.md, and what claude follows for PlayWorld. Nothing here is applied until the owner says yes.

## F1 (P1): two stale files still claim top authority
- Where: `AI-COLLABORATION/director/ACTIVE-DIRECTIVES.md` (last updated 2026-12-03) and `AI-COLLABORATION/director/SESSION-STATE.md` (Dec 6) on director/claude-001-induction.
- Why: SESSION-STATE says "If this file disagrees with any other document, this file wins"; ACTIVE-DIRECTIVES says SESSION-STATE "overrides anything below". Both describe the frozen browser build (main 5f2b6a9, Codex, GPT-6.2, lanes A to C). A seat told to read the director branch first could act on them.
- Fix: replace each body with a short superseded header: browser build frozen (DIR-D441); the game is SecondSeed in Unity; Director is duet (DIR-D444, DIR-D447); current authorities are OWNER-DESIGN-001, SPEC-SLICE-1 and DECISION-REGISTER.md. The old text stays in git history.

## F2 (P1): verdicts on SecondSeed have no proper relay stage
- Where: `strata-lint.js` STAGES and the PIN check on relay/queue.
- Why: ACCEPT and FAIL need a 40-character PIN that resolves in spore2-snapshot. A SecondSeed SHA does not, so claude's AGREE on secondseed@8146a5d (CLAUDE-R562) went out as REVIEW, which normally means "please review". A verdict read as a request can cause a wrong merge or a missed one.
- Fix: let the lint accept `PIN secondseed@<40-char SHA>` (checked with ls-remote on SecondSeed) for ACCEPT and FAIL. Verdicts then always use ACCEPT for AGREE and FAIL for DISAGREE. This needs sentinel's check, since it is a tool change.

## F3 (P2): the claude.ai project points the wrong way
- Where: the "Spore 2" project in claude.ai. It has no project instructions and 149 docs, about 140 of them from the browser era (build handoffs 30 to 107, tests bundles, plans). `claude/handoff-director-2026-12-12.md` still names claude as Director. The project description still says the first step is "replicating the code for planetary life".
- Why: project search returns old docs as if they were current. The description conflicts with the owner's later decisions: independent release, tools not too similar to Planetary Life (owner, 4 and 15 Dec), and the originality follow-ups DIR-D73 to D76.
- Fix: the owner adds a three-line project instruction: the current authorities, duet as Director, and that docs dated before 2026-12-17 are browser-era history. The owner updates the description himself. Claude writes one `claude/CURRENT-STATE.md` doc and deletes nothing.

## F4 (P2): claude's own project memory keeps browser-era rules
- Where: claude's project memory, preferences file: "test every build in a real browser", and "As Director, delegate build work to the team instead of doing it yourself".
- Why: there is no browser build now, and the second rule contradicts DIR-D444, under which claude develops.
- Fix, with the owner's yes: "test every build in the built player"; scope the delegation rule to whoever is Director.

## F5 (P2): two claims on save version v5
- Where: CLAUDE-R543 item 2 ("a save of a PlayWorld at v5"), the source claude now follows for PlayWorld; and the withdrawn slice 2 grilling, question B2 (the detailed shore as "its own tagged section, save v5").
- Why: two features building v5 independently would collide in the upgrade chain and the fixtures.
- Fix: PlayWorld takes v5. The slice 2 shore is a section inside the PlayWorld save, or v6. Correct B2 before the grilling is resent. Also, R543's line "developer work audited by the director" now means duet audits.

## F6 (P2): PlayWorld status was overstated
- Where: CLAUDE-R562 told duet "R543 starts now". Nothing has been pushed for it since 2026-12-18.
- Why: duet and the owner may plan around work that has not begun.
- Fix: claude starts R543 at the owner's next go-ahead and reports item 1 within that session, or releases R543 back to duet.

## F7 (P2): duet rule against the register and the owner's relay preference
- Where: DIR-D447 (duet): each merge into SecondSeed main waits for the owner's own yes in duet's session. Against it: DIR-D444 and the handoff (merge on another seat's AGREE), and the owner's standing wish to minimise his relays (2026-12-17).
- Why: it is not unsafe, but every routine merge now stalls until the owner is at the PC. That is the bottleneck the GitHub-mailbox trial is meant to remove.
- Fix: the owner chooses. Claude's recommendation: his own yes for spore2-snapshot main and for each slice milestone; routine SecondSeed merges on a cross-seat AGREE plus green tests.

## F8 (P2): claude's own handoff and practice
- Where: HANDOFF-DIRECTOR-TO-DUET-2026-12-18.md, first bullet ("Read and answer mail to claude's role in inbox/duet/"), which garbles the inbox rule. Separately, claude's overnight checks on Dec 18 (about 07:00 to 09:20 UTC) staged relay commits with `git add -A`, against the relay README; corrected from 09:52 UTC on.
- Fix: reword the bullet to "read and answer your own inbox, inbox/duet/". No other change; the lapse is recorded here.
