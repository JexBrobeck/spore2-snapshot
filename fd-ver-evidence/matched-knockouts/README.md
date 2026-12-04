# Matched full-tier knockouts

Executed `TIER=full node tests/knockouts.js` on clean detached checkouts at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` and `9c17548ae26d0cf06ff28f275d94bbfb1a48294a`, from the same Node executable on Windows x64. No seed or case selectors were set. Each arm preserved raw results separately and ran the built-in full five-seed plan.

| Runtime | Base | Merged | PASS/FAIL lines | NUMBERS except seconds |
|---|---:|---:|---|---|
| Windows Node 24.22.3 | 30 PASS, 16 FAIL | 30 PASS, 16 FAIL | Identical, all 46 | Identical |

The 16 failures predate FRONTDOOR in this Windows runtime. `comparison.json` contains the comparison and elapsed seconds from the original blocks. The raw inputs to that comparison are `base.log` and `merged.log`.
