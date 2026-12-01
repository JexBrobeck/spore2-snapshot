# REF-VID-001 — Video reference design disposition

**Archive record**

| Field | Value |
|---|---|
| Document | REF-VID-001 — video reference design disposition |
| Path | `AI-COLLABORATION/reference/REF-VID-001-DESIGN-DISPOSITION.md` |
| Revision | 1 — first disposition |
| Implementation concerned | M1 `2caed7592d12c417c87a0affb346bd037c8e2f56` (unchanged), prospective M2–M6 |
| Evidence reviewed | `189c4a94d66732f2a27ec0f381afeb91b075ff2d`, deposit `AI-COLLABORATION/renders/collab-001-video-djCPgQ0mjd4/` |
| Documentation commit | reported in the delivery message; recoverable with `git log --follow -- <path>` |
| Approval status | **Nonbinding design research.** No implementation authority. |
| Outstanding | The record audit in §5 — deferred to the relevant milestone |

---

## 1. What this is

Independent review of Sim Terminal's *I Simulated a Planet for 4 Billion Years* (`djCPgQ0mjd4`, 23:29, published
2026-11-26) is accepted as design research, not as a specification. The review is

- **consistent with** VISUAL-002 R2/R3, and
- **reinforces** `DESIGN-INHERITANCE-001`'s persistent-place principle.

None of that makes any candidate below authorized. M2–M6 stay held, and this document adds no mechanic, field,
threshold or renderer.

## 2. Retained prospective candidates

Each is a *presentation* candidate. None is a claim about what the simulation currently records, and none authorises a
new authoritative field.

### REF-VID-01 — Persistent natural places and geographical identity

Places keep an identity across globe, regional and close-up scales, and accumulate recorded events, inhabitants,
climate states and lineage connections. Revisiting the same place before and after an environmental change is the
point, not decoration.

Supported by review §2 (persistent named places) and §10; reinforces `DESIGN-INHERITANCE-001`. The audit question for
any milestone that adopts it: does the existing world already carry a stable place identity, or would this require a
new authoritative record?

### REF-VID-02 — Continuous lineage-following and ancestral navigation

A breadcrumb along one line of descent through time and geography, linking descendants to ancestors, migrations,
bottlenecks and events. **Never infers ancestry the save does not retain** — a break in the chain is shown as a break.

Supported by review §1 (long-term payoff), §5 (individuals are illustrative) and §6.

### REF-VID-03 — Life-speed observation of genuine agent behaviour

Transitions between geological time and individual time without losing context, with the observed behaviour captured
from actual agent state rather than reconstructed as an attractive scene. Pairs an individual vignette with
population totals, distribution and trait frequencies, and labels the subject representative, exceptional or merely
selected.

Supported by review §8 and §5. This is the candidate most exposed to the presentation-versus-simulation boundary in
§4: a life-speed vignette is only evidence if it is read from live state.

### REF-VID-04 — Spatially readable environmental refugia

Local temperature, food, shelter, elevation and water conditions readable enough to explain why a population survived
in one place and vanished in another — spatially explicit bottlenecks rather than a generic extinction message.

Supported by review §10 and §2. Existing environmental data comes first; new fields only if the §5 audit shows the
presentation cannot be supported without them.

### REF-VID-05 — Evidence-supported planetary and lineage retrospectives

End-of-run or milestone retrospectives built from stored evidence, comparing persistent places and clades across
selected dates, preserving stagnation and loss alongside novelty, and avoiding a single "winner" ranking.

Supported by review §12 and §7.

### REF-VID-06 — Transparent natural-event and player-intervention provenance

An intervention ledger, with natural events, player interventions, test fixtures and inferred reconstructions
visually distinguished, so no guided or manufactured outcome is presented as unassisted emergence.

Supported by review §11 and §9. This is the candidate with the clearest governance value: it is the mechanism by which
the other five stay honest.

## 3. The distinction this disposition requires

Every historical or visual claim produced under these candidates must state which of five things it is:

| Kind | Meaning | Example |
|---|---|---|
| **Recorded fact** | written by the simulation, retrievable | a lineage's recorded extinction year |
| **Deterministic derivation** | computed from recorded facts by a stated rule | a descendant chain walked through a parent index |
| **Representative visualisation** | a chosen instance standing for a population | one pictured organism standing for 4,000 |
| **Inference** | a plausible interpretation not in the record | "it migrated to escape the cold" |
| **Unknown** | not retained, not derivable | ancestry missing from the save |

The fifth is not a failure state. It is the honest answer, and it must be displayable.

## 4. The boundary the review itself draws

The creator states that the video's animation is produced separately from its simulation — 2D pixel art at small
scales, 3D models at large ones. Therefore:

> The reference video's independently created animation is **not** evidence of its underlying simulation
> implementation, and it is not evidence about Planet Lab's.

Its stills demonstrate communication techniques. They do not demonstrate that any depicted pose, behaviour or scene
emerged from a simulation. Planet Lab holds itself to the stricter standard: a rendered organism shown as simulation
evidence maps to an authoritative record, and a historical claim names its kind from §3.

## 5. Deferred audit — before any new field or mechanic

At the relevant future milestone, **audit whether the existing simulation records already support the proposed
presentation** before recommending any new authoritative field or mechanic. Concretely, for each candidate:

- Does the current save retain a stable place identity, and at what granularity?
- Is ancestry complete, and where does it break?
- Are per-agent states retained, or only aggregates, at the resolution a life-speed view would need?
- Are local environmental conditions reconstructible from recorded climate and geography, or only from the generator?
- Is there an existing event record that distinguishes natural events from player interventions?

A candidate that fails this audit is documented as unsupported, not silently backed by a new field.

## 6. Evidence limitations, preserved

- **Both automated frame-capture attempts failed.** Attempt 1 wrote blank or unrelated page pixels; attempt 2 aborted
  with `AbortError: The play() request was interrupted by a new load request`. The images are retained with the
  `FAILED-headless-video-surface-` prefix and are **not** qualifying visual references.
- **The four official YouTube stills are presentation references only** — limited, generated, and not technical
  evidence about Planet Lab.
- **The creator's simulation source and raw run data were not independently inspected.** Every statement about its
  mechanisms is second-hand from narration and captions.
- Captions are auto-generated and may mis-transcribe, including the planet's name.
- Audience comments are qualitative feedback, not user research.

## 7. What this document does not do

- It does not initiate a comprehensive R2/R3 revision, and it does not amend either. It records agreement where the
  review agrees and defers everything else to the milestone audit in §5.
- It authorises no production, simulation, performance, diagnostic, test, fixture, threshold, save-format or
  reference-hash change.
- It requests no further video-capture tooling. The two failed attempts are the whole capture effort.
- It changes nothing about M1, which remains frozen, or about M2–M6, which remain held.
