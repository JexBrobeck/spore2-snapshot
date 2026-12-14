# T28 · Calendar-year settlement accounting

Base 72ef1760. DIR-D405, CLAUDE-R441 and the oracle clarification in CLAUDE-R442. No changes to saves.js, the save schema, the growth equation or the number of random draws.

**What counts.** For each town that goes through the annual size calculation, sim.js writes one population event, including zero moves. Its data carries before, after and the signed difference n. A founding enters at its actual initial size of zero after that year's food calculation. A removed town has an abandonment event with n equal to the people leaving the settlement count. Neither is a claim that anyone was born or died. Later migration debits one ID and credits another. Deluge and eruption deaths debit the recorded town. The companion checks each ID separately so opposite mistakes cannot cancel.

**Households.** The normal wealth pass already normalizes line weights after branching and extinction. Calamity and relocation can subsequently change the population. After both, before followed lives are updated, redistribute the existing line weights in proportion to their shares and rescale the corresponding household counts. Keep identities and per-household wealth. Do not run another generation. The operation also corrects stale totals on a skipped deep-time household pass. The test horizon below concerns annual pace.

**Capacity.** Annual rows compete with the existing 3,000-entry cap. Under pressure, release population rows older than the prior year before falling back to the existing cap. No permanent archive or new slot is introduced. A reader needing a longer time series must capture annual boundaries. Extra events change ledger IDs and can affect save bytes and presentation. Review event density in the Story view before integration. A full reference-hash and browser release tier has not been run.

## Evidence

- Freebuff control at 9fb7b5a2, blob 5353ec431104e7217796e3dd046b28c59560032f, unchanged. Run with YEARS=40 using tests/v_settle_conservation.js from that pin. Original baseline 0/4. On the candidate before retention tuning, 2/4 in control.log. Household mismatches fell from 5 and 6 to zero. Both original flow checks still fail every year because the original calculation only subtracts founding minus abandonment. This is a retained negative control under R442. It is not replaced in Freebuff's branch.
- The first companion attempt in companion.log counted one food move per call to runYears(1). It failed the first call in both fixtures. Each opens partway through stage 14 of a sliced year. The first call finishes the pending year and the next one. The final test checks both ledger years in sequence with no omitted initial transition. Missing, duplicate, wrong-size and wrong-abandonment mutants must fail.
- Run node tests/v_t28.js for the 120-year companion, or SLICED=1 YEARS=2 for a short sliced continuation. See year-aware.log and sliced.log. The expected household count uses wealth.householdsOf and the threshold is one household, matching Freebuff. The new test also rejects missing lines.
- Run node tests/t_t28_accounting.js for proportional weights, repeat application, empty lines and retention pressure. See units.log. Run TIER=quick node tests/t_ledger.js for the existing event and world-hash regression in ledger.log.

## Final results

The 120-year companion passed 4/4 across 5,253 mature and 9,274 realms town-years. No unexplained years or household mismatches. Three abandonments reconciled. The two-year sliced check passed 4/4. Both local invariant groups passed. The existing quick ledger suite passed 23/23, including world equivalence with logging disabled. The quick ledger held 2,357 entries of which 2,089 were population entries. A presentation filter may be needed for the high volume of routine events.
