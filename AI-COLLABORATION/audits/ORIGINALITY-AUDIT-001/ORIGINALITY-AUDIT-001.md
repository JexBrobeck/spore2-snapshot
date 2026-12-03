# ORIGINALITY-AUDIT-001 — G-A8

2026-12-03 · GPT-6.2 independent auditor · OWN-REL-1

**Pin:** `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5`. **Disposition:** preliminary risk inventory; public-release clearance withheld pending complete provenance, asset and visual comparison. Not legal advice. No host use, code modification, simulation rule changes or reference changes. This record is for relay, not a claim that a repository commit was made.

## Method and limitations

Exact-pin GitHub source inspection; public developer descriptions of Planetary Life; US Copyright Office and USPTO guidance. GitHub code search returned no results even though direct file reads revealed explicit references; consequently this is a targeted file inventory, not exhaustive repository grep. No complete asset tree, original source comparison, side-by-side gameplay capture, font binary verification, ownership-chain investigation or formal trademark clearance was completed. An explicit reference establishes design influence, not copying of source code or an infringement determination.

## Findings

| ID | Pin location | Class | Evidence / recommendation |
|---|---|---|---|
| OR-01 | `index.html:11`; `editor.js:33` | Specific expression / trademark | Spore 2 Planet Lab title and player-facing design import refusal. Independent public title before release; Second Spore internal only. |
| OR-02 | `start.js:1–3,14–35`; `frame.css:164` | Specific expression / uncertain similarity | Header expressly identifies Planetary Life New Game panel as layout reference. Independent startup workflow, visual hierarchy, wording and style. Retain custom-orbit functionality. |
| OR-03 | `editor.js:1`; `frame.css:190` | Specific expression / uncertain similarity | Editor explicitly described as laid out after Planetary Life. Independently redesign editor composition, component art, hierarchy and interaction. Preserve biological capabilities. |
| OR-04 | `frame.js:1–2`; `frame.css:79`; `input.js:13` | Specific expression / mechanic | Explicitly referenced fullscreen map edge controls, solar-system card placement and explanatory sliders/tooltips. Generic fullscreen map/tooltips can remain; assess cumulative visual arrangement and copy. Living Atlas is a distinct design direction but the new candidate is not the audited pin. |
| OR-05 | `cells.js:10–12,136,168–180` | Mechanic/idea; uncertain cumulative expression | Coats and organelles govern kingdom; fixed 10-cell colony threshold explicitly attributed. Community discussion corroborates ten-cell progression. Independently justify or redesign progression, organelle icons, text and interaction; no arbitrary numeric change or reference recut. |
| OR-06 | `sim.js:153–167`; `powers.js:27–54,58` | Mechanic/idea; uncertain cumulative expression | Energy collector, mutation and reproduction modifiers, climate and gas interventions, artifacts, slots and energy unlocks. Planetary Life developer announcements establish overlapping artifact functions. Exact names, costs and visual equivalence not established. Compare and independently design economy/interaction, identity, icons and copy. |
| OR-07 | `sim.js:36`; `input.js:13` | Mechanic/idea | Surface albedo and controls linked to reference game; scientific concept is generic. Keep independently justified physical model, review visual/copy expression. |
| OR-08 | `powers.js:9`; `start.js:12,44,47,54`; `input.js:80`; `index.html:440,443`; `editor.js:33` | Internal compatibility / trademark inventory | IndexedDB, local storage keys, design marker and public error. Do not blanket replace persisted identifiers. Maintain old imports/saves or explicit migration; rename public strings separately. Root package.json and manifest.json not found at tested paths; package metadata elsewhere remains unverified. |
| OR-09 | `index.html:10,12–13`; `vendor/three/LICENSE` | Third-party | Inline SVG favicon: provenance unverified. Google Fonts Chakra Petch and IBM Plex Sans: OFL families; record exact source/version and notices if distributed, review remote font dependence. Three.js MIT notice present (copyright 2010–2023); verify all distributed vendor files/version and keep complete notice. |
| OR-10 | Entire release tree | Uncertain | No complete inventory of images, audio, models, fonts, fixtures, datasets, generated code or build dependencies; no assertion that none exists or all are owned. Record source, author, version, license, modifications, redistribution terms and artifact hash for each. |

## Recommendations by exposure

1. Public brand: retain Second Spore only as internal codename; choose independently cleared title. Search trademark classes 9 and 41, relevant territories, common-law names and store listings; counsel decides. Do not imply EA/Maxis affiliation.
2. Design provenance: preserve old history and explicit references; do not erase attribution to make the project appear independent. Build independently designed New Game, organism designer and UI visual language, with annotated before/after comparisons. Keep independently authored mechanics and science.
3. Cell and intervention mechanics: produce rationale and comparison matrix. Any actual rule change needs Director authorization, deterministic/regression evidence and adopted reference policy. Do not change values simply for cosmetic difference.
4. Distribution: add a third-party notices register and complete asset/dependency manifest; verify Three.js distribution, OFL notices and all generated/provided assets. Record human authorship and AI assistance, terms and contributor rights for counsel. Consider local fonts for offline/privacy reliability only as separate decision.
5. Counsel review: compare actual play/captures of the reference game and exact release candidate; review source provenance, trademark clearance, copyright/expression, applicable patent and contractual questions. No inferred license to reuse third-party art or code.

## Public evidence

- US Copyright Office, Games: https://www.copyright.gov/register/tx-games.html — ideas and playing methods distinguished from protectable expression.
- Library of Congress, video game copyright: https://blogs.loc.gov/copyright/2022/09/find-video-games-in-copyright/ — software and audiovisual material.
- Planetary Life official store: https://store.steampowered.com/app/2471970 — planet shaping, life/evolution, cell stage.
- Planetary Life developer artifact announcement archive: https://store.steampowered.com/news/posts/?enddate=1702083774&feed=steam_community_announcements — energy extraction, albedo, reproduction, mutation modifiers.
- Community corroboration (not primary): https://steamcommunity.com/app/2471970/discussions/0/603039550639497197/ — ten-cell progression and coat distinctions.
- EA official SPORE: https://www.ea.com/games/spore/spore
- USPTO likelihood of confusion: https://www.uspto.gov/trademarks/search/likelihood-confusion
- Three.js MIT: https://threejs.org/license/ (current upstream; pinned repository notice independently read).
- IBM font licensing: https://www.ibm.com/design/language/typography/typeface/
- Chakra Petch license overview: https://fontwell.online/fonts/chakra-petch/ (upstream exact font license file not retrieved).

**Verdict:** Independent-release direction supported as a project goal, not legal clearance. Target the named expressive surfaces and complete the provenance audit; do not discard the simulation because it shares general ideas with another game. No evidence in this targeted review establishes copied proprietary source code, but no source-code originality guarantee is possible.
