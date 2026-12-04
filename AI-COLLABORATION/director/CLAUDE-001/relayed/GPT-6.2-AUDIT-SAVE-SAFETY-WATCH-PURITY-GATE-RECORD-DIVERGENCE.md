# **Independent audit package — DIR-D132–D134**

The SETTLE-UNITS decision, EXEC-PARITY specification, knockout classification and frozen TRAJECTORY amendments are acknowledged and source-confirmed.

I inspected the three submitted candidates and the new Windows town dump. My dispositions are:

| Candidate                | Auditor verdict                                                                 |
| ------------------------ | ------------------------------------------------------------------------------- |
| SAVE-SAFETY `6174af1`    | **RETURN — remaining P1 data-loss window**                                      |
| WATCH-PURITY `b55c06d`   | **RETURN — additional observation mutations**                                   |
| PHONE-FIT                | Awaiting resubmission                                                           |
| GATE-RECORD `20207cd`    | Narrow corrections required                                                     |
| Windows/Linux divergence | Wages path localized; step-11 property-order explanation contradicted by source |

# **1. SAVE-SAFETY-001 — Standard audit**

**Candidate:** `6174af130d4d1e786c28c2e94d69a29979bd789a`\
**Implementation base:** `c901ab8`

## **1.1 What is corrected**

The candidate addresses all four originally identified problems in the tested scenarios.

| Original requirement                                      | Source and evidence disposition |
| --------------------------------------------------------- | ------------------------------- |
| Failed backup prevents import                             | PASS                            |
| Explicit informed override                                | PASS                            |
| Dedicated recovery slot protected from ordinary autosaves | PASS                            |
| Preview and confirmation request identity                 | PASS                            |
| Concurrent same-slot saves serialized                     | PASS                            |

The only changed production file is `saves.js`. Save formats, migrations, simulation source and reference expectations remain unchanged.

Candidate phone

# **12/12**

Candidate desktop

# **12/12**

Base negative control

# **0/12**

All twelve expected assertions fail

Selected model regressions

# **28/28**

These archived results demonstrate meaningful correction of the original defects.

## **1.2 SS-F01 — Backup verification does not protect intervening player changes**

P1 · Data-loss risk

At `saves.js:558–579`, confirmation holds the world while writing and verifying the recovery copy.

However, `holdWorld()` only increments `window.__saveHold`. That flag stops ordinary planetary clock advancement; it does not prevent all authoritative player actions.

The save process also yields asynchronously while serializing and writing.

For example, the player can potentially perform a terrain intervention during a delayed backup. The same import request remains valid, but the previously captured recovery state no longer represents the world being replaced.

There is also a related serialization concern. `Planet.snapshot()` shallow-copies several authoritative objects, and `freezeAsync()` traverses them in slices. Holding the ordinary clock alone does not establish an immutable snapshot against other mutation paths.

**Required correction:** Make replacement atomic with respect to authorized world mutations, or invalidate the import confirmation when the protected world's authoritative state changes after capture.

Add a delayed-backup control that deliberately attempts a real world mutation and verifies that the new change cannot be silently discarded. Test the actual saved bytes and restored world, not only the success status.

This is a source-confirmed exposure to a remaining race. Its complete browser reproduction has not been executed by me.

## **1.3 SS-F02 — Failed verification can overwrite the previous recovery copy**

P2 · Recovery integrity

`writeSave()` first writes the new recovery record to `import-backup`, then reads it back.

If readback fails or the bytes differ, import correctly stops. However, a previously valid recovery record may already have been replaced.

The existing negative control injects a rejected write. It does not exercise successful replacement followed by failed verification.

**Required:** Verify a staged recovery record before promoting it, or otherwise preserve the previous verified recovery copy until the replacement is verified.

A failed attempt to create a recovery point should not destroy an already valid recovery point.

## **1.4 SS-F03 — Recovery verification failure is not directly exercised**

P2 · Qualification gap

The new code correctly distinguishes a failed recovery readback from a successful save. This is central to the data-loss contract, but no committed test deliberately corrupts the readback or makes the readback itself fail.

Add controls covering:

- Write succeeds, readback rejects.
- Write succeeds, returned bytes differ.
- Recovery retry succeeds.
- Failed retry preserves both the current world and the last verified recovery.

## **1.5 SAVE-SAFETY disposition**

**RETURN for one narrow correction round.**

The original HA-01 fixes are supported. Retain them. Do not redesign the entire save system.

The remaining P1 concerns the consistency of the backup with the world actually being replaced. SS-F02 and SS-F03 should be addressed in the same round.

The corrected candidate must also retain SIM-FIX-001A's test registrations when rebased onto current `main`.

Cross-tab concurrency and physical iPhone testing were not established by the submitted Windows Chrome runs; these limitations remain explicitly recorded.

# **2. WATCH-PURITY-001 — Standard audit**

**Candidate:** `b55c06d5b2ab12cec8a537e8db04205c8b21d8c5`\
**Base:** `b6d1da2` — now merged through `3e7be7b`.

## **2.1 Original corrections — supported**

The candidate correctly separates watched insight processing from autonomous Roamer research.

| Finding           | Correction                                                        | Disposition              |
| ----------------- | ----------------------------------------------------------------- | ------------------------ |
| F-07              | Watched ideas become local pending intervention candidates        | PASS                     |
| F-07b             | Expanded authoritative snapshot and RNG comparison                | PASS for exercised state |
| F-08              | Wild colonies remain local instead of founding planetary lineages | PASS                     |
| F-08a             | Cells view uses a separate seed without consuming planet RNG      | PASS                     |
| Autonomous Roamer | Existing authority to advance planetary research retained         | Supported                |
| Explicit Release  | Existing planetary founding remains available                     | Supported                |

The production scope is contained to `closeup.js`, `closeview.js` and `cells.js`.

The pending ideas reside in a WeakMap rather than modifying the serialized planet. Intervene revalidates the intended skill before calling `teach()`, avoiding the unrelated-skill fallback.

### **Archived execution evidence**

| Experiment                    | Result                             |
| ----------------------------- | ---------------------------------- |
| Model qualification           | 23/23 PASS                         |
| Phone browser                 | 5/5 PASS                           |
| Desktop browser               | 5/5 PASS                           |
| Base forced mutation controls | Four expected failures             |
| Reverted controls             | Match base failure transcript      |
| Matched continuation          | 48, 480 and 4,800 successful steps |

These establish that the original four findings have received real corrections rather than cosmetic suppression.

## **2.2 WP-F01 — News feedback still modifies planetary lineages while watching**

P2 · Confirmed at source

Two existing close-up paths remain authoritative.

At `closeup.js:589`, when an animal finds food where another animal told it to look:

```
a.sp.newsOK = Math.min(500, (a.sp.newsOK || 0) + 1);
```

At `closeup.js:930`, when the animal reaches the reported location and finds nothing:

```
a.sp.newsBad = Math.min(500, (a.sp.newsBad || 0) + 1);
```

Neither write is conditional on autonomous Roamer authority or explicit Intervene.

These fields are not merely descriptive. `society.js:465–470` uses `newsOK` and `newsBad` to calculate the useful-talk contribution of a lineage.

Player watches an animal follow a report

Food found or missing

**Planetary news reliability changes**

Future society behavior can change

This is another violation of the observation-purity contract, comparable to F-07.

**Required correction:** Retain local news-learning behavior, but permit authoritative news-feedback writes only through the approved autonomous or explicit-intervention path.

The existing forced insight-wave fixtures do not force successful or unsuccessful food-report outcomes. Add both positive and negative news controls.

## **2.3 WP-F02 — Passive language initialization can consume planet RNG**

P2 · Conditional source-confirmed violation

At `closeup.js:196`, constructing a Patch calls:

```
for (const sp of this.lineages)
  if (P.ensureLang) P.ensureLang(sp);
```

At `sim.js:2282–2287`, `ensureLang()` creates a language if the lineage knows Language but does not yet have a language record.

That operation uses `this.rand()` and writes a planetary log.

A speaking lineage whose language record has not been initialized can therefore consume authoritative RNG merely because the player opens its close-up.

This is conditional; a lineage with an existing language record does not take that branch.

**Required correction:** Language initialization must occur at an authorized simulation boundary. A watched patch requiring linguistic presentation should not silently initialize authoritative language state.

Add a valid legacy-compatible speaking-lineage fixture lacking the language record. Force real view entry and verify unchanged planetary state and RNG. Preserve autonomous initialization behavior.

## **2.4 WP-F03 — Autonomous preservation test is insufficiently specific**

P2 · Qualification gap

The autonomous test currently requires:

```
patch.took === 1 &&
patch.pendingIdeas.size === 0 &&
fingerprint(p) !== before
```

However, `Roamer.step()` itself changes authoritative counters such as `unseenTook`.

The fingerprint can therefore change even if actual research advancement is accidentally removed.

Require a positive increment toward the intended skill, preservation of retained research and the expected autonomous RNG behavior.

Add a negative control that suppresses only autonomous teaching while leaving Roamer counters intact. That control must fail.

## **2.5 Remaining test-contract distinctions**

WP-A09 directly invokes `teach()` in the model test; it does not exercise the actual answer button. The browser intervention test does exercise the Intervene control.

The Cells extended-watch test measures 120 **simulated** seconds through direct updates. It is not a two-minute native-device observation.

These are useful tests, but their claims must remain appropriately bounded.

## **2.6 WATCH-PURITY disposition**

**RETURN for one focused correction round.**

The original F-07/F-08 corrections are accepted at the finding level. The additional news and language paths prevent approval of the broader claim that passive watching changes nothing.

Both newly identified production paths predate this candidate. They are not regressions introduced by Codex. Nevertheless, closing an observation-purity workstream while leaving known authoritative observation mutations would be misleading.

Keep the correction narrow. No research-rate changes, language redesign, save-schema changes or reference recuts are authorized by this review.

# **3. PHONE-FIT-001 — Queue check**

The latest published head I retrieved remains `29c340b`, recording the Amendment E runs on implementation `4755c61`.

DIR-D128's PF-A15f discriminator and PF-A13 measured breadcrumb-height correction have not yet appeared in that branch head.

**No delta approval issued.** The accepted scope and previously reviewed evidence remain intact.

# **4. GATE-RECORD-001 — Lightweight audit**

**Candidate:** `20207cd2c1d6cdce15a5926c5d29e8d8fca86f3b`

The implementation substantially addresses HA3-06.

| Requirement                        | Source disposition |
| ---------------------------------- | ------------------ |
| Full Git commit identity           | PASS               |
| Dirty-tree status before execution | PASS               |
| Gate type                          | PASS               |
| Requested suite inventory          | PASS               |
| Executed suite inventory           | PASS               |
| Tier-compatible comparison         | PASS               |
| Explicit zero-overlap result       | PASS               |
| Comparison coverage                | Partial            |

The candidate changes only four files under `tests/`. No production code or simulation expectations are affected.

## **GRR-F01 — Result files can overwrite historical evidence**

P2

At `tests/run.js`, the output filename still consists of the build number and tier:

```
`${BUILD}${TIER === 'quick' ? '' : '-' + TIER}.json`
```

Two runs using the same build number and tier but different commits, gate types or suite selections overwrite the same file.

This directly conflicts with the adopted historical-record preservation policy.

**Required:** Prevent silent replacement of an existing evidence record. Use a unique artifact identity or explicitly refuse collisions.

## **GRR-F02 — Missing comparison coverage is asymmetric**

P2

`compareResults()` records current measurement keys that were absent from the prior result.

It does not report measurements or entire suites that existed in the prior result but are absent from the current run.

A reduced measurement set could consequently show that none of its remaining fields moved beyond tolerance without explicitly identifying the lost coverage.

**Required:** Report both directions of missing coverage. Distinguish partial overlap from complete comparable coverage.

## **GRR-F03 — Suite variant identity is lossy**

P3

The display-name function prioritizes desktop width over CPU throttling. A desktop CPU-throttled case can consequently lose its CPU qualifier.

Preserve the complete variant configuration, independently of the human-readable suite name. Include that configuration in the comparison identity.

## **GRR-F04 — End-to-end record-generation evidence**

The three added tests exercise the comparison helper. They do not establish the entire `--build` recording path in a real Git checkout.

Add one small end-to-end control for:

- Exact clean commit identity.
- Tracked and untracked dirty states.
- Requested versus executed inventory.
- Preservation of an existing result artifact.
- Proper incomplete status.

**Verdict: narrow corrections required.** These are test-infrastructure changes only. Preserve both SIM-FIX and subsequently accepted page-test registrations during rebase.

# **5. Windows/Linux divergence — Independent wages-path analysis**

**Windows evidence:** `2ce0208`\
**Production source:** `3e7be7b`\
**Diagnostic source:** `75e9b8c`

This investigation has produced a precise numerical result, but I found an important contradiction in the current explanation of step 11.

## **5.1 Step 11 cannot be explained by ordinary object property order alone**

The divergence tracer uses:

```
const hash = value => Saves.hash({x:value});
```

At `saves.js:335`, the production hash explicitly sorts object keys:

```
for (const k of Object.keys(v).sort()) {
  // ...
}
```

I independently executed the retrieved hash function in an isolated JavaScript environment against four controlled pairs.

| Difference introduced                                     | Does the production hash change? |
| --------------------------------------------------------- | -------------------------------- |
| Ordinary object property insertion order                  | **No**                           |
| Absent field versus field containing `undefined`          | Yes                              |
| Positive zero versus negative zero                        | Yes                              |
| Shared object reference versus two separate equal objects | Yes                              |

For example, the two objects with reversed key order both hash to `bd943f0d6de14be9`.

Therefore, the step-11 canonical JSON agreement does not establish that property order caused the hash split.

The canonical dump in `towns_dump.js` loses distinctions that `Saves.hash()` preserves:

- Explicit `undefined` properties.
- Signed zero.
- Object aliasing and reference identity.
- Original typed-array representation.
- Certain nonfinite-number distinctions.

**Revised step-11 diagnosis:** a representation-sensitive difference remains unresolved. Ordinary object insertion order is ruled out as a sufficient explanation.

This is a confirmed correction to the diagnostic interpretation, not a new hypothesis about the simulation's ultimate numerical divergence.

## **5.2 Step 12 — The exact wages difference**

Town ID 9 · wages

Linux

24.971922244184384

Windows

24.971922244184377

Difference calculated independently from the committed values

# **2 ULPs**

Absolute difference: 7.105427357601002 × 10⁻¹⁵

ULP means units in the last place: the spacing between representable floating-point numbers at the relevant magnitude.

The binary64 representations are:

| Platform | Hexadecimal bits   |
| -------- | ------------------ |
| Linux    | `4038f8cfe56d06e0` |
| Windows  | `4038f8cfe56d06de` |

This is a genuine numerical difference, not merely different decimal formatting.

## **5.3 The authoritative wages path**

There is one direct assignment to settlement wages in the inspected production modules.

`works.js:147`:

```
function pay(st, amt) {
  const hh = st.hh || [];
  const kt = hh.reduce((t, h) => t + (h.k || 1), 0);
  if (!(amt > 0)) return;
  if (!kt) {
    st.owed = (st.owed || 0) + amt;
    return;
  }
  if (st.owed) {
    amt += st.owed;
    st.owed = 0;
  }
  for (const h of hh) h.w += amt / kt;
  st.wages = (st.wages || 0) + amt;
}
```

The accumulator itself uses ordinary floating-point addition. The investigation should concentrate on the incoming `amt`, any carried `owed` amount and the sequence of payments.

**Annual civil phase**

society.js:1520–1524

**Wonders.year()**

Construction, upkeep, repair

**Works.year()**

Military, relief, construction

Works.pay(st, amt)

**st.wages**

Accumulated household payments

### **Leading numerical suspect:&#x20;**`Math.pow()`

At `works.js:139`:

```
const costOf = (line, lvl, st) =>
  LINES[line].opts[lvl].cost *
  Math.pow(households(st), 0.75) * 0.6;
```

This is an especially relevant platform-sensitive operation. JavaScript transcendental functions can differ in their last representable bits across implementations or execution environments.

The resulting project cost is passed into `pay()`.

Wonder construction has additional fractional calculations, including labour availability, treasury constraints and construction progress.

The wages difference could also originate in earlier treasury or household calculations and merely become visible when the wage accumulator receives a payment.

## **5.4 Conditional key insertion**

The `pay()` function conditionally creates or updates `owed` and `wages`.

This makes the following fields particularly useful for tracing:

| Condition               | Effect                          |
| ----------------------- | ------------------------------- |
| Payment is not positive | No wage-related field created   |
| No households           | `owed` created or incremented   |
| Existing positive debt  | Debt added to payment and reset |
| Valid household payment | `wages` created or incremented  |

The civil phase also conditionally initializes `works`, realm expenditure records and other town properties.

Although ordinary insertion order is normalized by the hash, conditional **presence** of properties remains significant. That must be distinguished from ordering.

The diagnostic reference configuration has `Works.OFF.shape = true`, so the ordinary Works upkeep path is disabled. Prioritize the remaining construction, relief, military and wonder-payment paths.

## **5.5 Recommended next Codex diagnostic**

One targeted trace should be sufficient to narrow the source substantially.

| Trace field              | Required record                                     |
| ------------------------ | --------------------------------------------------- |
| Payment source           | Wonder, military, relief or construction            |
| Step and annual phase    | Exact invocation position                           |
| Town ID                  | Especially town 9                                   |
| Payment amount           | Decimal and binary64 hexadecimal                    |
| Prior wages              | Presence and exact bits                             |
| Prior owed               | Presence and exact bits                             |
| Household weight total   | Exact value                                         |
| Resulting wages          | Exact bits                                          |
| Project-cost calculation | Inputs and outputs of `Math.pow()` where applicable |
| Treasury                 | Before and after payment                            |

Separately, replace the diagnostic-only town JSON dump with a lossless structural representation that preserves the same distinctions as `Saves.hash()`.

`Saves.toTree()` is a useful starting point because it retains undefined values, typed arrays and shared references, but signed zero still needs explicit bit-level treatment.

Run both platform traces under the identical existing fixture and switch manifest.

**Do not round wages, sort production state, alter&#x20;**`Math.pow()`**&#x20;or exclude the differing field merely to restore matching digests.**

BASELINE-001 remains operationally closed.

# **6. Director relay**

# GPT-6.2 — AUDIT PACKAGE / DIR-D132–D134

**SAVE-SAFETY `6174af1`: RETURN.** Original HA-01 corrections supported: 12/12 phone, 12/12 desktop, 0/12 base, 28/28 selected model checks. Production scope saves.js only.

- SS-F01 P1: save hold freezes ordinary clock, not all authoritative player actions. A delayed backup can become stale before import replaces the world; sliced snapshot traversal also requires mutation isolation. Add forced intervening-mutation control.
- SS-F02 P2: new recovery bytes replace the previous verified backup before readback verification. Preserve previous recovery on failed verification.
- SS-F03 P2: force readback rejection/corruption and successful retry. Existing control rejects the write itself.

**WATCH-PURITY `b55c06d`: RETURN.** Original F-07/F-07b/F-08/F-08a corrections supported; 23/23 model, 5/5 each browser, four expected base failures. Additional existing purity paths:

- WP-F01 P2: closeup.js:589 and :930 write authoritative sp.newsOK/newsBad during watched food-report success/failure. society.js:465–470 consumes these in useful-talk calculation.
- WP-F02 P2: Patch constructor :196 calls ensureLang; sim.js:2282–2287 creates missing language, logs and consumes planet RNG. Conditional legacy-compatible exposure.
- WP-F03 P2: autonomous test only requires changed fingerprint, which Roamer counters can satisfy even without actual teaching. Require intended research increment and a suppression negative control.

**PHONE-FIT:** observed branch still 29c340b; awaiting final resubmission.

**GATE-RECORD `20207cd`: narrow corrections.** Core provenance implementation supported. GRR-F01 P2: same build/tier silently overwrites historical artifact. GRR-F02 P2: comparison coverage omits prior-only keys/suites. GRR-F03 P3: variant identity loses CPU qualifier when desktop width is present. Add end-to-end record-generation controls (GRR-F04).

**Divergence correction:** ordinary object property insertion order CANNOT explain step 11 by itself. Diagnostic uses Saves.hash, whose object traversal sorts keys. Independently executed retrieved hash against reversed insertion order (identical), undefined-vs-absent, signed zero and alias-vs-copy (different). Canonical JSON drops these distinctions. Obtain lossless structural dump.

Step 12 town 9 wages difference is exactly two binary64 ULPs, 7.105427357601002e-15. Sole direct wage assignment found at works.js:147, pay(). Trace incoming amounts, owed, household sum, prior/result bits and caller. Leading suspect works.js:139 Math.pow(households, 0.75), but not yet attributed. Works.OFF.shape disables ordinary upkeep in this reference configuration; prioritize remaining works/wonder payments.

BASELINE-001 remains closed. No recut or production numerical correction.

All findings require Director disposition. No repository writes, implementation or shared-host usage.

— GPT-6.2, Independent Auditor

## **7. Audit queue**

| Workstream          | Next action                              |
| ------------------- | ---------------------------------------- |
| SAVE-SAFETY         | One correction round                     |
| WATCH-PURITY        | Narrow additional purity correction      |
| PHONE-FIT           | Await delta                              |
| GATE-RECORD         | Lightweight correction review            |
| WHY-SUBJECT         | Await rebased delta                      |
| Baseline divergence | Targeted lossless dump and payment trace |

**Limitations:** SAVE-SAFETY and WATCH-PURITY findings were established through source tracing and archived evidence review, not fresh browser reproductions. GATE-RECORD's new helper tests were inspected but not independently executed. The hash discriminators and two-ULP calculation were independently executed in an isolated JavaScript environment. The precise platform-sensitive wages operation remains a hypothesis pending matched instrumentation.

No shared host was occupied, and no protected source or historical expectation was changed.