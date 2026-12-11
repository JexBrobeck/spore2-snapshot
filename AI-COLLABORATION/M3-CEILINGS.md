# M3-CEILINGS

Draft for GPT review. Product baseline `96621343a88f606a15ce3c67a7aba253ddcc6926`. [SPEC-M3-FIRST-PEOPLE-001 r4 §8](https://github.com/JexBrobeck/spore2-snapshot/blob/f19c865e40137a41cde7790ca840084c61676ed8/AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md) and [TRAJECTORY-001](https://github.com/JexBrobeck/spore2-snapshot/blob/f19c865e40137a41cde7790ca840084c61676ed8/AI-COLLABORATION/director/TRAJECTORY-001.md) govern. Freeze the procedure before approving ceilings. The proposed figures are review budgets and have no measured fixture qualification.

## Proposed bounds for the M3 slice

Count all records in each scope on the adopted fixture and its continuation. Count retained cast including dead records still in cast lists. Count a cast/life association in both record inventories and once in the represented-person count.

| Scope | Maximum | Measurement |
| --- | ---: | --- |
| Resident cast per lineage | 14 | Existing `Persons.year` retention bound |
| Resident cast per settlement | 14 | Count cast assigned to its exact settlement ID, including multiple lineages if present |
| Resident cast per system | 112 | Count across every materialized planet, including unselected planets |
| Active kept lives per planet | 4 | Existing `Lives.MAXLIVE` |
| Active kept lives per system | 16 | Sum all planets |
| Archived kept lives per system | 32 | Count inactive retained kept-life records |
| Visible presentation inhabitants | 16 | Count drawn inhabitant instances per frame in the town view |
| Resident presentation inhabitants | 24 | Count all live town presentation instances including off-screen and cached instances across views |
| Resident M3 individual brain storage per system | 160 buffers, 138 weights per buffer, 176,640 logical weight bytes total | Count unique resident cast, life and adapter buffers, including copies retained by a view. Use four bytes per Float32 weight and eight per ordinary numeric slot. Track buffers separately from JS object overhead. Presentation figures carry zero independent brains. |
| Retained personal chronology | 60 life events and 12 existing talk records per kept life, 6 memories and 6 deeds per cast record | Existing per-record bounds. The M3 question route adds zero talk records. |
| Retained world chronology | 3,000 ledger entries per planet | Existing ledger cap. The M3 chronology keeps zero duplicate event payloads persistently and at most 128 resident projected rows across all open views. |
| Town renderer ownership | 1 live town renderer, at most 24 resident inhabitant instances | Count renderer instances, presentation instances and town-owned allocations by kind before entry, after entry, after each revisit and after disposal. Disposed visits leave zero town-owned listeners, timers, frame callbacks or retained town render resources. After the first warm visit, each equal-input visit has zero net growth in live per-kind allocation counts. Include graphics buffers and textures where the renderer owns them. |
| Save growth | At most 256 KiB net additional canonical uncompressed bytes attributable to M3 over 5,000 completed steps, and at most 256 KiB at any checkpoint versus the matched pre-M3 control | Use the same fixture, inputs and completed boundaries at 0, 48, 480 and 5,000, with a save/reload between 480 and 5,000. Report whole-save encoded bytes as well. Attribute the delta to identity, associations and any other M3-owned fields, separating ordinary world growth. |

The cast, life, brain and archive budgets are slice qualification limits. A fixture above them requires a GPT review of scope or budget before qualification. Loading an older save does not silently prune its records or identities. The 138-weight calculation is `14 × 8 + 8 + 8 × 2 + 2` from `sim.js`. An archived biography with a retained brain counts toward the same system budget.

## Owner’s iPhone on Pages

Use the exact deployed Pages candidate and adopted fixture. Before acquisition, record the candidate SHA, Pages origin and loaded asset identity, fixture hash, iPhone model, iOS and Safari version, battery percentage, charging and Low Power Mode, thermal condition, and viewport/orientation. Use Safari foregrounded, unplugged, with Low Power Mode off and the phone at normal temperature. Record pre/post conditions and retain any interruption as such. Record actual values where exposed, including any inability to observe temperature or heap.

- Use normal Play at ×1 for the timed performance route. Keep fixture, controls and route constant across repeats. Record elapsed time, completed steps, and clock debt and drops. Log cold entry from navigation with cleared site cache in a fresh Safari session. Provision the same fixture independently of cache state and time navigation through the first rendered globe that accepts an orbit gesture. Warm entry repeats the same navigation on the same origin with its production assets cached. Run three of each and retain every latency. The ceilings are **≤8 s cold** and **≤3 s warm**.
- Capture foreground animation-frame intervals from production rendering while orbiting and during descent, reporting each window separately with raw sample count, p50, p95, p99 and maximum. Use nearest-rank percentiles. The TRAJECTORY ceilings are **p95 ≤50 ms and p99 ≤100 ms**. Apply the same values to settled town time as a proposed M3 slice budget. Include stalls and report gaps, dropped frames and any invalid window explicitly.
- Run **10 minutes of repeated descents**. Use ten one-minute cycles from the same globe and town path, with approximately 15 s orbiting, 15 s descending, 20 s in town and 10 s returning to globe and checking disposal. Log actual phase boundaries and collect at least 300 intervals per timed phase across cycles. Capture cold/warm entry and post-disposal counts at the same route points. The requirement is no retained memory growth across the repeated descents. Report comparable Safari heap measurements if exposed. Otherwise use resident allocation counts, return-to-baseline disposal counts and the save-byte comparison. Keep the heap field unavailable where Safari supplies no reading.
- Keep the §1 Owner session evidence on the same candidate. Record following one inhabitant, an unassisted natural advance and its Why?, a grounded answer, and a save, leave and return to the changed place. A longer natural-advance observation can be recorded separately from the ten-minute performance route.

## S3-A11 discrimination

Capture the same counters on the clean candidate and a bounded test fault retaining one town-owned callback per return. The fault must exceed the zero-disposal ceiling within the prescribed route and be reported by the oracle. Pair viewport evidence with the qualified Linux and Windows candidate runs required by r4 §9. The phone evidence comes from the Owner’s physical iPhone.
