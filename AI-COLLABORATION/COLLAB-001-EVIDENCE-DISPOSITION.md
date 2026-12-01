# COLLAB-001 — M1 visual evidence disposition, and the archive limitation

**Date:** 2026-12-01
**Bearing commit:** `7d8a42623e7a5753221aee90aa6feb2f21eb58b2` (no M1 acceptance change; `2caed75` an ancestor)
**Status:** **the artifacts could not be archived — they are not reachable from this environment.** This document records
that fact, the four statuses it was asked to record, and the exact deposit required to close the gap. It contains no
evidence of its own and reproduces none.

---

## 1. Not archived, and why

Codex's checkpoint was supplied as a Windows path:

```
C:\Users\Brendan\AppData\Local\spore2-audit-deps\evidence\COLLAB-001-M1-2caed75-CHECKPOINT.md
```

This agent runs in a Linux VM with no access to the operator's machine, which is a platform boundary, not a permission
that can be requested. What was actually checked, and the result:

| Check | Result |
|---|---|
| `/mnt/c/Users/Brendan/AppData/Local/spore2-audit-deps/evidence` | **does not exist** |
| The Windows path literal | **does not exist** |
| `find` across this chat's worktree for `*CHECKPOINT*` or `*spore2-audit-deps*` | **nothing** |
| `git fetch origin` — had Codex pushed the bundle? | **no new commits**; remote is at `7d8a426` (this repository's own last commit) |
| `AI-COLLABORATION/renders/` | three UI-001 PNGs only; no M1 campaign material |
| Images anywhere in the tree | the artistic-direction reference set and the three UI-001 renders; no M2 capture |

**Conclusion: none of the checkpoint, the qualifying screenshots, the benchmark records or the regression evidence is
accessible here.** They have not been archived, and this document does not reconstruct, summarise-from-memory, or
paraphrase them as though they had been. A reconstruction would be worse than a gap: it would look like evidence.

---

## 2. The four statuses

Recorded as directed by the auditor's disposition of Codex's campaign. They are **reported statuses, not findings this
agent verified** — the artifacts that would support them are the ones §1 could not obtain.

| Item | Status | What the status means, and what it does not |
|---|---|---|
| **D4** | **Partial** | Captured in part. Partial is not a pass and not a failure: the missing part is named in Codex's checkpoint once it is archived, and until then the gap is open |
| **D6** | **Captured** | The capture exists in the campaign folder. "Captured" says a file exists; it says nothing about whether the capture is adequate, which is the auditor's judgement |
| **D7** | **Unavailable under tested conditions** | The capture could not be obtained in the conditions tested. This is a measurement result about those conditions — **it is not a waiver, and it does not retire the requirement.** D7 remains outstanding for any condition not yet tested |
| **M2** | **Visual evidence failure** | The mobile organism capture failed as visual evidence. It is retained as evidence of **composition and usability limitations**, not discarded and not replaced by a later capture |

### 2.1 What these statuses do not do

- **They do not modify any acceptance criterion.** M1's criteria, M2–M6's proposed criteria, the triangle and call
  ceilings, the frame gate and the reference hashes are untouched.
- **They do not classify a limitation as an approved exception.** No exemption is granted, recorded or implied here. An
  exception needs the project director's explicit authorization and its own record; a status table is not one.
- **They do not make M1 acceptable.** Final M1 acceptance remains withheld, and PERF-001's failed measurement and
  unresolved memory lifecycle remain exactly as they were.

---

## 3. The failed M2 capture

The failed mobile organism capture is to be **preserved, not repaired**. Specifically:

1. It is archived under the name it was captured with, in `renders/collab-001-m1-2caed75/`, with no crop, retouch,
   rescale or recompression.
2. It is labelled a **failure** in the manifest and in any document that cites it — what it shows is that the composition
   and usability limitations are real at that viewport, which is why it is evidence rather than an embarrassment.
3. A later, successful capture is **added beside it**, never in place of it. The failure is part of the record: it is the
   "before" that any composition fix must be judged against.
4. Nothing in M2, M6 or the phenotype work may cite the success of a later capture as evidence that this one did not
   happen.

---

## 4. Deposit required to close this

Whoever holds the Windows folder can close the gap in one commit. The destination is
`AI-COLLABORATION/renders/collab-001-m1-2caed75/`, whose `README.md` is the manifest.

Minimum contents:

| Item | Form |
|---|---|
| The checkpoint document | `COLLAB-001-M1-2caed75-CHECKPOINT.md`, unmodified |
| Qualifying screenshots | PNG, original filenames, one file per capture |
| The failed M2 mobile organism capture | PNG, original filename, labelled `failed` in the manifest |
| Benchmark records | the raw JSON/CSV the harness emitted, not a summary |
| Regression evidence | the runner output with its exit code and the command that produced it |
| `MANIFEST.md` | device, viewport, browser, command, date and the SHA `2caed75` for every file |

A deposit is checked before it is committed: the SHA named in the manifest must be `2caed7592d12c417c87a0affb346bd037c8e2f56`
for M1 evidence, every image must open, and the counts in any benchmark summary must match the raw record beside it.

---

## 5. What this document is worth

It is a record of an absence, and absences are the easiest thing to paper over. It exists so that a later reader cannot
mistake "not archived yet" for "nothing to archive", and so that the four statuses are on the record in the repository
where an auditor can read them — even though the artifacts they describe are still only on one Windows machine.

**End of record. Evidence status only; no acceptance change, no exception, no implementation authority.**
