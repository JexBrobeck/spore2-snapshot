# EXTINCT-001 — plant and fungus extinction causes: proposal

Investigation only. Nothing in the game, the tests, the save format or the UI was changed. Written 2026-11-30 at `0052195`
under the director's Phase-1/2/3 authorisation.

The diagnostic behind the measured numbers is committed with this proposal: `tests/cal/extinct_cause_probe.js`. It is
read-only on disk, wraps `recordDeath` in memory to count pathways, and changes nothing (re-run it with
`node tests/cal/extinct_cause_probe.js`, about 75 s for both fixtures).

## 1. Findings that decide the design

### 1.1 The asymmetry is narrower and wider than the brief assumed

**Narrower:** animals get a ledger entry on **one** of their three extinction paths, not all three. **Wider:** plant and
fungus extinction is not one path but seven, and they have different causes.

| # | Kingdom | Function | Line | Trigger | Logged today |
| --- | --- | --- | --- | --- | --- |
| P1 | plant | `evolvePlants` | `sim.js:4352–4356` | `sp.share < 1e-4` for **four consecutive years** (`sp.low >= 4`) | **no** |
| P2 | plant | `evolvePlants` (cap) | `sim.js:4471–4483` | world already holds `MAX_SPECIES` (14); a newcomer takes the **rarest** non-parent lineage ≥10 years old | **no** |
| P3 | plant | `designAt` (cap) | `sim.js:4791–4799` | player sets a lineage down while 14 exist; the rarest non-parent is removed | **no** |
| P4 | plant | `killLineageAt` | `sim.js:4645–4656` | player wipes one lineage **and all its descendants** (one `recordDeath` each) | **no** (a `note()` only) |
| F1 | fungus | `evolveFungi` | `sim.js:4202–4206` | same four-year `1e-4` rule | **no** |
| F2 | fungus | `evolveFungi` (cap) | `sim.js:4303–4315` | `MAX_FUNGI` (10); rarest non-parent, ≥10 years | **no** |
| F3 | fungus | `designFungusAt` (cap) | `sim.js:4330–4340` | player sets one down while 10 exist | **no** |
| A1 | animal | `evolveAnimals` | `sim.js:3824–3835` | four-year `1e-4` rule | **yes** — `extinct` entry with cause and end share |
| A2 | animal | `evolveAnimals` (cap) | `sim.js:3963` | `MAX_ANIMALS` (12); rarest, with a habitat-kind tie-break | **no** |
| A3 | animal | `designAnimalAt` (cap) | `sim.js:3998` | player sets one down while 12 exist | **no** |

So 9 of 10 pathways are silent, and the one that speaks (A1) is the rarest in practice (§1.4).

### 1.2 What is actually known at the moment of death

Verified in code, not inferred:

- **`sp.share`** — area-weighted (cos-latitude) mean cover over land, computed every year just before evolution
  (`_plantsTail`, `sim.js:2063–2074`; `_fungiTail`, `sim.js:4158–4178`). Exact, already computed, no extra work.
- **`sp.low`** — the consecutive-years counter that *is* the trigger (`sim.js:4352`). At P1/F1 it equals 4 by definition.
- **The cap and the victim rule** — `MAX_SPECIES = 14` (`sim.js:784`), `MAX_FUNGI = 10` (`sim.js:233`); the victim is the
  rarest lineage that is neither the parent nor younger than ten years, and at P2/F2 a lineage above 1 % of the land may
  only be displaced by a newcomer that gained a part or a leaf type (`up_`, `sim.js:4431`).
- **The displacing lineage** — `d` is in scope at P2/P3/F2/F3, so its name and id can be recorded.
- **Player authorship** — P3/P4/F3 are player actions; the code path knows it and P4 already writes a `note()`.
- **`sp.suit`** — per-tile suitability for the *current* climate, recomputed each year (`computeSuit`, `sim.js:1937–1963`):
  temperature against `g.tOpt`, a `Tmax` threshold, a rainfall threshold, rooting, minus upkeep, times CO₂/vigour
  (`sim.js:1937–1963`). It is a deterministic read, needs no new state.
- **`sp.cover`** — may be entirely zero at death: growth zeroes any cell under 1e-4 (`sim.js:2044`), so "where it last
  grew" can be gone by the time `share < 1e-4`.

### 1.3 What is **not** known, and must not be asserted

The growth equation has four sinks: shading (`space[k] -= v * sp.shade`, `sim.js:2047`), grazing (`aGraze`), parasitism
(`fPara`), and insufficient suitability (`su[k]`). **None of these is stored per lineage.** At death the model can say
*that* a lineage fell under the threshold, and it can measure the climate's fit, but it cannot say which sink did it.
Any sentence of the form "the climate killed it" or "it was shaded out" would be an invention.

Correspondingly, `suit` is a measurement of the climate's fit, not a verdict; and the cap branches are different in kind —
there the code *chose* the victim, so the cause is exact and nameable.

### 1.4 Measured behaviour, 200 world-years

`tests/cal/extinct_cause_probe.js`, run at `0052195`:

| Fixture | Years run | Plant deaths | Fungus deaths | Animal deaths | Of the plant/fungus deaths, `sp.low` |
| --- | --- | --- | --- | --- | --- |
| `realms` | 100 | 3 | 3 | 2 | **0 in every case** |
| `ancient` | 100 | 2 | 3 | 8 | **0 in every case** |

Every plant and fungus death observed was a **displacement at the cap** (P2/P3/F2/F3), with end shares between 0.4 % and
6 % — not a withering. Two consequences:

1. The player-visible losses the director just shipped (UI-003) are, in practice, mostly **"a newcomer took its place"**,
   which is the one cause the code knows exactly.
2. P1/F1 (withering) is real but rare enough not to appear in 200 years of either fixture. Its honest explanation is
   necessarily weaker: the trigger plus the climate measurement, with no attribution.

### 1.5 Existing machinery that should be reused, and one gap

- **Ledger** (`ledger.js`) is the design's own answer to "record the cause when it happens": persisted in the save
  (`P.ledger`), `extinct` is a **major** kind kept beyond the 200-year window (`ledger.js:20`), capped at 3,000 entries,
  never read by the simulation   (`ledger.js:1–12`; `extinct` is in `MAJOR` at `ledger.js:20`). No save-format change is needed.
- **Why? already reads the ledger first** (`explainSubject` → `fromLedger`, `story.js:164`). But `fromLedger` accepts a
  ledger extinction entry **only for `sub.type === 'animal'`** (`story.js:151`). Plant and fungus subjects fall through to
  `explainPlant` (`story.js:107–119`), which explains a *declining share* from the yearly record and explicitly falls back
  to "not recorded" — it cannot see a displacement at all.
- **Chronicle** aggregates `extinct` entries into one sentence per chapter (`chronicle.js:40`). New entries change that
  sentence's count from "the animals that died" to "all lineages that died" — correct, but a visible change to an existing
  surface that must be disclosed.

## 2. Interpretation

The minimal defensible design is: **record one ledger entry at each extinction, at the call site, with the cause the code
actually used, plus measurements it already holds.** No inference afterwards, no new fields, no archive change, no new UI.

Why the ledger and not the death archive: the archive's chain record is frozen and carries `{id, kind, name, parent,
parentName, born, died, group}` only (`sim.js:3241–3242`); adding a cause would be a save-format change to a frozen
structure. The ledger exists for exactly this and is already what "Why?" consults first.

Why at extinction time and not derived later: after P2/P3 the displacing lineage may itself die or be displaced within a
few years; the yearly history is sampled and can miss the last years; and the distinction between "worn down" and
"displaced at the cap" cannot be reconstructed once both are gone.

## 3. Proposed design

One helper on the planet, one entry per extinction, called from the seven call sites:

```
noteExtinction(sp, kind, how, extra)   // sim.js; returns the entry id, 0 when the ledger is off
```

- writes `Lg.add(this, 'extinct', { text, p: sp.id, pn: sp.name, c: [...] })`;
- computes the habitat measurement only when the ledger is on and only when `how === 'wither'`;
- uses no random numbers, mutates nothing but `P.ledger`, and is skipped entirely when `Ledger.OFF.all` is true.

### 3.1 Wording, per pathway

| Pathway | `text` | causes |
| --- | --- | --- |
| P1/F1 wither | `${sp.name} died out` | `W('fewer than 1 in 10,000 of the land for four years running')`, `F('share', sp.share, 'its share of the land at the end')`, `F('habitat', pct, 'the land its climate still allowed', '% of the land')` |
| P2 displacement (newcomer gained a part) | `${sp.name} was crowded out by ${d.name}` | `W('the world was full: 14 plant lineages, and a newcomer with a new part took the rarest place')`, `F('share', …)` |
| P2 displacement (victim under 1 %) | same | `W('the world was full: 14 plant lineages, and a newcomer took the place of the rarest, which held less than 1% of the land')`, `F('share', …)` |
| P3 player design | `${sp.name} was displaced by ${d.name}, a lineage you set down` | `W('the world was full: 14 plant lineages')`, `F('share', …)` |
| P4 player wipe | `${top.name} and its descendants were wiped out` | `W('you wiped them out')`, `F('lineages', n, 'lineages lost with it')` |
| F2/F3 | as P2/P3 with 10 and fungus wording | as above |

Numbers in the sentences come from `MAX_SPECIES`/`MAX_FUNGI`, never typed in, so a future cap change cannot make them lie.

The habitat measurement is the area-weighted fraction of land where `sp.suit >= 0.15` — the same threshold the model
already uses when a seed or spore jumps ahead (`sim.js:2053`, `sim.js:4145`) and when a new fungus takes hold
(`sim.js:4294`). It is labelled as what the climate still allowed,
**not** as the cause; no sentence says the climate killed anything.

### 3.2 Why? must be told that plants and fungi now speak

`story.js:151` accepts a ledger extinction entry only for animals. One line changes to accept `plant` and `fungus`
subjects too, so a plant's Why? shows its recorded cause instead of falling through to the inferred decline path. This is
the only change outside `sim.js`, and without it the entries would be written but never read by the surface they exist for.

### 3.3 What deliberately does **not** change

No `saves.js`, no `SAVE_VERSION`, no `deadLines`/archive change, no new persisted field, no RNG, no new counter, no change
to any extinction condition, threshold, cap or growth rule. UI-003 is untouched: the Lost Lines panel keeps showing name,
kind, dates and parent, and gets no cause column in this step.

## 4. Files expected to change

| File | Change | Nature |
| --- | --- | --- |
| `sim.js` | the helper + 7 call sites (`4354`, `4479`, `4795`, `4652`, `4204`, `4310`, `4334`) | bookkeeping only |
| `story.js` | one line in `fromLedger` (`151`) to accept plant/fungus subjects | read-only display |
| `tests/t_extinct_cause.js` | new suite | test |
| `tests/run.js` | register the suite | test |

Nothing else. If the director prefers zero `sim.js` change, the alternative is to derive the cause in `story.js` from the
death archive plus the yearly record — but it cannot distinguish P2 from P1 and would sometimes be wrong; I do not
recommend it.

## 5. Cost

- One habitat pass is **0.12 ms** on the 144×72 fixture (10,368 cells, measured). Scaling linearly, a legal maximum map
  (524,288 cells) would be about **6 ms**, paid once per withered lineage — not per year. Extrapolation, not a measurement.
- Entry volume: 5 plant/fungus deaths per 100 years on `realms`, 5 on `ancient`. At roughly 200 bytes an entry that is
  about 10 bytes a year in the save, against 1.67 MB for a `realms` save.
- Displacement entries need no map pass at all (§1.4 says they are the common case).

## 6. Test plan — `tests/t_extinct_cause.js`

Constructed worlds:

1. **Wither, plant**: drive a lineage under 1e-4 for four years; exactly one `extinct` entry, `p`/`pn` set, the
   four-year trigger and the end share present, habitat present and in 0…100.
2. **Wither, fungus**: same, with fungus wording and `fExtinct` still incremented once.
3. **No fabrication**: a wither where no land reaches suit ≥ 0.15 → the habitat factor is **omitted**, and the entry
   contains no climate claim.
4. **Displacement, evolution**: fill the cap, force a newcomer; text names the newcomer, cause names the cap, victim is the
   rarest (assert against the population the code chose).
5. **Displacement, player design**: text says "you set down", names the lineage.
6. **Player wipe**: one entry for a group wipe, not one per descendant; `lineages` count correct.
7. **Animal paths untouched**: A1 still writes exactly its existing entry; A2/A3 unchanged in this step.
8. **No behaviour change (the important one)**: run the same fixture and seed 60 years twice, once with `Ledger.OFF.all`
   true and once false; the world hashes must be identical with the ledger stripped, and both must equal a pre-change
   recording. Run twice with the ledger on: identical hashes.
9. **Save round trip**: save → load → save byte-identical with the new entries; a save written before this change loads
   unchanged.
10. **Story surface**: a plant extinction entry is returned by `story.js` for a plant subject (the §3.2 line), and an
    animal entry still is.

Regressions to re-run: `t_ledger`, `t_tomb`, `t_lineage_fate`, `t_lost_lines`, `t_determinism`, `t_saves_model`,
`t_shape`, `t_herds` (10 years, ledger stripped), `t_loadorder`.

Acceptance: the new suite green; regressions green; no file outside §4 in the diff; identical world hashes with the
ledger on and off; save round trip identical; page gate recorded honestly (this change adds no UI of its own, so the gate
is the existing surfaces: Why? and Chronicle, to be checked by whoever has a browser).

## 7. Risks and trade-offs

1. **Wording risk is the main risk.** The wither entry must read as a record, not a verdict. Mitigation: no causal verb
   for the habitat factor; tests assert the exact strings.
2. **Chronicle count changes** (`chronicle.js:40`) — chapters will now say "3 lineages died out" where they said "1". That
   is more correct, but it is a visible change and should be expected in screenshots.
3. **Entries accumulate** in deep-time runs; the ledger caps at 3,000 and trims oldest non-major entries first, so the
   cost is bounded but old extinction entries can eventually be trimmed. The archive's death records remain the long-term
   list of *who*; this is the record of *why*.
4. **Two records for one death** by design: the archive (who, when, parent) and the ledger (why). They are different
   questions and different retention rules; the proposal does not try to merge them.
5. **A1's wording stays as it is** — "fewer than 1 in 10,000 of the planet" — even though it says *planet* for a
   land-or-sea animal. Normalising the three kingdoms' wording is a separate, small decision; changing it silently would
   rewrite an existing record's style.

## 8. Decisions requested

1. **Approve the ledger design** (§3) or ask for a different surface.
2. **Approve the `sim.js` change** — seven call sites plus a helper, bookkeeping only, but it is `sim.js`.
3. **Approve the one-line `story.js` change**, without which Why? ignores the new entries.
4. **Extend to animal displacement (A2/A3) in the same step?** It is the same helper and would close the asymmetry
   completely; leaving it out means animals still disappear silently on 2 of 3 paths. My recommendation: include it.
5. **Player wipe (P4): one entry for the group** (recommended) or one per lineage.

## 9. One finding outside this scope, recorded not acted on

The audit's note on UI-003 is correct, and this investigation confirms the mechanism: `makeSpecies` sets
`d.born = this.year` (`sim.js:2587`), so a founder lineage born at year 0 legitimately has `born === 0`, and the panel's
`born > 0` test treats that as "no birth year". The archive cannot help — `recordDeath` stores `born: sp.born || 0`
(`sim.js:3242`), which is indistinguishable from a missing value. A one-line UI change (`born !== undefined`) would fix the
lifespan for year-0 founders; it is not part of this proposal and I have not made it.
