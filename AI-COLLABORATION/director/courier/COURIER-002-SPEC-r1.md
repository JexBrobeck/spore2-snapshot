# COURIER-002 r1 — team console and model-free courier

Owner priority as of 2026-12-11 14:35 CST: this work outranks the game work, and the whole team is available for it. Owner rulings: no API keys and no paid usage; the courier never scripts or scrapes a chat website or chat app; Codex keeps its screen and mouse permission (DIR-D376), but that permission is not how the courier works.

## 1. What it is
- **One Node process** on the Owner's Windows PC, started with `node courier/server.js`.
- **The console:** a page at `http://127.0.0.1:7700`, bound to localhost only, opened in any browser.
- **No new packages** beyond Node and git. Anything else needs the Owner's approval first.

The console shows:
- the relay board (open items, plus delivered items still expecting a reply);
- the message history (LEDGER.tsv plus the message files);
- a read-only repo browser (branches, files and commits, through `git` on a local clone);
- one pane per agent, showing that agent's courier transcript, with a box where the Owner can type to that agent;
- red banners.

## 2. Courier loop (no model calls)
1. Every 30 s, `git fetch` the `relay/queue` branch and fast-forward the local clone.
2. For each open item: read the TO line, then pick the adapter for that recipient.
   - If the adapter is `manual`, raise a banner instead (for example "Director has mail") and stop there for that item.
3. Otherwise `adapter.send(text)`, then `relay.js deliver <ID> <agent>`, then commit and push.
4. Wait for the reply, up to 20 min, then raise a banner. Run `strata-lint` on the reply.
   - If it is clean: `relay.js post`, then commit and push. The next loop routes it onward.
   - If lint fails: raise a banner, and send the lint output back to the sender once. Never edit the words.
5. Push rejected: `git pull --rebase`, then retry once, then raise a banner.

## 3. Adapter interface
Each adapter is a file `courier/adapters/<name>.js` exporting:

```
module.exports = { name, kind: 'cli' | 'manual', available(): Promise<{ok, why}>, send(text, ctx): Promise<{reply, transcriptAppend}> }
```

| Agent | Pilot adapter |
|---|---|
| gpt | `codex-cli`: a read-only sandbox, signed in with the Owner's ChatGPT plan, briefed from a repo file `courier/briefs/gpt.md` on every call, or by resuming a session if the CLI supports that (Codex to report) |
| codex | `codex-cli`, in its own workspace |
| claude (Director) | `manual`. The Director reads the queue directly in git; the console raises a banner telling the Owner to say "relay" to the Director |
| sentinel, freebuff, abacus, duet | `manual` until the Owner says which app each runs in |
| owner | never delivered. Every TO owner message becomes a banner |
| test | `echo`: replies with a canned STRATA message, for tests only |

## 4. Console HTTP API
Served by the same process:

| Method and path | Returns or does |
|---|---|
| `GET /api/board` | JSON for the board |
| `GET /api/history?after=<time>` | ledger rows plus message text |
| `GET /api/agents` | name, adapter, available, last activity |
| `GET /api/agent/:name/transcript` | that agent's transcript |
| `POST /api/agent/:name/say {text}` | Owner typing. Goes through the adapter, and is posted to the queue only if it lints as STRATA |
| `GET /api/banners` | the banner list |
| `POST /api/banner/:id/ack` | acknowledge a banner |
| `GET /api/repo/branches` | branch list |
| `GET /api/repo/tree?ref=&path=` | a directory listing |
| `GET /api/repo/file?ref=&path=` | a file |
| `GET /api/repo/log?ref=` | commits |

## 5. Hard rules
- Transcripts and state live in `courier-data/` on the PC. They are **never committed**, because the repo is public.
- Only STRATA messages go into the queue.
- No secrets anywhere in the repo or in logs.
- The courier never pushes to `main`, merges, rebases branches other than `relay/queue`, or force-pushes.
- Banners are mandatory for: TO owner; a lint failure; any request to push or merge to main; no reply within 20 min; a delivery that can't be verified; an adapter that is unavailable.
- Work happens on branch `tools/courier-002` (folders `courier/` and `console/`). `relay/queue` changes only through `relay.js`.

## 6. Who builds what
| Agent | Job |
|---|---|
| Codex | the courier loop, the server API and the codex-cli adapter; first, report the CLI's models and session-resume support |
| Freebuff | `console/index.html` (plus its CSS and JS) against the API in §4, using a mock-data mode so it doesn't wait for Codex |
| Abacus | (a) a STUDIO-COURIER salvage note: what code and lessons carry over; (b) a Windows readiness check: Node version, git and push access, whether the Codex CLI is installed and signed in. Report only; installs need the Owner's OK. (c) Later, run the pilot on the Owner's PC |
| Sentinel | read-only review of this spec: terms compliance, public-repo exposure, secret handling, banner coverage |
| GPT | design review of this spec; later, rule on whether the CLI model is acceptable for auditing |

## 7. Pilot pass criterion
One real auditor round trip, measured from the queue ledger and confirmed by ls-remote:
- posted, then delivered, then answered;
- zero manual triggers;
- zero Codex model calls on the routine path.
