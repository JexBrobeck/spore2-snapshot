# DIR-D262 B — S-09: both transports on one contract, Cancel restores focus, purity needs real readings

Branch `candidate/layout-shell-002`. One product fix (authorised: F10), the rest harness.

## F09 — both transports require confirmation open AND nothing armed

The old acceptance took **either** state: the touch path counted `armed || dialogOpen` as activation, so a tap that
armed the tool without opening a confirmation passed, and the touch purity excluded the tool from its comparison
(`purityNoTool`) so the same tap could not fail the world check either. Now:

- keyboard path: `S-09.kill.activation` / `S-09.wipe.activation` require the confirmation open, named for the action,
  holding focus, **and** `{ anyDanger: false, notice: false }` — every `[data-danger]` unpressed and no armed notice.
- touch path: the same predicate, `d2.modal && !armed && !anyDanger && !notice`.
- touch purity (`S-09.<key>.touchPurity`) now compares the armed tool like every other field — the tap arms nothing,
  so excluding the tool was hiding the defect it was meant to catch.

## F10 — Cancel restores focus the way Escape does (product)

`frontdoor.js` modal click handler:

```js
const go = b.dataset.cf === 'yes', act = confirmAction;
closeConfirm(!go);            // was closeConfirm()
if (go && act) act();
```

Cancel now returns the keyboard to the control that opened the confirmation, exactly as Escape does
(`closeConfirm(true)`); the destructive path is unchanged — it still closes without restoring focus, because focus
belongs on whatever the action opens. Harness side, Cancel is no longer reached with `c.focus()`: the dialog is opened
with Enter, then **Tab** and **Shift+Tab** are pressed (real keys), and the active element must be the Cancel button
inside the dialog. `S-09.<key>.cancel` additionally requires `focusBack`, and still requires the dialog closed and
nothing armed.

## F11 — purity only on real readings

`purityOk` compared `J(b.a && b.a.hash) === J(c.a && c.a.hash)` and `J(b.rs) === J(c.rs)`: two missing readings are
both `undefined`, `undefined === undefined`, and a snapshot with no hash and no RNG read as pure. Now `validSnap`
requires, on both sides, a hash string of at least 8 characters that is not `'null'`, an RNG that is neither null nor
`'null'`, finite year, energy and activations, a tool, and a probe. A null can no longer equal a null.

## Runs (bun, developer evidence)

`ONLY=S-09 W=430 H=932 bun tests/serve.js …/check-layout-shell.js` → **16/16 PASS**: inventory, kill
(activation/name/trap/cancel/purity), wipe (all five), paths, name, trap, escape, cancel.

Log: `d262-s09.log`.
