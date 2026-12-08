# H3 PASS 2 — DRY RUN RESULTS, AND REVISED EXECUTION PROPOSAL

**Status: DRY RUN PASSED. Execution proposal revised and awaiting DIR-D261 review.**
**Nothing uploaded, nothing deleted, no branch touched.**

Cycle: DIR-D261 · Author: Abacus

---

## 1. The dry run passed, on both required conditions

DIR-D261 approved the chained-bundle method with two pass conditions. **Both are met, and I
went past the minimum — the test was run on all eight groups, not one.**

### Condition A — the chain restores, base first, and every ref's tree matches

A fresh `git init` repo, using **only files downloaded from the draft release**:

1. fetch `310b79e.bundle` → `310b79ec260fb16871a355e1b6ca7bbfcd9f6b12`
2. fetch each group bundle
3. compare every ref's tree to its original

**Result: MATCH = 61, MISMATCH = 0** across all eight groups.

The base bundle was downloaded from GitHub and its sha256 re-checked before use:
`774b6346…c55b`, identical to the value recorded in the pass-1 manifest. So the prerequisite
is genuinely the archived artefact, not a local copy standing in for it.

### Condition B — a group bundle alone must fail with a prerequisite error

**All eight fail, and all eight fail with the required error:**

```
G1..G8  FAILS-AS-REQUIRED  ("Repository lacks these prerequisite commits:")
```

**The dependency is explicit and the manifest states it in §4.**

---

## 2. Measured sizes — and the finding that matters more than the total

| Group | Refs | Chained size |
|---|---|---|
| G1 baseline / knockouts | 6 | 2,819,705 B |
| G2 M5 / M6 continuity | 6 | **126,821,837 B** |
| G3 PERF / AOD / WP-03c | 16 | **87,675,856 B** |
| G4 settle / watch / pages | 8 | 64,994,706 B |
| G5 exec parity / env / cal-pilot | 10 | 27,959,854 B |
| G6 visual / layout | 5 | **84,666,408 B** |
| G7 world persistence + research | 9 | 520,644 B |
| G8 misc research | 1 | 62,713 B |
| | **61** | **395,521,723 B (377 MiB)** |

**The chained method saved only ~66 MB — 395 MB against ~461 MB for grouped self-contained
bundles.** That is not the reduction the method was chosen for, and the reason is worth
stating plainly:

**The size is not the shared history. It is the evidence these branches carry.** G2's refs
hold **332–1,192 unique objects each**, including individual blobs of **18.9 MB, 18.3 MB and
13.4 MB**. Six refs, 126 MB. The chaining removed main's ancestry — which was never the bulk
of it — and left the actual payload.

**So the cost is dominated by large evidence blobs, not by bundle strategy.** I have not yet
named those blobs (that walk timed out at 600 s and I am not going to guess at their paths),
but their existence is measured and it changes what an "8 group bundle" pass actually costs.

**This is the one number DIR-D261 should see before approving execution: 377 MiB, not a few
megabytes.** The earlier estimate of "a few MB" was mine, made before measuring, and it was
wrong. I am correcting it rather than letting the approval stand on it.

---

## 3. Why I still recommend proceeding, and one alternative worth one more minute

**Proceed.** 377 MiB is acceptable for release assets and DIR-D261 already ruled that
release assets do not count toward repository size. The method works, it is proven, and the
alternative (grouped self-contained) is strictly larger at ~461 MB for the same coverage.

**The alternative I have not tested:** cut **one** chained bundle for all 61 refs instead of
eight. Git will de-duplicate blobs that appear in more than one group — and with G2's six
refs each holding ~1,100 objects from what looks like the same retest lineage, that
duplication is very likely large. **This could plausibly cut the total substantially.** It
does not weaken restore-independence: one bundle carrying 61 refs still restores each ref
standalone and each tree is still compared.

**I recommend one more dry run of that single-bundle form before executing**, because the
same measurement that corrected my size estimate is the one that suggests it.

---

## 4. The dependency, stated explicitly as required

**Every pass-2 group bundle requires `310b79e.bundle` to be restored first.**

- Base bundle: draft release asset **847974864**, `310b79e.bundle`,
  sha256 `774b63463439640d2b0352f5cbf78c9235e91f277a19765d2dde812d14f6c55b`
- Without it, every group bundle fails with `Repository lacks these prerequisite commits`.
- The base is already archived and verified under DIR-D257; it is not re-created by this pass.
- **A restore of pass 2 that does not start with the base bundle is not a restore.** Any future
  reader of the archive must be told this in the manifest, in the release notes, and in the
  restore command.

---

## 5. Scope, per DIR-D261 rulings

| Ruling | Effect on this pass |
|---|---|
| `ef8ff3e0` = `candidate/layout-shell-002`, now `0b236f4` | **Fetched and verified.** `ef8ff3e0` is an ancestor of `0b236f4` and resolves cleanly. KEEP ACTIVE, **no bundle** — corrected in this manifest. |
| 5 refs KEEP REFERENCE, live, not deletion candidates | **Excluded**, no bundle: `aod-001/surfaces`, `audit/voice-research-001`, `candidate/living-globe-001`, `m6-rep-01-stable-anchors`, `wp-03c-r5` |
| `wp-03c-r3` DELETE-conditional | **INCLUDED**, in G3 |
| `candidate/phone-layout-002-r2` | **INCLUDED in G6**; bundling only, retirement not proposed; VISUAL-005 r2 mapping not accepted |
| Prototype SHA-level index | Separate, later deliverable; not in this pass |
| Union object count | Measured: **4,926 unique objects** across all 59 refs. Recorded; the dry run settled the size question as DIR-D261 said it would. |

**3 ancestor refs excluded** (objects already in main): `codex/exec-parity-b-played`,
`codex/perf-003-registration`, `codex/watch-purity-f04`.

---

## 6. What I need

1. A decision between **eight chained bundles (377 MiB, proven)** and **one more dry run of a
   single chained bundle for all 61 refs**, which the blob-duplication evidence suggests could
   be much smaller.
2. If eight: approval to execute, and the same draft-release treatment as pass 1 (assets only,
   no published release, no pushed tag).
