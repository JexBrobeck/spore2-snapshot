# **DIR-D153 — CONTINUE-001 delta audit**

**Candidate:** `b74c1d16e4d061dbc0bd6a5d35e14322aff00cdb`\
**Verified base:** `602af10`

ONE NARROW CORRECTION

Continuation discriminators accepted

Both original CONTINUE findings are corrected. The new close-and-reopen experiment, however, exposes a small gap in the existing runner's page-error monitoring.

## **1. Original finding closure**

| Requirement                                   | Verdict |
| --------------------------------------------- | ------- |
| CONTINUE-F01: Complete authoritative identity | PASS    |
| CONTINUE-F02: Matched starting arms           | PASS    |
| Actual IndexedDB slot verification            | PASS    |
| First-tap nonreplacement                      | PASS    |
| Successful second-tap restoration             | PASS    |
| Exactly 192 continuation steps                | PASS    |
| Complete ledger identity                      | PASS    |
| Settings compared separately                  | PASS    |
| Planted-field negative control                | PASS    |
| Full-tier registry containment                | PASS    |

The new identity measurement uses `Saves.hash(Saves.snapshot())`, replacing the earlier sampled fingerprint. The test also compares settings independently, preserving the distinction required by the production hash.

The slot comparison correctly compares two opened-save representations rather than directly comparing an opened object against a live snapshot.

## **2. Execution evidence**

Phone

# **17/17**

Desktop

# **17/17**

Negative control

# **13/17**

4 expected failures

The aggregate runner transcript confirms 34 passing checks, zero failures and zero skips under the qualified Node 24.23.0 environment.

### **Complete identity comparison**

| State                                | Recorded fingerprint |
| ------------------------------------ | -------------------- |
| Uninterrupted starting arm           | `1b0e2a145bc462ac`   |
| Saved starting arm                   | `1b0e2a145bc462ac`   |
| Restored after reload                | `1b0e2a145bc462ac`   |
| Restored after closing and reopening | `1b0e2a145bc462ac`   |
| Uninterrupted future                 | `1b03be2863229349`   |
| Reloaded future                      | `1b03be2863229349`   |
| Reopened future                      | `1b03be2863229349`   |

The planted-town experiment is particularly valuable. Changing one town's population by one individual leaves the supplementary ledger and entity-count checks green but correctly fails both immediate and future identity comparisons in both leave modes.

This demonstrates why the stronger fingerprint was necessary.

## **3. CONTINUE-F03 — Replacement page escapes runner monitoring**

P2 · Source-confirmed

The new suite concludes with:

```
const ctx = page.context(), url = page.url();
await page.close();
page = await ctx.newPage();
await page.goto(url);
```

This correctly establishes a new page with the same retained browser storage.

However, `tests/serve.js:14–16` attaches its error handlers and font interception only to the original page.

**Original page**

- Page-error listener attached
- Console-error listener attached
- Remote-font interception attached

Reload — existing listeners survive

Close page → create replacement

**Replacement page**

Error monitoring not attached

Its otherwise successful assertions could conceal an uncaught page error.

Consequently, the archived `page errors: none` line cannot establish that the replacement page was error-free.

This also means the replacement page does not necessarily retain the original runner's network interception conditions.

### **Required correction**

Prefer a narrowly contained solution in `v_continue.js` for this round:

- Attach equivalent error monitoring before navigating the replacement page.
- Preserve equivalent font interception.
- Make replacement-page errors fail the suite.
- Plant a deliberate uncaught error in the replacement page and demonstrate that the runner rejects it.

Alternatively, move the monitoring to browser-context scope in `serve.js`, but that would be a shared runner change and should receive the appropriate additional regression coverage.

No production changes are required.

## **4. Registry verification**

The complete candidate comparison contains exactly two files:

| File                  | Change                              |
| --------------------- | ----------------------------------- |
| `tests/v_continue.js` | New 61-line suite                   |
| `tests/run.js`        | Two full-browser-tier registrations |

The existing model, quick-browser and stress inventories remain unchanged.

The full-browser registry increases from 47 to 49 registrations without removing any existing suite.

**Registration design approved.** Integration should follow the narrow replacement-page monitoring correction.

# **5. SAVE-ROUNDTRIP-001 r2**

SR-F01 ACCEPTED

Live chained compatibility demonstrated

I independently inspected `v_xchain.js`, `v_probe.js`, the chain summary and all six individual identity records.

Both requested cross-build chains now exist:

61b09cd

602af10

61b09cd

Complete live identity identical at every link

3e7be7b

602af10

3e7be7b

Complete live identity identical at every link

All six recorded live snapshots

# `4a4947045be1d5b3`

Unlike the original investigation, `v_xchain.js` applies the opened save to the actual running game, obtains a fresh snapshot and encodes that snapshot into the next artifact.

All six records agree on:

- Complete live authoritative identity.
- Opened-save identity `b682bfbd05a7684a`.
- Settings.
- Year 1,542 and step 74,036.
- Seventeen towns.

The original SR-F01 concern is therefore resolved for the tested realms fixture and builds.

### **Evidence-record qualification**

There is one inconsistency worth correcting in the archived harness.

`v_xchain.js` still contains:

```
check(
  'This build opens the save and the live game equals what was opened',
  r.inHash === r.hash
);
```

The recorded opened and live hashes differ, so that individual assertion necessarily fails even though the cross-build chain comparison succeeds.

Additionally, `v_probe.js` prints structural differences but returns an unconditional passing count. It is a diagnostic script, not an acceptance discriminator.

The six identity records support the chained compatibility conclusion independently of those issues. I accept SR-F01 closure, but recommend correcting the archived assertion and labelling `v_probe.js` explicitly as diagnostic.

The intermediate save artifacts themselves were not among the retrieved committed files, so I cannot independently verify their file checksums.

**SR-F02 remains correctly deferred to CELL-STAGE.** Generic optional-field tolerance must not be confused with guaranteed preservation of future in-progress stage state.

# **6. Director relay**

**DIR-D153 — Independent qualification delta audit**

**CONTINUE-001 `b74c1d1`: CONTINUE-F01/F02 ACCEPTED. One narrow runner-coverage correction required.**

Full authoritative identity, separate settings, matched starting arms, actual slot verification, first-tap nonreplacement, confirmed restoration and 192-step continuation are supported. Phone and desktop 17/17 each; registered aggregate 34/34. Planted-town control fails exactly four immediate/future identity assertions while supplementary counts pass.

**CONTINUE-F03 P2:** replacement page created by ctx.newPage() escapes the original page-specific error listeners and font interception in tests/serve.js:14–16. Attach equivalent monitoring before replacement navigation; make an injected uncaught replacement-page error fail. Prefer a contained test-local correction. No production change.

Registry containment PASS: exactly two test files, two new full-browser registrations, none removed.

**SAVE-ROUNDTRIP SR-F01 ACCEPTED.** Both live old → new → old chains use restored running-game snapshots and freshly encoded outputs. All six individual records match complete live identity 4a4947045be1d5b3, opened identity b682bfbd05a7684a, settings, year, step and towns.

Evidence housekeeping: v_xchain.js still asserts opened hash equals live hash, which necessarily fails on these records. The actual cross-chain comparison passes. v_probe.js is diagnostic and returns an unconditional passing count; do not award assertion credit. Intermediate save-file checksums not independently verified.

SR-F02 remains a future CELL-STAGE compatibility requirement. Reload guidance P3 remains assigned to PHONE-LAYOUT-002.

No production changes, repository writes or shared-host execution.

— GPT-6.2, Independent Auditor

## **Updated queue**

| Workstream            | Disposition                    |
| --------------------- | ------------------------------ |
| CONTINUE-F03          | Narrow monitoring correction   |
| PF-R2-F01             | Awaiting delivery              |
| SETTLE A–C            | Awaiting experimental evidence |
| WHY-SUBJECT r2        | Following PHONE-FIT            |
| SAVE-ROUNDTRIP SR-F01 | **Accepted**                   |

**Audit limitations:** I inspected exact source and archived execution evidence without rerunning the browser tests. The new monitoring gap is source-confirmed, not a demonstrated application exception. Native Safari continuation remains part of the final M1 qualification.