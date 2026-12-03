# SPEC — DESIGNER-001 (Phase A2, F-A3)

**Status:** Director specification (DIR-D22, auditor-recommended in SIM-INVESTIGATION-001). Cut from the accepted
FRONTDOOR-001 successor. **UI only.**

## 1. Objective

Let the player choose Feet, Hooves or Hands **directly** as sibling options for an animal with legs, matching the
model's own rule (`sim.js` above the `ends` line: *"Not a ladder: any of the three can arise from plain tips or from
each other"*) and the owner's recorded intent.

## 2. Source facts (`5011a3c`)

- `editor.js` renders each line's levels as `<ol class="ed-evo">` items carrying `data-lvl="n"`, and Evolve/Devolve
  step ±1 through `D.set(L, type)`, followed by the shared validator (`K.check`, Set it down disabled when invalid).
- `ends` levels: 0 Plain limb tips · 1 Feet · 2 Hooves · 3 Hands. Valid only with `limbs == 2` (legs), enforced by the
  model's `animalCheck`.
- Designs are exported as `{spore2:1, king, L, type}` with integer levels. `checkDesign` validates imports by level
  index. **The indices are a persisted format.**

## 3. Behaviour

1. For lines marked **categorical** (this candidate: `ends` only), the level list becomes a set of **sibling choices**.
   Tapping Feet, Hooves or Hands sets that level directly through the existing `D.set` path. Plain limb tips is the
   reset.
2. Evolve/Devolve stay for every **ladder** line. For `ends` they're replaced by the sibling choices, with each
   option's existing ⚡ cost and "gives" text shown.
3. If the body has no legs, the `ends` choices show disabled with the existing reason ("Feet, hooves and hands grow on
   legs. Evolve fins into legs first."). The control prevents the invalid draft instead of only reporting it after.
4. The categorical-line list lives in the **editor only** (UI metadata). No model data changes.

## 4. Hard boundaries

- Numeric level IDs, costs, traits, grip values, validator, mutation probabilities and natural evolution are **all
  unchanged**. `sim.js` untouched.
- Library, export and import stay **byte-compatible**: a design exported before and after is the same text for the
  same parts.
- Editing a design consumes **no simulation RNG** and changes **no world state** until Set it down, as today.
- Audit every designer entry point before changing it (full-screen editor, Life panel designer, Library) so they
  share one contract.

## 5. Acceptance (from SIM-INVESTIGATION-001's proposed experiment)

1. Same valid legged draft: choose each sibling directly from plain tips, and switch Feet ↔ Hooves ↔ Hands; final
   `L.ends` = 1 / 2 / 3 as chosen, **never an intermediate forced Hooves**; costs and grip correct.
2. Negative cases: no legs, wings, missing lungs, over budget. No invalid placement, and the control is disabled or
   explained.
3. Undo, Reset, Library, Export and Import byte-compatible before and after.
4. World fingerprint and RNG state identical before and after a 20-change editing session that ends in Close
   (without Set it down).
5. Natural mutation behaviour unchanged at fixed seeds. Model tier and reference results identical to base,
   BASELINE-001 reproduced exactly.
6. Phone 400×850 and desktop: sibling choices are ≥44 px and reachable. Zero page exceptions.

## 6. Verification and rollback

Codex executes. GPT-6.2 audits the diff against §4. Claude playtests the original CL-009 route (Prakard: evolve to
hands). Rollback: revert the merge; the ±1 ladder returns.
