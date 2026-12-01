# PERF-002 controlled browser execution checkpoint

- Local date: 2026-11-30 (America/Chicago)
- Tooling checkout: `6b34063f04ca9727416c09f3ac3a29b9899aeade`
- Frozen production target: `2caed7592d12c417c87a0affb346bd037c8e2f56`
- Tooling worktree: detached, separate from `codex/collab-001-m1-evidence`
- Node: 24.22.3 x64
- Chrome: system Google Chrome, headless 158.0.0.0
- Viewport: 1400 x 850
- DPR reported by page: 2
- CPU throttle: 1

## Syntax validation

`node --check` passed for all eight delivered JavaScript files:

- `lib/audit.js`
- `lib/page.js`
- `lib/profile.js`
- `memory-cycles.js`
- `perf-closeup.js`
- `preflight.js`
- `self-test.js`
- `transitions.js`

## Self-test

Expected by authorization: 73 passing checks.

Observed: failed and aborted; no passing total was produced.

The first failures were caused by the repository-state probe reporting
`productionMatchesFrozen: false`. On Windows, `lib/audit.js:108` and
`lib/audit.js:117` pass POSIX single-quoted pathspecs through
`child_process.execSync`, whose default shell is `cmd.exe`. The status command
fails and the diff command returns a nonzero error code even though the same
diff executed directly through PowerShell returns exit 0.

After the invalid memory run produced no rows, `self-test.js:330` dereferenced
`m1.measurements.rows[0].exit` and terminated with:

`TypeError: Cannot read properties of undefined (reading 'exit')`

The raw memory result left by the aborted self-test is preserved beside this
checkpoint. No utility source was corrected or retried.

## Desktop preflight

Command environment was the documented Windows equivalent of:

`W=1400 H=850 CPU=1 node tests/serve.js AI-COLLABORATION/reference/audit-tools/preflight.js`

Observed exit code: 1.

Observed runner result: 0 passed, 1 failed. The page reported 18 errors. The
first reported errors were:

- `ReferenceError: Saves is not defined`
- `ReferenceError: Cannot access 'frame' before initialization`

The TDZ source is visible in frozen production `loop.js`: line 10 invokes
`draw()` before line 11 initializes `let frame = 0`. A draw-time access through
the shared page scope can therefore read `frame` while it is uninitialized.
The existing runner records only `String(error)`, not browser stacks, so the
raw preflight result contains the exact error messages but no browser stack.

The preflight JSON also records:

- WebGL capability probe: passed.
- Shared page scope probe: passed.
- `window.__vis3d`, `window.__sys`, and `window.__planet`: present.
- GPU renderer and surface tier: not reached because preflight stopped before
  fixture load and surface mount.
- Repository validity: incorrectly reported false by the Windows pathspec
  defect described above.

## Disposition

The preflight prerequisite did not succeed. In accordance with the authorized
failure handling, `perf-closeup.js`, `memory-cycles.js`, and `transitions.js`
were not executed. No CPU profiles or timeline traces were created. No
production, test, diagnostic, fixture, threshold, or reference-hash file was
modified.

