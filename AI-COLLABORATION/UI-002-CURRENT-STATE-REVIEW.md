# UI-002 — current state of the game against the roadmap, and one bounded next target

Written 2026-11-30 against `6e8090e`. This is a review, not a change: nothing was modified to produce it, and no scope is
claimed beyond what the tree and the stored results show.

---

## 1. Where the code actually is

- The source is **build 108** (build tags up to `108` in `sim.js`, `saves.js`, `society.js`, `chronicle.js`), plus the
  death archive accepted at `b7f9236`. `REVIEW-BRIEF.md` describes **build 60** and says so in its own header; it is a
  statement of intent, not of current behaviour.
- `index.html` is one file again (the build-60 split into nine parts has been rejoined as modules: `game.js`, `frame.js`,
  `mapui.js`, `insight.js`, `chronicle.js`, `goals.js`, `lab.js`, `closeview.js`, …), and `tests/t_loadorder.js` still
  enforces the load contract over it.
- `SAVE_VERSION` is `2`; the death archive is an optional field on the planet.

## 2. The Foundations leap (builds 52–60): what is still true

Each milestone is checked by the artefact it was supposed to leave behind, not by a build number.

| Build | Claim | Evidence in the tree | Gate recorded |
| --- | --- | --- | --- |
| 52 | fixed-step clock, watching never changes the future | `clock.js`; `STEPS_PER_YEAR = 48` (`sim.js:10`); `t_determinism` green today | 60 |
| 53 | portable saves, versioned, refusals before touching anything | `saves.js`, `MIGRATIONS`, `checkGame`; `t_saves_model` 15 green today | 60 |
| 54 | test suite, Lab, tiers, stored results | `tests/run.js`, `lab.js`, `tests/results/` | 60 |
| 55 | reference planets with expected ranges written first | `tests/ref_planets.js` | 60 |
| 56 | switch-off experiments | `tests/knockouts.js`, `tests/results/60-knockouts*.json` | 60 |
| 57 | sliced year, ground caches, phone benchmark | `sim.js` `_job`/`_jd`, `tests/results/57-bench-phone-cpu4.json` | 57 |
| 58 | story strip, Why?, ground taps | `story.js`, `insight.js` (`why`, `tech`, `kin`), `closeview.js` | 60 |
| 59 | optional goals, Lab experiments | `goals.js`, `lab.js` | 60 |
| 60 | page split with contracts, code map, load-order check | `docs/how-it-connects.md`, `tests/t_loadorder.js`, `t_loadorder` green today | 60 |

**All nine are present.** None has been withdrawn.

## 3. The position finding that matters

`tests/results/` stops at **build 60**. Builds 61–108 — the deep-time clock, close-up observation and intervention
(builds 104–105), the audit fixes (build 108) and now the death archive — have **no stored gate results at all**. That is
the real gap: not that the foundation is unsound, but that "is this build ready" has had no recorded answer for 48 builds.

What has been measured **in this environment, today**:

| Suite | Result |
| --- | --- |
| `t_tomb` (the archive) | 43 checks green |
| `t_saves_model` | 15 green |
| `t_determinism` | 5 green |
| `t_lineage` | 19 green |
| `t_shape` | 13 green (run earlier in this session) |

What has **not** been measured here: the **page** gates (26 browser tests, phone 400×850 and desktop 1400×850). Local
Chromium segfaults on the game page in this VM, and the cloud browser has no timing harness — so the phone/desktop gate
that the roadmap treats as the readiness test cannot be produced from here. Any claim about the UI's readiness is therefore
**unverified by measurement**, and I will not make one.

## 4. What a player can see now

| Panel | Module | What it answers |
| --- | --- | --- |
| Lineages: plants, fungi and animals (`index.html:332`) | `insight.js` | who exists now, how much of the world each holds |
| Chronicle (`index.html:352`) | `chronicle.js` | the world's history as a book, including the line the player marked (build 108) |
| History scrubber (`index.html:354`) | `insight.js` `series`/`sample` | what changed over time |
| Why? feed | `insight.js` `why` | what happened lately and the reason recorded for it |
| Skill tree / spread | `insight.js` `tech`, `spread` | what a people knows, what blocks the rest, who else has it |
| Close-up and ground view | `closeview.js`, `ground.js` | what is happening here, at this place |
| Goals, Lab | `goals.js`, `lab.js` | optional aims and the experiment bench |

Two gaps stand out against "what is happening / why / what changed":

1. **A lineage's fate is not shown.** The Lineages panel lists the living. Nothing tells a player that a line *died*, that
   its death record is *held*, or that it *cannot be known* — which is precisely what the accepted archive now records.
2. **The Evolution lens exists only as a prototype.** `prototype/lens.html` + `lens.js` + `extract.js` draw four views of one
   extracted fixture and are **connected to nothing**; the lens needs `histShape`, which is not implemented.

## 5. Models: state and caution

The simulation modules are present and tested (climate, ice and sea, plants, fungi, animals with brains, peoples, towns,
realms, wars, disease, language, culture). Post-60 work is where the audit fixes and the deep-time clock live.

Two build-60 claims are **unverified today**, and I am flagging rather than repeating them:

- `society.year` ≈ 125 ms and one brain update ≈ 83 ms on a slow phone — that measurement predates 48 builds of change.
- The knockout results are from build 60; the system interactions they measured have since changed.

No model work is proposed below, because no evidence in front of me shows a model need stronger than the UI gap.

---

## 6. Recommended next target — one, bounded

**Give the Lineages panel a past: show what became of a lineage, from the death archive.**

Scope (one authorised step):

- `insight.js`: one new function, `fate(P, id)`, returning data only — `alive` / `dead with record held` / `dead with record
  lost` / `unknown, because something was lost` / `never recorded`, plus the chain entry (name, kind, born, died, parent
  name) when held. No DOM.
- `index.html`: the existing Lineages panel gains a "what became of" block for a selected or marked lineage; the parent runs
  on the marked line already shown in the Chronicle.
- `tests/t_lineage_fate.js`: the five states on a constructed world, each rendered sentence asserted against the
  specification's wording (`UI-001-P2-SPEC-FINAL.md` §8), plus "a living lineage is never shown as evicted".
- No simulation change, no RNG, no save-format change, no `histShape`, no lens.

Why this one:

- It is the **only** UI work that needs nothing unimplemented: the archive is frozen and sufficient, and the panel already
  exists. The lens, by contrast, is blocked on `histShape`.
- It converts the accepted archive from a tested data structure into something a player can read — the product value the
  archive was built for, and the cheapest honest way to prove it was worth building.
- It is bounded: one function, one panel block, one test file, and every sentence it prints already has an agreed wording.

What it deliberately does **not** do: draw history charts (needs `histShape`), change classification for living lineages,
add any counter or validation, or touch the archive's frozen code.

**Acceptance for the step:** `t_lineage_fate` green; `t_lineage`, `t_tomb`, `t_loadorder`, `t_saves_model` still green;
`t_loadorder` still passes with the new module wiring; and — because I cannot run it here — the **page gate must be run by
someone with a browser** before this is called ready. That last line is the honest limit of this environment, not a caveat
about the work.

## 7. What the director must decide

1. **Approve the target** (§6) or name a different one. If the answer is the lens, `histShape` must be authorised first, and
   that is a version decision, not a UI one.
2. **Decide how gates get recorded from now on.** Without a browser here, page gates cannot be produced in this
   environment; either Claude/playtesting supplies them, or the build-ready claim narrows to model gates only.
3. **Say whether the unreconciled 61–108 gate history is to be reconstructed** (re-run `--full` model tier and store it as
   build 108) or accepted as unrecorded.
