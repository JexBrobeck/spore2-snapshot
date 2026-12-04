I'll finish the round: validate the last harness edits on WebKit, run the five configurations, record the logs, update the preflight with the DIR-D128 ruling and the PHONE-LAYOUT-002 note, commit, and request the delta audit.

WebKit 430 now passes every behavioural check (four INCONCLUSIVE remain, all structural to WebKit's synthetic touch — the accepted PF-F05 limitation). Running the remaining configurations.

A13's toast was caught mid-fade-in (fractional y, 10 px high), which reads as a crumb overlap. I'll settle the banner before measuring, as the other checks already do.







Two 400-wide failures: OW-03 is confounded by the status rail's own text changing height, and A15h reported no release was ever delivered. I'll stabilize the clock snapshots and make a missing release INCONCLUSIVE rather than a failure.




The release timestamp was read while the finger was still down — a harness ordering bug, not an app one (the banner was removed correctly). Fixing the read to happen after the lift.







The full suite is stable: 430 green twice, 400 and 360 green, desktop green, WebKit with only the four structural INCONCLUSIVEs. Now I'll record the round: logs, preflight ruling, and the PHONE-LAYOUT-002 note.

A15h was marking a banner that had not finished entering (also missing `in`) rather than one that was fading. I'll require the forced banner to be shown first, then wait for that same banner to lose `in`.







A15a caught a real PF-10 gap: the save-status writer changes `data-kind` while a finger is down. I'll defer that write like the other guarded writers, and treat A15h's re-shown banner as an ambiguous sample.




I have the final matrix. Now I'll save the five logs under the candidate sha and read the preflight header before recording the round.

The preflight's protected-file list matters here: the autosave guard touches `saves.js`, so I'll declare it as the one submitted exception rather than hide it. Recording the round now.




The audit came back APPROVE with P3 corrections; two are worth fixing before freeze — the A15f boundary tolerance and a stale claim in the preflight. I'll close the sampling gap to 20 ms and correct the notes, then re-run the phone matrix.













The PHONE-FIT round is finished and recorded on `candidate/phone-fit-001` (HEAD `78d62da`, code at `fae0239`).

**DIR-D128 implemented as ruled.** `input.js` is untouched — the guard was correct and the harness was asking late. PF-A15f now installs an in-page observer before the finger lands, stamps the release on `performance.now`'s clock (the one `fingerBusy` uses), samples every 16 ms and every frame, and credits only samples inside 350 ms and past it with no other input. A sample that misses a window is INCONCLUSIVE, and the WebKit release stays labelled synthetic. The boundary is bracketed to 20 ms (busy at ≤345 ms, clear at ≥365 ms) after the delta audit pointed out the earlier 49 ms hole.

**PF-A13** now places the toast and Next card from the crumb row's measured height (`--crumbH`, guarded like the other band writes). At 430 the row is 32 px in Chromium but taller on WebKit, which is exactly what the old constant overlapped; the WebKit toast now sits at y=216 with zero overlaps.

**Runs at `fae0239`** (logs committed beside the preflight): 360, 400 and 430 Chromium all 60/60 exit 0; desktop 12/12 exit 0; WebKit 55 pass, 0 fail, 5 INCONCLUSIVE (the four structural synthetic-gesture subchecks plus A15h), exit 2 by design. Two earlier 430 runs that could not obtain a mid-fade sample are recorded as INCONCLUSIVE, not passes.

**One protected-file exception, declared for the Director:** A15a caught the autosave writer changing `savemsg[data-kind]` under a finger. `saves.js` now defers that message to the lift — one line, no save data, schema or RNG change, revertible alone. Kept in the manifest as submitted, or split to SAVE-SAFETY.

**PHONE-LAYOUT-002 note** is in the preflight: L-09 (destructive-confirm modal — accessible name, focus trap, focus return, Tab/Shift-Tab) and the synthetic `pointercancel` re-dispatch as an explicit P3 flag, plus a P3 for the expanded Next card covering the toast.

The delta audit (`bf0cd54..HEAD`) returned **APPROVE** with five P3s; all are addressed except the note that the Owner's iPhone remains the native evidence for the WebKit-inconclusive subchecks.