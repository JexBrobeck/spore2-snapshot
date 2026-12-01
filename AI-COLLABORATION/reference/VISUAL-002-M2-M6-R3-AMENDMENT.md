> **Archive record.** Bounded specification amendment to `VISUAL-002-M2-M6-PROPOSAL.md` (R2), issued under the Independent
> Auditor's R3 directive. R2 is preserved unchanged; this file amends only the clauses it names.
>
> | Field | Value |
> |---|---|
> | Title | VISUAL-002 — R3 prospective design amendment |
> | Path | `AI-COLLABORATION/reference/VISUAL-002-M2-M6-R3-AMENDMENT.md` |
> | Revision | R3 (2026-12-01) — amends R2; does not replace it |
> | Amends | `VISUAL-002-M2-M6-PROPOSAL.md` (R2), clauses named in §1.3 |
> | Implementation SHA | `2caed7592d12c417c87a0affb346bd037c8e2f56` (M1 frozen; no M2–M6 code exists) |
> | Documentation commit | Reported in the delivery message for this archive; recoverable with `git log --follow` |
> | Approval status | **Authorized amendment.** It records the auditor's rulings and corrections; it authorizes no implementation. |
> | Decided here | D-E…D-K (the seven questions of R2 §17.4) |
> | Still open | None of the seven. New items are listed in §9 as limitations, not decisions. |
> | Authority note | The auditor's rulings are advisory and authorization-bearing within delegated scope, and remain subject to the project director's final authority. |
> | **Errata (2026-12-01)** | R3 is accepted; three clauses are amended by `VISUAL-002-M2-M6-R3-DISPOSITION.md`. §2.2 — the depth argument is contingent on a fixed-clipping single chain and is weaker than stated here (dynamic clipping, reversed-Z or log depth would remove it). §3.7 — active-simulation equivalence compares authoritative **step counts**, not equal durations. §3.5 — the ancestral seed needs a defined fallback when an ancestor record is missing. The body below is preserved as written, not retrofitted. |

---

# VISUAL-002 — R3 prospective design amendment

**Issued in response to:** the Independent Auditor's COLLAB-001 approval and prospective design audit, 2026-12-01.
**Reviewed documentation SHA:** `d88b958072eabcc81adc177c9c69167c513c510f`.
**Classification:** specification amendment, documentation only. No production, simulation, test, diagnostic, threshold,
reference-hash or save-format change.

---

## 0. How to read this document

R2 remains the prospective proposal. This amendment is a **patch set**: it states what was wrong, the evidence, and the
corrected clause. Where R2 and this document disagree on a matter named in §1.3, this document governs. Everywhere else,
R2 stands.

The 14 corrections are numbered `SPEC-01`…`SPEC-14`, matching the directive's list. The seven decisions are `D-E`…`D-K`,
mapped to R2's own `Q1`…`Q7`.

Two of the fourteen are **errors in R2**, not disagreements about direction: `SPEC-02` (a contract test that contradicts the
shipped code) and `SPEC-14` (cross-references pointing at the wrong questions). They are recorded as defects rather than
amendments, because a specification that contradicts itself should say so plainly.

---

## 1. Scope

### 1.1 What this amendment does

1. Records the seven decisions and their consequences (§2).
2. Corrects the phenotype contract: completeness, secondary categories, the fungal contradiction, eye semantics, inherited
   appearance (§3).
3. Corrects the geometry pool: conditional floors, no transition exception, instance accounting (§4).
4. Corrects environmental authenticity and the biome-differentiation tests (§5).
5. Corrects the performance gate: **both** M2 and M3 are gated on final M1 acceptance (§6).
6. Fixes the two wrong cross-references (§7).

### 1.2 What it does not do

- It does not restate R2's milestone sections. Their technical approaches, budgets, evidence lists and reuse notes are
  unchanged except where a clause is named below.
- It authorizes no implementation. M2–M6 remain held; M1 remains frozen at `2caed75` and unaccepted.
- It does not reopen decided matters D-A…D-D.
- It adds no simulation field, threshold, test or reference hash.

### 1.3 Clauses amended

| R2 clause | Amendment |
|---|---|
| §4.1 classification table (all four rows sets) | §3.1, §3.2, §3.4 |
| §4.2 rules, §4.3 tests 1 and 4 | §3.2, §3.3 |
| §4.1 `ends` row, §11.1 M4 note | §7 |
| §5.1 floors, §5.2 permitted reductions, §5.4 criterion 1 | §4.1–§4.3 |
| §7.3 biome identity, §7.10 criteria 1 and 2 | §5.2 |
| §7.5 weather, §7.10 criterion 4 | §5.1 |
| §8.2 `ends` handling | §3.5 |
| §6.5 rotation and tidal locking | §2.2, §3.6 |
| §12 gate, closing paragraph | §6 |
| §13 isolation test row | §3.7 |

---

## 2. The seven decisions

### 2.1 Register

| ID | R2 question | Ruling | Where applied |
|---|---|---|---|
| **D-E** | Q1 M4 sequencing | **The register's order stands:** M1 → M2 → M3 → M4 → M5 → M6. M4 is technically independent of M2/M3 but is sequenced after them, because improved framing and lighting make redesigned organisms assessable on a fair basis. | §2.3 |
| **D-F** | Q2 hoof geometry | **Distinct hoof, foot and hand morphology is in prospective M4 scope.** Removing the visual alias is approved. Any change to descriptor→mesh routing must keep the diagnostic routing truthful and independently verifiable; the alias contract is *updated*, not preserved literally. | §3.5 |
| **D-G** | Q3 settlement disclosure | **Player-facing disclosure is required**, concise, on first inspection and available in the settlement panel thereafter; not a recurring notification. | §2.4 |
| **D-H** | Q4 phenotype classification | **Framework accepted in principle**, subject to the five corrections in §3.1–§3.5. | §3 |
| **D-I** | Q5 precision study | **Freebuff conducts** the bounded read-only study; **Codex independently verifies** later, as part of M2 authorization. Coordinated spaces remain the default until evidence says otherwise. | `VISUAL-002-M2-PRECISION-STUDY.md` |
| **D-J** | Q6 allocation policy | **Freebuff proposes** the bands, hierarchy, weights and hysteresis and tunes the coefficients; **the auditor approves the policy**; **Codex verifies runtime behaviour**. The parameters must live in one documented configuration, not scattered through rendering modules. | §4.4 |
| **D-K** | Q7 interface retention | **Capabilities are preserved; individual controls need not be.** M6 may relocate, consolidate, collapse or replace M2's controls, but may not silently remove a player capability. | §2.5 |

### 2.2 D-I and the camera architecture

The study is archived beside this amendment and reaches a recommendation **for Option A (coordinated spaces)** on
arithmetic, not preference. Its decisive numbers:

- Float32 positional jitter in the current arrangement is **1.2 × 10⁻⁴ px** at the closest permitted camera; a
  star-origin single chain at the current outermost orbit (10 planet radii) is **5.9 × 10⁻³ px**. Neither is visible.
- A single chain reaches **half a pixel** of jitter only near **721 planet radii** — 72× the current outer orbit and 12×
  the system camera's far plane (60).
- Depth conditioning is where the options differ: the per-space arrangement runs at near/far ratios of 1:2,250 (surface),
  1:8,000 (globe) and 1:4,000 (system); one chain must span the ground and the whole system at once, **1:40,000**.

The recommendation is therefore A on conditioning and implementation risk, with an explicit statement of the conditions
under which B would become attractive. It is arithmetic, not measurement; Codex's verification remains outstanding.

### 2.3 D-E and what sequencing does *not* mean

Keeping the order means M4 is not opened before M3. It does **not** mean M4's contract work waits: the phenotype ledger
(§3) is a specification artefact that can be reviewed and corrected now, and it must be final before M4 is authorized.

The directive's sequencing diagram names M2 *Living planets and navigation* and M3 *Living environments*. Those labels are
adopted; they are the same milestones R2 calls M2 Navigation and M3 Environments, renamed by the auditor for the register.

### 2.4 D-G disclosure wording

Adopted verbatim from the directive, for the settlement panel and first inspection:

> Settlement layout is generated from recorded buildings, materials and local terrain. Individual building positions are
> illustrative.

R2 §9.2's authenticity rule is unchanged and now has a required player-facing surface. The disclosure is not a substitute
for `EVIDENCE.md` stating the same thing; both are required, and the string itself becomes the subject of a content check
(M6 §10.8.7 extends to it).

### 2.5 D-K and the interface profile

R2 §6.8 and §10.3's profile table gains the columns the ruling requires. Each row records:

| Field | Meaning |
|---|---|
| Capability | What the player can do, stated as a verb phrase ("compare two recorded years", "follow an organism") |
| Activity | System / planet / ground, per R2 §10.2 |
| Initial control (M2) | The control that first exposes it, and its viewport behaviour |
| Eventual destination (M6) | Where the capability lives after M6: same control, relocated, consolidated into another control, or in the sheet |
| Access on desktop and mobile | The route at 1400×850 and at 400×850, both required |
| Retained | Yes — a capability is never listed as removed. A control may be. |

The check: no capability row may have an empty destination, and no capability may exist in M2 without a recorded initial
control. "Preserve capabilities, not controls" is now testable rather than aspirational.

---

## 3. The phenotype contract, corrected

### 3.1 SPEC-01 — the ledger was incomplete

R2 §4.1 claimed to classify every trait. Four animal traits were missing. All four are recorded in `sim.js`'s `ALINES` and
none is read by the animal descriptor:

| Trait | Recorded levels (`sim.js`) | Read by `animalDescriptor`? | Classification |
|---|---|---|---|
| `digest` | Gastrovascular cavity / Simple gut / Digestive system (`:238`) | **No** — the descriptor reads limbs, ends, tail, reach, eyes, skin, size; `diet` separately | **Internal.** No anatomy. Gut capacity is an energy property |
| `breath` | Gills / Sack-like lungs (`:295`) | **No** | **Internal, with a conditional structural representation.** Lungs are internal by definition. Gills are external and may be shown on an aquatic body plan *if* M4 chooses to; that is an option, never an obligation, and rendering nothing is correct |
| `brain` | Nerve net / Ganglia / Small brain / Large brain (`:331`) | **No** | **Internal, with behavioral consequence only through recorded agent state.** Head size must not scale with brain level, and no posture may imply cognition |
| `social` | Solitary / Family groups / Herds and packs / Bands (`:342`) | **No** | **Behavioral**, expressed only through recorded interactions. The close-up's kin-call senses are gated by this trait (`SENSES` `callA`/`callR`, `:424–425`, via `senseMask`), so recorded calls exist; group behaviour that is not recorded must not be fabricated |

Two consequences worth stating:

- **Brain is not a head size.** The directive is explicit and it agrees with the code: `brain` supplies `nh` and `wits`
  (`:334–338`), which wire senses and set what a lineage can learn. A larger brain is visible in what an animal *does*
  under the existing simulation — never in a larger cranium.
- **Social is not a flock.** `social` sets `soc`, which enables kin-call sensing. Rendering may show the recorded call
  events (§4.1's existing `calls` row, a Behavioral event). It may not invent herding geometry, spacing rules or group
  motion to illustrate a social level.

With these four rows the ledger covers every line in `LINES`, `FLINES` and `ALINES`, plus the agent fields the renderer
reads. Test 1 becomes a source assertion over those three arrays, so a future trait cannot be added without a
classification.

### 3.2 SPEC-03 — one primary, justified secondaries

R2 §4.3 test 1 required exactly one category, while §4.1 already assigned several traits two (`diet`, `sick`). The
requirement is replaced:

- Every trait has **exactly one mandatory primary classification**.
- A trait may carry **zero or more secondary classifications**, each with a stated justification and its own test.
- Each classification — primary or secondary — names the visual consequence it requires and the test that proves it.

The contract's obligations are then per classification, not per trait:

| Classification | Obligation |
|---|---|
| Structural | A geometry change; local geometry for small features; silhouette change only where silhouette is the point |
| Surface | A material or vertex-colour change; **not** required to leave topology unchanged — fur is a surface trait with a silhouette fringe, and a test forbidding that would reject correct work |
| Behavioral | Motion derived from a recorded field or event |
| Internal | No visual requirement; a negative test |

R2 §4.3 test 3 ("the descriptor's part topology is unchanged by [a surface trait]") is **withdrawn** and replaced by: a
surface trait's topology change must be a declared fringe effect of bounded size, tested as such.

### 3.3 SPEC-02 — the fungal contradiction, and its resolution

R2 §4.1 classified fungal `digest` as Internal while noting "the indirect height effect is retained as a side effect", and
R2 §4.3 test 4 required every internal trait's descriptor to be **byte-identical** after mutation. Both cannot hold. The
code settles it:

```js
// vis3d-surface-core.js:259
const parts = [], h = 0.35 + 0.28 * stalk + 0.12 * (sp.L ? sp.L.digest : 0);
```

Fungal digestion raises the stalk. `FLINES` gives it three levels (`sim.js:207`), so the height differs by 0, 0.12 or 0.24
units — a visible, structural consequence — and `formKey` includes `L.digest` (`vis3d-surface-core.js:132`), so the
descriptor is not byte-identical either. As written, R2's own test 4 would fail against shipped code on the first run.

**Ruling adopted: distinguish the two kingdoms, and declare the mapping instead of denying it.**

| Trait | Primary | Secondary | Test |
|---|---|---|---|
| Fungal `digest` | Internal | **Structural (indirect height), declared** | Height increases monotonically with level; **no other descriptor field changes**; the mapping is documented as an existing indirect visual mapping, not as expression of digestion |
| Animal `digest` | Internal | None | Descriptor byte-identical across levels |

The general rule replacing test 4:

> **Internal silence, except where declared.** An internal trait must not be rendered, and a test mutates it and asserts a
> byte-identical descriptor — *unless* the trait carries a registered indirect mapping. A registered mapping names the one
> field it may affect, the direction of the effect, and a test that asserts that field moves and no other does. The
> registry is part of the contract, not an escape hatch: adding an entry requires review.

Fungal digestion is the only registered mapping at R3. It is preserved pending biological justification or an authorized
M4 change — which is the directive's ruling, and it is right: the effect exists, it is small, and pretending the internal
test currently holds would be false.

### 3.4 SPEC-04 — eye complexity is not eye count

The simulation's `eyes` line is **No eyes / Pinhole eye / Complex eye** (`sim.js:306–312`) with `sight` 0, 0.4, 1. It
records optical capability. It does not record a count, and the code draws two eyes at both non-zero levels
(`if (L.eyes) for (const z of [-1, 1])`, `vis3d-surface-core.js:291`) — which is why R2 observed levels 1 and 2 as
identical.

Corrected:

- `eyes` is **Structural (optical complexity)**. Level 0 must show no optical organ; level 1 a low-complexity receptor
  (a pinhole spot or a simple pair of dark spots); level 2 a lensed or faceted organ with a socket and a visible pupil.
  Adjacent complexity levels must be distinguishable in a close capture.
- **Eye count is a procedural anatomical arrangement**, derived separately and documented as such. It may be two eyes at
  every non-zero level, or vary with body plan, but it is never presented as something the trait records. The C1 sheet
  caption and `EVIDENCE.md` must say this in one line.
- The existing two-eye rendering is therefore **not** a defect to be reversed; it is an arrangement choice that happens to
  be indistinguishable across complexity levels, and complexity is the missing axis.

### 3.5 SPEC-05 — inherited appearance needs inheritance, not an ID

R2 §8.3 proposed `lineageForm(sp)` derived from `sp.id` plus traits, and separately claimed daughter lineages inherit most
of their parent's appearance. An ID-seeded generator gives a species consistency across locations but gives a new species
an unrelated look. The directive is right that these do not follow from one another.

Ancestry **is** recorded, in all three kingdoms: `parent` and `parentName` are written for plants/species (`sim.js:1850–1852`),
animals (`:2157–2159`) and fungi (`:4068–4070`), and the lineage chain is already walked elsewhere (`:3228`, `:4706–4708`).

Corrected derivation — no new authoritative fields, no new save content:

1. **Ancestral form seed.** Walk `parent` to the lineage root and hash the **root's id**, not the species' own. Every
   species descending from the same founder shares a form seed; a founder (`parent === 0`) is its own root, which
   preserves appearance for lineages already in existing saves.
2. **Bounded variation with lineage distance.** Each speciation step applies a bounded perturbation (a stated maximum per
   generation, cumulative but clamped) drawn from a deterministic hash of `(rootSeed, speciesId)`. Two daughters of one
   parent look like siblings; a fifth-generation descendant looks related, not identical.
3. **Traits still decide structure.** The form seed varies *within* the trait-determined envelope: it may change branch
   spread, taper, cap profile, proportion and colour; it may not change a part count, a body plan or anything the ledger
   assigns to a trait.
4. **Derived, not stored.** The seed is computed and cached in memory. Nothing is added to `sim.js`, to a save or to the
   reference hash. If any future descriptor field is covered by the identity hash, the derivation change becomes a
   hash-relevant event and needs its own decision — that is not the case today, and this amendment does not assume it will
   stay that way.

Evidence obligation: because the derivation changes what existing lineages look like, M4 owes a **matched before/after**
for a founder, two sibling species and a third-generation descendant, and a test asserting sibling similarity exceeds
stranger similarity under a stated measure.

### 3.6 SPEC-06 — tidal locking is synchronous rotation, not stillness

R2 §6.5 said `p.locked` produces "no spin". That is wrong twice: a locked planet still rotates once per orbit relative to
an inertial frame, and the frozen simulation already encodes the relationship.

```js
// sim.js:1412, 1437 — locked: the sun stands still over longitude 0
const Q = p.locked ? S * Math.max(0, clat * Math.cos(((i + 0.5) / W - 0.5) * 2 * Math.PI)) : Q0;
// sim.js:1512 — "a locked world turns once a year: one great cell"
const hc = p.locked ? 90 : clamp(30 * Math.sqrt(p.day / 24), 8, 90);
```

The subsolar longitude is fixed at cell index `W/2` (`(i + 0.5)/W − 0.5 = 0`), and the circulation model states the
planet turns once per year. Corrected presentation rule:

- **Locked: the sub-stellar face stays fixed.** In the presentation the star is a fixed point and bodies orbit, so the
  planet's model must rotate by the orbital angle — phase-locked, one turn per orbit, same hemisphere to the star at every
  phase. The `p.locked` body therefore still shows rotation of the model; what it does not have is a *free* spin relative
  to the star.
- **Unlocked: the rate follows `p.day`**, with one readability constant `C`: `ω = C / D`, where `D` is `p.day` in hours.
  The constant is chosen so a 24-hour world turns once in roughly 90 s of watching, and it is labelled as a readability
  choice in the planet card.
- **The inverse relation is explicit and tested:**

  \[ \frac{\omega_A}{\omega_B} = \frac{D_B}{D_A} \]

  A 12-hour world must turn **3.33×** faster than a 40-hour world under the same constant. R2's "ratio within 5%" test is
  retained and now has the formula it was testing.
- A body with no loaded planet keeps the current constant (`TAU/60`); `system.t` and every simulation clock stay untouched.

The electrode the directive adds — that the *simulation* treats the star as stationary over longitude 0 — is why the
presentation must not simply suppress spin: suppressing it would show a rotating sun over a fixed world, contradicting the
climate model the player can read.

### 3.7 SPEC-07 — paused observation versus active simulation

R2 §13's isolation row tested one thing ("60 s observation leaves the world hash unchanged") and read as if any advance
were a violation. It is not: with the clock running, the world is *supposed* to move.

Corrected rule and tests:

| Condition | Required behaviour | Test |
|---|---|---|
| Clock paused, camera moving | Zero change to the world hash, `system.t`, `step_`, planet arrays | 60 s orbit at paused clock; hash unchanged |
| Clock running, 3D layer mounted | The world advances exactly as it does without the 3D layer | Two identical worlds, same duration and clock, one with `__vis3d.disable()` — hashes identical at the end |
| Any view | The renderer never calls the stepping entry points | Source assertion; no renderer module references `planet.step()`, `Clock.frame` or `stepAll` |
| Rotation and weather | Presentation clock only | Rotate 60 s at paused clock: `p.day` ratio honoured, zero simulation change |

The third row is the substantive one: the guarantee is **the renderer does not drive the simulation**, not "the world is
frozen while the 3D layer exists". R2's wording invited the second reading and the first is the correct one.

---

## 4. The geometry pool, corrected

### 4.1 SPEC-08 — floors are reservations, not expenditure

R2 §5.1's floor table read as a demand to spend 56k triangles at all times. Corrected:

- A floor is a **conditional reservation**: capacity guaranteed to a content class **if that content exists**, and returned
  to the shared pool when it does not.
- A barren tile spends terrain, water and effects only — **≈12k triangles**, not 56k. A tile with one plant lineage shows
  one lineage and spends one silhouette's worth of vegetation, never three.
- Species visibility follows recorded presence and supported LOD. Inventing a species to fill a reservation is a failure,
  not a neutral default.
- The pool total is unchanged: 135k / 48 calls high, 88k / 40 low. Only the *interpretation* of the floor table changes, and
  R2 §5.1's identity-floor language ("non-negotiable identity") is replaced by "guaranteed when present".
- Reduction of instance count must remain consistent with the fidelity contract and with recorded population
  representation: a reservation returning to the pool is an accounting event, not a promise to keep drawing something that
  is not there.

New acceptance criterion replacing R2 §5.4.2:

> **Floor discipline.** For each captured tile, the triangles and calls spent on each content class are recorded beside
> what the tile records. A class absent from the tile spends nothing; a class present spends at least its reservation and
> at most its allocation. The sum equals the frame total.

### 4.2 SPEC-09 — no transition exception

R2 §5.4.1 allowed transition frames to "not exceed the pool by more than a stated allowance". That is an unspecified
exception to a fixed ceiling, and it is removed. Corrected:

> Measured triangles and calls never exceed 135k/48 (high) or 88k/40 (low) at any camera position, **including every frame
> of a transition**, including descent, climb-out, subject framing and allocation changes. If a transition cannot stay
> inside the pool, the transition is the thing that changes.

### 4.3 SPEC-10 — instance invariance versus LOD reduction

R2 §7.10 required placement to be "identical across runs" while §5.2 permitted the allocator to reduce instance counts.
Both are right about different things and were written as if they were the same thing:

| Claim | What is invariant | What may change |
|---|---|---|
| **Placement invariance** | For a fixed seed, tile and budget, the positions, rotations and per-instance traits of placed organisms | Nothing. Bit-identical across runs and machines |
| **LOD reduction** | Which organisms exist and where | How many are submitted, per band, per frame |
| **Coverage claims** | The recorded cover and population (`cover[k]`, `plantTot[k]`) | Never inferred from instance counts |

Accounting rule: the recorder already captures submitted instances per frame. M3 must record **`submitted / planned` per
lineage per frame**, and an LOD reduction must be visible in that number rather than inferred from a smaller frame. A
reduction is not permitted on the selected subject, the followed lineage or the near band; elsewhere it must be explicit.

M3's coverage-invariance test is therefore restated: *placement* is identical under an identical budget; a *different*
budget changes what is submitted and must show up in the accounting. A test that compared submitted counts across two
different budgets and called the difference a determinism failure was wrong.

### 4.4 SPEC-08 to SPEC-10 consequence — one configuration, one owner (D-J)

Per D-J, the bands, importance hierarchy, density weighting and hysteresis live in **one documented configuration object**,
not in scattered module constants. Freebuff proposes the initial values and tunes the coefficients; the auditor reviews
the policy; Codex verifies behaviour under rendering load. The configuration's shape is part of the M2 specification:

```
pool = {
  ceilings: { high: {tris: 135000, calls: 48}, low: {tris: 88000, calls: 40} },
  floors:   { terrain, water, vegetationPerLineage, fungiPerForm, animals, effects },  // conditional reservations
  bands:    { near, mid, far },              // distances, in tile units
  weights:  { distance, coverage, importance, density },   // exponents and scales
  hysteresis: { releaseAt, minimumStep, settleFrames },
  rules:    { nearBandNoReduce: true, subjectPromotion: 'next-frame', billboards: 'far-only' }
}
```

---

## 5. Environmental authenticity, corrected

### 5.1 SPEC-11 — representative weather is not recorded weather

R2 §7.5 rendered rain when a cell's rain scalar exceeded a threshold, and §7.10.4 asserted weather "fidelity" as if an
event were recorded. It is not: `P.rain` is a climate scalar. Corrected vocabulary, which the UI, the card and
`EVIDENCE.md` must all use:

| Presentation | Status | Permitted claim |
|---|---|---|
| Rain when the climate scalar is high and `Tmean > 0`; snow when below freezing | **Representative, climate-derived** | "This is the weather this climate produces", never "it is raining now" |
| Cloud shadow from `P.cloud` | **Derived** | "A shadow for the cover this cell records" |
| River ribbon from `P.flow` | **Derived, cosmetic width** | Never surveyed geometry |
| Seasonal tint from `step_`/`seasonPhase` | **Derived from recorded season** | The recorded season, not an invented calendar |
| Anything driven by a recorded event | **Recorded** | The event, at the moment it is recorded |

Tests are restated accordingly: a dry cell shows no representative rain; a cold wet cell shows representative snow; cloud
shadow opacity tracks the recorded scalar monotonically. No test may assert that an unrecorded event occurred, and no test
may require rain *because* an annual total is non-zero.

### 5.2 SPEC-12 — no artificial differentiation

R2 §7.3 and §7.10.1 required all 16 biomes to be pairwise distinct by ΔE and each captured tile to show ≥3 height bands.
Both are mechanical thresholds that would reward exaggeration over truth. Corrected:

- **Biomes must differ where their recorded conditions differ materially.** The test compares a stated, small set of pairs
  whose climate or substrate genuinely diverge (e.g. desert against rainforest, ice against savanna), not all 120 pairs.
- **Similar environments may look similar.** Two temperate biomes with close temperature, moisture and substrate are
  permitted to share ground, rock and sky treatments. Forcing a difference invents information.
- **Flat terrain may look flat.** The ≥3-band requirement is withdrawn. What is required is that relief *where recorded* is
  visible: a tile with 400 m of relief shows it; a coastal plain shows a plain.
- The 16-tile sheet is retained as **illustration and review aid**, with per-tile recorded conditions printed on it, not as
  a pass/fail threshold.

---

## 6. SPEC-13 — both M2 and M3 are gated on final M1 acceptance

R2 §12 ended: "M2 is not gated on them: it adds arithmetic and two atmosphere shells, and does not touch the frame path
that the attribution concerns." **That sentence is withdrawn.** It was an unauthorized relaxation of a standing gate, and
the directive is right to name it.

Corrected position:

| Gate | Status |
|---|---|
| Functional rendering | Accepted |
| Desktop p99 | **Failed measurement** |
| Memory lifecycle | Unresolved |
| Runtime attribution | Pending |
| Full regression | Pending |
| **Final M1 acceptance** | **Withheld** |

- **All of M2–M6 remain gated on final M1 acceptance.** No milestone is exempt because it is "cheap" or "presentation
  only". Cost is not the test; acceptance is.
- **Attribution alone does not close a failed gate.** Either compliance is demonstrated by measurement against the
  requirement, or a **documented exception** is authorized by the director and recorded. "We know why it is slow" is a
  finding, not a pass.
- The five-condition performance foundation of R2 §12 remains as the *planning* gate for M3's technical content; it now
  sits **inside** the M1 acceptance gate rather than replacing it. Nothing in R2 §12 is deleted except its final sentence;
  it is demoted from "sufficient to proceed" to "necessary but not sufficient".

---

## 7. SPEC-14 — cross-reference defects

Two references point at the wrong question. Both are errors, not disagreements:

| Location | R2 text | Corrected |
|---|---|---|
| §4.1, `Animal ends` row (R2 line 161) | "…a correction, not a reversal of M1 **(see Q5)**" | **(see Q2)** — Q5 is the precision study; the alias is Q2 |
| §11.1, M4 sequencing note (R2 line 733) | "…it records that the dependency permits one **(Q4)**" | **(Q1)** — Q4 is the phenotype classification; sequencing is Q1 |

A full pass over R2's `Qn` references finds no other mismatch: §17.4's own table, §15 and §18 reference no question
numbers. R2's §11.1 parenthetical was also the only place where a *question about sequencing* was cited as if it were a
*decision*, which is why it read as though M4 had been reordered.

---

## 8. What this amendment leaves untouched

- R2's milestone technical approaches, evidence lists and reuse notes, except the clauses in §1.3.
- D-A…D-D: lakes deferred, globe/surface atmosphere split, 135k aggregate retained, M3 gated on an accepted performance
  foundation.
- The fidelity contract, the two-gate evidence policy, the C1 human silhouette gate, the no-new-simulation-fields rule, the
  2D fallback, the recorder contract and `FRAME_LIMITS`, and one implementation milestone at a time.
- M1's criteria, and the frozen SHA `2caed7592d12c417c87a0affb346bd037c8e2f56`.

---

## 9. Remaining limitations of this amendment

1. **It is a specification correction, not evidence.** Nothing here was rendered, measured or profiled. The four animal
   trait classifications rest on source reading of `sim.js` and `vis3d-surface-core.js`, not on observed output.
2. **The fungal height mapping is preserved, not justified.** R3 records that digestion raises the stalk and makes that
   mapping explicit and testable; it does not claim the mapping is biologically or artistically right.
3. **The ancestry seed is a design, not an implementation.** Whether sibling species actually read as related is a
   judgement only the C1 sheet can support, and it has not been made.
4. **Hash interaction is asserted, not proven.** §3.5 assumes descriptor appearance is not covered by the identity
   reference hash. That assumption should be checked before M4, and if it is wrong the derivation change needs its own
   decision.
5. **The pool arithmetic is unchanged and still unproven.** Conditional floors reduce what a barren tile spends; they do
   not establish that 135k is a safe operating point — the failed 55k-triangle measurement stands unexplained.
6. **D-I's study is arithmetic.** It measures no frame, uses no GPU, and cannot see a pixel. Its recommendation is
   conditional on parameters read from source; Codex's verification is outstanding and is the condition of D-I.
7. **The director's authority is unaffected.** Every ruling recorded here is the auditor's within delegated scope and
   remains subject to reversal by the project director.

**End of amendment. Prospective specification only; no implementation authority.**
