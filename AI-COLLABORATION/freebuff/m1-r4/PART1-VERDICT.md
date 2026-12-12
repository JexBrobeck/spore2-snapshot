# Part 1 verdict: the Director's four commits against GPT-R70, R71, R73 and SENTINEL-R72, R73

**Verdict: agreed.** I commit no fix on top. Every P1 those reviews raise is answered by `6621dcb` and its two parents, and the new or moved controls are in the tree. The items listed as open below are P2/P3, they were not P1 conditions in the reviews, and they are named rather than claimed closed.

Read, not run, for this verdict: `git show` of `f861250`, `c870d99`, `496061f`, `6621dcb`, `saves.js`, `start.js`, `index.html` at each pin, and the probes `tests/v_resume_races.js`, `tests/v_resume_import.js`, `tests/v_resume_faults.js`. The row 5a, 5b and 10 runs in this folder are the successor's evidence, not a re-review of these paths.

## P1 findings

| Finding | What answers it | State |
|---|---|---|
| GPT-R70-F1 boot race | `choiceGen` taken at the tap in `loadFrom` and in `confirmImport`, bumped by `commitReplacement`, and by the `Saves.apply` wrapper (`saves.js:876`); boot checks it after the scan and after the decode, and `apply` takes a `gen` and refuses a stale one after its own await (`saves.js:573`) | closed |
| GPT-R71-F1 import yields before the generation moves | `const mine = ++choiceGen` before the first await in `confirmImport`; both branches pass `mine` | closed |
| GPT-R71-F2 a false `apply` ignored | both import branches stop on `false` (`partial`), the backed branch releases only after `win.balanced`, and an unbalanced window raises the hold again | closed |
| GPT-R73-F1 slow manual load over a later choice | `loadFrom` keeps `mine`, rechecks it after `readSlot`, and passes it to `apply` | closed |
| SENTINEL-R73-F17 boot past its last check | no interleaving exists: between the last `stale()` and `apply` there is no await (GPT-R71 says the same); `v_resume_import` now delays the decode itself through `host.decodeRecord`, so the boundary is exercised | answered |
| SENTINEL-R73-F18 hold ends inside the import transaction | `apply(..., defer)` no longer ends the hold for the backed import; the import ends it after `win.balanced` | closed |

## P2/P3 findings

- GPT-R70-F2 closed: the hold ends after `Goals.load` and settings; a throw there says "only in part" and keeps the hold.
- GPT-R70-F3 closed: boot decodes `rec.bytes` from the scan and never re-reads the slot.
- GPT-R70-F4 closed within its declared scope: baseline from the scan, identity by time stamp and size, hold rechecked after the read, the word "probably". The cross-tab guard stays deferred, as GPT-R70 itself ruled.
- GPT-R73-F2 closed: `v_resume_import` compares records by a SHA-256 digest of their bytes; the success case claims lineage, not exact identity, and states that the hold refuses new writes.
- SENTINEL-R73-F21 closed: `choiceGen` is declared at the top of the module, before every reader.
- SENTINEL-R73-F19: for `apply` it is closed (the bump happens after `restoreGame`). For `loadFrom` the bump is at the tap by design (GPT-R71-F1), so a load that fails in `restoreGame` leaves boot stale. The player is told how to finish ("Could not load … your last world is still kept"), so this is the accepted trade, not an open P1.
- SENTINEL-R73-F22 open, P3: the start panel reads `Saves.holding()` when it renders; it renders on open, but it is not rebuilt while it stays open.
- SENTINEL-R73-F23 open, P3: "This tab has written nothing" is exact about the auto slot and not about the store.
- SENTINEL-R73-F24 open, P2: the second-tab watch cannot name the writer; the time-stamp-and-size identity cannot see a same-size rewrite inside one second. Declared limitation, guard deferred.
- SENTINEL-R72-F11 open, P2: the `resumeHold` refusal sits before `queueSave`, so a write admitted while the hold was down can commit after a partial load raised it again (`saves.js:583`).
- SENTINEL-R72-F14 open, P3: the four replacement routes release the hold silently.
- SENTINEL-R72-F16 open, P3: `commitReplacement`'s `why` is returned and read by no caller.

## Why no fix commit

The open items are P2/P3, none is a review condition, and a product change now would move the SHA that rows 5a, 5b, 10 and the UX01 probes were just measured on. I propose them as the next build's work instead, F11 first.
