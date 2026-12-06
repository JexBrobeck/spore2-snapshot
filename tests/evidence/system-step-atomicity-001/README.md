# SYSTEM-STEP-ATOMICITY-001 — Stage B evidence (Linux, qualified runtime)

Node 24.23.0, Chrome at /usr/bin/google-chrome, harness from Codex's Stage B (`956ce15`) merged at `24b5b2c`, probe adapted at `08aa02b`, production pin selectable at `6fce73a`. Fix: `ce37444` (`loop.js` only). Each run: `EP_STAGE_B_CASE`, `EP_STAGE_B_RECIPE`, `W`, `H=850`, `EP_STAGE_B_PRODUCTION`, then `node tests/serve.js tests/v_exec_parity_b_played.js`.

| Run | Production | Result |
|---|---|---|
| `main-MR-400` (failing-first control: main's `loop.js` on this harness) | `ad2db99` code | **4 passed, 4 failed**: every switch arm, "physical advancement 2/1" (EP-B-F01 reproduced); hold arms pass |
| `fix-MR-400` | `ce37444` | 8/8 (all four switch arms pass, including reload) |
| `fix-pending-RM-400`, `fix-pending-MR-1400`, `fix-pending-RM-1400` | `ce37444` | 8/8 each |
| `fix-FV-400`, `fix-first-visit-M-U-1400` | `ce37444` | 6/6 each: the absent-Roamer split arm now advances Patch time (EP-B-F02 closed) |
| `fix-repeat-MR-400` | `ce37444` | 3/3 (state, RNG and attempts match at 0, 48, 480 steps) |
| `fix-hold-M-400` | `ce37444` | 1/1 (real frame save hold) |

All 16 switch arms (MR, RM × 400, 1400 × M/R × continue/reload) pass on the fix. Not yet run here: ST-13 (planet with no animals), ST-14 (unclaimed sentinel), ST-19 (old saves with pending `_half`), ST-18 480-step unprobed twins, the planted duplicate/omitted-work mutants (ST-20), and Windows.

## Round 2 (after AUD-D207)

| Run | Production | Result |
|---|---|---|
| `fix2-pending-{MR,RM}-{400,1400}` | `117a115` (fix + SSA-A04 comment) | **10/10 each**, including the new SSA-A01 arms `*-switch-reload-switchfirst` (switch → save → reload → complete) for both owners: 8/8 switch-first arms pass |
| `main-switchfirst-MR-400` (failing-first for SSA-A01) | main's `loop.js` | 4 pass / 6 fail: every switch arm, including both switch-first arms, "physical advancement 2/1" |
| `mutA-owner-ignored-MR-400` (ST-20 planted: `owed = []`) | local mutant, not pushed | **0/10**: duplicate physical advancement caught on every arm |
| `mutB-split-no-roamer-FV-400` (ST-20 planted: completion path gets a stub roamer when absent) | local mutant, not pushed | **5/6**: only `absent-split` fails; the other five pass, so the oracle is specific |

Mutants keep the probe's source anchors intact, so their failures are behavioural, not instrumentation errors (a first attempt that broke the anchors was discarded as non-evidence). Still open: ST-13 (no animals), ST-14 (full unclaimed-sentinel contract), ST-18 (instrumented vs unprobed equivalence), ST-19 (old saves with pending `_half`), Windows.

## SSA-A02 reproduction (AUD-D211 §2.3), candidate `0a5e88b`, Chromium, both widths identical

`ssa-a02-repro.js` (measurement only, not a tier suite; run with `tests/serve.js`). Each planet's `step()` is wrapped to count whole steps; the transaction is measured from the attempt that returned false to the call that completed it. Clean = every world present throughout took exactly one whole step, calendar +1 step (1/48 year), no half left.

| ID | Action while the half is pending | Result |
|---|---|---|
| baseline | none | clean: both worlds 1 step, calendar +1/48 |
| A02a | claim a third world | survivors 1 step each; the new world joins mid-transaction and takes 0 steps that transaction. Membership changed inside the transaction; no double step |
| **A02b** | **restart the pending owner** | **DEFECT: the two surviving worlds took 2 whole steps each while the calendar advanced one step**; the owner's `_half` vanished with the old planet and the next call took the full path again. Confirms GPT's source finding |
| A02c | restart a world already advanced this transaction | survivors 1 step; the replacement takes 0 this transaction; owner completes. No double step |
| A02e | replace the whole system (`__newGame`) | the old system and its `_half` are discarded together; the new system starts at t=0 and its first step completes normally — the explicit lifecycle end the policy requires |
| A02d | save/reload, then an authority action | **not yet run** — needs the Stage B save/reload path |

Limits: creative mode was on, so claim spend (bank Δ) is untested; Roamer visits are not exposed as a counter and were not measured. DIR-D212 policy (refuse claim and planet restart while any `_half` is pending) removes A02a and A02b by construction.
