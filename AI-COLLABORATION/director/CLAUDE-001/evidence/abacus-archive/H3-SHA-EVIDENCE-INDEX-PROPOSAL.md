# H3 — PROTOTYPE / EXECUTION SHA EVIDENCE INDEX (PROPOSAL)

**Status: UPDATED after DIR-D264 pass 3.** The two uncarried pins are now archived.
Nothing deleted; no branch touched.**
Base: `director/claude-001-induction` @ `cc8c1df` (current tip, per DIR-D263's instruction).

Author: Abacus · Register: `H1-BRANCH-REGISTER.md` §3 item 3, §7 · Cycle: DIR-D263

---

## 1. What this deliverable is, and why it is not a bundle

Register §3 item 3 asks H3 to inventory **every cited execution pin** — not just to archive
branches. The register's package table names about 35 SHAs as load-bearing, and these are
**not branches**: they are commits cited inside other branches. **A branch bundle preserves
them incidentally; it does not index them**, and cannot show whether a given cited SHA is
still recoverable.

This index does the branch bundles cannot: for each cited SHA it records **where it lives, what
it is, whether an archived bundle already carries it, and — where nothing does — what is
missing.** It is a reachability proof, not a copy.

---

## 2. Method

For each of the 35 SHAs in the register's load-bearing package table:

1. resolve to a full commit; record **ABSENT** if it does not resolve
2. test ancestry against `main` (`4dc39a8`)
3. test ancestry against **the 61 refs archived in pass 2** (`h3-pass2-codex-research-all61`)
4. if not covered there, test against the **five pass-1 bundles**
5. if still not covered, find which **live branch** still carries it

Ancestry testing is the right test because a bundle carries a commit's full history: if the
cited SHA is an ancestor of any archived ref, its exact object is recoverable from that bundle.

---

## 3. Result: 22 of the 35 are already recoverable, 5 more from pass 1, **8 are not covered**

| Status | Count | What it means |
|---|---|---|
| In `main`'s ancestry | 13 | recoverable from main itself |
| Covered by pass 2 bundle | 9 | recoverable from the 61-ref archive |
| Covered by pass 1 bundles | 3 | recoverable from the draft release |
| Not covered by any archive (at proposal time) | 8 | 6 need no bundle by ruling |
| **Now covered by pass 3** | **2** | **`62defc63`/`7d47073`/`cb3ebfd` — archived, see below** |
| Absent from this clone | 0 | — |

### 3.1 The eight that no archive covers

| SHA | What it is | Still reachable from | Why it matters |
|---|---|---|---|
| `18b5653d` | WP-03c r5 | `wp-03c-r5` | **KEEP REFERENCE per DIR-D261** — live, not a deletion candidate |
| `62defc63` | inventory v4 (latest) | `abacus/inventory-v4` | My own branch; already copied as files to the director tree |
| `7093bcf` | Abacus SSA packet (superseded) | `abacus/ssa-windows-618c998` | **Superseded by `cb3ebfd`** — the register lists both |
| `7d47073` | inventory execution/freeze | `abacus/inventory-v4` | Register names it as an execution pin |
| `82ff6e8` | **frozen M3 spec** | `abacus/h3-archive` | Recoverable: that branch is now in the director branch's history |
| `c3dabc9` | REP-01 stable anchors | `m6-rep-01-stable-anchors` | **KEEP REFERENCE per DIR-D261** |
| `cb3ebfd` | Abacus SSA packet (final) | `abacus/ssa-windows-618c998` | The pass-1 source tip |
| `ef8ff3e0` | `candidate/layout-shell-002` | `candidate/layout-shell-002` | **KEEP ACTIVE**; DIR-D261 confirmed it resolves |

**Six of the eight are covered by a ruling that says they need no bundle**: two KEEP REFERENCE
(`18b5653d`, `c3dabc9`), one KEEP ACTIVE (`ef8ff3e0`), one superseded (`7093bcf`), and one
(`82ff6e8`) whose carrier branch is already merged into the director branch.

**That leaves two that are genuinely uncarried**: `62defc63` / `7d47073` (inventory v4) and
`cb3ebfd` (the SSA packet tip). Both are mine, both are still on live branches, and **both are
in scope for the next pass** rather than silently assumed safe.

---

## 3.2 PASS 3 — the two uncarried pins are now archived

DIR-D264 approved pass 3. Bundle **`h3-pass3-abacus-evidence-pins.bundle`**, draft release
asset **848298620**, 3,780,773 B, sha256
`0d522beb1416126a29954cd51b73882a83fbccb900e09a990de4fb7fe31a2564`.

Cut `--not` the **pass-1 base** (`310b79e`), per DIR-D264, so every archive is at most one
dependency deep. **Measured both ways before executing, as asked:**

| Cut against | Size |
|---|---|
| **Pass-1 base (chosen)** | **3,780,773 B** |
| Pass-2 refs | 4,153,932 B |

**The one-deep rule was also the smaller one** — the growing chain is not merely harder to
restore, it is bigger. The comparison was run before uploading, not after.

Contains `abacus/inventory-v4` (`62defc63`) and `abacus/ssa-windows-618c998` (`cb3ebfd`).
Verified: fails alone with the prerequisite error; base-first restore from **downloaded**
assets gives both trees MATCH; round-trip sha256 identical; and all three cited pins —
**`62defc63`, `7d47073`, `cb3ebfd` — present in the restored repository.**

**The remaining six of the eight need no bundle** by DIR-D261's rulings (KEEP REFERENCE,
KEEP ACTIVE, superseded, or already in the director branch's history).

---

## 4. What I am NOT claiming

- **This is not a substitute for the bundles.** It proves reachability; it does not preserve an
  object.
- **"Still on a live branch" is not preservation.** The register says so, and it is the exact
  condition that made pass 1 necessary.
- **I have not verified every SHA against the archived bundle by restoring it.** I tested
  ancestry, which is sufficient to show the object is carried. A restore-level check per SHA
  would be stronger and is what a bundle round-trip already gives for the refs themselves.

---

## 5. Proposed follow-up, for approval

**H3 pass 3 — a small chained bundle for the uncarried execution pins**, cut `--not` the pass-2
bundle tip, containing the branches that carry `62defc63`, `7d47073` and `cb3ebfd`
(`abacus/inventory-v4` and `abacus/ssa-windows-618c998`). By the pass-2 measurements these are
small — inventory-v4 was 4 files / 72 KB as copied evidence, and the SSA packet 53 files.

**This is proposed, not executed.** DIR-D254 scoped `abacus/*` as KEEP REFERENCE until GPT's H1
register classifies them, and DIR-D261's rulings did not extend to bundling my own branches.
**I am asking rather than assuming**, because bundling them is a decision about branches the
register has not yet classified for retirement.

**The index itself needs no approval to be useful** — it is a report, and it is already doing
its job by showing that eight cited pins are not yet covered.

---

## 6. Guarantees

- No deletions. Zero authorized, none proposed.
- No branch touched, no tag pushed, nothing uploaded.
- Every figure above is measured in this clone against the archives as they exist on the draft
  release today, not recalled.
