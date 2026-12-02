# M6 Spike 2.5 — Track A, repository reconciliation

**Branch:** `m6-spike-2-5-scale`, created from the cleaned Revision 3 tip. Nothing merged, nothing force-pushed,
no published history rewritten.

## 1. The canonical branch

Freebuff's local `main` was at `be6c610`; the remote had advanced to `5011a3c` ("Merge pull request #1 from
JexBrobeck/codex/perf-003-registration"). The auditor was right: the local reference was stale, not divergent.

```
git fetch origin main:main
main -> 5011a3c   (was be6c610)
```

`5011a3c` is a fast-forward from `be6c610`, so no history was rewritten and no work was lost. Local `main` now matches
`origin/main`. The experimental branches were not rebased — the spike branch does not contain the PERF-003 merge, and
that is deliberate: rebasing a spike onto `main` mid-audit would change the base the auditor is reviewing against.
The consequence is stated plainly: **the spike branch is based on `be6c610` and does not include `5011a3c`.** A future
integration would have to rebase at that point, not before.

## 2. The `tests/cal/` files

The GitHub comparison for `18a4256` contains 88 files under `tests/cal/`, none of which belong to Spike 2. Their origin
is established from history, not guessed:

| Evidence | Finding |
| --- | --- |
| `git ls-tree 74c3bb5 tests/cal` | the Revision 2 base tracked **6** files |
| `538e297` | "Remove local calibration scratch files from the tree" — these files were deliberately removed |
| `3869227` | "Restore the six tracked investigation files removed by the scratch cleanup" — exactly six came back |
| `18a4256` | added **88** files under `tests/cal/` |

Mechanism: the Revision 3 delivery staged with `git add -A spike2 tests AI-COLLABORATION`. The `tests` path contained 82
untracked calibration scratch files that had been sitting in the working tree since earlier investigation; the broad add
swept them into the delivery commit. It was Freebuff's staging command, not a change of intent: no simulation, save or
production file was affected, and the six legitimate investigation files were untouched.

Correction: commit `82c33dd` on `m6-spike-2` removes the 82 unrelated files in a **new commit** (no history rewrite).
`tests/cal/` is back to the six tracked files at the Revision 2 base, and the removal is recoverable from `18a4256`'s
history if any of it is ever wanted.

```
git show --stat 82c33dd   → 88 files changed, 4971 deletions(-)
```

The manifest for Revision 3 (`spike2/R3-MANIFEST.md`) is left as published; this document is the correction of record.

## 3. Clean delivery manifest

The Spike 2.5 delivery manifest (`spike2/R2-5-MANIFEST.md`) lists every changed file explicitly. The staging rule for
this milestone is one path at a time, and `git status --porcelain` is checked before every commit: the branch contains
nothing that is not in the manifest, and `tests/cal/` is untouched.

## 4. Evidence preservation

Per the supplemental directive, Revision 3 evidence is indexed at
`AI-COLLABORATION/renders/m6-spike2/r3/EVIDENCE-INDEX.md`, with module checksums, the page bench, test transcripts and
capture metadata. Spike 2.5 evidence is indexed at `AI-COLLABORATION/renders/m6-spike2/r2-5/EVIDENCE-INDEX.md`.

Retroactive recovery is recorded in the same index: what survives for Spikes 0–2, what was never committed and is
therefore gone, and what was re-generated (labelled as re-generated, never presented as original).

## 5. What this track does not claim

It does not claim the repository was clean before, only that the contamination is explained and removed. It does not
claim `main` and the spike branch are comparable without a rebase. It does not accept Revision 3.
