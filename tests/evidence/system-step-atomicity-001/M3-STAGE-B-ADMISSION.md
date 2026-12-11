
# M3 Stage B continuation port · GPT admission

Product pin 96621343a88f606a15ce3c67a7aba253ddcc6926. Harness source commit 3526c983ace35cadc30238f86c5a206699b9b861. This admission document is committed separately after the harness source. GPT-R39 / F0-EXIT-001 r2 Addendum 2 defines the matrix. CLAUDE-R126 and GPT-R44 govern this successor. The code delta is confined to tests. This submission seeks admission to run the qualified Linux matrix. Developer smoke and plants use truncated horizons.

## Matrix and verdicts

Run MR and RM, each at 400×850 and 1400×850. Each cell starts from one retained serialized mature/realms input, preserving RNG, body order, Normal-mode bank and settings, and common geological pace. The production slot Save, readback and Load run inside each fresh storage context before observation. The fixtures use the accepted Stage B artifact placement and mature selection. Record the source fixture hashes and the assembled input hash.

| Arm | Exposure | Observer and authority receipt |
| --- | --- | --- |
| A | Surface, with no town observation | Stage B loop, goal and save probes; authority at 0, 48 and 480 completed transactions |
| B | Open the established mature settlement through the production Town route, render its actual populated layout during the matched continuation, and leave through Town Back before each checkpoint | Same probes and authority receipts as A |
| C | Same observation and workload as B | Actual unmodified source responses for all three probe targets, no injected Stage B modules or route replacements, and no authority capture between entry and terminal |

After production load and setup, each arm takes a complete starting authority receipt immediately before the first observation or scheduler attempt in the same browser event turn. A/B and B/C independently compare these pre-observation receipts. Checkpoint 0 remains separate and comes after B's first Town entry, draw and exit. C uses the same authority oracle only at entry and immediately after the final completed boundary, after the final Town exit and before any later browser event.

The paused production manual driver counts successful scheduler returns, bounds and matches attempts, and checks physical step counts for each claimed body. The A/B oracle requires one Roamer call per eligible body per completed transaction. Actual Patch-time advancement is a separate check for a reusable Patch on a planet with animals, or when the production visit returns success after picking a new Patch. A visit that finds no eligible Patch can return false. Both probed arms must also expose actual advancement on each body. C records delivered body counters and Patch progress from production objects. Town receipts carry entry, exit, populated draws and completed transaction positions. Each clean cell expects ten passing checks.

Whole authority is the production save tree across all bodies, including retained pending state and Roamers; only the save timestamp is omitted. Compare SHA-256 of the retained tree, the production world hash plus the separately captured settings hash, live per-body RNG, selection and Roamer/Patch rebinding. Exact tree differences report a first path. C's lack of probes is checked with both the loaded script hashes and the unwrapped manual function and absent probe global. Goals are disabled, wall-clock actions held outside the measurement event turn, and IDB keys, slot metadata, autosave metadata and hold state are compared. A/B separately reject an unexpected goal evaluation/grant or autosave/save request, capture or commit.

## Source anchors

- Scheduler ownership and the two Roamer paths are in [loop.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/loop.js#L18). The existing Stage B loop probe anchors on both calls through roamerOf, the manual entry, and the frame scheduler. Its arm code still uses the accepted transaction oracle.
- The observation enters through [view.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/view.js#L82), renders the actual town cache from [places.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/places.js#L12), and uses the real Back handler. The admitted surface scope is Town observation during a paused, explicitly stepped continuation.
- RECOVERY-STALE’s goal hold gate and capability logic remain in [goals.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/goals.js#L77). The existing goal observers anchor on the enabled check, evaluation, grant and interval without wrapping or bypassing the hold capability. Save/load use the ordinary slot path in [saves.js](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/saves.js#L438), with the same world/settings hash components as RECOVERY-STALE’s capture identity at line 532. The added anchor records even throttled autosave calls before the early return. The import recovery path stays separate from the slot workload.

## Commands

Standalone invocation from the repository root: `node tests/serve.js tests/v_exec_parity_m3.js`. This research harness is not registered in `tests/run.js`. Its local dependencies are `tests/exec-parity-b-browser.js`, `tests/exec-parity-b-oracle.js` and `tests/exec-parity-record.js`. Use Node, Playwright and Chrome, with NODE_PATH or CHROME_PATH where needed. Use a unique output path per command. The driver retains the frozen input, provenance, arm receipts and compressed authority trees, including one separate `*-start.json.gz` per arm.

Developer smoke:

    W=400 H=850 EP_M3_MODE=smoke EP_M3_RECIPE=MR EP_M3_OUT=/tmp/m3-smoke-mr400 node tests/serve.js tests/v_exec_parity_m3.js

Smoke boundaries are 0, 12 and 48. For controls, use separate output paths and repeat with EP_M3_PLANT set to one value below. Capture the real nonzero exit and the required discriminator.

| Plant | Expected discriminator |
| --- | --- |
| initialization | Change a serialized settlement field in C after load and before observation. A/B starting authority still matches. B/C starting authority fails at the planted field. |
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

Windows developer smoke at harness 3526c98 used Node 24.24.0, Playwright 1.65.2 and Chrome 158.0.8127.109. MR/400 and RM/1400 each passed 10/10, exit 0. Each clean watched arm recorded 12 Town observations and 81 scheduler attempts for 48 completions. In each clean B run all 96 Roamer calls reused a Patch and advanced its time.

| Cell | Common pre-observation authority SHA-256 across A/B/C |
| --- | --- |
| MR/400 | `91a522c1f17dda5d5083429067e5e026ea59a1732bf40f970014a3fce0768f18` |
| RM/1400 | `8810c8daa6e63733b49da8f331ae66e1bee028b6621c5ced91653091f553f127` |

All five MR/400 controls exited 1 and had no browser page errors.

| Control | Observed discriminator |
| --- | --- |
| initialization | A/B pre-observation passed. B/C pre-observation failed at the first settlement's serialized key set, which includes the C-only field. B/C terminal failed at the same path. |
| observation | Both pre-observation comparisons passed. A/B checkpoint 0 failed at the first settlement's size. B/C terminal passed. |
| observer | Both pre-observation comparisons and all A/B checkpoints passed. B/C terminal failed at the first settlement's serialized key set. |
| owner | Both pre-observation comparisons passed. B failed with R physical advancement 2/1. |
| roamer | Both pre-observation comparisons passed. B failed with zero M Roamer calls where one was expected. |

The twelve-arm qualified Linux matrix awaits admission.
