# AUDIO-001 — The Sound of a Living Universe

**Revision:** 1 — December 1, 2026 (project local date). **Status:** long-term design proposal; documentation only; no implementation authorization. **Author:** independent auditor. **Intended path:** `AI-COLLABORATION/reference/AUDIO-001.md`. **Repository:** `JexBrobeck/spore2-snapshot`.

**Source anchor:** canonical main `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Inspected repository tree and `speech.js`, `closeup.js`, `clock.js`, `vis3d-surface-core.js`. Consulted the original ART-001, PLAYER-001 and MASTER-001 documents; this proposal also respects MORPH-001, LIFE-001, MYSTERY-001 and the collaboration handbook. Archive commit to be reported on publication. No game source, assets, thresholds, test results or simulation state changed.

## 1. Creative purpose

The Living Atlas should have an acoustic identity as distinctive as its visual identity. The player hears a place before understanding everything about it: exposed ridges feel different from sheltered vegetation, a shore from a dry interior, a busy settlement from its ruins. Audio supports orientation, curiosity, emotional continuity and the legibility of consequences. It should leave room for quiet observation. Constant music, indiscriminate wildlife loops, interface chatter and dramatic stingers would undermine this objective.

The foundational direction is restrained stylized naturalism: plausible acoustic textures, clearly separated musical score, readable but infrequent feedback, and deliberate silence. Alien organisms need not sound like familiar Earth birds or mammals. A sound can be strange without being a new simulated biological ability. A lifeless planet is not an incomplete soundscape. A vacuum has no ordinary external airborne sound; an abstract score, spacecraft interior ambience or an explicitly labeled instrument sonification can still accompany astronomical views.

The minimum useful release does not require a soundtrack, full acoustic propagation, voiced dialogue, generative music services or thousands of unique samples. An optional, coherent, bounded environmental soundscape would already improve exploration. Audio must never block a playable offline game.

## 2. Source contracts and boundaries

| Existing source | What it supports | What it does not establish |
| --- | --- | --- |
| `speech.js` | Communication AI weighs facts and neural tendencies, forms speech acts and generates conceptual language expressions | Recorded acoustic waveforms, vocal anatomy or a phonetic pronunciation system |
| `closeup.js` | Local agents, their brains, movement, sickness, behavior and communication | Globally persistent acoustic emitters or every individual across a planet |
| `clock.js` | Fixed model steps, speed settings, pause and hidden-tab behavior | A new audio clock that is permitted to advance simulation |
| `vis3d-surface-core.js` | Read-only descriptors, terrain and recorded agent pose mapping | Physically calibrated local distances in the compressed canonical scene |
| `sim.js` / planet records | Environmental and ecological quantities used by existing presentation | Instantaneous gusts, individual raindrops, specific animal calls or acoustic material coefficients merely because the relevant averages exist |

The repository tree inspected at the source anchor did not show an audio/sound/music-named module or standard WAV/OGG/MP3 assets. This is a scoped inspection, not proof that no inline audio experiment exists anywhere. AUDIO-0 must establish the actual entry points and APIs before a patch is authorized.

Protected decisions remain unchanged: D-001 isolated cosmetic randomness; D-002 observation does not change the world; D-003 recorded causes are not manufactured afterward; D-004 exact save continuation; D-005 physical sea datum; D-006 checks measure the stated claim. Sound settings, device audio availability, camera, audibility, asset loading and quality must not change authoritative simulation. An audio system must not call `P.rand()`, invoke an agent's speech generator just to fabricate a new call, drive model steps, change ecology or award discoveries. If a future simulation includes meaningful acoustic communication or sound perception, that is a separate model proposal: the model owns the signal and perception, and a muted player world has the same future as an audible one.

## 3. Acoustic provenance and semantic discipline

Every sound-producing request belongs to an explicit category. The player need not see a label on every ambient sound, but an inspector, debug record and journal must not misrepresent the source.

| Category | Meaning | Example | Restrictions |
| --- | --- | --- | --- |
| Recorded event cue | A committed model or UI event with a stable identity | A local agent's recorded communication | No replay as a new event, no extra causal effect |
| State-derived ambience | Texture motivated by recorded environmental state | Wind-like sound from wind conditions | Does not prove an exact gust occurred |
| Reconstructed soundscape | Presentation of aggregate habitat or activity, not an identified individual | Soft indistinct settlement ambience | No invented named speaker, birth, attack or death |
| Interface feedback | Confirmation or navigation from actual UI state | Successful save cue | Never signal success before confirmation |
| Musical score | Non-diegetic artistic accompaniment | Sparse orbital music | No hidden facts or predictive warnings |
| Instrument sonification | Explicit mapping from recorded data to audible parameters | Pitch mapping of a climate measurement | Clearly identified as an instrument, not literal sound |

Ambient wildlife must not automatically accompany every biome. Recorded absence of suitable life suppresses biological ambience. If evidence is missing, prefer quiet, an explicitly illustrative scene, or a neutral environmental layer. A representative tree does not have a recorded individual voice. Aggregate habitat sound must not falsely suggest a specific animal is present at a location. A synthesized call timbre is a presentation interpretation even when the event itself is recorded. Important events need accessible text or visual alternatives independent of the audio path.

The Mystery boundary is strict: a hidden law cannot leak through music, a special sound, an enabled preference, a browser request or a hidden diagnostic visible to the ordinary player. Ordinary worlds can contain unexplained but ordinary acoustic observations; use the same public evidence status to determine presentation across law profiles. A verified anomaly can have a distinctive acoustic interpretation once an authorized instrument can observe it. Silence is not proof of absence.

## 4. Soundscape by observational scale

| View | Acoustic direction | Grounding |
| --- | --- | --- |
| Galaxy / system | Sparse score, quiet navigation feedback | No literal sound traveling through vacuum |
| Globe / map | Restrained interface and optional broad environmental sonification | Explicit aggregate or instrument mapping; no positioned local wildlife |
| Atmospheric descent | Gradual change in ambience and acoustic focus | Current approved destination and view state, no speculative weather event |
| Surface overview | Broad habitat and weather beds | Visible/recorded region with provenance; no physical distance claims in compressed units |
| Metre-scale exploration | Near-field movement, sparse local emitters, wind, water, vegetation texture | Accepted geography, stable positions and eligible descriptors/events |
| Organism / cells | Quiet inspection, optional instrument cues | Avoid invented heartbeat, thoughts or microscopic literal sounds |
| Settlement | Activity and material cues, local recorded communication where available | Actual settlement state; crowd ambience is reconstructed, not individual conversation |
| Journal / history | Sparse confirmation, optional musical continuity | Historical inspection never replays old events as live discoveries |

Transitions should preserve the acoustic environment when the destination is the same place. Crossing from one representation band to another must not abruptly double the loudness or replay events. Scale switches fade compatible beds; stop emitters that are no longer valid. If a view is paused, ambience may remain as a presentation-only texture if the player chooses it. Actual calls, footsteps and newly occurring model events must obey their own recorded activity and clock domains. A silent or reduced-sensory option stops nonessential sound altogether.

## 5. Planetary and ecological ambience

Use environmental layers rather than hard-coded biome tracks. A habitat profile translates the recorded state into bounded acoustic controls, with explicit definitions of units, provenance, missing-data behavior, smoothing and quality. Do not use a model annual mean as if it were a measured instantaneous event. Distinguish a steady weather-like bed from a real recorded storm event.

Proposed initial layers:

| Layer | Candidate inputs | Artistic treatment / exclusions |
| --- | --- | --- |
| Wind | Available wind direction/strength data, terrain exposure | Low smooth texture and sparse variation; no wind if the model/view does not support an atmosphere |
| Vegetation | Recorded cover, descriptor families, supported habitat | Rustle compatible with structure and density; no default leafy chorus on rock or ice |
| Water | Physical sea datum, verified shoreline, local water presence | Distance-aware shore texture; no waves inland merely because biome says coastal |
| Rain | Approved precipitation representation | Soft rain-like bed when appropriate; label generated short-term detail; no invented lightning |
| Ice / exposed ground | Surface class and contact data | Sparse contact texture only when movement and surface are supported |
| Wildlife | Existing eligible life and recorded local activity | Restrained abstract habitat bed or actual call cues; no specific species/individual assertion without evidence |
| Settlements | Recorded population/activity and authorized reconstructed layout | Low-density crowd/industry texture constrained by available technology and activity; no modern factory on a preindustrial world |

Planar/local acoustic approximations are permissible when disclosed. They cannot be used to claim exact sound propagation on a sphere. Underwater and other atmospheric acoustics should begin with stylized profiles only if the corresponding view and data exist. Atmospheric composition, pressure, fluid density, gravity and temperature could eventually inform physical acoustic coefficients; until an approved model exists, these are not physically accurate calculations. Ocean noise, wind and rain may be sparse or absent depending on state. No minimum quota of biological sound per minute.

## 6. Biological acoustic identity

The current biological model does not specify vocal tracts for every animal. MORPH-001's descriptor strategy can later support an acoustic companion descriptor. It must distinguish recorded traits from presentation assumptions. A fin, beak, brain size or social trait does not by itself prove a particular call or vocal ability. Do not give all intelligent organisms spoken human language, all flying organisms birdsong, or all carnivores roars.

A proposed `AcousticProfile` is immutable plain data, keyed by universe/world/lineage identity and relevant descriptor version. Candidate fields include supported signal family, pitch envelope, resonant texture, rhythm envelope, variant seed, provenance and source trait references. Unknown mechanism means a neutral abstract cue or no call, not an invented organ. Relative size can motivate a carefully bounded artistic pitch range but is not a physical frequency prediction; absolute sizes and acoustic units must not be claimed without supporting data.

Use shared families of original short textures or bounded synthesis recipes. Related lineages can have recognizable timbral resemblance with deterministic variation within permitted envelopes. Distinct unrelated organisms can sound similar; acoustic distinction is not proof of ancestry. Mutations may change a descriptor only when the authorized mapping says which recorded traits are relevant. Individual variation uses an independent presentation seed and stable individual identity only where one exists. Do not persist a new causal individual merely because a sound was heard.

Communication events should be read from a committed event stream or an explicitly authorized read-only adapter to existing recorded actions. An event carries identity, simulation time, source identity, location when available, public semantic content and provenance. Deduplicate using source world/timeline/domain and event identity. The audio layer never calls `Speech` to obtain an extra random utterance. Inspect the actual speech retention and event lifecycle first; do not assume an API already exists. If the available record cannot support exactly-once cueing, skip or add a separately authorized observational adapter rather than infer repeated events from a frame-by-frame boolean.

For speaking peoples, abstract procedural phonetic texture is an artistic option, not an authentic pronunciation claim. The underlying language record, translation uncertainty and actual content must remain intact. Subtitles display the actual available meaning and its uncertainty. No mandatory online TTS, LLM calls, voice cloning, copyrighted voice recordings or biometric identification. A later phonology model is distinct from sound synthesis. Silence is appropriate when an organism lacks a supported auditory signal. No automatic universal language from sound alone.

## 7. Movement, intervention and musical score

Movement cues follow actual presentation contact or recorded activity: footfalls from displacement/contact phase, splashes from actual water contact, flight texture from an authorized flight pose. Do not play running sounds for a stationary or severely incapacitated agent, or continuously play a collision sound where no contact has occurred. Decorative swaying may drive a quiet presentation texture, not an authoritative environmental event. Player footsteps are navigation feedback; reconstructed footsteps of other organisms do not create new historical records.

UI sound is sparse. Inspect, select and cancel should be distinguishable without creating an exhausting series of clicks. A save-success cue waits for confirmed success; an error has text and an optional restrained cue. Irreversible interventions require explicit confirmation and preview regardless of audio. Do not turn each extinct lineage or famine into a dramatic stinger. Major events may offer an optional attention cue keyed to recorded importance and the player's follow preferences. Rate-limit and coalesce bursts, preserving the journal record even when sound is suppressed.

Music is optional, non-diegetic and secondary to ambience. Favor original sparse motifs, long rests, modest instrumentation and slow transitions. A player's chosen musical theme may persist across a universe as a preference, not a law. Music may respond to visible context (orbit, exploration, inspection), but must not anticipate unrevealed events or secretly reveal a universe profile. Avoid a single triumph theme for technological development and a failure theme for extinction; the player is not required to value progress or prevent every loss. Score and ambience remain independently controllable. Music generation and soundtrack production are later artistic work, not prerequisites for AUDIO-1. No unlicensed tracks or imitation intended to reproduce an existing copyrighted composition.

## 8. Proposed implementation architecture

Begin with a small browser-native audio layer behind an explicitly authorized user gesture. Web Audio is a candidate for local synthesis, mixing and spatialization; validate browser compatibility and lifecycle before adopting it. A silent fallback is required. No mandatory third-party endpoint, subscription or external sound service. Do not add an audio library merely because the browser environment is convenient; measure native API feasibility first.

Separation of concerns (names are proposed, not existing files):

1. Read-only snapshot adapter: obtain relevant current view, planet, environment, supported public events, camera/observer transform and clock-domain status. No full world copy per frame; only bounded required data.
2. Pure soundscape planner: derive desired layers and eligible emitter descriptors from the snapshot. Deterministic hashing in an audio-only namespace; no simulation RNG, writes or physics calls. Pure tests independent of a browser.
3. Voice allocator: rank audible candidates by eligibility, priority, approximate audibility and stable identity. Deterministic tie-breaks, hysteresis and a finite candidate/work budget. Never instantiate one emitter per global organism. Aggregated ambience is separate from localized event voices.
4. Audio graph owner: one context per authorized game session where appropriate, separate gain buses (master, environment, creatures, UI, music), bounded decoded data cache, active node tracking, explicit stop/disconnect. Optional limiter and conservative output gain. Prevent audible clipping and startling changes; measured digital peak is not a guarantee of safe listening volume at a device.
5. Event consumption: finite event IDs/cursors, consume each eligible event at most once per timeline/session policy, no playback of a backlog after long fast-forward or hidden-tab resume. Branch/load invalidates old queued events and world identities. Preserve player control over live alerts.
6. Preferences / accessibility: local settings separate from simulation saves unless an approved profile contract says otherwise. All critical information accessible through existing UI. Audio settings work even when the context cannot start.

The simulation is authoritative; the planner may drop sound requests to fit budget. Dropping a sound changes neither an event nor any causal outcome. Fades and gain interpolation use audio/presentation time only. A bounded queue and allocation pool avoid burst creation. Use event-driven or rate-limited environmental updates instead of scanning all animals and cells on every render frame. Separate scheduling cost from the audio-thread/DSP workload and media decoding. A renderer's context loss must not leave stale sound emitters behind; it need not unnecessarily destroy unrelated valid menu audio.

A prototype may investigate, for example, 4 environmental beds, 12 localized voices and 4 feedback voices, with a separately bounded candidate list. These numbers are intentionally illustrative experimental starting points, not adopted production caps, performance targets or permissions. Final budgets require measurement, accessibility review and authorization. Prioritize clear nearby cues over decorative density. Avoid raising global budgets to rescue one scenario.

## 9. Time, geography and lifecycle contracts

The canonical planet clock uses fixed model steps (1/48 year), with ×1/×4/×16/×64 and separate deep-time behavior. A close-up can have its own activity while the planetary clock waits. Audio may not treat these distinct time domains as identical or continuously replay years of model events in real time. Use real-time playback for presentation; filter events by actual clock domain and user settings. A paused model emits no fabricated new causal events. An already-recorded cue can finish or fade according to policy. At accelerated history, suppress/coalesce noncritical cues, and use optional milestone alerts without losing written records. Do not change model time to suit the score.

The current production local scene uses compressed stylized coordinates, and the experimental M6 metre-scale renderer is unaccepted. Initial spatial sound can use explicitly normalized scene-relative distance in production previews. Metre-calibrated attenuation, emitter coordinates and rebases depend on an accepted geographic contract. Attach emitter identity to the geographic or recorded entity, not camera-relative coordinates alone. Rebase updates the listener and emitter transforms together; it does not recreate sources, reset a call or change distance discontinuously. Antimeridian and polar navigation must share the adopted renderer/world transform. No independent geography approximation that contradicts the visible ground.

Lifecycle cases: enter surface, leave surface, change planet, switch universe, restore checkpoint, pause, resume, suspend tab, switch device output, lose context, final teardown. Each has explicit ownership and a defined stop/fade policy. Async decode work carries a generation token; late results cannot attach to a retired world, old preferences or an invalid context. Stop voices, remove event listeners, disconnect owned nodes, cancel or ignore stale work, and release references. Preserve shared decoded buffers only within the approved cache budget and lifetime; avoid re-decoding every visit. Do not count a disconnected node as proof of freed browser memory. Record real lifecycle events and bounded diagnostic histories. The application must run with audio unavailable or muted.

## 10. Accessibility, settings and player experience

The first launch should never unexpectedly produce loud sound. Offer a clear sound setting, default conservative volume, explicit enable gesture and no blocking permission flow for play. Respect mute and reduced-sensory choices immediately and across transitions. Controls: master mute, environment, creatures, UI and music volume; optional captions for meaningful sound; optional mono-friendly mix; optional reduced dynamic range and low-stimulation preset. A muted category stays muted across save/load, view transitions and context recovery. Do not force headphones or require hearing left/right direction to navigate or react. Every important event has readable text and persistent records where applicable; no achievement, progression, energy award or hazard solely conveyed by audio.

Captions distinguish recorded source, inferred ambience and UI feedback. Examples: "Nearby recorded call — unidentified source" only when a local recorded call exists; "Wind ambience" for a presentation bed; "Save failed" for actual failure. Do not invent source names or direction where the model cannot establish them. Captions need reasonable grouping and expiry; no constant transcript of every wind rustle. Use existing PLAYER-001 control/accessibility conventions and test mobile, desktop, keyboard and touch behavior. Headphone and speaker listening checks are qualitative and device-specific, not medical hearing-safety certification.

## 11. Asset strategy and licensing

Prefer small original synthesized textures and original recorded assets where they are genuinely useful. For each shipped asset record source, author, license, proof/reference, required attribution, version, original file hash, processed file hash, duration, format, decoded size estimate and intended use. Reject unclear rights, unlicensed samples, copyrighted soundtrack reuse and scraped voices. Review any redistribution/modification restrictions before inclusion. No unnecessary network requests during play; bundle only approved assets and preserve an offline path. A procedural recipe also gets a version and provenance record. Cache compressed and decoded quantities separately; a mono Float32 decoded buffer at 48 kHz for 10 seconds uses about 1.92 MB of sample payload (48,000 × 10 × 4), before overhead, not a measured process-memory total. A stereo equivalent uses about twice that. This illustrates why decoded audio residency matters even when the download is small. Do not confuse bytes of samples with browser heap, audio thread memory or GPU resources.

## 12. Evaluation and evidence

Audio correctness requires both model invariants and browser/real listening evidence. A silent automated test can verify event routing, gain states and node lifetimes but cannot establish beauty, legibility, perceived distance, audible artifacts or hardware latency. Record exact implementation SHA, browser/device, audio context state/sample rate, settings, fixture, geographic pose, simulated clock domain, elapsed playback window and command. If recording audio evidence is not possible, state that limitation. Preserve original captures, rejected iterations, raw node counts, decoder timings, event identities and console output under the permanent evidence policy. A screenshot of a mixer is not a listening test. Do not publish recordings containing private voice or unrelated device audio. Compare identical fixture, route and settings when investigating changes, and retain known bad recordings with safe listening-level guidance.

Proposed verification scenarios (thresholds and exact performance budgets require prior approval):

| ID | Fixture / action | Evidence required |
| --- | --- | --- |
| A01 | Identical save, matched steps, audio disabled vs enabled | Equal authoritative fingerprints, RNG and causal records |
| A02 | Same world with different camera paths and quality | Equal matched model results; presentation differences allowed |
| A03 | Lifeless versus living fixture | No unsupported biological emitters in lifeless case |
| A04 | Forest, open habitat, shore, dry rock | Layer eligibility follows recorded environment; no unsupported sources |
| A05 | Recorded communication event | One eligible cue, correct provenance; no extra speech generation |
| A06 | Paused/hidden/accelerated game | No fabricated or stale event flood; explicit ambient policy |
| A07 | Stationary, moving and incapacitated local agents | Contact/effort cues agree with recorded motion and state |
| A08 | Switch world / restore save during decoding | Stale work discarded; no old-world cues |
| A09 | Repeated enter/leave and rebase | Bounded active voices, actual lifecycle evidence, position continuity |
| A10 | Large event burst / dense habitat | Candidate and voice bounds honored; recorded journal complete |
| A11 | Mute, individual gain and reduced-sensory setting | Immediate effective settings; all critical information remains available |
| A12 | Unsupported/blocked audio context and 2D fallback | Game usable; no retry storm or startup failure |
| A13 | Ordinary and unknown-law worlds with equivalent public observations | No hidden-law leak via audio, music or requests |
| A14 | Repeated restart and final teardown | Resource release/disconnect and bounded histories; no duplicate listeners |
| A15 | Controlled listening on desktop and phone where available | Distinct environments, intelligible cues, no intrusive repetition or sharp transitions |
| A16 | Asset audit | Complete provenance and rights record; offline availability verified |

A02 compares at matched completed steps, not elapsed wall time. A09 requires actual accepted geographic integration before claiming spatial continuity. A15 must use explicit consent to play sound, with qualitative reports rather than invented measurements. A13 protects MYSTERY-001's discovery boundary. Independent Claude playtesting should initially compare audio off/on using normal player-facing controls and a held fixture, without debugging tools unless authorized. Report whether the sound helps understanding, encourages exploration or becomes distracting. A soundscape that is technically correct but unpleasant requires artistic revision.

## 13. Staged development proposal

| Milestone | Deliverable | Gate before expansion |
| --- | --- | --- |
| AUDIO-0 | Source audit, browser feasibility, event/clock mapping, rights policy | Director approves bounded prototype scope and measurement method |
| AUDIO-1 | Optional mixer, explicit enable/mute, silent fallback, minimal environmental bed | No simulation drift; reliable lifecycle and user controls |
| AUDIO-2 | Environment-derived layered ambience across contrasting fixtures | Grounded inputs, no unsupported wildlife/weather claims, listening comparison |
| AUDIO-3 | Local event cues and restrained biological timbres | Committed event provenance, deduplication, actual state-linked behavior |
| AUDIO-4 | Spatial exploration integration | Accepted metre-scale geography/identity contracts; rebase continuity and bounds |
| AUDIO-5 | Settlement texture, original score and optional instrument sonification | Correct technology/public evidence semantics; rights and accessibility |
| AUDIO-6 | Native/browser validation and independent playtest | Approved budgets, artifact preservation, user experience review, integration authorization |

AUDIO-0 is not a request to divert Freebuff or Codex from the active visual/performance tracks. Begin after Director authorization and a stable integration target. AUDIO-4 depends on accepted local exploration; early nonspatial work does not require full M6 completion if separately authorized. All phases remain subject to existing model, page and applicable performance gates. No thresholds, save schema or simulation changes are authorized here. A successful prototype is not production acceptance.

## 14. Director decisions and limitations

Open decisions: desired soundtrack prominence; initial release audio scope; degree of literal versus abstract organism vocalization; preferred default sound state; whether the first authored acoustic assets are synthesized, recorded or both; whether music is delayed until a dedicated art pass. I recommend conservative opt-in audio, independently adjustable channels, abstract original organism cues rather than copied Earth recordings, and a minimal environmental bed before music. These are design preferences, not fixed decisions or engine selections.

No browser audio experiment, listening test, synthesis code, recording, asset license review, benchmark or implementation was performed for this document. The existing sources support biological, environmental and event-driven foundations but do not establish an existing acoustic model. The proposed APIs, budgets, profiles and milestones remain proposals. Preserve original bytes and SHA-256 on publication, index this as a design companion to ART-001/MASTER-001, and do not treat documentation publication as permission to implement.
