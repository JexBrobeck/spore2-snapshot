# C-A2 — Independent evidence review (additive)

Evidence pin `a7e7e2ee58af6b5242ea719acc91a6e1b307e69e`, target `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. Host released to Freebuff per `e4c6d218ecebc2ffe78a70006acf899c9491fe90`. Mode: independent source and archived execution-log review, no fresh execution.

## Model scope

Inspected complete parsed `model-inventory.json`: 40 listed, 13 finished, 27 not run; 10 suites pass, 3 fail one reference assertion each. Sum: 230 passing, 3 failing. The reference planets' 62/62 is **included** in 230, not additional. Original Acorn-missing loadorder failure retained; retry 5/5. Diagnostic separate, exit 1: full 58b00dc47b11db82, stripped archive 9f6852e4b03a6e85, historical ecec09ef88056d09. Three expected 1738def7c7ddf5d5. Scoped evidence accepted, full-tier gate not complete. The old expectation remains frozen. Ref planets all 20 scenarios under full tier, three seeds except R19/R20 one each, recorded 62/62; not a general physical correctness certification.

## Real-time continuation

Inspected `frontdoor.cjs` and both `continuation-*.log`. Harness asserts clean exact pin at start, uses `?nostart`, loads original committed S2W fixture text through UI preview and pointer-confirmation, changes actual speed via pointer to x64, geo Off, surface view, waits for year >= start+2 and step >= start+96, pauses via pointer. No __runSteps or clock injection in this route. The helper records `Saves.hash({rs:__planet.rs})` (primary stream only), not full RNG state or complete world fingerprint. All six before/after seed and planet identity assertions and step minimum supported by logs, plus empty page exception arrays.

| Fixture | Desktop year, steps | Phone-emulated year, steps |
|---|---|---|
| Living | 302→305, +132 | 302→305, +132 |
| Settled | 45→48, +129 | 45→48, +134 |
| Mature | 148→151, +147 | 148→152, +212 |

Desktop 1400×850 DPR1 mouse and phone-emulated 400×850 DPR2 touch, native Intel UHD630 ANGLE D3D11 Windows Chrome. No physical phone. Deliberately blocked font requests show console errors. Phone cleanup timeout exits 1 after three phone outcomes were logged; desktop three completed separately. Desktop teardown stall reported by Codex; desktop status file exit 0. Cleanup issues remain infra findings, not proof of simulation failure. Overshoot is intentional allowed continuation observation, not exact two-year replay or throughput evidence. Primary `rs` changes during playback, as expected; no equivalence claim for all RNG streams. The earlier __runSteps-only continuation caveat is closed **for these six exact-pin paste-import observations**. Not complete save fingerprint parity, native file selection, slot/deletion reliability, migration or normal start qualification. QA-002-SAVE remains open. Accept evidence scope, not full save gate.

## C-A3 verification-kit review

The kit provides all 19 original item rows, real pointer/touch and fresh contexts, independent model comparisons, explicit not-run states. It predates consolidated R1–R13. Retain original kit and dry-run records; add a successor checklist aligned to Director corrections at `6a5ca52` (also present at e4c6d21). Before formal C-A3: require exact R1 retained-death display; all four dangerous actions cancel/default and confirmed cases; 44px view targets; actual largest connected landmass and visible-area geometry, seam and world replacement; current-known prerequisites in both panels; exact ledger IDs including duplicate text/old events, last 20, live/world invalidation; recorded endpoint durations and unknown-span disclosure; actual banner/feed grammar with unchanged raw causes; equal stricter 50M predecode boundary plus decoded/decompression/structure limits; approved welcome and Switch/Stay; touch hold without activation; actual editor component controls across three components; fallback and rotation/resize. Include matched paused authoritative fingerprint and all RNG streams, patch separately as appropriate; use original assertion inventory and compare failures exactly, not counts alone. Explicitly record any unsupported input automation vs actual user input (file chooser injection is not a native file-picker test). No new mandatory design choices beyond consolidated requirements; edge cases are recommended discriminators. Review successor kit before C-A3. 27 model suites and several dry-run scenarios still pending; no full C-A2 or C-A3 approval.

Sources: `AI-COLLABORATION/director/inbox/C-A2-Codex.md`; `AI-COLLABORATION/renders/collab-001-frontdoor-base/{BASE-BEHAVIOR.md,BEFORE-STATE.md,VERIFICATION-KIT.md,frontdoor.cjs,model-inventory.json,continuation-1400.log,continuation-400.log,browser-status.txt,environment.txt,model/results.txt,model/cal-fate_hash_cause.log,model/ref_planets.log}` at evidence pin. Not all 13 raw transcripts reread in full, no independent runtime replay or archive binary rehash.
