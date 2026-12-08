# H3 PASS 2 — MANIFEST PROPOSAL (Codex evidence, pinned prototypes, research bundles)

**Status: PROPOSED. Nothing bundled, nothing uploaded, nothing deleted.**

Cycle: DIR-D258 · Register: `H1-BRANCH-REGISTER.md` @ `caa5923` §3, §7 · Author: Abacus

---

## 1. Scope, and a correction to how the scope was described

DIR-D258 names three things: **historical Codex evidence, pinned prototype lines, research
bundles**. Measuring the repository against those names produced a scope that is wider and
differently shaped than the three labels suggest:

| Named category | Refs found | Note |
|---|---|---|
| Historical Codex evidence | **52** (`codex/*`) | by far the largest group |
| Research bundles | **12** (`research/*`) | includes world-persistence R1–R5 and the archival index |
| Pinned prototype lines | **0 refs named `prototype`** | prototypes are not on their own branches |

**There is no `prototype/*` branch namespace.** The register's "pinned prototype lines" are
SHAs cited inside other branches, not refs. **A branch-level bundle pass therefore does not
cover them**, and I have not invented a way to make it look like it does. They need the
SHA-level treatment described in §6.

**Seven further refs the register names but that sit outside `codex/` and `research/`** must
be added or the pass is incomplete:

`aod-001/surfaces` (`15906d9d`), `audit/voice-research-001` (`7946690b`),
`candidate/living-globe-001` (`bbc8a5bb`), `m6-rep-01-stable-anchors` (`c3dabc91`),
`wp-03c-r3` (`81e09358`), `wp-03c-r5` (`18b5653d`),
`candidate/phone-layout-002-r2` (`b9f2cde1`).

The last one matters independently: register §3 item 5 says **preserve VISUAL-005 r2 until
its assertion-level successor mapping is accepted**, and this pass must not quietly retire it.

---

## 2. Measured classification of all 62 `codex/*` + `research/*` refs

- **3 are ancestors of `main`** — no bundle needed, their objects are in main's history:
  `codex/exec-parity-b-played` (`956ce157`), `codex/perf-003-registration` (`e440d681`),
  `codex/watch-purity-f04` (`e12dda04`).
- **59 are non-ancestor** and each has at least one commit not in main. **None is empty.**

Unique commits per ref over `main` (`4dc39a8`), which is what a bundle would have to carry:

| Unique commits | Refs |
|---|---|
| 1 | 17 refs (16 `codex/*`, 5 of the `research/world-persistence` line) |
| 2–3 | 12 refs |
| 4–9 | 16 refs |
| 12–18 | 5 refs |
| 28 | `codex/qa-001-browser-artifacts` |
| 68–72 | 5 refs (`m6-edge-01-r1/r2/r3/r31-retest`, `m6-independent-b27450c`) |
| 113 | `codex/layout-direction-codex` |

**Sum of per-ref unique commits: 728.** The true union is smaller — several families share
ancestry — but 728 is the upper bound and it is the number that decides the cost question in §4.

---

## 3. Grouping, as DIR-D258 asked

The requirement is that a group bundle must still restore **each** member standalone. That is
satisfiable: one bundle can carry many refs, and each remains independently checkable by
restoring and comparing its tree. **Grouping does not weaken restore-independence.** The
only thing it changes is size, and size is not what the previous pass was spending.

Proposed grouping — by the register's own load-bearing packages, not by alphabet:

| Group | Refs | Members |
|---|---|---|
| G1 Baseline / knockouts | 6 | `baseline-001-attribution`, `baseline-divergence`, `baseline-divergence-towns`, `baseline-wages-trace`, `ca2-remaining`, `collab-001-m1-evidence` |
| G2 M5 / M6 continuity | 6 | `m5-r2-verification`, `m6-edge-01-r1/r2/r3/r31-retest`, `m6-independent-b27450c` |
| G3 PERF / AOD / WP-03c | 16 | 13 `perf-003-*`, `aod-002-audit-01`, `wp03c-independent`, plus `aod-001/surfaces`, `wp-03c-r3`, `wp-03c-r5` |
| G4 Settle / watch purity / pages | 8 | `settle-recon`, `settle-stage-d`, `settle-stage-d-windows-out`, `settle-units-001`, `watch-purity-qual`, `windows-pages-b2cf4ea`, `integrate-d138-windows`, `qa-001-browser-artifacts` |
| G5 Exec parity / env / cal-pilot / audit | 10 | `exec-parity-a`, `exec-parity-b-design`, `exec-parity-design`, `env-001-runner`, `cal-pilot-ha3-04`, `cal-pilot-infra`, `codex-004-induction`, `codex-007-qualification`, `project-hyper-audit-001`, `research-audit-archives` |
| G6 Visual / layout | 6 | `layout-direction-codex`, `visual005-r2-verification`, `visual005-r3-verification`, `fd-ver-ca6-ca5`, `candidate/living-globe-001`, `candidate/phone-layout-002-r2` |
| G7 World persistence + research | 8 | `world-persistence-001` r1–r5, `archival-2026-12-02`, `branch-map-001`, `integration-compatibility-001`, `vis-lab-001-preparation` |
| G8 Misc research | 1 | `player-002-artistic-direction` |

**7 groups + 1 single = 62 non-ancestor refs plus the 3 ancestors left alone.**

---

## 4. The cost question, and why I am not proposing 62 bundles

The previous pass cost **~55 MB per bundle** because each was self-contained and carried the
repository's history behind it. Applying that naively here would be **~62 × 55 MB ≈ 3.4 GB**
for a repository whose entire object set is far smaller.

**Grouping reduces the number of copies of the shared history, not the size of the history.**
If a group bundle must restore standalone, it must still carry main's ancestry — so G1–G8 at
the previous method is **~8 × 55 MB ≈ 440 MB**, plus whatever their unique commits add. That
is a large reduction and worth having, but **it is not small**, and I want the Director and
Owner to see the number before I spend it.

**Measured facts that bear on it:**
- Main's history is **308 commits**; the whole repository is **884** commits.
- The 59 refs hold **728 unique commits** between them, upper bound.

**A third option the previous pass did not have**, because these refs are numerous and small:
**one bundle per group, cut against the previous pass's bundles as a base.** Git supports
bundles that require prerequisites. If G1–G8 are cut `--not` the 310b79e bundle's tip (which
already carries main's ancestry and is already archived and verified), each group bundle
carries only its own unique commits — kilobytes rather than megabytes. **The prerequisite is
itself preserved in the draft release**, so the restore chain is complete and re-checkable.

**I have not yet tested that the prerequisite form restores cleanly across two bundles.** I
tested exactly this on the previous pass and found a thin bundle against `main` fails
standalone; the difference here is that the prerequisite is an archived artefact rather than
a live branch. **This needs a dry run before I propose it as the method** — I am flagging it as
the likely answer, not asserting it.

---

## 5. What I need before executing

1. Approval of the **grouping in §3**, or changes to it.
2. A decision on **§4**: the straightforward ~440 MB, or a dry-run of the prerequisite-chained
   form first, which could bring it to a few MB. **My recommendation is the dry run** — the
   previous pass proved the method matters more than the effort, and a 440 MB archive for this
   much material is worth one experiment to avoid.
3. Confirmation that the **seven extra refs** in §1 are in scope. They are named by the
   register but fall outside the three categories DIR-D258 listed, and I would rather be told
   than assume.
4. A ruling on **`candidate/phone-layout-002-r2`**: register §3 item 5 preserves VISUAL-005 r2
   until its assertion-level successor mapping is accepted, and I have no evidence that
   acceptance has happened. **Bundling it is safe; retiring it is not, and I am not proposing
   retirement.**

---

## 6. Not covered by any branch-level bundle

**"Pinned prototype lines."** There is no `prototype/*` namespace. The register cites these
as SHAs — `13f407c`, `d08d5b1d`, `c3dabc9`, `15906d9d`, `18b5653d`, `bdee60ff`,
`9fc50d02`–`244ee787`, `606f5627` — and I verified each is reachable from a live branch
today. **A bundle of those branches preserves them incidentally; it does not index them.**

Doing this properly means a SHA-level evidence index: for each cited SHA, record the ref that
carries it, its tree, and the exact commit object, and verify the archive yields that SHA on
restore. **That is a separate deliverable and I am not folding it into this pass**, because
doing so would let a branch-level bundle stand in for something it does not do.

One SHA in the register is **absent from this clone entirely**: `ef8ff3e0`
(`candidate/layout-shell-002`, marked KEEP ACTIVE, DIR-D252's Freebuff assignment). It is not
a typo I can resolve on my own — either the register's SHA is short-form of something I have
not fetched, or the object is missing. **Flagging it for the Director; I am not going to guess
which commit was meant.**

---

## 7. Guarantees

- No deletions. Zero deletions authorized, and none proposed here.
- No branch touched, no tag pushed, no release published.
- Every bundle restore-tested in a fresh repository with tree-SHA comparison, as in the
  previous pass, before it is called done.
