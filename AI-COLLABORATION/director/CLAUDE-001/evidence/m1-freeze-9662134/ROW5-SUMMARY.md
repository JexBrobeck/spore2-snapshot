# M1 row 5 at 9662134: P-M1 r3 results (DIR-D388)

**Host:** qualified Linux host (env.txt, env-r3.txt). Node 24.23.0 with sha256 `20cde0b1…5ec7`, Chrome for Testing 158.0.8127.107, worktree at 9662134 clean.

## 5a: long watch (corrected probe `row5a/v_m1_longwatch_r3.js`)
| Run | 1400×850 | 400×850 DPR 2 |
|---|---|---|
| clean | **10/10, exit 0** | **10/10, exit 0** |
| PLANT=rng (one RNG draw in Close-up) | exit 1: fails on the mature identity and the continuation, as required | exit 1, the same |
| PLANT=battle (verbatim pre-AB-18 writes) | exit 1: fails on the replay identity, differs `["whole","world"]`, and on the continuation, as required | exit 1, the same |

**The clean runs checked:**
- matched initial identity for the mature pair and the war-torn pair;
- Close-up animated with Play on for 120 s of wall clock, and Cells for 120 s;
- Why? opened and closed;
- the battle replay ran to its end through the frame loop (`over`);
- the whole save, world, RNG and step_ were unchanged by watching;
- the watched 48-step continuations equal the never-watched ones.

There were no page errors.

**The first r2 run is kept as failed evidence** (`row5a/w1400.log`, `w1400-plant-rng.log`, `w400.log`; `exits.txt`). Its probe never pressed Play, so the animation preconditions failed; the purity and continuation checks passed.

## 5b: BW-N01, whole save and RNG (`row5b/v_m1_bwsave.js` = v_battle_watch plus the whole-save field)
| 1400×850 | 400×850 |
|---|---|
| **17/17, exit 0** | **17/17, exit 0** |

Every exposure (partial, full, watch again ×2) leaves whole, world, RNG, energy, fightLog, battles and town events unchanged, and the 48-step continuation is equal. In the negative control, the purity check fails on `["whole","world","battles","events"]`, including the whole-save identity.

**Missing texts:** the original wording of WPQ-N02 and BW-N01 is not recoverable and is carried as a declared gap. The checks above are the prospective interpretation adopted in P-M1 r3.
