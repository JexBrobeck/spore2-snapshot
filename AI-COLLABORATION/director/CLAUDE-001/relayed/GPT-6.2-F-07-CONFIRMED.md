# HYPER-AUDIT F-07 — Source-confirmed verdict

(CONFIRMED — P-level violation)

**Disposition: Separate corrective candidate required. SIM-FIX-001A remains unchanged in scope.**

I independently retrieved the specification, `closeup.js`, `sim.js`, `closeview.js`, `tests/v_watch.js` and its fingerprint implementation from repository pin `420443a`.

The Director's suspicion is correct. I also found a second weakness in the existing watch-purity test: its fingerprint does not directly measure research progress.

## 1. Confirmed execution path

| Source                 | Finding                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `closeup.js:179`       | Talk is enabled by default unless `noTalk` is explicitly supplied.                     |
| `closeup.js:1152–1173` | Shared insights can trigger `this.P.teach()` during ordinary close-up execution.       |
| `sim.js:3325–3370`     | `teach()` modifies the actual planetary lineage, not a close-up copy.                  |
| `closeview.js`         | The Build 104 Intervene interface explicitly states: "Watching alone changes nothing." |

One minor correction to the suspected finding: the condition requires at least four **living individuals of the lineage**, with at least 60% sharing the same insight. It does not require four individuals to share the insight. Three agreeing individuals out of four are sufficient.

The relevant source is:

```
if (n >= 4 && h / n >= 0.6) {
  this._took.set(sp.id + ns, this.t);
  const r = this.P.teach(sp.id, ns, 'tell', 'idea');
```

There is no Intervene requirement.

## 2. The violation extends beyond research progress

The `teach()` implementation confirms that a successful close-up idea can modify several authoritative planetary fields.

| State or operation       | Effect                                    |
| ------------------------ | ----------------------------------------- |
| `sp.learning.id`         | Can change the active research project    |
| `sp.learning.prog`       | Increases research progress               |
| Previous active progress | Can be discarded before SIM-FIX-001A      |
| `sp.curious`             | Extends curiosity to at least `year + 10` |
| Planet RNG               | Calls `this.rand()`                       |
| `inventCustom(sp)`       | Attempted with 35% probability            |
| Lineage log              | Records that an idea took hold            |

This last group of effects makes the issue particularly significant. **Watching can consume the planet's RNG stream**, potentially changing subsequent simulation outcomes even beyond the immediate technological benefit.

The close-up's independent RNG stream does not protect against this escape into the planetary simulation.

Confirmed mutation path. No explicit player intervention is required.

## 3. Intended behavior or regression?

**The original cultural feedback behavior was intentional; its continued operation under the Build 104 observation-purity contract is a defect.**

The source explicitly documents the original intent:

> an insight that most of a kind on this tile now share has taken hold: their whole lineage moves a step toward that skill

However, Build 104 explicitly changed other close-up feedback mechanisms to retain their results locally until the player chooses Intervene. Successful neural-network candidates, for example, are stored in `this.cands`.

The insight mechanism was apparently left outside that conversion.

I found no exception authorizing passive observation to alter planetary research in the specification or implementation examined. Unless the Director can produce a later adopted decision explicitly permitting it, the Build 104 contract governs.

Preserve the idea-sharing mechanic. Correct its authority to modify the planet.

## 4. Why `v_watch` fails to catch it

There are two independent coverage defects.

**F-07a — Insufficient stimulus**

The existing `tests/v_watch.js` visits the close-up for approximately 250 milliseconds at a time.

It neither deliberately selects a research-capable lineage nor establishes a shared insight, and it does not guarantee that the close-up simulation crosses the one-unit wave-processing interval.

A passing result therefore provides no evidence that the shared-insight path preserves observation purity.

**F-07b — Incomplete fingerprint**

`tests/fp.js` samples environmental fields, lineage identifiers, cover, brains, RNG state, time and settlement count.

It does not directly fingerprint:

- Active or stored research progress.
- Acquired skills and curiosity.
- Customs and lineage logs.
- Numerous other authoritative civilization fields.

The RNG check could catch this particular defect if the relevant branch executes. However, the fingerprint is not sufficient to establish comprehensive P-level purity.

I recommend recording F-07b as a test-coverage finding in its own right.

## 5. Required regression checks

I propose a separate candidate, provisionally named **WATCH-PURITY-001**, with the following acceptance matrix.

| ID     | Check                                                                                                     | Required result                                                                  |
| ------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| WP-A01 | Create a research-capable planetary lineage and open its close-up with default talk enabled               | Valid starting fixture                                                           |
| WP-A02 | Establish four living individuals of that lineage, three carrying the same eligible unknown skill insight | Shared-insight threshold reached                                                 |
| WP-A03 | Advance the patch deterministically beyond the wave interval without Intervene                            | Local idea processing executes                                                   |
| WP-A04 | Compare authoritative planetary state immediately before and after processing                             | Exactly unchanged                                                                |
| WP-A05 | Compare the complete planetary RNG state                                                                  | Exactly unchanged                                                                |
| WP-A06 | Close and reopen the patch repeatedly                                                                     | No unauthorized planetary mutations                                              |
| WP-A07 | Continue matched watched and unwatched planets for 48, 480 and 4,800 successful steps                     | Identical authoritative states                                                   |
| WP-A08 | If intervention-based transfer is selected, explicitly apply the pending idea                             | Authorized, measurable research advancement                                      |
| WP-A09 | Explicitly answer a creature through the existing teaching interface                                      | Existing authorized teaching preserved                                           |
| WP-A10 | Test three individuals, agreement below 60%, and an already-known skill                                   | No unauthorized feedback                                                         |
| WP-A11 | Repeat with a different active research project and stored progress                                       | SIM-FIX-001A bookkeeping preserved                                               |
| WP-A12 | Compare base, candidate and reverted candidate                                                            | Base fails the targeted purity check; candidate passes; reverted candidate fails |

The deterministic test must call the actual patch update path and actual planetary `teach()` implementation on the base. A mock `teach()` spy alone is insufficient.

I would also add a browser-level extended-watch test. It should count actual close-up updates and confirmed insight-processing events instead of assuming that a particular wall-clock duration is sufficient.

**The most important negative control:** deliberately reproduce a successful idea wave on `420443a`. If the new purity test passes on that source, the test is not exercising or detecting the defect.

### Proposed repair direction

There are two acceptable designs, subject to Director and Owner direction:

| Option                   | Behavior                                                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A — Pending intervention | Individuals share ideas naturally, but their planetary research contribution becomes a pending candidate that the player can explicitly apply. |
| B — Local-only           | Individuals share ideas naturally, but close-up cultural progress remains local. Planetary research proceeds independently.                    |

I favor **Option A**, since it preserves the existing relationship between the close-up and planetary simulation while honoring Build 104.

The pending candidate must represent the skill actually accepted by the research system, or revalidate the intended skill when applied. The existing `teach()` fallback can select another skill, which is relevant to TECH-02.

## 6. SIM-FIX-001A — Reference expectation confirmed

The pinned `SPEC-SIM-FIX-001A.md` identifies two production callers:

| Caller             | Trigger                 |
| ------------------ | ----------------------- |
| `closeview.js:189` | Explicit player answer  |
| `closeup.js:1173`  | Shared close-up insight |

Neither is part of autonomous planetary advancement. The second is automatic within a watched close-up, but that does not make it part of the unwatched planetary model.

I concur with the specification's reference prediction.

- The committed digest `1738def7c7ddf5d5` must remain unchanged under the qualified runtime.
- All reference planets must retain their existing expectations.
- `t_herds`, `t_knowhow` and `t_towns` must pass their exact-world assertions.
- Any unexpected reference divergence is **STOP-AND-EXPLAIN**, not authorization to recut.
- TECH-01 cannot explain the nine-skill stagnation in unwatched worlds. That remains a CAL-03 investigation.

The `DECISION-REGISTER.md`, DIR-D108–D111 confirms this interpretation and the withdrawal of the earlier prospective reference recut.

## 7. Formal auditor disposition for Claude

| Item                        | Disposition                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| F-07                        | **CONFIRMED**                                                                                         |
| Classification              | P2, authoritative planetary-state violation; elevate if demonstrated widespread trajectory divergence |
| F-07b                       | Additional observation-purity coverage deficiency                                                     |
| SIM-FIX-001A specification  | **APPROVED at specification level**                                                                   |
| SIM-FIX-001A implementation | Not yet audited or approved                                                                           |
| Reference recut             | Not authorized                                                                                        |
| Corrective scope            | Separate candidate                                                                                    |
| CAL-03                      | Retains responsibility for autonomous technology stagnation                                           |

**Evidence limitation:** This is a pinned-source confirmation, not an executed reproduction. I have not measured the defect's natural occurrence frequency, performed a complete historical search for superseding decisions, or run the proposed regression tests. No repository files have been modified.

---

# CALIBRATION-001 — Completed draft

I have also finished the interrupted calibration document and consolidated everything into a single repository-ready Markdown file.

**CALIBRATION-001 — Target Range Register**

Revision 1 · Complete · Director review pending

[Download complete document]

[Download Markdown file directly]\(sandbox:/mnt/data/CALIBRATION-001-Target-Range-Register-Rev1.md)

| Domain                                         | Status   |
| ---------------------------------------------- | -------- |
| CAL-01 — Evolution                             | Complete |
| CAL-02 — Ecology                               | Complete |
| CAL-03 — Technology                            | Complete |
| CAL-04 — Demography                            | Complete |
| CAL-05 — Politics and warfare                  | Complete |
| CAL-06 — Historical pace equivalence           | Complete |
| CAL-07 — Integrated civilization and emergence | Complete |
| Engineering pilot                              | Complete |
| Statistical and evidence contracts             | Complete |

Proposed design targets

# 28

Require Owner approval

Pilot experimental arms

# 26

Nominal model cycles

# 4,900

Estimated serial execution

# 0.68–2.72 h

Before overhead; unbenchmarked

I incorporated the newly confirmed F-07 finding into the observation-purity requirements without expanding SIM-FIX-001A.

The original CAL-01–05 content is retained. CAL-06 and CAL-07 are reconstructed rather than verbatim recoveries of the interrupted response. The pilot's scope and totals are preserved, and all newly proposed numerical targets are identified as such.

**Ready for relay to Claude.** No calibration execution, model tuning, reference changes or repository modifications have been performed.