# COSMOS-002 — The Persistent Universe

**Status:** Director-originated concept; independent auditor design proposal, not implementation authorization. 1 December 2026 (America/Chicago).

**Companion specifications:** COSMOS-001 (The Infinite Cosmos), PLAYER-001 (The Player Experience), LIFE-001, CIV-001, EMERGENT-COSMOS-001 and MYSTERY-001. This document extends the existing proposals; it does not amend them silently or authorize changes to canonical production. Where an earlier proposal assumes independent save universes, the new shared-universe option is explicitly opt-in and preserves the earlier alternative.

## 1. Product promise

A player creates a planet, experiments, abandons it and starts another. Their previous creation does not disappear. It becomes an actual destination in a larger personal universe, with its own history and future. Later, the player can return to it and discover what happened during the intervening simulated time. A failed experiment is a place, not necessarily a discarded file.

The initial target is a **local, single-player persistent universe**. Cross-player world sharing is a possible later expansion. Neither always-on simulation nor a massively multiplayer universe is a prerequisite for the core experience.

The promise is persistent identity and causal history, not literally infinite storage, exact simulation of all organisms, or real-time activity when the application is closed.

## 2. Source grounding and present limitations

The canonical reference inspected during COSMOS-001 is `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. `game.js` currently makes one system with a home world, lazily initializes other bodies, and generally makes them barren. `loop.js` steps claimed, initialized planets; the system clock and energy payment advance at completed step boundaries. `powers.js` snapshots the selected system and its bodies, including initialized planets and their roamers, and its New System path replaces the active system. `saves.js` provides versioned validated snapshots, export/import, three manual slots and autosave. `clock.js` explicitly stops accruing work while hidden or paused. These are real foundations for persistence, but the current save slots are not a universe catalogue, nor are they an always-running scheduler for abandoned saves.

COSMOS-001 already proposes independent physical lifecycle, discovery and ownership, a shared causal chronology, deterministic replay or validated coarse history, and atomic manifests. PLAYER-001 proposes journal continuity and explicit experimental forks. COSMOS-002 connects those proposals into the player's actual new-game and return workflow. No runtime tests were run for this document; repository observations describe the referenced source, not newly implemented capabilities.

## 3. A save is not a world

Do not automatically populate a galaxy with every save slot, autosave or file export. A single planet may have hundreds of checkpoints; duplicating it each time would create copies, conflicting histories and repeated rewards.

| Concept | Meaning |
| --- | --- |
| Universe | Durable identity, seed, law manifest, chronology, catalogue, transactions and permissions |
| System | Stable location and astronomical catalogue within a universe |
| World | One physical body and its committed evolving history |
| Checkpoint | Recoverable state of a universe or world at a specific epoch |
| Branch | An explicitly separate alternative history for experimentation |
| Session | The player's temporary focus, view, selection and controls |
| Export | Portable copy or snapshot package; not automatically another live world |

Use globally scoped composite identities (universe, system, body, entity kind, local ID), with durable creation nonces or allocator and collision checks. Seed alone is not identity: two deliberately created worlds with identical parameters can be distinct. Display names can change. Save slots are pointers to checkpoints, not a catalogue of all destinations.

## 4. Player-facing flow

Proposed start screen choices:

- **Continue:** resume the last session and selected world.
- **Create a world:** create a new destination in the current persistent universe. Preserve old worlds and the shared clock. Offer random or custom parameters.
- **Explore universe:** browse known systems, previous creations, followed subjects and discoveries. Revisit without requiring a fresh claim.
- **New universe:** create an independent chronology and law manifest. This is the appropriate action for a genuine clean start or different physics.
- **Load checkpoint / experiment fork:** explicitly restore or branch history. Do not quietly inject alternate timelines into the existing universe.

The first-session tutorial must make the distinction intelligible. Creating a world should be easy, not a demand to configure a database. Offer a simple default universe and clear optional advanced choices. No requirement to retain every abandoned experiment: allow archive and explicit deletion, with understandable consequences.

On return to an old world, present a short chronicle of recorded changes since the last visit, optionally navigate to an event, and provide a progress indicator if its committed state requires catch-up. Never pretend the history is complete while it is still being calculated. An empty or extinct world remains a valid destination and may retain traces of earlier life. Do not generate a civilization just to make the return exciting.

## 5. Time: continue without pretending to run while closed

Recommended initial rule: the universe advances only through simulation time deliberately advanced while the game is open. When the player pauses or closes the game, universe time stops. Creating a new world does not reset that clock. A previously created world can therefore evolve while the player is working on another world, even across many sessions, without offline computation.

Separate universe epoch, world origin epoch, local simulation step/calendar, deep-time integration duration and presentation animation time. The existing system `t` and planet `year` / `geoYears` are not automatically interchangeable. Audit their units, geological multipliers and pause semantics before adding a shared chronology. A new planet can be physically generated at a fictional earlier formation date or deliberately created at the current epoch; the distinction must be recorded rather than silently adding a fabricated detailed past.

A created world might be a pre-existing uninhabited body being terraformed, a freshly created body in a sandbox, or a new custom system. None of these may overwrite an occupied catalogue location without explicit destructive action. Keep chronology monotonic within a branch. Advance global time only at committed barriers. An unloaded world has a last committed epoch and a target epoch; distinguish pending debt from completed history. Cross-world events require consistent endpoints and arrival ordering.

Optional future offline progression must be a separate user-controlled mode. Calculate elapsed wall time with an explicit conversion, cap and clock-anomaly policy; show how much time would advance, allow decline and pause, and never make a player lose a treasured world merely for taking a break by default. Local catch-up is computed on next launch, not while the program is actually closed. Always-on server progression would be a separate architecture and ongoing service obligation.

## 6. Computational feasibility: choose what is real

Start with exact stepping for a small number of worlds, using the current planetary engine as the reference. Compare worlds advanced in lockstep with worlds restored from checkpoints and replayed to the same target epoch. A deferred exact world is a backlog, not a free simulation. It still costs the work when revisited. Replaying millions of years of detailed ecology and history is likely impractical on the target browser; measure before offering time leaps.

COSMOS-001 describes a possible coarse historical model. For the persistent universe, the difficult requirement is that the world does not acquire a different *authoritative* past simply because the player happens to visit it. Choose one of the following explicit semantics per simulation mode:

1. Exact committed stepping with bounded deferred replay. Strong equivalence, limited scale. If debt exceeds budget, pause advancement or ask for a smaller horizon; never silently skip evolution.
2. A deterministic coarse authoritative schedule for worlds that meet explicit, predeclared conditions. Coarse events and populations are committed; detailed materialization must honor them. Camera visibility alone must not alter the schedule. Do not claim exact equivalence to full resolution. If changing model resolution is intended to alter future behavior, treat that as a visible, logged model transition rather than hidden optimization.
3. Catalogue-only bodies without committed biological histories. Static generation may be lazy, but never invent a supposedly simulated chronology from an arbitrary random snapshot. If seeded history is generated at first initialization, label its origin and limitations. Once committed, preserve it.

A residency cache can unload decoded world state and renderer resources. It must never discard authoritative changes or unresolved mission transactions. Bounds must include world count, aggregate bytes, working set, event queue, CPU budget and time to usable view, not just frame rate. Separate simulation memory from geometry cache, journal and storage. Protect pinned worlds and followed lives. Use fair scheduling; the player's current world may receive presentation priority, not invisible preferential survival odds.

### A transparent planning example

If a compressed world checkpoint were 5 MB (hypothetical, not measured), 100 worlds would require 500 MB for one checkpoint each; 1,000 would require 5 GB, before journal, retained history, exports and working data. If advancing one world's requested horizon cost 0.5 seconds (also hypothetical), 100 such worlds would cost roughly 50 CPU-seconds of serial work. Parallelism can help throughput but cannot eliminate computation or memory pressure. Browser storage quotas and eviction differ by device and environment. Measure actual representative files and failure behavior before selecting permanent caps. Do not sell or advertise unlimited persistent worlds on this arithmetic.

## 7. Persistence, recovery and migration

A proposed local universe manifest references each system/body record, origin, current checkpoint, committed epoch, representation contract, history coverage, pending work, law manifest ID, journal and cross-world event transactions. Version and checksum records. Keep an atomic manifest commit pointer; a crash between writing a world blob and publishing the pointer must not expose partial state. A failed save preserves the previous committed manifest. Validate size, schema, references and checksums before replacing live state. Verify recovery after a failed import, quota exhaustion, interrupted materialization and a corrupt world record. Keep user exports portable without requiring an account.

Archive does not mean delete: an archived world can have a retained last checkpoint, its future policy visibly marked (paused or continued at an approved bounded resolution). Deletion must distinguish removing a checkpoint, deleting a world, and deleting a universe. Warn if cross-world missions, bookmarks or ancestry refer to the target. Preserve minimal tombstones or explicit missing-reference states where appropriate; no dangling references interpreted as proof of extinction. Provide recoverable exports before destructive migrations, not a hidden irreversible rewrite.

Legacy saves need explicit import previews. Existing standalone saves should remain loadable unchanged. Import an old creation as a new world or system only after validating its historical provenance, time mapping, law compatibility and identity namespace. Do not automatically merge the three manual slots: they may be successive versions of the same world. Detect repeated imports using package and origin identity, let the player choose a new copy where legitimate, and preserve the original backup. An imported historical checkpoint cannot silently insert already-expired missions into the shared past. If chronology cannot be reconciled, keep it as a separate universe or a labeled frozen museum snapshot.

Experimental forks remain distinct universes/branches by default. A copy deliberately materialized as a different destination is a new world with explicit cloning provenance, not the original world's alternate past. Goal rewards and energy transactions must remain idempotent across checkpoint loads and imports. Decide whether energy is universe-wide, world-specific or mode-specific before integration; keep current rules until approved. Do not accidentally provide unlimited resources by repeatedly importing a rewarded save.

## 8. Shared universe expansion: three increasingly costly models

The No Man's Sky-like inspiration is strongest in the feeling of a vast navigable universe of discoveries. We need not copy its technical architecture or promise multiplayer to achieve that feeling.

**A. Personal universe (recommended initial product).** Everything stays local. The owner controls creation, access and time. Worlds can be exported and backed up. This is the core experience and has no ongoing server dependency.

**B. Published world gallery / asynchronous visits.** An opt-in export or curated published snapshot is a versioned destination in another player's compatible universe or a separate read-only exhibition. Import as a copy with explicit creator attribution, snapshot date, original world identity and license/permission metadata. Visitors cannot change the owner's source save. Its future can diverge locally; the UI clearly distinguishes snapshot, local derivative and source. A new published version requires explicit update handling, not overwriting a visitor's evolving world. No hidden upload of journals, local filenames, account details or private content. Validate untrusted files and bound resource use. Content reporting, takedown and access controls become necessary once sharing is hosted.

**C. Shared canonical online cosmos.** A server or other explicitly governed authority owns mutable world state and event ordering. Players must agree on clock rate, permissions, intervention costs, ownership, conflicts, travel and world deletion. A malicious client cannot be trusted to supply authoritative populations, currency or science. Requires authentication, abuse handling, backups, concurrency control, data migration, operating budgets, observability and service continuity. If running when players are offline, define which worlds are simulated, at what resolution and at whose expense. High-risk separate feasibility project after the single-player loop works. Do not build a server merely to solve local persistence.

A shared catalogue can use isolated personal timelines with snapshots rather than one global clock for all users; that delivers much of the discovery fantasy without an MMO. This is an option, not an approved product direction.

## 9. Minimum playable vertical slice

**PERSIST-0 — contracts.** Audit new-game behavior, save identities, checkpoint ownership, current clocks, reference planets, RNG and reward semantics. Record existing fingerprints and save compatibility before change.

**PERSIST-1 — universe catalogue.** Isolated prototype with two independently identified worlds, one local manifest and recoverable checkpoints. Create a second world without replacing the first. Revisit the first and prove its state is intact. No autonomous background evolution yet; clearly mark paused worlds.

**PERSIST-2 — exact shared chronology.** Advance both worlds for a small approved horizon, with no player intervention on one. Visit in opposite orders, compare to exact lockstep reference and test save/reload mid-work. Show the elapsed simulation time and recorded changes on return. Implement this in a bounded test harness before changing the player UI.

**PERSIST-3 — return loop.** Add the world catalogue, journal summary, archive/export and simple create-world versus new-universe distinction. Playtest a novice who abandons a first world and returns later. Keep the existing independent save workflow.

**PERSIST-4 — scale and recovery.** Measure representative world storage and CPU costs, compare exact versus explicitly approved coarse model, introduce hard budgets, test storage failures and long-horizon transitions. No claim of unlimited worlds.

**PERSIST-5 — exploration integration.** Connect stable catalogue destinations to COSMOS-001 navigation and M6 exploration when ready. Show prior creations as actual visitable planets or systems; do not tie authoritative identity to display coordinates. Cross-world societies and missions depend on COSMOS-001's transaction architecture.

**PERSIST-6 — optional sharing feasibility.** Separate design gate for asynchronous publication first. Only investigate a shared online canonical cosmos after offline persistence, security, moderation and service cost have been independently evaluated and the Director explicitly approves.

The first proof of value is two worlds, not a galaxy: create A, seed life, create B, advance simulation time, return to A, see recorded change, close and reload, and verify continuity. The first proof of correctness is an exact paired control showing that A evolved the same way whether the observer watched A or B.

## 10. Verification scenarios

| ID | Scenario / required evidence |
| --- | --- |
| PU01 | New world does not overwrite prior world's identity or checkpoint |
| PU02 | Two checkpoints and an autosave of A do not become three planets |
| PU03 | Identical seed on two intentionally created bodies: distinct identities |
| PU04 | Exact A/B lockstep versus deferred replay at equal epochs: identical authoritative outcomes under matched interventions |
| PU05 | Reverse visit order, varied camera and graphics tier: no hidden world changes |
| PU06 | Save/restore with pending catch-up; no double steps or duplicate energy payments |
| PU07 | Close and reopen with default offline progression disabled: no unrequested elapsed simulation time |
| PU08 | Optional offline mode only if approved: cap, decline, clock rollback and interrupted catch-up |
| PU09 | Abandoned world experiences actual recorded extinction; revisit does not resurrect it |
| PU10 | A world in backlog: pending status visible; no fabricated completed events |
| PU11 | Archive, restore and delete: stable IDs, references and explicit lifecycle states |
| PU12 | Checkpoint fork: alternate history isolated, original preserved |
| PU13 | Import repeated file, different law manifest, earlier epoch and same seed: explicit compatibility and identity behavior |
| PU14 | Quota exceeded and crash during manifest update: previous committed save recoverable |
| PU15 | Corrupt or oversized package: rejected before live replacement |
| PU16 | Cross-world pending mission: resources and arrival exactly once, if mission integration exists |
| PU17 | Coarse-to-detailed transition: committed history intact; no false precision or silent model switch |
| PU18 | Repeated world switching: bounded resident model and renderer resources; no leaked decoded worlds |
| PU19 | Novice first-session and return playtest: distinguish world creation, checkpoint and new universe without developer help |
| PU20 | If sharing approved: imported derivative does not mutate publisher's world; source permissions and provenance visible |

These are proposed acceptance scenarios, not completed tests. Select quantitative performance and storage thresholds from actual measurements and approve them before acceptance testing. Independent playtest should measure whether the return loop feels meaningful rather than simply adding destinations.

## 11. Director decisions and governance

Recommended defaults for discussion: one persistent local universe per player-created profile, unlimited new-universe option subject to storage, previous worlds retained unless intentionally archived/deleted, no offline time by default, exploration independent of ownership, clearly labeled historical approximation, no mandatory online service. Open choices include universe creation versus new system UX, time policy for archived worlds, world quotas, legacy import semantics, energy scope, whether physical player travel takes time, and whether sharing is ever a launch feature.

This is an addendum to the Master Game Design Bible, not a new assignment for the currently active Freebuff or Codex branches. Resolve M1 performance and M6 exploration foundations and review the underlying COSMOS-001 and PLAYER-001 contracts before implementation. The auditor recommends PERSIST-0/1/2 as the first eventual experiment, not production integration. No code, save format, thresholds, reference hashes, branches or remote records have been changed by this proposal.

Intended repository path: `AI-COLLABORATION/reference/COSMOS-002.md`. Preserve original file bytes and record checksum with the next consolidated documentation publication assignment, after the current Freebuff audit. Do not implement without a separate Director-authorized directive.
