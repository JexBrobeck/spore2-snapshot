# M3-IDENTITY-CONTRACT

Revision 2 for GPT review. GPT-R39 approved the design subject to ID-1 through ID-4. Product baseline `96621343a88f606a15ce3c67a7aba253ddcc6926`. [SPEC-M3-FIRST-PEOPLE-001 r4](https://github.com/JexBrobeck/spore2-snapshot/blob/f19c865e40137a41cde7790ca840084c61676ed8/AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md) §§5.1, 5.5 and 15 govern. The serialization below is a proposal.

## Serialized identity

Use a versioned JSON tuple `[1, worldToken, planetToken, kind, owner, localId]`. Compare the typed fields exactly. World and planet tokens are opaque persisted identifiers. Use independently generated UUIDs outside simulation RNG. A new system gets a new world token, and a restarted or replaced planet gets a new planet token. Navigation and body selection preserve both tokens. Save, reload, export and import carry both unchanged, including re-import of the same file. See the accepted legacy migration rule and validation policy below.

| Kind | Owner field | Local ID and authority |
| --- | --- | --- |
| `settlement` | null | Positive safe integer, exact settlement record on that planet |
| `cast-person` | null | Positive safe integer, exact cast record on that planet |
| `kept-life` | null | Positive safe integer, exact kept-life record on that planet |
| `skill` | Positive safe integer lineage ID | Exact registered skill key, read from the owning lineage’s knowledge. Confirm the canonical lineage key in §7. |
| `event` | null | Positive safe integer, exact planet ledger entry ID |

The loaded system may resolve a key for a different body by its planet token after deliberate navigation to that body. A key whose tokens disagree with the requested world or planet is refused as “belongs to another world” before lookup. This refusal sits outside the six in-scope states. Unsupported key versions and malformed envelopes are rejected before lookup. An invalid local ID in a recognized, correctly scoped kind yields **never recorded**. Names, seeds, renderer slots, array positions and current selection cannot serve as identity. An event’s people and town fields describe attribution. A visit or current-place association does not transfer ownership of the lineage’s knowledge.

## Six resolver states

Apply the first supported outcome to a scoped key. Retain the evidence used for the result in the resolver response.

| State | Required evidence |
| --- | --- |
| Recorded death | An individual death attributable to the exact key, from the authoritative record or retained evidence |
| Living record | A current, inspectable authoritative record. For a settlement or skill this means a current record, with no implication of personhood. |
| Retained historical reference | Exact retained historical material that can still be presented, including a retained event or explicit evidence of a lost skill belonging to its owner |
| Record no longer retained | The subject record is gone and trustworthy, exact-key evidence establishes that it was committed. Display fate or detail as unavailable. |
| Never recorded | Invalid local ID for this kind, or a numeric ID strictly greater than a trustworthy persisted last-allocated value in this namespace |
| Provenance unavailable | Neither commitment nor nonallocation is established. Includes a gap or missing ID at the allocation boundary and legacy saves without trustworthy allocator evidence. |

A reference that only establishes commitment supports “record no longer retained.” It supports “retained historical reference” when it also supplies historical material to show. An allocator alone cannot establish commitment. Commitment must come from trusted exact-key evidence under ID-3. A pruned event link with exact commitment evidence displays “history no longer retained.” A broken link lacking that evidence reports unavailable provenance.

| Namespace | Baseline allocator and evidence to verify in §7 |
| --- | --- |
| Settlement | `P._stId` is the last assigned ID at `Society.ensure`. Use a committed settlement or an authoritative reference keyed to its exact ID. |
| Cast | `P.personSeq` is pre-incremented in `Persons.make`. Candidate creation can leave gaps. Use an exact committed association or attributable death. |
| Kept life | `P.lifeSeq` is pre-incremented in `Lives.follow`. Use a committed life or an exact retained link with established provenance. |
| Skill | The catalogue validates local IDs without an allocator. Use the owner’s retained knowledge or exact historical evidence. A valid but absent skill key alone leaves provenance unavailable. Eligibility, progress and current knowledge remain separate from resolver status. |
| Event | `P.ledger.n` advances before append in `Ledger.add`. Use the exact ledger entry or an authoritative retained link created from a committed entry. Establish any stronger continuity claim separately for the fixture and migration path. |

Aggregate mortality is insufficient. Update the §7 inventory with the exact trustworthy allocator semantics and usable committed-record evidence for each kind on the adopted fixture. Use the unavailable state for unresolved cases.

## Record authority and retention

- Keep the cast identity and the kept-life identity distinct and persist their exact association. Both resolve to one represented person. Follow looks up that association across navigation and reload. A successful new Follow may write only `P.lives` and `P.lifeSeq`. Repeats and refusals leave both unchanged.
- For an associated biography, cast owns life status and cause, settlement, age and role. The card reads that authority immediately. `Lives.year()` records the observed cast change after `Persons.year()` in the same annual pass. The associated biography runs no independent mortality, migration, marriage or illness rules. When cast disappears with no attributable death, current status is unavailable, with conservative capacity accounting under ID-4. Unassociated kept lives use their existing annual rules.
- Round-trip tokens, cast, lives, settlement records, associations and retained exact event links together. Chronology labels personal record, linked world event, reconstructed biography and unavailable detail. Show only what each source establishes. Reconstructed years cannot supply specific recorded marriages, deaths or accomplishments. No new universal archive is proposed.

## Review controls

S3-A02 and A10 need navigation, save/reload, export/import, legacy migration, matched continuation, replacement tokens, foreign references, same-number cross-kind and cross-owner substitutions, all six states, counter equality and above-counter cases, gaps, pruned links and attributable death. S3-A09 needs immediate write-boundary evidence and at least three matched `Lives.year()` exposures with a reload between two, including duplicate, capacity-refusal and contradictory biography controls. Verify unchanged shared RNG, population and unrelated history against the unfollowed control.

## GPT-R39 binding clarifications

### ID-1 · Mint at authorized lifecycle boundaries

Mint only at deliberate world or planet creation or replacement, or at successful acceptance of a pre-token save through legacy migration. Opening, validating or previewing a save, browsing, asking, hashing, saving, exporting, reloading and importing a token-bearing save cannot mint. Reject or cancel a load without changing live tokens. A new system mints its own world token and new planet tokens. Replacing one planet under an existing world preserves that world and every other planet token. The accepted legacy instance persists its assigned tokens on its next save. Matching continuation twins share that migrated serialized starting state.

### ID-2 · Validate, refuse ambiguous data, preserve save identity

Store a canonical lowercase UUID token in each token field for this encoding. Require valid fields in every token-bearing snapshot, including all materialized planets, and unique planet tokens within a world. A repeated planet token on different bodies, malformed tokens, and missing fields in a token-bearing save reject the candidate before live apply. Never silently replace a token or infer it from names, seeds, content or location. Independently loading the same valid file deliberately yields the same identity. A claimed scoped key is resolved only after matching its requested world and planet tokens. Include tokens, exact associations and trusted persisted link fields in the authoritative snapshot and save hash. Compare captured settings separately in the existing full save identity. A test mutating only a token must change save identity. A save and export round trip must preserve it. Cover cancelled previews, migration, duplicate and malformed tokens and replacement in the controls.

### ID-3 · Establish owner and commitment before claiming history

Resolve a skill owner by its exact lineage identity in scope before reading the registered skill key, live knowledge, or retained evidence. If the lineage is absent, an exact retained owner reference can establish historical identity only for linked evidence it actually supports. A matching skill in another lineage proves nothing about this owner. A current record, attributable mortality, or a link created from a committed record can establish commitment when it carries the exact scoped typed key and trusted provenance. Imported or migrated links must enter through the saved record's validated ownership and provenance rules. User input, inferred joins, names, numerical overlap, arbitrary prose, aggregate mortality and allocator high-water marks supply no commitment. An unknown owner or unproven commitment produces unavailable provenance wherever the resolver has no stronger evidence. Exercise wrong-owner collisions, a link containing the right number without trustworthy provenance, an allocation gap, above-counter and legacy cases alongside a truly pruned committed record.

### ID-4 · Handle absent cast authority conservatively

A biography whose cast authority is missing reports current status, location, age and role as unavailable except where exact authoritative evidence supports a fact. It preserves truthful recorded chronology, runs no independent biography rules, and does not fall back to stale status or position. An unresolved associated life still occupies an active-capacity slot until attributable death or another authorized retirement is established. Capacity refusal and repeated Follow stay write-free. Cover disappearance without death, stale contradictory biography fields, refusal with unknown status at capacity, attributable death and reload. A retained historical reference alone does not free a slot.
