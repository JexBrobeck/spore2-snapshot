# AOD-002 contract reconciliation on fd3deb75

Pinned target fd3deb75bab3c028383d26e2addcf6f3b5860ce4. Four additive contract checks passed on Node 24.22.3. Run node reconcile.mjs with the absolute pinned worktree as its only argument. Part 1 remains 3 passed / 11 failed and Part 2 remains 1 passed / 12 failed under the exact original probes.

| Historical finding | Reconciliation |
| --- | --- |
| SET-01 authoritative identities | The geographic helper derives a site ID and ignores a record ID. The layout adapter preserves nonempty string record IDs, so the numeric/direct-helper assertion exercises a different contract. The new proof covers separate records in one world. Composite world and authoritative identity across recorded assets still needs live integration evidence. |
| SET-02/03/04 | Stable wall relocation and winding retain their original failures. The zero-population probe exercises the default synthetic mode and observes four buildings. Independently verify empty recorded sites and building provenance before any live use. |
| BUD-01–04 | Open: variable-cost and global-cap order dependence, impossible-request deferral and uncapped-category usage. |
| STR-01/02/05 | Literal operation and residency assertions still fail. The revised API labels releases and builds advisory, and the camera is reserved in the projected set even with zero proposals. The new checks demonstrate an unchanged caller-supplied resident array and an owner join that refuses unmatched keys. Live residency and resource operations require SpikeStream and renderer evidence. STR-03 and STR-04 remain passing in their original scenarios. |
| FL, FA, AN | Original winding, orientation, cap, scaling, limb length, IK and gait failures remain observed in the synthetic fixtures. |
| FU-01/02/03 | Stem winding remains red and mature descriptor consistency remains green. The original unknown-kind exception remains red. Raw build falls back to cap with identical geometry for the tested seed, buildAt rejects an invalid descriptor, and fromRecord marks inferred kind as derived. Acceptability depends on the caller and how fallback provenance is surfaced. |

Part 3 is queued separately. Reconcile CAM-01/02 and HUD-01/04 with Freebuff's implementation queue before adding independent acceptance coverage. Other camera, material and HUD scenarios follow the published audit. Live integration and polar enumeration remain independent checks. Existing 241 delivered assertions and all historical probe logs are preserved.
