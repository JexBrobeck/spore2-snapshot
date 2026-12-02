# VISUAL-005 revision 2 — evidence

Branch `visual-005-living-atlas-interface`, resumed from Revision 1 (`78d8930`, evidence `d98d001`). Nothing here is merged or accepted.

## Files changed

| File | Why |
| --- | --- |
| `frame.js` | Atlas rail rewritten to report every real suspension condition (manual pause, close-up, cell stage, battle, save hold) with all reasons, deep time and behind-speed; armed notice now reads every `[data-tool]` in the document, describes the target per tool and sits in the clock card; panel is a nonmodal dialog named by its own title with focus in/out; Escape disarms before closing. |
| `frame.css` | Rail wraps instead of truncating; phone crumbs stay one scrollable line with 30 px targets; armed notice styled inline in the clock card; reduced-motion rule. |
| `view.js` | Travel crumbs are real buttons with travel names, `aria-current` on the current scale, focus retained across the re-render for keyboard activation, and a "selected" chip when selection is not where the camera is. |
| `tests/t_visual005_r2.js` | New Node contract test (runs here) — 19 checks. |
| `tests/v_visual005_r2.js` | New browser page test for `tests/serve.js` — authored, **not executed here** (see limits). |

No simulation, clock, scheduler, save, terrain or renderer file was changed.

## Commands and results

```
node tests/t_visual005_r2.js        exit 0   19 passed, 0 failed   → t_visual005_r2.txt
node tests/t_loadorder.js           exit 0                          → t_loadorder.txt
node tests/t_rendered_frame.js      exit 0                          → t_rendered_frame.txt
node tests/t_saves_model.js         exit 0                          → t_saves_model.txt
```

Node v24.22.1, 2026-12-02T06:15Z, Linux cloud VM. `tests/run.js` (all suites) still exceeded the five-minute command limit, so suites were run individually as above.

## Browser observations (cloud browser, 320 × 899)

The tab available to this session was 320 × 899; 1400 and 400 were not reachable because the Playwright CDP connection failed (`connectOverCDP` timeout) and the preview tools expose no viewport control. Revision 1's 1400/400 screenshots remain in `../r1/`.

Measured through `preview_evaluate`:

- Rail: "World running"; after the real Pause button, `reasons: ["by you"]`; with `window.__saveHold = true` it adds "while a save is written"; close-up view adds "while you watch a close-up" — combined reasons render as one sentence and neither line clips at 320 px, nor overlaps the clock (`overlap: false`).
- Deep time: `deepTime: 10`, meta "deep time 10 yr a step".
- Armed: quake → "Earthquake is armed: tap the map to shake it. That tap changes the world."; Escape disarms (`aria-pressed=false`), year unchanged; `design` (the button outside `#tools`) is detected and reads "…tap the land to set the new species down"; `moveland` reads "pick a tile, then tap where it goes".
- Panel: `role=dialog`, `aria-modal=false`, `aria-labelledby=sheet-title`, title "Game", focus moves to the panel on open, Escape closes it and focus returns to the `game` icon.
- Crumbs: `#crumbs` is `role=navigation`, the first crumb is a `BUTTON` named "Travel to the solar system"; Enter travels to the system view and focus stays on the trail ("Travel to the solar system").
- Layout: crumbs one 32 px line, fully visible; armed notice inside the clock card (237–292 px), covering neither map nor tile card.

Screenshots: `narrow-after.png` (running, phone), `narrow-armed.png` (armed quake with Cancel). The browser re-served a cached `frame.css`; the measurements above were taken after swapping in a cache-busted stylesheet link for the session, which is a testing measure, not a product change.

## Not done / not verified

- `tests/v_visual005_r2.js` was **not executed**: `playwright` is not installed in this workspace and the chat browser's CDP endpoint refused the Playwright tool on every attempt. It is written against `tests/serve.js`'s contract and should be run where Playwright exists.
- No 1400 or 400 px browser run in this revision; no screen-reader traversal; no real Tab-order walk (focus was set programmatically and then activated with a real Enter key); no save/resume or organism-inspection walkthrough of the full demonstration; no performance measurement.
- Energy "spends nothing" is weak on this page because it loads in creative mode (∞); the year is unchanged, which is the stronger reading.
- Pre-existing: the zoom buttons sit close to the tool column, and the phone tool column runs behind the bottom card.
