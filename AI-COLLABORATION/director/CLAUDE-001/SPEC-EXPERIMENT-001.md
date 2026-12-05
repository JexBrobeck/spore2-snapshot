# SPEC-EXPERIMENT-001: Experiments replace tools (candidate B of PHONE-LAYOUT-003)

**Author:** Claude, Development Director. **Date:** 2026-12-05. **Authority:** DIR-D164 (direction), D166 (Owner approval), D168/D169 (B's boundary and requirements: atomic Apply, revalidation, exactly-once, pure preview, cancel, measured follow-ups, save/reload, honest uncertainty, the move-land / move-plants first-tap mutation, direct extinction removed from every player-facing path).
**Status:** draft for GPT-6.2 review. **Not authorized for implementation** until frozen, and not before LAYOUT-SHELL-001 merges.
**Product sentence:** *a planet that remembers why.* An experiment is a question the player puts to the planet; the Journal is how the planet answers.

## 1. What changes for the player
| Today (legacy tools) | Experiments |
|---|---|
| Arm a brush from a rail or tile grid, then every tap on the map acts | Choose **where or who** first, then a **question**, then a **footprint**, **preview**, and **Apply once** |
| Some tools act on the first tap (move land, move plants) | Nothing changes the world before **Apply** |
| Results appear as a toast | The **Journal** records the experiment with starting measurements and **follows up** with what it measured later |
| 15 tools, including "Kill species" | Three families; **no direct extinction anywhere a player can reach** |

## 2. Families and questions (first release)
Every question maps to **an existing effect function, with existing magnitudes and costs** (no tuning in this candidate). New names, grouping and act only.

| Family | Question (player-facing) | Footprint | Existing effect reused | Cost (unchanged) |
|---|---|---|---|---|
| **Reshape** | What if this ground rose? / sank? | area (S/M/L = 1 / 7 / 19 cells) | `terraform(k, ±0.1)` per cell | free |
| | What if the ground here moved there? | route: from-area → to-area | `terraform` −0.15 at the source, +0.15 at the destination, **in one Apply** | free |
| | What if the ground shook? | point | `quake(k)` | free |
| | What if something struck from space? | point plus size, speed, icy | `impact(k, opts)` | free |
| | What if the sky cleared? | planet | `clearDust()` | free |
| | What if this region warmed / cooled / the air changed? | point (lasting) | `addArtifact(heat / cool / co2… / o2…)` | slots |
| **Introduce** | What if life were seeded here? | point | `seedAt(k)` | free |
| | What if this life lived there? | route: source → destination | `grabPlants` + `dropPlants` **in one Apply** | free |
| | What if a new life form lived here? | point plus designer | `designAt` / `designAnimalAt` / `designFungusAt` | 50 (`DESIGN_COST`) |
| | What if something lasting stood here? | point (lasting) | `addArtifact(collect / shield / mut… / rep…)` | slots |
| **Signal** | What if this people saw a sign? | audience (a town) | `Omens.omen` | `OMEN_COST` |
| | What if this people dreamed? | audience (a town) | `Omens.dream` | `DREAM_COST` |
| | What if this people leaned toward trade / boldness? | point (lasting) | `addArtifact(peace / war)` | slots |
| (any) | End a lasting condition here | point | `removeArtifactNear(k)` | free |

**Removed from every player-facing path:** `killLineageAt` (Kill species). The function stays for developer tooling only, labelled as such, and is not reachable from any player surface (E-10).
Locked powers keep their existing locks and messages (`data-need`), shown inside the question list.

## 3. The act (one tray, four steps; inside LAYOUT-SHELL's Experiment tray)
1. **Subject:** the place tray's "Experiment here" (cell and its town or lineage) or the dock button followed by a tap on the planet. The tap only *selects*; it never acts.
2. **Question:** the list in §2, filtered to what the subject can take (Signal needs a town; Introduce needs suitable ground, as today's checks say).
3. **Footprint:** area size, or a route (two taps that *stage* two endpoints; both shown; either can be moved), or an audience. Staging is local UI state only.
4. **Preview:** what will change *now* (the effect's parameters in words and a footprint overlay, e.g. "Ground rises 0.1 of a step on 7 cells"), the **cost**, and **what the planet will watch** (§5). The preview is computed from pure functions of the parameters and the current state; **it never calls an effect function and never consumes RNG.**
5. **Apply once / Cancel.** Cancel discards all staging; nothing happened, so there's nothing to roll back.

**Clock while composing:** opening the Experiment tray **holds the clock** (an authoritative hold, the same mechanism as the save hold, shown on the top line as "Held: composing an experiment") and restores the previous run state on Apply or Cancel. This keeps the preview true. (This hold is the one new authority surface the flow adds.)

## 4. Apply: the single authoritative transaction (new module `experiments.js`)
`Experiments.apply(P, request)` where `request = {id, family, question, subject, footprint, params}`:
1. **Exactly once:** `id` is generated when the preview opens; a second apply with the same `id` is a no-op (double tap, re-entry, replay).
2. **Revalidate:** target still valid (cell in range, town still exists and is the same id, ground or sea as required), power still unlocked, affordability (`spend` precheck) and slots. On failure: nothing changes, and the tray says why.
3. **Commit:** spend the cost, then call the mapped effect(s) in a fixed order (route = source then destination) inside one synchronous turn; never split across frames. RNG consumption equals that of the same effect calls in the legacy tool for the same cells.
4. **Record:** a ledger entry `kind: 'experiment'` with the request, the starting measurements (§5), a stable `expId` and the authoritative step index. One entry per Apply.
5. **Release the hold.**

**Equivalence requirement:** for each question, Apply on a matched fixture produces **exactly** the authoritative state (`Saves.hash(Saves.snapshot())`, energy, RNG) of the legacy tool sequence it replaces, applied to the same cells. Routes equal the legacy two-tap sequence with no clock advance between taps. This proves that only the interface changed.

## 5. Watching and follow-up (the original part)
- **Watched measures** are chosen by family from existing readouts: Reshape (elevation and sea level in the footprint, rain and temperature in and around it, plant cover), Introduce (the lineage's cover and reach, local plant and animal cover), Signal (the town's beliefs, mood and raid or trade counts from the ledger). These are recorded at Apply as `start`.
- **Follow-ups** at +5, +20 and +50 years of authoritative time: a read-only measurement of the same quantities, appended to that experiment's ledger record as `checks[]` (presentation copies are never the record). Each follow-up shows deltas.
- **Honest causality** (WHY-SUBJECT rules): the text says "since your experiment", reports measured changes, and labels any link as **"consistent with your experiment; other causes not ruled out"** unless the change is fully inside the footprint and immediate (then "direct effect"). If several recorded events overlap the watched area in the window, it lists them and says the cause is uncertain. It never asserts a cause it didn't measure.
- **Deep time:** follow-ups fire by calendar year crossing, whatever the pace; at geological paces they're computed at the first step past each mark (one follow-up per mark, never repeated).

## 6. Persistence
`P.exp = { n, list: [...] }` holds the experiment records and pending follow-up marks. It's created on first Apply only (no field written when the feature is unused, so legacy saves are unchanged). It round-trips through save and load; older builds tolerate it as an optional planet field (SAVE-ROUNDTRIP evidence). A reload mid-window resumes pending follow-ups exactly once (`checks` keyed by mark).

## 7. Authority boundary
| Allowed in B | Not allowed |
|---|---|
| Selection, staging, preview (pure), the composing hold, Apply via `experiments.js`, the ledger kind `experiment` with its follow-ups, `P.exp` | Changed effect magnitudes or costs; new effects; any mutation before Apply; preview calling effect functions; RNG in preview; follow-ups that change the world |

Watching, browsing and previewing keep observation purity (WATCH-PURITY-QUAL); only Apply intervenes.

## 8. Acceptance (E-01 … E-14; harness under PL-H01 status rules, planted controls with clean twins)
| ID | Check |
|---|---|
| E-01 | Selecting, choosing a question, staging footprints (incl. both route endpoints) and previewing leave authoritative state, energy and RNG **identical** |
| E-02 | Cancel at every step leaves state identical; the hold is released and the previous run state restored |
| E-03 | **Equivalence:** for each question in §2, Apply equals the matched legacy sequence exactly (state, energy, RNG) |
| E-04 | Exactly once: double tap, a repeated `id`, re-render and replay each apply once |
| E-05 | Revalidation: a vanished town, a cell turned to sea, a lost unlock, too little energy, full slots each refuse with no change |
| E-06 | Routes: move ground and move life commit both ends in one Apply; a planted first-tap commit fails E-01 |
| E-07 | Ledger: exactly one `experiment` entry per Apply, with the request, `start` and a stable `expId` |
| E-08 | Follow-ups at +5/+20/+50 years appear once each, measured values match independent readouts, at normal and geological paces |
| E-09 | Causality wording: an overlapping recorded event yields "uncertain"; a non-footprint change is never called "direct" |
| E-10 | **No player path reaches `killLineageAt`** (static scan of UI wiring plus runtime crawl of every tray and sheet) |
| E-11 | Save mid-window and reload: pending follow-ups resume exactly once; `P.exp` absent in a never-used world; older builds open a save containing `P.exp` |
| E-12 | The composing hold: the clock is held while composing and restored after; no world step occurs during composing |
| E-13 | Gestures (LAYOUT-SHELL S-05) stay valid during composing: pinch and drag never select or apply |
| E-14 | Locked powers show their lock inside the question list and can't be applied |

## 9. Delivery
Two candidates, in order, after LAYOUT-SHELL-001 merges:
- **EXPERIMENT-CORE-001** (Codex, lane B): `experiments.js` (apply, revalidate, ledger record, follow-ups, persistence) with model tests E-03…E-11; no UI.
- **EXPERIMENT-UI-001** (Freebuff, lane A): the tray flow on the shell, the composing hold, retiring the legacy tool sheet and Kill species from player view, and E-01, E-02, E-12, E-13, E-14 in the browser.

## 10. Open questions for the auditor
1. Is the composing **hold** acceptable as the one new authority surface, or should composing leave the clock running and revalidate at Apply instead?
2. Is exact legacy equivalence (E-03) the right proof that "only the interface changed", given that routes compress two taps into one Apply with no clock advance?
3. Are follow-ups appended to the experiment's own ledger record (not new ledger events) an acceptable reading of "no second history"?
4. Is the "direct effect" wording rule (fully inside the footprint and immediate) defensible, or should every follow-up stay "consistent with"?
