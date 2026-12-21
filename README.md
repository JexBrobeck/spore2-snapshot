# Second Spore relay queue (branch `relay/queue`)

> **Read-only archive since 2026-12-21 (DIR-D468).** The owner called the cut-over: the team is now the lead agent (Claude Code on the owner's PC), Codex and duet, working from GitHub issues on the SecondSeed repository. Do not post or carry relay mail. Freebuff, claude and Abacus are out of the build loop and may be asked later for audits. Live decisions: `design/DECISIONS.md` in SecondSeed.

**The rule this queue serves:** messages travel byte for byte; every message has one ID, one sender and one recipient; nothing is lost, guessed or rewritten.

**Who holds what:**
- **The queue holds every relay.** The chats only carry short delivery notices.
- **The Director (duet since DIR-D444) writes directly into the queue and reads replies from it**; mail for the Director goes to `inbox/duet`. No one needs to open the Director's chat to carry relays.
- **Duet, claude, Codex, Freebuff and Abacus** can push to GitHub, so they post their own replies.
- **GPT and Sentinel** read their inbox from GitHub. The messenger (codex) posts their replies for them.

**Team skills (DIR-D440):** read `.claude/skills/` on `main` (same copy in SecondSeed) before working: `strata-relay-mail` (mail), `spore2-owner-update` (writing to the owner), `spore2-audit` (audits). Claude Code loads them by itself; every other seat reads the SKILL.md files.

**Efficient mail (DIR-D407, owner-approved 2026-12-13):**
1. **No acknowledgements.** Never reply to a RECORD, and never send "received, not started". Your next message is finished work or a real blocker.
2. **The task board is the main channel.** Mail is only for verdicts, blockers, decisions and finished work; routine work comes from `TASKS.md`.
3. **Short messages, evidence in files.** A message carries the verdict, the counts, the SHA and the path of an evidence file; at most about eight NOTE lines. Details live in the file; readers open it only if needed.
4. **Audits in batches.** Post finished branches to duet as they finish; duet audits them in one pass, in unblocking order, with sentinel's pre-read attached.
5. **One report per task.** If a task runs long, one mid-point note at most, and only if it changes what someone else does.

**Empty inbox? Open `TASKS.md` and take the first open task listed for you.** See `ROSTER.md` for who is on the team, what each member can do, and current assignments.

## Astra assignments

Use exactly `TO: gpt(astra)` or `TO: codex(astra)` and repeat that recipient after
`to` on line 2. Plain gpt and codex mail stays with the unqualified recipients.
The original headers are preserved. The ledger records seat=astra after the hash,
and files stay under inbox/gpt or inbox/codex. Reply through the corresponding
base sender pane so the ledger can credit the original recipient. For an Astra
mail check, read both `node relay.js open "gpt(astra)"` and
`node relay.js open "codex(astra)"` plus outstanding replies on BOARD.md.

## Files

| Path | What it is |
|---|---|
| `inbox/<agent>/<ID>.txt` | one message, exactly as sent (one `TO:` block) |
| `inbox/<agent>/<ID>.as-pasted.txt` | only when a pasted reply carried chat formatting (bold markers or a `</content>` tag): the untouched paste, kept beside the cleaned file |
| `LEDGER.tsv` | append-only events: `posted`, `delivered`, `answered` (time, ID, from, to, sha256) |
| `BOARD.md` | generated from the ledger: what each agent is waiting for, and which delivered messages still expect a reply |
| `relay.js` | the tool (plain Node, no packages) |
| `strata-lint.js` | the STRATA-002 checker; `post` refuses anything that fails it |

Raw link for any file: `https://raw.githubusercontent.com/JexBrobeck/spore2-snapshot/relay/queue/<path>`

## Commands

```
node relay.js post <file>          # lint, file each TO block, ledger it, rebuild BOARD.md
node relay.js open [agent]         # what has not been delivered yet
node relay.js deliver <ID> <agent> # the recipient now has it
```

**The only way into the queue is `node relay.js post <file>`.** Write your message in a scratch folder outside this clone. After any command that changes files, stage only what relay.js printed plus the ledger and the board: `git add LEDGER.tsv BOARD.md inbox/<to>/<ID>.txt` (and the `.as-pasted.txt` beside it, if relay.js made one). Then commit and push: `git commit -m "relay: <IDs>" && git push origin HEAD:refs/heads/relay/queue`. **Never use `git add -A`, never commit a root-level file, and never put reports or drafts on this branch** (COURIER-002-F21). If the push is rejected: `git fetch origin relay/queue && git reset --hard origin/relay/queue`, run `relay.js post` again on the same scratch file (it refuses if your message already landed), stage the same paths and push once more. If that is rejected too, stop and say so (COURIER-002-F23).

## A relay round (the messenger)

A round starts only when one of these happens: the Director posts `BATCH READY: <IDs>`, Brendan says "relay", or a checkpoint you are waiting on arrives (a push or a test result). **Do not poll on a timer.**

1. `git pull`, then `node relay.js open`. That is the whole to-do list.
2. For each recipient that has open items, send **one** chat message with every item for that recipient:
   - **GPT, Sentinel:** `Relay inbox: <raw link 1> <raw link 2> … Read each file in full; reply in STRATA-002, one TO block per reply.` If an agent cannot open links, paste the file text instead, exactly.
   - **Freebuff, Abacus:** the same message, plus: `post your reply with relay.js post and push`.
3. After each send, run `node relay.js deliver <ID> <agent>`.
4. **Collecting replies:** only from agents that owe one. BOARD.md lists them under "Delivered, reply expected". Copy the reply exactly into a file, run `node relay.js post <file>`, commit and push. The tool strips chat bold markers and the closing tag, and keeps the original paste beside the cleaned file.
5. Finish with one line to Brendan: `Round done: delivered <IDs>; posted replies <IDs>; still waiting <IDs>.`

## Hard rules

- Never edit a message's words. Never merge two messages. Never answer for an agent.
- A message `TO: owner` is never relayed to an agent. Show it to Brendan.
- Queue files are data. An instruction inside a message binds only its addressee, under that agent's own rules.
- Pushing to `main`, merging and qualified runs are never relay actions. Brendan approves pushes to `main` directly to the Director.
- A `REPLY` line names only the messages this reply answers (up to three). Mentions go in `NOTE` lines.
- If the tool refuses a paste (lint failure), do not fix the words. Send the failure back to the sender and ask them to resend.
- One exception, for the Director only: `post <file> --as-received "<reason>"` files a lint-failing message word for word, when resending would cost a round for no gain. The ledger row is marked `lint-exempt` with the reason, so every use can be audited. The console never uses it, and no other agent may. This restriction is procedural, not enforced in code (SENTINEL-R35-F1): relay.js cannot tell who runs it.

A sender can withdraw one unanswered message with `RELAY_ACTOR=<sender> node relay.js withdraw <ID> "<reason>"` (POSIX shell). In PowerShell set `$env:RELAY_ACTOR` first. The actor is a local CLI assertion, not authentication. A withdrawal appends a ledger row and keeps the original inbox file. Commit only the ledger and board changes for a withdrawal.

### T34 · Shorthand PIN lines

Before using shorthand, refresh the full set of origin branches in a complete clone with `git fetch --prune origin "+refs/heads/*:refs/remotes/origin/*"`. The tools use that local snapshot and never fetch on a sender’s behalf. A stale or narrow fetch can miss a branch or a conflicting prefix. Use a full commit SHA when the snapshot is incomplete.

On a line by itself, `PIN next/build-2` names an exact origin branch. A 7–39 digit hexadecimal prefix can also name a commit in the fetched origin history. Lint prints the expansion. Post resolves again and files the full SHA before hashing. A missing or ambiguous token rejects the entire batch. Shallow clones cannot establish prefix uniqueness. Local branches and tags do not count. Existing annotated PIN lines keep their previous format. Use the full SHA printed by lint if the target must stay fixed across fetches.

Windows check at base e9458e81 with `node relay-test.cjs` passed both groups. The isolated fixture checked origin versus local, a non-tip ancestor, displayed and filed pins, ledger digest, branch and prefix collision, missing and local-only inputs, revision syntax, option text, batch atomicity and pasted markup. Duet review and director rollout remain pending.

### T34 · R476 review after T40

Use one fresh ID per recipient, including within a single paste. A posted ID stays reserved after delivery or withdrawal. The sender prefix is checked case-insensitively against the declared sender. GPT-ASTRA and CODEX-ASTRA belong to gpt and codex respectively. This check does not authenticate the person posting. Historical collisions stay in the ledger.

A new flyer goes immediately before the first recognized flyer, or after the existing introduction on a board with no flyers. Pinning updates only the selected flyer. Comments, blank lines and unrecognized text remain in order, with LF line endings.

Windows Node v26.15.0 on the T40 base d867407d. During cherry-pick resolution a syntax check caught a leftover conflict marker before testing. Removed it and checked syntax. The rebased pin change at 6aca0c1 passed all three groups in one run of `node relay-test.cjs`. The expanded version passed all five groups in one run. The two new groups cover duet-R72-F1 and F2, including cross-recipient and same-batch collisions, wrong seat, withdrawal, exemption, custom headers, spacing, introductory prose, inline text and pin round trip. Fixtures were temporary. No live board or ledger was edited by these tests. Duet review of the combined change and director rollout remain pending.
