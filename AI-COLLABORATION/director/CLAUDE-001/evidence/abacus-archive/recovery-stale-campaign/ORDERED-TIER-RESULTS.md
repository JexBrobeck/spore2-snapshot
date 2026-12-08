# RECOVERY-STALE-001 — reproduction campaign, ordered tier (Abacus host)

**Branch:** `abacus/recovery-stale-campaign` from `candidate/recovery-stale-001@74d3f69`.
**Candidate pinned:** `74d3f690580737aaa1ba216b581a3904c85a7fed` (`git ls-remote` confirmed).
**Assignment:** DIR-D227. Read-only. **No game file was modified.**
**Result: 6/6 ordered runs, both widths, every suite green. The signature did NOT reproduce.**

This supersedes the isolated-only campaign in `RESULTS.md`. That file is kept as it was written, because its conclusion — that running `--only v_save_safety_recovery` cannot reach the signature's precondition — is still true and still worth reading. This file is the campaign that could reach it.

---

## 1. Runtime — unchanged, and still not qualified

| Item | Value |
|---|---|
| Node | **24.22.0** (this app's bundled `AbacusBot.exe`) |
| V8 | `15.2.124.43-electron.0` |
| Platform | **win32 x64** |
| Qualified Linux / Node 24.23.0 | **not available on this host** |
| `qualified` per `tests/reference-runtime.js` | **false on every run** |
| Playwright | **not installed** — driven by a stand-in, §4 |
| Acorn | **not installed** (`t_loadorder` cannot run) |

## 2. What was run

`node tests/run.js --full --pages --only v_smoke,v_clock,v_watch,v_watch_purity,v_saves,v_save_safety,v_save_safety_recovery`

That is the full-tier order up to and including the suite under test, so **`v_save_safety_recovery` runs directly after `v_saves` and `v_save_safety`, at both widths** — the positional condition the known signature names. The desktop passes follow the phone passes, exactly as `tests/run.js:26` orders them.

## 3. Results

| Run | Suites ok | `v_save_safety_recovery` phone | `v_save_safety_recovery` desktop | `RECOVERY-STALE-001` line |
|---|---|---|---|---|
| 1 | **10 / 10** | **ok** 9 / 0, 14.9 s | **ok** 9 / 0, 14.2 s | none |
| 2 | **10 / 10** | **ok** 9 / 0, 14.9 s | **ok** 9 / 0, 13.1 s | none |
| 3 | **10 / 10** | **ok** 9 / 0, 13.3 s | **ok** 9 / 0, 13.4 s | none |
| 4 | **10 / 10** | **ok** 9 / 0, 15.7 s | **ok** 9 / 0, 15.9 s | none |
| 5 | **10 / 10** | **ok** 9 / 0, 14.7 s | **ok** 9 / 0, 14.0 s | none |
| 6 | **10 / 10** | **ok** 9 / 0, 13.7 s | **ok** 9 / 0, 13.4 s | none |

**60 suite executions, 0 failures. 108 `v_save_safety_recovery` checks passed, 0 failed.** `grep RECOVERY-STALE-001` over all six logs: **no match in any of them** — the setup predicate never failed, so the diagnostic never printed.

The neighbouring suites, for the record: `v_smoke` 1, `v_clock` 10, `v_watch` 2, `v_watch_purity` 6, `v_saves` 31, `v_save_safety` 12 — identical at both widths, every run.

## 4. The stand-in, and what it cost to make trustworthy

`tests/serve.js:7` requires Playwright, which is **not installed** here. I drove the same `serve.js` and the same test files through a stand-in that speaks CDP to the on-disk Chromium (`%LOCALAPPDATA%\ms-playwright\chromium-1255`), loaded from **outside the repository** via `NODE_PATH` so no harness change enters the candidate.

**Five of my early "findings" were the stand-in, not the game.** Each is recorded because the same mistake is easy to repeat:

| Symptom | Real cause | Fix |
|---|---|---|
| `v_clock`: *"Pause stops the clock — 8 steps"* | `click` used `element.click()`, which fires no trusted input event, so `#play` never toggled | hit-test the centre, then `Input.dispatchMouseEvent` press/release |
| `v_smoke`: *`page.screenshot is not a function`* | not implemented | `Page.captureScreenshot` |
| `page.evaluate` returning `{}` or `undefined` | CDP `returnByValue` silently drops NaN/Infinity/-0 and strings | read `result.type`, fall back to `description` |
| `v_clock` `#play` invisible after `v_smoke` | the screenshot/`{}` bugs above cascading | same fixes |
| `v_watch`: *`… is not a function`* | `tests/fp.js` exports an **IIFE string**; a regex "is it callable" test called its result | try calling; if it throws *not a function*, re-evaluate the string bare — exactly Playwright's rule |

**The lesson worth keeping: a failing suite under a substitute harness is not evidence about the code under test.** Every one of the above would have been a false finding had I reported it.

**Residual limitation, stated plainly:** the stand-in polls `waitForFunction` over CDP where Playwright polls in-page. Timing differs. A race that appears only under real Playwright would not be seen here. These runs are **not** claimed equivalent to a Playwright run.

## 5. What this establishes, and what it does not

**Establishes:** on this host, at both widths, with the required predecessor suites in order, `v_save_safety_recovery` passed 12 times out of 12, and its setup predicate never failed.

**Does not establish:**
- That the defect is absent. Six runs is a sample, and the signature is intermittent by definition.
- Anything about the **qualified runtime**. Phone-width layout timing is exactly what differs between V8 13.6.233.17 (qualified) and this host's V8 15.2.124.43.
- Anything about **real Playwright** (§4).
- Anything about `outcome=world-changed` as a category — it never occurred, so nothing here tests the diagnostic's accuracy when it does.

## 6. Recommendation

1. **Report this as a non-reproduction on a non-qualified host, not as a fix confirmation.** The Director's signature came from somewhere; six greens here do not retract it.
2. **The remaining gap is the runtime, not the campaign.** Running this exact command on qualified Linux/Node 24.23.0 with real Playwright is the only version of this that settles it. Everything else is in place: the command, the ordering, the runner.
3. If it must be pushed further on this host, raise the run count and keep the ordering — but expect the value to be low until the runtime matches.

---

*Prepared by Abacus. The runner's own `qualified:false` line is the authority on the runtime; this document does not override it.*
