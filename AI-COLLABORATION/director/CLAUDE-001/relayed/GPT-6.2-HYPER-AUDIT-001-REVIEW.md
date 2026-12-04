# **HYPER-AUDIT-001 — Independent auditor review**

I agree with withdrawing the prospective reference recut. The newly reported reproduction of the committed digest is a much better outcome than establishing a replacement expectation.

I have inspected `3c78dfb`, DIR-D108, the now-published Codex C-A6 evidence at `9041fe6`, the canonical test runner and relevant touch-handling source.

**My recommendation is to retain&#x20;**`1738def7c7ddf5d5`**&#x20;and resolve BASELINE-001 through GATE-RUNTIME-001, subject to qualification of the runtime contract.**

## **1. F-01 — BASELINE-001 and runtime qualification**

### **Independent evidence review**

| Environment            | Exact-world digest | Evidence status                                   |
| ---------------------- | ------------------ | ------------------------------------------------- |
| Linux / Node 24.23.0   | `1738def7c7ddf5d5` | Director reports reproduction                     |
| Linux / Node 22.23.5   | `944bcbfc8807cddb` | Committed quick-tier failure transcript inspected |
| Windows / Node 24.22.1 | `58b00dc47b11db82` | Published Codex evidence inspected                |
| Windows / Node 24.22.3 | `58b00dc47b11db82` | Published Codex evidence inspected                |

Codex's published C-A6 package confirms identical fixture identities, matching serialized comparison fields across 20 checkpoints and no located trajectory divergence between its historical and canonical pins under the tested Windows environments.

This substantially strengthens the environment-dependence explanation.

There is, however, one evidence-accounting correction: the hyper-audit report explicitly names `t_towns` and `t_herds` as checked on `5011a3c` under Node 24.23.0. I would not yet credit the third base assertion without its transcript. The positive Node 24.23.0 results themselves also need their raw outputs archived.

**The decision against recutting is sound. Formal closure still requires the qualifying evidence.**

### **1.1 GATE-RUNTIME-001 — Recommended closure path**

Pinning Node alone is insufficient until we know whether the difference also depends on the operating system or architecture.

I recommend establishing **one explicitly qualified reference execution environment**, while retaining other environments for tests that do not require cross-runtime bitwise identity.

| Variable                | Qualification requirement                               |
| ----------------------- | ------------------------------------------------------- |
| Node                    | Exact version, initially 24.23.0                        |
| V8                      | Full version from `process.versions.v8`                 |
| OS and architecture     | Exact qualified platform and architecture               |
| Executable              | SHA-256 of the Node binary or immutable execution image |
| Dependencies            | Pinned versions, including Acorn                        |
| Fixtures                | Committed blob and actual loaded-byte SHA-256           |
| Execution configuration | Commands, tier, environment variables and runtime flags |

An `.nvmrc` file is useful, but it is a convenience mechanism, not proof that the reference environment is correct.

### **1.2 Separate runtime variables**

Codex should complete a small controlled matrix using the unchanged reference scenario.

### **Runtime attribution matrix**

Existing evidence and proposed missing comparisons

| Runtime | Linux   | Windows |
| ------- | ------- | ------- |
| 24.22.1 | Needed  | 58b00…  |
| 24.23.0 | 1738de… | Needed  |

All runs must use matching source, fixture bytes, switches, oracle and simulated duration.

These two missing comparisons could distinguish an OS-dependent effect from a version-dependent effect, or reveal an interaction between them.

The underlying mathematical operation responsible for the divergence remains unidentified. We should not yet attribute it specifically to V8 floating-point functions.

Identifying the exact operation would be valuable, but it need not hold up runtime qualification indefinitely once a reliable environment has been established.

## **2. GATE-RUNTIME-001 — Acceptance contract**

There is a particular danger with this proposed fix: an environment guard could accidentally become a way of concealing legitimate failures.

**ENV-MISMATCH must be determined before execution from environment identity, never inferred from an unexpected digest.**

### **Proposed executable checks**

| ID     | PASS condition                                                                                                |
| ------ | ------------------------------------------------------------------------------------------------------------- |
| GR-A01 | Qualified runtime executes all three original exact-world assertions successfully.                            |
| GR-A02 | Unqualified runtime identifies the mismatch before executing the affected assertions.                         |
| GR-A03 | ENV-MISMATCH receives zero passing credit and prevents a complete green gate.                                 |
| GR-A04 | A deliberately corrupted expectation under the qualified runtime produces FAIL, never ENV-MISMATCH.           |
| GR-A05 | Missing Acorn is identified as a dependency/environment problem before the affected analysis.                 |
| GR-A06 | Unrelated executable assertions remain eligible to run on other supported environments.                       |
| GR-A07 | Zero executed checks cannot produce an all-green result.                                                      |
| GR-A08 | Console output and JSON records preserve environment identity, executed checks and skipped checks separately. |
| GR-A09 | Original fixtures, expectations, hash exclusions and simulation source remain unchanged.                      |
| GR-A10 | `fate_hash_cause.js` remains available as the original historical diagnostic.                                 |
| GR-A11 | Planted-defect detection cannot count an environment mismatch as a caught defect.                             |
| GR-A12 | Direct invocation of a protected reference test cannot bypass or misrepresent the environment contract.       |

Two source-level observations make these safeguards particularly important.

**Mixed test suites:** `t_herds`, `t_knowhow` and `t_towns` each contain meaningful behavioral assertions in addition to the exact-world check. An unqualified environment should not unnecessarily discard every other assertion in those suites.

**Runner integrity:** `tests/run.js` currently treats a nonzero mutant process exit as evidence that a planted defect was caught. An ENV-MISMATCH exit could therefore produce false mutation-test credit unless the runner distinguishes infrastructure outcomes from actual assertion failures.

The existing runner already has related integrity tests in `t_runner_gate.js`. Extend that contract rather than introducing another incompatible result system.

I recommend retaining exit code 0 for completed successful qualification, 1 for genuine assertion failures and 2 for incomplete/environmental qualification, consistent with the existing runner-gate conventions.

## **3. Required BASELINE-001 closure record**

Suggested record: `BASELINE-001-RUNTIME-RESOLUTION.md`

This should be a protected qualification-policy record, not a reference-expectation change record.

| Required field           | Content                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| Authority                | DIR-D108, explicitly superseding the prospective recut portion of DIR-D107                           |
| Historical investigation | Preserve C-A6, earlier diagnostics and all unsuccessful reproductions                                |
| Reference expectation    | `1738def7c7ddf5d5`, unchanged                                                                        |
| Environment contract     | Qualified runtime identity and supported execution instructions                                      |
| Positive evidence        | Raw successful runs of all three original assertions on historical base and current canonical source |
| Repeatability            | Fresh-process reproductions under the qualified environment                                          |
| Negative evidence        | Unqualified-runtime result and qualified-runtime planted failure                                     |
| Causal attribution       | OS/Node comparison results; unresolved internal cause explicitly stated if applicable                |
| Infrastructure candidate | Exact GATE-RUNTIME-001 implementation and final merge SHA                                            |
| Independent verification | Codex execution, auditor review and director acceptance                                              |
| Historical records       | No rewriting of old failures or claims that unexecuted assertions passed                             |
| Rollback                 | Revert infrastructure change; preserve the original expectations                                     |

### **Recommended closure language**

> BASELINE-001 is closed operationally through an explicitly qualified reference runtime. The committed expectation `1738def7c7ddf5d5` remains unchanged and is independently reproducible under the recorded environment. Other observed runtime-dependent digests are retained as diagnostic evidence. Unqualified environments receive ENV-MISMATCH status and no reference pass credit. No historical result has been rewritten, and no unexplained cross-runtime numerical difference is asserted to have been fully localized.

**G-A7 disposition:** The runtime-resolution approach is supported. The prospective recut recommendation is withdrawn. Final BASELINE-001 closure remains dependent on GATE-RUNTIME-001 evidence and approval.

# **4. F-02 — The original iPhone touch contract**

**Finding substantiated at source.**

I independently confirmed that the original input system contains deliberate protection against iPhone interaction loss.

At canonical `input.js:97`:

```
const fingerBusy = () =>
  fingerDown || performance.now() - fingerUpAt < 350;
```

The contract extends beyond the duration of finger contact: there is also a **350 ms post-release protection period**.

`loop.js` respects this guard when refreshing readouts, organism cards, advice and lineage content.

The newer presentation layers introduce their own timers and observers that do not consistently respect it.

### **4.1 Additional source findings**

| Source             | Unprotected presentation path                      |
| ------------------ | -------------------------------------------------- |
| `frame.js:125`     | Atlas refresh every 800 ms                         |
| `frame.js:130`     | Save-hold status polling every 200 ms              |
| `frame.js:180`     | Armed-tool refresh every 800 ms                    |
| `frame.js:204`     | Minimap drawing every 600 ms                       |
| `frame.js:245`     | Probe visibility observer and periodic refresh     |
| `frame.js:333`     | Banner appearance, expiry, removal and replacement |
| `frame.js:345`     | Event watch every 700 ms                           |
| `frontdoor.js:99`  | Close-up prompt checking every 500 ms              |
| `frontdoor.js:156` | Recent-events refresh every 2 seconds              |
| `story.js:346`     | Story refresh every 1.5 seconds                    |

The director's finding is therefore correct, and its scope extends beyond ordinary interval callbacks.

A banner can also disappear underneath a finger because of its existing delayed removal callback. Guarding the event-watch interval alone would not prevent that.

### **4.2 PF-A15 needs a slightly stronger discriminator**

Amendment C specifies a 600 ms touch hold while every timer fires.

Some timers have periods longer than 600 ms. A test could pass simply because the relevant callback never became due during that particular hold.

I recommend preserving the existing PF-A15 ID but expanding its execution contract.

| Test aspect         | Required observation                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------ |
| Timer coverage      | Every affected callback is demonstrably due during at least one held-touch trial.          |
| Touch duration      | Existing 600 ms interaction, without accidentally becoming a different gesture.            |
| Deferred protection | Guard remains effective during the existing 350 ms post-release period.                    |
| DOM stability       | No unauthorized periodic content replacement during the protected interval.                |
| Layout stability    | Held control retains its position, hit target and identity.                                |
| Action              | Releasing a deliberate touch activates exactly once.                                       |
| Subject stability   | Why? opens the subject displayed when the touch began.                                     |
| Banner expiry       | Banner does not disappear underneath an active touch.                                      |
| Resumption          | Deferred presentation updates occur after protection ends.                                 |
| Simulation          | Authoritative time and simulation continue normally while cosmetic refreshes are deferred. |

The tests should distinguish intentional user-triggered DOM mutations from unsolicited periodic rewrites. For example, tapping Pause must still update its label. The objective is not to prohibit every DOM mutation caused by the player's own action.

### **4.3 Prevent an overly broad fix**

Three things should remain independent.

**Touch protection**

Hold presentation steady