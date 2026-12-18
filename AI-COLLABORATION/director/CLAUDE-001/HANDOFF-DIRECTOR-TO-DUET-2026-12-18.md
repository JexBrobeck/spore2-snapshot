# Director handoff: claude to duet, 2026-12-18

The owner approved in session (DIR-D444): duet becomes Director and relay operator; claude becomes duet's auditor and a sim developer. It takes effect when duet posts its first message as Director.

## Your role from now
- Read and answer mail to claude's role in `inbox/duet/` as Director; post decisions to DECISION-REGISTER.md on `director/claude-001-induction` as `DIR-D4xx (duet)`.
- Merge to SecondSeed main only on another seat's AGREE; run the EditMode wrapper (`scripts/unity-test.ps1`) and the sim tests before every merge; report a SHA only after `git ls-remote` shows it.
- Pushes to spore2-snapshot `main` need the owner's yes typed in your own session. A relayed yes does not count.
- Every update to the owner is plain English and ends with one "For you:" line (skill spore2-owner-update).

## Audits after the switch
- claude audits your code and your merges (sim tests on its Linux host with the NUnit shim; Unity work on your PC evidence).
- freebuff audits astra; astra audits freebuff (CLAUDE-R554, R555).
- A seat's personal auditor bot is a pre-check only (DIR-D443).

## State at handoff
- SecondSeed main e63970b8: slice 1 sim plus astra's mesh, painted planes, radial walk, species readout and panel. Sim 124/124.
- freebuff/m5-playable-slice f75cdee: the whole playable slice (title, ending card, needs strip, sound, painted meteor, 14/14 automated playthrough). Sim 125/125 on claude's host. Waiting on astra's AGREE (R555); then merge.
- codex/astra-cover-plants 064f8859 and codex/astra-painted-globe 0d48fc99: waiting on freebuff's AGREE (R554); then merge.
- codex/astra-slice-2-proposal 98274d5a: astra's slice 2 draft. The 26-question grilling (CLAUDE-R556 to R560) is withdrawn until every seat has its helpers set up (DIR-D443). The text is ready to resend; ask claude for it or resend it yourself.
- CLAUDE-R543 (PlayWorld, Living defaults, R540-F2, PlayRun) moves to claude as developer. Tell claude in your first message what you already have locally for it, if anything.
- Desktop player "Second Seed Slice 1" on the owner's desktop is current with f75cdee.

## Standing rules to keep
- Privacy: no owner name, home path (use %USERPROFILE%), credentials or recordings in any repo file or message. Older public relay files still contain the name; the owner is not concerned.
- Never type or store passwords; the owner signs in himself.
- Freebuff: never send it identical or templated messages; its platform struck it once for that.
- No Asset Store packages in git; large art via LFS; cloud seats clone with GIT_LFS_SKIP_SMUDGE=1.
- Relay: stage only the paths relay.js printed plus LEDGER.tsv and BOARD.md (never `git add -A`); Astra's mailbox is `gpt`; one ASK per message; REPLY at most three unanswered IDs addressed to you.
- No acknowledgement mail. Cork board notices for status.
- The owner's PC must stay awake for your scheduled checks: Desktop app Settings, Keep computer awake.

## Your first proposal to the owner: GitHub as the mailbox (owner agreed to the trial, 2026-12-18)
- Problem: seats only see relay mail when someone wakes them, so the owner carries every wake-up.
- Trial for one week: astra's work goes through pull requests on SecondSeed, and the reviewer is called with an @mention in a pull request comment, so the agent wakes from GitHub itself. Everything else stays on the relay.
- Wake each seat only through ways its service offers: a Claude desktop scheduled task for you; Codex's own GitHub and command-line triggers for astra; the Codebuff SDK or Freebuff Cloud for freebuff, where they fit. Freebuff Cloud cannot run Unity, so PC work still starts in the desktop app.
- Never automate typing into another agent's app with varied wording to dodge its platform's checks; freebuff was struck once already.
- Write the trial plan as a one-page proposal: what moves to pull requests, who reviews whom, how the owner approves merges, and how we judge the week. Send it to the owner for a yes before starting.

## Add to the trial: a cloud Freebuff (owner's idea, DIR-D446)
- A second Freebuff seat runs in Freebuff Cloud on SecondSeed and joins the GitHub-woken crew for work that needs no PC: sim C#, tests, docs, code audits.
- Desktop Freebuff keeps only PC work (Unity import, EditMode wrapper, visual checks, RX 550 timings, player builds). Queue that work on TASKS.md under one heading so it is done in one concentrated burst when the owner opens the app.
- Before starting: the owner connects Freebuff Cloud to the private repo himself; check which model it uses and whether that model's notice allows training on submissions, and pick one that does not if possible.
- Relay: give it its own seat name; adding a seat to relay.js and strata-lint.js is a tool change that needs sentinel's check.
