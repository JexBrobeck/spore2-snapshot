# COLLAB-001 — PERF-002 execution evidence: disposition

**Archive record**

| Field | Value |
|---|---|
| Document | PERF-002 execution evidence — disposition |
| Path | `AI-COLLABORATION/COLLAB-001-EXECUTION-EVIDENCE-DISPOSITION.md` |
| Revision | 1 — first review of the executed evidence |
| Implementations involved | Tooling `6b34063f04ca9727416c09f3ac3a29b9899aeade`; frozen production `2caed7592d12c417c87a0affb346bd037c8e2f56` |
| Evidence reviewed | `88eb64d03253e6d6c7d9f8bd5b313793402abb35` on `codex/collab-001-m1-evidence`, approved by independent audit |
| Reviewed here | `PERF-002-EXECUTION-2026-11-30.md` and **both** raw JSON artifacts, read directly |
| Documentation commit | reported in the delivery message; recoverable with `git log --follow -- <path>` |
| Approval status | Evidence — developer-side review of an approved artifact set, not an acceptance |
| Outstanding | The complete bootstrap failure chain; see §5 |

---

## 1. What was executed

The authorized tools ran on Windows against the frozen implementation, in a detached tooling worktree at `6b34063f`:

- `node --check` — passed for all eight delivered JavaScript files.
- `self-test.js` — failed and aborted; no passing total was produced.
- Desktop preflight (`CPU=1`, 1400×850) — exit 1, runner result 0 passed / 1 failed, verdict `browser-error`.
- `perf-closeup.js`, `memory-cycles.js` and `transitions.js` — **not run**, because the preflight prerequisite did not
  succeed. No CPU profiles or timeline traces were produced.

The disposition was correct: a run that cannot reach a fixture must not be replaced by a run that ignores the reason.

## 2. The three confirmed defects

### 2.1 Windows Git compatibility failure — **confirmed verbatim**

Both raw artifacts carry the failed command in `repo.error`:

```
Command failed: git status --porcelain --untracked-files=normal -- . ':(exclude)AI-COLLABORATION'
```

`execSync` runs that string through `cmd.exe`, which does not honour POSIX single quotes, so the pathspec arrives
mangled and git exits non-zero. The consequences are visible in the same block:

| Field | Value | Meaning |
|---|---|---|
| `error` | the command above | the probe failed |
| `frozenAncestor` | `true` | the correct answer was still reachable |
| `productionMatchesFrozen` | `false` | **wrong** — read from a failed command as if it were a difference |
| `productionDirty` | `null` | unknown, left unset |

This is the same defect the correction `58f351b` fixes on `main`: arguments are passed as an array, and a non-zero,
non-difference status is classified `unknown` and given its own guard instead of being reported as drift.

### 2.2 The self-test measurement was **invalid, not poor** — confirmed

`PERF-002-self-test-memory-cycles-…4eb096.json` is not a performance result. It contains no measurement:

```
"validity": { "status": "invalid", "failed": 1 }
"measurements": { "rows": [], "warmup": [], "baseline": null, "cycles": 20, "warmupCycles": 2 }
"verdict": "invalid"
"classification": { "kind": "validity", "reason": "production-matches-frozen: …" }
```

The single invalidity is `production-matches-frozen` — that is, defect 2.1, not the build. The fixture did load and the
tile was found (`fixture-loads` and `living-tile` both `ok`), so the run was one guard away from measuring. It
produced zero rows, and `self-test.js:330` then read `measurements.rows[0].exit`, which is why the suite died with
`TypeError: Cannot read properties of undefined (reading 'exit')`.

Read carefully: the tooling reported invalidity correctly and then crashed while reporting it. Nothing in this artifact
says anything about frame time, geometry retention or heap.

### 2.3 Frame initialization exception — **confirmed, with a narrower claim than the checkpoint makes**

The frozen `loop.js` publishes `__sys` (which closes over `frame`), then runs the initial UI and drawing calls, then
declares `let frame = 0, aTick = 0`. Both artifacts record the resulting exception:

```
"errors": [ { "phase": "browser", "code": "E_PAGE_ERROR",
              "message": "Cannot access 'frame' before initialization" } ]
```

The checkpoint adds that `Saves is not defined` was also raised, which matches the mechanism: `saves.js` assigns
`window.Saves`, and `ui.js`/`places.js` call `Saves.esc` through the bare name.

## 3. Status of the two corrections

| Workstream | Commit | Ref | State |
|---|---|---|---|
| PERF-002-WIN — argument-array git, unknown-vs-drift separation, self-test hardening | `58f351bc97bb03850b090d2465193522b98e5d15` | `main` | Corrects 2.1 and the crash in 2.2; 87 checks report 0 failed |
| BOOT-001 — declare the loop counters first, boot after `DOMContentLoaded` | `2625b6e67d4128e750a862e68c9420e036028bf5` | `boot-001-frame-init` | Candidate; corrects 2.3 on paper only, see §5 |

Neither commit changes production in PERF-002-WIN's case, and BOOT-001 changes only `loop.js` and `index.html` on its
own branch. The frozen M1 implementation is untouched: `git diff 2caed75 main -- . ':(exclude)AI-COLLABORATION'` is
empty.

## 4. What the evidence establishes

1. The Windows Git defect is real, reproducible, and is the reason the self-test and preflight declined to validate.
2. The aborted memory self-test is an invalidity caused by that defect, and the crash after it is a tooling defect.
3. A frame-initialization exception occurred in the frozen implementation, and the TDZ is present in the source.
4. The measurement tools legitimately never ran, so **no M1 criterion was evaluated and no performance number exists.**

## 5. What the evidence does **not** establish

The checkpoint reports **eighteen page errors**; the preflight JSON's `errors` array contains **exactly one** entry and
no stack trace:

- The runner records `String(error)` only, so no browser stack, no source location beyond its own message.
- The other seventeen errors, and the `Saves is not defined` message, appear **only in the checkpoint narrative**; they
  are not in the raw artifact.
- The preflight attaches its page-error listener after the runner has already navigated, so errors raised earlier in
  boot are not observable in this record at all.

Therefore:

> **The complete bootstrap failure chain is not established.** That both defects existed is established; the order in
> which they fired, how many errors they produced, whether `Saves is not defined` preceded the frame exception, and
> what cascaded from what are **not** established by this evidence set.

Any statement that the eighteen-error cascade has been explained, reproduced or fixed would be unsupported. BOOT-001 is
a correction to two confirmed ordering defects; it is not a validated repair of an observed cascade, and its own
regression test has not been executed (no browser in the authoring environment).

Establishing the chain needs a run that captures `error.stack` per page error and attaches before navigation. That is a
change to the audit runner, outside PERF-002-WIN's authorization, and is proposed rather than made here.

## 6. One reading hazard in the preflight artifact

`preflight.json` reports `"validity": { "status": "valid" }` while also reporting `"verdict": "browser-error"` and an
`E_PAGE_ERROR`. Those two fields answer different questions — "was the preflight's own procedure well-formed" versus
"did the browser raise an error" — and the artifact is self-consistent. It is nonetheless easy to quote the `valid`
without the `browser-error` beside it. A reader taking `validity.status` alone would conclude the preflight passed.

## 7. Disposition

- Evidence accepted as a faithful record of a blocked run; the raw JSON is preserved unmodified in
  `renders/collab-001-m1-2caed75/` and was cherry-picked alone (`6cb4c93`), without `debug.log` and without the rest of
  the Codex branch.
- No M1 criterion is evaluated, no acceptance changes, and M1 remains frozen at `2caed75`.
- PERF-002-WIN is the correction for the invalidating defect; the run should be repeated on Windows after it is
  accepted, since that is the only environment that exercises the defect.
- BOOT-001 remains a candidate awaiting independent review, not a merged repair.
