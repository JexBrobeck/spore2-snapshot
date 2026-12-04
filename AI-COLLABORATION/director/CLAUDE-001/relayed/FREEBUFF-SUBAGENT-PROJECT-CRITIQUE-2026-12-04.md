I'll start by mapping the workspace, then run the auditor alongside my own read-through.

Large multi-directory project — let me find its spine: the entry docs, the current-state handoffs, and the existing audit folders.

This is a "Spore 2 Planet Lab" sim with many snapshot folders plus a heavy AI-collaboration doc process. I'll hand the codebase to the auditor while I read the current-state handoffs.

The auditor's verdict overlaps my read, but I want my own numbers rather than trusting its figures. Measuring the repo directly.

Now verifying the sharpest claims myself: the red gate, the stale ledger, doc sprawl, and the actual code of the change.

I read the live tree (`frontdoor-001`), the two audit ledgers, the preflight, the failing logs, and the actual `frame.js` diff; the auditor independently ran the model tier and the page harness. Here is my own critique, with the numbers I measured rather than quoted.

## Verdict

The game is real. The project that surrounds it is the problem.

Measured in `frontdoor-001` (HEAD `29c340b`, `candidate/phone-fit-001`): 25,936 lines of game code against 2,353 tracked `.md` files, 1,758 of them under `AI-COLLABORATION`, 103 `.log` files, one 74,467-byte checker script, 17 worktrees, 2.2 GB on disk. The code is 112 changed files / +4,341 lines over `main`; the bookkeeping that is supposed to authorise it is five days older than the work.

## Scores

| | Auditor | My read |
|---|---|---|
| SPEC | 7 | **7** — promise is met, acceptance isn't |
| DESIGN | 5 | **5** |
| CORRECTNESS | 6 | **6** |
| QUALITY | 3 | **3** |
| Process health (my addition) | — | **2** |

## Findings, ranked

**1. The failing check is almost certainly the check, not the app — and nobody has said so.** `checks-360x740-4755c61.log:21` and `checks-430x932-4755c61.log:21` both fail PF-A15f, but on *different elements*: at 360 the wrong pair is `#advice .fr-advice-why` and `.fr-banner .fr-why` (busy250 false), while `raise` and `#play` are true; at 430 it is `#advice` and `#play` that are false, `raise` true. A guard that is broken for a specific control fails on that control every time. A guard that is merely *racing its own release* fails on whichever control the harness sampled late — which is what these two runs show. And PF-A15f ("still holds 350 ms after release") is in direct tension with PF-F03, accepted in the same document: banner removal is supposed to wait for the lift and then happen *promptly* (`preflight.md` §OW/PF-F03, "waits and then happens promptly after the lift"). You cannot simultaneously require dismissal within ~200 ms of release and require the busy flag still true at 250 ms. `preflight.md` lists this ambiguously as "either an app guard gap or an over-strict subcheck"; the divergence between viewports is the evidence that decides it — it is the subcheck. It is still un-decided, which is the actual defect.

**2. The ledger does not know the live work exists.** `AI-COLLABORATION/AUDIT-LEDGER.md` says "Last updated: 2026-11-29" and has **0** matches for `FRONTDOOR-001`, `PHONE-FIT-001` and `THIRD-PARTY-NOTICES-001`. Six work packages landed without a row, while the protocol (`README.md` §Status) says a finding closes only when the ledger records it. `gate-runtime-001` and `candidate/sim-fix-001a` also exist only in `git worktree list`. Right now the newest evidence and the record that authorises it point at different commits — that single fact makes every other claim in the repo unfalsifiable.

**3. The one artifact that maps work to code doesn't map the work.** `branch-table.md` has 0 matches for `phone-fit`; the live branch is not in it, and `main` is pinned at `5011a3cd` while the work is 39 commits ahead. The table is reliably wrong.

**4. The process has become the product.** 1,758 collaboration documents for 26k lines of game code, append-only: seven `UI-001-P2-DESIGN-RESOLUTION*.md` revisions and four "FINAL/SPEC-FINAL/VALIDATION/DECISION-PACKAGE" files sit side by side with equal standing. Seven worktrees carry the **identical** `REVIEW-BRIEF.md` (md5 `30b54e4a…`, all 17 copies) describing build 60 while the source is build 108+. `tests/results/` still tops out at `60-full-pages.json` and `recheck-108-*`; the honest "*not run*" baseline is the newest thing in the folder. A reader cannot tell current from superseded, so the docs are not evidence — they are sediment.

**5. Design: the guard is a global, not an owner.** The fix is `window.__fingerBusy` (`input.js`, one export line) synthesised into existence by re-dispatching `pointercancel` from a `pointerup` listener in `frame.js`, then polled by seven independent `setInterval`s (800/200/800/600/400/800 ms plus banner timers) inside a 406-line file that already does layout, gestures, z-order, banners, tool cards, atlas, minimap. Emitting a synthetic `pointercancel` is asserting an event that did not happen — a lie inside the layer whose whole selling point is "never pretend". The 74 KB checker now verifies the flag's cadence, which is why the check drifts from the user promise.

**6. The 21 MB zip is committed (`Spore 2 Planet Lab.zip`, blob `2cc7200`) and checked out 17 times** — ~357 MB of the same binary, `.git` 324 MB, in a project with "no build step, no libraries". `REVIEW-BRIEF.md:13` says "no libraries" while `vendor/three` (660 KB) is bundled and Google Fonts are fetched at runtime — contradicting your own `THIRD-PARTY-NOTICES.md`.

## What is genuinely good

The honesty discipline is exceptional and rare: the preflight states the round is not green, the *base* negative controls reproduce each bug before the fix ("BUG REPRODUCED" on `61b09cd`, 3 mutations, no `__fingerBusy`), PF-F05 refuses to call synthetic WebKit gestures native, PF-F06 makes inconclusive exit 2 instead of 0, and PF-F04 split one over-reported check into nine. The model tier is not theatre (25/25 on my spot check, 300 checks green on the auditor's run). Those are practices most teams never reach.

## The brief's six questions — answered only where I could verify

**4 (do the tests grade themselves?)** Partly yes: the page checks are precise and adversarial, but PF-A15f now measures the guard's timer rather than the user-visible promise, and the *desktop* clock-reflow (OW-03) is asserted nowhere.
**5 (riskiest places to change):** `frame.js` (seven jobs, seven clocks); `sim.js` at 5,272 lines / 178 functions; the dual year pipeline (`_yearStages` / `_yearStages60`, `sim.js:1631`/`:1683`) — two implementations of the same year is a determinism hazard by construction.
**1, 2, 3, 6:** I did **not** read the climate, brain or determinism code, so I will not score them. The knockouts (30/46) and the environment experiment (+2.15 home advantage, seed sd 2.06, interaction one-sided) are correctly reported as *not establishing* environmental adaptation — credit for that.

## The single pass I would do

Decide PF-A15f, write the ledger rows for all six packages in the same commit, and re-run at 360×740, 430×932 **and the gate's own 400×850** (`GATE-POLICY.md:11`) to a green exit 0. Then freeze: no new work package opens while the ledger is stale. Nothing else in those 2.2 GB is worth doing first.