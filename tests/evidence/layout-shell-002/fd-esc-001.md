# FD-ESC-001 — after an accepted dangerous confirmation, Escape never disarms

**Status:** recorded, not fixed (DIR-D249 §2). May be moot once Kill species retires (DIR-D179).

## Minimal repro (phone, 430×932, mature fixture)

1. Open the Experiment tray (dock → Experiment).
2. Tab to **Kill species** and press Enter. The front door opens "This can't be undone. Kill species?"
   (`frontdoor.js:203`, a capture-phase `click` listener on any `[data-danger]`).
3. Tab once to the dialog's action ("Kill species") and press Enter. The dialog closes and the tool is
   **armed** (`aria-pressed="true"`).
4. Press Escape three times. The armed state never clears:

```
escSteps  [{armed:"true", modal:true}, {armed:"true", modal:false}, {armed:"true", modal:true}]
```

The presses toggle a modal open/closed while the tool stays armed.

## Where to look

- `frontdoor.js:203` — the capture listener that asks before a `[data-danger]` action, and re-clicks the
  control with the `asked` guard while the dialog's action runs.
- The frame's Escape handling (the tray's `keydown` handler that "puts armed tools down first"): it only
  reaches that path while the tray it belongs to is open. After the confirmation closes, the tray is shut,
  so Escape has no armed tool to put down and falls through to the modal/tray layers instead.

## Scope

Only the danger path is affected. A non-danger armed tool is unaffected: `S-03.armed` and
`S-03.postdisarm` both PASS (disarm by the tool's own control, and one Escape with the tray open).
