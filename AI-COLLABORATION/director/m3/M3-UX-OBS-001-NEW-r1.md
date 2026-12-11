# M3-UX-OBS-001 — Prospective replacement acceptance specification

**Revision:** NEW-r1\
**Authority:** GPT-R38, submitted for Director registration\
**Production reference:** 96621343a88f606a15ce3c67a7aba253ddcc6926\
**Historical basis:** DIR-D277–D279; F0-EXIT-001 A6b; frozen SPEC-M3-FIRST-PEOPLE-001 r4.

## 1. Status and purpose

This document establishes new prospective acceptance criteria for the M3 skill-discovery observation surface.

The original adopted OBS-A01 through OBS-A12 wording is unrecoverable. This specification replaces that unavailable acceptance text for future qualification. It does not reproduce, reconstruct or establish equivalence with the historical wording.

The player must be able to notice a genuine advancement, understand what happened, identify the people responsible, distinguish recorded historical facts from current observations, and find the advancement again.

The feature is presentation-only. It does not change simulation rules, skill eligibility, learning speed, demographic authority, ledger retention or the incidence of discoveries.

No implementation is authorized by this specification alone.

## 2. Authoritative evidence boundary

At the production reference:

- `sim.js:2406–2422` creates natural skill-learning ledger records with a lineage owner and `d.skill`.
- `sim.js:2664–2679` also creates `learned` records for counting and script development, distinguished by `d.word` and `d.script`.
- `ledger.js:41–57` assigns event IDs and applies bounded retention.
- `frame.js:388–435` supports banners with captured subjects; ordinary feed text alone does not establish a ledger identity.
- `story.js:356–362` supports resolution through exact ledger event IDs and world identity.
- `ui.js:194–231` exposes current knowledge and the existing technology-spread presentation.

The discovery source must be the authoritative skill-learning record, not a regular expression over display text.

A qualifying discovery requires the correct `learned` event kind, a valid `d.skill`, a valid knowledge owner and the actual simulation-produced acquisition.

A previously known skill displayed again, a seeded known skill, a counting milestone or a script-development milestone is not a new qualifying skill discovery.

Natural rediscovery after a recorded loss may qualify as a separate acquisition. It must not be described as first-ever invention.

Player teaching must remain accurately distinguished from spontaneous invention. A genuinely completed learning assisted by a neighbour or earlier teaching must retain its recorded provenance.

## 3. Replacement acceptance criteria

### OBS-A01 — Automatic discovery notice

A genuine qualifying skill acquisition during ordinary play produces an automatic notice without requiring the player to open a panel.

The notice identifies the correct people and skill, with discovery or rediscovery wording appropriate to the event.

Test:

- Witness a real acquisition on the adopted fixture at a permitted game speed.
- Observe exactly one automatic notice for its event identity.
- Independently compare the notice with the acquired skill state and retained ledger record.

Negative controls:

- A `learned` event containing only `d.word`.
- A `learned` event containing only `d.script`.
- An already-known skill with no new acquisition.
- A feed line containing discovery-like words without a qualifying ledger record.

None may be accepted as a new skill discovery.

### OBS-A02 — Exact Why? binding

The notice's Why? action resolves to the exact retained learning event in the correct world and planet.

The explanation uses the event's recorded acquisition, quality, causes and knowledge owner. It must not substitute a later event concerning the same skill.

Test:

- Create or select two retained learning records with similar or identical display wording.
- Open the notice associated with one record.
- Verify its exact event identity, owner, acquisition quality and recorded cause.

Negative controls:

- Swap event IDs.
- Resolve by display text alone.
- Resolve the same numeric event ID against another world.
- Replace the discovery-time quality with the current improved quality.

Every planted substitution must fail.

### OBS-A03 — Truthful, bounded notice delivery

Notice text preserves the meaning of the authoritative record. It must not invent a town, person, cause or stronger claim than the recorded acquisition supports.

Under an unobstructed foreground condition, the notice becomes visible within the prospectively frozen delivery bound.

Retain the existing touch-safe dismissal and bounded presentation behavior.

Before harness qualification, freeze:

- Event-to-notice latency bound.
- Unobstructed readable dwell time.
- Queue saturation and priority behavior.
- Maximum tested competing-event exposure.
- Treatment of inactive or hidden pages.

The proposed unobstructed baseline is notice visibility within two seconds of an observable committed acquisition, with the existing approximately 5.2-second Why?-banner dwell retained. These are new proposed acceptance values, to be adopted or adjusted before collection, not historical measurements.

At Fast speed, record actual event time, simulated year, notice time, dwell and any deferral. Do not require the simulation to pause so that a notice can remain within one simulated year.

A competing critical notice may defer a discovery notice under the declared priority policy. It must not silently destroy the retained discovery's rediscovery route.

Negative controls:

- Suppress a qualifying notice.
- Duplicate it.
- Insert an unsupported place or cause.
- Remove its actionable surface while the player is touching it.
- Overflow the declared queue policy and silently lose access to the retained event.

### OBS-A04 — Timely Story eligibility

A qualifying acquisition becomes eligible for Story consideration in its actual learning year, independently of delayed history-sampling updates.

The current live year and exact learning event determine discovery eligibility. Existing historical samples are not rewritten, resampled or fabricated to achieve this.

Test:

- Commit a real discovery while the most recent historical sample still precedes the discovery year.
- Establish eligibility before the next historical sample.

Negative control:

- Restore the stale-history-year gate and demonstrate that the same acquisition is incorrectly excluded.

Eligibility is distinct from immediate display. The normal Story cadence and critical-event priority still apply.

### OBS-A05 — Meaningful discovery priority

At the next eligible Story selection opportunity, a newly learned skill outranks ordinary change, routine settlement development and routine evolutionary or social developments under the adopted priority policy.

Existing extinction and population-collapse priority is preserved.

The relative treatment of climate and war candidates must be explicitly frozen before harness qualification; do not infer a new policy merely from the provisional historical design.

Test:

- Supply a qualifying discovery alongside independently verified competing candidates.
- Establish that ordinary candidates cannot indefinitely hide the discovery.
- Establish that the required critical-event controls retain priority.

Negative controls:

- Restore a ranking that always buries discoveries beneath routine events.
- Promote a discovery above a qualifying extinction or collapse.

### OBS-A06 — Cadence, deduplication and discovery classification

The discovery surface preserves the existing bounded Story cadence, including the 30-second normal selection interval and the declared no-repeat behavior.

Deduplication is scoped to world, planet and event identity. Distinct acquisitions must not be conflated merely because their text or skill name matches.

Reload, navigation or reopening a panel is not itself a new acquisition.

Historical rediscovery remains available even when an automatic repeat notice is suppressed.

Test:

- Repeated observations of one retained event.
- Distinct valid acquisitions with matching text.
- Navigation between worlds or planets containing matching local IDs.
- Reload of an unchanged save.
- Counting, script development and non-qualifying teaching cases.

Negative controls:

- Text-only deduplication that suppresses a distinct acquisition.
- Repeated automatic announcement of the same event.
- A foreign-world event binding.
- A selection policy that bypasses the frozen cadence.

No new persisted notification archive is required.

### OBS-A07 — Recorded attribution

When the authoritative discovery event names a maker and house, the explanation preserves that recorded attribution.

A name in the historical cause is evidence of what the record says. It is not automatically proof that a same-named present-day cast record is the same individual.

A missing maker, house or cause remains unavailable rather than being invented.

Test:

- A learning record containing maker and house attribution.
- A learning record without such attribution.
- A maker whose current name, house or residence differs from the historical wording.
- A retained event whose named maker is no longer retained.

Negative controls:

- Substitute another maker.
- Substitute a current house for the recorded house.
- Fabricate individual attribution from a lineage-level event.

### OBS-A08 — Current place distinguished from historical place

A discovery may display a current place association only where the available records support an unambiguous association with the recorded maker or house.

Any such association is explicitly labelled as a current observation, not the historical location of discovery.

No new town ID is added to the learning event. No ledger backfill, save migration or simulation-side attribution write is introduced by this observation feature.

Test:

- Retained maker with a supported current settlement association.
- Maker moved since discovery.
- Two potentially matching names or houses.
- A settlement name that is ambiguous, stale or unresolved.

Negative controls:

- Present current residence as the proven discovery location.
- Select a town solely because it is the largest or most convenient.
- Bind an ambiguous name to one arbitrarily selected record.
- Modify authoritative event bytes during lookup.

### OBS-A09 — Explicit unavailable and historical-only states

The explanation distinguishes at least these conditions:

1. Recorded attribution with a supported current place.
2. Recorded maker or house, but no supported place.
3. Maker no longer retained, with historical attribution still available.
4. Ambiguous current association.
5. Original event or cause no longer retained.

The UI provides no unjustified geographic marker.

An evicted event never resolves to a newer event concerning the same skill. Current skill knowledge may still be shown, clearly distinguished from unavailable historical evidence.

Test all five conditions, including a previously opened reference whose original event has subsequently been pruned.

Negative controls:

- Guess a missing town.
- Describe a missing maker as dead without attributable evidence.
- Substitute a newer acquisition for a pruned event.
- Display a current settlement as the recorded place of discovery.

### OBS-A10 — Immediate retrieval within three taps

From the active discovery notice, the player can reach the correct people, exact retained explanation and an available supported geographic or knowledge-spread view in no more than three deliberate taps.

The geographic result must distinguish:

- A supported current place association.
- Towns whose people currently know the skill.
- An unavailable historical discovery location.

A knowledge-spread ring is not presented as the original discovery site.

Test on the 430×932 phone viewport using the actual delivered pointer events, not direct internal navigation calls.

Record the starting state, every tap, the reached event identity, lineage and skill, and the final supported location or unavailable state.

Negative controls:

- Wrong event or people.
- Wrong skill selection.
- Extra navigation that exceeds the three-tap limit.
- A marker implying an unsupported historical location.

### OBS-A11 — Rediscovery after notice expiry

After the automatic notice has dismissed, the latest relevant retained discovery remains findable from the ordinary player navigation surface within three deliberate taps.

Exercise the approved People, Journal or Technology routes. The BUILD proposal must identify the primary required route and any additional advertised routes before harness qualification.

Verify that:

- The primary route reaches the same retained event and correct people.
- A later improvement in skill quality does not replace the historical acquisition.
- Reopening and reloading do not fabricate a new discovery.
- Unavailable historical evidence is reported honestly.
- An unrelated lineage possessing the same skill does not capture the route.

Negative controls:

- Remove the primary retrieval route.
- Resolve only to current skill state while falsely claiming the historical cause.
- Redirect to another people with the same skill.
- Make the retained discovery inaccessible after notice expiry.

### OBS-A12 — Phone usability and observational purity

All exposed discovery routes remain usable at 430×932 and the required desktop viewport.

Preserve existing layout, touch, focus and accessibility contracts. Do not introduce a new permanent screen band, obstruct existing controls or weaken touch-safe dismissal.

The Owner's actual iPhone session separately establishes whether the notice is readable and whether the discovery can be found again during ordinary play.

The M3 UX-02 first-time human session records whether the player notices and rediscovers the advancement without being told which skill to seek. A failure to witness an advancement is recorded honestly, not replaced with a fabricated discovery.

For automated purity:

- On a paused world, exercise every new browsing and observation route.
- Compare complete authoritative save identity, including captured settings, RNG and relevant pending scheduler state.
- Compare a matched 48-completed-step continuation.
- Keep event records, population, knowledge and other authoritative state unchanged.

For live observation, compare watched and unwatched controls at matched completed transactions.

Negative controls:

- A real authoritative state write.
- An authoritative RNG draw.
- A ledger rewrite.
- An obstructed or unreachable phone control.
- A presentation route that changes delivered simulation work.

## 4. Harness and execution requirements

Tests first.

Use the adopted natural-learning fixture and ordinary permitted speed settings. The principal observation case should exercise the intended Fast-play experience at ×64 where that is the approved speed for the fixture.

Synthetic records, forced queue collisions and planted faults may exercise isolated classification and discrimination cases. Label them synthetic; they do not replace the natural-acquisition demonstration.

For every check, retain:

- Candidate and engine pin.
- Fixture identity and digest.
- World, planet, lineage, skill and event identity.
- Relevant simulated year and completed-step boundary.
- Actual notice and navigation timings where applicable.
- Expected result, observed result and negative-control disposition.
- Evidence of authoritative state equality where required.

The harness must distinguish implementation absence from a vacuously passing check.

All new timing values and queue rules are frozen before qualification.

The new surface must satisfy existing M3 S3-A05, A06, A07, A08, A10, A11 and A12 requirements where applicable. Passing OBS does not substitute for passing those M3 criteria.

## 5. Scope exclusions

No production SETTLE activation.

No new demographic model.

No new skill eligibility graph.

No teaching or accelerated learning to manufacture the qualifying discovery.

No new ledger location field.

No historical location inference from current residence.

No universal identity or event archive.

No new persistent notification history.

No revival of text-based Why? subject guessing.

No new permanent layout band or unrelated map layer.

No expansion into HONESTY-PACK, PLAYER-MEMORY or PERSIST implementation.

M3-RDY-F04a remains separately dispositioned; the discovery surface must correctly distinguish skill records regardless of the Chronicle counting issue.

## 6. Adoption and sequencing

Register this as M3-UX-OBS-001-NEW-r1, explicitly prospective.

Preserve the original unrecoverable historical criterion references as declared gaps.

Director registration of this replacement resolves the A6b wording dependency.

Freebuff may use the replacement to prepare a bounded presentation BUILD proposal after the applicable prerequisites are met.

Codex prepares the tests-first acceptance harness within the approved M3 dependency order.

Sentinel independently checks source anchors, scope and criterion consistency.

No product BUILD is authorized until the remaining F0 and M3 admission requirements are satisfied.
