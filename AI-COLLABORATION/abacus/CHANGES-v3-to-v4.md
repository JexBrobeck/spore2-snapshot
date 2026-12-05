# CHANGES-v3-to-v4 — inventory v4 build notes

**Author:** AbacusAI Bot. **Base:** `abacus/inventory-v4`, cut from inventory **v3** `fe8272b`. **Date:** 2026-12-05.
**Inputs:** GPT-6.2's appendix audit, `DIR-D181-THREE-PACKAGE-AUDIT-2026-12-05.md` (EX-I01 corrections, EX-I02 additions), and DIR-D184 (the sliders ruling).
**Scope note:** the audit relay itself could not be read — `git fetch` of `director/claude-001-induction` timed out and the push is failing authentication (see §Provenance). The EX-I01/EX-I02 items below are applied **from the Director's relay of them in the Owner's message**, not from the archived text. Anything the relay summarised, and the relay did summarise, may be incomplete; where an item could not be located in the source at `bad45ff` I say so rather than invent a file:line.

**v3 is kept.** Its file is unchanged on the parent commit `fe8272b`; v4 is a new branch and this notes file records every difference, so the two can be read against each other.

---

## 1. EX-I01 — corrections applied

| # | Correction | What the source actually shows | Where in v4 |
|---|---|---|---|
| 1 | **A9 is mutating** — `grabPlants` reduces source cover over 3×3 | Confirmed, and stronger than "reduces": `sim.js:4677–4695` runs a 3×3 neighbourhood (`dj, di ∈ −1…1`), `amt += sp.cover[x] * 0.8` and then **`sp.cover[x] *= 0.2`** — the pickup takes 80% of the cover in nine cells and leaves 20%. The "1st tap n" in v3/v2 was **wrong**: the first tap is a destructive write. | A9 row: first-tap **y**, mutation column states the 80% removal |
| 2 | **A14's threshold is squared distance 30** ("about 5.5 cells"), not 30 cells | Confirmed at `sim.js:4792–4806`: the loop keeps a best candidate while `bd = 30` and compares `d2`, so the radius is `√30 ≈ 5.48` cells. v2/v3 said "30 cells", which overstated the reach fivefold. | A14 row: radius corrected to `√30 ≈ 5.5` cells |
| 3 | **B2/B3 set ocean to current ±0.02, clamped 0–1** | `powers.js:112` computes `p.p.ocean + dir * 0.02`; the clamp is inside the setter path. v3 did not state either the relative form or the clamp. | B2/B3: "current ocean ±0.02, clamped 0–1" |
| 4 | **B4 is a bulk lineage removal** | `seedAll` (`sim.js:4878–4887`) calls `foundFlora`/`foundFungi`/`foundAnimals`, each of which replaces the lineage array. It is not "replace the plants" — it removes **all three kingdoms** and founds new ones. | B4: mutation column says bulk removal of `species`/`fungi`/`animals` |
| 5 | **B7–B9 sit behind the claim gate at `input.js:90`** | Confirmed: the listener's selector includes `#newp, #earth, #barren`. v3 had B7–B9 as "gate: none", which was **wrong** — they are gated like the tools. | B7, B8, B9: gate = claim (`input.js:90`), escaping only via that gate's absence for `#newsys` (AB-05) |
| 6 | **C10 costs 30** (`places.js:48`), refunded on refusal | Confirmed: `places.js:48` prints `Inspiring a people costs 30 energy`; `spend(30)` guards it and the refusal path returns before mutation. | C10: cost = **use 30**, not free |
| 7 | **C1 is identity removal, migrated** | v2 had C1 as "keep separate"; DIR-D180 ruling 3 made identity removal the *only* removal path and retired proximity (A14). Once A14 is retired, C1 is the surviving removal surface and belongs in Experiments as "end a lasting condition". | C1: disposition → **migrate** |

## 2. EX-I02 — additions

| New row | Surface | Entry | Handler / effect | Cost | Note |
|---|---|---|---|---|---|
| **E1** | World settings (20 sliders) | `input.js:15–34` (`SL`, declared across 20 array entries) and `input.js:36–47` (`buildSliders`; the `input` listener is `:44–46`), one `<input type="range">` per entry | `planet.set(key, v)` (`sim.js:1346`) | free | see §3 |
| **C13** | Follow a child | `ui.js:186` (`[data-lifechild]`) | `Lives.followChild(planet, Lives.byId(…))` | free | creates a followed life, like C8 |
| **C14** | Watch a battle again | `places.js:55–66` (`watchFight`) | `Battle.make`/`Battle.run` on a **copy**; `Battle.record` and `planet.battles.push` only on `battleDone` | free | replay, not a new result — but it **does** write `planet.battles` and the town's `events` at the end |
| **E2** | Peoples' mark on the planet | `frame.js:300–303` (`data-mark`) | `P.markStrong = true` / `delete P.markStrong` | free | a simulation strength setting, not a per-cell effect |
| **E3** | Goals | `goals.js:74–112` | `G.done[ms.id]`, `G.flags[…]`, `chip()` | free | goals.js says it itself: *"They never change the world"*; recorded as a non-effect surface |
| **E4** | Lab switch-offs | `lab.js:81–83` (`SWITCH`) | `PlanetSim.OFF.*`, `Disease.OFF.all`, `Campaign.OFF.all`, `Boats.OFF.war`, `Persons.OFF.all` | free | on copies, per lab.js's own comment |

**Sliders, one row per slider (E1a–E1t, 20 rows).** The list below is the declaration order in `input.js:14–34`; the panel order is `g-geo` (6), `g-atmo` (8), `g-bio` (2), `g-sky` (4). Note `moonDist` is **line 34** — one line outside the `14–33` span the relay's citation implies. I read all 20 entries from the array itself; the count is **20**.

`core, tilt, day, locked, ocean, relief` · `cloudAlbedo, surfaceAlbedo, rainArea, rainRate, pressure, o2, co2, ch4` · `mutRate, repRate` · `solar, ecc, moonMass, moonDist`

## 3. The sliders ruling (DIR-D184) and one contradiction to flag

The ruling: **the sliders are a separate World settings surface**; **ocean cover leaves continuing worlds and stays a new-world parameter**; **other slider changes write a history entry.**

The first two clauses are dispositions and are applied: E1 rows are `keep separate` and the family is named "World settings", and E1e (ocean) is marked *new-world parameter only — removed from continuing worlds*.

The third clause describes behaviour that **does not exist at `bad45ff`.** `Planet.set` (`sim.js:1346–1358`) writes `this.p[name] = value` and then, per key, `setSeaLevel()` / `routeCurrents()` / `computeTides()` / a `volcanism` clamp. Across the whole function there is **no** history, `log_` or ledger write. So "other slider changes write a history entry" is **new behaviour the ruling asks for**, not a description of the current code. Recorded as **AB-17**, `defer` — it belongs to the World-settings build, and the inventory must not imply it already happens.

**Also:** the ocean slider's own tooltip (`input.js:19`, the `ocean` entry) says the ocean *"moves by itself as ice forms"* — the sea level is already simulation-derived. Removing the slider from continuing worlds therefore changes how a player relates to a quantity that still moves. Worth one line in the build's limitations, not a blocker.

## 4. Section D restructured

D is now **"other authority and non-effect surfaces"**, and the two splits the Director asked for are made:

- **D2 split.** *Navigation* (view switching, Find, breadcrumbs — `input.js:77`, `view.js`) is presentation only. *Materialising a body* (`ensurePlanet`, `game.js:28–34`) **builds a `Planet` object from the body's parameters on first visit**. That is not presentation: it is the moment a world comes into existence, and it is why "navigate to a world" and "create a world" are the same gesture. Two rows now.
- **D4 split.** *Export* (`saves.js:512`, `:519`, `:556–566`) reads the world and downloads it; its only writes are `window.__lastExport` and a `spore2:export` event (which goals.js listens to). *Import / Load* (`saves.js:512`, `:520`, `:571–640`) **replaces the running world**, and does so through a recovery transaction: it captures a recovery copy, holds the world, revalidates identity immediately before replacement, and can return `stale` or `failed` instead of replacing. Export and import were one row in v3 and are not the same kind of action.

## 5. Counts

| Group | v3 rows | v4 rows | Change |
|---|---|---|---|
| A (map tools) | 15 | 15 | A9/A14 corrected; no additions |
| B (world and system) | 12 | 12 | B2–B4, B7–B9 corrected |
| C (sheets and views) | 12 | 14 | +C13 follow child, +C14 battle replay; C1 → migrate, C10 → cost 30 |
| D (other authority, non-effect) | 6 | 8 | D2 → D2a/D2b, D4 → D4a/D4b |
| **E (World settings)** | — | **23** | 20 sliders (E1a–E1t) + mark (E2) + goals (E3) + lab switches (E4) |
| **Total** | **45** | **72** | +27 |

Dispositions in v4: **retire 4** · **migrate 15** (A2–A8, A11–A13, A15, B2, B3, C1, C2) · **keep separate 24** · **defer 1** (the sliders family's history-entry behaviour, AB-17). Non-effect surfaces (D2a, D3, D4a, E3, E4) carry no disposition because nothing mutates.

## 6. Findings added in v4

- **AB-17** `Planet.set` writes no history entry for any slider; DIR-D184's third clause is new behaviour, not current behaviour. `defer` to the World-settings build.
- **AB-18** `watchFight` (`places.js:55–66`) *does* write: `battleDone` pushes to `planet.battles` and unshifts a town `events` entry. It is honest — it re-runs battles until one matches the result the raid roll already decided — but "watching changes nothing" (WP-F01–F04a) must be read as *watching does not change the outcome*, not *watching writes nothing*. Stage D and the M1 row 5 qualification should say which they mean.
- **AB-19** `ensurePlanet` (`game.js:28–34`) constructs a `Planet` on first visit, so selecting an unexplored body is a creation event with no claim and no confirmation. Distinct from AB-05 (which controls are gated), and worth the same one-line treatment.

## Provenance

| Field | Value |
|---|---|
| Commands | `git show origin/main:<path>`, `sed -n`, `grep -n` over `bad45ff`; `git checkout -b abacus/inventory-v4 fe8272b` |
| App SHA | `bad45ff2cbc6295f1350ecc3c72bcf3675de9c21` |
| Evidence class | source inspection only — no Node, no browser, no suite, no qualified runtime |
| **Not available** | the GPT audit relay text (`fetch` timed out) and `git push` (**authentication failing**) |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
