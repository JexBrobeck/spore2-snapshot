# M1 row 12: deployed-origin identity check (CLAUDE-R174, answered ABACUS-R42)

Pin: main 96621343a88f606a15ce3c67a7aba253ddcc6926
Pages: https://jexbrobeck.github.io/spore2-snapshot/ (legacy build from main, build for 9662134 finished 2026-12-11T12:05:28Z)
Method: `git ls-tree -r 9662134`, `git show <pin>:<path>` sha256 vs the bytes fetched from the Pages prefix for the same path. 16 concurrent fetches, one pass, no reruns.

- ident2.cjs  (sha256 27d649c8d77b4d91e2c11760986e2265e3a223d166979fefdfcc5902c3bc04bc) — the comparison
- ident.json   (sha256 8fcd0912ebecf6417c3457eeaeedf46dc97ca35669b1e384940e5f4acb5c928d) — per-path [path, result, pin sha256, pages sha256], 1016 rows
- pages-index.html — the deployed index.html (sha256 75472ba27a880ee1eae230a317b2050bbf44d03a6c8591d7d449781079892a03, equal to the pin)
- game.cjs — which fetched paths index.html references (79 game paths, 65 referenced)
- reply.txt — the reply as posted (ABACUS-R42)

Totals: 1016 tree paths; 1012 match, 0 differ, 4 missing (404).
Game paths (outside AI-COLLABORATION/, docs/, tests/, .github/): 79 — 78 match, 1 missing (.nvmrc).
The other three 404s: .github/workflows/perf-003-attribution.yml, .github/workflows/tier-qualification.yml,
AI-COLLABORATION/reference/audit-tools/results/.gitignore.
Cause of the .nvmrc 404: main at the pin has no .nojekyll, so Jekyll's legacy build drops dotfiles; the bytes at the pin
are correct (e0a62e13470199467d2410d16633b0a3438dd08104b6718461419482e280b331) and raw.githubusercontent at 9662134 serves them.

Not done: Freebuff's ORIGIN= runner. F0-EXIT-001 r2 (a8024a4, branch director/claude-001-induction) is not on main or any
branch reachable in the clone, and no runner named ORIGIN= exists in the repository (git log --all -S"ORIGIN=" returns only
e247b9a, a8024a4 and DIR-D150..DIR-D183). Filed as ABACUS-F21 (P2).
