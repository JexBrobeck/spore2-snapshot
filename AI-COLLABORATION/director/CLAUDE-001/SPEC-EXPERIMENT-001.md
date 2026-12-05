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

---

## Amendment A (DIR-D179): GPT-6.2 audit EX-F01–F10 adopted; Owner ruling on extinction

Amendment A overrides any conflicting text above.

**A-1, composing hold (EX-F01).** A **separately owned composing-hold token** joins a common scheduler suspension policy, so it doesn't reuse `__saveHold`. While held, nothing authoritative runs: no physical steps, autonomous Roamer visits, Close-up / Cells / battle local commits, automatic geological pace changes, goal evaluations or grants, or annual-job phases. The player's requested Play/Pause state is kept separately from effective suspension and restored on release, with **no clock debt and no catch-up burst**. Other authoritative controls are disabled while composing; if anything changes the staged world anyway (world replacement, import, planet switch), the request is **invalidated** and the composer says so. Release paths: Apply success, Cancel, Escape, tray replacement, world replacement or import, planet switch, foreground loss (the hold stays until the player returns; nothing runs meanwhile) and an Apply exception (the hold is kept and the composer stays open showing the error). A failed validation keeps the composer and the hold open for correction. Nested save and composing holds compose correctly (E-12 covers previously running and paused worlds, nesting, and every path). The hold is the new scheduling-policy surface; the experiment record and follow-ups are new authoritative *bookkeeping* (§A-6).

**A-2, E-03 equivalence (EX-F02, F03).** E-03 compares the **real legacy action path** (`powers.js` `act()` with the matching tool, its parameters and cells, on a matched fixture) with the experiment, under an explicit **legacy-effect projection π** that removes only `P.exp` and the one linked `experiment` ledger entry (including the ledger id it allocates). Required: π(experiment state) = legacy state exactly (canonical structure plus energy plus RNG), reported as a structural diff, not just a fingerprint. Effect-generated ledger entries, events, lineage changes and derived fields are never projected away. The **complete legacy sequence** is mirrored: `classify()` after raise/lower, quake and impact; move ground = `terraform(src, −0.15)`, `classify()`, `terraform(dst, +0.15)`, `classify()`; artifacts with `maxArtifacts` from unlocked slots; omen, dream and designer with their success-conditional spending and validation.

**A-3, footprints (EX-F03).** The first release is **single-centre**: area questions apply one centre (the existing effect's own neighbourhood, e.g. `terraform`'s 11×11 weighting, is the footprint shown); routes have one source and one destination. Multi-centre batching is deferred until separately authorized. Previews draw the **influence** the effect definition implies (terraform weights, quake and impact radii as disclosed approximations) without executing anything or consuming RNG; seam wrapping and polar clipping follow the effect code.

**A-4, transaction (EX-F04).** `Experiments.apply(host, request)` runs **Validate → Prepare → Commit → Record and release**:
- **Validate** (pure): world and planet identity, ownership or claim, target and parameter validity, unlocks, affordability, slots, and **effect-specific preconditions checked before any mutation**: omen interpretability and dream leader presence (as `Omens` defines them), designer kingdom/body/habitat and parent validity (`designAnimalAt` must never be reached for a habitat it would reject), plant-move source and destination validity (`grabPlants` must never be reached when the destination is invalid or no lineage qualifies), artifact capacity.
- **Prepare:** resolve exact cells, capture `start` measurements, and capture a **bounded undo record** of every field the mapped effects can touch (elevation and derived arrays, the affected lineage covers, the artifact list, the bank, the RNG state, `_spId`), built from the effect code. Codex proposes it, GPT audits it; no wholesale world replacement as rollback, and live Planet/Roamer aliases are preserved.
- **Commit:** payment and effects in order; on an exception, restore from the undo record and report.
- **Record:** create the canonical record (§A-6) only after a successful commit; release the hold.

A legitimate **unsuccessful outcome** (a leader forgets the dream) is a paid, recorded result, not a failure. Planted failures after the first route effect, after payment and before record publication must each leave graph, energy, RNG and identity state untouched (E-05/E-06).

**A-5, identity and authority (EX-F05).** A **transaction host** gives `apply` the system-owned bank, creative mode, unlocks and claims (browser: `powers.js`; tests: a model host). A request is bound to `{worldId, planetId, generation}`. The id is generated when the preview opens, without writing `P.exp` or consuming simulation RNG.
- same id and same request: return the stored receipt;
- same id, different request: reject;
- re-rendered preview: same id;
- edited request: new id;
- failed validation: consumes no id;
- replay after reload: receipt, no effect;
- replay against a replaced world: reject.

**A-6, one canonical record (EX-F06).** `P.exp` owns one canonical record per successful Apply (request, receipt, `start`, `after` (A-8), follow-up marks and observations). The ledger holds **one linked `experiment` entry** carrying only the `expId`. Journal and Why? render the canonical record. Follow-ups update only the canonical record. **Retention:** ledger trimming never removes a pending experiment or its receipt; completed records may be compacted to a summary after their last mark, but **committed ids are kept for ever** in a compact receipt set, so an old id can never execute again. E-07 and E-11 cover ledger pressure beyond 3,000, a pending experiment crossing the retention boundary, reload and replay after compaction, and `Ledger.OFF.all` (experiments still record in `P.exp`; diagnostics never permit unrecorded interventions).

**A-7, timebase (EX-F07).** Follow-up marks are **history years** (`year`) at +5, +20 and +50, sampled **after the completed annual phase** at or past each mark (never mid-job). Each observation stores the requested mark, the **actual sample year**, the stable completed-step id, values and an availability status. When one completed boundary crosses several marks, each mark records the same actual sample and the Journal says so ("measured at year +30, covering marks +5 and +20"). Geological elapsed time is shown separately. E-08 and E-11 cover overshoot, pace changes, mid-job saves, several simultaneous experiments, vanished subjects and exactly-once collection. Follow-ups are read-only for the simulated world; appending observations is authorized bookkeeping, which the purity oracle tells apart.

**A-8, causal wording (EX-F08).** Apply records an **immediate `after` measurement** before the hold releases. Wording levels: **"Direct effect"** only for fields measured as changed between `start` and `after` by the committed action; **every +5/+20/+50 follow-up uses observational wording** ("Since your experiment… consistent with it; other causes not ruled out"); **"Unknown" / "Cause uncertain"** for missing measurements, vanished subjects, overlapping recorded events or trimmed history. Signal records the real recipient outcome (received, retained or forgotten; already-held goal) and never attributes later trade or war to the signal. The absence of an overlapping ledger event is never presented as proof.

**A-9, extinction scope (EX-F09), with the Owner's ruling (DIR-D179):** remove from every player-facing path: **Kill species** (`killLineageAt`), **"Wipe out all life"** (`wipePlants`) and **"First cells only"** (`primordial`). **Kept:** starting a new or barren world, as a clearly separate new-world choice outside any running world's actions. Incidental ecological extinction and designer lineage-cap displacement remain, but are **disclosed** in the designer's preview and confirmation ("Setting this down will displace X"). Power tree: the Kill species node is retired without refund or cost changes; old saves holding that unlock load unchanged (the unlock is ignored). E-10 checks the full inventory statically (UI wiring) and at runtime (crawling every tray, sheet and menu).

**A-10, legacy inventory (EX-F10).** Before freeze, an inventory of every player-reachable world-changing action and entry point on `bad45ff` (assigned to AbacusAI Bot, DIR-D178) is attached as an appendix, with a disposition for each row: **migrated** (into §2), **retained separately** (e.g. Close-up Intervene, Cells Release, gifts and teaching stay their own deliberate acts under their existing rules), **retired** (A-9), or **deferred**. Artifact removal keeps **identity targeting** where the player selected a specific artifact (`mapui.js:34`), not proximity. Raise/Lower water is placed explicitly. E-05 adds unclaimed worlds, invalid parameters, stale designer parents, absent plant sources, inappropriate habitats, missing leaders and stale artifact targets. E-14 tells **unlock purchase price** apart from **per-Apply cost** ("free to use once unlocked").

**A-10 appendix (attached, DIR-D180).** The inventory is `abacus/legacy-inventory@58bdd763b6d2a82744ee67cde0aba31b664ee380` (v2.1, rulings applied; v1 `87718b4`, file sha256 `439617fd…baaa1`, retained), file `AI-COLLABORATION/abacus/LEGACY-ACTION-INVENTORY.md` (v2.1 file sha256 `5739f178a6a258536661027367d092d763d890f054e22e9926d1d56166473d42`; DIR-D181; rows A1–A15, B1–B12, C1–C12, D1–D6). Its proposed dispositions are adopted with these Director rulings, which take precedence over the file's own "defer" or "open" entries:
- **B2/B3 Raise/Lower water** → **migrate** to Reshape ("What if the seas rose / fell?"): planet-wide footprint, existing ±0.02 step, unlock price and free use unchanged.
- **B4 Earth-like plants** → **new-world choice only** (it replaces every lineage, so it never runs inside a world being played).
- **A14 Remove artifact by proximity** (30 cells) → **retired**; only C1 identity removal (`mapui.js:34`) migrates.
- **C10 Inspire a home style** → **retained separately** (a deliberate act on a selected town under its existing rules; not an Experiment in M2's first cut).
- **Retired** per A-9: A10, B5, B6. **Kept separate** (new-world): B7–B11.

**EX-G01 (guard correctness, binding for the build).** The inventory's claim that `data-danger` is not a guard is **corrected**: at `bad45ff`, `frontdoor.js:185–196` intercepts every `[data-danger]` tap with an `ask()` dialog that has a real Cancel. But the guard is **single-use**: after one confirmation it does `delete b.dataset.danger` and never restores it, so the **next** tap of the same static button (New planet B7, New solar system B10) acts at once, with no question, for the rest of the page's life. The build must make the new-world guard persistent (restore the attribute after the confirmed action, or key the bypass on a one-shot flag rather than removing the marker), and E-10/E-13 add: confirm New planet once, then tap it again; the second tap must ask again.

**EX-G02 (ledger truth).** B5 and B6 remove life without per-lineage extinction records. Both are retired, so no player path keeps that behaviour; B9 (New barren planet) calls `wipePlants()` on a **new** world, which starts with no history, so no stale lineage can be claimed alive. E-10 asserts that after any kept new-world action, no extinction-ledger entry refers to a lineage of the replaced world as living.

**EX-G03 (designer displacement).** Confirmed at `sim.js:784` (`MAX_SPECIES = 14`) and `designAt` (`sim.js:4857–4866`, `noteExtinction(…, 'design', {cap})`). A-9's disclosure applies to all three designers; the preview names the lineage that will be displaced before the player confirms.

**A-11, acceptance changes.** As GPT's §9 table: E-01/E-02 (exact identity, pure staging, no lazy record), E-03 (A-2), E-04 (A-5 controls incl. different payload, stale world, interrupted publication), E-05/E-06 (A-4 prevalidation and planted mid-commit failures), E-07 (one id, one linked entry, effect records preserved), E-08 (A-7), E-09 (A-8), E-10 (A-9), E-11 (pending follow-ups and receipts; **older builds may keep `P.exp` but not collect follow-ups**, which must be documented and tested: open, resave, return to the new build, with the unavailable interval disclosed), E-12 (A-1), E-13 (**universal** gesture safety: Experiments have no armed mode), E-14 (A-10).
