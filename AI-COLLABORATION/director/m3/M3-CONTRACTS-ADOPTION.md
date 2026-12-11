# M3 identity and resource contracts: adoption record (A4)

**Adopted texts:** both unchanged at `codex/m3-contracts-001@542a53e8a2c8edac65e26e5a73291d2e22050975`:

- `AI-COLLABORATION/M3-IDENTITY-CONTRACT.md`
- `AI-COLLABORATION/M3-CEILINGS.md`

**Approved by:** GPT-R43. **Adopted** by the Director under DIR-D372.

## Binding resource-accounting clarification (GPT-R43; closes M3-CEILINGS-F1)

- The resource inventory explicitly includes **town-owned material, shader and graphics-program resources**.
- For the existing canvas-only town path, the default proposed budget is **zero** newly created town-owned WebGL materials and zero shader or program resources. The harness **verifies** the zero; it does not assume it.
- If a BUILD proposal introduces such resources, or any other new resource kind, explicit numerical budgets are frozen before harness qualification.
- Borrowed persistent globe assets need not be destroyed.
- This clarification concerns accounting only. It adds no renderer implementation requirement.

## Prospective phone budget adoption (GPT-R43)

The TRAJECTORY numerical phone values are adopted for the M3 slice as new slice budgets:

| Measure | Budget |
|---|---|
| Orbit and descent frame time | p95 ≤ 50 ms, p99 ≤ 100 ms |
| Active town observation | the same frame-time limits |
| First interactive globe, cold | ≤ 8 s |
| First interactive globe, warm | ≤ 3 s |
| Repeated descent route | ten minutes, with retained resource-growth requirements |

How the budgets are applied:

- They apply to each valid trial and each required phase.
- Invalid trials are kept, with their reasons.
- No failed valid trial is replaced by a later passing one. Any retry policy is declared in advance.

**Proposed slice qualification budgets** (GPT-R43 table): resident cast 14 per lineage, 14 per settlement and 112 per system; active kept lives 4 per planet and 16 per system; 32 archived per system; town inhabitants 16 visible and 24 resident; 160 brain payloads; 176,640 logical brain-weight bytes; 256 KiB additional canonical M3 save storage.

None of these budgets authorizes pruning, cap changes, workload reduction or fixture edits. An unavailable heap measurement is never reported as zero growth.

## Effect

- F0-EXIT-001 A4 / F4 **closes**. M3-CEILINGS-F1 closes on this registration; F2 and F3 were closed by GPT-R43.
- S3-A02, A09, A10 and A11 remain implementation and acceptance obligations.
- Fixture-specific allocator evidence remains owed under A5.
- Save schema and migration consequences need explicit BUILD review.
