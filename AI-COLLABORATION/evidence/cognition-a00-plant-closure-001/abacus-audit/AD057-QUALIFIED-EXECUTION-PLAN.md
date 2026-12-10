# AD-D057 — A00 QUALIFIED LINUX EXECUTION PLAN

Preparation only. **Nothing here was executed on the qualified host.** No CI dispatch, no
installation, no qualification claim. Windows remains cross-check only.

| | |
|---|---|
| directive | AD-D057 / A00 qualification preparation |
| supersedes | the qualification instructions prepared at `1bf9f906` / `f581348a` |
| **execution target** | **`de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8`** |
| branch | `research/cognition-a00-plant-closure-001` |
| **expected committed-source receipt** | **`c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1`** |
| prior publication packet | `8383fd1a41aae9d354e421257f4a9643837f1e46` (verified unmodified, AD-D054) |
| review packet | `abacus/cognition-001-a00-plant-closure-review` = `f2d770cbd3089baff959c99f691754ad61621bf9` |
| runner | `research/cognition-a00-001/tests/run-a00.js` |
| read-side verifier | `research/cognition-a00-001/tests/verify-evidence.js` |

---

# 1. What the implementation itself requires — read from the source

Every precondition below is what the code checks, not a preference.

| Requirement | Where it is enforced |
|---|---|
| `platform === 'linux'` | `lib/manifest.js` `QUALIFIED`, reason `platform … is not linux` |
| `arch === 'x64'` | same, reason `arch … is not x64` |
| `node === 'v24.23.0'` | same, reason `node … is not v24.23.0` |
| `acorn === '8.19.0'` | same, reason `acorn … is not 8.19.0`; read by `require('acorn/package.json')` |
| a non-empty glibc identity **and its source** | same, reason `glibc identity is absent (source: …)`; resolved by `resolveGlibc()` in the order `process.versions.glibc` → `process.report.header.glibcVersionRuntime` → `getconf GNU_LIBC_VERSION` → `ldd --version` |
| clean commit, `dirtyLines === 0` | `provenance.cleanCommit`; otherwise `runKind: "prepublication"` and the runner refuses |
| a `git` binary and a real repository | `exportCleanCommit` runs `git show HEAD:<path>` and `git rev-parse HEAD:<path>` |
| an output directory that is new or empty | `--publish` refuses `a non-empty directory` |
| 36 committed execution sources | `manifest.SOURCES`, `execution.files`, `execution.pinnedObjectIds` |

**Acorn is a real requirement and it is not vendored.** `lib/manifest.js` calls
`require('acorn/package.json')`, resolved from the checkout root; the repository tracks no
`package.json` and no `node_modules`, and its `process.versions.acorn` is Node's bundled 8.14.0, which
is **not** the qualified 8.19.0. A run on a host without acorn 8.19.0 in the checkout root records
`acorn null is not 8.19.0` and is unqualified — exactly what happened on every Windows run so far.

**Acorn is a measurement, not an input.** Only `lib/manifest.js` reads it, to record which version was
present; no gate computes with it. Requiring 8.19.0 is therefore an environment-stamp condition, and
the host must satisfy it *as it is* — installing it, or pointing at a substitute, would make the
recorded identity a claim about a runtime that did not run the suite.

---

# 2. Precondition checklist — to be completed **before** any run

Record each value; the run is not admissible unless every line is satisfied.

| # | Precondition | How to check | Value |
|---|---|---|---|
| **C1** | qualified Linux x86_64 host | `uname -srm` → `Linux … x86_64` | |
| **C2** | Node exactly `v24.23.0` | `node --version` | |
| **C3** | Acorn **8.19.0** installed, resolvable from the checkout root | `node -e "console.log(require('acorn/package.json').version)"` run in the checkout root → `8.19.0` | |
| **C4** | glibc identity resolved, **source recorded** | `getconf GNU_LIBC_VERSION`; the runner's own source line appears in `manifest.runtime.glibcSource` | |
| **C5** | `git` present | `git --version` | |
| **C6** | checkout at the exact target, clean | `git rev-parse HEAD` = `de7ba31e…`; `git status --porcelain \| wc -l` = `0` | |
| **C7** | fresh external output directory, not under the checkout | `ls -A "$OUT"` empty or the path absent | |
| **C8** | no installation, no runtime substitution | Node on `PATH` is the v24.23.0 above; no `nvm use`, no container swap, no `NODE_OPTIONS` shim | |
| **C9** | system clock sane (timestamps only) | `date -u` | |

**If C3 cannot be met without installing anything, the run must not be made.** Report the host as
unqualified and stop; do not install, and do not point `require` at a different acorn.

**Note on C6 and C3.** Acorn 8.19.0 is not tracked, so it is *untracked* in the checkout. The runner
counts untracked files in `git status --porcelain`, so **C3 and C6 pull against each other** unless the
host satisfies both. Resolve it before running, and record which way:
either the host provides acorn 8.19.0 in a way that leaves `git status --porcelain` empty (for example
installed in a parent directory outside the checkout, with `NODE_PATH` unset and the checkout root
still resolving it), or the run records `dirtyLines > 0` and `runKind: "prepublication"` and is **not**
admissible as a qualified run. Do not edit `.gitignore`, do not commit acorn, do not delete files to
make the tree look clean.

---

# 3. The command set

Copy exactly. Every command is run from the checkout root. Nothing is piped, so no exit status is
masked.

## 3.1 Record the identity first

```bash
cd /path/to/spore2
TARGET=de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8
EXPECT_RECEIPT=c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1
OUT=/var/tmp/a00-qualified-$(date -u +%Y%m%dT%H%M%SZ)

git rev-parse HEAD                                  >  identity.log 2>&1
git status --porcelain | wc -l                     >>  identity.log 2>&1
node --version                                     >>  identity.log 2>&1
uname -srm                                         >>  identity.log 2>&1
getconf GNU_LIBC_VERSION                           >>  identity.log 2>&1
node -e "console.log('acorn ' + require('acorn/package.json').version)" >> identity.log 2>&1
cat identity.log
```

Admit only if: `HEAD` = `$TARGET`, dirty lines = `0`, `node` = `v24.23.0`, `acorn 8.19.0`, and
`uname` shows `x86_64`.

## 3.2 The qualified run, publishing into a fresh directory

```bash
node research/cognition-a00-001/tests/run-a00.js --publish "$OUT"  > "$OUT.stdout.log" 2> "$OUT.stderr.log"
echo "runner exit=$?"
```

`> file` and not `| tee`: the runner's exit status is the first thing to preserve, and a pipeline
would report the last command's status instead. `echo "runner exit=$?"` is the line that is quoted
verbatim into the result.

The run does all of the following on its own, and the manifest is the evidence for each:

- exports the 36 committed source files from `git show HEAD:<path>` into a fresh directory with no `.git`
- hashes the copied bytes **before** and **after** execution (`execution.verifiedBefore/After`)
- computes the committed-source receipt over `path\0hash` lines → `execution.receiptSha256`
- runs each gate as its own subprocess, keeping its **original** exit code and signal and the raw
  `stdout`/`stderr` bytes plus their sha256
- re-verifies the checkout's sources after the run (`sourcesUnchanged`, `changedSources`)
- publishes into `$OUT`, writes `PUBLISHED.sha256`, and verifies the packet **on the read side**
  before reporting success
- removes the execution copy and the run directory when green; keeps both on failure or with
  `A00_KEEP_EXEC=1`

## 3.3 Independent read-side verification of the published packet

```bash
node research/cognition-a00-001/tests/verify-evidence.js "$OUT" > "$OUT.verify.json" 2>&1
echo "verify exit=$?"
```

This is a separate process from the publishing run, and it is the check that must pass on its own.

## 3.4 One optional diagnostic run, only if 3.2 failed

```bash
node research/cognition-a00-001/tests/run-a00.js --regress-false-green > regress-false-green.json 2>&1
echo "regress exit=$?"
```

This exercises the runner's real-child-process false-green regression. It is a **diagnostic**, not a
substitute for the suite, and its output is reported as-is.

**No selective reruns.** If 3.2 fails, the failed attempt — its exit status, its logs, its kept run
directory — is retained and reported. A rerun may be made only as a *second numbered attempt* with its
own fresh `$OUT`, and both attempts are reported. A rerun that replaces a failure is not admissible.

---

# 4. Result-admission checklist

The run is admitted **only** if every row holds. Quote the value, not a judgement.

## 4.1 Runtime

| # | Field | Required | Where |
|---|---|---|---|
| A1 | `runtimeQualified` | **`true`** | `manifest.json` |
| A2 | `runtimeQualification.reasons` | `[]` (empty) | `manifest.json` |
| A3 | `runtime.platform` / `.arch` | `linux` / `x64` | `manifest.json` |
| A4 | `runtime.node` | `v24.23.0` | `manifest.json` |
| A5 | `runtime.acorn` | `8.19.0` | `manifest.json` |
| A6 | `runtime.glibc` | non-null | `manifest.json` |
| A7 | `runtime.glibcSource` | a named source: `process.versions.glibc`, `process.report.header.glibcVersionRuntime`, `getconf GNU_LIBC_VERSION` or `ldd --version` | `manifest.json` |

## 4.2 Identity and execution

| # | Field | Required |
|---|---|---|
| B1 | `runKind` | **`commit`** |
| B2 | `commit` | `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8` |
| B3 | `sourceCheckout.dirtyLines` | `0` |
| B4 | `sourceCheckout.dirtySha256` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` (sha256 of the empty string) |
| B5 | `execution.mode` | `disposable-copy` |
| B6 | `execution.gitPresent` | **`false`** |
| B7 | `execution.files` | **`36`** |
| B8 | `execution.verifiedBefore` and `.verifiedAfter` | both `true` |
| B9 | `execution.receiptSha256` | **`c5ff7599c2c6a742def5fa26f104ebcdfa6a6a14fcfbde8f03e292a4228188d1`** |
| B10 | `Object.keys(execution.pinnedObjectIds).length` | `36` |
| B11 | `execution.bytesFrom` | `git show de7ba31e…:<path>` |
| B12 | `sourcesUnchanged` / `changedSources` | `true` / `[]` |
| B13 | `evidenceUnchanged` | `true` |

**B9 is the acceptance hinge.** The receipt is `sha256` over `"<path>\0<rawSha256>"` lines for the 36
files, in `manifest.SOURCES` order. It was `c5ff7599…` on Windows against the same commit. A different
value on Linux means the executed bytes differ from the commit — stop and report it; do not re-derive
it from a different file list and do not accept a receipt computed over canonicalised text.

## 4.3 Gates

| # | Field | Required |
|---|---|---|
| C1 | `overall` | **`PASS`** |
| C2 | `gates` | **`10`** |
| C3 | `subcases` | **`207`** |
| C4 | `acceptance.accepted` | **`true`** |
| C5 | `acceptance.reasons` | `[]` |
| C6 | every `steps[i].exitCode` | `0` |
| C7 | every `steps[i].signal` | `null` |
| C8 | `steps[i].id` | `01_legacy … 10_evidence`, in order |
| C9 | `steps[i].gate.gate` | `A00-01 … A00-10` |
| C10 | `steps[i].gate.status` | `PASS` |
| C11 | `steps[i].gate.failures` | `[]` for every gate |
| C12 | `steps[i].assertionInventory` sizes | `5, 7, 7, 4, 2, 4, 10, 10, 4, 10` |
| C13 | every `steps[i].stdoutSha256` / `.stderrSha256` | present and matching the file in the packet |

## 4.4 Preserved controls — must be present, not merely not-failing

| # | Control | Where | Required |
|---|---|---|---|
| D1 | three-path numerical equivalence, 6,000 output-pair and 12,000 scalar comparisons, signed zero | `a00-01.json` metrics | `outputPairComparisons 6000`, `scalarComparisons 12000`, `signedZeroPaths 3`, `signedZeroMutations 1` |
| D2 | information / replay semantics | `a00-02.json`, `a00-04.json` | present, `failures: []` |
| D3 | layout predicates and their no-op controls | `a00-03.json` metrics | `layoutPredicateRuns 5`, `layoutNoopRuns 5`, `layoutImplementationMutations 3` |
| D4 | width transitions with their own plant detection | `a00-05.json` groups and `implementationPlants` | groups `width transitions (6)` + `plant detection (4)`; `implementationPlants 3` |
| D5 | RNG vectors, shared loci and distinct mutation keys | `a00-07.json` metrics | `sharedFeedForwardComparisons 9952`, `mutationDecisions 202` = `uniqueMutationKeys 202`, `realizedMutations 5`, `rngNoopRuns 2`, `rngImplementationMutations 2` |
| D6 | persistence, continuation and ordinary rejections | `a00-08.json` metrics | `ordinaryRejections 20`, `integrityCaptures 3`, `activeWidthContinuations 4` |
| D7 | **ten real source mutations, ten detections, no-op earns nothing** | `a00-06.json` + `a00-09.json` | `implementationMutations 3`, `noopControls 1`, `noopControlsDetected 0`; `implementationPlants 10`, every defect `edits ≥ 1` with a distinct `sourceSha256` from `lib/evaluator.js` |
| D8 | runtime qualification refusals | `a00-10.json` | present, `failures: []` |

**D7 is the AD-D054 result and it must survive the port.** Each of the ten defects in `a00-09.json` must
still name `module`/`file` `lib/evaluator.js`, carry `edits ≥ 1`, and carry a `sourceSha256` that is not
the original. If a defect loses its source identity on Linux, the port is not admissible regardless of
`overall: PASS`.

## 4.5 Publication

| # | Field | Required |
|---|---|---|
| E1 | `verify-evidence.js` exit | **`0`** |
| E2 | `ok` | **`true`** |
| E3 | `declared` = `actual` | `32` = `32` |
| E4 | `changed`, `missing`, `unexpected`, `duplicates`, `malformed`, `manifestProblems` | all `[]` |
| E5 | `lineEndingsNormalised` | `[]` — **a non-empty list is not a pass** (see §6) |
| E6 | `PUBLISHED.sha256` present in `$OUT` | yes, 32 lines |
| E7 | the committed packet at `8383fd1a` still verifies | `ok: true` on `AI-COLLABORATION/evidence/cognition-a00-plant-closure-001/results` |

---

# 5. What to send back

1. `identity.log` (§3.1), verbatim.
2. The `runner exit=` line (§3.2) and the `verify exit=` line (§3.3), verbatim.
3. `manifest.json` from `$OUT`, whole.
4. `$OUT.verify.json` from §3.3, whole.
5. `$OUT.stdout.log` and `$OUT.stderr.log`.
6. The full path of `$OUT` and `PUBLISHED.sha256`.
7. If anything failed: the retained run directory, the failed attempt's exit status, and the raw logs.
   A failed attempt is reported, not replaced.

---

# 6. Two distinctions that must not be blurred in the report

**Raw bytes vs canonical text.** Every source record carries four independent values:
`rawSha256` (the bytes as exported), `canonicalTextSha256` (CRLF → LF, then hashed), `pinnedObjectId`
(the git blob id from the clean checkout) and `worktreeObjectId`. They are different measurements and
the plan never treats one as the other. In particular the committed `sim.js` has
`rawSha256 1e4ffac4…` and `canonicalTextSha256 6af54cc7…`; the receipt `c5ff7599…` is built from the
**raw** digests. A match on canonical text alone is a canonical-text equivalence and must be reported as
such — never as unchanged bytes.

**Normalised line endings are not a pass.** `verify-evidence.js` reports a file whose only difference is
CRLF as `lineEndingsNormalised` rather than `changed`, and still returns `ok: true` (AD-D048 L-1,
carried). A qualified packet must show `lineEndingsNormalised: []`. If it is not empty, the packet is
reported as a line-ending-normalised match and **not** as a byte-exact publication.

---

# 7. Known limits of this plan

| # | Limit | Consequence |
|---|---|---|
| **L-1** | Acorn 8.19.0 is untracked, and untracked files make `dirtyLines > 0` | C3 and C6 must both hold; §2 states the two admissible resolutions and forbids faking either |
| **L-2** | `verify-evidence.js` accepts a line-ending-only difference as `ok` | §4.5 E5 and §6 make `lineEndingsNormalised: []` the real condition |
| **L-3** | The receipt is computed over raw bytes in `manifest.SOURCES` order | a file-list or ordering change moves it; a moved receipt is a stop condition, not a rounding difference |
| **L-4** | `A00_SOURCE_ROOT` defaults to the checkout, and `t_a00_10` reads it | the source-provenance read is deliberate; on Linux it must resolve to the same clean checkout |
| **L-5** | No run of this plan has been made anywhere | every field above is a requirement read from the source, not a measured Linux result |

---

# 8. Status

**Prepared, not executed.** No CI was dispatched, nothing was installed, no qualification is claimed
from Windows. The development-stage acceptance (AD-D054, `READY FOR QUALIFIED EXECUTION`) stands
unchanged.

The plan is complete when §3 has been run on the qualified host and every row of §4 holds. The one
condition most likely to block it is C3/C6 — acorn 8.19.0 present *and* a clean tree — and it must be
reported honestly rather than engineered.
