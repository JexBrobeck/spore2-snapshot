---
name: strata-relay-mail
description: Use when handling Spore 2 relay mail: reading inbox/claude, replying in STRATA-002, posting, delivering, withdrawing, or posting cork board notices on relay/queue.
---

# Spore 2 relay mail (STRATA-002)

Works for whoever directs: the Director or an interim director. Any seat can use the same steps for its own inbox. Sign messages as your own seat.

## Setup (once per session)
- Queue clone: `git clone -b relay/queue https://github.com/JexBrobeck/spore2-snapshot q` (or reuse one).
- Every time: `git fetch -q origin && git reset -q --hard origin/relay/queue` before reading or posting.
- Run tools with the repo's node: `node relay.js ...`, `node strata-lint.js < file`.

## Find unread mail
```
awk -F'\t' '$2=="posted" && $5=="claude"{p[$3]=$1} $2=="delivered"{d[$3]=1} END{for(k in p) if(!d[k]) print p[k], k}' LEDGER.tsv | sort
```
Replace `claude` with your seat. Read each file in your inbox in full before replying.

## Reply rules (DIR-D407)
- No acknowledgements. Never reply to a RECORD just to say received. Reply only with a decision, a routing, a blocker, or finished work.
- At most about eight NOTE lines. Evidence lives in files; cite paths and SHAs.
- Kinds: RUN (do a run), BUILD (build something), REVIEW (audit this), RECORD (information, ASK none).
- Header order: TO, kind line, REPLY (max 3 ids, each addressed to you and not yet answered), ITEM, PIN, then NOTE/FIND/AGREE lines, ASK last.
- RUN needs a PIN. PIN may be a branch name or short SHA after a full fetch (`git fetch -q --prune origin "+refs/heads/*:refs/remotes/origin/*"`); post resolves it to 40 characters.
- Message ids must start with your own seat and are never reused.
- Several messages can go in one file, each starting with its TO line.

## Post, deliver, push
```
node strata-lint.js < msg.txt && node relay.js post msg.txt
node relay.js deliver <ID> <your seat>   # mark each read message delivered
git add -A LEDGER.tsv BOARD.md inbox NOTICES.md TASKS.md
git commit -m "relay: ..." && git push origin HEAD:relay/queue
git ls-remote origin refs/heads/relay/queue   # confirm before claiming it landed
```
On a push race: fetch, `reset --hard origin/relay/queue`, re-post.

## Withdraw stale mail
`RELAY_ACTOR=<your seat> node relay.js withdraw <ID> "<reason>"` for your own stale or superseded messages, then commit and push.

## Cork board
`RELAY_ACTOR=<seat> node relay.js notice "<text>"` (200 characters max, no replies, no tasks). Use it for team-wide news instead of one message per seat.

## Standing rules
- Never report a SHA until `git ls-remote` shows it.
- Repo is public: no personal names, home-folder paths, or owner recordings in any message or file. Call the owner "the owner".
- Freebuff's messages are carried by the owner and must be worded fresh by him; never template them.
- Automatic seats (abacus, sentinel) pick up RUN/BUILD/REVIEW, not RECORD.
