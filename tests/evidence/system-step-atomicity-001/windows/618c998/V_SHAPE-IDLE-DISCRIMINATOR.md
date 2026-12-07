# `v_shape` idle-host discriminator — AUD-D243 Rule A / DIR-D250 / DIR-D251

**Purpose:** AUD-D243 Rule A says a shared failure counts as pre-existing only when its mechanism is identified **and** the affected requirement passes in a **discriminating run on an idle host**. This packet is that discriminating run.

**Question:** is the `v_shape` frame-budget failure an SSA regression, or a pre-existing property of the suite on this host?

**Answer: pre-existing. It reproduces on `main 6e59313` at the same rate and by the same mechanism, and there is no SSA-specific regression.**

**Pins:** `618c998` (`abacus/ssa-windows-618c998` @ `7093bcf`) and `main` `6e59313` (`6e59313116a9a3b4019eb380e5264342baed78bc`).
**Assertion:** `Town view draws within budget with ruins and a composed work — expected p90 < 40 ms a frame` (frame wait). Pass threshold is **p90 < 40 ms**; the verdict is decided by p90 alone.

---

## 1. Was the host actually quiet?

The Owner quieted the host for the window. Measured, not assumed:

| Block | Pin | Width | CPU before | CPU across the block | Free RAM | Process snapshot |
|---|---|---|---|---|---|---|
| A | `618c998` | 1400×850 | **52 %** | 34 · 63 · 52 · 26 · 22 | 6227 MB | 15 chrome, 8 AbacusBot, 6 Freebuff |
| B | `main` | 1400×850 | **18 %** | 17 · 27 · 21 · 23 · 16 | 8442 MB | **no chrome, no Freebuff** in the top ten |
| C | `main` | 430×932 | 18 % | — | — | — |
| D | `618c998` | 430×932 | — | — | — | — |

**The host was genuinely quiet during Block B** (16–27 % load, Freebuff and chrome gone). **Block A was quieter than the 59–70 % of the `81b0366` packet but not as quiet as Block B** — 8 AbacusBot and 6 Freebuff processes were still resident, and load dipped to 22 % only by the last run.

**This matters and I am not going to smooth over it:** Block A and Block B were **not** measured under identical conditions. The comparison is still decisive, but for a reason that survives the difference — see section 3.

## 2. Block A — `618c998`, desktop 1400×850, ×5

| Run | Result | median | **p90** |
|---|---|---|---|
| 1 | **FAIL** | 16.3 ms | **62.3 ms** |
| 2 | **FAIL** | 16.4 ms | **62.1 ms** |
| 3 | **FAIL** | 17.0 ms | **68.4 ms** |
| 4 | PASS | 16.3 ms | **39.8 ms** |
| 5 | **FAIL** | 16.2 ms | **56.1 ms** |

**4 of 5 failed.** p90 — p50 **62.1**, min 39.8, max 68.4. Median of medians **16.3 ms**.

## 3. Block B — `main 6e59313`, desktop 1400×850, ×5

| Run | Result | median | **p90** |
|---|---|---|---|
| 1 | **FAIL** | 16.9 ms | **61.6 ms** |
| 2 | PASS | 16.5 ms | **39.3 ms** |
| 3 | **FAIL** | 16.8 ms | **40.3 ms** |
| 4 | PASS | 16.8 ms | **34.1 ms** |
| 5 | **FAIL** | 16.6 ms | **53.5 ms** |

**3 of 5 failed.** p90 — p50 **40.3**, min 34.1, max 61.6. Median of medians **16.8 ms**.

### 3a. Why the unequal quiet does not rescue the SSA hypothesis

Block B was the quieter host, and it still failed 3 of 5 — **with a worse maximum p90 (61.6 ms) than three of Block A's runs**. If `v_shape` were an SSA regression, the quiet block on `main` should have been clean and the noisier block on the candidate should have been the failing one. **The opposite is what happened: the quieter host failed too.**

**`main` fails at idle. That is the discriminating run, and it answers the question.**

## 4. Phone width — 430×932, ×3 each

| Pin | Run | Result | median | **p90** |
|---|---|---|---|---|
| `main` | 1 | PASS | 16.3 ms | 32.2 ms |
| `main` | 2 | PASS | 16.3 ms | 27.0 ms |
| `main` | 3 | PASS | 16.3 ms | 33.9 ms |
| `618c998` | 1 | PASS | 16.7 ms | 33.9 ms |
| `618c998` | 2 | PASS | 16.4 ms | 35.4 ms |
| `618c998` | 3 | PASS | 16.5 ms | 34.2 ms |

**6 of 6 pass at phone width, on both pins, at idle.** Every p90 is 27.0–35.4 ms, comfortably under 40.

**This is worth stating plainly because it contradicts an earlier claim of mine.** I reported `v_shape` as "a fresh observation" at phone width from the `7731759` and `81b0366` tiers. **At idle it does not fail at phone width on either pin** — which means the phone failures I saw were load artefacts of a host running at 59–70 %, not a property of the suite at that width. **My earlier framing was wrong and this supersedes it.**

## 5. The mechanism, measured

Across all twenty runs the **median frame time never leaves 16.2–17.0 ms** — one frame at 60 Hz, on both pins, at both widths, loaded and idle. **The renderer is never behind on average.** Only the p90 tail moves, and it moves in a way that tracks the host: 27–35 ms at idle phone width, 34–68 ms at desktop width on both pins.

**Identified mechanism: the p90 tail of a wall-clock frame budget on a host that is not a dedicated graphics machine** — a 6-core i5-9500 with a Radeon RX550, sharing the machine with other agents, at `qualified:false` for this platform. The medians are stable to within 0.8 ms across every condition; only the tail is host-sensitive.

## 6. Verdict under AUD-D243 Rule A

| Rule A requirement | Status |
|---|---|
| Mechanism identified | **Yes** — p90 tail of a wall-clock budget; medians flat at 16.2–17.0 ms in all 20 runs |
| Discriminating run on an idle host | **Yes** — Block B, 16–27 % CPU, Freebuff and chrome absent |
| Affected requirement passes in that run | **No — `main` failed 3 of 5 in the quietest block of the packet** |

**The Rule A test for "pre-existing" is not met, because the requirement does not pass on an idle host either.**

**But GPT's AUD-D251 second branch is met exactly:**

> *they reproduce the same frame-wait mechanism on main with no SSA-specific regression.*

**They do.** `main` fails 3 of 5 at 34.1–61.6 ms p90; `618c998` fails 4 of 5 at 39.8–68.4 ms p90; both pins show identical medians and the identical `(frame wait)` mechanism and assertion text. **There is no SSA-specific regression.**

**Under AUD-D251, `v_shape` is closed as pre-existing — on the second branch, not the first.** The honest statement is: **`v_shape` fails on an idle host, on `main` as well as on the candidate, and the SSA change does not make it worse.** It is a suite whose budget is not met by this hardware, not a defect SSA introduced.

**One caveat that belongs in the record:** with p90 landing at 34–68 ms across runs and the threshold at 40, **the suite is close to its boundary on this host and will be flaky here whatever the code does.** A dedicated graphics host, or the qualified Linux runtime, is where that assertion can be trusted. `v_shape` should not be used as a merge gate on this machine.

## 7. Provenance

- Every number is from a log in `logs/idle/`, one file per run, each carrying the runner's own environment line.
- CPU and process snapshots: `BLOCK-A-pre.txt`, `BLOCK-B-pre.txt`, `BLOCK-C-pre.txt`, `BLOCK-D-pre.txt`, `BLOCK-A-cpu.txt`, `BLOCK-B-cpu.txt`, and the pre-window baseline `CPU-BEFORE.txt`.
- Blocks A and B were run on clean checkouts of their pins; the logs were copied into this packet so each carries its own pin's runner line.
- **`qualified:false`** remains the runner's verdict on this host. Nothing here overrides it.

---

*Prepared by Abacus for DIR-D251.*
