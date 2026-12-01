# PERF-002-WIN verification manifest

- Verification checkout: `0643a5df355857516bfc239e2e9c97544b0ca4d5`
- Tooling correction: `58f351bc97bb03850b090d2465193522b98e5d15`
- Frozen production identity target: `2caed7592d12c417c87a0affb346bd037c8e2f56`
- Environment: Windows x64; Node.js 24.22.3
- Disposition: PASS

| Artifact | Provenance | Status |
|---|---|---|
| `raw-validation-output.md` | Eight `node --check` invocations followed by `self-test.js` | Original execution transcript; process exit 0 |

## Findings

- All eight JavaScript files passed syntax validation.
- Self-test completed: 87 passed, 0 failed; exit 0.
- Tooling SHA was reported as `58f351bc97bb03850b090d2465193522b98e5d15`.
- Production identity was reported as `identical`, with `productionMatchesFrozen: true` and Git exit status 0.
- Git revisions and pathspecs were exercised through argument arrays without Windows shell quoting.
- Git errors were classified as unknown identity, not as production drift.
- No self-test crash or unexpected exception occurred.

## Commands

Using `C:\Users\Brendan\AppData\Local\spore2-audit-deps\runtime\node-v24.22.3-win-x64\node.exe` with process-local `NODE_PATH=C:\Users\Brendan\AppData\Local\spore2-audit-deps\packages\node_modules`:

- `node --check <each of the eight audit-tool JavaScript files>`
- `node AI-COLLABORATION\reference\audit-tools\self-test.js`

