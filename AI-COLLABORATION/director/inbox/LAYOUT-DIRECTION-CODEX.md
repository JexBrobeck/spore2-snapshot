LAYOUT DIRECTION | CODEX | 051d63b

Q1. Keep four permanent targets: Time, Journal, Atlas and World. The Owner's contact sheet shows Next colliding with the tool rail and the layer grid crowding the minimap. The 13 surfaces should go here:

1. Status → Time and World. Planet/year/season come from game readouts, energy and mode from powers.js, goals from Goals, actual holds from Clock and loop. Cheap to split; keep the hold reason visible.
2. Six-icon grid → remove. World opens the existing Life, People, Planet, Goals and Save content. frame.js already hosts the tab panels in one sheet. Cheap if IDs and focus survive.
3. Clock bar → Time stays visible. Speed, deep time and lag open from Time; move Story's event line to Journal. Cheap presentation change; keep the existing Clock/loop authority.
4. Breadcrumb → Atlas label. frame.js reads the current view and planet through __sys. Cheap.
5. Next → Journal on demand, with one short first-arrival prompt. Advice supplies the prompt and Story resolves its Why subject. Cheap to move; every Why retains its subject.
6. Green rail → remove. It mirrors #tools buttons in frame.js. Removing the mirror is cheap; replacing armed map taps in input.js is expensive.
7. 3D, zoom and view label → Atlas. Existing camera controls and capability checks can move cheaply. Keep accessible zoom buttons alongside gestures.
8. View switcher → Atlas on demand. Reuse input.js setView, including view-entry effects and pauses. Cheap.
9. Layers → Atlas on demand. Keep existing group/layer IDs and the view-specific renderer handlers. Cheap.
10. Key → active layer in Atlas. places.js shares #legend with town and battle detail. Moderate work to split those destinations and preserve actions.
11. Minimap → Atlas. It copies the current layer via __off; taps use camFly/flyTo. Easy to enlarge. Verify navigation from both Globe and Map.
12. Tile card → on demand via a map tap. Input/places supply the probe; the organism card has its own view and actions. Keep both in one detail tray. Moderate focus and restore work.
13. Banners/toasts → Journal for ordinary events. frame.js queues notices and Why links. Keep save feedback, errors and confirmations in their owning flow. Moderate work because the entries have different lifetimes.

Q2. At 430 × 932, use the full safe-area canvas. Top left has a read-only planet/year line and any hold reason, at most 40 px high. The edges have no rails. Put four 48 px targets in a 56 px dock above the home inset. A single tray replaces any previous tray and initially takes at most 32% of the usable height. Journal shows Next and recent changes, each with its own Why. Atlas has views, a 200 × 100 tappable minimap, layer and key. A tile tap opens details with Why and Experiment. Expand longer detail on demand. Destructive confirmation takes focus and restores it to the opener.

Q3. Use three Experiment verbs. Reshape changes physical conditions. Introduce adds or relocates life or a lasting object. Signal gives people something they may remember. Leave direct extinction out of the initial release surface. Select a place or lineage, choose a question, mark the footprint, and review the effect and cost. Stage both endpoints of a transfer. A single Apply records the action, starting measurements and subject in the ledger. Journal follows the measured consequence or says it is unknown. Use question names and footprint, route and speech glyphs. Replace both the rail and the tile catalogue with this subject-first sequence. Changes to names and layout are cheap; atomic targeting, permission/cost checks and causal follow-up span input, powers and the ledger.

Q4. Supersede the 13-surface placement plan. Retain L-09, harness status rules and the anti-overlap grid. Put one tappable mockup on the Owner's iPhone before product code. Ask him to inspect a change, open Why, use the minimap, preview and cancel an experiment, apply a second one, then find Save and Return. Preserve the 350 ms guard, exactly-once actions, stable DOM under a finger, observation purity, subject-specific Why and SAVE-SAFETY.
