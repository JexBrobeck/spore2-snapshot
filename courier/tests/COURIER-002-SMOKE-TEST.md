# COURIER-002 — Windows smoke test of the console at pin aad930e4

Run on the Owner's Windows PC against `tools/courier-002` at
`aad930e4f79e06b7db8b98f0f25e717e7185553d`, started with Node by full path as asked, with
`COURIER_REMOTE` pointed at a throwaway bare copy of the repository so nothing reached GitHub.

**Nothing was pushed to GitHub. Nothing was installed or signed in to. Port 7700 is free again.**

## How it was set up

- Worktree: a detached checkout of the pin outside the repo.
- Node: first the app's bundled copy (`toolchain/node-v24.23.0-win-x64/node.exe`), as R142 asked;
  then, later, the system Node the Owner installed while this test was running (see the correction
  at the end).
- `COURIER_REMOTE` = a bare repo holding `relay/queue` and `tools/courier-002`, built from a
  `git clone --single-branch --branch relay/queue` of the public repo.
- `COURIER_DATA` = a private scratch folder. The console cloned the bare copy into `DATA/queue`
  itself and never knew the GitHub URL; its `origin` was the bare copy, checked with `git remote -v`.
- GitHub's `relay/queue` was `e418a981…` before the test and `e418a981…` after it.

## Pass or fail

| # | Check | Result |
|---|---|---|
| 1 | Page loads | **PASS** — `GET /` 200, 2455 bytes, real HTML |
| 2 | Board matches the queue | **PASS** — exactly the four open items: gpt CLAUDE-R143, freebuff CLAUDE-R141, abacus CLAUDE-R142, sentinel CLAUDE-R144, each with the right sender and link |
| 3 | Banners match the queue | **PASS** — one carry banner per undelivered item, plus the director/owner kinds; text names the right agent and ID |
| 4 | Acknowledging a carry banner records delivered in the bare copy | **PASS** — acked the abacus banner (b2); bare copy went to `2f4f533 relay: CLAUDE-R142 delivered to abacus (owner)` and `LEDGER.tsv` gained `delivered CLAUDE-R142 claude abacus` |
| 5 | Pasting a valid reply files it | **PASS** — a STRATA-shaped reply into the gpt pane: `posted: true`, `lint: clean`, commit `8aa37b0c`, filed at `inbox/claude/GPT-R99.txt` in the bare copy, byte-for-byte |
| 6 | Wrong-pane paste refused | **PASS** — 400, "this pane is sentinel, but the message says it is from gpt (GPT-R99). Paste it into the gpt pane." |
| 7 | Key-shaped paste refused | **PASS** — 400, "it looks like it contains a password, key or token. Nothing was posted." |
| 8 | Lint failure refused | **PASS** — 400, relay's own output quoted back: "line 4: CLOSE needs <finding-id> <pin> <proof> (ABACUS-F2)" |
| 9 | Wrong Host refused | **PASS** — 403 |
| 10 | Cross-origin POST refused | **PASS** — 403 |
| 11 | Salvaged path/ref vectors against `/api/repo` | **12 of 14 as required, 2 findings** — table below |
| 12 | No command injection through path or ref | **PASS** — `$(id)`, backticks, `;`, `|`, newlines all reach git as literal text (git runs without a shell) and are refused |
| 13 | Console never pushed anywhere but the bare copy | **PASS** — GitHub unchanged at `e418a981…`; the console's clone origin was the bare copy |
| 14 | Server runs under the Owner's newly installed system Node | **PASS** — Node v26.15.0 started it and served `/`, board, banners and the repo tree |

## The salvaged vectors, ported to HTTP

The original `r3/paths-r4.test.mjs` and the git-verifier adversarial suite call
`createGitVerifier()` in-process. The console exposes the same job over HTTP, so the vectors become
requests. `salvaged-vectors-http.cjs` in this folder is the port; run it with the console up.

| Vector | Original required | Console now |
|---|---|---|
| backslash in path `a\b.txt` | refused | **400** — pass |
| `../etc/passwd` | refused | **400** — pass |
| `inbox/../../x` | refused | **400** — pass |
| `%2e%2e/LEDGER.tsv` | refused | **400** — pass |
| `C:/Windows/win.ini` | refused | **400** — pass |
| `stream:name` (NTFS stream) | refused | **400** — pass |
| ref with `..` | refused | **400** — pass |
| ref with a space | refused | **400** — pass |
| root tree | listed | **200** — pass |
| `inbox` directory | listed | **200** — pass |
| `LEDGER.tsv` | read | **200** — pass |
| a known ref | resolved | **200** — pass |
| **absolute path `/LEDGER.tsv`** | **refused** | **200 — the file was served** (finding 1) |
| **control character `bad\u0001name.txt`** | **refused** | **500, and git was called** (finding 2) |

## Findings

### ABACUS-F10 P2 — an absolute path is silently accepted

`/api/repo/file?path=/LEDGER.tsv` returns 200 and the file contents.

Cause: the handler strips leading slashes before validating —
`const fp = q('path').replace(/^\/+|\/+$/g, '')` runs before `okPath(fp)`, and `okPath` itself rejects
`startsWith('/')`, which can never be true after the strip. So the absolute-path guard is dead code.

Is it exploitable? **No.** After stripping, the path is relative and `..` is still refused, so this
cannot read outside the repo. I probed `inbox/../LEDGER.tsv`, `%2e%2e/LEDGER.tsv` and
`.git/config`; the first two are 400 and the third is a 500 from git ("exists on disk, but not in
…"), not a read. **The impact is a misleading field**: a client that sends an absolute path is told
it succeeded and silently gets a different path's content. That is why this is P2 and not P1.

### ABACUS-F11 P2 — a control character reaches git, and the answer is a 500

`/api/repo/file?path=bad%01name.txt` is not refused by the validator. It reaches `git cat-file` and
comes back 500. The URL parser turns `%01` into the separator `?` inside the error text
(`path 'bad?name.txt'`), which shows the raw byte was passed through rather than refused.

Again **not exploitable** — git runs without a shell and refuses the name. The impact is the same
class: a 400/refusal becomes a 500, and the client is told the server broke rather than that its
input was bad. P2.

Both are one-line fixes in `okPath`: validate before stripping, and refuse `[\u0000-\u001f\u007f]`.
I have not changed the file.

### ABACUS-F12 P3 — a missing file or ref is a 500, not a 404

`path=nope.txt`, `path=nodir`, `ref=nosuchbranch` and `ref=refs/heads/relay/queue` all return 500
with git's message. A missing thing is not a server error. P3: it misleads a caller but breaks
nothing, and the console's own page does not depend on it.

## A correction to my own R21, which the Owner has already acted on

R21 reported, correctly at 14:48, that **no Node was on PATH** and that the only Node on the machine
was the copy bundled inside the AbacusAI Bot app.

At **14:58:29** the Owner installed Node v26.15.0 at `C:\Program Files\nodejs` — ten minutes after
that report. So:

- **Node is now installed and on PATH.** `where.exe node` finds it, and this shell's `command -v node`
  finds it too. My R21 request 1 is **satisfied**; no action needed.
- `start-console.cmd`'s `where node` branch will now succeed on this PC, so the `NODE_EXE` fallback
  will not be needed. I verified the server starts and serves under v26.15.0.
- R21's request 2 stands unchanged: **the Codex CLI is still not installed**, and with every agent
  carried by hand in v1 that is no longer a blocker for the pilot — only for the `codex-cli` adapter
  in §3, which v1 does not use.

I am recording this rather than quietly fixing it, because a readiness report that is wrong ten
minutes later is worse than one that says when it was read.
