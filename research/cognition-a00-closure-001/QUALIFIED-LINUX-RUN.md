# Qualified Linux acceptance run — nonexecuted instructions

**Nothing here has been run. Do not dispatch CI. Do not install anything.** These are instructions
to be executed by a person on a qualified host, after the corrective commit is accepted for
qualification.

## 1. Preconditions

| Item | Required |
|---|---|
| Platform | Linux, x86_64 (`uname -m` → `x86_64`) |
| Node | `v24.23.0` (`node -v`) |
| Acorn | `8.19.0`, read from the installed package, recorded, not assumed |
| Tree | A clone of the remote, on the correction branch, at the declared commit, working tree clean |
| Network | Not required during the run; refuse if the harness tries |
| CI | Not used. A CI result is not a qualification run |

If any item is missing, stop and report. Do not substitute another Node, another architecture, or a
container whose identity is not recorded.

## 2. Identity checks (before anything runs)

```
uname -m                                  # x86_64
node -v                                   # v24.23.0
node -p "process.arch + ' ' + process.platform"   # x64 linux
node -p "require('acorn/package.json').version"   # 8.19.0
git rev-parse HEAD                        # the declared commit
git status --porcelain                    # empty
```

Record every output. A mismatch is a refusal condition, not a warning.

## 3. Preparation (disposable tree, no overwrite)

```
work=$(mktemp -d /tmp/a00-qual-XXXXXX)
git clone --no-hardlinks <remote> "$work/tree"
git -C "$work/tree" checkout <declared-commit>
git -C "$work/tree" status --porcelain     # must be empty
out="$work/out"; mkdir "$out"
```

The repository copy is disposable. The output directory must be empty and must not exist before the
run, so nothing is overwritten.

## 4. Source binding (record before the run)

```
git -C "$work/tree" rev-parse HEAD
git -C "$work/tree" status --porcelain
git -C "$work/tree" ls-tree -r --name-only HEAD
sha256sum sim.js closeup.js persons.js \
  research/cognition-001/lib/brain-b1.js \
  research/cognition-a00-001/lib/*.js \
  research/cognition-a00-001/tests/*.js \
  research/cognition-a00-001/fixtures/*.json \
  package.json
```

Bind every executed file, the runner and the test scripts to its bytes and its object id
(`git hash-object`). The manifest must name the commit, and must not call the run a commit run if the
tree is dirty.

## 5. Run

```
cd "$work/tree"
A00_OUT="$out" node research/cognition-a00-001/tests/run-a00.js --publish "$out/published"
```

- Capture stdout and stderr to files. Do not use `tee`, `grep` or a pipeline in the status path.
- Keep the runner's own exit code, which must be the run's exit code.
- Do not re-run a failed gate to "make it pass". Preserve the first failure.

## 6. Required artifact inventory

| Artifact | Required content |
|---|---|
| `runtime-identity.json` | `uname -m`, `node -v`, `process.arch`, `process.platform`, `process.versions`, Acorn version |
| `manifest.json` | Commit, dirty-diff hash, run kind, source records with bytes and hashes, per-step exit code and signal, stdout/stderr paths and hashes, gate records, assertion ledger, evidence check |
| `a00-01.json` … `a00-10.json` | One per gate, each with `status`, subcase count and failures |
| `a00-01-cells.json` | Per-cell counts, first difference, maximum absolute difference, hashes |
| `*.stdout.log`, `*.stderr.log` | Raw, unmodified, one pair per gate |
| `PUBLISHED.sha256` | Hash of every published file |
| `source-manifest.txt` | The `sha256sum` and `git hash-object` output from §4 |
| `git-state.txt` | `rev-parse HEAD`, `status --porcelain`, `ls-tree` output |

## 7. Refusal conditions

Stop, preserve everything, and report — do not retry with a change — if any of these occurs:

1. Node is not exactly `v24.23.0`, or the platform is not Linux x86_64.
2. Acorn is not `8.19.0`, or its version cannot be read.
3. The tree is dirty, or `HEAD` is not the declared commit.
4. Any source file's hash differs from the manifest.
5. Any gate record is missing, not `PASS`, or carries a failure.
6. Any assertion in the ledger is false.
7. The runner's exit code disagrees with its own manifest.
8. The publish directory already held files.
9. `research/cognition-001/results` changed during the run.
10. A log is missing, empty when it should not be, or has been edited.
11. Any claim of a qualified result is made from a Windows run.

## 8. After the run

Report: the commit, the exact commands, every identity output, the manifest, all ten gate records,
the artifact hashes, and a plain statement of what the numbers do and do not show. Acceptance stays
with the Owner and the independent review. No automatic transition to R2.
