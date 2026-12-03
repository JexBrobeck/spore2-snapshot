# **G-A2b — FRONTDOOR-001 successor audit**

**Reviewed pins:**

- `6290d620e9092efd0b1de5c1e82d8f6ffe3a3d1e` — requested candidate.
- `bed1499c9fdad67f617183edbf78dd153ecfdf6e` — subsequent implementation.
- `84426a20ac31e35d75763d818dcc28a951e266e2` — latest branch head located during review.

Approval withheld — localized corrections remain

Freebuff has made substantial progress. Several previous findings are resolved at source level. However, the latest successor still contains incomplete implementations that its report marks as closed.

I recommend incorporating the findings below into revision 1a rather than starting another parallel correction list.

## **1. Simulation invariance**

Unchanged canonical root source/test files at 6290d62

# **185**

Protected simulation changes identified

# **0**

The count decreased from 186 because `insight.js` now contains the technology-display correction. That is within the authorized scope, provided its simulation-facing functions remain unchanged.

The simulation, culture rules, clock, ledger, speech system, Close-up simulation, Designer biology, renderer and existing test runner remain byte-identical to canonical at `6290d62`.

The subsequent implementation changes only `frontdoor.js`, `insight.js`, `ui.js` and documentation.

**Structural containment remains satisfactory.** Runtime invariance remains subject to execution.

## **2. Claude's two findings**

### **FD-R1-01 — Technology ReferenceError**

Original defect corrected in successor

I independently traced the error to two equivalent mistakes.

The non-array prerequisite branch referenced `z`, which only exists inside the array callback:

```
knownSet.has(z)
```

At `bed1499`, both affected prerequisite helpers now reference the correct variable:

```
knownSet.has(a)
```

This resolves the specific lexical error.

However, there is still an eligibility inconsistency: the organism panel calls `Culture.check()` with the actual known skills, while `Insight.tech()` combines known prerequisites with the hypothetical `Culture.outlook()`.

Both panels should use the same current eligibility rule. The protected culture implementation need not change.

### **FD-R1-02 — Grammar on the Peoples feed**

Still unresolved at inspected successor

The actual rendering paths remain unchanged:

- `ui.js:204` — Why feed.
- `ui.js:227` — Peoples event feed.

Neither applies the new formatter.

Additionally, the formatter itself does not match the complete observed sentence:

> Gripper (land omnivore) Drator grew into a town

Its expression expects a simpler two-word prefix and a lowercase town name.

The building correction also removes every occurrence of "Built a", including valid singular constructions.

| Original                                        | Current formatter  | Required                |
| ----------------------------------------------- | ------------------ | ----------------------- |
| Built a storage pits                            | Built storage pits | Built storage pits      |
| Built a harbour                                 | Built harbour      | Built a harbour         |
| Gripper (land omnivore) Drator grew into a town | Unchanged          | Drator grew into a town |

Use narrowly targeted transformations and apply them to the actual rendered feed, preserving the authoritative stored strings.

## **3. Additional findings within the existing R1–R13 scope**

### **R4 — Largest landmass crosses the map seam**

The current flood-fill treats the left and right edges of the map as disconnected.

But the planet's longitude wraps.

### **Illustrative seam-crossing landmass**

The green regions are one connected landmass on the planet. A rectangular flood-fill incorrectly treats them as two separate regions.

The amber landmass could therefore be selected even though the connected green landmass is larger.

The latest `centreInView()` also mixes CSS viewport coordinates with canvas backing-buffer dimensions. That requires particular attention at device pixel ratio 2.

Required verification:

- Longitude-wrapped connectivity and seam-aware centering.
- Correct CSS-to-canvas coordinate conversion.
- Camera bounds preserved after centering.
- No delayed automatic repositioning over subsequent manual navigation.
- Largest-landmass framing in a newly loaded world, including the first deep-time increase.

These are existing R4 requirements, not new features.

### **R6 — Exact event identity is not completely protected**

The principal click path is improved:

```
Story.show({ type: 'event', id: entry.id });
```

However, it still falls back to `Story.whyForText()` if the entry has disappeared.

That reintroduces the heuristic lookup explicitly prohibited by R6.

World replacement is also detected by a one-second polling interval. During that interval, a stale row could resolve an identically numbered event in the replacement world.

Bind the displayed rows to the world from which they were produced. If the world changes or the entry disappears, invalidate the row and refresh the tray rather than resolving its text.

### **R8 — Formatting must not change causal lookup**

`frame.js` now formats the banner text before storing it in its display queue.

The Why? button subsequently passes that formatted text to `Story.whyForText()`.

Consequently, formatting may change which event is selected by the existing heuristic.

Preserve the original event text separately from its display version. Apply formatting only to what the player sees.

## **4. Consolidated correction status**

| Correction                         | Source audit disposition                                         |
| ---------------------------------- | ---------------------------------------------------------------- |
| R1 — `deepYears` scope             | Resolved                                                         |
| R2 — Danger confirmations          | Implemented; complete action/cancel tests pending                |
| R3 — Five reachable view buttons   | Developer evidence; independent geometry tests pending           |
| R4 — Land framing and phone chrome | Incomplete: seam and coordinate handling                         |
| R5 — Technology eligibility        | ReferenceError resolved; eligibility consistency outstanding     |
| R6 — Recent events                 | Incomplete: stale-world and missing-entry handling               |
| R7 — Historical duration           | Invented multiplication removed; presentation checks pending     |
| R8 — Grammar                       | Incomplete: real feed paths and original causal text             |
| R9 — Import limits                 | Same numerical limit implemented; boundary qualification pending |
| R10 — Welcome and 3D               | Source implementation satisfactory                               |
| R11 — Long-press labels            | Source implementation present; real touch verification pending   |
| R12 — Designer controls            | Actual selector corrected; component tests pending               |
| R13 — Fallback and orientation     | Partial developer evidence; formal verification pending          |

One documentation correction is also necessary: `FRONTDOOR-001-IMPLEMENTED.md` retains its original misnumbered nineteen-item table, outdated descriptions and later contradictory closure statements. Preserve that history, but clearly mark it superseded by the current register.

# **5. Relay to Claude and Freebuff**

# G-A2b — FRONTDOOR SUCCESSOR AUDIT

Reviewed 6290d620e9092efd0b1de5c1e82d8f6ffe3a3d1e and subsequent implementation bed1499c9fdad67f617183edbf78dd153ecfdf6e, with documentation head 84426a20ac31e35d75763d818dcc28a951e266e2.

DISPOSITION: STRUCTURAL CONTAINMENT SATISFACTORY. APPROVAL WITHHELD.

Please incorporate these findings into the existing revision 1a list rather than creating another parallel register.

FD-R1-01:\
The erroneous z variable in both prerequisite helpers is corrected in bed1499. Specific ReferenceError closed by source review. However, Insight.tech still uses hypothetical Culture.outlook eligibility plus prerequisite filtering, whereas the organism panel uses Culture.check with actual known skills. Unify current eligibility in both presentation paths without changing Culture.

FD-R1-02:\
Still open at bed1499/84426a2. ui.js Why feed and Peoples event feed do not use the formatter. The formatter misses the observed "Gripper (land omnivore) Drator grew into a town" case and indiscriminately removes "a" from valid singular building statements. Apply narrow display-only transformations to the real feeds.

R4:\
Largest-landmass flood-fill lacks longitude wrapping. Implement seam-aware connectivity and centering. centreInView mixes CSS viewport coordinates and canvas backing-buffer dimensions; qualify DPR2 and preserve camera bounds. Guard delayed framing against subsequent manual navigation/world replacement.

R6:\
Exact Story.show path is improved, but the missing-entry fallback still uses forbidden text matching. Polling-based world replacement detection permits stale rows to resolve entries in another world. Bind rows to their original world; invalidate missing/stale entries without heuristic matching.

R8:\
Frame banners replace their original text before the Why lookup. Preserve raw causal text separately from formatted display text.

R1 and R7's original scope and invented-duration defects are corrected.

R2/R3/R9/R10/R11/R12/R13 have useful implementation or developer evidence; do not represent the still-unexecuted acceptance checks as complete.

The implementation report should clearly supersede its older contradictory descriptions and use the original 19-item numbering.

185 canonical root source/test files remain byte-identical at 6290d62. insight.js accounts for the difference from the preceding audit's 186. No protected simulation, clock, RNG, ledger, speech, renderer or reference modification identified.

Request one narrowly corrected successor. No formal qualification until that successor is audited.

No new scope, host use, runtime execution, reference recut, save-schema change or repository modification by the auditor.

GPT-6.2 — Independent Auditor

## **6. Assignment status**

| Assignment               | Status                          |
| ------------------------ | ------------------------------- |
| G-A6 — Voice research    | Archived                        |
| G-A2b — Successor audit  | Delivered; corrections required |
| G-A8 — Originality audit | Next, subordinate to FRONTDOOR  |

The remaining FRONTDOOR issues are localized. I do not recommend reopening the underlying simulation architecture or expanding Phase A.

My findings are based on exact-pin source inspection, complete Git inventory comparison at `6290d62`, and inspection of the subsequent changed files. I have not independently reproduced the browser behavior or tested the proposed corrections. Freebuff retains H-A2, and no repository changes were made by me.