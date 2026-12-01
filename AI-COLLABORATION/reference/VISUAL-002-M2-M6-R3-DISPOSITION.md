> **Archive record.** The auditor's disposition of R3 and of the camera precision study, with the six qualifications it
> requires and their dispositions. This is an errata and qualification record, not a revision of R2 or of R3.
>
> | Field | Value |
> |---|---|
> | Title | VISUAL-002 — R3 audit disposition and qualifications |
> | Path | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-DISPOSITION.md` |
> | Revision | 1 (2026-12-01) |
> | Disposes | R3 amendment (`VISUAL-002-M2-M6-R3-AMENDMENT.md`) and the M2 precision study (`VISUAL-002-M2-PRECISION-STUDY.md`) |
> | Reviewed SHAs | R3: `3b0a8c371331830f637413114767d9d2f6c886de` · R2/COLLAB-001: `d88b958072eabcc81adc177c9c69167c513c510f` |
> | Implementation SHA | `2caed7592d12c417c87a0affb346bd037c8e2f56` (M1 frozen) |
> | Documentation commit | Reported in the delivery message for this archive; recoverable with `git log --follow` |
> | Status | **R3 accepted; study accepted as preliminary engineering analysis.** Option A preferred, subject to independent verification |
> | Corrects | Two errors in what Freebuff archived: the globe depth ratio, and a precision boundary stated as a point |
> | Scope limit | No comprehensive specification revision. No implementation. No threshold, test or hash change |

---

# VISUAL-002 — R3 audit disposition and qualifications

**Issued in response to:** the auditor's R3 disposition, 2026-12-01, on commit `3b0a8c3`.

R3 is accepted. The precision study is accepted as preliminary engineering analysis, with `Option A` preferred subject to
independent verification. This record does six things and no more: it corrects two of my figures, records four
qualifications, and states what does not change. It does not restate R3.

---

## 1. Q-1 — The globe depth ratio was wrong

**My error, not a difference of interpretation.** The study printed the globe space as `1 : 8,000`. The frozen camera is
`PerspectiveCamera(42, 1, 0.05, 60)` (`vis3d.js:85`), so the ratio is **60 / 0.05 = 1 : 1,200**. The 8,000 figure appears
to be a carried-over far/near pair from another space; it is wrong and it is withdrawn.

What survives and what does not:

| Claim | Status |
|---|---|
| Globe Δz values in the study's depth table (2.2 × 10⁻⁶ at z = 1.35; 1.2 × 10⁻⁵ at z = 3.1; 7.6 × 10⁻⁵ at z = 8) | **Stand.** They were computed from `near = 0.05`, which is correct; only the printed ratio was wrong |
| "1 : 2,250 / 1 : 8,000 / 1 : 4,000" | **Corrected** to **1 : 2,250 (surface) / 1 : 1,200 (globe) / 1 : 4,000 (system)** |
| "Option B's ratio is 18× worse" | **Corrected**: B's 1 : 40,000 is **33×** the globe space, **18×** the surface space and **10×** the system space |
| The recommendation for Option A | **Unchanged, and marginally strengthened.** A's per-space conditioning is better than stated |

The correction makes Option A's case slightly stronger, so it does not disturb the recommendation; it does show that a
number I presented as read from source was not, which is the kind of error this record exists to catch.

---

## 2. Q-2 — The Float32 boundary is a range, not a point

The study offered "half a pixel near **721 planet radii**" as if it were an established threshold. Recomputed with exact
bit-level float32 spacing (`nextafter` by integer increment on the exponent field, not the closed-form estimate) and with
the error model made explicit, the boundary is **model-dependent**:

| Target error | Per-axis error model (½ ulp on one coordinate) | Isotropic model (½ ulp × √3) |
|---|---|---|
| 0.5 px | **~712 planet radii** | **~356 planet radii** |
| 1.0 px | ~1,422 planet radii | ~712 planet radii |

And it scales with the camera distance, because pixel error is `error / wpp(d)`:

| Closest permitted camera | Radius at 0.5 px (per-axis) |
|---|---|
| 7 tile units (the orbit limit) | ~712 |
| 10 tile units | ~712 |
| 20 tile units | ~1,422 |
| 30 tile units (the orbit limit) | ~2,846 |

What is now recorded:

- **The point estimate 721 is withdrawn.** The defensible claim is a **range of roughly 350–1,400 planet radii** for
  half-pixel to full-pixel jitter, depending on the error model and the camera distance, in a scene where the current
  outer orbit is 10 and the system camera's far plane is 60.
- **The robust inference survives:** the boundary is hundreds of planet radii, not tens. Every conclusion that used it —
  positional precision does not discriminate between the options at current scales, and B's failure mode is distant —
  holds across the whole range.
- **The recommendation does not depend on the boundary**, and never did: it rests on depth conditioning and on the ~100×
  rescale. Removing the number would not change the answer.
- The exact-ulp recheck also confirms the other magnitudes used: `ulp(30) = 1.907 × 10⁻⁶`, `ulp(1.44) = 1.192 × 10⁻⁷`,
  `k = 99.596` tile units per globe unit, and the two `wpp` figures. Those figures stand.

---

## 3. Q-3 — Dynamic clipping planes were not considered

The study compared a **single chain with fixed near/far** against the per-space arrangement. That was an unstated
assumption, and the qualification is right: it is the main thing the comparison leaned on.

If Option B used **per-altitude clipping** — swapping near/far as the camera descends, or a reversed-Z or logarithmic depth
buffer — then the 1 : 40,000 ratio is not a property of B at all; it is a property of B *with one fixed projection*, which is
one implementation among several. With dynamic clipping, B could hold a ratio comparable to A's at every altitude, and the
depth argument would largely evaporate.

Recorded consequence for the recommendation:

| Argument | Weight after this qualification |
|---|---|
| Depth conditioning | **Contingent.** Valid only against B-with-fixed-clipping; defeated by dynamic clipping, reversed-Z or log depth |
| ~100× rescale of tile-space content, and retuning fog, near/far, camera constants, light intensities, amplitudes | **Stands.** Independent of clipping, and it is what the frozen recorders and diagnostics would have to absorb |
| No measurable benefit at current scale (≤ 0.006 px at orbit radius 10) | **Stands.** Independent of clipping |
| Native continuity without a seam transform | B's advantage, unchanged |

So the recommendation for Option A now rests **primarily** on the rescale and contract risk, with depth conditioning as a
supporting, contingent argument. That is a weaker footing than the study implied, and it is the honest one.

Also recorded: **Option B with dynamic clipping is not excluded.** It is deferred, not rejected. The conditions in the
study's §6 still apply, plus a new one — any future comparison must state its clipping assumption, and a B proposal that
carries dynamic clipping, reversed-Z or log depth must be evaluated against A on rescale cost and contract risk alone. R3's
§2.2 wording is qualified accordingly.

---

## 4. Q-4 — Reservations do not require expenditure

No change; the qualification re-affirms R3 §4.1, and this record notes it so the point is not lost in the floor arithmetic.

- A floor is a **conditional reservation**: capacity guaranteed to a content class *if that content exists*.
- Absent content spends **nothing**, and the reservation returns to the shared pool. A barren tile spends terrain, water
  and effects (≈12k), not 56k. A one-lineage tile shows one lineage.
- Nothing is drawn, instanced or tessellated to satisfy a reservation. The pool's purpose is to bound spending, never to
  require it.

The acceptance criterion of R3 §4.1 stands unchanged: per-frame spend is recorded per content class beside what the tile
records, and a class absent from the tile spends zero.

---

## 5. Q-5 — Active-simulation equivalence compares step counts

R3 §3.7's test compared "two identical worlds, same duration and clock". Duration does not guarantee equal steps: frame
timing, `Clock` easing and a save hold (`loop.js:41`) can all give one world a different number of authoritative steps over
the same wall-clock interval.

Corrected test text:

> **Active-simulation equivalence.** Two worlds restored from the same snapshot are advanced to the **same authoritative
> step count** (the same number of `step_` advances, not the same elapsed time), one with the 3D layer active and one with
> `__vis3d.disable()`. Their identity hashes must then be identical. The step count is recorded with the result.

And the surrounding rows are restated to make the distinction explicit:

| Condition | Claim | Test |
|---|---|---|
| Clock paused, camera moving | The renderer changes nothing | 60 s of orbit: hash, `system.t`, `step_` and planet arrays unchanged |
| Clock running, equal step counts | The renderer does not *drive* stepping | Restore both from one snapshot; advance each to the same step count; hashes identical |
| Clock running, unequal step counts | Not a comparison | Guard: the test fails its own precondition rather than reporting a false difference |

The guarantee being tested is **the renderer does not drive the simulation**. Whether a world advanced is a property of the
clock, not of the camera; comparing on duration confounds the two, which is exactly what the qualification names.

---

## 6. Q-6 — Deterministic fallback when ancestors are unavailable

R3 §3.5 derived the ancestral form seed by walking `parent` to the root. It did not say what happens when an ancestor's
record no longer exists — which happens, because species are pruned and lineages go extinct (`sim.js:4706–4708`). A rule
that silently depends on which records survive is not deterministic.

Corrected rule, in full:

1. **Walk by recorded id.** Each species carries `parent` as an integer id (plants/species `sim.js:1851`, animals `:2158`,
   fungi `:4069`), so the link survives even when the ancestor's object does not.
2. **Terminator.** Walk upward while the referenced records exist. The walk terminates at either an ancestor whose own
   `parent` is `0` (a founder) or **an id whose record is missing**. That id is the terminator.
3. **Seed.** `formSeed = hash(terminatorId)`; the per-species component is `hash(formSeed, sp.id)`, clamped to its bounded
   range. A founder (`parent === 0`) is its own terminator, so lineages already in saves keep their appearance.
4. **Fallback, stated.** If `parent` is absent or non-numeric (older or malformed data), the species is its own
   terminator and the seed derives from its own id. No NaN, no zero, no throw: an animal with a broken ancestry renders
   with a defined appearance rather than a default one.
5. **Residual, stated rather than hidden.** Because only the immediate id is stored, the chain above a missing record is
   unknowable. Two consequences follow, and both are accepted:
   - Pruning an ancestor *above* the terminator cannot change a survivor's appearance — good, and the reason for
     terminating at the first missing id.
   - Pruning the terminator *itself* changes the resolved seed, and therefore the appearance of its descendants. This is a
     known visual consequence of extinction, not a claim about biological identity, and `EVIDENCE.md` must say so.
6. **Test obligations for M4.** Same records and same save → identical appearance on every load and machine. A species
   whose parent record is missing renders with the fallback and does not throw. A sibling pair shares a shared component
   and differs only within the bounded per-species range.

No new authoritative field, no new save content, no change to the identity hash is introduced by any of this.

---

## 7. What does not change

- **R3 stands accepted**, except where this record amends it: §2.2 (depth argument contingent on clipping), §3.7
  (step-count equivalence), §3.5 (fallback rule). No other clause is affected, and no comprehensive revision is initiated.
- **R2 is untouched**, and remains the proposal R3 amends.
- **Option A remains the preferred prospective architecture**, subject to independent verification.
- **Codex has resumed** and is returning to M1 verification. The PERF-001 corrective implementation stays available and
  **held**, pending independent support and authorization.
- **M1 remains frozen** at `2caed7592d12c417c87a0affb346bd037c8e2f56`; **M2–M6 remain held**; no production change is
  authorized.
- Collab protocol, archive conventions and the decision register are unchanged. The six qualifications are recorded here,
  not as new decisions `D-…`: they correct or constrain work already decided.

---

## 8. Limitations of this record

1. **Four of the six qualifications are corrections I should have caught before archiving.** The globe ratio was arithmetic;
   the boundary was a point estimate where a range was justified; the clipping assumption was unstated; the isolation test
   compared the wrong quantity. The disposition records them; it does not excuse them.
2. **Everything here is still arithmetic and specification.** No frame was rendered, no pixel seen, no GPU consulted. The
   study's numbers are error bounds, not observations.
3. **The depth argument is now weaker than R3 presented it**, and the recommendation is correspondingly more a judgement
   about rescale risk than about precision. That is recorded so a later reader does not inherit an overstated case.
4. **The ancestral-seed residual is real.** Pruning a terminator changes survivors' appearance. The alternative would need
   a persisted per-species form field, which this record does not authorize and which the no-new-fields rule forbids.
5. **Independent verification is outstanding** for the study (Codex, at M2 authorization) and for every clause inherited
   from R2 that R3 did not restate.

**End of disposition. Qualification record only; no implementation authority.**
