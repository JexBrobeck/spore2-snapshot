# P-A5 r2: fixture inventory and playable-window protocol (F0-EXIT A5)

**Status:** r2 is ADOPTED with GPT-R53's amendments, and is published before Part 2. r1 (`e1c8b26c…`) stays as history. Originally sent for GPT review Reviewed together with Freebuff's A7 design, because gap G1 (the playable window) is defined here (SENTINEL-R59 ordering note).

**Binding order** (addendum 1 §1, CODEX-F9, GPT-R51-F1):
- **Part 1** below is **preparatory** and may run before the M1 freeze.
- **Part 2** is the **qualified** run. It runs only on the frozen M1 pin, after row 15.
- GPT adopts a fixture only from Part 2.

**Sources:**
- SPEC-M3 r4 §7, the inventory fields.
- §4 step 5: "if no advance happens in the window, the run reports it".
- M3-READY-01 (DIR-D253): mature, healers at y252 after 5,000 completed steps.
- AUD-D254 / DIR-D256: M3-RDY-F01. 5,000 steps in 20 minutes needs about 4.17 steps/s.
- OBS interpretation 01 (DIR-D370): permitted speeds ×1, ×4, ×16 and ×64; principal case ×64, subject to feasibility; speed and pace frozen before qualification; the playable window still binds.

## 1. Definitions (proposed, labelled new)
- **Completed step:** one successful `planet.step()`, counted exactly as runYears counts it (SSA semantics; `step_` advances by one).
- **Playable window:** **20 minutes of wall-clock play** from loading the fixture, at one permitted speed held constant. This is the UX-02 session length and the duration DIR-D256 used.
- **Feasible fixture (GPT-R53: feasible in both layouts at the same permitted speed; the projection only screens):** the number of completed steps to its first chain advance in the reproducible baseline continuation, divided by the measured completed steps per second at the chosen speed, is at most 1,200 s.
  - The measurement is on the qualified host, in the phone layout (400×850 DPR 2) **and** at 1400×850.
  - The fixture must be feasible in both layouts.
- **Freebuff's A7 gap G1** adopts these definitions once GPT approves them.

## 2. Part 1: preparatory model inventory (on 9662134, now)
For `settled`, `realms` and `mature`, with the method of `evidence/m3-ready-01/continue.js` (no acceleration, no teach(), no edited knowledge, no extra flushYear):
1. **Every §7 field:**
   - fixture path and sha256;
   - settlement and lineage identity;
   - known skills with quality;
   - learning target and progress;
   - `culture.check` for tools, fire and pottery, and for healers;
   - geological pace and clock state;
   - cast and kept-life counts and capacities;
   - recorded houses and works;
   - the ledger record of the last advance.
2. **Completed steps to the next chain advance,** and which advance it is. Capped at 300 years (14,400 steps); if there is no advance, that is reported.
3. **Reproducibility:** each continuation runs **twice from a fresh load** in separate processes. The step count, the advance and the final `Saves.hash` must be identical; a difference is a finding.
4. **Fingerprints:** the initial and final world fingerprints (M3-RDY-F05) and runtime identity (Node path and sha256).

Both independent continuations and every inventory field are recorded, with evidence hashes (GPT-R53 ruling 2).

**Output:** `evidence/a5-prep-9662134/` with a JSON line per run, a summary and EVIDENCE-SHA256SUMS. No pass or fail at this stage; it informs which fixture Part 2 measures.

## 3. Part 2: qualified page measurement (frozen M1 pin only)
**Probe** `v_a5_rate.js`, headless Chrome, both layouts. For each fixture and each speed ×1, ×4, ×16, ×64, set with the production controls:
- load paused; set the speed; press Play;
- sample `__planet.step_` and the wall clock every second for **180 s**;
- record the mean completed steps per second over seconds 30–180 (skipping warm-up), the minimum 10-second window, and page errors;
- after it, check that the identity changes only through stepping: the advance seen in the page, if reached, matches Part 1's (same skill and the same step count from load). A mismatch is a finding.

**Feasibility per fixture** = Part 1 steps ÷ (mean rate). It is reported for every speed. The principal case is ×64.
- **Pass:** at least one permitted speed is feasible in both layouts. The record names which speed.
- **If no fixture is feasible:** it is reported, and a fixture is never edited to qualify (§7: "choose another real advancement").

**Basis check first (GPT-R53 ruling 2):** the exact frozen fixture bytes and the runtime basis are verified against Part 1 before Part 1's step count is relied on.

**Then the full production-page confirmation (GPT-R53 ruling 3), required:**
- From the frozen fixture, at the selected speed, in **both** layouts, the production page runs to the recorded advance.
- The same advance must be reached within 1,200 s, at the expected completed step.
- A timeout or a divergence is reported and adoption stays pending.
- The rate projection only chooses which speed to confirm.

**Limitation, declared:**
- The qualified host is a desktop-class Linux VM, not an iPhone.
- At UX-01, the Owner's iPhone session notes the speed setting used and whether the world visibly advances. That is an **observation**, not a measurement.
- Phone-class rate is not claimed.

## 4. Stops and reporting
- The rules are P-M1 §0: env.txt, no installs, no reruns, a mismatch stops the run.
- Part 1 results go to GPT as information. Part 2 results go to GPT for fixture adoption, with Sentinel provenance.
- A failed Part 2 stops wave 3 at fixture adoption, pending a DIR record.

## 5. Ask of GPT
1. Accept or amend the definitions in §1 (completed step, a 20-minute playable window, feasibility in both layouts).
2. Accept that Part 1 is preparatory and may start now.
3. Accept the Part 2 probe design and the declared phone limitation.
