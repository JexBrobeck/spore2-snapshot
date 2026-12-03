# CODEX-007 preflight

## A. Smoke artifact portability

Tooling successor of 4427a6b22d1a9976ce71955764d0af7ac42e8f71. Reuses the earlier QA browser artifact helper from codex/qa-001-browser-artifacts. The original boot assertion is unchanged. Each process creates a fresh child of the configured BROWSER_ARTIFACT_DIR or OS temporary directory. Offline synthetic command node --test tests/t_smoke_artifacts.node.cjs passed. Its two child executions used distinct scratch directories and wrote only the expected mock screenshot, with cleanup. It does not establish browser screenshot success.

Original failed browser logs remain in evidence commit a71f8739870f88470f8d679cb1ace2482a0f1eb8, under collab-001-codex004-induction/runner-native-1400.log and companion native, formal and software logs. Those failures were Windows EPERM at C:/tmp/smoke.png.

After explicit host release, set BROWSER_ARTIFACT_DIR to a fresh disposable directory, NODE_PATH to the already installed Playwright modules, CHROME_PATH to the qualified executable, PAGE_PROFILE=native, W=1400, H=850 and DPR=1. Run node tests/serve.js tests/v_smoke.js, preserve its transcript and screenshot, confirm PNG signature and resolved parent, and repeat with W=400, H=850, DPR=2. Keep the full paired-control sweep separate and preserve inherited BASELINE-001 assertions as failures in both arms wherever observed.

## B. Mature save qualification plan

Start on canonical 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5, using exact committed fixture copies. Living blob de8100030ed24b952121002e786aac82ba93c2a3, settled ade447c82c76a586f4e0829b33981a89130d2a92, mature d64fbc662872278968007c6ea8f1107a77b6bde0. Run independent fresh desktop and phone contexts per fixture. No persistent user profile.

- Pause and use the actual file chooser and preview/apply path from saves.js. Wait for asynchronous application and autosave completion. Confirm reported world/site identity, lineage IDs for each ecological category, settlement records and counts. A successful preview alone does not establish restore.
- Capture canonical save fingerprint and explicit saved random-state fields; use Saves.hash and the committed codec. Compare import, manual slot read-back, reload and explicit restore, plus a downloaded file reimported in a second fresh context. Keep raw exported files in disposable storage. Record digest and structural state, and distinguish non-authoritative UI state from model values.
- Compare identical deterministic post-load steps across a direct imported control and restored run. Preserve step/clock, stored RNG and lineage/settlement evidence.
- For QA-002-SAVE, exercise deletion through the existing gate in a separate context. Record IndexedDB success, blocked and error independently with open handles and timing. Assert empty slots only after confirmed deletion and verify the state after reload. Retain a controlled blocked result separately when available. The previous gate's shared completion handler cannot distinguish a blocked deletion from successful deletion. The bounded successful retest at c1fe508 leaves the original intermittency open.

C and D follow A and B. Candidate 6 bdee60ff5016fcdbda4f1fb33051a7af7f27db60 and all historical research remain unchanged. No intensive execution was conducted during preflight.
