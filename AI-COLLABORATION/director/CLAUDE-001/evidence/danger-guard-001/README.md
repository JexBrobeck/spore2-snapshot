# DANGER-GUARD-001 (EX-G01) — candidate `candidate/danger-guard-001@f51906c` on `bad45ff`

Director-authored, 2026-12-05, Linux x64, Node 24.23.0, Chrome via `tests/serve.js`.

**Defect (live on main `bad45ff`):** `frontdoor.js:193–194` deleted `data-danger` after the first confirmed action and never restored it. After one confirmed New planet or New solar system, the next tap of the same button replaced the world with no question, for the rest of the page.
**Fix:** restore the marker synchronously in the `finally` (one line). Diff: `frontdoor.js` 1 line, `tests/run.js` registers `v_danger_guard` at both widths, new `tests/v_danger_guard.js`.

| Build | 400×850 | 1400×850 |
|---|---|---|
| `bad45ff` (main) | 8 passed, **6 failed** (still guarded / asks again / world kept, for both buttons) | 8 / **6** |
| `f51906c` (candidate) | **14 / 0** | **14 / 0** |

`quick-pages-f51906c.log` (`node tests/run.js --pages`): 54 of 56; `v_ledger` (1 failure, "Next box opens taller", 125px) and `v_frame3` (page.click timeout) fail **identically on `bad45ff`** in this host, so they are pre-existing, not caused by this change, and are reported separately for triage. `v_danger_guard` is registered in the full page tier, not the quick tier.
Not run: the full model tier (no model file touched; it runs post-merge under DIR-D146), native iPhone.
