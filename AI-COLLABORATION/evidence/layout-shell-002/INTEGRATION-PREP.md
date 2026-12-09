# Layout-shell integration preparation (AD-D002 / AD-D003)

Prepared, not pushed to main. Date: 2026-12-09.

## 1. The three pins

| role | ref | SHA |
| --- | --- | --- |
| qualification pin (frozen candidate, unchanged) | `candidate/layout-shell-002` (remote) | `eb938dfd17b99edc6da414988674847b47b82927` |
| main before the merge | `main` (remote `dir`) | `dcadbc122452ccc79820f3e8d61e00b80759b4ea` |
| **integration SHA (merge commit)** | local `freebuff/ls2-integration` | `587391cc49144aa9df102c31b234e2f700a3eb3f` |

The integration SHA is separate from the qualification pin on purpose. The pin is what was audited; the merge commit is what a future fast-forward of main would land on.

## 2. What was done

```
git fetch dir
git worktree add -b freebuff/ls2-integration <tmp> dcadbc122452ccc79820f3e8d61e00b80759b4ea
git merge --no-ff eb938dfd17b99edc6da414988674847b47b82927
```

Merge message: "Merge the frozen layout-shell-002 candidate eb938df onto main dcadbc1." No conflict occurred and no file was resolved by hand.

## 3. Verification

| check | command | result |
| --- | --- | --- |
| exact parents, first = main, second = candidate | `git log -1 --format='%H%n%P'` | `587391cc…`; parents `dcadbc122… eb938dfd17…` |
| clean tree | `git status --porcelain` | empty |
| product-file identity against the pin (js, css, html) | `git diff --name-only eb938df HEAD -- '*.js' '*.css' '*.html'` | empty |
| CI infrastructure retained and untouched | `git diff --name-status dcadbc1 HEAD -- .github tests/ci` | empty |
| nothing deleted from main | `git diff --name-status dcadbc1 HEAD \| grep '^D'` | 0 |
| shape of the change | `git diff --name-status dcadbc1 HEAD` | 93 added, 32 modified, 0 deleted |
| pin unchanged | remote `candidate/layout-shell-002` | `eb938dfd17…` still |

The five authorized CI infrastructure files, with their blob SHAs at both `dcadbc1` and the merge:

| file | mode | blob |
| --- | --- | --- |
| `.github/workflows/tier-qualification.yml` | 100644 | `2610fe15d2ed216c9e6bde3a1ef67f4c2b807db7` |
| `tests/ci/package.json` | 100644 | `17977ac160e29c14631af8ac16d28647a27de33b` |
| `tests/ci/package-lock.json` | 100644 | `33609047c84450086b697fb705057ec515aae9e1` |
| `tests/ci/selftest.sh` | 100755 | `98b6ec9321c704000075a93559e3360471f871a9` |
| `tests/ci/tier.sh` | 100755 | `18aebbdc29b1a7787dc734e554e775665e171aae` |

Every blob is identical before and after the merge. The executable mode of both shell scripts is kept.

## 4. Qualified host: not available

| required | this machine |
| --- | --- |
| Linux x64 | MINGW64_NT-10.0-26300 on Windows, x86_64 |
| Node 24.23.0 | v22.13.0 (a portable copy; no `node` on PATH) |
| Acorn 8.19.0 | not installed |
| Playwright 1.65.2 | the same portable toolchain used for the earlier evidence, not the CI lock |

**The prescribed knockouts were not run.** No Windows run was substituted, and the CI workflow was not changed. The prepared integration stands as it is; the knockouts remain blocked until a qualified Linux x64 host with the locked toolchain runs them.

## 5. Registered research question

`DEP-CACHE-PURITY-001` is registered under LS-HARN-12 (see `S-10-D298-ADDITIONS.md` §7). It is a pre-existing product question, not a layout-shell blocker:

`depositsAtNow` reads mutable environmental inputs, and `depositsAt` is called by simulation resource processing (`sim.js:3087`, `sim.js:4759`, `society.js:942`, `society.js:2161`), not only by the inspector. The 25-year / deep-time `_depKey` does not by itself prove that the cache is observation-independent: a value computed at inspection time from today's inputs could in principle differ from a value the simulation would compute later from the same inputs at a different moment. No production change is proposed here.

## 6. What is not done

- Nothing is pushed. `main` is untouched at `dcadbc1`.
- No branch `freebuff/ls2-integration` exists on the remote.
- The knockouts are not run (section 4).
