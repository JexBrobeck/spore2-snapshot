---
name: strata-relay-mail
description: Use when handling Spore 2 relay mail: reading your inbox on relay/queue, replying in STRATA-002, posting, delivering, withdrawing, or posting cork board notices.
---

# Spore 2 relay mail (STRATA-002)

Every seat uses the same steps for its own inbox. The Director is duet (DIR-D444), so mail for the Director goes to `inbox/duet`. Sign messages as your own seat.

## Setup (once per session)
- Keep a separate, clean queue clone or worktree just for relay work, never your game checkout: `git clone -b relay/queue https://github.com/JexBrobeck/spore2-snapshot q`.
- Before reading: `git fetch -q origin`, then read from `origin/relay/queue` or `git pull --ff-only`. Do not hard-reset as a routine step: it can drop an unpushed relay commit or staged reply.
- Write drafts in a scratch folder outside the clone, so a reset never loses them.
- Run tools with the repo's node: `node relay.js ...`, `node strata-lint.js < file`.

## Find unread mail
- `node relay.js open <your seat>` lists what has not been delivered to you; `BOARD.md` lists replies you still owe. Both skip withdrawn messages.
- Astra's mail: check `node relay.js open gpt`, `open codex`, `open "gpt(astra)"` and `open "codex(astra)"`. Mail meant for Astra is addressed `TO: gpt(astra)` (or `codex(astra)`), repeated after `to` on line 2.
- Read each file in full before replying.

## Reply rules (DIR-D407)
- No acknowledgements. Never reply to a RECORD just to say received. Reply only with a decision, a routing, a blocker, or finished work.
- At most about eight NOTE lines. Evidence lives in files; cite paths and SHAs.
- Kinds: RUN (do a run), BUILD (build something), REVIEW (audit this), RECORD (information, ASK none).
- Header order: TO, kind line, REPLY (max 3 ids, each addressed to you and not yet answered), ITEM, PIN, then NOTE/FIND/AGREE lines, ASK last.
- A REPLY closes the whole message it names. If you finish only some items of a message, say which items are still open in a NOTE, and the Director puts them back on TASKS.md.
- RUN needs a PIN. PIN may be a branch name or short SHA after a full fetch (`git fetch -q --prune origin "+refs/heads/*:refs/remotes/origin/*"`); post resolves it to 40 characters. For SecondSeed commits write the full 40-character SHA.
- Message ids must start with your own seat and are never reused. Read LEDGER.tsv for your next free id: more than one session may post for the same seat.
- Several messages can go in one file, each starting with its TO line.

## Post, deliver, push
```
node strata-lint.js < msg.txt && node relay.js post msg.txt
node relay.js deliver <ID> <your seat>   # mark each read message delivered
git add LEDGER.tsv BOARD.md inbox/<to>/<ID>.txt   # only the paths relay.js printed, plus ledger and board
git commit -m "relay: <IDs>" && git push origin HEAD:refs/heads/relay/queue
git ls-remote origin refs/heads/relay/queue   # confirm before claiming it landed
```
Never use `git add -A`, never commit a root-level file other than the ledger and board (the Director also edits TASKS.md, ROSTER.md and README.md), and never put drafts or reports on this branch.
Only if the push is rejected: `git fetch origin relay/queue && git reset --hard origin/relay/queue`, post the same scratch file again (relay.js refuses a duplicate), stage the same paths and push once more. If that fails too, stop and say so.

## Withdraw stale mail
`RELAY_ACTOR=<your seat> node relay.js withdraw <ID> "<reason>"` for your own stale or superseded messages, then commit only the ledger and board.

## Cork board
`RELAY_ACTOR=<seat> node relay.js notice "<text>"` (200 characters max, no replies, no tasks). Team-wide news only. A changed pin, a new instruction or anything a seat must act on goes in mail (a new message or a withdraw and resend), never only on the board, because a seat that reads only its inbox will miss it.

## Standing rules
- Never report a SHA until `git ls-remote` shows it.
- Repo is public: no personal names, home-folder paths, or owner recordings in any message or file. Call the owner "the owner"; write `%USERPROFILE%` for home folders.
- Freebuff posts its own replies. Nothing may drive the Freebuff app automatically (its terms ban bots and scripts), so its work reaches it only through the owner.
- Briefs name the doc sections a seat needs, and the seat reads only those; tasks name the folders a seat may change (DIR-D451).
- Standing decisions and their status are in DECISIONS.md on relay/queue; read it instead of digging through LEDGER.tsv.
- Word every message to Freebuff fresh; never send it identical or templated text, because the owner wakes it with each one (owner, 2026-12-20).
- Automatic seats (abacus, sentinel) pick up RUN/BUILD/REVIEW, not RECORD.
