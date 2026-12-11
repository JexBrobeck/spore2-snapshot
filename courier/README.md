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
