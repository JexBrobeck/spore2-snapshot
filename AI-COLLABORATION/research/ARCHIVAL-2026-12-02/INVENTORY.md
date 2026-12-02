# Research archival — 2026-12-02

Branch `research/archival-2026-12-02`, based on canonical main `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

This branch preserves research documents. It does not recreate packages that were never delivered, and it does not
promote anything into the game. Nothing here is accepted, integrated or a milestone claim.

## What this branch holds

| item | form | provenance |
|---|---|---|
| this inventory | document | written by the local agent from the session record |
| `WORLD-PERSISTENCE-001` payload | **not duplicated here** | published on `research/world-persistence-001` at `9fc50d02`, parent `5011a3cd`, 6 files, SHA-256 manifest verified |

The WORLD-PERSISTENCE-001 package is deliberately referenced rather than copied: a second copy would be a second
source of truth for a payload whose integrity rests on one manifest.

## What was received in this session

Nine documents, delivered in two batches, plus one render image:

1. `M6-REP-01` R2 evidence report
2. `WP-03c` R2 evidence report
3. `CIV-ADAPTER-02` (adapter contract)
4. `INTEGRATION-RESEARCH-001`
5. `TAXONOMY-001`
6. `LP-01`
7. `LP-01-STREAM`
8. `LP-01-BRIDGE`
9. `HOST-VERIFICATION`
10. one render image (Playwright capture)

Plus, on 2026-12-02, `WORLD-PERSISTENCE-001-R1.ps1` — a self-contained PowerShell research delivery (38 294 bytes),
inspectable, with six embedded base64 files and a SHA-256 manifest.

## What is missing, stated plainly

These were named in the directive or in the session record, and **no file was delivered** for any of them:

- `M6-REP-01` R5
- `WORLD-RESEARCH-001`
- `ENV-001` as a package (the ENV-001 work exists only as the local report, not as a delivered document)
- `QA-003`
- `LP-01` as a distinct package from its STREAM and BRIDGE parts

They are recorded as missing. They are not reconstructed here from memory, because a reconstructed package would be
indistinguishable from the original and would silently acquire authority it never had.

## What was checked before archiving

- Nine documents and one image arrived; no document was truncated in transit.
- The WORLD-PERSISTENCE-001 script extracted all six files and every SHA-256 matched (`sha256sum -c`: 6/6 OK).
- Its tests were reproduced locally: 17 passed, 0 failed, Windows / Node v24.23.0 (see below).
- The published branch was read back from the remote: `9fc50d02`, parent `5011a3cd`, six payload files, worktree clean.

## Local reproduction, recorded separately from GPT's evidence

The package's own `evidence/environment.txt` says `Linux 6.18.64 x86_64` / `v22.16.0`, and its
`evidence/test-output.txt` is TAP 13-format output from that host. **That evidence is GPT's and is preserved unaltered.**

The local reproduction is a different run on a different host and is recorded as such:

| | GPT's original | local reproduction |
|---|---|---|
| host | Linux 6.18.64 x86_64 | Windows (MINGW64_NT-10.0-26300) |
| runtime | Node v22.16.0 | Node v24.23.0 |
| command | `node --test tests/sites.test.mjs` | same |
| result | 17 tests, all pass (TAP) | 17 tests, 0 fail, 299.6 ms |

Neither run is a substitute for the other, and the local run does not upgrade the research to accepted status.

## Host compatibility note (reported, not hidden)

The package's `-Publish` path failed its first attempt on this host:

```
error: unable to create file AI-COLLABORATION/renders/collab-001-perf-002-successor-2b21e91/...
       Filename too long
fatal: Could not reset index file to revision 'HEAD'.
Git failed: worktree add -b research/world-persistence-001 ...
```

This is a Windows `MAX_PATH` limit met while checking out pre-existing repository paths, not a defect in the research
payload and not a checksum discrepancy. It was resolved by setting `core.longpaths=true` in the local repository
configuration only, deleting the branch the failed attempt had created at the base commit (it held no commits), pruning
the worktree, and re-running the same script with the same arguments. No research file was edited.

## Not archived

- No executables. The research payloads are source and documents; there are no binaries to preserve, and none were
  fabricated.
- No claim of integration, acceptance or milestone completion is made on this branch.
