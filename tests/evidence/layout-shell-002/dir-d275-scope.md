# DIR-D273 / DIR-D275 — the oracle's in-page exports, and the runtime that hid them

**Finding (LS-HARN-03).** `ls-authority.js`'s `SNAP` named the module-level `VERSION` (lines 61 and 67 of `7aafeb3`).
Playwright sends a function to the page as its own source text, so under Node every `SNAP` threw
`ReferenceError: VERSION is not defined` in the page: `check-layout-shell` S-12 and `v_visual005_r3` were broken outright,
and had been since DIR-D266.

**Why the bun evidence never saw it.** Bun's transpiler folds a module-level `const` into the function body it compiles,
so bun's own `SNAP.toString()` is self-contained and the name never reaches the page. The bun runs were not wrong about
what they measured; they were measuring a source that bun had already repaired. This is the settled answer to DIR-D273
step 3, printed by `tests/ls_scope_probe.js` against the same pinned file:

```
$ node tests/ls_scope_probe.js <7aafeb3 oracle>        # d275-probe-node-7aafeb3.log
runtime: node 22.13.0
SNAP source lines that name the version:
  19: if (!id.ok) return { version: VERSION, ok: false, why: id.why };
  25: return { version: VERSION, ok: true, world: id.world, settings: id.settings, hash: id.world,
this runtime folds a module const into fn.toString(): false
run in a page context with no module scope: ReferenceError: VERSION is not defined

$ bun tests/ls_scope_probe.js <7aafeb3 oracle>         # d275-probe-bun-7aafeb3.log
runtime: bun 1.4.2
SNAP source lines that name the version:
  19: return { version: "ls-authority/2", ok: !1, why: id.why };
  22: version: "ls-authority/2",
this runtime folds a module const into fn.toString(): true
run in a page context with no module scope: ok (version ls-authority/2 read inside the page)
```

After the fix both runtimes print `run in a page context with no module scope: ok` (`d275-probe-node-fixed.log`,
`d275-probe-bun-fixed.log`).

## The fix — A02: nothing about the reading changes

`SNAP` keeps its own copy of the version as a literal (`const VERSION_LITERAL = 'ls-authority/2';`) and returns it in
both branches. Nothing else moved:

- the version string is still `ls-authority/2`, everywhere;
- the digest's inputs are still `world` = `Saves.hash(Saves.snapshot())` and `settings` =
  `Saves.hash({ captureSettings })`, and `player` is still the only excluded setting — `speed` and `goals` are still
  compared (`settingsKept: ["goals","speed"]`, `excluded: ["player"]` in every reading);
- `compare()` still refuses a reading without a valid world hash, settings hash, finite bank, live RNG stream or a
  verified pause, and no exception is caught or suppressed anywhere.

A module-level assertion now runs when the oracle loads: it throws unless `SNAP.toString()` contains `VERSION` and does
not contain the bare name, so the literal and `VERSION` cannot drift apart and the ReferenceError class cannot return
unnoticed. `ls-authority.js` is the only non-test file in the change (`d275-code.diff`).

## A03 — the acceptance is a real Chromium page, run by Node

`tests/ls_authority_scope.js` (in the `--full --pages` tier, `tests/run.js`) hands **each** in-page export to
`page.evaluate` and requires it to come back: `SNAP`, `RESUME`, `NODE_SAMPLE`, `NODE_COMPARE`. A rejected promise is the
failure; `runner-gate` counts it. It reports its own runtime, so the log can never be read as evidence for another one.
`d275-scope-node.log`, `runner: 13 passed, 0 failed` — under Node 22.13.0 with Playwright 1.65.2, `page.evaluate` for
`SNAP` returning `{"version":"ls-authority/2","ok":true,"vp":[430,932]}`.

Against the pre-fix oracle, the same suite through the same page (`d275-prefix-oracle-fail.log`):

```
FAIL LS-SCOPE-01 SNAP executes through page.evaluate in Chromium and carries the version —
  {"threw":"page.evaluate: ReferenceError: VERSION is not defined\n    at read …
runner: 7 passed, 6 failed (returned counts) — FAILED: 6 check(s) failed
```

`RESUME` fails there too, as a consequence: the reading that pauses the world never completed.

## A04 — the plant, and the restored candidate

The plant is a copy of `SNAP` whose source names a module-scope constant, assembled from string parts so no transpiler
can fold the name away. It goes through the same `page.evaluate` call (`d275-scope-node.log`):

```
PASS LS-SCOPE-06 the plant is rejected in the page with ReferenceError naming the variable —
  {"threw":"page.evaluate: ReferenceError: VERSION is not defined\n    at SNAP_planted (eval at evaluate (:370:30), …"}
PASS LS-SCOPE-07 the restored oracle passes the same page.evaluate check again —
  {"threw":null,"version":"ls-authority/2","ok":true}
```

The plant is `SNAP` only in the sense asked for: a copy that reintroduces the module reference. The candidate itself was
never broken in this run — the real-file check is the next paragraph.

## The pre-fix oracle against the same check, and the restoration

`7aafeb3`'s `ls-authority.js` was written over the working copy, the suite was run, and the fixed file was restored from
a byte-compared backup:

| step | file | result |
| --- | --- | --- |
| backup | fixed `ls-authority.js` → `/tmp`, `cmp` clean | `backup ok` |
| plant | `git show 7aafeb3:… > ls-authority.js` | `7 passed, 6 failed`, `page.evaluate: ReferenceError: VERSION is not defined` (`d275-prefix-oracle-fail.log`) |
| restore | fixed copy back, `cmp -s` against the backup | `restored, byte-identical to the fixed copy`; `git diff --stat` still `1 file changed, 19 insertions(+), 3 deletions(-)` |
| re-run | same suite, same runtime | `runner: 13 passed, 0 failed` (`d275-scope-node.log`) |

## A05 / A07 — S-12 and r3 under Node

Runtime record (`d275-runtime.log`): MINGW64_NT-10.0-26300 x86_64, **node v22.13.0**, bun 1.4.2, Playwright 1.65.2,
chromium-1255, oracle = working tree, baseline pin `7aafeb3`.

| run | file | result |
| --- | --- | --- |
| S-12 clean, 430×932 | `d275-s12-node-430x932.log` | `runner: 4 passed, 0 failed` — exit 0 |
| S-12 `PLANT=settingsdrift` | `d275-s12-node-430x932-settingsdrift.log` | p9 FAIL `diffs:{"desktop":["settings"],"back":["settings"]}` |
| S-12 `PLANT=resumeboundary` | `d275-s12-node-430x932-resumeboundary.log` | p9 FAIL `why:{"desktop":["second: the world was not paused at this boundary (play=true)"]}`, `pausedAt.desk:false` |
| S-12 `PLANT=deskswap` | `d275-s12-node-430x932-deskswap.log` | p8 FAIL `sameNodeAcrossDesktop:{"tools":[false,true],"danger":[true,true]}`, `phoneDesk:false` |
| r3 430×932 | `d275-r3-node-430x932.log` | `runner: 62 passed, 0 failed` — exit 0 |
| r3 1400×850 | `d275-r3-node-1400x850.log` | `runner: 62 passed, 0 failed` — exit 0 |

Each plant log also carries the harness's own summary assertion (`S-12 placement survives one in-page phone → desktop →
phone resize`) failing, because that assertion aggregates p1…p9; the earlier bun plant logs have the same shape.

S-12 is the **phone contract** and only exists from a phone viewport (`const phone = vp.w <= 520`). Started at 1400×850 it
prints `NOT APPLICABLE S-12 — phone contract` and runs no checks, so the runner reports `0 passed, 0 failed — FAILED: no
checks ran` (`d275-s12-node-1400x850-not-applicable.log`). That is the suite's layout gate, not a result for or against
this fix; S-12 is recorded at its designed start, 430×932.

## A06 — what the change touches

`git diff --stat 7aafeb3` (pre-commit, which is the commit itself): the two paths this revision edits are
`AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js` (19 insertions, 3 deletions) and `tests/run.js` (one line:
the new suite in the `--full --pages` list), plus new files under `tests/` and this evidence directory. No product file —
`frame.js`, `story.js`, `index.html` and the rest — is touched. The post-push `git diff --stat 7aafeb3 <pin>` is reported
with the pin.

## Limits, stated plainly

- **Host.** Everything above ran on this Windows host with node 22.13.0, not the qualified `linux-x64` / node 24.23.0
  runtime. Both are non-qualified by `tests/run.js`'s own banner, which says so in every log where it printed.
- **Playwright resolution.** The tree has no `node_modules`; bun resolves Playwright from its global package cache. Node
  was given `NODE_PATH` pointing at junctions to the same `playwright@1.65.2` / `playwright-core@1.65.2` packages, so the
  library and browser build are the ones this project already used — not a different install.
- **DIR-D273's original step 2** asked only for a vm-context check. That check is kept as `LS-SCOPE-08/09` (a second net
  over the same source), but it is not the acceptance and is not relied on: under bun a module reference is folded away
  before any of this can see it, which is exactly the failure mode this item exists to close.
- **Not re-run:** the full bun tier and `ls_journal`. Neither is touched by this change beyond `tests/run.js` gaining one
  suite name; the last full-tier record on this branch is DIR-D269's, three files, unchanged and unrelabelled.
