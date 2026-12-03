# FRONTDOOR-001 — Copy deck and implementation notes (Director)

Exact player-facing words for F-A1, so implementation and verification share one text. Freebuff may adjust wording
only to fit space, and must list any adjustment in `FRONTDOOR-001-IMPLEMENTED.md`. Source notes are from `5011a3c`.

---

## 0. Two source facts that change the work

1. **The view switcher already exists.** `index.html` has `#views` (Map / Globe / System / Close-up / Cells), bottom
   tabs (`#tabs`) and a "Fast forward" button (`#fast`). The frame chrome hides or reskins them. The welcome card was
   written for that older layout, which is why it's wrong (CL-001). **Item 3 should prefer showing and restyling
   `#views` over building a new switcher.**
2. **Some feed text is written by the simulation.** `sim.js:3442` and `sim.js:3473` log
   `st.name + ' grew into a ' + …` through `this.log_`. **Do not edit those strings.** Fix grammar in the **display
   formatter only** (where ledger entries become feed lines). If any fix requires touching `sim.js` text, the F-A1
   stop rule applies: stop and report.

---

## 1. Welcome card (item 1 + DIR-D25)

**Title:** Welcome to your planet

1. **Life starts in the sea.** Tap anywhere to see its climate and what lives there.
2. **Speed up time.** Tap **Deep time** until it reads **1 million**, then press **Play**. Watch continents drift and
   land turn green.
3. **Zoom with − and +** to move between the map, the globe and the solar system. **Close-up** shows single animals,
   each with its own brain.
4. **Tap someone in Close-up to ask them a question.**

**Button:** Start watching

*Constraint:* the welcome must never contradict the **Next** hint shown at the same time. If the Next hint names a
deep-time setting, it must be the same one (1 million at a fresh start).

## 2. View switcher (item 3)

Labels, left to right: **Solar system · Globe · Map · Close-up · Cells**. The current view is highlighted, and the
breadcrumb's last segment uses the same word. Cells carries a small note: *"cell stage"*.

## 3. Rail tool labels (item 3)

Tooltip on desktop and long-press label on touch. Format: **Name**, then a short line of what the tap does.

| Tool (`data-tool`) | Label | One-line |
|---|---|---|
| inspect | Inspect | Tap to read a place |
| raise | Raise land | Tap to lift the ground |
| lower | Lower land | Tap to sink the ground |
| moveland | Move land | Drag land to a new place |
| quake | Earthquake | Shake the ground where you tap |
| comet | Impact | Drop a meteor or comet |
| dust | Remove dust | Clear dust from the air |
| sow | Sow seeds | Plant a lineage where you tap |
| moveplants | Move plants | Carry plants to a new place |
| kill | Kill species | Remove one lineage (cannot be undone) |
| omen | Send an omen | Give a people a sign |
| dream | Send a dream | Give one person a dream |
| artifact | Place artifact | Set down an artifact |
| remove | Remove artifact | Take an artifact away |

World-changing tools keep Atlas's armed notice: **"{Tool} is armed: the next tap changes the world."** with
**Cancel**.

## 4. Close-up opens alive (item 4)

Preferred: opening Close-up starts its **local** scene playing, with a chip: **"Planet paused while you watch."** If
it must open paused, show a centred overlay: **"Paused · Press Play to watch them live."**

## 5. One clock grammar (item 5)

- When deep time is above Off, any duration shown in calendar years also shows geological time:
  **"lived 10 years (10 million years)"**, and in compact spaces **"10 yr · 10 Myr"**.
- Singular and plural: "1 year", "2 years", never "1 years".
- The clock line keeps its form: "Year 77 · 72.00 Myr".

## 6. Recent events tray (item 6)

Collapsed handle label: **"Recent events ({n})"**. Expanded: the last 20 feed lines, newest first, each keeping its
**Why?**. It reads existing ledger entries only.

## 7. Technology wording (item 8)

| State | Text |
|---|---|
| Known | Known · works at {q}% · learned in year {y} |
| Learnable now (all prerequisites known) | **Within reach** |
| Locked by prerequisites | **Needs {A} and {B}** |
| Body can't use it | **Blocked:** {existing reason} |

"Within reach at 100%" is retired.

## 8. Template grammar (item 9, display formatter only)

| Seen | Show |
|---|---|
| Built a storage pits | Built storage pits |
| Gripper galkorholm grew into a village | Galkorholm grew into a village |
| Galkora: Galkora: Imisa resolved… | Galkora: Imisa resolved… |
| Gripper (land omnivore) an idea of their own took hold: … | The Gripper had an idea of their own: … |
| … in 1 years | … in 1 year |

Rule: plural building names take no article. A people-prefix followed by a town name drops the people prefix and
capitalises the town. A duplicated "Place: Place:" collapses to one.

## 9. Destructive actions (item 11)

"Wipe out all life", "Kill species" and "New planet" / "New solar system" move to a separated **Danger** group and
ask: **"This can't be undone. {Action}?"**, with buttons **Cancel** (default) and **{Action}**.

## 10. Import (item 13)

Choose file accepts both forms. Refusal text stays: "Refused: this is not a Spore 2 world file. Nothing was changed."

## 11. 3D button (item 14)

In a view that can't show 3D: **"3D isn't available on the map. Switch to Globe?"** with buttons **Switch** and
**Stay**. If WebGL is missing, keep the existing message. Toasts never overlap the camera controls.

## 12. Phone (items 15–19)

- First entry, and when deep time is first set above Off: centre the map on the largest landmass (or start phones on
  the Globe). No text.
- °F default when the browser locale region is US. The toggle label stays "°F Fahrenheit".
- The start dialog shows the custom-system editor only after **Create custom star system** is chosen.
