DIR-D175 — LAYOUT-SHELL-001 harness r2 audit
Reviewed: bf94cf0
Branch: candidate/layout-shell-001-r2
RETURN — targeted harness corrections required
I cannot yet authorize the production build under the frozen tests-first gate.

Freebuff has made substantial progress, particularly with the gesture driver, visibility measurement and destructive-cancellation mutation. However, several of the original LS-H findings remain open in the actual executable assertions, despite being described as resolved in the preflight.

Most importantly, the gesture fixture now measures several behaviors correctly, but the game harness does not use those same behavioral oracles. The difference is consequential because pinch-to-zoom is the Owner's explicit hard requirement.
1. What is independently confirmed
Tests-only containment

I compared the complete Git trees of 051d63b and bf94cf0. Every changed file is inside the layout-shell preflight directory. No production changes.



Visibility metric substantially corrected

The denominator is now the visual viewport, with world intersection and painted obstruction calculated separately. Browser-specific baselines are retained.



Shared gesture transport implemented

Explicit CDP sequences, event timestamps, stable touch identifiers and an in-page arrival recorder replace the previous pinch synthesis approach.



cancelacts genuinely commits

The archived mutant log shows New planet committing on Cancel, including changed world hash and RNG. The cancellation assertion rejects it.



Improved authority measurement

The helper now obtains the full snapshot hash, exact energy and planetary RNG stream.


These improvements should be retained. I am not requesting a third rewrite of the harness architecture.
2. LS-H01–H10 closure register
Finding	r2 disposition	Remaining issue
LS-H01	Partial	Visibility threshold mutation and measurement qualification
LS-H02	Open	Not every ordered tray transition; armed exposure can be skipped
LS-H03	Open	Several functional oracles remain incomplete
LS-H04	Open — critical	Fixture and game behavioral assertions differ
LS-H05	Partial	Returning-guidance clearing paths remain insufficiently independent
LS-H06	Partial	cancelacts repaired; keyboard coverage remains incomplete
LS-H07	Open — critical	Legacy-action parity is not actually compared
LS-H08	Open	Several plants remain ineffective or incorrectly targeted
LS-H09	Partial	Published logs contain different harness revisions
LS-H10	Open	Desktop equality can preserve failures; mapping validation remains incomplete

3. Critical finding: the gesture driver is shared, but its assertions are not
I inspected both gesture-fixture-check.js and the actual game checks in check-layout-shell.js:669–743.

The fixture is materially stronger than the game harness.
Behavior	Qualification fixture	Game harness
Drag	Measures actual intermediate camera movement	Checks that no probe or tray opens
Double-tap	Checks first-cell descent	Falls back to changed year or snapshot hash
Multi-touch guard	Examines recorded guard transitions	Compares tray visibility before and after
Cancel	Zero activations, followed by exactly one valid activation	Checks absence of probe/tray after cancellation
Exactly-once tap	Actual activation counter	Counts visible probes and trays
Long press	Shared touch transport	Synthetic pointer events without natural release click

The 8/8 earned fixture mutations are valuable evidence, but they do not establish discrimination of the game assertions.
A concrete example: double-tap
At line 703, the game harness effectively accepts:
descent
  ? firstCellMatches
  : (afterDT.year !== beforeDT.year ||
     afterDT.hash !== beforeDT.hash)


A changed world hash does not demonstrate camera descent, much less descent to the first intended cell.

Similarly, S-05.tap still counts visible elements at lines 723–724, despite the accompanying comment saying it measures actual activation count.
Exactly-once false-pass example
1 activation
Place tray
One visible trayPASS



2 activations
Place tray
One visible trayFalse PASS



The second activation may reuse the same tray. Counting trays cannot distinguish the defect.
Required correction: extract or reuse the fixture's behavioral assertion functions, with a production adapter that observes actual camera state, selected cells, view transitions, guard lifetime and activation counts.

The production adapter need not be implemented before the shell exists, but missing observations must produce FAIL or INCONCLUSIVE. They must never fall back to unrelated state changes.

Also retain the actual production test matrix: pinch inward/outward, both renderer paths, scale boundaries and the Atlas, Journal and Place tray states. The current game probe executes one outward pinch.

Disposition: gesture transport accepted; integrated behavioral oracle not accepted.
4. Functional coverage remains incomplete
LS-H02 — Tray transitions
Lines 451–452 execute a forward walk and its reverse.

Six distinct trays have 30 ordered transitions between different trays. Walking the six in each direction exercises only adjacent transitions, not all 30 combinations.

The test also counts simultaneous visible trays at the end of the walk, rather than at every transition.

Additionally, line 503 explicitly accepts armedState.offered === false. This permits the armed-state assertion to pass without arming a tool.

Required: exhaustive ordered transitions, actual tray visibility at each step, and mandatory armed-state exposure on an eligible fixture.
LS-H03 — Observable outcomes
The revised assertions are stronger, but still fall short of Amendment A-4.
Requirement	Residual defect
Geological pace	deepChanges is calculated but not required by okTime
Journal subject fidelity	Resolves distinct source subjects, but does not require the opened sheet to match each one
Atlas navigation	A view change and different legend text are accepted without proving the requested identities
Minimap	Different camera destinations pass; mirrored destinations could also pass
World	One tab changing text and Save/Load presence are sufficient
Place	Different text is accepted instead of exact selected identity
Experiment here	Finds a control without exercising context-only opening
mapui initialization	Still uses a count of World panels
Capability restrictions	Three fixture definitions exist, but the mandatory gating oracle is missing

The runner supports selecting mature, barren or unclaimed fixtures. The archived standard batch, however, runs the default mature fixture.

Freebuff should preserve the new real-outcome work and finish these specific oracles, rather than adding further generic control counts.
5. Authority containment is not yet qualified
LS-H07 — The most important non-gesture blocker
The new snapshot/RNG helper is correct in principle. The comparison using it is not yet sufficient.

At lines 1057–1062, the harness attempts to open a tray, but never requires the returned reachable value to be true.

A missing tray can therefore contribute a successful unchanged-state comparison simply because nothing happened.

More seriously, the supposed matched legacy-action comparison at lines 1076–1106 does this:
__runSteps(24);


It then requires that the authority state changed.

It does not compare the resulting state against main.

I independently inspected baseline-main.json: none of its seven viewport records contains a legacy-action baseline. The current assertion does not use baseLegacy in its pass condition.

This contradicts the preflight's claim of matched legacy-action comparison.

Required corrections:
- Establish every tray was reached and browsed.
- Check authority after opening, browsing and closing each tray.
- Explicitly prove paused state, not merely two equal year samples.
- Restore identical fixtures before each matched deliberate legacy action.
- Compare exact resulting authority states with the recorded main controls.
Advancing 24 simulation steps is not a substitute for testing an existing intervention's unchanged cost, target and effect.

The allowlist also needs two separate modes: tests-only containment against 051d63b, and production candidate containment against the current integration base bad45ff.
6. Remaining mutation and accessibility defects
LS-H01 and LS-H08 — Plants must introduce the claimed failure
The new deltashort plant adds a fixed painted band. Its installed value establishes only that the original measured area was positive.

It does not establish a case that passes the absolute floor while failing the relative improvement.

Indeed, all the recorded phone baselines are below 68%, so reaching 70% automatically exceeds their two-percentage-point margin. Independent discrimination of those thresholds requires a small controlled measurement fixture with a suitable baseline.

Several other plants need correction before they can be trusted in the implementation sweep:
- twotrays still asks the normal controls to open two trays rather than forcing the exclusivity defect.
- secondcell changes an incoming pointer coordinate rather than mutating which cell the descent actually uses.
- dupact dispatches a second pointer-up with an unrelated pointer ID, which a correct recognizer may simply ignore.
- minimapwrong installs a click listener, although the existing minimap action can execute on pointerdown.
- rngtray consumes its draw on the first observed open tray, potentially long before S-10 captures its starting snapshot.
A plant being installed is not equivalent to its intended defect being exposed.
LS-H05 — Returning guidance
S-08 now checks the Journal rather than just the old advice element. That is an improvement.

However, three page reloads are not three advice-refresh cycles. The original requirement concerns guidance surviving subsequent updates.

The test also loads the save before attempting the new-world path. It does not establish recovery guidance independently before testing the second clearing path.

At line 896, the new-world action's offered result is not required. A missing new-world control can therefore pass if Load already cleared the guidance.

Use two independently established recovery scenarios, require actual action success, and measure the genuine advice-refresh sequence.
LS-H06 — Destructive confirmation coverage
The cancelacts repair is accepted. The archived mutation demonstrates a genuine committed action, rather than a manipulated result.

The remaining accessibility issue is that real keyboard interaction is performed on only the first available destructive path. Other paths still receive synthetic Enter/Space events followed by .click().

Line 988 also overwrites the earlier per-path trap assertion with a single-modal result.

Enumerate the required paths against a fixed independent inventory, perform real keyboard activation and traversal for each, and aggregate without overwriting failures.

7. Evidence provenance and the desktop gate
LS-H09 — Provenance reveals another mixed-revision issue
The added provenance headers are useful because they allow independent comparison.

I compared the recorded identifiers against the actual Git blobs at bf94cf0.
File	Delivered blob prefix	Recorded run
check-layout-shell.js	bd9d663982e0	430 clean matches
run-layout-shell.js	5ba88880670b	430 clean matches
check-layout-shell.js	bd9d663982e0	nopan log uses e32d0a9c546f
gesture-fixture-check.js	e59c7b3c4ce6	Fixture clean log uses 56f5eb458850
ls-gestures.js	92305c4430b3	Fixture clean log uses 2471199f2292
gesture-fixture.html	2b88176c85a1	Fixture clean log uses 3807bfc6f443

Consequently, I accept that the archived runs occurred, but cannot credit the entire mutation campaign as qualification of the exact delivered harness.

The batch script also executes only six phone plants and one desktop plant. It does not itself execute the entire registered mutation inventory.

Re-run the relevant controls against the final corrected blobs and preserve the existing logs.
LS-H10 — Nineteen desktop rows are present, but green equality is not enough
The baseline records:
- welcomeStep4: false
- viewCells: false
The corresponding S-11 implementation compares the candidate value against the baseline value.

Thus, false compared with false can receive PASS.

The copy checks similarly search for the absence of undesirable text without necessarily requiring that the corresponding event or technology state was exposed.

Retain the 19-row inventory, but distinguish mandatory positive functionality from unchanged baseline geometry. A known baseline failure must be disclosed as such, not converted into a successful acceptance assertion.

S-10.mapping must also check against an independently fixed requirement inventory, rather than only verifying that the supplied mapping refers to an existing S-ID.
8. Build-start ruling
I want to avoid another broad harness-rewrite cycle. The remaining work should be a focused executable-oracle correction.
Must close before production work begins
Use the qualified gesture fixture's behavioral oracles in the game harness; remove unrelated fallbacks.

Implement genuine matched legacy-action parity and non-vacuous tray containment.

Complete the missing frozen functional, recovery and keyboard requirements identified above.

Repair ineffective mutations and desktop false-pass paths.

Publish exact-blob qualification for the corrected gesture fixture and presently exposable controls.


May wait for implementation
Positive integrated outcomes for shell-dependent controls.

Full mutation detection credit on the completed shell.

S-10 carried-suite execution on the final production candidate.

Native iPhone and deployed-origin qualification.


WebKit's disclosed INCONCLUSIVE gesture transport is not a pre-build blocker. Neither are genuinely withheld shell-dependent controls.
Final disposition
Item	Ruling
Frozen layout design	Unchanged
r2 tests-only containment	Confirmed
Gesture transport architecture	Accepted
cancelacts repair	Accepted
Complete harness qualification	Held
Production implementation	Held

Freebuff has solved several real engineering problems in this round. But approving the harness while its game double-tap oracle accepts a changed simulation hash would undermine the very reason we introduced the tests-first gate.

No additional specification amendment or layout redesign is requested. Once these residual executable-oracle defects close, the production build can proceed from bad45ff.

The next audit queue remains SETTLE ce61a55, followed by EXEC-PARITY 1a973c5.

Audit limitations: independent Git tree, blob, source, baseline and archived-log inspection performed. Browser tests and fixture mutations were not independently executed. No repository files were modified.