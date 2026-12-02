# Execution environment: verified capabilities and limits

Observed on 2026-12-02 in this cloud chat (`/workspace/chats/24cd7c935e4f6b1f6a218178`), Node v24.22.1,
4 vCPU, 7 GB RAM. Anything not marked verified is an assumption and is labelled as such.

## Verified

| Capability | Finding |
|---|---|
| Command duration | Hard ceiling of 5 minutes per cloud command; longer work must be split or detached. Verified by the tool's own refusal message. |
| Background execution | `BACKGROUND` process type is unavailable on this host. Verified. |
| Persistent processes | A detached server (`setsid nohup ... &`, log to file) survives between turns **within** the session; it does not survive an archive/restore. Verified across several turns on port 3000. |
| Session continuation | None. A turn ends when the assistant stops; work resumes only on a new Director message. No scheduler, cron or wake-on-timer exists among the available tools. Verified by inspecting the tool set. |
| Completion notification | None. Nothing messages or wakes the agent when detached work finishes; state must be polled in a later turn. |
| Parallel agents | Up to 6 per `spawn_agents` call, at most 20 running per session; subagents cannot spawn their own. Verified by use (six in one call). |
| Durable task queue | Not provided by the environment; a queue can only be a file in the repo, advanced by whoever reads it. |
| Checkpointing | Files are checkpointed per chat; dependencies (`node_modules`), build output and caches are excluded and must be reinstalled. Verified from the host contract and observed restores. |
| Browser | Cloud browser panel with a ticketed preview origin; WebGL renders at a few frames per second; port 3000 is the only served port and serves whichever worktree started it. Verified. Browser sessions are expendable and can be exhausted mid-turn. |
| Static server | `python3 -m http.server` works; `pkill -f "http.server 3000"` once killed the agent's own shell — start with `setsid`, stop by PID. Verified. |

## Session 2 browser findings (verified)

| Capability | Finding |
|---|---|
| Viewport control | `preview_playwright` with `page.setViewportSize({width,height})` plus `page.screenshot({path})` writes real 1280×800 PNGs into the workspace. `preview_screenshot` on its own captured a 320 px-wide viewport even after `setViewportSize`; use the Playwright path for review images. |
| Same-origin URL checks | A page can `fetch('./module.js')` and assert on its text, which is how a stale cached ES module was identified rather than guessed at. |
| ES module caching | The static server sends no cache headers, and Chromium reused a cached module across reloads even with a cache-busting query on the page URL. Module imports must carry their own `?v=` suffix. |
| Renderer measurement | `renderer.info.render.triangles/calls` and `renderer.info.memory.geometries` are readable per frame and differ substantially from build arithmetic (e.g. 43,033 built vs 99,217 submitted). Both must be reported; neither substitutes for the other. |
| Screenshot inspection | PNGs in the workspace can be read back as images through `read_files`, so visual claims can be checked against the picture instead of inferred from statistics. |

## Assumptions, stated as such

- That a new Director message is always available to resume work. The environment offers no way to create one.
- That a detached process left running is still alive in a later turn. It was, several times, but this is not guaranteed across restores.
- That browser availability will return. It has, but nothing replenishes it automatically.

## Consequence for autonomous execution

Unattended overnight continuation **cannot be claimed**. What the environment supports is a bounded session:
one Director message, then as much independent implementation, Node verification, commit and push as fits,
ending with a checkpoint that the next session can resume from in one read. That is the mechanism this
campaign uses, and the checkpoint file is the queue.

Proposal (not activated, needs authorisation): a `AOD-QUEUE.md` file listing bounded tasks, each with an owner
agent and a definition of done, plus a checkpoint that names the next three. A Director message of the form
"continue the queue" then yields one more bounded session with no further decisions required. This needs no
paid resource and no new service; it does need the Director to send that message, because nothing in this
environment can schedule it.
