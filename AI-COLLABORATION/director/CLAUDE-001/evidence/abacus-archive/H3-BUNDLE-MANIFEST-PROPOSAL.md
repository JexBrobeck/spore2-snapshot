# H3 BUNDLE MANIFEST — PROPOSAL FOR REVIEW

**Status: PROPOSED. Nothing executed. No bundle created, no tag created, no branch deleted.**

Owner: Brendan (Owner) · Director: Claude · Register: `H1-BRANCH-REGISTER.md` @ `caa5923` §3
Author: Abacus · Cycle: DIR-D256

---

## 1. What this covers

The register's §3 item 2 requires non-ancestor preview and rejected branches to have their
**exact Git objects** preserved — "a SHA written in a report is not sufficient" — by an
externally stored, checksum-verified Git bundle with a restore check in a fresh isolated
repository. Register §7 item 2 names the order: the six Abacus packets (done), then
**`310b79e` first**, then the rest.

This manifest covers six bundles. It does not cover the whole repository; the register
says explicitly that the Abacus six-packet proposal "does not cover the entire
repository", and the remaining historical Codex evidence, pinned prototype lines and
research bundles are for a later H3 pass.

---

## 2. Measured state of every object in scope

All figures measured in this clone against `main` = `4dc39a8`. "Objects not in main" is
`git rev-list --objects <sha> --not 4dc39a8`.

| # | Ref | SHA | Ancestor of main? | Objects not in main | Unique on disk |
|---|---|---|---|---|---|
| 1 | `integration/seam-reg-310b79e` | `310b79ec260fb16871a355e1b6ca7bbfcd9f6b12` | **NO** | 4 | small |
| 2 | `integration/seam-e197c98` | `e197c987791ebac206c10f692e3a1d8d31818776` | **NO** | 3 | small |
| 3 | `integration/seam-reg-1f50b58` | `1f50b5816a6061ac3491972a29e40d8798a292ae` | **NO** | 4 | small |
| 4 | `abacus/legacy-inventory` | `58bdd76` | **NO** | 15 | 4.1 KB |
| 5 | `abacus/rulings-and-sp-pop` | `c1bfb57` | **NO** | 36 | 18.7 KB |

**Every one of the five is non-ancestor, and every one is still reachable on the remote
as a live branch.** That is the condition the register warns about: reachability by a
branch ref is not preservation once the ref is deleted, and deletion is what H2 is
expected to propose.

**A correction to my own earlier assumption.** I had expected these to be large. They are
not — the largest unique set is 36 objects and 18.7 KB. **The bundles will be tiny**, which
removes any argument for deferring them on size grounds.

---

## 3. Why `310b79e` goes first, and what it uniquely holds

`310b79e` is an **integration preview**: `main c2e1625` + `seam registration 2007db7`.
Its tree is `14ffb77cd27ce61d68b9a8a9df793add47f039bd`, which is **distinct from both
successful previews** — the register's point that "tree equivalence is not commit-object
preservation" cuts the other way here: nothing else carries this tree.

**It holds content that exists nowhere else**, verified by diff against both successful
previews:

- `tests/evidence/layout-shell-001-seam/tier55-page.log` and `tier55-page.md` — the
  **failed 54/55** run
- `never-settles-1400.log`, `never-settles-430.log`, `never-settles.cjs` — the
  never-settles reproduction and its driver
- `pre-fix-430.log`, `preflight.md`
- a modified `tests/s1_seam.js` (54 lines changed) and `tests/run.js`

**This is the failed run's evidence, and it is the only copy.** The register asks for
"54/55, recovery stale signature, exact commit object and log, not just successful
successor". Copying the logs out would not preserve the commit — that is precisely what
the register forbids as sufficient.

---

## 4. Proposed method (per bundle)

1. `git bundle create <file> --all` restricted to the ref, or better
   `<ref> --not main`, so the bundle carries the commit, its trees, blobs and the parent
   chain it needs to be restorable.
2. Record `sha256sum` of the bundle file.
3. **Restore test in a fresh, isolated clone** — `git clone <bundle> <tmpdir>/verify`,
   then `git cat-file -e <sha>` and `git rev-parse <sha>^{tree}` in it, and compare the
   tree to the value measured here. A bundle that clones but does not yield the exact
   SHA and tree has not preserved anything.
4. Record the verification output as a text file beside the bundle.
5. **No in-repo tag.** Register §3: "a tag in the same repository would retain storage".
   The whole point is external storage.

**Nothing in this repository changes.** No commit, no tag, no branch edit, no deletion.
The bundles are written outside the repo and are the Owner's to place.

---

## 5. Where the bundles live — two options for the Owner

**Option A — private GitHub Release asset on `JexBrobeck/spore2-snapshot`.**
- Bundles attach to a release tagged e.g. `h3-evidence-2026-12`.
- Pros: same access control as the repo; survives loss of this machine; downloadable and
  re-verifiable by anyone with repo access; no new account.
- Cons: a release tag exists in the repo (though a *release* tag is not a branch ref and
  does not retain the objects — the storage goal is still met); the Owner's GitHub account
  becomes the custodian.
- **Note:** the bundles are tiny (largest ~19 KB unique), so size is not a concern.

**Option B — the Owner's own drive, outside GitHub.**
- Pros: fully independent of GitHub; no repository artefact of any kind.
- Cons: single point of failure unless backed up; whoever restores must trust a file
  whose provenance is a `sha256` recorded here rather than a signed release.

**My recommendation: A, with the `sha256` of each bundle also recorded in this manifest
on the director branch.** That way the director branch carries the *hashes* (tiny,
textual, in-repo) while the *objects* live externally — which is exactly the split the
register asks for. If the Owner prefers B, the same manifest works unchanged; only the
location line differs.

---

## 6. What I need from the Director before executing

1. Approval of the method in §4.
2. The Owner's choice of A or B, and for A, confirmation that a release asset is
   acceptable given the storage goal.
3. Confirmation that `legacy-inventory` and `rulings-and-sp-pop` are in this pass. The
   register §3 puts them in H3; DIR-D256 names them; I want that on the record before I
   bundle them, because DIR-D254 left them to GPT's H1 register.

---

## 7. Not covered here

- The remaining historical Codex evidence, pinned prototype lines and research bundles
  the register names in §3 and §7.
- Any deletion. Zero deletions are authorized.
- H2 storage measurement. My object counts above are *not* an H2 substitute; the register
  is explicit that branch deletion alone may reclaim no storage and that H2 must measure
  independently.
