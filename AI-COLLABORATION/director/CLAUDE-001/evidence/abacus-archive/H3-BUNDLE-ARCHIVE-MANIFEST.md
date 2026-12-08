# H3 BUNDLE ARCHIVE — MANIFEST

**Status: EXECUTED and verified.** DIR-D257 approved the method (Option A, draft release) and
the scope. Five bundles created, restore-tested, uploaded to a **draft** release, downloaded
back and restore-tested a second time.

Release: **draft**, id `473059322`, tag name `h3-archive-2026-12-07`.
`https://github.com/JexBrobeck/spore2-snapshot/releases/tag/untagged-dcb37f6dd0249fad2dc6`

A draft release is not public and no tag is pushed to the repository — confirmed:
`git ls-remote --tags origin` returns nothing. This was a hard requirement: the repo is public.

Live branches remain untouched. **No deletions were made or authorized.**

## Bundles

| # | ref | SHA | tree | size | sha256 | asset id |
|---|---|---|---|---|---|---|
| 1 | `integration/seam-reg-310b79e` | `310b79ec260f` | `14ffb77cd27c` | 57,447,936 B | `774b63463439640d2b0352f5cbf78c9235e91f277a19765d2dde812d14f6c55b` | 847974864 |
| 2 | `integration/seam-e197c98` | `e197c987791e` | `13b56c5de361` | 57,610,105 B | `d18bb73d4ac77918e3233fac04e08d3969f05ed619df4aa8660ed3fed7718dee` | 847975392 |
| 3 | `integration/seam-reg-1f50b58` | `1f50b5816a60` | `8223dc365b9d` | 57,638,544 B | `d43bc9d1c4e8572d525fbe943fca199594f58710ef36b04278e9ba300dd9ecc2` | 847975859 |
| 4 | `abacus/legacy-inventory` | `58bdd76` | `61d713fa4929` | 56,718,696 B | `332a29a3e0e3b0b435bba5561834c873ba9706f18a7d9c46975c69e0582d8d07` | 847976282 |
| 5 | `abacus/rulings-and-sp-pop` | `c1bfb57` | `d973900d2245` | 56,739,705 B | `5362c1c495d1ed47b9250ae47662ca3a6670a2c6eb73d31b411d26fb1c5fc876` | 847976604 |

**Total: 286,754,986 bytes (273.5 MiB) across five bundles.**

## Why each bundle is ~55 MB

Each bundle is **self-contained**: it carries the full commit plus the parent chain it needs
to restore standalone, which means most of the repository's history. This was measured, not
assumed:

- A thin bundle against `main` (`--not 4dc39a8`) for `310b79e` is **1,091 bytes** — but it
  **fails to restore standalone**, with `Repository lacks these prerequisite commits:`
  naming `2007db7` and `c2e1625`. A thin bundle is a delta, not an archive.
- DIR-D257 item 1 requires exactly this: "each containing the full commit and the ancestors
  it needs to restore standalone." The size follows from that requirement, and is the price
  of the bundles actually working when the branch is gone.

## Verification performed

For each of the five bundles:

1. `git bundle verify` → "The bundle records a complete history" / "is okay".
2. Restored into a **fresh, independent `git init` repository** via `git fetch <bundle>`,
   then `git checkout`. **Tree SHA compared to the original: MATCH for all five.**
3. Uploaded to the draft release, then **downloaded back from GitHub** and sha256 compared
   to the local bundle: **identical for all five**. Restore-tested a second time from the
   downloaded bytes: **tree MATCH for all five**.

Step 3 is the one that matters most: it proves the bytes that GitHub will hand back are the
bytes that were verified, not merely that an upload reported success.

## Restore command

```sh
gh release download h3-archive-2026-12-07 --repo JexBrobeck/spore2-snapshot \
  --pattern '310b79e.bundle' --dir ./h3
sha256sum ./h3/310b79e.bundle   # compare to the table above
git init restored && cd restored
git fetch ../h3/310b79e.bundle 'refs/h3/bundle/310b79e:refs/heads/restored'
git checkout restored
git rev-parse restored^{tree}   # must equal 14ffb77cd27ce61d68b9a8a9df793add47f039bd
```

Note: `git clone <bundle>` **does not** work for these bundles — it reports "You appear to have
cloned an empty repository" because the bundle carries a single ref under `refs/h3/`. Use
`git init` + `git fetch`, as above. I hit this myself on the first restore attempt and am
recording it so the restore is reproducible by someone else.

## Local temporary refs

The bundle command needed a ref name, so five temporary refs were created in the working
clone under `refs/h3/bundle/`. They are **local only and were never pushed**. They do not
retain storage in the repository, which was the objection to in-repo tags.

## Not covered in this pass

The register §3 and §7 name further material for H3 — historical Codex evidence, pinned
prototype lines, research bundles. Not in DIR-D257's scope and not touched here.
