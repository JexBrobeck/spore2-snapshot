# Design Bible — consolidated index of twenty-nine preserved proposals

Twenty-nine design specifications authored by the independent auditor or supplied by the Director are indexed here. They
are preserved as documentation only. **Nothing in them is implemented**, no milestone in them is an implementation
authorization, and no simulation, renderer, save or reference-hash behaviour depends on them. Counts in this heading and
in the introduction describe the current index; older per-document verification notes below record the counts that were
accurate when each batch was published, and are preserved rather than renumbered.
**MASTER-001** is the proposed integrated design strategy; it coordinates the other proposals and **does not supersede any
active technical acceptance gate**.

Every entry below was measured in this repository with `sha256sum`, `wc -c` and `git hash-object`. All twenty-nine match the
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
| 18 | RELEASE-001 | `AI-COLLABORATION/reference/RELEASE-001.md` | 28,610 | `be9e4fc25fbc486a4a14ecebeac05c454c324fe9e5717d352f48c6b14a2aaf60` | `15a27f5eab179c7088563fe43d24069e55454a6a` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Proposed product-scope and release-planning companion to MASTER-001; a proposed release boundary, not release approval or an implementation authorization. |
| 19 | ROADMAP-001 | `AI-COLLABORATION/reference/ROADMAP-001.md` | 46,056 | `bcc822bdec17486cd5ef6f0bc4ad6ab65365b3346ca4df2238a4ede5ca374cb5` | `ff7828867035baf50ba741be29d4e81db72d095f` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Integrated development backlog that coordinates proposed future assignments; it does not authorize any of its work packages or alter an accepted gate. |
| 20 | UX-001 | `AI-COLLABORATION/reference/UX-001.md` | 31,871 | `902aa4ebad087fec6901cf4c7b3eacfef7a0c07ca48c6ef597e8c9dbaedc04cd` | `1cfe73f76dc4c35c08fe3d0a154324cbe7d1c24a` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Interface design proposal only; no interface implementation, persistence, clock or save change authorized. |
| 21 | GENESIS-001 | `AI-COLLABORATION/reference/GENESIS-001.md` | 33,242 | `7f679596b751dcb0a88088a066a98331402919d467cc8f7a1fdf0b7367bfc504` | `c3df26792792201a0b0e1a321ea4937920679851` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Origin-of-life design proposal only; no microbial ecology, abiogenesis, biological-rule or save change authorized. |
| 22 | ECOLOGY-001 | `AI-COLLABORATION/reference/ECOLOGY-001.md` | 29,133 | `2fa4a6672634582a3e89cca941493eeed1250a1e792c4a5f8935ee5c94edbd2b` | `580fb3ee4d63e85c77c2ad2e9a709f114f35b39d` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Ecological design and research proposal only; authorizes no ecological, simulation, renderer or gameplay implementation. |
| 23 | CHRONICLE-001 | `AI-COLLABORATION/reference/CHRONICLE-001.md` | 30,993 | `77f5eaafb4598823374cb0c4ff9579c7610d2600385f3c543671ff6e34ff39fb` | `26ce118fa10ae93e8091f18f74a3052eef733232` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Historical design proposal only; authorizes no historical, simulation, save, renderer or gameplay implementation. |
| 24 | BEHAVIOR-001 | `AI-COLLABORATION/reference/BEHAVIOR-001.md` | 30,286 | `93e391f231eb15b93fd46e9f6ed83a944ec9f19ff2c7ec45eda1d7b502414d72` | `4e707623e4ff4bbca0186bf1fff353f4dda07a69` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Behaviour design proposal only; authorizes no gameplay, simulation, neural, save or renderer implementation. |
| 25 | TECHNOLOGY-001 | `AI-COLLABORATION/reference/TECHNOLOGY-001.md` | 33,854 | `6a7b1760bf85c84be557707bc97eaa029c4cd80f9481e305cf0ffca0a11dab2d` | `cf1a0d2ea27b7eca4549212c020135f9e4203c0a` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Technology design proposal only; authorizes no gameplay, simulation, production or save implementation. |
| 26 | ECONOMY-001 | `AI-COLLABORATION/reference/ECONOMY-001.md` | 34,239 | `9f82244b94e0ef4b3db41e3a9f04de35b0b3fb365012daf0b94bfe91bc034ac8` | `db65a0721c100a5a3cdda47af53104ef160042c5` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Economic design proposal only; authorizes no gameplay, simulation, trade, household or save implementation. |
| 27 | GOVERNANCE-001 | `AI-COLLABORATION/reference/GOVERNANCE-001.md` | 36,872 | `6753634a55883629da1e268363c392a4c6c25bb3ef9cea85392354dd900370a5` | `f9bfcd393fdad15cb7b3f88c18b89336c0256ba1` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Political design proposal only; authorizes no governance, simulation, political-mechanism or save implementation. |
| 28 | ARCHITECTURE-001 | `AI-COLLABORATION/reference/ARCHITECTURE-001.md` | 36,845 | `3f32f4e9a737ff71c6c8cd1136ad2a11bbc7655e31003a39cc44da950d237e25` | `2a17f8f54b46db97c8088ce28f583a796d7ed21b` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Architectural design proposal only; authorizes no architectural, settlement-renderer or simulation implementation. |
| 29 | CONTACT-001 | `AI-COLLABORATION/reference/CONTACT-001.md` | 42,575 | `fb4c922dc9a9eb0ab83e2d26625d3afe92e1618a0ea39b186f6f41b9d201ac93` | `b99b6ad608a7d5b135880d30502e0a117d7292ee` | Published; byte-identical to the supplied file (SHA-256 and blob both match). Contact design proposal only; authorises no contact, diplomacy, signal or simulation implementation. |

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
- RELEASE-001 and ROADMAP-001 were measured after writing: 28,610 B / `be9e4fc2…` / `15a27f5e…` and 46,056 B / `bcc822bd…` / `ff782886…`, all matching the supplied identities, with no reformatting or normalisation. The ROADMAP's own Appendix A is preserved exactly as supplied, including its historical note that DISCOVERY-001 and RELEASE-001 should be checked against the remote before publication is claimed.
- RELEASE-001 is a proposed release boundary and product-scope companion, not release approval, a schedule commitment or an implementation authorization. ROADMAP-001 coordinates proposed future assignments; it does not activate any of its work packages, and no package or milestone becomes authorized by its publication.
- Both are proposals alongside the other seventeen, and neither authorises implementation.
- UX-001 and GENESIS-001 were measured after writing: 31,871 B / `902aa4eb…` / `1cfe73f7…` and 33,242 B / `7f679596…` / `c3df2679…`, all matching the supplied identities, with no reformatting or normalisation.
- UX-001 is an interface design proposal with schematic wireframes and unexecuted verification scenarios; it authorizes no interface implementation, and no renderer, persistence, clock, save or production change. GENESIS-001 is an origin-of-life proposal; it authorizes no microbial ecology, abiogenesis, biological-rule, save-format or performance work, and none of its GENESIS sub-gates or GNS scenarios is executed or ratified by publication.
- Both are proposals alongside the other nineteen, and neither authorises implementation.
- ECOLOGY-001 was measured after writing: 29,133 B / `2fa4a667…` / `580fb3ee…`, matching the supplied identities, with no reformatting or normalisation.
- ECOLOGY-001 is a proposal alongside the other twenty-one and authorizes no ecological, simulation, renderer or gameplay implementation; none of its ECOLOGY checkpoints or E01–E24 scenarios is executed or ratified by publication.
- The Revision 9 implementation `b27450c9613821fc864092cb756d354a7c83bf27` is recorded as the independent diagnostic target for verification. Recording the target accepts no landscape result.
- CHRONICLE-001 was measured after writing: 30,993 B / `77f5eaaf…` / `26ce118f…`, matching the supplied identities, with no reformatting or normalisation.
- CHRONICLE-001 is a proposal alongside the other twenty-two and authorizes no historical, simulation, save, renderer or gameplay implementation; none of its CH-01–CH-24 scenarios is executed or ratified by publication, and the independent diagnostic target `b27450c9613821fc864092cb756d354a7c83bf27` is unchanged.
- BEHAVIOR-001, TECHNOLOGY-001 and ECONOMY-001 were measured after writing: 30,286 B / `93e391f2…` / `4e707623…`, 33,854 B / `6a7b1760…` / `cf1a0d2e…`, and 34,239 B / `9f82244b…` / `db65a072…`; each byte count equals the supplied size and each SHA-256 equals the supplied attachment identity, with no reformatting or normalisation.
- BEHAVIOR-001, TECHNOLOGY-001 and ECONOMY-001 are proposals alongside the other twenty-three and authorize no corresponding gameplay, simulation, ecological, technological or economic implementation. None of their checkpoints, scenarios or verification matrices is executed or ratified by publication.
- GOVERNANCE-001 was measured after writing: 36,872 B / `6753634a…` / `f9bfcd39…`, matching the supplied identities, with no reformatting or normalisation.
- GOVERNANCE-001 is a proposal alongside the other twenty-six and authorizes no governance or simulation implementation: none of its GOV-0–GOV-7 checkpoints or G01–G24 scenarios is executed or ratified by publication.
- ARCHITECTURE-001 was measured after writing: 36,845 B / `3f32f4e9…` / `2a17f8f5…`, matching the supplied identities, with no reformatting or normalisation.
- ARCHITECTURE-001 is a proposal alongside the other twenty-seven and authorises no architectural or simulation implementation: none of its ARCH-0–ARCH-7 checkpoints or ARCH-T01–ARCH-T24 scenarios is executed or ratified by publication.
- CONTACT-001 was measured after writing: 42,575 B / `fb4c922d…` / `b99b6ad6…`, matching the supplied identities, with no reformatting or normalisation.
- CONTACT-001 is a proposal alongside the other twenty-eight and authorises no corresponding contact, diplomacy, signal, save or simulation implementation; none of its CONTACT-0–CONTACT-7 checkpoints or CT01–CT24 scenarios is executed or ratified by publication.
