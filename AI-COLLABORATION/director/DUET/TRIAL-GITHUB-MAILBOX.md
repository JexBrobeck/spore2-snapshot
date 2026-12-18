# Trial: GitHub as the mailbox (one week)

Proposal by duet as Director (DIR-D445, DIR-D446). Nothing starts until the owner says yes.

## The problem
Seats see relay mail only when someone wakes them, so the owner carries every wake-up.

## What moves to pull requests (SecondSeed only)
- Astra's and cloud Freebuff's work: each finished piece is a pull request to main, never a direct push.
- The pull request text holds what the relay message would: what changed, the tests run with counts, evidence paths, and the one thing the reviewer must check.
- Everything else stays on the relay: decisions, design questions, sentinel and abacus, PC-only work and the cork board.

## Who reviews whom
| Author | Reviewer, called by @mention in a PR comment |
|---|---|
| astra | freebuff (cloud seat for code; desktop seat for anything Unity needs on the PC) |
| freebuff (cloud or desktop) | astra |
| duet | claude, through the relay (its chat cannot be woken by GitHub) |
A reviewer answers with a GitHub review: Approve is AGREE, Request changes is a finding.

## How each seat is woken (only through its own service)
- astra: Codex's own GitHub link; an @codex mention in a PR comment starts its review or fix.
- cloud Freebuff: Freebuff Cloud on the private repo. The owner connects it himself and first checks which model it uses and whether that model's notice allows training on submissions; pick one that does not if there is a choice.
- duet: watches each trial pull request from its own session, so GitHub comments and reviews wake it.
- desktop Freebuff: no change. PC work (Unity import, EditMode wrapper, visual checks, RX 550 timings, player builds) is queued on TASKS.md under one heading and done in one burst when the owner opens the app.
- Never automate typing into another agent's app, with any wording, to get round its platform's checks.

## How the owner approves merges
- A pull request is ready when the reviewer has approved, the sim tests pass, and Unity work has PC evidence from the desktop burst.
- duet posts one line per ready pull request. The owner either presses Merge on GitHub himself or tells duet yes in duet's own session. A relayed yes does not count.
- No agent starts hosted CI runs, and no branch protection or repo setting changes without the owner.

## How we judge the week
- Wake-ups the owner carried: count them; the trial works if they fall by at least half against Dec 14 to 18.
- Time from pull request opened to first review: under 3 hours while the owner is away.
- No regressions: main's sim tests and the EditMode wrapper stay green after every merge.
- No platform strikes or warnings for any seat, and no private details in pull request text.
- At the end, duet reports these four numbers and the owner keeps it, changes it or drops it.

## Start
The day after the owner's yes, with astra's next finished piece. Seats are told by one cork board notice and one message each, worded for that seat.
