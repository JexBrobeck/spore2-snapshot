# WORLD-PERSISTENCE-001 R1 — Site and structure identity

Research owner: GPT-6.2. Date: 2026-12-02. Status: synthetic executable research, not accepted, not integrated. Base for publication: canonical main `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Source review target: `15906d9d6eabf4a82be04e2616980b7f793bd9ab` (`aod-001/surfaces`). This is not WP-03c R3, LP-01 or CIV-ADAPTER-02 and does not replace them.

## Contract

A world has a caller-provided namespace independent of the seed. A settlement owns sites, each with an immutable, explicitly allocated footprint. A structure has a separate monotonic world-scoped identifier and retains it through occupancy, vacancy, renovation and decay. Demolition closes the structure lifecycle, not the site; rebuilding allocates a new structure ID. Reclaiming an abandoned settlement's site transfers jurisdiction, not coordinates or history. Realm changes do not relocate buildings. Occupants represent settlement-scoped household lines, not individual citizens.

`apply` returns a scratch-copy transaction and never modifies the supplied world. `project` returns detached read-only-in-effect copies; it cannot create model records. LOD is just a presentation label. A rejected command does not alter the original snapshot. JSON serialization preserves records and sequence counters; restoration validates core relationships. All timestamps are explicit synthetic integer years. Commands model explicit causal events, not autonomous demographic or economic decisions.

## Reproduce

From this directory, with Node 22+:

```
node --test tests/sites.test.mjs
```

No npm dependencies. Original execution: Node v22.16.0 on Linux, 17/17 passing. See `evidence/test-output.txt`. Twelve P-series scenarios, five A-series adversarial checks. These are synthetic unit/invariant tests, not live renderer tests, actual `.s2w` restoration, or performance evidence. Do not relabel a local rerun as the original result.

## Limitations and next experiments

- Coordinates are integer normalized cell fractions (one million units per cell), not metres. Only axis-aligned, single-cell footprints are supported. No terrain sampling, cross-cell or polar geometry, coast constraints, roads or rotation. Existing site collision checks are all-pairs; this is a correctness oracle only.
- No spatial streaming, renderer or actual cache resources. Leave/return, LOD and eviction tests exercise projection semantics only. No benchmark, no bounded runtime or memory claim. Scratch-copy validation is intentionally expensive; full event retention is unbounded.
- Caller must supply a unique world namespace; cross-system allocation and cloned-save policy not solved. JSON is prototype format, not a proposed save migration. Validation is not a hardened untrusted-input parser or event-log replay verifier. Event payloads are not fully validated; duplicate command replay/idempotency, concurrent writers, and causal time scheduling are out of scope.
- Reclamation is per-site and explicit; actual ruined towns can only be matched at coarse model-cell resolution today. No automatic mapping of preexisting home-array indices to durable structure IDs, no fictional retrospective geography.
- No household census, person promotion, property inheritance, population accounting, structural damage physics or landscape mutation. A household-line occupancy token is not proof of a real household or resident.
- Prototype building destruction and rebuilding policy is a research decision; preserve the existing model's house/ruin lifecycle until a compatible design is accepted. Existing records sometimes reuse ruins as the same record; mapping that transition requires explicit policy.

Next: reconcile executable CIV-ADAPTER-02 and LP-01-BRIDGE packages when received. Build a read-only real-planet fixture adapter, measure actual `st.homes` lifecycle behavior, distinguish exact identities from inferred display mappings, then propose a separately authorized authoritative identity extension. No simulation or save change is authorized by this package.
