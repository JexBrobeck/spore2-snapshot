# LOCUS-RNG-DESIGN — matched randomness without a shared cursor

**Design-only; constructed Python control, not an optimizer implementation.** Supersedes conflicting sections in `research/cognition-design-001/MUTATION-STREAMS-R2.md` at `21cd7eb`. R1 scores and streams remain historical.

## Problem and intended estimand

R1 mutates recurrence inside the per-hidden loop, consuming additional random draws and shifting subsequent shared feed-forward proposals. A common numeric seed is not common randomness when draw order changes. Equal evaluation budgets measure outcomes under equal numbers of trial evaluations, not equal optimization difficulty. For a matched-proposal condition, homologous loci should receive identical Bernoulli decisions and perturbation variates whenever present. This is a comparison tool, not an evolutionary claim of homology inferred from behavior. Once selected parents diverge, equal proposed deltas do not imply equal weights or behavior.

## Stable logical locus identities

Use zero-based logical tuples, not physical flat-array indexes, since offsets change with width. For this controlled architecture study only, declare hidden identity `0..H-1` with shared identity on 0..7 where present. Sensor IDs map to fixed 0..13; output IDs 0 turn, 1 thrust.

- `['in', h, i]`, `['hb', h]`, `['out', o, h]`, `['ob', o]` are feed-forward loci. A shared locus is one in the H=8 feed-forward registry and present in the current arm.
- `['rec', dst, src]` and additional H=12 hidden-associated loci 8..11 are architecture-specific in the first protocol. In B1-Z the recurrent block exists but is frozen; no mutation is applied. Later matched recurrence between R6/B1 is a separate declared treatment, not an accidental default.
- B0/B1/B1-Z share 138 FF identities. R6 shares 104, not 138. F12 shares 138 and has 68 additional FF identities. The shared FF intersection R6/F12 is 104. This is explicit experimental coordinate correspondence; do not reuse it as an inference of biological homology for differently evolved topologies.

## Canonical key and variates

Proposed portable key version `spore2-locus-rng-v1`. ASCII compact JSON array without spaces, with fixed order, strings restricted to ASCII identifiers, integers nonnegative safe integers, no floats or optional omitted fields, null architecture tag for shared loci. Record the exact protocol seed string in each manifest. Example:

```
["spore2-locus-rng-v1","constructed-control-v2","ff-shared",0,0,0,["in",0,0],"decision",null]
```

Fields: domain version, protocol seed, role, replicate, generation, proposal, locus, lane, architecture tag. SHA-256 of ASCII bytes. Take first 52 bits as unsigned integer x in big-endian order; return `(x+0.5)/2^52` (open interval, exactly representable binary64). Separate lanes decision and amplitude. For first production-quality experiment choose and freeze perturbation distribution (e.g., symmetric uniform with declared variance or Gaussian using named additional lanes; document transcendental/runtime dependence). No modulo-biased small seed reduction. Full keys unique by construction except deliberately matched keys. Distinguish accidental repeated keys from intentionally shared keys; equal truncated variates can occur without hash collision and are not evidence of shared random state. Record canonical key/hash test vectors across Python and JS. SHA-256 is a reproducible keyed-by-data mapping here, not a cryptographic secret or statistical certification; validate basic distribution with separate diagnostic keys before training if needed.

For shared FF keys, architecture tag MUST be null. For additional/recurrence-specific keys, role `arch-specific` and architecture tag required. Distinct namespaces for initial parameters, proposal decisions, amplitude, scenario generation, training/validation/held-out, exogenous schedules and diagnostic controls. Never generate environmental events from the optimization draw sequence. Use event index and time as schedule key, rather than action-dependent draw count. Store independent optimizer replicate IDs and seed manifest; no held-out seeds used in this package.

## Mutations and budgets

For each mutable locus, apply mutation if u_decision < preregistered probability p; perturb with transform of independent u_amplitude. Report actual number mutated per proposal and sum over all proposals. Expected mutations = sum p_l over mutable loci. In a matched-count sensitivity condition, choose p_l in advance so expectations match where possible (if infeasible, declare it, do not secretly cap/clip); record resulting locus probabilities. Primary comparisons hold candidate evaluations, scenarios per evaluation, scenario horizons, training/validation schedule and stopping rules equal; report both episode counts and executed steps because early terminal episodes differ. Architecture-specific mutation rates are a declared factor, not hidden tuning. Record frozen blocks, inactive slots, sensor-gated weights, mutable active parameters and realized changes after Float32 rounding separately. A fixed initialization template for H=8 can share weights; R6/F12 width extension/restriction needs declared mapping or independent initialization, with distributions reported; a coordinate match does not guarantee comparable initial behavior.

## Executed evidence

`independent_controls.py` uses the key and two midpoint-grid variates. It checks five architecture pairs, 16 proposals each, 9,952 matched locus/proposal records (19,904 exact scalar variate equalities), plus order independence across 202 B1 loci. Plants: architecture tag included in shared key; sequential PRNG cursor under reordered enumeration. Both must fail with their named reason. This is a mathematical demonstration with a constructed protocol seed, no model optimization. Separate test vector file records exact hashes and floats for external reimplementation.

## Future gate

Require independent JS reproduction of canonical key bytes and 52-bit mapping, declared locus intersection and counts, order/extra-locus invariance, no frozen recurrence mutation, expected/actual counts, independent environment streams, deterministic resumption at exact proposal index, and negative plants for wrong namespace/key/offset. Report compute cost separately; hashing per locus may be expensive and a validated faster keyed generator may be proposed later, not silently substituted.
