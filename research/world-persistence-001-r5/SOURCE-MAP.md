# Source map and authority boundary

Repository: `JexBrobeck/spore2-snapshot`. Canonical pin `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. R4 archive pin `ee0c6c8eb03e928f87e3b4f0902c2ebee09eb74f`; independent transport archive `8f89c381e4f74795875de64e2eceed4920ba165e`; independent reproduction checkpoint `a71f8739870f88470f8d679cb1ace2482a0f1eb8`. R5 adds no imports from canonical. The R4 source and fixture are exact copies extracted from the original R4 package; compare them with its manifest and the archived repository blobs before further review.

| Canonical source at 5011a3c | Observed authority | R5 implication |
|---|---|---|
| `persons.js` blob 204162e2f087ed0e7917dec754946ff482c5b374, header and lines 1–30 | Small named cast; species network variation, memories, bonds, goals, bounded tilt of people-level odds (CAP .4) | Do not duplicate rulers or their existing causal influence. Future policy adapter must name one owner for each decision. |
| `wealth.js` blob 68508a8881e6da62fd957d62cdd070f2d0c8e095, header | Fractional family-line household aggregates, annual labor, wealth and resources | Synthetic stock/job outcomes are not canonical grain or labor transactions. Need explicit conservation and double-count prevention before write-back. |
| `folk.js` blob 57c87065af44f28adacaf8f2672608c5ff30ac34, header | On-demand ordinary people from households, deterministic by town/year/crowd, not saved | A displayed folk token cannot be identified as an R4/R5 person without a provenance adapter. |
| `lives.js` blob 8cccceaddea2e1eb980d507046c69242d1508d3d, header and lines 12–44 | Followed lives saved in P.lives; observational, private stream, capped follows | Never promote a followed life to causal agency solely by observation; preserve distinction between history and inferred story. |
| `loop.js` at canonical, lines 1–35 | Fixed step and separate close-up clock; pauses and half-step accounting | No epoch-to-year conversion in R5. Future authority must define an atomic simulation time boundary independent of camera, including cancel/restore. |
| R4 `population.mjs` | Lifetime identity, compact records, demographic events, active-view selection | Exact dependency; R5 freezes cohort and separately tracks agency. No changes to existing R4 tests. |

Fixture source: original R2 extract from `15906d9d6eabf4a82be04e2616980b7f793bd9ab`, saved fixture Git blob `ade447c82c76a586f4e0829b33981a89130d2a92`; extract SHA-256 `9394a60bb85f855234489b3d2a530beebb82866e6f53220ecf7074f8513aa420`. It describes 148 recorded aggregate inhabitants in three settlements, not 148 recorded individual people. R5 uses R4 count projection and assigns synthetic citizen IDs, occupations, needs and resources. The scenario does not restore the game runtime. R4 source SHA-256 `22ab59c3d4bb2e2cff211f26225b92c03e324c95c02001ffbc8ab56fd7b1abcf`.

## Future integration contracts (proposed, not implemented)

1. Stable world/planet/session namespaces; settlement and person references survive camera/LOD. Explicit identity reconciliation with named persons and followed lives; no duplicate actors.
2. One authoritative economic ledger per resource; determine whether individual actions generate aggregate labor or aggregate allocations constrain agents. Never count both. Establish ownership, conservation, scarcity, time and error semantics.
3. Reconcile births/deaths/migration with R4 lifecycle at atomic boundaries. Test changed membership, long ancestry, extinct settlements, empty groups and stale pending jobs. Fixed partnership must become an explicit social graph or sparse bounded relationship store with declared retention.
4. Map the agency epoch to canonical step/year/deep-time policies; prove no causal RNG consumption by inspection. Separate renderer availability from simulation scheduling. Cancellation cannot discard an already committed epoch; pending work either serializes safely or is explicitly restarted.
5. Provide a deterministic rule/utility/learned-policy interface, with bounded candidate actions. Learned policies and language model output require separate authority and deterministic replay policies; narrative text is not automatic causal action. No claim that existing evolved brains map directly to R5 decisions.
6. Plan bounded memory and scheduling for large populations; staged initialization, snapshot, migration and sparse active services need independent measurement. Persist causal decisions or enough reproducible state, not merely the latest diagnostic summary. Only after owner authorization define save migration and compatibility gates.
