# Interface design system

**Scope:** audit and proposal only. No production page is redesigned here. The system is a small set of tokens
and component contracts that could be adopted incrementally.

---

## 1. Sources inspected

| Source | What it contributes |
|---|---|
| Canonical `index.html` / `frame.css` / `frame.js` | Light/dark tokens, Chakra Petch + IBM Plex Sans, amber accent, map-first shell, sheet, tool rail, top status/time, layer panel, banners |
| Living Atlas (`visual-005-living-atlas-interface` `810af9c3`) | Atlas rail (world running/paused reasons), clickable location trail, armed-tool notice with cancel, overlap tests at 1400/400/360 |
| Living Atlas r3 captures (`r3-desktop.png`, `r3-phone.png`) | Visual density, map pixelation, panel/rail placement |
| `spike2/live/index.html` + `hud.js` | Experimental diagnostic HUD: Segoe UI, blue accent, fixed dark, 13-row table, pads |
| `spike2/procedural/index.html` / `hud.js` | Laboratory harness and pure HUD model (focus, prompts, notices, units) |
| UI-001 audit | Three control layers, 17 layers, 62 stat rows, hidden views, mobile fragility, accessibility gaps |
| UI-002/UI-003 evidence | Fate/lost-lines panels at 1400 and 400, no horizontal overflow; page gate not run |
| M5/M6 captures | HUD over the world, observation chip, diagnostic overlay density |

The canonical interface is the strongest starting point. The audit is not a case for replacing it.

---

## 2. What is already coherent

- **Identity:** Chakra Petch for display/numerals, IBM Plex Sans for body; amber accent; dark blue-grey map
  background.
- **Shell:** world fills the stage; controls sit on the edges; panels open as a sheet. This is the right
  architecture.
- **Tokens:** a real light/dark token set exists (`--bg`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`,
  `--accent-ink`, `--chip`, `--display`, `--body`).
- **Selection:** `aria-pressed` uses the accent, focus-visible uses an accent outline.
- **Atlas state:** the rail reports every pause reason and the requested/reached speed; the trail is clickable;
  the armed-tool notice states that cancelling cannot undo a committed first tap.
- **Narrow-screen tests:** the Atlas r3 evidence measures real rectangle intersection at 1400/400/360 and
  records no rail/clock/crumb overlap.

These should be preserved, not replaced by a new visual language.

---

## 3. Inconsistencies

### 3.1 Typography

- Canonical uses Chakra Petch / IBM Plex Sans; the live spike uses the system Segoe UI stack; the lab uses the
  system stack. The same product presents three typographic voices.
- Canonical sizes range from ~9.5 px captions to 26 px splash, with many one-off sizes (10, 10.5, 11, 11.5, 12,
  12.5, 13, 13.5, 14, 15, 16, 18, 20, 22, 24, 26). There is no closed scale.
- Uppercase letter-spaced labels are used for section headings, labels, buttons and status, which flattens
  hierarchy.
- Tabular numerals are applied inconsistently; some counters use them, some do not.

### 3.2 Color

- Canonical amber (`#b86a12` light, `#f0a93f` dark) is coherent.
- Experimental HUD uses `#8fd0ff` as its heading accent and a fixed dark palette, unrelated to the tokens.
- Banners use semantic colours (amber, red, green, blue, cream) but some rely on colour alone; the text does
  not always name the event class.
- Layer ramps include several red/green pairs (plants, animals, disease, plates, temperature); no colour-blind
  check is recorded.
- Danger/close uses a red circle; warning/armed uses amber; info uses blue in some panels and amber in others.

### 3.3 Spacing

- Padding/gap values include 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24. Panels with the same role
  do not share a rhythm.
- Sheet padding, card padding and top-bar padding differ across breakpoints.
- The Atlas rail adds height and uses a `--st` offset to push other floating elements; this is a workaround for
  a layout that has no reserved vertical band.

### 3.4 Iconography

- Panel icons, tool icons and camera icons come from different visual families (glyphs/emoji-like symbols in
  some places, CSS shapes in others).
- Sizes vary: 38 px tools, 40 px panel/camera buttons, 54 px mobile pad, 30 px fold button.
- Some icons have text labels, some are icon-only, some hide their label until a tool card.

### 3.5 Buttons

- Canonical buttons: 8 px radius, `8px 12px` padding, 14 px body; pressed state accent.
- Atlas/tool buttons: 36–40 px height; mobile pad 54 px.
- Close is a 36 px red circle; cancel is a text button; some actions are links, some buttons.
- Disabled state is opacity only in places; no reason/tooltip.
- Two-stage tools (move land/plants) have a different armed state and a cancel notice, but the button itself
  does not consistently show the stage.

### 3.6 Tooltips

- Many controls rely on the native `title` attribute; it is delayed, inaccessible on touch and not announced
  consistently.
- The tool card appears for 3.2 s and can cover the map; it is not focusable or dismissible.
- There is no shared tooltip component for truncated labels, icons or disabled actions.

### 3.7 Navigation

- Three control layers coexist: hidden originals, shell controls, sheet duplicates. Every new control can be
  wired twice.
- Close-up and Cells are hidden in Game › Jump to; a player may never discover them.
- Deep time exists as a button, a hidden row and a hidden Game row.
- Breadcrumbs exist, but the Atlas trail is the first version that makes location history operable.
- The canonical page still supports `?frame=0` (pre-build-45 layout), so two interfaces are maintained.

### 3.8 Selection feedback

- Map selection is often a text card, not a visible outline/marker on the world; individual lineage ranges are
  not drawn.
- `aria-pressed` gives a selected tool, but selection of an organism/tile is not consistently indicated on the
  canvas.
- The Atlas trail has a selected chip, which is a good pattern; it should be reused for world selection.
- Hover/press states are inconsistent between canvas objects and DOM controls.

### 3.9 Loading states

- Splash spinner plus text; live page has a loading overlay; neither offers cancel or progress beyond a
  spinner.
- A transition can show a blank world without a clear "preparing/cancelled/failed" state.
- The interface does not distinguish "first usable terrain" from "high detail ready".
- The Atlas rail truthfully reports pause reasons, but there is no equivalent loading-state authority.

### 3.10 Error messages

- Some errors are a console message, some a page overlay, some a text line in a panel.
- Wording ranges from technical ("module did not load") to player-facing.
- There is no shared error component with a retry/cancel/fallback action.
- A failed visual layer can leave a partial scene with no explanation.

### 3.11 Information hierarchy

- Planet panel has ~62 equal-weight stat rows; "month length" sits beside "settlements" and "wars".
- Layer panel has 17 equal-weight toggles.
- Tile/organism cards can run several screens.
- Banners, advice, clock messages, save messages, tool cards, goal banners and pause badges compete in the
  same visual band.
- The most important number for the current context is not visually marked.

### 3.12 Accessibility

- The sheet is a `<section>` with a close button, not a dialog with focus management/focus return.
- `prefers-reduced-motion` covers the splash and some transitions, but not all camera/banner/tool animations.
- Several maps/layers rely on colour alone.
- Focus order across three control layers and a sheet is not documented/tested.
- Touch targets are generally 40–44 px but some icon buttons are 30–36 px.
- Text scaling at 200% is not tested.
- Canvas content has no accessible text equivalent beyond the inspector.

### 3.13 Narrow-screen behavior

- At 400 px, UI-003 shows the panel fits (355 px) and rows wrap; the Atlas r3 shows no rail/clock/crumb
  overlap at 360/400.
- M5 records a P2: at 320 px with a long banner, the 3D toggle overlaps the banner's bottom-right corner.
- Three control layers plus a bottom sheet leave little world on a phone.
- The layer row masks overflow; some controls are only reachable by scrolling.
- The mobile pad uses 54 px buttons but sits over the world with no reserved band.

---

## 4. Proposed system

### 4.1 Principles

1. **World first.** The interface earns space only when it helps the player see or act.
2. **One control, one place.** No duplicate controls in hidden layers; a sheet may repeat a control only if it
   is the same component and state.
3. **Progressive disclosure.** Name/status/one action first; evidence and numbers expand.
4. **State honesty.** Loading, paused, failed, armed, representative and unknown states are explicit.
5. **Accessible by default.** Keyboard, focus, touch, contrast, reduced motion and text scaling are part of the
   component, not a later patch.

### 4.2 Tokens

**Colour (existing values; extend, do not replace)**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#eef1f5` | `#0d131c` | page background |
| `--panel` | `#ffffff` | `#151d29` | panel/sheet |
| `--ink` | `#16202e` | `#e6ebf2` | primary text |
| `--muted` | `#5b6878` | `#8f9cae` | secondary text |
| `--line` | `#d3dae3` | `#283445` | borders |
| `--accent` | `#b86a12` | `#f0a93f` | player/selection/intervention |
| `--accent-ink` | `#ffffff` | `#1a1206` | text on accent |
| `--chip` | `#e2e7ee` | `#1f2a39` | control surface |
| `--info` | `#357ca5` | `#7fc3ea` | observation/information |
| `--success` | `#3f7a4c` | `#7fc46a` | confirmed/living |
| `--warning` | `#b87835` | `#e8a33c` | caution/armed |
| `--danger` | `#b84947` | `#e06052` | destructive/error |
| `--historical` | `#726d91` | `#a9a3c9` | archive/past |

Rules: never use colour alone; pair with label/icon/pattern. Check contrast on the actual panel, not a swatch.
Do not use the accent for both "selected" and "danger"; keep intervention amber and danger rust.

**Type**

| Step | Size / line | Use |
|---|---|---|
| `caption` | 10.5 / 1.25 | provenance, units, secondary metadata |
| `small` | 12.5 / 1.35 | labels, table cells, help |
| `body` | 15 / 1.45 | prose, inspector |
| `title` | 18 / 1.2 | card/panel title |
| `section` | 22 / 1.15 | page/section |
| `display` | 28 / 1.1 | splash/hero only |

Use Chakra Petch at `title`/`section`/`display` and for numerals; IBM Plex Sans for body. Do not use uppercase
for long labels; reserve it for short section eyebrows. Use tabular numerals for counters.

**Spacing:** 4, 8, 12, 16, 24, 32. No 5/7/9/11 one-offs outside optical adjustments.

**Radii:** 6 (small control), 8 (button/input), 12 (panel/sheet), 999 (pill/chip).

**Elevation:** one overlay shadow token; no bespoke shadows per panel.

**Motion:** 120 ms (state), 240 ms (panel), 520 ms (camera dive). All motion respects reduced-motion; no
attention-seeking loop.

### 4.3 Components

| Component | Contract | Accessibility | Narrow screen |
|---|---|---|---|
| **AppFrame** | World fills stage; top/edge controls; one sheet | Landmark roles, skip link, focus order | Single column, safe areas, no fixed width |
| **TopStatus** | Planet name, mode, year/season, pause reason | `role=status`, `aria-live=polite` | Collapse to two lines; no overlap with icons |
| **TimeControl** | Play/pause, speeds, deep time, requested vs reached | Buttons with names; pressed state | Wrap or overflow menu; keep pause visible |
| **Breadcrumb/Trail** | System → body → region → place; clickable history | `aria-current`, focusable buttons | Horizontally scrollable, never truncate the current place |
| **ToolRail** | One icon+label per tool; armed state; cancel | `aria-pressed`, `aria-label`, 44 px targets | Scrollable rail; armed notice pinned |
| **PanelSheet** | One sheet, title, close, scroll body, focus trap/return | `role=dialog`, `aria-modal`, labelled | Half-screen bottom sheet; side panel ≥900 |
| **InspectorCard** | Name, kind, status sentence, 3 key fields, actions, details | Headings, definition lists, focusable actions | Wrap rows; no fixed height beyond max |
| **ActionButton** | primary/secondary/ghost/danger; icon+label | 40/44 px, disabled reason | Full-width in sheet |
| **Banner/Notice** | One queue; severity label; dismiss; persistent history | `aria-live`, not colour-only | Stack, max two visible |
| **Legend** | Units, ramp, patterns, source/provenance | Text alternative, not colour-only | Collapsible, above sheet |
| **ScaleBar** | Metric/imperial, explicit stylised/metre distinction | Text equivalent | Always visible at surface/ground |
| **Tooltip** | Hover/focus only; 300 ms; dismiss; not required for action | `aria-describedby` | Use inline help, not hover |
| **Empty/Loading/Error** | What is happening, what can be done, cancel/retry | Live region, focusable action | Full-width, no blank world |
| **Tabs** | Max 6; one selected; panels not duplicated | `role=tablist/tab/tabpanel`, arrow keys | Scrollable or select menu |

### 4.4 Layout rules

- Reserve vertical bands for top status/time/trail/banner; do not use magic offsets (`--st` workaround) as the
  permanent solution.
- At most **three floating surfaces** over the world at once (status, one contextual card, one notice).
- A sheet replaces the contextual card; do not show both.
- On narrow screens, the world must retain a clear central band; a sheet may cover at most half the height.
- Minimum touch target 44×44 CSS px for primary actions; 40 px acceptable for dense desktop controls with
  spacing.
- No horizontal overflow at 320, 360, 400, 850, 1400 px; test long names and long banner text.

### 4.5 Content rules

- One object name, one status sentence, then evidence.
- Numbers carry units and a source/provenance where they could be mistaken for measured truth.
- Unknown is a valid value; do not fill it with a guess.
- Distinguish recorded / observed / inferred / representative / unknown in ordinary language.
- Error copy: what failed, what is still usable, what to do next; no stack traces in the player view.
- Loading copy: what is being prepared, whether the player can cancel, what is already usable.

---

## 5. Incremental adoption

This is a future implementation proposal, not part of PLAYER-002.

1. **Token pass.** Centralize the existing values; replace one-off colours/spacing/type sizes with tokens. No
   visual redesign.
2. **Component pass.** Extract TopStatus, ActionButton, InspectorCard, Banner and PanelSheet from existing
   markup; preserve handlers and IDs.
3. **Duplicate removal.** Pick one control layer; keep hidden originals only as compatibility shims until the
   shell owns every handler.
4. **Navigation pass.** Make Close-up/Cells discoverable; make the location trail the single navigation
   history.
5. **Accessibility pass.** Dialog semantics/focus, reduced motion, contrast, text scaling, keyboard map.
6. **Narrow-screen pass.** Remove fixed widths/magic offsets; test 320/360/400.
7. **Visual QA.** Matched captures at 1400/850/400/320; no claim of page-gate success without the actual gate.

---

## 6. Dependencies

- An authoritative control layer; the hidden originals/shell/sheet duplication must be resolved before a
  component extraction can be stable.
- Shared state for time, selection, sheet/tab and armed tool; without it, duplicate controls will drift.
- A real dialog/focus contract and a keyboard model, including focus return from the sheet and observation
  chip.
- Tokens applied at the stylesheet level; no per-panel one-off values.
- Matched captures at the agreed viewports and a rectangle-overlap check; visual inspection alone is not
  evidence.
- A decision on `?frame=0` support and on the diagnostic HUD's fate.
- An accessibility target (WCAG level, text-scaling and device tests) agreed by the owner.

## 7. Acceptance criteria for a future interface pass

- Every primary action is reachable by keyboard and touch, with a visible focus state.
- No duplicate control changes the same state in two places without shared state.
- No overlap between top status, time control, trail, tool rail, camera column and sheet at 1400/850/400/320,
  measured by rectangle intersection, not visual inspection alone.
- The sheet traps focus and returns it to the invoking control; Escape closes it.
- Text scales to 200% without clipping critical labels or controls.
- Colour-blind check: every layer/status remains distinguishable by label/pattern/value.
- Loading, paused, armed, failed and representative states each have a named, visible treatment.
- A new player can find pause, inspect, close-up, layers and save without opening a hidden panel.
- The world remains visible and interactive while the sheet is closed.

---

## 8. Unresolved questions

1. Is the canonical light theme or the dark theme the primary identity? The game is map-first and dark-friendly,
   but the tokens default to light.
2. Should the Atlas rail be permanent, or only visible when time is paused/limited? It adds height and pushes
   other controls.
3. Which control layer is authoritative: the hidden originals, the shell, or the sheet? The answer determines
   the migration order.
4. Is `?frame=0` still a supported interface? If not, it should be retired before adding more shell work.
5. How much of the diagnostic HUD should survive into the player build? The spike HUD is intentionally technical;
   it should not become the default player interface.
6. What is the accessibility target (WCAG 2.2 AA? specific device/text-size tests)? No target is recorded.
7. Which icons are original project assets and which are glyphs/emoji? A consistent icon set needs provenance.
