# next/build-2 integration step 1 (Director, bug-fix round)

- Fast-forward to `fix/nb2-dock-aria` at `8469c6d` (duet-R40 AGREE).
- Merge `astra/design-001-impl` at `8be22cd`: DESIGN-001 decision 2 (the landscape rail with the anchor fix), decision 5 (honest copy) and the empty-heading fix. Duet agreed to these in duet-R42, R30 and R32. Abacus verified the rotation in ABACUS-R68.
- `tests/ls_journal.js` R04: the oracle accepted only the old wording "cause not recorded". Decision 5 words the wrong-world case as "This subject belongs to another world. Its record is unavailable here." The check now accepts either wording and still rejects any resolution against the new world.

Runs on the qualified Linux host, once each. The four design tests and v_ux01_f3_viewfill ran at 430×932; the rest at the runner default.

| Test | Result |
|---|---|
| `v_design_001_rail` | 10 of 10 |
| `v_design_001_anchor` | 6 of 6 |
| `v_design_001_copy` | 10 of 10 |
| `v_design_001_heading` | 4 of 4 |
| `v_design_001_inspect` | 27 of 27 |
| `v_b47` | 11 of 11 |
| `v_ux01_f3_viewfill` | 19 of 19 |
| `ls_journal` before the oracle fix | 17 passed, 1 failed (R04, kept in `ls_journal.log`) |
| `ls_journal` after the fix, 400 and 1400 | 18 of 18 at each |
