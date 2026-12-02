# AOD-001 development register

Standing record for the AOD-001 autonomous development directive (2 December 2026). Statuses are limited to: NOT STARTED, IN PROGRESS, IMPLEMENTED, IMPLEMENTED — PARTIAL VERIFICATION, CANDIDATE READY FOR AUDIT, BLOCKED, EXPERIMENTAL, SUPERSEDED, REJECTED BY DEVELOPER. No entry may read ACCEPTED: independent acceptance has not occurred.

Register maintained on `m6-spike-2-5-scale`; evidence lives on the branch that produced it, as noted per row.

## Work packages

| ID | Description | Priority | Start | End | Branch | Depends on | Status | Files | Tests | Evidence | Known defects | Decisions | Rollback | Audit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WP-00 | Repository reconnaissance and baseline | 0 | `5011a3c` (main) | `2d9c387` (this register) | `m6-spike-2-5-scale` | — | IMPLEMENTED | none (documentation only) | Not run as a package | this document and `AOD-001-MORNING-HANDOFF.md` | Full suite `tests/run.js` exceeds the command limit in this environment; model suites must be run in bounded groups | Reconciled against `git branch -r` rather than older conversation references | n/a | Not audited |
| WP-01 | Surface presentation: terrain material blending, shoreline water, distance haze | 1 | `d08d5b1` | `eefd5fe` | `aod-001/surfaces` | WP-00; terrain continuity R3.1 | IMPLEMENTED — PARTIAL VERIFICATION | `spike2/live/main.js`, evidence `AI-COLLABORATION/renders/aod-001/wp01-surfaces/` | 16 `t_m6_*` suites pass; `node --check` clean; screenshots at 1400x850 and 400x850 for forest, grass, fungus, zero | `AI-COLLABORATION/renders/aod-001/wp01-surfaces/` | "Not visually verified: rock and snow bands (no high-relief location captured); water ripple under motion unobserved | Presentation only; colour derived at build time from slope, altitude, cover and shore band; fog and key light adjusted | Delete branch; the R3.1 base is untouched | Not audited |
| REP-R4 | M6-REP-01 Revision 4: membership, area, classifier, regional budget | 0 | `6053228` | `c3dabc9` | `m6-rep-01-stable-anchors` | WP-04; M6-REP-01 R3 | CANDIDATE READY FOR AUDIT | `spike2/stable-anchors.js`, `spike2/live/main.js`, `tests/t_m6_rep01_anchors_r4.js`, evidence `AI-COLLABORATION/renders/m6-rep01/r4/` | r4 40 checks + r1-r3 33/39/35 + edge 10/18/33 all pass; browser: 8,019 ids/matrices/records with 0 duplicates, region cap 400 enforced, out-and-back identical, eviction rebuild identical, antimeridian 10,740 | `AI-COLLABORATION/renders/m6-rep01/r4/` | Isolated band-change category counts, live cover reduction and lineage removal, and native performance unverified | Retention can prioritise but not bypass membership; one classifier for tests and renderer; region allocation wired into residency update; physical area latitude-aware, canonical ids projection-free | Delete branch; R1-R3 evidence untouched | Not audited |
| WP-02 | Flora architecture variety (trunk taper, branching, crown forms) | 2 | — | — | — | WP-01 to avoid editing the same renderer file simultaneously | NOT STARTED | — | — | — | — | — | — | — |
| WP-03 | Fauna body-plan prototype and showcase | 2 | — | — | — | WP-02 | NOT STARTED | — | — | — | — | — | — |
| WP-04 | Ground-level exploration and camera continuity | 3 | — | — | — | WP-01 | NOT STARTED | — | — | — | — | — | — |
| WP-05 | Context-sensitive observation HUD and onboarding | 5 | — | — | — | VISUAL-005 R3 retest | NOT STARTED | — | — | — | — | — | — |
| WP-06 | Performance budgets and quality tiers | 4 | — | — | — | WP-01, WP-02 | NOT STARTED | — | — | — | — | — | — |
| WP-07 | Civilization visual foundation | 6 | — | — | — | WP-04, WP-05 | NOT STARTED | — | — | — | — | — | — |

## Candidate branches referenced by this register

| Branch | Tip | State |
| --- | --- | --- |
| `main` (canonical) | `5011a3c` | Protected; no merges performed |
| `m6-spike-2-5-scale` | `2d9c387` | Documentation and Spike 2.5 work; diagnostic target `b27450c` unchanged |
| `m6-edge-01-continuity` | `d08d5b1` | Terrain R3.1, approved as an independent verification target, not accepted |
| `visual-005-living-atlas-interface` | `810af9c` | VISUAL-005 R3, awaiting independent browser retest |
| `m6-rep-01-stable-anchors` | `6053228` | Experimental stable-anchor prototype, R3; not a replacement for the landscape qualification target |
| `aod-001/surfaces` | local only | WP-01, in progress, unpushed |

## Session limit

This is the first checkpoint of a campaign, not its end. WP-01 is the only implementation package opened in this session; the remaining rows are reserved and marked NOT STARTED so the next session can resume without re-planning. See the continuation checkpoint in the morning handoff.

## Checkpoint (first overnight block)

WP-01 landed as `eefd5fe` on `aod-001/surfaces`; REP-R4 (M6-REP-01 R4) landed as `c3dabc9`, candidate for audit, branched from the verified terrain target `d08d5b1`. Verified: 16 `t_m6_*` suites pass, `node --check` clean, page renders at 1400x850 and 400x850, before/after screenshots for four fixtures in `AI-COLLABORATION/renders/aod-001/wp01-surfaces/`. Not verified: the rock and snow bands (no high-relief location captured), water ripple under motion, and any performance claim. Next eligible packages: a high-relief visual check of the snow/rock bands, then flora architecture (Campaign C), both independent of this branch.
