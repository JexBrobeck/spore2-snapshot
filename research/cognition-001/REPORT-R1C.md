# COGNITION-001 R1c — execution, evidence integrity and terminal state

Research only. No production change, no architecture expansion, no R2 implementation.
2026-12-10. Parent: `7a91b5400accf8b61e2e9d3acbfda79afd508cf5` (R1b, frozen; the accepted
Abacus audit is `fca1783a3c7ed7532d734ff77d74d4bdad666884`).

| Item | Value |
|---|---|
| base | `7a91b5400accf8b61e2e9d3acbfda79afd508cf5` |
| parent code pins | production `4dc39a828d4179ed114985a6391d5a3d6cd37180`, R1a `38e1ac2c78b87981cbcb6fb03f99d1d87c00781e` |
| runtime used | Node v22.13.0, win32 x64 (cross-check only) |
| production files changed | none |
| previous evidence changed | none: 18 files identical before and after every run |

## R1C-01 — portable execution driver

`node script | tee log` reports `tee`'s exit status. With `set -e`, a failed control could be
logged as if it had passed. The old `run.sh` used that pattern at lines 7, 9, 11, 13, 15, 17, 19
and 21, and `lib/portable.sh` piped to `grep -E` at line 17, which has the same problem.

`lib/r1c-driver.js` replaces the accounting. It runs each step with `spawnSync`, keeps the exact
exit code and signal, writes raw stdout and stderr to separate files, and marks every later
required step `not-run` after a failure. The driver refuses a root that contains `.git`, so it
cannot run against committed evidence.

Control: a planted subprocess (`lib/fixtures/exits-nonzero.js`) exits 7.

| Check | Result |
|---|---|
| planted step recorded | `exitCode 7`, `status failed` |
| later required step | `not-run`, marker file absent (it did not execute) |
| manifest | `overall FAIL`, `failedStep planted-fail` |
| driver process exit | 7, the failing subprocess's own code |
| optional failure | `optional-failed`, run still `PASS` and exit 0 |
| same script behind `| tee` | shell exit 0 (the defect, shown, not hidden) |

## R1C-02 — immutable evidence

Every run happens in a disposable copy (`tar`, excluding `.git`) with its own output directory.
`lib/run-r1c.sh` hashes `research/cognition-001/results` before and after and requires the two
lists to be identical. Result: **18 files identical**.

The driver accounts for every file under `results` by comparing a snapshot before and after. A
step that writes directly (as `experiment.js`, `lesion-report.js`, `bench.js`, `provenance-log.js`,
`tests-r1a.js` and `tests-r1b.js` do) is listed as `created` or `modified` with its hash. The core
run generated 3 files and left all 18 pre-existing ones untouched.

Historical reproduction is a separate declared profile, `reproduction`, and is not run here. It
uses the existing diagnostic seeds only (start 1000, train 1-8, held 101-108) and writes into the
copy. No new optimization run and no benchmark was executed in this batch.

## R1C-03 — historical versus portable controls

R1a keeps its source and evidence untouched. `tests-r1a.js:166-168` asserts the raw CRLF
fingerprint (`d728c1ac…`) and `lineEnding === 'CRLF'`. That is a historical property of the
checkout, not a property of the source, so R1a is **CRLF only** and is not part of the portable
gate. It is reproduced in its required representation, with its own exit status reported
separately.

The current path is `lib/portable-r1c.sh`: LF copy and CRLF copy, each through the core plan, each
status captured directly.

| Representation | core plan | historical R1a |
|---|---|---|
| LF | exit 0 | not run (it asserts CRLF) |
| CRLF | exit 0 | exit 0, reported separately |

### Inventory reconciliation

R1a: 6 new groups, 70 subcases, 21 rejections, on top of 13 retained R1 controls.
R1b: 7 groups, 33 subcases, 38 rejections.

| R1a group | subcases | R1b home | disposition |
|---|---:|---|---|
| R1A-01 injury boundary | 9 | retained group 1 (4) | 4 retained as subcases, 5 merged into the constructed injury pair |
| R1A-02 state validation | 14 | R1B-01 counters (6) | narrowed to counters; value, range and shape checks were not exercised |
| R1A-03 provenance | 10 | R1B-03 (5) | replaced by LF/CRLF equivalence; the CRLF-only raw assertion dropped |
| R1A-04 serialization | 27 | R1B-02 (10) | replaced by record completeness; 18 malformed-record rejections were not exercised |
| R1A-05 individual isolation | 5 | retained group 2 (3) | 3 retained, 2 merged |
| R1A-06 accounting | 5 | R1B-05 (2) | replaced by an exact inventory instead of lower bounds |
| — | — | R1B-04 numerical (3) | new in R1b, no R1a counterpart |

Arithmetic: 70 = 7 retained + 63 replaced or merged; 33 = 7 retained + 26 new lenses; rejections
21 → 38, of which 1 is retained and 37 are new. No case was added to match an old count. The
unexercised malformed-record coverage is restored in R1c's own group (8 subcases, 10 rejections),
not by editing R1b.

## R1C-04 — provenance over bytes

R1a and R1b hashed `buf.toString('latin1')` as UTF-8. That is not the hash of the file: any byte
above 0x7f is re-encoded. `closeup.js` at the pin holds one em dash on its first line (3 bytes
above 0x7f), and `sim.js` and `persons.js` hold 7 each, so all three recorded byte hashes were
wrong. R1c hashes the Buffer directly.

Four identities are now recorded per evaluator path, and all three paths are verified:

| Path | line endings | bytes | pinned object | equals worktree | byte hash | legacy hash |
|---|---|---:|---|---|---|---|
| brainRun (`sim.js`) | CRLF | 286482 | `01fd4203…` | no | `1e4ffac4…` | `f5ec5d61…` |
| think (`closeup.js`) | CRLF | 66627 | `52cda250…` | no | `66bcfcc5…` | `dc0ab282…` |
| forward (`persons.js`) | CRLF | 52929 | `204162e2…` | no | `cff45763…` | `b023d1fe…` |

`objectMatchesWorktree` is false here because the checkout is CRLF while the stored object is not:
that is a representation difference, reported as its own question. The canonical text pins still
hold (`8e6a5350…`, `f0e94cf5…`, `44acea0d…`).

Controls: a constructed pure-ASCII buffer is the positive control (byte hash and text hash agree,
legacy path agrees too); a constructed non-ASCII buffer separates the byte hash from the legacy
path; the real `closeup.js` is the third. A one-byte alteration changes the hash, so the check can
fail.

## R1C-05 — terminal-state persistence

Stored validation and evaluation-start validation are now separate:

- `checkStoredCounter`: number, finite, integer, safe, non-negative. `MAX_SAFE_INTEGER` is legal.
- `checkStartCounter`: the same, and the ceiling is `MAX_SAFE_INTEGER - 1`. A start at the
  terminal value is refused **before** any input is read or output written.
- `checkState(state, arch, opts)` defaults to the start rule; `checkStateStored` is the only way
  to accept the terminal value, and only serialization and deserialization use it.

| Check | Result |
|---|---|
| `MAX_SAFE_INTEGER - 1` starts one step | stores exactly `MAX_SAFE_INTEGER`, with operations counted |
| terminal state serializes | JSON round trip keeps the integer exactly |
| terminal record deserializes | accepted, `resumable: true` |
| a step from the terminal value | `COG-STATE`, and the state object is unchanged |
| negative, fractional, unsafe, missing | rejected (`COG-STATE`) |
| genome-only B1 | still `resumable: false`, still refuses continuation |
| signed zero | declared canonical, no output changes |

## R1C-06 — closure evidence

Commands (from the worktree root, `NODE` set to the Node binary):

    NODE=<node> sh research/cognition-001/lib/run-r1c.sh /tmp/r1c-core
    NODE=<node> sh research/cognition-001/lib/portable-r1c.sh --historical
    node research/cognition-001/lib/r1c-driver.js --root <copy> --out <dir> --profile core

Results, recorded under `results/r1c/`:

| Run | exit | steps | generated | evidence |
|---|---:|---|---:|---|
| core | 0 | 4 ok, 0 not-run | 3 | 18 files identical |
| LF core | 0 | 4 ok | 3 | — |
| CRLF core | 0 | 4 ok | 3 | — |
| CRLF historical R1a | 0 | 1 ok | 2 | — |
| R1c suite | 0 | 6 groups, 37 subcases, 18 rejections | — | — |

Outputs written directly by research scripts are all listed in the manifests: `tests-r1b.json`
(regenerated in the copy), `provenance-r1c.json`, `tests-r1c.json`, and, in the historical run,
`tests-r1a.json` plus the R1a log.

## Limitations

- Windows 10 (Node v22.13.0, x64) only. A qualified Linux runtime (Node 24.23.0, Acorn 8.19.0) is
  still owed; Windows is a cross-check, not the qualified platform.
- The driver demonstration uses constructed temporary roots, not the product or the planet.
- The pipeline demonstration needs a POSIX `sh`. It is recorded in the run notes; on a host
  without one, the note says so instead of passing silently.
- R1a remains CRLF-only. Its raw fingerprint assertion is historical and is not restored as a gate.
- All three production paths are CRLF in this checkout, so the stored object and the working-tree
  bytes differ for all three. R1c reports this; it does not change the checkout or the objects.
- The historical experiment was not reproduced: the `reproduction` profile is declared and
  unexecuted, so no new optimization run exists in this batch.
- Nothing here shows that an architecture, a training run or a design claim is correct. R1c is
  about how execution is accounted for and how records round trip.
