# LEGACY-ACTION-INVENTORY — every player-reachable world-changing action (EX-F10 appendix)

**Author:** AbacusAI Bot (evidence and documentation steward). **Revision:** v3. **Date:** 2026-12-05.
**Canonical pin:** `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`, WHY-SUBJECT r3, DIR-D174). Every `file:line` below is read at that commit.

> **Revision note (v1 → v2 → v3).** v1 (`87718b4`) holds the original `defer` dispositions for water level, Earth-like plants and proximity removal. v2 (`dada970`, corrected `58bdd76`) applied DIR-D180 and attached as the A-10 appendix in place of v1 (DIR-D181). **v3 (this commit)** applies DIR-D181: AB-01 reworded under EX-G01, C10 kept separate, AB-05 noted, AB-06 resolved. No `file:line` changed in v3; the only substantive change is AB-01, whose v2 wording ("`data-danger` is a label, not a guard") **was wrong** and is kept visible here rather than deleted. Per the standing evidence rules, the superseded reading stays beside the new one.

**Findings register (stable IDs).** AB-01 *(corrected under EX-G01, DIR-D181)* — `data-danger` **does** ask: `frontdoor.js:185–196` intercepts the click in the capture phase and shows a real Cancel before acting. **But it asks only once per page:** on confirm it sets `b.dataset.danger = 'asked'` and clears it in `setTimeout(…, 0)`, so any later tap on that button acts **unasked** for the rest of the page's life. Kill species, Wipe out all life, New planet and New solar system are therefore **asked on the first use and unasked afterwards**. `data-confirm` (`index.html:433–438`) is a separate, different guard: it arms for four seconds and covers a different set of buttons. AB-02 Designer displacement at `MAX_SPECIES = 14` is a hidden extinction, disclosed nowhere. AB-03 First cells only and Wipe out all life remove life with **no per-lineage extinction record**, unlike Kill species. AB-04 `sp.pop` exists on animal lineages only (`sim.js:3842–3862`; also split at `sim.js:2613`); plants and fungi carry `share` but no `pop`. AB-05 The claim gate (`input.js:90`) does not cover `#newsys` or the start-screen controls — correct as designed: new-world controls need no claim; they keep the persistent guard (DIR-D181). AB-06 *(resolved, DIR-D181)* The file meant by `branch-table.md` is `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md`. It exists on no branch reachable from `main` or `director/claude-001-induction`, which is why it could not be found by name.
**Purpose:** the appendix required by SPEC-EXPERIMENT-001 Amendment A §A-10 (GPT-6.2 EX-F10), so that E-10 ("no player path reaches an extinction function") can be checked against a complete list rather than a sample.
**Nature:** documentation only. This file authorises nothing, migrates nothing, retires nothing and merges nothing. Dispositions are **proposals** for the Director to rule on.

**Method and mode.** Source inspection at the pin, plus three read-only executions (named where used). No page was driven; nothing here is a browser result. The columns "persistence consequence" and "can cause extinction" are read from the code that writes the save and the ledger; they are not observations of a running game. Where a claim rests on inference rather than a direct read, the row says so in *Remarks*.

---

## 0. How to read this table

One row per **player action**, not per function. A function reachable from two different surfaces (a tool and a sheet) has two rows when the surfaces differ in gate, cost or first-tap behaviour.

| Column | Meaning |
|---|---|
| **Entry** | What the player touches, and where it is declared. `index.html` = the static markup; `powers.js`/`mapui.js`/`closeview.js`/`ui.js`/`places.js` = wiring. |
| **Handler** | The function that runs on the tap. |
| **Mutation** | The authoritative effect function and the state it writes. "RNG" is called out where the effect draws from the planet's stream. |
| **Gate** | Unlock (`data-need`), world claim, habitat, town or scope requirement. |
| **Cost** | *Unlock* (power-tree purchase, `powers.js:28–48`) vs *per use* (`powers.js:52` constants, `spend()` at `powers.js:56`). Creative mode bypasses both (`powers.js:54–56`). |
| **Persist** | What lands in the save (`snapshot()`) or the ledger (`Ledger.add`). |
| **1st tap** | Does the *first* tap change the world, or only arm/select? |
| **Ext.** | Can this action remove a lineage or all life? |
| **Disposition** | `migrate` (into Experiments §2), `keep separate` (its own deliberate act under its existing rules), `retire` (ruled out — DIR-D179 A-9 or DIR-D180), `defer` (needs a decision first). |

**Retired by the Owner's ruling (DIR-D179 §A-9), and marked as such below:** Kill species (`killLineageAt`), Wipe out all life (`wipePlants`), First cells only (`primordial`). **Starting a new or barren world stays**, as a separate new-world choice.

---

## 1. The inventory

### A. Map tools (`#tools`, `index.html:282–295`; all run through `powers.js:87 act()`)

The tool bar is reachable only on a **claimed** planet: `powers.js:165` refuses every tool except `inspect` on an unclaimed world and says so. Tool taps arrive as `pointerdown` (`powers.js:166`); Raise and Lower also repeat every 90 ms while dragging (`powers.js:166`).

| # | Entry | Handler | Mutation | Gate | Cost | Persist | 1st tap | Ext. | Disposition |
|---|---|---|---|---|---|---|---|---|---|
| A1 | **Inspect** — `index.html:282` | `powers.js:166` → probe | none (reads `elev`, climate, org card) | none | free | nothing | **n** (read-only) | n | **keep separate** (not a mutation; listed to prove the bar has one non-acting tool) |
| A2 | **Raise land** — `index.html:283` | `powers.js:88` | `terraform(k, +0.1)` (`sim.js:4573`) writes `edit[]`, `raw[]`, then `keepSea()` recomputes `p.ocean`; `classify()` | unlock `raise`; claim | unlock 100 · use free | `edit`/`raw` are saved arrays; elevation change is not ledgered | **y** | n (can drown shoreline habitat) | **migrate** (Reshape) |
| A3 | **Lower land** — `index.html:284` | `powers.js:88` | `terraform(k, −0.1)` as A2 | unlock `lower`; claim | unlock 100 · free | as A2 | **y** | n | **migrate** |
| A4 | **Move land** — `index.html:285` | `powers.js:99` | **two taps:** `terraform(k, −0.15)` then `terraform(k, +0.15)`; local `carry` state between taps | unlock `moveland`; claim | unlock 250 · free | as A2, no carry in save | **y** (the scoop is a mutation before the drop) | n | **migrate** (one Apply, route) — note the legacy **first-tap mutation** is exactly what Experiments must remove |
| A5 | **Earthquake** — `index.html:286` | `powers.js:97` | `quake(k)` (`sim.js:4648`) | unlock `quake`; claim | unlock 300 · free | elevation changes; plants shaken loose (`sim.js:4662`) | **y** | n | **migrate** |
| A6 | **Impact** (comet/meteor) — `index.html:287` | `powers.js:89` | `impact(k, {icy,size,speed})` (`sim.js:4604`) | unlock `impact`; claim | unlock 200 · free | dust, crater, water; blast kills plants nearby (`sim.js:4620`) | **y** | n (can kill cover, not a lineage id) | **migrate** |
| A7 | **Remove dust** — `index.html:288` | `powers.js:98` | `clearDust()` (`sim.js:4671`) | unlock `dust`; claim | unlock 150 · free | dust field | **y** | n | **migrate** |
| A8 | **Sow seeds** — `index.html:289` | `powers.js:103` | `seedAt(k)` (`sim.js:4917`): sets `sp.cover[k] ≥ 0.05` for every plant lineage | unlock `sow`; claim; land; ≥1 living plant lineage | unlock 100 · free | cover arrays | **y** | n | **migrate** |
| A9 | **Move plants** — `index.html:290` | `powers.js:100` | **two taps:** `grabPlants(k)` (`sim.js:4677`, read-only, returns a list) then `dropPlants(k, list)` (`sim.js:4697`, raises `cover[k]`) | unlock `moveplants`; claim; plants at source | unlock 200 · free | cover arrays; `carry` is local UI state, **not saved** | **n** (first tap only picks up) | n | **migrate** (one Apply, route) |
| A10 | **Kill species** — `index.html:291` (`data-danger`) | `powers.js:101` | `killLineageAt(k)` (`sim.js:4710`): removes the top plant lineage **and every descendant**, `recordDeath` each, `extinct += n` | unlock `kill`; claim; a plant with `cover > 0.02` at the cell | unlock **1000** · free | lineage ids removed; `extinct` counter; `noteExtinction` + `recordDeath` ledger entries; `note()` event | **y** (asked once per page, then unasked — EX-G01) | **y — direct, by design** | **RETIRE** (DIR-D179 A-9) |
| A11 | **Send an omen** — `index.html:292` | `powers.js:94–96` | `Omens.omen(P, st, kind)` | unlock `omen`; claim; a town within 3 cells (`townNear`) | unlock 150 · **use 40** (`OMEN_COST`) | belief/mood on the people; `say()` message | **y** | n | **migrate** (Signal) |
| A12 | **Send a dream** — `index.html:293` | `powers.js:94–96` | `Omens.dream(P, st, kind)` | unlock `dream`; claim; a town within 3 cells | unlock 250 · **use 60** (`DREAM_COST`) | leader wants/goals | **y** | n | **migrate** (Signal) |
| A13 | **Place artifact** — `index.html:294` + `#arttype` `index.html:299` | `powers.js:90–93` | `P.addArtifact(type, k)` (`sim.js:4786`) → `rebuildArtifacts()` (`sim.js:4811`); per-type effects then act each step/year | `ARTNEED` per type (`powers.js:51`) = one of `heat gas mut rep shield collect mood`; claim; **slot budget** `slots()` (`powers.js:57`) | unlock per type (200–1000) · **slots, not energy** | `artifacts[]` saved; `P.markArt`-style display field exists (`powers.js` header note) | **y** | n | **migrate** (Reshape/Introduce/Signal by type) |
| A14 | **Remove artifact** (tool) — `index.html:295` | `powers.js:102` | `P.removeArtifactNear(k)` (`sim.js:4792`): nearest artifact within **30 cells** | claim | free | `artifacts[]`; `rebuildArtifacts()` | **y** | n | **RETIRE** — removal targets the selected artifact by identity (C1), not by proximity (DIR-D180 ruling 3) |
| A15 | **Set it down** (designer place) — `index.html:333` (`#dgo`) | `powers.js:104–105` | `designAt` / `designAnimalAt` / `designFungusAt` (`sim.js:4845`, `:4031`, `:4380`) | unlock `design`; claim; **land** for plants; designer validity (`plantCheck` etc.) | unlock **300** · **use 50** (`DESIGN_COST`) | new lineage object; `log_` entry | **y** | **y — indirect:** at `MAX_SPECIES = 14` (`sim.js:784`) the new plant **displaces the least-share lineage** (`sim.js:4857–4866`: `noteExtinction(… 'design', {cap: MAX_SPECIES})`, `recordDeath`, `extinct++`) | **migrate**, with the **displacement disclosed** in preview and confirmation (A-9/A-10) |

**Claim is not in the tool bar but gates all of A2–A15:** see B1.

### B. World and system controls (outside the map tools)

| # | Entry | Handler | Mutation | Gate | Cost | Persist | 1st tap | Ext. | Disposition |
|---|---|---|---|---|---|---|---|---|---|
| B1 | **Claim this world** — legend card, `input.js:86` | `input.js:86` | `system.bodies[sel].claimed = true`; `ensurePlanet()` | none (any unclaimed body in the system view) | **use 1500** (`CLAIM_COST`, `powers.js:52`) | `claimed` in the game save (`snapshotGame`) | **y** | n | **keep separate** (a new-world/precondition act, not an effect on a living world) |
| B2 | **Raise water** — `index.html:315` | `powers.js:113` → `powers.js:112` | `planet.set('ocean', +0.02)` (`sim.js:1346`) → `setSeaLevel()`; `classify()` | unlock `water`; claim | unlock **150** · free per tap | `p.ocean`, sea level, `elev` reclassification | **y** | n (floods habitat; does not remove lineages) | **migrate** (Reshape, **planet-wide** footprint: "What if the seas rose?") |
| B3 | **Lower water** — `index.html:314` | as B2, `−0.02` | as B2 | as B2 | as B2 | as B2 | **y** | n | **migrate** (Reshape, planet-wide: "What if the seas fell?") |
| B4 | **Earth-like plants** — `index.html:321` (`data-confirm`) | `input.js:67` | `planet.seedAll()` (`sim.js:4878`) → `foundFlora`/`foundFungi`/`foundAnimals`, then a full grow/classify/stats pass | claim | **free** | replaces `species`/`fungi`/`animals` wholesale; `life = true` | **n** (first tap arms; second tap within 4 s acts — `index.html:433–438`) | n (replaces life; does not create an extinction record) | **keep separate** — a **bulk replacement**, so it belongs with the **new-world choices only** and must not be reachable inside a running world (DIR-D180 ruling 2) |
| B5 | **First cells only** — `index.html:322` (`data-confirm`) | `input.js:69` | `planet.primordial()` (`sim.js:4901`): clears `settlements`, `species`, `fungi`, `animals`, then regrows from cells | claim | **free** | **removes every town and lineage object without an extinction record** | **n** (armed) | **y — removes all settled peoples** | **RETIRE** (DIR-D179 A-9) |
| B6 | **Wipe out all life** — `index.html:324` (`data-danger`, inside the Danger block) | `input.js:68` | `planet.wipePlants()` (`sim.js:4889`): `life = false`, all three `_needSeed*` off, full grow/classify/stats | claim | **free** | `life = false`; life gone; **no extinction ledger entry per lineage** | **y** (asked once per page via `frontdoor.js:185–196`, then unasked — EX-G01) | **y — total** | **RETIRE** (DIR-D179 A-9) |
| B7 | **New planet** — `index.html:378` (`data-danger`) | `frontdoor.js:185–196` → `input.js:74` | `restart({seed: random})` → new `Planet` | none (new-world control: no claim needed, AB-05) | free | **replaces the current planet object** | **y on the first use** (asked first, once per page); **y unasked on every later tap** (EX-G01) | **y — replaces the world** | **keep separate** — a new-world control, kept with its existing confirmation (DIR-D180 note; DIR-D181) |
| B8 | **Reset to Earth-like** — `index.html:375` (`data-confirm`) | `input.js:75` | `restart({...DEFAULTS, seed: planet.p.seed})` | none | free | replaces the planet | **n** (armed) | **y — replaces the world** | **keep separate** |
| B9 | **New barren planet** — `index.html:376` (`data-confirm`) | `input.js:76` | `restart({seed: random, ocean: 0, geo: 0})` **then `planet.wipePlants()`** | none | free | replaces the planet; life off | **n** (armed) | **y — by construction** | **keep separate** (Owner's ruling) — note it calls the retiring `wipePlants` internally |
| B10 | **New solar system** — `index.html:378` (`data-danger`) | `frontdoor.js:185–196` → `powers.js:26` | `makeSystem(random)`; `switchTo` | none (new-world control: no claim needed, AB-05) | free | replaces the whole `system` | **y on the first use** (asked first, once per page); **y unasked on every later tap** (EX-G01) | **y — replaces everything** | **keep separate** |
| B11 | **New game / start screen** — `window.__newGame` (`input.js:79`) | `input.js:79` | `makeSystem` / `makeCustom`; `switchTo`; optional mode toggle | none | free | replaces `system` | **y** | **y** | **keep separate** |
| B12 | **Geological pace buttons** — `#geoRow`, `input.js:65` | `input.js:65` | `planet.p.geo = n` | claim | free | `p.geo` saved | **y** | n (changes the *rate*, not the state) | **keep separate** (a clock setting, not an effect) |

### C. Sheets and views

| # | Entry | Handler | Mutation | Gate | Cost | Persist | 1st tap | Ext. | Disposition |
|---|---|---|---|---|---|---|---|---|---|
| C1 | **Artifact remove button** (selection box) — `mapui.js:34` | `mapui.js:34` | `p.artifacts.splice(i,1)` + `p.rebuildArtifacts()` | artifact must be **selected** (Inspect tap within 3.2 cells, `mapui.js:44–53`) | free | `artifacts[]` | **y** | n | **keep separate / migrate**: this is the **identity-targeted** removal A-10 preserves; A14's proximity removal is the one to reconcile |
| C2 | **Artifact flip** (up/down, e.g. heater↔cooler) — `mapui.js:35` | `mapui.js:35` | `a.type = t`; `rebuildArtifacts()` | selected artifact; a `PAIR` type (`mapui.js` `PAIR`) | free (same slot) | `artifacts[]` | **y** | n | **migrate** (as two questions, not a flip) |
| C3 | **Gift to a town** — `ui.js:187` → `places.js:33` | `places.js:33` | `planet.gift(id, kind)` (`sim.js:4726`); on refusal the cost is refunded (`places.js:34`) | unlock `gift` (300); a **town id** in the chip | **use 30 / 40 / 20** (`GIFTS`, `places.js:32`) | settlement `events` (capped 12), `log_` | **y** | n (by design "nothing acts inside a fight") | **keep separate** (its own deliberate act; not in Experiments §2) |
| C4 | **Close-up: Intervene** — `closeview.js:190` | `closeview.js:790` | `Patch.intervene(selected)`: writes `sp.cover[k]` on the planet for every pending animal, writes a watched brain into the lineage (`chosen.sp.brain`), applies pending ideas through `P.teach`, replays predation stories in order | a selected agent in an open close-up | free | **ledger `intervene` entry** (`closeup.js:836`); cover, brains, skills | **y** | n (cover shifts; no lineage removal) | **keep separate** (A-10: stays its own deliberate act) |
| C5 | **Close-up: gift** — `closeview.js:192` | `closeview.js:192` → `patch.gift(a, kind)` | as C3 but on the watched agent's people | as C4; `gift` unlock | as C3 | as C3 + patch note | **y** | n | **keep separate** |
| C6 | **Close-up: begin a custom** — `closeview.js:193` | `closeview.js:193` | `planet.inventCustom(sp)` (`sim.js:2303`) | Language skill; one per year (`sp.customAsked`) | free | culture/custom on the people | **y** | n | **keep separate** |
| C7 | **Close-up: teach / answer** — `closeview.js:196–199` | `closeview.js:196` | `planet.teach(spId, skillId, mode)` (`sim.js:3326`) | a selected agent with a people | free | skill progress; `log_`; **research progress preserved across project change** (SIM-FIX-001A) | **y** | n | **keep separate** (A-10) |
| C8 | **Close-up: follow a life** — `closeview.js:191` | `closeview.js:191` | `Lives.follow` / `Lives.asFolk` | a selected folk agent | free | life record | **y** (creates a followed life) | n | **keep separate** |
| C9 | **Answer a person of note** — `ui.js:183` | `ui.js:183` → `Persons.heard` | eases that person's fear | a `[data-panswer]` chip with an open conversation | free | person state | **y** | n | **keep separate** |
| C10 | **Inspire a home style** — `ui.js:191` (`inspire:`) | `ui.js:191` → `inspireHomes(l, id)` | sparks a building way already within reach | organism card, homes tab | free | building style on the town | **y** | n | **keep separate** — its own action, not an Experiment (DIR-D181) |
| C11 | **Mark a line** — `ui.js:192` (`mark`) | `ui.js:192` | `planet.markLine = {id, name, year, geo}` | organism card of a lineage | free | **display-only field; no simulation code reads it** (AUDIT-LEDGER note) | **y** (but display-only) | n | **keep separate** |
| C12 | **Cells: Release** — `cells.js:469` | `cells.js:469` → `found()` (`cells.js:475`) | founds a lineage near the tile from the player's colony | colony goal reached (`COLONY_GOAL`); a viable kingdom (`kingdomOf`) | free | new lineage; `note('Released onto the planet: …')` (`cells.js:528`) | **y** | n | **keep separate** (A-10) |

### D. Entry points that are not world actions (listed so the inventory is provably complete)

**Global gate above B4–B9:** a click-time listener (`input.js:90`) blocks `#tools, #geoRow, #seedall, #primordial, #wipe, #waterup, #waterdn, #dparts, #dtype, #dking, #dgo, #newp, #earth, #barren` on an unclaimed planet and says so. It does **not** list `#newsys` (B10) or the start-screen controls (B11), which is consistent with those replacing the world rather than changing one. Claim (B1) is therefore a precondition of B4–B9 as well as of A2–A15.

| # | Entry | Why it is not a mutation |
|---|---|---|
| D1 | Play / Pause, speed (x1/x4/x16/x64), `input.js:61–64` | clock only; the world advances on its own |
| D2 | View switching, Find, breadcrumbs (`input.js:77`, `view.js`) | presentation |
| D3 | Ask a person, Why?, Chronicle, Technology, legend, minimap, Lab, Goals, Story | read-only over the planet (`story.js`, `insight.js`, `lab.js` on copies) |
| D4 | Save / Load / Autosave / Export / Import (`saves.js`, `powers.js:12–17`) | persistence, not world state |
| D5 | Designer **preview** and cost readout (`powers.js:139–144`) | pure display; no effect call |
| D6 | Creative-mode toggle, power-tree **unlock purchase** (`powers.js:75`) | spends energy, adds an unlock; does not touch the planet |

---

## 2. Disposition summary

| Disposition | Rows |
|---|---|
| **retire** — Owner (DIR-D179 A-9) | A10 Kill species · B5 First cells only · B6 Wipe out all life |
| **retire** — Director (DIR-D180 ruling 3) | A14 Remove artifact by proximity |
| **migrate** into Experiments §2 | A2–A8, A11–A13, A15, **B2, B3** (Reshape, planet-wide), C2 |
| **keep separate** | A1 Inspect · B1 Claim · **B4 Earth-like plants** (new-world choices only) · B7–B11 new/barren/system/game · B12 pace · C1 artifact identity removal · C3–C9, C11, C12 |
| **keep separate** — DIR-D181 | C10 Inspire a home style (its own action, not an Experiment) |

Counts by row (38 rows in A–C): **retire 4**, **migrate 14**, **keep separate 20**, **defer 0**. No disposition is now open.

**Rulings applied (v2, DIR-D180):**

1. **B2/B3 water level → migrate**, as one Reshape experiment ("What if the seas rose / fell?") with a **planet-wide footprint** and the existing magnitude (±0.02 per tap).
2. **B4 Earth-like plants → keep separate**, as a **bulk replacement** belonging to the **new-world choices only**; it must not be reachable inside a running world.
3. **A14 proximity removal → retire.** Removal targets the **selected artifact by identity**, as C1 (`mapui.js:34`) does. `removeArtifactNear` then has no player surface.
4. **B7 New planet** stays separate with its **existing confirmation**.
5. **E-10's runtime crawl stays on the E-10 list** for the implementation — it is not discharged by this document.

**Rulings applied (v3, DIR-D181):**

6. **AB-01 corrected under EX-G01.** `data-danger` **does** ask (`frontdoor.js:185–196`), once per page; later taps act unasked. A10, B6, B7 and B10 are reworded accordingly. The v2 reading ("a label, not a guard") was wrong and is kept in the revision chain, not deleted.
7. **C10 Inspire a home style → keep separate.** Its own action, not an Experiment. This closes the last `defer`.
8. **AB-05 noted as designed**: new-world controls need no claim; they keep the persistent guard.
9. **AB-06 resolved**: the file is `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md`.

**The three rows that most need the Director's eye, and why:**

1. **B6 "Wipe out all life" asks once, then stops asking.** `data-danger` is a real guard (`frontdoor.js:185–196`) but a **one-shot** one: after the first confirm, `data-danger` is cleared in a 0 ms timeout, so every later tap acts unasked for the rest of the page's life (EX-G01). A10, B7 and B10 share that shape. Retiring A10 and B6 removes two of the four; **B7 and B10 are kept**, so their unasked-after-first-use behaviour remains in the product and is the thing to carry forward as a known property, not a defect this document fixes.
2. **A15 designer displacement is a hidden extinction.** At `MAX_SPECIES = 14` setting a plant down can remove the least-share lineage with `noteExtinction(..., 'design', {cap: MAX_SPECIES})`. A-9 keeps this but requires disclosure; the preview must name the lineage that will go.
3. **B5 "First cells only" and B6 remove life without per-lineage extinction records**, unlike A10, which does write them. Whatever is retained or rebuilt must not leave the ledger claiming a lineage still lives.

---

## 3. Questions raised in v1, and their rulings

All three v1 questions are answered by DIR-D180 and are closed here. Kept, not deleted, so the change of disposition stays auditable.

| v1 question | Ruling | Effect on this document |
|---|---|---|
| 1. Water level (B2/B3) — migrate or keep as its own control? | Migrate: a Reshape experiment, planet-wide footprint, existing magnitude | B2, B3 now `migrate`; the summary counts move accordingly |
| 2. Earth-like plants (B4) — new-world choice, Introduce experiment, or retired? | Bulk replacement → **new-world choices only** | B4 now `keep separate`, explicitly not reachable inside a running world |
| 3. Two artifact-removal paths (A14 proximity vs C1 identity) | Proximity removal retired; identity only | A14 now `retire`; C1 becomes the single removal path |

**v3 additions (DIR-D181).** These were raised after v2 and are closed here.

| Raised | Ruling | Effect on this document |
|---|---|---|
| AB-01: is `data-danger` a guard at all? | It asks, once per page (`frontdoor.js:185–196`); later taps act unasked (EX-G01) | AB-01 reworded; rows A10, B6, B7, B10 reworded in their first-tap column |
| C10 inspire a home style | Its own separate action, not an Experiment | C10 now `keep separate`; no `defer` rows remain |
| AB-05: new-world controls outside the claim gate | Correct as designed; no claim needed, persistent guard kept | AB-05 noted, not a finding against the design |
| AB-06: which file is `branch-table.md`? | `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md` | AB-06 resolved |

**Nothing is open.** Every row now carries a settled disposition.

## 4. Provenance and limitations

- **Pin:** `bad45ff` on `main`. Line numbers are exact at that commit and will drift.
- **Executions:** none of the browser surfaces above were driven. One read-only Node run confirmed that **`sp.pop` exists only on animal lineages** (`sim.js:3842–3862`, animals only) and is also written on a people-split (`sim.js:2613`); plants and fungi carry `share` but no `pop`. That run is also the basis of the `sp.pop` note in `ABACUS-HA3-01-REDERIVATION.md`.
- **Not claimed:** that this list is exhaustive by fiat. It was built by reading every `data-tool`, `data-need`, `data-confirm`, `data-danger`, `data-gift`, `data-teach`, `data-intervene` and `data-ask` handler plus the world controls in `input.js`/`powers.js`, and by following each to its effect function. A runtime crawl (E-10's second half) is still required, and this file is not a substitute for it.
- **Not acceptance:** no row here is accepted, merged or closed. E-10 is a test yet to be written; this is its input list.
- **Runtime crawl:** not run. It stays on the E-10 list for the implementation (DIR-D180). This document is the *source-side* half of E-10 and claims nothing about what a browser actually reaches.

### Provenance header

| Field | Value |
|---|---|
| Commands run | `grep -n` / `sed -n` / `git show` over the tree at `bad45ff`; one Node one-liner: `require('./sim.js')` → `new Planet({seed:1})` → `runYears(3)` → print `pop` per lineage (this produced AB-04) |
| App SHA | `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`) |
| Harness SHA | none — no test harness was used |
| Runtime | Node `v24.22.0` (the bot's bundled Node — `node` is not on PATH in this shell); OS Windows, tree at `C:/Users/Brendan/.abacusai-bot/session-home/spore2`. **Note:** the qualified Linux runtime is `24.23.0` and was **not** used here; this is a documentation pass, not a suite run. |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
| Evidence class | source inspection + one read-only execution; **no browser run** |

### v1 → v2 commit chain

| Revision | Commit | What it holds |
|---|---|---|
| v1 | `87718b456411ff9d81b257188e49d5a1ed72d7ad` | first inventory; three dispositions marked `defer` |
| v2 | `dada9706c2033c591414cafb8bc83a6f9820ec2b` | DIR-D180 rulings applied to A14, B2, B3, B4; findings register AB-01…AB-06 added |
| v2.1 | `58bdd763b6d2a82744ee67cde0aba31b664ee380` | provenance-header runtime corrected to Node v24.22.0; attached as the A-10 appendix in place of v1 (DIR-D181) |
| v3 | *(this commit — see the push report)* | DIR-D181: AB-01 reworded under EX-G01 (A10, B6, B7, B10); C10 → keep separate; AB-05 noted; AB-06 resolved |
