# CLAUDE-001 — Induction report

**Author:** Claude (Development Director, appointed by DIRECTOR-001, 2026-12-03).
**Canonical pin played:** `main` = `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`.
**Branch:** `director/claude-001-induction`, documentation and evidence only.
**Nature:** this package changes no code, simulation rule, save schema, reference hash, test expectation or threshold.
It merges nothing and accepts nothing.

---

## 1. What I did, in order

1. Read `PLAYTEST-CHARTER.md` (v1.0 + Annex A) and `AI-COLLABORATION/README.md`. I read **nothing else** before playing.
2. Played canonical `5011a3c` for about 40 minutes through the ordinary start screen, in a fresh world and then in the
   `mature` fixture.
3. Wrote `evidence/FIRST-IMPRESSIONS-RAW.md` **before** opening any team assessment.
4. Played the previews: Living Atlas `810af9c`, M5 `13f407c`, Terrain R3.1 `d08d5b1` and Fauna R5 `18b5653`.
5. Read the orientation records: ONBOARDING-SUCCESSOR-002-F (`e0ab5eb`), INTEGRATION-COMPATIBILITY-001 (`52b6fdf`),
   PLAYER-002 (`0ce9be2`), the HYPER-AUDIT-002 reconciliation (`7bf0ba3`), WORLD-PERSISTENCE R1/R4 READMEs, the audit
   ledger and the auditor channel headings. CODEX-004 (`a71f873`) was read at stat level only, since it is an evidence
   archive.
6. Issued Wave 0 interim directives on the Project Owner's request mid-induction (recorded in `DECISION-REGISTER.md`).
   Codex completed DIR-W0-C1 at `6d99d39` during the induction.

## 2. Environment (charter §2)

| Item | Value |
|---|---|
| Build | `5011a3c` (canonical). Previews at the four pins above, each in its own `git worktree`. |
| Browser | Google Chrome for Testing 158.0.8127.88, headless (`--headless=new`), Linux container |
| Renderer | WebGL2 via ANGLE → Mesa **llvmpipe** (software). **No GPU.** No frame-time figure here is a performance claim. |
| Viewport | 1440×900 CSS px, DPR 1. **No phone-width session was run** (see §5). |
| Server | `python3 -m http.server`, bound to 127.0.0.1, one port per build (separate origins, so separate storage) |
| Profile | Disposable `--user-data-dir=/tmp/s2prof-canon`. No real user save was accessed. |
| Input | Mouse, keyboard and file dialogs sent through Playwright (`evidence/player-input-driver.py`), with screenshots as my only view. The paste route used `fill()` with the unmodified fixture text. |
| Not used | Lab, `?lab`, `?nostart`, `tests/serve.js`, browser console, `window.__*` handles, edited saves |
| Seed | Not shown by the game; recorded as unavailable. Worlds: "Vesnu" (Find a star, Normal, goals on) and "Ixlo" (`mature` fixture, year 148). |

**Disclosure on charter A5 ("no scripted driving").** I have no hands. Every action went through the same input events a
player produces (clicks, keys, wheel, drag, file choice, paste), and I read the result only from screenshots and visible
page text. I never evaluated script against game state. One capability check (WebGL support) ran in a separate blank
tab. I read source in exactly one place, `vis3d-loader.js`, **after** observing CL-004, to rule out a missing
dependency. That check is labelled as such and is not used as evidence of behaviour.

## 3. Headline

**Spore 2 is a genuinely deep, honest simulation wearing a debug-tool costume.**

- **Its history is excellent.** The civilization ledger produces earned, causal history: councils, a named first voice,
  shells adopted as money, a price rule made "after grain prices soaring in bad years", a ruler commissioning a burial
  mound "judged 25 years of work". Every toast has a "Why?" that returns a *recorded* cause.
- **Its deep-time spectacle is excellent.** At 1 Myr/step, 40 seconds rearranged the continents, greened the land, and
  delivered a meteor and an extinction. That is the best moment in the game, and it costs one click.
- **The skill tree the project description asked for already exists and works.** It has prerequisites, body gating
  ("too poor a grip to hold a tool"; "only a sea people would need this") and wheel → writing → philosophy → science.
- **Its face and its front door are the weakest parts.** The first 30 seconds contradict themselves. Primary views are
  hidden. The default globe is a washed-out grey ball. The art reads as placeholder everywhere except the low-poly
  Close-up and the terrain lab.

The team's research has been asking "can this subsystem be made correct?" The player's question is "what am I looking
at, and what can I do?" The second question is now the bottleneck.

## 4. Findings (charter §5–§7)

IDs are `CL-NNN`. Severity and confidence are kept separate. "Repeated" means I reproduced it at least twice.

| ID | Category | Sev | Conf | Finding | Repro |
|---|---|---|---|---|---|
| CL-001 | UX | P2 | High | Welcome card contradicts the UI: tells you to press **Fast forward** (no such control), says tools are in "tabs at the bottom" (they are top-right and left), and says Deep time **10,000** while the Next hint says **1 million**. | Repeated: canonical and Atlas, fresh world |
| CL-002 | UX | P2 | High | Globe / System / Close-up / Cells are reachable only under **Game › Jump to** (or by wheel-zoom, which did not respond for me on the globe). Eleven left-rail and six top-right icons have no labels. Atlas adds a label only when a tool is armed. | Repeated |
| CL-003 | UX | P2 | High | **Close-up opens paused** and looks dead ("Born 0 · died 0 · calls 0", no motion). Only pressing Play reveals the living scene. Nothing prompts it. | Repeated, two visits |
| CL-004 | INVESTIGATION | P2 | Medium | The **3D** button produced no visible change and no message on two attempts (World view, paused). WebGL2 is available. Globe via Jump to works. The loader has a fallback message path, so "silent no-op" is the anomaly. | Repeated in one session; software GL caveat |
| CL-005 | INVESTIGATION | P3 | Low | **Tap-to-follow** in Close-up selected nothing in four taps (moving and paused targets). | Repeated; headless picking caveat |
| CL-006 | BUG / DOC | P2 | High | **IMPORT-001.** Import › Choose file refuses `tests/fixtures/*.s2w.txt` (the `S2W:` text form) even renamed `.s2w`. Export downloads raw gzip, which Choose file accepts. The text form loads only via paste. **Independently reproduced by Codex 6/6** (`6d99d39`). Charter Annex A2 is wrong for this pin. | Repeated, 2 fixtures + own export |
| CL-007 | UX | P3 | High | Calendar and geological clocks leak into numbers: a lineage "lived 10 years" while 10 Myr passed. | Observed many times in the lineage archive |
| CL-008 | UX | P3 | High | At speed, event toasts replace each other faster than "Why?" can be clicked. There's no recent-events tray in the map view (the feed lives in Peoples). | Repeated |
| CL-009 | DESIGN | P2 | High | **Designer.** (a) Evolve and Devolve move between components, so I devolved a brain by accident. (b) Hands are reached through **Feet → Hooves → Hands**, which contradicts the owner's recorded design intent that hands, feet and hooves are sibling paths from fins/legs. (c) A red rule message ("Evolve fins into legs first") greyed out **Set it down** but had already applied Hooves to a winged animal. | Single session; (b) visible in the option list |
| CL-010 | INVESTIGATION | P3 | Medium | Extinction cause reads "the world was full: **12 animal lineages**". A hard lineage cap would shape every player's sense of biodiversity. Is it intended, and is it surfaced? | Observed once; design check |
| CL-011 | INVESTIGATION | P3 | Medium | `mature`: eight skills all "learned in **year 41**, works at 80%", which reads like a bulk grant (or a fixture recipe), not emergence. | Fixture state; check recipe |
| CL-012 | UX | P2 | High | Technology lists Science, Industry, Bronze, Germ theory as "**within reach at 100%**" though Writing and Philosophy are unknown. The label seems to mean body-capable, not reachable. | Visible in one panel |
| CL-013 | BALANCE / INVESTIGATION | P3 | Low | `mature` at ×4: 9 → 33 towns and 3,780 → 34,915 people in 28 years. The owner has asked before for settlements to appear later. Check that both figures are the same measure. | One run, matched pin |
| CL-014 | UX | P3 | High | Template text: "Built a storage pits", "Gripper galkorholm grew into a village", "Galkora: Galkora:", "Gripper an idea of their own took hold", "in 1 years". | Repeated in feed |
| CL-015 | PERF / STABILITY | P3 | Medium | After the file dialog the whole page scrolled up, leaving a black band at the bottom. | Once |
| CL-016 | UX | P3 | High | The Next card clips its third line. On M5 a new "PLANETARY SHAPING" label overlaps it. | Repeated |
| CL-017 | DESIGN | P2 | Medium | The canonical globe is washed out (grey veil, continents faint). The M5 globe at the same viewport is clear. | One each; software GL caveat |
| CL-018 | UX | P3 | High | "Wipe out all life" sits at the top of the Life panel with the same visual weight as benign presets. I did not press it. | Visible |
| CL-019 | OBSERVATION | P4 | Medium | Loading `mature` switched the session to creative/∞, while my Goals count carried over. Profile-level goals: check intended. | Once |
| CL-020 | OBSERVATION | P4 | High | Fixture species use fixed names ("Gripper", "Woolback") the owner asked to retire on 27 Nov. My fresh world's names were random. The fixtures predate that decision. | Fixture data |
| CL-021 | OBSERVATION (positive) | P4 | Medium | **Relevant to AUD-010:** the canonical page at the exact pin loaded and played for about 40 minutes with **zero page exceptions** (one benign Google Fonts tunnel failure). Software GL, headless. This is not a page gate. Codex's smoke (`6d99d39`) also passed. | Whole session |

## 5. What I could not do

- **Phone width.** The owner plays mainly on a phone. I played only at 1440×900. This is the largest gap in my
  induction and is the first item of my own next session (`TEAM-ASSIGNMENTS.md`, Claude lane).
- **Real GPU.** Every 3D impression is from llvmpipe. CL-004, CL-005 and CL-017 need a GPU host before they can be
  classified.
- **Long unattended runs and stress modes** (charter §3C). Not attempted in this window.
- **The Cells stage and the System view.** I saw the System entry but did not play it.
- **Freebuff's VIS-LAB-001 and the M2–M4 pins.** Read the report; did not open them.

## 6. Where my independent view agrees and disagrees with the team

Recorded **after** my first impressions were written (`evidence/FIRST-IMPRESSIONS-RAW.md` is unedited).

- **Agrees with PLAYER-002** that the gap is "information visibility, not missing simulation", that the walked surface
  reads as "a diorama of props", and that the M5 globe is the strongest planetary image. I reached all three before
  reading it.
- **Agrees with INTEGRATION-COMPATIBILITY-001** on the risks (cross-world stale resources, coordinate contracts, saves
  changing behind UI work) and that Atlas is a separate slice from canonical.
- **Disagrees with INTEGRATION-COMPATIBILITY-001 on ordering.** It puts the Atlas UI slice behind host and early visual
  continuity audits, and the player-facing fixes behind lifecycle contracts. My view: Atlas plus a small set of
  copy and UI corrections are the cheapest player-visible wins in the repository, and they touch none of the contracts
  the sequence is protecting. They should go **first**, as their own candidate (DEVELOPMENT-DIRECTION §9).
- **Disagrees with the project's current centre of gravity.** Most open engineering effort (M6 terrain, WP-03c fauna,
  PERF-003, VIS-LAB-001, WORLD-PERSISTENCE) sits in experimental lanes the player cannot reach from `index.html`. The
  campaign rebalances that, without discarding any of it.

## 7. Evidence

`evidence/` holds 24 screenshots named by build (c = canonical, a = Atlas, m = M5, t = terrain, f = fauna), the unedited
first-impressions file and the input driver. Key frames:

| Frame | Shows |
|---|---|
| `c02-world.png` | Welcome card contradicting the UI (CL-001) |
| `c07-40s.png` | 62 Myr after 40 s: rearranged continents, green land, meteor |
| `c09-why-extinct.png` | Recorded cause for an extinction; the 12-lineage cap (CL-010) |
| `c24-evolved.png` | Designer: accidental devolve, Hooves on a winged animal, disabled Set it down (CL-009) |
| `c26-game.png` | Primary views hidden under Game › Jump to (CL-002); "Your AI voice" |
| `c28-globe-out.png` vs `m02-globe.png` | Canonical vs M5 globe (CL-017) |
| `c29-closeup.png` vs `c31-closeup-play.png` | Close-up paused vs playing (CL-003) |
| `c38-imported.png` | Import refusal and page offset (CL-006, CL-015) |
| `c42-mature.png`, `c46-mature-map.png` | `mature` at year 148 and year 176 (CL-013) |
| `c44-tech.png` | Skill tree with body gating (CL-011, CL-012) |
| `a04-armed.png` | Atlas armed-tool notice and status rail |
| `t02-terrain-walk.png` | Terrain R3.1 walkable forest |
