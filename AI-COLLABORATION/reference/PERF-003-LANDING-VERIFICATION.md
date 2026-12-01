# PERF-003 — landing verification record

**Question this answers.** The audit recommended authorising the workflow-only landing of `a1f4be9`, *subject to confirming its permissions, frozen checkout, and absence of deployment or canonical game-source modifications*. This document is that confirmation, with the commands and their output, plus the one thing that still needs the Director.

**Status:** verification **complete and passing**. Landing **not performed** — it needs Director approval, and canonical `main` is still at `be6c610`. No attribution run exists.

---

## 1. Bytes match the reviewed version

```
$ sha256sum landing/.github/workflows/perf-003-attribution.yml attr/.github/workflows/perf-003-attribution.yml
a474912e77c1bd7711d14537605b2edcb0c790001a67c039b74a692fc37ecbc2  landing/.github/workflows/perf-003-attribution.yml
a474912e77c1bd7711d14537605b2edcb0c790001a67c039b74a692fc37ecbc2  attr/.github/workflows/perf-003-attribution.yml
```

The file on the landing branch is byte-identical to the file reviewed on `perf-003-attribution`.

## 2. One commit, one added file, canonical untouched

```
$ git -C landing diff --stat be6c610..a1f4be9
 .github/workflows/perf-003-attribution.yml | 145 +++++++++++++++++++++++++++++
 1 file changed, 145 insertions(+)

$ git -C landing log --format='%H %s' be6c610..a1f4be9
a1f4be9e24f9efa255802f9075127510c123661b Give the attribution workflow a default-branch home, without touching the game

$ git -C landing rev-parse main origin/main
be6c61002f4231f6db05c97392319f75af8c4c7c
be6c61002f4231f6db05c97392319f75af8c4c7c
```

One commit, one added file, zero deletions, and `main` (local and remote) still at `be6c610`. No game source, no test, no document is touched by the landing commit.

## 3. Trigger, permissions, runner

Parsed with the same YAML library the project's own tests use:

```
triggers:    [ 'workflow_dispatch' ]
permissions: {"contents":"read"}
env:         {"FROZEN_SHA":"2b21e91bb0c05656c61cf00b2b518e388a6a0550","PLAYWRIGHT_VERSION":"1.65.1","CPU":"4"}
runner:      ubuntu-22.04   timeout: 45
steps:       Check out the reviewed tooling | Check out the frozen production tree |
             Verify the frozen checkout is the commit the guard names | Transfer only the reviewed audit tooling |
             Record the runner environment | Install the pinned browser |
             Mock self-test before any browser experiment | Preflight — can this runner measure at all |
             Descent attribution experiment | Upload raw evidence
uses:        actions/checkout@v4, actions/checkout@v4, actions/upload-artifact@v4
```

- **Manual only.** The only trigger is `workflow_dispatch`; there is no `push`, `pull_request`, `schedule` or `repository_dispatch`.
- **Read-only.** `permissions: contents: read` — no `write`, no `actions`, no `id-token`, no `packages`.
- **No secrets.** No `secrets.` reference of any kind, and no token is passed to any step.
- **No deployment.** No `wrangler`, `npm publish`, `gh release`, `git push`, or deploy action appears anywhere in the file (the only match for "deployed" is the header comment saying nothing is deployed).
- **No self-hosted runner.**

## 4. Frozen checkout

```
$ grep -n 2b21e91bb0c05656c61cf00b2b518e388a6a0550 .github/workflows/perf-003-attribution.yml
41:  FROZEN_SHA: 2b21e91bb0c05656c61cf00b2b518e388a6a0550
61:          ref: 2b21e91bb0c05656c61cf00b2b518e388a6a0550
```

The measurement tree is checked out at `2b21e91` by commit, and a separate step re-reads `git rev-parse HEAD` and fails the job if it differs from `FROZEN_SHA`. The production-identity guard is retained and fatal: the review tools refuse to measure if the shipped files are not that successor.

## 5. Transfer containment

The workflow copies the reviewed tools into `frozen/AI-COLLABORATION/reference/audit-tools`, records the transfer with `git status --porcelain` for both scopes, and **fails the job if any non-`AI-COLLABORATION` path changes**. The pre-existing production guard excludes `AI-COLLABORATION` from the identity diff, so the copied tools cannot mask a source difference.

## 6. Residual risks (stated, not waved away)

| Risk | Assessment |
| --- | --- |
| `actions/checkout@v4` and `actions/upload-artifact@v4` are major-version tags, not commit SHAs | A tag is mutable in principle. Pinning to a SHA would be stricter; the file follows the repository's existing convention. Worth doing if the Director wants the strictest form. |
| `npx playwright install --with-deps chromium` downloads browser binaries | Version-pinned (`PLAYWRIGHT_VERSION: 1.65.1`), from npm, with `--no-save --no-audit --no-fund`; this is unreviewed executable dependency in the sense that it is fetched at run time. It is pinned and it is the only one. |
| `--with-deps` runs the distro package manager as root on the runner | Expected on a hosted runner; scoped to the job's throwaway VM. |
| The job measures a hosted runner, not the development host | Disclosed in the workflow header and in §14 of the investigation: no equivalence with PERF-002 may be inferred. |
| `workflow_dispatch` requires the workflow on the default branch | That is why a landing branch exists at all. It is a GitHub platform rule, not a property of this file. |

## 7. What this verification does not cover

- It does not execute the workflow. **No attribution numbers exist**, and none may be quoted.
- It does not confirm that the frozen tree still builds on a runner; that is what the job's own self-test, preflight and guard steps are for, and they have not run.
- It makes no statement about PERF-002 equivalence, thresholds, or M1 acceptance.

## 8. What approval would set in motion

On the Director's authorisation, in this order:

1. Land only this file on `main` (`git -C landing push origin perf-003-attribution-landing:main` would move canonical `main` to `a1f4be9`, which is why it is not done unilaterally).
2. Dispatch against the experiment branch so the reviewed tree is what runs:

   ```
   gh workflow run "PERF-003 descent attribution" --ref perf-003-attribution -f descents=3 -f cpu=4
   ```

3. Collect the artifacts (`perf-003-attribution-<run_id>`: raw frames, traces, CPU profiles, `attribution.log`, `environment.txt`, `transferred.txt`), preserve them unedited, and report the measurements, the runner environment, the attribution findings and every limitation — with the PERF-002 equivalence question explicitly left open.

Until step 1 happens, Track B stays where the audit found it: a reviewed, verified, one-file change waiting on a decision, not a performance finding.
