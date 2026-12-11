
# M3 Stage B continuation port · GPT admission

Product pin 96621343a88f606a15ce3c67a7aba253ddcc6926. Harness source commit 8338dc8. GPT-R39 / F0-EXIT-001 r2 Addendum 2. The code delta is confined to tests. This submission seeks admission to run the qualified Linux matrix. Developer smoke and plants use truncated horizons.

## Matrix and verdicts

Run MR and RM, each at 400×850 and 1400×850. Each cell starts from one retained serialized mature/realms input, preserving RNG, body order, Normal-mode bank and settings, and common geological pace. The production slot Save, readback and Load run inside each fresh storage context before observation. The fixtures use the accepted Stage B artifact placement and mature selection. Record the source fixture hashes and the assembled input hash.

| Arm | Exposure | Observer and authority receipt |
| --- | --- | --- |
| A | Surface, with no town observation | Stage B loop, goal and save probes; authority at 0, 48 and 480 completed transactions |
| B | Open the established mature settlement through the production Town route, render its actual populated layout during the matched continuation, and leave through Town Back before each checkpoint | Same probes and authority receipts as A |
| C | Same observation and workload as B | Actual unmodified source responses for all three probe targets, no injected Stage B modules or route replacements, no checkpoint collector during the workload; terminal authority captured in a separate page evaluation after continuation |

The paused production manual driver shares a single browser event turn inside each arm. It counts explicit successful scheduler returns, limits total attempts, records all attempt returns including false ones, matches their sequences and checks physical step counts for every claimed body. A/B additionally verify the accepted Stage B attempt oracle against actual owner steps, completions, Roamer turns and Patch-work exposure. C records delivered body counters and Patch progress from production objects. Town receipts carry entry and exit, real populated layout draws and completed transaction positions. Each clean cell expects eight passing checks, including all three invariants, A/B equivalence at each boundary, B/C terminal equivalence and workload/exposure matching.

Whole authority is the production save tree across all bodies, including retained pending state and Roamers; only the save timestamp is omitted. Compare SHA-256 of the retained tree, the production world hash plus the separately captured settings hash, live per-body RNG, selection and Roamer/Patch rebinding. Exact tree differences report a first path. C's lack of probes is checked with both the loaded script hashes and the unwrapped manual function and absent probe global. Goals are disabled, wall-clock actions held outside the measurement event turn, and IDB keys, slot metadata, autosave metadata and hold state are compared. A/B separately reject an unexpected goal evaluation/grant or autosave/save request, capture or commit.

## Source anchors

- Scheduler ownership and the two Roamer paths are in [loop.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/loop.js#L18). The existing Stage B loop probe anchors on both calls through roamerOf, the manual entry, and the frame scheduler. Its arm code still uses the accepted transaction oracle.
- The observation enters through [view.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/view.js#L82), renders the actual town cache from [places.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/places.js#L12), and uses the real Back handler. The admitted surface scope is Town observation during a paused, explicitly stepped continuation.
- RECOVERY-STALE’s goal hold gate and capability logic remain in [goals.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/goals.js#L77). The existing goal observers anchor on the enabled check, evaluation, grant and interval without wrapping or bypassing the hold capability. Save/load use the ordinary slot path in [saves.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/saves.js#L438), with the same world/settings hash components as RECOVERY-STALE’s capture identity at line 532. The added anchor records even throttled autosave calls before the early return. The import recovery path stays separate from the slot workload.

## Commands

Use Node, Playwright and Chrome on the appropriate host, with NODE_PATH or CHROME_PATH where needed. No special frame or CPU options. Set a unique output path per command. The driver creates it and retains the frozen input, source and runtime provenance, arm receipts and compressed checkpoint trees.

Developer smoke:

    W=400 H=850 EP_M3_MODE=smoke EP_M3_RECIPE=MR EP_M3_OUT=/tmp/m3-smoke-mr400 node tests/serve.js tests/v_exec_parity_m3.js

Smoke boundaries are 0, 12 and 48. For controls, use separate output paths and repeat with EP_M3_PLANT set to one value below. Capture the real nonzero exit and the required discriminator.

| Plant | Expected discriminator |
| --- | --- |
| observation | A/B fails at 0 at the town size field. A local observation write affects both watched arms, so B/C can still match. |
| observer | Both probed arms receive the planted field write. A/B still matches at each boundary. B/C terminal disagrees. |
| owner | Reuse the accepted owed-owner bypass on B. The Stage B oracle rejects duplicate physical advancement, 2/1. |
| roamer | Reuse the accepted omitted-work discrimination on B’s existing-Roamer continuation by suppressing the owed-owner turn. The oracle rejects zero calls where one is due. The credited absent-Roamer experiment is not repeated. |

After GPT admission only, use the qualified Linux runtime and run:

    status=0
    for recipe in MR RM; do
      for width in 400 1400; do
        W=$width H=850 EP_M3_MODE=matrix EP_M3_RECIPE=$recipe EP_M3_PLANT= \
          EP_M3_OUT=/tmp/m3-stage-b-$recipe-$width node tests/serve.js tests/v_exec_parity_m3.js
        rc=$?
        printf "%s-%s exit %s\n" "$recipe" "$width" "$rc"
        if [ "$rc" -ne 0 ]; then status=1; fi
      done
    done
    test "$status" -eq 0

Keep all exits and raw evidence. The matrix contains twelve continuation arms. The accepted switch, switch-before-save and first-visit cases are credited under GPT-R39, and no separate historical repeat grid is scheduled.

## Developer smoke receipts

Windows developer runtime only, Node 24.22.3, Playwright 1.65.2, Chrome 158.0.8127.109. Clean smoke at harness 8338dc8 on MR/400 and RM/1400 each passed 8/8, exit 0. Each clean watched arm exposed 12 Town observations (entry, populated draw or exit) and returned 81 attempt results for 48 completions. Serialized start hashes were 00c85c49434d828fe168cd095d6b8a39d3d2c3be8ab5ce8e4f85bd48f4dad391 for MR/400 and 40f8d41fd6d48654a6417c64e9e57f904eaafeaa808d3be5c6f8b7cfd5aa6e27 for RM/1400.

The four MR/400 control invocations exited 1 with the expected discriminators. Observation failed A/B at 0 on the exact settlement size while B/C passed. Observer passed A/B and failed B/C terminal. Owner failed on R physical advancement 2/1. Roamer failed on M Roamer calls, 0 versus 1. These truncated results establish developer smoke and oracle discrimination. The full twelve-arm Linux matrix awaits admission.
