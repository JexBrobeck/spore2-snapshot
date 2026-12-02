# Design Bible — consolidated index of seventeen preserved proposals

Twelve independent design specifications authored by the independent auditor (COSMOS-002 from a Director-originated
concept; the Cosmos/MORPH/MASTER batch supplied by the Director). They are preserved here as documentation only. **Nothing in them is implemented**, no milestone in them is an
implementation authorization, and no simulation, renderer, save or reference-hash behaviour depends on them.
**MASTER-001** is the proposed integrated design strategy; it coordinates the other eleven and **does not supersede any
active technical acceptance gate**.

Every entry below was measured in this repository with `sha256sum`, `wc -c` and `git hash-object`. All twelve match the
supplied documents' digests; the three Cosmos files also match the Git blobs already published at `61273da`.

| # | Document | Path | Bytes | SHA-256 | Git blob | Status |
|---|---|---|---|---|---|---|
| 1 | EMERGENT-COSMOS-001 | `AI-COLLABORATION/reference/EMERGENT-COSMOS-001.md` | 21,337 | `673cb1199cec429e7e77b9027c8024c0c983523b1066fb8f26f96caf685a6474` | `11a2b7e7b4aa006af88ab3f5820353caf4e5e17a` | Published; verified byte-identical to the supplied file. Design proposal, documentation only, not implemented. |
| 2 | LIFE-001 | `AI-COLLABORATION/reference/LIFE-001.md` | 31,190 | `a2cfb2cbb44cec25da39570ab908fe1a623e63598a0411c931203ca95f3e827d` | `87c8437093c90b6097f09c304c777fe56ccd7c6c` | Published; verified. Design proposal, documentation only, not implemented. |
| 3 | CIV-001 | `AI-COLLABORATION/reference/CIV-001.md` | 32,789 | `4172c7cf6d859a37b3bfd3eb446962f3bb893251229b5db971f7e41f661d3ad2` | `023b5e08407c8f12cf3f12fe933a6052afcbf230` | Published; verified. Design proposal, documentation only, not implemented. |
| 4 | PLAYER-001 | `AI-COLLABORATION/reference/PLAYER-001.md` | 32,760 | `afd27ccf0397f21a248d91ac0a8b8cacca50258f6222521e6c6380e6d6ce36a1` | `13748c899a3f96ab818ccd1676f6cd909f012ddf` | Consolidated from the existing `docs/player-001` publication (commit `61fccaff`) by copying that exact Git blob; not reconstructed. Design proposal, documentation only, not implemented. |
| 5 | COSMOS-001 | `AI-COLLABORATION/reference/COSMOS-001.md` | 32,471 | `3dca767635c76936e271592fb7d5568055d32ff3e550d90c06dfa0e9514a6495` | `302a8985750baf28f359021743652492b0129cec` | Published at `61273da` and independently verified; blob re-checked here. Design proposal, documentation only, not implemented. |
| 6 | MYSTERY-001 | `AI-COLLABORATION/reference/MYSTERY-001.md` | 35,303 | `0cbf0f3c1e22a225dfbd41df9bb3306aea3dff52017a61c6a3b8bb01b2a29f6a` | `89755830cf614fe346dca6c164852b9af664426e` | Published at `61273da` and independently verified; blob re-checked here. Design proposal, documentation only, not implemented. |
| 7 | COSMOS-002 | `AI-COLLABORATION/reference/COSMOS-002.md` | 21,495 | `ce7c35925ac67c65eb6125aa3692f33af8d9dcad813e5ed930ecfa173ca6da14` | `cfe9c122d8eac3c8666a9d803037a167dbbaf8ab` | Published at `61273da` and independently verified; blob re-checked here. Director-originated concept developed into an architecture proposal by the independent auditor. Documentation only, not implemented. |
| 8 | MORPH-001 | `AI-COLLABORATION/reference/MORPH-001.md` | 38,369 | `12efdd7fff18d9a65c9261df05f4ecdb5111f87cefee6216da9a6ae90ff8a0fe` | `660224f029fe0f21f0e8d4d1a386f37908acee0b` | **New in this publication**; byte-identical to the supplied file (SHA-256 and blob both match). Design proposal, documentation only, not implemented. |
| 9 | MASTER-001 | `AI-COLLABORATION/reference/MASTER-001.md` | 34,760 | `4f3d862572e211ce86b6b2fc97050d2bcb51dece6572258e1f1b17c3db184c57` | `26ed4de2fdddc0090ea278c205e3af86a30cdc19` | **New in this publication**; byte-identical to the supplied file (SHA-256 and blob both match). Proposed integrated design strategy; documentation only, not implemented, and does not supersede technical acceptance gates. |
| 10 | ART-001 | `AI-COLLABORATION/reference/ART-001.md` | 31,464 | `25ce99c8a4f1a4c8fb5b72366f1fd3140ca4a2bc4baccacc8d60970b423bc458` | `ff01a5b18635d86c90f8e3de88d0eb84ea61333d` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Artistic-direction proposal only; no implementation authorized. |
| 11 | EMERGENCE-001 | `AI-COLLABORATION/reference/EMERGENCE-001.md` | 16,535 | `69d75bed174892b3fab6b3a43e29929b962b32fb472bd303b10eca153aef02ac` | `f8c8a9d96377a0d5d3f8a47292564e90232d5637` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Research/evaluation proposal only; changes no gate or threshold. |
| 12 | AUDIO-001 | `AI-COLLABORATION/reference/AUDIO-001.md` | 30,417 | `20b57f27f174226eac99f6c1f026773367f010a32ad9ef81ce0aa5509fd0558a` | `1424d6361f20deff24b690bc083cf9de5cdf1e00` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Long-term audio/design proposal only; no audio system, asset or implementation authorized. |
| 13 | GEO-001 | `AI-COLLABORATION/reference/GEO-001.md` | 23,255 | `6532d75a0c84fe9e693c50a78f4585053e490453467b167fde13bca4beae8327` | `7bfac05eb5996bec5c6bb74f518c74cd0b6aec84` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Living-geography proposal only; no terrain, radius, lake, persistence or renderer change authorized. |
| 14 | AGENCY-001 | `AI-COLLABORATION/reference/AGENCY-001.md` | 29,732 | `b51f828399cbc0955673051012aa410a762fcec813862b6ef4a3792bc84a43a3` | `d80ea3eace12c318fff983376017de6dfea102c0` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Creator/observer/inhabitant proposal only; no agency, controller, save or gameplay-system implementation authorized. |
| 15 | CULTURE-001 | `AI-COLLABORATION/reference/CULTURE-001.md` | 28,142 | `b35d777f8bee02847522d9bdb9d4f5082a1be628b6c72bc965d17f47db740987` | `8a0a80d564833c1ba9bf1789394e1eed9235c4d6` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Comparative-culture proposal only; no civilization, population, institution, communication or gameplay-system implementation authorized. |
| 16 | EVO-001 | `AI-COLLABORATION/reference/EVO-001.md` | 32,271 | `6a55af31c2d9e6ed71dd3eac7fd75ddca1d4434f75f9ffcf54020e0400daf71b` | `ac63805af1f291f2e42461d9eb7e8bc2a8c42283` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Evolutionary research proposal only; no mutation, calibration, speciation, save or biological-rule change authorized. |
| 17 | DISCOVERY-001 | `AI-COLLABORATION/reference/DISCOVERY-001.md` | 28,283 | `af81f51e2eb13675d8312ddaf31634fc0ec0ded9cdeb511c97c04251a0e11215` | `4a357b515dfe3b7bbf82b5cde7145021dcfbd805` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Discovery/atlas proposal only; no discovery, research, knowledge, journal or save-system implementation authorized. |

## Verification notes

- MORPH-001 and MASTER-001 were transcribed from the supplied attachments and then measured: 38,369 B /
  `12efdd7f…a0fe` / blob `660224f0…0b`, and 34,760 B / `4f3d8625…c57` / blob `26ed4de2…19`. No reformatting or
  normalisation was applied.
- COSMOS-001, MYSTERY-001 and COSMOS-002 already matched the expected Git blobs, so they were **not** rewritten and no
  replacement commit was created for them.
- PLAYER-001 was copied from the existing `docs/player-001` blob rather than reconstructed; its blob
  (`13748c899a3f96ab818ccd1676f6cd909f012ddf`) is unchanged by the copy.
- The earlier index's "provisional" wording for EMERGENT-COSMOS-001 is obsolete: its repository copy matches the supplied
  digest and blob, so it is recorded here as verified.
- Only this index and the two new documents were added by this publication. None of the nine specifications was modified.


## Operational onboarding documents (not gameplay design specifications)

These are operational handbooks and entry points. They are indexed separately so they are never mistaken for
authoritative design or implementation authorization.

| Document | Path | Bytes | SHA-256 | Git blob | Status |
| --- | --- | --- | --- | --- | --- |
| BUILD-PROCESS-001 | `AI-COLLABORATION/BUILD-PROCESS-001.md` | 27,836 | `ed916671889b484b07ea6c1597f5ac32de970805626ec99bcfa2c80473960a94` | `3edea54e6af775050983a5a42cf811256afbb2b0` | Proposed collaboration and build handbook; byte-identical to the supplied file. Operational guidance for Director ratification, not a design specification and not an implementation authorization. |
| AGENTS.md | `AGENTS.md` | 2,802 | `681fa9eed15453fd732f7155d8948fa906a685e1f322c7fc2ee90421fc59271d` | `9d041886800709c534c6658714f57f2d11c61dde` | Proposed root collaborator entry point; byte-identical to the supplied file. Points to the existing protocol, gate policy, playtest charter, ledger and assignment sources. Not an implementation authorization. |

## Status of this publication

- ART-001, EMERGENCE-001 and AUDIO-001 were measured after writing: byte counts, SHA-256 and Git blobs all equal the
  supplied identities. No reformatting or normalisation was applied.
- BUILD-PROCESS-001 and AGENTS.md were measured the same way and also match all three identities.
- None of these documents authorises implementation of new gameplay, audio or emergence systems. ART-001, AUDIO-001 and
  EMERGENCE-001 are design proposals; MASTER-001 remains a proposal and does not supersede any technical acceptance gate.
- GEO-001 and AGENCY-001 were measured after writing: 23,255 B / `6532d75a…` / `7bfac05e…` and 29,732 B / `b51f8283…` / `d80ea3ea…`, all matching the supplied identities, with no reformatting or normalisation.
- Neither GEO-001 nor AGENCY-001 authorises implementation: geography, geology, terrain edits, radius changes, lakes, persistence, inhabitant mode, controllers, saves or new gameplay systems remain unauthorized. Both are proposals alongside the other twelve.
- The nine earlier entries above are preserved unchanged, including historical wording about when each was published.
- CULTURE-001 and EVO-001 were measured after writing: 28,142 B / `b35d777f…` / `8a0a80d5…` and 32,271 B / `6a55af31…` / `ac63805a…`, all matching the supplied identities, with no reformatting or normalisation.
- Neither CULTURE-001 nor EVO-001 authorises implementation: civilization changes, population or institution simulation, communication systems, evolutionary experiments, mutation or calibration changes, biological-rule changes, save changes and new gameplay systems remain unauthorized. Both are proposals alongside the other fourteen.
- DISCOVERY-001 was measured after writing: 28,283 B / `af81f51e…` / `4a357b51…`, all matching the supplied identities, with no reformatting or normalisation.
- DISCOVERY-001 authorises no implementation: discovery systems, research mechanics, knowledge graphs, journals, player-facing catalogues, save changes and new gameplay systems remain unauthorized. It is a proposal alongside the other sixteen.
