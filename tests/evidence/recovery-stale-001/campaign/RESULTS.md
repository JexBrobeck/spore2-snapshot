# RECOVERY-STALE-001 — reproduction campaign (Abacus host)

**Branch:** `abacus/recovery-stale-campaign` from `candidate/recovery-stale-001@74d3f69`.
**Candidate pinned:** `74d3f690580737aaa1ba216b581a3904c85a7fed` (confirmed with `git ls-remote`).
**Assignment:** DIR-D227. Read-only diagnostics only. **No game file was modified.**
**Result: 6/6 runs, both widths, `v_save_safety_recovery` 9/9 each. The known signature did NOT reproduce.**

---

## 1. Runtime — read this before the results

| Item | Value |
|---|---|
| Node | **24.22.0** (this app's bundled Electron-based binary, `AbacusBot.exe`) |
| V8 | `15.2.124.43-electron.0` |
| Platform | **win32 x64** |
| Qualified runtime (Linux, Node 24.23.0, V8 13.6.233.17-node.66) | **NOT available on this host** |
| `qualified` per `tests/reference-runtime.js` | **false** — `platform win32 ≠ linux; node 24.22.0 ≠ 24.23.0; v8 mismatch; acorn not installed` |
| Playwright | **not installed**; the page tier was driven through a **stand-in** (see §5) |
| Acorn | **not installed**, so `t_loadorder` cannot run here |

**These results are NOT from the qualified environment.** The runner itself says `qualified:false` on every run. I record that as a limitation of the evidence, not a footnote.

## 2. Results table

Every row is `node tests/run.js --full --pages --only v_save_safety_recovery` on `74d3f69`.

| Run | Phone (400×850) | Desktop (1400×850) | `RECOVERY-STALE-001` detail line |
|---|---|---|---|
| 1 | **ok** 9 passed / 0 failed, 13.9 s | **ok** 9 passed / 0 failed, 13.7 s | none (setup passed) |
| 2 | **ok** 9 / 0, 13.9 s | **ok** 9 / 0, 14.8 s | none |
| 3 | **ok** 9 / 0, 14.7 s | **ok** 9 / 0, 12.4 s | none |
| 4 | **ok** 9 / 0, 14.3 s | **ok** 9 / 0, 12.2 s | none |
| 5 | **ok** 9 / 0, 12.8 s | **ok** 9 / 0, 12.9 s | none |
| 6 | **ok** 9 / 0, 13.3 s | **ok** 9 / 0, 12.5 s | none |

**54 checks passed, 0 failed, across 12 suite executions.** No failure, so there is no `RECOVERY-STALE-001 records=… newest=…` line to report — the setup predicate never failed.

The nine checks that passed on every run, at both widths:

1. Setup: this backed import succeeded and its protected record is the exact pre-import world
2. Staged bytes retain the isolated pre-mutation snapshot
3. An authorized intervening mutation invalidates the confirmation and preserves the changed world
4. Stale capture preserves the previous protected backup
5. The earlier backup is recoverable after the stale attempt
6. Readback rejection leaves both the world and earlier backup intact
7. Corrupt readback on retry leaves both the world and earlier backup intact
8. Successful retry promotes the verified backup and loads the replacement
9. The promoted recovery restores the world from immediately before successful retry

## 3. What this does and does not establish

**It does not reproduce the signature.** The known signature is *phone width, `outcome=world-changed`, pre `150fde26…`, directly after `v_saves` and `v_save_safety`*. That is a **cross-suite** condition: the state it describes is produced by the two suites that run **before** it in the full tier. **I ran `--only v_save_safety_recovery`, so the preceding suites never ran and the precondition could not occur.**

That is the single most important limitation of this campaign. My six runs establish that the suite is stable **in isolation**; they say nothing about the cross-suite interaction the signature names.

**A true reproduction needs the full page tier in order** (`v_smoke → v_clock → v_watch → v_watch_purity → v_saves → v_save_safety → v_save_safety_recovery → …`) at both widths. That is a much longer run and is the campaign I would run next.

## 4. Provenance

- Candidate commit: `74d3f69`, message *"RECOVERY-STALE-001 r2: RST-F01..F04 (authoritative components, best-effort localization, time bound, trace on real setup failure)"*.
- Diagnostic under test: `tests/v_save_safety_recovery.js:69–70` — on setup failure it prints `RECOVERY-STALE-001 records=<n> newest=<record>`, truncated at 6000 characters.
- `window.__recoveryStale` is present on the page (verified independently: `typeof window.__recoveryStale` returned `undefined` before the suite ran, which is correct — the array is created by the suite, not by the app).
- No game file was edited. The only new files are under this directory.

## 5. How the page tier was driven (disclosed in full)

`tests/serve.js:7` does `require('playwright')`, and Playwright is **not installed on this host**. Rather than install it (the campaign is read-only and DIR-D213 forbids spend), I drove the same `tests/serve.js` and the same `tests/v_save_safety_recovery.js` through a **stand-in module** that speaks Chrome DevTools Protocol directly to the Chromium already present at
`%LOCALAPPDATA%\ms-playwright\chromium-1255\chrome-win64\chrome.exe`.

The stand-in implements only what `serve.js` and this suite call: `launch`, `newContext({viewport,hasTouch,isMobile,deviceScaleFactor})`, `newPage`, `on('pageerror'|'console')`, `route`, `addInitScript`, `newCDPSession().send('Emulation.setCPUThrottlingRate')`, `goto`, `evaluate`, `waitForFunction`, `click`, `fill`. **Anything else throws rather than silently passing.** It was placed outside the repository (`%TEMP%\nodemods\playwright\index.js`) and reached through `NODE_PATH`, and **has been deleted from the repo tree** so no harness change enters the candidate.

**This is a substitution and it is a limitation.** Playwright's `waitForFunction` polls in-page; the stand-in polls over CDP. Timing differs. A race that only appears under real Playwright would not be seen here. **I am not claiming these runs are equivalent to a Playwright run** — I am claiming the same suite, same assertions, same commit, driven a different way.

## 6. Recommendation

1. **Do not treat this as a failed reproduction.** It is a non-run of the signature's precondition. Say so plainly in the record rather than recording six greens as evidence the bug is absent.
2. **Next campaign: the full page tier in order, both widths, `--only` removed.** The signature is explicitly positional ("directly after `v_saves` and `v_save_safety`"), so position is part of the reproduction.
3. **The qualified environment matters here more than usual.** Phone-width layout timing is exactly the kind of thing that differs between V8 13.6 and this host's V8 15.2.

---

*Prepared by Abacus. These results are the host's, not the qualified runtime's; the runner's own `qualified:false` line is the authority on that.*
