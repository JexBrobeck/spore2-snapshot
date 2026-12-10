# Recorded findings on the R1 fixture revision — DES-F01 to DES-F04

**Status: recorded, not corrected.** These are the findings of the AD-D023 disposition on the
AD-D019 delivery at `21cd7eb5c8ba82286702a934b3bb80cbfa44e50d`. The delivery is accepted as
contained research. No correction is implemented here, and none of the files below are changed.

The current results in `fixture-results.json` are preserved as historical evidence. The claim that
both planted failures are independently discriminating is **withdrawn**.

## DES-F01 — the recovery plant does not discriminate

`known_answer_fixtures.py` `run()` resets `prev_mask` between the injury sequence and the recovery
sequence. The `restore` plant therefore never observes the release transition, so the first
recovery output is the same for the planted and the accepted implementation:
`0.7599324386480043`. The plant also compares recovery output against the preceding quiet-period
output, not against the accepted implementation given identical recovery inputs. Its rejection
credit is not earned.

Future correction: run injury and recovery as one continuous sequence, or carry the mask
transition explicitly; compare planted against accepted recovery under identical inputs and state;
include a quiet release step before new stimulation.

## DES-F02 — the leakage plant changes two things at once

The `hide` plant ignores the mask both on the outgoing recurrence and on the current emission, so
it does not isolate the original R1 defect (a disabled node's current output stays zero while its
retained activity leaks). Future correction: isolate the leak, and add a healthy neuron whose
legitimate history must survive the injury.

## DES-F03 — the mutation-stream note contradicts its own rule

`MUTATION-STREAMS-R2.md` includes the architecture id in the derivation of the shared `ff` stream,
which contradicts matched shared draws. A six-node network also does not contain 138 active
feed-forward loci. Future correction: use deterministic proposal/locus keys that are independent
of architecture for shared loci, and architecture-specific keys only for additional parameters.

## DES-F04 — A00 equivalence is stated too narrowly

`A00-FEASIBILITY.md` requires equivalence only at full width H=8. It must also cover allocated H=8
with the active production prefixes 3/4/6/8, because the allocated width and the active prefix are
separate things. Separately, `traceSpan(12)` returns 5 numerically although H=12 is outside the
supported production architecture; the note must not present that as a defined production value.

## Effect on the delivery

No file in this package changes. `fixture-results.json`, `EXPECTATIONS.md` and
`known_answer_fixtures.py` stay as delivered and are read as historical. The R1c delivery is
unaffected: R1c is about execution accounting, evidence integrity, byte provenance and terminal
state, and it does not use these fixtures.
