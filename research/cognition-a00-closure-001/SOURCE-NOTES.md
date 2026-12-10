# Source notes — worker and observation corrections

Read at `4dc39a8` (production) and `e6979ab` (R1c). These notes correct statements I made earlier.
No production rule is adopted here and no production file is changed.

## 1. `feedBack` proposes; `intervene` applies — my earlier statement was wrong

I wrote that `Patch.feedBack()` "applies a factor directly to `sp.cover[k]`". That is incorrect. The
source shows a proposal, and a separate application:

| Lines (`closeup.js`) | What happens |
|---|---|
| 699–700 | `feedBack()` starts, keeps tile memory |
| 703–707 | First call only stores a baseline (`fbC0`, `fbT0`) and returns `[]` |
| 708 | Returns `[]` if fewer than 20 ticks have passed |
| 709–736 | Computes lineage counts and a ratio; keeps only changes beyond `log(1.5)`; produces `{ name, sp, f }` |
| 737–744 | Zero-sum normalisation: computes `before`, `after`, `norm`, scales `o.f` |
| **745–747** | Comment "build 104: only proposed. The planet changes when you choose to intervene"; then `const pend = this.pending || (this.pending = {})` and `p.f = clamp(p.f * o.f, 0.7, 1.3)` |
| 752 | Returns `out.map(o => ({ name, f }))` — a report, not a mutation |
| **790–795** | `intervene(chosen)`: reads `this.pending`, computes a zero-sum `norm`, and only here writes `sp.cover[this.k] = …` |
| 804–811 | `this.pending = {}` and `pendingIdeas.clear()` after applying |
| 836 | A ledger entry records "the player chose to intervene" |

UI: `closeview.js:190` calls `patch.intervene(patch.selected)` from the Intervene button. So the
game already separates observation from application. The contract must keep that separation, and a
Worker or save boundary must treat `feedBack` as read-only with respect to the planet.

Consequence for my earlier W-F02 disposition: the "observational view" label for the close-up is not
just wrong about the stepper, it is also wrong about how it changes the planet. The correct
classification is: `Patch` is an autonomous authority (it steps individuals) whose influence on the
planet is a **proposal** that only an explicit intervention applies. `Roamer` remains a separate
autonomous stepper with no proposal path (`loop.js:33`).

## 2. `_half` and `_jd`: a source-proof obligation, not a production rule

Evidence at `e6979ab`:

- `_half` is set only at `sim.js:1387`, after `_jobStep()` returns, and deleted at `1388`.
- `_jobStep()` reads `_jd` at `1817` and assumes it exists while `_job` has work.
- `_jd` is created with `_job` at `1751` and cleared at `1830` and `1836`.
- `snapshot()` copies `_jd` at `2909`; `_half` is an ordinary field and is saved with the planet.
- `saves.js:266` validates the shape of `_jd` only when it is present. Nothing requires `_jd` when
  `_half` is set.

So the implication holds on the normal path but is not enforced. The obligation: a save or a Worker
boundary must **test** it and refuse a record with `_half` and no `_jd`, with a named reason. No
production rule is adopted here.

## 3. Roamer

`loop.js:33` steps `roamerOf(b.planet)` for every claimed planet, including while another view is
displayed. It is an autonomous stepper. It has no pending/proposal channel. It must not be folded
into the close-up, and neither may be paused by a view switch.

## 4. What this changes in the published packages

The worker dispositions in `research/sim-thread-feasibility-001` and the addendum in
`research/cognition-a00-001` both describe the close-up as authoritative because it "writes lineage
weights". The accurate statement is narrower: it steps individuals and proposes ground changes that
an explicit intervention applies; the lineage brain path (`intervene`, `cands`) is likewise applied
only on intervention. The correction is recorded here and is not retro-edited into the frozen
packages.
