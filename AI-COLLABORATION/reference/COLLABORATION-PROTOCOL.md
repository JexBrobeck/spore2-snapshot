# COLLAB-001 — Repository-Based Communication Protocol

**Issued by:** Independent Auditor / Interim Director, 2026-12-01, relayed by the project director.
**Status:** standing policy. Documentation-only. It authorizes documentation work and nothing else.
**Establishes:** the repository as the authoritative persistent record shared between direction, development, audit and
independent verification.

---

## 1. Why this exists

Proposals and investigations were being delivered inside chat, and large documents then had to be transferred by hand
between conversations. That failed in practice: the M2–M6 prospective proposal could not be retrieved from the
repository, from a shared link, or from the project files, so the audit that assessed it had to work from a summary.

The repository is the shared medium. Chat carries directives, summaries, decisions and the identifiers needed to
retrieve the authoritative file. The file carries the argument.

## 2. What travels where

| Information | Medium |
|---|---|
| Development proposals | Repository Markdown, `AI-COLLABORATION/reference/` |
| Technical investigations | Repository Markdown, `AI-COLLABORATION/reference/` |
| Architecture specifications | Repository Markdown, `AI-COLLABORATION/reference/` |
| Audit evidence | Repository evidence documents under `AI-COLLABORATION/` |
| Screenshots and diagnostic records | Repository evidence directories, where practical |
| Implementation directives | Chat, relayed by the project director |
| Approvals and decisions | Chat, then recorded in the repository by Freebuff |
| Implementation changes | Git commits |
| Independent verification | SHA-bound evidence reports |

## 3. Freeze policy

The freeze protects the candidate under verification. It does not prevent the work from being documented.

| Activity | Authorization |
|---|---|
| Archiving design proposals | **Authorized** |
| Archiving investigation reports | **Authorized** |
| Recording audit decisions | **Authorized** |
| Archiving verification evidence | **Authorized** |
| Updating documentation indexes | **Authorized** |
| Changing production code | Held |
| Changing tests | Held |
| Changing acceptance thresholds | Held |
| Changing reference hashes | Held |
| Implementing M2–M6 | Held |
| Rewriting Git history | **Prohibited** |

Two conditions on every documentation commit:

1. **The frozen candidate stays an ancestor.** Commits are added on top of the line that contains
   `2caed7592d12c417c87a0affb346bd037c8e2f56`; nothing is rebased, amended, squashed or force-pushed over it.
2. **Documentation is distinguishable from implementation.** Documentation commits touch only `AI-COLLABORATION/`,
   `docs/` and root-level `*.md` files, and say so in the message. Codex continues to verify the frozen SHA, not the
   current HEAD, so a later documentation commit never moves the verification target.

## 4. The submission record

Every substantial document archived under this protocol begins with an **archive record** stating:

- Document title.
- Repository-relative path.
- Document revision (and what the revision changed).
- The implementation SHA it is about.
- Its documentation commit.
- Approval status — proposal, accepted-with-qualifications, authorized specification, or evidence.
- Outstanding decisions or limitations.

A report that arrives only in chat is a report the next reviewer cannot find. The record is short on purpose: it is
metadata, not a second summary.

### 4.1 About the commit SHA inside the file

A file cannot contain the SHA of the commit that first adds it — the SHA does not exist until the file does. The
convention here is therefore:

- The archive record states that the documentation commit is **reported in the delivery message** for that archive and
  is recoverable with `git log --follow -- <path>`.
- The delivery message names the commit SHA explicitly, and the commit's message names the documents it adds.
- If a reviewer requires the SHA inside the file itself, a one-line follow-up commit adds it; that is a documentation
  commit and is permitted, but it doubles the ceremony for one field, so it is not done by default.

## 5. Decision identifiers

The auditor's provisional D-E…D-K map one-to-one onto the proposal's §17.4 questions. Both identifiers are recorded
here so a decision can be cited either way and mean the same thing.

| Auditor | Proposal | Subject | Status |
|---|---|---|---|
| D-A | — | Lakes: defer independent generation | **Decided** — deferred; render inland water only where existing data supports it |
| D-B | — | Atmosphere: M2 globe / M3 surface | **Decided** — split accepted, with shared environmental inputs |
| D-C | — | Triangle aggregate | **Decided** — retain 135k; shared dynamic allocation |
| D-D | — | PERF-001 dependency | **Decided** — M3 gated on an accepted performance foundation, not on F-02 |
| D-E | Q1 | M4 sequencing | **Decided** — register order stands: M1→M2→M3→M4→M5→M6 |
| D-F | Q2 | Distinct hoof geometry and removal of the alias | **Decided** — distinct foot/hoof/hand in M4; routing stays truthful, alias contract updated rather than preserved |
| D-G | Q3 | Disclosure of generated settlement layouts | **Decided** — concise disclosure on first inspection and in the settlement panel |
| D-H | Q4 | Phenotype classification of `roots`, `size`, `diet` | **Decided** — contract accepted in principle, corrected by R3 SPEC-01…SPEC-05 |
| D-I | Q5 | Ownership of the camera precision study | **Decided** — Freebuff conducts (`VISUAL-002-M2-PRECISION-STUDY.md`); Codex verifies at M2 authorization |
| D-J | Q6 | Ownership of the geometry allocation policy | **Decided** — Freebuff proposes policy and coefficients, auditor approves the policy, Codex verifies behaviour |
| D-K | Q7 | Which M2 controls M6 may remove | **Decided** — capabilities preserved, controls may be relocated; destinations recorded in the profile |

D-A…D-D were recorded from the audit of 2026-12-01. D-E…D-K are resolved by that audit on the same date and applied in
`VISUAL-002-M2-M6-R3-AMENDMENT.md`; none remain open. A ruling here is the auditor's within delegated scope and stays
subject to the project director's authority.

## 6. Distinctions that must survive in the record

The protocol is only useful if these three never blur.

| Distinction | How it is recorded |
|---|---|
| **Proposal vs authorized specification** | The archive record's approval status says which. "Provisionally accepted direction" is not authorization to implement. |
| **Developer-reported vs independently verified** | A developer result names the command and the commit and is labelled developer-side. Verification is a separate record, made on a named SHA by the verifier. |
| **Historical vs current evidence** | Historical records are never rewritten or backfilled. A superseded document keeps its revision and gains a pointer to its successor; the earlier revision stays retrievable through Git. |

Two further rules carried over from the existing channel: an auditor entry is never edited by the developer, and a
disagreement is recorded rather than deleted.

## 7. Codex automatic archival and one-click publication

Codex does not deliver evidence through chat. It archives it, and a human publishes it. That is the standing workflow,
recorded here so it survives the conversations it was established in.

### 7.1 What Codex does automatically

Codex works in its **own detached worktree**, separate from the evidence branch it publishes to, and on every
authorized execution it archives the result without being asked:

1. **Raw artifacts are committed unmodified.** Result JSON is copied in as it was written, including failures,
   `"verdict": "invalid"` and `"verdict": "browser-error"`. Nothing is edited, retried, trimmed or filled in after the
   fact. An aborted self-test artifact is preserved *because* it was aborted.
2. **A checkpoint document is committed beside the artifacts**, stating the local date, the tooling SHA, the frozen
   target SHA, the environment (Node, Chrome, viewport, DPR, CPU throttle), the exact commands, the observed exit
   codes, the disposition, and the limitations. Where the narrative and the raw artifact disagree, the raw artifact
   governs.
3. **The deposit manifest is updated** — `AI-COLLABORATION/renders/<deposit>/MANIFEST.md` gains one row per artifact
   with its device, viewport, command and status.
4. **The commit lands on the evidence branch**, here `codex/collab-001-m1-evidence`, as a plain commit on top of the
   existing line. No force-push, no squash, no rebase, no amendment.
5. **It does not merge, cherry-pick or deploy.** Publication is a separate act by a human.

### 7.2 Publication is one click, and approval is one commit reference

Publishing the branch is a single action in the host's interface; the branch then carries the evidence at a stable
SHA. Approval is expressed the same way — as a SHA, not as a summary:

```
Approved evidence commit: <40-hex SHA>
Branch: codex/collab-001-m1-evidence
Deposit: AI-COLLABORATION/renders/<deposit>/
```

### 7.3 How an approved SHA is consumed

Only that commit is replayed onto the line under work:

```
git fetch origin refs/heads/codex/collab-001-m1-evidence:refs/remotes/origin/codex/collab-001-m1-evidence
git cherry-pick <approved SHA>          # its own diff only — not a branch merge
```

The distinction matters. The approved commit's **tree** may contain files added by its parents (for example an
unapproved `debug.log`); the cherry-pick applies only the commit's own diff, so those files are not imported. Every
cherry-pick is verified afterwards: the frozen implementation is still identical
(`git diff --quiet <frozen> HEAD -- . ':(exclude)AI-COLLABORATION'`), the produced commit is the only new one, and the
raw artifacts are byte-identical to those reviewed.

An approved SHA authorises those artifacts. It does not authorise the branch, and it does not endorse the checkpoint's
narrative where the raw JSON does not support it.

### 7.4 What this workflow never does

- Never rewrites or backfills the evidence it archives.
- Never merges the evidence branch.
- Never treats publication as acceptance: publication makes evidence retrievable, and only a verifier can accept it.
- Never lets an archival commit touch production code; evidence commits are `AI-COLLABORATION/` only.

## 8. Current position

| Workstream | Status |
|---|---|
| M1 functional implementation | Approved |
| M1 implementation freeze | Maintained at `2caed7592d12c417c87a0affb346bd037c8e2f56` |
| PERF-001 runtime attribution | Awaiting Codex |
| PERF-002 Windows tooling correction | Delivered for review — `58f351bc97bb03850b090d2465193522b98e5d15` on `main` |
| BOOT-001 startup-order candidate | Delivered for review — `2625b6e67d4128e750a862e68c9420e036028bf5` on `boot-001-frame-init`, not merged |
| M2–M6 prospective design (R2) | Accepted as design direction; archived in `reference/` |
| Prospective design refinement (R3) | Authorized, archived, and the seven design questions resolved |
| Camera precision study | Conducted by Freebuff; Codex verification outstanding |
| Triangle budget increase | Not authorized |
| New hydrological simulation | Not authorized |
| M2–M6 implementation | Held — every milestone is gated on final M1 acceptance |
| Final M1 acceptance | Withheld |

## 9. What this protocol does not authorize

- No production, simulation, test, diagnostic, acceptance-threshold, reference-hash or save-format change.
- No overwriting of historical evidence.
- No Git history rewriting, including force-pushing over the frozen candidate.
- No implementation of M2–M6, and no reading of an accepted direction as an authorization to build.

**End of COLLAB-001.**
