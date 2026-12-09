# DIR-D266 item 6 — the r2 residuals (R2-R02, R2-R03)

Pin under revision: `ebcc58f`. File: `tests/v_visual005_r3.js` (now 61 checks, was 57).

## R2-F04 — a real first stage, proven, then cancelled through the oracle

Before: the "first tap" was two synthetic `PointerEvent`s plus a synthetic `MouseEvent` dispatched in the page, the
"first stage" was inferred from `__atlasArm.twoStage` (true in both stages), and the cancel was checked against a
hand-rolled digest.

Now, in order, each read before the next step:

1. `__setTool('moveland')` and read the **first-stage instruction** (`next tap`, tool `moveland`, `twoStage`);
2. a **real tap** through Playwright's touchscreen at the map's centre;
3. read the **remaining-stage instruction** (`remaining tap`, `cannot undo a land move already made`) and the Cancel
   control's own label (`stops the remaining tap`);
4. **prove the transition**: the save picture taken before the tap and after it must **differ in `hash`** — the first
   tap scoops land (`P.terraform(k, −0.15)`), so a two-stage tool that did not commit cannot pass this;
5. cancel with a real click on `.fr-arm-x`, then the shared oracle must report the picture **identical to the one the
   first stage left** — "cannot undo" means "not undone, and nothing further changed".

## R2-F03 — the exact manual-pause reason set

`World paused — by you` plus `st.reasons` **deep-equal to `["by you"]`** (not "includes 'by you'"). The save-hold
reading still shows both reasons together, and deep time is still matched to the selected amount.

## The panel's title association

The sheet's `aria-labelledby` must be the panel's **own title element** (`sheet-title`), the text it resolves to must
equal the title the panel shows, and the tab's own name must appear in that name.

## The rail's children, for the desktop clipping check

`DESKTOP()` now exposes `railChildren`: every leaf child of `.fr-atlas` with text, checked for
`scrollWidth > clientWidth + 1` (visually-hidden `.ls-sr` text and ≤ 4 px boxes excluded). The new check
**"The rail's own children do not clip their text at 1400px"** passes with `{n:0, bad:[]}` — measuring the rail's box
alone was never enough, because a child can clip inside a box that does not.

## The R2 cancel and R2 Escape, on the shared oracle and a populated world

The R2 block now loads `tests/fixtures/realms.s2w.txt` (asserted: species 36, settlements 18), pauses the world once and
reads everything through `ls-authority.js`:

* `R2-F01` cancel: bank finite and unchanged, `raise` → `inspect`, notice gone, **whole save picture identical**;
* `R2-F01` plant: a cancel that spends 250 (introduced on the authoritative snapshot the oracle reads) is **rejected by
  the same predicate** — `diffs: ["hash","bank"]`;
* `R2-F05` Escape with the trays closed: `quake` → `inspect`, notice gone, no dialog, bank unchanged, **picture identical**;
* the play state the readings paused is put back and asserted.

## Measured

```
W=430 H=932  bun tests/serve.js tests/v_visual005_r3.js   →  61 passed, 0 failed
W=1400 H=850 bun tests/serve.js tests/v_visual005_r3.js   →  61 passed, 0 failed
```

Logs: `d266-r3-430.log`, `d266-r3-1400.log`.

Check count: 57 → 61. Removed: the four old F01/F04/F05 readings built on the private digests. Added: the populated
precondition, the oracle reading itself, the F01 plant through the predicate, the play-state restoration, the rail-child
clipping check, and the R2-F04 first-stage commit proof folded into its existing check.
