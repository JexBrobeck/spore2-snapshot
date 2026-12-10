# SPEC-COGNITION-A00-001 — implementation plan (revision 2, against the full spec)

**Plan only. A00 is not implemented. No production change, no R2, no training, no CI, no Worker
migration.** Base pin `e6979ab40eaafd3f9aee947bce54b9ca9004ca59`. The spec
(`received-design-package/SPEC-COGNITION-A00-001.md`) is authoritative; this plan supplies the
module map, data contracts, test inventory, plants and execution rules it leaves open.

Revision 2 note: revision 1 was written before the full spec arrived and reconstructed a ten-gate
register from `A00-FEASIBILITY.md` plus the Director instruction. The spec now supplies the real ten
gates. Those gates are used verbatim below. Revision 1's own extra gates are re-homed, not repeated.

## 1. The ten gates, as the spec defines them

| Gate | Harness obligation | Evidence file |
|---|---|---|
| A00-01 Legacy numerical oracle | 4 prefixes × 2 precisions × 250 deterministic cases; exact output pairs, `Object.is`, against **each** extracted production function (`brainRun`, `think`, `forward`); extreme, cancellation, signed-zero and reused-buffer cases; separate H=8 B1 state/output sequences against frozen R1c; counts, first diff, max difference, hashes; nonzero exit on any mismatch | `results/a00-01.json` |
| A00-02 Information contract | all 14 channels named and ordered; explicit trace/sensor configuration independent of H; exact raw and masked stream per condition; explicit call gating | `results/a00-02.json` |
| A00-03 Layout | exact offsets and counts for every registered kind; basis-weight probes including the last F12 node; width-aware state and mask | `results/a00-03.json` |
| A00-04 Observation replay | two paired histories, same decision input when no trace, opposite truth; fixed sequence hashes across arms and duplicate runs; oracle rejects before scoring | `results/a00-04.json` |
| A00-05 Reused instance | A = 8→3→6→4→8; fresh versus reused; inactive state scramble; two independently owned state records | `results/a00-05.json` |
| A00-06 Numerical controls | named plants with expected rejection reason, executing the actual altered implementation; independent expected values where possible | `results/a00-06.json` |
| A00-07 Randomness and budgets | locus-addressed shared and architecture-specific streams; test vectors; seed and scenario manifest; stored/active/mutable counts; expected and actual mutation counts; equal evaluation primary | `results/a00-07.json` |
| A00-08 Persistence | versioned record validation; round trip at all registered widths; stored-versus-start counter split; continuation at every step; explicit non-resumable record | `results/a00-08.json` |
| A00-09 Injury and isolation | independently computed recipient history; quiet release then stimulation; partial transitions; healthy memory; shared immutable genome with independent states; same-input state and output compared every step | `results/a00-09.json` |
| A00-10 Execution and evidence | exact execution commit, or tree hash plus dirty diff when prepublication (never called a commit run); pin and object ids; canonical, raw and executed wrapper hashes; runtime; original exits; unique output path; immutable historical artifacts | `results/a00-10.json` |

Three rules from the spec that bind every gate:

1. No numeric threshold may be weakened without a recorded approval.
2. A Python or analytic control does not close any A00 gate.
3. `compare.js` cannot fail (`e6979ab:research/cognition-001/lib/compare.js:88-96`); its exit status
   is not an acceptance signal. A00 asserts numbers in-process.

## 2. Module layout (proposed, not created)

`research/cognition-a00-001/`. Read-only input: `sim.js`, `closeup.js`, `persons.js`,
`research/cognition-001/lib/**`. No write to any of them.

| Module | Exports | Responsibility | Est. lines |
|---|---|---|---|
| `lib/registry.js` | `ARCHS`, `get(kindId)`, `assertOwnKey()` | The five arms only. Own-key lookup, so `constructor` or `__proto__` can never be a kind. `F12` registered with `recurrence: false` | 100 |
| `lib/descriptors.js` | `architecture()`, `development()`, `genome()`, `individual()`, `observation()` | The five records of spec §2, with versions and field validation | 170 |
| `lib/layout.js` | `offsets(kind)`, `counts(kind)`, `locusIndex(kind, locus)`, `basisProbe(kind, n)` | `17H+2` and `H²`; basis-weight probes; rejects a stride or vector that disagrees with the registry | 130 |
| `lib/evaluator.js` | `evaluate(kind, genome, individual, observation, development)` | One arithmetic path in the spec's order: bias, inputs 0..13, recurrence 0..A-1, `tanh`, integrity once at emission, output accumulation over all H, `tanh` and sigmoid | 200 |
| `lib/observation.js` | `adapter()`, `masked()`, `sequenceHash()` | Builds the ordered 14 channels, applies the declared contract, hashes raw and masked streams | 120 |
| `lib/persistence.js` | `toRecord()`, `fromRecord()`, `validate()` | Versioned record, Float32 overflow rejection, resumable and non-resumable kinds, counter split, signed-zero canonicalization declared | 220 |
| `lib/locus-rng.js` | `keyBytes()`, `sha256()`, `variate()`, `draw()` | Canonical ASCII key, 52-bit midpoint variate, two lanes, frozen-block refusal | 100 |
| `lib/oracle.js` | `extract(file, fn)`, `digest()`, `compareExact()` | Extract each production function at run time, record three hashes per file, compare with `Object.is` | 120 |
| `lib/manifest.js`, `lib/runner.js` | `runPlan()`, `writeManifest()` | Subprocess statuses, raw logs, unique root and output, before/after evidence hashes, containment | 200 |
| `tests/t_a00_01.js` … `t_a00_10.js` | — | One file per gate, `group`/`plant` style as `tests-r1c.js` | 1,600 |
| `fixtures/battery-250.json` | — | 250 cases per cell, frozen with its own hash | data |
| `fixtures/locus-vectors.json` | — | At least 12 vectors: key, hash, variate | data |
| `fixtures/replay-sequences.json` | — | Paired histories for A00-04 and injury sequences for A00-09 | data |

About 3,000 lines plus fixtures.

## 3. Data contracts

Field names follow the spec. Two additions are marked **[needed]** because the spec's records
cannot otherwise state what the evaluator does.

### 3.1 Architecture

```json
{ "layoutVersion": 1, "kindId": "B1-8", "NI": 14, "allocatedHidden": 8, "NO": 2,
  "recurrence": true, "parameterPrecision": "f32", "parameterCount": 202,
  "accumulationPrecision": "f64", "statePrecision": "f64",
  "mutableBlock": "all", "frozenRec": false }
```

**[needed]** `accumulationPrecision` and `statePrecision`: spec §3 requires Float64 accumulation and
Float64 state while §2 lists only `parameterPrecision`. `mutableBlock` carries `B1-Z`'s frozen
recurrence explicitly, so the frozen rule is data, not a comment.

### 3.2 Development

```json
{ "schemaVersion": 1, "activeHidden": 6, "allowedSensors": [1,1,1,1,1,1,1,1,1,1,0,0,1,1],
  "externalMemoryMode": "trace-5s", "traceSpanSeconds": 5, "social": 0, "contractId": "matched-solitary" }
```

`allowedSensors` is 14 entries in the spec's channel order. `contractId` names one of
`prod-mask`, `matched-solitary`, `no-trace`, or a registered research contract. No derivation from
`allocatedHidden`.

### 3.3 Genome

```json
{ "kindId": "F12-12", "layoutVersion": 1, "parameterPrecision": "f32", "len": 206,
  "weightsSha256": "<64 hex>", "params": [0.0, "…"] }
```

### 3.4 Individual

```json
{ "id": "ind-0001", "genomeRef": "<sha256>", "stateKind": "recurrent", "stateVersion": 1,
  "h": [0.0, "… H values"], "integrity": [1, "… H values"], "t": 48, "terminal": false }
```

`terminal` is derived from `t` and never read as authority. B0 arms use `stateKind: "stateless"`,
`h: null`.

### 3.5 Observation

```json
{ "schemaVersion": 1, "timeIndex": 12, "values": [0.1, "… 14 values"],
  "conditionId": "E01-trace-off-solitary", "rawSha256": "<64 hex>", "maskedSha256": "<64 hex>" }
```

### 3.6 Persistence record

```json
{ "recordVersion": 1, "kind": "B1-8", "layoutVersion": 1, "precision": "f32",
  "dims": { "NI": 14, "H": 8, "NO": 2 }, "params": ["… 202 values"],
  "integrity": [1, "… 8 values"], "activeHidden": 8, "developmentId": "matched-solitary/1",
  "resumable": true, "state": { "h": ["… 8 values"], "t": 48 } }
```

Rules: required fields checked before conversion; finiteness, dimensions and range before typed-array
conversion; Float32 overflow rejected; a genome-only record has `resumable: false` and `state: null`;
`B1-Z` records with any nonzero recurrent weight are rejected; no silent migration from R1.

### 3.7 Locus key record and run manifest

As in revision 1 (`locus` key plus `sha256` and `variate`; manifest with `sources`, `steps`,
`assertions`), with the A00-10 addition: each source records `commitOrTreeHash`, `worktreeSha256`,
`canonicalTextSha256`, `executedWrapperSha256` and `pinnedObjectId`, and the manifest states
`runKind: "commit" | "prepublication"`. A prepublication run is never described as a commit run.

## 4. Rejection codes

| Code | Gate | Condition |
|---|---|---|
| `COG-A00-KIND` | 03 | Unknown kind, or a kind read through an inherited object key |
| `COG-A00-LEN` | 03, 08 | Vector or record length disagrees with the registry |
| `COG-A00-STRIDE` | 03 | Offsets or stride disagree with `17H+2` and `H²` |
| `COG-A00-A` | 03, 05 | `activeHidden` not an integer in `1..H`, or a width-dependent default |
| `COG-A00-MASK` | 03, 09 | Integrity length or value outside `[0,1]` |
| `COG-A00-CONTRACT` | 02 | Unknown contract, or paired arms with different contracts |
| `COG-A00-CHANNEL` | 02 | Channel order or count wrong, or a swapped index detected |
| `COG-A00-LEAK` | 02, 04 | A cue is present in a no-trace condition |
| `COG-A00-REPLAY` | 04 | Sequence hash differs across arms or duplicate runs |
| `COG-A00-ALIAS` | 05, 09 | Two individuals share state, or an output aliases the previous state |
| `COG-A00-INACTIVE` | 05 | An inactive slot influences an output |
| `COG-A00-PLANT` | 06 | A plant survives, or fails for a different reason |
| `COG-A00-SHARED-KEY` | 07 | Architecture id in a shared key, or a shared key differs across arms |
| `COG-A00-ORDER` | 07 | Enumeration order changes the draws |
| `COG-A00-FROZEN` | 07 | A frozen recurrent locus draws or mutates |
| `COG-A00-COUNT` | 07 | Expected and actual mutation counts disagree |
| `COG-A00-RECORD` | 08 | Missing, extra or mistyped record field |
| `COG-A00-COUNTER` | 08 | Unsafe counter, terminal advance, or a step from the ceiling |
| `COG-A00-RESUMABLE` | 08 | A genome-only record is continued as if resumable |
| `COG-A00-F32-OVERFLOW` | 08 | A parameter is finite in double but overflows Float32 |
| `COG-A00-PIN` | 10 | Source differs from the declared commit or digest |
| `COG-A00-EXIT` | 10 | A subprocess status was lost, replaced or laundered |
| `COG-A00-RUNTIME` | 10 | The run is not on the qualified runtime and says otherwise |

## 5. Test inventory

| Gate | Subcases | Notes |
|---|---:|---|
| A00-01 | 2,000 + 12 | 8 cells × 250 cases × 3 functions = 6,000 comparisons, plus 12 B1 state/output sequences at H=8 against frozen R1c |
| A00-02 | 22 | 14 channels ordered; call gating on/off; three contracts; no-trace zeros both trace channels; raw and masked hashes; swapped-index plant |
| A00-03 | 20 | offsets and counts for B0-8, B1-8, R6-6, F12-12, B1-Z; basis probe on the last F12 input weight (index 167) and last output bias (205); short and extra vectors; inherited-key kind |
| A00-04 | 14 | two paired histories; same decision input with no trace; opposite truth; duplicate run; arm hash equality; pre-scoring rejection |
| A00-05 | 16 | A 8→3→6→4→8; fresh over reused; scrambled inactive state; two independent individuals; default A=H |
| A00-06 | 18 | every plant of every gate, each executed as an altered implementation |
| A00-07 | 16 | 12 vectors in JS and Python; 9,952 shared feed-forward matches; 202-locus order; frozen block; expected/actual counts at A=H and A<H |
| A00-08 | 20 | round trip at five widths; counter split; terminal store and load; terminal advance refused; non-resumable record; F32 overflow; false precision |
| A00-09 | 18 | recipient history computed independently; quiet release; new stimulation; partial transition; healthy memory survives; 5 plants |
| A00-10 | 12 | commit and prepublication modes; three hash identities; unique output; evidence unchanged; false-green runner; lost artifact |
| **Total** | **2,168** | 6,000 comparisons inside A00-01 |

### 5.1 The 250-case battery

Each cell uses 250 deterministic cases: 100 uniform, 50 extreme, 50 cancellation, 25 signed-zero,
25 reused-buffer. The reuse cases call a different width between two calls and require the second
result to equal the first. The battery is generated once and frozen in
`fixtures/battery-250.json` with its own SHA-256. A test that regenerates it at run time is not the
same test.

The shape is already exercised for this review: `tools/verify_legacy_three_paths.js` runs exactly
this battery against the three production functions and gives **6,000/6,000 exact, max difference 0**
(evidence file `legacy-three-paths-node-22.13.0.json`). That is a harness check, not an A00 gate
result, and it is on Windows.

## 6. Plants

Every plant runs the same predicate as its positive case, and must fail with its own code.

| Plant | Gate | Defect | Expected |
|---|---|---|---|
| PL-01 | 01 | Weight scale changed | A00-01 |
| PL-02 | 01 | Bias changed | A00-01 |
| PL-03 | 01 | Sum order changed | A00-01 |
| PL-04 | 01 | One function's extracted text swapped for a rewritten copy | `COG-A00-PIN` |
| PL-05 | 02 | Sensor mask derived from width | `COG-A00-CONTRACT` |
| PL-06 | 02 | Cue present in a no-trace replay | `COG-A00-LEAK` |
| PL-07 | 02 | Two input indices swapped | `COG-A00-CHANNEL` |
| PL-08 | 03 | Wrong stride | `COG-A00-STRIDE` |
| PL-09 | 03 | Short and extra vectors accepted | `COG-A00-LEN` |
| PL-10 | 03 | Silent F12 truncation to 8 hidden | `COG-A00-LEN` |
| PL-11 | 03 | Kind read through an inherited object key | `COG-A00-KIND` |
| PL-12 | 04 | One observation mutated between arms | `COG-A00-REPLAY` |
| PL-13 | 04 | Cue leaked through bias, time index or ground | `COG-A00-LEAK` |
| PL-14 | 05 | Stale inactive value influences an output | `COG-A00-INACTIVE` |
| PL-15 | 05 | Two individuals share one state array | `COG-A00-ALIAS` |
| PL-16 | 05 | Active width defaults from the last call | `COG-A00-A` |
| PL-17 | 06 | An unmodified plant passes its plant-test | `COG-A00-PLANT` |
| PL-18 | 07 | Architecture id in the shared key | `COG-A00-SHARED-KEY` |
| PL-19 | 07 | Reversed enumeration changes draws | `COG-A00-ORDER` |
| PL-20 | 07 | Extra unrelated recurrent draw shifts proposals | `COG-A00-ORDER` |
| PL-21 | 07 | Frozen B1-Z locus mutated | `COG-A00-FROZEN` |
| PL-22 | 08 | Unsafe counter stored | `COG-A00-COUNTER` |
| PL-23 | 08 | Missing recurrent state in a resumable record | `COG-A00-RECORD` |
| PL-24 | 08 | Dimensions do not match the kind | `COG-A00-RECORD` |
| PL-25 | 08 | Terminal advance allowed | `COG-A00-COUNTER` |
| PL-26 | 08 | Record claims f32 over an f64 array | `COG-A00-F32-OVERFLOW` |
| PL-27 | 09 | Source-only leak (toned node still read) | `COG-A00-INACTIVE` |
| PL-28 | 09 | Global clear destroys healthy history | A00-09 |
| PL-29 | 09 | Snapshot restore at release | A00-09 |
| PL-30 | 09 | Double scaling on a partial mask | A00-09 |
| PL-31 | 10 | False-green runner (mismatch logged, exit 0) | `COG-A00-EXIT` |
| PL-32 | 10 | Artifact deleted or overwritten | `COG-A00-EXIT` |
| PL-33 | 10 | Unqualified runtime reported as qualified | `COG-A00-RUNTIME` |

## 7. Execution and evidence rules

1. Unique disposable root outside the repository; refuse a root that contains `.git`; unique output
   directory per run; two runs never share one.
2. Every step is a subprocess with its own exit code, signal and raw stdout/stderr files, hashed.
3. Every numerical expectation is asserted in-process. A log line is not a verdict.
4. Source binding per A00-10: full commit, or tree hash plus dirty diff marked `prepublication`;
   pinned object id; canonical text, raw bytes and executed wrapper hashes.
5. Committed evidence hashed before and after; any change fails the run.
6. Containment reported after the run; the execution root must be clean.
7. Acceptance on qualified Linux x64, Node 24.23.0, Acorn 8.19.0. Windows is a cross-check.

## 8. Open decisions that need a ruling before A00-05 and A00-08 can pass

| ID | Question | Why it blocks | Proposed answer |
|---|---|---|---|
| G1 | When `activeHidden` grows (3→6, 4→8), may a newly active slot read a value stored when it was active earlier? | Spec §5 says stored inactive values may be valid but inert, and A00-05 uses a grow/shrink sequence. Without a rule, "inactive state scramble" has no expected result | Newly active slots read their stored value unchanged; growth is not a reset. Add a fixture that proves it, and one that shows a shrink-then-grow carries the old value. If the Director prefers a reset, the opposite fixture applies |
| G2 | Is the Float64 cell of A00-01 a production-equivalence claim? | §2 says Float32 is for inherited comparisons; §6 requires an F64 cell | The F64 cell is a numerical-control cell: same source, Float64 weights, declared as not a production claim |
| G3 | What does "max difference" mean when the comparison is exact? | It is 0 by construction inside a cell | Report max difference across functions and across cells; 0 within a cell |
| G4 | May a signed-zero case be persisted? | JSON canonicalizes −0 to 0, so a persisted signed-zero case cannot round-trip bit-exactly | Signed-zero cases stay evaluator-only; A00-08 excludes them and says so |
| G5 | Does `think()`'s `if (!(nh > 0)) nh = NH` default belong in the new evaluator? | It is a silent default, which the spec forbids, and A00-01 would inherit it if the wrapper is copied | No. The A00 evaluator rejects `A < 1`; the oracle calls `think` only with an explicit `nh` |

## 9. Sequence and effort

| Step | Work | Gates closed |
|---|---|---|
| 1 | Registry, descriptors, layout, evaluator | 03, plus the arithmetic for 01 |
| 2 | Battery, oracle adapter, exact comparison | 01 |
| 3 | Observation adapter and contracts | 02, 04 |
| 4 | Reuse and ownership | 05 |
| 5 | Persistence | 08 |
| 6 | Locus RNG and budgets | 07 |
| 7 | Injury sequences and isolation | 09 |
| 8 | Plants, runner, manifest, evidence | 06, 10 |

Effort: 5 to 7 working days for one developer, plus one independent review pass. The estimate is a
planning figure.

## 10. Out of scope

R2a tasks, training, held-out seeds, G0, Worker migration, production changes, the save format, R1c
revision, and any change to the received package.
