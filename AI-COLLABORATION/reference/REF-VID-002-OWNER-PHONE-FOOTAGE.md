# REF-VID-002 — Owner phone footage of the planet-simulation reference

**Archive record**

| Field | Value |
|---|---|
| Document | REF-VID-002 — Owner phone footage, observations and brainstorm candidates |
| Path | `AI-COLLABORATION/reference/REF-VID-002-OWNER-PHONE-FOOTAGE.md` |
| Revision | 1 — first deposit |
| Implementation concerned | none (main `ad2db99` at time of deposit; nothing changed) |
| Evidence | `AI-COLLABORATION/renders/ref-vid-002-owner-phone-2026-12-05/` (32 stills, `MANIFEST.md`; the four clips stay with the Owner, DIR-D195) |
| Documentation commit | reported in the delivery message; recoverable with `git log --follow -- <path>` |
| Approval status | **Nonbinding design research / brainstorming reference.** No implementation authority. |
| Outstanding | Source still unconfirmed (probably Sim Terminal `djCPgQ0mjd4`, see `REF-VID-001`). The narration is the video maker's, explaining the on-screen processes (Owner, DIR-D194), not the Owner's. **Not transcribed:** speech-model downloads were refused by the network allowlist in two sessions (faster-whisper, openai-whisper). |

---

## 1. What this adds

`REF-VID-001` was written from a transcript and YouTube thumbnails; its frame captures failed. These clips give actual
frames across the whole arc, from molten planet to a reef of predators, so the REF-VID-01…06 candidates can now be
discussed against pictures. Nothing here changes those candidates' status.

## 2. Observations (what is on screen)

Read off blurry frames; approximate.

**Setup and controls**

- A **World rules** panel with toggles: Physics + Chemistry, Start with no life, Mutations, Selection, Help from me, and
  a "Random event button" entry (clip 1 ≈1:12; clip 1 ≈0:50 shows only the first three, so rules appear to be switched
  on one at a time as the story goes).
- A **Random event** menu: Supervolcano, Ice age, Ocean failure, Nearby star, Asteroid (clip 2 ≈0:46). Pressing one
  shows a "Press" confirmation, then cuts to the event.
- A **Year** counter top-left (Year 700 million … Year 4.32 billion) and a counter top-right (looks like a speed or
  population figure).

**Scale grammar** — every scale has its own art style:

- Globe from space (molten, then blue-green with clouds and a moon).
- Painterly 3D landscapes for the physical planet (volcano islands, vents, savanna, forest).
- Flat, bright 2D "microscope" view for chemistry and cells: molecules, membranes, cells with coloured **gene strings**
  drawn as stacked diamonds, cells dividing.
- Side-on 2D reef diorama for microbial mats and early colonies.
- Low-poly 3D for animals, with a selection ring under the focused creature.
- A **SIZE bar** along the bottom: Dust · Sand grain · Pinhead · Rice grain · Thumbnail · Finger · Hand · Forearm, with a
  marker and a size readout (0.1 mm → 6 mm …) showing how big the current subject is (clip 3).

**Life story beats**

- Vents → first self-copying chemistry → membranes → gene strings → a **radial tree of life** (clip 1 ≈3:36).
- Microbial reef and a population bloom that fills the screen (clip 2).
- Multicellularity shown as rings and spheres of cells, a hollow ball with a label (clip 3).
- Animals: worm-like, shrimp/trilobite-like, a large dark predator silhouette, an urchin-mouthed grazer, striped
  toothed hunter, herds of spider-crabs (clips 3–4).
- A **clade scoreboard** of coloured bars across the top in the reef scenes (clip 4).
- Inspection cards on hover (name, year, size, diet-like rows) — clip 3 ≈1:19 and clip 4.

## 3. Brainstorm candidates for Spore 2

Ideas only, numbered so they can be cited. None is authorized; where one overlaps an existing candidate it says so.

| # | Idea | Overlaps |
|---|---|---|
| RV2-01 | **Size bar** as the zoom legend: as the camera moves from globe to cell, a bar names the scale in everyday objects. Cheap, and it explains the continuous zoom without a tutorial. | VISUAL-002 continuous zoom |
| RV2-02 | **Different art grammar per scale** (painterly planet, flat microscope, diorama, low-poly animals) instead of one renderer stretched across all scales. | REF-VID-001 §3, VISUAL-002 R3 |
| RV2-03 | **Gene strings drawn on the cell**: the genome as a short row of coloured beads, so mutation is something you can see change between parent and child. Fits the breeding/genetics core directly. | cells.js, editor |
| RV2-04 | **World-rules toggles** as an experiment panel (mutation on/off, selection on/off, "help from me"). Doubles as a teaching tool: turn selection off and watch nothing adapt. | SPEC-EXPERIMENT-001 (frozen until after M1) |
| RV2-05 | **Random-event menu** with a short named list. We already have calamities; the lesson is the presentation: one menu, five big buttons, a confirmation, then the camera goes to the event. | calamity.js, REF-VID-06 provenance |
| RV2-06 | **Radial tree of life** as a lineage view, coloured by clade, matching the colours on the scoreboard. | REF-VID-02 |
| RV2-07 | **Clade scoreboard** strip across the top while watching a scene. | REF-VID-001 §7 |
| RV2-08 | **Hover cards** on creatures with a few rows (size, diet, age of lineage). | organism inspector |

## 4. Cautions carried over

- The footage is a produced video, so what it shows is presentation, not proof of what its simulation computes
  (`REF-VID-001` §"Presentation is not simulation evidence").
- Its history is very Earth-shaped. Our planets should not copy that arc.
- "Help from me" is a player intervention; anything like it must be recorded as one (REF-VID-06).
