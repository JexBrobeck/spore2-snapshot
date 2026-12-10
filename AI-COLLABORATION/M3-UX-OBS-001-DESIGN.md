# M3-UX-OBS-001 — presentation design: make a healer discovery visible, and findable in three taps

**Design only. No product file is changed, and no code is proposed in this document beyond named touch points.**
Base: `main` `dcadbc122452ccc79820f3e8d61e00b80759b4ea`. Branch: `freebuff/m3-ux-obs-001-design`.

Source of the finding: `AI-COLLABORATION/evidence/m3-ux-obs-001/FINDING.md` (branch `freebuff/m3-ux-obs-001-investigation`, `ee4180e`).
Mature fixture: the Woolback learn `healers` in year 1694, ledger entry 785, cause "first worked out by Thoatemm of the house of Reyeren".
Owner's problem: the event happened and the Owner could not see where.

## 0. Basis, and one warning about the criteria text

The decision register records that GPT's criteria **OBS-A01…A12** were adopted at AUD-D277/AUD-D278, and that AUD-D279 put
Fix B (a town id in the ledger) outside scope. I searched this tree and the fetched remotes: the register names the set,
but **no file in the repository contains the adopted text of OBS-A01…A12**. Only the four themes are recorded — banner
kind for `d.skill` learnings, story-strip lag and rank, the recorded house as attribution, retrieval within three taps.

So the twelve rows below are **my restatement** of those criteria, three per theme, in the order the register names them.
Every row is written so that a different numbering costs nothing: the Owner or GPT can renumber and the substance stands.
**If the adopted text says something else, this document is wrong on that row and I will change it.**

## 1. The design in one page

Four presentation changes, no simulation change and no new stored field:

1. **A banner kind for a learning** — one new pattern in `frame.js`'s `KIND`, one new band colour. The copy is the event
   text that already exists; the existing `has-why` rule gives the banner a Why? button with no extra code.
2. **The strip is on time and no longer last** — `story.js` tests the world year, not the lagging history year, and a
   discovery learned *this* year ranks above war, leap, settlement and ordinary change.
3. **The place comes from the record, read now** — the ledger is not touched. The maker's name and house stay exactly as
   recorded; the town is looked up in the world at render time from the maker's own `persons` record (`stName`), and when
   the maker cannot be found the UI shows the house alone and says the place was not recorded.
4. **Three taps, three ways in** — the banner's Why? (1 tap), the People's "newest:" chip (3 taps), and the Technology
   panel opened on the learning (3 taps). All three reach the same Story sheet or the same map ring.

## 2. The twelve criteria, and how the design meets each

### Banner — a learning arrives on its own

| | Criterion (my restatement) | How the design meets it | Files it would touch | What it would NOT do |
| --- | --- | --- | --- | --- |
| **OBS-A01** | A skill learning must be announced without the player opening any panel: one banner in the year it happens, naming the skill. | Append one entry to `KIND` (`frame.js:417`): `[/\b(learned\|found again\|began to (write\|count))\b/i, 'skill']`. `watch()` already turns any `P.events` line that matches a `KIND` pattern into a banner, so the Woolback's `learned healers, first worked out by …` line banners with no other change. | `frame.js` | Not add an event, not change `P.events`, not banner every line in the feed, not banner a `forgot` entry. |
| **OBS-A02** | The banner must offer the recorded cause, on the same route as other banners. | Nothing is added to the click path: `nextBanner` already appends Why? for every kind except `info`, `''` and `goal` (`frame.js:390`), and `Story.whyForText` already resolves a skill subject. A `skill` kind inherits that rule unchanged. | `frame.js` (none, by construction), `frame.css` for the band colour | Not open a new panel, not add a second Why? route, not change the Story sheet. |
| **OBS-A03** | The banner must not invent or paraphrase what was recorded, and must not guess a place. | `banner()` is called with the raw event text; `__tidy` only tidies display copy and `b.text` stays raw for the Why? lookup (existing comment at `frame.js:389`). The `skill` rule adds no words. | `frame.js` | Not compose a sentence such as "your people discovered healing", not name a town in the banner text, not derive a place for the banner. |

Flood control, because a learning can arrive at ×64 while three banners are queued: keep the existing per-text 20-second
dedupe and the three-deep queue (`frame.js:388`), and add **one** presentation-only rule — a `skill` banner yields to any
`loss` or `war` banner already in the queue. No stream, no rate limit on the simulation, no state in the world object.

### Story strip — on time, and higher

| | Criterion (my restatement) | How the design meets it | Files it would touch | What it would NOT do |
| --- | --- | --- | --- | --- |
| **OBS-A04** | A learning must be offered by the strip in the year it is learned, not only from the next year. | The candidate test reads `const now = Math.max(yr, P.year \| 0)` and uses `now` for the upper bound (`sk.year >= now - 3 && sk.year <= now`); the lower bound stays relative to the same `now`. Today `yr` is `hist`'s last year, which lags by one, so the learning year never qualifies (measured: 1694 → none, 1696 → offered). | `story.js` | Not change `H(P)`, not change the history sample, not re-sample or back-fill history, not touch `sim.js`. |
| **OBS-A05** | A learning must not be beaten in its own year by routine settlement, leap or ordinary change. | Two rank bands instead of one: a discovery learned **this year** gets `rank` 2 (after extinction and collapse, before climate, war, leap, settlement, ordinary); an older discovery keeps rank 6. Implemented as a per-candidate rank override in `candidates()` plus one comparison in the `sort`, not a new `ORDER` list. A crash or a loss of a lineage still outranks a discovery, which is correct and is stated as a limit. | `story.js` | Not make a discovery outrank an extinction or a collapse, not change the 30-second cadence, not change the no-repeat key, not add a queue. |
| **OBS-A06** | The strip keeps its cadence and its no-repeat rule; the change must not turn it into a list of every learning. | The strip still offers one subject per 30 seconds and still keys candidates by `dis:people.skill`. Only eligibility and rank change. If a collapse holds the strip that year, the banner from OBS-A01 carries the news, so the moment is never silent. | `story.js` | Not raise the rate, not stack subjects, not surface taught skills (`sk.taught` is excluded today and stays excluded), not surface counting or script steps as separate subjects. |

### Attribution — the recorded house, and the place read from the world

| | Criterion (my restatement) | How the design meets it | Files it would touch | What it would NOT do |
| --- | --- | --- | --- | --- |
| **OBS-A07** | The attribution must name the maker and the house exactly as recorded. | The Story sheet's skill view shows the ledger cause unchanged: "first worked out by Thoatemm of the house of Reyeren". No new sentence, no re-casing, no renaming of a house. | `ui.js` (Story sheet skill block), already reading the ledger cause | Not rewrite the cause, not add a title or an epithet, not translate a house name. |
| **OBS-A08** | No new ledger field; the place must be read from the world, not stored (AUD-D279). | At render time the sheet looks for the recorded maker in the learning people's own `persons` list — `make()` already stores `nm`, `house` and `stName` (`persons.js:258–269`) — and shows "the house of Reyeren holds <town>" **only when that record is still in the world**. Nothing is written back. `sim.js:2406` and the entry's `d:{skill,q}` stay as they are. | `ui.js` only | Not add `t:` to the entry (Fix B, explicitly out of scope), not add `stName` to `d`, not change `persons.js`, not change `sim.js`, not migrate or back-fill a save. |
| **OBS-A09** | When the maker cannot be found now, the UI must say the place is not recorded and must not attach a town by guess. | Three states, one line: maker found and `stName` set → "recorded at <town>", with the existing `data-fly` route; maker found, `stName` empty → "the record names the house, not a place"; maker not found → "the maker is no longer in the record; the place is not recorded". The line is labelled as read from the world now, not from the entry. | `ui.js` | Not fall back to the people's biggest town, not use the capital, not use "first town", not show a marker it cannot justify. |

### Retrieval — three taps, and no new band

| | Criterion (my restatement) | How the design meets it | Files it would touch | What it would NOT do |
| --- | --- | --- | --- | --- |
| **OBS-A10** | From a learning moment, the skill's towns must be reachable in at most three taps. | The banner's Why? is tap 1 and opens the Story sheet on the skill subject; the sheet gains one button, "Ring the towns that know it" (tap 2), which selects that skill in the Technology panel and switches to the map ring that already exists (`ui.js:205`, `Insight.spread`). Two taps, with the third left free. | `ui.js`, `frame.js` (the sheet host only) | Not add a map layer, not add a marker kind, not change `draw()`, not change what `Insight.spread` returns. |
| **OBS-A11** | From the dock, the same target must be reachable in at most three taps. | Dock → Peoples is tap 1. The row's existing "newest: healers" text becomes a button (tap 2) that opens the same skill sheet; "Ring the towns" is tap 3. Independently, the Technology panel is opened at the last-viewed people and skill (`techPeople`, `techSkill` already exist as view state), so Dock → Peoples → Technology is three taps to the same rings for a player who prefers the tree. | `index.html`, `ui.js` | Not reorder the dock, not add a tab, not add a panel, not auto-open Technology on load, not change the People card's other content. |
| **OBS-A12** | Every route must survive the phone viewport (430×932) without a new band, and must not disturb the banner, crumb, Next-card or rail bands. | The chip lives inside the row's existing second `<small>` line; the sheet button lives in the sheet's action row; the panel change is an `open` attribute on an existing `<details>`. No element is added to `#stage`, so `--bandTop`, `--crumbH`, `--bannerH` and the rail are untouched. Reduced motion and the 1400×850 desktop are unchanged surfaces. | `frame.css` (one band colour, one chip style), `index.html` | Not add a floating overlay, not move the banner band, not change the rail, not change the band-measurement observers in `frame.js:400–415`. |

## 3. What stays broken, on purpose

- **`chronicle.js:37` counts every `learned` entry as a skill** (M3-RDY-F04a, recorded P3). A counting or writing line is a
  `learned` entry with `d.word` / `d.script`, so the Chronicle over-counts skills. This design does not touch it; the banner
  and the strip are both correct with or without that fix.
- **The ledger still has no place.** Fix B (town id) is out of scope by AUD-D279. The place in this design is a read of the
  world, so it disappears when the maker's record does — and the UI says so, which is the whole point of OBS-A09.
- **No map marker for a skill.** The ring remains something the player asks for. Adding a persistent marker is a different
  decision and a different audit.

## 4. Proposed checks (not written here)

| Criterion | Check |
| --- | --- |
| OBS-A01, A03 | `tests/v_story.js` style: a `learned` feed line produces one `.fr-banner.skill` with the raw text; a `forgot` line produces none. |
| OBS-A02 | The same banner carries a `button.fr-why` and `has-why`, and the click opens the Story sheet on a `skill` subject. |
| OBS-A04, A05 | Unit: `Story.candidates(P)` at the learning year contains the discovery, and its rank beats a same-year settlement and a same-year leap, and loses to a same-year collapse. |
| OBS-A06 | Two consecutive calls at the same year offer the same subject; a taught skill is still absent. |
| OBS-A07, A08, A09 | Three fixtures: maker present with a town, maker present without one, maker absent. The rendered line differs and the ledger bytes are identical before and after the render. |
| OBS-A10, A11 | Tap count from the banner, and from the dock, at 430×932: one scripted pointer path each, asserting the ring state and the tap count. |
| OBS-A12 | The 430×932 and 1400×850 band snapshot used by the layout-shell harness is unchanged, and no new element exists under `#stage`. |

## 5. Scope

Presentation only: `frame.js` (one `KIND` entry and the queue rule), `frame.css` (one band class, one chip class), `story.js`
(year test and per-candidate rank), `ui.js` (the sheet's place line and ring button, the row chip, the panel's remembered
selection), `index.html` (the chip's container is unchanged; only the `details` default). No `sim.js`, no `persons.js`,
no `ledger.js`, no `saves.js`, no new stored field, no save migration, no new event, no new panel, no map layer.
