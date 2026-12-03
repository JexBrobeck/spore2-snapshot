# Player-experience improvement register

**Scope:** research and prioritization. No implementation, no acceptance, no change to goals, simulation,
saves or UI. This register distinguishes observed current behaviour from proposed improvements and future
features.

---

## 1. Basis and classification

Sources: canonical `index.html`/`frame.css`/`frame.js`, `start.js`, `goals.js`, `view.js`, `insight.js`,
`lives.js`, `saves.js`, UI-001/UI-002/UI-003 evidence, PLAYER-001 proposal, M5/M6 captures and R5 runtime.

Classification:

- **Polish** — copy, hierarchy, spacing, feedback or visual clarity within existing behaviour.
- **Usability correction** — an interaction that is hard to discover, ambiguous or error-prone.
- **Architectural dependency** — needs a renderer, identity, save, clock or model contract that does not
  exist or is not accepted.
- **New gameplay feature** — adds a player activity or system, not just a presentation fix.

Horizon:

- **Now** — can be done within the current UI without new simulation semantics.
- **Next** — needs a bounded implementation or an accepted experimental dependency.
- **Future** — needs an architectural or design decision first.

No dates are promised. "Now" means low dependency, not authorized.

---

## 2. The ten most consequential limitations

| # | Limitation | Why it matters | Classification |
|---|---|---|---|
| 1 | Individual lineage ranges and ecological roles are invisible on the map | The simulation's unique richness — who lives where, who is spreading or dying — cannot be seen | Architectural dependency |
| 2 | Evolution has no visual form | Ancestry and selection are text; the "marked line" is a paragraph, not a thread through the world | Architectural dependency |
| 3 | History beyond ~40 years is prose | Deep time is the product premise, but the long past is a book and a one-metric sparkline | Architectural dependency |
| 4 | Scale navigation is undiscoverable and discontinuous | Close-up/Cells are hidden; globe-to-ground is a cut; players may never find the best views | Usability correction |
| 5 | Close-up is buried and pauses the planet | The only place behaviour is legible is hard to reach and stops the world | Usability correction |
| 6 | There is no return thread | Saving works, but the player cannot leave a question/bookmark and be shown what changed | New gameplay feature |
| 7 | The world is drawn at simulation resolution | The map reads as a coloured grid; the globe is a texture over 144×72 cells | Architectural dependency |
| 8 | Organism inspection is text-heavy and visually thin | A player cannot see the anatomy/traits they are reading about | Architectural dependency |
| 9 | Intervention consequences are hard to predict and review | Costs/targets/uncertainty are not consistently previewed; no action receipt | Architectural dependency |
| 10 | Interface hierarchy and duplication obscure the world | 17 equal layers, 62 equal stats, three control layers, competing banners | Usability correction |

---

## 3. Register

### 3.1 World creation

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-01 | The start card asks for name, mode and a random/custom system, but shows no preview of what kind of world this will be (climate, life potential, difficulty). | `start.js` start card; no world preview in the flow | Add a short, honest world summary/preview derived from the generated system; do not promise life. | Usability correction | Now/Next |
| PX-02 | New players get a three-step welcome card, then are left to discover pause, inspect, close-up, cells and layers. | UI-001 U-5; start card copy | Replace the one-shot welcome with optional, dismissible orientation that points at real controls and can be reopened. | Usability correction | Now |
| PX-03 | Custom system creation is orbit-by-orbit and detailed, but there is no "recommended/quick start" distinction beyond Normal/Unlimited. | `start.js` description; PLAYER-001 first-session proposal | Offer a recommended world and a "build your own" path without forcing customization. | Polish/Usability | Now |
| PX-04 | Mode semantics (Normal energy vs Unlimited) are explained in a sentence, but the long-term consequence is not previewed. | `start.js` mode copy; PLAYER-001 §8 | Add a compact consequence summary and a way to change mode later only if approved. | Usability correction | Next |

### 3.2 Solar-system exploration

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-05 | The system view shows bodies, orbits and cards, but the primary action (visit/descend) is not consistently obvious. | UI-001 view table; start/system flow | Put one clear "Visit" action on the selected body and explain the difference between inspect and travel. | Usability correction | Now |
| PX-06 | Display separation can be read as physical distance; the UI does not consistently state that the system layout is a presentation convention. | PLAYER-001 §7; ART-001 §5.2 | Add an explicit scale/diagram label in the system view when distances are stylised. | Polish | Now |
| PX-07 | Planet cards are text-heavy and do not preview the visual character of the world. | UI-001 planet card; M5 globe evidence | Show a small globe/thumbnail and 3 key conditions, with details expandable. | Polish | Next |

### 3.3 Planetary observation

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-08 | Seventeen layer toggles are equal weight; there is no "living world" default vs analytical lens hierarchy. | UI-001 U-1/U-7; canonical layer panel | Group into 4–6 lenses with a natural default; keep diagnostic layers separate. | Usability correction | Now |
| PX-09 | Plant/animal layers average all lineages; a player cannot see a species' range or a daughter line replacing its parent. | UI-001 U-1; `cover[]` data exists | Add a lineage lens with selection, range outline and change-over-time; label aggregate views. | Architectural dependency | Next |
| PX-10 | History past ~40 yearly records is prose; the History panel is one sparkline + scrubber. | UI-001 U-3; `P.hist`, `P.annals` | Add a multi-metric timeline and event markers, with labelled gaps. | Architectural dependency | Next |
| PX-11 | The surface/globe are drawn at the simulation grid's resolution; the world reads as a coloured grid at close zoom. | UI-001 U-4; M5 geography 768×384 from 144×72 | Improve render-side relief/material/detail without changing the record; disclose generated detail. | Architectural dependency | Next |

### 3.4 Species inspection

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-12 | The organism card is text/table-led; the inspected card has no anatomy view or visual trait summary. | UI-001 §2.3; R5 captures | Add a small portrait/silhouette and 3 key traits, with details expandable. | Architectural dependency | Next |
| PX-13 | A lineage's fate block exists, but it is textual and only some states have been visually evidenced; live held/lost/unknown transitions were not observed. | `insight.js fate`; UI-002/UI-003 READMEs | Keep the wording; add a compact fate timeline and verify all states in a browser. | Polish/Usability | Now |
| PX-14 | There is no side-by-side comparison of two organisms/lineages. | UI-001 U-2; no compare UI | Add a compare tray for two selected subjects, with shared fields and differences. | New gameplay feature | Future |
| PX-15 | Representative vegetation/animals and authoritative individuals can look the same. | M5/M6 disclosure; PLAYER-001 evidence statuses | Mark representative subjects in inspection and avoid implying individual identity. | Usability correction | Now |

### 3.5 Evolutionary progression

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-16 | Evolution is a text list; ancestry/parent chains exist but there is no tree or branch view. | UI-001 U-2; `parentName`/`Insight.lineage` | Add a lineage tree with the marked line and extinction/loss states. | Architectural dependency | Next |
| PX-17 | Selection and trait change are not visible on the world; the player cannot see a lineage adapting or losing ground. | UI-001 U-1/U-2 | Add range-change overlays and a trait-history strip tied to real records. | Architectural dependency | Future |
| PX-18 | Deep time is a speed control, not a visible phenomenon; the player cannot easily compare "before" and "after". | UI-001 U-3; PLAYER-001 §12 | Add a checkpoint/bookmark comparison and an honest timeline of recorded events. | New gameplay feature | Future |

### 3.6 Settlement observation

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-19 | The town view is a bespoke scene, but its history/why links are largely text and not connected to the map. | UI-001 town card; `town.js`; Chronicle panel | Add a settlement timeline and clickable event locations; link buildings to recorded history where available. | Architectural dependency | Next |
| PX-20 | Building/occupation change is not visually distinguishable from a generic town skin. | UI-001 U-9; ART-001 §9 | Use recorded building parts/occupation/decay; label reconstructed layouts. | Architectural dependency | Future |
| PX-21 | Wars, plagues, migrations and abandoned towns are not consistently expressed as dated event markers; some layers show a current state, not the event's history. | UI-001 U-9 | Add event markers/layers tied to recorded history, with clear dates and uncertainty. | Architectural dependency | Next |

### 3.7 Civilization history

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-22 | The Chronicle is a downloadable book with no chapter navigation or link back to the map/year. | UI-001 U-13 | Add a table of contents, year links and map jumps; keep Markdown export. | Usability correction | Now/Next |
| PX-23 | There is no civilization comparison or "what changed since I last looked" summary. | PLAYER-001 §10; no journal | Add a return recap based on recorded events, not invented narrative. | New gameplay feature | Future |
| PX-24 | The player cannot tell which historical claims are recorded, inferred or unknown. | PLAYER-001 §9; UI-002 fate states | Use explicit evidence labels and a legend for historical status. | Usability correction | Now |

### 3.8 Save and return

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-25 | Saves are versioned and checked, but there is no player bookmark/question attached to a world/time. | `saves.js`; PLAYER-001 §10 | Add a per-world bookmark with subject, location, time and an optional question. | New gameplay feature | Future |
| PX-26 | On reload, there is no "what changed since you left" view; the player must remember. | UI-001; no journal/recap | Show last viewpoint, selected thread and a truthful change summary (or "no time passed"). | New gameplay feature | Future |
| PX-27 | Save/export/import controls exist but their consequences and failure states are not consistently explained in the player view. | `index.html` save area; UI-001 | Standardize save/export copy, error and recovery states. | Usability correction | Now |

### 3.9 Local exploration

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-28 | Close-up and Cells are hidden in a panel; a player may never discover them. | UI-001 U-5/U-10 | Make scale levels visible in the trail/zoom UI and offer a one-click "stand here". | Usability correction | Now |
| PX-29 | The close-up pauses the planet; the UI says so, but the player cannot choose to keep time running while watching. | `frame.js` pause reasons; PLAYER-001 §12 | Offer an explicit "keep planet running" option only if the clock contract supports it. | Architectural dependency | Future |
| PX-30 | Ground/forest performance is weak in the available evidence; M6 is experimental and the old phone benchmark showed ~100 ms ground frames. | UI-001 build 57 bench; M6 capture 332 ms diagnostic | Measure native performance; treat exploration as a performance project before adding detail. | Architectural dependency | Next |
| PX-31 | The experimental landscape lacks collision/embodiment semantics; it is an observer camera. | M6 docs; PLAYER-001 open decision | Keep observer camera as the default; do not imply creature embodiment. | Architectural dependency | Future |

### 3.10 Player intervention

| ID | Observed limitation | Evidence | Improvement | Class | Horizon |
|---|---|---|---|---|---|
| PX-32 | Powers have costs and targets, but the preview of scope/uncertainty is inconsistent; destructive actions do not share a standard preview/receipt, even where some have a confirmation. | UI-001; `powers.js`; PLAYER-001 §11 | Add a shared action preview (target, scope, cost, reversibility, uncertainty) and a receipt. | Architectural dependency | Next |
| PX-33 | The Atlas armed-tool notice is a good start, but the world-changing state is not visible on the canvas for every tool. | Living Atlas r3; two-stage move tools | Add a persistent armed marker/cursor and a clear cancel affordance; state what cannot be undone. | Usability correction | Now |
| PX-34 | There is no experiment comparison workflow (one change, matched horizon, paired outcomes). | PLAYER-001 §11; Lab exists for checks | Add a bounded experiment mode with explicit limitations and multiple seeds. | New gameplay feature | Future |

---

## 4. Summary by classification

| Class | Count | Examples | What it means |
|---|---|---|---|
| Polish | 2 (+2 cross-class) | system scale label, planet card; world-creation quick start and fate timeline cross into usability | Low risk; can be a copy/layout pass |
| Usability correction | 13 | lens grouping, navigation discovery, armed state, focus/overlap | Needs design and page-gate evidence, no model change |
| Architectural dependency | 13 | lineage lens, timeline, organism portrait, exploration performance | Needs accepted renderer/identity/history contracts |
| New gameplay feature | 6 | journal/bookmark, compare tray, experiment mode, return recap | Needs Director scope and separate design |

The counts total 34 entries; two polish entries (PX-03, PX-13) are also usability work and are counted in the
usability column. The dominant dependency is listed for each row.

---

## 5. Immediate vs future

### Immediately achievable (no new simulation semantics)

- Group the 17 layers into coherent lenses; keep a natural default.
- Make pause, inspect, close-up, cells and layers discoverable from the trail/zoom UI.
- Add a visible selection outline/marker and a persistent armed-tool state.
- Standardize save/export/error/loading copy and states.
- Add evidence labels (recorded/derived/representative/unknown) to existing panels.
- Add a small organism portrait from existing descriptors (if the renderer can produce one cheaply).
- Add the Atlas-style trail and pause-reason rail to the canonical shell.
- Fix 320 px overlap and remove duplicate controls.

### Next (bounded implementation or accepted experiment)

- Lineage lens and range-change overlay.
- Multi-metric timeline with labelled gaps.
- Lineage tree.
- Settlement event map links.
- Intervention preview/receipt.
- Native performance measurement for ground/forest.
- Contact shadows and material/scale pass in the landscape.

### Future (architecture or new gameplay)

- Journal/bookmark and return recap.
- Compare tray / experiment mode.
- Visible evolution/selection over deep time.
- Building-level civilization history.
- Embodied exploration or creature inhabitation.
- Offline/deep-time advancement.

---

## 6. What not to prioritize

- More stats in the planet panel; the problem is hierarchy, not quantity.
- More layers; the problem is synthesis.
- More notifications; the problem is durable, inspectable change.
- A larger tutorial; the problem is discoverability of real controls.
- A journal that duplicates the save or invents history.
- Cosmetic animation before the world reads as a place.

---

## 7. Proposed success criteria for a future player-experience pass

These are research targets, not gates. They are written so a future page gate or playtest can falsify them.

**Orientation**

- A new player can start a world, pause time, inspect an organism, reach close-up/cells and save without
  opening a hidden panel or asking for help.
- The player can say what the world is and what they can do after the first few minutes.

**Information visibility**

- A selected lineage's range and fate are visible on the world and in the inspector, not only in prose.
- A historical change can be located in time and space; the player can distinguish recorded, derived and
  unknown.
- The interface names the current scale and time authority; the player is never unsure whether the planet is
  running.

**Continuity and return**

- The player can leave and return to the same place/thread and see a truthful summary of what changed.
- Moving between scales preserves a recognisable landmark/coastline or explicitly signals the representation
  change.

**Intervention**

- Before acting, the player can see target, scope, cost, reversibility and uncertainty.
- After acting, the player can find a receipt that says what was done and what changed.

**Honesty and performance**

- No representative organism, plant or event is presented as an authoritative individual without a label.
- The pass reports native frame pacing on target hardware; a cloud capture is not accepted as performance
  evidence.
- Every new surface has a loading, empty, error and paused state.

## 8. Dependencies and unresolved questions

1. Which lineage/history data is stable enough to reference in a lens or tree? `cover[]`, `parentName`,
   `P.hist` and the death archive exist, but identity across LOD and long-term archive loss need agreement.
2. Can a journal/bookmark be added without changing the save schema? If not, it needs an explicit migration
   proposal.
3. Does "keep the planet running while watching close-up" require a clock-contract change? PLAYER-001 treats
   the current pause as a limitation, not a bug.
4. Which improvements are allowed before M6 acceptance? Exploration performance and continuity depend on it.
5. What is the target player: curious observer, optimizer, or builder? The priority order changes.
6. How will improvements be evaluated? The Claude protocol and the existing playtest charter are the proposed
   route; no new metrics are authorized here.
