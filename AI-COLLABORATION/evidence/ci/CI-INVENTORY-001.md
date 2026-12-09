# CI-INVENTORY-001 — source inventory and diagnostic plan

Date: 2026-12-09. Hosted run examined: `48393785425` (not rerun, per AD-D015).
Sources read: `4dc39a8` (main) and `eb938df` (candidate) in local worktrees.
This document is evidence only. No product file, harness file, test assertion or CI setting was changed.

Preserved: `587391c` (integration), `eb938df` (candidate), `dcadbc1` (main). R1a remains frozen at `0a67d05` and `38e1ac2`.

---

# Part A — CI-RECOVERY-001

## A1. Where the divergence comes from (inventory)

**The test.** `tests/v_save_safety_recovery.js`, 140 lines, nine checks, all inside one `page.evaluate` (so they cannot time out on a locator). Its setup path is:

```
__restart(Object.assign({}, PlanetSim.DEFAULTS, {seed}))   // replace the world
click('svimport')                                           // open the import box
await Saves.check(input, 'replacement')                     // parse and validate the fixture
return worldHash()
```

No pause, no wait, and no check on the goals record before the import starts.

**The identity that decides "stale".**

| where | what |
| --- | --- |
| `saves.js:395` | `snapshot()` writes `g.settings = { goals: Goals.state(), speed, player }` |
| `saves.js:490` | capture keeps `world = hash(g)` and `settings = hash({ captureSettings: g.settings })` |
| `saves.js:667` | the confirmation compares `world + ':' + settings === capture.identity` |
| `saves.js:316` | the world hash skips `when`, `settings` and `meta` at the top level; the settings hash does not skip them, because its top-level key is `captureSettings` |

So `settings.goals.mem` is inside the identity. That matches the CI report exactly: world hash equal, settings hash different, differing path `settings.goals.mem`.

**What writes `mem` after the capture.**

| where | what |
| --- | --- |
| `goals.js:61` | a fresh record is `{ on, done:{}, paid:{}, flags:{}, mem:{} }` |
| `goals.js:76` | `check()` inserts `G.mem[planetKey()] = {}` for the current planet, then runs the milestones |
| `goals.js` end | `setInterval(…check(), 2000)`, plus `check()` on `spore2:lab`, `spore2:export` and `setOn` |
| `goals.js` end | `state: () => JSON.parse(JSON.stringify(G))` — the deep clone the identity hashes |
| `goals.js:61`/`planetKey()` | the key is derived from the current body name (or `cur`), which changes when the world is replaced |

`__restart()` (`loop.js:41` → `restart()`) installs a new world, so the planet key changes. The first goals tick after the restart inserts a new, empty `mem` entry. If that tick lands between the capture snapshot and the confirmation snapshot, the world hash is unchanged and the settings hash moves. The import is then refused with "world changed during the backup", the setup check fails, and the checks that depend on the setup (`good !== null`) fail with it. That is the four-failure pattern CI reported: one root failure and dependent assertions, all in the same group.

**Independent prior evidence.** `S-10-D301-SUPPLEMENT.md` §2 found the same window on a settled start with no tray open and on `main`: the settings digest moved from `1a89e0c09f5f75ce` to `d711c5ce771eb423` inside a 5 s window while the world digest, RNG, bank and year did not move. D301-F1 recorded the rule that follows: a settled start needs at least 1 s after `restoreGame` before the first read. `tests/evidence/recovery-stale-001/README.md` already localises a settings change to `["settings.player"]` and reports 9/9 at 430×932 and 1400×850.

## A2. Could a settled pause and a stable settings identity before import remove the race?

**Yes, for the empty-entry race, under two conditions.** The settle must (i) hold the world still, and (ii) let the goals record materialise its `mem` entry for the current planet key *before* the capture, so that no later tick can add another key inside the confirmation window.

- The record is idempotent after the first tick for a given key: `check()` writes `G.mem[key] = {}` only when the key is absent, and keeps the same object afterwards. So one full period (2 s) after the restart is enough for the key to exist; a second read 2.2 s later proves the settings hash no longer moves.
- A settle does **not** weaken the guard, because it changes only *when the capture is taken*. The comparison expression, the identity and every rejection stay as they are.
- **The limit is real and must be reported.** `mem` also carries milestone memory (for example `m.low = 1` in the sea-level milestone). A genuine memory write has the same path prefix `settings.goals.mem`. A fix must therefore separate an empty, lazily created entry from a value-bearing one. Removing `goals.mem` from the identity, or normalising settings differences, is out of scope and prohibited: that would hide a real settings change.

**Controls that must survive any settle** (all already exist in the file): an authorised intervening world mutation must still invalidate the confirmation (`Staged bytes retain the isolated pre-mutation snapshot`, `An authorized intervening mutation invalidates the confirmation…`), a refused stage readback and a corrupt readback must still reject while preserving the earlier backup, and the successful retry must still promote the verified backup.

## A3. Smallest useful diagnostic run (qualified Linux, later)

1. **Read the CI detail line first.** On a failed setup the test prints the newest RECOVERY-STALE-001 record whole (6 000-character cap). That line names the `phase` (`after-queue`, `after-readback`, `before-replace`), `worldEqual`, `settingsEqual` and the paths. Expected: `worldEqual: true`, `settingsEqual: false`, `["settings.goals.mem"]`. This costs no rerun and confirms or refutes the whole hypothesis.
2. **Probe the same run, read-only.** A probe script (not the tier) that repeats `prepare()` and records, at the capture and at the confirmation: `JSON.stringify(Goals.state().mem)`, the settings hash, the world hash, the step counter and `__restart`'s seed. Twenty runs. If the empty key appears between the two reads, the cause is proven.
3. **Harness-only candidate, measured before any product change.** Settle 2.2 s after `__restart`, then require the settings hash to be equal across two reads 2.2 s apart, then import. Twenty runs, then the three negative controls (a real `settings.player` change, a world step, a thrown stage readback). If the negative controls still reject and the positive case passes, the race is closed without touching the product guard.
4. Only then decide whether the product needs anything at all. The empty-entry question (`mem[key] = {}` carrying no information) is a separate, explicit decision with its own negative control, not part of this repair.

## A4. What I did not do

I did not reproduce this on Windows (an unqualified runtime) and I did not edit the test. The four failing check names are not in the repository, so the cascade above is a source-level explanation, not a reading of the CI log; step 1 of A3 closes that gap.

---

# Part B — CI-B47-001

## B1. Source inventory

| item | fact |
| --- | --- |
| test | `tests/v_b47.js`, 50 lines; the candidate version differs from main only in its last assertion (the organism card). The pre-assertion path is the same on both. |
| first assertion | after the first map tap ("Tapping the map sets an artifact down"). Every earlier step is `page.evaluate`, `page.screenshot` or `page.click`. |
| first `page.click` | line 6: `await page.click('.fr-tool[data-ftool="artifact"]')`, right after `await openTools(page)` |
| timeout | Playwright's default 30 000 ms. No explicit timeout is set for this action anywhere in the repo, so 30 000 ms is the default budget, not a chosen one. |
| a thrown step | aborts before any `check()`, so the runner reports 0 passed and 0 failed. That is the observed "incomplete, zero assertions". |
| framing | `tests/serve.js`: Chromium, viewport `W×H` (phone runs use 400×850, `isMobile` true), `page.route` blocks web fonts, page and console errors are collected and printed as `page errors: …` |
| phone layout (candidate) | `#stage.ls-phone`; `.fr-railtoggle { display: none !important }`; the controls are moved into `.ls-tray` sections that start `hidden`, opened from `.ls-dockbtn[data-dock="…"]` |
| `tests/toolrail.js` (candidate) | `openTools` first calls `openTray(page,'experiment')` when `.fr-tools` has no client rects, then falls back to clicking `.fr-railtoggle`. The whole body is inside `try{…}catch{}`, and the fallback target is `display:none` on a phone. |
| `tests/trays.js` (candidate, new) | `openTray` returns `false` when `.ls-dock` is absent or `display:none`; clicks the dock button only when `aria-expanded !== 'true'`; waits 220 ms |

Two properties follow from the code alone:

1. A failure of `openTray` is **silent**. It returns `false`, `openTools` swallows that, the legacy toggle is hidden on a phone, and the very next statement is a 30 s `page.click`. This is the shape that produces "zero assertions".
2. The first click is on a button that lives inside a tray which starts `hidden`. If the tray is not open at that moment, the locator cannot become visible, and the only symptom is the timeout.

## B2. Candidate causes, ranked, with the instrument that would settle each

| # | cause | why it fits | how to confirm |
| --- | --- | --- | --- |
| 1 | the Experiment tray never opened: `.ls-dock` was absent or `display:none`, the `data-dock="experiment"` button was missing, or it was already `aria-expanded="true"` while its body was hidden | matches the silent `openTray` failure and the hidden tray body | counts plus attributes of `.ls-dock`, `.ls-dockbtn[data-dock="experiment"]`, `.ls-tray[data-tray="experiment"]`, `.fr-tools`; computed `display` of each; `#stage` class list |
| 2 | the tool exists but cannot be actioned: `ic.hidden` (because its `#tools` button is hidden), zero rect, or clipped by the tray's `height: 36%` / `max-height: 75%` with `overflow` so Playwright cannot scroll it into view | the artifact icon is the 13th of 14 in the column | per-button `getClientRects().length`, `offsetParent`, bounding box; tray `clientHeight`/`scrollHeight`; number of visible tools; which tool index lies outside the clip |
| 3 | the click lands on something else: `pointer-events` or a covering element (tray header, toolcard, toast) | the phone tray stacks several bands | `document.elementFromPoint` at each tool's centre, and a screenshot at the moment of failure |
| 4 | Play state: line 3 presses Play inside `page.evaluate`, and the earlier rail comment says Play folds the rail away | a race between the play press and the tray open | `#play aria-pressed` and `window.__lsTray` read immediately before the click |

## B3. Instrumentation that establishes the exact blocked locator

All of this is test-side and read-only. No assertion changes, no product change, no harness contract change.

1. **`clickOrExplain(page, selector, label)`** in a shared helper: try the click with a short timeout (5 s) inside a probe script; on failure, print one JSON line and take a screenshot; then rethrow. The same helper, used only by the probe, keeps the tier's own timeout untouched.
2. **The dump** for that JSON line: selector; match count; per match: tag, classes, `data-*`, `getClientRects().length`, bounding box, computed `display`/`visibility`/`opacity`/`pointer-events`, `hidden`, `aria-expanded`; the ancestor chain to `#stage` with each element's box, `overflow` and `display`; `elementFromPoint` at the centre; visible-tray list (`document.querySelectorAll('.ls-tray:not([hidden])')`); `window.__lsTray`; `#play aria-pressed`; `#stage` class list; `innerWidth`/`innerHeight`.
3. **A sequence probe** (a standalone script, not a tier suite) that captures that dump at four points: after `page.goto`, after welcome and Play, after the zoom, and after `openTools`. The first point where the rail stops being reachable names the step.
4. **Read `page errors:` in the CI log first.** `serve.js` already prints up to five page errors and the first console errors. A thrown script there would explain a shell that never applied the phone trays. This costs nothing and can pre-empt steps 1–3.
5. **Desktop comparison.** Run the same probe once at 1400×850. If the desktop path passes, the fault is in the phone tray path (`trays.js`, `toolrail.js`, or the `.ls-*` CSS), not in the artifact tool or its data.

## B4. Smallest useful qualified-Linux plan

1. Read the CI log's `page errors:` line and the last log line of `v_b47`. (No run.)
2. One sequence probe at 400×850 on `eb938df`: three runs. It names the blocked locator and the failing step.
3. One probe at 1400×850: tells whether the fault is phone-only.
4. Decide, from the evidence only, whether the defect is test-side (the old rail toggle is gone on a phone, so a test must open the tray) or product-side (a tray that cannot open, or a tool that cannot be reached inside it).

## B5. What I did not do

I did not run the test on Windows, did not raise or lower any timeout in the tier, and did not change `toolrail.js`, `trays.js`, `v_b47.js`, `frame.css`, `frame.js` or `serve.js`. The ranked causes are read from source; the run that would prove one of them is step 2 above.

---

# Freeze and preservation

- `0a67d05` and `38e1ac2` (cognition R1a): frozen, unchanged, not touched by this document.
- `eb938df` (candidate), `587391c` (integration), `dcadbc1` (main): untouched; no branch was moved and nothing was pushed.
- Publication to main stays held pending hosted-evidence disposition and the prescribed knockouts. Qualified Linux bit-exactness remains owed.
