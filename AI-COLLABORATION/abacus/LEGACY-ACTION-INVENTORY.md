# LEGACY-ACTION-INVENTORY — every player-reachable world-changing action (EX-F10 appendix)

**Author:** AbacusAI Bot (evidence and documentation steward). **Revision:** v4 + Amendment A errata. **Date:** 2026-12-05. **Scope: 73 rows** — A 15 · B 12 · C 14 · D 9 · E 23.
**Canonical pin:** `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`, WHY-SUBJECT r3, DIR-D174). Every `file:line` below is read at that commit.

> **Revision note (v1 → v2 → v3 → v4).** **v4 (this revision)** applies GPT-6.2's EX-I01 corrections, its EX-I02 additions and DIR-D184 (the sliders): A9 first tap, A14 radius, B2/B3 form and clamp, B4 bulk removal, B7–B9 claim gate, C10 cost 30, C1 to `migrate`; 20 World-settings slider rows plus mark/goals/lab added as section E; D restructured into *other authority and non-effect surfaces* with D2 and D4 split. Row count 45 → **73** (corrected from an earlier 72 in this line, INV-N09; the rows themselves were always 73). The per-item detail is in `CHANGES-v3-to-v4.md` on this branch. **v3** v1 (`87718b4`) holds the original `defer` dispositions for water level, Earth-like plants and proximity removal. v2 (`dada970`, corrected `58bdd76`) applied DIR-D180 and attached as the A-10 appendix in place of v1 (DIR-D181). **v3 (this commit)** applies DIR-D181: AB-01 reworded under EX-G01, C10 kept separate, AB-05 noted, AB-06 resolved. No `file:line` changed in v3; the only substantive change is AB-01, whose v2 wording ("`data-danger` is a label, not a guard") **was wrong** and is kept visible here rather than deleted. Per the standing evidence rules, the superseded reading stays beside the new one.

**Findings register (stable IDs).** AB-01 *(corrected under EX-G01, DIR-D181; **successor: DANGER-GUARD-001 `f51906c`, merged `2fa2022`** — confirmation is no longer single-use on the two controls it covers, INV-E02/AB-14)* — at `bad45ff`, `data-danger` **did** ask: `frontdoor.js:185–196` intercepts the click in the capture phase and shows a real Cancel before acting. **But it asks only once per page:** on confirm it sets `b.dataset.danger = 'asked'` and clears it in `setTimeout(…, 0)`, so any later tap on that button acts **unasked** for the rest of the page's life. Kill species, Wipe out all life, New planet and New solar system are therefore **asked on the first use and unasked afterwards**. `data-confirm` (`index.html:433–438`) is a separate, different guard: it arms for four seconds and covers a different set of buttons. AB-02 Designer displacement at `MAX_SPECIES = 14` is a hidden extinction, disclosed nowhere. AB-03 First cells only and Wipe out all life remove life with **no per-lineage extinction record**, unlike Kill species. AB-04 `sp.pop` exists on animal lineages only (`sim.js:3842–3862`; also split at `sim.js:2613`); plants and fungi carry `share` but no `pop`. AB-05 The claim gate (`input.js:90`) does not cover `#newsys` or the start-screen controls — correct as designed: new-world controls need no claim; they keep the persistent guard (DIR-D181). **v4 additions:** AB-17 *(errata INV-E01: the history requirement this finding was measured against is withdrawn — see §2a; the observation itself stands)* `Planet.set` (`sim.js:1346–1358`) writes no history entry for any slider, so DIR-D184's third clause is new behaviour, not current behaviour. AB-18 *(successor: BATTLE-WATCH-PURITY-001 `a13933d`, GPT-approved, merged `ad2db99` — playback is now pure; the `bad45ff` observation below is kept as history, INV-E02)* `watchFight`/`battleDone` (`places.js:55–66`) **did** write `planet.battles` and a town `events` entry at `bad45ff`, so "watching changes nothing" had to mean *the outcome*, not *the bytes*. AB-19 `ensurePlanet` (`game.js:28–34`) constructs a `Planet` on first visit: selecting an unexplored body is a creation event, unclaimed and unconfirmed. AB-06 *(resolved, DIR-D181)* The file meant by `branch-table.md` is `research/branch-map-001:AI-COLLABORATION/research/BRANCH-MAP-001/README.md`. It exists on no branch reachable from `main` or `director/claude-001-induction`, which is why it could not be found by name.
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
| A9 | **Move plants** — `index.html:290` | `powers.js:100` | **two taps, the first one mutating:** `grabPlants(k)` (`sim.js:4677–4695`) walks the 3×3 neighbourhood, takes `cover[x] * 0.8` into the list and leaves `cover[x] *= 0.2`; then `dropPlants(k, list)` (`sim.js:4697`) raises `cover[k]` at the destination | unlock `moveplants`; claim; plants at source | unlock 200 · free | cover arrays; `carry` is local UI state, **not saved** | **y** — the pickup removes 80% of the plant cover across nine cells (EX-I01) | n | **migrate** (one Apply, route) |
| A10 | **Kill species** — `index.html:291` (`data-danger`) | `powers.js:101` | `killLineageAt(k)` (`sim.js:4710`): removes the top plant lineage **and every descendant**, `recordDeath` each, `extinct += n` | unlock `kill`; claim; a plant with `cover > 0.02` at the cell | unlock **1000** · free | lineage ids removed; `extinct` counter; `noteExtinction` + `recordDeath` ledger entries; `note()` event | **y** (asked once per page, then unasked — EX-G01) | **y — direct, by design** | **RETIRE** (DIR-D179 A-9) |
| A11 | **Send an omen** — `index.html:292` | `powers.js:94–96` | `Omens.omen(P, st, kind)` | unlock `omen`; claim; a town within 3 cells (`townNear`) | unlock 150 · **use 40** (`OMEN_COST`) | belief/mood on the people; `say()` message | **y** | n | **migrate** (Signal) |
| A12 | **Send a dream** — `index.html:293` | `powers.js:94–96` | `Omens.dream(P, st, kind)` | unlock `dream`; claim; a town within 3 cells | unlock 250 · **use 60** (`DREAM_COST`) | leader wants/goals | **y** | n | **migrate** (Signal) |
| A13 | **Place artifact** — `index.html:294` + `#arttype` `index.html:299` | `powers.js:90–93` | `P.addArtifact(type, k)` (`sim.js:4786`) → `rebuildArtifacts()` (`sim.js:4811`); per-type effects then act each step/year | `ARTNEED` per type (`powers.js:51`) = one of `heat gas mut rep shield collect mood`; claim; **slot budget** `slots()` (`powers.js:57`) | unlock per type (200–1000) · **slots, not energy** | `artifacts[]` saved; `P.markArt`-style display field exists (`powers.js` header note) | **y** | n | **migrate** (Reshape/Introduce/Signal by type) |
| A14 | **Remove artifact** (tool) — `index.html:295` | `powers.js:102` | `P.removeArtifactNear(k)` (`sim.js:4792–4806`): nearest artifact within **squared distance 30**, i.e. `√30 ≈ 5.5` cells | claim | free | `artifacts[]`; `rebuildArtifacts()` | **y** | n | **RETIRE** — removal targets the selected artifact by identity (C1), not by proximity (DIR-D180 ruling 3) |
| A15 | **Set it down** (designer place) — `index.html:333` (`#dgo`) | `powers.js:104–105` | `designAt` / `designAnimalAt` / `designFungusAt` (`sim.js:4845`, `:4031`, `:4380`) | unlock `design`; claim; **land** for plants; designer validity (`plantCheck` etc.) | unlock **300** · **use 50** (`DESIGN_COST`) | new lineage object; `log_` entry | **y** | **y — indirect:** at `MAX_SPECIES = 14` (`sim.js:784`) the new plant **displaces the least-share lineage** (`sim.js:4857–4866`: `noteExtinction(… 'design', {cap: MAX_SPECIES})`, `recordDeath`, `extinct++`) | **migrate**, with the **displacement disclosed** in preview and confirmation (A-9/A-10) |

**Claim is not in the tool bar but gates all of A2–A15:** see B1.

### B. World and system controls (outside the map tools)

| # | Entry | Handler | Mutation | Gate | Cost | Persist | 1st tap | Ext. | Disposition |
|---|---|---|---|---|---|---|---|---|---|
| B1 | **Claim this world** — legend card, `input.js:86` | `input.js:86` | `system.bodies[sel].claimed = true`; `ensurePlanet()` | none (any unclaimed body in the system view) | **use 1500** (`CLAIM_COST`, `powers.js:52`) | `claimed` in the game save (`snapshotGame`) | **y** | n | **keep separate** (a new-world/precondition act, not an effect on a living world) |
| B2 | **Raise water** — `index.html:315` | `powers.js:113` → `powers.js:112` | `planet.set('ocean', p.ocean + 0.02)` (`powers.js:112` → `sim.js:1346`), **clamped to 0–1** → `setSeaLevel()`; `classify()` | unlock `water`; claim | unlock **150** · free per tap | `p.ocean`, sea level, `elev` reclassification | **y** | n (floods habitat; does not remove lineages) | **migrate** (Reshape, **planet-wide** footprint: "What if the seas rose?") |
| B3 | **Lower water** — `index.html:314` | as B2, `p.ocean − 0.02`, clamped 0–1 | as B2 | as B2 | as B2 | as B2 | **y** | n | **migrate** (Reshape, planet-wide: "What if the seas fell?") |
| B4 | **Earth-like plants** — `index.html:321` (`data-confirm`) | `input.js:67` | `planet.seedAll()` (`sim.js:4878–4887`) → `foundFlora`/`foundFungi`/`foundAnimals`, then a full grow/classify/stats pass | claim | **free** | **bulk removal of every existing lineage in all three kingdoms** (`species`, `fungi`, `animals` replaced wholesale); `life = true` | **n** (first tap arms; second tap within 4 s acts — `index.html:433–438`) | n (replaces life; does not create an extinction record) | **keep separate** — a **bulk replacement**, so it belongs with the **new-world choices only** and must not be reachable inside a running world (DIR-D180 ruling 2) |
| B5 | **First cells only** — `index.html:322` (`data-confirm`) | `input.js:69` | `planet.primordial()` (`sim.js:4901`): clears `settlements`, `species`, `fungi`, `animals`, then regrows from cells | claim | **free** | **removes every town and lineage object without an extinction record** | **n** (armed) | **y — removes all settled peoples** | **RETIRE** (DIR-D179 A-9) |
| B6 | **Wipe out all life** — `index.html:324` (`data-danger`, inside the Danger block) | `input.js:68` | `planet.wipePlants()` (`sim.js:4889`): `life = false`, all three `_needSeed*` off, full grow/classify/stats | claim | **free** | `life = false`; life gone; **no extinction ledger entry per lineage** | **y** (asked once per page via `frontdoor.js:185–196`, then unasked — EX-G01) | **y — total** | **RETIRE** (DIR-D179 A-9) |
| B7 | **New planet** — `index.html:378` (`data-danger`) | `frontdoor.js:185–196` → `input.js:74` | `restart({seed: random})` → new `Planet` | **claim** — inside the `input.js:90` gate (EX-I01) | free | **replaces the current planet object** | **y on the first use** (asked first, once per page); **y unasked on every later tap** (EX-G01) | **y — replaces the world** | **keep separate** — a new-world control, kept with its existing confirmation (DIR-D180 note; DIR-D181) |
| B8 | **Reset to Earth-like** — `index.html:375` (`data-confirm`) | `input.js:75` | `restart({...DEFAULTS, seed: planet.p.seed})` | **claim** — inside the `input.js:90` gate (EX-I01) | free | replaces the planet | **n** (armed) | **y — replaces the world** | **keep separate** |
| B9 | **New barren planet** — `index.html:376` (`data-confirm`) | `input.js:76` | `restart({seed: random, ocean: 0, geo: 0})` **then `planet.wipePlants()`** | **claim** — inside the `input.js:90` gate (EX-I01) | free | replaces the planet; life off | **n** (armed) | **y — by construction** | **keep separate** (Owner's ruling) — note it calls the retiring `wipePlants` internally |
| B10 | **New solar system** — `index.html:378` (`data-danger`) | `frontdoor.js:185–196` → `powers.js:26` | `makeSystem(random)`; `switchTo` | none (new-world control: no claim needed, AB-05) | free | replaces the whole `system` | **y on the first use** (asked first, once per page); **y unasked on every later tap** (EX-G01) | **y — replaces everything** | **keep separate** |
| B11 | **New game / start screen** — `window.__newGame` (`input.js:79`) | `input.js:79` | `makeSystem` / `makeCustom`; `switchTo`; optional mode toggle | none | free | replaces `system` | **y** | **y** | **keep separate** |
| B12 | **Geological pace buttons** — `#geoRow`, `input.js:65` | `input.js:65` | `planet.p.geo = n` | claim | free | `p.geo` saved | **y** | n (changes the *rate*, not the state) | **keep separate** (a clock setting, not an effect) |

### C. Sheets and views

| # | Entry | Handler | Mutation | Gate | Cost | Persist | 1st tap | Ext. | Disposition |
|---|---|---|---|---|---|---|---|---|---|
| C1 | **Artifact remove button** (selection box) — `mapui.js:34` | `mapui.js:34` | `p.artifacts.splice(i,1)` + `p.rebuildArtifacts()` | artifact must be **selected** (Inspect tap within 3.2 cells, `mapui.js:44–53`) | free | `artifacts[]` | **y** | n | **migrate** — the identity-targeted removal A-10 keeps; with A14 retired this is the **only** removal path (DIR-D180 ruling 3) |
| C2 | **Artifact flip** (up/down, e.g. heater↔cooler) — `mapui.js:35` | `mapui.js:35` | `a.type = t`; `rebuildArtifacts()` | selected artifact; a `PAIR` type (`mapui.js` `PAIR`) | free (same slot) | `artifacts[]` | **y** | n | **migrate** (as two questions, not a flip) |
| C3 | **Gift to a town** — `ui.js:187` → `places.js:33` | `places.js:33` | `planet.gift(id, kind)` (`sim.js:4726`); on refusal the cost is refunded (`places.js:34`) | unlock `gift` (300); a **town id** in the chip | **use 30 / 40 / 20** (`GIFTS`, `places.js:32`) | settlement `events` (capped 12), `log_` | **y** | n (by design "nothing acts inside a fight") | **keep separate** (its own deliberate act; not in Experiments §2) |
| C4 | **Close-up: Intervene** — `closeview.js:190` | `closeview.js:790` | `Patch.intervene(selected)`: writes `sp.cover[k]` on the planet for every pending animal, writes a watched brain into the lineage (`chosen.sp.brain`), applies pending ideas through `P.teach`, replays predation stories in order | a selected agent in an open close-up | free | **ledger `intervene` entry** (`closeup.js:836`); cover, brains, skills | **y** | n (cover shifts; no lineage removal) | **keep separate** (A-10: stays its own deliberate act) |
| C5 | **Close-up: gift** — `closeview.js:192` | `closeview.js:192` → `patch.gift(a, kind)` | as C3 but on the watched agent's people | as C4; `gift` unlock | as C3 | as C3 + patch note | **y** | n | **keep separate** |
| C6 | **Close-up: begin a custom** — `closeview.js:193` | `closeview.js:193` | `planet.inventCustom(sp)` (`sim.js:2303`) | Language skill; one per year (`sp.customAsked`) | free | culture/custom on the people | **y** | n | **keep separate** |
| C7 | **Close-up: teach / answer** — `closeview.js:196–199` | `closeview.js:196` | `planet.teach(spId, skillId, mode)` (`sim.js:3326`) | a selected agent with a people | free | skill progress; `log_`; **research progress preserved across project change** (SIM-FIX-001A) | **y** | n | **keep separate** (A-10) |
| C8 | **Close-up: follow a life** — `closeview.js:191` | `closeview.js:191` | `Lives.follow` / `Lives.asFolk` | a selected folk agent | free | life record | **y** (creates a followed life) | n | **keep separate** |
| C9 | **Answer a person of note** — `ui.js:183` | `ui.js:183` → `Persons.heard` | eases that person's fear | a `[data-panswer]` chip with an open conversation | free | person state | **y** | n | **keep separate** |
| C10 | **Inspire a home style** — `ui.js:191` (`inspire:`) | `ui.js:191` → `inspireHomes(l, id)` | sparks a building way already within reach | organism card, homes tab | **use 30** (`places.js:48`; refunded on refusal) | building style on the town | **y** | n | **keep separate** — its own action, not an Experiment (DIR-D181) |
| C11 | **Mark a line** — `ui.js:192` (`mark`) | `ui.js:192` | `planet.markLine = {id, name, year, geo}` | organism card of a lineage | free | **display-only field; no simulation code reads it** (AUDIT-LEDGER note) | **y** (but display-only) | n | **keep separate** |
| C12 | **Cells: Release** — `cells.js:469` | `cells.js:469` → `found()` (`cells.js:475`) | founds a lineage near the tile from the player's colony | colony goal reached (`COLONY_GOAL`); a viable kingdom (`kingdomOf`) | free | new lineage; `note('Released onto the planet: …')` (`cells.js:528`) | **y** | n | **keep separate** (A-10) |
| C13 | **Follow a child** — `ui.js:186` (`[data-lifechild]`) | `ui.js:186` → `Lives.followChild(planet, Lives.byId(…))` | creates a followed life from a child of the one you follow | a selected life with a child | free | life record | **y** | n | **keep separate** (a way of watching, not a way of changing) |
| C14 | **Watch a battle again** — `places.js:55–66` (`watchFight`) | `places.js:55` → `Battle.make`/`Battle.run` on copies; `battleDone` → `Battle.record`, `planet.battles.push`, town `events` | re-runs battles until one **matches the result the raid roll already decided**; then writes the record | a `[data-watch]` chip for a battle within 3 years (`places.js:50`) | free | `planet.battles`, town `events` — **it does write** (AB-18) | **y** (writes the record at the end) | n (the outcome was already decided) | **keep separate** |

### D. Other authority and non-effect surfaces

Two of these are not pure non-effects, and the Director asked for them to be split rather than filed under "presentation": navigating to a world **materialises** it (D2b), and importing a save **replaces** the running world (D4b). Both are listed here, not in A–C, because neither is a tap that changes the world you are looking at.

| # | Entry | What it is | Mutates? |
|---|---|---|---|
| D1 | Play / Pause, speed (x1/x4/x16/x64) — `input.js:61–64` | clock only; the world advances on its own | no |
| D2a | **Navigation** — view switching, Find, breadcrumbs (`input.js:77`, `view.js`) | presentation: what you look at | no |
| D2b | **Materialising a body** — `ensurePlanet` (`game.js:28–34`), reached from `switchTo` (`input.js:77`) and the claim path (`input.js:86`) | **builds a `Planet` object on first visit** from the body's parameters, with no claim and no confirmation (AB-19). From that moment the world exists and will be saved | **yes — creation.** No disposition: it is the precondition of every other row |
| D3 | Ask a person, Why?, Chronicle, Technology, legend, minimap, Story — `story.js`, `insight.js` | read-only over the planet | no |
| D3b | **Lab** — `lab.js` benchmark runs | runs on **copies**; `__labReport` is a readout | no |
| D4a | **Export** — `saves.js:512`, `:519`, `:556–566` | reads the world and downloads it; writes `window.__lastExport` and a `spore2:export` event | no (the world is unchanged) |
| D4b | **Import / Load** — `saves.js:512`, `:520`, `:571–640` | **replaces the running world**, through a recovery transaction: captures a recovery copy, holds the world, revalidates identity immediately before replacement, and can return `stale` or `failed` instead of replacing | **yes — replacement**, with a guard worth naming as deliberately stronger than the others |
| D5 | Designer **preview** and cost readout — `powers.js:139–144` | pure display; no effect call | no |
| D6 | Creative-mode toggle, power-tree **unlock purchase** — `powers.js:75` | spends energy, adds an unlock; does not touch the planet | no |

### E. World settings (a separate surface, DIR-D184)

The 20 sliders are declared as `SL` at `input.js:15–34` and rendered by `buildSliders` (`input.js:36–47`, listener `:44–46`, one `<input type="range">` per entry). Every one routes to `planet.set(key, v)` (`sim.js:1346`). All are `keep separate`: DIR-D184 makes them a **World settings surface**, not an Experiment.

**Family disposition:** `keep separate`. **Ocean (E1e) is a new-world parameter only** — DIR-D184 removes it from continuing worlds. **The history entry DIR-D184 asks for does not exist yet** (AB-17), so it is not claimed per row.

| # | Slider | Panel | Key | Setter effect | Cost | Disposition |
|---|---|---|---|---|---|---|
| E1a | Core heat | geo | `core` | `p.core`; recomputes `p.volcanism` (`sim.js:1358`), then `computeStats` | free | keep separate |
| E1b | Axial tilt | geo | `tilt` | `p.tilt` | free | keep separate |
| E1c | Day length | geo | `day` | `p.day`; `routeCurrents()` (`sim.js:1356`) | free | keep separate |
| E1d | Tidal locking | geo | `locked` | `p.locked` | free | keep separate |
| E1e | **Ocean cover** | geo | `ocean` | `p.ocean`; `setSeaLevel()`; `classify()` | free | **keep separate — new-world parameter only** (DIR-D184) |
| E1f | Highest peaks | geo | `relief` | `p.relief`; `setSeaLevel()` | free | keep separate |
| E1g | Cloud albedo | atmo | `cloudAlbedo` | `p.cloudAlbedo` | free | keep separate |
| E1h | Surface albedo | atmo | `surfaceAlbedo` | `p.surfaceAlbedo` | free | keep separate |
| E1i | Rainfall area | atmo | `rainArea` | `p.rainArea` | free | keep separate |
| E1j | Rainfall rate | atmo | `rainRate` | `p.rainRate` | free | keep separate |
| E1k | Air pressure | atmo | `pressure` | `p.pressure` | free | keep separate |
| E1l | Oxygen | atmo | `o2` | `p.o2` | free | keep separate |
| E1m | Carbon dioxide | atmo | `co2` | `p.co2` | free | keep separate |
| E1n | Methane | atmo | `ch4` | `p.ch4` | free | keep separate |
| E1o | Mutation rate | bio | `mutRate` | `p.mutRate` | free | keep separate |
| E1p | Reproduction rate | bio | `repRate` | `p.repRate` | free | keep separate |
| E1q | Sunlight | sky | `solar` | `p.solar` | free | keep separate |
| E1r | Orbit eccentricity | sky | `ecc` | `p.ecc` | free | keep separate |
| E1s | Moon size | sky | `moonMass` | `p.moonMass`; `computeTides()` (`sim.js:1357`) | free | keep separate |
| E1t | Moon distance | sky | `moonDist` | `p.moonDist`; `computeTides()` | free | keep separate |

**Also in this surface, and not sliders:**

| # | Entry | Handler | Mutation | Cost | Disposition |
|---|---|---|---|---|---|
| E2 | **Peoples' mark on the planet** — `frame.js:300–303` (`[data-mark]`) | `frame.js:302` | `P.markStrong = true`, or `delete P.markStrong` | free | keep separate (a simulation-strength setting, not a per-cell effect) |
| E3 | **Goals** — `goals.js:74–112` | `goals.js:74 check()`, `setOn` | `G.done[ms.id]`, `G.flags[…]`, `chip()` — goals.js says *"They never change the world"* | free | **non-effect**, listed for completeness |
| E4 | **Lab switch-offs** — `lab.js:81–83` (`SWITCH`) | `lab.js:81–83` | `PlanetSim.OFF.predators/fungi/trade`, `Disease.OFF.all`, `Campaign.OFF.all`, `Boats.OFF.war`, `Persons.OFF.all` | free | keep separate (on copies) |

**Global gate above B4–B9:** a click-time listener (`input.js:90`) blocks `#tools, #geoRow, #seedall, #primordial, #wipe, #waterup, #waterdn, #dparts, #dtype, #dking, #dgo, #newp, #earth, #barren` on an unclaimed planet and says so. It lists `#newp`, `#earth` and `#barren`, so **B7–B9 are claim-gated** (EX-I01). It does **not** list `#newsys` (B10), the start-screen controls (B11), or the sliders and `[data-mark]` in section E — consistent with those being a separate settings surface (DIR-D184) and with replacing the world rather than changing one (AB-05).

---

## 2. Disposition summary

| Disposition | Rows |
|---|---|
| **retire** — Owner (DIR-D179 A-9) | A10 Kill species · B5 First cells only · B6 Wipe out all life |
| **retire** — Director (DIR-D180 ruling 3) | A14 Remove artifact by proximity |
| **migrate** into Experiments §2 | A2–A8, **A9** (named explicitly per **INV-E05**), A11–A13, A15, **B2, B3** (Reshape, planet-wide), **C1**, C2 — **16 rows** (INV-N06) |
| **keep separate** | A1 Inspect · B1 Claim · **B4 Earth-like plants** (new-world choices only) · B7–B12 new/barren/system/game/pace · C3–C14 · the whole World-settings family **E** (E1a–E1t, E2, E4) |
| **defer** | ~~**E-family history entry only** (AB-17)~~ — **withdrawn by INV-E01**: the history-writing requirement was never authorized (DIR-D185/186). Kept visible, not deleted, because it was carried as a requirement until now. Not a row disposition either way |
| **non-effect** (no disposition) | D1, D2a, D3, D3b, D4a, D5, D6, E3 — **but see INV-E03**: D6 and E3 must not be treated as non-effects when evaluating composing-hold containment |

**Exact row counts (v4 + errata, INV-N06).** A **15** · B **12** · C **14** · D **9** · E **23** = **73 rows**. By disposition, **counted from the disposition cell of each row, not from this sentence**: **retire 4** (A10, B5, B6, A14) · **migrate 16** (A2, A3, A4, A5, A6, A7, A8, A9, A11, A12, A13, A15, B2, B3, C1, C2) · **keep separate 43** (A1, B1, B4, B7–B12, C3–C14, E1a–E1t, E2, E4) · **non-effect 1 row** (E3) · **presentation 1 row** (D2a) · **no disposition given 8 rows** (D1, D2b, D3, D3b, D4a, D4b, D5, D6). **4 + 16 + 43 + 1 + 1 + 8 = 73.**

**Correction recorded, not smoothed (INV-N06).** v4 stated *migrate 15* and *keep separate 45*, and a non-effect count of 9 that could not be reached from the rows. **Both totals were wrong and GPT was right to count 16.** The enumeration A2–A8, A9, A11–A13, A15, B2, B3, C1, C2 is exactly sixteen entries — no row was miscounted, my stated total was. The old 15 is kept in the revision chain. **A related error, found while recounting and not in GPT's errata:** the non-effect count of 9 added D2b and D4b "carrying a mutation note", but D2b and D4b are *rows with a mutation*, so they were never non-effects; and D1, D3, D3b, D4a and D5 were never counted at all. The 8 rows above are the rows whose disposition cell carries no disposition — a fact about the table, not a finding about those rows.

**Correction (INV-N09).** The figures above were still one out after INV-N06: keep separate is **43**, not 44, and no-disposition is **8**, not 7. The cause is worth naming, because it is the same trap twice. A recount that reads *every* line beginning with a row ID also picks up the C10 line in §3, which is a ruling summary, not a row — so C10 was counted as keep-separate **twice** (44 instead of 43) while the 8 genuinely undecided rows were written down as 7. The counts in this paragraph were taken over the **74 table lines only** — A 15, B 12, C 14, D 9, E 23 plus one line in §3 that is not a row — and they now sum to 73 exactly. **The two totals in this sentence are the arithmetic, not a restatement of my earlier prose.**

**Rulings applied (v4, DIR-D184 and EX-I01/EX-I02):**

1. **The sliders are a separate World settings surface** (section E), not Experiments.
2. **Ocean cover (E1e) leaves continuing worlds** and stays a **new-world parameter**.
3. ~~**Other slider changes write a history entry**~~ — *withdrawn by **INV-E01***: not authorized (DIR-D185/186). Recorded at `bad45ff` as absent (AB-17); no build requirement follows.
4. A9 first tap is mutating; A14's radius is `√30`; B2/B3 are current ±0.02 clamped 0–1; B4 is a bulk removal; B7–B9 are claim-gated; C10 costs 30; C1 is the surviving removal path.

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

## 2a. Amendment A — GPT-6.2 binding errata INV-E01…E05

**Source:** `AI-COLLABORATION/director/CLAUDE-001/relayed/GPT-6.2-DIR-D196-INV-ERRATA-VERBATIM-2026-12-05.md`, added at `director/claude-001-induction@e55ba6f` (commit `471984b`). Relay of GPT-6.2's response to DIR-D196, 2026-12-05 13:49 CST.
**Binding.** These five corrections come from the EXPERIMENT-001 freeze approval (DIR-D188–190) and are **binding on this appendix**. They were restated verbatim by GPT after the original text was found missing from the repository (DIR-D196); the DIR-D188–190 archive does not contain them, and that gap is recorded here rather than papered over.

**How the text below was copied.** The five correction bodies are reproduced **exactly** as they appear in the archived file — same wording, same order, same bolding, no reflowing and no added punctuation. The verbatim span of the archived file is **911 bytes**, sha256 **`3d051793118b21a83d805ea6e79207f7a0d6bcc9b12fb98ff37e572d5806b7a7`**; the whole archived file is 35 lines, sha256 **`9b72f4331f7f860076de85bc951847cd606985f08ace63b96bb782a931e5f2be`**. Each body can be checked against the archive by hash. **Nothing in the five bodies was paraphrased, summarised or trimmed.**

### Verbatim errata for Amendment A

**INV-E01 — AB-17**

Remove the proposed slider history-writing requirement. As ruled in DIR-D185/186, this was not authorized. The Ocean cover removal and separate World settings disposition remain.

**INV-E02 — AB-18 and EX-G01**

Preserve the inventory's historical `bad45ff` source observations, but annotate the accepted successor fixes. Battle playback must be pure. Destructive confirmation is no longer single-use after DANGER-GUARD.

**INV-E03 — System authority**

E3 and D6 must not be classified as non-effects when evaluating composing-hold containment.

**INV-E04 — Migrated artifact changes**

C2's current flip operation changes the selected artifact's type in place and rebuilds derived artifact fields.

**INV-E05 — Final mapping**

The binding migration list must explicitly include A9 Move plants, which is present in the table but omitted from the disposition-summary enumeration.

### Reading the errata against this inventory — my notes, kept apart from the verbatim text

These are **not** GPT's words and carry no authority. They say what each erratum does to the table, so the Director can verify incorporation without re-reading the whole file.

| Erratum | What changes in this document | Where |
|---|---|---|
| **INV-E01** (AB-17) | The E-family `defer` row and ruling 3 above say a history entry is *required by DIR-D184*. Under INV-E01 that requirement is **withdrawn** — it was never authorized (DIR-D185/186). The Ocean-cover removal (E1e) and the separate World-settings disposition **stand**. | §2 defer row; §2 ruling 3; AB-17 |
| **INV-E02** (AB-18, EX-G01) | The `bad45ff` observations stay as history; they are **annotated with the accepted successor fixes**: battle playback is now pure (BATTLE-WATCH-PURITY, `ad2db99`), and destructive confirmation is **no longer single-use** after DANGER-GUARD (`2fa2022`). | AB-18, AB-01, §2 "three rows" note 1 |
| **INV-E03** (system authority) | **E3 and D6 must not be classified as non-effects** when evaluating composing-hold containment. The non-effect count of 9 in §2 therefore does not hold for that evaluation; the rows stay where they are, but the label is not available to them. | §2 non-effect row and count; D6; E3 |
| **INV-E04** (migrated artifact changes) | **C2's current flip** changes the selected artifact's **type in place** and **rebuilds derived artifact fields**. That is a stronger mutation than "flip" suggests and must travel with the migration. | C2 |
| **INV-E05** (final mapping) | The binding migration list must **explicitly include A9 Move plants**. A9 is in the table and in the §2 count, but the disposition-summary enumeration names A2–A8, A11–A13, A15 and omits it. **Corrected below.** | §2 migrate row |

**Status of this document after the errata:** still an appendix, still not a ruling. The freeze pin is the Director's to record, and only GPT-6.2 audits. Implementation stays deferred to M4 (DIR-D193). **M1 is unaffected.**

---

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
| **v4 (EX-I01/EX-I02, DIR-D184)** | GPT-6.2's seven corrections and six additions; sliders as their own surface | A9/A14/B2–B4/B7–B9/C1/C10 corrected; section E added; D split; AB-17–AB-19 recorded |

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
| Commands run (v1–v3) | `grep -n` / `sed -n` / `git show` over the tree at `bad45ff`; one Node one-liner (`require('./sim.js')` → `new Planet({seed:1})` → `runYears(3)` → print `pop` per lineage), which produced AB-04 |
| Commands run (v4) | `git show origin/main:<path>`, `sed -n`, `grep -n` over `bad45ff` for every EX-I01/EX-I02 citation; `grep -cE` by row ID for the counts; `sha256sum` on this file |
| App SHA | `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` (`main`) |
| Harness SHA | none — no test harness was used |
| Runtime | Node `v24.22.0` for the AB-04 execution (the bundled Node; `node` is not on PATH in this shell). Shell only for v4. OS Windows. **The qualified Linux runtime is `24.23.0` and was not used.** |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
| Evidence class | source inspection + one read-only execution (v1–v3); **source inspection only** in v4. No browser run, no suite run. |
| **This file's sha256** | **`c79ce98ed21025bf8a9825cd68cff045ea69f295c826486e9fb7e8d48550d195`** — 45,291 bytes, 303 lines, 73 inventory rows. **Stated exactly:** this is the hash of the file **with this one table row omitted**, because a hash cannot contain itself. |
| Not available when v4 was written | the GPT audit relay text (`git fetch` of `director/claude-001-induction` timed out) and `git push` (**authentication rejected**). v4 is built from the Director's relay of EX-I01/EX-I02 in the Owner's message; if the relay compressed an item, this file may miss it. |

### v1 → v4 commit chain

| Revision | Commit | What it holds |
|---|---|---|
| v1 | `87718b456411ff9d81b257188e49d5a1ed72d7ad` | first inventory; three dispositions marked `defer` |
| v2 | `dada9706c2033c591414cafb8bc83a6f9820ec2b` | DIR-D180 rulings applied to A14, B2, B3, B4; findings register AB-01…AB-06 added |
| v2.1 | `58bdd763b6d2a82744ee67cde0aba31b664ee380` | provenance-header runtime corrected to Node v24.22.0; attached as the A-10 appendix in place of v1 (DIR-D181) |
| v3 | `fe8272b8a883aa0bd30740d113fff0e6019edb44` | DIR-D181: AB-01 reworded under EX-G01 (A10, B6, B7, B10); C10 → keep separate; AB-05 noted; AB-06 resolved |
| **v4** | `97ffdfe` | EX-I01 corrections, EX-I02 additions, section E (World settings, DIR-D184), D split, AB-17…AB-19 |
| **v4 + Amendment A errata** | `4578a64` | **§2a added**: GPT-6.2's binding errata **INV-E01…E05** reproduced verbatim from `relayed/GPT-6.2-DIR-D196-INV-ERRATA-VERBATIM-2026-12-05.md` (`director/claude-001-induction@e55ba6f`, commit `471984b`), plus my separate notes on what each changes. INV-E01 withdraws the slider history requirement; INV-E05 adds **A9** to the migration enumeration; INV-E03 bars D6/E3 from the non-effect label under composing-hold containment |
| **v4 + errata, recounted** | *(this commit on `abacus/inventory-v4`)* | **INV-N06–N08**: migrate recounted from the rows — **16, not 15** (the stated total was wrong, the enumeration was right); keep-separate 44 and the unreachable non-effect 9 replaced with counts taken row by row; AB-01 and AB-18 carry their successor fixes wherever they appear, not only in §2a; header states 73 rows; digest regenerated. No disposition changed |
| **v4 + errata, recounted and re-summed** | *(this commit on `abacus/inventory-v4`)* | **INV-N09**: keep separate **43** (not 44 — C10's §3 ruling line was counted as a second row) and no-disposition **8** (not 7); the introduction's "45 → 72" corrected to **73**. Counts taken over the 74 table lines only; the arithmetic sums to 73 |
