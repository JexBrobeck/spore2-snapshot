# The Linux baseline: how the Director captures it (DIR-D288, DIR-D289)

The harness selects a baseline by the platform and the browser build it was recorded on
(`check-layout-shell.js`, the `baseline-index.json` block). A run on a platform or build with no entry is
refused: its S-02 rows report INCONCLUSIVE with the reason, never PASS. `baseline-main.json` is the
win32/bun Chromium capture and stays byte-identical.

## What the Director runs on Linux

Use a worktree of `main` at `4dc39a8` with this staging branch's harness paths on top (the three files
below), so the capture's `sha` records the product build it was taken from.

```
BASE_OUT=AI-COLLABORATION/preflight/layout-shell-001/baseline-linux.json \
CAPTURE=1 LOGDIR=... \
MATRIX='chromium:360x740,chromium:390x844,chromium:400x850,chromium:412x915,chromium:430x932,chromium:1400x850' \
node AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
```

One run per viewport. The first run writes `baseline-linux.json` with:

- `sha` — `git rev-parse --short HEAD` of the product tree (must be `4dc39a8`)
- `platform` — `linux`
- `browser`, `browserBuild` — `chromium` and the build the run used (`browser.version()`)
- `runtime` — `node <version>` or `bun <version>`
- `fixture` and `fixtureSha256`
- `command` — `run-layout-shell.js` (or `LS_COMMAND` when set)

and appends the matching entry to `baseline-index.json` (`CAPTURE-INDEX` in the log). Later viewport
runs add their viewport to the same file and rewrite the same entry; nothing else is touched.

## What to commit to the staging branch

- `baseline-linux.json` (new)
- `baseline-index.json` (the new Linux entry; `baseline-main.json` untouched)

Then the branch tip is the successor pin: `candidate/layout-shell-002` fast-forwards to it.

## Checks

- `git diff 4dc39a8 -- frame.css frame.js frontdoor.js mapui.js story.js index.html` is empty on the
  staging tip: the successor is harness-only and the product files are byte-identical to `547edbc`.
- The `baseline-main.json` blob hash is unchanged from `547edbc`.
- On win32 the harness selects the existing entry and compares as before; on Linux it selects the new
  one. A Linux run with no entry reports `no baseline recorded for linux chromium <build> ...` in
  `S-02.matched` and `S-02.delta`, and both stay INCONCLUSIVE.
