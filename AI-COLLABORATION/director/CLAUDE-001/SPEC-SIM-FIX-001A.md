# SPEC — SIM-FIX-001A: an answer or an idea never wipes research progress (TECH-01)

**Authority:** DIR-D107 (scope), DIR-D111 (this spec). **Lane B**, after GATE-RUNTIME-001 merges. **Process:** REF-POLICY-001, with matched base/candidate/reverted control.

## The defect (verified at source, `main` `61b09cd`)
`sim.js:3336` in `teach()`:
```
if (!sp.learning || sp.learning.id !== sk.id) sp.learning = { id: sk.id, prog: 0 };
```
This discards the active project's progress and ignores any stored progress for `sk`. The autonomous switch at `sim.js:2347–2351` already does it right (stores the old project in `sp.progress`, restores the new one, deletes the restored entry).

## Who calls `teach()` (verified)
Only two production callers exist, **both player-facing**:
- `closeview.js:189`: the player's answer (tell / ask / story);
- `closeup.js:1173`: a close-up idea taking hold (`src = 'idea'`).

`tests/t_talk.js` calls it directly. **No autonomous simulation path calls `teach()`.** Consequences:
- **The predicted reference effect is none.** Model reference runs never open a close-up or answer, so `1738def7c7ddf5d5` and every reference planet should be unchanged. A digest change is therefore a **stop-and-explain**, not an expectation change.
- **TECH-01 does not explain the stalled technology in unwatched worlds** (CL-A5: 9 skills). That needs CALIBRATION-001 (CAL-03), not this fix.

## Change (the only permitted edit)
Replace line 3336 with the same bookkeeping as 2347–2351 (store the active project's progress, restore `sk`'s stored progress, delete the restored entry). Applies to **all** `teach()` callers (DIR-D107). No change to rates, the 0.999 cap, the per-answer limits, `sp.taught`, idea frequency, prerequisites, RNG, or save schema (`sp.progress` already exists and is saved).

## Acceptance
SF-A01…A14 as adopted (DIR-D107), plus:
- **SF-A15:** `t_herds`, `t_knowhow`, `t_towns` exact-world and all reference planets are unchanged **under the qualified runtime** (GATE-RUNTIME-001).
- **SF-A16:** `t_talk` still passes; add a case of answer → switch → answer back that restores progress.

**Negative control:** SF-A01–A03 FAIL on the base. **Reverted control:** candidate minus the line equals the base exactly.

**Audit tier:** Standard (it's a protected file, but a one-line change with no predicted reference effect).

## Related finding for GPT-6.2 to confirm (HYPER-AUDIT F-07, suspected)
`closeup.js:1152–1173` with `this.talk` on by default (`closeup.js:179`): a shared insight among at least 4 close-up individuals calls `P.teach(…, 'idea')` and moves the **planet's** lineage. That would be a close-up result reaching the planet **without Intervene**, against build 104's "watching is pure". `v_watch` visits the close-up for about 250 ms, too short to trigger it (it needs ≥ 4 individuals and 60 % agreement). If confirmed, the fix is a separate candidate: route it through Intervene or keep it in the close-up only. Not part of 001A.
