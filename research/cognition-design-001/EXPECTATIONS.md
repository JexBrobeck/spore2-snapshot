# Expectations, planted defects and rejection reasons

Every row below is produced by `known_answer_fixtures.py`. The file fails if an
expectation does not hold, and fails if a planted defect is not rejected for the
named reason. Codes are stable and are printed verbatim.

## Declared cases

| ID | Control | Expected outcome | Fails with |
|---|---|---|---|
| K1.always_left | explicit policy, no network | 1 of 2 correct, 0 abstentions, accuracy exactly 0.5 | `E-CEILING-02`..`04` |
| K1.always_right | explicit policy, no network | 1 of 2 correct, 0 abstentions, accuracy exactly 0.5 | `E-CEILING-02`..`04` |
| K1.zero_controller | all-zero network | 0 correct, 2 abstentions; abstention is not a choice | `E-CEILING-05`, `E-CEILING-06` |
| K1.latch_control | held-cue latch | 2 of 2 correct: the task is solvable, so the ceiling comes from missing information | `E-CEILING-07` |
| K2.parents | two parent networks | same task, roles stored in opposite slots, one locus differs; parents differ by more than 1e-3 | `E-CROSS-01` |
| K2.aligned | homology-aligned average | `W = [[1,0],[0,0.8]]`, `o = [1.5,-0.8]`; output strictly between the parents on `x=(0,t>0)` | `E-CROSS-02`, `E-CROSS-04` |
| K2.naive | positional average | `W = [[0.5,0.3],[0.5,0.5]]`, `o = [0.35,0.35]`; output outside the parent range on `x=(0,t>0)` | `E-CROSS-03`, `E-CROSS-05` |
| K2.intact_A | intact-parent inheritance | exact copy of parent A: identical output at every grid point, no tolerance | `E-CROSS-06` |
| K2.intact_B | intact-parent inheritance | exact copy of parent B: identical output at every grid point, no tolerance | `E-CROSS-06` |
| K3.reference | injured branch vs zeroed-source reference | identical output in every step and every cell (tolerance 1e-12) | `E-REF-01`, `E-REF-02` |
| K4.recovery | release of impairment | new activation above 0.1, equal to a network with no pre-injury history given the same inputs | `E-RESURRECT-01`, `E-RESURRECT-03`, `E-NEWACT-01` |
| K5.latch_demo | hand-set self-recurrence 2.0 | **demonstration only**: response holds at delay 1 and delay 64, within 5e-3, above 0.9 | `E-LATCH-01`, `E-LATCH-03`, `E-LATCH-02` |
| K5.decay | hand-set self-recurrence 0.9 | response at delay 1, abstention at delay 64, magnitude below 0.01 | `E-DECAY-01`..`03` |

The two parents are different networks, but the map between their hidden slots is
given. The fixture does not infer it, does not search for it, and does not claim
that any averaging rule improves on a parent. Intact inheritance is included to
show that the offspring can also be an unchanged parent.

## Planted defects

| ID | Implementation | What it does | Must be rejected with | Also shows |
|---|---|---|---|---|
| P1 | `hide` | ignores the integrity mask on the recurrent path, so a disabled cell keeps driving healthy cells and keeps its own activity | `E-LEAK-01` (output difference above 1e-3, recipient state difference above 1e-3) | the leak check discriminates at all |
| P2 | `restore` | destroys activity at emission like the accepted rule, but snapshots the pre-injury value and puts it back when the mask clears | `E-RESURRECT-02` (recovery output differs from the zero-history reference by more than 1e-3) | P2 passes the leak check (difference at most 1e-12), so the two checks catch different defects |

The run fails with `E-PLANT-NOT-CAUGHT` if a planted defect becomes invisible, and
with `E-PLANT-MISSING` if a planted defect is not exercised. A fixture that cannot
fail is not evidence.

## Acceptance rule of this file

One run passes when:

1. every declared expectation holds;
2. both planted defects are rejected for their own reason;
3. the accepted implementation matches the zeroed-source reference and does not
   resurrect lost activation.

Exit code 0 and `"status": "PASS"` mean exactly that, for the runtime recorded in
`provenance`.
