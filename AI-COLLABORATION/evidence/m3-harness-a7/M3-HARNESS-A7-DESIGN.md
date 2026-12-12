# M3 acceptance harness — design (A7, design only)

**Chain:** CLAUDE-R176 (BUILD, A7) · reply to FREEBUFF-R16 (CLAUDE-R181) asked whether this work starts now; this document is the design, not the build.
**Item:** F0-EXIT-001 A7 / M3-HARNESS-A7.
**Product pin:** `96621343a88f606a15ce3c67a7aba253ddcc6926` (the proposed M1 pin).
**Owner of this document:** freebuff. Branch `freebuff/m3-harness-a7`. No product code, no test code, no main merge.

This document names, for every acceptance row, **the test, its oracle, its planted control and its failing-first order**. It adds no criterion. Where an adopted text gives no basis for a check, the item is marked **GAP** with the decision that would close it. Nothing here is a substitute for the A5 fixture adoption; the build waits for it (CLAUDE-R176 NOTE).

---

## 1. Adopted texts this design uses

| Text | Where read | Status |
|---|---|---|
| SPEC-M3-FIRST-PEOPLE-001 r4, §9 S3-A01…A12 | `AI-COLLABORATION/director/CLAUDE-001/SPEC-M3-FIRST-PEOPLE-001.md` at director `e247b9a` (frozen at `88acc4c`, content blob `7bccdebc`) | frozen r4 |
| DC1 settlement appendix + adoption | `AI-COLLABORATION/director/m3/SPEC-M3-r4-DC1-SETTLEMENT.md` sha256 `47b373af…b3154`; adoption record `SPEC-M3-r4-DC1-ADOPTION.md` | adopted under DIR-D369 (GPT-R39) |
| M3 identity and resource contracts + adoption | `AI-COLLABORATION/M3-IDENTITY-CONTRACT.md` and `AI-COLLABORATION/M3-CEILINGS.md` at `codex/m3-contracts-001@542a53e8a2c8edac65e26e5a73291d2e22050975`; adoption record `AI-COLLABORATION/director/m3/M3-CONTRACTS-ADOPTION.md` | adopted under DIR-D372 (GPT-R43) |
| M3-UX-OBS-001-NEW-r1 | `AI-COLLABORATION/director/m3/M3-UX-OBS-001-NEW-r1.md` sha256 `0a87872007685c2f2e9ef7f5c429c4c54a68fb38ef70710b24e7eb227e5e320e` | prospective, registered |
| OBS interpretations | `M3-UX-OBS-001-NEW-r1-INTERPRETATIONS.md` (GPT-R40) | DIR-D370 |
| Settlement field inventory | `AI-COLLABORATION/M3-SETTLEMENT-INVENTORY.md` at `codex/m3-contracts-001@b8a810fe63a30a100f22f34610e9142cb73ca2e2` | field reference for DC1-3/DC1-4 |

The OBS section of this design covers **OBS-A01…A12 of NEW-r1 only**. The original OBS wording is unrecoverable and is not reconstructed here.

---

## 2. Where the harness lives, and what a test is

### 2.1 Two tiers, the existing ones

The repository already has a model tier (Node, `tests/t_*.js`) and a page tier (Playwright via `tests/serve.js`, `tests/v_*.js`), both driven by `tests/run.js` with `--pages`, `--planted`, `--only`, `--build N`. This design adds no runner:

| Tier | New files | Runs as |
|---|---|---|
| model | `t_m3_townmap`, `t_m3_identity`, `t_m3_lifecycle`, `t_m3_population`, `t_m3_knowledge`, `t_m3_advance`, `t_m3_ask`, `t_m3_purity`, `t_m3_follow`, `t_m3_chronology`, `t_m3_ceilings`, `t_m3_ux02` | `node tests/run.js --only m3_` |
| page | `v_m3_obs_notice`, `v_m3_obs_why`, `v_m3_obs_delivery`, `v_m3_obs_story`, `v_m3_obs_priority`, `v_m3_obs_cadence`, `v_m3_obs_attribution`, `v_m3_obs_place`, `v_m3_obs_unavailable`, `v_m3_obs_three_taps`, `v_m3_obs_rediscovery`, `v_m3_obs_phone` | `node tests/run.js --pages --only m3_` |

Names carry the acceptance row, so a red line in a run maps to one row without a lookup table.

### 2.2 Shared helpers (one new file, `tests/lib_m3.js`)

No helper invents an expectation. Each one reads authoritative state and hands it to the test:

| Helper | Reads | Used by |
|---|---|---|
| `fixture()` | fixture file, its recipe `.json`, size and sha256 | all |
| `identity(kind, localId, owner)` | typed tuple, as in the identity contract | A02, A07, A09, A10, O02, O06 |
| `saveIdentity(planet)` | `Saves.hash({x: planet.snapshot()})` plus the captured settings block | A02, A08, A09, O12 |
| `rngWords(planet)` | the planet's RNG state words, as words, not a digest | A08, A09, O12 |
| `boundary(planet)` | completed step, year, and whether the annual pass has run | A03, A04, A09, O04 |
| `castOf(planet)`, `livesOf(planet)` | cast records with `p.st`; kept lives with home and town evidence | A02, A04, A09 |
| `knob(name)` | production switches that change population or knowledge | A04, A05 |
| `sentence(pass, fail, absent)` | the existing `check()` line: case, expected, measured, verdict | all |

### 2.3 One record per check

Every check writes one JSON object, so evidence is machine-readable and greppable by row:

```
{ row: "S3-A02", test: "t_m3_identity", case: "...", pin, fixture, fixtureSha,
  world, planet, lineage, skill, event, year, completedSteps,
  expected, observed, verdict: "PASS|FAIL|ABSENT",
  plant: null | { name, file, from, to, caught: true|false },
  stateEquality: null | { saveIdentity: true|false, rngWords: true|false, continuation48: true|false } }
```

**Absence is a failure, not a skip.** The existing `check()` distinguishes a pass from a fail; `lib_m3.js` adds one rule: if the surface a test needs is not in the build (no function, no DOM node, no record field), the test reports `ABSENT` and counts it as a failed check. A row is never green because the feature is missing. `envGate`/`exactWorld` keep their current job (refuse exact-world assertions on an unqualified runtime); any environment skip is listed in the run's gaps, and a row with an environment skip is **not** recorded as passing.

### 2.4 Planted controls are run, not asserted

The existing `--planted` mode copies the game, substitutes one line, and requires a named assertion to move from pass to fail. This design reuses it: every plant below is a `{file, from, to, assertion}` entry. A plant that cannot be applied (the line to break is not found) is INCOMPLETE, never a pass.

---

## 3. Model tier — S3-A01…A12

Order inside the table is the **failing-first order** of §5. "Oracle" names what the test compares against, always derived independently of the surface under test (fixture numbers, invariants, or arithmetic done in the test).

### 3.1 S3-A01 — settlement resolves, houses and works map

**Test `t_m3_townmap`.**

| Case | Oracle | Planted control |
|---|---|---|
| Every recorded house appears once, with its condition class | count and condition classes taken from `st.homes[]` by the test; the drawn set is compared as a multiset, not by index | duplicate one house record in the presentation input |
| Empty, decayed and ruined stay distinct | fixture's own recorded mix; the test requires at least one of each class, else it reports the fixture gap | map a decayed house to the empty class |
| No synthetic fallback presented as recorded | an empty `st.homes` must draw no settlement structure; the test empties the list in a copy | reinstate the size-estimated fallback (`town.js:46–50`) and draw it as recorded |
| Public-work levels map to structures by one stated rule | the rule is declared as data in the test; each level's structures are counted twice by the same rule | let one work level draw no structure, or two levels share one structure |
| Decoration is not a structure | decoration is a separate list; the structure count must ignore it | count a decoration object as a recorded house |

### 3.2 S3-A02 — typed identity, six states, foreign refusal

**Test `t_m3_identity`.** The widest row: it carries the identity contract's own review controls.

| Case | Oracle | Planted control |
|---|---|---|
| Lifecycle survival | the same tuple is returned after navigation, export/import, save/reload and a matched continuation; the test holds the expected tuple as a literal | swap two same-kind local ids |
| Same number, other kind | cast 7 and kept-life 7 resolve differently, or neither resolves | bind a card to the same-number subject of another kind |
| `recorded death` | an attributable individual death for the exact key | substitute an aggregate mortality count as evidence |
| `living record` | a current record, inspectable | report a pruned record as living |
| `retained historical reference` | retained material can still be presented | claim the state with a bare id and no material |
| `record no longer retained` | exact-key commitment evidence, record gone | drop the commitment evidence and keep the state |
| `never recorded` | local id above a trustworthy last-allocated value, or an invalid id | set a counter below an existing id |
| `provenance unavailable` | the default: counter equality, allocation gap, legacy save without a trustworthy counter | answer `never recorded` at the counter boundary |
| World and planet tokens | tokens survive; migrating, replacing or importing keeps them; a fresh system mints a new one | give two planets the same planet token (must be refused); mint a token on load (must be refused) |
| Foreign reference | a key whose tokens disagree is refused before lookup | resolve a foreign key by matching local numbers |
| Token mutation changes save identity | one mutated token must move `saveIdentity` | a save path that ignores the token |

The exclusion in the text is checked too: a **display name, seed, renderer index or array position is never an identity** — the test tries each as a key and requires refusal.

### 3.3 S3-A03 — a kept life advances by its annual cycle

**Test `t_m3_lifecycle`.**

| Case | Oracle | Planted control |
|---|---|---|
| An unassociated kept life records a new annual event with no player input | the fixture's `Lives.year()` boundary and the life's own chronology before and after | suppress the yearly update after a proven eligible annual boundary |
| The event is the model's own continuation, not reconstructed | label on the new event is "after the follow" | label one new event as reconstructed |
| Associated biography does not run its own rules | cast record unchanged, biography's status unchanged except as observed | let the biography roll its own death |

### 3.4 S3-A04 — population reconciles (DC1)

**Test `t_m3_population`.** Implements DC1-3 and DC1-4. The oracle is the capture-and-summarise step, written independently of any display aggregation.

| Case | Oracle | Planted control |
|---|---|---|
| Town count = sum of that settlement's active records' `st.size`, once each | the test's own sum over captured records | omit one settlement record; duplicate one |
| Lineage subtotal groups by `st.sp` (id join, not `st.lineage` name) | the test's own sum by `st.sp` | bind a settlement to the wrong lineage |
| Zero-size settlements are present, not dropped | capture list includes `size: 0` | skip zero-size records |
| Cast and kept lives contribute zero | count unchanged with cast and lives present, and with the pair present | double-count a cast and its biography |
| Ecological fallback is labelled, never sold as settled | where `pop || a.pop` fires, the label is the estimate | present the ecological fallback as a settled count |
| Follow, repeat follow and refusal write no population | followed arm equals an unfollowed arm at the same boundary, immediately and across the annual continuation and reload | write extra population on Follow |
| Transfers debit and credit | famine, sack, calamity flight, flood: delta on both sides, with floor and rounding recorded | drop the debit while keeping the credit |
| Membership change is not a size write | lineage reassignment moves the subtotal, sizes unchanged | change a size on a split-off |

### 3.5 S3-A05 — knowledge states come from state

**Test `t_m3_knowledge`.**

| Case | Oracle | Planted control |
|---|---|---|
| Known, with quality | lineage skill state and stored quality | show a stale quality |
| Developing | actual learning target and progress | show a different skill's progress |
| Available | unknown and `culture.check` eligible, not the active target | mark a known skill available |
| Blocked, with reasons | `culture.check` reasons, quoted | invent a reason not in `check`'s result |
| Previously lost | retained evidence beside the current state | show the loss as current |
| Low-grasp anatomy blocks pottery (**capability contrast — passes**) | `hands` = `grasp ≥ 0.5`; a 0.4-grasp subject is blocked | let a 0.4-grasp subject pass the gate |
| `outlook()` is never shown as current | outlook reach is not in the display set | present outlook as state |
| Browsing draws no RNG | RNG words before and after every browse | draw one RNG word on open |

### 3.6 S3-A06 — a real advance with the views closed

**Test `t_m3_advance`.**

| Case | Oracle | Planted control |
|---|---|---|
| An advance happens while no view is open | the fixture's reproducible baseline continuation, plus the ledger's own record of the acquisition | display-only unlock with no state change |
| Reopening shows that skill and its retained event | ledger entry by exact id, skill key, quality | show a later acquisition instead |
| Ledger, card and skill view agree | all three read the same event id | let the card name a different event |

### 3.7 S3-A07 — the question surface

**Test `t_m3_ask`.**

| Case | Oracle | Planted control |
|---|---|---|
| Right subject on every exposed route | typed key carried through the answer | bind the answer to another subject |
| Permitted evidence per route, declared by the adapter | the route's declared field list; the test feeds a field outside it and expects refusal | insert an unsupported fact |
| Category coverage: personal experience, shared lineage knowledge, settlement history, missing evidence, non-verbal subject | one case each, with the recorded field behind it | answer settlement history from another settlement |
| Unknown stays unknown | a pruned or absent record gives "I don't know" (or the non-verbal form) | invent detail for a pruned record |
| **Omniscience control** | a fact true elsewhere in the world (another lineage's skill, another settlement's event) but outside the subject's knowledge gives "I don't know" | adapter that reads world state directly |
| Non-speakers never appear to speak, on every route including `replyDyn` | capability `language` absent → non-verbal form | fluent first-person text from a non-speaker |
| Bounded catalogue only | each exposed route is on the §6 table | expose a route that needs world state |

### 3.8 S3-A08 — purity of questions and browsing

**Test `t_m3_purity`.** Paused-world comparisons, both required.

| Case | Oracle | Planted control |
|---|---|---|
| Save identity and RNG words unchanged on a paused world | `saveIdentity` and `rngWords` before and after each route | one authoritative write on a route |
| 48-step continuation unchanged | the continuation's save identity equals the control's | one RNG draw on a route |
| No `Lives.spoken()` call | the test watches the kept-life memory write path | call `Lives.spoken()` in the question route |

`Saves.hash` covers the authoritative snapshot; the settings block is compared separately, as the contract requires.

### 3.9 S3-A09 — Follow writes only two fields

**Test `t_m3_follow`.**

| Case | Oracle | Planted control |
|---|---|---|
| Immediate write boundary | every field except `P.lives` and `P.lifeSeq` is equal to the control | write one other field |
| Repeat, re-represented and capacity-refused follows write nothing | both allowed fields equal to before; capacity refusal also leaves `P.lifeSeq` | allocate a kept-life id on a refused follow |
| One person, not two | the association resolves through navigation and reload | show the pair as two people |
| ≥3 `Lives.year()` exposures with a reload between two | shared RNG, population and unrelated history equal to the unfollowed control at each exposure | duplicate the kept life after reload |
| Contradictory records are caught | cast dead or moved while the biography shows alive or elsewhere must fail | biography rolls its own death or migration |
| Disappearance without death | current status unavailable; slot stays occupied | free the slot on disappearance alone |
| Follow on a drawn figure with no persistent record | refused, nothing written | offer Follow on a sample-only figure |

### 3.10 S3-A10 — chronology and links

**Test `t_m3_chronology`.**

| Case | Oracle | Planted control |
|---|---|---|
| Four provenance classes are distinct | personal, linked world event, reconstructed, unavailable | label a reconstructed entry as recorded |
| Real links resolve to the right event and subject | ledger id plus typed subject key | resolve a link to a newer event |
| A pruned ledger event gives "history no longer retained" | retention bound plus the retained reference | guess a newer event |
| Wrong death attribution is refused | attributable death evidence only | attribute a death from an aggregate count |

### 3.11 S3-A11 — ceilings (M3-CEILINGS, adopted numbers)

**Test `t_m3_ceilings`.** Budgets are the GPT-R43 adopted values; the oracle is a census taken by the test, not a counter the feature reports.

| Case | Oracle | Planted control |
|---|---|---|
| Resident cast 14/14/112, kept lives 4/16, archived 32 | census by exact keys at load, at entry and at 0/48/480/5,000 completed steps, reload between 480 and 5,000 | plant 25 town-owned resident inhabitants in the initial allocation, released on exit (must fail the peak, pass disposal) |
| Town inhabitants 16 visible / 24 resident | peak per frame plus all resident instances, including hidden and cached | retain one town-owned callback after exit (must fail disposal within one cycle) |
| 160 brain payloads, 176,640 logical weight bytes | count buffers once, copies in full, per representation | make one extra copy per resident brain |
| Town-owned resources: zero new material, shader and program resources | the census starts at zero and verifies it | create one town-owned shader |
| 256 KiB extra canonical M3 save storage at each checkpoint | canonical bytes before compression, allowlisted M3 paths only | plant an oversized payload in an admitted field; separately hide one under an unclassified path (ownership oracle) |
| Unobservable reading stays unavailable | e.g. Safari heap → unavailable, never zero | record an unavailable reading as 0 growth |
| Both widths, both qualified platforms | Linux and Windows, phone and desktop viewports | — |

### 3.12 S3-A12 — UX-02 sheet, observational

**Test `t_m3_ux02`.** Not a score. The test enforces **intake**, not outcome:

| Case | Oracle | Planted control |
|---|---|---|
| The approved replacement sheet is present, with consent, neutral-session, enjoyment, recall and voluntary-return fields separate | sheet schema held in the test | a filled sheet missing the consent or neutrality field must fail intake |
| A session where no advance was witnessed is recorded as such | the honest-null path | a fabricated discovery inserted into the sheet must fail intake |

The sheet schema itself is a **GAP**: the approved replacement sheet is not in the adopted texts I can read (G5).

---

## 4. Page tier — OBS-A01…A12 (NEW-r1)

All page tests run at **430×932** (phone) and at the required desktop viewport, on the same fixture, at a frozen permitted speed. Synthetic records may isolate classification and discrimination cases, and must be labelled synthetic; they never replace the natural-acquisition case.

### 4.1 OBS-A01 — automatic discovery notice
**Test `v_m3_obs_notice`.** Oracle: the natural acquisition's own `learned` event (kind `d.skill`, valid owner, actual acquisition), found in the ledger without reading display text. Cases: exactly one notice per event identity; correct people and skill; discovery vs rediscovery wording. Plants: `learned` with only `d.word`; only `d.script`; an already-known skill; a feed line with discovery words and no qualifying record; a teaching-assisted acquisition labelled spontaneous.

### 4.2 OBS-A02 — exact Why? binding
**Test `v_m3_obs_why`.** Oracle: the retained event's id, owner, acquisition quality and recorded cause, read from the ledger. Plants: swap event ids; resolve by display text; same numeric id in another world; current improved quality substituted for discovery-time quality.

### 4.3 OBS-A03 — truthful, bounded delivery
**Test `v_m3_obs_delivery`.** Oracle: event time, simulated year, notice time, dwell and deferral, measured from the page's own clock; bounds are the frozen values (2 s visibility, ~5.2 s dwell proposed). Plants: suppressed notice; duplicated notice; unsupported place or cause inserted; actionable surface removed while touched; queue overflow that silently loses the retained route.

### 4.4 OBS-A04 — timely Story eligibility
**Test `v_m3_obs_story`.** Oracle: the current live year and the exact learning event, compared with the last historical sample boundary. Plant: restore the stale-history-year gate and show the same acquisition excluded.

### 4.5 OBS-A05 — discovery priority
**Test `v_m3_obs_priority`.** Oracle: the frozen priority policy with independently verified competing candidates. Plants: ranking that always buries discoveries; a discovery promoted above a qualifying extinction or collapse.

### 4.6 OBS-A06 — cadence, dedup, classification
**Test `v_m3_obs_cadence`.** Oracle: world/planet/event identity, 30 s cadence, no-repeat policy. Plants: text-only dedup; repeated announcement of one event; foreign-world binding; a selection that bypasses the frozen cadence.

### 4.7 OBS-A07 — recorded attribution
**Test `v_m3_obs_attribution`.** Oracle: the event's recorded maker and house wording. Plants: substitute another maker; substitute a current house for the recorded one; fabricate individual attribution from a lineage-level event.

### 4.8 OBS-A08 — current place, labelled
**Test `v_m3_obs_place`.** Oracle: the supported current association, labelled as current observation; event bytes unchanged. Plants: current residence presented as discovery location; largest town chosen; ambiguous name bound to one record; authoritative event bytes modified during lookup.

### 4.9 OBS-A09 — unavailable and historical-only states
**Test `v_m3_obs_unavailable`.** Oracle: the five declared conditions, including an open reference whose event was pruned after opening. Plants: guess a missing town; call a missing maker dead; substitute a newer acquisition; show a current settlement as the recorded place.

### 4.10 OBS-A10 — three taps
**Test `v_m3_obs_three_taps`.** Oracle: tap count and the reached event identity, from real pointer events at 430×932; the test records every tap and the final supported location or unavailable state. Plants: wrong event; wrong skill; a fourth tap needed; a marker implying an unsupported historical location.

### 4.11 OBS-A11 — rediscovery after expiry
**Test `v_m3_obs_rediscovery`.** Oracle: the retained event and correct people reached within three taps from the ordinary surface. The **primary route is a GAP (G6)**; the test holds all three candidate routes (People, Journal, Technology) and requires the BUILD proposal to declare the primary one. Plants: primary route removed; resolution to current state while claiming the historical cause; redirect to another people with the same skill; retained discovery unreachable after expiry.

### 4.12 OBS-A12 — phone usability and observational purity
**Test `v_m3_obs_phone`.** Oracle: usable controls at 430×932 and desktop; paused-world purity (save identity, RNG, pending scheduler state, 48-step continuation); watched vs unwatched live controls at matched completed transactions; no new permanent band. Plants: authoritative write; authoritative RNG draw; ledger rewrite; obstructed or unreachable phone control; a presentation route that changes delivered simulation work.

---

## 5. Failing-first order

Order is by dependency: an oracle must exist before a test can fail for the right reason, and the build must start where the earliest failing test points. Each phase is written and shown failing (or `ABSENT`) at the pin before the build slice for that phase starts.

| Phase | Tests | Why here |
|---|---|---|
| 0 — harness core | `lib_m3.js`: fixture digest, identity, save identity, RNG words, boundary, census, plant runner, absence rule | every test depends on it; a wrong oracle here corrupts all rows |
| 1 — identity and purity | `t_m3_identity`, `t_m3_purity`, `t_m3_follow`, `t_m3_chronology` | they gate everything else: without typed identity and a write-free question surface, later rows cannot be judged |
| 2 — population and knowledge | `t_m3_population` (DC1), `t_m3_knowledge`, `t_m3_townmap` | DC1's capture is also the unfollowed control for A09; knowledge states are pure reads |
| 3 — real advance | `t_m3_advance`, `t_m3_lifecycle` | both need the adopted fixture's reproducible continuation (A5) |
| 4 — question surface | `t_m3_ask` | needs the adapter's declared routes, i.e. the question BUILD |
| 5 — ceilings and the sheet | `t_m3_ceilings`, `t_m3_ux02` | ceilings need the finished renderer; the sheet needs the session |
| 6 — observation surface | all `v_m3_obs_*` | presentation builds on the model rows; timing values must be frozen first |

Model rows come before page rows because a page test that passes on a broken model hides the model fault. Within phase 6, the order is O02, O06, O08, O09, O01, O03, O04, O05, O07, O10, O11, O12: binding and classification first, timing and priority after their freeze decisions.

**Exit reading.** A row is green only when: its own cases pass at the candidate pin, its plants are all caught, and no case was skipped by environment. The r4 exit conditions (both widths, Linux and Windows, plus the Owner's iPhone session) are gated outside the harness and are not claimed by it.

---

## 6. Gaps (no criterion invented)

| ID | Gap | What closes it |
|---|---|---|
| G1 | A5 not adopted: no fixture hash, no reproducible advance window, no allocator values, no cast/kept-life counts | GPT's A5 fixture adoption; then §7 numbers enter `lib_m3.js` as fixed data |
| G2 | OBS timing and priority values not frozen: 2 s visibility, ~5.2 s dwell, 30 s cadence, climate/war priority | the freeze stated in OBS-A03/A05/A06 before qualification |
| G3 | The §8 procedure freeze (device, OS, browser, state) for the phone route is not stated for the acceptance run | director freeze; the harness records the fields as unavailable until then |
| G4 | Skill owner key for M3's skill identities is "confirmed in the §7 inventory" and not yet confirmed | A5 inventory answer |
| G5 | The approved replacement UX-02 sheet (fields, consent, neutrality) is not among the adopted texts I read | the sheet's path and sha256 from the director |
| G6 | OBS-A11's primary retrieval route must be declared by the BUILD proposal | the OBS BUILD proposal |
| G7 | M3-CEILINGS requires an allowlist of M3-owned save paths before the byte oracle is frozen | the M3 save-schema review |
| G8 | Ceilings need a qualified runtime: Node 24.23.0 on Linux, Chrome for Testing 158. My host has Node 22.13.0 on Windows, so I can write and locally check the harness but cannot produce a qualified run | the qualified hosts |
| G9 | A1 row 12 names "Freebuff's `ORIGIN=` runner" without a path or a pin, so it cannot be run by another agent | the runner's path and commit, or a decision to re-run it from my branch |

---

## 7. What this design deliberately does not do

No test code. No product code. No change to `tests/run.js` in this branch. No claim that any row is satisfied. No reconstruction of the unrecoverable OBS wording. No new criterion where an adopted text is silent: those places are G1–G9.
