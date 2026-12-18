# Duet's answers: minds, time, architecture, saving (SLICE-1)

Read against design/OWNER-DESIGN-001.md and the browser build as it stands (main 0028486, next/build-3 de0b5f10). Where I cite the old code it is
to say what already worked and what bit us, not to carry it over by default. BLUEPRINT-MINDS-AND-PEOPLES.md has the detail.

## Q9 The mind in the slice: agree, with one change

Agree that slice 1 has drives and memory, and that a task is the strongest unmet drive ("find water" when thirst leads). Change: keep a small
**evolved** steering network as the "how" layer from day one, inherited per lineage and shaped by selection, with no learning inside a life.
The browser build already has exactly this (14 senses, up to 8 hidden cells, turn and thrust; sim.js BRAIN, growMinds), it is tiny and
deterministic, and without it every creature that is not you needs hand-written steering, which we would throw away in slice 2. Learning
inside one life waits for slice 2 as proposed. Two additions the old brain lacks: senses for water and for "a place I remember", and a rule
that a task, once chosen, is kept until it is met, fails or a much stronger drive takes over (hysteresis), so creatures do not dither.
Memory is written as records with causes (what, where, when, which drive it moved), so "afraid of the river because her mother drowned there"
is read straight from the record and never worked out afterwards.

**Risk:** drives, memory and steering are three tunable things at once; the slice can look lifeless or chaotic for reasons that are hard to
separate. Show it early: a headless test where 100 creatures of one lineage must find water within a set time, with each layer switched off in turn.

## Q10 Time near you: replace the two-speed bubble with one clock and distance-based detail

Agree with the bubble of full detail and with summary steps outside it. Disagree with two clocks (real time inside, fast outside): two parts
of one planet at different dates have to be reconciled at every edge (a herd that walks out of the bubble arrives in the past or the future),
and the reconciliation is where bugs and save mismatches live. Instead: **one planet clock**. Inhabiting slows the whole planet to the
creature's pace; distance from you sets only how much detail is run, never what date it is. Fast time and evolution resume when you pull back.
The summary simulation stays the authority everywhere, inside the bubble too; bubble individuals are drawn from the summary populations
(as folk are drawn from households today) and write back only discrete events: births, deaths, kills, and the inhabited creature's own acts.
That keeps "watching never changes the future" true except through deliberate acts, which is the owner's rule.

**Risk:** a game that is real-time everywhere while you inhabit can feel slow on the god side. Show it early: time how long one creature life
takes in the slice and what the planet does in that span; if nothing visible happens, add a time-skip that pulls you out and back in.

## Q11 Simulation architecture: agree; no DOTS in slice 1

Agree: the simulation is plain C# in its own assembly with no UnityEngine reference (an asmdef with noEngineReferences, also buildable as a
.NET class library), deterministic from a seed, tested with dotnet test without the editor; Unity reads it and draws, and sends player acts
in as commands. Keep the data as arrays per field (cells by lineages, as the browser sim does) so a later move to Jobs and Burst is a rewrite
of loops, not of data. ECS/DOTS is **not** needed in slice 1: the summary sim is a few arrays and the bubble holds hundreds of creatures, not
tens of thousands. Bring in Jobs/Burst for the bubble's crowd and Entities Graphics for drawing herds when a test shows the frame budget
broken, likely slice 2 or 3. Randomness: counter-addressed streams per thing and purpose (the pattern of life/heredity.mjs word()), never
one shared stream whose draw order every system shifts; the browser build paid for that twice (builds 102 and 108 re-cut the reference hash).

**Risk:** floating-point results can differ between machines and between Burst and plain C#, which breaks determinism silently. Show it
early: a cross-machine test that runs the same seed on the owner's PC and in a cloud runner and compares a state hash every simulated year.

## Q12 Saving: agree, with three additions

Agree: a save from slice 1, a version number, an upgrade step per version and a test that every older save still loads (the browser build's
SAVE_VERSION and MIGRATIONS chain, which also refuses a save from a newer version rather than guessing). Additions:
1. **Make the save a galaxy file holding planets**, even with one planet in it. The owner wants endless space at launch; a format built for
   one planet would be broken the day a second one exists.
2. **Save only at step boundaries.** The browser build saves mid-year and needed a whole layer (_jd, t_slices) to resume exactly; we can
   simply finish the step first. Nothing drawn (bubble individuals, the look of creatures) is saved; only what changes the future is.
3. **Keep one real save from every released version as a test fixture**, plus a replay test: load at year N, run M years, and the state hash
   matches a run that never stopped. Name every field the hash leaves out, in one place.

**Risk:** the save format freezes our first guesses about what a creature or a planet is. Show it early: write the save before the second
system is added, so each new system has to add its own fields and upgrade step from the start.
