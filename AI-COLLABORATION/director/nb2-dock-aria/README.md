# NB2-DOCK-ARIA (Director, bug-fix round, DIR-D399)

**Found by:** the Director's full qualified tier on `next/build-2` at `cc7bf55f`, 2026-12-13. `v_b47` was INCOMPLETE because `page.click` timed out after 30 s. It passes 11 of 11 at `6621dcb` and 3 of 3 runs at main `21abb50`.

**Cause:** `frame.js` `window.__lsx` hides every tray when the sheet opens or closes, but it does not update the dock buttons. GPT-R68 / 7fccc3e1 made `input.js` `setView` close the sheet on every phone change to Close-up, Cells or the side view. After that, the Experiment dock button still says `aria-expanded="true"` over a hidden tray. A player's tap still opens it, because `setTray` reads the tray itself. But a screen reader is told the tray is open, and `tests/trays.js` `openTray` trusts the button and skips the click. The tool rail then stays hidden, and v_b47's Inspect click times out.

**Fix:** `__lsx` now sets each dock button's `aria-expanded` from its tray's visibility. One line in `frame.js`; no other file changes.

**Runs** (qualified Linux host, Node 24.23.0, 400×850, Q unset):

| Run | Pin | Result |
|---|---|---|
| `v_b47` control, 3 runs | `69a22f9` | 3 of 3 INCOMPLETE (Inspect click timeout) |
| `v_b47`, 3 runs | this branch | 3 of 3 at 11 of 11 |
| `v_b47` | this branch | 11 of 11 |
| `ls_journal` | this branch | 18 of 18 |
| `ls_authority_scope` | this branch | 13 of 13 |
| `v_frame3` | this branch | 25 of 25 |
| `v_design_001_inspect` | this branch | 27 of 27 |
| `v_ux01_f3_viewfill` | this branch | 19 of 19 |

**Logs:** the `ctl-*` logs are the 69a22f9 control; the `fix-*` logs are this branch. The three passing v_b47 repeats were printed to the console only, and the kept log is `fix-v_b47.log`.

## Follow-up after ABACUS-R69

Abacus confirmed the fault and the fix on Windows. It also noted that `window.__lsTray`, the shell's own record of which tray is open, still read `experiment` after the view change. That stale value is also present at `69a22f9`. `__lsx` now sets `window.__lsTray` from `openName()` as well. On this host after that change, one run each passed: v_b47 11, ls_journal 18, ls_authority_scope 13, v_frame3 25, v_design_001_inspect 27, v_ux01_f3_viewfill 19 and s1_seam. The logs are the `fix2-*` files.
