# Design Bible — preserved design proposals

Three independent design specifications authored by the independent auditor. They are preserved here as documentation
only. **Nothing in them is implemented**, none of their milestones is authorized, and no simulation, renderer, save or
reference-hash behaviour depends on them.

| Document | Path | Bytes | SHA-256 | Status |
|---|---|---|---|---|
| EMERGENT-COSMOS-001 | `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md` | 21,337 | `673cb1199cec429e7e77b9027c8024c0c983523b1066fb8f26f96caf685a6474` | Long-term design proposal authored by the independent auditor; documentation only; not implemented. Transcribed in an earlier delivery from the attachment interface and therefore recorded as provisional until compared with the original supplied file. |
| LIFE-001 | `AI-COLLABORATION/reference/LIFE-001.md` | 31,190 | `a2cfb2cbb44cec25da39570ab908fe1a623e63598a0411c931203ca95f3e827d` | Long-term design proposal authored by the independent auditor; documentation only; not implemented. |
| CIV-001 | `AI-COLLABORATION/reference/CIV-001.md` | 32,789 | `4172c7cf6d859a37b3bfd3eb446962f3bb893251229b5db971f7e41f661d3ad2` | Long-term design proposal authored by the independent auditor; documentation only; not implemented. |

## Verification note

The byte counts above equal the declared sizes of the supplied attachments, and each SHA-256 equals the reference id the
attachment interface assigned to that document. That is consistent with the repository copies being byte-identical to the
supplied files, including the earlier EMERGENT-COSMOS-001 copy, whose provisional status can now be treated as resolved
pending the Director's own comparison. The attachment interface exposes no separate digest to compare against, so this
equality is the strongest check available from inside this session.

## Additional design documents (second publication)

Three further specifications are preserved with the same rules: original supplied bytes, measured SHA-256, documentation
only. **None of their systems is implemented**, and none is an implementation authorization.

| Document | Path | Bytes | Measured SHA-256 | Status |
|---|---|---|---|---|
| COSMOS-001 | `AI-COLLABORATION/reference/COSMOS-001.md` | 32,471 | `3dca767635c76936e271592fb7d5568055d32ff3e550d90c06dfa0e9514a6495` | Long-term design proposal authored by the independent auditor; documentation only; not implemented; not an implementation authorization. |
| MYSTERY-001 | `AI-COLLABORATION/reference/MYSTERY-001.md` | 35,303 | `0cbf0f3c1e22a225dfbd41df9bb3306aea3dff52017a61c6a3b8bb01b2a29f6a` | Long-term design proposal authored by the independent auditor; documentation only; not implemented; not an implementation authorization. |
| COSMOS-002 | `AI-COLLABORATION/reference/COSMOS-002.md` | 21,495 | `ce7c35925ac67c65eb6125aa3692f33af8d9dcad813e5ed930ecfa173ca6da14` | Director-originated concept developed into an architecture proposal by the independent auditor; documentation only; not implemented; not an implementation authorization. |

All three measured digests equal the digests supplied with the directive and the byte counts equal the declared attachment
sizes, so these repository copies are byte-identical to the supplied files.

**PLAYER-001** is preserved from the existing `docs/player-001` publication (commit `61fccaff7c77342c2e4af3c40f26e8b5c3bf87d6`),
using its exact published blob rather than a reconstruction. That file is copied by the main agent, not by this index
update; its checksum is recorded with that copy.

## Scope

- Authorship: independent auditor/design work, per the Director's direction; COSMOS-002 originates as a Director concept
developed into an architecture proposal by the independent auditor.
- Implementation: deferred. No milestone in any of these documents has been started, and publication of a document is not
  an implementation authorization.
- Precedence: where a document's proposal conflicts with current behaviour, current behaviour stands until a separately
  authorized migration is approved.
- Subsequent corrections to any of these files must be made as a new documented replacement, never by silent editing.
