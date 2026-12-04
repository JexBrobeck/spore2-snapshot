# SAVE-SAFETY-001 standard preflight

Base `c901ab89116c6135627f7c175d3f9ad5c46d5ec5`. Candidate `candidate/save-safety-001`. The only production change is `saves.js`. Tests register the browser controls, supply a Windows Chrome adapter and preserve the output. Git records the exact candidate and changed paths. Save version, formats, migrations, fixtures, reference expectations, and simulation are unchanged.

A normal import verifies the recovery write before applying the replacement. A separate explicit action after a failed backup lets the player knowingly continue. Cancel stays available. The removable preview gives each file selection an identity, including during the backup, and drops callbacks from older selections. The recovery record is a load-only row titled **Before last import** once created. It uses its own IndexedDB key and can be replaced by a later import backup. The standard autosave writes only to its original key. Same-page writes queue per slot in invocation order after preparing snapshots at invocation, preserving the existing pre-action capture behavior.

## Controls and reproduction

- `node tests/run.js --only t_saves_model,t_runner_gate` covers the existing save-format and runner model regressions.
- `node tests/evidence/save-safety/chrome-run.cjs 400` and again with `1400` run the same browser cases at both viewport profiles. `CHROME_PATH` overrides the Windows Chrome binary.
- Use `node tests/evidence/save-safety/chrome-run.cjs 400 <clean c901ab8 tree>` to run the same cases against the base. Base assertion failures are expected. The adapter serves the specified tree and loads the candidate's same test. With Playwright installed, normal runs also work through `node tests/serve.js tests/v_save_safety.js`.
- The browser runs use real IndexedDB, save encoding and world restore with scripted input. The cases inject refused writes, a deferred write and reversed file completion. They compare distinct authoritative live fingerprints, verify both IndexedDB records after follow-up autosaving, reopen the recovery copy, and inspect the order and payload of overlapping writes. The running-world recovery control uses a generated seed 4242 world. The import cases use committed fixtures for distinct saved years and fingerprints.

Review the import request lifecycle, verification failure paths, continued pre-action snapshot timing, and whether save/readback ordering and the dedicated backup key satisfy the data-loss contract. The browser evidence covers headless Chrome on Windows, with no cross-tab ordering or physical-device qualification.

Results: candidate 12/12 at each viewport with no page errors, identical assertions all fail on the base negative control, and existing selected model suites pass 28/28. Early test development compared raw fixture hashes to live snapshots and used a shared planet name for preview identity. The final harness compares live fingerprints and the distinct saved years. Recovery at the exact original fingerprint is verified for the generated starting world.

## Round 2 delta preflight

The candidate is rebased onto `3e7be7b`; both SIM-FIX model registrations remain present. The round-one source and evidence remain in the branch history. The only production delta is `saves.js`.

- **SS-F01** captures the save tree synchronously within one event turn. The identity includes authoritative game state plus saved settings and excludes the wall-clock timestamp. A mutation during async staging or promotion invalidates confirmation before replacement. This introduces synchronous capture work on explicit import confirmation. Large-world confirmation latency on a physical phone was not measured.
- **SS-F02** writes to a private stage key, decodes and verifies the bytes there, then promotes the verified record and deletes the stage in one IndexedDB transaction. Failed reads or mismatches preserve the prior protected copy.
- **SS-F03** forces readback rejection, corrupt readback on retry, and a normal successful retry. The browser verifies the stale and failed attempts preserve the prior protected copy and checks an actual restore after the successful retry.

Run the delta with `node tests/evidence/save-safety/chrome-run.cjs 400 . recovery` and repeat with 1400. Run the old candidate as the negative control by supplying its worktree instead of the dot. Run the original cases without the fourth argument. Browser evidence is Windows Chrome on the same page and store. No cross-tab qualified behavior or physical iPhone results are claimed.

Round 2 results: nine recovery assertions pass at each viewport, with five expected failures on 6174af1. The original phone controls pass 12/12 after re-confirming if a background saved-setting change invalidates an initial capture. Selected model controls pass 40/40. The forced mutation is a real planet solar-setting change during the blocked storage read. Its old and staged fingerprints match, while the changed live world stays open.
