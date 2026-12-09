# C0 — source inventory of the current brain

Build: `4dc39a828d4179ed114985a6391d5a3d6cd37180` (main). Every line number below is from that build.

## 1. The shape of the thing

| item | value | where |
| --- | --- | --- |
| senses (inputs) | 14 | `sim.js:413` `SENSES` |
| hidden slots | 8 (`NH`) | `sim.js:429` `BRAIN` |
| outputs | 2 (`NO`): turn (-1..1), thrust (0..1) | `sim.js:429`, `sim.js:450` |
| weights | 138 = 14×8 + 8 + 8×2 + 2 | `sim.js:430` |
| layout | `h*NI+i` (in→hidden), `NI*NH+h` (hidden bias), `NI*NH+NH+o*NH+h` (hidden→out), `NW-2`, `NW-1` (output biases) | `sim.js:450-468`, `sim.js:663-690` |
| active prefix | `nh` ∈ {3, 4, 6, 8} from the body plan's brain level | `sim.js:334-338`, `sim.js:2241` |
| sense gating | `brainLevel(nh)` → `senseMask(nh, soc)`: level 1 adds calls (needs `soc > 0`), level 2 adds traces, level 3 adds remembered ground | `sim.js:431-441` |
| trace span | 5 s at `nh = 8`, else 2 s | `sim.js:442` |
| activation | hidden `tanh`, out0 `tanh`, out1 logistic | `sim.js:456`, `sim.js:466-467` |
| output sum | over all `NH` slots (inactive slots are zeroed) | `sim.js:462-465` |

## 2. Consumers

### 2.1 `sim.js` — owner

| consumer | line | what it reads or writes |
| --- | --- | --- |
| `brainRun(w, inp, nh)` | 450 | the evaluator (evaluator #1) |
| `brainTrial(w, nh, carn, seed0, soc, env)` | 473 | the fitness trial; writes the 14 senses by index and reads the 2 outputs; 7 kinds of day × 3, 160 steps, 0.1 s |
| `brainMind(w, nh, carn, soc, env)` | 648 | brain score against bare instinct |
| `brainTemplate(noise, P, carn, cells)` | 663 | the starting weights (three instincts, plus a weak instinct for each added cell); uses `P.rand()` |
| `widenBrain(old)` | 695 | old 8-sense brains laid out for 14 |
| `sp.brain = …` (descent) | 2241 | copy of the parent's brain, widened |
| new cells on a bigger brain | 2242-2251 | template values plus `gauss(this) * 0.05` |
| load | 2931-2932 | widens a saved brain of the wrong length |
| `evolveLineage` | 3628-3670 | mutation (30 % per weight, sd), `brainTrial` twice (day + fixed day 777), accept if `v > cur + 0.3`, then `brainMind` |
| `mindMean`, `hunterMind` | 3671-3685 | planet-level averages of `sp.mind` |
| `animalTraits` | 365-386 | exposes `nh` and `wits` before an animal exists |

The evaluator is **not exported**: `sim.js:5243-5277` lists `senseMask`, `traceSpan`, `brainLevel`, `widenBrain`, `brainTemplate`, `brainTrial`, `brainMind`, `BRAIN`, `SENSES`, but not `brainRun`.

### 2.2 The other evaluators (the same maths, written again)

| file | function | notes |
| --- | --- | --- |
| `closeup.js:113` | `think(w, inp, out, nh)` | own `Float64Array` scratch `_h` (`closeup.js:105`), writes into a caller buffer, has a `TREAT` hook (`closeup.js:106-111`) |
| `persons.js:65` | `forward(w, inp, nh)` | own scratch `_h` (`persons.js:62`), returns a fresh array |

### 2.3 Readers of the weight layout (not evaluators)

| file | line | what it reads |
| --- | --- | --- |
| `mind.js:14` | `gains(w, nh)` | weights directly: `w[NI*NH+NH+o*NH+h]` × `w[h*NI+i]`; senses 1, 3, 0, 2, 6, 5, 4 |
| `mind.js:24` | `temperament(brain, lineageBrain, nh)` | compares an individual with its lineage |
| `persons.js:81` | `readNet(w, inp, nh)` | shows one sense at a time, groups `GROUPS` (pairs of sense indices) |
| `persons.js:101` | `SI` map | `foodR:1, threatR:3, energy:4, kinR:6, bias:7, traceR:9, callR:11, groundR:13` |
| `closeview.js:116, 125-135` | draws the live network | `NI`, `NH`, `NW` offsets |
| `closeup.js:133` | `senseList(m)` | reads `m[10]`, `m[8]`, `m[12]` |

### 2.4 Behaviour, speech and history consumers

| file | line | what it uses |
| --- | --- | --- |
| `closeup.js:211-212` | copies a person's brain into an animal (`a.brain = Float32Array.from(p.brain)`) |
| `closeup.js:223` | a followed life's brain becomes the animal's brain |
| `closeup.js:278-281` | child brain: parent's, with 10 % of connections changed (`gauss * 0.2`) |
| `closeup.js:344, 348` | `a.mask = senseMask(a.nh, sp.social)`; call cooldown |
| `persons.js:115, 275` | a person's brain is its kind's `sp.brain`; `nh` from the kind |
| `speech.js:36-38, 69, 155` | `Mind.gains` on the animal and its kind; `Mind.temperament` |
| `society.js:471-479` | boldness for raids from `temperament(...).traits` |
| `ui.js:131, 335-336` | mind value, temperament phrase, "their network now" |
| `lives.js:39-48, 66` | a life stores a brain as **rounded to 4 decimals** (`Array.from(brain, v => Math.round(v * 10000) / 10000)`) |
| `goals.js:29` | a goal checks `a.L.brain >= 3` |

### 2.5 Serialization

- The brain travels as part of the animal record (`sp.brain`, a `Float32Array`); `saves.js` has **no** brain code of its own.
- On load, `sim.js:2931-2932` widens a brain whose length is not `NW`.
- A life stores a rounded copy (`lives.js:48`).
- A close-up patch replaces an animal's brain with a person's (`closeup.js:212`).

## 3. Where the architecture is duplicated

1. **The forward pass is written three times** (`sim.js:450`, `closeup.js:113`, `persons.js:65`) with two different scratch strategies and two different return styles.
2. **The weight layout is open-coded in five files** (`sim.js`, `closeup.js`, `persons.js`, `mind.js`, `closeview.js`), with the same `h*NI+i` and `NI*NH+NH+o*NH+h` arithmetic in each.
3. **The sense indices are hard-coded numbers** in `brainTrial` (0..13), in `persons.js:101` (`SI`), and in `persons.js:77` (`GROUPS`).
4. **Brain copying happens at four places** (`sim.js:2241`, `closeup.js:212`, `closeup.js:223`, `persons.js:115`) with three different rules (copy, replace, reuse the kind's brain).
5. **Two mutation rules exist**: the lineage's (`sim.js:3654-3657`) and the close-up child's (`closeup.js:281`), with different rates and sizes.
6. **Serialization is implicit**: the animal record carries the array; one other consumer rounds it (`lives.js:48`); the loader has a length-based repair.
7. **`nh` means two things at once**: a prefix of active nodes and a gate on senses (`senseMask`) and on the memory span (`traceSpan`).

## 4. Compatibility boundaries this spike keeps

1. `NI = 14`, `NH = 8`, `NO = 2`, `NW = 138`, and the exact offset arithmetic: B0 keeps them unchanged, and its output is compared bit for bit with the product evaluator.
2. `nh` stays a prefix of active nodes, and keeps its sense meaning: the spike does not shrink `nh` to simulate a lesion.
3. The brain stays a copy on descent: a lesion is an individual mask, not a genome edit.
4. No runtime state inside the genome: hidden state is passed in and returned.
5. No new global randomness: every run is seeded explicitly; the evaluators draw no random numbers at all.
6. The save format is untouched: the spike never writes an animal record, and B1 is not proposed for the save.
7. `brainRock` (the deposits cache) is out of scope for this spike; see `S-10-D303-SUPPLEMENT.md`.

## 5. Gaps found on the way (not fixed here)

- The evaluator is not exported, so any external user has to copy it. This spike extracts the source text at run time and fails if it changed.
- Three copies of the same maths can drift apart without a test. There is no test that compares `sim.js`, `closeup.js` and `persons.js` forward passes.
- `lives.js:48` rounds a brain to 4 decimals before storing it, which is a second, lossy serialization of inherited weights.
