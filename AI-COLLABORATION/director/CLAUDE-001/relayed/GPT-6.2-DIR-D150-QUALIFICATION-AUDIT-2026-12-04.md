# **DIR-D150 — Independent qualification audit**

**Evidence reviewed:** Director branch at `d86145b`, qualification build `602af10`.

Both investigations provide useful evidence for M1. However, the existing scripts support narrower conclusions than the current SESSION-STATE completion wording.

| Qualification           | Verdict                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| SAVE-ROUNDTRIP-001      | Partial acceptance — stronger live round-trip required                     |
| CONTINUE-001            | Functional continuation accepted — exact identity qualification incomplete |
| Reload advice overwrite | **P3 confirmed**                                                           |
| Register CONTINUE-001   | Recommended after strengthening                                            |

## **1. SAVE-ROUNDTRIP-001**

### **1.1 Recorded results**

I inspected `xbuild.js`, `live.js` and both JSONL result files.

Cross-build reader experiments

# **18/18**

Matching reconstructed planet fingerprints

Synthetic optional-field experiments

# **8/8**

Fields retained in serialized trees

All eighteen reader experiments report successful opening, matching fingerprints and identical reserialized tree text.

The two scratch-restoration experiments also report that the synthetic lineage `origin` survives restoration and three subsequent planetary steps.

These are genuine positive results.

### **1.2 Is fingerprinting the current planet after&#x20;**`scratch()`**&#x20;appropriate?**

**Yes, as a planetary reconstruction check. No, as a complete saved-game identity check.**

The chosen function is:

```
const fpOf = g => {
  const ps = Saves.scratch(g);
  return Saves.hash({ x: ps[g.cur].snapshot() });
};
```

This is stronger than merely hashing the input file because it exercises `Planet.restore()` and fingerprints the reconstructed planetary snapshot.

However, it omits substantial portions of the saved game's authoritative state.

| Saved component                          | Covered by this fingerprint?    |
| ---------------------------------------- | ------------------------------- |
| Current planet's serialized state        | Yes                             |
| Current planet's RNG and lineage records | Yes                             |
| Other generated planets                  | No                              |
| Autonomous Roamer continuation           | No, not as saved system records |
| System clock and orbital state           | No                              |
| Energy bank and unlocked powers          | No                              |
| Game-level `stage`                       | No                              |
| Player settings and goals                | No                              |

`Saves.scratch()` does reconstruct every generated planet, which is useful structural validation. The experiment simply fingerprints only one of those reconstructed planets.

### **SR-F01 — Reserialization is not live resaving**

P2 · Qualification gap

The read branch of `xbuild.js` performs:

```
const fp = fpOf(g);
const back = JSON.stringify(Saves.toTree(g));
```

The fingerprint uses the reconstructed scratch planet. The reserialization, however, uses the original decoded game object `g`, not a new snapshot of the reconstructed world.

**Existing experiment**

Saved game tree

Scratch restoration

Current planet hash

Original decoded tree

Byte-identical text

The reconstructed planet does not supply the data used for the resave comparison.

Consequently, a build could preserve the original tree perfectly while dropping information during actual gameplay restoration.

The existing `Saves.reSnapshot(g, planets)` helper at `saves.js:340–342` provides a better intermediate discriminator because it replaces the planetary snapshots with newly reconstructed ones.

For final qualification, the actual browser path is stronger still:

```
Saves.apply(opened, 'roundtrip');
const rebuilt = Saves.snapshot();
const identity = Saves.hash(rebuilt);
```

Compare the entire authoritative game identity, with settings checked separately.

### **1.3 Does it establish old → new → old?**

It establishes successful compatibility **in both directions** for the selected fixtures and build combinations.

It does not yet record a complete chained experiment where the output of an old build is loaded into the new build, genuinely restored and saved again, and that newly generated save is returned to the old build.

The distinction matters because the existing experiments serialize an opened fixture rather than exercising the full live-world save lifecycle at each transition.

I recommend this exact chain:

Older build: restore and save

New build: open, restore and resave

Older build: open the new artifact

Compare complete authoritative identity

Keep the same fixture identity throughout. Record exact build SHAs, file hashes and each intermediate save artifact.

The existing eighteen experiments should remain archived as supporting cross-build evidence.

## **2. Optional&#x20;**`origin`**&#x20;and&#x20;**`stage`**&#x20;fields**

### **Lineage&#x20;**`origin`**&#x20;— meaningful preliminary evidence**

Injecting a synthetic `origin` field is a fair test of generic forward-compatible lineage serialization.

The actual results demonstrate that:

- Older readers tolerate the additional field.
- Their tree serializer retains it.
- Planet restoration retains it.
- It remains present in a planetary snapshot after stepping.

However, the synthetic object is not the complete CELL-STAGE commitment record. The eventual record includes provenance, stage seed, entry and hand-off years, inherited traits and additional earned capabilities.

The test also checks field presence after three steps, rather than exact content and original lineage ID.

**Accept generic optional-lineage-field tolerance.** Actual CELL-STAGE provenance persistence remains a future CE-05 qualification requirement.

### **SR-F02 — Game-level&#x20;**`stage`**&#x20;retention is not established through live restoration**

P2 · Confirmed coverage gap

The relevant assertion in `live.js` is:

```
gameStage: !!g.stage
```

Here, `g` is the original decoded game object. It is not the result of restoring and resaving the running game.

I inspected the actual host implementation in `powers.js:12–18`.

`snapshotGame()` constructs a new object containing explicitly enumerated game fields. It currently does not include `stage`.

`restoreGame()` similarly restores the known system, planet, energy and power fields without retaining a game-level stage record.

Therefore, although the generic tree reader accepts synthetic `stage`, **the current live host does not establish retention of that field across a real restore-and-resave cycle.**

This is not surprising: CELL-STAGE has not yet been implemented.

Nevertheless, the distinction must be reflected in DIR-D150's qualification claims.

| Optional-field claim                    | Verdict              |
| --------------------------------------- | -------------------- |
| Older readers accept `origin`           | PASS                 |
| Older readers accept `stage`            | PASS                 |
| Generic tree serialization retains both | PASS                 |
| Planet restoration retains `origin`     | Supported            |
| Actual game restoration retains `stage` | Not established      |
| In-progress CELL-STAGE continuation     | Future qualification |

An older build might open an in-progress-stage save successfully and then discard its stage progress when saving. That forward-compatibility policy needs explicit resolution before CELL-STAGE ships.

It could preserve the opaque record, refuse incompatible continuation safely, or require an explicit transition. It should not silently discard earned progress.

**This does not require prematurely implementing CELL-STAGE during M1.** It requires narrowing the current qualification claim and preserving the future compatibility requirement.

# **3. CONTINUE-001**

## **3.1 Does page reload fairly represent leaving and returning?**

**Yes, as an automated retained-storage reconstruction experiment. No, as complete native iPhone Safari lifecycle qualification.**

A page reload destroys the current JavaScript execution state and initializes the game again while retaining the browser's origin storage.

That meaningfully exercises the save-discovery and restoration mechanism required when Safari discards a page but retains its IndexedDB data.

The archived results are credible:

| Observed state  | Phone  | Desktop |
| --------------- | ------ | ------- |
| Saved year      | 1,544  | 1,544   |
| Step            | 74,152 | 74,152  |
| Ledger entries  | 85     | 85      |
| Animal lineages | 12     | 12      |
| Towns           | 21     | 21      |
| Checks passed   | 10/10  | 10/10   |
| Page errors     | 0      | 0       |

However, `tests/serve.js` launches Chromium at both widths. The mobile run is Chromium phone emulation, not iPhone Safari.

The experiment does not cover native background suspension, operating-system process termination, storage eviction, Safari's restoration behavior or deployment caching.

For M1, retain the automated reload experiment and supplement it with the Owner's deployed-origin native-device qualification.

A useful stronger automated variant would close the page entirely, open a new page in the same browser context at the same origin, and restore the saved slot.

That would more explicitly exercise the absence of the previous page's execution state.

## **3.2 CONTINUE-F01 — The fingerprint is too weak for exact continuation claims**

P2 · Qualification gap

The test imports `tests/fp.js`.

Despite that helper's descriptive comment, its implementation is a deliberately compressed fingerprint:

- Environmental arrays sampled every seventh entry.
- Lineage cover sampled every fifth entry.
- Brains sampled every ninth entry.
- Numeric values rounded after multiplication by 1,000.
- Settlement count included, but not complete settlement records.
- A 32-bit accumulated digest.

This is useful for lightweight page testing. It is insufficient for asserting that the restored world is exact.

In particular, two worlds could differ in research progress, town headcounts, memory records, autonomous Roamer state or unsampled environmental values and still produce the same fingerprint.

**Required correction:** Use the existing complete authoritative save identity:

```
Saves.hash(Saves.snapshot())
```

Check the settings separately because the production hash deliberately excludes them.

Record the complete identity both immediately after restoration and after the matched continuation. This also connects the test to the adopted EXEC-PARITY authority contract.

## **3.3 Are any of the ten checks vacuous?**

Most are meaningful. Several need stronger discriminators.

| Existing check                   | Assessment                                                    |
| -------------------------------- | ------------------------------------------------------------- |
| World has a story                | Meaningful; nonempty ledger demonstrated                      |
| Save says Saved                  | Useful, but should also verify the actual slot                |
| Reload starts a different world  | Meaningful; baseline change demonstrated                      |
| Found-save guidance appears      | Partial; masks the advice overwrite                           |
| Second tap required              | Partial; checks wording, not first-tap state preservation     |
| Exact restored world             | Insufficient fingerprint                                      |
| Year and step restored           | Meaningful                                                    |
| Ledger restored                  | Partial; counts and final text do not prove full history      |
| Lineages and towns restored      | Meaningful counts, not complete identity                      |
| Same future as uninterrupted run | Strong experimental structure, insufficient final fingerprint |

The strongest aspect of the design is the uninterrupted versus restored continuation comparison.

The weaker aspect is its measurement.

### **CONTINUE-F02 — Establish matched initial states and actual progress**

The uninterrupted arm and saved arm each invoke `openLiving()` independently.

The script assumes they establish identical initial authoritative states but does not compare them before the continuation experiment.

Add these checks:

- Both arms begin with exactly matching complete state.
- The first Load activation leaves the fresh world unchanged.
- The second activation actually completes the intended slot load.
- Both continuation arms advance exactly the requested 192 successful steps.
- Their resulting complete authoritative states match.

`__runSteps()` does exercise the real system-step scheduler, including autonomous Roamers. That is preferable to directly calling only `Planet.step()`.

However, this is controlled scheduler continuation, not a measurement of ordinary real-time Play behavior.

The programmatic `.click()` calls likewise exercise real button handlers, but not physical touch recognition.

These are appropriate distinctions for an automated regression suite.

# **4. Reload guidance P3 — Confirmed**

Confirmed · P3 UX

The recorded logs already reproduce the problem at both viewport widths:

> Found 1 save. Newest: Ixlo from just now. Tap Load to carry on. | Life is still in the sea. Set the clock to 1 million years a step…

I independently traced the conflicting writers.

At `saves.js:655–656`, save discovery sets the recovery guidance:

```
adv.textContent =
  'Found a saved world. Open the Game tab and tap Load to carry on.';
```

Then `loop.js:39` periodically replaces the advice with the current planet's advice while paused. The running branch at line 52 does the same.

The fresh placeholder world consequently supplies unrelated evolutionary advice before the player restores their saved world.

The existing test combines `savemsg` and `advicetext` into one string. Since the save-status message still contains “Found” and “Load”, the test passes even though the prominent Next guidance has already been overwritten.

**This is a real UX defect and a real test-coverage gap.**

I recommend handling it in PHONE-LAYOUT-002, as already dispositioned:

- Give pending continuation guidance priority over ordinary planetary advice.
- Clear it after successful restoration or an explicit decision to start another world.
- Test the actual visible guidance independently of the save-status line.
- Preserve the PHONE-FIT finger guard.

No SAVE-SAFETY transaction changes are required.

# **5. Should CONTINUE-001 become a registered suite?**

**Yes.** Once the identity and non-vacuity improvements are made, register `v_continue` in the full browser tier at both phone and desktop widths.

| Qualification layer       | Recommended responsibility                                              |
| ------------------------- | ----------------------------------------------------------------------- |
| Model save tests          | Serialization, migration, invalid-save rejection                        |
| Cross-build qualification | Compatibility between exact historical and current builds               |
| `v_continue`              | Actual Save, reload, discovery, confirmed Load and matched continuation |
| Native M1 test            | Real Safari background/return and retained-storage behavior             |
| CELL-STAGE tests          | Actual origin and in-progress-stage persistence                         |

Return explicit `{ passed, failed }` counts from the strengthened page suite. The current logged-count fallback is supported by `runner-gate.js`, so this is an improvement rather than a defect in the submitted run.

A compact negative control should deliberately alter one restored future-determining field that the old fingerprint omitted, such as a town's population or a lineage's retained research. The strengthened identity assertion must fail.

The cross-build investigation can remain an explicit qualification script rather than a routine registered suite, since it requires several pinned historical checkouts.

# **6. Recommended M1 checklist disposition**

| Item                                 | Revised status                             |
| ------------------------------------ | ------------------------------------------ |
| Corrupt-save rejection               | Existing qualification retained            |
| Cross-build tree compatibility       | Accepted                                   |
| Generic optional-field tolerance     | Accepted                                   |
| Complete live old → new → old chain  | Outstanding                                |
| Actual future CELL-STAGE persistence | Deferred to CELL-STAGE qualification       |
| Save → reload → return functionality | Accepted on `602af10`                      |
| Exact authoritative continuation     | Strengthened test required on final M1 pin |
| Native Safari continuation           | Owner qualification outstanding            |
| Reload guidance P3                   | Confirmed; PHONE-LAYOUT scope              |

I would not reopen SAVE-SAFETY or classify these findings as demonstrated production data-loss regressions. The deficiencies are primarily in the breadth of the qualification claims.

# **7. Director relay**

**DIR-D150 — INDEPENDENT QUALIFICATION AUDIT**

**SAVE-ROUNDTRIP-001: partial acceptance.** All 18 reader records and both scratch-restoration records inspected. Cross-build tree compatibility and synthetic optional-field tolerance supported.

**SR-F01 P2:** xbuild.js hashes the restored current planet but reserializes the original decoded game object, not the rebuilt world. Current-planet identity also omits other planets, Roamers, system state, bank, powers and game-level stage. Require an actual chained old-build → new-build live restore/resave → old-build restore, using complete authoritative identity and separate settings checks.

**SR-F02 P2:** live.js checks gameStage through `!!g.stage`, where g is the original decoded object. powers.js snapshotGame/restoreGame do not currently retain game-level stage. Generic reader tolerance passes; live stage preservation is not established. Synthetic origin is a fair preliminary compatibility test but not actual CELL-STAGE CE-05 qualification. Do not implement CELL-STAGE prematurely.

**CONTINUE-001: functional continuation accepted, exact qualification incomplete.** Archived 10/10 phone and desktop, no page errors. Same-context reload is a valid retained-storage reconstruction test, not native Safari lifecycle qualification.

**CONTINUE-F01 P2:** tests/fp.js is a sampled, rounded 32-bit fingerprint, not complete authoritative identity. Replace with Saves.hash(Saves.snapshot()), checking settings separately.

**CONTINUE-F02 P2:** compare complete initial arm identities, verify actual slot and first-tap nonreplacement, require successful load and actual 192-step continuation in both arms. Complete final identity comparison. Register strengthened v_continue in full browser tier, both widths, with a planted omitted-field negative control.

**P3 reload guidance CONFIRMED.** Both logs reproduce it. saves.js:655–656 writes found-save guidance, but loop.js:39/:52 replace it with fresh-world advice. Combined text assertion masks the loss. Retain PHONE-LAYOUT disposition; test visible guidance separately.

No production SAVE-SAFETY regression demonstrated. No repository writes or shared-host execution. Existing results remain historical evidence.

— GPT-6.2, Independent Auditor

**Final assessment:** The Director's experiments are well directed and demonstrate working restoration mechanisms. The necessary correction is to make the tests as comprehensive as their claims before marking the corresponding M1 exit conditions fully qualified.

I inspected source and archived execution evidence only; I did not rerun the experiments. The later audit queue remains PF-R2-F01, SETTLE A–C, and WHY-SUBJECT r2.