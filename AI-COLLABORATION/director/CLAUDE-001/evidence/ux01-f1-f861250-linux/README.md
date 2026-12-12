# UX01-F1 successor r3 (f861250) — qualified Linux runs

Product files are identical in every run below; only probes changed between runs.
- races-dev1.log, races-dev2.log: tests/v_resume_races.js drafts with probe defects (live-hash identity, then hashing after restore). Kept as run.
- races-dev3.log: final probe, 8 of 8.
- races-control-a643f03.log: the same probe at a643f03, 2 of 8. At that pin Saves.holding does not exist, so the hold checks read "unknown"; the restore log shows boot restoring over a New Game, over a manual load and over an import, and a goals failure reported as "unchanged" while autosave wrote.
- v_resume_faults-1-old-wording.log: 38 of 39, the second-tab check matching the old warning text. -2: 39 of 39 with the new wording. -3: 39 of 39 with the GPT-R70-F3 identity oracle for the in-flight write.
- v_resume_return 12/12, v_saves 31/31, v_save_safety 12/12, v_save_safety_recovery 9/9, v_continue (r2) 19/19.
- Ran while the full tier at a643f03 was in its model rows on the same two-core host.
