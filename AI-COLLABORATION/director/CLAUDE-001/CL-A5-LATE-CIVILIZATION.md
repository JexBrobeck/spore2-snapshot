# CL-A5 — Late civilization: war, realms and battle (playtest)

**Pin:** `main` `5011a3c` (clean worktree). **Date:** 2026-12-03, about 10:45 CST. **Environment:** headless Chrome 158,
software GL, 1440×900, disposable profile `/tmp/s2prof-war`. **World:** `wartorn` fixture by paste (Ixlo, year 446:
2 peoples, 12 towns, 1 war). **Session:** Peoples feed at load → ×4 for 80 s (years 446→473) → Planet numbers →
battle notice → Watch it → outcome.

## What a player sees

- **History with texture.** A war between two leagues of the same people, with war leaders on both sides from the same
  house (Oaroas): a cousins' civil war. "Fechekel, of a poor house, began to speak for the hungry" (and later Lefeklo
  in another town). "The eldest child inherits the land." "Gripper came to believe that the river gives life", with
  shrines paid for by leagues. Salt adopted as money beside shells. Councils whose first voices die of old age and are
  succeeded. (`lategame/w01`)
- **Ideas toward technology.** "had an idea of their own toward writing: marks can hold a count after the counter has
  gone (their 30th)". The numbers panel: "Ideas unwatched 71 (3 took hold)".
- **A battle you can watch.** A tap-in notice ("A battle: the Gripper of Hycoren came against Pelwymar… Watch it. The
  planet waits while you watch."). Two spear formations close, melee, bodies fall, the attackers retreat, a lone
  standard-bearer holds, and a banner reads "**Pelwymar held the field**". (`w06`–`w08`) The owner's battle design
  (watchable, planet paused, no player help inside battles) is implemented.

## Findings

| ID | Category | Sev | Conf | Finding |
|---|---|---|---|---|
| LG-01 | BALANCE / INVESTIGATION | P2 | Medium | **Technology is frozen.** Both peoples are at 9 of 31 skills, "newest: stone tools", at year 473, which is the nine the fixture recipe granted at year 41 (DIR-D20). After about 430 years: 71 ideas, 3 took hold, and writing's 30th idea still hasn't unlocked it. Either the natural pace is far slower than the owner's vision of evolving technology, or something is blocking it. |
| LG-02 | BALANCE | P2 | High | **Settlement explosion, second fixture.** 12 → **42 settlements in 27 years** (Planet › numbers). The coasts saturate with identical town glyphs. It's the same pattern as CL-013 on `mature`, so not a one-off. |
| LG-03 | DESIGN | P3 | Medium | The war has been "1 going on" for 28 years with 1 raid, 0 conquests, 0 sacked. The war record is mostly inert, though one battle did occur in the window. |
| LG-04 | UX | P2 | High | **Battle sides are indistinguishable** in a same-people war: both armies are the same yellow, with one banner. The "(attacking)" side label is hidden behind the Next card. The field is bare. |
| LG-05 | INVESTIGATION | P3 | Low | Seven villages "grew into a town" all in the load year (446). Possibly an on-load threshold re-evaluation. |
| LG-06 | UX | P3 | High | Template text again: "Gripper beljun grew into a town" (lowercase town), "Built a storage pits" (CL-014). |

## Dispositions (recorded as DIR-D29–D31)

- **LG-01, LG-02, LG-05 → G-A4** (GPT-6.2, read-only, now, since it's waiting for FRONTDOOR): TECH-AND-GROWTH-PACE-001.
  No tuning before the attribution is known. Together these are the biggest gap between the simulation and the owner's
  recorded vision (technology, buildings and governance that *evolve*; settlements that come later and grow
  organically).
- **LG-04 → Phase D (FACE-OF-LIFE)** as a battle-readability item: side colours from realm or league banners, the
  attacker label never occluded. LG-06 is already covered by F-A1 item 9.
- **LG-03** stays an observation until G-A4 reports.
