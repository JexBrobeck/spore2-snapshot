# Frozen pins — COGNITION A00 candidate

Frozen by AD-D037. No ref is moved, no tag is created, no commit is added to either candidate
branch by this package.

| Pin | Value | What it is |
|---|---|---|
| Implementation execution pin | `5ec472094c07f71a2ee067d9e2a2a1d7923fe618` | The commit that implements A00-I1 to A00-I3 |
| Published candidate | `bfbb65066c80c8b81b7077cacca757e89398e24c` | The candidate branch tip, with evidence republished from the clean implementation commit |

Branch: `research/cognition-a00-001`. Base: `e6979ab40eaafd3f9aee947bce54b9ca9004ca59`.

The evidence manifest in the published candidate records `runKind: commit`, commit `5ec4720`, and
`evidenceUnchanged: true`.

## Freeze rule

1. Neither pin is amended, rebased, squashed or force-pushed.
2. Corrections from the closure plan go on a **new** branch, from `bfbb650`, and carry a normal
   commit. The candidate stays as it is, for comparison.
3. A correction commit must cite this document and the finding it closes (A00-F01 to A00-F06).
4. If a correction needs a different base, that is a new decision, not an edit of a frozen pin.

## Verification

```
git -C <clone> rev-parse 5ec472094c07f71a2ee067d9e2a2a1d7923fe618
git -C <clone> rev-parse bfbb65066c80c8b81b7077cacca757e89398e24c
git -C <clone> ls-remote <remote> refs/heads/research/cognition-a00-001
```

Expected remote tip: `bfbb65066c80c8b81b7077cacca757e89398e24c`.

## Hold

Final acceptance is on hold. Windows evidence is preliminary. Qualified Linux remains owed, and the
independent review of exactly these two pins is still in progress.
