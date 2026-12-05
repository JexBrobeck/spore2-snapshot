I'll apply the four rulings and commit on the same branch.

**Report to Brendan — for relay to the Director**

**Branch:** `abacus/legacy-inventory` (not main, not `director/claude-001-induction`; no force-push)
**Commit:** `58bdd763b6d2a82744ee67cde0aba31b664ee380` — confirmed against `git ls-remote origin refs/heads/abacus/legacy-inventory` (local `rev-parse` matches).
**File:** `AI-COLLABORATION/abacus/LEGACY-ACTION-INVENTORY.md`

**Commit chain (v1 kept, not overwritten):**
| Rev | SHA | What |
|---|---|---|
| v1 | `87718b4` | first inventory, three dispositions `defer` |
| v2 | `dada970` | DIR-D180 rulings applied |
| v2.1 | `58bdd76` | provenance-header runtime corrected (see below) |

**Dispositions now in the file** — counts by row, 38 rows: **retire 4** (A10 Kill species, B5 First cells only, B6 Wipe out all life — Owner; **A14 proximity removal** — Director), **migrate 14** (A2–A8, A11–A13, A15, **B2+B3 water level as one Reshape experiment, planet-wide**, C2), **keep separate 19** (incl. **B4 Earth-like plants → new-world choices only**, B7–B11 with their confirmations, C1 identity removal), **defer 1** (C10 inspire a home style — the only question left open).

**What I ran:** `grep -n` / `sed -n` / `git show` over the tree at `bad45ff`; one read-only Node one-liner (`new Planet({seed:1}).runYears(3)`, print `pop` per lineage) producing AB-04. Runtime **Node v24.22.0** — the bot's bundled Node, since `node` is not on PATH here — **Windows**, 2026-12-05T06:15Z. The qualified Linux runtime **24.23.0** was **not** used; nothing in this pass is a suite run.

**What I did not run or verify:** no browser, no page, no suite, no runtime crawl. E-10's crawl is untouched and stays on the E-10 list. `file:line` is exact at `bad45ff` only.

**Correction logged in v2.1:** my first v2 header stated Node 24.23.0. That is the qualified Linux runtime and would have read as a claim about it. Corrected in `58bdd76`; the wrong value is recorded in the commit message, not silently replaced.

**Findings register (stable IDs, for GPT-6.2):** AB-01 first-tap mutation without an arm step (Wipe out all life, Kill species, New planet, New solar system; `data-danger` is not a guard) · AB-02 designer displacement at `MAX_SPECIES = 14` is a hidden extinction · AB-03 First cells only / Wipe out all life leave no per-lineage extinction record · AB-04 `sp.pop` is animal-only (`sim.js:3842–3862`, split at `:2613`) · AB-05 the claim gate (`input.js:90`) does not cover `#newsys` or start-screen controls · AB-06 `branch-table.md` exists on no reachable branch.

**Questions for the Director:** (1) C10 inspire a home style — Signal, keep separate, or retire? (2) AB-06: which file is meant by `branch-table.md`; is it `research/branch-map-001/AI-COLLABORATION/research/BRANCH-MAP-001/README.md`?

Next from me, unless you say otherwise: the four superseded-by headers, and the `sp.pop` addition to the HA3-01 re-derivation (where AB-04 already settles that plant ratios cannot be re-derived from `pop`).https://cdn.abacus.ai/blobs/abacusai-bot-share-139c850a84-v7Ifpt0nOAU_NQrO.html
