# AD-D004 — independent acceptance-evidence index (draft)

**Status:** local draft, uncommitted. The canonical decision register was **not** edited and nothing was pushed.
**Purpose:** Director handover index for DIR-D294–D303, AUD-D294–D303, ACTING-DIRECTOR-001 and AD-D001–D004.

## Method and limit

Each row was looked for in the repository at `origin/main` (`dcadbc12`) and
`origin/director/claude-001-induction` (`8b01202`), by ID string under `AI-COLLABORATION/`. Where the record is
not present, the row says **record unavailable** — it is **not** reconstructed from inference, from the relay
text, or from memory. Supplying the missing relay records is the Director's step, per AD-D004/AD-D006.

## A. Decision records (DIR-D294–D303)

| ID | subject (from source only) | source material | status |
| --- | --- | --- | --- |
| DIR-D294 | — | none in repo | **record unavailable** |
| DIR-D295 | — | none in repo | **record unavailable** |
| DIR-D296 | — | none in repo | **record unavailable** |
| DIR-D297 | — | none in repo | **record unavailable** |
| DIR-D298 | S-10 dispositions (title only, from a file name) | `AI-COLLABORATION/evidence/layout-shell-002/S-10-DISPOSITIONS-D294.md` on `b70d3bc` | **partial — title only; decision text not in a DIR register** |
| DIR-D299 | — | none in repo | **record unavailable** |
| DIR-D300 | AUD-D299 corrections to TIER-CI-001 | commit message `6355ccf` on `main` | **partial — commit subject only** |
| DIR-D301 | TIER-CI-001 merge authorisation | merge commit `dcadbc12` subject | **partial — commit subject only** |
| DIR-D302 | — | none in repo | **record unavailable** |
| DIR-D303 | S-10 supplement (title only, from a file name) | `AI-COLLABORATION/evidence/layout-shell-002/S-10-D303-SUPPLEMENT.md` on `b70d3bc` | **partial — title only** |

## B. Audit records (AUD-D294–D303)

| ID | source material | status |
| --- | --- | --- |
| AUD-D294…AUD-D303 | none in repo. `AI-COLLABORATION/AUDIT-LEDGER.md` on `main` stops at **AUD-016** (last updated 2026-11-29) and uses the un-prefixed `AUD-nnn` form | **record unavailable** (all ten) |
| AUD-D299 | commit message `6355ccf` ("AUD-D299 corrections") | **partial — reference only** |
| AUD-D300-CI | commit message `dcadbc12` ("AUD-D300-CI, DIR-D301") | **partial — reference only** |

## C. ACTING-DIRECTOR-001

| ID | source material | status |
| --- | --- | --- |
| ACTING-DIRECTOR-001 | none in repo | **record unavailable** |

## D. AD-D001–AD-D004 (acting-director directives, this thread)

These are carried in the relay, not in the repository. Where I have acted on one, the evidence it produced is
named so the Director can join the two.

| ID | subject (as relayed) | evidence produced | in repo? |
| --- | --- | --- | --- |
| AD-D001 | COGNITION-001 R1 independent verification obligations (items 1–8) | prepared checklist; baseline characterisation of the production evaluator | no — chat/relay only |
| AD-D002 | Review the R1 branch when the exact pin arrives | `spore2-review/COGNITION-001-R1-INDEPENDENT-REVIEW.md` | local draft, not pushed |
| AD-D003 | (referenced by Freebuff commit `e3e3c0e` as "AD-D003 clarifications": three-evaluator comparison + runtime note) | `research/cognition-001/lib/compare.js`, `results/compare.log`, REPORT §3.2 | **yes** — on `research/cognition-001-r1` |
| AD-D004 | Evidence stewardship: three corrections, bit-exact binding, this index | this file | local draft, not pushed |

## E. Records accepted as stated (no independent source)

| item | disposition |
| --- | --- |
| **D301-F2** | Accepted as a **pre-existing cache-fill mechanism**, **not** a layout-shell regression. |
| **DEP-CACHE-PURITY-001** | Carried as a **separate open architectural question** about future continuation under mutable environmental inputs. Not merged into the layout-shell disposition. |

## F. Cross-references verified this session

| claim | verification |
| --- | --- |
| Integration `587391c` has parents `dcadbc1` + `eb938df` | confirmed |
| `587391c` differs from `eb938df` by exactly the five CI files | confirmed; product tree hash `fc03e060…` identical |
| The five CI files are retained unaltered from `dcadbc1` | confirmed, blob-for-blob |
| `b70d3bc` adds six evidence files only | confirmed; product tree hash unchanged |
| Research branch adds 18 files, zero production changes | confirmed |
