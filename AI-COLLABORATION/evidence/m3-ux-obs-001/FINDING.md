# M3-UX-OBS-001 — healers appeared, and the owner could not see where

**Investigation only. No product file is changed on this branch.**

Investigated on `main` (`4dc39a8`), mature fixture `tests/fixtures/realms.s2w.txt`, a 430×932 phone viewport, ×64.

Reproduce:

```
W=430 H=932 node tests/serve.js AI-COLLABORATION/preflight/m3-ux-obs-001/probe-live.js    # what the screen shows
W=430 H=932 node tests/serve.js AI-COLLABORATION/preflight/m3-ux-obs-001/probe-strip.js   # what the strip offered
```

(The probes were run with bun 1.4.2 on this Windows host, which is what this tree's Playwright resolves under; the
product code is identical either way and nothing here depends on the runtime.)

## What happened, in one paragraph

On the owner's fixture nobody knows healing at the start (year 1542, 36 peoples, none with `skills.healers`). Running the
real game through its own step, **the Woolback learn healers in year 1694** — ledger entry 785, `"The Woolback learned
healers"`, recorded cause `"first worked out by Thoatemm of the house of Reyeren"` plus wits and sociability
(`probe-live.log`, `RECORD`). The people is a plant-eater with 13 towns at that point. Everything below is about what the
game did with that fact.

## 1. What the game shows when a people gains healers

| surface | what it carries | shown by itself? | where it is |
| --- | --- | --- | --- |
| event banner | **nothing** — `frame.js:417`'s `KIND` list matches impact, volcano, quake, war, settlement, extinction, new species; there is no pattern for a skill, a discovery or a healer | no | top of the screen |
| `.fr-story` strip | `"Woolback discovered healers."` — `story.js:254` builds a `discovery` candidate per skill learned in the last three years | only if it wins the strip | one line under the clock |
| cause ledger | entry 785 `"The Woolback learned healers"`, with causes: first worked out by Thoatemm of the house of Reyeren; their wits; how much they live together | no | reached from a Why? on a surfaced event |
| `P.events` feed line | `"Woolback (land plant eater) learned healers, first worked out by Thoatemm of the house of Reyeren"`, plus the year before it `"an idea of their own took hold: a step toward healers"` (`sim.js:4566`, `probe-live.log` `RECORD.events`) | no — only `frame.js:420` reads `P.events`, and it banners just the `KIND` matches | nowhere on its own |
| Peoples list | `"10 skills known, newest: healers"` on the Woolback row (`ui.js:231`) | no | dock → Peoples |
| Technology panel | the healers row: known, learned in year 1694, quality, and `"N of M towns' peoples know this… They are ringed on the map."` (`ui.js:205`) | no | dock → Peoples → Technology (collapsed) |
| Why feed / What peoples have found | `year 1694 · Woolback Learned healers, first worked out by Thoatemm of the house of Reyeren` (`ui.js:212`, `ui.js:235`) | no | dock → Peoples → collapsed sections |
| a healer **person** | only exists when a sickness struck within 60 years (`persons.js:459-463`), and then says `"<name> of the house of <house> became known for tending the sick"` | at most a `P.events` line, never bannered | no UI lists persons or roles at all (no `persons`/`role` read in `places.js`, `closeview.js`, `frame.js`) |
| map | **nothing.** No layer, marker or ring marks a skill, a discovery or a healer; the only "where" for a skill is the Technology panel's ring, which the player must ask for by hand | no | — |

So the game did record the event, and the record is good — it names the person, the house and the cause. It just never
puts it on the screen by itself.

## 2. What is visible on a 430×932 phone, without zooming into a town

`probe-live.log` reloaded the fixture, ran to 1690, then played at ×64 through the healer year with recorders on the
banner element and the strip. Years 1690, 1691, 1692, **1694**, 1695, 1696, 1698, 1700 were photographed
(`phone-4-year-1694.png` is the learning year):

- **Banners in the window:** `"Woolback (land plant eater) settled at Pelarford…"`, `"Gripper … settled at Yarula…"`,
  `"Dracori … founded the League of Norosen"`. No healer line; none of the three mentions a skill.
- **Story strip in the window:** `"Hyilen is emptying: 1,113 → 824 people in 5 years."` then `"Bornspore has died out."`.
  The healer discovery never took the strip while it was watched.
- **Visible DOM text containing "healer" at the healer year:** none. The only node matching was a `div.lin-ev` inside the
  **hidden** `life` panel — rect `[0,0,0,0]`, `visible:false`.
- The word "healers" did appear on the phone that year, but only in the advice card and only because the people had none
  yet: `"…a sickness is raging at Corsylford. Woolback will find its own answers, faster for the suffering (it has no
  healers yet)."` Once they have healers that sentence loses the clause, so the one line that mentions healers is the
  line that says there are none.

Two taps deeper, off-screen by default: `phone-peoples-panel.png` shows the Peoples list (Woolback, 13 towns, "10 skills
known, newest: healers" once scrolled to it — `d275`-style capture in `probe-live.log` `PEOPLES_PANEL`), and
`phone-people-card.png` shows the same list with the Technology/Why/Chronicle sections collapsed below it.

## 3. Why the owner missed it

Four things, in order of how much they cost:

1. **The year it happens, the strip cannot offer it at all.** `story.js:254` tests `sk.year >= yr - 3 && sk.year <= yr`,
   where `yr` is the last year in `P.hist` — and the history lags the world by one year. Measured: at year 1694,
   `histLast: 1693`, skill year 1694 → **no candidate**; at 1696, `histLast: 1695` → `"Woolback discovered healers."`
   (`probe-strip.log`, `STRIP_YEAR` 1694 and 1696). So a discovery is only advertised from the following year onward.
2. **Even then it is last in line.** A discovery carries rank 6 of 8 (`story.js:226`, below extinction, collapse,
   climate, war, leap and settlement), and the strip shows one subject for 30 seconds (`story.js:274`). In the observed
   window a rank-1 collapse line and an extinction line held it the whole time: `"Woolback numbers are crashing: 602 → 230
   in 5 years."` beat `"Woolback discovered healers."` in the same candidate list.
3. **Nothing else surfaces it.** No banner (`KIND` has no rule), no dock badge, no map marker; `P.events` is read only by
   the banner filter.
4. **The record has no place in it.** The text names a house — "of the house of Reyeren" — not a town, and the ledger
   entry carries no town id, so even Why? cannot fly the camera there. The one screen that can ring the towns that know a
   skill is the Technology panel, behind dock → Peoples → a collapsed section → pick the people → pick the skill.
   That is the literal answer to "couldn't see where": the game never stores the place with the discovery, so no surface
   can point at it.

It is not "too brief" in the seconds sense — it is *late* (a year), *low-ranked* (rank 6), and *unlocated*.

One incidental: at ×64 the phone reported `"asked ×64, reaching ×7: this device is behind"` throughout
(`probe-live.log` `CARD_TEXT`), so events arrive faster than the 30-second strip can retire them, which widens the
window in which a discovery is outranked.

## 4. Proposed fixes (up to three, smallest first)

**A. Banner the discovery — `frame.js`.** Add one pattern to `KIND` (`frame.js:417`) for a skill learned
(`/\b(discovered|learned|first worked out|became known for tending)\b/i`, mapped to a new `skill` band). The text already
exists in `P.events` and the banner already carries the Why? button, so the player gets a banner with a recorded cause
attached, once per learning. Files: `frame.js`. Tests to touch: `tests/v_story.js` (banner kinds), plus a new check that
a `learned` feed line produces a banner.

**B. Put the place in the record — `sim.js`, `persons.js`.** The maker person already knows their settlement (`p.st`), and
`persons.js:692` returns them to `sim.js:2406`; add the settlement name to the recorded cause and the settlement id to the
ledger entry (`t:`), so the Why feed's existing `data-fly` (`ui.js:212`) can jump to the town. Files: `sim.js`
(`learned` entry text/cause and `t`), `persons.js` (`learned()` returning `stName`), with `ui.js` unchanged if `t` is set.
Tests: `tests/t_ledger.js`, `tests/t_ledger` + a `v_visual005_r3`-style check that a Why row can fly.

**C. Let the discovery win the strip, on time — `story.js`.** Test the year against `P.year` rather than the lagging
`hist` year, and move `discovery` above `settlement`/`ordinary` in `ORDER` (or give a discovery a one-shot strip that
holds 30 s regardless). Files: `story.js`. Tests: `tests/v_story.js`.

Any one of them makes the event noticeable; B is the one that answers "where", and A+B together would have made the
owner's moment visible and located.

## 5. Evidence in this branch

| file | what it is |
| --- | --- |
| `probe-live.js` | loads the fixture, finds the healer year through the game's own step, replays it at ×64 with recorders, photographs the phone |
| `probe-strip.js` | asks `Story.candidates(P)` what the strip had to offer at 1694–1696, with ranks |
| `probe-live.log` | `SEED`, `FOUND`, `RECORD`, `CALIB`, `FF_B`, `DURING`, `SURFACE`, `STRIP`, `BANNERS`, `STORY_LINES`, `PEOPLES_PANEL`, `PEOPLE_CARD`, `CARD_TEXT` |
| `probe-strip.log` | `STRIP_YEAR` for 1694 and 1696, `HEALER_CANDIDATE` |
| `phone-4-year-1694.png` | the phone at the year the Woolback learned healers |
| `phone-6-year-1696.png` | the phone two years later, when the candidate existed |
| `phone-peoples-panel.png`, `phone-people-card.png` | where the word "healers" actually is: two taps in |

Limits: one fixture, one seed, one device profile, bun-hosted Playwright; the healer *person* path (a sickness within 60
years) was not exercised on this world because its last plague was 929 years before the discovery — that path is read
from `persons.js:459-463` only.
