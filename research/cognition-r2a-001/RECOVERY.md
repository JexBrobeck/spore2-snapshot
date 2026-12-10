# R2a — recovered experimental design

**Research only. Instrument validation. No training, no optimization, no superiority claim.**
Branch `research/cognition-r2a-001`, base `de7ba31eb2b5a4642b3dbd4a1467e3eaf33949f8`.

This file answers one question before any experiment is built: what did the accepted R2 design
already decide, and what is still open? Nothing here is a new proposal where the design already
speaks.

## 1. Sources recovered

| Source | Pin | What it supplies |
|---|---|---|
| `research/cognition-design-001/original/SPEC-COGNITION-R2-001-DRAFT.md` | `21cd7eb` (kept in the design package at `bc3868e`) | E01, the delayed-choice mechanism test, and acceptance items A01–A10 |
| `research/cognition-design-001/A00-FEASIBILITY.md` | `bc3868e` | the variable-width evaluator, the independent sensory contract, the trace span rule |
| `research/cognition-design-001/MUTATION-STREAMS-R2.md` | `bc3868e` | separated mutation streams for later R2b work |
| `research/cognition-design-001/EXPECTATIONS.md` | `bc3868e` | known-answer controls: always-left ceiling, zero controller, latch, decay |
| `AI-COLLABORATION/evidence/cognition-001/batch-001-abacus/partB/R2-DESIGN-AUDIT.md` | `c0dad11` | the sensory/width confound, the seven comparisons, the inconclusive list |
| `research/cognition-a00-001` (accepted implementation) | `de7ba31` | evaluator, registry, layout, observation contract, source-alteration loader |

## 2. Adopted task

E01, delayed forced choice, adopted as stated:

- a balanced left/right cue on a legitimate directional input;
- blank and distractor observations during the delay;
- delays of 1, 4, 16 and 64 steps;
- choice by the sign of the turn output; zero is an abstention, counted apart and never correct;
- initial state reset for every episode;
- at choice, all inputs except an explicitly allowed external trace are identical across paired
  histories;
- no movement, feedback, elapsed-time encoding of the cue, seed identity or other side channel.

R2a adds nothing to the task. It fixes the scale (256 trials per cell, exact 128/128 labels) and
makes the side-channel exclusions executable.

## 3. Adopted controls

| Control | Source | R2a realisation |
|---|---|---|
| always-left / always-right | `EXPECTATIONS.md` K1 | constant policies; accuracy exactly 0.5 on balanced labels |
| zero controller | `EXPECTATIONS.md` K1 | A00 `B0-8` with zero parameters; abstains |
| held-cue latch | `EXPECTATIONS.md` K1, K5 | A00 `B1-8`, two active cells, hand-set self-recurrence 2.0 |
| decay control | `EXPECTATIONS.md` K5 | the external trace decays at 0.9 per step and keeps its sign at 64 steps |
| recurrence-disabled control | R2 audit §2.1 | a stateless evaluator on the same delivered rows |
| external-memory arm | R2 audit §2.2 | `traceA` supplied at decision time under a declared contract |
| neither-memory arm | R2 audit §2.2 | `cue-absent`: no cue, no trace, balanced truths |
| paired no-trace observations | R2 spec A02 | the accepted `assertComparison` predicate, plus twin pairs |

The deliberate departure from the audit is the audit's own recommendation: the sensory contract is
fixed per condition, never derived from width, and the trace span is a declared constant.

## 4. Adopted information contracts

From the accepted A00 observation module, used unchanged:

- 14 ordered channels in the accepted order;
- the contract is data per condition (`no-trace`, `matched-solitary` with a 5 s trace span);
- calls and remembered ground are masked off in both contracts, so `groundA`/`groundR` cannot leak
  the goal, which was the audit's finding about the old memory task;
- a paired comparison declares its purpose: `architecture-matched` needs equal observations and
  equal truths, `no-information-control` needs equal observations and balanced opposite truths,
  with a declared ceiling of 0.5.

## 5. Unresolved design decisions

These are open, declared, and not decided here.

| ID | Open question | Why it is not decided in R2a |
|---|---|---|
| D-1 | Which budget R2b equalises: parameters, mutated weights, evaluations or wall-clock | R2a runs no training, so no budget is spent |
| D-2 | Whether the external trace belongs to the legacy baseline or is a treatment | Both arms exist here; the choice is an R2b protocol decision |
| D-3 | Confirmatory seed registration and the steward's manifest | R2a uses one declared protocol seed for fixtures only |
| D-4 | The R2b matrix: which of the seven comparisons are confirmatory | R2a validates the instrument for E01 only |
| D-5 | How R6 and F12 enter after the width/sensory confound | R2a fixes one contract for all arms and does not add widths |
| D-6 | The statistical plan: paired deltas by optimizer start, cluster bootstrap | R2a reports deterministic counts, not estimates |
| D-7 | Whether a hand-set latch is admissible as a positive control in R2b | R2a uses it as a mechanism control and labels it as one |
| D-8 | Evaluation-order invariance and genome/state storage | R2a stores no genomes; it validates the task |

## 6. What this recovery does not do

It does not reopen R1, R1a, R1b, A00 or the design package. It changes no accepted file, and it
claims nothing about which architecture is better.
