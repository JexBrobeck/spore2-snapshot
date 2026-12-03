# Technical validity and subjective assessment, kept apart

**Status:** specification only. Assignment item 9.

The laboratory produces two kinds of result that must never be merged into one verdict:

- **T — technical validity:** did this representation faithfully implement the declared organism, under the shared
  conditions, within a known cost?
- **S — subjective assessment:** does a person, looking at matched images, prefer one reading?

T can be decided by measurement and is not a matter of taste. S can only be decided by people and is not a matter
of fact. A representation can be technically perfect and ugly; it can be appealing and dishonest. Reporting "B won"
without saying which question was answered is the failure this document exists to prevent.

---

## 1. Why the separation matters here

The PLAYER-002 diagnosis is that R5's creatures read as assembled. The obvious response is a better-looking mesh.
But the observed failures include things a better mesh would not fix:

| Observed R5 failure | Is it a T failure? | Is it an S failure? |
|---|---|---|
| Visible steps between capsules | no — the descriptor is implemented | yes — reads as assembled |
| Biped's tiny head, thin arms | partly: proportions come from a 900 kg fixture with `headMul 1.3` | yes |
| Flyer's flat sheet wing | partly: 2-triangle membrane is a declared representation limit | yes |
| Hexapod framing too distant | no — a capture/framing defect | no |
| Fish's rectangular tail | partly — planform is 2 triangles | yes |
| Missing cast shadow / understory | no — a scene/lighting gap | yes |

If the lab reports only S, a director may commission geometry work to fix a framing defect. If it reports only T,
it may accept a technically valid creature nobody wants to look at. Both tables are required, side by side, with
different authors of the conclusion.

---

## 2. T — technical validity

### 2.1 What T answers

1. Does the representation implement the descriptor without inventing or losing a trait?
2. Does it keep the rig's articulation and attachment, within stated tolerances?
3. Is it deterministic and stable across phases and rebuilds?
4. Does it preserve scale, framing and contact at the shared anchor?
5. What does it cost — triangles, observables, draw calls, build and update time, memory?

### 2.2 How T is decided

Every check in [REPRESENTATION-INTERFACE.md](REPRESENTATION-INTERFACE.md) §6 produces a value and a verdict. T is
`valid` only when every `fail`-class check passes. A `warn` is a reported number, not a failure, and it stays
visible in the table.

```
T = { valid | invalid, checks: [{ id, value, tolerance, verdict, note }] }
```

No numeric aesthetic score is part of T. "Looks assembled" is not a T check; "visible surface gap at the shoulder
of 0.031 m" is.

### 2.3 T is authored by the builder, auditable by anyone

T results are produced by the lab and can be re-run: same build, same manifest, same checks, same values. A reviewer
who doubts a T claim can rerun it without asking the panel anything. That is the test of whether a claim belongs in
T.

### 2.4 Cost is T, not S

Cost belongs with validity because it is measurable and because the panel must not be asked to trade cost for
beauty without being shown both. The lab therefore:

- shows the S panel the images **without** cost, in randomized order, with representation names hidden;
- shows the cost table **after** the preference judgement is recorded;
- asks a separate, explicitly post-hoc question: "given this cost, would you keep this choice?" — and records it as
  a distinct answer, never folded into the preference.

---

## 3. S — subjective assessment

### 3.1 Scope

S answers, per fixture and per pair/triple of representations:

1. **Recognition:** which body plan is this? (asked without labels; scored correct/incorrect, not 1–7)
2. **Living quality:** which reads more as a living organism? (forced choice, plus "why" in the viewer's words)
3. **Anatomy fidelity:** which better matches the stated descriptor? (forced choice, plus what is wrong)
4. **Coherence:** which looks like it belongs in the same world? (forced choice, plus why)
5. **Appeal:** which would you want to see in the game? (forced choice, plus why)
6. **Cost trade-off:** asked only after cost is shown, recorded separately.

The protocol for wording, randomization, facilitation and non-leading behaviour is
[CLAUDE-EVALUATION-PROTOCOL.md](../PLAYER-002/CLAUDE-EVALUATION-PROTOCOL.md). This document does not restate it; it
adds only the laboratory-specific constraints below.

### 3.2 Laboratory constraints on S

| Constraint | Rule |
|---|---|
| Blind | representation id, name, triangle count and cost hidden until the judgement is recorded |
| Randomized | A/B/C order randomized per viewer per fixture; the order is recorded |
| Matched | only images from the same row (fixture, view, phase, light, quality) may be compared |
| Labelled failures | a technically invalid representation may be shown, but the viewer is told it failed a stated check **before** judging, so the judgement is informed |
| No leading frame | never "is the capsule bad?", never "which is the new one?" |
| Disclosed panel | number of viewers, their relation to the project, and prior exposure to R5 are reported |
| No population claim | 5–10 viewers is diagnostic; percentages are not population estimates |
| Free text kept | the "why" answers are quoted, not summarised into a score |

### 3.3 What S must not be used for

- To decide T. A popular representation that invents a trait is still invalid.
- To set a threshold. "7 of 10 preferred B" is not a pass criterion; there is no baseline yet.
- To price the work. Preference does not establish that a cost is affordable.
- To substitute for a playtest. These are still images and short loops in a laboratory, not gameplay.

---

## 4. Reporting

Two tables, one page, never one column.

**Table T (technical)**

| Fixture | Rep | Verdict | Weld (m) | Axis dev (m) | Appendages | Determinism | Contact Δ (m) | Tris | Observables | Build ms | Update ms |
|---|---|---|---|---|---|---|---|---|---|---|---|

**Table S (subjective)**

| Fixture | View | Question | n | A | B | C | Order | Notes (quoted) |
|---|---|---|---|---|---|---|---|---|

Rules:

- A row's T verdict is printed **before** its S columns, so a reader cannot see a preference without its validity.
- Invalid rows are in the table with `invalid` and the failed check named. They are not removed.
- Where S is silent (no viewers, or no matched pair), say "not assessed". Do not infer.
- A summary may say "B was preferred on living quality for 4 of 5 fixtures by 6 viewers, and was technically valid
  on all five". A summary may not say "B is better".
- "No clear preference" and "the representation did not matter at this framing" are valid, reportable outcomes.

---

## 5. The decision this feeds

The laboratory produces evidence. The Project Owner decides. The report should therefore end with:

1. What each representation is demonstrably good and bad at, in T terms.
2. What viewers consistently noticed, in S terms, with n and the exact questions.
3. What was not tested: native performance, gameplay, animation feel over time, accessibility, cost of authoring
   the next species, cost of maintaining three code paths.
4. The cost of each option as measured, and the cost that was not measured.
5. Open questions that a next increment would need to answer, whichever direction is chosen.

It must not end with a recommendation unless the Director asked for one. This package assumes evidence only.

---

## 6. Anti-patterns this document forbids

| Anti-pattern | Why it is forbidden |
|---|---|
| A single "quality score" combining cost and preference | hides the trade-off and lets a cheap bad option win |
| Showing only the shortlisted representation | selection bias; the control must always be present |
| Retouching a capture (contrast, crop, background) | the instrument must be uniform; crop is a camera setting, not a post step |
| Reporting the best frame per representation | cherry-picking; the manifest's fixed views are the sample |
| Calling a lab preference a player result | different population, different task, different stakes |
| Calling a technical pass an acceptance | T says the representation is honest, not that the project should adopt it |
| Letting the person who built a representation also judge it blind | they are not blind; record the conflict or exclude them from that judgement |

---

## 7. Open questions

1. Is Claude a viewer in S, an author of T, or both? The induction makes Claude the incoming Development Director;
   a director's preference is not a player result, and the report must say which role produced which judgement.
2. Should the panel see the R5 captures before the lab captures, to calibrate "assembled"? That risks anchoring.
   This package proposes no pre-exposure, and records prior exposure where it exists.
3. How many viewers are enough to report a preference without implying a population? The proposal reports n and the
   raw counts and refuses percentages above n < 5.
4. Should an invalid representation be shown to the panel at all? Showing it is honest; hiding it is a cleaner
   experiment with a less honest report. The proposal shows it, labelled.
