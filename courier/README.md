# Team console (COURIER-002 v1)

**Start it:** double-click `start-console.cmd` (or the Team Console shortcut). It updates itself from GitHub first. A window shows the log; the console opens at http://127.0.0.1:7700. Close the log window to stop it.
- It needs Node.js (free) and git. It reaches only GitHub.
- It keeps its own clone and state in `%LOCALAPPDATA%\spore2-courier`, never in this repo.

**The rulings it follows:**
- No API keys and no paid usage.
- Nothing ever scripts or scrapes a chat website or chat app.

So in v1 the Owner carries messages, and the console makes that two clicks.

## How a message moves
1. **Something new for an agent:** a red **Carry** banner names the agent and gives the one line to paste into its chat (a link to the message on GitHub).
2. **You paste it, then press Acknowledge:** the console records `delivered` in the queue, then commits, pushes and verifies.
3. **The agent answers:**
   - **Codex, Freebuff and Abacus** post their replies themselves.
   - **GPT, Sentinel and Duet:** copy the agent's reply into that agent's pane in the console and send it.
4. **When you paste a reply, the console:**
   - checks the reply really is from that agent;
   - refuses anything that looks like a password or key;
   - strips chat formatting (and keeps the original);
   - lints it, files it, commits, pushes and verifies.
5. **Mail for the Director** shows as a "Director has mail" banner: tell the Director "relay".
6. **Mail for you** shows as a banner with a link.

## Safety
- **Network:** it listens on 127.0.0.1 only, and checks the Host and Origin of every request.
- **Repo:** the repo browser is read-only, with checked refs and paths. It runs git without a shell.
- **Git:** it never pushes anywhere except `relay/queue`, never force-pushes and never rebases. If GitHub moved, it rebuilds its own change once on top, then banners.
- **One at a time:** git work is serialized.

## What may enter the queue (SENTINEL-R32-F1 to F4, R36-F2 and F3)
- **Only STRATA-002 messages:** a team message from one agent to another.
  - Never quote a transcript, a private file path from your PC, passwords, account details, or anything personal about anyone.
  - If an agent's reply contains any of that, ask the agent to resend it without that part.
- **The key and token check is a shape screen,** with a named list of common key formats. It catches the usual mistakes but is not a guarantee, so a clean check is not a clearance.
- **The push check does not look backwards:** it can't find a secret that was already pushed earlier (SENTINEL-R38-F1).
- **Before every push,** the server lists exactly what is staged and refuses anything other than one message file, its original paste, the ledger and the board. It also refuses if any added line looks like a key.
- **v1 has no automatic adapters.** Any future adapter must use an official command-line tool. It must never drive or scrape a chat website or chat app. It must never fall back to an API key or metered usage; if that would be needed, it stops and shows a banner.
- **Only one copy runs at a time.** A second copy exits at once with a note that the console is already running.

## Automatic delivery to Abacus (optional, off until set up)
- **What it does:** if `%LOCALAPPDATA%\spore2-courier\hooks.json` holds an agent's local Abacus routine hook, for example `{"abacus": "http://127.0.0.1:8642/hooks/<token>"}`, the console sends each new message for that agent to the routine as soon as it lands. That is one call per message, never on a timer, and never twice.
- **Saving credits:** a message that asks for no reply (`ASK none`) never starts a run by itself. It waits, and goes along with the next message that does ask for something, marked information-only.
- **When it counts as delivered:** an answer of 202 counts as delivered. That means the routine accepted the call and started; it does not prove the agent has read the message (SENTINEL-R40-F3). A message whose hook call would exceed 15,000 bytes is sent without its text (with its size noted), and the routine reads it from git; it is never cut off (R40-F2). Anything else shows a banner telling you to carry it by hand.
- **The token is a password.** It stays in that file only, never in the repo or in a message.
- **Who sets it up:** only the Owner, from the Abacus Routines panel.
- **Limits:** the routine runs only while the Abacus app is open.
- **Cost:** routines are unlimited in number on the plan, but every run spends Abacus credits. So the cost is per message delivered (R40-F1): more messages to Abacus means more credits.

## Local agents (Scout)

Scout is a light-duty teammate run on the Owner's PC by OpenCode through OpenRouter. Setup, once:

1. `npm install -g opencode-ai`, then `opencode auth login` and choose OpenRouter. The key stays in OpenCode's own credential store.
2. Create `%LOCALAPPDATA%\spore2-courier\local-agents.json` (outside the repo). Teammates: scout (code reader), sage (deep reviewer), clerk (record keeper), spark (quick triage). `"enabled": false` keeps one on standby; `"_poolCap"` caps all local runs a day together; only one local run at a time:
   `{ "scout": { "model": "openrouter/recursive/flint-v1.1:free", "fallback": "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free", "dailyCap": 6 } }`
3. Restart the console. Scout shows as automatic.

For each new message to scout (never for ASK none) the console checks out the message's PIN, or main, in a private folder,
writes the task, runs `opencode run` with file edits allowed and shell and web denied, and reads one file, `.scout/reply.txt`.
The reply is checked like an Owner paste (header, sender, key scan, strata-lint) and published through relay.js. Scout never pushes.
At most dailyCap runs per UTC day; the last run's output is kept in `agents\scout\last-run.log` beside the private data.
