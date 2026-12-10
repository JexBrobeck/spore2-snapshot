# A00 mutation-layer closure — F04

Branch `research/cognition-a00-plant-closure-001`, base `f581348a1ad9fe82b6783991f3dc8956a3dc8439`.
The closure delivery stays frozen: implementation `1bf9f90690c52acaaff231ed472aaa2c6a53e00c`,
publication `f581348a1ad9fe82b6783991f3dc8956a3dc8439`.

## 1. Delivery

| Item | Value |
|---|---|
| Implementation head | `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8` |
| Evidence | `AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/results/` (32 declared files, plus `PUBLISHED.sha256`) |
| Evidence publication | the commit that adds this report and the packet |
| Run kind | `commit` — clean tree at execution |
| Execution | all 10 gates in a disposable copy of the committed bytes, no `.git`, 36 files, hashed before and after, receipt `c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1` |
| Gates | 10 / 10 PASS, **207 subcases** (19, 20, 24, 14, 10, 6, 35, 35, 20, 24), 0 failures |
| Sources | 36, unchanged; execution copy unchanged; pinned blob ids recorded |
| Runtime | win32 x64, Node v22.13.0, Acorn absent, glibc absent — **not qualified** |

## 2. The correction

`lib/plants.js` no longer holds arithmetic of its own. Each variant is `lib/evaluator.js` compiled
by the existing `loadAltered()` loader in `tests/plant-source.js` with anchored, exactly-once edits.
The loader refuses an anchor that matches zero times or twice, so anchor drift is a named failure.
`lib/evaluator.js` is not changed.

Identities. `lib/evaluator.js` raw bytes are `5e3cce00a9410d2d6a0d9fd4e1c1d992fd32213c34456ccc560ccb08c5ebadcb`; every variant
records that value as `originalSha256`. The no-op loads the same file through the same loader with
zero edits, so its `sourceSha256` equals that value. Each gate record carries the full identities.
The loader sits in `tests/`; `lib/plants.js` requires it, and the disposable copy holds both files.

## 3. Ten variants

| Variant | Edits | Altered source `sourceSha256` | Detected as | Count |
|---|---|---|---|---|
| `scale` | 1 | `aed32ff6ea1a4a0a687387bc0e56e899217950fa69cad9bd17b2c4e6f96763d2` | outputs differ (unit-ulp turn scale) | 50 of 50 pairs |
| `bias` | 1 | `209c54a8dc2c597462e94e0195a24f6a467d413435c9645651f4dbb70a44e1a2` | outputs differ (one ulp on turn) | 50 of 50 pairs |
| `order` | 1 | `9aa7101a9a026b17630f5b88ae4205fbbecb8772c9d0525ab6c9f4b120622347` | outputs and state differ (reverse input sum) | 30 of 50 pairs |
| `disabledLeak` | 1 | `502900887d2372d843400d7876e2637dbfa3b6b7e3c8015287f213c66241a537` | outputs and state differ | targeted frame |
| `inactiveLeak` | 1 | `579c7c7022b022cb61ec9fec43e35de0bf3693c27962948f3f6dfc8cc2a96f0c` | outputs and state differ | targeted frame |
| `clearAll` | 1 | `7f8f619308c89d00e78d4e753c0a03c6c0bce34ad60bf31fbe530864bd05022c` | outputs and state differ | targeted frame |
| `retainInactive` | 1 | `ec79f825a71b1fa78cd4821c729d74675204e21b98f01ba37ddc8031664aaa22` | outputs and state differ | targeted frame |
| `resurrect` | 3 | `098a42f7b492e41cb64e3838734fedb76abff9d1a8701bf7717d6a9e9bcdb3f4` | outputs and state differ | second frame of the release pair |
| `doubleScale` | 1 | `1981adf1fa48831f9679c629596fcbe17141c372287cae45d9f27510685e17cb` | outputs and state differ | targeted frame |
| `alias` | 1 | `685b98a3b12b56c3d0b08f765f33751ed0c871a9351ae809d49801ba0a3407d9` | the result aliases the caller state | targeted frame |

What each edit does:

- `scale` multiplies the turn output by `1 + Number.EPSILON`.
- `bias` adds one ulp to the turn output while its magnitude is below 1.
- `order` sums the 14 input terms in reverse index order.
- `disabledLeak` drops the integrity gate on a recurrent source, so a disabled source still contributes.
- `inactiveLeak` reads every stored slot instead of the active prefix.
- `clearAll` zeroes the whole next state after the active loop.
- `retainInactive` copies the previous values into every inactive next-state slot.
- `resurrect` remembers the stored value of a disabled cell and restores it on the release step.
- `doubleScale` scales a stored value a second time when it is read back.
- `alias` makes the next state the caller's own array, so the step writes in place.

## 4. Controls kept

- The unaltered evaluator and the loaded no-op pass. A00-06 compares both against the distinct
  production `brainRun` oracle on 50 cases: 0 mismatches, 1 control, 0 detections. A00-09 compares
  the no-op on 9 frames: 0 mismatches, no mismatch record.
- The no-op carries 0 edits and its source hash equals the evaluator hash.
- Each detection is a numeric difference, not an exception. A00-06 refuses a variant whose first
  record is not a finite difference; A00-09 refuses a variant that fails without a behaviour record.
- `compareRun` gives a variant its own copy of the caller state and compares the copy before and
  after the call, so the `alias` defect is visible and cannot disturb the reference.
- A00-05 reuses `inactiveLeak`, `retainInactive` and `alias` on its own frames: 10 subcases, 10
  subcases pass.

## 5. Counts

| Class | This delivery |
|---|---|
| Executable implementation mutations | 9 (A00-03: 3 layout, A00-06: 3 evaluator, A00-07: 2 randomness, A00-01: 1 evaluator) |
| Predicate detections | 9 of 9, each on its intended reason; no survivor |
| A00-09 injury variants | 10 variants, 10 detections, 0 no-op detections |
| Frame-level mismatches | A00-06: 50 / 50 / 30 of 50 pairs; A00-09: 1 targeted frame per variant |
| Subcases | 207, the same per-gate split as the frozen delivery |

No count was forced to a target and no battery case was removed.

## 6. Limits

- Windows cross-check only. Qualified Linux (Linux x64, Node 24.23.0, Acorn 8.19.0, glibc
  identity) remains owed.
- The `resurrect` defect keeps a module-level memory keyed by kind and step, so its detection
  depends on the two-frame sequence the test supplies.
- The predicates prove difference; they do not prove that a party who rewrites source, tests and
  expected values is honest.

## 7. Containment

Changed paths: `research/cognition-a00-001/lib/plants.js`,
`research/cognition-a00-001/tests/t_a00_06_controls.js`,
`research/cognition-a00-001/tests/t_a00_09_injury.js`,
`research/cognition-a00-001/REPORT-PLANT-CLOSURE.md`, `research/cognition-a00-001/README.md` and
`AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/`. `lib/evaluator.js` is unchanged.

Pinned `main` `dcadbc12`, candidate `bfbb650`, design `bc3868e9`, plan `da9fccc`, closure `b427432`,
correction `4869136`, correction publication `f7ef9f6`, closure implementation `1bf9f90` and closure
publication `f581348` are unchanged. No R2, G0, training, Worker migration, production change, CI
dispatch, integration or `main` write is included.
