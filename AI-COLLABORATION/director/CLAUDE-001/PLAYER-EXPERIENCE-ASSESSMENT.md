# CLAUDE-001 — Player experience assessment

Companion to `INDUCTION-REPORT.md` (environment, findings table, evidence). This document is about what playing feels
like. The unedited impressions written before I read any team verdict are in `evidence/FIRST-IMPRESSIONS-RAW.md`.

---

## 1. Canonical `5011a3c`: the session as a player lives it

### Minute 0–1: the front door

The start screen sits over a world that is already running behind it ("Year 1, northern autumn" ticking under the
modal). Unselected options are solid red and selected ones get a yellow outline, so every unchosen choice looks like an
error. Find a star and the custom-system panel are shown at once. Start works.

Then the welcome card gives three instructions. Two refer to controls that aren't where it says (CL-001). The Next hint
in the corner gives a third, conflicting instruction. **A new player's first act is to be misled.**

### Minute 1–3: tapping the world

Tapping land gives a clean, informative card: biome, coordinates, temperature range, rain, cloud, albedo, plate, growth,
"Good building stone here". The ocean gives plankton share. A toast reports "Rain on land falling: 929 mm → 794 mm in 1
years · Why?". It's clear, honest and slightly clinical. The player learns the world *measures* things, but not yet
what they can *do*.

### Minute 3–5: deep time, the best moment in the game

Following the Next hint (1 million years a step, ×16): in forty seconds the land went from bare tan to green, **the
continents visibly drifted into a new arrangement**, a meteor struck, and lineages died out with recorded causes.
Goals ticked ("A balanced world", "A full biosphere +150 energy"). **This is the hook. It is Planetary Life's promise
delivered.**

### Minute 5–15: reading life

The Life panel opens on a designer and a "Wipe out all life" button. The actual lineage list, the most interesting
thing on the planet, is collapsed at the very bottom. Once found, it's rich: 14 plant, 10 fungus and 15 animal
lineages with traits, shares, energy budgets and parentage, plus an archive of 156 deaths. But it is a wall of text,
and lineage ages are in calendar years while each "year" was a million years (CL-007).

The organism card (via an animal chip on a tile) is good: stats, diet, mind ("1.64× instinct (was 1.19), sharper than
its rivals"), senses, and a tool readout, "10% grip, by mouth: too poor a grip to hold a tool". That line is the
project's tribal-stage idea, live in the UI. The portrait is a placeholder blob.

### Minute 15–20: the designer

A full-screen component editor with an energy budget and a plain-language "What its parts give" list. It's functional
and well explained. It's also fiddly: the Evolve button's position depends on the component, and an option chain puts
Hooves between Feet and Hands (CL-009). The creature drawing is a brown oval with paddles.

### Minute 20–30: the hidden half of the game

I found Globe, System, Close-up and Cells only by opening the settings gear: **Game › Jump to** (CL-002). The canonical
globe was a grey, washed-out ball (CL-017). **Close-up opened paused and looked dead** (CL-003). Pressing Play turned it
into the best-looking scene in the build: a low-poly riverside forest, fliers hunting, "Born 43 · died 45 · caught 34 ·
calls 200 · ideas 2 · passed on 2", "Dendul #73 caught Terul #82". The planet calendar stayed frozen at year 475 while
I watched, so the promise "watching never changes the world" is visibly kept.

The same settings panel has **"Your AI voice"**: an endpoint that takes {dossier, question, prompt} and returns
{answer}, used by questions typed in Close-up. It's the hook for the project's stated end goal, buried below the
temperature units.

### Minute 30–40: civilization (`mature` fixture)

Import refused the fixture (CL-006), and paste worked. The history is the strongest writing in the game: leagues
founded with councils of elders, named first voices, deaths of old age, shells as money, a market rule after bad-year
grain prices, a ruler commissioning a burial mound the stewards judged at 25 years of work. The tech tree is the skill
tree from the project brief, with body gating. **This layer answers the charter's §12 question "yes".**

It also shows its seams: a 4× population jump in under three decades (CL-013), templated entries (CL-014), bulk-learned
skills (CL-011) and "within reach" labels that aren't (CL-012).

---

## 2. Charter §9 evaluation (canonical)

| Area | Verdict | Evidence |
|---|---|---|
| Simulation integrity | **Strong.** No impossible state seen. Systems kept running through a meteor, extinctions and a load. Zero page exceptions in about 40 minutes. | CL-021 |
| Ecology | **Present, mostly legible through text.** Producers, decomposers, herbivores and hunters coexist. Extinctions carry causes. Biodiversity is capped (CL-010). | `c09`, `c14` |
| Evolution | **Observable and causal in the archive; weakly visible on the world.** Lineages, parents and furthest traits are recorded. Adaptation is visible as trait text, not on bodies. | `c14`, `c16` |
| Civilization | **The strongest layer.** Growth, institutions, economy and monuments emerge with causes. Pacing is suspect. | `c42`–`c46` |
| Player experience | **Agency exists but is hard to find. Feedback is honest but text-bound. The reason to keep watching is real, and it isn't presented.** | CL-001/002/003/008 |

**§12 answer.** *Understandable enough to investigate:* yes, for a patient player who finds the panels. *Unpredictable
enough to stay interesting:* yes. *Coherent enough that history feels earned:* civilization yes; biology partly,
because it reads bookkept rather than lived.

---

## 3. Previews

### Living Atlas `810af9c` (chrome-only slice off canonical)

It does what it claims. The status rail says "World running" / "World paused — by you". Arming a world-changing tool
raises a red "Lower land is armed: tap the land to sink it. That tap changes the world." with a **Cancel**, and labels
the armed rail icon. Escape closes a panel and returns focus to its icon. The breadcrumb is no longer occluded.

**Player verdict:** a small, genuine reduction in confusion that addresses part of CL-002. It doesn't fix the welcome
card, hidden views or paused Close-up. **Recommend as the first integration candidate** (DEVELOPMENT-DIRECTION §9).

### M5 Living Planet `13f407c`

The **globe is the best planetary image in the project**: readable biomes, a crisp ocean and limb, drag-to-rotate, and
watching continents green on a turning sphere is a stronger version of canonical's best moment. The flat map is
unchanged. Close-up on a barren tile became a flat top-down "surface observation", which is a different presentation
from canonical's 3D Close-up, and the continuity between the two is not explained. A new "PLANETARY SHAPING" label
collides with the Next card.

**Player verdict:** the globe is worth the integration cost. The rest needs a deliberate decision, not a branch-head
promotion.

### Terrain R3.1 `d08d5b1` (`spike2/live`)

A walkable first-person, metre-scale low-poly forest on recorded geography, with tiles streaming as you walk. It is
the "stand on the planet you evolved" fantasy, and it already looks coherent in the faceted style. It reads as a
diorama: repeated umbrella fungi, flat ground, no contact shadow. That matches PLAYER-002.

### Fauna R5 `18b5653`

At the documented quadruped fixture the opening frame showed **no visible animal**, and on `site=grass` one animal was
a brown speck. This agrees with R5's own verdict: the framing is too distant to judge, and three of six body plans
fail as living forms. **At the distance a player actually views animals, the issue is presence and scale cues before
it is mesh topology.**

---

## 4. What the player is missing most, ranked

1. **A front door that tells the truth**: accurate first instructions, one obvious next action, and the views and
   tools labelled.
2. **The world as the interface**: lineages, peoples and events shown *on* the planet (markers, ranges, a recent-events
   tray), not only in panels.
3. **One way to move between scales**: the owner's 25 Nov wish for a continuous wheel/pinch zoom, Planetary
   Life-style. Today it's Jump-to buttons plus inconsistent wheel behaviour.
4. **A face for life**: organisms that read at the distance players see them, in one consistent style.
5. **The AI voice brought forward**: the project's distinctive goal is already plumbed in and buried.

The simulation doesn't need to get deeper for any of these. They are presentation, copy, navigation and integration
work.

## 5. Phone

The owner plays mainly on a phone in the Claude app and in Safari. **Nothing here was observed at phone width.** Every
item in §4 must be judged at 400×850 and on the owner's phone before it is called done. That's built into the campaign
acceptance criteria.
