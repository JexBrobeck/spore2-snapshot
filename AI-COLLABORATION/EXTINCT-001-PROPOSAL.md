# EXTINCT-001 — plant and fungus extinction causes: proposal

Investigation only. Nothing in the game, the tests, the save format or the UI was changed. Written 2026-11-30 at `0052195`
under the director's Phase-1/2/3 authorisation; **revised at `771af47` after the independent audit**, which asked for three
clarifications — suitability wording, group-wipe lookup, and animal displacement. Sections 1.1–1.3, 3, 4, 6, 7 and 8 carry
the revisions.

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

So 9 of 10 pathways are silent today, and the one that speaks (A1) is the rarest in practice (§1.4). This proposal raises
all ten to one record each.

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
- **`sp.suit`** — per-tile suitability, recomputed each year (`computeSuit`, `sim.js:1937–1963`): a temperature fit around
  `g.tOpt`, a maximum-temperature threshold, a rainfall threshold, rooting or wet ground, minus its upkeep, times CO₂ and
  vigour. **It is not a climate score alone**, and a low value does not mean the climate was unsuitable. Deterministic
  read; needs no new state.
- **`sp.cover`** — may be entirely zero at death: growth zeroes any cell under 1e-4 (`sim.js:2044`), so "where it last
  grew" can be gone by the time `share < 1e-4`.

### 1.3 What is **not** known, and must not be asserted

The growth equation has four sinks: shading (`space[k] -= v * sp.shade`, `sim.js:2047`), grazing (`aGraze`), parasitism
(`fPara`), and insufficient suitability (`su[k]`). **None of these is stored per lineage.** At death the model can say
*that* a lineage fell under the threshold, and it can measure the lineage's suitability, but it cannot say which sink did
it. Any sentence of the form "the climate killed it" or "it was shaded out" would be an invention.

Correspondingly, `suit` is a measurement of the lineage's own suitability — climate, water, rooting, upkeep, CO₂, vigour —
not a verdict; and the cap branches are different in kind: there the code *chose* the victim, so the cause is exact and
nameable.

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
   necessarily weaker: the trigger plus the suitability measurement, with no attribution.

### 1.5 Existing machinery that should be reused, and one gap

- **Ledger** (`ledger.js`) is the design's own answer to "record the cause when it happens": persisted in the save
  (`P.ledger`), `extinct` is a **major** kind kept beyond the 200-year window (`ledger.js:20`), capped at 3,000 entries,
  never read by the simulation   (`ledger.js:1–12`; `extinct` is in `MAJOR` at `ledger.js:20`). No save-format change is needed.
- **Why? already reads the ledger first** (`explainSubject` → `fromLedger`, `story.js:164`). But `fromLedger` accepts a
  ledger extinction entry **only for `sub.type === 'animal'`** (`story.js:151`). Plant and fungus subjects fall through to
  `explainPlant` (`story.js:107–119`), which explains a *declining share* from the yearly record and explicitly falls back
  to "not recorded" — it cannot see a displacement at all.
- **Chronicle** aggregates `extinct` entries into one sentence per chapter (`chronicle.js:40`). It counts **entries**
  (`const ex = by('extinct')` … `ex.length`), so a group wipe written as one entry would count as one lineage no matter
  how many died. The count is only correct once it sums `d.lineages` (§3.3), and the visible sentence changes from "the
  animals that died" to "all lineages that died" — a change that must be disclosed and tested.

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

One helper on the planet, one entry per extinction (one entry for a whole group wipe), called from the nine call sites:

```
noteExtinction(sp, kind, how, extra)   // sim.js; returns the entry id, 0 when the ledger is off
```

- writes `Lg.add(this, 'extinct', { text, p: sp.id, pn: sp.name, c: [...] })`, plus `d: { group, lineages }` for a wipe;
- computes the suitability measurement only when the ledger is on and only when `how === 'wither'`;
- uses no random numbers, mutates nothing but `P.ledger`, and is skipped entirely when `Ledger.OFF.all` is true.

### 3.1 Wording, per pathway

| Pathway | `text` | causes |
| --- | --- | --- |
| P1/F1 wither | `${sp.name} died out` | `W('fewer than 1 in 10,000 of the land for four years running')`, `F('share', sp.share, 'its share of the land at the end')`, `F('suitability', pct, 'the share of land where this lineage still had suitable conditions (suitability at least 0.15)', '%')` |
| P2 displacement (newcomer gained a part) | `${sp.name} was crowded out by ${d.name}` | `W('the world was full: 14 plant lineages, and a newcomer with a new part took the rarest place')`, `F('share', …)` |
| P2 displacement (victim under 1 %) | same | `W('the world was full: 14 plant lineages, and a newcomer took the place of the rarest, which held less than 1% of the land')`, `F('share', …)` |
| P3 player design | `${sp.name} was displaced by ${d.name}, a lineage you set down` | `W('the world was full: 14 plant lineages')`, `F('share', …)` |
| P4 player wipe | `${top.name} and its descendants were wiped out` | `W('you wiped them out')`, `F('lineages', n, 'lineages lost with it')`; entry carries `d.group = top.id` |
| A2 animal displacement | `${sp.name} was crowded out by ${d.name}` | `W('the world was full: 12 animal lineages')`, `F('share', sp.share, 'its share of the land or sea at the end')` |
| A3 animal design displacement | `${sp.name} was displaced by ${d.name}, a lineage you set down` | `W('the world was full: 12 animal lineages')` |
| F2/F3 | as P2/P3 with 10 and fungus wording | as above |

Numbers in the sentences come from `MAX_SPECIES`/`MAX_FUNGI`/`MAX_ANIMALS`, never typed in, so a future cap change cannot
make them lie.

The suitability measurement is the area-weighted fraction of land where `sp.suit >= 0.15` — the same threshold the model
already uses when a seed or spore jumps ahead (`sim.js:2053`, `sim.js:4145`) and when a new fungus takes hold
(`sim.js:4294`). It is labelled as **land where this lineage still had suitable conditions**, and described as a share,
not attributed to climate and not offered as the cause; no sentence says the climate killed anything. The phrase must
survive review unchanged: `suit` mixes climate with water, rooting, upkeep, CO₂ and vigour.

### 3.2 Why? must be able to read them — including a group wipe

Two display-side changes in `story.js`:

1. **Accept the kingdoms.** `fromLedger` (`story.js:151`) takes an `extinct` entry only when `sub.type === 'animal'`. It
   becomes the three kingdoms, so a plant or fungus subject shows its recorded cause instead of falling through to the
   inferred decline path.
2. **Resolve a group wipe.** `killLineageAt` removes a lineage and all its descendants and the proposal writes **one**
   entry with `p = top.id`. `recordDeath` already stores `group` on every archive chain entry (`sim.js:3241–3242`, called
   with `top.id` at `sim.js:4652`), so a descendant resolves without any new persisted state:

```
extinctionEntry(P, id):
  1. entry with k === 'extinct' and p === id              // its own death, or the top of a wipe
  2. else the archive chain record for id, take its group
     → entry with p === group, or with d.group === group  // the wipe that took it
  3. else null                                            // evicted or never recorded: fall back as today
```

Step 2 reads `P.deadLines.chain`, capped at 256 records: a recent wipe resolves; a wipe older than 256 deaths does not,
and that descendant falls back to the inferred explanation. The fallback is silent and honest — no per-descendant ledger
entry is written and no group map is persisted. Cost on demand: a linear scan of at most 256 records, only when a Why? is
asked for a dead lineage.

### 3.3 Chronicle must count the losses, not the entries

`chronicle.js:40`'s sentence is driven by `ex.length`, so without this change a five-lineage wipe would be told as one
death. The minimal correction, in place of that line:

```js
const ex = by('extinct'), lost = ex.reduce((n, e) => n + ((e.d && e.d.lineages) || 1), 0);
if (lost) P.push(ex.length === 1 ? `${clean(ex[0].text)}${lost > 1 ? ` (${lost} lineages)` : ''}.` : `${lost} lineages died out.`);
```

- an ordinary extinction entry contributes **1**, a group entry contributes its `d.lineages`, so a group entry is never
  counted twice (once as itself and once as its members);
- a single entry keeps its own sentence — the animal wording is unchanged — and a single group wipe adds its toll in
  parentheses, `(5 lineages)`, rather than losing the lineage's name;
- several entries in one chapter produce the total, e.g. one ordinary death plus a wipe of five gives "6 lineages died
  out";
- no new field is read: `d.lineages` is written by the helper in §3.1.

The expression was evaluated at this revision against four constructed entry sets (the source was not modified): one
ordinary entry → "Zeloson died out."; one group entry with `lineages = 5` → "… (5 lineages)"; a group entry plus an
ordinary one → "6 lineages died out."; no entries → no sentence. Today's `Chronicle.chapter` on two ordinary entries
returns "2 lineages died out." — the change leaves that case identical.

### 3.4 What deliberately does **not** change

No `saves.js`, no `SAVE_VERSION`, no `deadLines`/archive change, no new persisted field, no RNG, no new counter, no change
to any extinction condition, threshold, cap or growth rule. UI-003 is untouched: the Lost Lines panel keeps showing name,
kind, dates and parent, and gets no cause column in this step.

## 4. Files expected to change

| File | Change | Nature |
| --- | --- | --- |
| `sim.js` | the helper + 9 call sites (`4354`, `4479`, `4795`, `4652`, `4204`, `4310`, `4334`, `3963`, `3998`) | bookkeeping only |
| `story.js` | accept plant/fungus subjects in `fromLedger` (`151`) and add `extinctionEntry` (§3.2) | read-only display |
| `chronicle.js` | count `d.lineages` instead of entries in the extinction sentence (`40`, §3.3) | read-only display |
| `tests/t_extinct_cause.js` | new suite | test |
| `tests/run.js` | register the suite | test |

Nothing else. If the director prefers zero `sim.js` change, the alternative is to derive the cause in `story.js` from the
death archive plus the yearly record — but it cannot distinguish P2 from P1 and would sometimes be wrong; I do not
recommend it.

## 5. Cost

- One suitability pass is **0.12 ms** on the 144×72 fixture (10,368 cells, measured). Scaling linearly, a legal maximum map
  (524,288 cells) would be about **6 ms**, paid once per withered lineage — not per year. Extrapolation, not a measurement.
- Entry volume: 5 plant/fungus deaths per 100 years on `realms`, 5 on `ancient`. At roughly 200 bytes an entry that is
  about 10 bytes a year in the save, against 1.67 MB for a `realms` save.
- Displacement entries need no map pass at all (§1.4 says they are the common case).

## 6. Test plan — `tests/t_extinct_cause.js`

Constructed worlds:

1. **Wither, plant**: drive a lineage under 1e-4 for four years; exactly one `extinct` entry, `p`/`pn` set, the
   four-year trigger and the end share present, suitability present and in 0…100.
2. **Wither, fungus**: same, with fungus wording and `fExtinct` still incremented once.
3. **No fabrication**: a wither where no land reaches suit ≥ 0.15 → the suitability factor is **omitted**, and the entry
   contains neither a climate claim nor any causal claim.
4. **Displacement, evolution**: fill the cap, force a newcomer; text names the newcomer, cause names the cap, victim is the
   rarest (assert against the population the code chose).
5. **Displacement, player design**: text says "you set down", names the lineage.
6. **Player wipe**: one entry for a group wipe, not one per descendant; `lineages` count correct; `d.group` set to the top
   lineage.
7. **Animal paths**: A1 writes exactly the entry it writes today (same text, same causes — unchanged); A2 and A3 now
   write displacement entries naming the newcomer and the cap of 12.
8. **No behaviour change (the important one)**: run the same fixture and seed 60 years twice, once with `Ledger.OFF.all`
   true and once false; the world hashes must be identical with the ledger stripped, and both must equal a pre-change
   recording. Run twice with the ledger on: identical hashes.
9. **Save round trip**: save → load → save byte-identical with the new entries; a save written before this change loads
   unchanged.
10. **Story surface**: a plant extinction entry is returned by `story.js` for a plant subject (the §3.2 change), and an
    animal entry still is.
11. **Group lookup, and its limit**: wipe a lineage that has descendants; asking for a descendant's subject returns the
    group entry's text, and there is exactly one entry for the group. Then evict that descendant's archive record (record
    more than 256 deaths) and ask again: the lookup returns null, the inferred path answers, and nothing throws. No
    per-descendant entry exists either way.
12. **Wording exactness**: a wither entry contains "suitable conditions" and "at least 0.15", and contains the word
    "climate" nowhere; a cap entry names the newcomer and the cap number.
13. **Chronicle counts losses, not entries** (`Chronicle.chapter`, called directly with constructed entries): a group
    entry with `d.lineages = 5` contributes 5, not 1; one ordinary entry plus that wipe gives "6 lineages died out", not 7
    and not 2; a single group wipe keeps its own sentence and reports "(5 lineages)"; a single ordinary death still reads
    "X died out" exactly as today; no entries means no sentence.

Regressions to re-run: `t_ledger`, `t_tomb`, `t_lineage_fate`, `t_lost_lines`, `t_determinism`, `t_saves_model`,
`t_shape`, `t_herds` (10 years, ledger stripped), `t_loadorder`.

Acceptance: the new suite green; regressions green; no file outside §4 in the diff; identical world hashes with the
ledger on and off; save round trip identical; page gate recorded honestly (this change adds no UI of its own, so the gate
is the existing surfaces: Why? and Chronicle, to be checked by whoever has a browser).

## 7. Risks and trade-offs

1. **Wording risk is the main risk.** The wither entry must read as a record, not a verdict. Mitigation: no causal verb
   for the suitability factor; tests assert the exact strings.
2. **Chronicle count changes** (`chronicle.js:40`) — chapters will now say "3 lineages died out" where they said "1", and
   a wipe reports its true toll. That is more correct, but it is a visible change and should be expected in screenshots;
   test 13 pins both the total and the no-double-count rule.
3. **Entries accumulate** in deep-time runs; the ledger caps at 3,000 and trims oldest non-major entries first, so the
   cost is bounded but old extinction entries can eventually be trimmed. The archive's death records remain the long-term
   list of *who*; this is the record of *why*.
4. **Two records for one death** by design: the archive (who, when, parent) and the ledger (why). They are different
   questions and different retention rules; the proposal does not try to merge them.
5. **A1's wording stays as it is** — "fewer than 1 in 10,000 of the planet" — even though it says *planet* for a
   land-or-sea animal. Normalising the three kingdoms' wording is a separate, small decision; changing it silently would
   rewrite an existing record's style.
6. **A group wipe older than the archive window loses its link.** The lookup in §3.2 needs the descendant's chain record,
   and the chain holds 256 deaths. Beyond that the descendant falls back to the inferred explanation, which cannot say a
   player did it. Adding a persistent group map would fix it at the cost of new saved state; this proposal does not, and
   states the limit instead.

## 8. Decisions requested

The audit's three points are addressed above; what remains is confirmation.

1. **Approve the revised design** (§3), including the suitability wording in §3.1 — "land where this lineage still had
   suitable conditions" — which replaces the earlier climate phrasing.
2. **Approve the `sim.js` change**: a helper and nine call sites, bookkeeping only, but it is `sim.js`.
3. **Approve the `story.js` changes**: the three-kingdom `fromLedger` and the `extinctionEntry` lookup (§3.2).
4. **Confirm animal A2/A3 are included** (the audit recommended it; the proposal now does it) and that A1's existing
   wording is left alone.
5. **Confirm the group-wipe fallback is acceptable**: one entry per wipe, resolved through the archive's `group` field,
   silent fallback to inference once the death record is evicted, and no new persisted state.
6. **Confirm `chronicle.js` joins the scope** with the one-line count correction in §3.3, so a wipe's chapter reports the
   lineages actually lost.

## 9. One finding outside this scope, recorded not acted on

The audit's note on UI-003 is correct, and this investigation confirms the mechanism: `makeSpecies` sets
`d.born = this.year` (`sim.js:2587`), so a founder lineage born at year 0 legitimately has `born === 0`, and the panel's
`born > 0` test treats that as "no birth year". The archive cannot help — `recordDeath` stores `born: sp.born || 0`
(`sim.js:3242`), which is indistinguishable from a missing value. A one-line UI change (`born !== undefined`) would fix the
lifespan for year-0 founders; it is not part of this proposal and I have not made it.

## 10. Independent audit outcome — 85b0d20

Recorded 2026-11-30, after the audit of `85b0d20`. The proposal document itself is unchanged by this section apart from one
wording fix noted below; no source, test, save or UI file was touched.

| Point | Audit result |
| --- | --- |
| Chronicle undercount | Defect confirmed in `chronicle.js:40` (`ex.length`); the fix counts 1 per ordinary entry and `d.lineages` per group entry, never both |
| Arithmetic | Verified: one ordinary death plus a five-lineage wipe is 6, not 7 |
| Data path | `Ledger.add` preserves numeric `d` fields; the archive already stores each descendant's `group` |
| Chronicle wording | Single ordinary entry unchanged; single wipe keeps the named sentence and its toll; several entries give the corrected total |
| Test feasibility | `Chronicle.chapter` is exported, so the constructed-entry test exercises the real function |
| Blocker | None |

The six scope items are accepted: the `sim.js` helper and nine call sites; the `story.js` kingdom support and group lookup;
the `chronicle.js` count; A2/A3 in with A1 unchanged; one entry per wipe with the 256-record limitation; and no new archive
field, group map, save version, RNG or simulation-rule change.

Wording fix at this commit: §3.3 said the toll was added "in brackets"; the expression uses parentheses. Corrected.

**Status: design approved. Implementation not started and not yet authorised here** — the director's implementation
authorisation, with its exact evidence requirements, is expected as the next handoff. Nothing here is claimed as run.
