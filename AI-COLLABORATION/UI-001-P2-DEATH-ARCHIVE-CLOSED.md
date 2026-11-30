# UI-001-P2 — death archive: phase closed

**Accepted endpoint: `b7f9236`.** Audit accepted it with the two earlier findings corrected (`cc8d275` implementation,
`b7f9236` hardening). This note freezes the phase and records what is done, what is a coverage gap, and what is separate
work — so a later reader does not mistake one for another.

`SAVE_VERSION` is `2`. The archive is an **optional** field: a world written before it has none and still loads.

## Accepted

| Area | Where |
| --- | --- |
| Death-record-only tombstones (`why = 1`; a shape eviction writes none) | `sim.js` `recordDeath`, `tombWrite` |
| Dense ring: admission, replacement moved to newest with the tail cleared, oldest-first eviction, `tombDropped` latching at 65,535 | `sim.js` `tombWrite` |
| Ancestry protection at any depth (no arbitrary hop cap) | `sim.js` `protectedChains` |
| Complete-archive validation when `deadLines` is present; absence still accepted | `saves.js` `checkGame` |
| 43 checks, run here, zero failures; plus `t_saves_model` 15, `t_determinism` 5, `t_lineage` 19 | `tests/t_tomb.js` |

## Two coverage gaps — not defects

Neither path has been exercised; neither has failed.

1. **Real-simulation ring overflow.** The ring has never filled in a running world (~5,130 years away at the fastest
   measured forward rate). Eviction and saturation were driven directly through the methods.
2. **The all-protected archive.** `droppedProtected` is written when every chain entry is protected, but no test forces
   that state: it needs a world whose living lineages hold more than 256 ancestors.

Closing either needs a purpose-built world, not another audit of the same code.

## Deferred deliberately

**Counter cross-checks** (`deathsRetained` against `chain.length`, `deathsRecorded` against `deathsTotal − dropped`) are
useful and unimplemented. Deferred because the exact semantics of the counters around crowd-outs — which write no ledger
entry — are the least certain part of this archive, and a validator that refuses a valid save is worse than one that
misses a redundant field. Revisit only when a future authorised phase depends on archive accounting.

## Separate work, not unfinished pieces of this phase

- **`histShape`**: `n`, `u32` cells, `NO_SHAPE`, the 41-row compatibility constant. Specified in
  `UI-001-P2-SPEC-FINAL.md` §4, §6, §7; **not implemented**; needs its own version decision.
- **Lens classification and wording**: §8's six states and their sentences. There is no lens code in this repository, so
  no rendering assertion has run.

## Diagnostics

`tests/cal/` holds the investigation scripts and checks used across resolutions 1–7 and this implementation. It is
**untracked**, stays untracked, and is **not part of the feature**: nothing in `sim.js`, `saves.js` or the test suite
depends on it. `tests/cal/check036.py` is the documentation check for the authoritative specification; the `*_at_<commit>`
checks are historical and fail by design.
