# R1C-EXECUTION-CLOSURE — COGNITION-001 R1c

Evidence note. Research only. 2026-12-10.

| Field | Value |
|---|---|
| successor to | `7a91b5400accf8b61e2e9d3acbfda79afd508cf5` (R1b, frozen) |
| parent code pins | `4dc39a828d4179ed114985a6391d5a3d6cd37180` (production), `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e` (R1a) |
| accepted R1b audit | `fca1783a3c7ed7532d734ff77d74d4bdad666884` |
| runtime | Node v22.13.0, win32 x64 (cross-check only) |
| production files changed | none |
| previous evidence changed | none (18 files identical before and after every run) |

## What this record shows

1. **Execution accounting.** `lib/r1c-driver.js` keeps each subprocess exit code and signal,
   writes raw stdout and stderr, and marks later required steps `not-run` after a failure. A
   planted subprocess that exits 7 is recorded as failed with exit 7, and the driver exits 7; the
   required step after it never runs. The same script behind `| tee` reports 0. The old `run.sh`
   (lines 7-21) and `lib/portable.sh` (line 17) used that pattern.
2. **Evidence integrity.** Every run happens in a disposable copy with its own output directory.
   The results directory is hashed before and after: 18 files identical. Every file a research
   script writes directly is listed in the run manifest as created or modified, with its hash.
3. **Historical versus portable.** R1a asserts a raw CRLF fingerprint (`tests-r1a.js:166-168`) and
   keeps it as an accepted historical limitation. The current gate runs the core plan in an LF copy
   and a CRLF copy, both exit 0. R1a is reproduced in CRLF only, exit 0, reported separately.
4. **Provenance over bytes.** The working-tree byte hash is taken over the Buffer. The former
   Latin-1 path is kept only as a fixture target. `closeup.js` holds one em dash, so it is not
   ASCII; `sim.js` and `persons.js` hold 7 non-ASCII bytes each. Four identities per path are
   recorded: pinned Git object, working-tree bytes, canonical function text, executed function
   text. All three paths are pinned (`8e6a5350…`, `f0e94cf5…`, `44acea0d…`) and all three stored
   objects were retrieved.
5. **Terminal state.** Stored validation accepts `MAX_SAFE_INTEGER`; the start validation refuses
   it before evaluation. `MAX_SAFE_INTEGER - 1` advances once, the terminal record round trips,
   and a step from the terminal value is refused with `COG-STATE` without touching the state.
   Negative, fractional, unsafe and missing counters are still rejected. The genome-only and
   signed-zero rules are unchanged.
6. **Inventory.** R1a 6/70/21 and R1b 7/33/38 reconcile through 7 retained subcases and 26 new
   lenses; 37 of R1b's 38 rejections are new. R1c declares its own inventory: 6 groups, 37
   subcases, 18 rejections, not shaped to match either predecessor.

## Commands and results

    NODE=<node> sh research/cognition-001/lib/run-r1c.sh /tmp/r1c-core
      core plan: 4 steps ok, exit 0, 3 generated, 18 evidence files identical
    NODE=<node> sh research/cognition-001/lib/portable-r1c.sh --historical
      LF core exit=0, CRLF core exit=0, CRLF historical R1a exit=0 (reported separately)
    node research/cognition-001/lib/r1c-driver.js --root <copy> --out <dir> --profile core

Recorded artifacts:

| Path | Contents |
|---|---|
| `research/cognition-001/results/tests-r1c.json` | R1c suite: 6 groups, 37 subcases, 18 rejections |
| `research/cognition-001/results/provenance-r1c.json` | four identities per evaluator path |
| `research/cognition-001/results/r1c/core-manifest.json` | step exits, raw log paths, generated files |
| `research/cognition-001/results/r1c/core-evidence-before.sha256` | 18 evidence hashes before the run |
| `research/cognition-001/results/r1c/core-evidence-after.sha256` | the same 18 after the run |
| `research/cognition-001/results/r1c/core-run.log` | wrapper output, including the comparison |
| `research/cognition-001/results/r1c/portable-run.log` | LF, CRLF and historical statuses |
| `research/cognition-001/results/r1c/{lf,crlf,crlf-historical}-manifest.json` | per-representation manifests |

## Limitations

- Qualified Linux runtime still owed; this is a Windows cross-check only.
- No optimization run: the historical `reproduction` profile is declared and was not executed.
- The pipeline demonstration needs a POSIX `sh`; if absent, the run note says so.
- The checkout is CRLF, so stored objects and working-tree bytes differ for all three evaluator
  paths. That is reported, not repaired.
- R1c does not test the product in a browser, does not train, and does not change production code,
  the integration branch, CI or `main`.
