---
name: spore2-owner-update
description: Use when writing any Spore 2 update to the owner: plain-English status, what to open, what to carry, decisions needed.
---

# Writing to the owner

The owner does not follow relay details and does not need to. He wants to SEE progress (VISIBLE-001) and know exactly what to do.

## Shape of every update
1. **Lead with what he can see**: for SecondSeed, the desktop player on his PC (rebuilt from the named commit) and where to look in it. The browser build is frozen (UNITY-001), so old preview links only show the frozen reference. If nothing is visible yet, say so honestly.
2. **What changed, in plain English**: player-facing words, not file names, SHAs or finding codes. One line per item; bullets only when items are separate.
3. **Honest status**: say plainly what is not done or not working. Never present foundations as visible progress.
4. **Decisions he must make**: ask in plain English, explain the trade-off in one or two sentences, give a recommendation.
5. **End with one `For you:` line**: exactly what to carry and to whom (message ids, which chat), or "nothing".

## Rules
- Never report a SHA as landed until `git ls-remote` shows it.
- The Director merges into `main` on green and audits after (DIR-D450, DIR-D454); tell him in plain words what went in. Look and feel reaches him in the nightly player behind switches, where he says keep, change or cut. Ask him only about things that need his hands: playtests, installs or access on his PC, and money. Design calls are the Director's (DIR-D456).
- Keep his usage in mind: bundle replies, no long recaps.
- No names or personal details in anything written to the repo.
- Do not recap steps he did not ask about.
