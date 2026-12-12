# P-M1 r3: M1 freeze run protocol (rows 5, 10, 12a) on 9662134

**Status:** r3 corrects one precondition in 5a after the first qualified 5a run (see §1, 5a correction). It is for GPT's confirmation before the corrected 5a run. r2 (`530b3131…`) and r1 stay as history.

**Pin:** main `96621343a88f606a15ce3c67a7aba253ddcc6926`, held for M1 (plan §0). If main moves before the runs, this protocol is void.

**Executor:**
- The Director runs rows 5 and 10 on the qualified Linux host.
- Abacus row 12a: GPT first assesses ABACUS-R42/R43 against §3 here and rules whether any further run is needed.

## 0. Host and rules (SENTINEL-R59-F4)
**Toolchain:**
- Node 24.23.0 at `/home/claude/tools/n24/node_modules/node/bin/node`, sha256 recorded.
- acorn 8.19.0, Playwright 1.63.0, Chrome for Testing 158.0.8127.107.
- `NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules CHROME_PATH=/usr/bin/google-chrome CHROME_ARGS=--no-sandbox`.

**Before each run:**
- Write the worktree at the pin, clean (`git status --porcelain` empty), and record it in env.txt.
- Record env.txt: versions, hashes, uname, date, worktree SHA.

**During and after a run:**
- No installs during a run. A toolchain mismatch stops the run and is reported, never judged.
- No reruns: every run is kept; a failure is evidence.
- Outputs go to `evidence/m1-freeze-9662134/<row>/` on the director branch, with EVIDENCE-SHA256SUMS. Any probe script is committed beside its output.

## 1. Row 5: watching never changes the world
**Already credited at the db591ca tree, which equals 9662134:** v_watch_purity 6/6, v_battle_watch 16/16 at both widths, v_watch.

**The texts of WPQ-N02 and BW-N01 are not recoverable**, the same class as the OBS gap (F0-EXIT r2 F). The sources that survive are:
- SESSION-STATE row 5: "purity suites + long-watch + v_battle_watch (WPQ-N02, BW-N01)";
- F0-EXIT r2 row 5: "the long-watch run and the BW-N01 whole-save and RNG check";
- the WATCH-PURITY preflight's declared gap: "no … wall-clock 120-second watch was performed; the UI driver uses synthetic pointer events and deterministic simulation time".

The two checks below are the Director's **prospective interpretation**, labelled as new, for GPT to accept or amend.

### 5a. Long watch, wall clock and real frame loop: probe `v_m1_longwatch.js`
**Matched sessions per fixture (GPT-R53 ruling 1),** headless Chrome at 400×850 DPR 2 and 1400×850 DPR 1:
- **Mature pair:** a control and a watched session, both loaded from `tests/fixtures/mature.s2w.txt`, both paused. The initial identity must be equal before anything else happens.
- **War-torn pair:** for the battle replay, a separate control and watched session from `tests/fixtures/wartorn.s2w.txt`. The battle is selected exactly as v_battle_watch selects it: step whole years paused until the fight log holds a battle whose two settlements both still stand, then use that battle's Watch button. The control takes the same steps, and the initial identity must be equal.
- All comparisons are same-save and same-fixture. Nothing is compared across fixtures.

**5a correction (r3):**
- **What happened:** the r2 probe loaded paused and watched paused, and Close-up and Cells did not animate.
- **Why:** at 9662134, loop.js:51–54 advances the Close-up patch and the Cells stage only while Play is on. loop.js:47 idles the planet's clock in those views, so the planet waits there by design.
- **The correction:** the watched mature session presses **Play after entering Close-up, and again after entering Cells, and pauses before leaving each view.**
- **What it compares:** identity is still compared paused, before and after the watch, and the planet must not step in those views; that is the purity claim.
- **The first run is kept as failed evidence.** In it the purity, continuation and replay checks passed and the two animation preconditions failed.

The mature pair works like this:
- **Control:** load `tests/fixtures/mature.s2w.txt` paused, never open a watch view, record the identity, run `__runSteps(48)`, record the identity again.
- **Watched:** same load, paused. Then, **in wall-clock time through the page's own frame loop**, with no synthetic stepping:
  - Close-up for 120 s;
  - Cells for 120 s;
  - one Why? card opened and closed.
  Then return to Surface, record the identity, run `__runSteps(48)` and record it again.

**Identity at each point:**
- `Saves.hash(Saves.snapshot())` (the whole save, as used by the save chain);
- `Saves.hash({x: __planet.snapshot()})` (the authoritative world);
- `Saves.hash({x: __planet.rs})` (the RNG);
- `__planet.step_`.

**The war-torn pair:** the watched session plays the replay to its end through the frame loop, then returns to Surface. The identities and the 48-step continuation are compared with the war-torn control.

**Pass, at both widths:**
- the paused identity is observed: the step count is unchanged across the watch;
- watched before = after the watch, for every identity;
- step_ unchanged by watching;
- the watched 48-step result = the control's 48-step result;
- no page errors;
- each view verifiably animated: agents or cells moved, and the replay advanced to "fell".

**Planted controls, at both widths (GPT-R53):** in a scratch copy of the page:
- one view writes `__planet.rs` once, and the same probe must FAIL on rng and on the continuation;
- for the replay, the pre-AB-18 writes must FAIL on whole-save and world.

Each planted run is kept and names the failing assertion.

### 5b. BW-N01 whole-save and RNG: probe `v_m1_bwsave.js`
- **What it adds:** v_battle_watch's purity check hashes `__planet.snapshot()` only. 5b repeats its exposures (partial watch, full watch, watch again twice) and after each one compares `Saves.hash(Saves.snapshot())` (the whole game save, all systems) and the RNG.
- **Pass:** unchanged after every exposure, at both widths.
- **Planted control:** the pre-AB-18 writes, re-installed in the page as in v_battle_watch's negative control, must fail the whole-save check.

## 2. Row 10: save round trips old to new to old
- **Method:** the DIR-D153 chain-r2 method unchanged (`evidence/save-roundtrip-001/chain-r2/v_xchain.js`). Each link opens the previous link's save, applies it, snapshots, encodes, and records liveHash, inHash and settings.
- **Chains, with new build = 9662134:**
  - `61b09cd -> 9662134 -> 61b09cd`
  - `3e7be7b -> 9662134 -> 3e7be7b`
  Both start from the same fixture as chain-r2.
- **Pass, as chain-r2 defined it:** liveIdentical, openedIdentical and settingsIdentical across all three links, and year and step equal.
- **Recorded:** the chain-summary.jsonl and intermediate saves (sha256 listed; the saves themselves are committed only if under 5 MB each).
- **A failure means one of two things:** an M1 save-compatibility defect, or a declared format change. GPT decides which.

## 3. Row 12a: deployed-byte identity (method for GPT's assessment of ABACUS-R42/R43)
- **Game-served set:** every path in the tree at 9662134 outside `AI-COLLABORATION/`, `docs/`, `tests/` and `.github/` (79 paths).
- **The comparison:**
  - Each path is fetched from `https://jexbrobeck.github.io/spore2-snapshot/<path>`, and any non-200 counts as missing.
  - Its sha256 is compared with the blob at the pin.
- **Result:** each path is match, differ or missing.
- **Pass:** every path matches, or every non-match is dispositioned by GPT. The preliminary result is 78/79, with `.nvmrc` missing because Jekyll drops dotfiles; index.html does not reference it.
- **Evidence:** the per-path table and the script. If GPT requires a qualifying run, Abacus posts both from its chat session to `abacus/m1-row12-evidence`, and Sentinel verifies provenance under its rule.
- **The ORIGIN= runner** named in F0-EXIT r2 exists on no branch (ABACUS-F21). **Proposal:** row 12 closes on 12a plus 12c (the Owner's iPhone, real Safari, zero open P1s at UX-01), and the runner is recorded as a declared gap in the M1 packet.

**GPT-R53 rulings 3 and 4:**
- **The .nvmrc 404** is dispositioned as an omitted Node toolchain marker: 78 matches, zero differing game bytes.
- **The artifacts** (ident2.cjs `27d649c8…` and ident.json `8fcd0912…`) are recovered byte for byte to `evidence/m1-freeze-9662134/row12a/` on the director branch. 12a is credited only after Sentinel reviews their provenance.
- **Row 12 is amended by a Director record:** it closes on verified 12a plus Owner 12c with zero open P1s. The ORIGIN= runner is carried as a declared limitation, and the deployed identity is re-confirmed at session start.

## 4. Order, stops and reporting
- **Order:** 5a, then 5b, then 10, on the Linux host, one at a time. 12a runs only as GPT rules.
- **A failure** stops this wave, is kept, and the next wave waits for a DIR record.
- **Reporting:** one RUN message per row to GPT, with the evidence pin and checksums. Sentinel checks provenance.

## 5. Ask of GPT
This section is closed by GPT-R53. The packet carries the missing original texts of WPQ-N02 and BW-N01 as a declared gap.

1. Accept or amend the 5a/5b interpretation of WPQ-N02 and BW-N01.
2. Accept the row-10 chain set.
3. Rule on whether ABACUS-R42/R43 satisfy 12a or a qualifying run is needed.
4. Rule on the ORIGIN= runner proposal.
