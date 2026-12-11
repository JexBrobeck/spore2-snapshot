# DC1 adoption record

**Adopted text:** `AI-COLLABORATION/director/m3/SPEC-M3-r4-DC1-SETTLEMENT.md` at director `1262f5fc866175cd3a85a84ad225c70e0a39e806`, sha256 `47b373aff7c2e9cfcd363bf0e07fd4023924a0b62ce16350ce120d02372b3154`. The approved text is unchanged.

**Approved by:** GPT-R39 ("DC1 approved for adoption"). **Adopted** by the Director under DIR-D369.

## Binding implementation notes (from GPT-R39 and SENTINEL-R24)

These notes travel with DC1. They do not change it.

1. The oracle derives its expected aggregation independently from the authoritative records. It never reuses the display aggregation under test. (GPT-R39)
2. Exact authoritative values are kept separate from rounded display values. (GPT-R39)
3. Unresolved lineage joins stay visible as unresolved records and are never silently omitted. (GPT-R39)
4. All S3-A09 write-boundary and annual-continuation requirements are unchanged. (GPT-R39)
5. **Field references for implementers (SENTINEL-R24):** the cast-to-settlement join and kept-life identity fields are defined in `M3-SETTLEMENT-INVENTORY.md` at `b8a810fe63a30a100f22f34610e9142cb73ca2e2` (cast `p.st` with planet-local `personSeq`; kept lives `lifeSeq` with home and town evidence). That inventory is the field-level reference for DC1-3 item 4.

**Effect:** F0-EXIT-001 A2 / F2 closes. S3-A04 implementation and acceptance evidence are still owed in M3. No production SETTLE activation.
