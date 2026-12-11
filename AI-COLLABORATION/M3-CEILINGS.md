
# M3-CEILINGS · revision 2

Successor to the draft at 6b9a6f6, for GPT review under GPT-R39 F1–F3. Product baseline 9662134. [SPEC-M3-FIRST-PEOPLE-001 r4 §8](https://github.com/JexBrobeck/spore2-snapshot/blob/eb8f7506c739d6b15efd9a741666c4aebe56171b/AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md) governs. Freeze the procedure, route, attribution and oracle before approving numbers. All figures below are proposed **slice qualification budgets**. An exceedance fails the qualification case and calls for review of the fixture, scope or proposal. It grants no permission to prune records, raise model limits, discard old saves or change production behavior.

## Scope and acquisition

Inventory every materialized planet in the selected system and every settlement and lineage represented by that state. Sample at fixture load, before entry, immediately after first entry and material allocation, at each phase boundary, at peak exposure, after each revisit and after each disposal. For continuation use completed transactions 0, 48, 480 and 5,000, with reload between 480 and 5,000. Track allocations and high-water counts during the intervals so transient peaks are measured. Report limits, measured peaks, checkpoint series and ownership by kind. Separate lifetime allocation churn from simultaneously resident resources. Count cast and kept-life storage separately, with one represented person for an associated pair.

| Scope | Maximum | Measurement |
| --- | ---: | --- |
| Resident cast per lineage / settlement / system | 14 / 14 / 112 | All retained cast records, including dead records still retained. Count by exact affiliation and settlement keys. The lineage figure tracks the existing retention bound. |
| Active kept lives per planet / system | 4 / 16 | Honor existing four active per planet. Conservatively include linked lives whose current status remains unavailable. |
| Archived kept lives per system | 32 | Inactive retained kept lives whose retirement is established. |
| Visible / resident town inhabitants | 16 / 24 | Peak drawn figures per frame and all resident presentation instances across town views, including hidden and cached ones. |
| Resident individual brain payloads per system | 160 total, 138 weights per buffer, 176,640 logical weight bytes aggregate | Count cast, active or archived lives, adapters and any temporary or retained copies. Count unique backing buffers, views and ordinary arrays separately. Count aliased backing bytes once and independent copies in full. Report Float32 (4 bytes per weight), ordinary Number arrays (8 logical bytes per slot) and any other representation separately. Count auxiliary arrays if they store weights. These are logical payload sizes. Report engine allocation bytes only when available. Presentation instances allocate zero independent brains. |
| Kept-life chronology | 60 events and 12 existing talk records per life | Existing per-record bounds. The M3 question route adds zero talk records. |
| Cast chronology | 6 memories and 6 deeds per cast record | Existing per-record bounds. |
| World / projected chronology | 3,000 ledger entries per planet, zero persistently duplicated world-event payloads, 128 resident projected rows across M3 views | Keep exact references and count renderer-side rows separately from authoritative records. |

The maximum brain width uses the existing 14 inputs, 8 hidden units and 2 outputs. The count is 14 × 8 + 8 + 8 × 2 + 2. The aggregate budget allows each of 160 payloads the largest proposed logical slot width. Actual object and runtime overhead is a distinct measurement.

## F1 · Absolute renderer bounds

All counts are simultaneous across all M3 town renderers, at initial allocation and every later peak. Attribute ownership on creation. A resource created for a town stays town-owned while pooled, hidden, shared only by town views, or reachable through a cache or closure. A borrowed baseline asset must have pre-entry evidence of independent ownership. Count town-created copies and count each backing allocation once, with handle and backing counts separately. GPU allocation estimates below use requested dimensions, formats, levels and buffer lengths. Record unobservable driver allocations as unavailable.

| Resource kind | Resident peak across town views | After town disposal |
| --- | ---: | ---: |
| Live town renderer sessions / WebGL contexts created by town | 1 / 0 | 0 / 0 |
| Visible / resident inhabitant instances | 16 / 24 | 0 / 0 |
| Town-created DOM elements / retained presentation layout records | 256 / 1,024 | 0 / 0 |
| Town-owned canvas or offscreen backing stores | 2 and 16 MiB requested RGBA8-equivalent backing | 0 |
| Graphics or geometry buffers created by town | 16 and 4 MiB requested bytes | 0 |
| Texture allocations created by town | 8 and 8 MiB requested bytes | 0 |
| Framebuffer / renderbuffer handles | 2 / 2, with 4 MiB requested attachment storage | 0 / 0 |
| Cached town bitmaps or image instances | 8 and 8 MiB decoded equivalent | 0 |
| Town-owned listeners / scheduled timers / pending frame callbacks | 24 / 2 / 1 | 0 / 0 / 0 |

The current town path caches an offscreen canvas on drawTown.c. Carry that allocation into the baseline inventory and count it as town-owned while it remains resident. The proposed zero-disposal budget needs a demonstrated release on the slice candidate. [Current town renderer](https://github.com/JexBrobeck/spore2-snapshot/blob/96621343a88f606a15ce3c67a7aba253ddcc6926/places.js#L12)

A layout record is a retained town-owned presentation record for a house, work part, inhabitant, route, or other rendered element. An instrumented baseline can record zero where a resource kind is unused. Count and report any newly introduced resource kind before the freeze. Share a resource census between the peak and disposal checks. After the first warm visit, equal-input cycles must also show zero net growth in the live counts at corresponding checkpoints.

**Controls.** Plant 25 town-owned resident inhabitant instances in the initial allocation, then release all of them on exit. This must fail the absolute budget while the disposal check passes. Separately retain one town-owned callback after exit. This must fail disposal within one cycle. Demonstrate actual resource ownership and peak exposure in both controls.

## F3 · Phone procedure and save growth

**Proposed adoption for this slice.** [TRAJECTORY-001](https://github.com/JexBrobeck/spore2-snapshot/blob/eb8f7506c739d6b15efd9a741666c4aebe56171b/AI-COLLABORATION/director/TRAJECTORY-001.md) defines the Owner’s iPhone limits on Pages. Adopting its values for the First Playable People performance route is a proposed decision. Apply p95 ≤50 ms and p99 ≤100 ms to orbiting and descent, cold first interactive globe ≤8 s and warm ≤3 s, and no retained growth over ten minutes of repeated descents. Applying the same frame limits to settled town time is an additional proposed slice budget.

Record the exact SHA, Pages origin, loaded asset identity and adopted fixture hash. Freeze the iPhone model, iOS and Safari versions, portrait viewport, battery and charging state, Low Power Mode, foreground state and observable thermal condition before measurement. Use normal Play at ×1, production controls and the same target settlement. Unplug, disable Low Power Mode and start in normal thermal conditions. Record actual readings or unavailable fields and any interruptions. No synthetic pacing, hidden catch-up or edited fixtures are part of this protocol.

- **First globe.** Time navigation start through the first production globe frame that responds to an orbit gesture. Use three cold navigations with cleared website asset cache and a fresh Safari session, and three warm navigations on the same origin with production assets cached from a successful load. Provision identical fixture bytes independently of cache state and retain cache-condition evidence. Report every latency and any trial whose cache or input state is indeterminate. Each valid trial must meet its limit.
- **Ten-minute route.** Freeze ten consecutive 60-second cycles. Per cycle acquire orbit at [0,15) s, descent at [15,30) s, town at [30,50) s, and return plus disposal at [50,60) s. Use the same sequence of production gestures and target view each cycle. Include the actual descent transition in the descent window. Log gesture, first town frame and disposal boundaries. A missed transition, unverified phase or interrupted foreground state invalidates that cycle. Retain it with the reason and acquire another complete ten-cycle session for a verdict.
- **Frame sampling.** Take all consecutive foreground requestAnimationFrame intervals, attributing an interval to the phase containing its end timestamp. Carry an interval across a phase boundary intact. Include long intervals and keep total, valid and invalid counts and reasons. Require ≥30 valid intervals in each timed phase of every cycle and ≥300 pooled per phase over the ten cycles. Report nearest-rank p50, p95, p99 and max per cycle and pooled by phase. Compare both sets with the corresponding limits. Retain raw samples and report any acquisition gaps.
- **Work delivered and memory.** Capture completed system transactions, per-planet physical work, elapsed time, clock debt/drops, speed and view at phase boundaries. Record baseline, entry peaks and return-to-baseline ownership counts. Compare like-for-like Safari heap readings where exposed. If Safari supplies no comparable heap reading, record that measurement as unavailable and report the measured ownership/retention and save-byte evidence. An unobservable required resource count remains unavailable and needs review before a pass can be recorded for it.
- **Owner evidence.** On the same candidate retain the §1 follow, natural advance and Why?, grounded answer, and save/leave/return evidence. The natural-advance observation can exceed the ten-minute performance path.

### Canonical save projection

Retain full canonical uncompressed bytes and encoded bytes from equal completed boundaries of the candidate and a matched no-M3 baseline. Report whole-save deltas separately. Use an explicit allowlist of M3-owned schema paths, including world/planet tokens, exact associations, M3-owned retained links and any new M3 state adopted during review. List every path, owner and reason before freezing the oracle. Include the necessary owning container and reference overhead once. Canonicalize the projected snapshot with the production serializer, excluding volatile timestamps and presentation metadata. Publish the allowlist and the projected byte count per path and in total.

**Proposed maximum:** 256 KiB of additional canonical M3-owned bytes at each checkpoint versus the matched baseline and 256 KiB net growth from step 0 to step 5,000. Use the same fixture, authorized input schedule and completed boundaries. Report ordinary world growth independently. Compare the candidate and baseline field inventory against the reviewed ownership map. An unclassified M3 write fails ownership review even when the projection is in budget. A planted oversized payload in an admitted M3-owned field must fail the byte ceiling. A separate M3 payload hidden under an unclassified path must fail the ownership oracle. Measure canonical bytes before compression.

S3-A11 qualification follows r4 §9 on the exact candidate, with both widths on qualified Linux and Windows and the physical iPhone route above. The review and eventual qualifications supply evidence for these budgets.
