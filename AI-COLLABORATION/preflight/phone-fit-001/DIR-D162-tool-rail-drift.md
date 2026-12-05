# DIR-D162 — tool rail drift at 430 (cause report, no fix)

**Tree:** `051d63b` (`051d63b7c7296cef1b72a564df51c5300d0551ba`).
**Origin:** `https://jexbrobeck.github.io/spore2-snapshot/` — verified serving `051d63b`: `index.html`, `frame.css`,
`frame.js`, `frontdoor.js`, `ui.js` and `saves.js` fetched from the origin are byte-identical to the files at `HEAD`
once CRLF is normalised (the local clone is CRLF; the deployed files are LF).
**What "the green rail" is:** `.fr-tools`, the vertical tool column; each `.fr-tool` is a 38 px button with
`background: #2f7a4c` (`frame.css:60`), i.e. the only green surface in the phone chrome. 15 tools at 430.
**Method:** live DOM geometry in Chromium at 430×932 and 400×850 (`?nostart`, rail opened with `.fr-railtoggle`).
No code was changed. Report only, as instructed — the rail is being replaced.

## 1. The horizontal shift: the rail is 44 px wide and 102 px scrollable

Measured at 430×932, rail open:

| quantity | value |
| --- | --- |
| rail border box | `x 8, y 258, 44 × 492` |
| rail client width | `42` (44 minus 1 px border each side) |
| rail **scroll** width | **`102`** |
| horizontal scroll range | **`60` px** |
| computed `overflow-x` | **`auto`** |
| computed `overflow-y` | `auto` |
| `touch-action` | `pan-y` |

`frame.css:58` gives `.fr-tools` `overflow-y: auto` so 15 tools can scroll inside a capped height. Per CSS, when one
axis is `auto` the other computes to `auto` as well, so the rail is silently **horizontally scrollable too**.

The 60 px of horizontal content is not a wide child — every `.fr-tool` measures 34 px of content (38 px border box).
It is the R11 tool-name label, which is positioned **outside the rail's own box**:

```css
/* frontdoor.css:25–30 */
.fr-tool:hover::after, .fr-tool:focus-visible::after, .fr-tool.lp::after {
  content: attr(aria-label); position: absolute; left: 44px; top: 50%; transform: translateY(-50%);
  white-space: nowrap; ...
}
.fr-tool[aria-pressed="true"]::after { content: attr(aria-label); position: absolute; left: 44px; ... }
```

`left: 44px` starts the label exactly at the rail's right edge and it measures ~38.6 px (`"Inspect"`), so the rail's
content box is 44 + 38.6 + gap ≈ **102 px** — measured exactly. Hiding that one `.fr-tool` in the live DOM drops
`scrollWidth` from 102 back to 42, which isolates the label as the sole contributor.

**Consequence.** The column is a horizontally scrollable 42 px window over a 102 px canvas. Any horizontal scroll of
the rail slides the green buttons out of the window and clips them. Measured: `rail.scrollLeft = 60` moves the first
tool from `x 13` to `x −47`. The labels themselves are also clipped at the rail edge, because the overflow that should
have painted them (they are `z-index: 9`, outside the box) is consumed by the scroll container instead.

What I could **not** reproduce, and so cannot attribute: a sideways shift with no scroll. Keyboard focus on each of
the 15 tools and `scrollIntoView({inline:'nearest'})` on each moved `scrollLeft` by **0 px** in every case, and OW-02
reports 0 px icon drift over 20 s at ×64. So the sideways movement needs an actual horizontal scroll of the rail — a
horizontal pan (if the engine lets it past `touch-action: pan-y`) or a programmatic/scroll-into-view scroll — and the
60 px range above is the whole of the distance it can travel.

## 2. The clipping: `max-height: calc(100% - 440px)` against 724 px of tools

`frame.css:422–423` caps the rail at a hard-coded 440 px of reserved chrome. Fifteen tools at 48 px pitch need 724 px.

| viewport | rail box height | tools content | hidden | last tool bottom |
| --- | --- | --- | --- | --- |
| 430×932 | 492 (`932 − 440`) | 724 | 232 px, 5 of 15 out of view | `y 935` — 3 px past the 932 viewport |
| 400×850 | 410 (`850 − 440`) | 724 | 314 px, 3 of 15 wholly out, more partly | `y 979` — 129 px past the 850 viewport |

The rail is `position: absolute` at `top: 258px` (`calc(safeT + pad + 250px)`, pinned with no `--st` per OW-02), so the
cap and the 250 px offset are what decide the visible window. Below roughly 1164 px of viewport height the rail cannot
show all 15 tools at once; at the gate heights it always scrolls, and at 400 the last tool sits below the screen
entirely. The rail does scroll vertically by design, so this is a "which tools are reachable without scrolling" limit,
not an unreachable tool — but the bottom of the column does cross the viewport edge at both widths.

## 3. A width mismatch worth recording, though it does not move the rail

OW-04 reserves **52 px** for the rail when the Next card is open (`frame.css:439`,
`left: calc(safeL + pad + 52px)`, `width: calc(railW - 52px)`), while the rail measures **44 px** at both 430 and 400.
The card is therefore 8 px clear of the rail rather than flush. This is a gap, not a drift; it is recorded because the
same 52 px constant is the only place the code states how wide the rail is supposed to be.

## Summary of cause

1. `overflow-y: auto` on `.fr-tools` makes `overflow-x` `auto`; the R11 label at `left: 44px` puts 60 px of content
   outside a 44 px rail; the rail therefore scrolls sideways by exactly that much and clips its icons when it does.
2. A hard-coded `440px` reservation in `max-height: calc(100% - 440px)` against 724 px of tools is what clips the
   column vertically at 430 and at 400.
3. The layout's own stated rail width (52 px) does not match the rail's measured width (44 px).

No fix applied, per DIR-D162.
