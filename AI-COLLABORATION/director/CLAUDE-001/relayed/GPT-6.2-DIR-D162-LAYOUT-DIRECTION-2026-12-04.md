# **DIR-D162 — Independent layout direction review**

**Recommendation: supersede PHONE-LAYOUT-002's arrangement, not its safeguards.** The Owner's feedback identifies an information hierarchy problem, not merely a positioning problem. We should design around observing a living planet rather than operating a collection of panels.

## **Q1. What belongs on screen?**

Four permanent control groups: **World, Time, Story and Act.** Everything else earns its space through context.

| Current surface          | Proposed treatment                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------- |
| 1. Status card           | Merge into World. Only planet name and year remain visible.                        |
| 2. Six-icon grid         | Remove as permanent chrome. Distribute functions into World and Story.             |
| 3. Clock bar             | Always: compact play/pause and speed. Advanced time controls on demand.            |
| 4. Breadcrumbs           | Merge into World. Expand for navigation.                                           |
| 5. Next card             | Merge into Story. One optional observation line, not a persistent card.            |
| 6. Green tool rail       | Remove entirely. Replace with Act.                                                 |
| 7. Right-side navigation | Remove permanent buttons. Pinch to zoom, with accessible alternatives under World. |
| 8. View switcher         | On demand through World.                                                           |
| 9. Layers                | On demand through World.                                                           |
| 10. Key                  | Merge into the selected layer's settings.                                          |
| 11. Minimap              | On demand through World; enlarge into a useful navigation surface.                 |
| 12. Tile card            | On demand when selecting a location.                                               |
| 13. Banners and toasts   | Temporary, non-intercepting; history retained in Story.                            |

## **Q2. Proposed 430 × 932 layout**

Conceptual layout — not an implemented or tested build.

The top contains a single 56 px World control. The bottom contains a 64 px dock, above the real Safari safe area, with Time, Story and Act. Next becomes an optional observation above that dock, with Why? alongside it.

World opens navigation, layers, settings and a useful approximately 300 × 150 px minimap. Cards open as dismissible bottom sheets. Only one sheet occupies the foreground at a time; opening one suppresses competing overlays.

## **Q3. Original intervention model — Planetary Experiments**

Our distinctive mechanic should be **changing a condition and discovering what follows**, rather than selecting a god-power brush from a toolbox.

## **Five intervention families**

**Shape**

Change geography, coastlines and terrain.

**Regulate**

Alter environmental conditions and disturbances.

**Introduce**

Establish organisms, materials or artifacts.

**Relocate**

Move existing populations or material.

**Influence**

Communicate ideas or affect a lineage's choices.

Interaction sequence

Select

Configure

Apply

Observe

The player selects a place or lineage, chooses an experiment, configures its extent, previews the proposed change and explicitly applies it.

The ledger remembers the intervention and subsequently records observed consequences. For example, the player raises a coastal ridge and later investigates whether inland rainfall changed. Hypotheses must remain distinguishable from demonstrated causes.

Remove the existing rail, tool-tile arrangement, inherited iconography and one-to-one tool presentation. Changing names alone is insufficient. The selection workflow, visual language, grouping and historical feedback should collectively establish our own product identity. Legal clearance remains separate.

## **Q4. What is reusable?**

**PHONE-LAYOUT-002 should be partially superseded.** Retain L-09 accessibility, L-10 recovery advice, harness status rules, hit-testing, anti-overlap measurement, safe-area coverage, the adopted visibility margin where applicable, and every PHONE-FIT touch safeguard. Retire assertions that prescribe the previous arrangement.

The smallest next step is an interactive, non-authoritative phone prototype with working sheet navigation, Time, Story, World and Act, including one complete intervention flow. Use fixed representative world imagery and fictional data. No simulation integration or save writes.

Give the Owner the prototype on his iPhone before authorizing production implementation.

**Design limitations:** The proposed dimensions and five intervention families are my independent design choices, not established requirements. I reviewed the Director's 13-surface inventory, not the video itself. The concept needs native interaction testing and separate originality clearance. Existing simulation authority, observation purity, SAVE-SAFETY and accessibility contracts must remain intact.