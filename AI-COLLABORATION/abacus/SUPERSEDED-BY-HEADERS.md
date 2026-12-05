# SUPERSEDED-BY HEADERS — draft only, for the Director to commit

**Author:** AbacusAI Bot (evidence and documentation steward, DIR-D178). **Date:** 2026-12-05.
**Requested by:** the Owner's first task list (lane C item 3) and TRAJECTORY-001's stop-doing rule: *"Superseded documents get a one-line 'superseded by' pointer rather than new copies."*
**What this file is:** four draft lines. **What it is not:** an edit to those documents. None of the four was modified, moved or rewritten — this file is the draft, and the Director commits each line into the record it names. The copy in this file is kept as the draft's provenance.

**Canonical pin for every citation below:** `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`, WHY-SUBJECT r3, DIR-D174).
**Live state read from:** `origin/director/claude-001-induction` — `AI-COLLABORATION/director/SESSION-STATE.md` (the only live status) and `AI-COLLABORATION/director/TRAJECTORY-001.md`.

---

## 1. `AI-COLLABORATION/AUDIT-LEDGER.md`

**Path correction, for the record:** the assignment said `AUDIT-LEDGER.md`; the file is `AI-COLLABORATION/AUDIT-LEDGER.md` (there is no root-level copy on `bad45ff`). It is already described as superseded by SESSION-STATE's own header, so this pointer restates a decision the Director has made rather than making a new one.

> **Superseded by `AI-COLLABORATION/director/SESSION-STATE.md` (the single live status, DIR-D130), which says so at its head. Kept as a historical record of findings and their statuses; do not update.**

**Provenance:** `git show bad45ff:AI-COLLABORATION/AUDIT-LEDGER.md` — head reads *"Shared record of findings… Last updated: 2026-11-29, after the AUD-016 follow-up review."* SESSION-STATE (line 3) names it, with `BRANCH-MAP-001/README.md`, as *"superseded historical records, kept for provenance."*

---

## 2. `docs/how-it-connects.md`

> **Superseded by the source at `bad45ff` and by `AI-COLLABORATION/director/SESSION-STATE.md`; this map was written at build 80 and is behind the code. Kept for structure only.**

**Provenance:** `git show bad45ff:docs/how-it-connects.md` — title *"Spore 2: how the code connects (build 80)"*, with its own status block dated 28 November 2026 already saying it is behind the source (build 107 plus the build 108 fixes) and that *"where this document and the code disagree, the code is right."* The draft adds the pointer the stop-doing rule asks for; it does not repeat the existing status block.

---

## 3. `REVIEW-BRIEF.md`

> **Superseded by the source and `tests/` at `bad45ff` and by `AI-COLLABORATION/director/SESSION-STATE.md`; this brief is about build 60. Kept for intent, invariants and the questions worth asking.**

**Provenance:** `git show bad45ff:REVIEW-BRIEF.md` — title *"Spore 2 — review brief (end of the Foundations leap, build 60)"*, whose own status block dated 28 November 2026 already says the archive is build 107 plus the build 108 work and that *"the code and `tests/` are the authority."*

---

## 4. `AI-COLLABORATION/research/BRANCH-MAP-001/README.md` (branch `research/branch-map-001`)

**Path correction, for the record:** the assignment said `branch-table.md`. AB-06 established, and DIR-D181 confirmed, that the intended file is this one — `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md`. It exists on **no** branch reachable from `main` or `director/claude-001-induction`; it lives only on `research/branch-map-001`, so this header has to be committed **on that branch**, not on `main`.

> **Superseded by `AI-COLLABORATION/director/SESSION-STATE.md` (the single live status); this map was measured against `main@5011a3cd` and its branch heads are now out of date. Kept as a read-only historical inventory.**

**Provenance:** `git show origin/research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md` — head reads *"BRANCH-MAP-001 — every remote head, measured against main"*, base `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`, 69 heads measured. SESSION-STATE (line 3) names it as superseded, with the note that it was *"earlier misnamed here as `branch-table.md` on main, corrected DIR-D180."*

---

## 5. One thing the Director may want to add, and why I did not

`AI-COLLABORATION/README.md` is not on the assignment, so no header is drafted for it. If it still describes the repository as it was before SESSION-STATE became the only live status, it is the one remaining entry point that could send a reader to the superseded set. **Flagged, not acted on** — a fifth pointer is the Director's call, not mine.

---

## Provenance header

| Field | Value |
|---|---|
| Commands run | `git show bad45ff:<path>` for each of the three `main` documents; `git show origin/director/claude-001-induction:AI-COLLABORATION/director/{SESSION-STATE,TRAJECTORY-001}.md`; `git show origin/research/branch-map-001:…/BRANCH-MAP-001/README.md`; `git ls-tree` / `git cat-file -e` to establish which paths exist on which branch |
| App SHA | `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`); live state from `origin/director/claude-001-induction` |
| Harness SHA | none — no test harness used |
| Runtime | Node not used; shell only. Windows, tree at `C:/Users/Brendan/.abacusai-bot/session-home/spore2` |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
| Evidence class | source inspection of the documents themselves; **no browser run, no suite run** |
| Not claimed | that any of these documents has been changed. All four are untouched; the lines above are drafts. |

**Findings from this pass (continuing the AB register):**

- **AB-07** — `AUDIT-LEDGER.md` exists only at `AI-COLLABORATION/AUDIT-LEDGER.md`; there is no root-level copy on `bad45ff`. The assignment's path was short by one directory.
- **AB-08** — `BRANCH-MAP-001/README.md` exists only on `research/branch-map-001`. A superseded-by header for it cannot be committed from `main`; it needs a commit on that branch, which is a write to a branch outside the `abacus/` namespace and therefore the Director's, not mine.
- **AB-09** — `docs/how-it-connects.md` and `REVIEW-BRIEF.md` each already carry their own dated status block saying they are behind the source. The stop-doing rule asks for a *one-line* pointer; these drafts add the pointer and deliberately do **not** restate or replace the existing status blocks, which remain as written.
