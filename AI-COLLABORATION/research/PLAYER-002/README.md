# PLAYER-002 — Artistic direction and player-experience polish research

**Status:** research and preparation only. Documentation-only branch; not merged, not accepted, and not an
implementation authorization. R5 remains frozen and unaccepted.

**Baseline:** canonical `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.

**Evidence branches inspected:**

| Area | Branch / pin | Role |
|---|---|---|
| Canonical game and UI | `main` `5011a3c` | shipped 2D game, frame, panels, renderer |
| Fauna R5 | `wp-03c-r5` `18b5653d` | procedural anatomy, rig, live fixtures, six captures |
| M4 planetary immersion | `visual-005-m4-planetary-immersion` `188a4964` | earlier globe/surface look |
| M5 living planet | `visual-006-m5-living-planet` `13f407c` | best current globe/surface presentation evidence |
| M6 terrain | `m6-spike-2` `82c33dd8`; terrain R3.1 `m6-edge-01-continuity` `d08d5b1` | streamed landscape evidence |
| Living-surface pass | `aod-001/surfaces` `eefd5fe` (WP-01) | derived terrain palette, wet shore, fog and water ripple; before/after captures |
| Living Atlas interface | `visual-005-living-atlas-interface` `810af9c3` | atlas rail, trail, armed-tool notice |

The R5 branch is an isolated successor to R4. Nothing in this branch changes it, begins R6, or treats any R5
visual result as accepted. The six R5 captures were opened and inspected for this research; their page gate
results are not an auditor's acceptance.

---

## 1. What this package answers

The Director asked for a source-grounded proposal covering creature rendering, flora and fungi, landscape
quality, three candidate art directions, interface consistency, player-experience limits, a comparison
laboratory and a protocol for Claude. The package deliberately separates:

- **existing functionality** — code and captures in the repository;
- **proposed improvement** — an actionable change, not implemented here;
- **speculative future feature** — a design target that needs its own authority and dependencies.

No production code, merge, reference recut, save-schema change or acceptance decision is made.

---

## 2. Principal findings

1. **The fauna resembles assembled primitives because it is assembled primitives.** `fauna-body.js` turns a
   skeleton into a list of body, neck, head, muzzle, eye, foot, tail-tip and membrane parts; the renderer draws
   each part as a scaled, low-poly ellipsoid (`THREE.SphereGeometry(1, 6, 4)`, 36 triangles) or a two-triangle
   membrane. The rig is hierarchical and articulated, but there is no continuous surface and no skin weight.
   The R5 captures show the consequence directly: a blocky quadruped, a blimp-like fish, and a biped that reads
   as a stack of capsules. This is a representation choice, not a failure of the anatomy generator.

2. **The repository already contains much richer procedural biology than the default landscape shows.** The
   flora module has a pipe-model tree generator, phyllotaxis, ten morphology descriptors, enforced triangle
   budgets and separate wood/leaf geometry. The fungal module has five fruiting-body kinds, growth as a
   parameter, three detail levels and recorded/derived provenance. But the default `spike2/live` page draws a
   **crown vocabulary** of cones, cylinders and icosahedra; the pipe-model flora and detailed fungi are opt-in
   (`?flora=1`, `?fungi=1`). The gap is partly a presentation-default problem, not only a modelling problem.

3. **The strongest planetary image is the M5 globe; the weakest is the walked surface.** The M5 globe has
   interpolated coastlines, shelf/deep water, relief, softened cloud and a coherent limb. The M5, M6 and
   AOD-001 surface captures show flat colour fields, repeated umbrella/cone trees, oversized fungi, no visible
   cast shadows, little understory and weak ground contact. AOD-001's derived palette improves the open dry
   ground but is nearly invisible in the fully vegetated forest; it does not fix contact, canopy silhouette or
   relief. The world still reads as a diorama of props rather than a habitat.

4. **The largest perceived gains are not polygon-count gains.** Silhouette continuity, contact shadows and
   ambient occlusion, ground cover and understory, water-edge treatment, atmospheric depth and consistent
   scale cues will change the read more than doubling triangle counts on the same shapes.

5. **Scale continuity is an artistic problem as well as an engineering one.** The M5 globe-to-ground transition
   is a cut between representations joined by heading and light, not a morph. The surface convention is
   metre-scale while the globe is stylised; the interface and art direction must say so rather than imply a
   physically seamless zoom.

6. **The interface has a strong visual identity but too many competing shells.** Canonical typography (Chakra
   Petch / IBM Plex Sans), amber accent and light/dark tokens are coherent. The Living Atlas adds useful time
   authority and a location trail, but the canonical page still carries three layers of controls, 17
   equal-weight layers and duplicated tabs. The experimental spike HUDs use a different font stack, accent and
   density. A small token-and-component system can unify them without redesigning production pages now.

7. **The player-experience gap is mostly information visibility, not missing simulation.** Lineage ranges,
   ancestry, ecological roles, long history and intervention consequences exist as data or text but are weakly
   expressed on the world. Several high-impact corrections are pure UI or copy; others depend on M6, stable
   identity, or save/journal work.

---

## 3. Document map

| Document | Question it answers |
|---|---|
| [CREATURE-RENDERING-ALTERNATIVES.md](CREATURE-RENDERING-ALTERNATIVES.md) | Why the animals look assembled; which geometry, rigging and LOD approaches fit the records and budgets; what to preserve in R5 |
| [FLORA-AND-FUNGI-VISUAL-REVIEW.md](FLORA-AND-FUNGI-VISUAL-REVIEW.md) | What the crown, pipe-model and fungal systems already do; how to improve branching, canopy, bark, roots, fruiting bodies and differentiation |
| [PLANETARY-LANDSCAPE-REVIEW.md](PLANETARY-LANDSCAPE-REVIEW.md) | What M4, M5 and M6 actually show; the highest-leverage changes for a world that feels inhabited |
| [ARTISTIC-DIRECTION-CANDIDATES.md](ARTISTIC-DIRECTION-CANDIDATES.md) | Three distinct directions with identity, materials, lighting, UI, procedural fit, cost and limitations |
| [INTERFACE-DESIGN-SYSTEM.md](INTERFACE-DESIGN-SYSTEM.md) | Interface inconsistencies and a small reusable system, without redesigning production |
| [PLAYER-EXPERIENCE-REGISTER.md](PLAYER-EXPERIENCE-REGISTER.md) | Consequential player-facing limitations across ten activities, classified and sequenced |
| [VISUAL-COMPARISON-LAB-PROPOSAL.md](VISUAL-COMPARISON-LAB-PROPOSAL.md) | An isolated, matched comparison laboratory for geometry approaches; not implemented |
| [CLAUDE-EVALUATION-PROTOCOL.md](CLAUDE-EVALUATION-PROTOCOL.md) | A neutral comparative protocol for Claude's induction |

---

## 4. Evidence inspected

### 4.1 Creature captures

All six were opened at native resolution. Their own README records the page gate as `qualified` with coverage
1.0; that gate only says the subject is unobstructed, not that the anatomy is accepted.

| Capture | What is visible |
|---|---|
| `wp-03c-r5:evidence/r5/r5-quadruped-zero.png` | Four legs, neck, head and tail are distinguishable, but the torso and limbs are faceted blocks with hard separations. |
| `wp-03c-r5:evidence/r5/r5-worm-coast.png` | A continuous tapered axial body in water; legible as a limbless animal. The most successful of the six. |
| `wp-03c-r5:evidence/r5/r5-fish-coast.png` | A dark faceted body with a rectangular tail fin and a separate snout block; not a living fish. |
| `wp-03c-r5:evidence/r5/r5-biped-zero.png` | A vertical stack of torso masses on two thin legs; arms and neck are not readable. |
| `wp-03c-r5:evidence/r5/r5-hexapod-zero.png` | Six legs visible, but the body is a small lump and the framing is distant. |
| `wp-03c-r5:evidence/r5/r5-flyer-zero.png` | One wing is a flat sheet, the other a stick; the body does not read as a flying animal. |

The R5 README's verdicts are consistent with the images: quadruped and worm legible; fish partial; biped,
hexapod and flyer failed as living forms. Preserve that judgement rather than relabelling it.

### 4.2 Landscape, interface and runtime evidence

- `wp-03c-r5:AI-COLLABORATION/renders/visual-005-m4-preview/m4-surface-1400.png`
- `wp-03c-r5:AI-COLLABORATION/renders/visual-006-m5-preview/m5-globe-1400.png`
- `wp-03c-r5:AI-COLLABORATION/renders/visual-006-m5-preview/m5-surface-1400.png`
- `wp-03c-r5:AI-COLLABORATION/renders/m6-spike2/r2-5/live/c1-forest-interior.png`
- `origin/aod-001/surfaces:AI-COLLABORATION/renders/aod-001/wp01-surfaces/before-desktop-forest.png`
- `origin/aod-001/surfaces:AI-COLLABORATION/renders/aod-001/wp01-surfaces/after-desktop-forest.png`
- `origin/aod-001/surfaces:AI-COLLABORATION/renders/aod-001/wp01-surfaces/after-zero.png`
- `origin/aod-001/surfaces:AI-COLLABORATION/renders/aod-001/wp01-surfaces/after-fungus.png`
- `origin/aod-001/surfaces:AI-COLLABORATION/renders/aod-001/wp01-surfaces/after-phone-forest.png`
- `origin/visual-005-living-atlas-interface:AI-COLLABORATION/renders/visual-005/r3/r3-desktop.png`
- `origin/visual-005-living-atlas-interface:AI-COLLABORATION/renders/visual-005/r3/r3-phone.png`
- `wp-03c-r5:docs/screens/ui-002/fate-desktop-1400x850.png`
- `wp-03c-r5:docs/screens/ui-003/lost-lines-phone-400x850.png`
- `wp-03c-r5:evidence/r5/r5-runtime.json`

The M6 capture reports `332.1 ms` frame time in a `pace=90` diagnostic capture at 103 draw calls and 6,098
triangles. That is a diagnostic frame, not a native performance measurement; it is used here only as evidence
that the page was heavy enough to present slowly in that environment.

No new browser qualification, page gate, playtest or production capture was run for PLAYER-002. This is a
source-and-existing-evidence study.

---

## 5. Reading rules for this package

- The R5 fauna, M4/M5/M6 branches and Living Atlas branch are **experimental and unmerged**. Their presence is
  not evidence of production integration or acceptance.
- A screenshot shows one state at one viewport and one fixture. It does not establish frame rate, native
  performance, accessibility or player comprehension.
- "Derived", "presentation" and "generated" are used in the repository's sense: a deterministic visual choice
  made from recorded inputs, not a new simulation fact.
- Proposed thresholds in this package are research targets for review. They are not gate-policy changes.
- The absence of a feature is not a defect unless the current product claims it exists.

---

## 6. Package acceptance, dependencies and open questions

**What would make this package useful**

- All nine documents exist and cross-link; the claims trace to a named branch, file or capture.
- Existing functionality, proposed improvement and speculative future feature are distinguishable in every
  document.
- No candidate art direction is selected; the owner has a comparison method and explicit falsifiers.
- The proposed criteria can be checked by a future page gate, playtest or matched capture, not only by
  opinion.
- No production code, merge, recut, schema change or acceptance is claimed.

**Package-level dependencies**

- A target hardware tier for any performance claim; the current evidence is cloud/diagnostic only.
- An authorized comparison-lab run with matched fixtures, lighting, camera and motion.
- A neutral Claude session using the protocol, with the current build and candidates presented without a
  preferred answer.
- Stable identity/history/terrain contracts before lineage lenses, timelines or settlement links are built.
- A human decision on the art direction and on the acceptable scale transition.

**Open questions for the Director**

1. Is the priority wonder, legibility or composed depth? The three candidates optimize different promises.
2. Which device tier is the real constraint?
3. How much authored content can the project sustain?
4. Is a seamless scale transition required, or is an explicit staged transition acceptable?
5. Which player-experience gap should be addressed first: seeing lineage/ecology, understanding history, or
   returning to a thread?

The final artistic direction is the project owner's decision, informed by Claude and by the comparisons this
package proposes. Nothing here selects it in advance.
